import { josa } from '../../josa';
import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export interface Job { name: string; come: number; need: number }
export type Rule = 'fcfs' | 'sjf' | 'srtf' | 'rr';
/** 한 번에 이어서 CPU를 쓴 구간. queue는 고르기 직전에 줄 선 차례다. */
export interface Slice { who: number; from: number; to: number; queue: number[]; rest: number[] }
export interface Plan { slices: Slice[]; end: number[]; waits: number[]; turns: number[]; replies: number[]; averages: { wait: number; turn: number; reply: number }; total: number }

/** 같은 때에 도착한 것과 할당량이 끝난 것이 있으면 도착한 것이 먼저 줄을 선다. 조건이 같으면 앞에 줄 선 것이 먼저다. */
export function schedule(jobs: readonly Job[], rule: Rule, quantum = 2): Plan {
  const rest = jobs.map(job => job.need), end: number[] = [], first: number[] = [], slices: Slice[] = [], coming = jobs.map((_, i) => i).sort((a, b) => jobs[a].come - jobs[b].come || a - b);
  let queue: number[] = [], now = 0;
  const arrive = () => { while (coming.length && jobs[coming[0]].come <= now) queue.push(coming.shift()!); };
  while (coming.length || queue.length) {
    arrive();
    if (!queue.length) { now = jobs[coming[0]].come; continue; }
    const seen = [...queue], cost = (i: number) => rule === 'sjf' || rule === 'srtf' ? rest[i] : 0;
    const who = queue.reduce((best, i) => cost(i) < cost(best) ? i : best), from = now;
    queue = queue.filter(i => i !== who);
    // 선점하는 규칙은 다음 도착 때 다시 고른다.
    const run = rule === 'rr' ? Math.min(quantum, rest[who]) : rule === 'srtf' ? Math.min(rest[who], coming.length ? jobs[coming[0]].come - now : Infinity) : rest[who];
    first[who] ??= now; slices.push({ who, from, to: now + run, queue: seen, rest: [...rest] });
    now += run; rest[who] -= run;
    if (rest[who]) {
      // 남은 시간이 같으면 쓰던 것이 이어서 쓴다.
      if (rule === 'srtf') { queue.unshift(who); arrive(); } else { arrive(); queue.push(who); }
    } else end[who] = now;
  }
  const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const turns = jobs.map((job, i) => end[i] - job.come), waits = turns.map((turn, i) => turn - jobs[i].need), replies = jobs.map((job, i) => first[i] - job.come);
  return { slices, end, waits, turns, replies, averages: { wait: mean(waits), turn: mean(turns), reply: mean(replies) }, total: Math.max(...end) };
}

export const firstJobs: readonly Job[] = [['P1', 0, 5], ['P2', 1, 3], ['P3', 2, 1], ['P4', 3, 2]].map(([name, come, need]) => ({ name, come, need }) as Job);
/** 줄이 비지 않게 도착 시간을 잡고, 실행 시간은 서로 다르게 한다. */
export function randomJobs(random: Random): Job[] {
  const needs = [1, 2, 3, 4, 5, 6]; let come = 0;
  const first = needs.splice(between(random, 2, 4), 1)[0];
  return [0, 1, 2, 3].map(i => { if (i) come += between(random, 1, Math.max(1, Math.floor((first - come) / (4 - i)) || 1)); return { name: 'P' + (i + 1), come: Math.min(come, first), need: i ? needs.splice(Math.floor(random() * needs.length), 1)[0] : first }; });
}

const topic = (name: string) => josa(name, '은', '는');
export function scheduleSteps(jobs: readonly Job[], rule: Rule, quantum = 2): WalkStep[] {
  const plan = schedule(jobs, rule, quantum);
  return plan.slices.map(({ who, from, to, queue, rest }) => ({
    now: `${from}초`, ask: '이제 CPU를 쓸 프로세스는?', right: who,
    options: jobs.map((job, i) => ({ label: job.name, note: job.come > from ? '아직 안 옴' : !rest[i] ? '끝남' : `남은 시간 ${rest[i]}초` })),
    told: `${josa(jobs[who].name, '이', '가')} ${from}초부터 ${to}초까지 실행합니다.`,
    why: pick => jobs[pick].come > from ? `${topic(jobs[pick].name)} 아직 도착하지 않았습니다.` : !rest[pick] ? `${topic(jobs[pick].name)} 이미 끝났습니다.`
      : rule === 'sjf' ? '기다리는 것의 실행 시간을 견주어 보세요. 가장 짧은 것이 먼저입니다.' : rule === 'srtf' ? '지금 남은 시간을 견주어 보세요. 가장 적게 남은 것이 먼저입니다.'
        : `줄 선 차례는 ${queue.map(i => jobs[i].name).join(' → ')}입니다. 맨 앞을 고르세요.`,
  }));
}
