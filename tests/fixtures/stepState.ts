import { generateLearningSteps, getLearningTopicById } from '../../src/learning';
import type { HuffNode } from '../../src/learning/moreDesigns';
import type { AlgoStep } from '../../src/types/learning';

const cells = (list: readonly unknown[]) => `[${list.map(value => value ?? '-').join(', ')}]`;
const levels = (tree: readonly unknown[]) => { const rows: string[] = []; for (let i = 0, size = 1; i < tree.length; i += size, size *= 2) rows.push(tree.slice(i, i + size).map(value => value ?? '-').join(' ')); return rows.join(' / '); };

/** 단계 그림의 자료를 설명에 적는 글로 바꾼다. 설명에 적은 상태가 그림과 같은지 견줄 때 쓴다. */
export function stateText(topicId: string, { state, pointers = {} }: AlgoStep): string {
  const s = state as Record<string, never>;
  switch (getLearningTopicById(topicId)!.visualKind) {
    case 'string': return (s.chars as string[]).join(' ');
    case 'bars': return (s.values as number[]).join(' ');
    case 'buckets': return (s.buckets as number[][]).flatMap((list, i) => (list as number[]).length ? [`${i}:${(list as number[]).join(',')}`] : []).join(' ') || (s.values as number[]).join(' ');
    case 'forest': {
      const word = (node: HuffNode): string => node.name ? node.name + node.weight : `${node.weight}(${word(node.left!)} ${word(node.right!)})`;
      return s.codes ? (s.codes as [string, string][]).map(([name, code]) => `${name}=${code}`).join(' ') : (s.trees as HuffNode[]).map(word).join(' · ');
    }
    case 'polynomial': return `${(s.c as { coef: number; exp: number }[]).map(({ coef, exp }) => `${coef}:${exp}`).join(' ') || '빈 식'} · 가용 ${s.free} · 새로 ${s.made}`;
    case 'bound': return `답 ${s.best} · 기다림 ${(s.queue as number[]).map(id => (s.nodes as { bound: number }[])[id].bound).join(' ') || '없음'}`;
    case 'matrix': return (s.dist as (number | null)[][]).map(row => row.map(value => value ?? '∞').join(' ')).join(' / ');
    case 'array': {
      const items = s.items as unknown[];
      if ('remain' in state) return `남은 ${s.remain} · ` + (items as string[]).map(item => item.replace(/원: (\d+)개/, '×$1')).join(' ');
      if (!('target' in state)) return items.join(' ');
      return 'i' in pointers ? `i=${pointers.i} · ${items[pointers.i]}` : 'M' in pointers ? `L=${pointers.L} M=${pointers.M} R=${pointers.R} · ${items[pointers.M]}` : items.join(' ');
    }
    case 'linked-list': return (s.nodes as number[]).join(' → ');
    case 'doubly-linked-list': return (s.nodes as number[]).join(' ⇄ ');
    case 'stack': case 'queue': case 'deque': return cells(s.items);
    case 'circular-queue': return `${cells(s.buf)} F=${s.front} R=${s.rear}`;
    case 'hash-table': return `${s.activeBucket}번 · ${(s.buckets as number[][])[s.activeBucket].join(' → ')}`;
    case 'heap': return cells(s.heap);
    case 'tree': return (s.visited as number[]).length ? (s.visited as number[]).join(' → ') : levels(s.treeArray);
    case 'graph': {
      if ('adj' in state) return Object.entries(s.adj as Record<string, number[]>).map(([node, near]) => `${node}:${near.join(',') || '-'}`).join(' ');
      if ('weighted' in state) return Object.entries(s.dist as Record<string, unknown>).map(([node, far]) => `${node}:${far}`).join(' ');
      return `방문 ${(s.visited as number[]).join(' ') || '-'} · ${topicId === 'algo-dfs' ? '스택' : '큐'} ${(s.frontier as number[]).join(' ') || '-'}`;
    }
    case 'recursion': return s.finalResult !== undefined ? `결과 ${s.finalResult}` : (s.frames as { label: string; result?: number }[]).map(({ label, result }) => result === undefined ? label : `${label}=${result}`).join(' > ');
    case 'dp-table': { const row = (s.activeCell as number[] | null)?.[0] ?? 0; return `${row}행 · ${(s.dp as number[][])[row].join(' ')}`; }
    case 'chessboard': return (s.board as number[]).map(col => col < 0 ? '-' : col).join(' ');
  }
}
export function stepState(topicId: string, input: string, at: number): string {
  const steps = generateLearningSteps(topicId, input), step = steps.at(at);
  if (!step || at >= steps.length) throw new Error(`${topicId} ${input} 단계 ${at} 없음`);
  // 되돌아가는 동안에는 지금 있는 노드를 적는다.
  if (topicId === 'ds-doubly-linked-list' && step.description.includes('역방향')) return `현재 ${(step.state.nodes as number[])[step.state.curIdx as number]}`;
  return stateText(topicId, step);
}
