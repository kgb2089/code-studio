import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FileNode, Language } from '../types/ide';
import { examProblems } from '../learning/exam/draw';
import { gradeExamProblem, type RunSnippets } from '../learning/exam/grade';
import { dropExam, examFileName, gradeItem, handIn, isPaused, pauseExam, remaining, resumeExam, solved, startExam, type ExamBook } from '../learning/exam/records';
import { findNamed } from '../learning/problemSolve';
import type { CodingProblem } from '../learning/problemBank';

interface Options {
  book: ExamBook | undefined;
  /** 직접 만들거나 받은 문제 */
  own?: readonly CodingProblem[];
  setBook(change: (old: ExamBook | undefined) => ExamBook | undefined): void;
  ready: boolean;
  files: readonly FileNode[];
  activeProjectId: string;
  run: RunSnippets;
  stopRun(): void;
  openFile(problem: CodingProblem, name: string, language: Language): Promise<boolean>;
  showToast(message: string): void;
  /** 한 문제의 채점이 끝날 때마다 */
  graded?(id: string, right: boolean): void;
}
const warnings = [10, 5, 1], none: readonly CodingProblem[] = [];

export function useExam(options: Options) {
  const { book, ready } = options, sheet = book?.current;
  const now = useRef(options); now.current = options;
  /** 열려 있는 창. 문제 번호가 있으면 그 문제를 먼저 보여 준다. */
  const [view, setView] = useState<{ problem?: string }>();
  const [grading, setGrading] = useState<{ done: number; total: number }>();
  const [trouble, setTrouble] = useState('');
  const working = useRef(false), left = useRef(Infinity);

  const fileOf = useCallback((id: string) => {
    const { book: current, files, activeProjectId } = now.current, exam = current?.current;
    return exam && findNamed(files, activeProjectId, examFileName(id, exam.no, exam.language));
  }, []);

  const grade = useCallback(async () => {
    const exam = now.current.book?.current;
    if (working.current || !exam?.handed) return;
    working.current = true;
    setTrouble('');
    setGrading({ done: exam.graded.length, total: exam.problems.length });
    try {
      const problems = await examProblems(exam.problems, now.current.own);
      let done = exam.graded.length;
      for (const problem of problems) {
        if (exam.graded.some(item => item.id === problem.id)) continue;
        const item = await gradeExamProblem(problem, exam.handed.codes[problem.id], exam.language, now.current.run);
        if (now.current.book?.current?.no !== exam.no) return;
        if (!item) { setTrouble('채점을 멈췄습니다. 채점한 문제까지는 저장했습니다. 다른 실행이 끝난 뒤 이어서 채점하세요.'); return; }
        now.current.setBook(old => gradeItem(old, exam.no, item));
        now.current.graded?.(item.id, solved(item));
        setGrading({ done: ++done, total: exam.problems.length });
      }
    } catch {
      setTrouble('채점하지 못했습니다. 실행 엔진과 인터넷 연결을 확인한 뒤 이어서 채점하세요. 제출한 코드는 그대로 있습니다.');
    } finally {
      working.current = false;
      setGrading(undefined);
    }
  }, []);

  /** 지금까지 쓴 코드를 거두고 바로 채점한다. */
  const hand = useCallback((timeUp = false) => {
    const exam = now.current.book?.current;
    if (!exam || exam.handed) return;
    const codes = Object.fromEntries(exam.problems.map(id => [id, fileOf(id)?.content ?? '']));
    now.current.stopRun();
    now.current.setBook(old => handIn(old, exam.no, codes));
    if (timeUp) now.current.showToast('시험 시간이 끝났습니다. 지금까지 쓴 코드로 채점합니다.');
    setView({});
    setWaiting(exam.no);
  }, [fileOf]);
  const [waiting, setWaiting] = useState<number>();
  useEffect(() => {
    if (waiting === undefined || sheet?.no !== waiting || !sheet.handed) return;
    setWaiting(undefined);
    void grade();
  }, [waiting, sheet, grade]);

  useEffect(() => {
    if (!ready || !sheet || sheet.handed || isPaused(sheet)) return;
    left.current = remaining(sheet);
    const check = () => {
      const before = left.current, after = remaining(sheet);
      left.current = after;
      if (!after) { hand(true); return; }
      const minute = warnings.find(value => before > value * 60000 && after <= value * 60000);
      if (minute) now.current.showToast(`시험이 ${minute}분 남았습니다.`);
    };
    check();
    const timer = window.setInterval(check, 1000);
    return () => window.clearInterval(timer);
  }, [ready, sheet, hand]);

  const actions = useMemo(() => ({
    show: (problem?: string) => setView({ problem }),
    close: () => setView(undefined),
    start: (problems: string[], minutes: number, language: Language) => { setTrouble(''); now.current.setBook(old => old?.current ? old : startExam(old, problems, minutes, language)); },
    pause: () => { const no = now.current.book?.current?.no; if (no) now.current.setBook(old => pauseExam(old, no)); },
    resume: () => { const no = now.current.book?.current?.no; if (no) now.current.setBook(old => resumeExam(old, no)); },
    drop: () => { const no = now.current.book?.current?.no; if (no) now.current.setBook(old => dropExam(old, no)); },
    open: async (problem: CodingProblem) => {
      const exam = now.current.book?.current;
      if (!exam || exam.handed || isPaused(exam) || problem.gone) return false;
      const opened = await now.current.openFile(problem, examFileName(problem.id, exam.no, exam.language), exam.language);
      if (opened) setView(undefined);
      return opened;
    },
  }), []);
  /** 채점이 끝날 때까지 그 시험의 문제에서는 힌트와 숨겨진 테스트를 열지 않는다. */
  const locked = useCallback((id: string) => !!sheet?.problems.includes(id), [sheet]);
  return { own: options.own ?? none, book, sheet, view, grading, trouble, locked, fileOf, hand, grade, ...actions };
}
export type Exam = ReturnType<typeof useExam>;
