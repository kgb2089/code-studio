import { expect, it } from 'vitest';
import { blankRuns, sameOutput, writeRuns } from '../../src/learning/grammar/check';
import { grammarLoaders, languageOf, topicOf } from '../../src/learning/grammar/topics';
import { runSnippet } from './snippetRunner';

/** 문제 번호, 답, 맞는 답인지 */
export type AnswerCase = [id: string, answer: string | string[], right: boolean];

/** 끝나지 않는 반복은 넣지 않는다. 이 실행에는 시간 제한이 없다. */
/** 다른 풀이는 인정하고 흔한 오답은 걸러 내는지 실제 엔진으로 확인한다. 주제마다 검사 하나다. */
export function checkAnswers(cases: Record<string, AnswerCase[]>) {
  it.each(Object.entries(cases))('%s의 다른 풀이와 흔한 오답', async (_, list) => {
    expect(list.some(([, , right]) => right) && list.some(([, , right]) => !right)).toBe(true);
    for (const [id, answer, right] of list) {
      const question = (await grammarLoaders[topicOf(id)!.id]()).default.questions.find(item => item.id === id)!;
      const runs = question.form === 'blank' ? blankRuns(question, answer as string[]) : question.form === 'write' ? writeRuns(question, answer as string) : [];
      expect(runs.length, id).toBeGreaterThan(1);
      let passed = true;
      for (const run of runs) {
        const result = await runSnippet(languageOf(id), run.code, run.stdin);
        if (!result.ok || !sameOutput(result.stdout, run.output)) { passed = false; break; }
      }
      expect(passed, `${id} ${answer}`).toBe(right);
    }
  }, 120000);
}
