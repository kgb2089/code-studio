import { createCallTracker } from "../src/components/callSteps";
import { recursionCode } from "../src/learning/recursion";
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

const events = (trace: TraceResult, name:string, event:'call'|'return') =>
  trace.steps.filter(s=>s.functionName===name && s.event===event);
const learn = (input:string) => generateLearningSteps('algo-recursion', input);
for (const lang of ['python','c'] as const) {
  describe(lang,()=>{
    it('호출 시점에 인자 n을 기록한다',async()=>{
      const {trace} = await topic(lang,'algo-recursion');
      expect(events(trace,'factorial','call').map(s=>s.frames.at(-1)?.locals[0]?.value.display))
        .toEqual(['5','4','3','2','1']);
    });
    it('실제 복귀 순서로 반환값을 기록한다',async()=>{
      const {trace} = await topic(lang,'algo-recursion');
      expect(events(trace,'factorial','return').map(s=>s.frames.at(-1)?.returnValue?.display))
        .toEqual(['1','2','6','24','120']);
    });
    it('가장 바깥 호출의 인자와 지역 변수를 분리한다',async()=>{
      const {trace,html} = await topic(lang,'algo-recursion');
      const card = html(events(trace,'factorial','return').at(-1));
      expect(card.includes('factorial(n=5)') && card.includes('res=120')).toBe(true);
    });
  });
}
it('0!은 1이다',()=>expect(learn('0').at(-1)?.state.finalResult).toBe(1));
it('피보나치 3은 2다',()=>expect(learn('fib 3').at(-1)?.state.finalResult).toBe(2));

function snapshots(trace:TraceResult, source = '') {
  return trace.steps.map(createCallTracker(trace.language, source));
}

for (const lang of ['python','c'] as const) {
  describe(lang + ' 재귀 실행 기록', () => {
    const code = recursionCode('fib 4',lang);
    let sample: Awaited<ReturnType<typeof check>>;
    beforeAll(async () => { sample = await check(lang,code,'최종 결과: 3\n'); });
    it('같은 인자를 받은 두 호출의 ID가 다르다',()=>{
      const entries = events(sample.trace,'fib','call');
      expect(entries.map(s=>s.frames.at(-1)!.locals[0].value.display)).toEqual(['4','3','2','1','0','1','2','1','0']);
      expect(new Set(entries.map(s=>s.frames.at(-1)!.id)).size).toBe(9);
    });
    it('반환 순서와 단계마다의 호출자 번호를 확인한다',()=>{
      const returns = snapshots(sample.trace,code).flatMap(s=>s?.returning ?? []);
      expect(returns.map(r=>r.number)).toEqual([4,5,3,6,2,8,9,7,1]);
      expect(returns.map(r=>r.parent)).toEqual([3,3,2,2,1,7,7,1,undefined]);
      expect(returns.map(r=>r.value)).toEqual(['1','0','1','1','2','1','0','1','3']);
    });
    it('기저 조건을 만족한 다섯 호출만 표시한다',()=>{
      const state = snapshots(sample.trace,code);
      expect(state.filter(s=>s?.returning?.base).map(s=>s!.returning!.number)).toEqual([4,5,6,8,9]);
      expect(sample.html(events(sample.trace,'fib','return')[0])).toContain('기저 조건 충족');
    });
    it('편집한 함수는 이름만으로 조건을 단정하지 않는다',()=>{
      const returns = snapshots(sample.trace,code.replace('<= 1','< 2')).flatMap(s=>s?.returning ?? []);
      expect(returns.filter(r=>r.base)).toHaveLength(0);
      expect(returns.filter(r=>r.leaf)).toHaveLength(5);
    });
    it('두 번째 가지에서 첫 번째 결과가 호출자의 지역 변수로 남는다',()=>{
      const entry = events(sample.trace,'fib','call')[6];
      const state = snapshots(sample.trace,code)[entry.index]!;
      expect(state.rows.map(r=>[r.number,r.signature,r.locals])).toEqual([[7,'fib(n=2)',[]],[1,'fib(n=4)',['left=2']]]);
      expect(state.returned.map(r=>r.number)).toEqual([4,5,3,6,2]);
      expect(sample.html(entry)).toContain('left=2');
    });
    it('이전 단계에 아직 반환하지 않은 호출의 결과가 섞이지 않는다',()=>{
      const states = snapshots(sample.trace,code);
      expect(states[events(sample.trace,'fib','call')[0].index]!.returned).toEqual([]);
      expect(states.at(-1)!.total).toBe(9);
      expect(states.at(-1)!.rows).toHaveLength(0);
      const final = sample.html();
      expect(final).toContain('반환 #1 fib(n=4) 단계로 이동');
      expect(final).toContain('반환 #7 fib(n=2) 단계로 이동');
    });
    it.each([0,1,2,5,7])('fib %i의 학습 순서와 모든 실제 반환을 비교한다',async n=>{
      const raw = 'fib ' + n;
      const source = recursionCode(raw,lang);
      const expected = [0,1,1,2,3,5,8,13][n];
      const {trace} = await check(lang,source,'최종 결과: ' + expected + '\n');
      const demo = learn(raw);
      expect(demo.at(-1)!.state.finalResult).toBe(expected);
      const returns = snapshots(trace,source).flatMap(s=>s?.returning ?? []);
      expect(returns.map(r=>r.number)).toEqual(demo.at(-1)!.state.returned);
      const calculated = demo.flatMap(s=>{
        const top = (s.state.frames as {result?:number}[]).at(-1);
        return top?.result === undefined ? [] : [top.result];
      });
      expect(returns.map(r=>Number(r.value))).toEqual(calculated);
      if (n <= 1) expect(returns[0].base).toContain('≤ 1');
      if (n === 7) expect(snapshots(trace).at(-1)?.returned.map(r=>r.number)).toEqual(returns.slice(-12).map(r=>r.number));
    });
    it('0!은 한 번만 호출하고 1을 반환한다',async()=>{
      const source = recursionCode('0',lang);
      const expected = '호출: factorial(0)\n' + (lang==='python'?'종료 조건 도달: factorial(0) = 1\n':'') + '최종 결과: 1\n';
      const {trace} = await check(lang,source,expected);
      expect(events(trace,'factorial','call')).toHaveLength(1);
      expect(snapshots(trace,source).find(s=>s?.returning)?.returning?.base).toContain('1을');
    });
    it('기록 한도에 걸리면 나머지 반환을 만들지 않고 출력은 끝까지 유지한다',async()=>{
      const trace = await execute(lang,'trace',code,{maxSteps:4});
      expect(trace.truncated).toBe(true);
      expect(trace.stdout).toBe('최종 결과: 3\n');
      expect(snapshots(trace,code).some(s=>s?.returning)).toBe(false);
    });
    it('진입 값과 바뀐 매개변수, 각 호출의 동명 변수를 구별한다',async()=>{
      const source = lang==='python' ? `def down(n, acc):
    keep = n
    n -= 1
    if n <= 0: return acc
    return down(n, acc + keep)
print(down(3, 0))` : `#include <stdio.h>
int keep = 77;
int down(int n, int acc) {
    int keep = n;
    n -= 1;
    if (n <= 0) return acc;
    return down(n, acc + keep);
}
int main(void) { printf("%d\\n", down(3, 0)); return 0; }`;
      const {trace} = await check(lang,source,'5\n');
      const stack = snapshots(trace).find(s=>s?.returning?.leaf)!.rows;
      expect(stack.map(r=>r.signature)).toEqual(['down(n=1, acc=5)','down(n=2, acc=3)','down(n=3, acc=0)']);
      expect(stack.map(r=>r.parameters)).toEqual([['n=0'],['n=1'],['n=2']]);
      expect(stack.map(r=>r.locals)).toEqual([['keep=1'],['keep=2'],['keep=3']]);
    });
    it('깊이 15에서 최근 12개와 실제 깊이를 구분한다',async()=>{
      const source = lang==='python' ? 'def f(n):\n    return 1+f(n-1) if n else 0\nprint(f(14))'
        : '#include <stdio.h>\nint f(int n) { return n ? 1+f(n-1) : 0; }\nint main(void) { printf("%d\\n", f(14)); return 0; }';
      const {trace} = await check(lang,source,'14\n');
      const states = snapshots(trace);
      expect(states.find(s=>s?.depth===15)?.rows.map(r=>r.number)).toEqual([15,14,13,12,11,10,9,8,7,6,5,4]);
      expect(states.at(-1)?.total).toBe(15);
    });
  });
}

it('Python 예외 전파를 None 반환으로 세지 않는다',async()=>{
  const trace = await execute('python','trace','def f(n):\n    if n: return f(n-1)\n    raise ValueError("oops")\nf(2)');
  expect(trace.ok).toBe(false);
  expect(events(trace,'f','return').map(s=>s.frames.at(-1)?.exitKind)).toEqual(['exception','exception','exception']);
  expect(snapshots(trace).some(s=>s?.returning)).toBe(false);
});
it('Python 정상 None 및 예외 처리 뒤의 반환을 보존한다',async()=>{
  const {trace} = await check('python','def f():\n    try: 1/0\n    except ZeroDivisionError: return None\nprint(f())','None\n');
  expect(snapshots(trace).find(s=>s?.returning)?.returning?.value).toBe('None');
});
it('Python yield 중단을 반환으로 표시하지 않는다',async()=>{
  const {trace} = await check('python','def gen(n):\n    yield n\nprint(list(gen(3)))','[3]\n');
  expect(events(trace,'gen','return')[0].frames.at(-1)?.exitKind).toBe('yield');
  expect(snapshots(trace).filter(s=>s?.returning)).toHaveLength(1);
});
it('Python 클로저 변수와 기본값·키워드·가변 인자를 구분한다',async()=>{
  const {trace} = await check('python',`def outer():
    captured = 9
    def f(n, *xs, k=2, **kw):
        return n + k + captured
    return f(3)
print(outer())`,'14\n');
  const step = events(trace,'f','call')[0];
  expect(step.frames.at(-1)?.parameterNames).toEqual(['n','k','xs','kw']);
  expect(snapshots(trace)[step.index]?.rows[0].locals).toEqual(['captured=9']);
});
it('C17 한 줄 재귀에서 부수 효과와 지역 변수, 반환식을 한 번만 평가한다',async()=>{
  const {trace} = await check('c',`#include <stdio.h>
int count = 0;
int f(int n) { if (!n) return ++count; int sub = f(n-1); return sub + ++count; }
int main(void) { int x = f(3); printf("%d %d\\n", x, count); return 0; }`,'10 4\n');
  const returns = snapshots(trace).filter(s=>s?.returning);
  expect(returns.map(s=>s?.returning?.value)).toEqual(['1','3','6','10']);
  expect(returns.at(-1)?.rows[0].locals).toEqual(['sub=6']);
});
it('C17 반환형으로 변환한 값과 다음 줄의 __LINE__을 보존한다',async()=>{
  const {trace} = await check('c',`#include <stdio.h>
unsigned char limit(int n)
{
    if (n) return n + 256;
    return __LINE__;
}
int main(void) { printf("%d %d\\n", limit(3), limit(0)); return 0; }`,'3 5\n');
  expect(events(trace,'limit','return').map(s=>s.frames.at(-1)?.returnValue?.display).sort()).toEqual(['3','5']);
});
it('C17 double 반환값을 소수로 보존한다',async()=>{
  const {trace} = await check('c',`#include <stdio.h>
double half(int n) { return n ? half(n-1)/2 : 1; }
int main(void) { printf("%.3f\\n", half(3)); return 0; }`,'0.125\n');
  expect(events(trace,'half','return').map(s=>s.frames.at(-1)?.returnValue?.display)).toEqual(['1','0.5','0.25','0.125']);
});
it('C17 void와 포인터 반환에 숫자를 붙이지 않는다',async()=>{
  const {trace} = await check('c',`void walk(int n) { if (n) walk(n-1); }
int *ptr(int *p) { return p; }
int main(void) { int n=1; walk(*ptr(&n)); return 0; }`,'');
  expect(snapshots(trace).flatMap(s=>s?.returning ?? []).map(r=>r.value)).toEqual([undefined,undefined,undefined]);
});
it.each(['','-1','1.5','8','fib','fib 8','fib 2;','fib NaN'])('학습 입력 오류 %s를 계산하거나 코드로 복사하지 않는다',raw=>{
  expect(learn(raw)[0].state.invalid).toBe(true);
  expect(recursionCode(raw,'python')).toBe('');
  expect(recursionCode(raw,'c')).toBe('');
});
