// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LabFigure } from '../src/components/LabFigure';
import { allLabs, labsOf } from '../src/learning/labs';
import { mstLab, runMst, type Edge, type MstInput } from '../src/learning/labs/mst';
import { checkCode, checkSteps, random, read, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const modes = ['kruskal', 'simple', 'prim'] as const;
const make = (seed: number, vertices = 7, limit = 10) => {
  const next = random(seed), size = 2 + next(vertices - 1), range = 1 + next(12);
  const pairs = Array.from({ length: size }, (_, u) => Array.from({ length: size - u - 1 }, (_, i) => [u, u + 1 + i])).flat();
  const picked: string[] = [];
  for (let count = 1 + next(Math.min(limit, pairs.length)); count; count--) {
    const [[u, v]] = pairs.splice(next(pairs.length), 1);
    picked.push(`${next(2) ? `${u}-${v}` : `${v}-${u}`}:${next(range)}`);
  }
  return picked.join(', ');
};
const groupsOf = (size: number, edges: Edge[]) => {
  const label = Array.from({ length: size }, (_, i) => i);
  for (let round = 0; round < size; round++) for (const { u, v } of edges) label[u] = label[v] = Math.min(label[u], label[v]);
  return label;
};
/** 간선의 모든 부분집합 가운데 원래와 똑같이 이어지는 가장 가벼운 것을 찾는다. */
function lightest({ size, edges }: MstInput) {
  const goal = groupsOf(size, edges).join();
  let best = Infinity;
  for (let mask = 0; mask < 1 << edges.length; mask++) {
    const part = edges.filter((_, i) => mask >> i & 1), weight = part.reduce((sum, edge) => sum + edge.weight, 0);
    if (weight < best && groupsOf(size, part).join() === goal) best = weight;
  }
  return best;
}

it('간선을 읽고 잘못된 입력을 알려 준다', () => {
  expect(mstLab.parse(' 3-0 : 4,1-2:0')).toEqual({ size: 4, edges: [{ u: 0, v: 3, weight: 4 }, { u: 1, v: 2, weight: 0 }] });
  for (const [raw, message] of [['', '빈 항목'], ['0-1', '0-1을'], ['0-1:-3', '0-1:-3'], ['0-1:100', '0-1:100'], ['0-8:1', '0~7'], ['2-2:1', '같은 정점'], ['0-1:2, 1-0:3', '두 번']]) expect(mstLab.parse(raw)).toContain(message);
  const many = Array.from({ length: 17 }, (_, i) => [0, 1, 2].map(u => [u, u + 1 + i]).filter(([, v]) => v < 8)).flat().slice(0, 17).map(([u, v]) => `${u}-${v}:1`);
  expect(many).toHaveLength(17); expect(mstLab.parse(many.join(','))).toContain('16개');
});

describe('고르고 제외하는 과정', () => {
  it('크루스칼은 같은 묶음 안의 간선을 제외하고 n-1개를 고르면 멈춘다', () => {
    expect(mstLab.build(read(mstLab, '0-1:4, 0-2:3, 1-2:1, 1-3:2, 2-3:4'), 'kruskal').output).toEqual(['edge 1-2 1 take moves 0 parent 0 1 1 3', 'edge 1-3 2 take moves 0 parent 0 1 1 1', 'edge 0-2 3 take moves 1 parent 1 1 1 1', 'total 6 edges 3 groups 1']);
    expect(mstLab.build(read(mstLab, '0-1:1, 1-2:2, 0-2:3, 2-3:9'), 'simple').output).toEqual(['edge 0-1 1 take moves 0 parent 1 1 2 3', 'edge 1-2 2 take moves 0 parent 1 2 2 3', 'edge 0-2 3 skip moves 2 parent 1 2 2 3', 'edge 2-3 9 take moves 0 parent 1 2 3 3', 'total 12 edges 3 groups 1']);
  });
  it('프림은 나가는 간선 중 가장 가벼운 것을 고르고 끊어진 곳에서 다시 시작한다', () => {
    expect(mstLab.build(read(mstLab, mstLab.examples[2].value), 'prim').output).toEqual(['start 0', 'edge 0-2 1 take cross 2', 'edge 0-1 2 take cross 2', 'start 3', 'edge 3-4 5 take cross 2', 'edge 4-5 4 take cross 2', 'total 12 edges 4 groups 2']);
  });
  it('묶음을 줄이면 부모를 따라가는 횟수가 줄어든다', () => {
    const rows = mstLab.compare!(read(mstLab, mstLab.examples[1].value)).rows;
    expect(rows.map(row => [row.mode, row.values[0], row.values[3]])).toEqual([['kruskal', '15', '0'], ['simple', '15', '10'], ['prim', '15', '-']]);
  });
});

it('임의의 그래프 200개에서 모든 부분집합 중 가장 가벼운 답과 합이 같고 원래 이어진 곳이 모두 이어진다', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const input = read(mstLab, make(seed, 7, 9)), best = lightest(input), goal = groupsOf(input.size, input.edges);
    for (const mode of modes) {
      const { chosen, total, output } = runMst(input, mode);
      expect(total, `${mode} ${seed}`).toBe(best);
      expect(groupsOf(input.size, chosen)).toEqual(goal);
      expect(chosen).toHaveLength(input.size - new Set(goal).size);
      expect(output.at(-1)).toBe(`total ${best} edges ${chosen.length} groups ${new Set(goal).size}`);
    }
  }
});

describe.each(modes)('%s · 화면 단계와 실제 코드', mode => {
  it('묶음 표시가 고른 간선과 맞고 예측의 답이 다음 단계와 같다', () => {
    for (const raw of [...mstLab.examples.map(e => e.value), ...Array.from({ length: 60 }, (_, i) => make(i + 300, 8, 16))]) {
      const input = read(mstLab, raw), steps = checkSteps(mstLab, raw, mode);
      let last = -1;
      steps.forEach((step, i) => {
        const { graph, lists } = step.view;
        const picked = graph!.edges.filter(edge => edge.tone === 'good').map(({ u, v }) => ({ u, v, weight: 0 }));
        expect(picked.length).toBeGreaterThanOrEqual(last - 1); last = picked.length;
        if (mode !== 'prim') {
          const label = groupsOf(input.size, picked);
          graph!.nodes.forEach(a => graph!.nodes.forEach(b => expect(a.group === b.group).toBe(label[a.id] === label[b.id])));
          expect(lists!.rows).toHaveLength(new Set(label).size);
          expect(lists!.rows.flatMap(row => row.cells).length).toBe(input.size);
        }
        if (!step.ask) return;
        const answer = step.ask.options[step.ask.answer], next = steps[i + 1].text;
        if (mode === 'prim') expect(next).toContain(`${answer.split(' · ')[0]}(${answer.split(' · ')[1]})을`);
        else expect(next).toMatch(answer === '고른다' ? /을\(를\) 고르고/ : /제외합니다/);
      });
    }
  });
  it('Python과 C17 프로그램의 출력이 실습과 같다', async () => {
    for (const raw of [...mstLab.examples.map(e => e.value), '0-7:0', ...Array.from({ length: 6 }, (_, i) => make(i + 60, 8, 16))]) await checkCode(mstLab, raw, mode);
  }, 60000);
});

it('그림에 정점, 간선과 묶음을 모두 그린다', () => {
  const box = document.createElement('div');
  const { steps } = mstLab.build(read(mstLab, mstLab.examples[0].value), 'kruskal');
  box.innerHTML = renderToStaticMarkup(createElement(LabFigure, { view: steps.at(-1)!.view }));
  expect(box.querySelector('svg')!.getAttribute('aria-label')).toBe('정점 6개, 간선 8개의 그래프');
  expect([...box.querySelectorAll('g[data-edge]')].map(g => `${g.getAttribute('data-edge')} ${g.getAttribute('data-tone')}`)).toEqual(['0-1 bad', '0-2 good', '1-2 good', '1-3 good', '2-3 bad', '3-4 good', '4-5 muted', '3-5 good']);
  expect(box.textContent).toContain('이어진 묶음과 대표');
});

it('그래프와 탐욕 알고리즘 주제에서 같은 실습을 연다', () => {
  expect(labsOf('ds-graph')).toEqual([mstLab]);
  expect(labsOf('algo-greedy')).toEqual([mstLab]);
  expect(allLabs.filter(lab => lab === mstLab)).toHaveLength(1);
});
