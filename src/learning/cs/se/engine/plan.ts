import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 먼저 끝나야 하는 작업이 앞에 오도록 적는다. */
export interface Task { name: string; long: number; after: readonly string[] }
export interface Span { early: number; late: number; spare: number }
/** 앞으로 가며 가장 이른 때, 뒤로 오며 가장 늦은 때를 구한다. */
export function planOf(tasks: readonly Task[]): { spans: ReadonlyMap<string, Span>; total: number } {
  const early = new Map<string, number>(), late = new Map<string, number>(), long = new Map(tasks.map(task => [task.name, task.long]));
  for (const { name, after } of tasks) early.set(name, Math.max(0, ...after.map(each => early.get(each)! + long.get(each)!)));
  const total = Math.max(...tasks.map(({ name, long: days }) => early.get(name)! + days));
  for (const { name, long: days } of [...tasks].reverse()) late.set(name, Math.min(total, ...tasks.filter(({ after }) => after.includes(name)).map(next => late.get(next.name)!)) - days);
  return { total, spans: new Map(tasks.map(({ name }) => [name, { early: early.get(name)!, late: late.get(name)!, spare: late.get(name)! - early.get(name)! }])) };
}
/** 처음부터 끝까지 이어지는 모든 길 */
export function pathsOf(tasks: readonly Task[]): string[][] {
  const next = (name: string) => tasks.filter(({ after }) => after.includes(name)).map(task => task.name);
  const walk = (name: string): string[][] => next(name).length ? next(name).flatMap(walk).map(path => [name, ...path]) : [[name]];
  return tasks.filter(({ after }) => !after.length).flatMap(({ name }) => walk(name));
}
export const lengthOf = (tasks: readonly Task[], path: readonly string[]) => path.reduce((sum, name) => sum + tasks.find(task => task.name === name)!.long, 0);
/** 여유가 없는 길. 여러 개일 수 있다. */
export const criticalOf = (tasks: readonly Task[]) => { const { total } = planOf(tasks); return pathsOf(tasks).filter(path => lengthOf(tasks, path) === total); };

/** 실습의 모양은 하나다. A 뒤에 B와 C, 그 뒤에 D와 E, 마지막이 F이고 D는 B와 C를 모두 기다릴 수도 있다. */
export const project = (long: readonly number[], cross: boolean): Task[] => ([['A', []], ['B', ['A']], ['C', ['A']], ['D', cross ? ['B', 'C'] : ['B']], ['E', ['C']], ['F', ['D', 'E']]] as const).map(([name, after], i) => ({ name, long: long[i], after: [...after] }));
export const firstPlan = project([3, 2, 4, 5, 2, 3], false);
export function randomPlan(random: Random): Task[] {
  for (;;) { const tasks = project(Array.from({ length: 6 }, () => between(random, 1, 7)), between(random, 0, 1) === 1); if (criticalOf(tasks).length === 1) return tasks; }
}
export function earlySteps(tasks: readonly Task[]): WalkStep[] {
  const { spans, total } = planOf(tasks), endOf = (name: string) => spans.get(name)!.early + tasks.find(task => task.name === name)!.long;
  return [...tasks.slice(1).map(({ name, after }): WalkStep => { const { early } = spans.get(name)!, ends = after.map(endOf);
    return { now: `작업 ${name}`, ask: `${josa(name, '은', '는')} 가장 이르면 며칠이 지난 뒤에 시작할 수 있을까요?`, ...numbered(early, [...ends, spans.get(after[0])!.early, ends.reduce((sum, end) => sum + end, 0), early + 1, early - 1], '일'),
      told: after.length > 1 ? `${after.map(each => `${josa(each, '은', '는')} ${endOf(each)}일`).join(', ')}에 끝나므로 늦은 쪽인 ${early}일입니다.` : `${josa(after[0], '이', '가')} ${early}일에 끝나면 바로 시작합니다.`,
      why: () => after.length > 1 ? '앞의 작업이 모두 끝나야 시작합니다. 끝나는 때 가운데 가장 늦은 것을 고르세요.' : `${after[0]}의 시작에 ${after[0]}의 기간을 더하세요.` }; }),
    { now: '마지막 작업 뒤', ask: '모두 끝나는 데 며칠이 걸릴까요?', ...numbered(total, [spans.get('F')!.early, tasks.reduce((sum, task) => sum + task.long, 0), total + 1, total - 1], '일'), told: `F가 끝나는 ${total}일이 전체 기간입니다.`, why: () => 'F가 시작하는 때에 F의 기간을 더하세요. 함께 하는 작업이 있으므로 기간을 모두 더하지는 않습니다.' }];
}
export function lateSteps(tasks: readonly Task[]): WalkStep[] {
  const { spans, total } = planOf(tasks), back = [...tasks].reverse(), paths = pathsOf(tasks), right = criticalOf(tasks)[0];
  return [...back.slice(1).map(({ name, long }): WalkStep => { const { late, early, spare } = spans.get(name)!, next = tasks.filter(({ after }) => after.includes(name)).map(task => task.name), starts = next.map(each => spans.get(each)!.late);
    return { now: `작업 ${name} · ${long}일`, ask: `전체 ${total}일을 늦추지 않으려면 ${josa(name, '을', '를')} 늦어도 며칠에 시작해야 할까요?`, ...numbered(late, [...starts.map(start => start - long), ...starts, early, late + 1, late + 2], '일'),
      told: `${next.length > 1 ? '먼저 시작해야 하는 쪽에 맞춥니다. ' : ''}${Math.min(...starts)} − ${long} = ${late}일이고 여유는 ${late} − ${early} = ${spare}일입니다.`,
      why: () => next.length > 1 ? '뒤에 있는 작업 가운데 먼저 시작해야 하는 것이 기다립니다. 작은 값에서 빼세요.' : `${next[0]}의 가장 늦은 시작에서 ${name}의 기간을 빼세요.` }; }),
    { now: '여유를 모두 구한 뒤', ask: '임계 경로는 어느 것일까요?', ...listed(right.join(' → '), paths.map(path => path.join(' → '))), told: `여유가 0인 작업을 이은 ${right.join(' → ')}이고 길이는 ${total}일입니다.`, why: pick => `이 길은 ${lengthOf(tasks, paths[pick])}일입니다. 여유가 남는 작업이 들어 있습니다.` }];
}
