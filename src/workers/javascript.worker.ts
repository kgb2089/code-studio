/// <reference lib="webworker" />
import { openInput } from '../engines/inputChannel';
import { runJavaScript, type RunOptions } from '../engines/js/runner';
import { shutDoors } from '../engines/js/sandbox';
import { traceJavaScript } from '../engines/js/trace';
import type { ExecutionResult } from '../types/ide';

interface RunRequest {
  type: 'init' | 'run' | 'trace';
  id: string;
  baseUrl: string;
  code?: string;
  filename?: string;
  files?: Record<string, string>;
  stdin?: string;
  interactive?: boolean;
  maxOutputBytes?: number;
  maxSteps?: number;
  breakpoints?: number[];
  conditions?: Record<number, string>;
}

const post = self.postMessage.bind(self);
const listen = self.addEventListener.bind(self), unlisten = self.removeEventListener.bind(self);

/**
 * Safari는 eval로 만든 코드의 오류에 파일과 줄을 적지 않는다. 스크립트 파일처럼 불러오면 두 브라우저 모두 정확한 줄을 알려 준다.
 * 개발 서버의 워커는 모듈이라 importScripts를 쓸 수 없어 eval을 쓴다.
 */
function scriptLoader() {
  if (import.meta.env.DEV || typeof importScripts !== 'function') return;
  const load = importScripts.bind(self), File = Blob, make = URL.createObjectURL.bind(URL), drop = URL.revokeObjectURL.bind(URL), scope = self as unknown as Record<string, unknown>;
  const front = '__cs_give(';
  return (source: string) => {
    const url = make(new File([`${front}${source})`], { type: 'text/javascript' }));
    let value: unknown;
    scope.__cs_give = (given: unknown) => { value = given; };
    try { load(url); } finally { delete scope.__cs_give; drop(url); }
    return { value, url, shift: front.length };
  };
}

// 사용자의 코드가 전역을 바꿀 수 있어 실행 한 번마다 새 워커를 쓴다. 앱이 결과를 받으면 이 워커를 끝낸다.
listen('message', async event => {
  const msg = (event as MessageEvent<RunRequest>).data;
  if (!msg || typeof msg.id !== 'string') return;
  event.stopImmediatePropagation();
  if (msg.type === 'init') { post({ type: 'init-result', id: msg.id, ok: true }); return; }
  try {
    const filename = msg.filename || 'main.js', files = { ...msg.files, [filename]: msg.code ?? msg.files?.[filename] ?? '' };
    const input = openInput(msg), now = performance.now.bind(performance);
    const evaluate = scriptLoader();
    shutDoors();
    post({ type: 'prepared', id: msg.id });
    const start = now(), spent = () => Math.round(now() - start - (input?.waitedMs ?? 0));
    const options: RunOptions = {
      filename, files, stdin: msg.stdin ?? '', maxOutput: msg.maxOutputBytes, install: self as unknown as Record<string, unknown>, now,
      ...(evaluate ? { evaluate } : {}),
      ...(input ? { ask: (stdout: string, stderr: string) => input.next(stdout, stderr) } : {}),
      onRejection: fail => { const hear = (each: Event) => { each.preventDefault(); fail((each as PromiseRejectionEvent).reason); }; listen('unhandledrejection', hear); return () => unlisten('unhandledrejection', hear); },
    };
    if (msg.type === 'trace') {
      const traced = await traceJavaScript({ ...options, maxSteps: msg.maxSteps, breakpoints: msg.breakpoints, conditions: msg.conditions });
      post({ type: 'trace-result', id: msg.id, result: { ...traced, preparationTimeMs: 0, executionTimeMs: spent() } });
      return;
    }
    const outcome = await runJavaScript(options);
    const { error: _error, ...rest } = outcome;
    const result: ExecutionResult = { language: 'javascript', ...rest, preparationTimeMs: 0, executionTimeMs: spent() };
    post({ type: 'run-result', id: msg.id, result });
  } catch (err) {
    post({ type: 'error', id: msg.id, error: err instanceof Error ? err.message : String(err) });
  }
});
