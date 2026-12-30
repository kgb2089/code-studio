import { josa } from '../../josa';
import { shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 물통 두 개로 물을 재는 문제. 상태는 [큰 통, 작은 통]의 물이다. */
export interface Jugs { big: number; small: number; goal: number }
export type Water = readonly [number, number];
export const acts = ['큰 통을 가득 채우면', '작은 통을 가득 채우면', '큰 통을 비우면', '작은 통을 비우면', '큰 통의 물을 작은 통에 부으면', '작은 통의 물을 큰 통에 부으면'] as const;
export function pour({ big, small }: Jugs, [a, b]: Water, act: number): Water {
  const right = Math.min(a, small - b), left = Math.min(b, big - a);
  return ([[big, b], [a, small], [0, b], [a, 0], [a - right, b + right], [a + left, b - left]] as const)[act];
}
const same = (a: Water, b: Water) => a[0] === b[0] && a[1] === b[1];
/** 너비 우선으로 찾은 가장 짧은 행동의 차례. 잴 수 없으면 비어 있다. */
export function measure(jugs: Jugs): { act: number; to: Water }[] {
  const queue: { water: Water; path: { act: number; to: Water }[] }[] = [{ water: [0, 0], path: [] }], seen = new Set(['0,0']);
  for (const { water, path } of queue) {
    if (water.includes(jugs.goal)) return path;
    for (let act = 0; act < acts.length; act++) { const to = pour(jugs, water, act); if (!seen.has(to.join())) { seen.add(to.join()); queue.push({ water: to, path: [...path, { act, to }] }); } }
  }
  return [];
}
export const firstJugs: Jugs = { big: 7, small: 4, goal: 6 };
const jugsList = Array.from({ length: 5 }, (_, i) => i + 5).flatMap(big => Array.from({ length: big - 2 }, (_, i) => i + 2).flatMap(small => Array.from({ length: big - 1 }, (_, i) => ({ big, small, goal: i + 1 })))).filter(jugs => { const long = measure(jugs).length; return jugs.goal !== jugs.small && long >= 5 && long <= 8; });
export const randomJugs = (random: Random): Jugs => jugsList[Math.floor(random() * jugsList.length)];
/** 상태를 (큰 통, 작은 통)으로 적는다. */
export const say = ([a, b]: Water) => `(${a}, ${b})`;
export function jugSteps(jugs: Jugs): WalkStep[] {
  const path = measure(jugs); let now: Water = [0, 0];
  return path.map(({ act, to }, i) => {
    const from = now, [a, b] = from; now = to;
    // 가득 차도 다 붓는다고 여기거나, 붓지 않은 쪽을 비우는 것이 흔한 실수이다.
    const slips: Water[] = [...(act > 3 ? [act === 4 ? [0, a + b] : [a + b, 0]] as Water[] : []), ...[act ^ 1, 0, 1, 2, 3].map(other => pour(jugs, from, other)), from, [jugs.big, jugs.small]];
    const wrong = slips.filter((water, k) => !same(water, to) && slips.findIndex(each => same(each, water)) === k).slice(0, 3);
    const all = [to, ...wrong].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return { now: `${i + 1}번째 행동`, ask: `지금은 ${say(from)}입니다. ${acts[act]} 어떤 상태가 될까요?`, ...listed(say(to), all.map(say)),
      told: `${say(to)}입니다.${i === path.length - 1 ? ` ${jugs.goal}L를 쟀으므로 목표 상태입니다.` : act > 3 && b + a !== Math.max(...to) ? ' 받는 통이 가득 차면 남은 물은 그대로 있습니다.' : ''}`,
      why: pick => { const [x, y] = all[pick]; return x > jugs.big || y > jugs.small ? '통의 크기보다 많이 담을 수 없습니다.' : act > 3 && x + y !== a + b ? '옮겨 붓는 동안 물의 양은 달라지지 않습니다.' : '그 행동으로 바뀌는 통이 어느 것인지 다시 보세요.'; } };
  });
}

/** 강 건너기. 앞은 뒤를 먹는다: 0은 1을, 1은 2를. 농부의 자리는 마지막 비트이다. */
export interface River { who: readonly [string, string, string]; first: 0 | 2 }
export const crews: readonly River['who'][] = [['늑대', '양', '배추'], ['여우', '닭', '콩'], ['고양이', '쥐', '치즈'], ['개', '토끼', '당근']];
export const firstRiver: River = { who: crews[0], first: 0 };
export const randomRiver = (random: Random): River => ({ who: crews[Math.floor(random() * crews.length)], first: random() < 0.5 ? 0 : 2 });
const side = (state: number, i: number) => state >> i & 1;
/** 농부가 없는 쪽에 남은 짝. 없으면 undefined */
export const danger = (state: number): number | undefined => [0, 1].find(i => side(state, i) === side(state, i + 1) && side(state, i) !== side(state, 3));
export const riverStates = Array.from({ length: 16 }, (_, state) => state).filter(state => danger(state) === undefined);
/** 태울 것 -1은 혼자이다. */
export const cross = (state: number, load: number) => state ^ 8 ^ (load < 0 ? 0 : 1 << load);
const loads = (state: number) => [0, 1, 2, -1].filter(load => load < 0 || side(state, load) === side(state, 3));
/** 목표까지 남은 행동의 수 */
export const riverLeft: ReadonlyMap<number, number> = (() => { const far = new Map([[15, 0]]); for (const [state, long] of far) for (const load of loads(state)) { const next = cross(state, load); if (danger(next) === undefined && !far.has(next)) far.set(next, long + 1); } return far; })();
export function riverPath({ first }: River) {
  const path = [{ load: -1, state: 0 }];
  while (path.at(-1)!.state !== 15) { const { state } = path.at(-1)!, good = loads(state).filter(load => riverLeft.get(cross(state, load)) === riverLeft.get(state)! - 1), load = good.includes(first) ? first : good[0]; path.push({ load, state: cross(state, load) }); }
  return path;
}
export function riverSteps(river: River): WalkStep[] {
  const { who } = river, path = riverPath(river), name = (load: number) => load < 0 ? '혼자 건넌다' : `${josa(who[load], '을', '를')} 태운다`;
  return path.slice(1).map(({ load, state }, i) => {
    const from = path[i].state, best = riverLeft.get(state), able = loads(from).filter(each => each === load || riverLeft.get(cross(from, each)) !== best);
    return { now: `${i + 1}번째 건너기`, ask: `농부가 ${side(from, 3) ? '건너편' : '처음 쪽'}에 있습니다. 어떻게 건널까요?`, ...listed(name(load), able.map(name)),
      told: state === 15 ? '모두 건넜습니다. 목표 상태입니다.' : `${name(load).replace('다', '')}고 건넙니다. 남은 쪽에서 아무도 먹히지 않습니다.`.replace('태운고', '태우고').replace('건넌고 건넙니다', '건넙니다'),
      why: pick => { const next = cross(from, able[pick]), bad = danger(next); return bad !== undefined ? `남은 ${josa(who[bad], '이', '가')} ${josa(who[bad + 1], '을', '를')} 먹습니다.` : path.slice(0, i + 1).some(old => old.state === next) ? '이미 지나온 상태로 돌아갑니다. 같은 자리를 맴돕니다.' : '갈 수는 있지만 목표에서 더 멀어집니다.'; } };
  });
}

/** 에이전트를 이루는 네 가지. PEAS */
export const peas = [['성능 척도', '무엇을 잘하면 되나'], ['환경', '어디에서 일하나'], ['행동기', '무엇으로 움직이나'], ['감지기', '무엇으로 알아내나']] as const;
export interface Machine { name: string; parts: readonly (readonly [string, string, string])[] }
/** parts는 peas와 차례가 같다. */
export const machines: readonly Machine[] = [
  { name: '로봇 청소기', parts: [['치운 넓이', '쓴 전기의 양', '걸린 시간'], ['거실 바닥', '가구와 벽', '흩어진 먼지'], ['바퀴', '흡입 모터', '회전 솔'], ['먼지 센서', '부딪힘 센서', '바닥 카메라']] },
  { name: '자율주행 버스', parts: [['승객의 안전', '시간표를 지킨 정도', '교통 법규 지키기'], ['도로와 신호등', '다른 차와 보행자', '비 오는 날씨'], ['운전대', '브레이크', '방향 지시등'], ['앞쪽 카메라', 'GPS 수신기', '속도계']] },
  { name: '온실 관리 로봇', parts: [['잘 자란 모종의 수', '아낀 물의 양', '제때 거둔 비율'], ['온실의 흙과 공기', '모종', '해가 드는 시간'], ['물 뿌리개', '창문 여는 모터', '환풍기'], ['온도계', '흙의 습도계', '햇빛 센서']] },
  { name: '창고 분류 로봇', parts: [['바르게 나눈 상자의 수', '망가뜨린 상자의 수', '한 시간에 나눈 양'], ['움직이는 벨트', '크기가 다른 상자', '선반'], ['집게 팔', '이동 바퀴', '밀어내는 막대'], ['바코드 읽개', '무게 저울', '거리 센서']] },
];
export interface Sorting { machine: Machine; items: readonly { text: string; kind: number }[] }
const sort = (machine: Machine, order: readonly (readonly [number, number])[]): Sorting => ({ machine, items: order.map(([kind, i]) => ({ text: machine.parts[kind][i], kind })) });
export const firstSorting = sort(machines[0], [[3, 0], [2, 0], [1, 1], [0, 0], [2, 1], [3, 1]]);
export function randomSorting(random: Random): Sorting {
  const extra = shuffled([0, 1, 2, 3], random).slice(0, 2), two = [0, 1, 2, 3].flatMap(kind => shuffled([0, 1, 2], random).slice(0, extra.includes(kind) ? 2 : 1).map(i => [kind, i] as const));
  return sort(machines[Math.floor(random() * machines.length)], shuffled(two, random));
}
export const sortSteps = ({ machine, items }: Sorting): WalkStep[] => items.map(({ text, kind }) => ({ now: text, ask: `${machine.name}에서 이것은 무엇일까요?`, ...listed(peas[kind][0], peas), told: `${josa(text, '은', '는')} ${peas[kind][0]}입니다.`,
  why: pick => ['성능 척도는 얼마나 잘했는지 재는 기준입니다.', '환경은 에이전트의 바깥에 있는 것입니다.', '행동기는 에이전트가 바깥을 바꾸는 데 쓰는 것입니다.', '감지기는 바깥을 알아내는 데 쓰는 것입니다.'][pick] }));
