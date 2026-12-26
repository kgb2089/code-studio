// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { problemBank } from '../src/learning/problemBank';
import { modelAnswer } from '../src/learning/modelAnswers';
import { smallInput } from '../src/learning/problemInputs';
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
  if (!button('문제은행')) await click(button('학습 모드'));
  await click(button('문제은행'));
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

const hints = (scope: ParentNode = samples()) => scope.querySelector<HTMLElement>('.problem-hints')!;
const panel = () => samples().querySelector<HTMLElement>('[aria-label="예시 풀이와 결과 비교"]')!;
const answerCode = (scope?: ParentNode) => hints(scope).querySelector('pre');
const field = () => panel().querySelector('textarea')!;
const press = (text: string) => click(button(text, panel()));
const write = (value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field(), value);
  field().dispatchEvent(new Event('input', { bubbles: true }));
});
async function unlock(scope?: ParentNode) {
  for (const label of ['힌트 1 열기', '힌트 2 열기', '힌트 3 열기', '해설 열기']) await click(button(label, hints(scope)));
}
/** 내 코드와 예시 풀이의 실행을 구분해 답한다. */
const running = (id: string, lang: Language, mine: (input: string) => ExecutionResult, model?: (input: string) => ExecutionResult) =>
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ code, stdin }) =>
    code === modelAnswer(problem(id), lang) ? (model ?? (input => result(key(id).get(input) ?? '정답')))(stdin) : mine(stdin));
const failure = (reason: ExecutionResult['terminatedReason'], stderr: string) =>
  result('', { ok: false, exitCode: 1, stderr, terminatedReason: reason });

it('비교는 해설까지 연 뒤, 예시 풀이 코드는 한 번 더 눌러야 나온다', async () => {
  await solve('CS-208', 'python');
  const code = modelAnswer(problem('CS-208'), 'python');
  expect(panel()).toBeNull();
  await unlock();
  expect(panel()).toBeTruthy();
  expect(answerCode()).toBeNull();
  await click(button('예시 풀이 열기', hints()));
  expect(answerCode()!.textContent).toBe(code);
  await click(button('문제 보기'));
  expect(answerCode(board())!.textContent).toBe(code);
  await click(button('C17', board()));
  expect(answerCode(board())!.textContent).toBe(modelAnswer(problem('CS-208'), 'c'));
  await click(button('모두 가리기', hints(board())));
  await click(button('문제은행 닫기'));
  expect(panel()).toBeNull();
  expect(answerCode()).toBeNull();
});
it('내 코드는 프로젝트와 함께, 예시 풀이는 혼자 같은 입력으로 실행한다', async () => {
  await solve('CS-208', 'python');
  await type('내 코드');
  await unlock();
  const run = running('CS-208', 'python', () => result('16 \n'));
  await press('결과 비교');
  const [mineCall, modelCall] = run.mock.calls.map(([p]) => p);
  expect([mineCall.stdin, modelCall.stdin]).toEqual(Array(2).fill(problem('CS-208').samples[0].input));
  expect(mineCall.code).toBe('내 코드');
  expect(Object.keys(mineCall.files).length).toBeGreaterThan(1);
  expect(modelCall.files).toEqual({ 'CS-208.py': modelCall.code });
  expect(panel().textContent).toContain('이 입력에서는 두 결과가 같습니다.');
  expect(button('내 테스트 케이스에 추가', panel())).toBeUndefined();
  expect(editor.activeFile.content).toBe('내 코드');
});
it('달라진 위치를 알려 주고 누를 때만 내 테스트 케이스 끝에 한 번 추가한다', async () => {
  await solve('CS-203', 'python');
  await unlock();
  running('CS-203', 'python', () => result('2 9'), () => result('2 7'));
  await write('6\n5 7 9 0 0 2  \n');
  await press('결과 비교');
  expect(panel().textContent).toContain('1번째 줄의 2번째 값에서 처음 달라집니다.');
  const outputs = [...panel().querySelectorAll('pre')].map(p => p.textContent);
  expect(outputs).toEqual(['6\n5 7 9 0 0 2', '2 [9]', '2 [7]']);
  await settle();
  expect(read().session.testCases).toEqual(mine);
  await press('내 테스트 케이스에 추가');
  await press('내 테스트 케이스에 추가');
  await settle();
  const saved = read().session.testCases!;
  expect(saved).toHaveLength(3);
  expect(saved.slice(0, 2)).toEqual(mine);
  expect(saved[2]).toMatchObject({ name: 'CS-203 비교', input: '6\n5 7 9 0 0 2', expectedOutput: '2 7' });
  expect(host.textContent).toContain('이미 있습니다.');
  const raw = backup.serializeBackup(read().projects, read().files, read() as never);
  expect(backup.parseWorkspace(raw).extras!.session.testCases).toEqual(saved);
});
it('지문에 맞지 않는 입력은 실행하지 않고 고치면 안내를 지운다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  const run = running('CS-208', 'python', () => result('0'));
  await write('3\n1 2');
  await press('결과 비교');
  expect(run).not.toHaveBeenCalled();
  expect(panel().querySelector('[role=alert]')!.textContent).toContain('지문과 다릅니다.');
  await write('2\n1 2');
  expect(panel().querySelector('[role=alert]')).toBeNull();
  await press('결과 비교');
  expect(run).toHaveBeenCalledTimes(2);
});
it('달라지는 작은 입력을 찾으면 멈추고 입력칸에 넣는다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  const target = smallInput(problem('CS-208'), 4);
  const run = running('CS-208', 'python', input => result(input === target ? '틀림' : '정답'), () => result('정답'));
  await press('달라지는 입력 찾기');
  expect(field().value).toBe(target);
  expect(panel().textContent).toContain('처음 달라집니다.');
  expect(run.mock.calls.at(-1)![0].stdin).toBe(target);
  expect(run.mock.calls.length).toBeLessThanOrEqual(8);
});
it('찾지 못하면 다음에는 새 입력을 쓰고 코드를 고치면 처음부터 다시 본다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  const run = running('CS-208', 'python', () => result('같음'), () => result('같음'));
  await press('달라지는 입력 찾기');
  expect(panel().textContent).toContain('작은 입력 30개에서 두 결과가 같았습니다.');
  const first = run.mock.calls.map(([p]) => p.stdin);
  expect(new Set(first).size).toBe(first.length / 2);
  run.mockClear();
  await press('달라지는 입력 찾기');
  expect(panel().textContent).toContain('작은 입력 60개에서');
  expect(run.mock.calls[0][0].stdin).toBe(smallInput(problem('CS-208'), 31));
  run.mockClear();
  await type('고친 코드');
  await press('달라지는 입력 찾기');
  expect(run.mock.calls[0][0].stdin).toBe(smallInput(problem('CS-208'), 1));
});
it('내 코드의 실행 오류는 해설과 함께 보여 주고 컴파일 오류면 예시 풀이를 실행하지 않는다', async () => {
  await solve('CS-208', 'c');
  await unlock();
  const run = running('CS-208', 'c', () => failure('compile_error', 'CS-208.c:3:1: error'));
  await press('달라지는 입력 찾기');
  expect(run).toHaveBeenCalledTimes(1);
  expect(panel().textContent).toContain('내 코드가 끝까지 실행되지 않았습니다.');
  expect(panel().textContent).toContain('오류 해설');
  expect(button('내 테스트 케이스에 추가', panel())).toBeUndefined();
  run.mockRestore();
  running('CS-208', 'c', () => failure('timeout', '실행 시간 제한'), () => result('16'));
  await press('결과 비교');
  expect(panel().textContent).toContain('제한 시간 안에');
  expect(button('내 테스트 케이스에 추가', panel())).toBeTruthy();
});
it('예시 풀이를 실행하지 못하면 내 코드가 틀렸다고 하지 않는다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  running('CS-208', 'python', () => result('16'), () => failure('timeout', '실행 시간 제한'));
  await press('결과 비교');
  expect(panel().textContent).toContain('예시 풀이를 끝까지 실행하지 못해');
  expect(panel().textContent).not.toContain('달라집니다');
});
it('찾는 도중 중단하면 남은 입력을 실행하지 않는다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  const finish: ((value: ExecutionResult) => void)[] = [];
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(() => new Promise(resolve => { finish.push(resolve); }));
  await press('달라지는 입력 찾기');
  expect(panel().textContent).toContain('30개 가운데 0개를');
  expect(button('예시 채점').disabled).toBe(true);
  await act(async () => finish[0](result('1')));
  await act(async () => finish[1](result('1')));
  expect(panel().textContent).toContain('30개 가운데 1개를');
  await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })); });
  await act(async () => finish[2](result('2')));
  expect(run).toHaveBeenCalledTimes(3);
  expect(panel().querySelector('[role=status]')!.textContent).toBe('');
  expect(button('결과 비교', panel()).disabled).toBe(false);
});
it('코드를 고치면 이전 결과임을 알리고 다른 풀이에는 결과를 옮기지 않는다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  running('CS-208', 'python', () => result('1'), () => result('2'));
  await press('결과 비교');
  await type('고친 코드');
  expect(panel().textContent).toContain('코드를 고치기 전의 결과입니다.');
  await click(button('C17 풀이 열기'));
  await settle();
  expect(panel().textContent).not.toContain('처음 달라집니다');
});
it('예시 풀이를 별도 파일로 열어도 내 풀이와 입력, 테스트를 유지하고 다시 열 때 덮어쓰지 않는다', async () => {
  await solve('CS-105', 'python');
  await type('내 풀이');
  await unlock();
  await click(button('예시 풀이 열기', hints()));
  await click(button('예시 풀이를 별도 파일로 열기', hints()));
  await settle();
  expect(editor.activeFile).toMatchObject({ name: 'CS-105_예시풀이.py', content: modelAnswer(problem('CS-105'), 'python') });
  expect(read().files.find(f => f.name === 'CS-105.py')?.content).toBe('내 풀이');
  expect(read().session).toMatchObject({ testCases: mine, stdin: '직접 적은 입력' });
  await type('바꿔 본 예시');
  await click(button('문제 보기'));
  await click(button('예시 풀이를 별도 파일로 열기', board()));
  await settle();
  expect(board()).toBeNull();
  expect(editor.activeFile.content).toBe('바꿔 본 예시');
  expect(read().files.filter(f => f.name === 'CS-105_예시풀이.py')).toHaveLength(1);
  await solve('CS-105', 'python');
  expect(editor.activeFile.content).toBe('내 풀이');
});
it('표준 입력을 가져와 비교하고 찾은 입력은 확인을 거쳐 표준 입력에 넣는다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  running('CS-208', 'python', () => result('1'), () => result('2'));
  await press('표준 입력 가져오기');
  expect(field().value).toBe('직접 적은 입력');
  await press('예시 2');
  await press('결과 비교');
  await press('이 입력으로 실행 준비');
  expect(host.textContent).toContain('표준 입력을 바꿀까요?');
  await click(button('취소'));
  expect(read().session.stdin).toBe('직접 적은 입력');
});
it('비교와 찾기는 학습 기록과 저장한 작업을 바꾸지 않고 재시작하면 닫힌다', async () => {
  await solve('CS-208', 'python');
  await unlock();
  await click(button('예시 풀이 열기', hints()));
  await settle();
  const before = read();
  running('CS-208', 'python', () => result('1'), () => result('2'));
  await press('달라지는 입력 찾기');
  await settle();
  expect(keep(read().session)).toEqual(keep(before.session));
  expect(read().files).toEqual(before.files);
  await reopen();
  await solve('CS-208', 'python');
  expect(panel()).toBeNull();
  expect(answerCode()).toBeNull();
});
