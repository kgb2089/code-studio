// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { runJavaScript } from '../src/engines/js/runner';
import { RuntimeController } from '../src/engines/runtimeController';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import { starterCode } from '../src/learning/problemSolve';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode } from '../src/types/ide';

// 화면에서 숨긴 JavaScript를 켜고 확인한다.
vi.mock('../src/engines/shown', () => ({ showJavaScript: true }));

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void }, root: Root, host: HTMLElement;
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
const button = (text: string, scope: ParentNode | null = host) => [...scope?.querySelectorAll('button') ?? []].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-500)); };
const board = () => host.querySelector<HTMLDialogElement>('dialog.problem-bank')!, saved = () => db.loadWorkspaceSnapshotSync()!;
const type = (text: string) => act(async () => editor.onChangeContent(editor.activeFile.id, text));
const frost = problemBank[0], ran: string[] = [];

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); ran.length = 0; host = document.createElement('div'); document.body.append(host);
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ language, code, filename, files, stdin }) => { ran.push(`${language} ${filename}`); const { error: _, ...result } = await runJavaScript({ filename, files: { ...files, [filename]: code }, stdin }); return { language, ...result, executionTimeMs: 1 }; });
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, language: 'javascript' }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile);
  await click(button('JavaScript'));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
async function openFrost() { await openFromHub(host, 'bank'); await until(board); await click([...board().querySelectorAll<HTMLButtonElement>('.bank-row')].find(row => row.textContent!.includes('CS-101'))!); }

describe('JavaScript로 풀기', () => {
  it('문제은행에서 풀이를 만들고 숨겨진 테스트까지 채점한 뒤 다른 언어로 옮겨 간다', async () => {
    await openFrost(); expect(button('JavaScript', board()).getAttribute('aria-pressed')).toBe('true'); expect(board().querySelector('.bank-solve pre')!.textContent).toBe(starterCode(frost, 'javascript')); expect(board().textContent).toContain('JavaScript 입력 규칙');
    await click(button('JavaScript로 풀기', board())); await until(() => editor.activeFile.name === 'CS-101.js'); expect(saved().session!.language).toBe('javascript');
    await type(modelAnswer(frost, 'javascript')); await until(() => button('숨겨진 테스트까지 채점')); await click(button('숨겨진 테스트까지 채점')); await until(() => host.textContent!.includes('예시와 숨겨진 테스트를 모두 통과했습니다')); expect(new Set(ran)).toEqual(new Set(['javascript CS-101.js']));
    const names = [...host.querySelectorAll('section[aria-label$="예시 채점"] button')].map(el => el.textContent!.trim()).filter(text => text.endsWith('풀이 열기')); expect(names.slice(0, 2)).toEqual(['Python 풀이 열기', 'C17 풀이 열기']); await click(button('Python 풀이 열기')); await until(() => editor.activeFile.name === 'CS-101.py');
    await openFrost(); await click(button('목록', board())); expect(board().querySelector('.bank-row')!.textContent).toContain('풀이 파일 · Python, JavaScript');
  });
  it('해설에 JavaScript에서 주의할 점과 예시 풀이가 나오고 따로 열 수 있다', async () => {
    await openFrost(); for (const name of ['힌트 1 열기', '힌트 2 열기', '힌트 3 열기', '해설 열기', '예시 풀이 열기']) await click(button(name, board()));
    expect(board().textContent).toContain('JavaScript에서 주의할 점'); expect(board().querySelector('[aria-label="JavaScript 예시 풀이 코드"]')!.textContent).toBe(modelAnswer(frost, 'javascript')); await click(button('예시 풀이를 별도 파일로 열기', board())); await until(() => editor.activeFile.name === 'CS-101_예시풀이.js');
  });
  it('모의시험을 JavaScript로 치르고 채점한다', async () => {
    await openFrost(); await click(button('목록', board())); await click(button('모의시험', board())); const dialog = () => host.querySelector<HTMLDialogElement>('dialog.exam, dialog')!; await until(() => button('JavaScript', dialog())); expect(button('JavaScript', dialog()).getAttribute('aria-pressed')).toBe('true');
    await click([...dialog().querySelectorAll('button')].find(el => /시험 시작$/.test(el.textContent!.trim()))!); await until(() => saved().session!.exams?.current); const { current } = saved().session!.exams!; expect(current!.language).toBe('javascript');
    await until(() => dialog().querySelector('[data-guide="ex-open"]')); await click(dialog().querySelector<HTMLElement>('[data-guide="ex-open"]')!); await until(() => editor.activeFile.name === `${current!.problems[0]}_exam1.js`); expect(editor.activeFile.content).toContain('readFileSync');
  });
});
