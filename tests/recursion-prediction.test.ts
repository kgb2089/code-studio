import { recursionCode } from '../src/learning/recursion';
import { observeFactorial, observeFib, fibEntries } from '../src/learning/recursionPrediction';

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

const factorials = [1, 1, 2, 6, 24, 120, 720, 5040];
for (const lang of ['python','c'] as const) {
  describe(lang + ' 팩토리얼 예측', () => {
    it.each(factorials.map((_,n)=>n))('%i! 일반 실행과 추적, 모든 진입·복귀를 대조한다', async n => {
      const code = recursionCode(String(n),lang);
      const run = await execute(lang,'run',code);
      const trace = await execute(lang,'trace',code);
      expect(run).toMatchObject({ok:true,exitCode:0,stderr:''});
      expect(run.stdout.endsWith('최종 결과: '+factorials[n]+'\n')).toBe(true);
      expect(trace.stdout).toBe(run.stdout);
      const calls = observeFactorial(lang,n,trace);
      const args = Array.from({length:Math.max(1,n)},(_,i)=>n-i);
      expect(calls).toEqual(args.map((argument,i)=>({
        number:i+1, argument, result:factorials[argument],
        entryLine:lang==='python'?1:3, returnLine:argument<=1?5:8,
      })));
    });
    const code = recursionCode('4',lang);
    let sample: TraceResult;
    beforeAll(async()=>{sample=await execute(lang,'trace',code);});
    it('최종 출력과 복귀 시점의 변수에 의존하지 않는다',()=>{
      const trace = structuredClone(sample);
      trace.stdout = '최종 결과: 999';
      const events = trace.steps.filter(s=>s.functionName==='factorial');
      const entry = events.filter(s=>s.event==='call')[1].frames.at(-1)!;
      const exit = events.filter(s=>s.event==='return')[2].frames.at(-1)!;
      entry.locals[0].value.display = '9';
      exit.returnValue!.display = '37';
      expect(observeFactorial(lang,4,trace)?.[1]).toMatchObject({number:2,argument:9,result:37});
    });
    it('최대 단계가 부족하면 판정하지 않는다',async()=>{
      const trace = await execute(lang,'trace',code,{maxSteps:3});
      expect(trace.truncated).toBe(true);
      expect(observeFactorial(lang,4,trace)).toBeUndefined();
    });
    it.each(['language','input','error','exit','stop','simulation','truncated','missing entry','missing return',
      'missing line','duplicate id','wrong id','return order','duplicate n','missing n','parameter','missing value',
      'blank','fraction','exception','yield'])('불완전한 기록 거부 · %s',kind=>{
      const trace = structuredClone(sample);
      const events = trace.steps.filter(s=>s.functionName==='factorial');
      const entries = events.filter(s=>s.event==='call');
      const exits = events.filter(s=>s.event==='return');
      const entry = entries[1].frames.at(-1)!;
      const exit = exits[2].frames.at(-1)!;
      switch(kind) {
        case 'language': trace.language=lang==='c'?'python':'c'; break;
        case 'input': entries[0].frames.at(-1)!.locals[0].value.display='3'; break;
        case 'error': trace.ok=false; break;
        case 'exit': trace.exitCode=1; break;
        case 'stop': trace.terminatedReason='user'; break;
        case 'simulation': Object.assign(trace,{isRealExecution:false}); break;
        case 'truncated': trace.truncated=true; break;
        case 'missing entry': entries[1].event='line'; break;
        case 'missing return': exits[3].event='line'; break;
        case 'missing line': exits[2].line=0; break;
        case 'duplicate id': entry.id=exit.id=entries[0].frames.at(-1)!.id; break;
        case 'wrong id': exit.id='other'; break;
        case 'return order': trace.steps.splice(trace.steps.indexOf(exits[0]),0,...trace.steps.splice(trace.steps.indexOf(exits[1]),1)); break;
        case 'duplicate n': entry.locals.push(entry.locals[0]); break;
        case 'missing n': entry.locals=[]; break;
        case 'parameter': entry.parameterNames=[]; break;
        case 'missing value': delete exit.returnValue; break;
        case 'blank': exit.returnValue!.display=''; break;
        case 'fraction': entry.locals[0].value.display='1.5'; break;
        case 'exception': exit.exitKind='exception'; break;
        case 'yield': exit.exitKind='yield'; break;
      }
      expect(observeFactorial(lang,4,trace)).toBeUndefined();
    });
  });
}

for (const lang of ['python','c'] as const) {
  describe(lang + ' 두 갈래 재귀 예측',()=>{
    const code = recursionCode('fib 4',lang);
    let sample: TraceResult;
    beforeAll(async()=>{ sample=await execute(lang,'trace',code); });
    it.each([0,1,2,3,4,5,6,7])('fib(%i) 일반·추적과 모든 호출의 부모, 분기, 순번을 비교한다',async n=>{
      const source=recursionCode('fib '+n,lang);
      const run=await execute(lang,'run',source);
      const trace=await execute(lang,'trace',source,{maxSteps:400});
      const values=[0,1,1,2,3,5,8,13];
      const counts=[1,1,3,5,9,15,25,41];
      expect(run).toMatchObject({ok:true,exitCode:0,stdout:'최종 결과: '+values[n]+'\n'});
      expect(trace.stdout).toBe(run.stdout);
      const calls=observeFib(lang,n,trace)!;
      expect(calls).toHaveLength(counts[n]);
      expect(calls.map(c=>c.rank)).toEqual(Array.from({length:counts[n]},(_,i)=>i+1));
      expect(calls.at(-1)).toMatchObject({parent:0,number:1,branch:'root',argument:n,result:values[n]});
      const entries=fibEntries(n);
      for(const c of calls){
        expect(c).toMatchObject(entries[c.number-1]);
        expect(c.result).toBe(values[c.argument]);
        if(c.parent){
          const parent=calls.find(p=>p.number===c.parent)!;
          expect(parent.rank).toBeGreaterThan(c.rank);
          expect(parent.argument-c.argument).toBe(c.branch==='left'?1:2);
        }
      }
    });
    it('fib(4)의 두 fib(2)는 부모와 분기, 전체 복귀 순번이 다르다',()=>{
      const calls=observeFib(lang,4,sample)!;
      expect(calls.map(c=>c.number)).toEqual([4,5,3,6,2,8,9,7,1]);
      expect(calls.map(c=>c.parent)).toEqual([3,3,2,2,1,7,7,1,0]);
      expect(calls.filter(c=>c.argument===2)).toEqual([
        {number:3,argument:2,parent:2,branch:'left',rank:3,result:1},
        {number:7,argument:2,parent:1,branch:'right',rank:8,result:1},
      ]);
    });
    it('표준 출력과 무관하게 각 복귀의 실제 반환값을 읽는다',()=>{
      const trace=structuredClone(sample);
      trace.stdout='0';
      trace.steps.filter(s=>s.functionName==='fib' && s.event==='return')[7].frames.at(-1)!.returnValue!.display='27';
      expect(observeFib(lang,4,trace)?.[7].result).toBe(27);
    });
    it('단계 제한에 걸리면 일부만 채점하지 않는다',async()=>{
      const trace=await execute(lang,'trace',code,{maxSteps:12});
      expect(trace.truncated).toBe(true);
      expect(observeFib(lang,4,trace)).toBeUndefined();
    });
    it.each(['language','wrong input','error','exit','stop','simulation','truncated','missing entry','missing exit',
      'wrong parent','missing parent','unexpected caller','reused id','wrong return','missing n','wrong n','missing value','exception','yield'])
      ('손상되거나 다른 실행의 기록 거부 · %s',kind=>{
        const trace=structuredClone(sample);
        const events=trace.steps.filter(s=>s.functionName==='fib');
        const entries=events.filter(s=>s.event==='call');
        const exits=events.filter(s=>s.event==='return');
        const entry=entries[6].frames.at(-1)!;
        const exit=exits[7].frames.at(-1)!;
        switch(kind){
          case 'language': trace.language=lang==='c'?'python':'c'; break;
          case 'wrong input': entries[0].frames.at(-1)!.locals[0].value.display='3'; break;
          case 'error': trace.ok=false; break;
          case 'exit': trace.exitCode=1; break;
          case 'stop': trace.terminatedReason='user'; break;
          case 'simulation': Object.assign(trace,{isRealExecution:false}); break;
          case 'truncated': trace.truncated=true; break;
          case 'missing entry': entries[6].event='line'; break;
          case 'missing exit': exits[8].event='line'; break;
          case 'wrong parent': entries[6].frames.at(-2)!.id='other'; break;
          case 'missing parent': entries[6].frames.splice(-2,1); break;
          case 'unexpected caller': entries[6].frames.splice(-1,0,{...entry,id:'other',functionName:'helper'}); break;
          case 'reused id': {
            const old=entry.id, reused=entries[2].frames.at(-1)!.id;
            for(const s of events) for(const f of s.frames) if(f.id===old) f.id=reused;
            break;
          }
          case 'wrong return': exit.id='other'; break;
          case 'missing n': entry.locals=[]; break;
          case 'wrong n': entry.locals[0].value.display='1'; break;
          case 'missing value': delete exit.returnValue; break;
          case 'exception': exit.exitKind='exception'; break;
          case 'yield': exit.exitKind='yield'; break;
        }
        expect(observeFib(lang,4,trace)).toBeUndefined();
      });
  });
}
