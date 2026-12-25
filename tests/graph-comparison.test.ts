import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

// 브라우저 메시지 통로와 설치 경로만 대체하고 앱과 같은 워커·WASM을 재사용한다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult | TraceResult; error?: string };
let serial = 0;

beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
    python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
  } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) {
    if (!['status', 'prepared'].includes(msg.type)) reply = msg;
  } });
  await import('../src/workers/python.worker');
  handlers.set('python', self.onmessage as any);
  await import('../src/workers/c.worker');
  handlers.set('c', self.onmessage as any);
});
afterAll(() => vi.unstubAllGlobals());

interface Options {
  stdin?: string;
  files?: Record<string, string>;
  maxSteps?: number;
  maxOutputBytes?: number;
}

async function execute<T extends 'run' | 'trace'>(language: Language, type: T, code: string, opts: Options = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: {
    type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '', ...opts,
    files: { ...opts.files, [filename]: code },
  } });
  expect(reply?.id).toBe(id);
  expect(reply.type, reply.error).toBe(type + '-result');
  return reply.result as T extends 'run' ? ExecutionResult : TraceResult;
}

import { defaultGraph, graphInput, traverse, type Traversal } from '../src/learning/graphComparison';
import { graphCode, matchesGraph } from '../src/learning/graphCode';
import { generateLearningSteps } from '../src/learning/generators';

const graph = graphInput(defaultGraph)!;
const rows: [Traversal, Traversal] = [traverse(graph, 'DFS'), traverse(graph, 'BFS')];
const stdout = 'DFS order 0 1 3 4 5 2\nDFS path 0 1 4 5\nBFS order 0 1 2 3 4 5\nBFS path 0 2 5\n';

it.each(['', ' ', '1-', '1-2,', '1-2,,2-3', '2-3:4', '-2-3', '0.1-1', '1-2 |', '1-2 | start -2',
  '1-2 | start 0 | start 1', '1-2 | start 2x', '1-2 | start 9007199254740992', '9007199254740992-0',
  '2-3,print(1)'])('부분 적용을 막는다 · %s', raw => expect(graphInput(raw)).toBeUndefined());

it('간선의 나열 순서와 중복에 무관하게 정수 크기로 이웃을 정렬한다', () => {
  const g = graphInput(' 1 - 10, 10-1, 01-2,1-1 | START 01 ')!;
  expect(g.nodes).toEqual([1,2,10]);
  expect(g.edges).toHaveLength(3);
  expect(traverse(g,'DFS').order).toEqual([1,2,10]);
  expect(traverse(g,'BFS',true).order).toEqual([1,10,2]);
});
it('기본 DFS 경로에서 이미 복귀한 가지를 제외한다', () => {
  expect(rows[0].order).toEqual([0,1,3,4,5,2]);
  expect(rows[0].pathTo(5)).toEqual([0,1,4,5]);
  expect(rows[0].steps.find(s=>s.state.found===5)?.state.frontier).toEqual([0,1,4,5]);
});
it('큐에 들어갈 때 부모와 거리를 정하고 꺼낼 때 방문한다', () => {
  expect(rows[1].order).toEqual([0,1,2,3,4,5]);
  expect(rows[1].pathTo(5)).toEqual([0,2,5]);
  expect(rows[1].steps.find(s=>s.state.found===5)?.state).toMatchObject({
    current:2, visited:[0,1,2], frontier:[3,4,5], dist:{5:2},
  });
});
it.each(['DFS','BFS'] as const)('%s 같은 거리의 여러 경로에서 이웃 순서로 부모를 정한다', method => {
  const g = graphInput('0-2,1-3,2-3,0-1')!;
  expect(traverse(g,method).pathTo(3)).toEqual([0,1,3]);
  expect(traverse(g,method,true).pathTo(3)).toEqual([0,2,3]);
});
it.each(rows.map(row=>[row.method,row] as const))('%s 기본 애니메이션과 비교 결과가 일치한다', (method,row) => {
  const steps = generateLearningSteps('algo-'+method.toLowerCase(),defaultGraph);
  expect(steps).toEqual(row.steps);
  expect(steps.at(-1)!.state.visited).toEqual(row.order);
  expect(steps.at(-1)!.state.frontier).toEqual([]);
  expect(steps[0].state.visited).toEqual([]);
  expect(steps.flatMap(s=>s.state.found===undefined?[]:[s.state.found])).toEqual(row.order);
});

// 4개 정점의 모든 단순 무방향 그래프와 모든 시작점. 독립적인 최단 거리 표로 검사한다.
it.each([0,1,2,3])('시작 %i · 64개 그래프의 모든 목표와 두 이웃 순서', start => {
  const pairs = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
  const nodes = [0,1,2,3];
  for (let mask=0; mask<64; mask++) {
    const edges = pairs.filter((_,i)=>mask & (1<<i));
    const g = graphInput([...nodes.map(i=>[i,i]),...edges].map(e=>e.join('-')).join(',')+' | start '+start)!;
    const d = nodes.map(i=>nodes.map(j=>i===j ? 0 : Infinity));
    for (const [i,j] of edges) d[i][j] = d[j][i] = 1;
    for (const k of nodes) for (const i of nodes) for (const j of nodes)
      d[i][j] = Math.min(d[i][j], d[i][k]+d[k][j]);
    for (const reverse of [false,true]) for (const method of ['DFS','BFS'] as const) {
      const row = traverse(g, method, reverse);
      expect([...row.order].sort()).toEqual(nodes.filter(i=>isFinite(d[start][i])));
      for (const goal of nodes) {
        const path = row.pathTo(goal);
        if (!isFinite(d[start][goal])) { expect(path).toEqual([]); continue; }
        expect(path[0]).toBe(start);
        expect(path.at(-1)).toBe(goal);
        expect(new Set(path).size).toBe(path.length);
        expect(path.every((v,i)=>!i || g.neighbors.get(v)!.has(path[i-1]))).toBe(true);
        if (method==='BFS') expect(path.length-1).toBe(d[start][goal]);
        else expect(path.length-1).toBeGreaterThanOrEqual(d[start][goal]);
      }
    }
  }
});

const cases: [string, number, boolean][] = [
  [defaultGraph,5,false], [defaultGraph,5,true], [defaultGraph,0,false],
  ['0-0',0,true], ['2-7,7-2,7-7,7-10 | start 7',10,false], ['0-1,2-3',3,false],
  ['1-2 | start 42',2,true], ['0-2,1-3,2-3,0-1',3,true], ['0-9007199254740991',9007199254740991,false],
  [Array.from({length:11},(_,i)=>i+'-'+(i+1)).join(','),11,false],
  [Array.from({length:11},(_,i)=>'0-'+(i+1)).join(','),1,true],
];
for (const lang of ['python','c'] as const) describe(lang+' 일반 실행', () => {
  it.each(cases)('%s · 목표 %i · 내림차순 %s',async(raw,target,reverse)=>{
    const g=graphInput(raw)!;
    const result=await execute(lang,'run',graphCode(g,target,reverse,lang));
    expect(result.ok,result.stderr+result.compileOutput).toBe(true);
    expect(matchesGraph([traverse(g,'DFS',reverse),traverse(g,'BFS',reverse)],target,lang,result),result.stdout).toBe(true);
  });
});
it.each([
  {stdout:stdout.replace('0 1 3','0 3 1')}, {stdout:stdout.replace('1 4 5','1 3 5')},
  {stdout:stdout.replace('0 2 5','0 1 5')}, {stdout:stdout.slice(0,-3)}, {stdout:stdout+'extra'},
  {ok:false},{language:'c'},{exitCode:1},{terminatedReason:'user'},{stdoutTruncated:true},{truncatedOutput:true},
])('일치 판정에서 누락과 실패 거부 · %j', patch=>{
  const ok={ok:true,language:'python',exitCode:0,stdout} as ExecutionResult;
  expect(matchesGraph(rows,5,'python',ok)).toBe(true);
  expect(matchesGraph(rows,5,'python',{...ok,...patch} as ExecutionResult)).toBe(false);
});
