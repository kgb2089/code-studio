import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';
import { braces } from './logic';

/** 관계의 행렬. 행이 앞, 열이 뒤이다. */
export type Matrix = readonly (readonly boolean[])[];
export const matrixOf = (size: number, pairs: readonly (readonly [number, number])[]): Matrix => Array.from({ length: size }, (_, a) => Array.from({ length: size }, (_, b) => pairs.some(([x, y]) => x === a + 1 && y === b + 1)));
export const pairsOf = (matrix: Matrix) => matrix.flatMap((row, a) => row.flatMap((on, b) => on ? [[a + 1, b + 1] as [number, number]] : []));
const spots = (matrix: Matrix) => matrix.map((_, i) => i);
/** 성질을 어긴 곳을 하나 찾는다. 없으면 성질이 있다. */
export const breaks = {
  reflexive: (m: Matrix) => spots(m).filter(a => !m[a][a]).map(a => [a + 1]).at(0),
  symmetric: (m: Matrix) => spots(m).flatMap(a => spots(m).filter(b => m[a][b] && !m[b][a]).map(b => [a + 1, b + 1])).at(0),
  antisymmetric: (m: Matrix) => spots(m).flatMap(a => spots(m).filter(b => a < b && m[a][b] && m[b][a]).map(b => [a + 1, b + 1])).at(0),
  transitive: (m: Matrix) => spots(m).flatMap(a => spots(m).flatMap(b => spots(m).filter(c => m[a][b] && m[b][c] && !m[a][c]).map(c => [a + 1, b + 1, c + 1]))).at(0),
};
export function relationKind(m: Matrix): number { const base = !breaks.reflexive(m) && !breaks.transitive(m); return base && !breaks.symmetric(m) ? 0 : base && !breaks.antisymmetric(m) ? 1 : 2; }
export const relationKinds = ['동치 관계', '부분 순서 관계', '둘 다 아니다'] as const;
/** 거쳐 갈 점을 하나씩 늘린다. 걸음마다의 행렬을 모두 돌려준다. */
export function warshall(m: Matrix): Matrix[] { const list = [m]; for (const k of spots(m)) { const now = list.at(-1)!; list.push(now.map(row => row.map((on, j) => on || row[k] && now[k][j]))); } return list; }
export const closure = (m: Matrix) => warshall(m).at(-1)!;

export const firstRelation = matrixOf(4, [[1, 1], [2, 2], [3, 3], [4, 4], [1, 2], [2, 3], [1, 4]]);
/** 세 종류가 골고루 나오도록 만들고, 가끔 하나를 뺀다. */
export function randomRelation(random: Random): Matrix {
  for (;;) {
    const kind = between(random, 0, 2), pairs: [number, number][] = []; let m: Matrix;
    if (kind === 0) { const team = [1, 2, 3, 4].map(() => between(random, 0, 2)); m = matrixOf(4, team.flatMap((x, a) => team.flatMap((y, b) => x === y ? [[a + 1, b + 1] as [number, number]] : []))); }
    else if (kind === 1) { const line = shuffled([1, 2, 3, 4], random); line.forEach((a, i) => { pairs.push([a, a]); line.slice(i + 1).forEach(b => random() < .45 && pairs.push([a, b])); }); m = closure(matrixOf(4, pairs)); }
    else { for (let i = 0; i < 6; i++) pairs.push([between(random, 1, 4), between(random, 1, 4)]); m = matrixOf(4, pairs); }
    const all = pairsOf(m), other = all.filter(([a, b]) => a !== b); if (random() < .3 && all.length > 5) m = matrixOf(4, all.filter(pair => pair !== all[between(random, 0, all.length - 1)]));
    if (other.length > 1 && other.length < 10) return m;
  }
}
const yes = (right: boolean) => listed(right ? '그렇다' : '아니다', ['그렇다', '아니다']), pair = (list: readonly number[]) => `(${list.join(',')})`;
export function relationSteps(m: Matrix): WalkStep[] {
  const self = breaks.reflexive(m), mirror = breaks.symmetric(m), twin = breaks.antisymmetric(m), hop = breaks.transitive(m), kind = relationKind(m);
  return [
    { now: '반사', ask: '반사 관계일까요?', ...yes(!self), told: self ? `${pair([self[0], self[0]])} 자리가 0이므로 반사가 아닙니다.` : '대각선이 모두 1이므로 반사입니다.', why: () => '행렬의 대각선을 위에서부터 보세요. 그림에서는 모든 점에 고리가 있어야 합니다.' },
    { now: '대칭', ask: '대칭 관계일까요?', ...yes(!mirror), told: mirror ? `${pair(mirror)} 자리는 1인데 ${pair([mirror[1], mirror[0]])} 자리는 0이므로 대칭이 아닙니다.` : '대각선을 접으면 1이 모두 겹치므로 대칭입니다.', why: () => '1이 적힌 칸마다 대각선 건너편의 칸도 1인지 보세요.' },
    { now: '반대칭', ask: '반대칭 관계일까요?', ...yes(!twin), told: twin ? `${pair(twin)}, ${pair([twin[1], twin[0]])} 자리가 모두 1이므로 반대칭이 아닙니다.` : '서로 다른 두 점이 양쪽으로 이어진 곳이 없으므로 반대칭입니다.', why: () => '서로 다른 두 점이 양쪽으로 이어진 곳이 하나라도 있는지 찾으세요. 고리는 상관없습니다.' },
    { now: '추이', ask: '추이 관계일까요?', ...yes(!hop), told: hop ? `${hop[0]} → ${hop[1]} → ${josa(String(hop[2]), '으로', '로')} 갈 수 있지만 ${pair([hop[0], hop[2]])} 자리가 0이므로 추이가 아닙니다.` : '두 걸음에 갈 수 있는 곳은 모두 한 걸음에도 갑니다. 추이입니다.', why: () => '화살표 둘을 이어 간 곳마다 바로 가는 화살표가 있는지 보세요. 갔다가 돌아오는 것도 이은 것입니다.' },
    { now: '모아 보기', ask: '이 관계는?', ...listed(relationKinds[kind], relationKinds), told: ['반사, 대칭, 추이를 모두 갖추었습니다.', '반사, 반대칭, 추이를 모두 갖추었습니다.', '반사와 추이 가운데 모자란 것이 있거나, 대칭도 반대칭도 아닙니다.'][kind], why: () => '반사와 추이가 모두 있는지 먼저 보고, 대칭과 반대칭으로 가르세요.' },
  ];
}

export const firstPaths = matrixOf(4, [[1, 2], [2, 3], [3, 1], [3, 4]]);
export function randomPaths(random: Random): Matrix {
  for (;;) { const all = shuffled([1, 2, 3, 4].flatMap(a => [1, 2, 3, 4].filter(b => a !== b).map(b => [a, b] as [number, number])), random).slice(0, between(random, 4, 5)), m = matrixOf(4, all), list = warshall(m), added = list.slice(1).map((next, i) => pairsOf(next).length - pairsOf(list[i]).length); if (added.filter(Boolean).length > 1 && pairsOf(list.at(-1)!).length < 16) return m; }
}
export function warshallSteps(m: Matrix): WalkStep[] {
  const list = warshall(m), size = (at: number) => pairsOf(list[at]).length;
  return [...spots(m).map((k): WalkStep => {
    const now = list[k], enter = spots(m).filter(a => now[a][k]).map(a => a + 1), leave = spots(m).filter(b => now[k][b]).map(b => b + 1), fresh = pairsOf(list[k + 1]).filter(([a, b]) => !now[a - 1][b - 1]), count = fresh.length;
    return { now: `${josa(String(k + 1), '을', '를')} 거쳐 가기`, ask: `새로 1이 되는 칸은 몇 개일까요?`, ...numbered(count, [enter.length * leave.length, count + 1, count + 2, count - 1], '개'), told: count ? `새로 더한 짝은 ${fresh.map(pair).join(', ')}입니다.` : '이미 모두 있거나 이을 것이 없습니다.', why: () => `${k + 1}로 들어오는 점은 ${braces(enter)}, ${k + 1}에서 나가는 점은 ${braces(leave)}입니다. 짝지은 칸 가운데 아직 0인 것만 세세요.` }; }),
    { now: '다 채운 뒤', ask: '추이 폐쇄의 순서쌍은 모두 몇 개일까요?', ...numbered(size(4), [size(0), size(4) - 1, size(4) + 1, size(4) - size(0)], '개'), told: `처음 ${size(0)}개에 ${size(4) - size(0)}개를 더했습니다.`, why: () => '행렬에서 1을 모두 세세요. 대각선도 셉니다.' }];
}

/** 나머지로 묶기 */
export interface Classes { list: readonly number[]; by: number }
export const groupsOf = ({ list, by }: Classes) => Array.from({ length: by }, (_, rest) => list.filter(value => value % by === rest)).filter(group => group.length).sort((a, b) => a[0] - b[0]);
export const firstClasses: Classes = { list: [2, 3, 5, 6, 8, 9, 11, 13], by: 3 };
export function randomClasses(random: Random): Classes { for (;;) { const it = { list: shuffled(Array.from({ length: 18 }, (_, i) => i + 1), random).slice(0, 8).sort((a, b) => a - b), by: between(random, 3, 4) }, groups = groupsOf(it); if (groups.length > 2 && groups.every(group => group.length < 5) && new Set(groups.map(group => group.length)).size > 1) return it; } }
export function classSteps(it: Classes): WalkStep[] {
  const groups = groupsOf(it), pairs = groups.reduce((sum, group) => sum + group.length ** 2, 0);
  return [...groups.map((group, i): WalkStep => { const head = group[0], others = [group.filter((_, at) => at !== group.length - 1 || group.length === 1).concat(groups[(i + 1) % groups.length][0]).sort((a, b) => a - b), it.list.filter(value => value % 2 === head % 2 && value >= head), groups[(i + 1) % groups.length]], labels = [...new Set([group, ...others].map(braces))].slice(0, 4).sort((a, b) => a < b ? -1 : 1); return { now: `[${head}]`, ask: `${josa(String(head), '과', '와')} 동치인 것을 모두 모으면?`, ...listed(braces(group), labels), told: `${josa(String(it.by), '으로', '로')} 나눈 나머지가 모두 ${head % it.by}입니다.`, why: () => `${josa(String(head), '을', '를')} ${josa(String(it.by), '으로', '로')} 나눈 나머지를 구하고, 나머지가 같은 것을 빠짐없이 모으세요.` }; }),
    { now: '묶음의 수', ask: '동치류는 모두 몇 개일까요?', ...numbered(groups.length, [it.by === groups.length ? it.by + 1 : it.by, it.list.length, groups.length - 1], '개'), told: `${groups.length}개의 묶음이 겹치지도 빠지지도 않으므로 분할입니다.`, why: () => '이 집합에 실제로 있는 묶음만 세세요.' },
    { now: '순서쌍으로 적으면', ask: '이 관계를 순서쌍으로 모두 적으면 몇 개일까요?', ...numbered(pairs, [it.list.length, it.list.length ** 2, pairs - it.list.length], '개'), told: `묶음마다 크기를 제곱해 더하면 ${groups.map(group => `${group.length}²`).join(' + ')} = ${pairs}개입니다.`, why: () => '한 묶음 안에서는 자기 자신까지 모든 둘이 이어집니다. 묶음마다 세어 더하세요.' }];
}

/** 약수 관계로 순서를 준 집합 */
export const orders: readonly (readonly number[])[] = [[2, 3, 4, 6, 8, 12], [1, 2, 3, 4, 6, 12], [2, 4, 5, 10, 12, 20, 25], [1, 2, 3, 5, 6, 10, 15, 30], [1, 2, 4, 5, 10, 20], [3, 5, 6, 9, 15, 18, 45], [1, 2, 3, 4, 6, 9]];
export const under = (a: number, b: number) => b % a === 0;
export const covers = (list: readonly number[]) => list.flatMap(a => list.filter(b => a !== b && under(a, b) && !list.some(c => c !== a && c !== b && under(a, c) && under(c, b))).map(b => [a, b] as const));
export const maximal = (list: readonly number[]) => list.filter(a => !list.some(b => a !== b && under(a, b))), minimal = (list: readonly number[]) => list.filter(a => !list.some(b => a !== b && under(b, a)));
export const greatest = (list: readonly number[]) => list.find(a => list.every(b => under(b, a)));
export const join = (list: readonly number[], a: number, b: number) => { const above = list.filter(c => under(a, c) && under(b, c)); return above.find(c => above.every(d => under(c, d))); };
export const meet = (list: readonly number[], a: number, b: number) => { const below = list.filter(c => under(c, a) && under(c, b)); return below.find(c => below.every(d => under(d, c))); };
/** 아래에서부터 몇 번째 층인지 */
export const levelOf = (list: readonly number[], at: number): number => Math.max(-1, ...list.filter(a => a !== at && under(a, at)).map(a => levelOf(list, a))) + 1;
export interface Order { which: number; pair: readonly [number, number] }
/** 비교할 수 없는 두 원소 */
export const loose = (list: readonly number[]) => list.flatMap((a, i) => list.slice(i + 1).filter(b => !under(a, b) && !under(b, a)).map(b => [a, b] as const));
export const firstOrder: Order = { which: 0, pair: [4, 6] };
export function randomOrder(random: Random): Order { const which = between(random, 0, orders.length - 1), all = loose(orders[which]); return { which, pair: all[between(random, 0, all.length - 1)] }; }
export function orderSteps({ which, pair: [a, b] }: Order): WalkStep[] {
  const list = orders[which], top = maximal(list), low = minimal(list), most = greatest(list), up = join(list, a, b), down = meet(list, a, b), none = '없다', and = (values: readonly number[]) => values.join(', ');
  const one = (right: number | undefined, near: readonly number[]) => { const label = right === undefined ? none : String(right), others = shuffledOut(near, right).slice(0, 3); return listed(label, [...new Set([...others, ...(right === undefined ? [] : [right])])].sort((x, y) => x - y).map(String).concat(none)); };
  const group = (right: readonly number[], other: readonly number[]) => listed(and(right), [...new Set([and(right), and(other), and(right.slice(0, 1)), and(list.slice(1, 3)), and(list.slice(-2))])].slice(0, 4).sort((x, y) => x.length - y.length || (x < y ? -1 : 1)));
  return [
    { now: '극대 원소', ask: '극대 원소를 모두 고르면?', ...group(top, low), told: `${and(top)} 위에는 아무것도 없습니다.`, why: () => '위로 올라가는 선이 하나도 없는 것을 모두 찾으세요.' },
    { now: '극소 원소', ask: '극소 원소를 모두 고르면?', ...group(low, top), told: `${and(low)} 아래에는 아무것도 없습니다.`, why: () => '아래로 내려가는 선이 하나도 없는 것을 모두 찾으세요.' },
    { now: '최대 원소', ask: '최대 원소는?', ...one(most, top), told: most === undefined ? '극대 원소가 둘 이상이라 모두보다 위에 있는 것은 없습니다.' : `모든 원소가 ${most}의 약수이므로 ${most}입니다.`, why: () => '모든 원소에서 위로만 올라가 닿을 수 있는 하나가 있어야 합니다.' },
    { now: `${josa(String(a), '과', '와')} ${b}`, ask: '둘의 최소 상계는?', ...one(up, list.filter(c => c > Math.min(a, b))), told: up === undefined ? '둘보다 모두 위에 있으면서 가장 작은 하나가 없습니다.' : `둘에서 올라가 처음 만나는 ${up}입니다.`, why: () => '두 수의 배수이면서 이 집합에 있는 것을 모두 찾고, 그 가운데 나머지 모두의 약수인 것을 고르세요.' },
    { now: `${josa(String(a), '과', '와')} ${b}`, ask: '둘의 최대 하계는?', ...one(down, list.filter(c => c < Math.max(a, b))), told: down === undefined ? '둘보다 모두 아래에 있는 것 가운데 가장 큰 하나가 없습니다.' : `둘에서 내려가 처음 만나는 ${down}입니다.`, why: () => '두 수의 약수이면서 이 집합에 있는 것 가운데 가장 큰 것을 찾으세요.' },
  ];
}
const shuffledOut = (list: readonly number[], right?: number) => list.filter(value => value !== right);
