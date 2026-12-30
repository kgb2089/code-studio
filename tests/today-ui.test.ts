// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openField, openFromHub } from './hub-tools';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { localDay, shiftDay } from '../src/learning/daily';
import { grammarLoaders } from '../src/learning/grammar/topics';
import { recordAnswer, emptyGrammar } from '../src/learning/grammar/records';
import { sampleCases } from '../src/learning/problemSolve';
import { hiddenTests } from '../src/learning/hiddenCases';
import { modelAnswerName } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import type { Notebook } from '../src/learning/review';
import { reviewName } from '../src/learning/todayFiles';
import type { TodayBook } from '../src/learning/today';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, FileNode, WorkspaceSession } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent: (id: string, code: string) => void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
const day = localDay(), ago = (days: number) => new Date(shiftDay(day, -days) + 'T12:00:00').getTime();
let root: Root, host: HTMLElement;
const box = () => host.querySelector<HTMLElement>('[data-guide-zone="today"]')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const like = (pattern: RegExp, scope: ParentNode = box()) => [...scope.querySelectorAll('button')].find(el => pattern.test(el.textContent ?? ''))!;
const click = (el: HTMLElement) => act(async () => el.click());
const input = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => { Object.getOwnPropertyDescriptor(el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + document.body.textContent!.slice(-500)); };
const session = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); await (await db.getDB()).get('meta', 'session'); }); return (await db.loadWorkspaceState()).session; };
const ok = (stdout: string): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 });
const missed = (id: string, days = 2) => recordAnswer(emptyGrammar, id, false, ago(days));

async function mount(extra: Partial<WorkspaceSession> = {}) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...extra });
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await session();
  await click(button('학습 모드'));
}
const open = async () => { await openFromHub(host, 'today'); await until(box); };
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); vi.stubGlobal('innerWidth', 1200); localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('틀린 적이 없으면 안내하고, 열기만 해서는 저장 자료가 달라지지 않는다', async () => {
  await mount(); const before = await session(); expect(host.querySelector('[data-help="learn-hub"]')!.textContent).toBe('배우기문제 풀기기록'); await open();
  expect(box().textContent).toContain('오늘 복습할 문제가 없습니다.'); expect(button('10문제', box()).getAttribute('aria-pressed')).toBe('false'); expect(await session()).toEqual(before); expect(before.review).toBeUndefined();
  await click(button('10문제', box())); expect((await session()).review).toEqual({ version: 1, size: 10, cards: {} });
});

it('문법과 SQL의 틀린 문제를 모아 풀고 다음에 나올 날을 적는다', async () => {
  await mount({ grammar: missed('PY-0101'), sql: missed('SQL-0101') }); expect(button('기록, 오늘의 복습 2문제 남음')).toBeTruthy(); await open();
  expect(box().textContent).toContain('오늘 2문제 가운데 0문제를 풀었습니다.'); expect([...box().querySelectorAll('.today-line small')].map(el => el.textContent)).toEqual(['Python 문법 · PY-0101 · 1번 틀림', 'SQL · SQL-0101 · 1번 틀림']);
  const { default: content } = await grammarLoaders['PY-01'](), first = content.questions[0] as { output: string };
  await click(button('복습 시작', box())); await until(() => box().querySelector('textarea')); await input(box().querySelector('textarea')!, first.output); await click(button('확인하기', box()));
  expect(box().querySelector('[data-guide="today-next"]')!.textContent).toContain('맞혔습니다.'); const { grammar, review } = await session();
  expect(grammar!.answers['PY-0101']).toMatchObject({ tries: 2, last: 'right' }); expect(review!.cards['grammar:PY-0101']).toMatchObject({ step: 1, due: shiftDay(day, 3), wrong: 1 }); expect(review!.today).toEqual({ day, keys: ['grammar:PY-0101', 'sql:SQL-0101'], done: ['grammar:PY-0101'] });
  await click(like(/^다음 문제/)); expect(box().querySelector('h2')!.textContent).not.toBe(''); expect(box().querySelector('header span')!.textContent).toBe('2 / 2');
  await click(button('그만 묻기', box())); await click(button('복습에서 빼기', box())); expect((await session()).review!.today!.keys).toEqual(['grammar:PY-0101']); expect(box().textContent).toContain('오늘 몫 1문제를 모두 풀었습니다.'); expect((await session()).sql!.answers['SQL-0101'].last).toBe('wrong');
});

it('다른 화면에서 틀리면 다음 날부터 나온다', async () => {
  await mount(); await openField(host, '문법'); await grammarLoaders['PY-01'](); await click(like(/^1.*변수와 자료형/, host) ?? like(/변수와 자료형/, host)); await until(() => like(/^문제 \d/, host)); await click(like(/^문제 \d/, host)); await click(host.querySelector<HTMLElement>('[data-help="grammar-row"] button')!);
  await input(host.querySelector('article textarea')!, '틀린 답'); await click(button('확인하기')); expect((await session()).review!.cards['grammar:PY-0101']).toMatchObject({ step: 0, due: shiftDay(day, 1), wrong: 1 });
  await open(); expect(box().textContent).toContain('오늘 복습할 문제가 없습니다.'); expect(box().querySelector('.today-days')!.textContent).toBe('내일1문제');
});

it('예측 실습은 오답 노트의 문제를 그대로 다시 낸다', async () => {
  const notebook: Notebook = { version: 1, entries: [{ problem: { kind: 'factorial', lang: 'python', n: 2 }, answers: ['2', '9', '1', '1'], missed: [false, true, false, false], count: 1, wrongAt: ago(3) }] };
  await mount({ notebook }); await open(); await click(button('복습 시작', box())); expect(box().querySelector('h2')!.textContent).toContain('팩토리얼(2)'); expect(box().querySelectorAll('.today-ask input').length).toBeGreaterThan(3);
});

it('코드 문제는 전에 쓴 풀이를 두고 새 파일에 풀며, 숨겨진 테스트까지 채점하면 적는다', async () => {
  const problem = problemBank[0], review: TodayBook = { version: 1, size: 5, cards: { ['bank:' + problem.id]: { step: 0, due: shiftDay(day, -1), wrong: 1, at: ago(4) } } };
  await mount({ review }); await open(); await click(button('복습 시작', box())); expect(box().querySelector('h2')!.textContent).toBe(problem.title); await click(button('Python 새로 쓰기', box()));
  await until(() => !box()); expect(editor.activeFile.name).toBe(reviewName(problem.id, day) + '.py'); expect(button('복습으로 돌아가기')).toBeTruthy();
  const list = [...sampleCases(problem), ...hiddenTests(problem).map(test => test.make())]; vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => ok(list.find(test => test.input === stdin)?.expectedOutput ?? ''));
  await act(async () => editor.onChangeContent(editor.activeFile.id, 'print("풀이")')); await click(button('예시 채점')); await until(() => !button('채점 중...')); expect((await session()).review).toEqual(review);
  await click(button('숨겨진 테스트까지 채점')); await until(() => /모두 통과/.test(host.textContent!)); expect((await session()).review!.cards['bank:' + problem.id]).toMatchObject({ step: 1, due: shiftDay(day, 14) });
  await click(button('복습으로 돌아가기')); await until(box); expect(box().textContent).toContain('맞혔습니다.');
});

it('예시 풀이를 채점하거나 컴파일하지 못한 것은 복습에 적지 않는다', async () => {
  const problem = problemBank[0], names = [modelAnswerName(problem.id, 'python'), problem.id + '.py'], data = createInitialData(), base = data.files.find(file => file.type === 'file')!;
  const files = names.map((name, i) => ({ ...base, id: 'file-try-' + i, name, content: 'print(1)' }));
  await db.replaceWorkspaceInDB(data.projects, [...data.files, ...files], DEFAULT_SETTINGS, { ...data.session, activeFileId: files[0].id, openFileIds: files.map(file => file.id) });
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await click(button('테스트 케이스'));
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(ok('틀림')), grade = async () => { await click(button('숨겨진 테스트까지 채점')); await until(() => !/채점 중/.test(host.textContent!)); };
  await grade(); expect(run).toHaveBeenCalled(); expect((await session()).review).toBeUndefined();
  await click([...host.querySelectorAll<HTMLElement>('span')].find(el => el.textContent === names[1])!); expect(editor.activeFile.name).toBe(names[1]);
  run.mockResolvedValue({ ...ok(''), ok: false, terminatedReason: 'compile_error', exitCode: 1 }); await grade(); expect((await session()).review).toBeUndefined();
  run.mockResolvedValue(ok('틀림')); await grade(); expect((await session()).review!.cards['bank:' + problem.id]).toMatchObject({ step: 0, due: shiftDay(day, 3), wrong: 1 });
});
