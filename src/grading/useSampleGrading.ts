import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FileNode, TestCaseRunResult } from '../types/ide';
import type { CodingProblem } from '../learning/problemBank';
import { hiddenTests } from '../learning/hiddenCases';
import { loadTopic, topicOfProblem } from '../learning/topicProblems';
import { problemOfFile, sampleCases } from '../learning/problemSolve';
import { gradeCases, type Grade } from './grading';

interface Graded {
  fileId: string;
  name: string;
  content: string;
  /** 내 문제를 고치면 앞의 판정은 다른 테스트로 받은 것이다. */
  problem: CodingProblem;
  results: TestCaseRunResult[];
}

// 예시와 숨겨진 테스트는 문제 자료에서 바로 읽고 판정은 화면에만 둔다. 저장하는 테스트 케이스와 백업에 섞지 않는다.
const none: readonly CodingProblem[] = [];
export function useSampleGrading(activeFile: FileNode | null, showToast: (message: string) => void, ownProblems = none,
  /** 숨겨진 테스트까지 끝까지 채점했을 때만 부른다. 컴파일하지 못했거나 멈춘 것은 틀린 것으로 보지 않는다. */
  onGraded?: (id: string, right: boolean, name: string) => void) {
  const name = activeFile?.type === 'file' ? activeFile.name : '';
  // 주제별 문제의 풀이 파일을 열면 그 주제의 문제를 불러온 뒤 연결한다.
  const [arrived, setArrived] = useState('');
  const solution = useMemo(() => problemOfFile(name, ownProblems), [name, arrived, ownProblems]);
  useEffect(() => {
    const topicId = solution ? undefined : topicOfProblem(name);
    if (!topicId) return;
    let current = true;
    loadTopic(topicId).then(() => { if (current) setArrived(name); }, () => {});
    return () => { current = false; };
  }, [name, solution]);
  const cases = useMemo(() => solution ? sampleCases(solution.problem) : [], [solution]);
  const hidden = useMemo(() => solution ? hiddenTests(solution.problem) : [], [solution]);
  const [graded, setGraded] = useState<Graded>();
  const [progress, setProgress] = useState<{ done: number; total: number }>();

  const start = useCallback(async (all: boolean, ...[run, isCurrent]: Parameters<Grade>) => {
    if (!activeFile || !solution) return;
    const { id: fileId, content } = activeFile;
    const secret = new Set(all ? hidden.map(test => test.id) : []);
    const list = all ? [...cases, ...hidden.map(test => test.make())] : cases;
    // 예시만 다시 채점하면 같은 코드로 받은 숨겨진 테스트 판정은 남긴다.
    setGraded(old => ({
      fileId, name, content, problem: solution.problem,
      results: !all && old?.fileId === fileId && old.name === name && old.content === content && old.problem === solution.problem
        ? old.results.filter(r => !cases.some(tc => tc.id === r.testCaseId)) : [],
    }));
    setProgress({ done: 0, total: list.length });
    let latest: TestCaseRunResult[] = [], built = true;
    try {
      const message = await gradeCases(list, async input => { const result = await run(input); if (result.terminatedReason === 'compile_error') built = false; return result; }, isCurrent, results => {
        setProgress({ done: results.length, total: list.length });
        latest = results;
        const last = results[results.length - 1];
        // 숨겨진 입력과 긴 출력은 판정만 남긴다.
        const shown = secret.has(last.testCaseId) ? { ...last, actualOutput: '' } : last;
        setGraded(old => old && old.fileId === fileId && old.content === content
          ? { ...old, results: [...old.results, shown] } : old);
      }, result => all && result.terminatedReason === 'timeout');
      if (message && isCurrent()) showToast(`${solution.problem.id} · ${message}`);
      const right = latest.length === list.length && latest.every(result => result.status === 'pass');
      if (message && isCurrent() && built && latest.length && (all || !hidden.length) && !message.startsWith('채점을 중단')) onGraded?.(solution.problem.id, right, name);
    } finally {
      setProgress(undefined);
    }
  }, [activeFile, solution, cases, hidden, name, showToast, onGraded]);

  const grade = useCallback<Grade>((run, isCurrent) => start(false, run, isCurrent), [start]);
  const gradeAll = useCallback<Grade>((run, isCurrent) => start(true, run, isCurrent), [start]);
  const clear = useCallback(() => setGraded(undefined), []);
  // 다른 파일의 판정이나 수정하기 전 코드의 판정을 현재 코드의 결과로 보여 주지 않는다.
  const own = graded?.fileId === activeFile?.id && graded?.name === name && graded?.problem === solution?.problem && graded?.results.length ? graded : undefined;
  // 도움말을 읽으며 코드를 고치는 동안에도 다음 채점 전까지 놓친 조건을 남긴다.
  const missed = useMemo(() => (own?.results ?? []).filter(r => r.status !== 'pass' && hidden.some(test => test.id === r.testCaseId))
    .map(r => r.testCaseId), [own, hidden]);
  const edited = !!own && own.content !== activeFile?.content;
  return {
    solution, cases, hidden, progress, results: own && !edited ? own.results : [], edited, missed,
    grade: solution ? grade : null, gradeAll: solution ? gradeAll : null, clear,
  };
}

export type SampleGrading = ReturnType<typeof useSampleGrading>;
