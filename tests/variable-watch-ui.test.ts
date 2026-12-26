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
const panel = () => host.querySelector<HTMLElement>('section[aria-label="변수 집중 관찰"]');
const rows = () => [...panel()!.querySelectorAll('ol li')].map(li => li.textContent);
const values = () => [...panel()?.querySelectorAll('ul li') ?? []].map(li => li.textContent);
const current = () => panel()!.querySelector('[aria-current]')?.textContent;
const pick = async (...names: string[]) => {
  if (button('변수 고르기')) await click(button('변수 고르기'));
  for (const name of names) await click(button(name, panel()!));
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

it('고르기 전에는 짧은 안내만 보이고 함수별로 변수를 고른다', async () => {
  trace();
  await run();
  expect(values()).toEqual([]);
  expect(panel()!.textContent).toContain('변수를 고르면 값이 바뀐 순간만 모아 봅니다.');
  await pick();
  expect([...panel()!.querySelectorAll('[role=group]')].map(g => [g.getAttribute('aria-label'), [...g.querySelectorAll('button')].map(b => b.textContent)]))
    .toEqual([['전역', ['total', 'nums']], ['add()', ['a', 'b', 'c']]]);
  await click(button('total', panel()!));
  expect(button('total', panel()!).getAttribute('aria-pressed')).toBe('true');
  expect(rows()).toEqual(['6줄 total 처음 값 0', '7줄 total 0 → 4', '7줄 total 4 → 9']);
});

it('바뀐 순서를 누르면 그 단계로 이동하고 지금 값과 위치를 표시한다', async () => {
  trace();
  await run();
  await pick('total', 'nums', 'c');
  await click(button('고르기 닫기'));
  expect(rows()).toEqual(['6줄 total 처음 값 0', '6줄 nums 처음 값 [1, 2]', '2줄 · 1번째 호출 c 처음 값 4', '7줄 total 0 → 4', '6줄 nums [1] 2 → 9',
    '2줄 · 2번째 호출 c 처음 값 9', '7줄 total 4 → 9']);
  await click(panel()!.querySelectorAll<HTMLElement>('ol button')[4]);
  expect(values()).toEqual(['total = 4', 'nums = [1, 9]', 'c · add() 이 단계에는 없음']);
  expect(current()).toBe('6줄 nums [1] 2 → 9');
  await click(panel()!.querySelectorAll<HTMLElement>('ol button')[5]);
  expect(values()[2]).toBe('c · add() = 9');
  await key(document.body, 'ArrowLeft');
  expect(current()).toBe('6줄 nums [1] 2 → 9');
});

it('핵심 변화만 볼 때 숨긴 단계도 골라 가면 그 단계를 보여준다', async () => {
  trace();
  await run();
  await pick('a');
  const target = panel()!.querySelectorAll<HTMLElement>('ol button')[1];
  expect(target.textContent).toBe('1줄 · 2번째 호출 a 전달받은 값 4');
  await click(target);
  expect(values()).toEqual(['a · add() = 4']);
  expect(current()).toBe(target.textContent);
});

it('바뀐 단계만 재생하면 이전·다음이 변화 사이만 오간다', async () => {
  trace();
  await run();
  await pick('total');
  await click(button('바뀐 단계만 재생'));
  expect(host.textContent).toContain('1 / 3');
  expect(button('핵심 변화만')).toBeUndefined();
  await key(document.body, 'ArrowRight');
  expect(values()).toEqual(['total = 4']);
  await key(document.body, 'ArrowRight');
  expect([values(), host.textContent!.includes('3 / 3')]).toEqual([['total = 9'], true]);
  await click(button('바뀐 단계만 재생'));
  expect(button('핵심 변화만')).toBeTruthy();
  expect(values()).toEqual(['total = 9']);
  await click(button('바뀐 단계만 재생'));
  await click(button('total 관찰 해제'));
  expect(button('바뀐 단계만 재생')).toBeUndefined();
  expect(button('핵심 변화만')).toBeTruthy();
});

it('네 개까지만 고른다', async () => {
  trace();
  await run();
  await pick('total', 'nums', 'a', 'b');
  expect(button('c', panel()!).disabled).toBe(true);
  expect(panel()!.textContent).toContain('하나를 해제하세요');
  await click(button('nums 관찰 해제'));
  expect(button('c', panel()!).disabled).toBe(false);
  expect(values()).toHaveLength(3);
});

it('코드를 고쳐 다시 추적하거나 파일을 오가도 고른 변수를 이어서 보고, 없어진 변수는 알린다', async () => {
  trace();
  await run();
  await pick('total', 'c');
  await act(async () => view().dispatch({ changes: { from: 0, to: 0, insert: '# 설명\n' } }));
  expect(panel()).toBeNull();
  trace(reply({ steps: steps.slice(0, 2) }));
  await run();
  expect(values()).toEqual(['total = 0', 'c · add() 이번 실행에는 없는 변수']);
  expect(rows()).toEqual(['6줄 total 처음 값 0']);
  await tab(files[1]);
  trace(reply({ language: 'c', steps: [] }));
  await run();
  expect(panel()).toBeNull();
  await tab(files[0]);
  trace();
  await run();
  expect(values()).toHaveLength(2);
});

it('중단점 실행에서도 쓰고 멈춤 사이의 변화를 단정하지 않는다', async () => {
  trace(reply({ steps: [step(0, 3, 0, [1], [1, ab(0, 4, 4)]), step(1, 3, 4, [1], [2, ab(4, 5, 9)])],
    breakpoints: { lines: [3], breakable: [1, 2, 3], stopped: false } }));
  await act(async () => view().dispatch({ selection: { anchor: view().state.doc.line(3).from } }));
  await key(view().contentDOM, 'F9');
  await click(button('중단점 1개로 실행'));
  await pick('total', 'a');
  expect(rows()).toEqual(['3줄 total 처음 값 0', '3줄 · 1번째 호출 a 처음 값 0', '3줄 total 0 → 4', '3줄 · 2번째 호출 a 처음 값 4']);
  expect(panel()!.textContent).toContain('멈춤 사이에 여러 번 바뀌었을 수 있습니다');
});

it('C17에서 바꾼 줄을 모르거나 중간값이 빠질 수 있으면 알린다', async () => {
  const at = (index: number, line: number, n: number): TraceStep => ({ ...step(index, line, 0, []), globals: [],
    frames: [{ id: 'm', functionName: 'main', line, locals: [{ ...value('n', String(n)), firstSeenStep: 0 }], definitionLine: 2 }] });
  const cTrace = () => trace(reply({ language: 'c', steps: [at(0, 3, 3), at(1, 4, 3), at(2, 5, 7)] }));
  await tab(files[1]);
  cTrace();
  await run();
  await pick('n');
  expect(rows()).toEqual(['3줄 n 처음 값 3', '5줄에서 확인 n 3 → 7']);
  expect(panel()!.textContent).toContain('처음 확인한 줄을 적습니다. 조건문과 같은 줄에 쓴 문장은');
});

it('변화가 많으면 100개씩 보여주고 지금 단계까지는 늘 포함한다', async () => {
  trace(reply({ steps: Array.from({ length: 260 }, (_, i) => step(i, 6, i, [1])) }));
  await run();
  await pick('total');
  expect(panel()!.querySelectorAll('ol li')).toHaveLength(101);
  await click(button('다음 100개 더 보기'));
  expect(panel()!.querySelectorAll('ol li')).toHaveLength(201);
  await click(button('마지막 단계로') ?? host.querySelector<HTMLElement>('[title="마지막 단계로"]')!);
  expect(current()).toBe('6줄 total 258 → 259');
  expect(button('다음 60개 더 보기')).toBeUndefined();
});

it('고른 변수는 저장소와 백업에 남기지 않고 다시 열면 비어 있다', async () => {
  const before = db.loadWorkspaceSnapshotSync()!.session;
  trace();
  await run();
  await pick('total', 'nums');
  await settle();
  const data = await db.loadWorkspaceState();
  expect(Object.keys(data.session).sort()).toEqual(Object.keys(before).sort());
  expect(data.session.stdin).toBe('직접 적은 입력');
  const raw = backup.serializeBackup(data.projects, data.files, data as never);
  expect(JSON.parse(raw).format).toBe('code-studio-all-v2');
  expect(raw + JSON.stringify({ ...localStorage })).not.toMatch(/watch|\|total/);
  await act(async () => root.unmount());
  await mount();
  await run();
  expect(values()).toEqual([]);
});
