import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

export type Flip = 'JK' | 'D' | 'T' | 'SR';
/** 특성표. SR에 11은 넣지 않는다. */
export function nextOf(kind: Flip, q: number, a: number, b = 0): number { return kind === 'D' ? a : kind === 'T' ? q ^ a : kind === 'JK' ? a && b ? q ^ 1 : a ? 1 : b ? 0 : q : a ? 1 : b ? 0 : q; }
/** 여기표. x는 0이든 1이든 상관없다는 뜻이다. */
export function excite(kind: Flip, q: number, to: number): string { return kind === 'D' ? String(to) : kind === 'T' ? String(q ^ to) : kind === 'JK' ? q ? `×${1 - to}` : `${to}×` : q ? to ? '×0' : '01' : to ? '10' : '0×'; }

export interface Pulse { kind: Flip; inputs: [number, number][] }
export const firstPulse: Pulse = { kind: 'JK', inputs: [[1, 0], [0, 0], [1, 1], [1, 1], [0, 1], [1, 1]] };
export const kinds: readonly Flip[] = ['JK', 'D', 'T', 'SR'];
export function randomPulse(kind: Flip, random: Random): Pulse { const pool: [number, number][] = kind === 'D' || kind === 'T' ? [[0, 0], [1, 0]] : kind === 'SR' ? [[0, 0], [0, 1], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]]; for (;;) { const inputs = Array.from({ length: 6 }, () => pool[between(random, 0, pool.length - 1)]); if (new Set(inputs.map(String)).size >= Math.min(3, pool.length)) return { kind, inputs }; } }
export const states = ({ kind, inputs }: Pulse) => inputs.reduce<number[]>((all, [a, b]) => [...all, nextOf(kind, all.at(-1)!, a, b)], [0]);
export const inputText = (kind: Flip, [a, b]: readonly number[]) => kind === 'D' || kind === 'T' ? `${kind} = ${a}` : `${kind[0]} ${kind[1]} = ${a} ${b}`;
const rule: Record<Flip, (a: number, b: number) => string> = { D: a => `D가 ${a}이면 ${josa(String(a), '이', '가')} 됩니다`, T: a => a ? 'T가 1이면 뒤집힙니다' : 'T가 0이면 그대로입니다', JK: (a, b) => a && b ? '둘 다 1이면 뒤집힙니다' : a ? 'J만 1이면 1이 됩니다' : b ? 'K만 1이면 0이 됩니다' : '둘 다 0이면 그대로입니다', SR: (a, b) => a ? 'S가 1이면 1이 됩니다' : b ? 'R이 1이면 0이 됩니다' : '둘 다 0이면 그대로입니다' };
export function pulseSteps(pulse: Pulse): WalkStep[] {
  const all = states(pulse); return pulse.inputs.map((input, i) => ({ now: `${i + 1}번째 클록 · ${inputText(pulse.kind, input)}`, ask: `지금 Q는 ${all[i]}입니다. 다음 Q는?`, options: [{ label: '0' }, { label: '1' }], right: all[i + 1], told: `${rule[pulse.kind](...input)}. Q는 ${all[i + 1]}입니다.`, why: () => `${rule[pulse.kind](...input)}.` }));
}

/** 두 비트 상태가 도는 차례. JK 플립플롭 둘로 만든다. */
export type Ring = number[];
export const firstRing: Ring = [0, 1, 2, 3];
export const randomRing = (random: Random): Ring => { for (;;) { const ring = [0, ...shuffled([1, 2, 3], random)]; if (ring.join() !== firstRing.join()) return ring; } };
export const after = (ring: Ring, state: number) => ring[(ring.indexOf(state) + 1) % ring.length];
export const two = (value: number) => value.toString(2).padStart(2, '0');
const flop = ['A', 'B'] as const;
export const cell = (ring: Ring, state: number, who: 0 | 1) => excite('JK', state >> 1 - who & 1, after(ring, state) >> 1 - who & 1);
export function designSteps(ring: Ring): WalkStep[] {
  return [0, 1, 2, 3].flatMap(state => ([0, 1] as const).map((who): WalkStep => { const from = state >> 1 - who & 1, to = after(ring, state) >> 1 - who & 1, right = cell(ring, state, who), name = flop[who], show = (text: string) => [...text].join(' '); return { now: `${two(state)} → ${two(after(ring, state))} · 플립플롭 ${name}`, ask: `${name}: ${from} → ${to}. J${name}와 K${name}는?`, ...listed(show(right), [['0 ×', '0 → 0'], ['1 ×', '0 → 1'], ['× 1', '1 → 0'], ['× 0', '1 → 1']]),
    told: from ? `${to ? 'K가 0이면 1이 그대로 남습니다' : 'K가 1이면 0이 됩니다'}. J는 무엇이든 됩니다.` : `${to ? 'J가 1이면 1이 됩니다' : 'J가 0이면 0이 그대로 남습니다'}. K는 무엇이든 됩니다.`, why: () => `${name}의 지금 값 ${from}에서 다음 값 ${josa(String(to), '으로', '로')} 가야 합니다. 지금 값부터 맞는 줄을 찾으세요.` }; }));
}
/** 상관없는 칸을 이용해 가장 짧은 식을 고른다. */
export function inputLogic(ring: Ring): { name: string; text: string }[] {
  const forms: [string, (a: number, b: number) => number][] = [['0', () => 0], ['1', () => 1], ['A', a => a], ['B', (_, b) => b], ["A'", a => 1 - a], ["B'", (_, b) => 1 - b]];
  return ([0, 1] as const).flatMap(who => ([0, 1] as const).map(part => ({ name: 'JK'[part] + flop[who], text: forms.find(([, run]) => [0, 1, 2, 3].every(state => { const want = cell(ring, state, who)[part]; return want === '×' || Number(want) === run(state >> 1, state & 1); }))![0] })));
}

/** 네 비트 시프트 레지스터 */
export type Move = { do: 'load'; value: number } | { do: 'right' | 'left'; bit: number } | { do: 'turn' };
export const shift = (value: number, move: Move) => move.do === 'load' ? move.value : move.do === 'right' ? value >> 1 | move.bit << 3 : move.do === 'left' ? value << 1 & 15 | move.bit : value >> 1 | (value & 1) << 3;
export const firstMoves: readonly Move[] = [{ do: 'load', value: 11 }, { do: 'right', bit: 0 }, { do: 'right', bit: 1 }, { do: 'left', bit: 0 }, { do: 'turn' }, { do: 'turn' }];
export function randomMoves(random: Random): Move[] { for (;;) { const moves: Move[] = [{ do: 'load', value: between(random, 1, 14) }, ...shuffled<Move>([{ do: 'right', bit: between(random, 0, 1) }, { do: 'right', bit: between(random, 0, 1) }, { do: 'left', bit: between(random, 0, 1) }, { do: 'turn' }, { do: 'turn' }], random)], all = values(moves); if (all.slice(1).every(value => value > 0 && value < 15)) return moves; } }
export const values = (moves: readonly Move[]) => moves.reduce<number[]>((all, move) => [...all, shift(all.at(-1)!, move)], [0]);
const bits = (value: number) => value.toString(2).padStart(4, '0');
export const moveText = (move: Move) => move.do === 'load' ? `${bits(move.value)} 병렬 적재` : move.do === 'right' ? `오른쪽으로, ${move.bit} 넣기` : move.do === 'left' ? `왼쪽으로, ${move.bit} 넣기` : '오른쪽으로 순환';
export function moveSteps(moves: readonly Move[]): WalkStep[] {
  const all = values(moves); return moves.map((move, i) => { const now = all[i], right = all[i + 1], near = [now, now >> 1, now << 1 & 15, now >> 1 | 8, now << 1 & 15 | 1, 15 - right].filter(value => value !== right), list = [...new Set([right, ...near])].slice(0, 4).sort((a, b) => a - b); return { now: `${i + 1}번째 클록 · ${moveText(move)}`, ask: `지금 ${bits(now)}입니다. 다음은?`, ...listed(bits(right), list.map(bits)),
    told: move.do === 'load' ? '네 비트가 한 번에 들어옵니다.' : move.do === 'turn' ? `밀려난 ${now & 1}이 맨 앞으로 돌아옵니다.` : `한 칸씩 밀리고 빈자리에 ${move.bit}이 들어옵니다.`, why: () => move.do === 'load' ? '병렬 적재는 앞의 값과 상관없이 새 값을 통째로 넣습니다.' : move.do === 'left' ? '모든 비트가 왼쪽으로 한 칸 갑니다. 새 비트는 맨 뒤에 들어옵니다.' : move.do === 'right' ? '모든 비트가 오른쪽으로 한 칸 갑니다. 새 비트는 맨 앞에 들어옵니다.' : '오른쪽 끝에서 밀려난 비트가 버려지지 않고 맨 앞으로 갑니다.' }; });
}
