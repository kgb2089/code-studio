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
let sidebar: {
  onRenameNode(id: string, name: string): Promise<void>;
  onMoveNode(id: string, parent: string | null): Promise<void>;
  onDeleteNode(id: string): Promise<void>;
  onDeleteProject(id: string): Promise<void>;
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
let local: Map<string, string>;
const a = 'file-user-main-py';
const b = 'file-user-main-c';
const edit = (content: string) => act(async () => editor.onChangeContent(editor.activeFile.id, content));
const hide = () => { window.dispatchEvent(new Event('pagehide')); };
const contents = (files: FileNode[]) => [a, b].map(id => files.find(f => f.id === id)?.content);

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  local = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
    removeItem: (key: string) => local.delete(key),
  });
  const initial = createInitialData();
  initial.files[0].content = 'A0';
  initial.files[1].content = 'B0';
  initial.files.push({ ...initial.files[0], id: 'dir', type: 'folder', name: '폴더', content: '' });
  await db.replaceWorkspaceInDB(initial.projects, initial.files, DEFAULT_SETTINGS, initial.session);
  const load = vi.spyOn(db, 'loadWorkspaceState');
  host = document.createElement('div');
  document.body.appendChild(host);
  // 초기 화면 배치 저장도 테스트의 가상 시간으로 제어한다.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results[0].value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(['타이머', 'pagehide', '숨김'])('150ms 안에 두 파일을 편집하고 %s 후 두 사본과 재시작을 확인한다', async mode => {
  const batch = vi.spyOn(db, 'saveFileNodes');
  await edit('A1');
  await act(async () => { vi.advanceTimersByTime(20); });
  await edit('A2');
  await act(async () => editor.onSelectTab(b));
  await act(async () => {
    await (await db.getDB()).get('meta', 'session');
    vi.advanceTimersByTime(20);
  });
  await edit('B1');
  await act(async () => {
    if (mode === '타이머') vi.advanceTimersByTime(151);
    else if (mode === 'pagehide') hide();
    else {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    }
    // pagehide는 쓰기 요청을 시작한다. 실제 트랜잭션이 끝난 후 두 저장소를 읽는다.
    expect(batch).toHaveBeenCalledOnce();
    await batch.mock.results[0].value;
  });
  const expected = ['A2', 'B1'];
  expect(contents(db.loadWorkspaceSnapshotSync()!.files)).toEqual(expected);
  expect(contents(await (await db.getDB()).getAll('files'))).toEqual(expected);
  expect(contents((await db.loadWorkspaceState()).files)).toEqual(expected);
});

it.each(['이름', '이동', '파일 삭제', '폴더 삭제', '프로젝트 삭제'])('대기 편집이 %s 결과를 되돌리지 않는다', async action => {
  if (action === '폴더 삭제') await act(async () => sidebar.onMoveNode(a, 'dir'));
  await edit('수정');
  await act(async () => {
    if (action === '이름') await sidebar.onRenameNode(a, '새이름.py');
    if (action === '이동') await sidebar.onMoveNode(a, 'dir');
    if (action === '파일 삭제') await sidebar.onDeleteNode(a);
    if (action === '폴더 삭제') await sidebar.onDeleteNode('dir');
    if (action === '프로젝트 삭제') await sidebar.onDeleteProject('proj-user-main');
  });
  vi.advanceTimersByTime(160);
  const node = await (await db.getDB()).get('files', a);
  if (action === '이름') expect(node).toMatchObject({ content: '수정', name: '새이름.py' });
  else if (action === '이동') expect(node).toMatchObject({ content: '수정', parentId: 'dir' });
  else expect(node).toBeUndefined();
});

async function save(metaKey = true) {
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', metaKey, ctrlKey: !metaKey }));
    await Promise.resolve();
    await (await db.getDB()).get('files', a);
  });
}

it('IndexedDB 완료를 기다리며 뒤에 입력한 내용에는 이전 완료 알림을 표시하지 않는다', async () => {
  let finish!: (ok: boolean) => void;
  const pending = new Promise<boolean>(resolve => { finish = resolve; });
  vi.spyOn(db, 'saveFileNode').mockReturnValueOnce(pending);
  await edit('요청한 편집');
  await save();
  expect(host.textContent).not.toContain('저장 완료');
  await edit('다음 편집');
  await act(async () => finish(true));
  expect(host.textContent).not.toContain('저장 완료');
});

it.each([
  [true, true, 'main.py 저장 완료'],
  [true, false, 'localStorage에만 저장'],
  [false, true, 'IndexedDB에만 저장'],
  [false, false, '저장 실패'],
] as const)('단축키 결과 localStorage %s, IndexedDB %s → %s', async (ls, idb, message) => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  if (!ls) vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('용량 초과'); });
  if (!idb) vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new Error('쓰기 실패'); });
  await edit('직접 저장');
  await save(ls);
  expect(host.textContent).toContain(message);
  if (!ls || !idb) expect(host.textContent).not.toContain('저장 완료');
  expect((await (await db.getDB()).get('files', a))?.content).toBe(idb ? '직접 저장' : 'A0');
  expect(contents(db.loadWorkspaceSnapshotSync()!.files)[0]).toBe(ls ? '직접 저장' : 'A0');
  expect(editor.activeFile.content).toBe('직접 저장');
  if (!idb) {
    vi.restoreAllMocks();
    await save();
    expect(host.textContent).toContain('main.py 저장 완료');
  }
});

it('수동 저장이 동기 사본에만 성공해도 후속 배치 저장이 재시작 내용을 되돌리지 않는다', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new Error('쓰기 실패'); });
  await edit('한 곳에만 저장');
  await save();
  await db.saveLayout(db.loadWorkspaceSnapshotSync()!.layout!);
  expect(contents((await db.loadWorkspaceState()).files)[0]).toBe('한 곳에만 저장');
});

it('두 파일 중 두 번째 쓰기가 거부되면 첫 쓰기도 되돌리고 두 파일 모두 재시도한다', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const localFailure = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('용량 초과'); });
  const original = IDBObjectStore.prototype.put;
  const failure = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
    if (this.name === 'files' && value.id === b) throw new Error('두 번째 쓰기 실패');
    return original.call(this, value, key);
  });
  await edit('A1');
  await act(async () => editor.onSelectTab(b));
  await edit('B1');
  await save();
  const database = await db.getDB();
  expect(contents(await database.getAll('files'))).toEqual(['A0', 'B0']);
  failure.mockRestore();
  localFailure.mockRestore();
  await save();
  expect(contents(await database.getAll('files'))).toEqual(['A1', 'B1']);
  expect(contents(db.loadWorkspaceSnapshotSync()!.files)).toEqual(['A1', 'B1']);
});

// 같은 입력을 여러 규모에서 반복한다. 환경마다 달라지는 시간은 통과 조건에 넣지 않는다.
it.each([[2, 0], [32, 8192], [128, 24576]])('연속 입력 후 복구 · 파일 %i개, 보조 파일당 %i자', async (count, size) => {
  await act(async () => root.unmount());
  const data = createInitialData();
  const source = data.files[0];
  const files = [source, ...Array.from({ length: count - 1 }, (_, i) => ({
    ...source, id: '보조' + i, name: i + '.txt', content: 'a'.repeat(size),
  }))];
  await db.replaceWorkspaceInDB(data.projects, files, DEFAULT_SETTINGS, data.session);
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await vi.mocked(db.loadWorkspaceState).mock.results.at(-1)!.value; });
  const original = JSON.stringify;
  let elapsed = 0, chars = 0, writes = 0;
  const stringify = vi.spyOn(JSON, 'stringify').mockImplementation((value, replacer, space) => {
    const start = performance.now();
    const result = original(value, replacer as any, space);
    if (value?.savedAt) {
      elapsed += performance.now() - start;
      chars += result.length;
      writes++;
    }
    return result;
  });
  const saveFile = vi.spyOn(db, 'saveFileNode');
  const t = performance.now();
  for (let i = 0; i < 30; i++) await edit('입력' + i);
  const input = performance.now() - t;
  stringify.mockRestore();
  expect(contents(db.loadWorkspaceSnapshotSync()!.files)[0]).toBe('입력29');
  const start = performance.now();
  await act(async () => {
    vi.advanceTimersByTime(151);
    await saveFile.mock.results[0].value;
  });
  const dbTime = performance.now() - start;
  expect(contents((await db.loadWorkspaceState()).files)[0]).toBe('입력29');
  if (count > 2) expect(chars).toBeLessThan(10000);
  if (process.env.MEASURE) console.log({ count, input, elapsed, chars, writes, dbTime });
});

it.each(['오류', '합치기', '재시작', '복원', '손상', '합치기 실패'])('큰 작업 공간 편집 중 %s 처리', async mode => {
  const initial = createInitialData();
  const state = {...initial, settings: DEFAULT_SETTINGS};
  state.files[1].content = 'x'.repeat(80000);
  state.files[0].content = '기준';
  db.saveWorkspaceSnapshotSync(state);
  const edited = {...state.files[0], content: '마지막 입력'};
  const next = {...state, files: [edited, ...state.files.slice(1)]};
  const key = 'code-studio-edit-v1';
  if (mode === '오류') vi.spyOn(localStorage,'setItem').mockImplementationOnce(() => { throw Error('용량 부족'); });
  expect(db.saveAutoSnapshot(next, edited)).toBe(mode !== '오류');
  if (mode === '손상') local.set(key, '{');
  if (mode === '복원') {
    const stale = local.get(key)!;
    await db.replaceWorkspaceInDB(state.projects, state.files, state.settings, state.session);
    local.set(key, stale);
    db.compactSnapshot();
  }
  if (mode === '합치기 실패') {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw Error('용량 부족'); });
    db.compactSnapshot();
    await db.saveSession(state.session);
    expect(local.has(key)).toBe(true);
  }
  if (mode === '합치기') {
    db.compactSnapshot();
    expect(local.has(key)).toBe(false);
  }
  const expected = ['복원','손상'].includes(mode) ? '기준' : '마지막 입력';
  expect(contents(db.loadWorkspaceSnapshotSync()!.files)[0]).toBe(expected);
  expect(contents((await db.loadWorkspaceState()).files)[0]).toBe(expected);
});

it.each(['dir','missing','folder-ex-py',a])('잘못된 이동 대상 %s을 다시 확인하고 원본을 유지한다', async target=>{
  const save = vi.spyOn(db,'saveFileNode');
  await act(async()=>sidebar.onMoveNode('dir',target));
  expect(save).not.toHaveBeenCalled();
  expect(host.textContent).toContain('이 폴더로 이동할 수 없습니다');
  expect(db.loadWorkspaceSnapshotSync()!.files.find(f=>f.id==='dir')?.parentId).toBeNull();
});

it('이동할 위치에 같은 이름이 있으면 대기 편집과 원래 위치가 유지된다', async()=>{
  await act(async()=>sidebar.onMoveNode(b,'dir'));
  await act(async()=>sidebar.onRenameNode(b,'main.py'));
  await edit('대기 원문');
  await act(async()=>sidebar.onMoveNode(a,'dir'));
  expect(host.textContent).toContain('먼저 이름을 변경하세요');
  const write = vi.spyOn(db,'saveFileNode');
  await act(async()=>{
    hide();
    await write.mock.results[0].value;
    expect(await (await db.getDB()).get('files',a)).toMatchObject({ content:'대기 원문',parentId:null });
  });
});
