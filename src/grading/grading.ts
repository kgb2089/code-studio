import { explainExecution } from '../diagnostics/explain';
import { normalizeOutput } from './normalize';
import type { ExecutionResult, TestCase, TestCaseRunResult } from '../types/ide';

export { normalizeOutput };

export function gradeOutput(tc: TestCase, result: ExecutionResult): TestCaseRunResult {
  // 기존 사례의 빈 기대값도 무출력으로 검사한다. 실행 실패는 비교 생략보다 우선한다.
  const incomplete = result.ok && !tc.skipOutputCheck && result.stdoutTruncated;
  const status = !result.ok || incomplete ? 'error'
    : tc.skipOutputCheck === true ? 'skipped'
    : normalizeOutput(tc.expectedOutput) === normalizeOutput(result.stdout) ? 'pass' : 'fail';
  return {
    testCaseId: tc.id,
    ...(status === 'error' ? { help: explainExecution(result) } : {}),
    status,
    actualOutput: result.stdout,
    stderr: incomplete ? ['표준 출력이 잘려 전체 결과를 비교할 수 없습니다.', result.stderr].filter(Boolean).join('\n')
      : result.stderr || result.compileOutput || '',
    executionTimeMs: result.executionTimeMs,
  };
}

export function countResults(results: TestCaseRunResult[]) {
  const counts = { pass: 0, fail: 0, error: 0, skipped: 0 };
  for (const result of results) counts[result.status]++;
  return counts;
}

/** code를 넘기면 편집 중인 파일 대신 그 코드 하나만 실행한다. */
export type RunCode = (input: string, code?: string) => Promise<ExecutionResult>;
export type Grade = (
  run: RunCode,
  isCurrent: () => boolean,
) => Promise<void>;

export async function gradeCases(
  cases: TestCase[],
  run: (input: string) => Promise<ExecutionResult>,
  isCurrent: () => boolean,
  publish: (results: TestCaseRunResult[]) => void,
  /** 남은 사례를 실행할 필요가 없을 때 멈춘다. 실행하지 않은 수는 안내에 남는다. */
  stop?: (result: ExecutionResult) => boolean,
) {
  const results: TestCaseRunResult[] = [];
  for (const tc of cases) {
    if (!isCurrent()) return;
    const result = await run(tc.input);
    if (!isCurrent()) return;
    if (result.terminatedReason === 'user') return '채점을 중단했습니다.';
    results.push(gradeOutput(tc, result));
    publish([...results]);
    if (result.terminatedReason === 'compile_error' || stop?.(result)) break;
  }
  const { pass, fail, error, skipped } = countResults(results);
  const remaining = cases.length - results.length;
  return `채점 결과 · 통과 ${pass}건 · 실패 ${fail}건 · 오류 ${error}건 · 비교 생략 ${skipped}건`
    + (remaining ? ` · 미실행 ${remaining}건` : '');
}
