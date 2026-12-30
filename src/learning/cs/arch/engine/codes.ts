import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 2진수와 그레이 코드. 비트를 글자로 다룬다. */
export const toGray = (bits: string) => [...bits].map((bit, i) => i ? Number(bits[i - 1]) ^ Number(bit) : Number(bit)).join('');
export const fromGray = (gray: string) => { let last = 0; return [...gray].map(bit => last ^= Number(bit)).join(''); };
export interface Turn { from: 'binary' | 'gray'; bits: string }
export const firstTurns: readonly Turn[] = [{ from: 'binary', bits: '10110' }, { from: 'gray', bits: '11011' }];
export const randomTurns = (random: Random): Turn[] => (['binary', 'gray'] as const).map(from => { for (;;) { const bits = '1' + Array.from({ length: 4 }, () => between(random, 0, 1)).join(''); if (new Set(bits).size > 1) return { from, bits }; } });
export const convert = ({ from, bits }: Turn) => from === 'binary' ? toGray(bits) : fromGray(bits);
const bit = [{ label: '0' }, { label: '1' }];
export function graySteps(turns: readonly Turn[]): WalkStep[] {
  return turns.flatMap(turn => { const made = convert(turn), title = turn.from === 'binary' ? '2진수 → 그레이' : '그레이 → 2진수'; return [...made].map((right, i): WalkStep => {
    const left = i ? turn.from === 'binary' ? turn.bits[i - 1] : made[i - 1] : '', here = turn.bits[i], where = turn.from === 'binary' ? '바로 왼쪽의 2진수 비트' : '방금 구한 2진수 비트';
    return { now: `${title} · ${i + 1}번째 비트`, ask: i ? `${where}와 XOR 하면?` : '맨 앞 비트는?', options: bit, right: Number(right), told: i ? `${left} ⊕ ${here} = ${right}입니다.` : `맨 앞은 그대로 ${right}입니다.`, why: () => i ? `${where}는 ${left}, 이 자리의 비트는 ${here}입니다. 다르면 1, 같으면 0입니다.` : '맨 앞 비트의 왼쪽에는 아무것도 없습니다. 그대로 내려옵니다.' };
  }); });
}

/** BCD 덧셈. 자리마다 네 비트로 더하고 9를 넘으면 6을 더한다. */
export interface Digit { a: number; b: number; carry: number; raw: number; fix: boolean; digit: number; out: number }
export function addDigits(a: number, b: number): Digit[] { let carry = 0; return [[a % 10, b % 10], [Math.floor(a / 10), Math.floor(b / 10)]].map(([x, y]) => { const raw = x + y + carry, fix = raw > 9, now = { a: x, b: y, carry, raw, fix, digit: raw % 10, out: Number(fix) }; carry = now.out; return now; }); }
export const four = (value: number) => value.toString(2).padStart(4, '0');
export const firstSums: readonly [number, number][] = [[47, 38], [25, 52]];
/** 고칠 자리와 고치지 않을 자리가 모두 나온다. */
export function randomSums(random: Random): [number, number][] { for (;;) { const sums = [0, 1].map((): [number, number] => [between(random, 11, 79), between(random, 11, 79)]), all = sums.flatMap(([a, b]) => addDigits(a, b)); if (all.some(each => each.fix) && all.some(each => !each.fix) && all.every(each => each.raw < 16 || each.raw > 17)) return sums; } }
export function digitSteps(sums: readonly [number, number][]): WalkStep[] {
  return sums.flatMap(([a, b]) => addDigits(a, b).flatMap(({ a: x, b: y, carry, raw, fix, digit }, i): WalkStep[] => {
    const now = `${a} + ${b} · ${i ? '십' : '일'}의 자리`, sum = `${four(x)} + ${four(y)}${carry ? ' + 1' : ''} = ${raw > 15 ? '1 ' + four(raw - 16) : four(raw)}`, wrong = [(raw + (fix ? 0 : 6)) % 16, digit ^ 1, digit ^ 4, (digit + 6) % 16].filter(value => value !== digit), values = [...new Set([digit, ...wrong])].slice(0, 4).sort((m, n) => m - n);
    return [{ now, ask: `${sum}입니다. 6을 더해야 하나요?`, ...listed(fix ? '더한다' : '그대로 둔다', [['더한다', '9를 넘음'], ['그대로 둔다', '9 이하']]), told: fix ? `${josa(String(raw), '은', '는')} 9보다 커서 BCD에 없는 값입니다. 0110을 더합니다.` : `9를 넘지 않아 그대로 씁니다.`, why: () => `더한 값은 10진수로 ${raw}입니다. 숫자 하나로 적을 수 있나요?` },
      { now, ask: '이 자리에 적는 네 비트는?', ...listed(four(digit), values.map(four)), told: fix ? `${four(digit)}을 적고 윗자리로 1을 올립니다.` : `${four(digit)}을 적습니다.`, why: () => fix ? '0110을 더한 뒤 넘친 1은 윗자리로 보내고, 남은 네 비트만 적으세요.' : '더한 값을 네 비트로 그대로 적으세요.' }];
  }));
}

/** 가로세로 짝수 패리티. 마지막 줄과 마지막 칸이 패리티다. */
export interface Board { cells: number[][]; /** 뒤집힌 자리 */ flip: [row: number, column: number] }
const odd = (list: readonly number[]) => list.reduce((sum, value) => sum ^ value, 0);
export const withParity = (data: readonly number[][]) => { const rows = data.map(row => [...row, odd(row)]); return [...rows, rows[0].map((_, i) => odd(rows.map(row => row[i])))]; };
export const board = (data: readonly number[][], flip: [number, number]): Board => ({ cells: withParity(data).map((row, i) => row.map((value, k) => i === flip[0] && k === flip[1] ? value ^ 1 : value)), flip });
export const badRows = ({ cells }: Board) => cells.map(odd), badColumns = ({ cells }: Board) => cells[0].map((_, i) => odd(cells.map(row => row[i])));
export const firstBoard = board([[1, 0, 1, 1], [0, 1, 1, 0], [1, 1, 0, 0]], [1, 2]);
export const randomBoard = (random: Random) => board([0, 1, 2].map(() => Array.from({ length: 4 }, () => between(random, 0, 1))), [between(random, 0, 2), between(random, 0, 3)]);
export function boardSteps(now: Board): WalkStep[] {
  const rows = badRows(now), columns = badColumns(now), spot = (row: number, column: number) => `${row + 1}행 ${column + 1}열`, [y, x] = now.flip, count = (list: readonly number[]) => list.filter(Boolean).length;
  const check = (name: string, bad: number, list: readonly number[]): WalkStep => ({ now: name, ask: '1의 수가 짝수인가요?', ...listed(bad ? '홀수' : '짝수', [['짝수', '맞음'], ['홀수', '어긋남']]), told: `1이 ${count(list)}개라 ${bad ? '어긋났습니다' : '맞습니다'}.`, why: () => `${name}의 1은 ${count(list)}개입니다. 패리티 비트까지 함께 세세요.` });
  const spots = [[y, x], [y, (x + 1) % 4], [(y + 1) % 3, x], [(y + 1) % 3, (x + 1) % 4]].map(([a, b]) => spot(a, b)).sort();
  return [...now.cells.map((row, i) => check(i === 3 ? '패리티 행' : `${i + 1}행`, rows[i], row)), ...now.cells[0].map((_, i) => check(i === 4 ? '패리티 열' : `${i + 1}열`, columns[i], now.cells.map(row => row[i]))),
    { now: '모두 확인함', ask: '뒤집힌 비트는 어디인가요?', ...listed(spot(y, x), spots), told: `어긋난 ${y + 1}행과 ${x + 1}열이 만나는 곳입니다. 그 비트를 뒤집으면 고쳐집니다.`, why: () => '어긋난 행과 어긋난 열이 만나는 곳을 찾으세요.' }];
}
