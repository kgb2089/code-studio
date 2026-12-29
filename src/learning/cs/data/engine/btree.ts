import { josa } from '../../josa';
import { shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 차수 3인 B-트리. 한 노드에 키는 둘까지다. */
export interface Node { keys: number[]; kids: Node[] }
export const maxKeys = 2;
const copy = (node: Node): Node => ({ keys: [...node.keys], kids: node.kids.map(copy) });
export const leaves = (node: Node): Node[] => node.kids.length ? node.kids.flatMap(leaves) : [node];
export const levels = (node: Node): Node[][] => { const all = [[node]]; while (all.at(-1)![0].kids.length) all.push(all.at(-1)!.flatMap(each => each.kids)); return all; };
export const show = (node: Node) => `[${node.keys.join(' ')}]`;
const pathTo = (root: Node, key: number): Node[] => { const path = [root]; while (path.at(-1)!.kids.length) { const node = path.at(-1)!, at = node.keys.findIndex(each => key < each); path.push(node.kids[at < 0 ? node.kids.length - 1 : at]); } return path; };
/** 넣는 도중의 모습. 넘친 노드가 있으면 full에 담는다. */
export interface Scene { root: Node; key: number; kind: 'place' | 'up'; full?: Node }
export function insertAll(keys: readonly number[]): { root: Node; scenes: Scene[] } {
  let root: Node = { keys: [keys[0]], kids: [] }; const scenes: Scene[] = [];
  const keep = (key: number, kind: Scene['kind'], full?: Node) => { const before = copy(root), at = full && levels(root).flat().indexOf(full); scenes.push({ root: before, key, kind, ...(at === undefined ? {} : { full: levels(before).flat()[at] }) }); };
  for (const key of keys.slice(1)) {
    keep(key, 'place'); const path = pathTo(root, key); path.at(-1)!.keys.push(key); path.at(-1)!.keys.sort((a, b) => a - b);
    for (let i = path.length - 1; i >= 0 && path[i].keys.length > maxKeys; i--) {
      const node = path[i]; keep(key, 'up', node);
      const left: Node = { keys: node.keys.slice(0, 1), kids: node.kids.slice(0, 2) }, right: Node = { keys: node.keys.slice(2), kids: node.kids.slice(2) }, middle = node.keys[1];
      if (i) { const parent = path[i - 1], at = parent.kids.indexOf(node); parent.kids.splice(at, 1, left, right); parent.keys.splice(at, 0, middle); } else root = { keys: [middle], kids: [left, right] };
    }
  }
  return { root, scenes };
}
export const firstKeys: readonly number[] = [20, 50, 80, 60, 70, 30, 40];
export const randomKeys = (random: Random) => shuffled(Array.from({ length: 19 }, (_, i) => i * 5 + 5), random).slice(0, 7);
export function treeSteps(keys: readonly number[]): { steps: WalkStep[]; scenes: Scene[]; root: Node } {
  const { root, scenes } = insertAll(keys), used = scenes.filter(({ kind, root: now }) => kind === 'up' || leaves(now).length > 1);
  return { root, scenes: used, steps: used.map(({ root: now, key, kind, full }): WalkStep => {
    if (kind === 'up') { const [low, middle, high] = full!.keys; return { now: `${key} 넣기 · 넘침`, ask: `${show(full!)}에 키가 셋입니다. 부모로 올릴 키는?`, ...numbered(middle, [low, high]), told: `가운데인 ${josa(String(middle), '이', '가')} 올라가고 ${josa(String(low), '과', '와')} ${josa(String(high), '이', '가')} 나뉩니다.`, why: () => '넣은 차례와 관계없이 크기로 가운데인 것을 올립니다.' }; }
    const spots = leaves(now), at = pathTo(now, key).at(-1)!; return { now: `${key} 넣기`, ask: '어느 잎에 들어갈까요?', ...listed(show(at), spots.map(show)), told: at.keys.length < maxKeys ? '자리가 있어 그대로 넣었습니다.' : '넣었더니 키가 셋이 되었습니다.', why: () => `루트에서 시작해 ${key}보다 작은 키의 오른쪽, 큰 키의 왼쪽으로 내려가세요.` };
  }) };
}
