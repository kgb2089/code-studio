import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult } from '../types/trace';
import { observeFibSpace } from './fibSpace';

// 출제에는 갱신 직전의 두 항만 필요하다. 0번과 1번은 반복 전 초기화다.
export function updateQuestions(n: number) {
  const questions: { i: number; prev: number; curr: number }[] = [];
  if (!Number.isInteger(n) || n < 2 || n > 7) return questions;
  let prev = 0, curr = 1;
  for (let i = 2; i <= n; i++) {
    questions.push({ i, prev, curr });
    [prev, curr] = [curr, prev + curr];
  }
  return questions;
}

export const variables = ['total', 'prev', 'curr'] as const;
export type UpdateAnswers = Record<typeof variables[number], string>;
export const validAnswer = (s: string) => /^\d{1,2}$/.test(s);

export function checkUpdate(n: number, lang: Language, i: number, answers: UpdateAnswers, trace: TraceResult) {
  const question = updateQuestions(n).find(q => q.i === i);
  if (!question || !variables.every(key => validAnswer(answers[key]))) return;
  // 전체 실행을 확인한 뒤 문제와 같은 반복에서 읽은 값으로만 채점한다.
  const data = observeFibSpace(n, lang, trace);
  if (!data) return;
  const { prev, curr, sum, line } = data.pairs[i];
  if (!sum || curr === undefined || sum.left !== question.prev || sum.right !== question.curr) return;
  const observed = { total: sum.total, prev, curr };
  const rows = variables.map(key => ({
    key, predicted: answers[key], actual: observed[key], correct: Number(answers[key]) === observed[key],
  }));
  return { rows, score: rows.filter(row => row.correct).length, sum, prev, curr, line };
}
