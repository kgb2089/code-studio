import type { AlgoStep, VisualKind } from '../types/learning';
import { josa } from './cs/josa';
import { boundHint, boundInput } from './branchBound';
import { bucketHint, bucketInput } from './moreSorts';
import { polyHint, polyInput } from './polynomial';

/* 허프만 코드 */
export interface HuffNode { weight: number; /** 잎에만 있는 글자 */ name?: string; left?: HuffNode; right?: HuffNode }
export interface ForestState { trees: HuffNode[]; /** 지금 꺼내거나 넣은 나무의 자리 */ active: number[]; codes?: [name: string, code: string, weight: number][] }
/** 글자 하나와 나온 횟수의 짝 2~8개. 글자는 겹치지 않는다. */
export function huffmanInput(raw: string): HuffNode[] | undefined {
  const parts = raw.trim().split(/\s*,\s*/), leaves: HuffNode[] = [];
  for (const part of parts) { const match = /^([A-Za-z가-힣])\s*:\s*(\d{1,3})$/.exec(part); if (!match || Number(match[2]) < 1 || leaves.some(leaf => leaf.name === match[1])) return; leaves.push({ name: match[1], weight: Number(match[2]) }); }
  return leaves.length >= 2 && leaves.length <= 8 ? leaves : undefined;
}
export const huffmanHint = '글자:횟수를 2~8개 입력하세요. 글자는 서로 달라야 하고 횟수는 1부터 999까지입니다.';
export const defaultHuffman = 'A:15, B:4, C:3, D:8, E:6, F:2';
const called = (node: HuffNode) => node.name ? `${node.name}(${node.weight})` : `합친 나무(${node.weight})`;
export function huffmanCodes(root: HuffNode): [string, string, number][] {
  const found: [string, string, number][] = [];
  const go = (node: HuffNode, code: string) => { if (node.name) found.push([node.name, code, node.weight]); else { go(node.left!, code + '0'); go(node.right!, code + '1'); } };
  go(root, ''); return found;
}
export function huffmanSteps(raw: string): AlgoStep[] {
  const leaves = huffmanInput(raw) ?? huffmanInput(defaultHuffman)!, steps: AlgoStep[] = [];
  let trees = [...leaves];
  const add = (description: string, active: number[] = [], more: Partial<ForestState> = {}) => steps.push({ stepNumber: steps.length, description, state: { trees: [...trees], active, ...more } });
  add(`허프만 코드 만들기 시작. 글자 ${leaves.length}개를 저마다 노드 하나짜리 나무로 봅니다.`);
  trees = [...leaves].sort((a, b) => a.weight - b.weight);
  add('횟수가 적은 것부터 늘어놓습니다. 횟수가 같으면 먼저 있던 것이 앞입니다.');
  while (trees.length > 1) {
    const [left, right, ...rest] = trees, joined: HuffNode = { weight: left.weight + right.weight, left, right };
    add(`가장 작은 둘을 고릅니다. ${called(left)}, ${called(right)}.`, [0, 1]);
    const at = rest.findIndex(tree => tree.weight > joined.weight), place = at < 0 ? rest.length : at;
    trees = [...rest.slice(0, place), joined, ...rest.slice(place)];
    add(`먼저 고른 것을 왼쪽, 나중 것을 오른쪽에 두고 합칩니다. ${left.weight} + ${right.weight} = ${joined.weight}. 횟수의 차례에 맞는 자리에 다시 넣습니다.`, [place]);
  }
  const codes = huffmanCodes(trees[0]), total = codes.reduce((sum, [, code, weight]) => sum + code.length * weight, 0), fixed = Math.ceil(Math.log2(leaves.length)), count = codes.reduce((sum, [, , weight]) => sum + weight, 0);
  add('나무가 하나 남았습니다. 뿌리에서 내려가며 왼쪽은 0, 오른쪽은 1을 적으면 글자마다 코드가 정해집니다.', [], { codes });
  add(`허프만 코드 완료! 모두 ${total}비트입니다. 글자마다 똑같이 ${fixed}비트를 쓰면 ${fixed * count}비트입니다.`, [], { codes });
  return steps;
}

/* 모든 쌍 최단 경로 */
export type Dist = (number | null)[][];
export interface MatrixState { dist: Dist; edges: [from: number, to: number, cost: number][]; /** 거쳐 갈 정점 */ via?: number; /** 보고 있는 칸 */ cell?: [number, number]; /** 이번에 고친 칸 */ changed?: boolean }
/** 0번부터 4번까지의 정점과 방향이 있는 길 */
export function matrixInput(raw: string): MatrixState['edges'] | undefined {
  const edges: MatrixState['edges'] = [];
  for (const part of raw.trim().split(/\s*,\s*/)) { const match = /^([0-4])\s*-\s*([0-4])\s*:\s*(\d{1,2})$/.exec(part); if (!match) return; const [u, v, w] = match.slice(1).map(Number); if (u === v || w < 1 || edges.some(edge => edge[0] === u && edge[1] === v)) return; edges.push([u, v, w]); }
  return edges;
}
export const matrixHint = '출발-도착:거리를 쉼표로 나누어 입력하세요. 정점은 0부터 4까지, 거리는 1부터 99까지이고 같은 길은 한 번만 적습니다.';
export const defaultMatrix = '0-1:9, 0-2:2, 2-1:3, 1-3:1, 3-0:4, 2-3:8';
export function matrixSteps(raw: string): AlgoStep[] {
  const edges = matrixInput(raw) ?? matrixInput(defaultMatrix)!, n = Math.max(...edges.flatMap(([u, v]) => [u, v])) + 1, steps: AlgoStep[] = [];
  const dist: Dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : null)); let fixes = 0, comparisons = 0;
  for (const [u, v, w] of edges) dist[u][v] = w;
  const add = (description: string, more: Partial<MatrixState> = {}) => steps.push({ stepNumber: steps.length, description, comparisons, state: { dist: dist.map(row => [...row]), edges, ...more } });
  add(`플로이드-워셜 시작. 바로 가는 길의 거리만 적었습니다. 자기 자신까지는 0이고, 바로 가는 길이 없으면 ∞입니다.`);
  for (let k = 0; k < n; k++) {
    add(`이제 ${josa(`${k}번`, '을', '를')} 거쳐 가도 됩니다. ${k}번 가로줄과 세로줄은 이번 바퀴에 바뀌지 않습니다.`, { via: k });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const first = dist[i][k], second = dist[k][j], now = dist[i][j]; if (i === j || i === k || j === k || first === null || second === null) continue;
      comparisons++; const sum = first + second, shorter = now === null || sum < now; if (shorter) { dist[i][j] = sum; fixes++; }
      add(`${i} → ${k} → ${josa(String(j), '은', '는')} ${first} + ${second} = ${sum}입니다. ${shorter ? `지금 적힌 ${now ?? '∞'}보다 짧아 고칩니다.` : `지금 적힌 ${now}보다 짧지 않아 그대로 둡니다.`}`, { via: k, cell: [i, j], changed: shorter });
    }
  }
  const blocked = dist.flat().filter(value => value === null).length;
  add(`모든 쌍의 최단 거리 완료! 칸을 ${fixes}번 고쳤습니다.${blocked ? ` ∞로 남은 ${blocked}칸은 갈 수 없는 쌍입니다.` : ''}`);
  return steps;
}

/** 입력의 모양을 미리 확인하는 그림. 화면과 진도 읽기가 함께 쓴다. */
export const inputRules: Partial<Record<VisualKind, { read(raw: string): unknown; hint: string }>> = {
  buckets: { read: bucketInput, hint: bucketHint },
  forest: { read: huffmanInput, hint: huffmanHint },
  matrix: { read: matrixInput, hint: matrixHint },
  polynomial: { read: polyInput, hint: polyHint },
  bound: { read: boundInput, hint: boundHint },
};
