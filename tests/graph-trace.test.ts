import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';
import outputs from './fixtures/learning-stdout.json';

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

async function both(language: Language, code: string, opts?: Options) {
  const run = await execute(language, 'run', code, opts);
  const trace = await execute(language, 'trace', code, opts);
  return { run, trace };
}

async function check(lang: Language, code: string, expected: string) {
  const {run, trace} = await both(lang, code);
  for (const r of [run, trace]) expect(r, r.stderr).toMatchObject({ok:true, stdout:expected, stderr:'', exitCode:0});
  expect(trace.truncated).toBe(false);
  const html = (step = trace.steps.at(-1)!) => renderToStaticMarkup(React.createElement(TraceVisualizer, {
    language:lang, isTracing:false, sourceCode:code, traceResult:trace, currentStepIndex:step.index,
    isFullscreen:false, onChangeStep(){}, onRunTrace(){}, onToggleFullscreen(){},
  })).replaceAll('&#x27;',"'").replaceAll('&quot;','"');
  const line = (n: number) => trace.steps.find(s=>s.event==='line' && s.line===n)!;
  return {trace, html, line};
}
function topic(lang: Language, id: string) {
  const t = ALL_LEARNING_TOPICS.find(t=>t.id===id)!;
  return check(lang,lang==='python'?t.pythonCode:t.cCode,outputs[id as keyof typeof outputs][lang]);
}
const nodes = (html: string) => [...html.matchAll(/data-graph-node="([^"]+)"/g)].map(m=>m[1]);
const edges = (html: string) => [...html.matchAll(/data-graph-edge="([^"]+)"/g)].map(m=>m[1]);
const node = (html:string, key:string) => html.match(/<g data-graph-node="[^"]+"[^>]*>/g)?.find(t=>t.includes('data-graph-node="'+key+'"')) ?? '';

for (const lang of ['python','c'] as const) {
  describe(lang==='python'?'Python':'C17',()=>{
    it('그래프 예제의 여섯 정점과 양방향 일곱 쌍을 그린다',async()=>{
      const {html}=await topic(lang,'ds-graph');
      expect(nodes(html())).toEqual(['0','1','2','3','4','5']);
      expect(edges(html())).toHaveLength(7);
      expect(edges(html())).toContain('3 ↔ 5');
    });
    it.each([
      ['algo-bfs','0 → 1 → 2 → 3 → 4 → 5'],
      ['algo-dfs','0 → 1 → 3 → 4 → 5 → 2'],
      ['algo-dijkstra','0 → 2 → 1 → 3 → 4'],
    ])('%s 방문 순서와 마지막 방문 상태를 실제 실행과 대조한다',async(id, order)=>{
      const {html}=await topic(lang,id);
      const view=html();
      expect(view).toContain('data-graph-order="'+order+'"');
      expect(view.match(/data-visited="true"/g)).toHaveLength(id==='algo-dijkstra'?5:6);
      if(id==='algo-bfs')expect(node(view,'5')).toContain('data-distance="2"');
    });
    it('다익스트라의 방향과 가중치, 거리 갱신 4 → 3 및 최종 거리를 확인한다',async()=>{
      const {trace,html}=await topic(lang,'algo-dijkstra');
      const final=html();
      expect(edges(final)).toHaveLength(6);
      expect(edges(final)).toContain('2 → 1 · 2');
      expect(edges(final)).not.toContain('1 → 2 · 2');
      for(const [i,d] of [0,3,1,4,7].entries())expect(node(final,String(i))).toContain('data-distance="'+d+'"');
      const first=trace.steps.find(s=>{
        const v=s.frames.at(-1)?.locals.find(v=>v.name==='dist')?.value;
        return (v?.items?.[1] ?? v?.fields?.['1'])?.display==='4';
      })!;
      expect(node(html(first),'1')).toContain('data-distance="4"');
      expect(node(html(first),'1')).not.toContain('data-visited="true"');
    });
  });
}

it('Python에서 한글 이웃, 현재 위치, 방문, 거리와 가중치를 같은 키로 연결한다',async()=>{
  const {html}=await check('python',"graph={'서울':[('부산',3)],'부산':[]}\nu='서울'\nvisited={'서울'}\ndist={'서울':0,'부산':3}\nprint(u)",'서울\n');
  const view=html();
  expect(edges(view)).toEqual(["'서울' → '부산' · 3"]);
  expect(node(view,"'서울'")).toContain('data-current="true"');
  expect(node(view,"'서울'")).toContain('data-visited="true"');
  expect(node(view,"'부산'")).toContain('data-distance="3"');
  expect(view).toContain('data-dict-number=');
});
it('숫자와 문자열 키가 같은 글자여도 거리와 방문을 섞지 않는다',async()=>{
  const {html}=await check('python',"graph={1:['1'],'1':[]}\ndist={'1':7,1:0}\nvisited={1}\ncurrent='1'\nprint(len(graph))",'2\n');
  const v=html();
  expect(edges(v)).toEqual(["1 → '1'"]);
  expect(node(v,'1')).toContain('data-distance="0"');
  expect(node(v,"'1'")).toContain('data-distance="7"');
  expect(node(v,"'1'")).not.toContain('data-visited="true"');
});
it('처음 표시한 현재 정점만 바뀌어도 핵심 변화에 남는다',async()=>{
  const {line,html}=await check('python',"adj={'A':['B'],'B':[]}\nu='A'\nu='B'\nprint(u)",'B\n');
  expect(node(html(line(3)),"'A'")).toContain('data-current="true"');
  expect(node(html(line(4)),"'B'")).toContain('data-current="true"');
  expect(node(html(line(3)),"'A'")).toContain('data-current="true"');
});
it('거리 0인 간선, 역방향의 다른 가중치와 자기 루프를 유지한다',async()=>{
  const {html}=await check('python',"g={0:[(1,0),(0,2)],1:[(0,4)]}\nprint(len(g))",'2\n');
  expect(edges(html()).sort()).toEqual(['0 → 0 · 2','0 → 1 · 0','1 → 0 · 4']);
});
it('고립 정점과 이웃에만 등장하는 정점을 보인다',async()=>{
  const {html}=await check('python',"graph={'A':['B'],'C':[]}\nprint(len(graph))",'2\n');
  expect(nodes(html()).sort()).toEqual(["'A'","'B'","'C'"]);
});
it('파이썬 불리언 방문 배열은 참인 인덱스만 표시한다',async()=>{
  const {html}=await check('python',"graph={0:[1],1:[2],2:[]}\nvisited=[False,True,False]\nprint(visited[1])",'True\n');
  expect(node(html(),'1')).toContain('data-visited="true"');
  expect(node(html(),'0')).not.toContain('data-visited="true"');
});
it('간선이 없는 단일 정점과 빈 이웃 목록도 표시한다',async()=>{
  const {html}=await check('python',"graph={'끝':[]}\nprint(len(graph))",'1\n');
  expect(nodes(html())).toEqual(["'끝'"]);
  expect(edges(html())).toEqual([]);
});
it('그래프 이름을 쓴 일반 딕셔너리를 그래프로 단정하지 않는다',async()=>{
  const {html}=await check('python',"graph={'a':1,'b':2}\nprint(graph['a'])",'1\n');
  expect(nodes(html())).toEqual([]);
  expect(html()).toContain('data-dict-number=');
});
it('12개가 넘는 키는 생략을 안내하며 없는 정점에 간선을 만들지 않는다',async()=>{
  const {html}=await check('python','graph={i:[i+1] for i in range(14)}\nprint(len(graph))','14\n');
  expect(nodes(html())).toHaveLength(12);
  expect(edges(html())).toHaveLength(11);
  expect(html()).toContain('일부 생략');
});

it('C17 DFS의 복귀 단계에서 전역 방문 기록이 과거로 되돌아가지 않는다',async()=>{
  const {trace}=await topic('c','algo-dfs');
  for(const s of trace.steps){
    const visited=s.frames.at(-1)?.locals.find(v=>v.name==='visited');
    if(visited)expect(visited.value.display).toBe(s.globals.find(v=>v.name==='visited')?.value.display);
  }
});
it('C17에서 초기화한 인접 행렬의 변화와 기존 셀 강조가 함께 나타난다',async()=>{
  const {html,line}=await check('c','int main(void){\n int adj[3][3]={{0,1,0},{0,0,0},{0,0,0}};\n adj[1][2]=1;\n return 0;\n}', '');
  expect(edges(html(line(2)))).toEqual(['0 → 1']);
  expect(edges(html(line(3)))).toEqual(['0 → 1','1 → 2']);
  expect(html(line(3))).toContain('adj[1][2] 0 → 1');
});
it('C17의 방문 플래그와 거리, 현재 정점은 각각 구분한다',async()=>{
  const {html}=await check('c','int main(void){\n int graph[3][3]={{0,1,0},{1,0,1},{0,1,0}};\n int visited[]={0,0,1};\n int dist[]={0,1,2};\n int u=1;\n return 0;\n}', '');
  expect(node(html(),'2')).toContain('data-visited="true"');
  expect(node(html(),'1')).toContain('data-current="true"');
  expect(node(html(),'1')).not.toContain('data-visited="true"');
  expect(node(html(),'0')).toContain('data-distance="0"');
});
it('C17의 가중치 행렬에서 INF와 비용이 0인 간선을 구별한다',async()=>{
  const {html}=await check('c','#define INF 999\nint main(void){\n int w[3][3]={{0,0,INF},{INF,0,3},{INF,INF,0}};\n return 0;\n}', '');
  expect(edges(html())).toEqual(['0 → 1 · 0','1 → 2 · 3']);
});
it.each(['int grid[2][2]={{0,1},{0,0}};', 'int adj[2][3]={{1}};', 'int adj[2][2];'])('C17의 %s 선언을 그래프로 오인하지 않는다',async decl=>{
  const {html}=await check('c','int main(void){\n '+decl+'\n return 0;\n}', '');
  expect(nodes(html())).toEqual([]);
});

it('C17 BFS에서 큐에 넣기만 한 정점은 꺼낸 순서에 넣지 않는다',async()=>{
  const {html,trace}=await topic('c','algo-bfs');
  const pending=trace.steps.find(s=>{
    const local=(name:string)=>s.frames.at(-1)?.locals.find(v=>v.name===name)?.value;
    return local('head')?.display==='1' && local('tail')?.display==='3' && local('dist')?.items?.[2].display==='1';
  });
  expect(pending).toBeDefined();
  const view=html(pending);
  expect(view).toContain('data-graph-order="0"');
  expect(node(view,'2')).toContain('data-distance="1"');
  expect(node(view,'2')).toContain('data-visited="false"');
});
it('C17의 큰 인접 행렬은 앞 12개 정점 사이의 연결만 표시한다',async()=>{
  const {html}=await check('c','int main(void){\n int adj[13][13]={{0,1}};\n adj[0][12]=1;\n return 0;\n}', '');
  expect(nodes(html())).toHaveLength(12);
  expect(edges(html())).toEqual(['0 → 1']);
  expect(html()).toContain('일부 생략');
});
it('방문 집합과 순서 이름의 집합을 임의로 정렬하지 않는다',async()=>{
  const {html}=await check('python','graph={0:[1],1:[0]}\nvisited={1,0}\norder=visited\nprint(len(order))','2\n');
  expect(html().match(/data-visited="true"/g)).toHaveLength(2);
  expect(html()).not.toContain('data-graph-order=');
});
it('C17의 여러 방문 플래그가 처음부터 켜져 있으면 순서를 추측하지 않는다',async()=>{
  const {html}=await check('c','int main(void){\n int adj[2][2]={{0,1}};\n int visited[]={1,1};\n return 0;\n}', '');
  expect(html().match(/data-visited="true"/g)).toHaveLength(2);
  expect(html()).not.toContain('data-graph-order=');
});
it('간선이 많을 때는 양방향을 묶은 뒤 48개까지만 그린다',async()=>{
  const {html}=await check('python','graph={i:list(range(12)) for i in range(12)}\nprint(len(graph))','12\n');
  expect(edges(html())).toHaveLength(48);
  expect(html()).toContain('일부 생략');
});
it('같은 딕셔너리의 별칭으로 바꾼 간선을 한 도식에 반영한다',async()=>{
  const {html,line}=await check('python','graph={0:[],1:[]}\nadj=graph\nadj[0].append(1)\nprint(graph[0][0])','1\n');
  expect(edges(html(line(3)))).toEqual([]);
  expect(edges(html(line(4)))).toEqual(['0 → 1']);
  expect(nodes(html())).toEqual(['0','1']);
});
