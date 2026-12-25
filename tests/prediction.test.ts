import { predictionLesson, observePrediction, comparePrediction } from "../src/learning/prediction";
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';
import { memoryExamples } from "../src/learning/memory";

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


for (const lang of ['python','c'] as const) {
  const py = lang === 'python';
  for (const variant of [false, true]) {
    const lesson = predictionLesson(lang, memoryExamples[0], variant);
    const [x,y] = variant ? [15,15] : [12,20];
    const cases = py ? [[3,x,x,true], [4,x,y,false]] : [[9,x,x,true], [10,x,0,false], [12,x,y,false]];
    describe(lang + (variant ? ' 응용' : ' 기본'), () => {
      let trace: TraceResult;
      beforeAll(async () => { trace = await execute(lang, 'trace', lesson.code); });
      it('일반 실행·추적 결과가 같고 선택지에 모든 값이 있다',async () => {
        const run = await execute(lang, 'run', lesson.code);
        for (const r of [run, trace]) expect(r).toMatchObject({ok:true,exitCode:0,stdout:x+' '+y+'\n'});
        expect(lesson.choices).toEqual([...new Set([0,variant ? 7 : 10,x,y])]);
        expect(lesson.questions).toHaveLength(cases.length);
        if (!variant) expect(lesson.code).toBe(memoryExamples[0][lang]);
      });
      cases.forEach(([line,a,b,same], i) => it(line+'행 직후의 값과 참조를 독립적으로 대조한다', () => {
        const q = lesson.questions[i];
        expect(q.line).toBe(line);
        const result = observePrediction(lesson,q,trace)!;
        expect(result).toMatchObject({line:Number(line)+Number(py),values:[a,b],same});
        expect(comparePrediction(result,[Number(a),Number(b)],!!same).correct).toBe(true);
        expect(comparePrediction(result,[Number(a),Number(b)],!same)).toEqual({correct:false,matches:[true,true],relation:false});
        expect(comparePrediction(result,[Number(a)+1,Number(b)],!!same)).toEqual({correct:false,matches:[false,true],relation:true});
      }));
    });
  }
  describe(lang+' 함수 반환', () => {
    const lesson = predictionLesson(lang, memoryExamples[1], false);
    const q = lesson.questions[0];
    let trace: TraceResult;
    beforeAll(async () => { trace = await execute(lang,'trace',lesson.code); });
    it('일반 실행과 추적의 출력이 같고 saved와 box가 한 대상을 가리킨다', async () => {
      const run = await execute(lang,'run',lesson.code);
      expect(lesson.code).toBe(memoryExamples[1][lang]);
      for (const r of [run,trace]) expect(r).toMatchObject({ok:true,exitCode:0,stdout:'42\n'});
      const seen = observePrediction(lesson,q,trace)!;
      expect(seen).toMatchObject({values:[42],same:true,line:py?6:13});
      expect(seen.targets[0]).toEqual(seen.targets[1]);
      expect(comparePrediction(seen,[42],true).correct).toBe(true);
      expect(comparePrediction(seen,[],true).correct).toBe(false);
    });
    it('표준 출력이나 고정 해설 대신 실제 대상에서 값을 읽는다', () => {
      const copy = structuredClone(trace);
      const step = copy.steps.find(s => s.event==='line' && s.line===(py?6:13))!;
      const heap = step.heap[0];
      if (py) heap.fields!.value.raw = 31;
      else heap.items![0].raw = 31;
      expect(observePrediction(lesson,q,copy)?.values).toEqual([31]);
    });
    it('값이 그대로여도 대상의 번호가 바뀌면 다른 대상으로 본다', () => {
      const copy = structuredClone(trace);
      const step = copy.steps.find(s => s.event==='line' && s.line===(py?6:13))!;
      if (py) step.globals[0].value.targetAddress = step.heap[0].address = 'py_new';
      else step.heap[0].allocationId = 9;
      expect(observePrediction(lesson,q,copy)).toMatchObject({values:[42],same:false});
    });
    it.each(['ok','exit','stop','limit','language','simulation','return','ambiguous','missing','freed','uncertain','memoryLimit','value'] as const)
    ('불완전하거나 잘못된 기록은 판정하지 않는다 · %s', (kind) => {
      const copy = structuredClone(trace);
      const step = copy.steps.find(s => s.event==='line' && s.line===(py?6:13))!;
      switch(kind) {
        case 'ok': copy.ok=false; break;
        case 'exit': copy.exitCode=1; break;
        case 'stop': copy.terminatedReason='user'; break;
        case 'limit': copy.truncated=true; break;
        case 'language': copy.language=py?'c':'python'; break;
        case 'simulation': Object.assign(copy,{isRealExecution:false}); break;
        case 'return': copy.steps=copy.steps.filter(s => s.event!=='return'); break;
        case 'ambiguous': copy.steps.push(step); break;
        case 'missing': step.heap=[]; break;
        case 'freed': step.heap[0].freed=true; break;
        case 'uncertain': step.heap[0].uncertain=true; break;
        case 'memoryLimit': step.memoryLimited=true; break;
        case 'value': step.heap[0].items=undefined; step.heap[0].fields=undefined; break;
      }
      expect(observePrediction(lesson,q,copy)).toBeUndefined();
    });
  });
}
