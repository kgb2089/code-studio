import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

export type Spot = readonly [number, number];
/** 거리의 제곱. 가까운 차례는 제곱근을 구하지 않아도 같다. */
export const far = (a: Spot, b: Spot) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const spotText = ([x, y]: Spot) => `(${x}, ${y})`;
export const teams = ['세모', '네모'] as const;

/** 최근접 이웃. 점의 이름은 A부터이다. */
export interface Neighbors { spots: readonly { at: Spot; team: 0 | 1 }[]; ask: Spot }
export const spotName = (i: number) => 'ABCDEFGH'[i];
export const nearest = ({ spots, ask }: Neighbors) => spots.map((_, i) => i).sort((a, b) => far(spots[a].at, ask) - far(spots[b].at, ask) || a - b);
export const vote = (all: Neighbors, k: number) => { const ones = nearest(all).slice(0, k).filter(i => all.spots[i].team).length; return ones * 2 > k ? 1 : 0; };
export const firstNeighbors: Neighbors = { ask: [4, 4], spots: [{ at: [4, 5], team: 0 }, { at: [6, 4], team: 1 }, { at: [2, 3], team: 1 }, { at: [1, 5], team: 0 }, { at: [7, 7], team: 0 }, { at: [6, 2], team: 1 }, { at: [2, 1], team: 1 }] };
export const goodNeighbors = (all: Neighbors) => { const list = all.spots.map(each => far(each.at, all.ask)); return new Set(list).size === list.length && !list.includes(0) && vote(all, 1) !== vote(all, 3) && new Set(all.spots.map(each => each.at.join())).size === list.length; };
export function randomNeighbors(random: Random): Neighbors {
  for (;;) { const all: Neighbors = { ask: [between(random, 3, 5), between(random, 3, 5)], spots: Array.from({ length: 7 }, () => ({ at: [between(random, 1, 7), between(random, 1, 7)] as const, team: random() < 0.5 ? 0 : 1 })) }; if (goodNeighbors(all)) return all; }
}
/** 걸음마다 이미 찾은 이웃의 수 */
export function neighborSteps(all: Neighbors): { found: number; step: WalkStep }[] {
  const order = nearest(all), { spots, ask } = all, long = (i: number) => far(spots[i].at, ask);
  const find = (n: number): WalkStep => { const list = order.slice(n, n + 3).sort((a, b) => a - b); return { now: `${n + 1}번째 이웃`, ask: `물음표 ${spotText(ask)}에 ${n ? '그다음으로 ' : '가장 '}가까운 점은?`, ...listed(spotName(order[n]), list.map(i => `${spotName(i)}`)), told: `${spotName(order[n])}입니다. 거리의 제곱이 ${josa(String(long(order[n])), '으로', '로')} 가장 작습니다.`, why: pick => `${spotName(list[pick])}까지는 거리의 제곱이 ${long(list[pick])}입니다. 더 가까운 점이 있습니다.` }; };
  const decide = (k: number): WalkStep => { const team = vote(all, k), count = order.slice(0, k).filter(i => spots[i].team === team).length; return { now: `k = ${k}`, ask: `가까운 ${k}개를 보면 물음표는 어느 무리일까요?`, ...listed(teams[team], teams), told: `${teams[team]}입니다. ${k === 1 ? '가장 가까운 하나를 그대로 따릅니다.' : `${k}개 가운데 ${count}개가 ${teams[team]}입니다.`}`, why: () => '찾은 이웃의 모양을 세어 더 많은 쪽을 고르세요.' }; };
  return [{ found: 0, step: find(0) }, { found: 1, step: decide(1) }, { found: 1, step: find(1) }, { found: 2, step: find(2) }, { found: 3, step: decide(3) }];
}

/** k-평균. 중심은 두 개이다. */
export interface Means { spots: readonly Spot[]; start: readonly [Spot, Spot] }
export interface Round { centers: readonly [Spot, Spot]; side: readonly (0 | 1)[] }
const middle = (list: readonly Spot[]): Spot => [list.reduce((sum, [x]) => sum + x, 0) / list.length, list.reduce((sum, [, y]) => sum + y, 0) / list.length];
export function kMeans({ spots, start }: Means): Round[] {
  const rounds: Round[] = []; let centers = start;
  while (rounds.length < 9) { const side = spots.map(spot => far(spot, centers[0]) <= far(spot, centers[1]) ? 0 : 1) as (0 | 1)[]; rounds.push({ centers, side }); const next = [0, 1].map(each => middle(spots.filter((_, i) => side[i] === each))) as unknown as readonly [Spot, Spot]; if (next.join() === centers.join() || next.flat().some(Number.isNaN)) break; centers = next; }
  return rounds;
}
export const firstMeans: Means = { spots: [[5, 7], [2, 5], [3, 5], [2, 7], [7, 1], [5, 3]], start: [[5, 7], [2, 5]] };
const tie = ({ spots }: Means, rounds: readonly Round[]) => rounds.some(({ centers }) => spots.some(spot => far(spot, centers[0]) === far(spot, centers[1])));
export const goodMeans = (means: Means) => { const rounds = kMeans(means); return rounds.length > 2 && rounds.length < 5 && !tie(means, rounds) && rounds.every(({ centers, side }) => centers.flat().every(value => Number.isInteger(value * 2)) && new Set(side).size === 2) && rounds.at(-1)!.side.filter(each => each).length > 1 && rounds.at(-1)!.side.filter(each => !each).length > 1 && meanSteps(means).length < 13; };
export function randomMeans(random: Random): Means {
  for (;;) { const spots = shuffled(Array.from({ length: 49 }, (_, i) => [i % 7 + 1, Math.floor(i / 7) + 1] as const), random).slice(0, 6), means: Means = { spots, start: [spots[0], spots[1]] }; if (goodMeans(means)) return means; }
}
export const centerNames = ['P', 'Q'] as const;
export interface MeanStep { round: number; /** 이 걸음에서 색을 칠한 점 */ shown: readonly number[]; ask?: number; /** 새 중심까지 그린 수 */ moved: number; step: WalkStep }
export function meanSteps(means: Means): MeanStep[] {
  const { spots } = means, rounds = kMeans(means), name = centerNames;
  return rounds.flatMap(({ centers, side }, r): MeanStep[] => {
    const gap = (i: number) => Math.abs(far(spots[i], centers[0]) - far(spots[i], centers[1])), all = spots.map((_, i) => i);
    // 바뀐 점을 먼저 묻고, 없으면 두 중심에서 비슷하게 먼 점을 묻는다.
    const asked = r ? all.filter(i => rounds[r - 1].side[i] !== side[i]).slice(0, 2) : [...all].sort((a, b) => gap(a) - gap(b)).slice(0, 2).sort((a, b) => a - b), list = asked.length ? asked : [...all].sort((a, b) => gap(a) - gap(b)).slice(0, 1);
    const asks = list.map((i, n): MeanStep => ({ round: r, shown: all.filter(each => !list.slice(n).includes(each)), ask: i, moved: 0, step: { now: `${r + 1}번째 묶기`, ask: `${spotName(i)} ${spotText(spots[i])}에 더 가까운 중심은?`, ...listed(name[side[i]], name), told: `${name[side[i]]}입니다. 거리의 제곱이 P까지는 ${far(spots[i], centers[0])}, Q까지는 ${far(spots[i], centers[1])}입니다.`, why: () => `P ${spotText(centers[0])}까지와 Q ${spotText(centers[1])}까지의 거리를 견주어 보세요.` } }));
    const next = rounds[r + 1]?.centers; if (!next) return [...asks, { round: r, shown: all, moved: 0, step: { now: `${r + 1}번째 묶은 뒤`, ask: '바뀐 점이 없습니다. 다음은 무엇을 할까요?', ...listed('끝낸다', ['끝낸다', '중심을 다시 아무 데나 놓는다', '무리의 수를 하나 늘린다']), told: '묶음이 그대로이면 중심도 그대로이므로 끝냅니다.', why: () => '묶음이 그대로이면 평균도 그대로입니다. 더 해도 달라지지 않습니다.' } }];
    const moves = [0, 1].filter(each => next[each].join() !== centers[each].join()).map((each, n): MeanStep => {
      const mine = all.filter(i => side[i] === each), right = spotText(next[each]), [x, y] = next[each], options = [...new Set([right, spotText(centers[each]), spotText([x + 1, y]), spotText([x, y > 1 ? y - 1 : y + 1]), spotText([y, x])])].slice(0, 4).sort();
      return { round: r, shown: all, moved: n, step: { now: `중심 ${name[each]} 옮기기`, ask: `${josa(name[each], '으로', '로')} 묶인 점은 ${mine.map(i => spotText(spots[i])).join(', ')}입니다. 새 중심은?`, ...listed(right, options), told: `x의 평균은 ${x}, y의 평균은 ${y}입니다.`, why: () => 'x끼리, y끼리 더해 점의 수로 나누세요.' } }; });
    return [...asks, ...moves];
  });
}

/** 혼동 행렬. 글자의 앞은 맞았는지, 뒤는 어떻게 예측했는지 */
export interface Checks { real: readonly boolean[]; said: readonly boolean[] }
export function matrix({ real, said }: Checks) { const count = (a: boolean, b: boolean) => real.filter((each, i) => each === a && said[i] === b).length; return { tp: count(true, true), fn: count(true, false), fp: count(false, true), tn: count(false, false) }; }
const bits = (text: string) => [...text].map(each => each === '1');
export const firstChecks: Checks = { real: bits('1101001010'), said: bits('1001111010') };
export const goodChecks = (checks: Checks) => { const { tp, fn, fp, tn } = matrix(checks); return Math.min(tp, fn, fp, tn) > 0 && tp > 1 && fn !== fp && tn > 1; };
export function randomChecks(random: Random): Checks { for (;;) { const real = Array.from({ length: 10 }, () => random() < 0.5), checks = { real, said: real.map(each => random() < 0.68 ? each : !each) }; if (goodChecks(checks)) return checks; } }
export const cells = [['tp', '참 양성(TP)', '있다고 했고 맞았다'], ['fp', '거짓 양성(FP)', '있다고 했는데 틀렸다'], ['fn', '거짓 음성(FN)', '없다고 했는데 틀렸다'], ['tn', '참 음성(TN)', '없다고 했고 맞았다']] as const;
export const rates = (checks: Checks) => { const { tp, fn, fp, tn } = matrix(checks); return [['정확도', tp + tn, tp + tn + fp + fn, '전체 가운데 맞힌 것'], ['정밀도', tp, tp + fp, '있다고 한 것 가운데 정말 있는 것'], ['재현율', tp, tp + fn, '정말 있는 것 가운데 찾아낸 것']] as const; };
export const percent = (top: number, bottom: number) => `${Math.round(top / bottom * 1000) / 10}%`;
export function checkSteps(checks: Checks): WalkStep[] {
  const table = matrix(checks), { tp, fn, fp, tn } = table;
  return [...cells.map(([id, name, note]): WalkStep => ({ now: name, ask: `${note}. 모두 몇 장일까요?`, ...numbered(table[id], [table[id] + 1, table[id] - 1, table[id] + 2], '장'), told: `${name.slice(0, -4)}은 ${table[id]}장입니다.`, why: () => '사진마다 실제와 예측을 짝지어 세어 보세요.' })),
    ...rates(checks).map(([name, top, bottom, note]): WalkStep => { const right = `${top}/${bottom}`, options = [...new Set([right, `${tp}/${tp + fp}`, `${tp}/${tp + fn}`, `${tp + tn}/10`, `${tp}/10`, `${tn}/${tn + fp}`])].slice(0, 4).sort(); return { now: name, ask: `${josa(name, '은', '는')} ${note}의 비율입니다. 얼마일까요?`, ...listed(right, options), told: `${top}장을 ${bottom}장으로 나누면 ${percent(top, bottom)}입니다.`, why: () => name === '정확도' ? '맞힌 것은 참 양성과 참 음성입니다. 전체로 나누세요.' : name === '정밀도' ? `있다고 한 것은 ${tp} + ${fp}장입니다. 이것으로 나누세요.` : `정말 있는 것은 ${tp} + ${fn}장입니다. 이것으로 나누세요.` }; })];
}
