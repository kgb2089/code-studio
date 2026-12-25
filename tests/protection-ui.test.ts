// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode } from '../src/types/ide';

let editor: {
  activeFile: FileNode;
  onChangeContent(id: string, content: string): void;
  onSelectTab(id: string): void;
};
let updateSettings: (patch: { autoSave: boolean }) => void;
vi.mock('../src/components/SettingsModal', () => ({ SettingsModal: (props: { onUpdateSettings: typeof updateSettings }) => {
  updateSettings = props.onUpdateSettings;
  return null;
} }));
let sidebar: {
  onCreateNode(type: 'file' | 'folder', name: string, parent: string | null): Promise<void>;
  onMoveNode(id: string, target: string | null): Promise<void>;
  onImportFiles(files: FileList, parent: string | null): Promise<void>;
  onRenameNode(id: string, name: string): Promise<void>;
  onDeleteNode(id: string): Promise<void>;
  onCreateProject(name: string): Promise<void>;
};
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => {
  editor = props;
  return null;
} }));
vi.mock('../src/components/Sidebar', () => ({ Sidebar: (props: typeof sidebar) => {
  sidebar = props;
  return null;
} }));

let root: Root;
let host: HTMLElement;
const a = 'file-user-main-py';
const b = 'file-user-main-c';
const edit = (content: string) => act(async () => editor.onChangeContent(editor.activeFile.id, content));
const status = () => host.querySelector('[aria-label="저장 상태 및 복구"]')?.textContent;
const button = (label: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === label)!;
async function settle() {
  await Promise.resolve();
  await (await db.getDB()).get('meta', 'savedAt');
}
// 탭 변경으로 시작된 세션 저장의 완료까지 React가 처리한 뒤 다음 입력을 보낸다.
async function selectTab(id: string) {
  await act(async () => editor.onSelectTab(id));
  await act(settle);
}
const flush = () => act(async () => { vi.advanceTimersByTime(400); await settle(); });
const click = (el: Element) => act(async () => { (el as HTMLElement).click(); await settle(); });
const denyLocal = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
  throw new DOMException('용량 부족', 'QuotaExceededError');
});
function denyDB() {
  const put = IDBObjectStore.prototype.put;
  return vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function(this: IDBObjectStore, item, key) {
    if (this.name === 'files') throw new Error('파일 저장 거부');
    return put.call(this, item, key);
  });
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  localStorage.clear();
  const data = createInitialData();
  data.files[0].content = '처음';
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
  const load = vi.spyOn(db, 'loadWorkspaceState');
  host = document.createElement('div');
  document.body.appendChild(host);
  // 초기 화면 배치 저장도 테스트의 가상 시간으로 제어한다.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results[0].value; });
  await act(settle);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  [true, true, '저장됨'],
  [true, false, '부분 저장'],
  [false, true, '부분 저장'],
  [false, false, '저장 실패'],
] as const)('자동 저장 결과와 경고 유지 · 동기 %s, DB %s', async (ls, idb, label) => {
  if (!ls) denyLocal();
  if (!idb) denyDB();
  await edit('최신 편집');
  await flush();
  await act(async () => vi.advanceTimersByTime(12000));
  expect(status()).toContain(label);
  expect(editor.activeFile.content).toBe('최신 편집');
  if (!ls || !idb) expect(button('다시 저장')).toBeDefined();
  if (ls !== idb) expect(host.querySelector('[role="alert"]')?.textContent).toContain(ls ? 'localStorage' : 'IndexedDB');
  if (ls && idb) expect(status()).toMatch(/\d\d:\d\d:\d\d/);
});

it('용량이 돌아오면 두 파일의 최신 편집을 재시도하고 재시작으로 확인한다', async () => {
  const ls = denyLocal(), idb = denyDB();
  await edit('A1');
  await flush();
  await edit('A2');
  await selectTab(b);
  await edit('B1');
  await flush();
  expect(status()).toContain('저장 실패');
  ls.mockRestore();
  idb.mockRestore();
  await click(button('다시 저장'));
  expect(status()).toContain('저장됨');
  expect(host.querySelector('[role="alert"]')).toBeNull();
  await act(settle);
  const data = await db.loadWorkspaceState();
  for (const files of [data.files, db.loadWorkspaceSnapshotSync()!.files, await (await db.getDB()).getAll('files')]) {
    expect(files.find(f => f.id === a)?.content).toBe('A2');
    expect(files.find(f => f.id === b)?.content).toBe('B1');
  }
});

it('이름 변경 실패 뒤 다른 파일 저장에 성공해도 경고가 남고 올바른 이름을 재시도한다', async () => {
  const failure = denyDB();
  await act(async () => sidebar.onRenameNode(a, '바뀐이름.py'));
  failure.mockRestore();
  await selectTab(b);
  await edit('다른 파일');
  await flush();
  expect(status()).toContain('부분 저장');
  await click(button('다시 저장'));
  expect((await (await db.getDB()).get('files', a))?.name).toBe('바뀐이름.py');
  expect(status()).toContain('저장됨');
});

it('활성 파일 삭제에 실패해도 열려 있는 파일 없이 재시도할 수 있다', async () => {
  const fail = vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementationOnce(() => { throw new Error('삭제 실패'); });
  await act(async () => sidebar.onDeleteNode(a));
  fail.mockRestore();
  expect(editor.activeFile).toBeNull();
  expect(status()).toContain('부분 저장');
  await click(button('다시 저장'));
  expect(await (await db.getDB()).get('files', a)).toBeUndefined();
  expect(status()).toContain('저장됨');
});

it('프로젝트와 첫 파일을 한 트랜잭션으로 저장하고 실패 시 둘 다 다시 쓴다', async () => {
  const fail = denyDB();
  await act(async () => sidebar.onCreateProject('새 프로젝트'));
  const id = editor.activeFile.projectId;
  const database = await db.getDB();
  expect(await database.get('projects', id)).toBeUndefined();
  fail.mockRestore();
  await click(button('다시 저장'));
  expect((await database.get('projects', id))?.name).toBe('새 프로젝트');
  expect((await database.get('files', editor.activeFile.id))?.projectId).toBe(id);
});

it('늦게 실패한 옛 요청이 다음 편집의 성공을 지우지 않는다', async () => {
  let finish!: (ok: boolean) => void;
  vi.spyOn(db, 'saveFileNode').mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  await edit('먼저');
  await flush();
  expect(status()).toContain('저장 중');
  await edit('나중');
  await flush();
  await act(async () => finish(false));
  expect(status()).toContain('저장됨');
  expect((await (await db.getDB()).get('files', a))?.content).toBe('나중');
});

const openPanel = async () => {
  await click(host.querySelector('[aria-label="저장 상태 및 복구"]')!);
  await act(settle);
};

it('첫 편집 전 내용을 한 번 보관하고 원본과 같은 폴더에 복구본을 연다', async () => {
  await edit('첫 편집');
  await flush();
  await edit('최신 내용');
  await flush();
  await openPanel();
  expect(host.querySelector('pre')?.textContent).toBe('처음');
  await click(button('새 파일로 복구'));
  expect(editor.activeFile.name).toBe('main_복구.py');
  expect(editor.activeFile.content).toBe('처음');
  await act(settle);
  const files = (await db.loadWorkspaceState()).files;
  expect(files.find(f => f.id === a)?.content).toBe('최신 내용');
  expect(files.find(f => f.id === editor.activeFile.id)?.content).toBe('처음');
  await selectTab(a);
  await openPanel();
  await click(button('새 파일로 복구'));
  expect(editor.activeFile.name).toBe('main_복구_2.py');
});

it('수동 복구 지점 교체를 취소하거나 확인할 수 있다', async () => {
  await edit('수동 지점');
  await flush();
  await openPanel();
  await click(button('복구 지점 교체'));
  await click(button('취소'));
  expect(host.querySelector('pre')?.textContent).toBe('처음');
  await click(button('복구 지점 교체'));
  await click(button('교체 확인'));
  await act(settle);
  expect(host.querySelector('pre')?.textContent).toBe('수동 지점');
});

it('폴더 만들기와 이동 실패를 함께 재시도해 부모 관계를 보존한다', async () => {
  const fail = denyDB();
  await act(async () => sidebar.onCreateNode('folder', '연습', null));
  const folder = db.loadWorkspaceSnapshotSync()!.files.find(f => f.name === '연습')!;
  await act(async () => sidebar.onMoveNode(a, folder.id));
  expect(status()).toContain('부분 저장');
  fail.mockRestore();
  await click(button('다시 저장'));
  const database = await db.getDB();
  expect((await database.get('files', folder.id))?.name).toBe('연습');
  expect((await database.get('files', a))?.parentId).toBe(folder.id);
});

it('가져온 파일의 DB 쓰기가 거부되어도 화면에 유지하고 다시 저장한다', async () => {
  const fail = denyDB();
  const input = [{ name: '불러오기.py', text: async () => 'print(42)' }] as unknown as FileList;
  await act(async () => sidebar.onImportFiles(input, null));
  await act(settle);
  expect(status()).toContain('부분 저장');
  expect(editor.activeFile.content).toBe('print(42)');
  fail.mockRestore();
  await click(button('다시 저장'));
  expect((await (await db.getDB()).get('files', editor.activeFile.id))?.content).toBe('print(42)');
});

it('자동 저장을 끄면 동기 사본만 유지하고 지금 저장으로 두 탭을 모두 기록한다', async () => {
  await act(async () => updateSettings({ autoSave: false }));
  await edit('수동 A');
  await selectTab(b);
  await edit('수동 B');
  await flush();
  expect(status()).toContain('수동 저장 필요');
  expect(db.loadWorkspaceSnapshotSync()!.files.find(f => f.id === a)?.content).toBe('수동 A');
  const database = await db.getDB();
  expect((await database.get('files', a))?.content).toBe('처음');
  await openPanel();
  await click(button('지금 저장'));
  await act(settle);
  expect(status()).toContain('저장됨');
  expect((await database.get('files', a))?.content).toBe('수동 A');
  expect((await database.get('files', b))?.content).toBe('수동 B');
});
