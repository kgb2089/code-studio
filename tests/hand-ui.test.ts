// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { handSheet } from '../src/learning/hand/answers';
import { handExercises } from '../src/learning/hand/exercises';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode } from '../src/types/ide';
import { traceCode } from './fixtures/traceRunner';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void }, root: Root, host: HTMLElement;
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
const board = () => host.querySelector<HTMLDialogElement>('[data-guide-zone="hand"]')!, text = () => board().textContent!.replace(/\s+/g, ' '), saved = () => db.loadWorkspaceSnapshotSync()!.session!.hands;
const button = (name: string, scope: ParentNode = board()) => [...scope.querySelectorAll('button')].find(el => el.textContent!.replace(/\s+/g, ' ').trim() === name || el.getAttribute('aria-label') === name)!;
const click = (el: HTMLElement) => act(async () => el.click()), until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-500)); };
const put = (el: HTMLInputElement | HTMLSelectElement, value: string) => act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); });
const cell = (row: number, name: string) => board().querySelector<HTMLInputElement>(`input[aria-label="${row}번째 줄 ${name}"]`)!, rows = () => [...board().querySelectorAll('.bank-row')], status = () => board().querySelector('.hand-verdict')?.textContent;
const openBoard = async () => { if (!host.querySelector('.learning-jump')) await click([...host.querySelectorAll('button')].find(el => el.textContent!.trim() === '학습 모드')!); await until(() => host.querySelector('.learning-jump')); await put(host.querySelector<HTMLSelectElement>('.learning-jump')!, 'hand'); await until(board); };
const fill = async (id: string, language: 'python' | 'c', until = Infinity) => { const { columns, rows } = handSheet(id, language); for (const [i, row] of rows.entries()) if (i < until) for (const { key, label } of columns) if (row.cells[key] !== undefined) await put(cell(i + 1, label), row.cells[key]); };

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host);
  vi.spyOn(RuntimeController.prototype, 'traceCode').mockImplementation(({ code, stdin }) => traceCode('javascript', code, stdin));
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, language: 'javascript' }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('손으로 추적하기', () => {
  it('표를 적어 채점하고, 틀린 줄만 알려 준 뒤 맞히면 기록한다', async () => {
    await openBoard(); await until(() => rows().length); expect(rows()).toHaveLength(30); expect(text()).toContain('30개 가운데 0개를 맞혔습니다'); await click(board().querySelector('#hand-HT-01')!);
    expect(text()).toContain('두 값 맞바꾸기'); expect(board().querySelectorAll('tbody tr')).toHaveLength(6); expect(text()).not.toContain('풀이'); await fill('HT-01', 'python', 3); await put(cell(3, 'temp'), '7'); await click(button('채점하기'));
    expect(status()).toBe('3번째 줄의 ‘temp’ 칸을 다시 보세요.'); expect([...board().querySelectorAll('tbody tr:not(.hand-say)')].map(row => row.getAttribute('data-state'))).toEqual(['good', 'good', 'bad', null, null, null]); expect(board().querySelector('.hand-code [aria-current]')!.textContent).toBe('3temp = a');
    await click(button('이 줄 답 보기')); expect(cell(3, 'temp').value).toBe('3'); expect(status()).toBeUndefined(); await fill('HT-01', 'python'); await click(button('채점하기')); expect(status()).toContain('모두 맞았습니다'); expect(text()).toContain('temp에 처음 a를 옮겨');
    await until(() => saved()?.items['HT-01']?.solved.python); expect(saved()!.items['HT-01']).toMatchObject({ tries: 2, shown: true }); await click(button('다음 문제')); expect(text()).toContain('임시 변수 없이'); await click(button('목록')); expect(text()).toContain('30개 가운데 1개'); expect(board().querySelector('#hand-HT-01')!.textContent).toContain('맞힘 · Python');
    await click(button('마친 것')); expect(rows()).toHaveLength(1); await click(button('남은 것')); expect(rows()).toHaveLength(29); await put(board().querySelectorAll('select')[1], '함수와 재귀'); expect(rows()).toHaveLength(5);
  });
  it('줄 번호까지 적는 방법은 표를 따로 두고, 닫았다 열어도 남는다', async () => {
    await openBoard(); await click(board().querySelector('#hand-HT-02')!); await click(button('C17')); expect(text()).toContain('#include'); await click(button('줄 번호도 적기')); const { rows: real } = handSheet('HT-02', 'c'); expect(board().querySelectorAll('tbody tr')).toHaveLength(1);
    const number = (at: number) => board().querySelector<HTMLInputElement>(`input[aria-label="${at}번째 줄 번호"]`)!; for (let i = 1; i < real.length; i++) await click(button('줄 더하기')); for (const [i, { line }] of real.entries()) await put(number(i + 1), String(line)); await fill('HT-02', 'c');
    await put(number(2), '9'); await click(button('채점하기')); expect(status()).toBe('2번째 줄에서 값이 바뀌는 곳은 9번 줄이 아닙니다.'); await click(button('손으로 추적하기 닫기')); await until(() => !board()); await openBoard(); expect(number(2).value).toBe('9'); await put(number(2), String(real[1].line)); await click(button('채점하기')); expect(status()).toContain('모두 맞았습니다'); await until(() => saved()?.items['HT-02']?.alone?.c);
    await click(button('값만 적기')); expect(cell(1, 'a').value).toBe(''); await click(button('목록')); expect(board().querySelector('#hand-HT-02')!.textContent).toContain('C17 · 줄 번호까지'); expect(text()).toContain('줄 번호까지 스스로 적은 것은 1개');
  });
  it('내 코드를 추적해 표를 만들되 실행 화면에는 답을 띄우지 않는다', async () => {
    await act(async () => editor.onChangeContent(editor.activeFile.id, 'let s = 0;\nfor (let i = 1; i < 3; i++) {\n  s += i;\n}\nconsole.log(s);\n')); await openBoard(); expect(text()).toContain(editor.activeFile.name); await click(button('내 코드로 표 만들기')); await until(() => board().querySelector('.hand-table'));
    expect([...board().querySelectorAll('tbody tr button')].map(el => el.textContent)).toEqual(['1', '2', '3', '2', '3', '5']); for (const [at, name, value] of [[1, 's', '0'], [2, 'i', '1'], [3, 's', '1'], [4, 'i', '2'], [5, 's', '3'], [6, '출력', '3']] as const) await put(cell(at, name), value);
    await click(button('채점하기')); expect(status()).toContain('모두 맞았습니다'); expect(saved()).toBeUndefined(); expect(host.querySelector('[data-help-zone="result"]')!.textContent).not.toContain('실행 완료'); await click(button('목록'));
    await act(async () => editor.onChangeContent(editor.activeFile.id, 'null.x;\n')); await click(button('내 코드로 표 만들기')); await until(() => board().querySelector('[role=alert]')); expect(board().querySelector('[role=alert]')!.textContent).toContain('오류가 있어');
  });
  it('문제의 코드를 새 파일로 열고 창을 닫는다', async () => { await openBoard(); await click(board().querySelector('#hand-HT-06')!); await click(button('편집기에서 열기')); await until(() => !board()); expect(editor.activeFile.name).toBe('HT-06_추적.py'); expect(editor.activeFile.content).toBe(handExercises[5].code.python); });
});
