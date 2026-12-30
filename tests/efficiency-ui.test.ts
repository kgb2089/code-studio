// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { jumpPart } from './hub-tools';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { efficiencies, efficiencyOf } from '../src/learning/efficiency';
import { guessOptions, short, ticksTo, times, withJosa } from '../src/learning/efficiency/analysis';
import { expectedLines } from '../src/learning/efficiency/types';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, FileNode } from '../src/types/ide';

let editor: { activeFile: FileNode };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const lab = () => host.querySelector<HTMLElement>('section.efficiency')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const choose = (label: string, value: string) => act(async () => {
  const el = host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!;
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
const rows = () => [...lab().querySelectorAll('tbody tr')].map(row => [...row.children].map(cell => cell.textContent));
const cases = () => [...lab().querySelectorAll('[aria-label="입력과 방법"] button')].map(el => el.querySelector('b')!.textContent);
const guesses = () => [...lab().querySelectorAll('[aria-label="다음 횟수 예측"] button')].map(el => el.textContent);
const result = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1234, ...extra });
const open = async (topic: string) => { await choose('학습 주제 선택', topic); await jumpPart(host, 'efficiency'); await vi.waitFor(() => { if (!lab()) throw new Error('아직'); }, { timeout: 5000 }); await act(async () => {}); };

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session);
  host = document.createElement('div'); document.body.appendChild(host);
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
  await click(button('학습 모드'));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('알고리즘 주제에서만 나오고 열었을 때만 그린다', async () => {
  await choose('학습 주제 선택', 'ds-stack');
  expect(host.textContent).not.toContain('효율 분석'); expect(host.querySelector('option[value="efficiency"]')).toBeNull();
  await choose('학습 주제 선택', 'algo-dfs');
  expect(host.textContent).toContain('효율 분석'); expect(lab()).toBeNull();
  await open('algo-dfs');
  expect(lab().getAttribute('aria-label')).toBe('DFS 효율 분석'); expect(lab().querySelector('svg[role=img]')!.getAttribute('aria-label')).toContain('이웃 확인 횟수 그래프');
});

it('크기를 하나씩 늘리고, 다음 횟수를 맞혀 본다', async () => {
  await open('algo-bubble-sort');
  expect(rows().map(row => row.slice(0, 2))).toEqual([['8', '28'], ['16', '120'], ['32', '496']]);
  expect(cases()).toEqual(['496', '31', '496']); expect(lab().textContent).toContain('거꾸로 된 입력의 선은 값이 같아 겹쳐 있습니다');
  expect(lab().textContent).toContain('N이 16에서 32로 2.0배가 될 때 비교는 4.1배가 됐습니다. n²대로라면 4.0배입니다.');
  expect(guesses()).toContain('2,016번');
  await click(button('2,016번', lab()));
  expect(lab().querySelector('[role=status]')!.textContent).toBe('맞았습니다. N이 32에서 64로 커지자 4.1배가 됐습니다.'); expect(rows()).toHaveLength(4);
  await click([...lab().querySelectorAll<HTMLElement>('[aria-label="다음 횟수 예측"] button')][0]);
  expect(lab().querySelector('[role=status]')!.textContent).toContain('답은 8,128번입니다.');
  await click(button('N을 256으로 늘리기', lab()));
  expect(rows()).toHaveLength(6); expect(button('N을 256으로 늘리기', lab())).toBeUndefined();
  await click(button('작은 크기부터 다시 보기', lab())); expect(rows()).toHaveLength(3);
  await click(button('끝까지 늘리기', lab())); expect(rows().at(-1)).toEqual(['256', '32,640', '4.0배', '4.0배']);
});

it('입력과 세는 것을 바꾸고 다른 정렬과 견준다', async () => {
  await open('algo-merge-sort');
  await click(button('추가 공간', lab())); expect(rows().map(row => row[1])).toEqual(['8', '16', '32']); expect(lab().textContent).toContain('점선은 n의 모양입니다.');
  await click(button('비교', lab()));
  await choose('다른 주제와 견주기', 'algo-insertion-sort');
  expect(rows()[2]).toEqual(['32', '117', '2.6배', '2.5배', '282']); expect(lab().querySelectorAll('svg g[data-line]')).toHaveLength(2);
  await click([...lab().querySelectorAll<HTMLElement>('[aria-label="입력과 방법"] button')][1]);
  expect(rows()[2]).toEqual(['32', '80', '2.5배', '2.5배', '31']);
  await click(button('로그 눈금', lab())); expect(button('로그 눈금', lab()).getAttribute('aria-pressed')).toBe('true');
  await choose('다른 주제와 견주기', ''); expect(lab().querySelectorAll('svg g[data-line]')).toHaveLength(3);
});

it('횟수가 0이거나 식이 없어도 그린다', async () => {
  await open('algo-quick-sort');
  await click(button('대입', lab())); await click([...lab().querySelectorAll<HTMLElement>('[aria-label="입력과 방법"] button')][1]);
  expect(rows().map(row => row[2])).toEqual(['–', '–', '–']); expect(guesses()).toEqual([]);
  await click(button('로그 눈금', lab())); expect(lab().querySelector('svg.efficiency-chart')!.innerHTML).not.toMatch(/NaN|Infinity/);
  await open('algo-backtracking');
  await click([...lab().querySelectorAll<HTMLElement>('[aria-label="입력과 방법"] button')][1]);
  expect(lab().textContent).toContain('맞는 간단한 식이 없어'); expect(lab().querySelector('[data-line=theory]')).toBeNull();
});

it('실제 실행의 횟수를 대조하고 두 언어의 시간을 참고로 보여 준다', async () => {
  await open('algo-dp');
  const item = efficiencyOf('algo-dp')!, lines = expectedLines(item).join('\n') + '\n';
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(result(lines));
  await click(button('실행해 횟수 확인', lab()));
  expect(run.mock.calls[0][0]).toMatchObject({ language: 'python', code: item.code('python') });
  expect(lab().textContent).toContain('Python 실행 일치 · 횟수 30개'); expect(lab().textContent).toContain('걸린 시간 · Python 1,234ms');
  await click(button('C17 코드', lab())); run.mockResolvedValue(result(lines, { language: 'c', executionTimeMs: 7 }));
  await click(button('실행해 횟수 확인', lab())); expect(lab().textContent).toContain('Python과 C17 실행 일치'); expect(lab().textContent).toContain('Python 1,234ms, C17 7ms');
  run.mockResolvedValue(result(lines.replace('369511', '1'), { language: 'c' }));
  await click(button('실행해 횟수 확인', lab())); expect(lab().querySelector('[role=alert]')!.textContent).toContain('표와 다릅니다');
  run.mockResolvedValue(result('', { ok: false })); await click(button('실행해 횟수 확인', lab())); expect(lab().querySelector('[role=alert]')!.textContent).toContain('실행하지 못했습니다');
  run.mockRejectedValue(new Error('x')); await click(button('실행해 횟수 확인', lab())); expect(lab().querySelector('[role=alert]')!.textContent).toContain('받지 못했습니다');
  await click(button('코드를 편집기로 복사', lab())); await act(async () => { await (await db.getDB()).get('meta', 'session'); }); expect(editor.activeFile.name).toBe('dp-efficiency.c'); expect(editor.activeFile.content).toBe(item.code('c'));
});

it('보기, 눈금과 조사를 바르게 만든다', () => {
  for (const item of efficiencies) for (const variant of item.variants) item.metrics.forEach((_, k) => {
    const counts = item.sizes.map(n => item.count(variant.id, n)[k]);
    for (let at = 3; at < item.sizes.length; at++) { const options = guessOptions(item.sizes, at, counts); if (!counts[at] || !counts[at - 1]) { expect(options).toEqual([]); continue; } expect(options).toContain(counts[at]); expect(options.length).toBeGreaterThan(2); expect(new Set(options).size).toBe(options.length); expect(options).toEqual([...options].sort((a, b) => a - b)); }
    const top = Math.max(...counts); for (const log of [false, true]) { const ticks = ticksTo(top, log); expect(ticks.at(-1)).toBeGreaterThanOrEqual(top); expect(ticks.length).toBeLessThan(9); expect(ticks.every(Number.isInteger)).toBe(true); }
  });
  expect([short(9999), short(32640), short(400000)]).toEqual(['9,999', '3.26만', '40만']); expect([times(4.02), times(1), times(14.4), times(1.1)]).toEqual(['4.0배', '1.00배', '14배', '1.10배']);
  expect(['16', '32', '64', '128', '256', '512', '1,024', '10', '7'].map(n => withJosa(n, '으로'))).toEqual(['16으로', '32로', '64로', '128로', '256으로', '512로', '1,024로', '10으로', '7로']);
  expect(['비교', '살펴본 칸'].map(text => withJosa(text, '은는'))).toEqual(['비교는', '살펴본 칸은']);
});
