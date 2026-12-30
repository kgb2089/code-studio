// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { boundHint, boundInput, boundOf, boundSteps, defaultBound, type BoundState } from '../src/learning/branchBound';
import array from '../src/learning/guides/array';
import hashTable from '../src/learning/guides/hashTable';
import linearSearch from '../src/learning/guides/linearSearch';
import { freeAtFirst, polyHint, polyInput, polySteps, polyText, type PolyState, type Term } from '../src/learning/polynomial';
import { emptyProgress, readProgress, recordProgress } from '../src/learning/progress';
import { loadTopic } from '../src/learning/topicProblems';

/** 정해진 차례로 나오는 임의의 수 */
const dice = (seed: number) => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const sum = (list: readonly number[]) => list.reduce((total, value) => total + value, 0);

describe('다항식 더하기와 가용 공간의 단계', () => {
  const inputs = Array.from({ length: 120 }, (_, i) => { const next = dice(i + 5), side = () => { const terms: string[] = []; for (let exp = 6; exp >= 0; exp--) if (terms.length < 5 && next() < 0.5) terms.push(`${Math.floor(next() * 4 + 1) * (next() < 0.5 ? -1 : 1)}:${exp}`); return terms.join(', ') || '1:0'; }; return side() + ' | ' + side(); });
  it('결과는 차수마다 계수를 더한 것과 같고 0인 항은 없다', () => {
    for (const input of inputs) {
      const [a, b] = polyInput(input)!, { c } = polySteps(input).at(-1)!.state as unknown as PolyState, all = [...a, ...b];
      const expected = Array.from({ length: 7 }, (_, i) => 6 - i).map(exp => ({ exp, coef: sum(all.filter(term => term.exp === exp).map(term => term.coef)) })).filter(term => term.coef);
      expect(c.map(({ coef, exp }) => ({ coef, exp })), input).toEqual(expected);
    }
  });
  it('빈 노드를 먼저 쓰고, 돌려준 뒤의 수까지 맞는다', () => {
    for (const input of inputs) {
      const states = polySteps(input).map(step => step.state as unknown as PolyState), [a, b] = polyInput(input)!;
      for (const { c, free, made, returned } of states) { expect(made).toBe(Math.max(0, c.length - freeAtFirst)); expect(c.map(term => term.reused)).toEqual(c.map((_, i) => i < freeAtFirst)); expect(free).toBe(Math.max(0, freeAtFirst - c.length) + (returned ? a.length + b.length : 0)); }
      expect(states.filter(state => state.returned)).toHaveLength(1); expect(states.at(-1)!.returned).toBe(true);
    }
  });
  it('식을 사람이 읽는 모양으로 적고, 받을 수 없는 식을 가른다', () => {
    const terms = (list: number[][]): Term[] => list.map(([coef, exp]) => ({ coef, exp }));
    expect([[[3, 2], [-1, 1], [7, 0]], [[-1, 12]], [[1, 0]], []].map(list => polyText(terms(list)))).toEqual(['3x² - x + 7', '-x¹²', '1', '0']);
    for (const bad of ['', '3:2', '3:2 |', '3:2 | 1:0 | 1:1', '0:2 | 1:0', '3:2, 1:2 | 1:0', '3:1, 1:2 | 1:0', '100:1 | 1:0', '3:-1 | 1:0', '5:5, 4:4, 3:3, 2:2, 1:1, 1:0 | 1:0']) expect(polyInput(bad), bad).toBeUndefined();
  });
});

describe('한정 분기의 단계', () => {
  const inputs = Array.from({ length: 150 }, (_, i) => { const next = dice(i + 11), n = 2 + i % 3; return `cap ${3 + Math.floor(next() * 14)} | ${Array.from({ length: n }, () => `${1 + Math.floor(next() * 9)}:${1 + Math.floor(next() * 30)}`).join(', ')}`; });
  const last = (input: string) => boundSteps(input).at(-1)!.state as unknown as BoundState;
  it('찾은 답은 모든 경우를 본 값과 같다', () => {
    for (const input of inputs) {
      const { cap, goods } = boundInput(input)!, best = Math.max(...Array.from({ length: 2 ** goods.length }, (_, mask) => goods.filter((_, i) => mask >> i & 1)).map(set => sum(set.map(item => item.weight)) <= cap ? sum(set.map(item => item.value)) : 0));
      expect(last(input).best, input).toBe(best);
    }
  });
  it('자식의 한계는 부모보다 크지 않고, 버린 노드에서는 더 좋은 답이 나올 수 없다', () => {
    for (const input of inputs) {
      const { nodes, best, cap, goods, queue } = last(input); expect(queue).toEqual([]); expect(nodes.some(node => node.now === 'wait')).toBe(false);
      for (const node of nodes) {
        if (node.now === 'over') { expect(node.weight).toBeGreaterThan(cap); continue; }
        expect(node.bound).toBe(boundOf(goods, cap, node.level, node.weight, node.value)); expect(node.bound).toBeGreaterThanOrEqual(node.value);
        if (node.parent !== undefined) expect(node.bound).toBeLessThanOrEqual(nodes[node.parent].bound);
        if (node.now === 'cut') expect(node.bound).toBeLessThanOrEqual(best);
      }
    }
  });
  it('기다리는 노드는 한계가 큰 것부터, 같으면 먼저 만든 것부터 놓인다', () => {
    for (const input of inputs) for (const { state } of boundSteps(input)) { const { queue, nodes } = state as unknown as BoundState; queue.forEach((id, i) => { if (i) { const front = nodes[queue[i - 1]], back = nodes[id]; expect(front.bound > back.bound || front.bound === back.bound && front.id < back.id, input).toBe(true); } }); }
  });
  it('배낭의 모양을 확인하고, 담을 것이 없는 경우도 말한다', () => {
    expect(boundInput(' CAP 5 | 2:3 ,4:5 ')).toEqual({ cap: 5, goods: [{ name: '가', weight: 2, value: 3 }, { name: '나', weight: 4, value: 5 }] });
    for (const bad of ['', '6:36, 5:25', 'cap 0 | 1:1, 2:2', 'cap 5 | 1:1', 'cap 5 | 0:1, 2:2', 'cap 5 | 1:0, 2:2', 'cap 5 | 1:1, 2:2, 3:3, 4:4, 5:5', 'cap 1000 | 1:1, 2:2', 'cap 5 | 1:1,, 2:2']) expect(boundInput(bad), bad).toBeUndefined();
    expect(boundSteps('cap 1 | 2:3, 4:5').at(-1)!.description).toContain('담을 수 있는 것이 없어'); expect(boundSteps(defaultBound).at(-1)!.description).toContain('값은 45입니다');
  });
});

it('두 주제는 정해진 자리에 있고 문제가 열 개씩 있다', async () => {
  const ids = ALL_LEARNING_TOPICS.map(topic => topic.id), at = ids.indexOf('ds-list-application'); expect(ids.slice(at - 1, at + 2)).toEqual(['ds-doubly-linked-list', 'ds-list-application', 'ds-stack']); expect(ids.at(-1)).toBe('algo-branch-and-bound');
  for (const id of ['ds-list-application', 'algo-branch-and-bound']) expect(await loadTopic(id)).toHaveLength(10);
});
it('진도는 저장한 그대로 읽고, 받을 수 없는 입력은 버린다', () => {
  const at = { step: 2, language: 'c' as const }, saved = recordProgress(recordProgress(emptyProgress, 'ds-list-application', { ...at, input: '1:1 | 2:0' }, 'steps', 1000), 'algo-branch-and-bound', { ...at, input: 'cap 5 | 1:2, 3:4' }, 'code', 2000);
  expect(readProgress(JSON.parse(JSON.stringify(saved)), true)).toEqual(saved);
  for (const [id, input] of [['ds-list-application', '1:1'], ['algo-branch-and-bound', 'cap 5 | 1:2']]) expect(() => readProgress(recordProgress(saved, id, { ...at, input }, undefined, 3000), true)).toThrow('학습 진도');
});

describe('덧붙인 설명', () => {
  it('동적 해싱의 표는 끝 비트로 나눈 결과와 같다', () => {
    const { table } = hashTable.more![0], cells = (column: number) => Object.fromEntries(table!.slice(1).map(row => [row[0], row[column]]));
    /** 서랍마다 두 개까지. 가득 차면 그 서랍만 나눈다. */
    const run = (keys: readonly number[], global: number) => {
      type Bucket = { depth: number; keys: number[] }; let deep = 1, dir: Bucket[] = [{ depth: 1, keys: [] }, { depth: 1, keys: [] }];
      const put = (key: number): void => { const bucket = dir[key % 2 ** deep]; if (bucket.keys.length < 2) { bucket.keys.push(key); return; }
        if (bucket.depth === deep) { dir = [...dir, ...dir]; deep++; }
        const halves: Bucket[] = [0, 1].map(() => ({ depth: bucket.depth + 1, keys: [] })); dir = dir.map((each, i) => each === bucket ? halves[i >> bucket.depth & 1] : each); for (const each of [...bucket.keys, key]) put(each); };
      keys.forEach(put); return Object.fromEntries(Array.from({ length: 2 ** global }, (_, i) => [i.toString(2).padStart(global, '0'), dir[i % 2 ** deep].keys.join(', ')]));
    };
    expect(cells(1)).toEqual(run([4, 6, 5], 2)); expect(cells(2)).toEqual(run([4, 6, 5, 8], 2));
  });
  it('추상 자료형, 다섯 요건과 의사코드가 있다', () => {
    expect(array.more![0].table!.slice(1).map(row => row[0])).toEqual(['스택', '큐', '우선순위 큐', '사전']);
    const [needs, ways] = linearSearch.more!; expect(needs.table!.slice(1).map(row => row[0])).toEqual(['입력', '출력', '명확성', '유한성', '효과성']); expect(ways.code!.split('\n')).toHaveLength(7); expect(ways.code).toContain('←');
  });
});

describe('화면', () => {
  let root: Root, host: HTMLElement;
  const input = () => host.querySelector<HTMLInputElement>('input[type=text]')!, button = (name: string) => [...host.querySelectorAll('button')].find(el => el.textContent?.trim() === name || el.getAttribute('aria-label') === name)!, figure = () => host.querySelector('svg[role=img]')!.getAttribute('aria-label')!;
  const show = (topicId: string) => act(async () => root.render(React.createElement(LearningPanel, { key: topicId, topicId, isFullscreen: false, onToggleFullscreen() {}, onSelectTopic() {}, onCopyToEditor() {}, runPractice: vi.fn(), busy: false } as unknown as React.ComponentProps<typeof LearningPanel>)));
  const put = async (value: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), value); input().dispatchEvent(new Event('input', { bubbles: true })); }); await act(async () => button('적용').click()); };
  const next = async (times: number) => { for (let i = 0; i < times; i++) await act(async () => button('다음 단계').click()); };
  const until = async (ready: () => unknown) => { for (let i = 0; i < 100 && !ready(); i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); };
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
  it('다항식 그림은 식과 빈 노드의 수를 말로도 알려 주고, 잘못된 식은 까닭을 말한다', async () => {
    await show('ds-list-application'); await put('2:1 | -2:1, 3:0'); expect(figure()).toBe('첫째 식 2x. 둘째 식 -2x + 3. 결과 0. 가용 공간 2개, 새로 만든 노드 0개');
    await next(4); expect(figure()).toBe('첫째 식 돌려줌. 둘째 식 돌려줌. 결과 3. 가용 공간 4개, 새로 만든 노드 0개');
    await put('2:1'); expect(host.textContent).toContain(polyHint); expect(figure()).toContain('돌려줌');
  });
  it('갈래 그림은 노드마다 값, 무게, 한계를 말하고, 잘못된 배낭은 까닭을 말한다', async () => {
    await show('algo-branch-and-bound'); expect(figure()).toContain('지금까지의 답 0'); await next(3); expect(figure()).toContain('뿌리 값 0 무게 0 한계 56'); expect(figure()).toContain('가 담음 값 36 무게 6 한계 56');
    await put('cap 5 | 1:1'); expect(host.textContent).toContain(boundHint);
  });
  it('쉬운 예 아래에 표와 의사코드가 있다', async () => {
    await show('ds-hash-table'); await until(() => host.textContent!.includes('동적 해싱: 가득 찬')); expect([...host.querySelectorAll('table')].find(el => el.textContent!.includes('8을 넣은 뒤'))!.querySelectorAll('tbody tr')).toHaveLength(4);
    await show('algo-linear-search'); await until(() => host.textContent!.includes('알고리즘을 적는 네 가지')); expect([...host.querySelectorAll('pre')].some(el => el.textContent!.includes('for i ← 0 to n - 1 do'))).toBe(true);
    await show('ds-array'); await until(() => host.textContent!.includes('기본 자료형과 추상 자료형')); expect(host.textContent).toContain('원형 배열, 연결 리스트');
  });
});
