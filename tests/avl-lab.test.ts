import { describe, expect, it } from 'vitest';
import { labsOf } from '../src/learning/labs';
import { avlLab, runTree } from '../src/learning/labs/avl';
import { checkCode, checkSteps, random, read, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const modes = ['avl', 'bst'] as const;
type Root = NonNullable<ReturnType<typeof runTree>['root']>;
const make = (seed: number) => {
  const next = random(seed), range = 4 + next(40);
  return Array.from({ length: 1 + next(16) }, () => `${['', '', '', '', '?', '-', '-'][next(7)]}${next(range)}`).join(', ');
};
const inorder = (node?: Root): number[] => node ? [...inorder(node.left), node.key, ...inorder(node.right)] : [];
const depth = (node?: Root): number => node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0;
const everyNode = (node: Root | undefined, check: (node: Root) => void) => { if (node) { check(node); everyNode(node.left, check); everyNode(node.right, check); } };
const lines = (raw: string, mode: string) => avlLab.build(read(avlLab, raw), mode).output;

it('넣기, 찾기, 지우기를 읽고 잘못된 입력을 알려 준다', () => {
  expect(avlLab.parse(' 3, ?4 ,-5, 0')).toEqual([{ kind: 'insert', key: 3 }, { kind: 'find', key: 4 }, { kind: 'delete', key: 5 }, { kind: 'insert', key: 0 }]);
  for (const [raw, message] of [['', '빈 항목'], ['1,,2', '빈 항목'], ['+3', '+3'], ['1000', '1000'], [Array(17).fill(1).join(','), '16개']]) expect(avlLab.parse(raw)).toContain(message);
});

describe('회전', () => {
  it.each([['30, 20, 10', 'LL'], ['30, 10, 20', 'LR'], ['10, 20, 30', 'RR'], ['10, 30, 20', 'RL']])('%s은 %s로 돌려 같은 모양이 된다', (raw, kind) => {
    expect(lines(raw, 'avl').at(-1)).toBe(`insert ${raw.split(', ')[2]} added visit 2 rotate ${kind} height 2 tree 20 10 30`);
  });
  it('예제 하나에서 네 가지 회전을 모두 본다', () => {
    expect(lines(avlLab.examples[1].value, 'avl').map(line => /rotate (\S+)/.exec(line)![1]).filter(name => name !== 'none').sort()).toEqual(['LL', 'LR', 'RL', 'RR']);
  });
  it('지운 뒤에는 뿌리까지 올라가며 여러 번 돌릴 수 있다', () => {
    // 높이마다 노드가 가장 적은 트리에서 얕은 쪽을 지운다.
    const { output } = runTree(read(avlLab, '50, 30, 80, 20, 40, 70, 90, 10, 25, 35, 60, 5, -90'), 'avl');
    expect(output.at(-1)).toMatch(/^delete 90 removed visit 3 rotate LL\+LL height 4 /);
  });
  it('지우기의 세 경우와 없는 키, 이미 있는 키를 구분한다', () => {
    expect(lines('20, 10, 30, 25, -20, -30, -10, -25, -1, ?1', 'bst')).toEqual(['insert 20 added visit 0 height 1 tree 20', 'insert 10 added visit 1 height 2 tree 20 10', 'insert 30 added visit 1 height 2 tree 20 10 30',
      'insert 25 added visit 2 height 3 tree 20 10 30 25', 'delete 20 removed visit 3 height 2 tree 25 10 30', 'delete 30 removed visit 2 height 2 tree 25 10', 'delete 10 removed visit 2 height 1 tree 25', 'delete 25 removed visit 1 height 0 tree empty',
      'delete 1 missing visit 0 height 0 tree empty', 'find 1 missing visit 0 height 0 tree empty']);
    expect(lines('5, 5, ?5, ?6', 'avl').slice(1).map(line => line.split(' visit')[0])).toEqual(['insert 5 exists', 'find 5 found', 'find 6 missing']);
  });
});

describe.each(modes)('%s', mode => {
  it('임의의 할 일 500개에서 집합과 같은 키를 순서대로 담고 높이를 바르게 기록한다', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const ops = read(avlLab, make(seed)), model = new Set<number>();
      const { root, output, rotations, visits } = runTree(ops, mode);
      ops.forEach(({ kind, key }, i) => {
        const had = model.has(key);
        const word = kind === 'insert' ? had ? 'exists' : 'added' : kind === 'find' ? had ? 'found' : 'missing' : had ? 'removed' : 'missing';
        expect(output[i]).toMatch(new RegExp(`^${kind} ${key} ${word} `));
        if (kind === 'insert') model.add(key); else if (kind === 'delete') model.delete(key);
      });
      expect(inorder(root)).toEqual([...model].sort((a, b) => a - b));
      everyNode(root, node => {
        expect(node.height).toBe(depth(node));
        if (mode === 'avl') expect(Math.abs(depth(node.left) - depth(node.right))).toBeLessThan(2);
      });
      if (mode === 'avl') expect(depth(root)).toBeLessThanOrEqual(1.4405 * Math.log2(model.size + 2));
      else expect(rotations).toBe(0);
      expect(visits).toBe(output.reduce((sum, line) => sum + Number(/visit (\d+)/.exec(line)![1]), 0));
      expect(rotations).toBe(output.flatMap(line => /rotate (\S+)/.exec(line)?.[1].split('+') ?? []).filter(name => name !== 'none').length);
    }
  });
  it('예측의 답이 다음 단계와 같고, 돌려도 왼쪽에서 오른쪽으로 읽은 순서가 유지된다', () => {
    for (const raw of [...avlLab.examples.map(e => e.value), ...Array.from({ length: 60 }, (_, i) => make(i + 700))]) {
      const steps = checkSteps(avlLab, raw, mode);
      const order = (i: number) => {
        const { root, nodes } = steps[i].view.tree!, byId = new Map(nodes.map(node => [node.id, node]));
        const visit = (id?: number): string[] => { const node = id === undefined ? undefined : byId.get(id); return node ? [...visit(node.left), node.text, ...visit(node.right)] : []; };
        return visit(root).join(' ');
      };
      steps.forEach((step, i) => {
        if (/^(LL|LR|RR|RL) · /.test(step.text)) expect(order(i)).toBe(order(i - 1));
        if (!step.ask) return;
        const answer = step.ask.options[step.ask.answer], next = steps[i + 1].text;
        if (step.ask.question.startsWith('어떻게')) {
          expect(next.slice(0, 2)).toBe({ '오른쪽으로 한': 'LL', '왼쪽으로 한 ': 'RR', '왼쪽 자식을 ': 'LR', '오른쪽 자식을': 'RL' }[answer.slice(0, 7)]);
        } else if (answer === '여기에 있다') expect(next).toMatch(/이미 있어|찾았습니다|자식이/);
        else {
          const [node, to] = [step, steps[i + 1]].map(s => s.view.tree!.nodes.find(n => n.tone === 'active'));
          if (to) expect(answer === '왼쪽' ? node!.left : node!.right).toBe(to.id);
          else expect(next).toContain(`${answer}으로 가지만`);
        }
      });
    }
  });
  it('Python과 C17 프로그램의 출력이 실습과 같다', async () => {
    for (const raw of [...avlLab.examples.map(e => e.value), '7', '50, 30, 80, 20, 40, 70, 90, 10, 25, 35, 60, 5, -90', ...Array.from({ length: 6 }, (_, i) => make(i + 40))]) await checkCode(avlLab, raw, mode);
  }, 60000);
});

it('작은 키부터 넣으면 일반 트리는 한 줄이 되고 AVL 트리는 낮게 유지된다', () => {
  expect(avlLab.compare!(read(avlLab, avlLab.examples[0].value)).rows).toEqual([{ mode: 'avl', values: ['3', '4', '17', '17'] }, { mode: 'bst', values: ['7', '0', '28', '28'] }]);
});

it('이진 탐색 트리 주제에 붙인다', () => expect(labsOf('ds-bst')).toEqual([avlLab]));
