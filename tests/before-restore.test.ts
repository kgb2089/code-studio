import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { serializeBackup, parseWorkspace } from '../src/storage/backup';

const local = new Map<string, string>();
const storage = {
  getItem: (key: string) => local.get(key) ?? null,
  setItem: (key: string, value: string) => { local.set(key, value); },
  removeItem: (key: string) => local.delete(key),
};
let api: typeof import('../src/storage/db');
function state(text: string) {
  const { projects, files, session } = createInitialData();
  files[0].content = text;
  return { projects, files, settings: DEFAULT_SETTINGS,
    session: { ...session, stdin: text, testCases: [] },
    layout: { sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false,
      sidebarWidth: 245, rightPanelWidth: 360, bottomHeight: 195, portraitVizHeight: 300 } };
}
const previous = (text: string) => {
  const s = state(text);
  return serializeBackup(s.projects, s.files, s);
};
async function replace(text: string, prior?: string) {
  const s = state(text);
  return api.replaceWorkspaceInDB(s.projects, s.files, s.settings, s.session, s.layout, prior);
}
const read = async () => parseWorkspace((await api.readBeforeRestore())!).files[0].content;
function blockDB() {
  const put = IDBObjectStore.prototype.put;
  return vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function(this: IDBObjectStore, value, key) {
    if (this.name === 'files') throw new Error('복원 본문 쓰기 실패');
    return put.call(this, value, key);
  });
}
beforeEach(async () => {
  vi.resetModules();
  local.clear();
  vi.stubGlobal('window', { localStorage: storage });
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  api = await import('../src/storage/db');
  await replace('기존');
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it.each([[true,true],[true,false],[false,true],[false,false]])('복원 전 사본과 재시작 · 동기 %s DB %s', async (ls, db) => {
  if (!db) blockDB();
  if (!ls) vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('공간 부족'); });
  expect(await replace('가져옴', previous('마지막 입력'))).toEqual({ localStorage: ls, indexedDB: db });
  vi.restoreAllMocks();
  vi.resetModules();
  api = await import('../src/storage/db');
  const loaded = await api.loadWorkspaceState();
  expect(loaded.files.find(f => f.id === 'file-user-main-py')?.content).toBe(ls || db ? '가져옴' : '기존');
  if (ls || db) expect(await read()).toBe('마지막 입력');
  else expect(await api.readBeforeRestore()).toBeNull();
});
it('이전 사본 보관을 두 곳에서 모두 거부하면 프로젝트를 교체하지 않는다', async () => {
  const put = IDBObjectStore.prototype.put;
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function(this: IDBObjectStore, value, key) {
    if (key === 'beforeRestore') throw new Error('보관 실패');
    return put.call(this, value, key);
  });
  const original = storage.setItem;
  vi.spyOn(storage, 'setItem').mockImplementation((key, value) => {
    if (key === 'code-studio-before-restore-v1') throw new Error('보관 실패');
    original(key, value);
  });
  expect(await replace('교체 금지', previous('기존'))).toEqual({ localStorage: false, indexedDB: false });
  expect(api.loadWorkspaceSnapshotSync()!.files[0].content).toBe('기존');
  expect((await (await api.getDB()).get('files', 'file-user-main-py'))?.content).toBe('기존');
});
it('동기 저장까지 실패한 재복원은 기존 자동 사본을 유지한다', async () => {
  blockDB();
  await replace('두 번째', previous('첫 번째'));
  const original = storage.setItem;
  vi.spyOn(storage, 'setItem').mockImplementation((key, value) => {
    if (key === 'code-studio-workspace-v1') throw new Error('쓰기 실패');
    original(key, value);
  });
  expect(await replace('세 번째', previous('두 번째'))).toEqual({ localStorage: false, indexedDB: false });
  expect(await read()).toBe('첫 번째');
  expect(api.loadWorkspaceSnapshotSync()!.files[0].content).toBe('두 번째');
});
it('DB와 동기 저장이 번갈아 성공해도 가장 최근 복원 직전 사본을 연다', async () => {
  await replace('B', previous('A'));
  const fail = blockDB();
  await replace('C', previous('B'));
  expect(await read()).toBe('B');
  fail.mockRestore();
  await replace('D', previous('C'));
  expect(await read()).toBe('C');
});
