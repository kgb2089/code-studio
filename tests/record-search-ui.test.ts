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
const panel = () => host.querySelector<HTMLElement>('section[aria-label="기록 찾기와 비교"]');
const rows = () => [...panel()!.querySelectorAll('ol li')].map(li => li.textContent);
const status = () => panel()!.querySelector('[role=status]')?.textContent;
const comparison = () => panel()!.querySelector('[aria-label="두 시점 비교"]');
const differences = () => [...comparison()!.querySelectorAll('li')].map(li => li.textContent);
const counter = () => /(\d+ \/ \d+)/.exec(host.querySelector('[aria-label="재생 속도"]')!.parentElement!.textContent!)![1];
const field = (label: string) => [...panel()!.querySelectorAll('label')].find(el => el.textContent!.startsWith(label))!.querySelector('input')!;
const fill = (label: string, text: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(label), text);
  field(label).dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = () => click(panel()!.querySelector<HTMLElement>('form button[type=submit]')!);
const search = async (line: string, condition: string) => {
  if (!panel()!.querySelector('form')) await click(button('찾기', panel()!));
  await fill('줄 번호', line);
  await fill('조건', condition);
  await submit();
};

const value = (name: string, display: string): TraceVariable => ({ name, value: { type: 'int', kind: 'primitive', display } });
const list = (name: string, items: number[]): TraceVariable => ({ name, value: { type: 'list', kind: 'array', display: `[${items.join(', ')}]`,
  address: 'py_1', targetAddress: 'py_1', listLength: items.length, items: items.map(n => ({ type: 'int', kind: 'primitive', display: String(n) })) } });
/** 전역 total과 nums, 두 번 부르는 add(a, b)의 기록 */
const step = (index: number, line: number, total: number, nums: number[], call?: [number, TraceVariable[], TraceStep['event']?]): TraceStep => {
  const globals = [value('total', String(total)), list('nums', nums)];
  return { index, line, event: call?.[2] ?? 'line', functionName: call ? 'add' : '<전역>', description: '', globals, heap: [], stdout: '',
    frames: [{ id: 'g', functionName: '<전역>', line: call ? 7 : line, locals: globals, definitionLine: 1 },
      ...(call ? [{ id: 'add' + call[0], functionName: 'add', line, locals: call[1], definitionLine: 1 }] : [])] };
};
const ab = (a: number, b: number, c?: number) => [value('a', String(a)), value('b', String(b)), ...(c === undefined ? [] : [value('c', String(c))])];
const steps = [
  step(0, 6, 0, [1, 2]), step(1, 7, 0, [1, 2]),
  step(2, 1, 0, [1, 2], [1, ab(0, 4), 'call']), step(3, 2, 0, [1, 2], [1, ab(0, 4)]), step(4, 3, 0, [1, 2], [1, ab(0, 4, 4)]),
  step(5, 3, 0, [1, 2], [1, ab(0, 4, 4), 'return']), step(6, 6, 4, [1, 2]), step(7, 7, 4, [1, 9]),
  step(8, 1, 4, [1, 9], [2, ab(4, 5), 'call']), step(9, 2, 4, [1, 9], [2, ab(4, 5)]), step(10, 3, 4, [1, 9], [2, ab(4, 5, 9)]),
  step(11, 3, 4, [1, 9], [2, ab(4, 5, 9), 'return']), step(12, 8, 9, [1, 9]),
];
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

it('조건으로 찾아 첫 결과로 가고 이전·다음으로 오간다', async () => {
  trace();
  await run();
  expect(panel()!.querySelector('form')).toBeNull();
  await search('', 'c >= 4');
  expect(status()).toBe('c >= 4 · 4곳 중 1번째');
  expect(rows()).toEqual(['5단계 · 3줄 · add() c = 4', '6단계 · 3줄 · add() · 반환 c = 4', '11단계 · 3줄 · add() c = 9', '12단계 · 3줄 · add() · 반환 c = 9']);
  expect(counter()).toBe('5 / 13');
  expect(button('전체 줄')).toBeTruthy();
  await click(button('다음 결과'));
  await click(button('다음 결과'));
  expect([counter(), status()]).toEqual(['11 / 13', 'c >= 4 · 4곳 중 3번째']);
  await key(document.body, 'ArrowLeft');
  expect([counter(), status()]).toEqual(['10 / 13', 'c >= 4 · 4곳']);
  await click(button('이전 결과'));
  expect(counter()).toBe('6 / 13');
  await click(panel()!.querySelectorAll<HTMLElement>('ol button')[3]);
  expect(counter()).toBe('12 / 13');
  await click(button('다음 결과'));
  expect(counter()).toBe('5 / 13');
});

it('줄 번호만으로, 줄과 조건을 함께 찾는다', async () => {
  trace();
  await run();
  await search('7', '');
  expect(rows()).toEqual(['2단계 · 7줄 ', '8단계 · 7줄 ']);
  await search('7줄', 'total > 0 and nums[1] == 9');
  expect(field('줄 번호').value).toBe('7');
  expect([status(), rows()]).toEqual(['7줄 total > 0 and nums[1] == 9 · 1곳 중 1번째', ['8단계 · 7줄 total = 4, nums = [1, 9]']]);
  await search('4', '');
  expect([status(), panel()!.querySelector('ol')]).toEqual(['4줄  · 찾지 못함', null]);
  await click(button('지우기'));
  expect(status()).toBeUndefined();
  expect(field('조건').value).toBe('');
});

it('잘못 적은 조건과 확인하지 못한 단계를 알린다', async () => {
  trace();
  await run();
  await search('', '');
  expect(panel()!.querySelector('[role=alert]')!.textContent).toBe('줄 번호나 조건을 적어 주세요.');
  await search('', 'c = 4');
  expect(panel()!.querySelector('[role=alert]')!.textContent).toBe('같은지 비교하려면 ==를 쓰세요.');
  expect(field('조건').getAttribute('aria-invalid')).toBe('true');
  expect(status()).toBeUndefined();
  await search('', 'c == 4');
  expect(panel()!.textContent).toContain('9단계에서는 확인하지 못했습니다. c 변수를');
});

it('다시 추적해도 찾는 조건은 남고 비교 기준은 비운다', async () => {
  trace();
  await run();
  await search('', 'total == 9');
  await click(button('지금 단계를 기준으로'));
  expect(comparison()).toBeTruthy();
  trace(reply({ steps: steps.slice(0, 8) }));
  await run();
  expect(comparison()).toBeNull();
  expect(status()).toBe('total == 9 · 찾지 못함');
});

it('기준 단계를 잡고 이동하면 달라진 값과 호출, 출력을 보여준다', async () => {
  trace(reply({ steps: steps.map(s => ({ ...s, stdout: s.index > 6 ? '중간 출력\n' : '' })) }));
  await run();
  await search('2', '');
  await click(button('지금 단계를 기준으로'));
  expect(comparison()!.textContent).toContain('다른 단계로 이동하면');
  await key(document.body, 'ArrowRight');
  expect(comparison()!.textContent).toContain('기준 4단계 · 2줄 · add()지금 5단계 · 3줄 · add() · 기준보다 1단계 뒤');
  expect(differences()).toEqual(['c 새로 생김 4']);
  await click(button('같은 변수 4개'));
  expect(comparison()!.textContent).toContain('total, nums, a, b');
  await click(button('다음 결과'));
  expect(comparison()!.textContent).toContain('add()의 서로 다른 호출을 비교합니다.');
  expect(differences()).toEqual(['total 0 → 4', 'nums [1] 2 → 9', 'a 0 → 4', 'b 4 → 5']);
  expect(comparison()!.querySelector('pre')!.textContent).toBe('중간 출력\n');
  await click(button('마지막 단계로') ?? host.querySelector<HTMLElement>('[title="마지막 단계로"]')!);
  expect(comparison()!.textContent).toContain('기준에서만 열려 있던 호출 · add()');
  await click(button('기준으로 이동'));
  expect(counter()).toBe('4 / 13');
  await key(document.body, 'ArrowLeft');
  expect(comparison()!.textContent).toContain('기준보다 1단계 앞');
  await click(button('기준 다시 잡기'));
  expect(comparison()!.textContent).toContain('기준 3단계');
  await click(button('비교 끝내기'));
  expect(comparison()).toBeNull();
});

it('바뀐 단계만 재생하던 중에 찾으면 전체 줄에서 이동한다', async () => {
  trace();
  await run();
  await click(button('변수 고르기'));
  await click(button('total', host.querySelector('section[aria-label="변수 집중 관찰"]')!));
  await click(button('바뀐 단계만 재생'));
  expect(counter()).toBe('1 / 3');
  await search('2', '');
  expect(counter()).toBe('4 / 13');
  expect(button('바뀐 단계만 재생').getAttribute('aria-pressed')).toBe('false');
});

it('중단점 실행과 C17의 기록에서도 찾고 값을 읽는 시점을 안내한다', async () => {
  trace(reply({ steps: [step(0, 3, 0, [1], [1, ab(0, 4, 4)]), step(1, 3, 4, [1], [2, ab(4, 5, 9)])],
    breakpoints: { lines: [3], breakable: [1, 2, 3], stopped: false } }));
  await act(async () => view().dispatch({ selection: { anchor: view().state.doc.line(3).from } }));
  await key(view().contentDOM, 'F9');
  await click(button('중단점 1개로 실행'));
  await search('', 'c == 9');
  expect(rows()).toEqual(['2단계 · 3줄 · add() c = 9']);
  expect(panel()!.textContent).toContain('실행하기 직전의 값으로');
  await tab(files[1]);
  const at = (index: number, line: number, n: number): TraceStep => ({ ...step(index, line, 0, []), globals: [],
    frames: [{ id: 'm', functionName: 'main', line, locals: [value('n', String(n))], definitionLine: 2 }] });
  trace(reply({ language: 'c', steps: [at(0, 3, 3), at(1, 4, 7)] }));
  await run();
  await search('', 'n > 5 && n < 9');
  expect(rows()).toEqual(['2단계 · 4줄 · main() n = 7']);
  expect(panel()!.textContent).toContain('실행한 직후의 값으로');
});

it('찾은 조건과 기준은 저장소와 백업에 남기지 않고 다시 열면 비어 있다', async () => {
  const before = db.loadWorkspaceSnapshotSync()!.session;
  trace();
  await run();
  await search('7', 'total > 3');
  await click(button('지금 단계를 기준으로'));
  await settle();
  const data = await db.loadWorkspaceState();
  expect(Object.keys(data.session).sort()).toEqual(Object.keys(before).sort());
  expect(backup.serializeBackup(data.projects, data.files, data as never) + JSON.stringify({ ...localStorage })).not.toContain('total > 3');
  await act(async () => root.unmount());
  await mount();
  await run();
  expect([status(), comparison()]).toEqual([undefined, null]);
});
