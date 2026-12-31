// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openField } from './hub-tools';
import App from '../src/App';
import { explainDiagnostic, explainExecution } from '../src/diagnostics/explain';
import { extensionOf, isSupportedName, languageOf, runnableLanguage } from '../src/engines/languages';
import { shutDoors } from '../src/engines/js/sandbox';
import { RuntimeController } from '../src/engines/runtimeController';
import { readExtras } from '../src/storage/backupState';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { readBook } from '../src/textbook/records';
import type { ExecutionResult, FileNode, WorkspaceSession } from '../src/types/ide';
import { formatCode } from '../src/utils/formatter';

// 화면에서 숨긴 JavaScript를 켜고 확인한다.
vi.mock('../src/engines/shown', () => ({ showJavaScript: true }));

let editor: { activeFile: FileNode };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
const failed = (message: string): ExecutionResult => ({ language: 'javascript', ok: false, stdout: '', stderr: message, diagnostics: [{ file: 'main.js', line: 1, column: 1, severity: 'error', message }], exitCode: 1, executionTimeMs: 1, terminatedReason: 'runtime_error' });

describe('언어 구분', () => {
  it('확장자로 언어를 정한다', () => { expect(['a.py', 'a.c', 'a.h', 'A.JS', 'a.txt', 'js'].map(languageOf)).toEqual(['python', 'c', 'c', 'javascript', undefined, undefined]); expect(runnableLanguage('a.h')).toBeUndefined(); expect(extensionOf('javascript')).toBe('.js'); expect(['a.js', 'a.ts', 'a.json'].map(isSupportedName)).toEqual([true, false, false]); });
  it('JavaScript를 쓰던 백업과 교재를 읽고, 모르는 언어는 멈춘다', () => {
    const { projects, files, session } = createInitialData(), ids = new Set(projects.map(project => project.id)), nodes = new Map(files.map(file => [file.id, file]));
    const read = (language: string) => readExtras({ settings: DEFAULT_SETTINGS, layout: { sidebarWidth: 260, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false }, session: { ...session, testCases: [], language } }, ids, nodes).session.language; expect(read('javascript')).toBe('javascript'); expect(() => read('ruby')).toThrow();
    const book = (language: string) => readBook({ version: 1, id: 'b1', title: '교재', createdAt: 1, updatedAt: 1, blocks: [{ id: 'k1', type: 'code', language, name: 'a', code: '1' }] }); expect(book('javascript')?.blocks).toHaveLength(1); expect(book('ruby')?.blocks).toEqual([]);
  });
});
describe('오류 해설', () => {
  it.each([
    ["ReferenceError: x is not defined", "ReferenceError: Can't find variable: x"], ["TypeError: Cannot read properties of undefined (reading 'a')", "TypeError: undefined is not an object (evaluating 'b.a')"], ['TypeError: Assignment to constant variable.', 'TypeError: Attempted to assign to readonly property.'],
    ["TypeError: o.go is not a function", "TypeError: o.go is not a function. (In 'o.go()', 'o.go' is undefined)"], ['RangeError: Maximum call stack size exceeded', 'RangeError: Maximum call stack size exceeded.'], ["ReferenceError: Cannot access 'q' before initialization", 'ReferenceError: Cannot access uninitialized variable.'], ['TypeError: 5 is not iterable', 'TypeError: number is not iterable'],
  ])('Chrome의 "%s"와 Safari의 말을 같은 뜻으로 읽는다', (chrome, safari) => { const guide = explainDiagnostic('javascript', failed(chrome).diagnostics[0]); expect(guide).toBeDefined(); expect(explainDiagnostic('javascript', failed(safari).diagnostics[0])).toBe(guide); });
  it('모르는 오류와 종료 코드에도 안내한다', () => { expect(explainDiagnostic('javascript', failed('MyProblem: 이상').diagnostics[0])!.title).toContain('오류의 이름'); expect(explainDiagnostic('javascript', failed('Error: 직접').diagnostics[0])!.title).toContain('던진 오류'); expect(explainExecution({ ...failed(''), diagnostics: [] })!.checks[0]).toContain('process.exit'); });
});
describe('코드 정리와 안전', () => {
  it('괄호에 맞추어 들여 쓰고 백틱 안의 글은 그대로 둔다', () => {
    const code = "function f(a) {\nif (a) {\nconst s = `x {\n  그대로  \n${a.map(b => {\nreturn b;\n})} )`;\ncall({\nx: 1,\n}, [\n1,\n]);\nlist\n.map(x => x)\n}\nconst r = /[/{]/.test('}'); // {\nswitch (a) {\ncase 1:\nbreak;\n}\n}";
    const out = formatCode(code, 'javascript', 2); expect(out).toBe("function f(a) {\n  if (a) {\n    const s = `x {\n  그대로  \n${a.map(b => {\n      return b;\n    })} )`;\n    call({\n      x: 1,\n    }, [\n      1,\n    ]);\n    list\n      .map(x => x)\n  }\n  const r = /[/{]/.test('}'); // {\n  switch (a) {\n  case 1:\n    break;\n  }\n}\n"); expect(formatCode(out, 'javascript', 2)).toBe(out);
  });
  it('통신과 저장 기능을 지우고 계산에 쓰는 것은 남긴다', () => {
    const base = { fetch: 1, indexedDB: 1 }, scope = Object.assign(Object.create(base), { XMLHttpRequest: 1, caches: 1, Math, setTimeout: 1, mine: 1 }); Object.defineProperty(scope, 'fixed', { value: 1, writable: false, configurable: false });
    expect(shutDoors(scope)).toEqual(['fixed']); expect(Object.keys(scope)).toEqual(['Math', 'setTimeout']); expect(Object.keys(base)).toEqual([]);
  });
});
describe('실행 워커', () => {
  it('실행 한 번마다 새 워커를 쓴다', async () => {
    class TestWorker { static all: TestWorker[] = []; onmessage!: (event: { data: unknown }) => void; terminate = vi.fn(); posted: { id: string }[] = []; constructor() { TestWorker.all.push(this); } postMessage(message: { id: string }) { this.posted.push(message); } }
    vi.stubGlobal('Worker', TestWorker); const controller = new RuntimeController(), params = { filename: 'main.js', code: '', files: {}, stdin: '', timeoutSec: 5 };
    for (const [language, workers] of [['javascript', 2], ['python', 1]] as const) {
      TestWorker.all = [];
      for (let i = 0; i < 2; i++) { const job = controller.runCode({ ...params, language }), worker = TestWorker.all.at(-1)!; worker.onmessage({ data: { type: 'run-result', id: worker.posted.at(-1)!.id, result: { ok: true } } }); expect((await job).ok).toBe(true); }
      expect(TestWorker.all).toHaveLength(workers);
    }
    vi.unstubAllGlobals();
  });
});

describe('화면', () => {
  let root: Root, host: HTMLElement;
  const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
  const click = (el: HTMLElement) => act(async () => el.click()), until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-300)); };
  const runs: { language: string; filename: string; code: string }[] = [];
  beforeEach(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); runs.length = 0; host = document.createElement('div'); document.body.appendChild(host);
    vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ language, filename, code }) => { runs.push({ language, filename, code }); return failed('ReferenceError: x is not defined'); });
    const data = createInitialData(), now = 1, file: FileNode = { id: 'js1', projectId: data.session.activeProjectId, parentId: null, name: '연습.js', type: 'file', content: 'x', createdAt: now, updatedAt: now }, session: WorkspaceSession = { ...data.session };
    await db.replaceWorkspaceInDB(data.projects, [...data.files, file], DEFAULT_SETTINGS, session); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile);
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it('JS를 누르면 그 언어의 파일을 열고 받을 것 없이 실행한다', async () => {
    await click(button('JavaScript')); expect(editor.activeFile.name).toBe('연습.js'); expect(host.querySelector('footer')!.textContent).toContain('JavaScript (브라우저)'); await click(button('실행')); await until(() => runs.length); expect(runs[0]).toEqual({ language: 'javascript', filename: '연습.js', code: 'x' }); await until(() => host.textContent!.includes('현재 위치에서 이 이름을 찾지 못했습니다.'));
    expect(db.loadWorkspaceSnapshotSync()!.session!.language).toBe('javascript');
  });
  it('JavaScript를 쓰는 중에도 문제은행과 문법은 두 언어로 연다', async () => { await click(button('JavaScript')); await click(button('학습 모드')); expect(host.querySelector('[data-help="learn-hub"]')).toBeTruthy(); await openField(host, '문법'); await until(() => host.querySelector('[data-help="grammar-language"]')); expect(host.querySelector('[data-help="grammar-language"] [aria-pressed="true"]')!.textContent).toBe('Python'); });
});
