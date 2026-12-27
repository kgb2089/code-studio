// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
import { guideLoaders } from '../src/learning/guides';

const load = async (id: string) => (await guideLoaders[id]()).default;
const last = async (id: string) => { const { walk } = await load(id); return { walk, steps: generateLearningSteps(id, walk.input) }; };
let root: Root, host: HTMLDivElement;
const guide = () => host.querySelector<HTMLElement>('section[aria-label="쉽게 배우기"]')!;
const press = (name: string, from: HTMLElement = guide()) => { const el = [...from.querySelectorAll('button')].find(each => each.getAttribute('aria-label') === name || each.textContent?.trim() === name); if (!el) throw new Error(name + ' 없음'); return act(async () => el.click()); };
const field = () => host.querySelector<HTMLInputElement>('.learning-input input')!.value;
const step = () => Number(host.querySelector<HTMLInputElement>('[aria-label="학습 단계 이동"]')!.value);
function Harness({ initial }: { initial: string }) {
  const [topicId, onSelectTopic] = React.useState(initial);
  return React.createElement(LearningPanel, { topicId, onSelectTopic, isFullscreen: false, onToggleFullscreen: () => {}, runPractice: vi.fn(), runPracticeOutput: vi.fn(), onCopyToEditor: vi.fn(), busy: false } as never);
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('28개 주제에 모두 쉽게 배우기가 있고 같은 예와 확인 문제를 되풀이하지 않는다', async () => {
  expect(Object.keys(guideLoaders)).toEqual(ALL_LEARNING_TOPICS.map(topic => topic.id));
  const guides = await Promise.all(Object.keys(guideLoaders).map(load));
  for (const list of [guides.map(item => item.easy.title), guides.flatMap(item => item.checks.map(check => check.ask))]) expect(new Set(list).size).toBe(list.length);
});
it('설명에 적은 횟수가 단계 그림에서 센 횟수와 같다', async () => {
  const bubble = await last('algo-bubble-sort'); expect(bubble.steps.at(-1)).toMatchObject({ comparisons: 6, swaps: 4 }); expect(bubble.walk.result).toContain('여섯 번 견주고 네 번 바꿨습니다');
  const selection = await last('algo-selection-sort'); expect(selection.steps.at(-1)).toMatchObject({ comparisons: 6, swaps: 3 }); expect(selection.walk.result).toContain('세 번 고르고 세 번 바꿨습니다');
  const insertion = await last('algo-insertion-sort'); expect(insertion.steps.at(-1)).toMatchObject({ moves: 5 }); expect(insertion.walk.result).toContain('다섯 번 밀었습니다');
  const queens = await last('algo-backtracking'); expect(queens.steps.filter(item => item.state.status === 'place')).toHaveLength(8); expect(queens.walk.result).toContain('퀸을 여덟 번만 놓아');
  expect(generateLearningSteps('algo-insertion-sort', '4, 3, 2, 1').at(-1)!.moves).toBe(6); expect(generateLearningSteps('algo-bubble-sort', '1, 2, 3, 4').at(-1)!.comparisons).toBe(3);
});
it.each([['algo-bubble-sort', 3, '5, 1, 4, 2', 6], ['algo-recursion', 5, '3', 4], ['algo-dfs', 4, '0-1, 0-2, 1-3, 2-3, 3-4 | start 0', 5], ['algo-dp', 3, 'cap 4 | 1:2, 2:3, 3:4', 8], ['algo-backtracking', 9, '4', 30]] as const)('%s의 예를 단계 그림에서 연다', async (id, row, input, at) => {
  await act(async () => root.render(React.createElement(Harness, { initial: id }))); await act(async () => { await load(id); });
  await press('따라가기'); await press(`${row}번을 그림으로 보기`); expect([field(), step()]).toEqual([input, at]); expect(host.querySelector('[role=alert]')).toBeNull();
});
it('작은 번호부터 가는 설명에 맞춰 큰 이웃부터 보기를 끈다', async () => {
  await act(async () => root.render(React.createElement(Harness, { initial: 'algo-dfs' }))); await act(async () => { await load('algo-dfs'); });
  await press('큰 번호부터', host);
  await press('따라가기'); await press('2번을 그림으로 보기'); expect(host.querySelector('.learning-canvas')!.textContent).toContain('방문 순서 · 0 → 1 → 3');
});
