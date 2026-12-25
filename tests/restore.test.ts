import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, expect, it, vi } from 'vitest';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function workspace(content: string) {
  const { projects, files, session } = createInitialData();
  return {
    projects: [{ ...projects[0], name: content }],
    files: [{ ...files[0], content }],
    session: { ...session, openFileIds: [files[0].id], stdin: '표준 입력' },
    settings: DEFAULT_SETTINGS,
  };
}

async function setup() {
  vi.resetModules();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(Date, 'now').mockReturnValue(1000);
  let raw: string | null = null;
  const local = {
    getItem: () => raw,
    setItem: (_: string, value: string) => { raw = value; },
  };
  vi.stubGlobal('window', { localStorage: local });
  const api = await import('../src/storage/db');
  const replace = (state: ReturnType<typeof workspace>) =>
    api.replaceWorkspaceInDB(state.projects, state.files, state.settings, state.session);
  await replace(workspace('기존'));
  const db = await api.getDB();
  return { api, replace, db, local };
}

function denyWrite(local: { setItem: (key: string, value: string) => void }) {
  return vi.spyOn(local, 'setItem').mockImplementation(() => {
    throw new DOMException('용량 부족', 'QuotaExceededError');
  });
}

it('용량 초과와 IndexedDB 접근 실패가 겹치면 두 저장 실패를 호출자에게 알린다', async () => {
  const { local, replace } = await setup();
  denyWrite(local);
  vi.stubGlobal('indexedDB', undefined);
  expect(await replace(workspace('복원'))).toEqual({ localStorage: false, indexedDB: false });
});

it.each([[true, true], [false, true], [true, false], [false, false]])(
  'localStorage %s, IndexedDB %s 조합에서 저장 내용과 재시작 결과가 일치한다',
  async (ls, idb) => {
    const { api, replace, db, local } = await setup();
    const original = local.getItem();
    const before = await db.get('meta', 'savedAt');
    const deny = !ls && denyWrite(local);
    const fail = vi.spyOn(IDBObjectStore.prototype, 'put');
    if (!idb) fail.mockImplementationOnce(() => { throw new Error('쓰기 거부'); });
    const next = workspace('복원');
    expect(await replace(next)).toEqual({ localStorage: ls, indexedDB: idb });
    fail.mockRestore();
    if (ls) expect(api.loadWorkspaceSnapshotSync()).toMatchObject(next);
    else expect(local.getItem()).toEqual(original);
    expect((await db.getAll('files'))[0].content).toEqual(idb ? '복원' : '기존');
    if (ls || idb) {
      await api.saveSession(next.session);
      await api.saveLayout({ sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false,
        bottomHeight: 200, portraitVizHeight: 300, sidebarWidth: 230, rightPanelWidth: 390 });
    }
    if (!idb) expect(await db.get('meta', 'savedAt')).toBe(before);
    if (deny) deny.mockRestore();
    db.close();
    vi.resetModules();
    const restarted = await import('../src/storage/db');
    const expected = ls || idb ? next : workspace('기존');
    expect(await restarted.loadWorkspaceState()).toMatchObject(expected);
    expect((await (await restarted.getDB()).getAll('files'))[0].content).toBe(expected.files[0].content);
    expect(restarted.loadWorkspaceSnapshotSync()).toMatchObject(expected);
  }
);

it('이전 파일의 지연 쓰기가 복원 직후 같은 ID의 파일을 덮지 않는다', async () => {
  const { api, db, replace } = await setup();
  const oldSave = api.saveFileNode(workspace('이전 입력').files[0]);
  await Promise.all([oldSave, replace(workspace('복원'))]);
  expect((await db.getAll('files'))[0].content).toBe('복원');
});

it('쓰기 시간 초과 시 트랜잭션을 중단하고 이전 DB를 보존한 뒤 재시도한다', async () => {
  const { replace, db, local } = await setup();
  const deny = denyWrite(local);
  const abort = vi.spyOn(IDBTransaction.prototype, 'abort');
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const saving = replace(workspace('늦은 쓰기'));
  await Promise.resolve();
  await Promise.resolve();
  vi.advanceTimersByTime(5000);
  expect(await saving).toEqual({ localStorage: false, indexedDB: false });
  expect(abort).toHaveBeenCalled();
  expect((await db.getAll('files'))[0].content).toBe('기존');
  vi.useRealTimers();
  deny.mockRestore();
  expect(await replace(workspace('재시도'))).toEqual({ localStorage: true, indexedDB: true });
  expect((await db.getAll('files'))[0].content).toBe('재시도');
});

it('열기 제한 시간이 지난 다음 DB가 열려도 늦게 전체 교체하지 않는다', async () => {
  const { db, local } = await setup();
  db.close();
  vi.resetModules();
  const api = await import('../src/storage/db');
  denyWrite(local);
  const next = workspace('지연');
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const pending = api.replaceWorkspaceInDB(next.projects, next.files, next.settings, next.session);
  vi.advanceTimersByTime(5000);
  expect(await pending).toEqual({ localStorage: false, indexedDB: false });
  vi.useRealTimers();
  expect((await (await api.getDB()).getAll('files'))[0].content).toBe('기존');
});

it('시간 초과 시 이미 커밋 중이라 중단할 수 없으면 실제 저장 결과를 따른다', async () => {
  const { replace, db, local } = await setup();
  denyWrite(local);
  const abort = vi.spyOn(IDBTransaction.prototype, 'abort').mockImplementationOnce(() => {
    throw new DOMException('커밋 중', 'InvalidStateError');
  });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const saving = replace(workspace('커밋'));
  await Promise.resolve();
  await Promise.resolve();
  vi.advanceTimersByTime(5000);
  expect(abort).toHaveBeenCalledOnce();
  expect(await saving).toEqual({ localStorage: false, indexedDB: true });
  expect((await db.getAll('files'))[0].content).toBe('커밋');
});
