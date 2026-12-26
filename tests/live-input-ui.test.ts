// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController, type InputRequest } from '../src/engines/runtimeController';
import type { ExecutionResult, FileNode } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

let editor: { activeFile: FileNode; onChangeContent: (id: string, code: string) => void; isFullscreen: boolean; onToggleFullscreen: () => void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return React.createElement('input', { 'aria-label': '편집기' }); } }));

let root: Root | undefined;
let host: HTMLElement;
const posted: { type: string; key: string; text: string | null }[] = [];
const button = (text: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === text || el.title === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const box = () => host.querySelector<HTMLTextAreaElement>('textarea[aria-label="프로그램에 보낼 입력"]');
const screen = () => host.querySelector('pre[aria-label="지금까지의 출력"]')?.textContent;
const change = (el: HTMLTextAreaElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const key = (init: KeyboardEventInit & { keyCode?: number }) => act(async () => { box()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init })); });
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const result = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...extra });

/** 진짜 워커 대신 두 번 묻는 프로그램 */
const sent: (string | null)[] = [];
function program(params: { onInput?: (request: InputRequest) => void }, extra: object = {}) {
  return new Promise<never>(resolve => {
    const finish = () => resolve({ ...result(`이름: 안녕 ${sent[0]?.trim()}\n수: ${sent[1]?.trim()}!\n`), isRealExecution: true, steps: [], warnings: [], ...extra } as never);
    if (!params.onInput) { resolve({ ...result('묻지 않음\n'), isRealExecution: true, steps: [], warnings: [] } as never); return; }
    params.onInput({ stdout: '이름: ', stderr: '', send: first => { sent.push(first);
      params.onInput!({ stdout: `이름: 안녕 ${first?.trim()}\n수: `, stderr: '', send: second => { sent.push(second); finish(); } }); } });
  });
}
function connect(controller: unknown = { postMessage: (message: typeof posted[number]) => posted.push(message) }) {
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(new EventTarget(), { controller, ready: new Promise(() => {}), getRegistration: async () => undefined }) });
}
async function mount(stdin = '') {
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, stdin });
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root!.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear(); sent.length = posted.length = 0;
  host = document.createElement('div'); document.body.appendChild(host);
  connect();
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = undefined;
  host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  delete (navigator as { serviceWorker?: unknown }).serviceWorker;
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
});

describe('실행 중 입력', () => {
  it('표준 입력이 비어 있으면 물어보고, 보낸 입력을 출력 사이에 보여 준 뒤 이어서 실행한다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await click(button('실행'));
    expect(run.mock.calls[0][0]).toMatchObject({ stdin: '' });
    expect(screen()).toBe('이름: '); expect(document.activeElement).toBe(box()); expect(host.textContent).toContain('입력 대기 중');
    await change(box()!, '민지'); await key({});
    expect(sent).toEqual(['민지\n']); expect(screen()).toBe('이름: 입력 민지\n안녕 민지\n수: '); expect(box()!.value).toBe('');
    await change(box()!, '7'); await click(button('보내기'));
    expect(sent).toEqual(['민지\n', '7\n']); expect(box()).toBeNull(); expect(host.textContent).not.toContain('입력 대기 중');
    expect([...host.querySelectorAll('[data-input]')].map(el => el.textContent)).toEqual(['입력 민지\n', '입력 7\n']);
    expect([...host.querySelectorAll('pre')].at(-1)!.textContent).toBe('이름: 입력 민지\n안녕 민지\n수: 입력 7\n7!\n');
  });
  it('한글 조합 중의 Enter와 Shift+Enter는 보내지 않고 빈 줄과 여러 줄은 그대로 보낸다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await click(button('실행'));
    await change(box()!, '한'); await key({ isComposing: true }); await key({ keyCode: 229 }); await key({ shiftKey: true });
    expect(sent).toEqual([]);
    await change(box()!, '1\n2 3\n'); await key({}); await key({});
    expect(sent).toEqual(['1\n2 3\n', '\n']);
  });
  it('입력 끝을 보내면 출력에 표시하고 옮길 입력에는 넣지 않는다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await click(button('실행')); await change(box()!, 'a'); await key({}); await click(button('입력 끝'));
    expect(sent).toEqual(['a\n', null]); expect(host.textContent).toContain('(입력 끝)');
    await click(button('입력한 값을 표준 입력에 넣기 →'));
    expect(host.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('a\n');
  });
  it('기다리는 중에 중단하면 그때까지의 출력과 입력을 남기고 다시 실행할 수 있다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    const stop = vi.spyOn(RuntimeController.prototype, 'stop');
    await mount(); await click(button('실행')); await change(box()!, '민지'); await key({});
    await click(button('실행 강제 중단'));
    expect(stop).toHaveBeenCalled(); expect(box()).toBeNull(); expect(host.textContent).toContain('중단됨');
    expect([...host.querySelectorAll('pre')].at(-1)!.textContent).toBe('이름: 입력 민지\n안녕 민지\n수: ');
    sent.length = 0; await click(button('실행')); expect(screen()).toBe('이름: ');
  });
  it('시간을 넘겨 멈추면 마지막으로 본 출력을 남긴다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(params => program(params, { ok: false, stdout: '', stderr: '시간 제한', terminatedReason: 'timeout', exitCode: null }));
    await mount(); await click(button('실행')); for (const text of ['a', 'b']) { await change(box()!, text); await key({}); }
    expect(host.textContent).toContain('시간 초과'); expect(host.textContent).toContain('이름: 입력 a\n안녕 a\n수: 입력 b\n');
  });
  it('추적도 물어보고, 수정 전후 비교는 앞 실행의 입력을 뒤 실행에 그대로 쓴다', async () => {
    const trace = vi.spyOn(RuntimeController.prototype, 'traceCode').mockImplementation(params => program(params) as Promise<TraceResult>);
    await mount(); await click(button('실행 추적')); for (const text of ['a', 'b']) { await change(box()!, text); await key({}); }
    expect(box()).toBeNull(); expect(sent).toEqual(['a\n', 'b\n']);
    sent.length = 0; await act(async () => editor.onChangeContent(editor.activeFile.id, 'print(input())'));
    const compare = [...host.querySelectorAll('button')].find(el => /비교.*실행|둘 다 실행|비교하기/.test(el.textContent ?? ''));
    expect(compare, [...host.querySelectorAll('button')].map(b => b.textContent).join('|')).toBeDefined();
    await click(compare!); trace.mockClear();
    for (const text of ['c', 'd']) if (box()) { await change(box()!, text); await key({}); }
    expect(sent).toEqual(['c\n', 'd\n', 'c\n', 'd\n']); expect(box()).toBeNull();
  });
  it('전체 화면으로 보던 편집기에서 실행해도 입력칸이 나온다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await act(async () => editor.onToggleFullscreen()); expect(editor.isFullscreen).toBe(true);
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true })); });
    expect(editor.isFullscreen).toBe(false); expect(box()).not.toBeNull();
  });
});

describe('적어 둔 표준 입력과 함께', () => {
  it('적어 둔 값이 있으면 묻지 않고, 결과에서 고르면 값을 지우지 않은 채 물어본다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount('5\n'); await act(async () => editor.onChangeContent(editor.activeFile.id, 'print(input())')); await click(button('실행'));
    expect(run.mock.calls[0][0].stdin).toBe('5\n'); expect(run.mock.calls[0][0].onInput).toBeUndefined(); expect(box()).toBeNull();
    expect(host.textContent).toContain('표준 입력에 적어 둔 값을 사용했습니다.');
    await click(button('다음부터 실행 중에 입력하기')); await click(button('실행'));
    expect(run.mock.calls[1][0].stdin).toBe(''); expect(box()).not.toBeNull();
    await click(button('실행 강제 중단')); await click(button('표준 입력 (stdin)'));
    expect(host.querySelector('textarea')!.value).toBe('5\n'); expect(button('실행 중에 물어보기').getAttribute('aria-pressed')).toBe('true');
    await click(button('적어 둔 값 쓰기')); await click(button('실행')); expect(run.mock.calls[2][0].stdin).toBe('5\n');
  });
  it('입력을 읽지 않는 코드에는 안내하지 않는다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount('5\n'); await act(async () => editor.onChangeContent(editor.activeFile.id, 'print(1)')); await click(button('실행'));
    expect(host.textContent).not.toContain('적어 둔 값을 사용했습니다');
  });
  it('직접 적은 값이 있으면 확인한 뒤에만 보낸 입력으로 바꾸고, 그 뒤에는 묻지 않는다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount('내 입력\n'); await click(button('표준 입력 (stdin)')); await click(button('실행 중에 물어보기')); await click(button('실행'));
    for (const text of ['a', 'b']) { await change(box()!, text); await key({}); }
    await click(button('입력한 값을 표준 입력에 넣기 →')); expect(host.textContent).toContain('표준 입력을 바꿀까요?');
    await click(button('바꾸기')); expect(host.querySelector('textarea')!.value).toBe('a\nb\n');
    await click(button('실행')); expect(run.mock.calls.at(-1)![0].stdin).toBe('a\nb\n');
  });
  it('채점은 표준 입력이 비어 있어도 묻지 않는다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await click(button('테스트 케이스')); await click(button('전체 실행 및 채점'));
    expect(run.mock.calls.length).toBeGreaterThan(0); for (const [params] of run.mock.calls) expect(params.onInput).toBeUndefined();
    expect(box()).toBeNull();
  });
  it('기다릴 수 없는 환경에서는 지금까지처럼 동작하고 그렇게 안내한다', async () => {
    connect(null);
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await click(button('실행')); expect(run.mock.calls[0][0].onInput).toBeUndefined(); expect(box()).toBeNull();
    await click(button('표준 입력 (stdin)')); expect(host.textContent).toContain('실행 전에 입력할 값을 미리 작성하세요.'); expect(host.textContent).not.toContain('물어봅니다');
  });
  it('저장하는 자료와 백업의 필드는 그대로다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount('5\n'); const before = Object.keys((await db.loadWorkspaceState()).session).sort();
    await click(button('표준 입력 (stdin)')); await click(button('실행 중에 물어보기')); await click(button('실행'));
    for (const text of ['비밀', 'b']) { await change(box()!, text); await key({}); }
    await act(async () => { await new Promise(r => setTimeout(r, 900)); });
    const state = await db.loadWorkspaceState();
    expect(Object.keys(state.session).sort()).toEqual(before); expect(JSON.stringify(state)).not.toContain('비밀'); expect(JSON.stringify(localStorage)).not.toContain('비밀');
  });
});

describe('화면 키보드', () => {
  const viewport = (height: number) => act(async () => {
    const vv = window.visualViewport as unknown as EventTarget & { height: number }; vv.height = height; vv.dispatchEvent(new Event('resize'));
  });
  beforeEach(() => { Object.defineProperty(window, 'visualViewport', { configurable: true, value: Object.assign(new EventTarget(), { height: window.innerHeight, width: window.innerWidth }) }); });
  it('아래 패널에 글을 쓰는 동안에는 키보드가 올라와도 입력칸을 없애지 않는다', async () => {
    await mount('5\n'); await click(button('표준 입력 (stdin)'));
    const area = host.querySelector('textarea')!; await act(async () => area.focus());
    await viewport(400); expect(host.querySelector('textarea')).toBe(area); expect(document.activeElement).toBe(area);
    await act(async () => host.querySelector<HTMLInputElement>('[aria-label="편집기"]')!.focus());
    expect(host.querySelector('textarea')).toBeNull();
  });
  it('편집기에서 키보드를 띄운 채 실행해도 입력을 물어보면 패널이 나온다', async () => {
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
    await mount(); await act(async () => host.querySelector<HTMLInputElement>('[aria-label="편집기"]')!.focus()); await viewport(400);
    expect(button('실행 결과')).toBeUndefined();
    await click(button('실행')); expect(box()).not.toBeNull();
  });
});

it('좁은 화면에서는 입력을 주고받는 동안만 오른쪽 화면을 숨기고 없애지는 않는다', async () => {
  const width = window.innerWidth;
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(program);
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
  try {
    await mount(); if (!button('내 코드 시뮬레이션 시작')) await click(button('시각화 패널 토글') ?? button('실행 추적 패널'));
    const start = button('내 코드 시뮬레이션 시작'), panel = () => start.closest('.hidden');
    expect(panel()).toBeNull(); await click(button('실행')); expect(start.isConnected).toBe(true); expect(panel()).not.toBeNull();
    for (const text of ['a', 'b']) { await change(box()!, text); await key({}); }
    expect(start.isConnected).toBe(true); expect(panel()).toBeNull();
  } finally { Object.defineProperty(window, 'innerWidth', { configurable: true, value: width }); }
});
it('입력을 기다리는 동안에는 앞 실행의 결과 표시를 숨긴다', async () => {
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(result('', { ok: false, exitCode: 1 })).mockImplementation(program);
  await mount(); await click(button('실행')); expect(host.textContent).toContain('오류 (1)');
  await click(button('실행')); expect(run).toHaveBeenCalledTimes(2); expect(host.textContent).not.toContain('오류 (1)');
});

describe('컨트롤러', () => {
  class TestWorker {
    static all: TestWorker[] = [];
    onmessage!: (event: { data: unknown }) => void; onerror!: () => void; terminate = vi.fn(); postMessage = vi.fn();
    constructor() { TestWorker.all.push(this); }
    say(data: object) { this.onmessage({ data }); }
  }
  const params = { language: 'python' as const, code: '', filename: 'main.py', files: {}, stdin: '', timeoutSec: 5 };
  beforeEach(() => { TestWorker.all = []; vi.stubGlobal('Worker', TestWorker); vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());
  const begin = (type: 'run' | 'trace') => {
    const controller = new RuntimeController(), onInput = vi.fn<(request: InputRequest) => void>();
    const job = type === 'run' ? controller.runCode({ ...params, onInput }) : controller.traceCode({ ...params, maxSteps: 9, onInput });
    const worker = TestWorker.all.at(-1)!, request = worker.postMessage.mock.calls[0][0];
    expect(request.interactive).toBe(true); worker.say({ type: 'prepared', id: request.id });
    return { controller, onInput, job, worker, id: request.id as string };
  };
  it.each(['run', 'trace'] as const)('%s · 기다리는 동안 시간을 재지 않고 답한 뒤에는 처음부터 다시 잰다', async type => {
    const { onInput, job, worker, id } = begin(type);
    vi.advanceTimersByTime(4000); worker.say({ type: 'input', id, key: 'k0', stdout: '? ', stderr: '' });
    vi.advanceTimersByTime(3_600_000); expect(worker.terminate).not.toHaveBeenCalled();
    expect(onInput.mock.calls[0][0]).toMatchObject({ stdout: '? ', stderr: '' });
    onInput.mock.calls[0][0].send('1\n'); expect(posted).toEqual([{ type: 'INPUT', key: 'k0', text: '1\n' }]);
    worker.say({ type: 'input-done', id, key: 'k0' });
    vi.advanceTimersByTime(4999); expect(worker.terminate).not.toHaveBeenCalled(); expect(posted).toHaveLength(1);
    vi.advanceTimersByTime(1); expect((await job).terminatedReason).toBe('timeout'); expect(vi.getTimerCount()).toBe(0);
  });
  it('받았다고 알릴 때까지 1초마다 다시 보내고, 중단하면 타이머를 모두 정리한다', async () => {
    const { controller, onInput, job, worker, id } = begin('run');
    worker.say({ type: 'input', id, key: 'k0', stdout: '', stderr: '' }); onInput.mock.calls[0][0].send(null);
    vi.advanceTimersByTime(2500); expect(posted.map(m => [m.key, m.text])).toEqual([['k0', null], ['k0', null], ['k0', null]]);
    controller.stop('python'); expect((await job).terminatedReason).toBe('user'); expect(vi.getTimerCount()).toBe(0);
    onInput.mock.calls[0][0].send('늦음'); vi.advanceTimersByTime(3000); expect(posted).toHaveLength(3);
  });
  it('서비스 워커가 맡기 전에 만든 실행 워커는 새로 만들어 쓴다', () => {
    connect(null);
    const controller = new RuntimeController(); void controller.runCode({ ...params, onInput: vi.fn() });
    const [old] = TestWorker.all; const { id, interactive } = old.postMessage.mock.calls[0][0]; expect(interactive).toBeUndefined();
    old.say({ type: 'run-result', id, result: result('') });
    connect(); void controller.runCode(params); expect(TestWorker.all).toHaveLength(1);
    old.say({ type: 'run-result', id: old.postMessage.mock.calls[1][0].id, result: result('') });
    void controller.runCode({ ...params, onInput: vi.fn() }); expect(TestWorker.all).toHaveLength(2); expect(old.terminate).toHaveBeenCalledOnce();
    controller.dispose();
  });
  it('물어보지 않는 실행의 요청은 지금까지와 같다', () => {
    const controller = new RuntimeController(); void controller.runCode(params);
    expect(Object.keys(TestWorker.all[0].postMessage.mock.calls[0][0]).sort()).toEqual(['baseUrl', 'code', 'filename', 'files', 'id', 'stdin', 'type']);
    controller.dispose();
  });
});
