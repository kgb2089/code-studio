// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import { importLooseFiles } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import type { FileNode } from '../src/types/ide';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => React.createElement('input', { 'aria-label': '편집기' }) }));

let root: Root | undefined;
let host: HTMLElement;
const button = (text: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === text || el.title === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const files = { 'main.c': 'int f(void);\nint main(void) { return f(); }\n', 'calc.c': '#include <stdio.h>\nint f(void) { int n; return scanf("%d", &n) != 1; }\n' };
async function mount(active: keyof typeof files, stdin = '') {
  const data = createInitialData(), projectId = data.projects[0].id;
  const nodes: FileNode[] = Object.entries(files).map(([name, content]) => ({ id: name, projectId, parentId: null, name, type: 'file', content, language: 'c', createdAt: 1, updatedAt: 1 }) as FileNode);
  await db.replaceWorkspaceInDB(data.projects, nodes, DEFAULT_SETTINGS, { ...data.session, activeProjectId: projectId, activeFileId: active, openTabIds: [active], language: 'c', stdin } as never);
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root!.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
}
const reply = (extra: object) => ({ language: 'c', ok: true, compiled: true, stdout: '5\n', stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1, isRealExecution: true, steps: [], warnings: [], ...extra }) as never;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host);
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(new EventTarget(), { controller: { postMessage: () => {} }, ready: new Promise(() => {}), getRegistration: async () => undefined }) });
});
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('여러 C 소스 파일을 실행한 화면', () => {
  it('실행하면 함께 컴파일한 파일을 알리고, 혼자 실행한 결과에는 적지 않는다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(reply({ linked: ['calc.c', 'util/list.c'] }));
    await mount('main.c'); await click(button('실행'));
    expect(run.mock.calls[0][0]).toMatchObject({ filename: 'main.c', files });
    expect(host.textContent).toContain('함께 컴파일한 파일 · calc.c, util/list.c'); expect(host.textContent).not.toContain('에서 시작했습니다');
    run.mockResolvedValue(reply({})); await click(button('실행')); expect(host.textContent).not.toContain('함께 컴파일한 파일');
  });
  it('추적한 결과에도 함께 컴파일한 파일과 시작한 파일을 알린다', async () => {
    vi.spyOn(RuntimeController.prototype, 'traceCode').mockResolvedValue(reply({ linked: ['main.c'], startedIn: 'main.c' }));
    await mount('calc.c'); await click(button('실행 추적'));
    expect(host.textContent).toContain('이 파일에는 main 함수가 없어 main.c의 main에서 시작했습니다.'); expect(host.textContent).toContain('함께 컴파일한 파일 · main.c');
  });
  it('함께 컴파일한 파일이 입력을 읽을 때도 적어 둔 값을 썼다고 알린다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(reply({ linked: ['calc.c'] }));
    await mount('main.c', '7\n'); await click(button('실행')); expect(host.textContent).toContain('표준 입력에 적어 둔 값을 사용했습니다.');
    run.mockResolvedValue(reply({})); await click(button('실행')); expect(host.textContent).not.toContain('표준 입력에 적어 둔 값을');
  });
  it('여러 파일을 한꺼번에 가져온다. 고른 목록은 읽는 동안 비워진다', async () => {
    const list = ['main.c', 'calc.h', 'memo.pdf', 'calc.c'].map(name => ({ name, text: async () => name + '의 내용' }));
    const reading = importLooseFiles(list as never, 'p', 'folder'); list.length = 0;
    expect((await reading).map(({ name, content, parentId }) => [name, content, parentId])).toEqual(['main.c', 'calc.h', 'calc.c'].map(name => [name, name + '의 내용', 'folder']));
  });
});
