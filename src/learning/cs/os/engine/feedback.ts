import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import type { WalkStep } from '../../walk';
import type { Job } from './schedule';

/** 다단계 피드백 큐. 할당 시간을 다 쓰면 한 줄 아래로 가고, 맨 아래 줄은 돌아가며 쓴다. */
export const quanta = [2, 4, 8] as const;
export interface Turn { who: number; level: number; from: number; to: number; /** 고르기 직전의 줄 */ queues: number[][]; rest: number[]; /** 다음에 갈 줄. 끝났으면 없다. */ next?: number }
/** 쓰던 구간은 마치고 나서 다시 고른다. 그 사이에 온 것은 0번 줄에 선다. */
export function feedback(jobs: readonly Job[], times: readonly number[] = quanta): Turn[] {
  const rest = jobs.map(job => job.need), queues: number[][] = times.map(() => []), coming = jobs.map((_, i) => i).sort((a, b) => jobs[a].come - jobs[b].come || a - b), turns: Turn[] = [];
  let now = 0;
  for (;;) {
    while (coming.length && jobs[coming[0]].come <= now) queues[0].push(coming.shift()!);
    const level = queues.findIndex(queue => queue.length);
    if (level < 0) { if (!coming.length) return turns; now = jobs[coming[0]].come; continue; }
    const seen = queues.map(queue => [...queue]), who = queues[level].shift()!, run = Math.min(times[level], rest[who]), from = now, had = [...rest];
    now += run; rest[who] -= run;
    const next = rest[who] ? Math.min(level + 1, times.length - 1) : undefined;
    while (coming.length && jobs[coming[0]].come <= now) queues[0].push(coming.shift()!);
    if (next !== undefined) queues[next].push(who);
    turns.push({ who, level, from, to: now, queues: seen, rest: had, ...(next === undefined ? {} : { next }) });
  }
}
const job = (name: string, come: number, need: number): Job => ({ name, come, need });
export const firstCrowd: readonly Job[] = [job('P1', 0, 9), job('P2', 0, 2), job('P3', 1, 5), job('P4', 7, 1)];
export function randomCrowd(random: Random): Job[] {
  for (;;) {
    const needs = shuffled([between(random, 7, 10), between(random, 1, 2), between(random, 3, 6)], random), jobs = [...needs.map((need, i) => job('P' + (i + 1), i < 2 ? 0 : 1, need)), job('P4', between(random, 5, 9), between(random, 1, 3))], turns = feedback(jobs);
    if (turns.length >= 6 && turns.length <= 8 && turns.every((turn, i) => !i || turn.from === turns[i - 1].to)) return jobs;
  }
}
const row = (level: number) => `${level}번 줄`;
export function feedbackSteps(jobs: readonly Job[]): WalkStep[] {
  return feedback(jobs).flatMap(({ who, level, from, to, queues, rest, next }): WalkStep[] => {
    const { name } = jobs[who];
    return [{ now: `${from}초`, ask: '이제 CPU를 쓸 프로세스는?', right: who, options: jobs.map((each, i) => ({ label: each.name, note: each.come > from ? '아직 안 옴' : !rest[i] ? '끝남' : row(queues.findIndex(queue => queue.includes(i))) })),
      told: `${josa(name, '이', '가')} ${row(level)}의 할당 시간 ${quanta[level]}초 안에서 ${to - from}초를 씁니다.`,
      why: pick => jobs[pick].come > from ? `${josa(jobs[pick].name, '은', '는')} 아직 도착하지 않았습니다.` : !rest[pick] ? `${josa(jobs[pick].name, '은', '는')} 이미 끝났습니다.` : `비지 않은 줄 가운데 번호가 가장 작은 것은 ${row(level)}입니다. 그 줄의 맨 앞을 고르세요.` },
    { now: `${to}초`, ask: `${josa(name, '은', '는')} 이제 어디로 가나요?`, right: next ?? 3, options: [{ label: '0번 줄' }, { label: '1번 줄' }, { label: '2번 줄' }, { label: '끝남' }],
      told: next === undefined ? `남은 일을 모두 마쳤습니다.` : next === level ? `맨 아래 줄이므로 같은 줄의 뒤에 다시 섭니다.` : `할당 시간을 다 쓰고 ${rest[who] - to + from}초가 남아 한 줄 아래로 갑니다.`,
      why: () => next === undefined ? `남은 시간은 ${rest[who]}초였습니다. ${to - from}초를 쓰면 얼마가 남나요?` : `${rest[who]}초 가운데 ${to - from}초를 써서 아직 남았습니다. 할당 시간을 다 쓰면 한 줄 아래로 갑니다.` }];
  });
}
