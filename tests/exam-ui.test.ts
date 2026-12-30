// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { startExam, type ExamBook } from '../src/learning/exam/records';
import { problemBank } from '../src/learning/problemBank';
import { starterCode } from '../src/learning/problemSolve';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, FileNode } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const minute = 60000;
const dialog = () => host.querySelector<HTMLElement>('dialog.exam-board')!;
const bar = () => host.querySelector<HTMLElement>('section[aria-label="모의시험 진행"]');
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 150; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const choose = (label: string, value: string) => act(async () => {
  const el = host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!;
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
const ran = (stdout: string, more: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...more });
const saved = () => db.loadWorkspaceSnapshotSync()!.session!.exams!;

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const close = () => act(async () => root.unmount());
/** 정한 문제로 시험을 시작한 상태에서 앱을 연다. */
async function openWith(exams?: ExamBook) {
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...(exams ? { exams } : {}) });
  await mount();
}
const paper = async () => { await click(button('시험지', bar()!)); await until(() => dialog()?.querySelector('.bank-title')); };
const [first, second] = ['CS-101', 'CS-103'].map(id => problemBank.find(problem => problem.id === id)!);
const begun = (ago = 0) => startExam(undefined, ['CS-101', 'CS-103'], 40, 'python', Date.now() - ago);

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('길이, 범위와 언어를 골라 새 시험을 시작한다', async () => {
  await openWith(); expect(bar()).toBeNull();
  await click(button('학습 모드')); await openFromHub(host, 'exam'); await until(dialog);
  await click(button('중급 문제 줄이기', dialog())); await click(button('입문 문제 늘리기', dialog())); await choose('시험 시간', '20');
  await click(button('직접 고르기', dialog())); expect(button('3문제 20분 시험 시작', dialog()).disabled).toBe(true);
  const boxes = [...dialog().querySelectorAll<HTMLInputElement>('input[type=checkbox]')]; expect(boxes).toHaveLength(28); await click(boxes[0]);
  await click(button('C17', dialog())); await click(button('3문제 20분 시험 시작', dialog()));
  await until(() => dialog().querySelector('.bank-title'));
  const { current, count } = saved(); expect(count).toBe(1); expect(current).toMatchObject({ minutes: 20, language: 'c', pauses: 0 }); expect(current!.problems).toHaveLength(3); expect(current!.problems.every(id => /^(DS-01|CS-)/.test(id))).toBe(true);
  expect(dialog().textContent).toContain('시작 전'); expect(dialog().textContent).not.toContain('관련 학습'); expect(bar()!.textContent).toMatch(/모의시험 (20:00|19:5\d)/);
});

it('문제가 모자라면 시작하지 않는다', async () => {
  await openWith(); await click(button('학습 모드')); await openFromHub(host, 'bank'); await click(button('모의시험', host.querySelector('dialog')!)); await until(dialog); expect(host.querySelectorAll('dialog')).toHaveLength(1);
  for (let i = 0; i < 3; i++) await click(button('입문 문제 늘리기', dialog()));
  await click(button('직접 고르기', dialog())); await click(dialog().querySelector<HTMLElement>('input[type=checkbox]')!);
  await click(button('6문제 90분 시험 시작', dialog())); await until(() => dialog().querySelector('[role=alert]')); expect(dialog().querySelector('[role=alert]')!.textContent).toContain('모자랍니다');
});

it('시험용 새 파일에 풀고, 힌트와 숨겨진 테스트는 닫아 둔다', async () => {
  await openWith(begun()); await paper();
  await click(button('1번 Python으로 풀기', dialog())); await until(() => !dialog() && editor.activeFile.name === 'CS-101_exam1.py');
  expect(dialog()).toBeNull(); expect(editor.activeFile.content).toBe(starterCode(first, 'python'));
  const panel = host.querySelector<HTMLElement>('section[aria-label="CS-101 예시 채점"]')!;
  expect(panel.textContent).toContain('제출한 뒤에 열립니다'); expect(panel.textContent).not.toContain('힌트 1 열기'); expect(button('숨겨진 테스트까지 채점', panel)).toBeUndefined(); expect(button('C17 풀이 열기', panel)).toBeUndefined();
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => ran(first.samples.find(sample => sample.input === stdin)!.output));
  await click(button('예시 채점', panel)); expect(panel.textContent).toContain('예시에 없는 입력도');
  await click(button('문제 보기', panel)); await until(() => dialog()?.querySelector('.bank-title')); expect(dialog().querySelector('.bank-title')!.textContent).toBe(first.title);
  await click(button('모의시험 닫기')); await click(button('학습 모드')); await openFromHub(host, 'bank'); await click([...host.querySelectorAll<HTMLElement>('.bank-row')].find(el => el.textContent!.includes('CS-101'))!);
  expect(host.querySelector('dialog')!.textContent).toContain('지금 치르는 모의시험에 나온 문제'); expect(host.querySelector('dialog')!.textContent).not.toContain('힌트 1 열기');
});

it('멈추면 문제를 가리고 시간이 서며, 앱을 다시 열어도 이어진다', async () => {
  await openWith(begun(10 * minute)); expect(bar()!.textContent).toMatch(/(30:00|29:5\d)/);
  await click(button('멈춤', bar()!)); expect(bar()!.textContent).toContain('이어서 풀기'); expect(button('1번 문제 보기').disabled).toBe(true);
  await click(button('시험지', bar()!)); await until(dialog); expect(dialog().textContent).toContain('멈춘 동안에는 문제를 볼 수 없습니다'); expect(dialog().querySelector('.bank-title')).toBeNull(); expect(button('제출하고 채점', dialog()).disabled).toBe(true);
  const { left } = saved().current!; await close(); await mount();
  expect(saved().current!.left).toBe(left); await click(button('이어서 풀기', bar()!)); expect(saved().current).toMatchObject({ pauses: 1 }); expect(saved().current!.left).toBeUndefined();
  await paper(); await click(button('시험 그만두기', dialog())); await click(button('시험 그만두기', dialog().querySelector('[role=alertdialog]')!));
  expect(saved()).toEqual({ version: 1, count: 1, results: [] }); expect(bar()).toBeNull(); expect(dialog().textContent).toContain('시험 만들기');
});

it('제출하면 그때의 코드로 모두 채점하고 결과와 약한 분야를 보여 준다', async () => {
  await openWith(begun(5 * minute)); await paper();
  await click(button('1번 Python으로 풀기', dialog())); await until(() => !dialog() && editor.activeFile.name === 'CS-101_exam1.py');
  await act(async () => editor.onChangeContent(editor.activeFile.id, 'print("답")'));
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => ran(first.samples.find(sample => sample.input === stdin)?.output ?? '틀림'));
  await paper(); expect(dialog().textContent).toContain('작성함'); await click(button('제출하고 채점', dialog())); expect(dialog().textContent).toContain('아직 쓰지 않은 문제가 1개 있습니다');
  await click(button('계속 풀기', dialog())); expect(saved().current!.handed).toBeUndefined();
  await click(button('제출하고 채점', dialog())); await click(button('제출하기', dialog())); await until(() => dialog().textContent!.includes('문제별 결과'));
  expect(run.mock.calls.every(([call]) => call.code === 'print("답")')).toBe(true);
  const [result] = saved().results; expect(saved().current).toBeUndefined(); expect(result).toMatchObject({ no: 1, timeUp: false, items: [{ id: 'CS-101', passed: 2, trouble: 'output' }, { id: 'CS-103', passed: 0, empty: true }] }); expect(result.usedMs).toBeGreaterThanOrEqual(5 * minute);
  expect(dialog().textContent).toContain('배열'); expect(dialog().textContent).toContain('쓰지 않음'); expect(dialog().textContent).toContain('출력이 다른 테스트가 있습니다'); expect(bar()).toBeNull();
  await until(() => button('1번 문제와 해설 보기', dialog())); await click(button('1번 문제와 해설 보기', dialog())); expect(dialog()).toBeNull(); expect(host.querySelector('dialog')!.textContent).toContain('힌트 1 열기');
  await click(button('문제은행 닫기')); await click(button('학습 모드')); await openFromHub(host, 'exam'); await until(dialog); if (button('시험 목록', dialog())) await click(button('시험 목록', dialog()));
  expect(dialog().querySelector('[aria-label="지난 시험"]')!.textContent).toContain('0/2문제'); expect(button('약한 분야', dialog())).toBeTruthy();
});

it('시간이 끝나면 저절로 거두어 채점한다', async () => {
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async () => ran('')); 
  await openWith(begun(40 * minute - 1500)); expect(bar()!.textContent).toMatch(/00:0[12]/);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 2300)); }); await until(() => dialog()?.textContent!.includes('문제별 결과'));
  expect(saved().results[0]).toMatchObject({ timeUp: true, usedMs: 40 * minute, items: [{ empty: true }, { empty: true }] });
}, 15000);

it('앱을 닫은 사이에 시간이 끝나도 쓴 코드를 채점하고, 멈춘 채점을 이어서 한다', async () => {
  await openWith(begun()); await paper(); await click(button('2번 시작 전', dialog())); await click(button('2번 Python으로 풀기', dialog())); await until(() => !dialog() && editor.activeFile.name === 'CS-103_exam1.py');
  await act(async () => editor.onChangeContent(editor.activeFile.id, 'print("답")')); await act(async () => { await new Promise(resolve => setTimeout(resolve, 900)); }); await close();
  const real = Date.now; vi.spyOn(Date, 'now').mockImplementation(() => real() + 3 * 60 * minute);
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockRejectedValue(new Error('엔진 없음'));
  await mount(); await until(() => dialog()?.querySelector('[role=alert]')); expect(dialog().textContent).toContain('시간이 끝났습니다'); expect(dialog().textContent).toContain('제출한 코드는 그대로 있습니다');
  expect(saved().current).toMatchObject({ handed: { timeUp: true, codes: { 'CS-103': 'print("답")' } }, graded: [{ id: 'CS-101', empty: true }] });
  run.mockImplementation(async ({ stdin }) => ran(second.samples.find(sample => sample.input === stdin)?.output ?? '')); await click(button('이어서 채점하기', dialog())); await until(() => dialog().textContent!.includes('문제별 결과'));
  expect(saved().results[0].items.map(item => item.id)).toEqual(['CS-101', 'CS-103']);
}, 15000);
