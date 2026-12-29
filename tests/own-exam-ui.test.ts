// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { startExam, type ExamBook } from '../src/learning/exam/records';
import { addOwn, blankFields, type OwnBook } from '../src/learning/own/records';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode, WorkspaceSession } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('[data-guide-zone="exam"]')!, ownDialog = () => host.querySelector<HTMLElement>('[data-guide-zone="own"]')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-500)); };
const jump = (value: string) => act(async () => { const el = host.querySelector<HTMLSelectElement>('[data-help="learn-jump"]')!; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('change', { bubbles: true })); });
const saved = () => db.loadWorkspaceSnapshotSync()!.session!;
const fields = (title: string, level: '입문' | '중급' = '입문') => ({ ...blankFields(), title, level, statement: title + '를 구하세요.', samples: [{ input: '3', output: '6' }], hidden: [{ label: '0', input: '0', output: '0' }] });
const ownProblems: OwnBook = addOwn(undefined, [fields('어려운 문제', '중급'), fields('두 배'), fields('빼는 문제')], 1000).book!;
async function mount(extra: Partial<WorkspaceSession>) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...extra });
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await act(async () => { await (await db.getDB()).get('meta', 'session'); }); await click(button('학습 모드'));
}
const paper = async () => { await click(button('시험지')); await until(() => dialog()?.querySelector('[data-guide="ex-number"]')); };
const begun = (...ids: string[]): ExamBook => startExam(undefined, ids, 40, 'python');
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('내 문제가 없으면 고를 수 없고, 있으면 체크한 문제를 쉬운 것부터 모두 낸다', async () => {
  await mount({}); await jump('exam'); await until(dialog); expect(button('내 문제', dialog())).toBeUndefined(); await act(async () => root.unmount());
  await mount({ ownProblems }); await jump('exam'); await until(dialog); await click(button('내 문제', dialog())); expect(dialog().querySelector('[data-guide="ex-length"]')).toBeNull(); const boxes = [...dialog().querySelectorAll<HTMLInputElement>('[data-guide="ex-own"] input')]; expect(boxes.map(box => box.checked)).toEqual([true, true, true]);
  for (const box of boxes) await click(box); expect(button('0문제 90분 시험 시작', dialog()).disabled).toBe(true); await click(boxes[0]); await click(boxes[1]); await click(button('2문제 90분 시험 시작', dialog())); await until(() => dialog().querySelector('.bank-title')); expect(saved().exams!.current!.problems).toEqual(['MY-0002', 'MY-0001']); expect(dialog().querySelector('.bank-title')!.textContent).toBe('두 배');
});
it('직접 고르기에서 내 문제를 섞어 낸다', async () => {
  await mount({ ownProblems }); await jump('exam'); await until(dialog); await click(button('직접 고르기', dialog())); const mix = [...dialog().querySelectorAll('label')].find(el => el.textContent === '내 문제 3개')!.querySelector('input')!; await click(mix); await click(button('기초 문제 줄이기', dialog())); await click(button('2문제 90분 시험 시작', dialog()));
  await until(() => dialog().querySelector('.bank-title')); const ids = saved().exams!.current!.problems; expect(ids).toHaveLength(2); expect(ids[1]).toBe('MY-0001');
});
it('시험을 치르는 동안 내 문제의 풀이와 고치기를 닫고, 제출하면 결과에서 문제를 연다', async () => {
  await mount({ ownProblems, exams: begun('MY-0002') }); await jump('own'); await until(ownDialog); await click([...ownDialog().querySelectorAll<HTMLElement>('.bank-row')].find(el => el.textContent!.includes('두 배'))!); expect(ownDialog().textContent).toContain('지금 치르는 모의시험에 나온 문제입니다.'); expect(button('고치기', ownDialog())).toBeUndefined(); expect(button('지우기', ownDialog())).toBeUndefined(); await click(button('내 문제 닫기'));
  await paper(); await click(dialog().querySelector<HTMLElement>('[data-guide="ex-open"]')!); await until(() => editor.activeFile.name === 'MY-0002_exam1.py' && !dialog()); await act(async () => editor.onChangeContent(editor.activeFile.id, 'print(int(input()) * 2)'));
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => ({ language: 'python', ok: true, stdout: stdin === '3' ? '6' : '1', stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 })); await paper(); await click(button('제출하고 채점', dialog())); await click(button('제출하기', dialog())); await until(() => dialog().querySelector('[data-guide="ex-score"]'));
  expect(saved().exams!.results[0].items).toEqual([{ id: 'MY-0002', passed: 1, total: 2, trouble: 'output', own: { title: '두 배', at: 1000 } }]); expect(dialog().textContent).toContain('주제를 정하지 않은 내 문제 1개를 틀렸습니다.'); expect(Object.keys(saved().review!.cards)).toEqual(['bank:MY-0002']);
  await click(button('1번 문제와 해설 보기', dialog())); await until(ownDialog); expect(ownDialog().querySelector('.bank-title')!.textContent).toBe('두 배'); expect(button('고치기', ownDialog())).toBeTruthy();
});
it('시험 문제가 없어져도 남은 문제를 풀고, 지운 문제는 이름으로 남는다', async () => {
  await mount({ ownProblems, exams: begun('MY-0002', 'MY-0077') }); await paper(); await click([...dialog().querySelectorAll<HTMLElement>('[data-guide="ex-number"] button')][1]); expect(dialog().textContent).toContain('이 문제는 내 문제에서 없어졌습니다.'); expect(dialog().querySelector('[data-guide="ex-open"]')).toBeNull();
  await click(button('제출하고 채점', dialog())); await click(button('제출하기', dialog())); await until(() => dialog().querySelector('[data-guide="ex-score"]')); expect(saved().exams!.results[0].items.map(item => [item.id, item.empty, item.own?.title])).toEqual([['MY-0002', true, '두 배'], ['MY-0077', true, undefined]]); await act(async () => root.unmount());
  const { exams } = saved(); await mount({ exams, ownProblems: { ...ownProblems, problems: [] } }); await jump('exam'); await until(dialog); await click(dialog().querySelector<HTMLElement>('[data-guide="ex-past"] button')!); await until(() => dialog().querySelector('[data-guide="ex-score"]')); expect([...dialog().querySelectorAll('.exam-item b')].map(el => el.textContent)).toEqual(['1. 두 배', '2. 없어진 문제']); expect(dialog().querySelector('[data-guide="ex-review"]')).toBeNull();
});
