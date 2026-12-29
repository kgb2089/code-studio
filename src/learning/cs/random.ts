/** 0 이상 1 미만의 수를 주는 함수. 시험에서는 정해진 수를 넣는다. */
export type Random = () => number;
export const between = (random: Random, low: number, high: number) => low + Math.floor(random() * (high - low + 1));
export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; }
  return next;
}
export function seeded(seed: number): Random {
  let state = seed >>> 0 || 1;
  return () => { state = (state + 0x6d2b79f5) >>> 0; let t = Math.imul(state ^ state >>> 15, 1 | state); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
