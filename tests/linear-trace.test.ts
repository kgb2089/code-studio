import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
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

const cells = (view:string) => [...view.matchAll(/data-linear-index="(\d+)" data-linear-value="([^"]*)"/g)]
  .map(m=>[Number(m[1]),m[2]]);
const values = (view:string) => cells(view).map(pair=>pair[1]);
const main = (body:string) => '#include <stdio.h>\nint main(void) {\n'+body+'\n    return 0;\n}';
const py = 'from collections import deque\n';

it('Python 큐 예제의 deque를 FIFO 순서로 기록한다',async()=>{
  const {html}=await topic('python','ds-queue');
  expect(values(html())).toEqual(['20','30','40']);
});
it('C17 짧은 큐에서 삭제한 값과 원래 배열 인덱스를 표시한다',async()=>{
  const {html,line}=await check('c',main(`    int q[4] = {10,20,30};
    int front = 0, rear = 3;
    printf("%d",q[front++]);`),'10');
  expect(cells(html(line(5)))).toEqual([[1,'20'],[2,'30']]);
  expect(html(line(5))).toContain('앞에서 10 꺼냄');
});
it('C17 빈 스택의 남은 값을 숨긴다',async()=>{
  const {html}=await check('c',main(`    int top = -1;
    int stack[3] = {9,9,9};`),'');
  expect(html()).toContain('빈 스택');
});
for (const lang of ['python','c'] as const) {
  it(lang+' 원형 큐의 가득 찬 상태를 빈 상태와 구별한다',async()=>{
    const {html,trace}=await topic(lang,'ds-circular-queue');
    const full=trace.steps.find(s=>lang==='python'
      ? s.heap.some(b=>b.fields?.count?.display==='5')
      : s.globals.some(v=>v.name==='count'&&v.value.display==='5'));
    expect(full).toBeDefined();
    expect(cells(html(full))).toEqual([[1,'20'],[2,'30'],[3,'40'],[4,'50'],[0,'60']]);
    expect(html(full)).toContain('가득 참');
  });
}

function globalValue(s:TraceResult['steps'][number], name:string) {
  return s.globals.find(v=>v.name===name)?.value;
}
describe('Python의 스택과 큐',()=>{
  it('괄호 검사에서 맨 위 여는 괄호를 먼저 뺀다',async()=>{
    const {trace,html}=await topic('python','ds-stack');
    const brackets=trace.steps.find(s=>s.frames.at(-1)?.locals.find(v=>v.name==='stack')?.value.items?.length===2)!;
    const view=html(brackets);
    expect(values(view)).toEqual(["'('","'['"]);
    expect(view).toContain('top = 1');
    expect(view).toContain('후입선출');
  });
  it('스택의 추가, 확인, 제거와 마지막 빈 상태가 순서대로 나타난다',async()=>{
    const {line,html}=await check('python','stack = []\nstack.append(-1)\nprint(stack[-1])\nprint(stack.pop())','-1\n-1\n');
    expect(html(line(2))).toContain('빈 스택');
    expect(html(line(3))).toContain('맨 위에 -1 넣음');
    expect(html()).toContain('맨 위에서 -1 꺼냄');
    expect(html()).toContain('빈 스택');
    expect(values(html())).toEqual([]);
  });
  it('덱 기본 예제의 양 끝과 최종 순서를 구별한다',async()=>{
    const {html,line}=await topic('python','ds-deque');
    expect(html(line(8))).toContain('앞에 5 넣음');
    expect(html(line(10))).toContain('뒤에서 30 꺼냄');
    expect(html(line(11))).toContain('앞에서 5 꺼냄');
    expect(values(html())).toEqual(['10','20']);
  });
  it('deque를 공유하는 여러 이름을 하나로 묶고 변경을 한 번 센다',async()=>{
    const {html}=await check('python',py+'q = deque([1,2])\nother = q\nother.popleft()','');
    expect(html()).toContain('q / other');
    expect(html()).toContain('앞에서 1 꺼냄');
    expect(values(html())).toEqual(['2']);
    expect(html()).toContain('변경/교환 1');
  });
  it('내용이 같은 새 deque로 이동할 때 이전 큐의 원소 제거로 세지 않는다',async()=>{
    const {html,trace}=await check('python',py+'q = deque([1])\nq = deque([1])','');
    expect(trace.steps.at(-1)!.globals.find(v=>v.name==='q')?.changed).toBe(true);
    expect(html()).not.toContain('변경/교환');
  });
  it('deque의 40개 기록 한도에서 맨 뒤 원소를 잘못 표시하지 않는다',async()=>{
    const {html,trace}=await check('python',py+'q = deque(range(44))\nprint(q[-1])','43\n');
    expect(globalValue(trace.steps.at(-1)!,'q')?.listLength).toBe(44);
    expect(values(html())).toHaveLength(40);
    expect(html()).toContain('맨 뒤 · 미기록');
    expect(html()).not.toContain('>BACK<');
  });
  it('빈 큐의 popleft 오류 전에 빈 상태를 보존한다',async()=>{
    const {run,trace}=await both('python',py+'q = deque()\nq.popleft()');
    for (const r of [run,trace]) {
      expect(r.ok).toBe(false);
      expect(r.stderr).toContain('IndexError');
    }
    const e=trace.steps.find(s=>s.event==='exception')!;
    expect(globalValue(e,'q')?.items).toEqual([]);
  });
  it('자기 참조 deque를 무한히 따라가지 않는다',async()=>{
    const {trace}=await check('python',py+'q = deque()\nq.append(q)\nprint(len(q))','1\n');
    const q=globalValue(trace.steps.at(-1)!,'q')!;
    expect(q.items?.[0].targetAddress).toBe(q.address);
  });
  it('최대 길이가 있는 덱을 채우면 실제로 남은 원소만 보인다',async()=>{
    const {html}=await check('python',py+'dq = deque([1,2], maxlen=2)\ndq.append(3)','');
    expect(values(html())).toEqual(['2','3']);
    expect(html()).toContain('가득 참');
  });
  it('리스트 큐의 앞쪽 제거와 일반 리스트를 구분한다',async()=>{
    const {html}=await check('python','q = [5,6]\na = [2,3]\nq.pop(0)','');
    expect(values(html())).toEqual(['6']);
    expect(html()).toContain('앞에서 5 꺼냄');
    expect(html()).toContain('리스트 #2');
  });
  it('한 줄의 여러 변화로 양 끝을 정할 수 없으면 위치를 단정하지 않는다',async()=>{
    const {html}=await check('python',py+'q = deque([1,2,3])\nq.clear(); q.extend([7,8])','');
    expect(html()).toContain('위치 미확정');
    expect(html()).not.toContain('꺼냄');
  });
  it('40개를 넘는 리스트 스택은 중간 원소를 TOP으로 그리지 않는다',async()=>{
    const {html}=await check('python','stack = list(range(42))','');
    expect(html()).toContain('top = 41');
    expect(html()).not.toContain('← TOP');
  });
  it('Python BFS에서 튜플이 아닌 실제 대기 중인 정점과 그래프를 함께 보인다',async()=>{
    const {trace,html}=await topic('python','algo-bfs');
    const s=trace.steps.find(s=>globalValue(s,'q')?.items?.length===2)!;
    expect(s).toBeDefined();
    expect(values(html(s))).toEqual(['1','2']);
    expect(html(s)).toContain('data-graph-node');
  });
});

describe('C17의 배열과 인덱스',()=>{
  it('기본 스택 예제에서 pop 직후의 반환값 순서와 최종 빈 상태를 대조한다',async()=>{
    const {trace,html}=await topic('c','ds-stack');
    const steps=trace.steps.filter(s=>s.functionName==='pop' && s.event==='line' &&
      s.frames.at(-1)?.locals.find(v=>v.name==='result')?.firstSeenStep===s.index);
    expect(steps.map(s=>s.frames.at(-1)?.locals.find(v=>v.name==='result')?.value.display)).toEqual(['30','40','20','10']);
    expect(steps.map(s=>values(html(s)))).toEqual([['10','20'],['10','20'],['10'],[]]);
    expect(html()).toContain('빈 스택');
  });
  it('기본 큐의 dequeue가 실제로 뺀 값과 사용 구간에 일치한다',async()=>{
    const {trace,html}=await topic('c','ds-queue');
    const first=trace.steps.find(s=>globalValue(s,'front')?.display==='1')!;
    expect(html(first)).toContain('앞에서 10 꺼냄');
    expect(cells(html(first))).toEqual([[1,'20'],[2,'30']]);
    expect(html()).toContain('빈 큐');
    expect(html()).toContain('rear = 4');
  });
  it('C17 덱에서 음수 방향으로 감싼 앞 칸과 다음 삽입 위치가 다르다',async()=>{
    const {trace,html}=await topic('c','ds-deque');
    const s=trace.steps.find(s=>globalValue(s,'cnt')?.display==='4')!;
    expect(cells(html(s))).toEqual([[14,'5'],[15,'10'],[0,'20'],[1,'30']]);
    expect(html(s)).toContain('rear = 2');
    expect(html()).toContain('빈 덱');
  });
  it('반복값 큐는 front로 삭제한 위치를 구분한다',async()=>{
    const {line,html}=await check('c',main(`    int front=0, rear=3;
    int queue[4]={7,7,7};
    front++;`),'');
    expect(html(line(5))).toContain('앞에서 7 꺼냄 · [0]');
    expect(cells(html(line(5)))).toEqual([[1,'7'],[2,'7']]);
  });
  it('원형 큐의 포인터는 화면 순서와 무관하게 원래 칸에 대응한다',async()=>{
    const {line,html}=await check('c',main(`    int front=3, rear=1, count=2;
    int buf[4]={0,8,9,-5};
    int *p=&buf[0];
    p=&buf[2];`),'');
    expect(cells(html(line(5)))).toEqual([[3,'-5'],[0,'0']]);
    expect(html(line(5))).toContain('data-pointer-target="buf[0]"');
    expect(html(line(6))).not.toContain('data-pointer-target');
  });
  it('front와 rear가 같고 count가 0인 원형 큐는 남은 값을 보이지 않는다',async()=>{
    const {html}=await check('c',main('    int buf[3]={3,4,5};\n    int front=1, rear=1, count=0;'),'');
    expect(html()).toContain('빈 원형 큐');
    expect(cells(html())).toEqual([]);
  });
  it('원형 큐의 인덱스와 개수를 따로 갱신하는 동안 판정을 보류한다',async()=>{
    const {line,html}=await check('c',main(`    int buf[3]={1,2,3};
    int front=0, rear=2, count=2;
    rear=0;
    count++;`),'');
    expect(html(line(5))).toContain('사용 구간 미확정');
    expect(html(line(5))).not.toContain('빈 원형 큐');
    expect(html(line(6))).toContain('뒤에 3 넣음');
  });
  it.each(['top = -2','top = 2'])('잘못된 %s를 빈 스택이나 가득 찬 상태로 표시하지 않는다',async def=>{
    const {html}=await check('c',main('    int stack[2]={1,2};\n    int '+def+';'),'');
    expect(html()).toContain('사용 구간 미확정');
    expect(html()).not.toContain('빈 스택');
    expect(values(html())).toEqual([]);
  });
  it('배열의 기록 범위 밖에만 값이 있으면 빈 큐로 표시하지 않는다',async()=>{
    const {html}=await check('c',main('    int front=35, rear=37;\n    int q[40]={0};'),'');
    expect(html()).toContain('사용 중인 2개 중 0개 표시');
    expect(html()).not.toContain('빈 큐');
  });
  it('큐의 앞 칸이 비어 있어도 선형 배열 끝 도달을 표시한다',async()=>{
    const {html}=await check('c',main('    int front=1, rear=3;\n    int q[3]={8,0,0};'),'');
    expect(values(html())).toEqual(['0','0']);
    expect(html()).toContain('배열 끝 도달');
    expect(html()).not.toContain('가득 참');
  });
  it('두 자료구조가 한꺼번에 바뀌면 둘 다 보여주고 한 번 센다',async()=>{
    const {line,html}=await check('c',main(`    int front=0, rear=2, top=1;
    int q[2]={1,2}, stack[2]={3,4};
    ++front, --top;`),'');
    expect(html(line(5))).toContain('앞에서 1 꺼냄');
    expect(html(line(5))).toContain('맨 위에서 4 꺼냄');
    expect(html(line(5))).toContain('변경/교환 1');
  });
  it('BFS의 head와 tail 사이에서 대기 중인 정점만 읽는다',async()=>{
    const {trace,html}=await topic('c','algo-bfs');
    const s=trace.steps.find(s=>['1','3'].every((d,i)=>s.frames.at(-1)?.locals.find(v=>v.name===['head','tail'][i])?.value.display===d))!;
    expect(cells(html(s))).toEqual([[1,'1'],[2,'2']]);
  });
});

it.each([
  ['q = deque([4,4])\nq.popleft()', '앞에서 4 꺼냄 · [0]'],
  ['stack = [4,4]\nstack.pop()', '맨 위에서 4 꺼냄 · [1]'],
  ['dq = deque([4,4])\ndq.appendleft(4)', '앞에 4 넣음 · [0]'],
  ['q = deque([4,4])\nq.append(4)', '뒤에 4 넣음 · [2]'],
  ['q = [4,4]\ndel q[0]', '위치 미확정'],
])('중복값 변화에서 단순 호출과 모호한 위치 구분 · %s',async(code,note)=>{
  const {html}=await check('python',py+code,'');
  expect(html()).toContain(note);
});

describe('학습 입력과 단계별 사본',()=>{
  const learn = (kind:string, commands:string) => generateLearningSteps('ds-'+kind,commands);
  it('스택의 맨 위 확인은 제거 순서와 개수를 바꾸지 않는다',()=>{
    const s=learn('stack','push 10, push 20, peek, pop, pop, pop');
    expect(s.map(t=>t.state.top)).toEqual([-1,0,1,1,0,-1,-1]);
    expect(s[3].state.items).toEqual([10,20]);
    expect(s[6].state.removed).toEqual([20,10]);
    expect(s[6].description).toContain('빈 스택');
  });
  it('큐는 맨 앞부터 빼고 이미 비운 칸의 인덱스를 보존한다',()=>{
    const s=learn('queue','enq 10, enqueue 20, peek, deq, push 0, pop, dequeue, deq');
    expect(s[4].state).toMatchObject({items:[20],front:1,rear:2});
    expect(s[5].state).toMatchObject({items:[20,0],front:1,rear:3});
    expect(s[8].state).toMatchObject({items:[],front:3,rear:3,removed:[10,20,0]});
    expect(s[8].description).toContain('빈 큐');
  });
  it('같은 값은 입력 번호로 LIFO와 FIFO를 구별한다',()=>{
    const commands='push 5, push 5, pop';
    expect(learn('stack',commands).at(-1)!.state.ids).toEqual([1]);
    expect(learn('queue',commands).at(-1)!.state.ids).toEqual([2]);
  });
  it('덱은 양쪽에서 확인하고 꺼내며 앞에 넣은 값을 보존한다',()=>{
    const s=learn('deque','push_back 1, push_front -2, peek_back, peek_front, pop_back, pop_front, pop_front');
    expect(s[3].highlights).toEqual([1]);
    expect(s[4].highlights).toEqual([0]);
    expect(s[5].state.items).toEqual([-2]);
    expect(s[7].state.removed).toEqual([1,-2]);
  });
  it('한 칸 원형 큐는 빈 상태와 가득 찬 상태, 추가 거부와 재사용을 구별한다',()=>{
    const s=learn('circular-queue','cap 1 | enq 0, enq 3, peek, deq, deq, enq 1');
    expect(s.map(t=>t.state.count)).toEqual([0,1,1,1,0,0,1]);
    expect(s[2].state.buf).toEqual([0]);
    expect(s[2].description).toContain('가득');
    expect(s[5].description).toContain('비어');
    expect(s[6].state.buf).toEqual([1]);
  });
  it('원형 큐에서 배열 앞 칸을 재사용하고 peek는 front를 유지한다',()=>{
    const s=learn('circular-queue','cap 3 | enq 1,enq 2,deq,enq 3,enq 4,peek');
    expect(s.at(-1)!.state).toMatchObject({front:1,rear:1,count:3,buf:[4,2,3]});
    expect(s.at(-1)!.highlights).toEqual([1]);
    expect(s[2].state.buf).toEqual([1,2,null]);
  });
  it('잘못된 명령과 정수 범위를 벗어난 값은 설명만 추가한다',()=>{
    const s=learn('queue','enq 7, unknown, enq 999999999999999999');
    expect(s).toHaveLength(4);
    expect(s[3].state.items).toEqual([7]);
    expect(s[2].description).toContain('확인');
  });
  it('명령 길이 한도를 표시하고 뒤의 명령은 실행하지 않는다',()=>{
    const s=learn('stack',Array(15).fill('push 1').join(','));
    expect(s.at(-1)!.description).toContain('14개');
    expect(s.at(-1)!.state.count).toBe(14);
  });
});

it('C17 인덱스가 없는 배열은 이름만으로 맨 위나 맨 앞을 추측하지 않는다',async()=>{
  const {html}=await check('c',main('    int stack[3]={1}, q[2]={0};'),'');
  const view=html();
  expect(view).not.toContain('← TOP');
  expect(view).not.toContain('>FRONT<');
  expect(view).not.toContain('data-linear=');
});
