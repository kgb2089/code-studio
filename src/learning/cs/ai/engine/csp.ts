import { josa } from '../../josa';
import { shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 지도 색칠. 지역은 이름의 차례로 0부터이고, places는 그림에서의 자리이다. */
export interface Land { size: number; roads: readonly (readonly [number, number])[]; places: readonly number[] }
export const colors = ['파랑', '주황', '초록'] as const;
export const landName = (i: number) => 'ABCDEFG'[i];
/** 그림의 자리 여섯 군데. 두 줄 세 칸 */
export const landSpots = [[50, 40], [170, 40], [290, 40], [50, 140], [170, 140], [290, 140]] as const;
export const near = ({ roads }: Pick<Land, 'roads'>, i: number) => roads.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : []).sort((a, b) => a - b);

/** 한 번 고를 때마다 하나씩. pick이 -1이면 칠할 색이 없어 되돌아간다. */
export interface Paint { node: number; filled: readonly number[]; tried: number; pick: number }
/** 이름의 차례로, 색은 파랑부터 넣어 보는 되추적 */
export function paint(land: Land): Paint[] {
  const log: Paint[] = [], filled: number[] = []; let tried = -1;
  while (filled.length < land.size && log.length < 60) {
    const node = filled.length, around = near(land, node).filter(each => each < node).map(each => filled[each]), pick = colors.findIndex((_, color) => color > tried && !around.includes(color));
    log.push({ node, filled: [...filled], tried, pick });
    if (pick >= 0) { filled.push(pick); tried = -1; } else if (!filled.length) break; else tried = filled.pop()!;
  }
  return log;
}
export const backs = (land: Land) => paint(land).filter(each => each.pick < 0).length;
const none = '칠할 색이 없다';
export function paintSteps(land: Land): WalkStep[] {
  return paint(land).map(({ node, filled, tried, pick }) => {
    const clash = (color: number) => near(land, node).find(each => each < node && filled[each] === color), name = landName(node);
    return { now: tried < 0 ? `${josa(name, '을', '를')} 칠할 차례` : `${josa(name, '으로', '로')} 되돌아옴`, ask: tried < 0 ? `파랑, 주황, 초록의 차례로 넣어 봅니다. ${name}에 칠할 색은?` : `${name}의 ${josa(colors[tried], '을', '를')} 지웠습니다. 다음으로 칠할 색은?`,
      ...listed(pick < 0 ? none : colors[pick], [...colors, none]),
      told: pick < 0 ? `남은 색이 없습니다. ${josa(landName(node - 1), '으로', '로')} 되돌아가 다른 색을 넣어 봅니다.` : node === land.size - 1 ? `${josa(name, '을', '를')} ${josa(colors[pick], '으로', '로')} 칠해 모두 채웠습니다.` : `${josa(name, '을', '를')} ${josa(colors[pick], '으로', '로')} 칠합니다. 이웃과 겹치지 않습니다.`,
      why: at => { if (at === colors.length) return '아직 넣어 볼 수 있는 색이 있습니다.'; if (at <= tried) return '되돌아오기 전에 이미 넣어 본 색입니다.'; const other = clash(at); return other !== undefined ? `이웃한 ${josa(landName(other), '이', '가')} 이미 ${colors[at]}입니다.` : '넣을 수 있지만, 차례가 앞선 색부터 넣어 봅니다.'; } };
  });
}

/** 남은 색이 가장 적은 지역부터 칠하고, 칠할 때마다 이웃에서 그 색을 지운다. */
export interface Lean { node: number; color: number; left: readonly (readonly number[])[]; filled: readonly number[] }
export function lean(land: Land): Lean[] {
  const left = Array.from({ length: land.size }, () => colors.map((_, i) => i)), filled = Array<number>(land.size).fill(-1), log: Lean[] = [];
  const free = (node: number) => near(land, node).filter(each => filled[each] < 0).length;
  while (filled.includes(-1)) {
    const node = filled.flatMap((color, i) => color < 0 ? [i] : []).sort((a, b) => left[a].length - left[b].length || free(b) - free(a) || a - b)[0], color = left[node][0]; if (color === undefined) return [];
    log.push({ node, color, left: left.map(list => [...list]), filled: [...filled] }); filled[node] = color; left[node] = [color];
    for (const other of near(land, node)) if (filled[other] < 0) left[other] = left[other].filter(each => each !== color);
  }
  return log;
}
export const colorList = (list: readonly number[]) => list.length ? list.map(i => colors[i]).join(', ') : '없음';
/** 걸음마다 그림에 보일 것. filled는 칠한 색, left는 남은 색, hide는 묻고 있는 지역 */
export interface LeanAsk { step: WalkStep; filled: readonly number[]; left: readonly (readonly number[])[]; hide?: number; here?: number }
export function leanAsks(land: Land): LeanAsk[] {
  const log = lean(land);
  return log.flatMap(({ node, color, left, filled }, i): LeanAsk[] => {
    const open = filled.flatMap((each, k) => each < 0 ? [k] : []), least = left[node].length, wide = open.filter(each => left[each].length > least).slice(0, 3), asks: LeanAsk[] = [], after = filled.map((each, k) => k === node ? color : each);
    if (wide.length) asks.push({ filled, left, step: (() => { const all = [node, ...wide].sort((a, b) => a - b); return { now: `${i}곳을 칠한 뒤`, ask: '다음에 칠할 지역은?', ...listed(landName(node), all.map(landName)), told: `${landName(node)}에 남은 색이 ${least}가지로 가장 적습니다. ${josa(colors[color], '으로', '로')} 칠합니다.`, why: at => `${landName(all[at])}에는 아직 ${left[all[at]].length}가지가 남았습니다. 더 급한 곳이 있습니다.` }; })() });
    const hit = near(land, node).filter(each => filled[each] < 0 && left[each].includes(color)).sort((a, b) => left[a].length - left[b].length || a - b)[0];
    if (hit !== undefined) { const before = left[hit], rest = before.filter(each => each !== color), after2 = left.map((list, k) => k === node ? [color] : filled[k] < 0 && near(land, node).includes(k) ? list.filter(each => each !== color) : list);
      const wrong = [before, before.filter((_, k) => k), before.slice(0, -1), [color]].map(colorList), all = [...new Set([colorList(rest), ...wrong])].slice(0, 4).sort();
      asks.push({ filled: after, left: after2, hide: hit, here: node, step: { now: `${josa(landName(node), '을', '를')} ${josa(colors[color], '으로', '로')} 칠함`, ask: `이웃한 ${landName(hit)}에 남는 색은?`, ...listed(colorList(rest), all), told: `${landName(hit)}에서 ${josa(colors[color], '을', '를')} 지웁니다. 남은 색은 ${colorList(rest)}입니다.`, why: at => all[at].split(', ').includes(colors[color]) ? `${landName(node)}와 이웃하므로 ${josa(colors[color], '을', '를')} 쓸 수 없습니다.` : `${josa(colors[color], '을', '를')} 빼고는 그대로 남습니다. 칠하기 전에는 ${colorList(before)}이었습니다.` } }); }
    return asks;
  });
}
const pairs = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]] as const;
/** 가로, 세로와 대각선 하나씩으로 이은 지도. 선이 겹치지 않는다. */
export function randomLand(random: Random): Land {
  for (;;) {
    const places = shuffled([0, 1, 2, 3, 4, 5], random), at = (place: number) => places.indexOf(place), all = [...pairs, random() < 0.5 ? [0, 4] : [1, 3], random() < 0.5 ? [1, 5] : [2, 4]].filter(() => random() < 0.85);
    const land: Land = { size: 6, places, roads: all.map(([a, b]) => [at(a), at(b)].sort((x, y) => x - y) as unknown as readonly [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]) }; if (goodLand(land)) return land;
  }
}
/** 이름의 차례로 하면 한두 번 되돌아가고, 남은 색이 적은 곳부터 하면 되돌아가지 않는 지도 */
export const goodLand = (land: Land) => { const back = backs(land), log = paint(land); return back > 0 && back < 4 && log.length < 13 && log.every(each => each.pick >= 0 || each.node > 0) && lean(land).length === land.size && Array.from({ length: land.size }, (_, i) => near(land, i).length).every(count => count > 1) && leanAsks(land).length > 5; };

/** 두 변수의 관계. gap은 a = b + gap */
export type Bond = { a: number; b: number; kind: 'less' } | { a: number; b: number; kind: 'gap'; gap: number } | { a: number; b: number; kind: 'sum'; sum: number };
export interface Net { most: number; bonds: readonly Bond[] }
export const varName = (i: number) => 'XYZ'[i];
export const bondText = (bond: Bond) => { const a = varName(bond.a), b = varName(bond.b); return bond.kind === 'less' ? `${a} < ${b}` : bond.kind === 'gap' ? `${a} = ${b} + ${bond.gap}` : `${a} + ${b} = ${bond.sum}`; };
export const keeps = (bond: Bond, a: number, b: number) => bond.kind === 'less' ? a < b : bond.kind === 'gap' ? a === b + bond.gap : a + b === bond.sum;
export interface Trim { bond: Bond; node: number; before: readonly number[]; after: readonly number[]; ranges: readonly (readonly number[])[] }
/** 제약마다 두 쪽을 번갈아 살펴 짝이 없는 값을 지운다. 바뀐 때만 적는다. */
export function trim({ most, bonds }: Net): { log: Trim[]; ranges: number[][] } {
  const ranges = [0, 1, 2].map(() => Array.from({ length: most }, (_, i) => i + 1)), log: Trim[] = [];
  for (let again = true; again;) { again = false; for (const bond of bonds) for (const node of [bond.a, bond.b]) {
    const other = node === bond.a ? bond.b : bond.a, after = ranges[node].filter(value => ranges[other].some(each => node === bond.a ? keeps(bond, value, each) : keeps(bond, each, value)));
    if (after.length < ranges[node].length) { log.push({ bond, node, before: ranges[node], after, ranges: ranges.map(list => [...list]) }); ranges[node] = after; again = true; }
  } }
  return { log, ranges };
}
/** 세 변수의 값을 모두 넣어 본 답 */
export const solve = ({ most, bonds }: Net) => Array.from({ length: most ** 3 }, (_, i) => [i % most + 1, Math.floor(i / most) % most + 1, Math.floor(i / most ** 2) + 1]).filter(value => bonds.every(bond => keeps(bond, value[bond.a], value[bond.b])));
export function trimSteps(net: Net): WalkStep[] {
  return trim(net).log.map(({ bond, node, before, after, ranges }) => {
    const other = node === bond.a ? bond.b : bond.a, text = (list: readonly number[]) => list.join(', '), gone = before.filter(value => !after.includes(value)), all = [...new Set([after, before, after.slice(1), after.slice(0, -1), before.slice(1), before.slice(0, -1), gone].filter(list => list.length).map(text))].slice(0, 4).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    return { now: bondText(bond), ask: `${varName(node)}의 값마다 ${varName(other)}에 짝이 있는지 봅니다. ${varName(node)}에 남는 값은?`, ...listed(text(after), all), told: `${varName(node)}에서 ${josa(text(gone), '을', '를')} 지웁니다. ${varName(other)}에 짝이 없습니다.`,
      why: at => { const list = all[at].split(', ').map(Number), extra = list.find(value => !after.includes(value)); return extra !== undefined ? `${varName(node)}가 ${extra}이면 ${varName(other)}의 ${text(ranges[other])} 가운데 제약을 지키는 값이 없습니다.` : '짝이 있는 값까지 지웠습니다.'; } };
  });
}
export const firstNet: Net = { most: 4, bonds: [{ a: 0, b: 1, kind: 'less' }, { a: 1, b: 2, kind: 'less' }] };
export const goodNet = (net: Net) => { const { log, ranges } = trim(net); return solve(net).length > 0 && log.length > 3 && log.length < 9 && ranges.some(list => list.length < net.most); };
export function randomNet(random: Random): Net {
  const pick = (count: number) => Math.floor(random() * count), bond = (a: number, b: number, most: number): Bond => { const [x, y] = random() < 0.5 ? [a, b] : [b, a], kind = pick(3); return kind === 0 ? { a: x, b: y, kind: 'less' } : kind === 1 ? { a: x, b: y, kind: 'gap', gap: 1 + pick(2) } : { a, b, kind: 'sum', sum: 3 + pick(most * 2 - 3) }; };
  for (;;) { const most = 4 + pick(2), net: Net = { most, bonds: [bond(0, 1, most), bond(1, 2, most)] }; if (goodNet(net)) return net; }
}
export const firstLand: Land = { size: 6, places: [0, 1, 3, 2, 4, 5], roads: [[0, 1], [0, 2], [1, 2], [1, 4], [2, 4], [3, 4], [3, 5], [4, 5]] };
