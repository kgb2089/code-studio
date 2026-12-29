import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

/** 줄이 네 개인 캐시. 한 집합에 드는 줄의 수로 사상 방법을 정한다. */
export type Ways = 1 | 2 | 4;
export interface Access { block: number; set: number; hit: boolean; out?: number; slot: number; after: (number | undefined)[] }
export function runCache(refs: readonly number[], ways: number, lines = 4): { turns: Access[]; misses: number } {
  const sets = lines / ways, slots: (number | undefined)[] = Array(lines).fill(undefined), used: number[] = Array(lines).fill(-1);
  const turns = refs.map((block, now): Access => {
    const set = block % sets, own = Array.from({ length: ways }, (_, i) => set * ways + i), old = own.find(i => slots[i] === block), hit = old !== undefined;
    const slot = old ?? own.find(i => slots[i] === undefined) ?? own.reduce((best, i) => used[i] < used[best] ? i : best), out = hit ? undefined : slots[slot];
    slots[slot] = block; used[slot] = now;
    return { block, set, hit, ...(out === undefined ? {} : { out }), slot, after: [...slots] };
  });
  return { turns, misses: turns.filter(turn => !turn.hit).length };
}
export const firstBlocks: readonly number[] = [0, 4, 0, 5, 8, 4, 0, 5];
export function randomBlocks(random: Random): number[] { const pool = [0, 4, 8, 1, 5, 2, 6, 3].sort(() => random() - 0.5).slice(0, 5), refs: number[] = []; while (refs.length < 8) { const next = pool[between(random, 0, 4)]; if (next !== refs.at(-1)) refs.push(next); } return refs; }
export function cacheSteps(refs: readonly number[], ways: Ways): WalkStep[] {
  const sets = 4 / ways;
  return runCache(refs, ways).turns.flatMap(({ block, set, hit, out }, i): WalkStep[] => {
    const now = `${i + 1}번째 · ${block}번 블록`, unit = ways === 1 ? '줄' : '집합', places: WalkStep[] = sets === 1 ? [] : [{ now, ask: `몇 번 ${unit}에 들어가나요?`, options: Array.from({ length: sets }, (_, n) => ({ label: `${n}번` })), right: set, told: `${block} ÷ ${sets}의 나머지가 ${set}입니다.`, why: () => `블록 번호를 ${unit}의 수 ${sets}로 나눈 나머지입니다.` }];
    return [...places, { now, ask: '캐시에 있나요?', options: [{ label: '적중' }, { label: '실패' }], right: hit ? 0 : 1, told: hit ? `${block}번이 있어 바로 씁니다.` : `메모리에서 ${block}번을 가져옵니다.${out === undefined ? '' : ` ${ways === 1 ? '그 자리의' : '가장 오래전에 쓴'} ${out}번을 내보냅니다.`}`, why: () => sets === 1 ? '네 줄 가운데 어디에든 그 블록이 있는지 보세요.' : `${set}번 ${unit}에 지금 들어 있는 블록을 보세요.` }];
  });
}
