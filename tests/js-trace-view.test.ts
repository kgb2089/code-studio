// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { EditorView } from '@codemirror/view';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { BreakpointBar, StopStack } from '../src/components/BreakpointBar';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { compareRuns } from '../src/components/runDiff';
import { createWatchIndex, watchChanges } from '../src/components/variableWatch';
import { traceJavaScript, type TraceOptions } from '../src/engines/js/trace';
import { RuntimeController } from '../src/engines/runtimeController';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { captureScene } from '../src/textbook/scene';
import type { TraceResult } from '../src/types/trace';

let box: HTMLElement, root: Root;
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); box = document.createElement('div'); document.body.append(box); root = createRoot(box); });
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.unstubAllGlobals(); });
const run = async (code: string, extra: Partial<TraceOptions> = {}): Promise<TraceResult> => ({ ...await traceJavaScript({ filename: 'main.js', files: { 'main.js': code }, stdin: '', ...extra }), executionTimeMs: 1 });
const open = async (code: string, extra: Partial<TraceOptions> = {}) => {
  const traceResult = await run(code, extra), show = (currentStepIndex: number) => act(async () => root.render(React.createElement(TraceVisualizer, { language: 'javascript', sourceCode: code, isTracing: false, traceResult, currentStepIndex, isFullscreen: false, onChangeStep: () => {}, onRunTrace: () => {}, onToggleFullscreen: () => {} })));
  /** 그 줄을 count번째로 실행하기 직전의 화면. 음수면 뒤에서 센다. */
  const at = async (line: number, count = 0) => { const found = traceResult.steps.filter(step => step.line === line); await show(found.at(count)!.index); return box.textContent!; };
  return { traceResult, at, last: async () => { await show(traceResult.steps.length - 1); return box.textContent!; } };
};

describe('JavaScript 기록의 그림', () => {
  it('클래스로 만든 연결 리스트의 연결과 순회를 따라간다', async () => {
    const { at, last } = await open('class Node {\n  constructor(value) { this.value = value; this.next = null; }\n}\nlet head = null;\nfor (const v of [1, 2]) {\n  const node = new Node(v);\n  node.next = head;\n  head = node;\n}\nlet cur = head;\nwhile (cur) cur = cur.next;');
    expect(await at(5, 0)).toContain('head → null · 빈 리스트'); expect(await at(2, 0)).toContain('#1 new Node(value=1) 호출 · 깊이 1'); expect(await at(5, 1)).toContain('head 변경 · null → #1'); expect(await at(5, 2)).toContain('head 변경 · #1 → #2 · 기존 첫 노드 앞에 연결'); expect(await at(11, 1)).toContain('cur → #1'); expect(await last()).toContain('JavaScript 객체와 참조');
  });
  it('이진 트리에 넣고 중위 순회한 순서를 보여 준다', async () => {
    const { traceResult, last } = await open('function insert(node, key) {\n  if (!node) return { key, left: null, right: null };\n  if (key < node.key) node.left = insert(node.left, key);\n  else node.right = insert(node.right, key);\n  return node;\n}\nlet root = null;\nfor (const k of [5, 3, 8]) root = insert(root, k);\nfunction inorder(node) {\n  if (!node) return;\n  inorder(node.left);\n  console.log(node.key);\n  inorder(node.right);\n}\ninorder(root);');
    const text = await last(); expect(text).toContain('이진 트리 · 3개 노드'); expect(text).toContain('중위 순회　3 → 5 → 8'); expect(traceResult.stdout).toBe('3\n5\n8\n');
  });
  it('배열로 만든 스택과 큐, 교환과 2차원 배열', async () => {
    const { at, last } = await open('const stack = [];\nstack.push(1);\nstack.push(1);\nstack.pop();\nconst queue = [1, 1];\nqueue.shift();\nqueue.push(3);\nconst a = [3, 1, 2];\nif (a[0] > a[1]) {\n  [a[0], a[1]] = [a[1], a[0]];\n}\nconst dp = [[0, 0], [0, 0]];\ndp[1][0] = 7;\nconst end = 1;');
    expect(await at(4)).toContain('맨 위에 1 넣음 · [1] · 개수 1 → 2'); expect(await at(5)).toContain('맨 위에서 1 꺼냄'); expect(await at(7)).toContain('queue · 앞에서 1 꺼냄'); expect(await at(8)).toContain('queue · 뒤에 3 넣음'); expect(await at(9)).toContain('비교 중 (3 > 1)'); expect(await at(12)).toContain('a[0] ↔ a[1] 교환'); expect(await at(14)).toContain('dp[1][0] 0 → 7'); expect(await last()).toMatch(/배열 #\d/); expect(box.textContent).not.toContain('리스트 #');
  });
  it('객체와 Map의 키, 그래프의 방문 순서', async () => {
    const first = await open("const count = {};\nfor (const c of 'aba') {\n  count[c] = (count[c] ?? 0) + 1;\n}\ndelete count.b;\nconst m = new Map([['x', count]]);\nm.set('x', 1);"); expect(await first.at(2, 1)).toContain("count['a'] 추가 1"); expect(await first.at(2, 3)).toContain("count['a'] 1 → 2"); expect(await first.at(6)).toContain("count['b'] 삭제"); expect(await first.last()).toMatch(/객체 #\d+Map키 1개/);
    const graph = await open("const graph = { 0: [1, 2], 1: ['0'], 2: [] };\nconst visited = new Set(), order = [];\nfunction dfs(node) {\n  visited.add(node);\n  order.push(node);\n  for (const next of graph[node]) if (!visited.has(Number(next))) dfs(Number(next));\n}\ndfs(0);"); const text = await graph.last(); expect(text).toContain('정점 3개'); expect(text).toContain('방문 순서　0 → 1 → 2'); expect(text).toContain('0 ↔ 1');
  });
  it('재귀 호출의 번호와 반환, 쉬었다 이어지는 호출', async () => {
    const fact = await open('function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}\nfact(3);'); expect(await fact.at(2, 2)).toContain('#3 fact(n=1)'); expect(await fact.at(3, -1)).toContain('#1 fact(n=3) 반환 → 6');
    const wait = await open('async function f(n) {\n  await null;\n  n++;\n  return n;\n}\nf(1);'); expect(await wait.at(2, -1)).toContain('실행 일시 중단'); expect(await wait.at(4, -1)).toContain('#1 f(n=1) 반환 → 2');
  });
});

describe('기록을 쓰는 다른 화면', () => {
  it('관찰한 변수가 바뀐 줄을 찾는다', async () => {
    const code = 'const list = [1];\nlet total = 0;\nfunction add(n) {\n  total += n;\n  list.push(n);\n}\nadd(2);\ntotal = 0;\nfor (const v of [7, 8]) add(v);', { steps } = await run(code), index = createWatchIndex(steps, 'javascript');
    const found = watchChanges(steps, index, ['|total', '|list', '|v'], { language: 'javascript', stops: false, source: code });
    expect(found.map(each => [each.line, each.display, each.first ?? each.changes.map(change => `${change.path} ${change.before ?? ''}→${change.after ?? ''}`).join()])).toEqual([[1, '[1]', 'new'], [2, '0', 'new'], [4, '2', ' 0→2'], [5, '[1, 2]', '[1] →2'], [8, '0', ' 2→0'], [9, '7', 'new'], [4, '7', ' 0→7'], [5, '[1, 2, 7]', '[2] →7'], [9, '8', ' 7→8'], [4, '15', ' 7→15'], [5, '[1, 2, 7, 8]', '[3] →8']]); expect(index.variables.map(each => each.scope + each.name)).toEqual(['list', 'total', 'add()n', 'v']);
  });
  it('고치기 전과 후의 실행을 견준다', async () => {
    const before = 'let s = 0;\nfor (const x of [1, 2]) {\n  s += x;\n}\nconsole.log(s);', after = before.replace('s += x', 's += x * 2'), result = compareRuns(await run(before), await run(after), before, after, 'javascript'); expect(result.points.length).toBeGreaterThan(0); expect(result.valuesAt((await run(after)).steps.length - 1)).toMatchObject([{ name: 's', before: '3', after: '6' }]);
  });
  it('장면을 교재에 담는다', async () => {
    const code = "const names = ['a'];\nconst node = { value: 1, next: null };\nnames.push('b');", { steps } = await run(code), step = steps.at(-1)!;
    const scene = captureScene({ step, previous: steps.at(-2), total: steps.length, text: '끝', linked: { chains: [] }, language: 'javascript' } as never, code, 'main.js'); expect(scene).toMatchObject({ language: 'javascript', items: [{ kind: 'cells', name: 'names', items: ["'a'", "'b'"], marks: [1] }, { name: 'node' }] });
  });
  it('중단점 창과 멈춘 호출을 보여 준다', async () => {
    const stops = [{ line: 2 }], onRun = vi.fn(), onChange = vi.fn();
    await act(async () => root.render(React.createElement(BreakpointBar, { actions: { language: 'javascript', stops, onRun, onChange, onEdit: () => {} }, ended: false, steps: [], current: 0, busy: false, jump: () => {} }))); expect(box.textContent).toContain('2줄');
    const code = 'function f(n) {\n  return n;\n}\nconst top = 1;\nf(3);', { steps } = await run(code, { breakpoints: [2] }); await act(async () => root.render(React.createElement(StopStack, { step: steps[0], language: 'javascript' }))); expect(box.textContent).toContain('실행 중 · f() · 2줄'); expect(box.textContent).toContain('3');
  });
});

describe('앱에서', () => {
  const button = (text: string, scope: ParentNode = box) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
  const click = (el: HTMLElement) => act(async () => el.click()), until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + box.textContent!.slice(0, 600)); };
  it('JavaScript 파일에 중단점을 두고 조건을 붙여 실행하고, 기록에서 찾고, 고치기 전과 견준다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); Range.prototype.getClientRects = () => [] as unknown as DOMRectList; Range.prototype.getBoundingClientRect = () => new DOMRect();
    const calls: { breakpoints?: number[]; conditions?: Record<number, string> }[] = [];
    vi.spyOn(RuntimeController.prototype, 'traceCode').mockImplementation(async ({ code, filename, files, maxSteps, breakpoints, conditions }) => { calls.push({ breakpoints, conditions }); return { ...await traceJavaScript({ filename, files: { ...files, [filename]: code }, stdin: '', maxSteps, breakpoints, conditions }), executionTimeMs: 1 }; });
    const data = createInitialData(), code = 'let total = 0;\nfor (let i = 0; i < 6; i++) {\n  total += i;\n}\nconsole.log(total);', file = { id: 'js1', projectId: data.session.activeProjectId, parentId: null, name: '합.js', type: 'file' as const, content: code, createdAt: 1, updatedAt: 1 };
    await db.replaceWorkspaceInDB(data.projects, [...data.files, file], DEFAULT_SETTINGS, { ...data.session, activeFileId: 'js1', openTabs: ['js1'], language: 'javascript' } as never); const load = vi.spyOn(db, 'loadWorkspaceState'); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; });
    await until(() => box.querySelector('.cm-editor')); const view = EditorView.findFromDOM(box.querySelector<HTMLElement>('.cm-editor')!)!; await until(() => view.state.doc.toString() === code);
    await click(button('실행 추적')); await until(() => box.textContent!.includes('핵심 변화만')); expect(calls).toHaveLength(1);
    await act(async () => view.dispatch({ selection: { anchor: view.state.doc.line(3).from } })); await click(button('현재 줄 중단점 켜기·끄기')); const panel = () => box.querySelector<HTMLElement>('section[aria-label="중단점"]')!; await until(panel);
    await click(button('3줄 조건 추가', panel())); const input = panel().querySelector('input')!; expect(input.placeholder).toBe('i === 5'); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'i % 2 === 1'); input.dispatchEvent(new Event('input', { bubbles: true })); }); await act(async () => { input.form!.requestSubmit(); });
    await click(button('중단점 1개로 실행')); await until(() => calls.length === 2 && panel().textContent!.includes('3번 멈춤')); expect(calls[1]).toEqual({ breakpoints: [3], conditions: { 3: 'i % 2 === 1' } }); expect(panel().textContent).toContain('/ 6번 지남');
    vi.restoreAllMocks();
  });
});
