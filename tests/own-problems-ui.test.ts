// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { problemFile } from '../src/learning/own/exchange';
import { addOwn, blankFields, keepDraft, type OwnBook, type OwnFields } from '../src/learning/own/records';
import * as backup from '../src/storage/backup';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, FileNode } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.own-board')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 150; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const put = (el: HTMLElement, value: string) => act(async () => {
  const kind = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
/** 이름이 붙은 칸. 예시와 숨겨진 테스트는 묶음 이름을 함께 준다. */
const field = (name: string, group?: string) => {
  const scope = group ? dialog().querySelector(`[role=group][aria-label="${group}"]`)! : dialog();
  return [...scope.querySelectorAll('.own-field')].find(el => el.querySelector('b')!.textContent === name)!.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select')!;
};
const ran = (stdout: string, more: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...more });
const saved = () => db.loadWorkspaceSnapshotSync()?.session?.ownProblems;
const double: OwnFields = { ...blankFields(), title: '두 배', statement: '두 배를 구하세요.', samples: [{ input: '3', output: '6' }], hidden: [{ label: '0인 경우', input: '0', output: '0' }], hint: '더해 보세요.', answers: { python: 'print(int(input()) * 2)\n' } };
const twice = () => vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ stdin }) => ran(`${Number(stdin) * 2}\n`));

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const close = () => act(async () => root.unmount());
async function openWith(ownProblems?: OwnBook) {
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...(ownProblems ? { ownProblems } : {}) });
  await mount();
}
const show = async () => {
  await click(button('학습 모드'));
  await put(host.querySelector<HTMLSelectElement>('select[aria-label="학습 구역 이동"]')!, 'own');
  await until(dialog);
};
const row = (title: string) => [...dialog().querySelectorAll<HTMLElement>('.bank-row')].find(el => el.textContent!.includes(title))!;
const receive = async (name: string, text: string) => {
  const input = dialog().querySelector<HTMLInputElement>('input[type=file]')!, file = new File([text], name);
  Object.defineProperty(file, 'text', { value: async () => text }); Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); await pause();
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('문제를 만들어 저장하고 풀이 파일에서 채점한다', async () => {
  const run = twice(); await openWith(); await show(); expect(dialog().textContent).toContain('직접 만든 문제도');
  await click(button('새 문제 만들기', dialog())); await click(button('문제 저장', dialog()));
  expect(dialog().querySelector('.exam-alert')!.textContent).toContain('고칠 곳'); expect(document.activeElement).toBe(field('제목')); expect(dialog().querySelectorAll('.own-issue')).toHaveLength(3); expect(saved()?.problems ?? []).toEqual([]);
  await put(field('제목'), '두 배'); await put(field('난이도'), '중급'); await put(field('지문'), '두 배를 구하세요.\n음수도 있습니다.'); await put(field('입력', '예시 1'), '3'); await put(field('기대 출력', '예시 1'), '6');
  await click(button('숨겨진 테스트 더하기', dialog())); await put(field('입력', '숨겨진 테스트 1'), '-4'); await put(field('어떤 경우인지', '숨겨진 테스트 1'), '음수');
  await put(field('Python 풀이'), 'print(int(input()) * 2)'); await click(button('풀이로 테스트 확인', dialog())); await until(() => dialog().textContent!.includes('맞지 않는 테스트가')); expect(dialog().textContent).toContain('숨겨진 테스트 1 · 출력이 다름');
  await click(button('빈 출력 채우기', dialog())); await until(() => dialog().textContent!.includes('테스트 2개가 풀이와 맞습니다')); expect(field('기대 출력', '숨겨진 테스트 1').value).toBe('-8'); expect(run).toHaveBeenCalledTimes(4);
  await put(field('기대 출력', '예시 1'), '7'); expect(dialog().textContent).not.toContain('풀이와 맞습니다'); await put(field('기대 출력', '예시 1'), '6');
  await click(button('문제 저장', dialog())); await until(() => dialog().querySelector('.bank-title')); await until(() => saved()?.problems.length === 1); expect(saved()).toMatchObject({ count: 1, problems: [{ id: 'MY-0001', title: '두 배', level: '중급', answers: { python: 'print(int(input()) * 2)\n' } }] }); expect(saved()!.draft).toBeUndefined();
  expect(dialog().querySelector('.bank-title')!.textContent).toBe('두 배'); expect(dialog().textContent).not.toContain('-4'); expect(dialog().textContent).toContain('예시 1개와 숨겨진 테스트 1개로 채점');
  await click(button('Python으로 풀기', dialog())); await until(() => !dialog() && editor.activeFile.name === 'MY-0001.py');
  const panel = host.querySelector<HTMLElement>('section[aria-label="MY-0001 예시 채점"]')!; run.mockClear(); await click(button('숨겨진 테스트까지 채점', panel)); await until(() => panel.textContent!.includes('모두 통과')); expect(run).toHaveBeenCalledTimes(2);
  await click(button('문제 보기', panel)); await until(() => dialog()?.querySelector('.bank-title'));
});

it('고치고, 지우기는 확인한 뒤에만 한다', async () => {
  await openWith(addOwn(undefined, [double, { ...double, title: '둘째', hint: '', answers: {} }]).book); await show(); await click(row('두 배'));
  expect(dialog().textContent).not.toContain('더해 보세요'); await click(button('힌트 보기', dialog())); expect(dialog().textContent).toContain('더해 보세요'); await click(button('적어 둔 풀이 보기', dialog())); expect(dialog().textContent).toContain('print(int(input()) * 2)');
  await click(button('고치기', dialog())); await click(button('그만두기', dialog())); await until(() => button('고치기', dialog())); expect(saved()!.draft).toBeUndefined();
  await click(button('고치기', dialog())); await put(field('제목'), '두 배 다시'); await click(button('예시 더하기', dialog())); await put(field('기대 출력', '예시 2'), '2'); await put(field('입력', '예시 2'), '1'); await click(button('숨겨진 테스트 1 빼기', dialog())); await click(button('고친 내용 저장', dialog()));
  await until(() => saved()!.problems[0].title === '두 배 다시'); expect(saved()!.problems[0]).toMatchObject({ id: 'MY-0001', samples: [{ input: '3' }, { input: '1', output: '2' }], hidden: [] }); expect(saved()!.count).toBe(2);
  await click(button('지우기', dialog())); await click(button('그대로 두기', dialog())); expect(saved()!.problems).toHaveLength(2); await click(button('지우기', dialog())); await click(button('문제 지우기', dialog()));
  await until(() => saved()!.problems.length === 1); expect(dialog().querySelectorAll('.bank-row')).toHaveLength(1); await click(button('내 문제 닫기', dialog())); await until(() => !dialog());
});

it('쓰던 문제를 기억하고 이어서 쓴다', async () => {
  await openWith(addOwn(undefined, [double]).book); await show(); await click(button('새 문제 만들기', dialog())); await put(field('제목'), '쓰는 중'); await click(button('내 문제 닫기', dialog())); await until(() => saved()?.draft); expect(saved()!.draft).toMatchObject({ fields: { title: '쓰는 중' } }); await close();
  await mount(); await show(); expect(dialog().textContent).toContain('쓰는 중'); expect(button('새 문제 만들기', dialog())).toBeUndefined();
  await click(row('두 배')); expect(button('고치기', dialog()).disabled).toBe(true); expect(dialog().textContent).toContain('먼저 저장하거나'); await click(button('목록', dialog()));
  await click(button('이어서 쓰기', dialog())); expect(field('제목').value).toBe('쓰는 중'); await put(field('제목'), '더 쓴 제목'); await pause(700); await until(() => saved()!.draft!.fields.title === '더 쓴 제목');
  await act(async () => { field('제목').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }); await until(() => button('이어서 쓰기', dialog()));
  await click(button('버리기', dialog())); await click(button('그대로 두기', dialog())); await click(button('이어서 쓰기', dialog())); await click(button('그만두기', dialog())); expect(dialog().querySelector('[role=alertdialog]')).not.toBeNull(); await click(button('버리기', dialog()));
  await until(() => !saved()!.draft); expect(button('새 문제 만들기', dialog())).toBeDefined(); expect(saved()!.problems).toHaveLength(1);
});

it('목록에서 쓰던 문제를 버린다', async () => {
  await openWith(keepDraft(undefined, { fields: { ...blankFields(), title: '버릴 문제' } })); await show(); await click(button('버리기', dialog())); await click(button('버리기', dialog().querySelector('[role=alertdialog]')!)); await until(() => !saved()?.draft); expect(dialog().textContent).not.toContain('버릴 문제');
});

it('파일로 내보내고, 받은 파일은 확인한 뒤 고른 문제만 넣는다', async () => {
  const mine = addOwn(undefined, [double]).book!, download = vi.spyOn(backup, 'triggerDownload').mockImplementation(() => {}); await openWith(mine); await show(); await click(row('두 배'));
  await click(button('파일로 내보내기', dialog())); expect(download.mock.calls[0][1]).toBe('내문제_두_배.json'); expect(download.mock.calls[0][0].size).toBe(new Blob([problemFile(mine.problems, false).text]).size);
  await click(dialog().querySelector<HTMLElement>('.own-check input')!); await click(button('파일로 내보내기', dialog())); expect(download.mock.calls[1][0].size).toBeGreaterThan(download.mock.calls[0][0].size); await click(button('목록', dialog()));
  await receive('잘못.json', '{"format":"code-studio-all-v2"}'); expect(dialog().querySelector('[role=alert]')!.textContent).toBe('잘못.json · 백업 파일입니다. 설정의 백업에서 여세요.');
  const run = twice(), file = JSON.parse(problemFile([mine.problems[0], { ...mine.problems[0], title: '새로 받을 문제' }], true).text); file.problems.push({ ...file.problems[0], title: '빈 답', samples: [{ input: '1', output: '' }] });
  await receive('친구.json', JSON.stringify(file)); await until(() => dialog().querySelector('ul[aria-label="받은 문제"]')); const boxes = [...dialog().querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
  expect(boxes.map(box => [box.checked, box.disabled])).toEqual([[false, false], [true, false], [false, true]]); expect(dialog().textContent).toContain('이미 있음 (MY-0001)'); expect(dialog().textContent).toContain('예시 1의 기대 출력을 적으세요'); expect(saved()!.problems).toHaveLength(1);
  await click(button('1문제 받기', dialog())); await until(() => saved()!.problems.length === 2); expect(saved()!.problems[1]).toMatchObject({ id: 'MY-0002', title: '새로 받을 문제' }); expect(dialog().querySelectorAll('.bank-row')).toHaveLength(2); expect(run).not.toHaveBeenCalled(); expect(button('2문제 모두 내보내기', dialog())).toBeDefined();
});

it('편집기에 연 코드를 풀이로 넣고, 문제은행에서도 연다', async () => {
  await openWith(); await click(button('학습 모드')); await put(host.querySelector<HTMLSelectElement>('select[aria-label="학습 구역 이동"]')!, 'bank'); await click(button('내 문제')); await until(dialog); expect(host.querySelectorAll('dialog')).toHaveLength(1);
  await click(button('새 문제 만들기', dialog())); const { name, content } = editor.activeFile; expect(name).toMatch(/\.py$/); await click(button(`편집기의 ${name} 넣기`, dialog())); expect(field('Python 풀이').value).toBe(content);
  await click(button('C17', dialog())); expect(button(`편집기의 ${name} 넣기`, dialog())).toBeUndefined(); expect(field('C17 풀이').value).toBe(''); expect(button('풀이로 테스트 확인', dialog()).disabled).toBe(true);
});
