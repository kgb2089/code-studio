// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { RuntimeController } from '../src/engines/runtimeController';

class TestWorker {
  static instances: TestWorker[] = [];
  onmessage!: (event: { data: unknown }) => void;
  onerror!: (event: { message: string }) => void;
  terminate = vi.fn();
  postMessage = vi.fn();
  constructor() { TestWorker.instances.push(this); }
}

const params = {
  language: 'python' as const, code: 'print(1)', filename: 'test.py',
  files: {}, stdin: '', timeoutSec: 5,
};

afterEach(() => {
  TestWorker.instances.length = 0;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('같은 시각에 재시작한 워커는 이전 워커가 보낸 오류와 결과를 무시한다', async () => {
  vi.stubGlobal('Worker', TestWorker);
  vi.useFakeTimers();
  const status = vi.fn();
  const controller = new RuntimeController(status);
  const first = controller.runCode(params);
  const [old] = TestWorker.instances;
  controller.stop('python');
  expect((await first).terminatedReason).toBe('user');
  const next = controller.runCode(params);
  const worker = TestWorker.instances[1];
  const { id } = worker.postMessage.mock.calls[0][0];
  old.onmessage({ data: { type: 'status', phase: 'ready' } });
  old.onmessage({ data: { type: 'run-result', id, result: { stdout: '이전' } } });
  old.onerror({ message: '이전 워커 오류' });
  expect(status).not.toHaveBeenCalled();
  expect(worker.terminate).not.toHaveBeenCalled();
  worker.onmessage({ data: { type: 'run-result', id, result: { stdout: '새 결과' } } });
  expect((await next).stdout).toBe('새 결과');
  controller.dispose();
});

it('종료 시 진행 중인 워커의 타이머와 응답 대기를 정리한다', async () => {
  vi.stubGlobal('Worker', TestWorker);
  vi.useFakeTimers();
  const controller = new RuntimeController();
  const trace = controller.traceCode({ ...params, maxSteps: 10 });
  controller.dispose();
  expect(vi.getTimerCount()).toBe(0);
  expect((await trace).ok).toBe(false);
  expect(TestWorker.instances[0].terminate).toHaveBeenCalledOnce();
});

it.each(['run','trace'])('사전 준비와 %s 요청이 워커 한 개를 공유하고 준비 후 실행 제한을 적용한다', async type => {
  vi.stubGlobal('Worker', TestWorker);
  vi.useFakeTimers();
  const controller = new RuntimeController();
  const preparing = controller.initEngine('python');
  const job = type === 'run' ? controller.runCode(params) : controller.traceCode({...params, maxSteps: 10});
  expect(TestWorker.instances).toHaveLength(1);
  const [worker] = TestWorker.instances;
  const [[init],[run]] = worker.postMessage.mock.calls;
  vi.advanceTimersByTime(6000);
  expect(worker.terminate).not.toHaveBeenCalled();
  worker.onmessage({ data: { type: 'init-result', id: init.id } });
  await preparing;
  worker.onmessage({ data: { type: 'prepared', id: run.id } });
  vi.advanceTimersByTime(4999);
  expect(worker.terminate).not.toHaveBeenCalled();
  worker.onmessage({ data: { type: 'prepared', id: run.id } });
  vi.advanceTimersByTime(1);
  expect((await job).stderr).toContain('초과');
  expect(worker.terminate).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('준비가 멈추면 120초에 중단하고 다시 실행할 수 있다', async () => {
  vi.stubGlobal('Worker', TestWorker);
  vi.useFakeTimers();
  const controller = new RuntimeController();
  const job = controller.runCode(params);
  vi.advanceTimersByTime(120000);
  expect((await job).stderr).toContain('엔진 준비');
  const next = controller.runCode(params);
  expect(TestWorker.instances).toHaveLength(2);
  controller.dispose();
  expect((await next).terminatedReason).toBe('user');
});
