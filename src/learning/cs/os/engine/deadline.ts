import { josa } from '../../josa';
import type { Random } from '../../random';
import type { WalkStep } from '../../walk';

/** 주기마다 같은 일을 하는 프로세스. 마감은 다음 주기가 시작하는 때다. */
export interface Task { name: string; period: number; need: number }
export interface Stretch { /** 없으면 쉰다. */ who?: number; from: number; to: number; /** 시작하는 때에 저마다 남은 시간과 마감 */ rest: number[]; due: number[] }
/** 마감이 같으면 쓰던 것이 이어서 쓰고, 그다음에는 번호가 작은 것이 쓴다. 새 일이 올 때마다 다시 고른다. */
export function earliest(tasks: readonly Task[], until: number): { stretches: Stretch[]; missed: boolean; ends: number[][] } {
  const rest = tasks.map(() => 0), due = tasks.map(() => 0), ends: number[][] = tasks.map(() => []), stretches: Stretch[] = []; let now = 0, last: number | undefined, missed = false;
  while (now < until) {
    tasks.forEach((task, i) => { if (now % task.period === 0 && due[i] <= now) { if (rest[i]) missed = true; rest[i] = task.need; due[i] = now + task.period; } });
    const ready = tasks.map((_, i) => i).filter(i => rest[i]), who = ready.reduce<number | undefined>((best, i) => best === undefined || due[i] < due[best] || due[i] === due[best] && i === last ? i : best, undefined);
    const next = Math.min(until, ...tasks.map(task => (Math.floor(now / task.period) + 1) * task.period)), to = who === undefined ? next : Math.min(next, now + rest[who]);
    stretches.push({ ...(who === undefined ? {} : { who }), from: now, to, rest: [...rest], due: [...due] });
    if (who !== undefined) { rest[who] -= to - now; if (!rest[who]) ends[who].push(to); }
    last = who; now = to;
  }
  return { stretches, missed, ends };
}
const task = (name: string, period: number, need: number): Task => ({ name, period, need });
export const span = 12;
export const firstTasks: readonly Task[] = [task('P1', 4, 1), task('P2', 6, 2), task('P3', 12, 4)];
const others = [[[4, 2], [6, 2], [12, 2]], [[6, 2], [4, 1], [12, 3]], [[12, 5], [4, 1], [6, 1]], [[3, 1], [6, 2], [12, 3]], [[6, 3], [12, 2], [4, 1]], [[12, 3], [6, 3], [4, 1]]];
export const randomTasks = (random: Random): Task[] => others[Math.floor(random() * others.length)].map(([period, need], i) => task('P' + (i + 1), period, need));
export function deadlineSteps(tasks: readonly Task[]): WalkStep[] {
  return earliest(tasks, span).stretches.map(({ who, from, to, rest, due }) => ({
    now: `${from}초`, ask: '이제 CPU를 쓸 프로세스는?', right: who ?? tasks.length,
    options: [...tasks.map((each, i) => ({ label: each.name, note: rest[i] ? `마감 ${due[i]}초 · 남은 ${rest[i]}초` : '이번 일은 끝남' })), { label: '쉰다', note: '할 일이 없음' }],
    told: who === undefined ? `할 일이 없어 ${to}초까지 쉽니다.` : `마감이 ${due[who]}초인 ${josa(tasks[who].name, '이', '가')} ${to}초까지 실행합니다.`,
    why: pick => pick === tasks.length ? '아직 끝내지 못한 일이 있습니다.' : !rest[pick] ? `${josa(tasks[pick].name, '은', '는')} 이번 주기의 일을 마쳤습니다. 다음 주기를 기다립니다.` : who !== undefined && due[pick] === due[who] ? '마감이 같습니다. 쓰던 것이 있으면 그것이, 없으면 번호가 작은 것이 먼저입니다.' : '마감까지의 시간을 견주세요. 남은 일의 길이나 주기가 아니라 마감이 빠른 것이 먼저입니다.',
  }));
}
