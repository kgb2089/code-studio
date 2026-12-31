import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

export type Edge = readonly [number, number];
export interface Net { size: number; edges: readonly Edge[] }
export const near = ({ edges }: Net, at: number) => edges.flatMap(([a, b]) => a === at ? [b] : b === at ? [a] : []).sort((a, b) => a - b);
export const degree = (net: Net, at: number) => near(net, at).length;
export const degrees = (net: Net) => Array.from({ length: net.size }, (_, at) => degree(net, at));
export const linked = (net: Net, a: number, b: number) => net.edges.some(([x, y]) => x === a && y === b || x === b && y === a);
export function connected(net: Net) { const seen = new Set([0]), wait = [0]; while (wait.length) for (const next of near(net, wait.pop()!)) if (!seen.has(next)) { seen.add(next); wait.push(next); } return seen.size === net.size; }
export const letter = (at: number) => 'ABCDEFGHIJKLM'[at];
const every = (size: number): Edge[] => Array.from({ length: size }, (_, a) => Array.from({ length: size - a - 1 }, (_, i) => [a, a + i + 1] as const)).flat();
function randomNet(random: Random, size: number, low: number, high: number): Net { for (;;) { const net = { size, edges: shuffled(every(size), random).slice(0, between(random, low, high)).sort(([a, b], [c, d]) => a - c || b - d) }; if (connected(net)) return net; } }

/** 한붓그리기 */
export const oddOnes = (net: Net) => degrees(net).flatMap((count, at) => count % 2 ? [at] : []);
export function trailOf(net: Net): number[] | undefined {
  const odd = oddOnes(net); if (odd.length > 2) return undefined;
  const left = net.edges.map(edge => [...edge]), walk = [odd[0] ?? 0], done: number[] = [];
  while (walk.length) { const at = walk.at(-1)!, i = left.findIndex(edge => edge.includes(at)); if (i < 0) done.push(walk.pop()!); else { const [[a, b]] = left.splice(i, 1); walk.push(a === at ? b : a); } }
  return done.reverse();
}
/** 적은 차례대로 모든 간선을 꼭 한 번씩 지나는지 */
export const isTrail = (net: Net, walk: readonly number[]) => walk.length === net.edges.length + 1 && new Set(walk.slice(1).map((at, i) => [at, walk[i]].sort().join())).size === net.edges.length && walk.slice(1).every((at, i) => linked(net, at, walk[i]));
export const firstStroke: Net = { size: 5, edges: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4]] };
export function randomStroke(random: Random): Net { const goal = [0, 2, 4][between(random, 0, 2)]; for (;;) { const net = randomNet(random, 5, 5, 8); if (oddOnes(net).length === goal && degrees(net).every(count => count > 1)) return net; } }
export const strokeKinds = ['오일러 회로가 있다', '오일러 경로만 있다', '둘 다 없다'] as const;
export function strokeSteps(net: Net): WalkStep[] {
  const total = net.edges.length, odd = oddOnes(net), kind = Math.min(2, odd.length / 2), trail = trailOf(net), say = (walk: readonly number[]) => walk.map(letter).join(' ');
  const last = (): WalkStep => {
    if (!trail) return { now: '고쳐 보기', ask: '간선을 적어도 몇 개 더 놓으면 오일러 회로가 생길까요? 이미 이어진 두 정점 사이에 하나 더 놓아도 됩니다.', ...numbered(odd.length / 2, [odd.length, 1, odd.length + 1], '개'), told: `간선 하나가 홀수인 정점을 둘씩 없애므로 ${odd.length / 2}개입니다.`, why: () => '간선 하나를 놓으면 양 끝의 차수가 하나씩 늘어 홀수인 정점이 둘 줄어듭니다.' };
    const wrong = [[trail[0], trail[2], trail[1], ...trail.slice(3)], trail.slice(0, -1), [...trail.slice(0, -2), trail.at(-1)!, trail.at(-3)!], trail.slice(1)].filter(walk => !isTrail(net, walk)).map(say), labels = [...new Set([say(trail), ...wrong])].slice(0, 3).sort((a, b) => a < b ? -1 : 1);
    return { now: '따라 그리기', ask: '모든 간선을 꼭 한 번씩 지나는 차례는?', ...listed(say(trail), labels), told: `간선 ${total}개를 모두 한 번씩 지났습니다. ${kind ? `홀수인 ${letter(trail[0])}에서 시작해 ${letter(trail.at(-1)!)}에서 끝납니다.` : '처음 자리로 돌아왔습니다.'}`, why: () => `글자가 ${total + 1}개여야 간선을 ${total}개 지난 것입니다. 이웃한 두 글자가 간선으로 이어졌는지, 같은 간선을 두 번 쓰지 않았는지 보세요.` };
  };
  return [
    { now: '차수의 합', ask: `간선이 ${total}개입니다. 차수를 모두 더하면?`, ...numbered(total * 2, [total, total + net.size, total * 2 + 2]), told: `간선마다 끝이 둘이므로 ${total * 2}입니다.`, why: () => '간선 하나는 양 끝의 차수를 하나씩 늘립니다.' },
    { now: '홀수 찾기', ask: '차수가 홀수인 정점은 몇 개일까요?', ...numbered(odd.length, [net.size - odd.length, 0, 2, 4], '개'), told: odd.length ? `${josa(odd.map(letter).join(', '), '이', '가')} 홀수입니다. 언제나 짝수 개입니다.` : '모두 짝수입니다.', why: () => '정점마다 붙은 간선을 세어 보세요. 홀수인 정점의 수가 홀수일 수는 없습니다.' },
    { now: '판정', ask: '한붓으로 그릴 수 있을까요?', ...listed(strokeKinds[kind], strokeKinds), told: ['이어져 있고 차수가 모두 짝수입니다.', '홀수인 정점이 꼭 둘이므로 그 둘이 시작과 끝입니다.', '홀수인 정점이 넷 이상이면 시작과 끝으로 다 맡을 수 없습니다.'][kind], why: () => '홀수인 정점이 없으면 회로, 둘이면 경로, 더 많으면 없습니다.' },
    last(),
  ];
}

/** 짝 맞추기. map[i]는 G의 i번 정점이 가는 H의 정점이다. */
export interface Twin { net: Net; map: readonly number[] }
export const signOf = (net: Net, at: number) => `${degree(net, at)}:${near(net, at).map(next => degree(net, next)).sort((a, b) => b - a).join('')}`;
export const imageOf = ({ net, map }: Twin): Net => ({ size: net.size, edges: net.edges.map(([a, b]) => [Math.min(map[a], map[b]), Math.max(map[a], map[b])] as const).sort(([a, b], [c, d]) => a - c || b - d) });
export const firstTwin: Twin = { net: { size: 6, edges: [[0, 1], [0, 2], [1, 2], [1, 5], [2, 3], [3, 4]] }, map: [2, 5, 0, 3, 1, 4] };
export function randomTwin(random: Random): Twin { for (;;) { const net = randomNet(random, 6, 6, 8); if (new Set(degrees(net).map((_, at) => signOf(net, at))).size === 6) return { net, map: shuffled([0, 1, 2, 3, 4, 5], random) }; } }
/** 차수가 하나뿐인 것, 큰 것부터 맞춘다. */
export const twinOrder = ({ net }: Twin) => { const all = degrees(net), alike = (at: number) => all.filter(count => count === all[at]).length; return all.map((_, at) => at).sort((a, b) => alike(a) - alike(b) || all[b] - all[a] || a - b); };
export function twinSteps(twin: Twin): WalkStep[] {
  const { net, map } = twin, all = degrees(net), list = (values: readonly number[]) => [...values].sort((a, b) => b - a).join(', '), order = twinOrder(twin), image = imageOf(twin), small = (at: number) => 'abcdef'[at];
  const off = (from: number, to: number) => list(all.map((count, at) => at === from ? count - 1 : at === to ? count + 1 : count)), wrong = [off(order[0], order[5]), off(order[1], order[4]), off(order[5], order[0]), list([...all.slice(1), all[0] + 1])];
  return [{ now: '먼저 견줄 것', ask: 'H의 차수를 큰 것부터 적으면?', ...listed(list(all), [...new Set([list(all), ...wrong.filter(text => !/\b0\b|-/.test(text))])].slice(0, 3).sort((a, b) => a < b ? -1 : 1)), told: 'G의 차수와 같습니다. 그래도 아직 동형이라고 할 수는 없습니다. 짝을 찾아봅시다.', why: () => `H의 정점마다 붙은 간선을 세세요. 모두 더하면 ${net.edges.length * 2}입니다.` },
    ...order.slice(0, 5).map((at, i): WalkStep => { const left = order.slice(i).map(each => map[each] + 1), count = all[at], same = order.filter(each => all[each] === count).length, around = list(near(net, at).map(next => all[next])); return { now: `${small(at)}의 짝`, ask: `차수가 ${count}이고 이웃의 차수가 ${around}인 ${josa(small(at), '은', '는')} H의 어디로 갈까요?`, ...numbered(map[at] + 1, left.filter(each => each !== map[at] + 1)), told: same === 1 ? `차수가 ${count}인 정점은 ${map[at] + 1}뿐입니다.` : `차수가 ${count}이고 이웃의 차수도 같은 정점은 ${map[at] + 1}뿐입니다.`, why: pick => { const label = Number(numbered(map[at] + 1, left.filter(each => each !== map[at] + 1)).options[pick].label) - 1; return `H의 ${label + 1}은 차수가 ${degree(image, label)}이고 이웃의 차수가 ${list(near(image, label).map(next => degree(image, next)))}입니다.`; } }; })];
}

/** 평면 그래프인지 가려 볼 그래프. flat은 겹치지 않게 그린 자리이다. */
export interface Plane { name: string; net: Net; drawn: readonly Edge[]; flat?: readonly Edge[]; /** 안에 든 것 */ inside?: string; /** 겹치지 않게 그리는 방법 */ how: string }
const ring = (count: number, x = 170, y = 100, r = 78, turn = -90): Edge[] => Array.from({ length: count }, (_, i) => { const at = (turn + 360 / count * i) * Math.PI / 180; return [Math.round(x + r * Math.cos(at) * 1.25), Math.round(y + r * Math.sin(at))] as const; });
const two = (left: number, right: number): Net => ({ size: left + right, edges: Array.from({ length: left }, (_, a) => Array.from({ length: right }, (_, b) => [a, left + b] as const)).flat() });
const rows = (up: number, down: number): Edge[] => [...Array.from({ length: up }, (_, i) => [170 + (i - (up - 1) / 2) * 90, 36] as const), ...Array.from({ length: down }, (_, i) => [170 + (i - (down - 1) / 2) * 76, 164] as const)];
export const planes: readonly Plane[] = [
  { name: '완전 그래프 K₄', net: { size: 4, edges: every(4) }, drawn: [[90, 34], [250, 34], [250, 166], [90, 166]], flat: [[170, 24], [270, 172], [70, 172], [170, 118]], how: '한 정점을 삼각형 안에 넣습니다.' },
  { name: '완전 그래프 K₅', net: { size: 5, edges: every(5) }, drawn: ring(5), inside: 'K₅', how: '' },
  { name: '완전 이분 그래프 K₃,₃', net: two(3, 3), drawn: rows(3, 3), inside: 'K₃,₃', how: '' },
  { name: '완전 이분 그래프 K₂,₄', net: two(2, 4), drawn: rows(2, 4), flat: [[40, 100], [300, 100], [170, 22], [170, 74], [170, 126], [170, 178]], how: '두 정점을 양끝에 두고 나머지를 그 사이에 세웁니다.' },
  { name: '정육면체 Q₃', net: { size: 8, edges: [[0, 1], [1, 2], [2, 3], [0, 3], [4, 5], [5, 6], [6, 7], [4, 7], [0, 4], [1, 5], [2, 6], [3, 7]] }, drawn: [[80, 66], [200, 66], [200, 176], [80, 176], [140, 24], [260, 24], [260, 134], [140, 134]], flat: [[60, 20], [280, 20], [280, 180], [60, 180], [125, 68], [215, 68], [215, 132], [125, 132]], how: '큰 네모 안에 작은 네모를 넣습니다.' },
  { name: 'K₅에서 간선 하나를 뺀 그래프', net: { size: 5, edges: every(5).filter(([a, b]) => !(a === 0 && b === 1)) }, drawn: ring(5), flat: [[170, 148], [170, 20], [170, 88], [300, 186], [40, 186]], how: '이어지지 않은 두 정점을 삼각형의 안과 밖에 하나씩 둡니다.' },
  { name: '바퀴 그래프 W₅', net: { size: 6, edges: [...Array.from({ length: 5 }, (_, i) => [Math.min(i, (i + 1) % 5), Math.max(i, (i + 1) % 5)] as const), ...Array.from({ length: 5 }, (_, i) => [i, 5] as const)] }, drawn: [...ring(5, 150), [255, 125]], flat: [...ring(5), [170, 100]], how: '가운데 정점을 고리 안으로 옮깁니다.' },
  { name: '완전 이분 그래프 K₃,₄', net: two(3, 4), drawn: rows(3, 4), inside: 'K₃,₃', how: '' },
];
export const triangles = (net: Net) => every(net.size).reduce((sum, [a, b]) => sum + (linked(net, a, b) ? Array.from({ length: net.size }, (_, c) => c).filter(c => c > b && linked(net, a, c) && linked(net, b, c)).length : 0), 0);
export const firstPlane = 2, randomPlane = (random: Random) => between(random, 0, planes.length - 1);
export function planeSteps(which: number): WalkStep[] {
  const { net, flat, inside, how } = planes[which], v = net.size, e = net.edges.length, three = triangles(net), limit = three ? 3 * v - 6 : 2 * v - 4, faces = 2 - v + e;
  return [
    { now: '간선 세기', ask: `정점은 ${v}개입니다. 간선은 몇 개일까요?`, ...numbered(e, [e + 1, e - 1, e + 2], '개'), told: `차수를 모두 더하면 ${2 * e}이므로 간선은 ${e}개입니다.`, why: () => '차수를 모두 더해 2로 나누면 빠뜨리지 않습니다.' },
    { now: '삼각형 찾기', ask: '서로 모두 이어진 세 정점이 있을까요?', ...listed(three ? '있다' : '없다', ['있다', '없다']), told: three ? '삼각형이 있으므로 간선의 한도는 3v − 6입니다.' : '삼각형이 없으므로 간선의 한도는 2v − 4로 줄어듭니다.', why: () => '이어진 두 정점에 함께 이웃하는 정점이 있는지 보세요.' },
    { now: '한도 구하기', ask: `평면 그래프라면 간선은 많아야 몇 개일까요?`, ...numbered(limit, [three ? 2 * v - 4 : 3 * v - 6, 3 * v, limit + 1, limit - 1], '개'), told: three ? `3 × ${v} − 6 = ${limit}개입니다.` : `2 × ${v} − 4 = ${limit}개입니다.`, why: () => three ? '삼각형이 있으면 3v − 6입니다.' : '삼각형이 없으면 2v − 4입니다.' },
    { now: '판정', ask: `간선 ${e}개와 한도 ${limit}개를 견주면?`, ...(e > limit ? listed('평면 그래프가 아니다', ['평면 그래프가 아니다', '이것만으로는 알 수 없다']) : listed('이것만으로는 알 수 없다', ['평면 그래프가 아니다', '이것만으로는 알 수 없다'])), told: e > limit ? '한도를 넘었으므로 어떻게 그려도 겹칩니다.' : `넘지 않는다고 평면 그래프인 것은 아닙니다. 고쳐 그려 보니 겹치지 않습니다. ${how}`, why: () => '한도를 넘으면 반드시 아니지만, 넘지 않으면 직접 그려 보아야 합니다.' },
    flat ? { now: '면 세기', ask: '바깥까지 세면 면은 몇 개일까요?', ...numbered(faces, [faces - 1, faces + 1, faces + 2], '개'), told: `${v} − ${e} + ${faces} = 2입니다.`, why: () => '정점 − 간선 + 면 = 2에 넣어 보세요.' }
      : { now: '까닭 찾기', ask: '안에 든 것은?', ...listed(inside!, ['K₅', 'K₃,₃']), told: `${inside} 모양이 들어 있으므로 평면 그래프가 아닙니다. 쿠라토프스키 정리입니다.`, why: () => three ? '차수가 4 이상인 정점이 다섯 개인지 보세요.' : '두 편으로 나뉘는 그래프에는 삼각형이 없으므로 K₅는 들어갈 수 없습니다.' },
  ];
}

/** 차례대로 가장 작은 색을 준다. */
export function greedy(net: Net): number[] { const colors: number[] = []; for (let at = 0; at < net.size; at++) { const used = near(net, at).filter(next => next < at).map(next => colors[next]); let color = 1; while (used.includes(color)) color++; colors.push(color); } return colors; }
export function chromatic(net: Net): number { for (let count = 1; ; count++) { const colors: number[] = [], fill = (at: number): boolean => { if (at === net.size) return true; for (let color = 1; color <= count; color++) if (near(net, at).every(next => next >= at || colors[next] !== color)) { colors[at] = color; if (fill(at + 1)) return true; } return false; }; if (fill(0)) return count; } }
export const firstPaint: Net = { size: 6, edges: [[0, 2], [0, 3], [1, 3], [1, 4], [2, 3], [2, 5], [3, 4], [4, 5]] };
export function randomPaint(random: Random): Net { for (;;) { const net = randomNet(random, 6, 7, 10), most = Math.max(...greedy(net)); if (most > 2 && most < 5 && degrees(net).every(count => count > 1)) return net; } }
export function paintSteps(net: Net): WalkStep[] {
  const colors = greedy(net), used = Math.max(...colors), least = chromatic(net);
  return [...colors.slice(1).map((color, i): WalkStep => { const at = i + 1, seen = near(net, at).filter(next => next < at); return { now: `${letter(at)} 칠하기`, ask: `${letter(at)}에는 몇 번 색을 줄까요?`, ...numbered(color, [1, 2, 3, 4].filter(each => each <= Math.max(3, color)), '번'), told: seen.length ? `먼저 칠한 이웃 ${seen.map(next => `${letter(next)}(${colors[next]}번)`).join(', ')}이 쓰지 않은 가장 작은 번호입니다.` : '먼저 칠한 이웃이 없으므로 1번입니다.', why: () => `${letter(at)}의 이웃 가운데 이미 칠한 것의 번호를 모으고, 1번부터 없는 것을 찾으세요.` }; }),
    { now: '더 줄일 수 있을까', ask: `${used}가지 색을 썼습니다. 이 그래프의 채색수는?`, ...numbered(least, [used, used + 1, 2, 3]), told: least < used ? `차례를 바꾸면 ${least}가지로도 됩니다. 욕심쟁이 채색이 언제나 가장 적은 것은 아닙니다.` : least === 2 ? '두 편으로 나뉘므로 2입니다.' : `${least}가지보다 적게는 할 수 없습니다.`, why: () => '서로 모두 이웃한 정점들과 길이가 홀수인 회로를 찾아보세요. 욕심쟁이로 쓴 수보다 많지는 않습니다.' }];
}

/** 내부 정점마다 자식이 꼭 arity개인 트리 */
export interface Full { arity: number; inner: number }
export const firstFull: Full = { arity: 2, inner: 5 };
export const randomFull = (random: Random): Full => { const arity = between(random, 2, 4); return { arity, inner: arity === 2 ? between(random, 4, 7) : arity === 3 ? between(random, 3, 4) : between(random, 2, 3) }; };
export const nodesOf = ({ arity, inner }: Full) => arity * inner + 1, leavesOf = ({ arity, inner }: Full) => (arity - 1) * inner + 1;
/** 위층부터 왼쪽에서 채운 트리의 자식 */
export const kidsOf = ({ arity, inner }: Full) => Array.from({ length: arity * inner + 1 }, (_, at) => at < inner ? Array.from({ length: arity }, (_, i) => at * arity + i + 1) : []);
export function fullSteps(it: Full): WalkStep[] {
  const { arity, inner } = it, nodes = nodesOf(it), leaves = leavesOf(it), more = inner + 3, big = leavesOf({ arity, inner: more });
  return [
    { now: '정점', ask: `내부 정점이 ${inner}개입니다. 정점은 모두 몇 개일까요?`, ...numbered(nodes, [arity * inner, nodes + 1, arity ** 3 + 1, nodes + arity], '개'), told: `자식이 ${arity} × ${inner} = ${arity * inner}개이고 뿌리를 더해 ${nodes}개입니다.`, why: () => '뿌리를 뺀 모든 정점은 어느 내부 정점의 자식입니다.' },
    { now: '간선', ask: '간선은 몇 개일까요?', ...numbered(nodes - 1, [nodes, nodes + 1, inner], '개'), told: `트리의 간선은 정점보다 하나 적은 ${nodes - 1}개입니다.`, why: () => '뿌리를 뺀 정점마다 부모와 이어진 간선이 하나씩 있습니다.' },
    { now: '잎', ask: '잎은 몇 개일까요?', ...numbered(leaves, [inner, arity * inner, leaves - 1, leaves + 1], '개'), told: `${nodes} − ${inner} = ${leaves}개입니다. (${arity} − 1) × ${inner} + 1로 구해도 같습니다.`, why: () => '전체에서 자식이 있는 정점을 빼세요.' },
    { now: '거꾸로 구하기', ask: `자식이 ${arity}개씩인 다른 트리에서 잎이 ${big}개라면 내부 정점은 몇 개일까요?`, ...numbered(more, [big, more + 1, more - 1, big - 1], '개'), told: `(${big} − 1) ÷ ${arity - 1} = ${more}개입니다.`, why: () => `잎 = (${arity} − 1) × 내부 정점 + 1을 거꾸로 풀어 보세요.` },
  ];
}
