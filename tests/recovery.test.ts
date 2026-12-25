import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { MAX_RECOVERY_LENGTH, recoveryKey } from '../src/storage/recovery';

let api: typeof import('../src/storage/db');
let data: ReturnType<typeof createInitialData>;
const replace = () => api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
const local = new Map<string, string>();

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  local.clear();
  vi.stubGlobal('window', { localStorage: {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
  } });
  api = await import('../src/storage/db');
  data = createInitialData();
  data.files[0].content = '원본';
  await replace();
  await api.loadWorkspaceState();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('수동 지점을 자동 쓰기로 바꾸지 않고 한도 초과나 저장 예외도 원본에 영향을 주지 않는다', async () => {
  const file = data.files[0];
  const db = await api.getDB();
  const before = await db.get('meta', 'savedAt');
  expect(await api.saveRecoveryPoint(file, 'manual')).toBe(true);
  const next = { ...file, content: '변경' };
  expect(await api.saveRecoveryPoint(next, 'auto')).toBe(true);
  expect(await api.saveRecoveryPoint({ ...file, content: '가'.repeat(MAX_RECOVERY_LENGTH + 1) }, 'manual')).toBe(false);
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new DOMException('한도 초과', 'QuotaExceededError'); });
  expect(await api.saveRecoveryPoint(next, 'manual')).toBe(false);
  expect((await api.readRecoveryPoint(file))?.content).toBe('원본');
  expect((await db.get('files', file.id))?.content).toBe('원본');
  expect(await db.get('meta', 'savedAt')).toBe(before);
});

it('파일과 프로젝트, 생성 시각이 일치하는 정상 지점만 읽는다', async () => {
  const file = data.files[0];
  await api.saveRecoveryPoint(file, 'manual');
  expect(await api.readRecoveryPoint({ ...file, projectId: '다른 프로젝트' })).toBeNull();
  expect(await api.readRecoveryPoint({ ...file, createdAt: file.createdAt + 1 })).toBeNull();
  await (await api.getDB()).put('meta', { fileId: file.id, content: 123 }, recoveryKey(file.id));
  expect(await api.readRecoveryPoint(file)).toBeNull();
});

it.each(['파일', '프로젝트', '전체 복원', '부분 복원', '삭제 후 동기화'])('%s 처리 후 이전 지점이 남지 않는다', async mode => {
  const file = data.files[0];
  const db = await api.getDB();
  expect(await api.saveRecoveryPoint(file, 'manual')).toBe(true);
  if (mode === '파일') await api.deleteFileNodes([file.id]);
  if (mode === '프로젝트') await api.deleteProjectFromDB(file.projectId);
  if (mode === '전체 복원') await replace();
  if (mode === '부분 복원') {
    vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementationOnce(() => { throw new Error('거부'); });
    expect(await replace()).toEqual({ localStorage: true, indexedDB: false });
    await expect(api.readRecoveryPoint(file)).rejects.toThrow();
    api.saveWorkspaceSnapshotSync({ ...data, settings: DEFAULT_SETTINGS });
    vi.resetModules();
    api = await import('../src/storage/db');
    await api.loadWorkspaceState();
  }
  if (mode === '삭제 후 동기화') {
    api.saveWorkspaceSnapshotSync({ ...data, files: data.files.slice(1), settings: DEFAULT_SETTINGS });
    await api.loadWorkspaceState();
  }
  expect(await db.get('meta', recoveryKey(file.id))).toBeUndefined();
});

it('DB에서 파일 저장이 실패한 뒤 저장 공간이 부족해져도 세션 시각으로 이전 DB를 선택하지 않는다', async () => {
  const file = { ...data.files[0], content: '보존할 편집' };
  const next = { ...data, files: [file, ...data.files.slice(1)], settings: DEFAULT_SETTINGS };
  api.saveWorkspaceSnapshotSync(next);
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new Error('쓰기 실패'); });
  expect(await api.saveFileNode(file)).toBe(false);
  vi.spyOn(window.localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('공간 부족'); });
  expect(api.saveWorkspaceSnapshotSync(next)).toBe(false);
  await api.saveSession(next.session);
  expect((await api.loadWorkspaceState()).files.find(f => f.id === file.id)?.content).toBe(file.content);
});

it('같은 파일을 다시 저장할 때 DB만 복구되어도 최신 본문으로 재시작한다', async () => {
  const file = { ...data.files[0], content: '첫 편집' };
  const next = { ...data, files: [file, ...data.files.slice(1)], settings: DEFAULT_SETTINGS };
  api.saveWorkspaceSnapshotSync(next);
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new Error('쓰기 실패'); });
  expect(await api.saveFileNode(file)).toBe(false);
  const latest = { ...file, content: '새 편집' };
  vi.spyOn(window.localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('공간 부족'); });
  expect(api.saveWorkspaceSnapshotSync({ ...next, files: [latest, ...next.files.slice(1)] })).toBe(false);
  expect(await api.saveFileNode(latest)).toBe(true);
  expect((await api.loadWorkspaceState()).files.find(f => f.id === file.id)?.content).toBe(latest.content);
});
