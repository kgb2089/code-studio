import type { ExecutionResult } from '../../types/ide';
import type { TraceResult } from '../../types/trace';
import { breakLimitNote, mergeChecks, readConditions } from '../breakpoints';
import { annotateStepDiffs } from '../traceDiffs';
import { runJavaScript, type RunOptions } from './runner';
import { createTracer } from './tracer';

export interface TraceOptions extends RunOptions { maxSteps?: number; breakpoints?: number[]; conditions?: Record<number, string> }

/** 코드를 실행하면서 단계마다 변수와 호출을 남긴다. 시간은 부르는 쪽에서 잰다. */
export async function traceJavaScript({ maxSteps = 400, breakpoints, conditions, ...options }: TraceOptions): Promise<Omit<TraceResult, 'executionTimeMs'> & Pick<ExecutionResult, 'diagnostics'>> {
  const stopping = !!breakpoints?.length, { tests, problems } = readConditions(stopping ? conditions : undefined, 'javascript');
  const tracer = createTracer(options.filename, { maxSteps, ...(stopping ? { breakpoints, tests, skip: new Set(problems.keys()) } : {}) });
  const { error, ...outcome } = await runJavaScript({ ...options, ...tracer.options });
  const { steps, truncated, breakable, checks } = tracer.finish(outcome.stdout, error), warnings: string[] = [];
  if (truncated) warnings.push(stopping ? breakLimitNote(maxSteps) : `최대 추적 단계(${maxSteps}단계)에 도달하여 이후 단계는 생략되었습니다.`);
  if (outcome.truncatedOutput) warnings.push('출력 크기 제한을 초과하여 뒷부분이 잘렸습니다.');
  return {
    language: 'javascript', ...outcome, isRealExecution: true, steps: annotateStepDiffs(steps, 'javascript'), truncated, maxSteps, warnings,
    ...(stopping ? { breakpoints: { lines: breakpoints, breakable, stopped: truncated, ...(conditions ? { conditions, checks: mergeChecks(checks, problems) } : {}) } } : {}),
    ...(outcome.ok ? {} : { errorMessage: outcome.stderr || `종료 코드 ${outcome.exitCode}` }),
  };
}
