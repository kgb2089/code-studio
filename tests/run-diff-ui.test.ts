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
import type { TraceResult, TraceStep, TraceVariable } from '../src/types/trace';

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
const key = (el: Element, name: string) => act(async () => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: name, code: name, bubbles: true, cancelable: true }));
});
const tab = (name: string) => click(button(`${name} 탭 닫기`).parentElement!);
const panel = () => host.querySelector<HTMLElement>('section[aria-label="수정 전후 비교"]');
const text = () => panel()!.textContent!;
const status = () => panel()!.querySelector('[role=status]')?.textContent;
const rows = () => [...panel()!.querySelectorAll('ul[aria-label="수정 전 → 수정 후"] li')].map(li => li.textContent);
const counter = () => /(\d+ \/ \d+)/.exec(host.querySelector('[aria-label="재생 속도"]')!.parentElement!.textContent!)![1];
const edit = (from: string, to: string) => act(async () => {
  const at = view().state.doc.toString().indexOf(from);
  view().dispatch({ changes: { from: at, to: at + from.length, insert: to } });
});

const value = (name: string, display: string): TraceVariable => ({ name, value: { type: 'int', kind: 'primitive', display } });
const list = (name: string, items: number[]): TraceVariable => ({ name, value: { type: 'list', kind: 'array', display: `[${items.join(', ')}]`,
  address: 'py_1', targetAddress: 'py_1', listLength: items.length, items: items.map(n => ({ type: 'int', kind: 'primitive', display: String(n) })) } });
/** 전역 total이 줄마다 바뀌는 짧은 기록 */
const step = (index: number, line: number, total: number): TraceStep => ({ index, line, event: 'line', functionName: '<전역>', description: '',
  globals: [value('total', String(total)), list('nums', [1, 2])], heap: [], stdout: '',
  frames: [{ id: 'g', functionName: '<전역>', line, locals: [], definitionLine: 1 }] });
const steps = [step(0, 5, 0), step(1, 6, 0), step(2, 7, 0), step(3, 6, 1), step(4, 8, 1)];
const reply = (extra: Partial<TraceResult> = {}): TraceResult => ({
  language: 'python', ok: true, steps, truncated: false, maxSteps: 400, stdout: '9\n', stderr: '', executionTimeMs: 2, warnings: [], ...extra });
const trace = (result = reply()) => vi.spyOn(RuntimeController.prototype, 'traceCode').mockResolvedValue(result);
const run = () => click(button('실행 추적'));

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

const newSteps = [step(0, 5, 0), step(1, 6, 0), step(2, 7, 0), step(3, 6, 3), step(4, 7, 3), step(5, 8, 6)];
/** 수정 전, 수정 후 순서로 결과를 돌려준다. */
const pair = (before: Partial<TraceResult> = {}, after: Partial<TraceResult> = {}) => vi.spyOn(RuntimeController.prototype, 'traceCode')
  .mockResolvedValueOnce(reply({ stdout: '1 2\n', ...before })).mockResolvedValueOnce(reply({ stdout: '1 5\n', steps: newSteps, ...after }));

it('실행한 코드를 고치면 고치기 전과 같은 입력으로 차례로 실행한다', async () => {
  expect(panel()).toBeNull();
  trace();
  await run();
  expect(text()).toContain('코드를 고치면 지금 실행한 코드와 비교할 수 있습니다.');
  expect(button('전후 비교 실행')).toBeUndefined();
  await edit('range(3)', 'range(9)');
  expect(text()).toContain('앞에서 실행한 코드에서 1줄 달라졌습니다.');
  await click(button('달라진 줄'));
  expect([...panel()!.querySelectorAll('ul[aria-label="달라진 줄"] li')].map(li => li.textContent)).toEqual(['- 6 for i in range(3):', '+ 6 for i in range(9):']);
  const spy = pair();
  await click(button('전후 비교 실행'));
  const [before, after] = spy.mock.calls.slice(-2).map(([params]) => params);
  expect([before.code, after.code]).toEqual([code, code.replace('range(3)', 'range(9)')]);
  expect([before.stdin, after.stdin]).toEqual(['직접 적은 입력', '직접 적은 입력']);
  expect([before.files[before.filename], after.files[after.filename]]).toEqual([before.code, after.code]);
  expect(before).not.toHaveProperty('breakpoints');
  expect(text()).toContain('출력 1번째 줄의 2번째 값부터 다릅니다.');
  expect(text()).toContain('수정 전 1 2수정 후 1 5');
  expect(host.textContent).toContain('1 5'); // 실행 결과에는 수정 후의 출력이 남는다.
});

it('달라지는 곳으로 오가며 그 단계의 값과 갈라진 줄을 보여준다', async () => {
  trace();
  await run();
  await edit('range(3)', 'range(9)');
  pair();
  await click(button('전후 비교 실행'));
  expect(status()).toBe('중간 상태가 달라지는 곳 3곳');
  await click(button('처음 달라진 곳'));
  expect([counter(), status()]).toEqual(['4 / 6', '중간 상태가 달라지는 곳 3곳 중 1번째']);
  expect(rows()).toEqual(['total 1 → 3']);
  expect(text()).toContain('수정 후 4단계 · 6줄 ↔ 수정 전 4단계 · 6줄');
  await click(button('다음 달라진 곳'));
  expect(counter()).toBe('5 / 6');
  expect(text()).toContain('수정 전은 8줄, 수정 후는 7줄로 갔습니다.');
  expect(text()).toContain('수정 전에는 이 단계가 없습니다.');
  await click(button('다음 달라진 곳'));
  expect(rows()).toEqual(['total 1 → 6']);
  await click(button('다음 달라진 곳'));
  expect(counter()).toBe('4 / 6');
  await key(document.body, 'ArrowLeft');
  expect(text()).toContain('이 단계의 값은 같습니다.');
  await click(button('앞의 달라진 곳'));
  expect(counter()).toBe('6 / 6');
  await click(button('출력 전체'));
  expect([...panel()!.querySelectorAll('pre')].map(pre => pre.textContent)).toEqual(['1 2\n', '1 5\n']);
});

it('고친 코드를 먼저 실행했어도 고치기 전과 비교하고, 고정하면 여러 번 고쳐도 기준이 남는다', async () => {
  trace();
  await run();
  await click(button('지금 코드를 수정 전으로 고정'));
  expect(text()).toContain('고정한 코드와 같습니다.');
  await edit('range(3)', 'range(4)');
  await run();
  await edit('range(4)', 'range(5)');
  await run();
  let spy = pair();
  await click(button('전후 비교 실행'));
  expect(spy.mock.calls.at(-2)![0].code).toContain('range(3)');
  await click(button('고정 해제'));
  spy = pair();
  await click(button('다시 비교'));
  expect(spy.mock.calls.at(-2)![0].code).toContain('range(4)');
  await edit('range(5)', 'range(4)');
  expect(text()).toContain('1줄 달라졌습니다');
  await run();
  spy = pair();
  await click(button('전후 비교 실행'));
  expect(spy.mock.calls.slice(-2).map(([p]) => /range\(\d\)/.exec(p.code)![0])).toEqual(['range(5)', 'range(4)']);
});

it('코드를 고치면 비교 결과를 지우고, 일반 추적을 하면 비교 결과를 남기지 않는다', async () => {
  trace();
  await run();
  await edit('range(3)', 'range(9)');
  pair();
  await click(button('전후 비교 실행'));
  expect(status()).toBeTruthy();
  trace();
  await run();
  expect(status()).toBeUndefined();
  pair();
  await click(button('전후 비교 실행'));
  await edit('range(9)', 'range(8)');
  expect(status()).toBeUndefined();
  expect(button('전후 비교 실행')).toBeTruthy();
});

it('오류와 한도, 같은 결과를 구분해 알린다', async () => {
  trace();
  await run();
  await edit('range(3)', 'range(9)');
  pair({ ok: false, steps: [], errorMessage: 'Traceback\nZeroDivisionError: division by zero', terminatedReason: 'runtime_error' }, { ok: false, steps: [], terminatedReason: 'compile_error' });
  await click(button('전후 비교 실행'));
  expect(text()).toContain('수정 전 실행은 오류로 끝났습니다. ZeroDivisionError: division by zero');
  expect(text()).toContain('수정 후 실행은 컴파일되지 않았습니다.');
  expect(status()).toBeUndefined();
  pair({ truncated: true }, { steps, stdout: '1 2\n' });
  await click(button('다시 비교'));
  expect(text()).toContain('출력이 같습니다.');
  expect(status()).toBe('중간 상태가 같습니다.');
  expect(text()).toContain('추적 단계 한도에 닿아');
});

it('실행하는 동안 중단하면 비교하지 않는다', async () => {
  trace();
  await run();
  await edit('range(3)', 'range(9)');
  let finish!: (result: TraceResult) => void;
  const spy = vi.spyOn(RuntimeController.prototype, 'traceCode').mockReset().mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  await click(button('전후 비교 실행'));
  expect(spy).toHaveBeenCalledTimes(1);
  await click(button('중단') ?? [...host.querySelectorAll('button')].find(el => /중단/.test(el.textContent!))!);
  await act(async () => finish(reply()));
  expect(spy).toHaveBeenCalledTimes(1);
  expect(status()).toBeUndefined();
  expect(button('전후 비교 실행').disabled).toBe(false);
});

it('파일마다 따로 기억하고 실행할 수 없는 파일에는 두지 않는다', async () => {
  trace();
  await run();
  await edit('range(3)', 'range(9)');
  await tab(files[1]);
  expect(panel()).toBeNull();
  await tab(files[2]);
  expect(panel()).toBeNull();
  await tab(files[0]);
  expect(text()).toContain('1줄 달라졌습니다');
});

it('기억한 코드는 저장소와 백업에 남기지 않고 다시 열면 비어 있다', async () => {
  const before = db.loadWorkspaceSnapshotSync()!.session;
  await edit('range(3)', 'range(777)');
  trace();
  await run();
  await click(button('지금 코드를 수정 전으로 고정'));
  await edit('range(777)', 'range(3)');
  await settle();
  const data = await db.loadWorkspaceState();
  expect(Object.keys(data.session).sort()).toEqual(Object.keys(before).sort());
  expect(JSON.stringify(data.session)).not.toContain('777');
  await act(async () => root.unmount());
  await mount();
  expect(panel()).toBeNull();
});
