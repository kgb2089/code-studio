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

import { compareSorts, matchesSorts, methods, sortInput } from '../src/learning/sortComparison';
import { sortCode } from '../src/learning/sortCode';
import { ALGORITHM_TOPICS, generateLearningSteps } from '../src/learning';

const cases=[
  '3,1,2','1','1,2,3,4','4,3,2,1','7,7,7','3,-1,3,0,-1','0 -2147483648 2147483647',
  '12,11,10,9,8,7,6,5,4,3,2,1','38,19,45,12,27,8,33','1,2,4,3,5','2,2,1,1',
];
it.each(['','  ', '1,','1,,2','1, ,2','1.2','1e2','a','1:2','1,2 | 1','2147483648','-2147483649',
  '1,2,3,4,5,6,7,8,9,10,11,12,13','1;print(2)','1 + 2'])('잘못된 정렬 입력을 거부한다 · %s',raw=>{
  expect(sortInput(raw)).toBeUndefined();
});
it('공백, 쉼표, 부호와 앞자리 0을 정규화한다',()=>{
  expect(sortInput(' 01, +03 -2, -0 ')).toEqual([1,3,-2,0]);
});
it('여섯 정렬의 기본 입력과 주제 ID를 사용한다',()=>{
  const topics=ALGORITHM_TOPICS.filter(t=>t.visualKind==='bars');
  expect(topics.map(t=>t.id).sort()).toEqual([...methods.map(([m])=>'algo-'+m+'-sort'),'algo-shell-sort'].sort());
  for(const t of topics) expect(sortInput(t.defaultInput)).toBeDefined();
});
it('세 원소를 손으로 센 결과와 일치한다',()=>{
  expect(compareSorts([3,1,2]).map(x=>[x.comparisons,x.swaps,x.moves])).toEqual([
    [3,2,0],[3,2,0],[3,0,2],[3,0,5],[2,2,0],[3,2,0],
  ]);
});
it.each(cases)('한 배열의 모든 단계에서 누계와 결과를 확인한다 · %s',raw=>{
  const values=sortInput(raw)!;
  const original=values.slice();
  const sorted=values.slice().sort((a,b)=>a-b);
  const rows=compareSorts(values);
  expect(values).toEqual(original);
  for(const row of rows){
    expect(row.sorted).toEqual(sorted);
    const steps=generateLearningSteps(row.id,raw);
    expect(steps[0].state.values).toEqual(original);
    for(const key of ['comparisons','moves','swaps'] as const){
      const counts=steps.map(step=>step[key]??0);
      expect(counts[0]).toBe(0);
      expect(counts.at(-1)).toBe(row[key]);
      expect(counts.every((n,i)=>i===0 || n>=counts[i-1])).toBe(true);
    }
  }
});
it.each(Array.from({length:12},(_,i)=>i+1))('길이 %i에서 정순·역순의 닫힌식과 대조한다',n=>{
  const asc=Array.from({length:n},(_,i)=>i);
  const pairs=n*(n-1)/2;
  const [b,s,i,,q]=compareSorts(asc);
  expect(b).toMatchObject({comparisons:n-1,swaps:0});
  expect(s).toMatchObject({comparisons:pairs,swaps:0});
  expect(i).toMatchObject({comparisons:n-1,moves:0});
  expect(q).toMatchObject({comparisons:pairs,swaps:0});
  const rev=compareSorts(asc.reverse());
  expect(rev[0]).toMatchObject({comparisons:pairs,swaps:pairs});
  expect(rev[1]).toMatchObject({comparisons:pairs,swaps:Math.floor(n/2)});
  expect(rev[2]).toMatchObject({comparisons:pairs,moves:pairs});
});
it('중복과 음수를 포함한 모든 길이 1~5 배열의 역전 수를 대조한다',()=>{
  for(let n=1;n<=5;n++)for(let k=0;k<3**n;k++){
    const a=Array.from({length:n},(_,i)=>Math.floor(k/3**i)%3-1);
    const inversions=a.reduce((s,x,i)=>s+a.slice(i+1).filter(y=>x>y).length,0);
    const rows=compareSorts(a);
    expect(rows[0].swaps).toBe(inversions);
    expect(rows[2].moves).toBe(inversions);
    expect(rows[1].comparisons).toBe(n*(n-1)/2);
    for(const row of rows)expect(row.sorted).toEqual([...a].sort((x,y)=>x-y));
  }
});
for(const lang of ['python','c'] as const)describe(lang+' 정렬 비교 일반 실행',()=>{
  it.each(cases)('두 언어별 독립 코드로 모든 집계와 배열을 확인한다 · %s',async raw=>{
    const a=sortInput(raw)!;
    const result=await execute(lang,'run',sortCode(a,lang));
    expect(result.ok,result.stderr+result.compileOutput).toBe(true);
    expect(matchesSorts(a,lang,result),result.stdout).toBe(true);
  },30000);
});
const expected='input 3 1 2\nbubble 3 2 0 1 2 3\nselection 3 2 0 1 2 3\ninsertion 3 0 2 1 2 3\nmerge 3 0 5 1 2 3\nquick 2 2 0 1 2 3\nheap 3 2 0 1 2 3\n';
it.each(['input','missing','extra','name','compare','swap','move','sorted','language','stopped','failed','exit','truncated','limit'])(
  '불완전한 집계를 거부한다 · %s',kind=>{
    const res={language:'python',ok:true,exitCode:0,stdout:expected} as ExecutionResult;
    expect(matchesSorts([3,1,2],'python',res)).toBe(true);
    switch(kind){
      case 'input':res.stdout=expected.replace('3 1 2','1 2 3');break;
      case 'missing':res.stdout=expected.split('heap')[0];break;
      case 'extra':res.stdout+='extra';break;
      case 'name':res.stdout=expected.replace('bubble','quick');break;
      case 'compare':res.stdout=expected.replace('heap 3','heap 2');break;
      case 'swap':res.stdout=expected.replace('bubble 3 2','bubble 3 1');break;
      case 'move':res.stdout=expected.replace('0 5','0 4');break;
      case 'sorted':res.stdout=expected.replace('1 2 3','2 1 3');break;
      case 'language':res.language='c';break;
      case 'stopped':res.terminatedReason='user';break;
      case 'failed':res.ok=false;break;
      case 'exit':res.exitCode=1;break;
      case 'truncated':res.stdoutTruncated=true;break;
      case 'limit':res.truncatedOutput=true;break;
    }
    expect(matchesSorts([3,1,2],'python',res)).toBe(false);
  });
