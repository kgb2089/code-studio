// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openField, openFromHub, openTopic } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { grammarLoaders, grammarTopics } from '../src/learning/grammar/topics';
import { recordAnswer, type GrammarBook } from '../src/learning/grammar/records';
import type { ExecutionResult, FileNode, WorkspaceSession } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent: (id: string, code: string) => void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));

// 문제와 주제가 늘어도 같은 검사를 쓰도록 수는 목록에서 읽는다.
const python = grammarTopics.filter(topic => topic.language === 'python' && topic.count > 0);
const first = python[0].count, total = python.reduce((sum, topic) => sum + topic.count, 0);
let root: Root | undefined;
let host: HTMLElement;
const all = (text: string) => [...host.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)')].filter(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text);
const button = (text: string) => all(text)[0];
const like = (pattern: RegExp) => [...host.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)')].find(el => pattern.test(el.textContent ?? ''))!;
const click = (el: HTMLElement) => act(async () => el.click());
const press = (text: string) => { const el = button(text); if (!el) throw new Error(`${text} 없음 · ${host.textContent?.slice(-600)}`); return click(el); };
const input = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const session = async () => { await settle(); return (await db.loadWorkspaceState()).session; };
const answers = async () => (await session()).grammar?.answers ?? {};
const status = () => [...host.querySelectorAll('article [role=status]')].map(el => el.textContent).join(' ');
const ok = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1, ...extra });

async function mount(extra: Partial<WorkspaceSession> = {}) {
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...extra });
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root!.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
  await press('학습 모드'); await openField(host, '문법');
}
const open = async (title: string) => { await click(like(new RegExp(title))); await act(async () => { await grammarLoaders['PY-01'](); await grammarLoaders['C-01'](); }); };
const question = async (title: string, topic = '변수와 자료형') => { await open(topic); await click(like(/^문제 \d/)); await click(like(new RegExp(title))); };

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('문법 메뉴', () => {
  it('자료구조·알고리즘과 나뉘어 있고 두 언어의 12개 주제를 보여 준다', async () => {
    await mount();
    expect(button('배우기').getAttribute('aria-pressed')).toBe('true'); expect(host.querySelector('select[aria-label="학습 주제 선택"]')).toBeNull();
    const names = () => [...host.querySelectorAll('ul[aria-label="문법 주제"] b')].map(el => el.textContent);
    expect(names()).toHaveLength(12); expect(names().some(name => name.startsWith('컴프리헨션'))).toBe(true);
    expect([...host.querySelectorAll<HTMLButtonElement>('ul[aria-label="문법 주제"] button')].filter(el => !el.disabled)).toHaveLength(python.length);
    await click([...host.querySelectorAll<HTMLButtonElement>('[aria-label="문법 언어"] button')][1]); expect(names().some(name => name.startsWith('포인터'))).toBe(true);
    await press('학습 모드'); expect(host.querySelector('select[aria-label="학습 주제 선택"]')).not.toBeNull();
  });
  it('왼쪽 학습 목록에서도 연다', async () => {
    await mount(); await press('학습 모드'); if (!host.querySelector('[data-help=topic-field]')) await press('학습');
    const side = (name: string, part: string) => [...host.querySelectorAll<HTMLElement>(`[data-help=${part}] button`)].find(el => el.textContent!.startsWith(name))!;
    await click(side('문법', 'topic-field')); await click(side('컴프리헨션', 'topic-list')); await act(async () => { await grammarLoaders['PY-10'](); }); expect(host.querySelector('select[aria-label="학습 주제 선택"]')).toBeNull(); expect(host.textContent).toMatch(/Python · 컴프리헨션.*읽/s);
  });
  it('구경만 하면 저장 자료가 달라지지 않고, 읽음 표시부터 기록한다', async () => {
    await mount(); const before = Object.keys(await session()).sort(); expect(before).not.toContain('grammar');
    await open('변수와 자료형'); expect(host.textContent).toContain('값에 이름 붙이기'); expect(host.textContent).toContain('자주 하는 실수'); expect(host.textContent).not.toMatch(/\*\*|`/);
    expect(Object.keys(await session()).sort()).toEqual(before);
    await press('다 읽었어요 · 문제 풀기'); const saved = await session(); expect(Object.keys(saved).sort()).toEqual([...before, 'grammar'].sort()); expect(saved.grammar).toMatchObject({ last: 'PY-01', answers: {} });
    expect(host.querySelector('ul[aria-label="문제"]')!.children).toHaveLength(first);
  });
  it('내용을 불러오지 못하면 안내하고 다시 시도한다', async () => {
    const load = grammarLoaders['PY-01']; grammarLoaders['PY-01'] = vi.fn().mockRejectedValueOnce(new Error('연결 없음')).mockImplementation(load);
    try { await mount(); await open('변수와 자료형'); expect(host.textContent).toContain('내용을 불러오지 못했습니다'); await press('다시 시도'); await act(async () => { await load(); }); expect(host.textContent).toContain('값에 이름 붙이기'); }
    finally { grammarLoaders['PY-01'] = load; }
  });
});

describe('네 가지 문제', () => {
  it('출력 맞히기는 처음 다른 줄과 힌트를 알려 주고, 맞히면 해설과 실제 실행을 보여 준다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(ok('5 3\n'));
    await mount(); await question('이름표를 옮긴 뒤'); expect(button('확인하기').disabled).toBe(true);
    const area = () => host.querySelector<HTMLTextAreaElement>('article textarea')!;
    await input(area(), '5 5'); await press('확인하기');
    expect(status()).toContain('1번째 줄이 다릅니다.'); expect(status()).toContain('힌트'); expect(host.textContent).not.toContain('해설정답'); expect(await answers()).toMatchObject({ 'PY-0101': { tries: 1, wrong: 1, last: 'wrong' } });
    await input(area(), ' 5 3 '); await press('확인하기'); expect(status()).toContain('맞았습니다.'); expect(area().disabled).toBe(true);
    expect(await answers()).toMatchObject({ 'PY-0101': { tries: 2, wrong: 1, last: 'right' } }); expect(run).not.toHaveBeenCalled();
    await press('실제로 실행해 보기'); expect(run).toHaveBeenCalledOnce(); expect(run.mock.calls[0][0]).toMatchObject({ language: 'python', stdin: '', files: { 'main.py': 'a = 3\nb = a\na = 5\nprint(a, b)' } }); expect(host.textContent).toContain('실행한 결과5 3');
  });
  it('정답을 보면 맞힌 것으로 세지 않고 다시 풀어야 기록한다', async () => {
    await mount(); await question('이름표를 옮긴 뒤'); expect(button('정답과 해설 보기')).toBeUndefined();
    await input(host.querySelector('article textarea')!, 'x'); await press('확인하기'); await press('정답과 해설 보기');
    expect(host.textContent).toContain('해설정답5 3'); expect((await answers())['PY-0101'].solvedAt).toBeUndefined();
    await press('다시 풀기'); expect(host.querySelector<HTMLTextAreaElement>('article textarea')!.value).toBe(''); await input(host.querySelector('article textarea')!, '5 3'); await press('확인하기');
    expect((await answers())['PY-0101'].solvedAt).toBeGreaterThan(0);
  });
  it('빈칸은 적어 둔 답이면 실행 없이, 아니면 값을 바꿔 가며 실행해 정한다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(ok('15\n')).mockResolvedValueOnce(ok('15\n'));
    await mount(); await question('글자를 수로'); const blank = () => host.querySelector<HTMLInputElement>('input[aria-label="빈칸 1"]')!;
    await input(blank(), '15 or'); await press('확인하기');
    expect(run).toHaveBeenCalledTimes(2); expect(run.mock.calls.map(([params]) => params.code.split('\n')[0])).toEqual(['count = "12"', 'count = "-4"']);
    expect(status()).toContain('바라는 결과가 나오지 않습니다'); expect((await answers())['PY-0104'].last).toBe('wrong');
    run.mockResolvedValueOnce(ok('15\n')).mockResolvedValueOnce(ok('-1\n')); await input(blank(), 'eval'); await press('확인하기'); expect(status()).toContain('적어 둔 답과 다르지만');
    await press('다시 풀기'); run.mockClear(); await input(blank(), ' int '); await press('확인하기'); expect(run).not.toHaveBeenCalled(); expect(status()).toContain('맞았습니다.');
  });
  it('틀린 곳 찾기는 고쳐도 되는 줄을 모두 받고 고치기 전후를 실행한다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(ok('합계 150015001500\n')).mockResolvedValueOnce(ok('합계 4500\n'));
    await mount(); await question('너무 비싼 합계'); const line = (n: number) => host.querySelectorAll<HTMLElement>('[role=radio]')[n - 1];
    await click(line(2)); expect(line(2).getAttribute('aria-checked')).toBe('true'); await press('확인하기'); expect(status()).toContain('2번째 줄은 그대로 두어도 됩니다.');
    await click(line(1)); await press('확인하기'); expect(status()).toContain('맞았습니다.'); expect(host.textContent).toContain('1번째 또는 3번째 줄을 고칩니다.');
    await press('실제로 실행해 보기'); expect(run).toHaveBeenCalledTimes(2); expect(host.textContent).toContain('고치기 전합계 150015001500'); expect(host.textContent).toContain('고친 뒤합계 4500'); expect(host.textContent).not.toContain('적힌 결과와 다릅니다');
  });
  it('코드 작성은 풀이 파일을 만들고 그 파일의 코드로 채점한다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ code, stdin }) => { const [a, b] = stdin.split('\n'); return ok(code.includes('a, b = b, a') ? `${b} ${a}\n` : `${a} ${b}\n`); });
    await mount(); const before = await session(); await question('두 값 바꾸기');
    await press('채점하기'); expect(host.textContent).toContain('먼저 풀이 파일을 열어'); expect(await answers()).toEqual({});
    await click(like(/PY-0108\.py 새로 열기/)); expect(editor.activeFile.name).toBe('PY-0108.py'); expect(editor.activeFile.content).toContain('여기에 두 값을');
    await press('채점하기'); expect(run).toHaveBeenCalledTimes(4); expect(run.mock.calls[0][0]).toMatchObject({ stdin: '사과\n배\n' }); expect(status()).toContain('테스트 4개 중 1개를 통과했습니다.'); expect(status()).toContain('바라는 출력');
    await act(async () => editor.onChangeContent(editor.activeFile.id, 'a = input()\nb = input()\na, b = b, a\nprint(a, b)')); await press('채점하기'); expect(status()).toContain('테스트 4개를 모두 통과했습니다.');
    expect(like(/PY-0108\.py 이어서 쓰기/)).toBeDefined(); const after = await session(); expect([after.stdin, after.testCases]).toEqual([before.stdin, before.testCases]); expect(after.grammar!.answers['PY-0108']).toMatchObject({ tries: 2, wrong: 1, last: 'right' });
  });
  it('시간 제한이나 컴파일 오류가 나면 남은 테스트를 실행하지 않고, 중단하면 기록하지 않는다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(ok('', { ok: false, terminatedReason: 'timeout', exitCode: null }));
    await mount(); await question('두 값 바꾸기'); await click(like(/새로 열기/)); await press('채점하기'); expect(run).toHaveBeenCalledOnce(); expect(status()).toContain('시간 제한을 넘겼습니다.');
    const before = await answers(); let finish!: (result: ExecutionResult) => void; run.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    vi.spyOn(RuntimeController.prototype, 'stop').mockImplementation(() => finish(ok('', { ok: false, terminatedReason: 'user' })));
    await press('채점하기'); expect(button('확인하는 중…').disabled).toBe(true); await press('중단'); expect(button('채점하기').disabled).toBe(false); expect(await answers()).toEqual(before); expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('이어 하기', () => {
  const book: GrammarBook = recordAnswer(recordAnswer({ version: 1, last: 'PY-01', read: { 'PY-01': 5 }, answers: {} }, 'PY-0101', true, 10), 'PY-0104', false, 20);
  it('저장한 기록으로 진도, 안 푼 문제와 다시 풀 문제를 보여 준다', async () => {
    await mount({ grammar: book }); expect(host.textContent).toContain(`맞힌 문제 1 / ${total}`); expect(host.textContent).toContain('설명 읽음');
    await click(like(/PY-0104$/)); expect(host.querySelector('input[aria-label="빈칸 1"]')).not.toBeNull(); await press('문제 목록');
    const rows = () => [...host.querySelectorAll('ul[aria-label="문제"] b')].map(el => el.textContent);
    expect(rows()).toEqual(['4. 글자를 수로']); await press('안 푼 문제'); expect(rows()).toHaveLength(first - 1); await press('전체'); expect(rows()).toHaveLength(first);
    await press('주제 목록'); await click(like(/이어서 하기/)); expect(rows()).toHaveLength(first - 1);
  });
  it('다른 화면에 다녀와도 쓰던 답과 자리를 남기고 저장하지는 않는다', async () => {
    await mount(); await question('이름표를 옮긴 뒤'); await input(host.querySelector('article textarea')!, '비밀 답');
    await press('학습 모드'); await openTopic(host, '문법', '변수와 자료형'); expect(host.querySelector<HTMLTextAreaElement>('article textarea')!.value).toBe('비밀 답');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 900)); }); expect(JSON.stringify(await db.loadWorkspaceState()) + JSON.stringify(localStorage)).not.toContain('비밀 답');
  });
  it('처음 맞힌 문제를 오늘의 학습에 더하되 일별 기록 자료는 바꾸지 않는다', async () => {
    await mount(); const before = (await session()).dailyLog; await question('이름표를 옮긴 뒤'); await input(host.querySelector('article textarea')!, '5 3'); await press('확인하기');
    await openFromHub(host, 'dashboard'); expect(host.textContent).toContain('오늘 1회'); await press('학습 목표와 일별 기록'); expect(host.textContent).toContain('문법 문제 1개');
    expect((await session()).dailyLog).toEqual(before);
  });
  it('기록을 지우기 전에 확인하고 다른 학습 기록은 남긴다', async () => {
    await mount({ grammar: book }); const before = await session(); await press('문법 기록 지우기'); await press('취소'); expect(await answers()).toEqual(book.answers);
    await press('문법 기록 지우기'); await press('기록 지우기'); const after = await session(); expect(after.grammar).toEqual({ version: 1, read: {}, answers: {} });
    expect([after.learningProgress, after.notebook, after.dailyLog]).toEqual([before.learningProgress, before.notebook, before.dailyLog]); expect(host.textContent).toContain(`맞힌 문제 0 / ${total}`);
  });
});
