import { shuffled, type Random } from './random';
import { listed, type WalkStep } from './walk';

/** 상황을 읽고 네 가지 이름 가운데 하나를 고르는 실습. 주제마다 상황만 다르다. */
export interface Case { text: string; kind: number; why: string }
export interface Sorting { names: readonly string[]; /** 이름마다 한 줄 뜻 */ notes: readonly string[]; ask: string; cases: readonly Case[] }
/** 종류가 골고루 나오게 여섯을 고른다. */
export function pickCases({ names, cases }: Sorting, random: Random): Case[] {
  const mixed = shuffled(cases, random), each = names.map((_, kind) => mixed.find(item => item.kind === kind)!), rest = mixed.filter(item => !each.includes(item)).slice(0, Math.max(0, 6 - names.length));
  return shuffled([...each, ...rest], random);
}
export const firstCases = (sorting: Sorting) => pickCases(sorting, (() => { let turn = 0; return () => (turn = (turn * 7 + 3) % 11) / 11; })());
export const sortSteps = ({ names, notes, ask }: Sorting, list: readonly Case[]): WalkStep[] => list.map(({ text, kind, why }, i) => ({ now: `${i + 1}번째`, ask: `“${text}” ${ask}`, ...listed(names[kind], names), told: why, why: pick => `${names[pick]}: ${notes[pick]}` }));
