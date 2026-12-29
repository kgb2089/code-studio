// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { localDay, shiftDay } from '../src/learning/daily';
import { startExam } from '../src/learning/exam/records';
import { readingQuestions } from '../src/learning/reading/draw';
import { startReading } from '../src/learning/reading/records';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, WorkspaceSession } from '../src/types/ide';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement;
const minute = 60000, box = () => host.querySelector<HTMLElement>('[data-guide-zone="reading"]')!, bar = () => host.querySelector<HTMLElement>('section[aria-label="코드 읽기 시험 진행"]');
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-500)); };
const input = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => { Object.getOwnPropertyDescriptor(el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const choose = (label: string, value: string) => act(async () => { const el = box().querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('change', { bubbles: true })); });
const saved = () => db.loadWorkspaceSnapshotSync()!.session!;
const ran = (stdout: string): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 });
async function mount(extra: Partial<WorkspaceSession> = {}, keep = false) {
  if (!keep) { const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...extra }); }
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const jump = (value: string) => act(async () => { const el = host.querySelector<HTMLSelectElement>('[data-help="learn-jump"]')!; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('change', { bubbles: true })); });
const begun = (ids: string[], ago = 0) => ({ readings: startReading(undefined, ids, 10, Date.now() - ago) });
const paper = async () => { await click(button('시험지', bar()!)); await until(() => box()?.querySelector('article')); };
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('모의시험에서 코드 읽기로 바꾸어 유형과 문제 수를 정하고 시작한다', async () => {
  await mount(); await click(button('학습 모드')); await jump('exam'); await until(() => host.querySelector('[data-guide-zone="exam"]')); await click(button('코드 읽기')); await until(box); expect(host.querySelector('[data-guide-zone="exam"]')).toBeNull(); expect(bar()).toBeNull();
  await click(button('출력 맞히기', box())); await click(button('빈칸 채우기', box())); await click(button('두 언어 섞기', box())); await choose('문제 수', '5'); await choose('시험 시간', '15'); await click(button('5문제 15분 시험 시작', box()));
  await until(() => box().querySelector('article')); const sheet = saved().readings!.current!; expect(sheet).toMatchObject({ no: 1, minutes: 15, answers: {} }); expect((await readingQuestions(sheet.questions)).every(question => question.form === 'bug')).toBe(true); expect(new Set(sheet.questions.map(id => id[0])).size).toBe(2);
});
it('범위에 문제가 모자라면 몇 문제인지 알리고 시작하지 않는다', async () => {
  await mount(); await click(button('학습 모드')); await jump('exam'); await until(() => button('코드 읽기')); await click(button('코드 읽기')); await until(box); await click(button('직접 고르기', box())); await click(box().querySelector<HTMLElement>('.exam-topics input')!); await click(button('20문제 25분 시험 시작', box()));
  await until(() => box().querySelector('[role=alert]')); expect(box().querySelector('[role=alert]')!.textContent).toContain('고른 범위에는 7문제가 있습니다.'); expect(saved().readings).toBeUndefined();
});
it('답을 적는 대로 저장하고 앱을 다시 열어도 이어지며, 문법 화면에서는 같은 문제를 볼 수 없다', async () => {
  await mount(begun(['PY-0101', 'PY-0102'])); await paper(); expect(box().querySelector('[data-help="grammar-check"]')).toBeNull(); expect(box().querySelector('textarea')!.rows).toBe(4);
  await input(box().querySelector('textarea')!, '5 3'); expect(saved().readings!.current!.answers).toEqual({ 'PY-0101': ['5 3'] }); expect(button('1번 · 답함', box())).toBeTruthy(); expect(box().textContent).toContain('안 적은 문제 1개');
  await act(async () => root.unmount()); await mount({}, true); await paper(); expect(button('2번 · 안 적음', box()).getAttribute('aria-pressed')).toBe('true'); await click(button('이전 문제', box())); expect(box().querySelector('textarea')!.value).toBe('5 3');
  await click(button('멈춤', box())); expect(box().querySelector('article')).toBeNull(); expect(box().textContent).toContain('멈춘 동안에는'); await click(button('코드 읽기 시험 닫기')); expect(bar()!.textContent).toContain('멈춤');
  await click(button('학습 모드')); await click(button('문법')); await click([...host.querySelectorAll<HTMLElement>('[data-help="grammar-list"] button')][0]); await until(() => host.querySelector('[data-help="grammar-view"]')); await click(host.querySelectorAll<HTMLElement>('[data-help="grammar-view"] button')[1]); await click(host.querySelector<HTMLElement>('[data-help="grammar-row"] button')!); expect(host.textContent).toContain('코드 읽기 시험에 나온 문제입니다.'); expect(host.querySelector('[data-help="grammar-ask"]')).toBeNull();
});
it('제출하면 채점해 답과 해설을 보여 주고, 문법 기록과 복습에 남긴다', async () => {
  const [one] = await readingQuestions(['PY-0101']); if (one.form !== 'output') throw new Error();
  await mount(begun(['PY-0101', 'PY-0102', 'PY-0103'])); await paper(); await input(box().querySelector('textarea')!, one.output); await click(button('다음 문제', box())); await input(box().querySelector('textarea')!, '틀린 답');
  await click(button('제출하고 채점', box())); expect(box().querySelector('[role=alertdialog]')!.textContent).toContain('답을 적지 않은 문제가 1개 있습니다.'); await click(button('제출하기', box())); await until(() => box().querySelector('[data-guide="rd-score"]'));
  const { readings, grammar, review } = saved(); expect(readings!.results[0].items.map(item => item.right)).toEqual([true, false, false]); expect(readings!.current).toBeUndefined(); expect(bar()).toBeNull();
  expect(grammar!.answers).toMatchObject({ 'PY-0101': { last: 'right', tries: 1 }, 'PY-0102': { last: 'wrong', wrong: 1 } }); expect(grammar!.answers['PY-0103']).toBeUndefined(); expect(Object.entries(review!.cards).map(([key, card]) => [key, card.due])).toEqual([['grammar:PY-0102', shiftDay(localDay(), 1)]]);
  expect(box().querySelector('[data-guide="rd-score"]')!.textContent).toContain('1/3'); await click(button('2번 답과 해설 보기', box())); expect(box().querySelector('textarea')!.value).toBe('틀린 답'); expect(box().querySelector('textarea')!.disabled).toBe(true); expect(box().querySelector('[aria-label="해설"]')).toBeTruthy(); expect(button('다시 풀기', box())).toBeUndefined();
  await click(button('시험 결과', box())); await click(button('시험 목록', box())); expect(box().querySelector('[data-guide="rd-past"]')!.textContent).toContain('1/3문제'); expect(button('약한 주제', box())).toBeTruthy();
});
it('시간이 끝나면 저절로 거두어 채점한다', async () => { await mount(begun(['PY-0101'], 11 * minute)); await until(() => box()?.querySelector('[data-guide="rd-score"]')); expect(saved().readings!.results[0]).toMatchObject({ timeUp: true, usedMs: 10 * minute, items: [{ right: false }] }); expect(host.textContent).toContain('시간이 끝나 제출'); });
it('실행하지 못한 빈칸은 답을 지킨 채 기다렸다가 이어서 채점한다', async () => {
  const pool = await readingQuestions(Array.from({ length: 10 }, (_, i) => `PY-01${String(i + 1).padStart(2, '0')}`).filter(id => id !== 'PY-0108' && id !== 'PY-0109' && id !== 'PY-0110')), blank = pool.find(question => question.form === 'blank' && question.answers.length === 1)!; if (blank.form !== 'blank') throw new Error();
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockRejectedValue(new Error('엔진 없음')); await mount(begun([blank.id])); await paper(); await input(box().querySelector('pre input')!, 'other'); await click(button('제출하고 채점', box())); await click(button('제출하기', box())); await until(() => button('이어서 채점하기', box())); expect(saved().readings!.current).toMatchObject({ answers: { [blank.id]: ['other'] }, graded: [] });
  const outputs = [blank.output, ...blank.variants.map(each => each.output)]; run.mockReset(); outputs.forEach(output => run.mockResolvedValueOnce(ran(output))); await click(button('이어서 채점하기', box())); await until(() => box().querySelector('[data-guide="rd-score"]')); expect(saved().readings!.results[0].items[0]).toMatchObject({ right: true, answers: ['other'] });
});
it('코드 쓰기 시험을 치르는 중이면 그 시험지로 간다', async () => { await mount({ exams: startExam(undefined, ['CS-101'], 40, 'python') }); await click(button('학습 모드')); await jump('exam'); await until(() => host.querySelector('[data-guide-zone="exam"]')); expect(button('코드 읽기')).toBeUndefined(); expect(bar()).toBeNull(); });
