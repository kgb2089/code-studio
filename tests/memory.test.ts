import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';
import { createMemoryTracker } from "../src/components/memorySteps";
import { memoryExamples, memoryFilename } from "../src/learning/memory";
import { parseCTraceJsonl } from "../src/engines/cInstrumenter";
import { createListTracker } from "../src/components/pythonListSteps";
import { createDictTracker } from "../src/components/pythonDictSteps";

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

const box = `class Box:
    pass
a = Box()
a.x = 10
b = a
b.x = 12
b = Box()
b.x = 20
del a
print(b.x)`;
const dynamic = `#include <stdlib.h>
#include <stdio.h>
int main(void) {
    int *p = calloc(2, sizeof(int));
    int *q = p + 1;
    *q = 7;
    printf("%d\\n", p[1]);
    q = NULL;
    p = realloc(p, 3 * sizeof(int));
    p[2] = 8;
    free(p);
    p = NULL;
    return 0;
}`;

it('Python 사용자 객체의 공유와 필드를 표시한다', async()=>{
  const {html,line}=await check('python',box,'20\n');
  expect(html(line(7)).includes('Python 객체와 참조')).toBe(true);
  expect(html(line(7))).toContain('x = 12');
});
it('Python 객체가 보이지 않을 때 관찰 종료를 표시한다', async()=>{
  const {html,line}=await check('python',box,'20\n');
  expect(html(line(10)).includes('관찰 종료')).toBe(true);
});
it('C17 일반 블록도 할당 번호가 있으며 재할당하면 새 번호다', async()=>{
  const {line}=await check('c',dynamic,'7\n');
  expect([line(4),line(9),line(11)].map(s=>s.heap[0].allocationId)).toEqual([1,2,2]);
});
it('C17 포인터의 힙 내부 위치와 해제 시점을 표시한다', async()=>{
  const {html,line}=await check('c',dynamic,'7\n');
  expect(html(line(5)).includes('+4 B')).toBe(true);
  expect(html(line(11))).toContain('free');
});

function timeline(trace:TraceResult) {
  const memory = createMemoryTracker(trace.language);
  const lists = createListTracker(), dicts = createDictTracker();
  return trace.steps.map(step=>memory(step,lists(step,step.globals).numbers,dicts(step,step.globals).numbers));
}
type Sample = Awaited<ReturnType<typeof check>>;
function at(sample: Sample, n: number) {
  return timeline(sample.trace)[sample.line(n).index]!;
}

describe('Python 참조와 수명',()=>{
  let sample:Sample;
  beforeAll(async()=>{sample=await check('python',box,'20\n');});
  it('전역 이름을 모듈 프레임과 중복해서 세지 않는다',()=>{
    expect(at(sample,6).rows[0].refs.map(r=>r.name)).toEqual(['a','b']);
  });
  it('사용자 객체의 필드를 바꾸면 같은 번호에서 값만 바뀐다',()=>{
    const before=at(sample,6).rows[0],after=at(sample,7).rows[0];
    expect(before.title).toBe(after.title);
    expect(before.values).toEqual(['x = 10']);
    expect(after.values).toEqual(['x = 12']);
    expect(after.changed).toBe(true);
  });
  it('같은 형의 새 객체로 재대입하면 두 번호가 분리된다',()=>{
    const state=at(sample,9);
    expect(state.rows.map(r=>r.title)).toEqual(['Box #1','Box #2']);
    expect(state.rows.map(r=>r.refs.map(v=>v.name))).toEqual([['a'],['b']]);
    expect(state.rows[1].values).toEqual(['x = 20']);
  });
  it('마지막 대상 삭제 후에도 관찰 종료를 확인한다', async()=>{
    const test=await check('python','a = []\ndel a\nprint(0)','0\n');
    expect(at(test,3).objects).toBe(0);
    expect(test.html(test.line(3))).toContain('리스트 #1 관찰 종료');
    expect(test.html(test.line(3))).not.toContain('해제됨');
  });
  it('하나의 이름만 지워도 남은 이름과 객체 ID가 유지된다',async()=>{
    const test=await check('python','a = [3]\nb = a\ndel a\nprint(b[0])','3\n');
    expect(at(test,4).rows[0].refs.map(r=>r.name)).toEqual(['b']);
    expect(at(test,4).rows[0].address).toBe(at(test,2).rows[0].address);
    expect(at(test,4).notes.join()).not.toContain('관찰 종료');
  });
  it('외부 이름이 사라져도 딕셔너리에 남은 리스트는 관찰이 이어진다',async()=>{
    const test=await check('python',"a = [3]\nd = {'k':a}\ndel a\nprint(d['k'][0])",'3\n');
    const state=at(test,4);
    expect(state.rows.find(r=>r.title==='딕셔너리 #1')?.values).toEqual(["'k' → 리스트 #1"]);
    expect(state.rows.find(r=>r.title==='리스트 #1')?.refs).toHaveLength(0);
    expect(state.notes.join()).not.toContain('관찰 종료');
  });
  it('얕은 복사에서 내부 공유는 유지한다',async()=>{
    const test=await check('python','a = [[1]]\nb = a.copy()\nb[0][0] = 7\nprint(a[0][0])','7\n');
    const state=at(test,4);
    const outer=state.rows.filter(r=>r.refs.length);
    expect(outer).toHaveLength(2);
    expect(outer[0].values).toEqual(outer[1].values);
    expect(outer[0].title).not.toBe(outer[1].title);
    expect(state.rows.find(r=>!r.refs.length)?.values).toEqual(['[0] 7']);
  });
  it.each([['a = []\na.append(a)','[0] → 리스트 #1'],["a = {}\na['a'] = a","'a' → 딕셔너리 #1"]])('자기 참조를 무한히 펼치지 않는다 %s',async (source, expected)=>{
    const test=await check('python',source+'\nprint(len(a))','1\n');
    expect(at(test,3).rows[0].values).toEqual([expected]);
  });
  it('지역 이름과 같은 전역 이름을 가리지 않는다',async()=>{
    const test=await check('python','a=[4]\ndef f(a):\n    print(a[0])\nf([7])','7\n');
    const refs=at(test,3).rows.flatMap(r=>r.refs);
    expect(refs.map(r=>r.scope).sort()).toEqual(['f · 깊이 1','전역']);
    expect(refs.map(r=>r.name)).toEqual(['a','a']);
  });
  it('함수 인자와 전역이 같은 리스트를 공유한다',async()=>{
    const test=await check('python','x=[1]\ndef bump(y):\n    y[0]+=1\n    print(y[0])\nbump(x)','2\n');
    expect(at(test,4).rows[0].refs.map(r=>r.name)).toEqual(['x','y']);
    expect(at(test,4).rows[0].values).toEqual(['[0] 2']);
  });
  it('재귀에서 같은 이름을 깊이별로 나눈다',async()=>{
    const test=await check('python','def f(a,n):\n    if n: f(a,n-1)\nf([],2)','');
    const state=timeline(test.trace).find(s=>s?.rows[0]?.refs.length===3);
    expect(state!.rows[0].refs.map(r=>r.scope)).toEqual(['f · 깊이 1','f · 깊이 2','f · 깊이 3']);
  });
  it('내용이 같은 별도 리스트는 공유로 표시하지 않는다',async()=>{
    const test=await check('python','a=[1]\nb=[1]\nprint(a==b)','True\n');
    expect(at(test,3).rows.map(r=>r.refs.length)).toEqual([1,1]);
  });
  it('객체의 기존 __repr__을 직접 호출하지 않는다',async()=>{
    const test=await check('python',`class Obj:
    def __repr__(self):
        print("부수 효과")
        return "x"
obj = Obj()
obj.next_item = obj
print(1)`,'1\n');
    expect(at(test,7).rows[0].values[0]).toContain('Obj #1');
  });
  it('스칼라 값만 있으면 임의 객체를 만들지 않는다',async()=>{
    const test=await check('python','x=1\ny="a"\nprint(x,y)','1 a\n');
    expect(timeline(test.trace).every(s=>!s)).toBe(true);
  });
  it('여러 항목을 만들어도 24개 한도를 표시한다',async()=>{
    const test=await check('python','x=[[] for i in range(28)]\nprint(len(x))','28\n');
    expect(at(test,2).rows).toHaveLength(24);
    expect(at(test,2).omitted).toBe(5);
    expect(at(test,2).rows.some(r=>r.refs[0]?.name==='x')).toBe(true);
  });
  it('긴 리스트의 기록된 40개 원소만 표시한다',async()=>{
    const test=await check('python','x=list(range(80))\nprint(x[-1])','79\n');
    expect(at(test,2).rows[0].values).toHaveLength(40);
  });
});

describe('C17 주소와 할당',()=>{
  let sample:Sample;
  beforeAll(async()=>{sample=await check('c',dynamic,'7\n');});
  it('calloc과 realloc, free의 실제 행과 크기 및 이전 번호를 보존한다',()=>{
    const events=sample.trace.steps.flatMap(s=>s.memoryEvents??[]);
    expect(events.map(e=>[e.op,e.line,e.id,e.previous,e.size])).toEqual([
      ['calloc',4,1,0,8],['realloc',9,2,1,12],['free',11,2,0,12],
    ]);
  });
  it('단계별 사용 중인 바이트 수를 보존한다',()=>{
    expect([4,8,9,10,11,12].map(i=>at(sample,i).liveBytes)).toEqual([8,8,12,12,0,0]);
  });
  it('포인터 자체 주소와 내부 대상의 오프셋을 구분한다',()=>{
    const row=at(sample,5).rows[0];
    expect(row.refs.map(r=>r.offset)).toEqual([0,4]);
    expect(row.refs[0].storage).not.toBe(row.refs[0].target);
    expect(row.refs[0].storage).not.toBe(row.refs[1].storage);
    expect(row.refs[0].target).toBe(row.address);
  });
  it('포인터로 쓴 값이 바뀌어도 이전 기록은 그대로다',()=>{
    expect(at(sample,5).rows[0].values).toEqual(['[0] 0','[1] 0']);
    expect(at(sample,6).rows[0].values).toEqual(['[0] 0','[1] 7']);
    expect(at(sample,6).notes.join()).toContain('내용 변화');
  });
  it('free 이후에는 내용을 표시하지 않고 남아 있는 주소를 경고한다',()=>{
    const state=at(sample,11);
    expect(state.freed).toBe(1);
    expect(state.rows[0].state).toBe('freed');
    expect(state.rows[0].values).toEqual([]);
    expect(sample.html(sample.line(11))).toContain('접근 금지');
  });
  it('NULL 대입과 free는 다른 단계다',()=>{
    const state=at(sample,12);
    expect(state.rows[0].refs).toHaveLength(0);
    expect(state.rows.find(r=>r.state==='null')?.refs.map(r=>r.name)).toEqual(['p','q']);
    expect(sample.line(12).memoryEvents).toBeUndefined();
  });
  it('스칼라와 그 주소를 공유하는 두 포인터를 연결한다',async()=>{
    const t=await check('c',`int main(void) {
    int x = 10;
    int *p = &x;
    int *q = p;
    *q = 13;
    return x - 13;
}`,'');
    expect(at(t,5).rows[0]).toMatchObject({state:'variable',title:'x',values:['int · 13']});
    expect(at(t,5).rows[0].refs.map(r=>r.name)).toEqual(['p','q']);
  });
  it('이중 포인터의 대상은 포인터 변수의 주소다',async()=>{
    const t=await check('c',`int main(void) {
    int x = 4;
    int *p = &x;
    int **pp = &p;
    return **pp - 4;
}`,'');
    expect(at(t,4).rows.map(r=>r.title)).toEqual(['x','p']);
    expect(at(t,4).rows[1].address).toEqual(at(t,4).rows[0].refs[0].storage);
  });
  it('배열 칸과 끝 다음 주소를 구별한다',async()=>{
    const t=await check('c',`int main(void) {
    int a[] = {3, 4};
    int *p = &a[1];
    p++;
    return 0;
}`,'');
    expect(at(t,3).rows[0].title).toBe('a[1]');
    expect(at(t,4).rows[0].title).not.toBe('a[1]');
  });
  it('타입이 다른 원소는 주소가 같아도 확정하지 않는다',async()=>{
    const t=await check('c',`int main(void) {
    int a[] = {3, 4};
    char *p = (char *)a;
    return 0;
}`,'');
    expect(at(t,3).rows[0].state).toBe('unknown');
  });
  it('전역 포인터는 프레임 사본과 중복되지 않는다',async()=>{
    const t=await check('c',`int x = 1;
int *p = &x;
int main(void) {
    *p = 2;
    return x-2;
}`,'');
    expect(at(t,4).rows[0].refs.map(r=>r.scope)).toEqual(['전역']);
  });
  it('행렬의 실제 칸을 가리킨다',async()=>{
    const t=await check('c',`int main(void) {
    int a[2][2] = {{1,2},{3,4}};
    int *p = &a[1][0];
    return *p - 3;
}`,'');
    expect(at(t,3).rows[0].title).toBe('a[1][0]');
  });
  it('크기가 같은 double 할당을 int 배열로 해석하지 않는다',async()=>{
    const t=await check('c',`#include <stdlib.h>
int main(void) {
    double *p = calloc(1,sizeof(double));
    *p = 1.5;
    free(p);
    return 0;
}`,'');
    expect(t.line(4).heap[0].items).toBeUndefined();
    expect(at(t,4).rows[0].values).toEqual([]);
  });
  it('메모리 래퍼는 인자의 부수 효과를 한 번만 평가한다',async()=>{
    const t=await check('c',`#include <stdio.h>
#include <stdlib.h>
int main(void) {
    int n = 2;
    int *p = malloc(n++ * sizeof(int));
    p = realloc(p, n++ * sizeof(int));
    free(p);
    printf("%d", n);
    return 0;
}`,'4');
    expect(t.trace.steps.flatMap(s=>s.memoryEvents??[]).map(e=>e.size)).toEqual([8,12,12]);
  });
  it('한 단계 사이에 할당과 해제가 모두 일어나도 순서를 남긴다',async()=>{
    const t=await check('c','#include <stdlib.h>\nint main(void) { void *p=malloc(12); free(p); return 0; }','');
    expect(t.trace.steps.at(-1)?.memoryEvents?.map(e=>e.op)).toEqual(['malloc','free']);
    expect(timeline(t.trace).at(-1)?.liveBytes).toBe(0);
  });
  it('free(NULL)은 임의 해제 기록을 남기지 않는다',async()=>{
    const t=await check('c','#include <stdlib.h>\nint main(void) { free(NULL); return 0; }','');
    expect(t.trace.steps.flatMap(s=>s.memoryEvents??[])).toEqual([]);
  });
  it('realloc(NULL, n)도 새 할당을 만든다',async()=>{
    const t=await check('c','#include <stdlib.h>\nint main(void) { void *p = realloc(NULL,12); free(p); return 0; }','');
    expect(t.trace.steps.at(-1)?.memoryEvents?.[0]).toMatchObject({id:1,op:'realloc',previous:0,size:12});
  });
  it('기록 한도에 걸려도 일반 실행과 출력이 같다',async()=>{
    const trace=await execute('c','trace',dynamic,{maxSteps:3});
    expect(trace.truncated).toBe(true);
    expect(trace.stdout).toBe('7\n');
    expect(trace.steps.flatMap(s=>s.memoryEvents??[]).map(e=>e.op)).toEqual(['calloc']);
  });
  it('한 번에 32건 넘게 할당하면 생략 표시를 남긴다',async()=>{
    const t=await check('c','#include <stdlib.h>\nint main(void) { for(int i=0;i<20;i++){void *p=malloc(1); free(p);} return 0; }','');
    expect(t.trace.steps.at(-1)?.memoryEvents).toHaveLength(32);
    expect(timeline(t.trace).at(-1)?.limited).toBe(true);
  });
  it('128개 한도에서 관찰한 블록만 센다',async()=>{
    const t=await check('c','#include <stdlib.h>\nint main(void) { for(int i=0;i<130;i++){void *p=calloc(1,1); free(p);} return 0; }','');
    expect(timeline(t.trace).at(-1)).toMatchObject({limited:true,freed:128,omitted:104});
  });
});

// 실제 실행기가 항상 같은 주소를 재사용하지는 않는다. 경계 조건은 고정된 JSONL로 검증한다.
function replay(records:object[]) {
  const parsed = parseCTraceJsonl(records.map(record=>JSON.stringify({event:'line',fn:'main',line:3,...record})).join('\n'),'');
  const track = createMemoryTracker('c');
  return parsed.steps.map(step=>track(step)!);
}
const heapBlock = {address:'0x100',allocationId:1,sizeBytes:8,freed:false,kind:'buffer'};
const pointer = {kind:'pointer',type:'int*',name:'p',address:'0x40',targetAddress:'0x100',display:'0x100'};
const initial = {heap:[heapBlock],vars:[pointer]};
const realloc = {op:'realloc',id:2,previous:1,line:5,size:12,address:'0x100'};

it('같은 주소를 재사용한 realloc을 예전 대상과 구별한다',()=>{
  const updated={heap:[{...heapBlock,allocationId:2,sizeBytes:12}],vars:[pointer]};
  const [before,after,later]=replay([initial,{...updated,memoryEvents:[realloc]},updated]);
  expect(before.rows[0].title).toBe('할당 #1');
  expect(after.rows[0].title).toBe('할당 #2');
  expect(after.rows[0].refs[0].ambiguous).toBe(true);
  expect(later.rows[0].refs[0].ambiguous).toBe(true);
  expect(after.notes.join()).toContain('#1 → #2');
  const withCall=replay([{event:'call'},initial,{...updated,memoryEvents:[realloc]}]);
  expect(withCall.at(-1)!.rows[0].refs[0].ambiguous).toBe(true);
});
it('이동한 realloc의 이전 주소는 생존 중인 공간으로 연결하지 않는다',()=>{
  const updated={heap:[{...heapBlock,address:'0x200',allocationId:2,sizeBytes:12}],vars:[pointer]};
  const [,after,later]=replay([initial,{...updated,memoryEvents:[{...realloc,address:'0x200'}]},updated]);
  expect(after.rows[0].refs).toHaveLength(0);
  expect(later.rows[1]).toMatchObject({state:'freed',title:'이전 할당 #1'});
  expect(later.liveBytes).toBe(12);
});
it('free 후 주소가 재사용되면 새 이름만 확정한다',()=>{
  const expired={...heapBlock,freed:true};
  const states=replay([initial,{heap:[expired],vars:[pointer]},
    {heap:[expired,{...heapBlock,allocationId:2}],vars:[pointer,{...pointer,name:'newp',address:'0x44'}]}]);
  const rows=states.at(-1)!.rows;
  expect(rows[0].refs).toEqual([]);
  expect(rows[1].refs.map(r=>!!r.ambiguous)).toEqual([true,false]);
});
it('크기 0으로 재할당한 뒤 상태가 불명확하면 사용 중인 크기에 넣지 않는다',()=>{
  const [,state]=replay([initial,{heap:[{...heapBlock,uncertain:true}],vars:[pointer],
    memoryEvents:[{...realloc,op:'unknown',id:1,previous:0}]}]);
  expect(state.liveBytes).toBe(0);
  expect(state.freed).toBe(0);
  expect(state.rows[0].state).toBe('unknown');
});
it('0이 아닌 크기의 재할당 실패는 기존 블록을 유지한다',()=>{
  const [,state]=replay([initial,{...initial,memoryEvents:[{...realloc,op:'retained',id:1,previous:0}]}]);
  expect(state.liveBytes).toBe(8);
  expect(state.notes.join()).toContain('실패');
  expect(state.rows[0].title).toBe('할당 #1');
});
it('이전 로그는 번호와 할당 줄을 만들어 내지 않는다',()=>{
  const [state]=replay([{heap:[{address:'0x100',sizeBytes:8}],vars:[pointer]}]);
  expect(state.rows[0].title).not.toContain('#');
  expect(state.rows[0].refs[0].name).toBe('p');
  expect(state.rows[0].detail).not.toContain('행');
});
it('블록 끝 다음 주소를 내부로 처리하지 않는다',()=>{
  const [state]=replay([{heap:[heapBlock],vars:[{...pointer,targetAddress:'0x108',display:'0x108'}]}]);
  expect(state.rows[0].refs).toHaveLength(0);
  expect(state.rows[1].state).toBe('unknown');
});
for (const lang of ['python','c'] as const) {
  it(lang+' 공유 실습의 분리 전후 주소와 결과를 대조한다',async()=>{
    const test=await check(lang,memoryExamples[0][lang],'12 20\n');
    const states=timeline(test.trace);
    const shared=states.find(s=>s?.rows[0]?.refs.length===2 && s.rows[0].values.includes('[0] 12'))!;
    expect(shared.rows[0].refs.map(r=>r.name)).toEqual(['a','b']);
    const split=states.find(s=>s?.rows.length===2 && s.rows[1].values.includes('[0] 20'))!;
    expect(split.rows[0].address).toBe(shared.rows[0].address);
    expect(split.rows[1].address).not.toBe(shared.rows[0].address);
    expect(split.rows.map(r=>r.refs.map(v=>v.name))).toEqual([['a'],['b']]);
    if (lang==='c') expect(states.at(-1)?.freed).toBe(2);
    else expect(states.flatMap(s=>s?.notes??[]).filter(n=>n.includes('관찰 종료'))).toHaveLength(2);
  });
  it(lang+' 반환 실습에서 지역 이름이 사라져도 반환된 대상은 유지된다',async()=>{
    const test=await check(lang,memoryExamples[1][lang],'42\n');
    const states=timeline(test.trace);
    const box=states.find(s=>s?.rows[0]?.refs.some(r=>r.name==='box'))!.rows[0];
    const saved=states.find(s=>s?.rows[0]?.refs.some(r=>r.name==='saved'))!.rows[0];
    expect(saved.address).toBe(box.address);
    expect(saved.title).toBe(box.title);
    expect(saved.values.join()).toContain('42');
    expect(saved.refs.map(r=>r.name)).toEqual(['saved']);
  });
  it(lang+' 실습 파일명 충돌 때 다음 빈 번호를 고른다',()=>{
    const ext=lang==='python'?'.py':'.c';
    const stem='memory-share';
    const names=[stem+ext,stem+'-2'+ext,stem+'-4'+ext];
    expect(memoryFilename('share',lang,names)).toBe(stem+'-3'+ext);
    expect(memoryFilename('return',lang,names)).toBe('memory-return'+ext);
  });
}
