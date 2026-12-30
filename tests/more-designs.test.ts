// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import greedy from '../src/learning/guides/greedy';
import { huffmanCodes, huffmanHint, huffmanInput, huffmanSteps, inputRules, matrixHint, matrixInput, matrixSteps, type ForestState, type HuffNode, type MatrixState } from '../src/learning/moreDesigns';
import { emptyProgress, readProgress, recordProgress } from '../src/learning/progress';
import { loadTopic } from '../src/learning/topicProblems';

/** 정해진 차례로 나오는 임의의 수 */
const dice = (seed: number) => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const sum = (list: readonly number[]) => list.reduce((total, value) => total + value, 0);
const letters = [...'ABCDEFGH'];

describe('허프만 코드의 단계', () => {
  const inputs = Array.from({ length: 80 }, (_, i) => { const next = dice(i + 7); return letters.slice(0, 2 + Math.floor(next() * 7)).map(name => `${name}:${1 + Math.floor(next() * [3, 9, 200][i % 3])}`).join(', '); });
  /** 길이의 모든 짝에서 크래프트 부등식을 지키는 가장 작은 비트 수 */
  const least = (weights: readonly number[]) => { const sorted = [...weights].sort((a, b) => b - a), n = sorted.length; let best = Infinity; const go = (i: number, used: number, from: number, bits: number) => { if (used > 2 ** (n - 1) || bits >= best) return; if (i === n) { best = bits; return; } for (let length = from; length < n; length++) go(i + 1, used + 2 ** (n - 1 - length), length, bits + sorted[i] * length); }; go(0, 0, 1, 0); return best; };
  it('어떤 횟수든 비트 수가 가장 적고, 어떤 코드도 다른 코드의 앞부분이 아니다', () => {
    for (const input of inputs) {
      const steps = huffmanSteps(input), { trees, codes } = steps.at(-1)!.state as unknown as ForestState; expect(trees).toHaveLength(1); expect(codes!.map(([name]) => name).sort()).toEqual(letters.slice(0, codes!.length));
      const total = sum(codes!.map(([, code, weight]) => code.length * weight)); expect(total, input).toBe(least(codes!.map(([, , weight]) => weight))); expect(steps.at(-1)!.description).toContain(`모두 ${total}비트`);
      for (const [name, code] of codes!) for (const [other, longer] of codes!) if (name !== other) expect(longer.startsWith(code)).toBe(false);
    }
  });
  it('단계마다 나무는 횟수의 차례로 놓이고, 맨 앞의 둘을 합친다', () => {
    const weight = (tree: HuffNode): number => tree.name ? tree.weight : weight(tree.left!) + weight(tree.right!);
    for (const input of inputs) {
      const steps = huffmanSteps(input), n = huffmanInput(input)!.length; expect(steps).toHaveLength(2 * n + 2);
      steps.slice(1).forEach((step, i, list) => { const { trees, active } = step.state as unknown as ForestState; trees.forEach((tree, at) => { expect(weight(tree)).toBe(tree.weight); if (at) expect(trees[at - 1].weight).toBeLessThanOrEqual(tree.weight); });
        if (active.length === 2) { expect(active).toEqual([0, 1]); const next = list[i + 1].state as unknown as ForestState, joined = next.trees[next.active[0]]; expect([joined.left, joined.right]).toEqual(trees.slice(0, 2)); // 값이 같으면 먼저 만든 것 뒤에 놓는다.
          expect(next.trees.slice(next.active[0] + 1).every(tree => tree.weight > joined.weight)).toBe(true); } });
    }
  });
  it('글자와 횟수의 모양을 확인한다', () => {
    expect(huffmanInput(' 가:3,나 : 12 ')).toEqual([{ name: '가', weight: 3 }, { name: '나', weight: 12 }]); expect(huffmanCodes({ weight: 1, name: 'A' })).toEqual([['A', '', 1]]);
    for (const bad of ['', 'A:1', 'A:1, A:2', 'A:0, B:1', 'AB:1, C:2', 'A:1000, B:1', 'A:1; B:2', 'A:1,,B:2', [...'ABCDEFGHI'].map(name => name + ':1').join(',')]) expect(huffmanInput(bad), bad).toBeUndefined();
    expect(huffmanSteps('엉뚱한 값').at(-1)!.description).toContain('89비트');
  });
});

describe('모든 쌍 최단 경로의 단계', () => {
  const inputs = Array.from({ length: 80 }, (_, i) => { const next = dice(i + 3), n = 2 + Math.floor(next() * 4), seen = new Set<string>(), out: string[] = []; for (let k = 0; k < n * 3; k++) { const u = Math.floor(next() * n), v = Math.floor(next() * n); if (u !== v && !seen.has(u + '-' + v)) { seen.add(u + '-' + v); out.push(`${u}-${v}:${1 + Math.floor(next() * 20)}`); } } return out.join(', ') || '0-1:1'; });
  it('끝나면 출발점마다 따로 구한 최단 거리와 같다', () => {
    for (const input of inputs) {
      const { dist, edges } = matrixSteps(input).at(-1)!.state as unknown as MatrixState;
      dist.forEach((row, from) => { const far = dist.map((_, i) => i === from ? 0 : Infinity); for (let i = 0; i < far.length; i++) for (const [u, v, w] of edges) far[v] = Math.min(far[v], far[u] + w); expect(row, input).toEqual(far.map(value => value === Infinity ? null : value)); });
    }
  });
  it('한 단계에 한 칸만 고치고, 고친 칸은 거쳐 가는 두 칸의 합이다', () => {
    for (const input of inputs) {
      const steps = matrixSteps(input).map(step => step.state as unknown as MatrixState);
      steps.slice(1).forEach(({ dist, via, cell, changed }, i) => { const before = steps[i].dist, different = dist.flatMap((row, u) => row.flatMap((value, v) => value === before[u][v] ? [] : [[u, v]])); expect(different).toEqual(changed ? [cell] : []); if (cell) { const [u, v] = cell, through = before[u][via!]! + before[via!][v]!; expect(changed).toBe(before[u][v] === null || through < before[u][v]!); if (changed) expect(dist[u][v]).toBe(through); } });
      const order = steps.flatMap(({ via, cell }) => via !== undefined && !cell ? [via] : []); expect(order).toEqual(steps[0].dist.map((_, k) => k));
    }
  });
  it('길의 모양을 확인하고, 갈 수 없는 쌍의 수를 말해 준다', () => {
    expect(matrixInput(' 0-1:4 ,1 - 2: 5')).toEqual([[0, 1, 4], [1, 2, 5]]); expect(matrixSteps('0-1:4, 1-2:5').at(-1)!.description).toContain('∞로 남은 3칸');
    for (const bad of ['', '0-0:1', '0-5:1', '0-1:0', '0-1:100', '0-1', '0-1:1, 0-1:2', '0-1:-3', 'a-b:1', '0-1:1,']) expect(matrixInput(bad), bad).toBeUndefined();
  });
});

it('두 주제는 정해진 자리에 있고 문제가 열 개씩 있다', async () => {
  const ids = ALL_LEARNING_TOPICS.map(topic => topic.id); expect(ids.slice(-7)).toEqual(['algo-dijkstra', 'algo-dp', 'algo-floyd-warshall', 'algo-greedy', 'algo-huffman', 'algo-backtracking', 'algo-branch-and-bound']);
  for (const id of ['algo-floyd-warshall', 'algo-huffman']) expect(await loadTopic(id)).toHaveLength(10);
  for (const topic of ALL_LEARNING_TOPICS) { const rule = inputRules[topic.visualKind]; if (rule) expect(rule.read(topic.defaultInput), topic.id).toBeTruthy(); }
});
it('진도는 저장한 그대로 읽고, 받을 수 없는 입력은 버린다', () => {
  const at = { step: 3, language: 'python' as const }, saved = recordProgress(recordProgress(emptyProgress, 'algo-huffman', { ...at, input: 'A:3, B:4, C:5' }, 'steps', 1000), 'algo-floyd-warshall', { ...at, input: '0-1:3, 1-2:4' }, 'code', 2000);
  expect(readProgress(JSON.parse(JSON.stringify(saved)), true)).toEqual(saved);
  for (const [id, input] of [['algo-huffman', 'A:3'], ['algo-floyd-warshall', '0-9:1']]) expect(() => readProgress(recordProgress(saved, id, { ...at, input }, undefined, 3000), true)).toThrow('학습 진도');
});
it('부분 배낭의 예가 계산과 맞는다', () => {
  const { table, text } = greedy.more![0], items = table!.slice(1).map(row => row.slice(1).map(cell => parseInt(cell))), all = text.join(' ');
  for (const [weight, value, each] of items) expect(each).toBe(value / weight);
  let room = 10, part = 0; for (const [weight, , each] of [...items].sort((x, y) => y[2] - x[2])) { const take = Math.min(room, weight); part += take * each; room -= take; } expect(all).toContain(`**${part}만 원**`);
  const whole = Math.max(...Array.from({ length: 8 }, (_, mask) => items.filter((_, i) => mask >> i & 1)).filter(set => sum(set.map(item => item[0])) <= 10).map(set => sum(set.map(item => item[1])))); expect(all).toContain(`담으면 ${whole}만 원입니다`);
});

describe('화면', () => {
  let root: Root, host: HTMLElement;
  const input = () => host.querySelector<HTMLInputElement>('input[type=text]')!, button = (name: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === name || el.getAttribute('aria-label') === name)!, figure = () => host.querySelector('svg[role=img]')!.getAttribute('aria-label')!;
  const show = (topicId: string) => act(async () => root.render(React.createElement(LearningPanel, { key: topicId, topicId, isFullscreen: false, onToggleFullscreen() {}, onSelectTopic() {}, onCopyToEditor() {}, runPractice: vi.fn(), busy: false } as unknown as React.ComponentProps<typeof LearningPanel>)));
  const put = async (value: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), value); input().dispatchEvent(new Event('input', { bubbles: true })); }); await act(async () => button('적용').click()); };
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
  it('나무 그림은 나무와 코드를 말로도 알려 주고, 잘못된 값은 까닭을 말한다', async () => {
    await show('algo-huffman'); expect(figure()).toBe('나무 6그루. A 15. B 4. C 3. D 8. E 6. F 2'); await put('A:1, B:2');
    for (let i = 0; i < 5; i++) await act(async () => button('다음 단계').click()); expect(figure()).toBe('나무 1그루. 3의 왼쪽은 A 1, 오른쪽은 B 2. 코드 A 0, B 1');
    await put('A:1'); expect(host.textContent).toContain(huffmanHint); expect(figure()).toContain('코드 A 0');
  });
  it('거리표는 줄마다 말로 알려 주고, 잘못된 길은 까닭을 말한다', async () => {
    await show('algo-floyd-warshall'); expect(figure()).toContain('0번에서 0, 9, 2, ∞'); await put('0-1:3'); expect(figure()).toBe('거리표. 0번에서 0, 3. 1번에서 ∞, 0'); await put('0-7:3'); expect(host.textContent).toContain(matrixHint);
  });
  it('그리디의 쉬운 예 아래에 부분 배낭의 표가 있다', async () => {
    await show('algo-greedy'); for (let i = 0; i < 100 && !host.querySelector('table'); i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    const table = [...host.querySelectorAll('table')].find(el => el.textContent!.includes('1 kg에'))!; expect(table.querySelectorAll('tbody tr')).toHaveLength(3); expect(table.querySelectorAll('th[scope=col]')).toHaveLength(4);
  });
});
