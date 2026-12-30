// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { hiddenTests } from '../src/learning/hiddenCases';
import { modelAnswer } from '../src/learning/modelAnswers';
import { starterCode } from '../src/learning/problemSolve';
import { loadTopic, topicPacks } from '../src/learning/topicProblems';
import type { ExecutionResult, FileNode, WorkspaceSession } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void; onRunShortcut(): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));

let root: Root;
let host: HTMLElement;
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
const result = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({
  language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...extra,
});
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

/** 학습 화면에서 배열 문제를 연다. */
async function browse(wait = true) {
  if (!host.querySelector('[aria-label="학습 주제 선택"]')) await click(button('학습 모드'));
  const menu = host.querySelector<HTMLSelectElement>('[aria-label="학습 주제 선택"]')!;
  await act(async () => { menu.value = 'ds-array'; menu.dispatchEvent(new Event('change', { bubbles: true })); });
  await click(button('배열 문제 풀기')); if (wait) await act(async () => { await loadTopic('ds-array'); });
}
const rows = () => [...board().querySelectorAll<HTMLButtonElement>('.bank-row')];
const row = (id: string) => rows().find(el => el.textContent!.includes(id))!;
const start = () => board().querySelector<HTMLButtonElement>('.bank-solve .study-action.w-full')!;

describe('주제별 문제', () => {
  // 처음 불러오는 경우를 보려고 이 파일의 맨 앞에서 확인한다.
  it('불러오지 못하면 알리고 다시 시도한다. 대표 문제는 그대로 쓴다', async () => {
    const { load } = topicPacks['ds-array']; topicPacks['ds-array'].load = vi.fn().mockRejectedValueOnce(new Error('연결 없음')).mockImplementation(load);
    try {
      await browse(false); expect(board().textContent).toContain('문제를 불러오지 못했습니다'); expect(rows()).toHaveLength(0);
      await click(button('대표 문제')); expect(rows()).toHaveLength(24); await click(button('주제별 문제')); 
      const again = button('문제 다시 불러오기'); if (again) await click(again);
      await act(async () => { await loadTopic('ds-array'); }); expect(rows()).toHaveLength(10);
    } finally { topicPacks['ds-array'].load = load; }
  });
  it('대표 문제와 합친 10문제를 쉬운 순서로 보여 주고, 난이도와 주제를 고른다', async () => {
    await browse(); expect(rows().map(el => el.querySelector('.bank-level')!.textContent)).toEqual([...Array(3).fill('입문'), ...Array(4).fill('기초'), ...Array(3).fill('중급')]);
    expect(row('CS-101').textContent).toContain('옥상 정원'); expect(board().textContent).toContain('10문제 중 10개'); await click(button('중급', board())); expect(rows()).toHaveLength(3); await click(button('전체', board()));
    const menu = host.querySelector<HTMLSelectElement>('[aria-label="문제 주제"]')!; expect(menu.options).toHaveLength(Object.keys(topicPacks).length);
    await act(async () => { menu.value = 'ds-linked-list'; menu.dispatchEvent(new Event('change', { bubbles: true })); }); await act(async () => { await loadTopic('ds-linked-list'); }); expect(rows()).toHaveLength(10); expect(row('DS-0310')).toBeDefined();
    await click(button('대표 문제')); expect(rows()).toHaveLength(24); expect(host.querySelector('[aria-label="문제 개념"]')).not.toBeNull(); await click(button('주제별 문제')); expect(row('DS-0301')).toBeDefined();
    await click(button('문제은행 닫기')); await openFromHub(host, 'bank'); expect(rows()).toHaveLength(24);
  });
  it('풀이 파일을 만들고 예시와 숨겨진 테스트로 채점한다. 저장한 다른 자료는 그대로다', async () => {
    const problem = (await loadTopic('ds-array')).find(item => item.id === 'DS-0102')!, before = read(); await browse(); await click(row('DS-0102')); expect(board().textContent).toContain(problem.input);
    await click(start()); await settle(); expect(board()).toBeNull(); expect(editor.activeFile).toMatchObject({ name: 'DS-0102.py', content: starterCode(problem, 'python') }); expect(samples().textContent).toContain('두 번째로 높은 탑');
    const answers = new Map([...problem.samples.map(({ input, output }) => [input, output] as const), ...hiddenTests(problem).map(test => test.make()).map(tc => [tc.input, tc.expectedOutput] as const)]);
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => result(answers.get(stdin) + '\n'));
    await click([...samples().querySelectorAll('button')].find(el => /숨겨진 테스트/.test(el.textContent!))!); expect(run).toHaveBeenCalledTimes(answers.size);
    const after = read(); expect(keep(after.session)).toEqual({ ...keep(before.session), learningProgress: after.session.learningProgress }); expect(after.files.filter(file => file.name !== 'DS-0102.py')).toEqual(before.files);
  });
  it('다시 연 뒤에도 풀이 파일을 문제와 연결하고, 문제 보기는 그 주제의 목록으로 이어진다', async () => {
    await browse(); await click(row('DS-0105')); await click(button('C17', board())); await click(start()); await settle(); await act(async () => root.unmount()); await mount(); await settle();
    expect(editor.activeFile.name).toBe('DS-0105.c'); await click([...host.querySelectorAll<HTMLElement>('[role=tab], button')].find(el => el.textContent!.includes('테스트 케이스') || el.textContent!.trim().startsWith('테스트'))!); expect(samples().textContent).toContain('한 번 사고 한 번 팔기'); await click(button('문제 보기')); expect(board().querySelector('article')!.textContent).toContain('DS-0105');
    await click(button('목록', board())); expect(rows()).toHaveLength(10); expect(row('DS-0105').textContent).toContain('풀이 파일 · C17');
  });
  it('힌트를 차례로 열고 예시 풀이까지 볼 수 있다', async () => {
    const problem = (await loadTopic('ds-array')).find(item => item.id === 'DS-0106')!; await browse(); await click(row('DS-0106'));
    for (const name of ['힌트 1 열기', '힌트 2 열기', '힌트 3 열기', '해설 열기', '예시 풀이 열기']) await click(button(name, board()));
    expect(board().textContent).toContain(problem.pack!.guide.walk); expect(board().querySelector('[aria-label="Python 예시 풀이 코드"]')!.textContent).toBe(modelAnswer(problem, 'python'));
  });
});
