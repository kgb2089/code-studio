import { fibComparisonCode, observeFibComparison } from '../src/learning/fibComparison';
import { recursionCode } from '../src/learning/recursion';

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

const results = [0,1,1,2,3,5,8,13];
const basicCounts = [1,1,3,5,9,15,25,41];
const memoCounts = [1,1,3,5,7,9,11,13];
const hitCounts = [0,0,0,1,2,3,4,5];
for (const lang of ['python','c'] as const) {
  describe(lang+' 피보나치 비교',()=>{
    let sample: TraceResult;
    beforeAll(async()=>{sample=await execute(lang,'trace',fibComparisonCode(4,lang));});
    it.each([0,1,2,3,4,5,6,7])('fib(%i)의 일반 실행·추적과 호출 수, 재사용 수가 일치한다',async n=>{
      const code=fibComparisonCode(n,lang);
      const expected='기본 재귀 '+results[n]+'\n메모이제이션 '+results[n]+'\n';
      const run=await execute(lang,'run',code);
      const trace=await execute(lang,'trace',code,{maxSteps:400});
      for(const r of [run,trace]) expect(r).toMatchObject({ok:true,exitCode:0,stdout:expected,stderr:''});
      expect(trace.truncated).toBe(false);
      const data=observeFibComparison(n,lang,trace)!;
      expect(data).toMatchObject({basic:{calls:basicCounts[n],result:results[n]},
        memo:{calls:memoCounts[n],hits:hitCounts[n],result:results[n]}});
      expect(data.returns.map(c=>c.argument).filter((_,i)=>data.returns[i].reusedFrom!==undefined))
        .toEqual(Array.from({length:hitCounts[n]},(_,i)=>i+1));
      for(const row of data.returns){
        expect(row.result).toBe(results[row.argument]);
        expect(row.slots[row.argument]).toBe(row.result);
      }
      expect(data.returns.at(-1)!.slots).toEqual(results.map((v,i)=> i===n || (n>=2 && i<n)?v:-1));
    });
    it('fib(4)의 두 번의 재사용과 실제 저장한 호출 번호를 확인한다',()=>{
      const data=observeFibComparison(4,lang,sample)!;
      expect(data.returns.map(c=>c.number)).toEqual([4,5,3,6,2,7,1]);
      expect(data.returns.filter(c=>c.reusedFrom).map(c=>[c.number,c.argument,c.reusedFrom]))
        .toEqual([[6,1,4],[7,2,3]]);
      expect(data.returns[0].slots).toEqual([-1,1,-1,-1,-1,-1,-1,-1]);
      expect(data.returns[1].slots).toEqual([0,1,-1,-1,-1,-1,-1,-1]);
      expect(data.returns[2].slots).toEqual(data.returns[3].slots);
    });
    it('출력 문자열 없이 실제 호출에서 결과를 얻는다',()=>{
      expect(observeFibComparison(4,lang,{...sample,stdout:'999'})).toEqual(observeFibComparison(4,lang,sample));
    });
    it('실행할 때마다 빈 표에서 시작한다',async()=>{
      const again=await execute(lang,'trace',fibComparisonCode(4,lang));
      expect(observeFibComparison(4,lang,again)).toEqual(observeFibComparison(4,lang,sample));
    });
    it('기본 예제만 실행한 결과는 비교하지 않는다',async()=>{
      const trace=await execute(lang,'trace',recursionCode('fib 4',lang));
      expect(observeFibComparison(4,lang,trace)).toBeUndefined();
    });
    it('실제 한도가 부족하면 부분 비교를 하지 않는다',async()=>{
      const trace=await execute(lang,'trace',fibComparisonCode(7,lang),{maxSteps:250});
      expect(trace.truncated).toBe(true);
      expect(observeFibComparison(7,lang,trace)).toBeUndefined();
    });
    it.each(['failed','stop','language','simulation','truncated','missing basic','missing memo','missing return',
      'reused id','wrong parent','wrong n','empty parameter','missing value','exception','wrong line','false hit',
      'missing cache','short cache','invalid slot','preloaded','changed slot','hit value','no original','different results'])
      ('불완전한 비교를 거부한다 · %s',kind=>{
        const tr=structuredClone(sample);
        const events=tr.steps.filter(s=>s.functionName==='fib_memo');
        const calls=events.filter(s=>s.event==='call');
        const outs=events.filter(s=>s.event==='return');
        const hit=outs[3];
        const slots=(step:typeof hit)=>step.globals.find(v=>v.name==='memo')!.value.items!;
        switch(kind) {
          case 'failed': tr.ok=false;break;
          case 'stop': tr.terminatedReason='user';break;
          case 'language': tr.language=lang==='python'?'c':'python';break;
          case 'simulation': Object.assign(tr,{isRealExecution:false});break;
          case 'truncated': tr.truncated=true;break;
          case 'missing basic': tr.steps=events;break;
          case 'missing memo': calls[5].event='line';break;
          case 'missing return': outs[6].event='line';break;
          case 'reused id': calls[5].frames.at(-1)!.id=hit.frames.at(-1)!.id=calls[3].frames.at(-1)!.id;break;
          case 'wrong parent': calls[5].frames.at(-2)!.id='other';break;
          case 'wrong n': calls[5].frames.at(-1)!.locals.find(v=>v.name==='n')!.value.display='2';break;
          case 'empty parameter': calls[5].frames.at(-1)!.parameterNames=[];break;
          case 'missing value': delete outs[0].frames.at(-1)!.returnValue;break;
          case 'exception': hit.frames.at(-1)!.exitKind='exception';break;
          case 'wrong line': hit.line=outs[0].line;break;
          case 'false hit': outs[0].line=hit.line;break;
          case 'missing cache': hit.globals=[];break;
          case 'short cache': slots(hit).pop();break;
          case 'invalid slot': slots(hit)[1].raw='1';break;
          case 'preloaded': slots(calls[0])[1].raw=1;break;
          case 'changed slot': slots(hit)[7].raw=9;break;
          case 'hit value': hit.frames.at(-1)!.returnValue!.display='2';break;
          case 'no original': slots(outs[0])[1].raw=-1;break;
          case 'different results': outs[6].frames.at(-1)!.returnValue!.display='4';slots(outs[6])[4].raw=4;break;
        }
        expect(observeFibComparison(4,lang,tr)).toBeUndefined();
      });
  });
}
it.each([-1,8,1.5,NaN])('유효하지 않은 수 %s를 코드에 넣지 않는다',n=>{
  expect(fibComparisonCode(n,'python')).toBe('');
  expect(fibComparisonCode(n,'c')).toBe('');
});
