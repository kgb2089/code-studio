import { expect, it, vi } from 'vitest';
import { countResults, gradeCases } from '../src/grading/grading';
import type { ExecutionResult, TestCase, TestCaseRunResult } from '../src/types/ide';

const cases: TestCase[] = ['첫째', '둘째', '셋째', '넷째'].map((id, index) => ({
  id, name: id, input: id, expectedOutput: '14', skipOutputCheck: index === 2,
}));
const success: ExecutionResult = {
  language: 'python', ok: true, stdout: '14\n', stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 2,
};

it('시간 초과 후 다음 사례를 실행하고 중간 결과와 최종 합계를 따로 보존한다', async () => {
  const run = vi.fn(async (_input: string) => success)
    .mockResolvedValueOnce({ ...success, ok: false, terminatedReason: 'timeout' })
    .mockResolvedValueOnce({ ...success, stdout: '다른 값' });
  const steps: TestCaseRunResult[][] = [];
  const message = await gradeCases(cases, run, () => true, rows => steps.push(rows));
  expect(run.mock.calls.map(([input]) => input)).toEqual(cases.map(tc => tc.input));
  expect(steps.map(step => step.length)).toEqual([1, 2, 3, 4]);
  expect(countResults(steps[3])).toEqual({ pass: 1, fail: 1, skipped: 1, error: 1 });
  expect(message).toBe('채점 결과 · 통과 1건 · 실패 1건 · 오류 1건 · 비교 생략 1건');
});

it('두 번째 사례 응답이 취소 뒤 도착하면 첫 번째 결과만 유지한다', async () => {
  let current = true;
  const publish = vi.fn();
  const run = vi.fn(async (input: string) => {
    if (input === '둘째') current = false;
    return success;
  });
  expect(await gradeCases(cases, run, () => current, publish)).toBeUndefined();
  expect(run).toHaveBeenCalledTimes(2);
  expect(publish).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ testCaseId: '첫째' })]);
});

it('비교 생략 사례에서 컴파일에 실패하면 오류 원문과 남은 건수를 알린다', async () => {
  const run = vi.fn(async () => success)
    .mockResolvedValueOnce(success).mockResolvedValueOnce(success)
    .mockResolvedValueOnce({ ...success, ok: false, terminatedReason: 'compile_error', compileOutput: '컴파일 오류' });
  const publish = vi.fn();
  const message = await gradeCases(cases, run, () => true, publish);
  expect(run).toHaveBeenCalledTimes(3);
  expect(publish.mock.lastCall![0][2]).toMatchObject({ status: 'error', stderr: '컴파일 오류' });
  expect(message).toContain('오류 1건 · 비교 생략 0건 · 미실행 1건');
});
