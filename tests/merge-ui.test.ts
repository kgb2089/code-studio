// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import JSZip from 'jszip';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { versionState } from '../src/storage/history/records';
import { serializeBackup } from '../src/storage/backup';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { createBook } from '../src/textbook/records';
import type { FileNode, Project } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.merge-board')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const at = 1_800_000_000_000, layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
const project: Project = { id: 'p', name: '연습', isExample: false, createdAt: at, updatedAt: at };
const node = (id: string, name: string, content: string, updatedAt = at): FileNode => ({ id, projectId: 'p', parentId: null, name, type: 'file', content, createdAt: at, updatedAt });
const grammar = (id: string) => ({ version: 1 as const, read: {}, answers: { [id]: { tries: 1, wrong: 0, last: 'right' as const, at, solvedAt: at } } });
const theirFiles = [node('a', 'main.py', 'print("백업")\n', at + 50), node('b', 'util.py', 'x = 2\n', at + 20), node('c', 'new.py', 'new\n'), node('d', 'gone.py', 'gone\n')];
const session = { ...createInitialData().session, activeProjectId: 'p', activeFileId: 'a', openFileIds: ['a', 'b'], recentFileIds: [], stdin: '이 기기 입력', testCases: [] };

async function open(files = theirFiles) {
  await db.replaceWorkspaceInDB([project], [node('a', 'main.py', 'print("기기")\n'), node('b', 'util.py', 'x = 1\n', at + 90)], DEFAULT_SETTINGS, session, layout as never, undefined, [], []);
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor.activeFile?.id === 'a');
  const zip = new JSZip(); zip.file('code-studio-workspace.json', serializeBackup([project], files, { settings: { ...DEFAULT_SETTINGS, fontSize: 20 }, layout, session: { ...session, stdin: '백업 입력', activeFileId: null, openFileIds: [], learningProgress: { version: 1, topics: {} }, grammar: grammar('PY-0101') }, textbooks: [createBook('백업 교재', at)] } as never));
  const file = new File([await zip.generateAsync({ type: 'uint8array' })], '백업.zip');
  if (!host.querySelector('input[accept=".zip"]')) await click(button('설정 및 엔진 관리'));
  await until(() => host.querySelector('input[accept=".zip"]'));
  const input = host.querySelector<HTMLInputElement>('input[accept=".zip"]')!; Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); await until(() => button('이 기기에 합치기')); await click(button('이 기기에 합치기')); await until(() => dialog()?.querySelector('[role=status] b, .exam-body'));
  await until(() => !dialog().textContent!.includes('견주는 중'));
}
const saved = async () => Object.fromEntries((await (await db.getDB()).getAll('files')).map(file => [file.name, file.content]));
const row = (name: string) => [...dialog().querySelectorAll<HTMLElement>('.merge-item')].find(el => el.querySelector('b')!.textContent === name)!;
const picked = (name: string) => row(name).querySelector('[aria-pressed=true] b')!.textContent;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('다른 파일을 견주어 고르고, 새로 들어오는 것을 빼고, 기록을 모은다', async () => {
  await open(); expect(dialog().textContent).toContain('서로 다른 것 2개, 새로 들어오는 것 3개'); expect(picked('main.py')).toBe('백업 것'); expect(picked('util.py')).toBe('이 기기 것'); expect(dialog().textContent).toContain('문법 문제 · 맞힌 문제가 0에서 1개로 늘어납니다.');
  const details = row('main.py').querySelector('details')!; await act(async () => { details.open = true; details.dispatchEvent(new Event('toggle')); }); expect([...details.querySelectorAll('.diff-row')].map(el => [el.getAttribute('data-kind'), el.querySelector('code')!.textContent])).toEqual([['removed', 'print("기기")'], ['added', 'print("백업")']]); expect(details.querySelector('[role=img]')!.getAttribute('aria-label')).toBe('이 기기에만 있는 줄');
  await click(button('모두 백업 것', dialog())); expect(picked('util.py')).toBe('백업 것'); await click(button('나중에 고친 쪽으로', dialog())); expect(picked('util.py')).toBe('이 기기 것');
  await click([...row('main.py').querySelectorAll('button')].find(el => el.textContent!.startsWith('둘 다'))!); const gone = [...dialog().querySelectorAll('label')].find(el => el.textContent === 'gone.py')!; await click(gone.querySelector('input')!); expect(dialog().textContent).toContain('새것 3개 중 2개를 합칩니다');
  expect(await saved()).toEqual({ 'main.py': 'print("기기")\n', 'util.py': 'x = 1\n' });
  await click(button('합치기', dialog())); await until(() => !dialog() && host.textContent!.includes('백업을 합쳤습니다'));
  expect(await saved()).toEqual({ 'main.py': 'print("기기")\n', 'main (백업).py': 'print("백업")\n', 'util.py': 'x = 1\n', 'new.py': 'new\n' });
  const state = await db.loadWorkspaceState(); expect(state.session).toMatchObject({ stdin: '이 기기 입력', activeFileId: 'a', openFileIds: ['a', 'b'] }); expect(state.settings.fontSize).toBe(DEFAULT_SETTINGS.fontSize); expect(state.session.grammar!.answers).toHaveProperty('PY-0101'); expect((await db.loadBooks()).map(book => book.title)).toEqual(['백업 교재']);
  // 고르지 않은 내용과 합치기 전의 모습을 변경 이력에서 찾을 수 있다.
  await until(() => true); await pause(100); const history = (await db.loadHistory(project))!; expect(history.versions.map(version => [version.note, versionState(history, version).map(file => file.content)])).toEqual([['합칠 때 고르지 않은 백업 내용', ['print("기기")\n', 'x = 2\n']], ['백업을 합치기 전', ['print("기기")\n', 'x = 1\n']]]);
});

it('합친 뒤 복원 전 사본으로 돌아가면 들어온 파일, 기록과 교재가 모두 빠진다', async () => {
  await open(); await click(button('합치기', dialog())); await until(() => !dialog() && host.textContent!.includes('백업을 합쳤습니다')); expect((await saved())['main.py']).toBe('print("백업")\n'); expect(editor.activeFile.content).toBe('print("백업")\n');
  if (!button('복원 전 사본 열기')) await click(button('설정 및 엔진 관리')); await click(button('복원 전 사본 열기')); await until(() => button('복원하기')); await click(button('복원하기')); await until(() => host.textContent!.includes('전체 백업 복원 완료'));
  expect(await saved()).toEqual({ 'main.py': 'print("기기")\n', 'util.py': 'x = 1\n' }); expect((await db.loadWorkspaceState()).session.grammar!.answers).toEqual({}); expect(await db.loadBooks()).toEqual([]);
});

it('그만두면 아무것도 바꾸지 않고, 미리보기로 돌아갈 수 있다', async () => {
  await open(); const write = vi.spyOn(db, 'replaceWorkspaceInDB'); await click(button('미리보기', dialog())); expect(dialog()).toBeNull(); expect(button('복원하기')).toBeTruthy(); await click(button('이 기기에 합치기')); await until(() => button('합치기', dialog()));
  await click(button('합치기 닫기')); expect(dialog()).toBeNull(); expect(button('복원하기')).toBeUndefined(); expect(write).not.toHaveBeenCalled(); expect(await saved()).toEqual({ 'main.py': 'print("기기")\n', 'util.py': 'x = 1\n' });
});

it('저장하지 못하면 이 기기의 작업을 그대로 둔다', async () => {
  await open(); vi.spyOn(db, 'replaceWorkspaceInDB').mockResolvedValue({ localStorage: false, indexedDB: false }); await click(button('합치기', dialog())); await until(() => host.textContent!.includes('합치기 실패')); expect(editor.activeFile.content).toBe('print("기기")\n'); expect(await saved()).toEqual({ 'main.py': 'print("기기")\n', 'util.py': 'x = 1\n' });
});

it('교재를 읽지 못하면 합치지 않는다', async () => {
  vi.spyOn(db, 'loadBooks').mockRejectedValue(new Error('읽기 실패')); await open(); expect(dialog().textContent).toContain('합칠 수 없습니다'); expect(button('합치기', dialog()).disabled).toBe(true);
});
