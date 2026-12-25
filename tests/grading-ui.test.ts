// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import type { ExecutionResult, TestCase } from '../src/types/ide';

let editor: { onRunShortcut(): void; onTraceShortcut(): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => {
  editor = props;
  return null;
} }));
vi.mock('../src/storage/db', async (original) => ({
  ...await original<typeof db>(),
  loadWorkspaceState: vi.fn(),
  saveSession: vi.fn(async () => true),
  saveLayout: vi.fn(async () => true),
}));

let root: Root;
let host: HTMLElement;
const button = (text: string) => [...host.querySelectorAll('button')].find(b => b.textContent?.startsWith(text))!;
const click = async (el: HTMLElement) => act(async () => el.click());
const grade = () => click(button('전체 실행 및 채점'));
const output = (stdout: string, ok = true): ExecutionResult => ({
  language: 'python', ok, stdout, stderr: ok ? '' : '오류', exitCode: ok ? 0 : 1,
  diagnostics: [], executionTimeMs: 7,
});
const testCase = (id: string, expectedOutput = ''): TestCase => ({ id, name: id, expectedOutput, input: id });

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

async function mount(cases = [testCase('첫째'), testCase('둘째')]) {
  const initial = createInitialData();
  initial.session.testCases = cases;
  vi.mocked(db.loadWorkspaceState).mockResolvedValue({ ...initial, settings: DEFAULT_SETTINGS });
  await act(async () => root.render(React.createElement(App)));
  await click(button('테스트 케이스'));
}

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  ['', 'unexpected', 'FAIL'],
  ['', '', 'PASS'],
  ['  \n', '\r\n', 'PASS'],
  ['  ', '0', 'FAIL'],
  ['가\n나', '가  \r\n나\n', 'PASS'],
  ['1 2', '1  2', 'FAIL'],
])('기대값 %j와 출력 %j의 판정은 %s', async (expected, actual, result) => {
  vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(output(actual));
  await mount([testCase('기존 사례', expected)]);
  await grade();
  expect(host.textContent).toContain(result + ' · 7ms');
});

it('비교 생략은 통과 수에서 제외하고 기존 기대값과 실제 출력을 보존한다', async () => {
  vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(output('실제값'));
  await mount([testCase('사례', '원래값')]);
  const skip = host.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  await click(skip);
  await grade();
  expect(host.textContent).toContain('비교 생략 · 7ms');
  expect(host.textContent).toContain('실제값');
  expect(host.textContent).toContain('통과 0건');
  expect(vi.mocked(db.saveSession).mock.lastCall![0].testCases![0]).toMatchObject({
    skipOutputCheck: true, expectedOutput: '원래값',
  });
  await click(skip);
  expect(host.textContent).not.toContain('비교 생략 · 7ms');
  await grade();
  expect(host.textContent).toContain('FAIL · 7ms');
});

it('출력 비교를 생략해도 실행 오류를 표시한다', async () => {
  vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(output('', false));
  await mount([{ ...testCase('저장된 사례'), skipOutputCheck: true }]);
  await grade();
  expect(host.textContent).toContain('ERROR');
});

function delayedRun() {
  let finish!: (res: ExecutionResult) => void;
  const promise = new Promise<ExecutionResult>(resolve => { finish = resolve; });
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(output('')).mockReturnValueOnce(promise);
  return { run, finish };
}

function key(key: string, shiftKey = false) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: key === 'Enter', shiftKey, cancelable: true }));
}

it('채점 중 전역·편집기 단축키와 재채점 요청이 워커를 재사용하지 않는다', async () => {
  const { run, finish } = delayedRun();
  const trace = vi.spyOn(RuntimeController.prototype, 'traceCode').mockImplementation(() => new Promise(() => {}));
  await mount();
  await grade();
  await act(async () => {
    key('Enter');
    key('Enter', true);
    editor.onRunShortcut();
    editor.onTraceShortcut();
  });
  expect(run).toHaveBeenCalledTimes(1);
  expect(trace).not.toHaveBeenCalled();
  expect(button('중단')).toBeDefined();
  expect(button('채점 중').disabled).toBe(true);
  expect(button('케이스 추가').disabled).toBe(true);
  expect(button('내 코드 시뮬레이션 시작').disabled).toBe(true);
  await act(async () => finish(output('')));
  expect(run).toHaveBeenCalledTimes(2);
  expect(host.textContent).toContain('통과 2건');
});

it.each(['Escape', '중단'])('%s로 채점 취소 후 이전 응답이 새 실행을 덮거나 다음 사례를 시작하지 않는다', async how => {
  const { run, finish } = delayedRun();
  const stop = vi.spyOn(RuntimeController.prototype, 'stop');
  await mount();
  await grade();
  await click(button('C17'));
  if (how === 'Escape') await act(async () => key('Escape'));
  else await click(button('중단'));
  expect(stop).toHaveBeenCalledWith('python');
  expect(host.textContent).toContain('채점을 중단');
  let done!: (res: ExecutionResult) => void;
  run.mockReturnValueOnce(new Promise(resolve => { done = resolve; }));
  await act(async () => { editor.onRunShortcut(); });
  await act(async () => finish(output('이전 응답')));
  expect(run).toHaveBeenCalledTimes(2);
  expect(button('중단')).toBeDefined();
  expect(host.textContent).not.toContain('채점 결과 ·');
  await act(async () => done(output('새 결과')));
  expect(host.textContent).toContain('새 결과');
});

it('같은 이벤트에서 중복 실행과 추적 요청을 한 번만 받는다', async () => {
  const { run, finish } = delayedRun();
  const trace = vi.spyOn(RuntimeController.prototype, 'traceCode').mockImplementation(() => new Promise(() => {}));
  await mount();
  await act(async () => {
    editor.onRunShortcut();
    editor.onRunShortcut();
    key('Enter', true);
  });
  expect(run).toHaveBeenCalledTimes(1);
  expect(trace).not.toHaveBeenCalled();
  await act(async () => finish(output('정상')));
});

it('추적 중 채점과 일반 실행을 차단하고 중단하면 다시 채점할 수 있다', async () => {
  const trace = vi.spyOn(RuntimeController.prototype, 'traceCode').mockImplementation(() => new Promise(() => {}));
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(output(''));
  await mount();
  await act(async () => { editor.onTraceShortcut(); });
  expect(trace).toHaveBeenCalledOnce();
  expect(button('전체 실행 및 채점').disabled).toBe(true);
  await act(async () => { editor.onRunShortcut(); });
  expect(run).not.toHaveBeenCalled();
  await click(button('중단'));
  await grade();
  expect(run).toHaveBeenCalledTimes(2);
});

it.each(['user', 'compile_error'] as const)('%s 응답 뒤 남은 사례를 시작하지 않는다', async reason => {
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue({
    ...output('', false), terminatedReason: reason,
  });
  await mount();
  await grade();
  expect(run).toHaveBeenCalledOnce();
  if (reason === 'user') expect(host.textContent).not.toContain('채점 결과 ·');
  else expect(host.textContent).toContain('미실행 1건');
});

it('채점 중 발생한 예외의 원문과 해설을 보존하고 다시 채점하면 이전 해설을 지운다', async () => {
  const message = 'IndexError: list index out of range';
  vi.spyOn(RuntimeController.prototype, 'runCode')
    .mockResolvedValueOnce({...output('',false),stderr:message,
      diagnostics:[{severity:'error',file:'main.py',line:1,column:1,message}]})
    .mockResolvedValueOnce(output('7'));
  await mount([testCase('예외 확인','7')]);
  await grade();
  expect(host.textContent).toContain(message);
  expect(host.textContent).toContain('요청한 위치에 원소가 없습니다');
  await grade();
  expect(host.textContent).toContain('PASS');
  expect(host.textContent).not.toContain(message);
  expect(host.textContent).not.toContain('오류 해설');
});
