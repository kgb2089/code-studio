import { gradeOutput } from '../../grading/grading';
import type { ExecutionResult, Language } from '../../types/ide';
import { hiddenTests } from '../hiddenCases';
import type { CodingProblem } from '../problemBank';
import { sampleCases, starterCode } from '../problemSolve';
import type { ExamItem, ExamTrouble } from './records';

export type RunSnippets = (lang: Language, snippets: readonly { code: string; stdin: string }[], until?: (result: ExecutionResult, index: number) => boolean) => Promise<ExecutionResult[] | undefined>;
const same = (a: string, b: string) => a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
/** 시작 코드에서 아무것도 쓰지 않았으면 내지 않은 것으로 본다. */
export const isBlank = (problem: CodingProblem, code: string | undefined, language: Language) => problem.gone || !code?.trim() || same(code, starterCode(problem, language));
export const testCount = (problem: CodingProblem) => problem.samples.length + (problem.gone ? 0 : hiddenTests(problem).length);

/** 예시와 숨겨진 테스트를 차례로 채점한다. 사용자가 멈췄거나 시작하지 못했으면 undefined다. */
export async function gradeExamProblem(problem: CodingProblem, code: string | undefined, language: Language, run: RunSnippets): Promise<ExamItem | undefined> {
  const own = problem.own, mark = own ? { own: { title: own.title, at: own.createdAt, ...(own.topicId ? { topicId: own.topicId } : {}) } } : {};
  const total = Math.max(1, testCount(problem));
  if (isBlank(problem, code, language)) return { id: problem.id, passed: 0, total, empty: true, ...mark };
  const cases = [...sampleCases(problem), ...hiddenTests(problem).map(test => test.make())];
  let trouble: ExamTrouble | undefined, passed = 0;
  // 컴파일하지 못했거나 시간이 넘으면 남은 입력도 마찬가지이므로 더 기다리지 않는다.
  const results = await run(language, cases.map(({ input }) => ({ code: code!, stdin: input })), result => result.terminatedReason === 'compile_error' || result.terminatedReason === 'timeout');
  if (!results) return;
  for (const [i, result] of results.entries()) {
    const { status } = gradeOutput(cases[i], result);
    if (status === 'pass') passed++;
    else trouble ??= status === 'fail' ? 'output' : result.terminatedReason === 'compile_error' ? 'compile' : result.terminatedReason === 'timeout' ? 'timeout' : 'runtime';
  }
  if (results.length < cases.length && trouble !== 'compile' && results.at(-1)?.terminatedReason !== 'timeout') return;
  return { id: problem.id, passed, total, ...(trouble ? { trouble } : {}), ...mark };
}
