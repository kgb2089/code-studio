// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { jumpPart } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';
import * as backup from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { hashLab } from '../src/learning/labs/hash';
import type { ExecutionResult, FileNode } from '../src/types/ide';

let editor: { activeFile: FileNode };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));

let root: Root;
let host: HTMLElement;
const all = (text: string, scope: ParentNode = host) =>
  [...scope.querySelectorAll('button')].filter(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text);
const button = (text: string, scope?: ParentNode) => all(text, scope)[0];
const click = (el: HTMLElement) => act(async () => el.click());
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const choose = (label: string, value: string) => act(async () => {
  const el = host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!;
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
const lab = () => host.querySelector<HTMLElement>(`section[aria-label="${hashLab.title}"]`);
const text = () => lab()!.querySelector('p.min-h-10')!.textContent!;
const cells = () => [...lab()!.querySelectorAll('[aria-label="심화 실습 그림"] figure .grid > span:nth-of-type(2)')].map(el => el.textContent);
const type = (value: string) => act(async () => {
  const el = lab()!.querySelector('input')!;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = () => click(button('적용', lab()!));
const open = () => jumpPart(host, 'lab');
const result = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({
  language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...extra });

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
  await click(button('학습 모드'));
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
  host = document.createElement('div');
  document.body.appendChild(host);
  await mount();
  await choose('학습 주제 선택', 'ds-hash-table');
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('관련 주제에서만 나오고 열었을 때만 그린다', async () => {
  const options = () => [...host.querySelectorAll('[data-help=learn-jump] button')].map(el => el.textContent);
  expect(options()).toContain('심화');
  expect(lab()).toBeNull();
  await open();
  expect(lab()).toBeTruthy();
  await choose('학습 주제 선택', 'ds-array');
  expect(options()).not.toContain('심화');
  expect(lab()).toBeNull();
});

it('단계를 오가고 방법을 바꾸면 처음부터 다시 본다', async () => {
  await open();
  await click(button('선형 조사', lab()!));
  expect(text()).toMatch(/^1 \/ \d+ 비어 있는 표/);
  expect(button('실습 이전 단계').disabled).toBe(true);
  await click(button('실습 다음 단계'));
  expect(text()).toContain('15 % 7 = 1번 칸부터');
  await click(button('실습 마지막 단계'));
  expect(cells()).toEqual(['35', '15', '22', '8', '29', '', '']);
  expect(button('실습 다음 단계').disabled).toBe(true);
  expect(lab()!.querySelector('tbody tr.font-bold th')!.textContent).toBe('선형 조사');
  await click(button('이차 조사', lab()!));
  expect(text()).toMatch(/^1 \//);
});

it('입력을 바꾸고, 잘못 적으면 까닭을 알리고 앞의 입력을 유지한다', async () => {
  await open();
  await type('size 5 | 7, ?7');
  await submit();
  await click(button('실습 마지막 단계'));
  expect(text()).toContain('찾았습니다');
  await type('size 99 | 7');
  await submit();
  expect(lab()!.querySelector('[role=alert]')!.textContent).toContain('3~13 사이로 적으세요. 앞의 입력을 유지합니다.');
  expect(text()).toContain('찾았습니다');
  await click(button('지운 뒤 찾기', lab()!));
  expect(lab()!.querySelector('[role=alert]')).toBeNull();
  expect(text()).toMatch(/^1 \//);
});

it('예측하며 볼 때는 답을 고른 뒤에만 다음으로 간다', async () => {
  await open();
  await click(button('예측하며 보기', lab()!));
  const ask = () => lab()!.querySelector<HTMLElement>('[aria-label="다음 단계 예측"]')!;
  expect(ask().textContent).toContain('15 넣기 · 몇 번 칸을 볼까요?');
  expect([button('실습 다음 단계').disabled, button('실습 재생').disabled]).toEqual([true, true]);
  await click(button('2번', ask()));
  expect(ask().textContent).toContain('답은 1번입니다.');
  expect(lab()!.textContent).toContain('맞힌 예측 0 / 1');
  await click(button('실습 다음 단계'));
  await click(button('실습 다음 단계'));
  await click(button('1번', ask()));
  expect(ask().textContent).toContain('맞았습니다.');
  expect(lab()!.textContent).toContain('맞힌 예측 1 / 2');
  await click(button('예측하며 보기', lab()!));
  expect(ask()).toBeNull();
});

it('재생은 한 단계씩 가고 예측할 차례나 끝에서 멈춘다', async () => {
  await open();
  vi.useFakeTimers();
  await click(button('실습 재생'));
  await act(async () => { vi.advanceTimersByTime(900); });
  await act(async () => { vi.advanceTimersByTime(900); });
  expect(text()).toMatch(/^3 \//);
  await click(button('실습 일시정지'));
  await act(async () => { vi.advanceTimersByTime(5000); });
  expect(text()).toMatch(/^3 \//);
  await click(button('실습 마지막 단계'));
  await click(button('실습 재생'));
  expect(text()).toMatch(/^1 \//);
});

it('실제 코드의 출력이 실습과 같은지 확인하고 까닭을 구분한다', async () => {
  await open();
  const input = hashLab.parse(hashLab.examples[0].value) as never;
  const expected = hashLab.build(input, 'chain').output.join('\n') + '\n';
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(result(expected));
  await click(button('실제 코드로 확인', lab()!));
  expect(run.mock.lastCall![0]).toMatchObject({ language: 'python', code: hashLab.code(input, 'chain', 'python') });
  expect(lab()!.textContent).toContain('Python 실행 일치 · 8줄');
  await click(button('C17 코드', lab()!));
  expect(lab()!.textContent).not.toContain('실행 일치');
  run.mockResolvedValue(result(expected.replace('added', 'full')));
  await click(button('실제 코드로 확인', lab()!));
  expect(run.mock.lastCall![0].language).toBe('c');
  expect(lab()!.querySelector('[role=alert]')!.textContent).toBe('실행 결과가 실습과 다릅니다.');
  run.mockResolvedValue(result('', { ok: false }));
  await click(button('실제 코드로 확인', lab()!));
  expect(lab()!.querySelector('[role=alert]')!.textContent).toContain('실행하지 못했습니다');
});

it('코드를 편집기로 복사하고 진도와 저장 형식은 바꾸지 않는다', async () => {
  const before = db.loadWorkspaceSnapshotSync()!;
  await open();
  await click(button('선형 조사', lab()!));
  await click(button('실습 마지막 단계'));
  await settle();
  const middle = db.loadWorkspaceSnapshotSync()!;
  expect(middle.session.learningProgress).toEqual(before.session.learningProgress);
  expect(Object.keys(middle.session).sort()).toEqual(Object.keys(before.session).sort());
  await click(button('코드를 편집기로 복사', lab()!));
  await settle();
  expect(editor.activeFile.name).toBe('hash-linear.py');
  const data = await db.loadWorkspaceState();
  expect(JSON.parse(backup.serializeBackup(data.projects, data.files, data as never)).format).toBe('code-studio-all-v2');
});
