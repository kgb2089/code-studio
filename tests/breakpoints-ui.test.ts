// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EditorView } from '@codemirror/view';
import { undo } from '@codemirror/commands';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const cursor = (line: number) => act(async () => view().dispatch({ selection: { anchor: view().state.doc.line(line).from } }));
const key = (el: Element, name: string) => act(async () => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: name, code: name, bubbles: true, cancelable: true }));
});
/** 편집기의 줄에 커서를 두고 F9로 켜고 끈다. */
const mark = async (...lines: number[]) => {
  for (const line of lines) { await cursor(line); await key(view().contentDOM, 'F9'); }
};
const change = (from: number, to: number, insert: string) => act(async () => view().dispatch({ changes: { from, to, insert } }));
const start = (line: number) => view().state.doc.line(line).from;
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

describe('편집기의 중단점', () => {
  it('F9와 현재 줄 버튼으로 켜고 끈다', async () => {
    expect(host.querySelector('.cm-stop-dot')).toBeTruthy(); // 폭을 잡는 숨은 표시
    expect(runButton(1)).toBeUndefined();
    await mark(2);
    expect(runButton(1).textContent).toBe('멈춤 1');
    await cursor(7);
    await click(button('현재 줄 중단점 켜기·끄기'));
    expect(runButton(2)).toBeTruthy();
    await click(button('현재 줄 중단점 켜기·끄기'));
    await mark(2);
    expect(all('중단점 1개로 실행')).toEqual([]);
  });

  it('줄 번호와 그 왼쪽 칸을 눌러 켜고 끈다', async () => {
    const press = (selector: string) => act(async () => {
      host.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await press('.cm-lineNumbers .cm-gutterElement:nth-child(2)');
    expect(runButton(1)).toBeTruthy();
    await press('.cm-stop-gutter .cm-gutterElement:nth-child(2)');
    expect(runButton(1)).toBeUndefined();
  });

  it('위에서 줄이 늘거나 줄면 같은 코드를 따라간다', async () => {
    const spy = trace();
    const lines = async () => {
      await click(runButton(2));
      return spy.mock.lastCall![0].breakpoints;
    };
    await mark(2, 7);
    await change(0, 0, '# 설명\n# 둘째\n');
    expect(await lines()).toEqual([4, 9]);
    await act(async () => { undo(view()); });
    expect(await lines()).toEqual([2, 7]);
    await change(start(2), start(2), '    # 줄 앞\n');
    expect(await lines()).toEqual([3, 8]);
    await change(view().state.doc.line(3).to, view().state.doc.line(3).to, '\n    d = 1');
    expect(await lines()).toEqual([3, 9]);
  });

  it('중단점이 있는 줄을 합치거나 지우면 하나로 모인다', async () => {
    await mark(2, 3);
    await change(start(2), start(4), '');
    expect(runButton(1)).toBeTruthy();
    await change(0, view().state.doc.length, '');
    expect(runButton(1)).toBeTruthy();
    await mark(1);
    expect(runButton(1)).toBeUndefined();
  });

  it('파일마다 따로 기억하고 실행할 수 없는 파일에는 두지 않는다', async () => {
    const spy = trace();
    await mark(2, 7);
    await tab(files[1]);
    expect(runButton(2)).toBeUndefined();
    await mark(4);
    await click(runButton(1));
    expect(spy.mock.lastCall![0]).toMatchObject({ language: 'c', breakpoints: [4] });
    await tab(files[2]);
    expect(button('현재 줄 중단점 켜기·끄기')).toBeUndefined();
    await key(view().contentDOM, 'F9');
    expect(host.querySelector('[aria-label$="개로 실행"]')).toBeNull();
    await tab(files[0]);
    await click(runButton(2));
    expect(spy.mock.lastCall![0]).toMatchObject({ language: 'python', breakpoints: [2, 7] });
  });
});

describe('중단점 실행', () => {
  it('일반 추적과 코드 실행에는 중단점을 보내지 않는다', async () => {
    const spy = trace(reply({ breakpoints: undefined }));
    await mark(2);
    await key(view().contentDOM, 'F9');
    await mark(2);
    await click(button('실행 추적') ?? button('추적'));
    expect(spy.mock.lastCall![0]).not.toHaveProperty('breakpoints');
    expect(panel()!.textContent).toContain('중단점 1개');
    expect(rows()).toEqual(['2줄']);
    expect(button('핵심 변화만')).toBeTruthy();
  });

  it('멈춘 순서대로 값과 호출 스택을 보여준다', async () => {
    trace();
    await mark(2);
    await click(runButton(1));
    expect(rows()).toEqual(['2줄 · 3번 멈춤']);
    const text = () => host.textContent!;
    expect(text()).toContain('2줄을 실행하기 직전 · 1번째 멈춤');
    expect(text()).toContain('멈춤 1 / 3');
    const stack = () => host.querySelector('section[aria-label="멈춘 때의 호출"]')!;
    expect([...stack().querySelectorAll('li')].map(li => li.textContent)).toEqual([
      '실행 중 · add() · 2줄a = 0, b = 0', '기다리는 중 · <전역> · 7줄']);
    await click(button('2줄의 다음 멈춤으로 이동'));
    await click(button('2줄의 다음 멈춤으로 이동'));
    expect(text()).toContain('3번째 멈춤 · 앞의 멈춤 뒤 바뀐 값 a 1 → 3');
    expect(stack().textContent).toContain('a = 3, b = 2');
    await click(button('2줄의 다음 멈춤으로 이동'));
    expect(text()).toContain('멈춤 1 / 3');
    await key(document.body, 'ArrowRight');
    expect(text()).toContain('멈춤 2 / 3');
    expect(button('핵심 변화만')).toBeUndefined();
    expect(button('전체 추적')).toBeTruthy();
  });

  it('지나지 않은 줄과 멈출 수 없는 줄을 구분하고 옮겨 준다', async () => {
    const spy = trace(reply({ breakpoints: { lines: [2, 3, 4], breakable: [1, 2, 3, 5, 6, 7, 8], stopped: false } }));
    await mark(2, 3, 4);
    await click(runButton(3));
    expect(rows()).toEqual(['2줄 · 3번 멈춤', '3줄 · 지나지 않음', '4줄 · 멈출 수 없는 줄']);
    await click(button('5줄로 옮기기'));
    expect(rows()).toEqual(['2줄 · 3번 멈춤', '3줄 · 지나지 않음', '5줄 · 다시 실행하면 적용됩니다']);
    await click(button('중단점 실행', panel()!));
    expect(spy.mock.lastCall![0].breakpoints).toEqual([2, 3, 5]);
    await click(button('3줄 중단점 지우기'));
    expect(runButton(2)).toBeTruthy();
    await click(button('모두 지우기'));
    expect(button('중단점 실행', panel()!).disabled).toBe(true);
    expect(host.querySelector('[aria-label$="개로 실행"]')).toBeNull();
  });

  it('한 번도 멈추지 않은 실행을 알린다', async () => {
    trace(reply({ steps: [] }));
    await mark(2);
    await click(runButton(1));
    expect(panel()!.textContent).toContain('한 번도 멈추지 않았습니다');
    expect(rows()).toEqual(['2줄 · 지나지 않음']);
  });

  it('도중에 끝난 실행은 지나지 않았다고 단정하지 않는다', async () => {
    trace(reply({ ok: false, steps: [], errorMessage: 'ZeroDivisionError', terminatedReason: 'runtime_error' }));
    await mark(2);
    await click(runButton(1));
    expect(rows()).toEqual(['2줄 · 끝나기 전까지 기록 없음']);
    expect(panel()!.textContent).not.toContain('한 번도 멈추지 않았습니다');
    trace(reply({ breakpoints: { lines: [2, 8], breakable: [2, 8], stopped: true }, warnings: ['한도 안내'] }));
    await mark(8);
    await click(runButton(2));
    expect(rows()).toEqual(['2줄 · 3번 멈춤', '8줄 · 끝나기 전까지 기록 없음']);
    expect(host.textContent).toContain('한도 안내');
  });

  it('깊은 재귀는 가까운 호출부터 열두 개만 보여주고 전체 깊이를 적는다', async () => {
    const frames = Array.from({ length: 41 }, (_, i): [string, number, TraceVariable[]] => ['f', 2, [value('n', String(i))]]);
    trace(reply({ steps: [step(0, 2, frames, { depth: 900 })] }));
    await mark(2);
    await click(runButton(1));
    const stack = host.querySelector('section[aria-label="멈춘 때의 호출"]')!;
    expect(stack.querySelectorAll('li')).toHaveLength(12);
    expect(stack.querySelector('li')!.textContent).toContain('n = 40');
    expect(stack.textContent).toContain('호출 스택 · 900단계');
    expect(stack.textContent).toContain('가까운 호출 12개만');
  });

  it('C의 전역 변수를 함수의 지역 변수로 적지 않는다', async () => {
    const at = (name: string, display: string, address: string) =>
      value(name, display, { value: { type: 'int', kind: 'primitive', display, address } });
    const shared = at('count', '7', '0x10');
    trace(reply({ language: 'c', steps: [step(0, 4, [['main', 4, [shared, at('n', '3', '0x20')]]], { globals: [shared] })],
      breakpoints: { lines: [4], breakable: [2, 3, 4, 5], stopped: false } }));
    await tab(files[1]);
    await mark(4);
    await click(runButton(1));
    expect(host.querySelector('section[aria-label="멈춘 때의 호출"] li')!.textContent).toBe('실행 중 · main() · 4줄n = 3');
  });

  it('코드를 고치면 지난 결과를 지우고 중단점은 남긴다', async () => {
    trace();
    await mark(2);
    await click(runButton(1));
    await change(0, 0, '# 설명\n');
    expect(host.querySelector('section[aria-label="멈춘 때의 호출"]')).toBeNull();
    expect(rows()).toEqual(['3줄']);
  });
});

it('중단점은 저장소와 백업에 남기지 않고 다시 열면 비어 있다', async () => {
  const before = db.loadWorkspaceSnapshotSync()!.session;
  trace();
  await mark(2, 7);
  await click(runButton(2));
  await settle();
  const data = await db.loadWorkspaceState();
  expect(Object.keys(data.session).sort()).toEqual(Object.keys(before).sort());
  expect(data.session.stdin).toBe('직접 적은 입력');
  const raw = backup.serializeBackup(data.projects, data.files, data as never);
  expect(JSON.parse(raw).format).toBe('code-studio-all-v2');
  expect(raw).not.toContain('breakpoint');
  expect(JSON.stringify({ ...localStorage })).not.toContain('breakpoint');
  await act(async () => root.unmount());
  await mount();
  expect(view().state.doc.toString()).toBe(code);
  expect(host.querySelector('[aria-label$="개로 실행"]')).toBeNull();
});
