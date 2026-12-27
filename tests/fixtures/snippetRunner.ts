import path from 'node:path';
import { afterAll, beforeAll, expect, vi } from 'vitest';
import { snippetFiles } from '../../src/learning/grammar/listing';
import type { ExecutionResult, Language } from '../../src/types/ide';

const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult; error?: string };
let serial = 0;

/** 앱과 같은 워커·WASM에서 표준 입력을 주고 짧은 코드를 실행한다. */
export function useSnippetEngines() {
  beforeAll(async () => {
    vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' } } });
    vi.stubGlobal('self', { postMessage(msg: typeof reply) { if (!['status', 'prepared'].includes(msg.type)) reply = msg; } });
    await import('../../src/workers/python.worker');
    handlers.set('python', self.onmessage as never);
    await import('../../src/workers/c.worker');
    handlers.set('c', self.onmessage as never);
  });
  afterAll(() => vi.unstubAllGlobals());
}
export async function runSnippet(language: Language, code: string, stdin = '') {
  const start = snippetFiles(code, language === 'c' ? 'main.c' : 'main.py'), id = String(++serial);
  await handlers.get(language)!({ data: { type: 'run', id, baseUrl: path.resolve('node_modules'), ...start, stdin } });
  expect(reply.id).toBe(id);
  expect(reply.type, reply.error).toBe('run-result');
  return reply.result;
}
