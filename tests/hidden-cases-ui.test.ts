// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { problemBank } from '../src/learning/problemBank';
import { hiddenTests } from '../src/learning/hiddenCases';
import type { ExecutionResult, FileNode, Language, WorkspaceSession } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void; onRunShortcut(): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));

let root: Root;
let host: HTMLElement;
const problem = (id: string) => problemBank.find(p => p.id === id)!;
const mine = [
  { id: 'mine-1', name: '내 경계값', input: '1\n5', expectedOutput: '0' },
  { id: 'mine-2', name: '생략', input: '', expectedOutput: '', skipOutputCheck: true },
];
const all = (text: string, scope: ParentNode = host) =>
  [...scope.querySelectorAll('button')].filter(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text);
const button = (text: string, scope?: ParentNode) => all(text, scope)[0];
const click = (el: HTMLElement) => act(async () => el.click());
const read = () => db.loadWorkspaceSnapshotSync()!;
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const board = () => host.querySelector<HTMLDialogElement>('dialog.problem-bank')!;
const samples = () => host.querySelector<HTMLElement>('section[aria-label$="예시 채점"]')!;
const keep = ({ stdin, testCases, learningProgress, dailyLog, notebook }: WorkspaceSession) =>
  ({ stdin, testCases, learningProgress, dailyLog, notebook });

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
}
async function reopen() {
  await act(async () => root.unmount());
  await mount();
}
async function openProblem(id: string) {
  await openFromHub(host, 'bank');
  await click([...board().querySelectorAll<HTMLButtonElement>('.bank-row')].find(row => row.textContent!.includes(id))!);
}
/** 새로 시작하거나 이어서 푸는 버튼은 하나뿐이다. */
const startButton = () => board().querySelector<HTMLButtonElement>('.bank-solve .study-action.w-full')!;
async function solve(id: string, lang: Language) {
  await openProblem(id);
  await click(button(lang === 'python' ? 'Python' : 'C17', board()));
  await click(startButton());
  await settle();
}
const result = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({
  language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...extra,
});
/** 예시와 숨겨진 테스트의 입력별 정답 */
const key = (id: string) => new Map([...problem(id).samples.map(s => [s.input, s.output] as const),
  ...hiddenTests(problem(id)).map(t => t.make()).map(tc => [tc.input, tc.expectedOutput] as const)]);
const answer = (id: string) => vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) =>
  result((key(id).get(stdin) ?? '?') + '\n'));
const type = (text: string) => act(async () => editor.onChangeContent(editor.activeFile.id, text));

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  const data = createInitialData();
  data.files[0].content = '편집 중인 코드';
  Object.assign(data.session, { stdin: '직접 적은 입력', testCases: mine });
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
  host = document.createElement('div');
  document.body.appendChild(host);
  await mount();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const hidden = () => samples().querySelector<HTMLElement>('[aria-label="숨겨진 테스트"]')!;
const gradeAll = () => click(button('숨겨진 테스트까지 채점'));
const stop = () => act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })); });
const failure = (reason: ExecutionResult['terminatedReason'], stderr = '') =>
  result('', { ok: false, exitCode: reason === 'timeout' ? null : 1, stderr, terminatedReason: reason });

it('채점 전에는 개수만 알려 주고 조건은 보여 주지 않는다', async () => {
  await openProblem('CS-101');
  expect(board().querySelector('.bank-solve')!.textContent).toContain('예시 2개와 숨겨진 테스트 5개로');
  await click(startButton());
  await settle();
  expect(hidden().textContent).toContain('숨겨진 테스트 5개');
  for (const test of hiddenTests(problem('CS-101'))) expect(host.textContent).not.toContain(test.label);
});
it('예시 다음에 숨겨진 테스트를 순서대로 실행하고 기존 기록과 테스트를 바꾸지 않는다', async () => {
  await solve('CS-101', 'python');
  await settle();
  const before = keep(read().session);
  const run = answer('CS-101');
  await gradeAll();
  expect(run.mock.calls.map(([p]) => p.stdin)).toEqual([...key('CS-101').keys()]);
  expect(new Set(run.mock.calls.map(([p]) => p.code)).size).toBe(1);
  expect(hidden().textContent).toContain('5/5 통과');
  expect(samples().textContent).toContain('예시와 숨겨진 테스트를 모두 통과했습니다.');
  expect(host.textContent).toContain('CS-101 · 채점 결과 · 통과 7건 · 실패 0건');
  await settle();
  expect(keep(read().session)).toEqual(before);
  expect(before.testCases).toEqual(mine);
});
it('틀린 조건만 알려 주고 입력, 기대 출력과 실제 출력은 화면에 넣지 않는다', async () => {
  await solve('CS-103', 'python');
  const [first] = hiddenTests(problem('CS-103'));
  const { input, expectedOutput } = first.make();
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) =>
    result(stdin === input ? '06 543 21' : key('CS-103').get(stdin)!));
  await gradeAll();
  const [row] = hidden().querySelectorAll('li');
  expect(row.textContent).toBe(first.label + '출력이 다름');
  expect(hidden().textContent).toContain('3/4 통과');
  expect(samples().textContent).toContain('숨겨진 테스트에서 놓친 조건을 확인하세요.');
  expect(host.innerHTML).not.toContain('06 543 21');
  expect(host.innerHTML).not.toContain(expectedOutput);
  expect(host.innerHTML).not.toContain(input.split('\n')[1]);
});
it('실행 오류는 해설을 보여 주고 입력이 보일 수 있는 원문은 접어 둔다', async () => {
  await solve('CS-104', 'python');
  const { input } = hiddenTests(problem('CS-104'))[0].make();
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => stdin === input
    ? failure('runtime_error', 'IndexError: list index out of range') : result(key('CS-104').get(stdin)!));
  await gradeAll();
  const [row] = hidden().querySelectorAll('li');
  expect(row.textContent).toContain('실행 오류');
  expect(row.textContent).toContain('오류 해설');
  const original = [...row.querySelectorAll('details')].at(-1)!;
  expect(original.open).toBe(false);
  expect(original.querySelector('summary')!.textContent).toContain('입력 일부가 보일 수 있습니다');
  expect(original.querySelector('pre')!.textContent).toContain('IndexError');
  expect(hidden().textContent).toContain('5/6 통과');
});
it('시간을 넘기면 남은 사례를 기다리지 않고 실행하지 않은 조건을 구분한다', async () => {
  await solve('CS-108', 'python');
  const inputs = [...key('CS-108').keys()];
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) =>
    stdin === inputs[4] ? failure('timeout', '실행 시간 제한') : result(key('CS-108').get(stdin)!));
  await gradeAll();
  expect(run).toHaveBeenCalledTimes(5);
  const rows = [...hidden().querySelectorAll('ul > li')].map(li => li.textContent!);
  expect(rows[2]).toContain('제한 시간 안에');
  expect(rows.slice(3).every(text => text.includes('실행하지 않음'))).toBe(true);
  expect(host.textContent).toContain('미실행 2건');
  // 예시 채점은 이전처럼 시간 초과 뒤에도 다음 예시를 확인한다.
  run.mockClear();
  run.mockResolvedValue(failure('timeout'));
  await click(button('예시 채점'));
  expect(run).toHaveBeenCalledTimes(2);
});
it('컴파일 오류면 숨겨진 테스트를 실행하지 않는다', async () => {
  await solve('CS-101', 'c');
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(failure('compile_error', 'error'));
  await gradeAll();
  expect(run).toHaveBeenCalledTimes(1);
  expect(hidden().querySelectorAll('li')).toHaveLength(0);
  expect(host.textContent).toContain('미실행 6건');
});
it('코드를 고치면 숨겨진 판정도 감추고 되돌리면 다시 보여 준다', async () => {
  await solve('CS-101', 'python');
  await type('첫 코드');
  answer('CS-101');
  await gradeAll();
  await type('고친 코드');
  expect(hidden().textContent).toContain('숨겨진 테스트 5개');
  expect(samples().textContent).toContain('다시 채점하세요.');
  await type('첫 코드');
  expect(hidden().textContent).toContain('5/5 통과');
});
it('같은 코드로 예시만 다시 채점하면 숨겨진 판정을 남기고 고친 코드면 지운다', async () => {
  await solve('CS-101', 'python');
  answer('CS-101');
  await gradeAll();
  await click(button('예시 채점'));
  expect(hidden().textContent).toContain('5/5 통과');
  expect(samples().textContent!.match(/통과 · 3ms/g)).toHaveLength(7);
  await type('고친 코드');
  await click(button('예시 채점'));
  expect(hidden().textContent).toContain('숨겨진 테스트 5개');
  expect(samples().textContent).toContain('숨겨진 테스트까지 채점해 보세요.');
});
it('진행 상황을 알리고 중단하면 남은 숨겨진 테스트를 실행하지 않는다', async () => {
  await solve('CS-101', 'python');
  const finish: ((value: ExecutionResult) => void)[] = [];
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(() => new Promise(resolve => { finish.push(resolve); }));
  await gradeAll();
  expect(samples().textContent).toContain('채점 중 · 7개 가운데 0개 완료');
  expect(button('숨겨진 테스트까지 채점').disabled).toBe(true);
  await act(async () => finish[0](result('4')));
  expect(samples().textContent).toContain('7개 가운데 1개 완료');
  await stop();
  await act(async () => finish[1](result('0')));
  expect(run).toHaveBeenCalledTimes(2);
  expect(samples().textContent).not.toContain('채점 중 ·');
  expect(samples().textContent!.match(/통과 · 3ms/g)).toHaveLength(1);
  expect(button('숨겨진 테스트까지 채점').disabled).toBe(false);
});
it('다른 언어의 풀이에는 판정을 옮기지 않는다', async () => {
  await solve('CS-101', 'python');
  answer('CS-101');
  await gradeAll();
  await click(button('C17 풀이 열기'));
  await settle();
  expect(hidden().textContent).toContain('숨겨진 테스트 5개');
  await click(button('Python 풀이 열기'));
  expect(hidden().textContent).toContain('5/5 통과');
});
it.each(['v1', 'v2'] as const)('숨겨진 자료와 판정을 백업 %s에 넣지 않고 복원한 풀이를 다시 채점한다', async version => {
  await solve('CS-208', 'python');
  answer('CS-208');
  await gradeAll();
  await settle();
  const state = read();
  const raw = backup.serializeBackup(state.projects, state.files, version === 'v2' ? state as never : undefined);
  expect(JSON.parse(raw).format).toBe('code-studio-all-' + version);
  for (const test of hiddenTests(problem('CS-208'))) {
    expect(raw).not.toContain(test.id);
    expect(raw).not.toContain(test.label);
  }
  if (version === 'v2') expect(Object.keys(JSON.parse(raw).session).sort()).toEqual(['activeFileId', 'activeProjectId', 'dailyLog',
    'language', 'learningProgress', 'notebook', 'openFileIds', 'recentFileIds', 'stdin', 'testCases', 'week']);
  const parsed = backup.parseWorkspace(raw);
  localStorage.clear();
  await act(async () => root.unmount());
  await db.replaceWorkspaceInDB(parsed.projects, parsed.files, DEFAULT_SETTINGS, parsed.extras?.session ?? state.session);
  await mount();
  await solve('CS-208', 'python');
  expect(hidden().textContent).toContain('숨겨진 테스트 5개');
  await gradeAll();
  expect(hidden().textContent).toContain('5/5 통과');
  expect(read().session.testCases).toEqual(mine);
});
it('재시작하면 판정은 비우고 풀이 파일은 남긴다', async () => {
  await solve('CS-101', 'python');
  await type('print(4)');
  answer('CS-101');
  await gradeAll();
  await settle();
  await reopen();
  expect(editor.activeFile).toMatchObject({ name: 'CS-101.py', content: 'print(4)' });
  await solve('CS-101', 'python');
  expect(hidden().textContent).toContain('숨겨진 테스트 5개');
});
