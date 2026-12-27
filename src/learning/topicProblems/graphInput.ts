import { repeat, type Head, type InputSpec, type List, type Random, type Values } from './spec';

export interface GraphKind {
  /** 정점과 간선을 부르는 이름 */
  node: string;
  edge: string;
  n: number;
  m: number;
  /** 간선이 적어도 몇 개인지 */
  least?: number;
  /** 열 이름 · 무방향이면 한쪽과 다른 쪽 */
  ends: readonly [from: string, to: string];
  directed?: boolean;
  weight?: { what: string; high: number; small?: readonly [number, number] };
  /** 모든 정점이 이어져 있다. */
  joined?: boolean;
  head?: readonly Head[];
  before?: readonly List[];
  after?: readonly List[];
  /** 작은 입력을 고칠 때 덧붙인다. */
  fix?(values: Values, random: Random): void;
}
const key = ([u, v]: readonly number[], directed?: boolean) => directed || u < v ? u + ' ' + v : v + ' ' + u;

/** 한 정점에서 닿는 정점들. 방향이 있어도 양쪽으로 따라간다. */
export function reached(n: number, edges: readonly number[][], start = 1): Set<number> {
  const near = Array.from({ length: n + 1 }, () => [] as number[]), seen = new Set([start]);
  for (const [u, v] of edges) { near[u].push(v); near[v].push(u); }
  for (const node of seen) for (const next of near[node]) seen.add(next);
  return seen;
}
/** 고리와 겹치는 간선이 없는 그래프. 정점과 간선 수가 첫 줄의 맨 앞에 온다. */
export function graphSpec({ node, edge, n, m, least = 0, ends, directed, weight, joined, head = [], before = [], after = [], fix }: GraphKind): InputSpec {
  const names = `${edge}의 양 끝은 서로 다르고, 같은 ${edge}은 한 번만 나옵니다.`.replace(/(.)은 한 번만/, (all, last: string) => (last.charCodeAt(0) - 0xac00) % 28 ? all : last + '는 한 번만');
  return {
    head: [{ name: 'n', what: `${node} 수`, low: 1, high: n, small: [joined || least ? 2 : 1, 7] }, { name: 'm', what: `${edge} 수`, low: least, high: m, small: [Math.max(least, 2), 12] }, ...head],
    lists: [...before, { name: 'edges', count: 'm', what: '', cols: [{ what: ends[0], low: 1, high: 'n' }, { what: ends[1], low: 1, high: 'n' }, ...(weight ? [{ low: 1, ...weight }] : [])] }, ...after],
    extra: {
      note: names + (joined ? ` 모든 ${node.replace(/의$/, '')}은 서로 이어져 있습니다.`.replace(/(.)은 서로/, (all, last: string) => (last.charCodeAt(0) - 0xac00) % 28 ? all : last + '는 서로') : ''),
      check: ({ head: { n: count }, lists: { edges } }) => edges.every(([u, v]) => u !== v) && new Set(edges.map(pair => key(pair, directed))).size === edges.length && (!joined || reached(count, edges).size === count),
      fix: (values, random) => {
        const { int, chance } = random, { head: now, lists } = values, seen = new Set<string>(), edges: number[][] = [];
        const add = (u: number, v: number) => { if (u === v || seen.has(key([u, v], directed))) return; seen.add(key([u, v], directed)); const pair = chance(0.5) || directed ? [u, v] : [v, u]; edges.push(weight ? [...pair, int(1, weight.small?.[1] ?? 9)] : pair); };
        if (joined) for (let v = 2; v <= now.n; v++) add(int(1, v - 1), v);
        for (const [u, v] of lists.edges) add(u, v);
        while (edges.length < least) add(int(1, now.n), int(1, now.n));
        for (let i = edges.length - 1; i > 0; i--) { const j = int(0, i); [edges[i], edges[j]] = [edges[j], edges[i]]; }
        lists.edges = edges;
        fix?.(values, random);
        now.m = lists.edges.length;
      },
    },
  };
}
/** 1번부터 차례로 이어진 길 */
export const chain = (n: number, weight = '') => repeat(n - 1, i => `${i + 1} ${i + 2}${weight}`, '\n');
