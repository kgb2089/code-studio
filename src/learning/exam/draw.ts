import { getLearningTopicById } from '../index';
import { levels, problemBank, type CodingProblem, type Level } from '../problemBank';
import { loadTopic, topicPacks } from '../topicProblems';
import { maxProblems, topicOf } from './records';

export type Scope = 'all' | 'data-structure' | 'algorithm' | 'weak' | 'pick';
export type Mix = Record<Level, number>;
export const examPresets: readonly { id: string; label: string; mix: Mix; minutes: number }[] = [
  { id: 'short', label: '짧게', mix: { 입문: 1, 기초: 1, 중급: 0 }, minutes: 40 },
  { id: 'usual', label: '보통', mix: { 입문: 1, 기초: 1, 중급: 1 }, minutes: 90 },
  { id: 'long', label: '길게', mix: { 입문: 1, 기초: 2, 중급: 2 }, minutes: 150 },
];
export const totalOf = (mix: Mix) => levels.reduce((total, level) => total + mix[level], 0);

export function topicsIn(scope: Scope, weak: readonly string[], picked: readonly string[]): string[] {
  const all = Object.keys(topicPacks);
  if (scope === 'weak') return all.filter(id => weak.includes(id));
  if (scope === 'pick') return all.filter(id => picked.includes(id));
  return scope === 'all' ? all : all.filter(id => getLearningTopicById(id)!.category === scope);
}
export async function problemsOf(topicIds: readonly string[]): Promise<CodingProblem[]> {
  const packs = await Promise.all(topicIds.map(loadTopic));
  return [...problemBank.filter(problem => topicIds.includes(problem.topicId)), ...packs.flat()];
}
const goneProblem = (id: string): CodingProblem => ({ id, title: '없어진 문제', level: '입문', concept: '내 문제', topicId: '', tags: [], statement: '', input: '', output: '', samples: [], gone: true });
/** 번호로 문제를 찾는다. 주제별 문제는 그 주제를 먼저 불러온다. 내 문제가 없어졌으면 자리만 채워 남은 문제를 풀 수 있게 한다. */
export async function examProblems(ids: readonly string[], own: readonly CodingProblem[] = []): Promise<CodingProblem[]> {
  const list = await problemsOf([...new Set(ids.map(topicOf).filter(id => id !== undefined))]);
  return ids.map(id => { if (id.startsWith('MY-')) return own.find(problem => problem.id === id) ?? goneProblem(id); const found = list.find(problem => problem.id === id); if (!found) throw new Error(`${id} 문제를 찾지 못했습니다.`); return found; });
}

/**
 * 난이도별 수만큼 고른다. 풀어 본 적 없는 문제를 먼저 쓰고, 한 시험에 같은 주제가 되도록 겹치지 않게 한다.
 * 고른 범위에 문제가 모자라면 undefined다.
 */
export function drawProblems(pool: readonly CodingProblem[], mix: Mix, seen: ReadonlySet<string>, random: () => number = Math.random): CodingProblem[] | undefined {
  const total = totalOf(mix), chosen: CodingProblem[] = [], topics = new Map<string, number>();
  if (total < 1 || total > maxProblems) return;
  const mixed = pool.map(problem => ({ problem, order: random() })).sort((a, b) => a.order - b.order).map(item => item.problem);
  // 어려운 문제부터 자리를 정해야 수가 적은 난이도가 주제를 고를 여유를 갖는다.
  for (const level of [...levels].reverse()) for (let i = 0; i < mix[level]; i++) {
    const cost = (problem: CodingProblem) => (topics.get(problem.topicId) ?? 0) * 2 + Number(seen.has(problem.id));
    const rest = mixed.filter(problem => problem.level === level && !chosen.includes(problem));
    if (!rest.length) return;
    const next = rest.reduce((best, problem) => cost(problem) < cost(best) ? problem : best);
    chosen.push(next); topics.set(next.topicId, (topics.get(next.topicId) ?? 0) + 1);
  }
  return chosen.sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
}
