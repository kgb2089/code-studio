import { tabulationCode, observeTabulation } from '../src/learning/fibTabulation';
import { fibComparisonCode } from '../src/learning/fibComparison';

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

const fib = [0,1,1,2,3,5,8,13];
for(const lang of ['python','c'] as const) {
  describe(lang+' 상향식 피보나치',()=>{
    const py=lang==='python';
    let sample:TraceResult;
    beforeAll(async()=>{sample=await execute(lang,'trace',tabulationCode(4,lang));});
    it.each([0,1,2,3,4,5,6,7])('fib(%i) 실제 출력과 모든 첫 저장 순서·표를 비교한다',async n=>{
      const code=tabulationCode(n,lang);
      const run=await execute(lang,'run',code);
      const trace=await execute(lang,'trace',code,{maxSteps:400});
      for(const r of [run,trace]) expect(r).toMatchObject({
        ok:true,exitCode:0,stdout:'메모이제이션 '+fib[n]+'\n상향식 '+fib[n]+'\n',stderr:'',
      });
      expect(trace.truncated).toBe(false);
      const data=observeTabulation(n,lang,trace)!;
      expect(data).toMatchObject({result:fib[n],memoResult:fib[n]});
      const ascending=Array.from({length:n+1},(_,i)=>i);
      expect(data.writes.map(w=>w.argument)).toEqual(ascending);
      expect(data.memo.map(w=>w.argument)).toEqual(n<=1?[n]:[1,0,...ascending.slice(2)]);
      for(const rows of [data.memo,data.writes]){
        const expected=Array(8).fill(-1);
        for(const row of rows){
          expect(row.result).toBe(fib[row.argument]);
          expected[row.argument]=row.result;
          expect(row.slots).toEqual(expected);
        }
      }
      expect(data.writes.map(row=>row.line)).toEqual(ascending.map(i=>py?(i<2?19:21):(i<2?25:27)));
    });
    it('표준 출력과 무관하게 두 반환값과 표를 실제 추적에서 읽는다',()=>{
      const data=observeTabulation(4,lang,{...sample,stdout:'0'})!;
      expect(data.memo.map(r=>r.number)).toEqual([4,5,3,2,1]);
      expect(data.writes.map(r=>r.result)).toEqual([0,1,1,2,3]);
      expect(data.result).toBe(3);
    });
    it('이전 비교용 코드의 추적과 구분한다',async()=>{
      const trace=await execute(lang,'trace',fibComparisonCode(4,lang));
      expect(observeTabulation(4,lang,trace)).toBeUndefined();
    });
    it('상향식 표를 채우는 중 실제 단계 제한에 걸리면 결과를 보류한다',async()=>{
      const trace=await execute(lang,'trace',tabulationCode(4,lang),{maxSteps:65});
      expect(trace.truncated).toBe(true);
      expect(observeTabulation(4,lang,trace)).toBeUndefined();
    });
    it.each(['language','exit','stop','truncated','simulation','exception','memo missing','memo damaged',
      'call','n','parameter','id','initial','missing slot','duplicate dp','i','wrong line','skipped assignment',
      'missing write','two writes','value','early return','final value','no return','late write','wrong program order'])
      ('잘못된 기록으로는 표를 만들지 않는다 · %s',kind=>{
        const trace=structuredClone(sample);
        const steps=trace.steps.filter(s=>s.functionName==='fib_table');
        const first=steps[0], last=steps.at(-1)!;
        const slot=(s:typeof first)=>s.frames.at(-1)!.locals.find(v=>v.name==='dp')!;
        const init=steps.find(s=>slot(s))!;
        const line=steps.find(s=>s.line===(py?21:27))!;
        const after=steps[steps.indexOf(line)+(py?1:0)];
        const memo=trace.steps.filter(s=>s.functionName==='fib_memo');
        switch(kind){
          case 'language': trace.language=py?'c':'python';break;
          case 'exit': trace.exitCode=1;break;
          case 'stop': trace.terminatedReason='user';break;
          case 'truncated': trace.truncated=true;break;
          case 'simulation': Object.assign(trace,{isRealExecution:false});break;
          case 'exception': last.frames.at(-1)!.exitKind='exception';break;
          case 'memo missing': trace.steps=steps;break;
          case 'memo damaged': memo.at(-1)!.globals=[];break;
          case 'call': first.event='line';break;
          case 'n': first.frames.at(-1)!.locals[0].value.display='5';break;
          case 'parameter': first.frames.at(-1)!.parameterNames=[];break;
          case 'id': after.frames.at(-1)!.id='different';break;
          case 'initial': slot(init).value.items![0].raw=0;break;
          case 'missing slot': slot(after).value.items!.pop();break;
          case 'duplicate dp': after.frames.at(-1)!.locals.push(slot(after));break;
          case 'i': after.frames.at(-1)!.locals.find(v=>v.name==='i')!.value.display='1';break;
          case 'wrong line': line.line=1;break;
          case 'skipped assignment': trace.steps=trace.steps.filter(s=>s!==line);break;
          case 'missing write': slot(after).value.items![2].raw=-1;break;
          case 'two writes': slot(after).value.items![3].raw=2;break;
          case 'value': slot(after).value.items![2].raw=9;break;
          case 'early return': after.event='return';break;
          case 'final value': last.frames.at(-1)!.returnValue!.display='9';break;
          case 'no return': last.event='line';break;
          case 'late write': trace.steps.push(after);break;
          case 'wrong program order': trace.steps=[...steps,...memo];break;
        }
        expect(observeTabulation(4,lang,trace)).toBeUndefined();
      });
  });
}
it.each([-1,8,1.5,NaN])('범위 밖의 입력 %s는 코드를 생성하지 않는다',n=>{
  for(const lang of ['python','c'] as const) expect(tabulationCode(n,lang)).toBe('');
});
