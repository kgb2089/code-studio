import { useCallback, useState } from 'react';
import type { DiagnosticHelp, ExecutionResult, FileNode } from '../types/ide';
import { explainExecution } from '../diagnostics/explain';
import { modelAnswer } from '../learning/modelAnswers';
import { smallInput } from '../learning/problemInputs';
import type { problemOfFile } from '../learning/problemSolve';
import { firstDifference, type Difference } from './compare';
import type { Grade } from './grading';

/** 한 번에 비교하는 작은 입력의 수 */
export const searchSize = 30;

export interface Comparison {
  fileId: string;
  content: string;
  kind: 'same' | 'different' | 'error' | 'none' | 'model-error';
  input: string;
  /** 예시 풀이의 출력. 내 테스트 케이스의 기대 출력으로 쓴다. */
  expected: string;
  difference?: Difference;
  help?: DiagnosticHelp;
  stderr?: string;
  /** 달라지는 입력을 찾으며 비교한 수 */
  searched?: number;
}

// 비교에 쓴 입력과 결과는 화면에만 둔다. 저장은 사용자가 내 테스트 케이스에 추가할 때만 일어난다.
export function useAnswerCompare(activeFile: FileNode | null, solution: ReturnType<typeof problemOfFile>) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [last, setLast] = useState<Comparison>();
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [round, setRound] = useState({ fileId: '', content: '', next: 1 });
  const id = solution?.problem.id ?? '';
  const input = inputs[id] ?? solution?.problem.samples[0].input ?? '';
  const setInput = useCallback((value: string) => setInputs(old => ({ ...old, [id]: value })), [id]);

  const runBoth = useCallback(async (value: string, ...[run, isCurrent]: Parameters<Grade>): Promise<Comparison | undefined> => {
    if (!activeFile || !solution) return;
    const base = { fileId: activeFile.id, content: activeFile.content, input: value };
    const failed = (result: ExecutionResult) => ({
      help: explainExecution(result), stderr: result.stderr || result.compileOutput || '',
    });
    const mine = await run(value);
    if (!isCurrent() || mine.terminatedReason === 'user') return;
    // 컴파일이 안 되면 예시 풀이를 실행해도 견줄 결과가 없다.
    if (mine.terminatedReason === 'compile_error') return { ...base, kind: 'error', expected: '', ...failed(mine) };
    const model = await run(value, modelAnswer(solution.problem, solution.language));
    if (!isCurrent() || model.terminatedReason === 'user') return;
    if (!model.ok) return { ...base, kind: 'model-error', expected: '', ...failed(model) };
    const expected = model.stdout.trimEnd();
    if (!mine.ok || mine.stdoutTruncated) return { ...base, kind: 'error', expected, ...failed(mine) };
    const difference = firstDifference(mine.stdout, expected);
    return { ...base, kind: difference ? 'different' : 'same', expected, difference };
  }, [activeFile, solution]);

  const compare = useCallback((value: string): Grade => async (run, isCurrent) => {
    setLast(undefined);
    setProgress({ done: 0, total: 1 });
    try {
      const result = await runBoth(value, run, isCurrent);
      if (result) setLast(result);
    } finally {
      setProgress(undefined);
    }
  }, [runBoth]);

  const search = useCallback<Grade>(async (run, isCurrent) => {
    if (!activeFile || !solution) return;
    const { id: fileId, content } = activeFile;
    // 같은 코드로 못 찾았을 때만 다음 묶음으로 넘어간다. 코드를 고치면 처음부터 같은 입력으로 다시 본다.
    const start = round.fileId === fileId && round.content === content ? round.next : 1;
    setLast(undefined);
    setProgress({ done: 0, total: searchSize });
    const seen = new Set<string>();
    try {
      for (let i = 0; i < searchSize; i++) {
        const value = smallInput(solution.problem, start + i);
        if (!seen.has(value)) {
          seen.add(value);
          const result = await runBoth(value, run, isCurrent);
          if (!result) return;
          if (result.kind !== 'same') {
            setInputs(old => ({ ...old, [solution.problem.id]: value }));
            setLast({ ...result, searched: i + 1 });
            return;
          }
        }
        setProgress({ done: i + 1, total: searchSize });
      }
      setRound({ fileId, content, next: start + searchSize });
      setLast({ fileId, content, kind: 'none', input: '', expected: '', searched: start + searchSize - 1 });
    } finally {
      setProgress(undefined);
    }
  }, [activeFile, solution, round, runBoth]);

  const clear = useCallback(() => setLast(undefined), []);
  const result = last?.fileId === activeFile?.id ? last : undefined;
  return { input, setInput, compare, search, progress, result, edited: !!result && result.content !== activeFile?.content, clear };
}

export type AnswerComparison = ReturnType<typeof useAnswerCompare>;
