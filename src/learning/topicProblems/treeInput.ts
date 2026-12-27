import { repeat, type List, type Random } from './spec';

/** 뿌리에서 가장 깊은 노드까지의 칸 수. 재귀로 풀어도 엔진이 멈추지 않는 깊이다. */
const deepest = 100;
export const childList: List = { name: 'kids', count: 'n', what: '', cols: [{ what: '왼쪽 자식', low: 0, high: 'n' }, { what: '오른쪽 자식', low: 0, high: 'n' }] };
export const treeNote = `i번째 줄은 i번 노드의 자식이고, 없으면 0입니다. 뿌리는 1번이고, 가장 깊은 노드까지 ${deepest}칸을 넘지 않습니다.`;

/** 모든 노드가 1번에서 한 번씩만 닿는지 본다. */
export function isTree(kids: readonly number[][]): boolean {
  const seen = new Set<number>(), stack: [node: number, depth: number][] = [[1, 0]];
  while (stack.length) {
    const [node, depth] = stack.pop()!;
    if (seen.has(node) || depth > deepest) return false;
    seen.add(node);
    for (const child of kids[node - 1]) if (child) stack.push([child, depth + 1]);
  }
  return seen.size === kids.length;
}
/** 번호의 크기로 위아래를 짐작할 수 없도록 번호를 섞어 만든다. */
export function growTree(n: number, { int }: Random): number[][] {
  const kids = Array.from({ length: n }, () => [0, 0]), names = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 1; i--) { const j = int(1, i); [names[i], names[j]] = [names[j], names[i]]; }
  for (let i = 1; i < n; i++) for (;;) {
    const parent = names[int(0, i - 1)] - 1, side = int(0, 1);
    if (!kids[parent][side]) { kids[parent][side] = names[i]; break; }
  }
  return kids;
}
/** 위에서부터 빈틈없이 채운 트리의 자식 줄 */
export const fullTree = (n: number) => repeat(n, i => `${2 * i + 2 <= n ? 2 * i + 2 : 0} ${2 * i + 3 <= n ? 2 * i + 3 : 0}`, '\n');
