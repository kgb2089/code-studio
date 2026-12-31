// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { allLanguages, fileExtensionText, isNewName, isSupportedName, languageOf, languagesWith, shownLanguage, shownLanguages } from '../src/engines/languages';
import { RuntimeController } from '../src/engines/runtimeController';
import { showJavaScript } from '../src/engines/shown';
import { findHelp, tasks } from '../src/help/find';
import { helpZones } from '../src/help/topics';
import { helpWindows } from '../src/help/windows';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode, Language } from '../src/types/ide';

let editor: { activeFile: FileNode }, root: Root, host: HTMLElement;
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
const text = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim(), all = (scope: ParentNode = host) => [...scope.querySelectorAll('button')], button = (name: string, scope: ParentNode = host) => all(scope).find(el => text(el) === name || el.getAttribute('aria-label') === name)!;
const click = (el: HTMLElement) => act(async () => el.click()), until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-300)); };
const names = (label: string) => all(host.querySelector(`[aria-label="${label}"]`)!).map(text), runs: string[] = [];
/** 이전에 JavaScript를 쓰던 사람의 자료로 연다. */
async function open(extra: string[], active?: string, language: Language = 'javascript') {
  const data = createInitialData(), made = extra.map((name, i): FileNode => ({ id: 'js' + i, projectId: data.session.activeProjectId, parentId: null, name, type: 'file', content: 'console.log(1);', createdAt: 1, updatedAt: 1 })), id = made.find(file => file.name === active)?.id;
  await db.replaceWorkspaceInDB(data.projects, [...data.files, ...made], DEFAULT_SETTINGS, { ...data.session, language, ...(id ? { activeFileId: id, openFileIds: [id] } : {}) });
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile && (!active || editor.activeFile.name === active));
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); runs.length = 0; host = document.createElement('div'); document.body.append(host);
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ language, filename }) => { runs.push(`${language} ${filename}`); return { language, ok: true, stdout: '1\n', stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 }; }); });
afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('고르는 곳과 읽는 곳', () => {
  it('고르는 언어에서만 빼고 저장된 자료는 세 언어로 읽는다', () => {
    expect(showJavaScript).toBe(false); expect(shownLanguages).toEqual(['python', 'c']); expect(allLanguages).toContain('javascript'); expect(languageOf('a.js')).toBe('javascript'); expect([shownLanguage('javascript'), shownLanguage('c')]).toEqual(['python', 'c']);
    expect(languagesWith(id => id === 'javascript')).toEqual(['python', 'c', 'javascript']); expect(languagesWith(() => false)).toEqual(['python', 'c']); expect([isSupportedName('a.js'), isNewName('a.js'), isNewName('a.py')]).toEqual([true, false, true]); expect(fileExtensionText).toBe('.py, .c, .h, .txt');
  });
  it('사용법과 첫 화면의 글에 나오지 않는다', () => {
    const help = JSON.stringify([tasks, helpZones, helpWindows]); expect(help).not.toMatch(/JavaScript|자바스크립트|\bJS\b|\.js\b/); expect(help).toContain('Python 3과 C17 가운데 하나를 고릅니다.'); expect(JSON.stringify(findHelp('자바스크립트'))).not.toContain('JavaScript'); expect(readFileSync('index.html', 'utf8')).not.toContain('· JavaScript');
  });
});
describe('화면', () => {
  it('JavaScript를 쓰던 기록이 있어도 언어 단추와 상태에 나오지 않는다', async () => {
    await open([]); expect(names('프로그래밍 언어 선택')).toEqual(['Python 3', 'C17']); expect(text(host)).not.toMatch(/JavaScript|\bJS\b|\.js/); expect(host.querySelector('footer')!.textContent).toContain('Python 3 (Pyodide)');
    await click(button('설정 및 엔진 관리')); expect(text(document.body)).toContain('C17 컴파일러'); expect(text(document.body)).not.toContain('JavaScript');
  });
  it('문제은행, 모의시험과 고치기에서 두 언어만 고른다', async () => {
    await open([]); await openFromHub(host, 'bank'); const board = () => host.querySelector<HTMLDialogElement>('dialog.problem-bank')!; await until(board); await click([...board().querySelectorAll<HTMLButtonElement>('.bank-row')].find(row => row.textContent!.includes('CS-101'))!);
    expect(names('풀이 언어')).toEqual(['Python', 'C17']); expect(button('Python', board()).getAttribute('aria-pressed')).toBe('true'); expect(text(board())).not.toContain('JavaScript');
    await click(button('목록', board())); await click(button('모의시험', board())); await until(() => host.querySelector('[aria-label="시험 언어"]')); expect(names('시험 언어')).toEqual(['Python', 'C17']); expect(button('Python', host.querySelector('[aria-label="시험 언어"]')!).getAttribute('aria-pressed')).toBe('true');
  });
  it('이미 만든 .js 파일은 그대로 열고 실행한다', async () => {
    await open(['연습.js'], '연습.js'); expect(editor.activeFile.content).toBe('console.log(1);'); expect(names('프로그래밍 언어 선택')).toEqual(['Python 3', 'C17']); await click(button('실행')); await until(() => runs.length); expect(runs).toEqual(['javascript 연습.js']);
    await click(button('C17')); expect(editor.activeFile.name).not.toBe('연습.js'); expect(host.querySelector('footer')!.textContent).toContain('C17'); expect((await db.loadWorkspaceState())!.files.some(file => file.name === '연습.js')).toBe(true);
  });
  it('JavaScript로 풀어 둔 문제에는 그 언어가 남는다', async () => {
    await open(['CS-101.js']); await openFromHub(host, 'bank'); await until(() => host.querySelector('dialog.problem-bank')); await click([...host.querySelectorAll<HTMLButtonElement>('.bank-row')].find(row => row.textContent!.includes('CS-101'))!); expect(names('풀이 언어')).toEqual(['Python', 'C17', 'JavaScript']);
    await click(button('목록', host.querySelector('dialog.problem-bank')!)); await click([...host.querySelectorAll<HTMLButtonElement>('.bank-row')].find(row => row.textContent!.includes('CS-102'))!); expect(names('풀이 언어')).toEqual(['Python', 'C17']);
  });
});
