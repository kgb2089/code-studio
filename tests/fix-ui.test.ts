// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { runJavaScript } from '../src/engines/js/runner';
import { RuntimeController } from '../src/engines/runtimeController';
import { fixOf, wrongCode } from '../src/learning/fix/engine';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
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
const choose = (label: string, value: string) => act(async () => { const select = host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value); select.dispatchEvent(new Event('change', { bubbles: true })); });
const board = () => host.querySelector<HTMLDialogElement>('[data-guide-zone="fix"]')!, guide = () => host.querySelector<HTMLElement>('.fix-guide')!, saved = () => db.loadWorkspaceSnapshotSync()!.session!;
const type = (text: string) => act(async () => editor.onChangeContent(editor.activeFile.id, text));
const rows = () => [...board().querySelectorAll<HTMLButtonElement>('.bank-row')], row = (id: string) => rows().find(el => el.textContent!.includes(id))!;
const frost = problemBank[0], fix = fixOf('CS-101')!;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host);
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ language, code, filename, files, stdin }) => { const { error: _, ...result } = await runJavaScript({ filename, files: { ...files, [filename]: code }, stdin }); return { language, ...result, executionTimeMs: 1 }; });
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, language: 'javascript' }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile);
  await click(button('JavaScript')); await click(button('학습 모드'));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
async function open() { await openFromHub(host, 'fix'); await until(board); }
async function begin(id = 'CS-101') { await open(); await click(row(id)); await until(() => button('고치기 시작', board())); await click(button('고치기 시작', board())); await until(() => editor.activeFile.name === id + '_고치기.js'); await until(guide); }

describe('틀린 풀이 고치기', () => {
  it('목록에서 하나를 열어 파일로 만들고, 문제은행의 풀이와 섞지 않는다', async () => {
    await open(); expect(rows()).toHaveLength(68); expect(board().textContent).toContain('68개 가운데 0개를 고쳤습니다.'); expect(row('CS-101').textContent).not.toContain(fix.mistake);
    await click(row('CS-101')); await until(() => board().querySelector('.fix-code')); expect(button('JavaScript', board()).getAttribute('aria-pressed')).toBe('true'); expect(board().querySelector('.fix-code')!.textContent).toBe(wrongCode(frost, fix, 'javascript'));
    await click(button('C17', board())); expect(board().querySelector('.fix-code')!.textContent).toBe(wrongCode(frost, fix, 'c')); expect(board().textContent).not.toContain(fix.why); await click(button('JavaScript', board()));
    await click(button('고치기 시작', board())); await until(() => editor.activeFile.name === 'CS-101_고치기.js'); expect(editor.activeFile.content).toBe(wrongCode(frost, fix, 'javascript')); await until(guide); expect(host.textContent).not.toContain('힌트 0/3');
    await openFromHub(host, 'bank'); await until(() => host.querySelector('[data-guide-zone="bank"]')); expect(host.querySelector('[data-guide-zone="bank"] .bank-row')!.textContent).not.toContain('풀이 파일'); await click(button('문제은행 닫기'));
    await open(); expect(row('CS-101').textContent).toContain('고치는 중'); await click(row('CS-101')); await until(() => button('고치던 파일 열기', board()));
  });
  it('입력을 찾고, 까닭을 고르고, 고쳐서 채점하면 기록이 남는다', async () => {
    await begin(); await click(button('숨겨진 테스트까지 채점')); await until(() => host.textContent!.includes('숨겨진 테스트 4/5 통과')); expect(saved().fixes).toBeUndefined(); expect(saved().review).toBeUndefined();
    await click(button('달라지는 입력 찾기', guide())); await until(() => guide().querySelector('li')!.getAttribute('data-done') === 'true'); expect(guide().textContent).toContain('처음 달라집니다');
    await click(button('어떤 입력을 볼지 힌트', guide())); expect(guide().textContent).toContain(fix.look);
    await click(button(fix.causes[1], guide())); expect(guide().textContent).toContain('아닙니다.'); await click(button(fix.causes[0], guide())); expect(guide().textContent).toContain('까닭을 찾았습니다'); expect(button(fix.causes[2], guide()).disabled).toBe(true); expect(guide().textContent).not.toContain(fix.why);
    await type(modelAnswer(frost, 'javascript')); await until(() => guide().textContent!.includes('지금까지 1줄을 바꾸었습니다')); await click(button('숨겨진 테스트까지 채점')); await until(() => guide().textContent!.includes('모두 통과했습니다. 1줄을 바꾸었습니다.')); expect(guide().textContent).toContain(fix.why); expect(guide().textContent).toContain('let i = 1; i < n');
    await until(() => saved().fixes?.items['CS-101']?.solved.javascript); expect(saved().fixes!.items['CS-101']).toMatchObject({ picks: 2, foundAt: expect.any(Number) }); expect(saved().fixes!.items['CS-101'].shown).toBeUndefined();
    // 처음부터 푼 것이 아니므로 복습 기록에는 적지 않는다.
    expect(saved().review).toBeUndefined();
    await click(button('다른 틀린 풀이', guide())); await until(board); expect(board().textContent).toContain('68개 가운데 1개를 고쳤습니다. 까닭을 한 번에 찾은 것은 0개입니다.'); expect(board().textContent).toContain(`${fix.mistake} 1/1`); expect(row('CS-101').textContent).toContain('고침 · JavaScript'); expect(row('CS-101').textContent).toContain(fix.mistake);
    await click(button('고친 것', board())); expect(rows()).toHaveLength(1); await click(button('남은 것', board())); expect(rows()).toHaveLength(67);
  });
  it('막히면 고친 코드를 볼 수 있고, 처음 코드로 되돌리거나 다른 언어로 옮긴다', async () => {
    await begin(); await click(button('고친 코드와 풀이 보기', guide())); expect(guide().textContent).toContain(fix.why); await until(() => saved().fixes?.items['CS-101']?.shown); await click(button('풀이 가리기', guide())); expect(guide().textContent).not.toContain(fix.why); expect(button('처음 코드로 되돌리기', guide())).toBeUndefined();
    await type('console.log(0);'); await until(() => button('처음 코드로 되돌리기', guide())); await click(button('처음 코드로 되돌리기', guide())); await click(button('그대로 두기', guide())); expect(editor.activeFile.content).toBe('console.log(0);'); await click(button('처음 코드로 되돌리기', guide())); await click(button('되돌리기', guide())); expect(editor.activeFile.content).toBe(wrongCode(frost, fix, 'javascript'));
    await click(button('C17 고치기')); await until(() => editor.activeFile.name === 'CS-101_고치기.c'); expect(editor.activeFile.content).toBe(wrongCode(frost, fix, 'c'));
  });
  it('주제를 보던 중이면 그 주제의 것만 먼저 보여 준다', async () => {
    await click([...host.querySelectorAll<HTMLButtonElement>('section[aria-label="문제 더 풀기"] button')].find(el => el.textContent === '틀린 풀이 고치기')!); await until(board); expect(rows().map(el => /[A-Z]{2}-\d{4}/.exec(el.textContent!)![0])).toEqual(['AL-0303', 'AL-0308']);
    await click(row('AL-0303')); await until(() => button('고치기 시작', board())); expect(board().querySelector('.fix-code')!.textContent).toContain('n - 2'); await click(button('목록', board())); expect(rows()).toHaveLength(2);
  });
});
