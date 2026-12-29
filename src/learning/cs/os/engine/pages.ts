import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export type Swap = 'fifo' | 'lru' | 'opt';
export interface Turn { page: number; hit: boolean; /** 내보낸 페이지 */ out?: number; slot: number; before: (number | undefined)[]; after: (number | undefined)[] }
/** OPT에서 다시 쓰지 않는 페이지가 여럿이면 먼저 들어온 것을 내보낸다. */
export function replacePages(refs: readonly number[], frames: number, rule: Swap): { turns: Turn[]; faults: number } {
  const slots: (number | undefined)[] = Array(frames).fill(undefined), came = new Map<number, number>(), used = new Map<number, number>();
  const turns = refs.map((page, now): Turn => {
    const before = [...slots], old = slots.indexOf(page), hit = old >= 0;
    let slot = old, out: number | undefined;
    if (!hit) {
      slot = slots.indexOf(undefined);
      if (slot < 0) {
        const next = (each: number) => { const at = refs.indexOf(each, now + 1); return at < 0 ? Infinity : at; }, inside = [...slots as number[]].sort((a, b) => came.get(a)! - came.get(b)!);
        out = inside.reduce((best, each) => rule === 'fifo' ? best : rule === 'lru' ? used.get(each)! < used.get(best)! ? each : best : next(each) > next(best) ? each : best);
        slot = slots.indexOf(out);
      }
      slots[slot] = page; came.set(page, now);
    }
    used.set(page, now);
    return { page, hit, ...(out === undefined ? {} : { out }), slot, before, after: [...slots] };
  });
  return { turns, faults: turns.filter(turn => !turn.hit).length };
}
export const firstRefs: readonly number[] = [1, 2, 3, 1, 4, 2, 1, 5, 2, 3];
export function randomRefs(random: Random): number[] {
  const refs = [1, 2, 3];
  while (refs.length < 10) { const next = between(random, 1, 5); if (next !== refs.at(-1)) refs.push(next); }
  return refs;
}
const reason: Record<Swap, string> = { fifo: '가장 먼저 들어온 페이지를 찾으세요. 중간에 썼는지는 보지 않습니다.', lru: '왼쪽으로 거슬러 올라가며 가장 오래전에 쓴 페이지를 찾으세요.', opt: '오른쪽을 보고 가장 나중에 쓸 페이지를 찾으세요. 다시 쓰지 않는 것이 있으면 그것입니다.' };
export function pageSteps(refs: readonly number[], frames: number, rule: Swap): WalkStep[] {
  return replacePages(refs, frames, rule).turns.map(({ page, hit, out, before }, i) => {
    const full = !before.includes(undefined), inside = before.filter((each): each is number => each !== undefined);
    const options = [{ label: '이미 있음', note: '적중' }, ...(full ? inside.map(each => ({ label: `${each}번 내보내기`, note: '부재' })) : [{ label: '빈 칸에 넣기', note: '부재' }])];
    return { now: `${i + 1}번째 · ${page}번 페이지`, ask: `${page}번 페이지를 쓰려면?`, options, right: hit ? 0 : out !== undefined ? inside.indexOf(out) + 1 : 1,
      told: hit ? `${page}번이 메모리에 있어 바로 씁니다.` : out === undefined ? `빈 칸이 있어 ${page}번을 넣습니다. 부재입니다.` : `${out}번을 내보내고 ${page}번을 넣습니다. 부재입니다.`,
      why: pick => hit ? `메모리를 보세요. ${page}번이 이미 들어 있습니다.` : pick === 0 ? `메모리에 ${page}번이 없습니다.` : reason[rule] };
  });
}
