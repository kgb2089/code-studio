import { growths, type Efficiency, type GrowthId } from './types';

export const amount = (value: number) => value.toLocaleString('en-US');
/** 축에 쓰는 짧은 표기 */
export const short = (value: number) => value < 10000 ? amount(value) : `${Number((value / 10000).toPrecision(3)).toLocaleString('en-US')}만`;
export const times = (value: number) => `${value >= 10 ? Math.round(value) : value.toFixed(value >= 1.995 ? 1 : 2)}배`;

export interface Point { n: number; count: number; /** 앞 크기보다 몇 배인지 */ ratio?: number; theory?: number }
export function pointsOf(item: Efficiency, variant: string, metric: number): Point[] {
  const growth = item.variants.find(value => value.id === variant)!.growth[metric];
  return item.sizes.map((n, i) => {
    const count = item.count(variant, n)[metric];
    if (!i) return { n, count };
    const before = item.sizes[i - 1], old = item.count(variant, before)[metric];
    return { n, count, ratio: old ? count / old : undefined, theory: growth && growths[growth].of(n) / growths[growth].of(before) };
  });
}

/** 다음 크기의 횟수를 묻는다. 다른 이론대로 늘었을 때의 값을 보기로 쓴다. */
export function guessOptions(sizes: readonly number[], at: number, counts: readonly number[]): number[] {
  const answer = counts[at], before = counts[at - 1];
  if (!before || !answer) return [];
  const others = (['one', 'line', 'square', 'factorial'] as GrowthId[]).map(id => id === 'factorial' ? before * 8 : before * growths[id].of(sizes[at]) / growths[id].of(sizes[at - 1]));
  // 답과 헷갈릴 만큼 가까운 값은 보기로 쓰지 않는다.
  const far = (x: number, y: number) => Math.max(x, y) / Math.min(x, y) > 1.2;
  const options = [answer];
  for (const value of [...others, before * 20].map(Math.round)) if (options.length < 4 && options.every(option => far(option, value))) options.push(value);
  return options.sort((a, b) => a - b);
}

/** 눈금으로 쓸 깔끔한 수. 0부터 가장 큰 값을 덮는다. */
export function ticksTo(top: number, log: boolean): number[] {
  if (log) { const list = [1]; while (list.at(-1)! < top) list.push(list.at(-1)! * 10); return list.length > 1 ? list : [1, 10]; }
  const rough = Math.max(1, top) / 4, power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * power).find(value => value >= rough && Number.isInteger(value))!);
  return Array.from({ length: Math.ceil(Math.max(1, top) / step) + 1 }, (_, i) => i * step);
}

/** 읽는 소리의 받침에 맞는 조사를 붙인다. 숫자는 마지막 자리로 고른다. */
export function withJosa(text: string, kind: '은는' | '으로'): string {
  const last = text.at(-1)!, code = last.charCodeAt(0) - 0xac00;
  const end = code >= 0 && code < 11172 ? code % 28 : '136780'.includes(last) ? '178'.includes(last) ? 8 : 1 : 0;
  return text + (kind === '은는' ? end ? '은' : '는' : end && end !== 8 ? '으로' : '로');
}
