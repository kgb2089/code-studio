import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';
import { four } from './codes';

/** 세 변수의 함수를 4×1 멀티플렉서로 만든다. A와 B는 선택선, 자료 입력에는 0, 1, C, C'가 들어간다. */
export type Feed = '0' | '1' | 'C' | "C'";
export const feeds: readonly Feed[] = ['0', '1', 'C', "C'"];
export const feedOf = (values: readonly number[], row: number): Feed => { const low = values[row * 2], high = values[row * 2 + 1]; return low === high ? low ? '1' : '0' : high ? 'C' : "C'"; };
export const firstValues: readonly number[] = [0, 1, 1, 0, 0, 0, 1, 1];
export const randomValues = (random: Random): number[] => { for (;;) { const values = Array.from({ length: 8 }, () => between(random, 0, 1)); if (new Set([0, 1, 2, 3].map(row => feedOf(values, row))).size > 2) return values; } };
export function muxSteps(values: readonly number[]): WalkStep[] {
  return [0, 1, 2, 3].map(row => { const right = feedOf(values, row), low = values[row * 2], high = values[row * 2 + 1], pick = row.toString(2).padStart(2, '0'); return { now: `A B = ${pick}`, ask: `D${row}에 이을 것은?`, ...listed(right, [['0', '늘 0'], ['1', '늘 1'], ['C', 'C와 같음'], ["C'", 'C의 반대']]),
    told: `C가 0일 때 ${low}, 1일 때 ${high}이므로 ${right}${right.startsWith('C') ? '를' : '을'} 잇습니다.`, why: () => `표에서 A B가 ${pick}인 두 줄을 보세요. C가 0에서 1로 바뀔 때 F는 ${low}에서 ${high}이 됩니다.` }; });
}

/** 4비트 가감산기. M이 1이면 B를 뒤집고 1을 더해 뺀다. */
export interface Sum { a: number; b: number; m: 0 | 1 }
export const signed = (value: number) => value > 7 ? value - 16 : value;
export function addSub({ a, b, m }: Sum) { const fed = m ? b ^ 15 : b, total = a + fed + m, c4 = total >> 4, c3 = (a & 7) + (fed & 7) + m >> 3, result = total & 15; return { fed, result, c4, c3, v: c4 ^ c3 }; }
export const firstPair: readonly Sum[] = [{ a: 6, b: 2, m: 1 }, { a: 5, b: 4, m: 0 }];
/** 넘치는 것과 넘치지 않는 것이 하나씩, 빼기가 하나 이상 나온다. */
export function randomPair(random: Random): Sum[] { for (;;) { const pair = [0, 1].map((): Sum => ({ a: between(random, 0, 15), b: between(random, 1, 15), m: between(random, 0, 1) as 0 | 1 })); if (pair.some(each => each.m) && addSub(pair[0]).v !== addSub(pair[1]).v) return pair; } }
const say = (value: number) => String(value).replace('-', '−');
export const sumText = ({ a, b, m }: Sum) => `${say(signed(a))} ${m ? '−' : '+'} ${signed(b) < 0 ? `(${say(signed(b))})` : signed(b)}`;
const bits = (right: number, others: readonly number[]) => listed(four(right), [...new Set([right, ...others.map(value => value & 15)])].slice(0, 4).sort((x, y) => x - y).map(four));
export function sumSteps(pair: readonly Sum[]): WalkStep[] {
  return pair.flatMap((sum): WalkStep[] => { const { a, b, m } = sum, { fed, result, c4, c3, v } = addSub(sum), now = `${sumText(sum)} · M = ${m}`, real = signed(a) + (m ? -signed(b) : signed(b)); return [
    { now, ask: '덧셈기로 들어가는 B는?', ...bits(fed, [b ^ 15, b, (16 - b) & 15, b ^ 1]), told: m ? `M이 1이라 XOR이 B를 모두 뒤집어 ${four(fed)}입니다. 맨 아랫자리의 올림 C0에는 1이 들어갑니다.` : `M이 0이라 B가 그대로 들어가고 C0은 0입니다.`, why: () => m ? 'B의 비트마다 1과 XOR 합니다. 1을 더하는 일은 C0이 따로 합니다.' : '0과 XOR 하면 바뀌지 않습니다.' },
    { now, ask: '결과 네 비트는?', ...bits(result, [a + fed, a + fed + 1, a + b, result ^ 8]), told: `${four(a)} + ${four(fed)} + ${m} = ${c4 ? '1 ' : ''}${four(result)}입니다.`, why: () => `${four(a)}에 ${four(fed)}과 C0의 ${m}을 더하고, 넘친 C4는 떼어 내세요.` },
    { now, ask: `C4 = ${c4}, C3 = ${c3}입니다. 오버플로인가요?`, ...listed(v ? '오버플로' : '바른 값', [['오버플로', 'V = 1'], ['바른 값', 'V = 0']]), told: v ? `${c4} ⊕ ${c3} = 1이므로 넘쳤습니다. 바른 답 ${josa(say(real), '은', '는')} 4비트로 적을 수 없습니다.` : `${c4} ⊕ ${c3} = 0이므로 넘치지 않았습니다. ${josa(say(signed(result)), '으로', '로')} 바르게 나왔습니다.`, why: () => '맨 윗자리로 들어온 올림(C3)과 나간 올림(C4)이 다르면 넘친 것입니다.' }]; });
}

/** 우선순위 인코더. D3이 가장 급하다. */
export const highest = (inputs: number): number | undefined => inputs ? 31 - Math.clz32(inputs) : undefined;
export const firstCalls: readonly number[] = [6, 1, 11, 0, 4];
export function randomCalls(random: Random): number[] { const list = shuffled(Array.from({ length: 15 }, (_, i) => i + 1), random).slice(0, 4); return [...list.slice(0, 2), 0, ...list.slice(2)]; }
export function callSteps(calls: readonly number[]): WalkStep[] {
  return calls.map((call, i) => { const top = highest(call); return { now: `${i + 1}번째 · D3 D2 D1 D0 = ${four(call)}`, ask: '출력은?', ...listed(top === undefined ? 'V = 0' : top.toString(2).padStart(2, '0'), [['00', 'D0'], ['01', 'D1'], ['10', 'D2'], ['11', 'D3'], ['V = 0', '요청 없음']]),
    told: top === undefined ? '1인 입력이 없습니다. V가 0이면 나머지 출력은 뜻이 없습니다.' : `1인 입력 가운데 번호가 가장 큰 D${top}의 번호를 내보냅니다.`, why: () => top === undefined ? '1인 입력이 하나라도 있는지 보세요.' : 'D3부터 차례로 보아 처음 만나는 1을 찾으세요.' }; });
}
