// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EditorView } from '@codemirror/view';
import { diagnosticCount } from '@codemirror/lint';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { parseClangDiagnostics } from '../src/engines/diagnostics';

vi.mock('../src/storage/db', async original => ({
  ...await original<typeof db>(),
  loadWorkspaceState: vi.fn(),
  saveSession: vi.fn(async () => true),
  saveLayout: vi.fn(async () => true),
}));

let root: Root;
let host: HTMLElement;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() });
  // jsdom에는 실제 화면 좌표가 없다. 문서·선택 영역·진단은 CodeMirror에서 직접 읽는다.
  vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function run(file: string) {
  const data = createInitialData();
  const node = data.files[0];
  data.files = [
    ...['a', 'b'].map(id => ({ ...node, id, name: id, type: 'folder' as const, content: '' })),
    { ...node, id: 'a1', name: 'main.c', parentId: 'a', content: '// A\nint main(void){\nreturn 0;\n}' },
    { ...node, id: 'b1', name: 'main.c', parentId: 'b', content: '// B\nint main(void){\nreturn bad;\n}' },
  ];
  Object.assign(data.session, { activeFileId: 'b1', openFileIds: ['a1', 'b1'], language: 'c' });
  vi.mocked(db.loadWorkspaceState).mockResolvedValue({ ...data, settings: DEFAULT_SETTINGS });
  const request = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue({
    language: 'c', ok: false, stdout: '', stderr: '', exitCode: 1, executionTimeMs: 5,
    terminatedReason: 'compile_error',
    diagnostics: parseClangDiagnostics(file + ':3:8: error: 잘못된 식별자'),
  });
  await act(async () => root.render(React.createElement(App)));
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true }));
  });
  expect(request.mock.calls[0][0].filename).toBe('b/main.c');
  const tab = host.querySelector('button[aria-label="main.c 탭 닫기"]')!.parentElement!;
  await act(async () => tab.click());
  const view = EditorView.findFromDOM(host.querySelector('.cm-content')!)!;
  expect(view.state.doc.line(1).text).toBe('// A');
  return view;
}

async function jump() {
  const button = [...host.querySelectorAll('button')].find(b => b.textContent?.includes('잘못된 식별자'))!;
  await act(async () => button.click());
}

it('b/main.c 오류를 선택하면 같은 이름의 첫 파일 대신 B의 3행으로 이동한다', async () => {
  const view = await run('b/main.c');
  await jump();
  expect(view.state.doc.line(1).text).toBe('// B');
  expect(view.state.selection.main.head).toBe(view.state.doc.line(3).from);
  expect(diagnosticCount(view.state)).toBe(1);
});

it('다른 폴더의 동일 파일에는 오류 밑줄을 표시하지 않는다', async () => {
  const view = await run('./b/main.c');
  expect(diagnosticCount(view.state)).toBe(0);
});

it.each(['main.c', '없는폴더/main.c'])('%s의 대상을 확정하지 못하면 파일과 커서를 유지한다', async file => {
  const view = await run(file);
  const before = view.state.selection.main.head;
  await jump();
  expect(host.textContent).toContain('오류 파일을');
  expect(view.state.doc.line(1).text).toBe('// A');
  expect(view.state.selection.main.head).toBe(before);
  expect(diagnosticCount(view.state)).toBe(0);
});

it('해설만 펼쳐도 파일, 커서와 밑줄은 바뀌지 않고 원문 선택으로만 이동한다', async () => {
  const view = await run('b/main.c');
  const before = view.state.selection.main.head;
  const summary = [...host.querySelectorAll('summary')].find(el=>el.textContent?.includes('오류 해설'))!;
  await act(async()=>summary.click());
  expect(summary.closest('details')!.open).toBe(true);
  expect(summary.closest('details')!.querySelectorAll('li')).toHaveLength(2);
  expect(host.textContent).toContain('b/main.c : 줄 3, 열 8');
  expect(view.state.doc.line(1).text).toBe('// A');
  expect(view.state.selection.main.head).toBe(before);
  expect(diagnosticCount(view.state)).toBe(0);
  await jump();
  expect(view.state.doc.line(1).text).toBe('// B');
  expect(view.state.selection.main.head).toBe(view.state.doc.line(3).from);
  expect(diagnosticCount(view.state)).toBe(1);
});
