import path from 'node:path';
import { afterAll, beforeAll, vi } from 'vitest';
import { traceJavaScript } from '../../src/engines/js/trace';
import type { Language } from '../../src/types/ide';
import type { TraceResult } from '../../src/types/trace';

/** 앱과 같은 워커로 추적한다. 메시지 통로와 설치 경로만 바꾼다. */
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: TraceResult; error?: string }, serial = 0;
export function useTraceEngines() {
  beforeAll(async () => {
    vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' } } });
    vi.stubGlobal('self', { postMessage(message: typeof reply) { if (!['status', 'prepared'].includes(message.type)) reply = message; } });
    await import('../../src/workers/python.worker'); handlers.set('python', self.onmessage as never);
    await import('../../src/workers/c.worker'); handlers.set('c', self.onmessage as never);
  });
  afterAll(() => { vi.unstubAllGlobals(); });
}
export async function traceCode(language: Language, code: string, stdin = ''): Promise<TraceResult> {
  if (language === 'javascript') return { ...await traceJavaScript({ filename: 'main.js', stdin, files: { 'main.js': code }, onRejection: () => () => {} }), executionTimeMs: 0 };
  const filename = language === 'c' ? 'main.c' : 'main.py', id = String(++serial);
  await handlers.get(language)!({ data: { type: 'trace', id, baseUrl: path.resolve('node_modules'), filename, code, stdin, files: { [filename]: code } } });
  if (reply?.id !== id || reply.type !== 'trace-result') throw new Error(reply?.error ?? '추적하지 못했습니다.');
  return reply.result;
}
