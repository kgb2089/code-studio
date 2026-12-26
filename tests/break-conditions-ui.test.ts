// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EditorView } from '@codemirror/view';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import type { BreakCheck, TraceResult, TraceStep, TraceVariable } from '../src/types/trace';

const code = 'def add(a, b):\n    c = a + b\n    return c\n\ntotal = 0\nfor i in range(3):\n    total = add(total, i)\nprint(total)\n';
const cCode = '#include <stdio.h>\nint main(void) {\n    int n = 3;\n    printf("%d\\n", n);\n    return 0;\n}\n';
let root: Root;
let host: HTMLElement;
let files: string[];

const all = (text: string, scope: ParentNode = host) =>
  [...scope.querySelectorAll('button')].filter(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text);
const button = (text: string, scope?: ParentNode) => all(text, scope)[0];
const click = (el: HTMLElement) => act(async () => el.click());
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const view = () => EditorView.findFromDOM(host.querySelector<HTMLElement>('.cm-editor')!)!;
const cursor = (line: number) => act(async () => view().dispatch({ selection: { anchor: view().state.doc.line(line).from } }));
const key = (el: Element, name: string) => act(async () => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: name, code: name, bubbles: true, cancelable: true }));
});
/** 편집기의 줄에 커서를 두고 F9로 켜고 끈다. */
const mark = async (...lines: number[]) => {
  for (const line of lines) { await cursor(line); await key(view().contentDOM, 'F9'); }
};
const change = (from: number, to: number, insert: string) => act(async () => view().dispatch({ changes: { from, to, insert } }));
const tab = (name: string) => click(button(`${name} 탭 닫기`).parentElement!);
const panel = () => host.querySelector<HTMLElement>('section[aria-label="중단점"]');
const rows = () => [...panel()!.querySelectorAll('li')].map(li => li.querySelector('button, span')!.textContent);
const runButton = (n: number) => button(`중단점 ${n}개로 실행`);

const value = (name: string, display: string, extra: Partial<TraceVariable> = {}): TraceVariable => ({
  name, changed: false, value: { type: 'int', kind: 'primitive', display }, ...extra });
const step = (index: number, line: number, frames: [string, number, TraceVariable[]][], extra: Partial<TraceStep> = {}): TraceStep => ({
  index, line, event: 'line', functionName: frames.at(-1)![0],
  frames: frames.map(([functionName, at, locals], i) => ({ id: `f${i}`, functionName, line: at, locals })),
  globals: [], heap: [], stdout: '', ...extra });
const steps = [0, 1, 3].map((total, i) => step(i, 2, [
  ['<전역>', 7, [value('total', String(i))]],
  ['add', 2, [value('a', String(total), i ? { changed: true, previousDisplay: String([0, 0, 1][i]) } : {}), value('b', String(i))]],
]));
const reply = (extra: Partial<TraceResult> = {}): TraceResult => ({
  language: 'python', ok: true, steps, truncated: false, maxSteps: 400, stdout: '3\n', stderr: '', executionTimeMs: 2, warnings: [],
  breakpoints: { lines: [2], breakable: [1, 2, 3, 5, 6, 7, 8], stopped: false }, ...extra });
const trace = (result = reply()) => vi.spyOn(RuntimeController.prototype, 'traceCode').mockResolvedValue(result);

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  localStorage.clear();
  const data = createInitialData();
  const py = data.files.find(f => f.name.endsWith('.py'))!;
  const base = { ...py, content: code };
  data.files = [base, { ...base, id: 'c-file', name: 'other.c', content: cCode }, { ...base, id: 'memo', name: 'memo.txt', content: '메모\n둘째 줄' }];
  Object.assign(data.session, { activeFileId: base.id, openFileIds: data.files.map(f => f.id), stdin: '직접 적은 입력' });
  files = data.files.map(f => f.name);
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
  host = document.createElement('div');
  document.body.appendChild(host);
  await mount();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** 조건이 붙은 중단점의 결과. 가짜 엔진이라 조건을 계산하지 않고 정해 둔 결과를 돌려준다. */
const checked = (line: number, condition: string, check: Partial<BreakCheck> = {}, extra: Partial<TraceResult> = {}) => reply({
  breakpoints: { lines: [line], breakable: [1, 2, 3, 5, 6, 7, 8], stopped: false, conditions: { [line]: condition },
    checks: [{ line, passed: 9, failed: 0, ...check }] }, ...extra });
const field = () => panel()!.querySelector<HTMLInputElement>('form input');
const fill = (text: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(), text);
  field()!.dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = () => click(button('적용'));
const setCondition = async (line: number, text: string) => {
  await click(button(`${line}줄 조건 추가`) ?? button(`${line}줄 조건 바꾸기`));
  await fill(text);
  await submit();
};
const diamonds = () => host.querySelectorAll('.cm-stop-if').length;

it('중단점마다 조건을 적고 실행할 때 함께 보낸다', async () => {
  const spy = trace(checked(2, 'b == 1'));
  await mark(2, 7);
  expect(diamonds()).toBe(0);
  await setCondition(2, '  b == 1 ');
  expect(field()).toBeNull();
  expect(button('2줄 조건 바꾸기').textContent).toBe('b == 1');
  expect(button('7줄 조건 추가').textContent).toBe('조건');
  expect(diamonds()).toBe(1);
  await click(runButton(2));
  expect(spy.mock.lastCall![0]).toMatchObject({ breakpoints: [2, 7], conditions: { 2: 'b == 1' } });
  await click(button('2줄 조건 바꾸기'));
  await click(button('조건 없애기'));
  expect(diamonds()).toBe(0);
  await click(runButton(2));
  expect(spy.mock.lastCall![0]).not.toHaveProperty('conditions');
});

it('잘못 쓴 조건은 까닭을 알리고 저장하지 않는다', async () => {
  await mark(2);
  await click(button('2줄 조건 추가'));
  expect(document.activeElement).toBe(field());
  await fill('b = 1');
  await submit();
  expect(panel()!.querySelector('[role=alert]')!.textContent).toBe('같은지 비교하려면 ==를 쓰세요.');
  expect(field()!.getAttribute('aria-invalid')).toBe('true');
  await fill('b == 1');
  expect(panel()!.querySelector('[role=alert]')).toBeNull();
  await click(button('취소'));
  expect(button('2줄 조건 추가')).toBeTruthy();
  await click(button('2줄 조건 추가'));
  await key(field()!, 'Escape');
  expect(field()).toBeNull();
  await setCondition(2, 'b == 1');
  await setCondition(2, '  ');
  expect(button('2줄 조건 추가')).toBeTruthy();
});

it('C17 파일에서는 C17에 맞는 예와 오류를 보여준다', async () => {
  await tab(files[1]);
  await mark(4);
  await click(button('4줄 조건 추가'));
  expect(panel()!.textContent).toContain('p == NULL');
  await fill('len(a) > 1');
  await submit();
  expect(panel()!.querySelector('[role=alert]')!.textContent).toContain('C17에서는 len을');
  await fill('n == 3');
  await submit();
  const spy = trace(checked(4, 'n == 3', {}, { language: 'c' }));
  await click(runButton(1));
  expect(spy.mock.lastCall![0]).toMatchObject({ language: 'c', conditions: { 4: 'n == 3' } });
});

it('Shift+F9와 줄 번호의 오른쪽 버튼은 중단점을 만들고 조건 입력칸을 연다', async () => {
  const shiftF9 = () => act(async () => { view().contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9', code: 'F9', keyCode: 120, shiftKey: true, bubbles: true, cancelable: true })); });
  await cursor(7);
  await shiftF9();
  expect(runButton(1)).toBeTruthy();
  expect(panel()!.querySelector('form label')!.textContent).toBe('7줄에서 멈출 조건');
  await click(button('취소'));
  await shiftF9();
  expect([runButton(1) !== undefined, field() !== null]).toEqual([true, true]);
  await click(button('취소'));
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  await act(async () => { host.querySelector('.cm-lineNumbers .cm-gutterElement:nth-child(2)')!.dispatchEvent(event); });
  expect(event.defaultPrevented).toBe(true);
  expect(panel()!.querySelector('form label')!.textContent).toBe('1줄에서 멈출 조건');
  await tab(files[2]);
  await shiftF9();
  expect(host.querySelector('[aria-label$="개로 실행"]')).toBeNull();
});

it('조건은 줄이 옮겨져도, 파일을 오가도 중단점을 따라간다', async () => {
  const spy = trace(checked(3, 'b == 1'));
  await mark(2, 7);
  await setCondition(2, 'b == 1');
  await change(0, 0, '# 설명\n');
  expect(button('3줄 조건 바꾸기').textContent).toBe('b == 1');
  await tab(files[1]);
  expect(diamonds()).toBe(0);
  await tab(files[0]);
  expect(diamonds()).toBe(1);
  await click(runButton(2));
  expect(spy.mock.lastCall![0]).toMatchObject({ breakpoints: [3, 8], conditions: { 3: 'b == 1' } });
  await mark(3);
  await mark(3);
  expect(button('3줄 조건 추가')).toBeTruthy();
});

it('멈춘 횟수와 지나간 횟수를 함께 보여주고 조건을 바꾸면 다시 실행하게 한다', async () => {
  trace(checked(2, 'b == 1'));
  await mark(2);
  await setCondition(2, 'b == 1');
  await click(runButton(1));
  expect(rows()).toEqual(['2줄 · 3번 멈춤 / 9번 지남']);
  await click(button('2줄의 다음 멈춤으로 이동'));
  expect(host.textContent).toContain('2번째 멈춤');
  await setCondition(2, 'b == 2');
  expect(rows()).toEqual(['2줄 · 다시 실행하면 적용됩니다']);
  await setCondition(2, 'b == 1');
  expect(rows()).toEqual(['2줄 · 3번 멈춤 / 9번 지남']);
});

it('조건에 맞지 않음, 지나지 않음, 적용하지 못함을 구분한다', async () => {
  await mark(2);
  await setCondition(2, 'b == 1');
  const show = async (check: Partial<BreakCheck>, extra: Partial<TraceResult> = {}) => {
    trace(checked(2, 'b == 1', check, { steps: [], ...extra }));
    await click(runButton(1));
    return [rows()[0], panel()!.querySelector('li p')?.textContent];
  };
  expect(await show({})).toEqual(['2줄 · 9번 지났지만 조건에 맞지 않음', undefined]);
  expect(await show({ passed: 0 })).toEqual(['2줄 · 지나지 않음', undefined]);
  expect(await show({ passed: 0, problem: '까닭' })).toEqual(['2줄 · 조건을 적용하지 못함', '까닭']);
  expect(await show({ failed: 4, problem: '까닭' })).toEqual(['2줄 · 9번 지났지만 조건에 맞지 않음', '4번은 조건을 확인하지 못했습니다. 까닭']);
  expect(await show({ passed: 0 }, { ok: false, errorMessage: '오류', terminatedReason: 'runtime_error' })).toEqual(['2줄 · 끝나기 전까지 기록 없음', undefined]);
});

it('멈출 수 없는 줄에서 옮길 때 조건도 함께 옮긴다', async () => {
  const spy = trace(checked(4, 'total > 1', { passed: 0 }, { steps: [] }));
  await mark(4);
  await setCondition(4, 'total > 1');
  await click(runButton(1));
  await click(button('5줄로 옮기기'));
  expect(button('5줄 조건 바꾸기').textContent).toBe('total > 1');
  await click(button('중단점 실행', panel()!));
  expect(spy.mock.lastCall![0]).toMatchObject({ breakpoints: [5], conditions: { 5: 'total > 1' } });
});

it('조건은 저장소와 백업에 남기지 않고 다시 열면 비어 있다', async () => {
  const before = db.loadWorkspaceSnapshotSync()!.session;
  await mark(2);
  await setCondition(2, 'secret_name == 1');
  await settle();
  const data = await db.loadWorkspaceState();
  expect(Object.keys(data.session).sort()).toEqual(Object.keys(before).sort());
  expect(backup.serializeBackup(data.projects, data.files, data as never) + JSON.stringify({ ...localStorage })).not.toContain('secret_name');
  await act(async () => root.unmount());
  await mount();
  expect(host.querySelector('[aria-label$="개로 실행"]')).toBeNull();
  expect(diamonds()).toBe(0);
});
