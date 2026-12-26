// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LabFigure } from '../src/components/LabFigure';
import { labsOf } from '../src/learning/labs';
import { heapLab, runHeap } from '../src/learning/labs/heap';
import { checkCode, checkSteps, random, read, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const modes = heapLab.modes.map(mode => mode.id) as Parameters<typeof runHeap>[1][];
const make = (seed: number) => {
  const next = random(seed), range = 3 + next(60);
  const ops = Array.from({ length: next(19) }, () => next(3) ? String(next(range) - 5) : 'pop');
  return [String(next(range)), ...ops].join(', ');
};
const lines = (raw: string, mode: string) => heapLab.build(read(heapLab, raw), mode).output;

it('숫자와 pop만 받고 범위를 확인한다', () => {
  expect(heapLab.parse(' 3, -2 ,POP, 0')).toEqual([3, -2, 'pop', 0]);
  for (const [raw, message] of [['', '빈 항목'], ['3,,4', '빈 항목'], ['pop, pop', '하나 이상'], ['a', 'a을'], ['10000', '10000'], [Array(21).fill(1).join(','), '20개']]) expect(heapLab.parse(raw)).toContain(message);
});

describe('힙의 동작', () => {
  it('넣고 꺼낼 때마다 비교와 교환, 배열의 모습을 남긴다', () => {
    expect(lines('30, 15, 40, 10, pop', 'min')).toEqual(['push 30 compare 0 swap 0 heap 30', 'push 15 compare 1 swap 1 heap 15 30', 'push 40 compare 1 swap 0 heap 15 30 40',
      'push 10 compare 2 swap 2 heap 10 15 40 30', 'pop 10 compare 2 swap 1 heap 15 30 40']);
    expect(lines('30, 15, 40, pop, pop, pop, pop', 'max')).toEqual(['push 30 compare 0 swap 0 heap 30', 'push 15 compare 1 swap 0 heap 30 15', 'push 40 compare 1 swap 1 heap 40 15 30',
      'pop 40 compare 1 swap 0 heap 30 15', 'pop 30 compare 0 swap 0 heap 15', 'pop 15 compare 0 swap 0 heap empty', 'pop empty']);
    expect(lines('30, pop, 15, 5', 'build')).toEqual(['build compare 2 swap 1 heap 5 15 30', 'pop 5 compare 1 swap 1 heap 15 30']);
  });
  it('우선순위 큐는 값이 같으면 먼저 온 것부터 꺼낸다', () => {
    expect(lines('2, 1, 2, 1, 1, pop, pop, pop, pop, pop', 'queue').slice(5).map(line => line.split(' ')[1])).toEqual(['1#2', '1#4', '1#5', '2#1', '2#3']);
  });
  it.each(modes)('%s · 임의의 할 일에서 정렬한 목록과 같은 순서로 꺼내고 힙의 규칙을 지킨다', mode => {
    for (let seed = 1; seed <= 300; seed++) {
      const input = read(heapLab, make(seed));
      const { popped, output, steps, push, pop } = runHeap(input, mode);
      const model: number[] = mode === 'build' ? input.filter((op): op is number => op !== 'pop') : [];
      const expected: number[] = [];
      for (const op of input) {
        if (op !== 'pop') { if (mode !== 'build') model.push(op); continue; }
        if (!model.length) continue;
        model.sort((a, b) => mode === 'max' ? b - a : a - b);
        expected.push(model.shift()!);
      }
      expect(popped).toEqual(expected);
      for (const line of output) {
        const items = line.split('heap ')[1]?.split(' ').filter(text => text !== 'empty').map(text => text.split('#').map(Number)) ?? [];
        items.forEach(([value, order], i) => {
          if (!i) return;
          const [top, first] = items[(i - 1) >> 1];
          expect(mode === 'max' ? top >= value : mode === 'queue' ? top < value || (top === value && first < order) : top <= value, line).toBe(true);
        });
      }
      const sum = (name: string) => output.reduce((total, line) => total + Number(new RegExp(`${name} (\\d+)`).exec(line)?.[1] ?? 0), 0);
      expect([sum('compare'), sum('swap')]).toEqual([push.compare + pop.compare, push.swap + pop.swap]);
      const { tree, arrays } = steps.at(-1)!.view;
      expect(tree!.nodes.map(node => node.text)).toEqual(arrays![0].cells.map(cell => cell.text));
    }
  });
  it('한꺼번에 만들 때의 비교는 값의 수의 두 배를 넘지 않는다', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = read(heapLab, make(seed)), n = input.filter(op => op !== 'pop').length;
      expect(runHeap(input, 'build').push.compare).toBeLessThanOrEqual(2 * n);
    }
    const table = heapLab.compare!(read(heapLab, heapLab.examples[1].value)).rows;
    expect(table.map(row => [row.mode, ...row.values.slice(0, 2)])).toEqual([['min', '10', '10'], ['max', '6', '0'], ['build', '8', '4'], ['queue', '10', '10']]);
  });
});

describe.each(modes)('%s · 화면 단계와 실제 코드', mode => {
  it('트리와 배열의 같은 칸을 같은 뜻으로 표시하고 예측의 답이 다음 단계와 같다', () => {
    for (const raw of [...heapLab.examples.map(e => e.value), ...Array.from({ length: 40 }, (_, i) => make(i + 500))]) {
      const steps = checkSteps(heapLab, raw, mode);
      steps.forEach((step, i) => {
        const { tree, arrays } = step.view;
        expect(tree!.nodes.map(node => [node.text, node.tone])).toEqual(arrays![0].cells.map(cell => [cell.text, cell.tone]));
        for (const node of tree!.nodes) for (const child of [node.left, node.right]) if (child !== undefined) expect((child - 1) >> 1).toBe(node.id);
        if (!step.ask) return;
        const answer = step.ask.options[step.ask.answer], next = steps[i + 1].text;
        const at = /^(\d+)번/.exec(answer)?.[1];
        if (step.ask.question.includes('부모')) expect(next).toContain(`몫인 ${at}번`);
        else if (at) expect(next).toContain(`${at}번과 자리를 바꿔`);
        else expect(next).toMatch(answer === '바꾼다' ? /바꿉니다/ : /멈춥니다|그대로 둡니다/);
      });
    }
  });
  it('Python과 C17 프로그램의 출력이 실습과 같다', async () => {
    for (const raw of [...heapLab.examples.map(e => e.value), '7', 'pop, 3, pop, pop, -2', ...Array.from({ length: 5 }, (_, i) => make(i + 20))]) await checkCode(heapLab, raw, mode);
  }, 60000);
});

it('힙 주제에 붙인다', () => expect(labsOf('ds-heap')).toEqual([heapLab]));

it('나무 그림의 노드는 값이 길어도 서로 겹치지 않는다', () => {
  for (const raw of ['1, 2, 3, 4, 5, 6, 7', Array.from({ length: 20 }, (_, i) => -9999 + i).join(', ')]) {
    const view = heapLab.build(read(heapLab, raw), 'queue').steps.at(-1)!.view;
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(createElement(LabFigure, { view }));
    const width = Number(container.querySelector('svg')!.getAttribute('width'));
    const boxes = [...container.querySelectorAll('g[data-node] rect')].map(rect => ['x', 'y', 'width'].map(name => Number(rect.getAttribute(name))));
    expect(boxes).toHaveLength(view.tree!.nodes.length);
    for (const [x, y, w] of boxes) {
      expect(x).toBeGreaterThanOrEqual(0); expect(x + w).toBeLessThanOrEqual(width);
      expect(w).toBeGreaterThanOrEqual(view.tree!.nodes[0].text.length * 7);
      expect(boxes.filter(([ox, oy]) => oy === y && Math.abs(ox - x) < w)).toHaveLength(1);
    }
  }
});
