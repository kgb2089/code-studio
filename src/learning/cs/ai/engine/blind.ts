import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 번호는 위에서 아래로, 왼쪽에서 오른쪽으로 붙인다. 0번이 뿌리이다. 이름은 차례를 짐작하지 못하게 섞는다. */
export interface Tree { kids: readonly (readonly number[])[]; goal: number; names: string }
export type Blind = 'bfs' | 'dfs' | 'ids';
export interface Visit { node: number; /** 반복 깊이 심화의 깊이 한계 */ limit: number; /** 방문한 뒤 기다리는 노드. 앞의 것부터 꺼낸다. */ wait: readonly number[] }
export function visits({ kids, goal }: Tree, rule: Blind): Visit[] {
  const seen: Visit[] = [];
  for (let limit = rule === 'ids' ? 0 : Infinity; ; limit++) {
    let wait: { node: number; deep: number }[] = [{ node: 0, deep: 0 }];
    while (wait.length) {
      const [{ node, deep }, ...rest] = wait, next = deep < limit ? kids[node].map(kid => ({ node: kid, deep: deep + 1 })) : [];
      wait = rule === 'bfs' ? [...rest, ...next] : [...next, ...rest];
      seen.push({ node, limit, wait: wait.map(each => each.node) });
      if (node === goal) return seen;
    }
    if (rule !== 'ids' || limit > kids.length) return seen;
  }
}
/** 자식의 수를 위에서부터 적어 나무를 만든다. */
const plain = 'ABCDEFGHIJKLMN';
export function grow(counts: readonly number[], goal: number, names = plain): Tree {
  let next = 1; const kids = counts.map(count => Array.from({ length: count }, () => next++));
  return { kids: Array.from({ length: next }, (_, i) => kids[i] ?? []), goal, names: names.slice(0, next) };
}
export const depthOf = ({ kids }: Pick<Tree, 'kids'>, node: number): number => { const parent = kids.findIndex(list => list.includes(node)); return parent < 0 ? 0 : 1 + depthOf({ kids }, parent); };
const fits = (tree: Tree) => tree.goal < tree.kids.length - 1 && tree.kids.length < 10 && visits(tree, 'bfs').length > 5 && visits(tree, 'dfs').length > 4 && visits(tree, 'ids').length < 14;
export const firstTree = grow([2, 2, 3], 6, 'AFCHBEGD');
export function randomTree(random: Random): Tree {
  for (;;) { const top = between(random, 2, 3), counts = [top, ...Array.from({ length: top }, () => between(random, 1, 3))], size = 1 + counts.reduce((sum, count) => sum + count, 0), tree = grow(counts, between(random, top + 1, Math.max(top + 1, size - 2)), 'A' + shuffled([...plain.slice(1, size)], random).join('')); if (fits(tree)) return tree; }
}
export const blindNames: Record<Blind, string> = { bfs: '너비 우선', dfs: '깊이 우선', ids: '반복 깊이 심화' };
export function blindSteps(tree: Tree, rule: Blind): WalkStep[] {
  const path = visits(tree, rule), deep = (node: number) => depthOf(tree, node), nameOf = (node: number) => tree.names[node], byName = (list: number[]) => list.sort((a, b) => nameOf(a) < nameOf(b) ? -1 : 1);
  return path.slice(1).map(({ node, limit }, i) => {
    const last = path[i], found = node === tree.goal ? ' 목표를 찾았습니다.' : '';
    if (limit !== last.limit) return { now: `깊이 한계 ${last.limit}`, ask: `한계 ${last.limit}까지 모두 보았지만 목표가 없습니다. 다음은 무엇을 할까요?`,
      ...listed('한계를 늘려 A부터 다시', ['한계를 늘려 A부터 다시', '보던 곳에서 아래로 이어서', '목표가 없다고 하고 끝내기']), told: `깊이 한계를 ${josa(String(limit), '으로', '로')} 늘리고 A를 다시 방문합니다.`,
      why: pick => pick === 1 ? '지나온 노드를 기억하지 않으므로 이어서 갈 수 없습니다. 그 대신 메모리를 아낍니다.' : '한계 때문에 아직 보지 않은 노드가 아래에 있습니다.' };
    const seen = path.slice(0, i + 1).filter(each => each.limit === limit).map(each => each.node), others = [...last.wait.filter(each => each !== node), ...tree.kids.flat().filter(each => !seen.includes(each) && !last.wait.includes(each))].slice(0, 3);
    return { now: rule === 'ids' ? `깊이 한계 ${limit}` : `${josa(nameOf(last.node), '을', '를')} 방문한 뒤`, ask: '다음에 방문할 노드는?', ...listed(nameOf(node), byName([node, ...others]).map(nameOf)),
      told: `${josa(nameOf(node), '을', '를')} 방문합니다.${found || (rule === 'bfs' ? ` 큐의 맨 앞에 있었습니다.` : deep(node) > deep(last.node) ? ' 방금 본 노드의 첫 자식입니다.' : ' 더 내려갈 곳이 없어 되돌아왔습니다.')}`,
      why: pick => { const chosen = byName([node, ...others])[pick]; return rule === 'bfs' ? (deep(chosen) > deep(node) ? '얕은 층에 아직 보지 않은 노드가 있습니다.' : '같은 층에서는 왼쪽부터, 먼저 넣은 것부터 꺼냅니다.')
        : rule === 'ids' && deep(chosen) > limit ? `깊이 한계 ${limit}보다 아래에 있습니다.` : deep(node) > deep(last.node) ? '자식이 있으면 되돌아가지 않고 아래로 먼저 갑니다.' : '가장 가까운 갈림길로 되돌아가 왼쪽 것부터 봅니다.'; } };
  });
}
/** 가지가 b개씩이고 목표가 깊이 d의 마지막에 있을 때 만드는 노드의 수 */
export const madeBy = (b: number, d: number, rule: 'bfs' | 'ids') => Array.from({ length: d + 1 }, (_, i) => (rule === 'ids' ? d + 1 - i : 1) * b ** i).reduce((sum, count) => sum + count, 0);
