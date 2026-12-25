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

import { fibSpaceCode, observeFibSpace } from '../src/learning/fibSpace';
import { tabulationCode } from '../src/learning/fibTabulation';

const fib = [0, 1, 1, 2, 3, 5, 8, 13];
for (const lang of ['python','c'] as const) {
  describe(lang + ' 피보나치 저장 공간', () => {
    const py = lang === 'python';
    let sample: TraceResult;
    beforeAll(async () => { sample = await execute(lang, 'trace', fibSpaceCode(4, lang)); }, 30000);
    it.each(fib.map((_,i) => i))('fib(%i)의 모든 표와 두 변수, 합과 반환을 대조한다', async n => {
      const code = fibSpaceCode(n, lang);
      const run = await execute(lang, 'run', code);
      const trace = await execute(lang, 'trace', code, {maxSteps:400});
      for (const r of [run, trace]) expect(r).toMatchObject({
        ok:true, exitCode:0, stdout:'전체 표 '+fib[n]+'\n직전 두 항 '+fib[n]+'\n', stderr:'',
      });
      expect(trace.truncated).toBe(false);
      const data = observeFibSpace(n, lang, trace)!;
      expect(data).toMatchObject({tableResult:fib[n], result:fib[n]});
      expect(data.pairs).toHaveLength(n+1);
      expect(data.writes).toHaveLength(n+1);
      for (let i=0; i<=n; i++) {
        const slots = [...fib.slice(0,i+1), ...Array(n-i).fill(-1)];
        expect(data.writes[i]).toEqual({argument:i, slots, result:fib[i], line:py?(i<2?5:7):(i<2?8:10)});
        expect(data.pairs[i]).toEqual({
          line:py?(i===0?11:i===1?14:18):(i===0?17:i===1?21:26),
          prev:i===0?0:fib[i-1], curr:i===0?undefined:fib[i],
          sum:i<2?undefined:{line:py?16:24, left:fib[i-2], right:fib[i-1], total:fib[i]},
        });
      }
    });
    it('출력 문자열 없이 추적만으로 서로 다른 두 1을 구별한다', () => {
      const data = observeFibSpace(4, lang, {...sample, stdout:''})!;
      expect(data.pairs[2]).toMatchObject({prev:1, curr:1, sum:{left:0, right:1}});
      expect(data.pairs[3].sum).toMatchObject({left:1, right:1, total:2});
    });
    it('이전 표 비교의 기록을 사용하지 않는다', async () => {
      expect(observeFibSpace(4, lang, await execute(lang, 'trace', tabulationCode(4, lang)))).toBeUndefined();
    });
    it('실제 제한으로 마지막 반복이 잘리면 보류한다', async () => {
      const trace = await execute(lang, 'trace', fibSpaceCode(4,lang), {maxSteps:sample.steps.length-7});
      expect(trace.truncated).toBe(true);
      expect(observeFibSpace(4, lang, trace)).toBeUndefined();
    });
    it.each(['language','failed','exit','stopped','simulated','exception','truncated','missing table','table size',
      'table value','table result','wrong order','no call','parameter','argument','frame','duplicate','exit kind',
      'prev init','curr init','i','sum','shift','skip equal shift','store','missing curr','wrong line',
      'return line','return value','return state','missing return','late write'])('불완전한 추적 거부 · %s', kind => {
      const trace = structuredClone(sample);
      const table = trace.steps.filter(s => s.functionName === 'fib_table');
      const pairs = trace.steps.filter(s => s.functionName === 'fib_pair');
      const first = pairs[0], last = pairs.at(-1)!;
      const frame = (s:typeof first) => s.frames.at(-1)!;
      const local = (s:typeof first, name:string) => frame(s).locals.find(v=>v.name===name)!;
      const after = (line:number, k=0) => {
        const step = pairs.filter(s=>s.line===line)[k];
        return pairs[pairs.indexOf(step)+(py?1:0)];
      };
      const add = after(py?16:24), shift = after(py?17:25), store = after(py?18:26);
      const remove = (s:typeof first) => { trace.steps = trace.steps.filter(t=>t!==s); };
      switch(kind) {
        case 'language': trace.language=py?'c':'python'; break;
        case 'failed': trace.ok=false; break;
        case 'exit': trace.exitCode=1; break;
        case 'stopped': trace.terminatedReason='user'; break;
        case 'simulated': Object.assign(trace,{isRealExecution:false}); break;
        case 'exception': shift.event='exception'; break;
        case 'truncated': trace.truncated=true; break;
        case 'missing table': trace.steps=pairs; break;
        case 'table size': local(table.at(-1)!,'dp').value.items!.pop(); break;
        case 'table value': local(table.at(-1)!,'dp').value.items![1].raw=0; break;
        case 'table result': frame(table.at(-1)!).returnValue!.display='7'; break;
        case 'wrong order': trace.steps=[...pairs,...table]; break;
        case 'no call': remove(first); break;
        case 'parameter': frame(first).parameterNames=[]; break;
        case 'argument': local(add,'n').value.display='5'; break;
        case 'frame': frame(store).id='other'; break;
        case 'duplicate': frame(shift).locals.push(local(shift,'prev')); break;
        case 'exit kind': frame(last).exitKind='exception'; break;
        case 'prev init': local(after(py?11:17),'prev').value.display='1'; break;
        case 'curr init': local(after(py?14:21),'curr').value.display='0'; break;
        case 'i': local(add,'i').value.display='3'; break;
        case 'sum': local(add,'total').value.display='0'; break;
        case 'shift': local(shift,'prev').value.display='0'; break;
        case 'skip equal shift': remove(pairs.filter(s=>s.line===(py?17:25))[1]); break;
        case 'store': local(store,'curr').value.display='2'; break;
        case 'missing curr': frame(store).locals=frame(store).locals.filter(v=>v.name!=='curr'); break;
        case 'wrong line': shift.line=1; break;
        case 'return line': last.line=py?13:19; break;
        case 'return value': frame(last).returnValue!.display='13'; break;
        case 'return state': local(last,'prev').value.display='0'; break;
        case 'missing return': remove(last); break;
        case 'late write': trace.steps.push(store); break;
      }
      expect(observeFibSpace(4,lang,trace)).toBeUndefined();
    });
  });
}
it.each([-1,8,1.5,NaN])('범위 밖의 입력 %s는 거부한다', n => {
  for (const lang of ['python','c'] as const) expect(fibSpaceCode(n,lang)).toBe('');
});

// 29단계도 28단계의 동일한 내장 프로그램과 워커를 사용한다.
import { checkUpdate, updateQuestions } from '../src/learning/fibUpdatePrediction';

for (const lang of ['python','c'] as const) {
  describe(lang + ' 다음 갱신 예측', () => {
    it.each([0,1,2,3,4,5,6,7])('fib(%i) 각 반복의 입력과 세 답을 실제 실행으로 확인한다', async n => {
      const code=fibSpaceCode(n,lang);
      const trace=await execute(lang,'trace',code,{maxSteps:400});
      expect(trace.ok).toBe(true);
      expect(trace.truncated).toBe(false);
      const questions=updateQuestions(n);
      expect(questions).toHaveLength(Math.max(0,n-1));
      if(n<2) expect(checkUpdate(n,lang,2,{prev:'1',curr:'1',total:'1'},trace)).toBeUndefined();
      for(const [k,q] of questions.entries()){
        const i=k+2;
        expect(q).toEqual({i,prev:fib[k],curr:fib[k+1]});
        const answers={prev:String(fib[i-1]),curr:String(fib[i]),total:String(fib[i])};
        const actual=checkUpdate(n,lang,i,answers,{...trace,stdout:'오답'})!;
        expect(actual).toMatchObject({
          score:3,prev:fib[i-1],curr:fib[i],line:lang==='python'?18:26,
          sum:{left:fib[k],right:fib[k+1],total:fib[i],line:lang==='python'?16:24},
        });
        expect(actual.rows.map(row=>row.actual)).toEqual([fib[i],fib[i-1],fib[i]]);
        for (const key of ['prev','curr','total'] as const) {
          const wrong=checkUpdate(n,lang,i,{...answers,[key]:'0'},trace)!;
          expect(wrong.score).toBe(2);
          expect(wrong.rows.filter(row=>!row.correct).map(row=>row.key)).toEqual([key]);
        }
      }
    });
    it('이후 반복에서 잘린 기록도 부분 채점하지 않는다',async()=>{
      const code=fibSpaceCode(5,lang);
      const trace=await execute(lang,'trace',code);
      const cut=await execute(lang,'trace',code,{maxSteps:trace.steps.length-6});
      expect(cut.truncated).toBe(true);
      expect(checkUpdate(5,lang,2,{total:'1',prev:'1',curr:'1'},cut)).toBeUndefined();
    });
    it('반복 번호, 입력, 언어, 답안, 기록 누락을 검사한다',async()=>{
      const trace=await execute(lang,'trace',fibSpaceCode(5,lang));
      const answers={total:'05',prev:'3',curr:'5'};
      expect(checkUpdate(5,lang,5,answers,trace)?.score).toBe(3);
      for(const i of [0,1,6,2.5,NaN]) expect(checkUpdate(5,lang,i,answers,trace)).toBeUndefined();
      for(const s of ['',' ','-1','1.5','1a','100']) expect(checkUpdate(5,lang,5,{...answers,total:s},trace)).toBeUndefined();
      expect(checkUpdate(6,lang,5,answers,trace)).toBeUndefined();
      expect(checkUpdate(5,lang==='python'?'c':'python',5,answers,trace)).toBeUndefined();
      const damaged=structuredClone(trace);
      const shifts=damaged.steps.filter(s=>s.functionName==='fib_pair' && s.line===(lang==='python'?17:25));
      damaged.steps=damaged.steps.filter(s=>s!==shifts.at(-1));
      expect(checkUpdate(5,lang,2,answers,damaged)).toBeUndefined();
    });
  });
}
it.each([-1,8,2.3,Infinity,NaN])('허용 범위 밖의 %s에는 문제를 내지 않는다', n=>{
  expect(updateQuestions(n)).toEqual([]);
});
