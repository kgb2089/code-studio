// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import JSZip from 'jszip';
import App from '../src/App';
import * as backup from '../src/storage/backup';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode } from '../src/types/ide';

vi.mock('../src/storage/db', async (original) => ({
  ...await original<typeof db>(),
  loadWorkspaceState: vi.fn(),
  saveFileNode: vi.fn(async () => {}),
  saveSession: vi.fn(async () => {}),
  saveLayout: vi.fn(async () => {}),
  replaceWorkspaceInDB: vi.fn(),
}));

// 편집기 입력만 대체하고 ZIP 파서, App, 설정, 확인 창은 실제 구현을 쓴다.
vi.mock('../src/components/EditorPane', () => ({
  EditorPane: ({ activeFile, onChangeContent }: {
    activeFile: FileNode | null;
    onChangeContent: (id: string, content: string) => void;
  }) => React.createElement('button', {
    id: 'edit',
    onClick: () => activeFile && onChangeContent(activeFile.id, '미저장 편집'),
  }, activeFile?.content ?? '빈 프로젝트'),
}));

let root: Root;
let host: HTMLElement;
const click = async (element: HTMLElement) => act(async () => element.click());
const button = (text: string) => [...host.querySelectorAll('button')].find(b => b.textContent === text)!;
const editor = () => host.querySelector<HTMLElement>('#edit')!;
const snapshot = () => localStorage.getItem('code-studio-workspace-v1');

beforeEach(async () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  const initial = createInitialData();
  initial.files[0].content = '기존 내용';
  initial.session.stdin = '기존 입력';
  vi.mocked(db.loadWorkspaceState).mockResolvedValue({ ...initial, settings: DEFAULT_SETTINGS });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await click(host.querySelector<HTMLButtonElement>('[aria-label="설정 및 엔진 관리"]')!);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function chooseZip(empty = false, format = 'code-studio-all-v1') {
  const { projects, files } = createInitialData();
  const zip = new JSZip();
  zip.file('code-studio-workspace.json', JSON.stringify({
    format, exportedAt: new Date().toISOString(), projects,
    files: empty ? files.filter(f => f.projectId !== projects[0].id) : [{ ...files[0], content: '복원 파일' }],
  }));
  const bytes = await zip.generateAsync({ type: 'arraybuffer' });
  const input = host.querySelector<HTMLInputElement>('input[accept=".zip,application/zip"]')!;
  Object.defineProperty(input, 'files', { configurable: true, value: [new File([bytes], '백업.zip')] });
  const parse = vi.spyOn(backup, 'importBackupZip');
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await Promise.allSettled([parse.mock.results.at(-1)!.value]);
  });
}

it('취소와 Escape는 화면과 저장소를 바꾸지 않는다', async () => {
  const before = snapshot();
  expect(before).toContain('기존 내용');
  await chooseZip();
  await click(button('취소'));
  await chooseZip();
  await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  expect(button('복원하기')).toBeUndefined();
  expect(db.replaceWorkspaceInDB).not.toHaveBeenCalled();
  expect(snapshot()).toBe(before);
  expect(editor().textContent).toBe('기존 내용');
});

it.each([
  [true, true, '전체 백업 복원 완료'],
  [true, false, 'localStorage에만'],
  [false, true, 'IndexedDB에만'],
  [false, false, '복원 실패'],
] as const)('저장 결과에 맞춰 %s / %s → %s 표시, 대기 편집과 화면 보호', async (ls, idb, message) => {
  let finish!: (result: db.RestoreResult) => void;
  vi.mocked(db.replaceWorkspaceInDB).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  await chooseZip();
  await click(editor());
  const before = snapshot();
  await click(button('복원하기'));
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', metaKey: true }));
    await new Promise(resolve => setTimeout(resolve, 180));
  });
  expect(host.querySelector('[inert]')).not.toBeNull();
  expect(editor().textContent).toBe('미저장 편집');
  expect(snapshot()).toBe(before);
  expect(db.saveFileNode).not.toHaveBeenCalled();
  await act(async () => finish({ localStorage: ls, indexedDB: idb }));
  expect(host.textContent).toContain(message);
  if (!ls || !idb) expect(host.textContent).not.toContain('전체 백업 복원 완료');
  if (ls || idb) {
    expect(editor().textContent).toBe('복원 파일');
    expect(db.saveFileNode).not.toHaveBeenCalled();
    expect(db.replaceWorkspaceInDB).toHaveBeenCalledWith(expect.anything(), expect.anything(),
      DEFAULT_SETTINGS, expect.objectContaining({ stdin: '기존 입력' }), expect.anything(),
      expect.stringContaining('미저장 편집'));
  } else {
    expect(editor().textContent).toBe('미저장 편집');
    expect(snapshot()).toBe(before);
    expect(db.saveFileNode).toHaveBeenCalledWith(expect.objectContaining({ content: '미저장 편집' }));
    vi.mocked(db.replaceWorkspaceInDB).mockResolvedValueOnce({ localStorage: true, indexedDB: true });
    await chooseZip();
    await click(button('복원하기'));
    expect(editor().textContent).toBe('복원 파일');
  }
});

it('첫 프로젝트가 비었으면 다른 프로젝트 파일을 열지 않는다', async () => {
  vi.mocked(db.replaceWorkspaceInDB).mockResolvedValueOnce({ localStorage: true, indexedDB: true });
  await chooseZip(true);
  await click(button('복원하기'));
  expect(editor().textContent).toBe('빈 프로젝트');
});

it('잘못된 전체 백업은 확인 창과 저장 요청 없이 거부한다', async () => {
  const before = snapshot();
  await chooseZip(false, 'unknown');
  expect(host.textContent).toContain('지원하지 않는 전체 백업 형식');
  expect(button('복원하기')).toBeUndefined();
  expect(db.replaceWorkspaceInDB).not.toHaveBeenCalled();
  expect(editor().textContent).toBe('기존 내용');
  expect(snapshot()).toBe(before);
});
