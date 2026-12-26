// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { problemBank } from '../src/learning/problemBank';
import { starterCode } from '../src/learning/problemSolve';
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
const named = (name: string) => read().files.filter(f => f.name === name);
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
const answer = (id: string) => vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) =>
  result((problem(id).samples.find(s => s.input === stdin)?.output ?? '?') + '\n'));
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

describe('풀이 시작', () => {
  it('언어를 바꾸면 같은 문제의 입출력 규칙과 시작 코드가 바뀐다', async () => {
    await openProblem('CS-205');
    const panel = board().querySelector<HTMLElement>('.bank-solve')!;
    expect(button('Python', panel).getAttribute('aria-pressed')).toBe('true');
    expect(panel.querySelector('pre')!.textContent).toBe(starterCode(problem('CS-205'), 'python'));
    expect(panel.textContent).toContain('Python 입력 규칙');
    expect(startButton().textContent).toBe('Python으로 풀기');
    await click(button('C17', panel));
    expect(panel.querySelector('pre')!.textContent).toBe(starterCode(problem('CS-205'), 'c'));
    expect(panel.textContent).toContain('scanf의 %d');
    expect(startButton().textContent).toBe('C17로 풀기');
    await click(button('다음 문제', board()));
    expect(button('C17', board()).getAttribute('aria-pressed')).toBe('true');
    expect(read().files.some(f => f.name.startsWith('CS-'))).toBe(false);
  });
  it.each(['python', 'c'] as const)('%s 풀이를 새 파일로 열고 기존 파일·입력·테스트·학습 기록을 유지한다', async lang => {
    const before = read();
    await solve('CS-101', lang);
    const name = lang === 'python' ? 'CS-101.py' : 'CS-101.c';
    expect(board()).toBeNull();
    expect(editor.activeFile).toMatchObject({ name, content: starterCode(problem('CS-101'), lang), parentId: null });
    const after = read();
    expect(keep(after.session)).toEqual({ ...keep(before.session), learningProgress: after.session.learningProgress });
    expect(after.session.learningProgress!.topics).toEqual(before.session.learningProgress?.topics ?? {});
    expect(after.session).toMatchObject({ language: lang, activeFileId: editor.activeFile.id });
    expect(after.files.filter(f => f.name !== name)).toEqual(before.files);
    expect((await (await db.getDB()).get('files', editor.activeFile.id))?.content).toBe(editor.activeFile.content);
    expect(samples().textContent).toContain('옥상 정원의 첫 서리');
  });
  it('작성한 풀이가 있으면 덮어쓰지 않고 이어서 열며 목록에 언어를 표시한다', async () => {
    await solve('CS-101', 'python');
    await type('print(4)');
    await solve('CS-101', 'c');
    await openProblem('CS-101');
    expect(startButton().textContent).toBe('C17 풀이 이어서 하기');
    await click(button('목록', board()));
    const row = board().querySelector('.bank-row')!;
    expect(row.textContent).toContain('풀이 파일 · Python, C17');
    expect(board().querySelectorAll('.bank-written')).toHaveLength(1);
    await click(button('문제은행 닫기'));
    await solve('CS-101', 'python');
    expect(editor.activeFile.content).toBe('print(4)');
    expect(named('CS-101.py')).toHaveLength(1);
  });
  it('같은 시작 버튼을 연달아 눌러도 파일을 하나만 만든다', async () => {
    await openProblem('CS-303');
    const start = startButton();
    await act(async () => { start.click(); start.click(); start.click(); });
    await settle();
    expect(named('CS-303.py')).toHaveLength(1);
  });
  it('같은 이름의 폴더가 있으면 만들지 않고 이유를 안내한다', async () => {
    const data = read();
    data.files.push({ ...data.files.find(f => f.name === 'main.py')!, id: 'dir', name: 'CS-101.py', type: 'folder', content: '' });
    await act(async () => root.unmount());
    await db.replaceWorkspaceInDB(data.projects, data.files, data.settings!, data.session);
    await mount();
    await solve('CS-101', 'python');
    expect(board().open).toBe(true);
    expect(host.textContent).toContain('이름이 같은 폴더가 있습니다.');
    expect(editor.activeFile.content).toBe('편집 중인 코드');
    expect(named('CS-101.py')).toHaveLength(1);
  });
  it('예시 채점 옆에서 다른 언어 풀이로 옮겨 가고 돌아온다', async () => {
    await solve('CS-203', 'python');
    await type('# 파이썬 풀이');
    await click(button('C17 풀이 열기'));
    await settle();
    expect(editor.activeFile.name).toBe('CS-203.c');
    await click(button('Python 풀이 열기'));
    expect(editor.activeFile).toMatchObject({ name: 'CS-203.py', content: '# 파이썬 풀이' });
  });
  it('저장소 쓰기가 거부돼도 연 풀이를 화면에 유지하고 저장 경고를 남긴다', async () => {
    vi.spyOn(db, 'saveFileNode').mockResolvedValue(false);
    await solve('CS-104', 'python');
    expect(editor.activeFile.name).toBe('CS-104.py');
    expect(button('다시 저장')).toBeTruthy();
  });
});

describe('예시 채점', () => {
  it('두 예시를 같은 코드로 실행하고 내 테스트 케이스를 바꾸지 않는다', async () => {
    await solve('CS-101', 'python');
    const run = answer('CS-101');
    await click(button('예시 채점'));
    expect(run.mock.calls.map(([p]) => [p.filename, p.stdin])).toEqual(problem('CS-101').samples.map(s => ['CS-101.py', s.input]));
    expect(samples().textContent!.match(/통과 · 3ms/g)).toHaveLength(2);
    expect(samples().textContent).toContain('예시를 모두 통과했습니다.');
    expect(host.textContent).toContain('CS-101 · 채점 결과 · 통과 2건');
    await settle();
    expect(read().session).toMatchObject({ testCases: mine, stdin: '직접 적은 입력' });
  });
  it('틀린 출력과 실행 오류를 구분하고 실제 출력과 해설을 보여 준다', async () => {
    await solve('CS-101', 'python');
    vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(result('3\n'))
      .mockResolvedValueOnce(result('', { ok: false, exitCode: 1, stderr: 'IndexError: list index out of range', terminatedReason: 'runtime_error' }));
    await click(button('예시 채점'));
    const [first, second] = samples().querySelectorAll<HTMLElement>('[role=group]');
    expect(first.textContent).toContain('출력이 다름');
    expect([...first.querySelectorAll('pre')].map(p => p.textContent)).toEqual(['6\n4 0 2 -1 -3 1', '4', '3\n']);
    expect(second.textContent).toContain('실행 오류');
    expect(second.textContent).toContain('(출력 없음)');
    expect(second.textContent).toContain('IndexError');
    expect(samples().textContent).not.toContain('모두 통과');
  });
  it('컴파일 오류면 첫 예시에서 멈춘다', async () => {
    await solve('CS-101', 'c');
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(
      result('', { language: 'c', ok: false, exitCode: null, compileOutput: 'CS-101.c:1:1: error', terminatedReason: 'compile_error' }));
    await click(button('예시 채점'));
    expect(run).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('미실행 1건');
  });
  it('채점한 뒤 코드를 고치면 이전 판정을 지우고 되돌리면 다시 보여 준다', async () => {
    await solve('CS-101', 'python');
    await type('print(4)');
    answer('CS-101');
    await click(button('예시 채점'));
    await type('print(5)');
    expect(samples().textContent).toContain('다시 채점하세요.');
    expect(samples().textContent).not.toContain('통과 ·');
    await type('print(4)');
    expect(samples().textContent).toContain('예시를 모두 통과했습니다.');
  });
  it('다른 문제나 언어의 판정을 섞지 않는다', async () => {
    await solve('CS-101', 'python');
    answer('CS-101');
    await click(button('예시 채점'));
    await click(button('C17 풀이 열기'));
    await settle();
    expect(samples().textContent).not.toContain('통과 ·');
    await solve('CS-102', 'python');
    expect(samples().textContent).toContain('CS-102');
    expect(samples().textContent).not.toContain('통과 ·');
  });
  it('내 테스트 채점은 예시와 따로 실행한다', async () => {
    await solve('CS-101', 'python');
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(result('0\n'));
    await click(button('내 테스트 채점'));
    expect(run.mock.calls.map(([p]) => p.stdin)).toEqual(mine.map(tc => tc.input));
    expect(samples().textContent).not.toContain('통과 ·');
    expect(host.textContent).toContain('통과 1건 · 실패 0건 · 오류 0건 · 비교 생략 1건');
  });
  it('채점 중에는 다른 풀이를 열지 않고 중단하면 남은 예시를 실행하지 않는다', async () => {
    await solve('CS-101', 'python');
    let finish!: (value: ExecutionResult) => void;
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockReturnValue(new Promise(resolve => { finish = resolve; }));
    await click(button('예시 채점'));
    expect(button('채점 중...').disabled).toBe(true);
    expect(button('C17 풀이 열기').disabled).toBe(true);
    await openProblem('CS-102');
    await click(startButton());
    expect(host.textContent).toContain('채점이 끝난 뒤 풀이를 열어 주세요.');
    expect(editor.activeFile.name).toBe('CS-101.py');
    await click(button('문제은행 닫기'));
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })); });
    await act(async () => finish(result('4\n')));
    expect(run).toHaveBeenCalledTimes(1);
    expect(samples().textContent).not.toContain('통과 ·');
    expect(button('예시 채점').disabled).toBe(false);
  });
  it('출력 지우기는 예시 판정도 지운다', async () => {
    await solve('CS-101', 'python');
    answer('CS-101');
    await click(button('예시 채점'));
    await click(host.querySelector<HTMLButtonElement>('[title="출력 지우기"]')!);
    expect(samples().textContent).not.toContain('통과 ·');
    expect(read().session.testCases).toEqual(mine);
  });
  it('일반 파일에서는 기존 테스트 화면을 그대로 쓴다', async () => {
    const tab = [...host.querySelectorAll('button')].find(b => b.textContent?.includes('테스트 케이스'))!;
    await click(tab);
    expect(samples()).toBeNull();
    expect(button('전체 실행 및 채점')).toBeTruthy();
    expect(button('내 테스트 채점')).toBeUndefined();
  });
});

describe('표준 입력과 문제 보기', () => {
  it('직접 적은 표준 입력은 확인한 뒤에만 예시로 바꾸고 예시끼리는 바로 바꾼다', async () => {
    await solve('CS-101', 'python');
    await click(button('예시 1 입력을 표준 입력에 넣기'));
    expect(host.textContent).toContain('표준 입력을 바꿀까요?');
    await click(button('취소'));
    expect(read().session.stdin).toBe('직접 적은 입력');
    await click(button('예시 1 입력을 표준 입력에 넣기'));
    await click(button('바꾸기'));
    await settle();
    expect(read().session.stdin).toBe('6\n4 0 2 -1 -3 1');
    await click(button('예시 2 입력을 표준 입력에 넣기'));
    await settle();
    expect(read().session.stdin).toBe('3\n0 1 0');
    expect(read().session.testCases).toEqual(mine);
  });
  it('풀이 중에 문제를 다시 열어도 편집과 실행을 건드리지 않고 Esc로 닫는다', async () => {
    await solve('CS-206', 'c');
    await type('작성 중');
    const run = vi.spyOn(RuntimeController.prototype, 'runCode');
    await click(button('문제 보기'));
    expect(board().querySelector('article')!.textContent).toContain('CS-206');
    expect(button('C17', board()).getAttribute('aria-pressed')).toBe('true');
    await act(async () => editor.onRunShortcut());
    expect(run).not.toHaveBeenCalled();
    const escape = () => act(async () => {
      board().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    await escape();
    expect(board().querySelectorAll('.bank-row')).toHaveLength(24);
    await escape();
    expect(board()).toBeNull();
    expect(editor.activeFile).toMatchObject({ name: 'CS-206.c', content: '작성 중' });
  });
});

describe('재시작과 백업', () => {
  it('재시작한 뒤에도 풀이 파일로 문제를 다시 연결한다', async () => {
    await solve('CS-208', 'python');
    await type('print(16)');
    await settle();
    await reopen();
    expect(editor.activeFile).toMatchObject({ name: 'CS-208.py', content: 'print(16)' });
    await openProblem('CS-208');
    expect(startButton().textContent).toBe('Python 풀이 이어서 하기');
    await click(startButton());
    expect(samples().textContent).toContain('온실의 조명 간격');
  });
  it.each(['v1', 'v2'] as const)('백업 %s에 담긴 풀이를 복원해 이어서 채점하고 형식은 바꾸지 않는다', async version => {
    await solve('CS-208', 'python');
    await type('print(16)');
    await settle();
    const state = read();
    const raw = JSON.parse(backup.serializeBackup(state.projects, state.files, state as never));
    expect(raw.format).toBe('code-studio-all-v2');
    expect(Object.keys(raw.session).sort()).toEqual(['activeFileId', 'activeProjectId', 'dailyLog', 'language',
      'learningProgress', 'notebook', 'openFileIds', 'recentFileIds', 'stdin', 'testCases']);
    if (version === 'v1') {
      raw.format = 'code-studio-all-v1';
      delete raw.settings; delete raw.session; delete raw.layout;
    }
    const parsed = backup.parseWorkspace(JSON.stringify(raw));
    expect(!!parsed.extras).toBe(version === 'v2');
    const session = parsed.extras?.session ?? { ...state.session, activeFileId: state.files[0].id, openFileIds: [state.files[0].id] };
    localStorage.clear();
    await act(async () => root.unmount());
    await db.replaceWorkspaceInDB(parsed.projects, parsed.files, DEFAULT_SETTINGS, session);
    await mount();
    await solve('CS-208', 'python');
    expect(editor.activeFile.content).toBe('print(16)');
    const run = answer('CS-208');
    await click(button('예시 채점'));
    expect(run).toHaveBeenCalledTimes(2);
    expect(samples().textContent).toContain('예시를 모두 통과했습니다.');
    expect(read().session.testCases).toEqual(mine);
  });
});
