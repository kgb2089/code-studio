import { josa } from '../../josa';
import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

/** 페이지 부재 빈도(PFF)로 적재 집합을 늘리고 줄인다. */
export interface Visit { page: number; time: number; hit: boolean; /** 바로 앞의 부재에서 지난 시간 */ gap: number; /** 회수한 페이지 */ out: number[]; tidy: boolean; /** 이번 참조 뒤의 페이지와 참조 비트 */ after: [page: number, used: 0 | 1][] }
/** 부재 사이가 limit 이상이면 참조 비트가 0인 것을 회수하고 나머지를 0으로 바꾼다. 새로 넣은 것은 1이다. */
export function resident(refs: readonly number[], limit: number): Visit[] {
  let set: [number, 0 | 1][] = [], last = 0;
  return refs.map((page, i) => {
    const time = i + 1, hit = set.some(([each]) => each === page), gap = time - last; let out: number[] = [], tidy = false;
    if (hit) set = set.map(([each, used]) => [each, each === page ? 1 : used]);
    else {
      tidy = gap >= limit;
      if (tidy) { out = set.filter(([, used]) => !used).map(([each]) => each); set = set.filter(([, used]) => used).map(([each]) => [each, 0]); }
      set = [...set, [page, 1]]; last = time;
    }
    return { page, time, hit, gap, out, tidy, after: set };
  });
}
export const wide = 4;
export const firstVisits: readonly number[] = [1, 2, 3, 1, 2, 1, 4, 1, 4, 1, 5, 4];
export function randomVisits(random: Random): number[] {
  for (;;) {
    const early = [1, 2, 3], late = [between(random, 1, 3), 4, 5], refs = [1, 2, 3]; while (refs.length < 12) { const pool = refs.length < 6 ? early : late, next = pool[Math.floor(random() * 3)]; if (next !== refs.at(-1)) refs.push(next); }
    const all = resident(refs, wide), tidy = all.filter(visit => visit.tidy); if (tidy.length > 1 && tidy.some(visit => visit.out.length) && refs.join() !== firstVisits.join()) return refs;
  }
}
export function residentSteps(refs: readonly number[]): WalkStep[] {
  return resident(refs, wide).map(({ page, time, hit, gap, out, tidy }) => ({
    now: `시각 ${time} · ${page}번 페이지`, ask: `${josa(page + '번', '을', '를')} 쓰면?`, right: hit ? 0 : tidy ? 2 : 1,
    options: [{ label: '적중', note: '그대로 씀' }, { label: '넣기만', note: `${wide} 미만` }, { label: '정리하고 넣기', note: `${wide} 이상` }],
    told: hit ? `${page}번이 있습니다. 참조 비트를 1로 둡니다.` : !tidy ? `부재입니다. 앞의 부재에서 ${gap}밖에 지나지 않아 프레임을 하나 더 줍니다.` : `부재입니다. 앞의 부재에서 ${gap}이 지났습니다. ${out.length ? josa(out.join('번, ') + '번', '을', '를') + ' 회수하고' : '회수할 것은 없고'} 나머지의 참조 비트를 0으로 바꾼 뒤 넣습니다.`,
    why: pick => hit ? `적재 집합에 ${page}번이 들어 있습니다.` : !pick ? `적재 집합에 ${page}번이 없습니다.` : `바로 앞의 부재는 시각 ${time - gap}에 있었습니다. 지금까지 ${gap}이 지났습니다.`,
  }));
}
