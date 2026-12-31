// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import * as db from '../src/storage/db';
import type { FileNode } from '../src/types/ide';

let editor: { activeFile: FileNode; openFiles: FileNode[]; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return React.createElement('div', { 'data-help': 'edit-code' }); } }));
let root: Root, host: HTMLElement;
const card = () => host.querySelector<HTMLElement>('.tour-card')!, finder = () => host.querySelector<HTMLElement>('dialog.find')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + document.body.textContent!.slice(-400)); };
const title = () => card().querySelector('h2')!.textContent, main = () => button('다음', card()) ?? button('건너뛰기', card());
const begin = async (name: string) => { await click(button('사용법')); await until(() => host.querySelector('dialog.help')); await click(button('사용법 찾기')); await until(finder); await click([...finder().querySelectorAll<HTMLElement>('.find-tours button')].find(el => el.querySelector('strong')!.textContent === name)!); await until(card); };
const write = (content: string) => act(async () => editor.onChangeContent(editor.activeFile.id, content));
const projects = async () => (await (await db.getDB()).getAll('projects')).map(project => project.name);

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('innerHeight', 800); localStorage.clear();
  vi.stubGlobal('DOMRect', class { left; top; right; bottom; x; y; constructor(x = 0, y = 0, public width = 0, public height = 0) { this.left = this.x = x; this.top = this.y = y; this.right = x + width; this.bottom = y + height; } });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(20, 60, 300, 60));
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ code }) => { const ok = !/= '[^'\n]*\n/.test(code); return { language: 'python', ok, stdout: ok ? '1\n' : '', stderr: '', diagnostics: ok ? [] : [{ severity: 'error', file: '따라하기.py', line: 1, column: 1, message: '따옴표' }], exitCode: ok ? 0 : 1, executionTimeMs: 1 }; });
  host = document.createElement('div'); document.body.appendChild(host); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('연습 프로젝트에서 직접 해 보고, 끝나면 지우고 하던 파일로 돌아간다', async () => {
  const mine = editor.activeFile, tabs = editor.openFiles.map(file => file.id), before = await projects(); await begin('코드 쓰고 실행하기'); expect(finder()).toBeNull(); expect(editor.activeFile.name).toBe('따라하기.py'); expect(editor.activeFile.id).not.toBe(mine.id); expect(await projects()).toContain('따라 하기 연습');
  expect(title()).toBe('코드 고치기'); expect(main().textContent).toBe('건너뛰기'); const good = editor.activeFile.content.replace('민지', '수아'); await write(good); expect(main().textContent).toBe('다음'); await pause(900); expect(title()).toContain('코드 고치기'); await click(main());
  expect(title()).toBe('실행하기'); await click(button('실행')); await until(() => title() === '결과 읽기'); await click(main()); await write(good.replace("수아'", '수아')); await click(main()); await click(button('실행')); await until(() => title() === '오류 읽기'); await click(main()); await write(good); await click(main()); await click(button('실행')); await until(() => title() === '저장은 저절로'); await click(main());
  expect(title()).toBe('다 해냈습니다'); await click(button('연습을 지우고 돌아가기', card())); await until(() => editor.activeFile.id === mine.id); expect(card()).toBeNull(); expect(editor.activeFile.content).toBe(mine.content); expect(editor.openFiles.map(file => file.id)).toEqual(tabs); await until(async () => true); expect(await projects()).toEqual(before);
});
it('도중에 그만두거나 이어서 하고, 연습을 남길 수 있다', async () => {
  await begin('실행 과정을 눈으로 보기'); await click(button('따라 하기 그만하기', card())); expect(title()).toBe('여기까지 할까요?'); await click(button('계속하기', card())); expect(title()).toBe('실행 추적하기'); await click(button('건너뛰기', card())); expect(title()).toBe('한 단계씩 넘기기'); await click(button('이전', card())); expect(title()).toBe('실행 추적하기');
  await click(button('따라 하기 그만하기', card())); await click(button('연습 폴더 남겨 두기', card())); expect(card()).toBeNull(); expect(editor.activeFile.name).toBe('따라하기.py'); await begin('코드 쓰고 실행하기'); expect(await projects()).toEqual(expect.arrayContaining(['따라 하기 연습', '따라 하기 연습 2']));
});
it('다른 파일을 열면 연습 파일로 돌아가게 한다', async () => {
  await begin('코드 쓰고 실행하기'); const practice = editor.activeFile.id; await click(button('내 파일', host.querySelector('[data-help="side-tabs"]')!)); await click(host.querySelector<HTMLElement>('[data-help="project-card"]')!); expect(editor.activeFile.id).toBe(practice); await click([...host.querySelectorAll<HTMLElement>('[data-help="file-row"]')].find(el => el.textContent!.includes('.py'))!); await until(() => editor.activeFile.id !== practice); expect(title()).toBe('다른 파일을 열었습니다'); await click(button('연습 파일로', card())); await until(() => editor.activeFile.id === practice); expect(title()).toBe('코드 고치기');
});
it('오류가 나면 연습 코드를 되돌릴 수 있다', async () => {
  await begin('코드 쓰고 실행하기'); const first = editor.activeFile.content; await write(first.replace("민지'", '수아')); await click(button('건너뛰기', card())); await click(button('실행')); await until(() => card().querySelector('.tour-note')); expect(title()).toBe('실행하기'); await click(button('코드 되돌리기', card())); expect(editor.activeFile.content).toBe(first); await click(button('실행')); await until(() => title() === '결과 읽기');
});
it('학습 모드는 파일을 만들지 않고, 끝나면 화면을 되돌린다', async () => {
  const before = await projects(), shown = () => !!host.querySelector('[data-help="learn-hub"]'); expect(shown()).toBe(false); await begin('학습 모드 둘러보기'); expect(await projects()).toEqual(before); await click(button('학습 모드')); await until(() => title() === '주제 고르기'); for (let i = 0; i < 2; i++) await click(main()); expect(title()).toBe('그림 넘기기'); for (let i = 0; i < 2; i++) await click(button('다음 단계')); await until(() => title() === '문제 풀기로 가기'); await click(button('문제 풀기', host.querySelector('[data-help="learn-hub"]')!)); await until(() => title() === '문제 고르기'); await click(main()); await click(button('문법', host.querySelector('[data-help="topic-field"]')!)); await until(() => title() === '문법 주제 열기'); await click(host.querySelectorAll<HTMLElement>('[data-help="topic-list"] button')[1]); await until(() => title() === '설명과 문제'); await click(main()); await click(button('기록', host.querySelector('[data-help="learn-hub"]')!)); await until(() => title() === '틀린 문제 다시 풀기'); expect(host.querySelector('[data-help="learn-today"]')).toBeTruthy();
  await click(button('따라 하기 그만하기', card())); await click(button('하던 화면으로 돌아가기', card())); expect(card()).toBeNull(); expect(shown()).toBe(false);
});
