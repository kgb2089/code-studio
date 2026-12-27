// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { autoEvery, takeVersion, versionState, type History } from '../src/storage/history/records';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode, Project } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.history-board')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 150; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const put = (el: HTMLElement, value: string) => act(async () => {
  const kind = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const line = (text: string) => [...dialog().querySelectorAll<HTMLElement>('.history-line')].find(el => el.textContent!.includes(text))!;
const change = (path: string) => [...dialog().querySelectorAll<HTMLElement>('.history-file')].find(el => el.querySelector('b')!.textContent === path)!;
const type = (content: string) => act(async () => editor.onChangeContent(editor.activeFile.id, content));
let project: Project, serial = 0;
const history = () => db.loadHistory(project);
const read = async () => { const found = await history(); return (found?.versions ?? []).map(version => `${version.kind}:${versionState(found!, version).map(file => file.path + '=' + file.content).join(',')}`); };
const show = async () => { await click(button('변경 이력')); await until(() => dialog()?.querySelector('.exam-stack')); };

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const close = () => act(async () => root.unmount());
/** 파일 두 개가 든 프로젝트 하나로 연다. */
async function open() {
  const data = createInitialData(), now = 1_800_000_000_000; project = { id: `p${++serial}`, name: '연습', createdAt: now, updatedAt: now };
  const node = (id: string, name: string, content: string, parentId: string | null = null, type: FileNode['type'] = 'file'): FileNode => ({ id, projectId: project.id, parentId, name, type, content, createdAt: now, updatedAt: now });
  await db.replaceWorkspaceInDB([project], [node('a', 'main.py', 'print(1)\n'), node('f', 'lib', '', null, 'folder'), node('b', 'util.py', 'x = 1\n', 'f')], DEFAULT_SETTINGS, { ...data.session, activeProjectId: project.id, activeFileId: 'a', openFileIds: ['a'], recentFileIds: [] });
  await mount(); await until(() => editor.activeFile?.id === 'a');
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('편집하기 전의 모습을 저절로 남기고, 10분 안에는 다시 남기지 않는다', async () => {
  await open(); await type('print(2)\n'); await type('print(3)\n'); expect(await read()).toEqual([]); await pause(1600); expect(await read()).toEqual(['auto:lib/util.py=x = 1\n,main.py=print(1)\n']);
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + autoEvery + 1); await type('print(4)\n'); clock.mockRestore(); await pause(1600); expect(await read()).toEqual(['auto:lib/util.py=x = 1\n,main.py=print(1)\n', 'auto:lib/util.py=x = 1\n,main.py=print(3)\n']); expect((await history())!.texts).toHaveLength(3);
  expect((await db.readRecoveryPoint(editor.activeFile))!.content).toBe('print(1)\n');
});

it('직접 남기고 견주고, 되돌리기 전의 모습도 남긴다', async () => {
  await open(); await show(); expect(dialog().textContent).toContain('편집을 시작하면'); await put(dialog().querySelector<HTMLInputElement>('input[type=text]')!, '첫 완성'); await click(button('버전 남기기', dialog())); await until(() => line('첫 완성') && !button('버전 남기기', dialog()).disabled); expect(dialog().textContent).toContain('#1 버전을 남겼습니다'); await click(button('버전 남기기', dialog())); await until(() => dialog().textContent!.includes('바뀐 것이 없습니다'));
  await click(button('변경 이력 닫기')); await type('print(1)\nprint(5)\n'); await show(); await until(() => line('첫 완성')); expect(dialog().textContent).toContain('마지막 버전 뒤로 바뀐 파일 · main.py'); await click(line('첫 완성'));
  expect(dialog().textContent).toContain('#1에서 지금까지 파일 1개가'); expect([...change('main.py').querySelectorAll('.diff-row')].map(row => [row.getAttribute('data-kind'), row.querySelector('code')!.textContent])).toEqual([['same', 'print(1)'], ['added', 'print(5)']]); expect(dialog().textContent).toContain('그대로인 파일 · lib/util.py');
  await click(button('실행 비교의 수정 전으로 쓰기', dialog())); expect(host.textContent).toContain('수정 전 코드로 정했습니다');
  await click(button('#1의 내용으로 되돌리기', dialog())); await until(() => !dialog() && editor.activeFile.content === 'print(1)\n'); expect(await read()).toEqual(['manual:lib/util.py=x = 1\n,main.py=print(1)\n', 'restore:lib/util.py=x = 1\n,main.py=print(1)\nprint(5)\n']);
  expect((await (await db.getDB()).get('files', 'a'))!.content).toBe('print(1)\n');
});

it('지운 파일을 폴더까지 다시 만든다', async () => {
  await open(); const remove = [...host.querySelectorAll<HTMLElement>('button[title*="삭제"]')]; expect(remove.length).toBeGreaterThan(1);
  await click(remove.find(el => el.closest('div')!.parentElement!.textContent!.includes('lib'))!); await click(button('삭제') ?? button('확인')); await pause(1600); expect(await read()).toEqual(['delete:lib/util.py=x = 1\n,main.py=print(1)\n']); expect((await (await db.getDB()).getAll('files')).map(file => file.id)).toEqual(['a']);
  await show(); await until(() => line('파일을 지우기 전')); await click(line('파일을 지우기 전')); await click(button('이 파일 다시 만들기', change('lib/util.py'))); await until(() => !dialog() && editor.activeFile.name === 'util.py'); expect(editor.activeFile.content).toBe('x = 1\n');
  const files = await (await db.getDB()).getAll('files'), folder = files.find(file => file.type === 'folder')!; expect(folder.name).toBe('lib'); expect(files.find(file => file.name === 'util.py')!.parentId).toBe(folder.id);
});

it('두 버전을 견주고, 이름을 붙이고, 새 프로젝트로 열고, 지운다', async () => {
  await open(); await db.changeHistory(project, () => { let old: History | undefined; for (const [i, content] of ['가', '나', '다'].entries()) { const next = takeVersion(old, project, [{ id: 'a', path: 'main.py', content }, { id: 'b', path: 'lib/util.py', content: 'x' }], 'auto', Date.now() - 1000 + i); if ('history' in next) old = next.history; } return old; });
  await show(); await until(() => dialog().querySelectorAll('.history-line').length === 3); await click(line('#3')); await put(dialog().querySelector<HTMLSelectElement>('select')!, '1'); expect(dialog().textContent).toContain('#1에서 #3까지'); expect([...change('main.py').querySelectorAll('.diff-row')].map(row => row.querySelector('code')!.textContent)).toEqual(['가', '다']); expect(button('#3의 내용으로 되돌리기', dialog())).toBeUndefined();
  await click(button('이름 붙여 오래 두기', dialog())); await put(dialog().querySelector<HTMLInputElement>('input[type=text]')!, '셋째'); await click(button('저장', dialog())); await until(() => dialog().textContent!.includes('직접 남김 · 셋째')); expect((await history())!.versions[2]).toMatchObject({ kind: 'manual', note: '셋째' });
  await click(button('목록', dialog())); await click(line('#2')); await click(button('버전 지우기', dialog())); await click(button('지우기', dialog())); await until(() => dialog().querySelectorAll('.history-line').length === 2);
  await click(line('#3')); await click(button('새 프로젝트로 열기', dialog())); await until(() => !dialog() && editor.activeFile.content === '다'); const saved = await db.getDB(); await pause(50); const made = (await saved.getAll('projects')).find(item => item.name === '연습 #3')!, nodes = (await saved.getAll('files')).filter(item => item.projectId === made.id);
  expect(nodes.map(item => item.name).sort()).toEqual(['lib', 'main.py', 'util.py']); expect(nodes.find(item => item.name === 'util.py')!.parentId).toBe(nodes.find(item => item.name === 'lib')!.id); expect((await saved.get('files', 'a'))!.content).toBe('print(1)\n');
});

it('저장 창에서 열고, 지금 내용을 남기지 못하면 되돌리지 않는다', async () => {
  await open(); await click([...host.querySelectorAll('button')].find(el => (el.getAttribute('aria-label') ?? '').includes('저장') || /저장됨|저장 상태/.test(el.textContent!))!); await until(() => button('변경 이력 보기')); await click(button('변경 이력 보기')); await until(() => dialog()?.querySelector('.exam-stack')); expect(host.querySelectorAll('dialog')).toHaveLength(1); await click(button('버전 남기기', dialog())); await until(() => line('직접 남김')); await click(button('변경 이력 닫기')); await type('새 내용');
  await show(); await until(() => line('직접 남김')); await click(line('직접 남김')); vi.spyOn(db, 'changeHistory').mockResolvedValue(false); await click(button('#1의 내용으로 되돌리기', dialog())); await until(() => dialog().querySelector('[role=alert]')); expect(dialog().querySelector('[role=alert]')!.textContent).toContain('되돌리지 않았습니다'); expect(editor.activeFile.content).toBe('새 내용');
});
