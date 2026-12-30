import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 네 변수의 카르노 맵. 묶음은 0, 1과 상관없음(-)을 네 글자로 적는다. 예: 1-0- 은 AC' */
export const order = [0, 1, 3, 2] as const;
const names = 'ABCD';
export const cellsOf = (term: string) => Array.from({ length: 2 ** term.length }, (_, i) => i).filter(i => [...term].every((mark, k) => mark === '-' || Number(mark) === (i >> term.length - 1 - k & 1)));
export const product = (term: string, letters = names) => [...term].map((mark, k) => mark === '-' ? '' : letters[k] + (mark === '0' ? "'" : '')).join('') || '1';
const terms = (size: number): string[] => size ? terms(size - 1).flatMap(rest => ['0', '1', '-'].map(mark => rest + mark)) : [''];
/** 1만 덮는 묶음 가운데 더 키울 수 없는 것 */
export function primes(ones: ReadonlySet<number>, size = 4): string[] {
  const good = terms(size).filter(term => cellsOf(term).every(cell => ones.has(cell)));
  return good.filter(term => !good.some(other => other !== term && [...other].every((mark, k) => mark === '-' || mark === term[k])));
}
/** 어떤 1을 혼자 덮는 묶음. 이것만으로 다 덮이면 가장 간단한 식이 하나로 정해진다. */
export const essentials = (ones: ReadonlySet<number>, size = 4) => { const all = primes(ones, size); return all.flatMap(term => { const only = cellsOf(term).filter(cell => all.filter(other => cellsOf(other).includes(cell)).length === 1); return only.length ? [{ term, only: only[0] }] : []; }); };
export const covers = (list: readonly string[], ones: ReadonlySet<number>) => new Set(list.flatMap(cellsOf)).size === ones.size;
export const simplest = (ones: ReadonlySet<number>, size = 4) => { const list = essentials(ones, size).map(each => each.term); return covers(list, ones) ? list : undefined; };
export const firstOnes: readonly number[] = [0, 2, 5, 7, 8, 10, 13, 15];
export function randomOnes(random: Random): number[] {
  const pool = terms(4).filter(term => [2, 4, 8].includes(cellsOf(term).length));
  for (;;) { const ones = new Set(shuffled(pool, random).slice(0, between(random, 2, 3)).flatMap(cellsOf)), list = simplest(ones); if (list && list.length > 1 && list.length < 4 && ones.size < 13 && list.every(term => cellsOf(term).length > 1)) return [...ones].sort((a, b) => a - b); }
}
export const place = (cell: number) => `AB = ${(cell >> 2).toString(2).padStart(2, '0')}, CD = ${(cell & 3).toString(2).padStart(2, '0')}`;
export function mapSteps(list: readonly number[]): WalkStep[] {
  const ones = new Set(list);
  return essentials(ones).flatMap(({ term, only }, i): WalkStep[] => {
    const size = cellsOf(term).length, right = product(term), flips = [...term].flatMap((mark, k) => mark === '-' ? [] : [term.slice(0, k) + (mark === '0' ? '1' : '0') + term.slice(k + 1)]), drops = [...term].flatMap((mark, k) => mark === '-' ? [] : [term.slice(0, k) + '-' + term.slice(k + 1)]), grows = [...term].flatMap((mark, k) => mark === '-' ? [term.slice(0, k) + '1' + term.slice(k + 1)] : []);
    const others = [...new Set([...flips, ...drops, ...grows].map(each => product(each)))].filter(each => each !== right && each !== '1').slice(0, 3), now = `${i + 1}번째 묶음 · ${place(only)}`;
    return [{ now, ask: '표시한 1을 덮는 가장 큰 묶음은?', ...listed(`${size}칸`, ['1칸', '2칸', '4칸', '8칸']), told: `${size}칸으로 묶습니다. 이 1은 이 묶음에만 들어갑니다.`, why: () => '묶음은 네모꼴이고 1, 2, 4, 8칸입니다. 맨 왼쪽과 맨 오른쪽, 맨 위와 맨 아래도 이웃입니다.' },
      { now, ask: '이 묶음을 나타내는 곱은?', ...listed(right, [right, ...others].sort()), told: `묶음 안에서 바뀌지 않는 변수만 남아 ${right}입니다.`, why: () => '묶음의 칸마다 A, B, C, D를 적어 보고, 값이 바뀌는 변수는 지우세요. 0으로 고정된 변수에는 \'를 붙입니다.' }];
  });
}
