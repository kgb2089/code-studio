import path from 'node:path';
import { afterAll, beforeAll, vi } from 'vitest';
import type { ExecutionResult, Language } from '../../src/types/ide';

const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { type: string; result: ExecutionResult; error?: string }, serial = 0;

/** 앱과 같은 워커로 표준 입력이 있는 코드를 실행한다. */
export function useInputEngines() {
  beforeAll(async () => {
    vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' } } });
    vi.stubGlobal('self', { postMessage(msg: typeof reply) { if (!['status', 'prepared'].includes(msg.type)) reply = msg; } });
    await import('../../src/workers/python.worker'); handlers.set('python', self.onmessage as never);
    await import('../../src/workers/c.worker'); handlers.set('c', self.onmessage as never);
  });
  afterAll(() => vi.unstubAllGlobals());
}
export async function runInput(language: Language, code: string, stdin: string): Promise<ExecutionResult> {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  await handlers.get(language)!({ data: { type: 'run', id: String(++serial), baseUrl: path.resolve('node_modules'), filename, code, stdin, files: { [filename]: code } } });
  if (reply.type !== 'run-result') throw new Error(reply.error);
  return reply.result;
}
