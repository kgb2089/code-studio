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
import { guideOf } from '../src/learning/problemHints';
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
const opened = (scope?: ParentNode) => [...hints(scope).querySelectorAll('ol[aria-label="열어 본 힌트"] > li')].map(li => li.textContent!);
const explanation = (scope?: ParentNode) => hints(scope).querySelector<HTMLElement>('[aria-label="해설"]');
const press = (text: string, scope?: ParentNode) => click(button(text, hints(scope)));
/** 지정한 숨겨진 테스트만 틀리게 한다. */
const missing = (id: string, ...wrong: number[]) => {
  const inputs = wrong.map(i => hiddenTests(problem(id))[i].make().input);
  return vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) =>
    result(inputs.includes(stdin) ? '틀림' : key(id).get(stdin)!));
};
const gradeAll = () => click(button('숨겨진 테스트까지 채점'));

it('힌트를 한 단계씩 열고 세 개를 모두 연 뒤에 해설을 연다', async () => {
  await solve('CS-203', 'python');
  const guide = guideOf(problem('CS-203'));
  expect(opened()).toEqual([]);
  for (const hint of guide.hints) expect(host.textContent).not.toContain(hint);
  for (let i = 0; i < 3; i++) {
    expect(button('해설 열기', hints())).toBeUndefined();
    await press(`힌트 ${i + 1} 열기`);
    expect(opened()).toHaveLength(i + 1);
    expect(opened()[i]).toContain(guide.hints[i]);
    if (i < 2) expect(host.textContent).not.toContain(guide.hints[i + 1]);
  }
  expect(hints().textContent).toContain('힌트 3/3');
  expect(explanation()).toBeNull();
  await press('해설 열기');
  for (const text of [guide.method, guide.walk, guide.cost, guide.python]) expect(explanation()!.textContent).toContain(text);
  expect(explanation()!.textContent).not.toContain(guide.c);
  await press('모두 가리기');
  expect(opened()).toEqual([]);
  expect(explanation()).toBeNull();
  expect(button('힌트 1 열기', hints())).toBeTruthy();
});
it('문제 상세와 하단이 같은 단계를 보여 주고 언어에 맞는 주의점만 나온다', async () => {
  await openProblem('CS-105');
  const guide = guideOf(problem('CS-105'));
  await press('힌트 1 열기', board());
  await click(button('C17', board()));
  await click(startButton());
  await settle();
  expect(opened()).toHaveLength(1);
  await press('힌트 2 열기');
  await press('힌트 3 열기');
  await press('해설 열기');
  expect(explanation()!.textContent).toContain('C17에서 주의할 점');
  expect(explanation()!.textContent).toContain(guide.c);
  await click(button('문제 보기'));
  expect(opened(board())).toHaveLength(3);
  await click(button('Python', board()));
  expect(explanation(board())!.textContent).toContain(guide.python);
  await press('모두 가리기', board());
  await click(button('문제은행 닫기'));
  expect(opened()).toEqual([]);
});
it('다른 문제의 힌트는 열지 않는다', async () => {
  await solve('CS-101', 'python');
  await press('힌트 1 열기');
  await openProblem('CS-101');
  expect(opened(board())).toHaveLength(1);
  await click(button('다음 문제', board()));
  expect(opened(board())).toHaveLength(0);
  await click(button('이전 문제', board()));
  expect(opened(board())).toHaveLength(1);
});
it('마지막 채점에서 놓친 조건에만 도움말을 붙이고 입력과 정답은 넣지 않는다', async () => {
  await solve('CS-208', 'python');
  expect(hints().textContent).not.toContain('놓친 조건');
  missing('CS-208', 0, 3);
  await gradeAll();
  const tests = hiddenTests(problem('CS-208'));
  const rows = [...hints().querySelectorAll('details')];
  expect(rows.map(row => row.querySelector('summary')!.textContent)).toEqual([tests[0].label, tests[3].label]);
  expect(rows.every(row => !row.open)).toBe(true);
  expect(rows[0].textContent).toContain('홀수 자리와 짝수 자리 중 하나를 고르는 문제가 아닙니다.');
  expect(opened()).toEqual([]);
  for (const i of [0, 3]) expect(host.innerHTML).not.toContain(tests[i].make().input.split('\n')[1]);
});
it('도움말을 읽으며 코드를 고쳐도 남기고 다시 채점해 통과하면 지운다', async () => {
  await solve('CS-208', 'python');
  const run = missing('CS-208', 0);
  await gradeAll();
  await type('고치는 중');
  expect(hints().querySelectorAll('details')).toHaveLength(1);
  expect(samples().textContent).toContain('다시 채점하세요.');
  run.mockRestore();
  answer('CS-208');
  await gradeAll();
  expect(hints().querySelectorAll('details')).toHaveLength(0);
});
it('예시만 틀리면 숨겨진 조건의 도움말을 내지 않는다', async () => {
  await solve('CS-101', 'python');
  vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(result('틀림'));
  await click(button('예시 채점'));
  expect(hints().querySelectorAll('details')).toHaveLength(0);
});
it('모두 통과하면 힌트를 거치지 않고 해설을 볼 수 있다', async () => {
  await solve('CS-101', 'python');
  expect(button('해설 바로 보기', hints())).toBeUndefined();
  answer('CS-101');
  await click(button('예시 채점'));
  expect(button('해설 바로 보기', hints())).toBeUndefined();
  await gradeAll();
  await press('해설 바로 보기');
  expect(explanation()!.textContent).toContain(guideOf(problem('CS-101')).walk);
  expect(opened()).toHaveLength(3);
});
it('채점하는 동안에도 힌트를 열 수 있고 채점은 이어진다', async () => {
  await solve('CS-101', 'python');
  const finish: ((value: ExecutionResult) => void)[] = [];
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(() => new Promise(resolve => { finish.push(resolve); }));
  await click(button('예시 채점'));
  await press('힌트 1 열기');
  expect(opened()).toHaveLength(1);
  await act(async () => finish[0](result('4')));
  await act(async () => finish[1](result('0')));
  expect(samples().textContent).toContain('예시를 모두 통과했습니다.');
});
it('힌트 열람은 코드와 저장한 작업, 학습 기록, 백업에 남지 않고 재시작하면 닫힌다', async () => {
  await solve('CS-101', 'python');
  await type('작성 중');
  await settle();
  const before = read();
  await press('힌트 1 열기');
  await press('힌트 2 열기');
  await press('힌트 3 열기');
  await press('해설 열기');
  await settle();
  const after = read();
  expect(after.files).toEqual(before.files);
  expect(keep(after.session)).toEqual(keep(before.session));
  expect(after.session.testCases).toEqual(mine);
  const raw = backup.serializeBackup(after.projects, after.files, after as never);
  const guide = guideOf(problem('CS-101'));
  for (const text of [...guide.hints, guide.method, 'hint']) expect(raw).not.toContain(text);
  expect(Object.keys(JSON.parse(raw).session).sort()).toEqual(['activeFileId', 'activeProjectId', 'dailyLog', 'language',
    'learningProgress', 'notebook', 'openFileIds', 'recentFileIds', 'stdin', 'testCases']);
  await reopen();
  await solve('CS-101', 'python');
  expect(editor.activeFile.content).toBe('작성 중');
  expect(opened()).toEqual([]);
});
