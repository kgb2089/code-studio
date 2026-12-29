import type { Language } from '../../types/ide';
import { modelAnswer } from '../modelAnswers';
import type { CodingProblem } from '../problemBank';
import { countRows, diffLines } from '../../storage/history/lineDiff';
import { fixExercises, type FixExercise } from './exercises';

const byId = new Map(fixExercises.map(item => [item.id, item]));
export const fixOf = (id: string) => byId.get(id);
export const fixesOfTopic = (topicId: string) => fixExercises.filter(item => item.topicId === topicId);

/** 예시 풀이의 한 곳을 바꾼 틀린 풀이. 지울 때는 그 줄까지 없앤다. */
export function wrongCode(problem: CodingProblem, fix: FixExercise, language: Language): string {
  return fix.edits[language].reduce((text, [right, wrong]) => wrong ? text.replace(right, () => wrong) : text.replace(right + '\n', ''), modelAnswer(problem, language));
}

/** 까닭을 보여 주는 차례. 문제마다 다르고, 다시 열어도 같다. */
export function causeOrder({ id, causes }: FixExercise): string[] {
  const seed = [...id].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0) >>> 0, 7), list: string[] = [...causes];
  for (let i = list.length - 1, rest = seed; i > 0; i--) {
    const j = rest % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
    rest = Math.floor(rest / 3);
  }
  return list;
}

/** 틀린 풀이에서 바꾸거나 더하거나 뺀 줄의 수 */
export function changedLines(before: string, after: string): number {
  const { added, removed } = countRows(diffLines(before.trimEnd(), after.trimEnd()));
  return Math.max(added, removed);
}
