import path from 'node:path';
import { afterAll, beforeAll, expect, vi } from 'vitest';
import type { DeepLab } from '../../src/learning/labs/types';
import type { ExecutionResult, Language } from '../../src/types/ide';

const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult; error?: string };
let serial = 0;

/** 앱과 같은 워커·WASM으로 실습의 코드를 실행한다. 브라우저 메시지 통로와 설치 경로만 대체한다. */
export function useLabEngines() {
  beforeAll(async () => {
    vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
      python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
    } });
    vi.stubGlobal('self', { postMessage(msg: typeof reply) {
      if (!['status', 'prepared'].includes(msg.type)) reply = msg;
    } });
    await import('../../src/workers/python.worker');
    handlers.set('python', self.onmessage as never);
    await import('../../src/workers/c.worker');
    handlers.set('c', self.onmessage as never);
  });
  afterAll(() => vi.unstubAllGlobals());
}
export async function runCode(language: Language, code: string) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: { type: 'run', id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '', files: { [filename]: code } } });
  expect(reply.id).toBe(id);
  expect(reply.type, reply.error).toBe('run-result');
  return reply.result;
}
export function read<T>(lab: DeepLab<T>, raw: string): T {
  const input = lab.parse(raw);
  if (typeof input === 'string') throw new Error(`${raw}: ${input}`);
  return input;
}
/** 실습이 계산한 출력과 실제 두 언어 프로그램의 출력을 대조한다. C17은 경고도 없어야 한다. */
export async function checkCode<T>(lab: DeepLab<T>, raw: string, mode: string) {
  const input = read(lab, raw);
  const { output } = lab.build(input, mode);
  for (const language of ['python', 'c'] as const) {
    const result = await runCode(language, lab.code(input, mode, language));
    expect(result.ok, `${mode} ${language} ${raw}\n${result.stderr}`).toBe(true);
    expect(result.compileOutput ?? '', `${mode} ${raw}`).toBe('');
    expect(result.stdout.trimEnd().split('\n'), `${mode} ${language} ${raw}`).toEqual(output);
  }
}
/** 단계의 설명, 예측 문제와 보기가 빠짐없이 갖춰졌는지 확인한다. */
export function checkSteps<T>(lab: DeepLab<T>, raw: string, mode: string) {
  const { steps } = lab.build(read(lab, raw), mode);
  expect(steps.length).toBeGreaterThan(1);
  for (const [i, step] of steps.entries()) {
    expect(step.text.length, `${mode} ${i}`).toBeGreaterThan(3);
    expect(step.text).not.toMatch(/undefined|NaN|null/);
    if (!step.ask) continue;
    expect(step.ask.options.length, step.ask.question).toBeGreaterThan(1);
    expect(new Set(step.ask.options).size).toBe(step.ask.options.length);
    expect(step.ask.options[step.ask.answer], step.ask.question).toBeTruthy();
    expect(i, '마지막 단계에는 물을 것이 없다.').toBeLessThan(steps.length - 1);
  }
  return steps;
}
/** 같은 씨앗이면 같은 수를 만드는 난수 */
export function random(seed: number) {
  let state = seed * 2654435761 >>> 0 || 1;
  return (limit: number) => { state ^= state << 13; state >>>= 0; state ^= state >>> 17; state ^= state << 5; state >>>= 0; return state % limit; };
}
