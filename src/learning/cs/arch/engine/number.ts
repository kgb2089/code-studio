import { josa } from '../../josa';
import { between, type Random } from '../../random';

/** 8비트를 2의 보수로 읽는다. */
export const signedOf = (byte: number) => byte > 127 ? byte - 256 : byte;
export const bitsOf = (value: number, width = 8) => ((value % 2 ** width) + 2 ** width).toString(2).slice(-width).padStart(width, '0');
export const minus = (value: number) => String(value).replace('-', '−');
export const weights = [-128, 64, 32, 16, 8, 4, 2, 1] as const;
/** 8비트로 더한 값과 오버플로 */
export function addBytes(a: number, b: number) { const value = signedOf((a + b) & 255); return { value, bits: bitsOf(a + b), overflow: value !== a + b }; }
export const firstGoals: readonly { value: number; hint: string }[] = [
  { value: -45, hint: '45에서 시작해 모든 비트를 뒤집고 1을 더해 보세요.' }, { value: -1, hint: '−128에 얼마를 더하면 −1일까요? 남은 자리를 모두 더하면 127입니다.' },
  { value: 100, hint: '맨 앞은 0입니다. 64를 켜고 남은 36을 나누어 보세요.' }, { value: -128, hint: '가장 작은 수입니다. 맨 앞자리만 켜면 됩니다.' },
];
export function goalOf(value: number): { value: number; hint: string } {
  return firstGoals.find(goal => goal.value === value) ?? { value, hint: value < 0 ? `맨 앞자리를 켜면 −128입니다. ${value + 128}만 더 켜면 됩니다.` : `맨 앞은 0입니다. 큰 자리부터 ${josa(String(value), '을', '를')} 채워 보세요.` };
}
export const randomGoals = (random: Random) => Array.from({ length: 4 }, (_, i) => goalOf(i % 2 ? between(random, 3, 126) : -between(random, 2, 127)));

export interface Float { sign: 0 | 1; /** 1.xxx꼴로 옮긴 뒤의 지수 */ power: number; /** 바이어스 127을 더한 값 */ field: number; fraction: string; binary: string }
/** 단정도로 정확히 적을 수 있는 수를 부호, 지수와 가수로 나눈다. */
export function floatOf(value: number): Float {
  const size = Math.abs(value), power = Math.floor(Math.log2(size)), binary = size.toString(2);
  let left = size / 2 ** power - 1, fraction = '';
  while (left && fraction.length < 23) { left *= 2; fraction += left >= 1 ? '1' : '0'; if (left >= 1) left--; }
  return { sign: value < 0 ? 1 : 0, power, field: power + 127, fraction: fraction || '0', binary };
}
export const firstFloats: readonly number[] = [-6.5, 0.625];
export function randomFloats(random: Random): number[] { const big = () => between(random, 2, 12) + between(random, 1, 7) / 8, small = () => between(random, 3, 15) / 32; return [random() < 0.5 ? big() : -big(), random() < 0.5 ? small() : -small()]; }
