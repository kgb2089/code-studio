// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
import { bucketHint, bucketInput, halves, radixSteps, shellSteps, type BucketState } from '../src/learning/moreSorts';
import { emptyProgress, readProgress, recordProgress } from '../src/learning/progress';
import { loadTopic } from '../src/learning/topicProblems';

const rising = (list: readonly number[]) => [...list].sort((a, b) => a - b);
/** 정해진 차례로 나오는 임의의 수 */
const dice = (seed: number) => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const lines = Array.from({ length: 120 }, (_, i) => { const next = dice(i + 1); return Array.from({ length: 1 + Math.floor(next() * 8) }, () => Math.floor(next() * [10, 100, 1000][i % 3])); });

describe('셸 정렬의 단계', () => {
  it('간격은 절반씩 줄고 마지막은 1이다', () => { expect(halves(8)).toEqual([4, 2, 1]); expect(halves(7)).toEqual([3, 1]); expect(halves(1)).toEqual([]); });
  it('어떤 줄이든 정렬하고, 간격을 마칠 때마다 그 간격으로 정렬되어 있다', () => {
    for (const line of lines) {
      const steps = shellSteps(line.join(', ')), at = (i: number) => steps[i].state!.values as number[]; expect(at(0)).toEqual(line); expect(steps.at(-1)!.state!.values).toEqual(rising(line));
      const starts = steps.flatMap((step, i) => /^간격 \d+:/.test(step.description) ? [i] : []); expect(starts).toHaveLength(halves(line.length).length);
      halves(line.length).forEach((gap, k) => { const after = at(starts[k + 1] ?? steps.length - 1); expect(after.every((value, i) => i < gap || after[i - gap] <= value)).toBe(true); });
    }
  });
  it('비교와 이동을 센 수가 직접 세어 본 것과 같다', () => {
    for (const line of lines) {
      const a = [...line]; let comparisons = 0, moves = 0;
      for (const gap of halves(a.length)) for (let i = gap; i < a.length; i++) for (let j = i; j >= gap; j -= gap) { comparisons++; if (a[j - gap] <= a[j]) break; [a[j], a[j - gap]] = [a[j - gap], a[j]]; moves++; }
      expect(shellSteps(line.join(' ')).at(-1)).toMatchObject({ comparisons, moves });
    }
  });
  it('값이 하나면 바로 끝낸다', () => expect(shellSteps('5')).toHaveLength(1));
});

describe('기수 정렬의 단계', () => {
  it('견주지 않고 정렬하고, 통의 값은 언제나 넣은 차례다', () => {
    for (const line of lines) {
      const steps = radixSteps(line.join(', ')), rounds = String(Math.max(...line)).length; expect(steps).toHaveLength(2 + rounds * (line.length + 1)); expect(steps.at(-1)!.state!.values).toEqual(rising(line)); expect(steps.at(-1)).toMatchObject({ moves: rounds * line.length * 2 }); expect(steps.every(step => step.comparisons === undefined)).toBe(true);
      for (const step of steps) { const { values, buckets, place } = step.state as unknown as BucketState; expect(buckets).toHaveLength(10); buckets.forEach((list, digit) => { const same = values.filter(value => Math.floor(value / place) % 10 === digit); expect(list).toEqual(same.slice(0, list.length)); }); }
    }
  });
  it('한 바퀴를 마치면 끝자리들만 보았을 때 정렬되어 있다', () => {
    const steps = radixSteps('802, 2, 24, 66, 124').filter(step => step.description.startsWith('0번 통부터')); expect(steps).toHaveLength(3);
    steps.forEach((step, i) => { const cut = (step.state!.values as number[]).map(value => value % 10 ** (i + 1)); expect(cut).toEqual(rising(cut)); });
  });
  it('0부터 999까지의 정수를 열 개까지 받는다', () => {
    expect(bucketInput('0, 999 5')).toEqual([0, 999, 5]); for (const bad of ['', '1000', '-1', '1.5', '1,,2', 'a', Array(11).fill(1).join(' ')]) expect(bucketInput(bad), bad).toBeUndefined();
    expect(generateLearningSteps('algo-radix-sort', '엉뚱한 값').length).toBeGreaterThan(5);
  });
});

it('셸 정렬은 삽입 정렬 뒤에, 기수 정렬은 힙 정렬 뒤에 있고 문제가 열 개씩 있다', async () => {
  const ids = ALL_LEARNING_TOPICS.map(topic => topic.id), after = (id: string) => ids[ids.indexOf(id) + 1]; expect(ids).toHaveLength(34); expect(after('algo-insertion-sort')).toBe('algo-shell-sort'); expect(after('algo-heap-sort')).toBe('algo-radix-sort');
  for (const id of ['algo-shell-sort', 'algo-radix-sort']) expect(await loadTopic(id)).toHaveLength(10);
});
it('진도는 저장한 그대로 읽고, 받을 수 없는 입력이나 단계는 바로잡는다', () => {
  const position = { input: '12, 7, 305', step: 4, language: 'c' as const }, old = recordProgress(emptyProgress, 'algo-heap-sort', { ...position, input: '3, 1, 2' }, 'code', 1000);
  const saved = recordProgress(recordProgress(old, 'algo-radix-sort', position, 'steps', 2000), 'algo-shell-sort', { ...position, step: 999 }, undefined, 3000), read = readProgress(JSON.parse(JSON.stringify(saved)), true);
  expect(read.topics['algo-radix-sort']).toEqual(saved.topics['algo-radix-sort']); expect(read.topics['algo-heap-sort']).toEqual(old.topics['algo-heap-sort']); expect(read.topics['algo-shell-sort'].step).toBe(shellSteps(position.input).length - 1);
  const broken = recordProgress(old, 'algo-radix-sort', { ...position, input: '12, 1000' }, undefined, 2000); expect(Object.keys(readProgress(broken).topics)).toEqual(['algo-heap-sort']); expect(() => readProgress(broken, true)).toThrow('학습 진도');
});

describe('화면', () => {
  let root: Root, host: HTMLElement;
  const input = () => host.querySelector<HTMLInputElement>('input[type=text], input:not([type])')!, button = (name: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === name || el.getAttribute('aria-label') === name)!;
  const show = (topicId: string) => act(async () => root.render(React.createElement(LearningPanel, { key: topicId, topicId, isFullscreen: false, onToggleFullscreen() {}, onSelectTopic() {}, onCopyToEditor() {}, runPractice: vi.fn(), busy: false } as unknown as React.ComponentProps<typeof LearningPanel>)));
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
  it('통 그림은 줄과 통에 든 값을 말로도 알려 준다', async () => {
    await show('algo-radix-sort'); const figure = () => host.querySelector('svg[role=img][aria-label^="줄 "]')!;
    expect(figure().getAttribute('aria-label')).toBe('줄 53, 204, 7, 431, 126, 84, 350, 62. 통이 모두 비어 있음'); expect(host.querySelector('[aria-label="정렬 연산 비교"]')).toBeNull();
  });
  it('받을 수 없는 값은 까닭을 알려 주고 그림을 바꾸지 않는다', async () => {
    await show('algo-radix-sort'); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), '12, 1000'); input().dispatchEvent(new Event('input', { bubbles: true })); }); await act(async () => button('적용').click());
    expect(host.textContent).toContain(bucketHint); expect(host.querySelector('svg[role=img]')!.getAttribute('aria-label')).toContain('줄 53, 204');
  });
  it('셸 정렬은 막대로 보이고, 여섯 정렬의 비교에는 넣지 않는다', async () => {
    await show('algo-shell-sort'); expect(host.textContent).toContain('셸 정렬 시작'); expect(host.textContent).not.toContain('여섯 정렬 연산 비교'); expect(host.querySelector('[aria-label="정렬 연산 비교"]')).toBeNull();
    await show('algo-heap-sort'); expect(host.querySelector('[aria-label="정렬 연산 비교"]')).toBeTruthy();
  });
});
