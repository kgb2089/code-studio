import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import type { AppSettings, FileNode, LayoutState, Project, WorkspaceSession } from '../types/ide';
import { fileKey, projectKey, type SaveKey } from './saveKeys';
import { MAX_RECOVERY_LENGTH, recoveryKey, validPoint, type RecoveryPoint } from './recovery';
import { historyKey, readHistory, type History } from './history/records';
import { readBase, sqlKey, type SqlBase } from '../sql/records';
import { bookKey, readBook, type Textbook } from '../textbook/records';
import { createInitialData, DEFAULT_SETTINGS } from './defaults';

interface CodeStudioDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
  };
  files: {
    key: string;
    value: FileNode;
    indexes: { 'by-project': string };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

export interface WorkspaceSnapshot {
  version: 1;
  savedAt: number;
  projects: Project[];
  files: FileNode[];
  settings: AppSettings;
  session: WorkspaceSession;
  layout?: LayoutState;
  // 전체 복원에서 DB에 쓰지 못한 경우에만 다음 동기화로 전달한다.
  resetRecovery?: boolean;
}

const DB_NAME = 'code-studio-db';
const DB_VERSION = 1;
const LS_SNAPSHOT_KEY = 'code-studio-workspace-v1';

// 큰 전체 사본은 그대로 두고 현재 파일의 연속 입력만 작은 키에 즉시 기록한다.
const EDIT_KEY = 'code-studio-edit-v1';
const LARGE_SNAPSHOT = 64 * 1024;
let base: (WorkspaceData & { savedAt: number }) | undefined;
let pendingSnapshot: WorkspaceData | undefined;

let dbPromise: Promise<IDBPDatabase<CodeStudioDB>> | null = null;

// 같은 밀리초에 복원하거나 시계가 뒤로 가도 과거 사본이 우선하지 않게 한다.
let lastSavedAt = 0;
let generation = 0;
let replacing = false;
let needsFullSync = false;
let resetRecovery = false;
let snapshotSaved = false;
const incompleteWrites = new Set<SaveKey>();

function nextSavedAt() {
  lastSavedAt = Math.max(Date.now(), lastSavedAt + 1);
  return lastSavedAt;
}

/**
 * localStorage 동기 스냅샷 읽기 (iPadOS PWA 냉기동 및 IndexedDB 지연/실패 대비 이중 안전장치)
 */
export function loadWorkspaceSnapshotSync(): WorkspaceSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LS_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    if (
      !parsed ||
      !Array.isArray(parsed.projects) ||
      parsed.projects.length === 0 ||
      !Array.isArray(parsed.files) ||
      !parsed.session
    ) {
      return null;
    }
    let savedAt = Number.isSafeInteger(parsed.savedAt) ? parsed.savedAt! : 0;
    try {
      const edit = JSON.parse(window.localStorage.getItem(EDIT_KEY) || 'null');
      if (edit?.baseAt === savedAt && Number.isSafeInteger(edit.savedAt) && edit.savedAt > savedAt &&
          typeof edit.content === 'string' && Number.isSafeInteger(edit.updatedAt)) {
        const file = parsed.files.find(f => f.type === 'file' && f.id === edit.id && f.projectId === edit.projectId);
        if (file) {
          file.content = edit.content;
          file.updatedAt = edit.updatedAt;
          savedAt = edit.savedAt;
        }
      }
    } catch { /* 임시 편집만 손상된 경우 정상 전체 사본을 유지한다. */ }
    lastSavedAt = Math.max(lastSavedAt, savedAt);
    return {
      version: 1,
      savedAt,
      projects: parsed.projects.sort((a, b) => a.createdAt - b.createdAt),
      files: parsed.files,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      session: parsed.session,
      layout: parsed.layout,
      ...(parsed.resetRecovery === true && { resetRecovery: true }),
    };
  } catch {
    return null;
  }
}

type WorkspaceData = Omit<WorkspaceSnapshot, 'version' | 'savedAt'>;

export function saveWorkspaceSnapshotSync(snapshot: WorkspaceData & { savedAt?: number }): boolean {
  snapshotSaved = false;
  base = undefined;
  pendingSnapshot = undefined;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const savedAt = snapshot.savedAt ?? nextSavedAt();
    const payload: WorkspaceSnapshot = {
      ...snapshot, version: 1, savedAt, ...(resetRecovery && { resetRecovery: true }),
    };
    const raw = JSON.stringify(payload);
    window.localStorage.setItem(LS_SNAPSHOT_KEY, raw);
    base = raw.length >= LARGE_SNAPSHOT ? payload : undefined;
    // 먼저 전체 사본을 확정한다. 삭제에 실패해도 baseAt이 달라 이전 편집은 무시된다.
    try { window.localStorage.removeItem?.(EDIT_KEY); } catch { /* 이미 전체 저장 완료 */ }
    snapshotSaved = true;
    lastSavedAt = Math.max(lastSavedAt, savedAt);
    return true;
  } catch (err) {
    console.warn('[DB] localStorage 스냅샷 저장 실패:', err);
    return false;
  }
}

// 파일 구조나 세션이 함께 바뀌면 항상 전체 저장한다. 입력은 편집기에서 생성한 노드만 허용한다.
export function saveAutoSnapshot(snapshot: WorkspaceData, edited?: FileNode): boolean {
  return writeAutoSnapshot(snapshot, edited).compact;
}

export function writeAutoSnapshot(snapshot: WorkspaceData, edited?: FileNode) {
  const original = base;
  if (original && edited && snapshot.projects === original.projects && snapshot.settings === original.settings &&
      snapshot.session === original.session && snapshot.layout === original.layout &&
      snapshot.files.length === original.files.length && snapshot.files.includes(edited) &&
      snapshot.files.every((f, i) => {
        const old = original.files[i];
        return f === old || (f === edited && old.id === f.id && old.projectId === f.projectId &&
          old.name === f.name && old.parentId === f.parentId && old.type === 'file');
      })) {
    try {
      const { id, projectId, content, updatedAt } = edited;
      window.localStorage.setItem(EDIT_KEY, JSON.stringify({
        baseAt: original.savedAt, savedAt: nextSavedAt(), id, projectId, content, updatedAt,
      }));
      snapshotSaved = true;
      pendingSnapshot = snapshot;
      return { saved: true, compact: true };
    } catch { /* 보조 키의 여유 공간이 없으면 기존 전체 키를 교체해 본다. */ }
  }
  return { saved: saveWorkspaceSnapshotSync(snapshot), compact: false };
}

export function compactSnapshot() {
  if (!pendingSnapshot || replacing) return;
  const pending = pendingSnapshot;
  if (!saveWorkspaceSnapshotSync(pending)) {
    // 기존 사본과 편집 기록은 아직 유효하다. 메타데이터 쓰기가 그보다 앞서지 않게 한다.
    snapshotSaved = true;
    pendingSnapshot = pending;
  }
}

export function getDB(): Promise<IDBPDatabase<CodeStudioDB>> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB를 사용할 수 없는 환경입니다.'));
  }
  if (!dbPromise) {
    dbPromise = openDB<CodeStudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('files')) {
          const store = db.createObjectStore('files', { keyPath: 'id' });
          store.createIndex('by-project', 'projectId');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
      terminated() {
        dbPromise = null;
      },
      blocked() {
        console.warn('[DB] IndexedDB 업그레이드가 다른 탭에 의해 대기 중입니다.');
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} 시간 초과 (${ms}ms)`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const bookRange = () => IDBKeyRange.bound('book:', 'book;', false, true);
const baseRange = () => IDBKeyRange.bound('sql:', 'sql;', false, true);

async function writeFullStateToIDB(
  db: IDBPDatabase<CodeStudioDB>,
  state: WorkspaceData & { savedAt: number },
  before?: BeforeRestore,
  books?: readonly Textbook[],
  bases?: readonly SqlBase[],
): Promise<void> {
  const tx = db.transaction(['projects', 'files', 'meta'], 'readwrite');
  // 대기만 끝내면 늦은 커밋이 작업 공간을 바꿀 수 있다. 중단이 불가능하면 실제 결과를 기다린다.
  const abort = () => {
    try { tx.abort(); } catch { /* 이미 종료됐거나 커밋 중 */ }
  };
  const timer = setTimeout(abort, 5000);
  const ops: Promise<unknown>[] = [tx.done];
  try {
    const projects = tx.objectStore('projects');
    const files = tx.objectStore('files');
    const meta = tx.objectStore('meta');
    // 사본 보관과 본문 교체는 함께 커밋하거나 모두 되돌린다.
    if (before) {
      ops.push(meta.put(before, 'beforeRestore'));
      // 교재와 SQL 실습 자료는 따로 저장되어 있으므로, 바꾸기 전의 것을 같은 작업 안에서 사본에 옮긴다.
      if (books || bases) ops.push(Promise.all([books ? meta.getAll(bookRange()) : [], bases ? meta.getAll(baseRange()) : []]).then(([oldBooks, oldBases]) => oldBooks.length || oldBases.length
        ? meta.put({ ...before, ...(oldBooks.length ? { books: oldBooks } : {}), ...(oldBases.length ? { bases: oldBases } : {}) }, 'beforeRestore') : undefined));
    }
    const range = IDBKeyRange.bound('recovery:', 'recovery;', false, true);
    if (state.resetRecovery) ops.push(meta.delete(range));
    else {
      // localStorage만 반영된 삭제도 다음 전체 동기화에서 정리한다.
      const keep = new Set(state.files.map(file => recoveryKey(file.id)));
      ops.push(meta.getAllKeys(range).then(keys =>
        Promise.all(keys.filter(key => !keep.has(key)).map(async key => meta.delete(key)))));
    }
    // 교재가 없는 백업이면 지금 교재를 그대로 둔다.
    if (books) {
      ops.push(meta.delete(bookRange()));
      for (const book of books) ops.push(meta.put(book, bookKey(book.id)));
    }
    if (bases) {
      ops.push(meta.delete(baseRange()));
      for (const base of bases) ops.push(meta.put(base, sqlKey(base.id)));
    }
    // 변경 이력은 같은 프로젝트가 남아 있을 때만 지킨다. 전체 복원 뒤에도 복원 전의 버전을 볼 수 있다.
    const kept = new Set(state.projects.map(project => historyKey(project.id)));
    ops.push(meta.getAllKeys(IDBKeyRange.bound('history:', 'history;', false, true)).then(keys =>
      Promise.all(keys.filter(key => !kept.has(key)).map(async key => meta.delete(key)))));
    ops.push(projects.clear());
    ops.push(files.clear());
    for (const project of state.projects) ops.push(projects.put(project));
    for (const file of state.files) ops.push(files.put(file));
    ops.push(meta.put(state.settings, 'settings'));
    ops.push(meta.put(state.session, 'session'));
    ops.push(meta.put(state.savedAt, 'savedAt'));
    if (state.layout) ops.push(meta.put(state.layout, 'layout'));
    await Promise.all(ops);
  } catch (err) {
    // put 호출 중 동기 예외가 발생해도 앞서 요청한 clear까지 되돌린다.
    abort();
    await Promise.allSettled(ops);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadWorkspaceState(): Promise<{
  projects: Project[];
  files: FileNode[];
  settings: AppSettings;
  session: WorkspaceSession;
  layout?: LayoutState;
  storageFallback?: boolean;
  readFailed?: boolean;
  syncFailed?: boolean;
}> {
  const localSnap = loadWorkspaceSnapshotSync();
  resetRecovery = !!localSnap?.resetRecovery;

  try {
    const db = await withTimeout(getDB(), 5000, 'IndexedDB 열기');
    let [projects, files, settings, session, layout, idbSavedAt] = await withTimeout(
      Promise.all([
        db.getAll('projects'),
        db.getAll('files'),
        db.get('meta', 'settings') as Promise<AppSettings | undefined>,
        db.get('meta', 'session') as Promise<WorkspaceSession | undefined>,
        db.get('meta', 'layout') as Promise<LayoutState | undefined>,
        db.get('meta', 'savedAt') as Promise<number | undefined>,
      ]),
      5000,
      'IndexedDB 읽기'
    );

    const idbTs = Number.isSafeInteger(idbSavedAt) ? idbSavedAt! : 0;
    lastSavedAt = Math.max(lastSavedAt, idbTs);
    needsFullSync = false;
    incompleteWrites.clear();

    // localStorage 스냅샷이 더 최신이거나 IndexedDB가 비어 있으면 localStorage 기준으로 복원 & IDB 동기화
    if (localSnap && (projects.length === 0 || localSnap.savedAt > idbTs)) {
      try {
        await writeFullStateToIDB(db, localSnap);
        resetRecovery = false;
      } catch {
        needsFullSync = true;
      }
      return {
        syncFailed: needsFullSync,
        projects: localSnap.projects,
        files: localSnap.files,
        settings: localSnap.settings,
        session: localSnap.session,
        layout: localSnap.layout,
      };
    }

    resetRecovery = false;
    if (projects.length === 0) {
      const init = createInitialData();
      const now = nextSavedAt();
      await writeFullStateToIDB(db, {
        projects: init.projects,
        files: init.files,
        settings: DEFAULT_SETTINGS,
        session: init.session,
        savedAt: now,
      });
      saveWorkspaceSnapshotSync({
        projects: init.projects,
        files: init.files,
        settings: DEFAULT_SETTINGS,
        session: init.session,
        savedAt: now,
      });
      return {
        projects: init.projects,
        files: init.files,
        settings: DEFAULT_SETTINGS,
        session: init.session,
      };
    }

    const resolvedProjects = projects.sort((a, b) => a.createdAt - b.createdAt);
    const resolvedSettings = { ...DEFAULT_SETTINGS, ...(settings || {}) };
    const resolvedSession: WorkspaceSession = session || {
      activeProjectId: resolvedProjects[0].id,
      activeFileId: files.find((f) => f.projectId === resolvedProjects[0].id && f.type === 'file')?.id || null,
      openFileIds: [],
      recentFileIds: [],
      language: 'python',
      stdin: '',
    };

    // IndexedDB가 더 최신이므로 localStorage 스냅샷도 최신화
    saveWorkspaceSnapshotSync({
      projects: resolvedProjects,
      files,
      settings: resolvedSettings,
      session: resolvedSession,
      layout,
      savedAt: idbTs || Date.now(),
    });

    return {
      projects: resolvedProjects,
      files,
      settings: resolvedSettings,
      session: resolvedSession,
      layout,
    };
  } catch (err) {
    console.warn('[DB] IndexedDB 로드 실패:', err);
    // 내용을 확인하지 못한 DB에 일부 항목만 덮어쓰지 않는다.
    needsFullSync = true;
    if (localSnap) {
      return {
        readFailed: true,
        projects: localSnap.projects,
        files: localSnap.files,
        settings: localSnap.settings,
        session: localSnap.session,
        layout: localSnap.layout,
      };
    }
    const init = createInitialData();
    return {
      projects: init.projects,
      files: init.files,
      settings: DEFAULT_SETTINGS,
      session: init.session,
      readFailed: true,
      storageFallback: true,
    };
  }
}

type ChangeTransaction = IDBPTransaction<CodeStudioDB, ('projects' | 'files' | 'meta')[], 'readwrite'>;

// 이전 작업의 지연 쓰기나 세션 시각만으로 과거 DB가 최신 사본이 되는 것을 막는다.
async function writeChange(
  stores: ('projects' | 'files')[],
  change: (tx: ChangeTransaction) => Promise<unknown>,
  targets: SaveKey[] = []
): Promise<boolean> {
  if (replacing || needsFullSync) return false;
  const started = generation;
  const savedAt = nextSavedAt();
  try {
    const db = await withTimeout(getDB(), 5000, 'IndexedDB 열기');
    if (started !== generation || needsFullSync || replacing) return false;
    const tx = db.transaction([...stores, 'meta'], 'readwrite');
    const abort = () => {
      try { tx.abort(); } catch { /* 이미 종료됐거나 커밋 중 */ }
    };
    const timer = setTimeout(abort, 5000);
    const ops: Promise<unknown>[] = [tx.done];
    try {
      ops.push(change(tx));
      // 일부 쓰기가 실패했거나 메타데이터만 갱신했다면 정상 동기 사본보다
      // 불완전한 DB가 최신으로 선택되지 않게 한다. 다음 시작 때 전체를 동기화한다.
      const coversFailures = !incompleteWrites.size || [...incompleteWrites].every(key => targets.includes(key));
      if (coversFailures && (!snapshotSaved || stores.length > 0)) {
        ops.push(tx.objectStore('meta').put(savedAt, 'savedAt'));
      }
      await Promise.all(ops);
      if (started === generation) for (const key of targets) incompleteWrites.delete(key);
      return true;
    } catch (err) {
      abort();
      await Promise.allSettled(ops);
      throw err;
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    if (started === generation) for (const key of targets) incompleteWrites.add(key);
    console.warn('[DB] 변경 저장 실패:', err);
    return false;
  }
}

// 프로젝트와 그 안의 파일은 일부만 커밋되지 않도록 한 번에 저장한다.
export function saveProjectFiles(project: Project, files: FileNode[]) {
  return writeChange(['projects', 'files'], tx => Promise.all([
    tx.objectStore('projects').put(project),
    ...files.map(async file => tx.objectStore('files').put(file)),
  ]), [projectKey(project.id), ...files.map(f => fileKey(f.id))]);
}

// 실패한 대상만 현재 화면 기준으로 재시도한다. 다른 창에서 추가한 파일까지 지우지 않는다.
export function retryChanges(state: WorkspaceData, fileIds: string[], projectIds: string[]) {
  const projects = new Map(state.projects.map(p => [p.id, p]));
  const files = new Map(state.files.map(f => [f.id, f]));
  return writeChange(['projects', 'files'], tx => {
    const projectStore = tx.objectStore('projects');
    const fileStore = tx.objectStore('files');
    const meta = tx.objectStore('meta');
    return Promise.all([
      ...projectIds.map(async id => {
        const value = projects.get(id);
        return value ? projectStore.put(value) : projectStore.delete(id);
      }),
      ...fileIds.map(async id => {
        const value = files.get(id);
        if (value) return fileStore.put(value);
        return Promise.all([fileStore.delete(id), meta.delete(recoveryKey(id))]);
      }),
      ...(['settings', 'session', 'layout'] as const).map(async key =>
        state[key] && meta.put(state[key], key)),
    ]);
  }, [...projectIds.map(projectKey), ...fileIds.map(fileKey)]);
}

export function saveProject(project: Project) {
  return writeChange(['projects'], (tx) => tx.objectStore('projects').put(project), [projectKey(project.id)]);
}

export function deleteProjectFromDB(projectId: string, fileIds: string[] = []) {
  return writeChange(['projects', 'files'], async (tx) => {
    const files = tx.objectStore('files');
    const nodes = await files.index('by-project').getAll(projectId);
    await Promise.all([
      tx.objectStore('projects').delete(projectId),
      tx.objectStore('meta').delete(historyKey(projectId)),
      ...nodes.map(async node => Promise.all([files.delete(node.id), tx.objectStore('meta').delete(recoveryKey(node.id))])),
    ]);
  }, [projectKey(projectId), ...fileIds.map(fileKey)]);
}

export function saveFileNode(file: FileNode) {
  return writeChange(['files'], (tx) => tx.objectStore('files').put(file), [fileKey(file.id)]);
}

export async function saveFileNodes(nodes: FileNode[]) {
  if (nodes.length === 0) return false;
  return writeChange(['files'], tx => Promise.all(nodes.map(async node => tx.objectStore('files').put(node))),
    nodes.map(node => fileKey(node.id)));
}

export async function deleteFileNodes(ids: string[]) {
  if (ids.length === 0) return true;
  return writeChange(['files'], tx => Promise.all(ids.map(async id => Promise.all([
    tx.objectStore('files').delete(id), tx.objectStore('meta').delete(recoveryKey(id)),
  ]))), ids.map(fileKey));
}

// 복구 지점은 본문 저장과 분리한다. 용량 부족으로 지점 생성이 실패해도 본문은 유지한다.
export async function readRecoveryPoint(file: FileNode): Promise<RecoveryPoint | null> {
  const started = generation;
  const db = await withTimeout(getDB(), 5000, '복구 지점 열기');
  const point = await withTimeout(db.get('meta', recoveryKey(file.id)), 5000, '복구 지점 읽기');
  if (replacing || needsFullSync || started !== generation) throw new Error('복구 지점 확인 불가');
  return validPoint(point, file) ? point : null;
}

export async function saveRecoveryPoint(file: FileNode, source: RecoveryPoint['source']): Promise<boolean> {
  if (file.type !== 'file' || file.content.length > MAX_RECOVERY_LENGTH || replacing || needsFullSync) return false;
  const started = generation;
  try {
    const db = await withTimeout(getDB(), 5000, '복구 지점 열기');
    if (started !== generation || replacing || needsFullSync) return false;
    const tx = db.transaction(['files', 'meta'], 'readwrite');
    const timer = setTimeout(() => { try { tx.abort(); } catch { /* 이미 종료됨 */ } }, 5000);
    try {
      const meta = tx.objectStore('meta');
      const key = recoveryKey(file.id);
      const current = await tx.objectStore('files').get(file.id);
      if (!current || current.projectId !== file.projectId || current.createdAt !== file.createdAt) {
        await tx.done;
        return false;
      }
      if (source === 'manual' || !validPoint(await meta.get(key), file)) {
        const point: RecoveryPoint = {
          fileId: file.id, projectId: file.projectId, createdAt: file.createdAt,
          recordedAt: Date.now(), content: file.content, source,
        };
        await meta.put(point, key);
      }
      await tx.done;
      return true;
    } catch {
      await tx.done.catch(() => {});
      return false;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}

// 변경 이력도 본문 저장과 분리한다. 저장 시각을 바꾸지 않으므로 최신 사본을 고르는 데 영향을 주지 않는다.
export async function loadHistory(project: Project): Promise<History | undefined> {
  const db = await withTimeout(getDB(), 5000, '변경 이력 열기');
  return readHistory(await withTimeout(db.get('meta', historyKey(project.id)), 5000, '변경 이력 읽기'), project);
}

/** 읽고 고치는 동안 다른 창의 변경이 끼어들지 않게 한 번에 처리한다. change가 undefined를 돌려주면 쓰지 않는다. */
export async function changeHistory(project: Project, change: (old: History | undefined) => History | undefined): Promise<boolean> {
  if (replacing || needsFullSync) return false;
  const started = generation;
  try {
    const db = await withTimeout(getDB(), 5000, '변경 이력 열기');
    if (started !== generation || replacing || needsFullSync) return false;
    const tx = db.transaction(['projects', 'meta'], 'readwrite');
    const timer = setTimeout(() => { try { tx.abort(); } catch { /* 이미 종료됨 */ } }, 5000);
    try {
      const meta = tx.objectStore('meta'), key = historyKey(project.id);
      const current = await tx.objectStore('projects').get(project.id);
      if (!current || current.createdAt !== project.createdAt) { await tx.done; return false; }
      const next = change(readHistory(await meta.get(key), project));
      if (next) await meta.put(next, key);
      await tx.done;
      return true;
    } catch {
      await tx.done.catch(() => {});
      return false;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}

/** 저장한 교재를 최근에 고친 것부터 돌려준다. 읽을 수 없는 조각은 빼고 연다. */
export async function loadBooks(): Promise<Textbook[]> {
  const db = await withTimeout(getDB(), 5000, '교재 열기');
  const raw = await withTimeout(db.getAll('meta', bookRange()), 5000, '교재 읽기');
  return raw.map(item => readBook(item)).filter((book): book is Textbook => !!book).sort((a, b) => b.updatedAt - a.updatedAt);
}

/** meta의 항목 하나를 읽고 고치는 일을 한 번에 처리한다. change가 undefined면 쓰지 않고, null이면 지운다. */
async function changeItem<T>(key: string, read: (raw: unknown) => T | undefined, change: (old: T | undefined) => T | null | undefined): Promise<boolean> {
  if (replacing || needsFullSync) return false;
  const started = generation;
  try {
    const db = await withTimeout(getDB(), 5000, '저장소 열기');
    if (started !== generation || replacing || needsFullSync) return false;
    const tx = db.transaction('meta', 'readwrite');
    const timer = setTimeout(() => { try { tx.abort(); } catch { /* 이미 종료됨 */ } }, 5000);
    try {
      const next = change(read(await tx.store.get(key)));
      if (next) await tx.store.put(next, key);
      else if (next === null) await tx.store.delete(key);
      await tx.done;
      return true;
    } catch {
      await tx.done.catch(() => {});
      return false;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}
export const changeBook = (id: string, change: (old: Textbook | undefined) => Textbook | null | undefined) => changeItem(bookKey(id), raw => readBook(raw), change);

/** SQL 실습의 데이터베이스. 읽을 수 없는 것은 빼고 연다. */
export async function loadBases(): Promise<SqlBase[]> {
  const db = await withTimeout(getDB(), 5000, 'SQL 실습 자료 열기');
  const raw = await withTimeout(db.getAll('meta', baseRange()), 5000, 'SQL 실습 자료 읽기');
  return raw.map(item => readBase(item)).filter((base): base is SqlBase => !!base);
}
export const changeBase = (id: string, change: (old: SqlBase | undefined) => SqlBase | null | undefined) => changeItem(sqlKey(id), raw => readBase(raw), change);

export function saveSettings(settings: AppSettings) {
  return writeChange([], (tx) => tx.objectStore('meta').put(settings, 'settings'));
}

export function saveSession(session: WorkspaceSession) {
  return writeChange([], (tx) => tx.objectStore('meta').put(session, 'session'));
}

export function saveLayout(layout: LayoutState) {
  return writeChange([], (tx) => tx.objectStore('meta').put(layout, 'layout'));
}

export interface RestoreResult {
  localStorage: boolean;
  indexedDB: boolean;
}

interface BeforeRestore {
  savedAt: number;
  raw: string;
  /** 복원하면서 바꾼 교재 */
  books?: unknown[];
  /** 복원하면서 바꾼 SQL 실습 자료 */
  bases?: unknown[];
}

const BEFORE_KEY = 'code-studio-before-restore-v1';

function validBefore(value: unknown): value is BeforeRestore {
  const prior = value as Partial<BeforeRestore> | null;
  return !!prior && Number.isSafeInteger(prior.savedAt) && typeof prior.raw === 'string' && prior.raw.length > 0;
}

// DB의 meta와 동기 저장의 예비 키 중 가장 최근에 보관한 사본을 고른다.
export async function readBeforeRestore(): Promise<string | null> {
  let prior: BeforeRestore | undefined;
  let unreadable = false;
  try {
    const db = await withTimeout(getDB(), 5000, '복원 전 사본 열기');
    const item = await withTimeout(db.get('meta', 'beforeRestore'), 5000, '복원 전 사본 읽기');
    if (validBefore(item)) prior = item;
    else if (item !== undefined) unreadable = true;
  } catch { unreadable = true; }
  try {
    const raw = window.localStorage.getItem(BEFORE_KEY);
    if (raw !== null) {
      const item: unknown = JSON.parse(raw);
      if (!validBefore(item)) unreadable = true;
      else if (!prior || item.savedAt > prior.savedAt) prior = item;
    }
  } catch { unreadable = true; }
  if (!prior && unreadable) throw new Error('복원 전 사본을 확인할 수 없습니다. 저장 권한과 공간을 확인하세요.');
  const books = prior?.books?.map(item => readBook(item)).filter(Boolean);
  const bases = prior?.bases?.map(item => readBase(item)).filter(Boolean);
  return prior && (books?.length || bases?.length) ? JSON.stringify({ ...JSON.parse(prior.raw), ...(books?.length ? { textbooks: books } : {}), ...(bases?.length ? { databases: bases } : {}) }) : prior?.raw ?? null;
}

// DB 교체가 실패했을 때만 동기 저장소에도 사본 공간을 사용한다.
// 현재 작업 사본을 쓸 수 없다면 앞서 보관했던 복원 전 사본으로 되돌린다.
function replaceLocal(state: WorkspaceData & { savedAt: number }, before: BeforeRestore) {
  try {
    const storage = window.localStorage;
    const previous = storage.getItem(BEFORE_KEY);
    storage.setItem(BEFORE_KEY, JSON.stringify(before));
    if (saveWorkspaceSnapshotSync(state)) return true;
    if (previous === null) storage.removeItem(BEFORE_KEY);
    else storage.setItem(BEFORE_KEY, previous);
  } catch (err) {
    console.warn('[DB] 복원 전 동기 사본 보관 실패:', err);
  }
  return false;
}

export async function replaceWorkspaceInDB(
  projects: Project[],
  files: FileNode[],
  settings: AppSettings,
  session: WorkspaceSession,
  layout?: LayoutState,
  previousRaw?: string,
  books?: readonly Textbook[],
  bases?: readonly SqlBase[],
): Promise<RestoreResult> {
  if (replacing || projects.length === 0) return { localStorage: false, indexedDB: false };
  replacing = true;
  const state = { projects, files, settings, session, layout, savedAt: nextSavedAt(), resetRecovery: true };
  const before = previousRaw === undefined ? undefined : { savedAt: state.savedAt, raw: previousRaw };
  let localStorage = before ? false : saveWorkspaceSnapshotSync(state);
  let indexedDB = false;
  try {
    try {
      const db = await withTimeout(getDB(), 5000, 'IndexedDB 열기');
      await writeFullStateToIDB(db, state, before, books, bases);
      indexedDB = true;
    } catch (err) {
      console.warn('[DB] 전체 복원 저장 실패:', err);
    }
    if (before) {
      if (indexedDB) {
        try { window.localStorage.removeItem(BEFORE_KEY); } catch { /* DB 시각으로 구분한다. */ }
        localStorage = saveWorkspaceSnapshotSync(state);
      } else {
        localStorage = replaceLocal(state, before);
      }
    }
  } finally {
    if (localStorage || indexedDB) {
      generation++;
      needsFullSync = !indexedDB;
      resetRecovery = !indexedDB;
      incompleteWrites.clear();
    }
    replacing = false;
  }
  return { localStorage, indexedDB };
}

// 기존 단건·일괄 경로 API도 유지한다.
export { createPathResolver, getRelativePath } from './projectPaths';
