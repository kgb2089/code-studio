import type { ExecutionResult } from '../../types/ide';
import type { RunSnippets } from '../exam/grade';
import { blankCount, blankRuns, knownBlanks, sameOutput } from '../grammar/check';
import { grammarLoaders, languageOf, topicOf } from '../grammar/topics';
import type { Question } from '../grammar/types';
import { isEmpty, type ReadForm, type ReadingItem } from './records';

export type ReadQuestion = Exclude<Question, { form: 'write' }>;
const levels = ['입문', '기초', '중급'];
export async function questionsOf(topicIds: readonly string[]): Promise<ReadQuestion[]> {
  const loaded = await Promise.all(topicIds.map(id => grammarLoaders[id]()));
  return loaded.flatMap(module => module.default.questions).filter(question => question.form !== 'write');
}
export async function readingQuestions(ids: readonly string[]): Promise<ReadQuestion[]> {
  const list = await questionsOf([...new Set(ids.map(id => topicOf(id)?.id).filter(id => id !== undefined))]);
  return ids.map(id => { const found = list.find(question => question.id === id); if (!found) throw new Error(`${id} 문제를 찾지 못했습니다.`); return found; });
}
/** 처음 보는 문제를 먼저 쓰고 주제와 유형이 고루 섞이게 고른다. 쉬운 문제부터 놓는다. 모자라면 undefined다. */
export function drawQuestions(pool: readonly ReadQuestion[], count: number, forms: readonly ReadForm[], seen: ReadonlySet<string>, random: () => number = Math.random): ReadQuestion[] | undefined {
  let rest = pool.filter(question => forms.includes(question.form)).map(question => ({ question, order: random() })).sort((a, b) => a.order - b.order).map(item => item.question);
  if (count < 1 || rest.length < count) return;
  const used = new Map<string, number>(), chosen: ReadQuestion[] = [], times = (key: string) => used.get(key) ?? 0;
  const cost = ({ id, form }: ReadQuestion) => Number(seen.has(id)) * 1000 + times(id.slice(0, -2)) * 10 + times(form) * 3 + times(languageOf(id));
  while (chosen.length < count) {
    const next = rest.reduce((best, question) => cost(question) < cost(best) ? question : best);
    chosen.push(next); rest = rest.filter(question => question !== next);
    for (const key of [next.id.slice(0, -2), next.form, languageOf(next.id)]) used.set(key, times(key) + 1);
  }
  return chosen.sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
}

/** 한 문제를 채점한다. 적어 둔 답과 다른 빈칸만 실행해 본다. 실행하지 못했거나 멈췄으면 undefined다. */
export async function gradeReading(question: ReadQuestion, given: readonly string[] | undefined, run: RunSnippets): Promise<ReadingItem | undefined> {
  const count = question.form === 'blank' ? blankCount(question.code) : 1, answers = Array.from({ length: count }, (_, i) => given?.[i] ?? ''), done = (right: boolean): ReadingItem => ({ id: question.id, right, answers, form: question.form });
  if (isEmpty(answers)) return done(false);
  if (question.form === 'output') return done(sameOutput(answers[0], question.output));
  if (question.form === 'bug') return done(question.lines.includes(Number(answers[0])));
  if (knownBlanks(question, answers).every(Boolean)) return done(true);
  if (answers.some(answer => !answer.trim())) return done(false);
  const runs = blankRuns(question, answers), same = (result: ExecutionResult, i: number) => result.ok && sameOutput(result.stdout, runs[i].output);
  const results = await run(languageOf(question.id), runs.map(({ code, stdin }) => ({ code, stdin })), (result, i) => !same(result, i));
  if (!results?.length) return;
  if (results.some((result, i) => !same(result, i))) return results.some(result => result.terminatedReason === 'user') ? undefined : done(false);
  return results.length === runs.length ? done(true) : undefined;
}
