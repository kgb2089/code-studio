// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { emptyProgress, type LearningProgress } from '../src/learning/progress';
import { guideLoaders } from '../src/learning/guides';

let root: Root, host: HTMLDivElement, progress: LearningProgress;
const logged = vi.fn(), noted = vi.fn();
const guide = () => host.querySelector<HTMLElement>('section[aria-label="쉽게 배우기"]')!;
const button = (name: string, from: HTMLElement = guide()) => [...from.querySelectorAll('button')].find(el => el.getAttribute('aria-label') === name || el.textContent?.trim() === name)!;
const press = (name: string, from?: HTMLElement) => { const el = button(name, from); if (!el) throw new Error(name + ' 없음 · ' + guide()?.textContent?.slice(0, 200)); return act(async () => el.click()); };
const field = () => host.querySelector<HTMLInputElement>('.learning-input input')!.value;
const step = () => Number(host.querySelector<HTMLInputElement>('[aria-label="학습 단계 이동"]')!.value);
function Harness({ initial }: { initial: string }) {
  const [topicId, onSelectTopic] = React.useState(initial), [saved, setProgress] = React.useState(emptyProgress); progress = saved;
  return React.createElement(LearningPanel, { topicId, onSelectTopic, progress: saved, setProgress, setDailyLog: logged, setNotebook: noted, isFullscreen: false, onToggleFullscreen: () => {},
    runPractice: vi.fn(), runPracticeOutput: vi.fn(), onCopyToEditor: vi.fn(), busy: false } as never);
}
async function render(initial: string) {
  await act(async () => root.render(React.createElement(Harness, { initial }))); await act(async () => { await guideLoaders[initial]?.().catch(() => {}); });
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

it('쉬운 예부터 보여 주고 이어 보기로 끝까지 간다', async () => {
  await render('ds-stack'); expect(guide().textContent).toContain('쌓아 올린 접시'); expect(guide().textContent).not.toMatch(/\*\*|`/); const seen = [];
  for (const name of ['따라가기', '용어', '비교', '실수', '확인']) { await press('이어 보기 · ' + name); expect(button(name).getAttribute('aria-pressed')).toBe('true'); seen.push(guide().textContent!); }
  expect(seen[1]).toContain('후입선출'); expect(seen[2]).toContain('큐 보기'); expect(seen[4]).toContain('기록하지 않습니다'); expect(guide().textContent).not.toContain('이어 보기');
});
it('따라가기의 그림은 예를 단계 그림에 넣고 그 단계로 간다', async () => {
  await render('ds-stack'); await press('따라가기'); await press('2번을 그림으로 보기');
  expect([field(), step()]).toEqual(['push 1, push 2, push 3, pop, push 4, pop', 4]); expect(host.querySelector('.learning-canvas')!.textContent).toContain('2← TOP'); expect(document.activeElement).toBe(host.querySelector('.learning-canvas'));
  await press('이 예를 그림으로 처음부터 보기'); expect(step()).toBe(0); await press('기본 입력으로 복원', host); expect(field()).toBe('push 10, push 20, push 30, pop, push 40, pop');
});
it('확인 문제는 고른 답을 알려 주고 진도와 기록을 바꾸지 않는다', async () => {
  await render('ds-queue'); await press('확인'); const before = JSON.stringify(progress);
  await press('5, 8'); expect(guide().textContent).toContain('다시 골라 보세요.'); expect(guide().textContent).not.toContain('먼저 온 5와 6이'); expect(button('그림으로 확인하기')).toBeUndefined();
  await press('7, 8'); expect(guide().textContent).toContain('맞았습니다.먼저 온 5와 6이'); expect(JSON.stringify(progress)).toBe(before); expect(logged).not.toHaveBeenCalled(); expect(noted).not.toHaveBeenCalled();
  await press('그림으로 확인하기'); expect(field()).toBe('enq 5, enq 6, enq 7, deq, deq, enq 8'); expect(step()).toBe(6); expect(Object.keys(progress.topics['ds-queue'].completed)).toEqual([]);
});
it('비교에서 다른 주제로 가면 그 주제의 쉬운 예부터 보여 준다', async () => {
  await render('ds-stack'); await press('비교'); await press('큐 보기'); await act(async () => { await guideLoaders['ds-queue'](); });
  expect(host.querySelector<HTMLSelectElement>('[aria-label="학습 주제 선택"]')!.value).toBe('ds-queue'); expect(guide().textContent).toContain('매표소 앞의 줄'); expect(button('쉬운 예').getAttribute('aria-pressed')).toBe('true');
});
it('설명을 불러오지 못하면 알리고 다시 시도한다. 단계 그림은 그대로 쓴다', async () => {
  const load = guideLoaders['ds-heap']; guideLoaders['ds-heap'] = vi.fn().mockRejectedValueOnce(new Error('연결 없음')).mockImplementation(load);
  try { await act(async () => root.render(React.createElement(Harness, { initial: 'ds-heap' }))); expect(guide().textContent).toContain('불러오지 못했습니다'); expect(field()).toBe('30, 15, 40, 10, 25, 5, 20');
    await press('설명 다시 불러오기'); await act(async () => { await load(); }); expect(guide().textContent).toContain('응급실'); } finally { guideLoaders['ds-heap'] = load; }
});
