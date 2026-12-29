import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RunSnippets } from '../learning/exam/grade';
import { gradeReading, readingQuestions } from '../learning/reading/draw';
import { answerReading, dropReading, handReading, isEmpty, markReading, pauseReading, paused, resumeReading, startReading, timeLeft, type ReadingBook, type ReadingItem } from '../learning/reading/records';

interface Options {
  book: ReadingBook | undefined;
  setBook(change: (old: ReadingBook | undefined) => ReadingBook | undefined): void;
  ready: boolean;
  run: RunSnippets;
  showToast(message: string): void;
  /** 답을 적은 문제의 결과. 비워 둔 문제는 틀렸는지 알 수 없어 알리지 않는다. */
  graded(id: string, right: boolean): void;
}
const warnings = [5, 1];

/** 코드 읽기 시험. 문제와 답이 창 안에 다 있으므로 파일을 만들지 않는다. */
export function useReading(options: Options) {
  const { book, ready } = options, sheet = book?.current, now = useRef(options); now.current = options;
  const [open, setOpen] = useState(false), [grading, setGrading] = useState(false), [trouble, setTrouble] = useState('');
  const working = useRef(false), left = useRef(Infinity);

  const grade = useCallback(async () => {
    const exam = now.current.book?.current;
    if (working.current || !exam?.handed) return;
    working.current = true; setTrouble(''); setGrading(true);
    const write = (item: ReadingItem) => {
      if (now.current.book?.current?.no !== exam.no) return false;
      now.current.setBook(old => markReading(old, exam.no, item));
      if (!isEmpty(item.answers)) now.current.graded(item.id, item.right);
      return true;
    };
    try {
      const questions = (await readingQuestions(exam.questions)).filter(question => !exam.graded.some(item => item.id === question.id)), later: typeof questions = [];
      // 바로 알 수 있는 것부터 적는다. 실행이 필요한 빈칸은 한 번 미룬다.
      for (const question of questions) {
        const item = await gradeReading(question, exam.answers[question.id], async () => undefined);
        if (item) { if (!write(item)) return; } else later.push(question);
      }
      for (const question of later) {
        const item = await gradeReading(question, exam.answers[question.id], now.current.run);
        if (!item) { setTrouble('채점을 멈췄습니다. 다른 실행이 끝난 뒤 이어서 채점하세요. 답은 그대로 있습니다.'); return; }
        if (!write(item)) return;
      }
    } catch { setTrouble('채점하지 못했습니다. 실행 엔진과 인터넷 연결을 확인한 뒤 이어서 채점하세요. 답은 그대로 있습니다.'); }
    finally { working.current = false; setGrading(false); }
  }, []);

  const [waiting, setWaiting] = useState<number>();
  const hand = useCallback((timeUp = false) => {
    const exam = now.current.book?.current;
    if (!exam || exam.handed) return;
    now.current.setBook(old => handReading(old, exam.no));
    if (timeUp) now.current.showToast('시험 시간이 끝났습니다. 지금까지 적은 답으로 채점합니다.');
    setOpen(true); setWaiting(exam.no);
  }, []);
  useEffect(() => {
    if (waiting === undefined || sheet?.no !== waiting || !sheet.handed) return;
    setWaiting(undefined); void grade();
  }, [waiting, sheet, grade]);
  const no = sheet?.no, endsAt = sheet?.endsAt, running = !!sheet && !sheet.handed && !paused(sheet);
  useEffect(() => {
    if (!ready || !running) return;
    const rest = () => { const exam = now.current.book?.current; return exam && exam.no === no && !exam.handed ? timeLeft(exam) : undefined; };
    left.current = rest() ?? Infinity;
    const check = () => {
      const after = rest(), before = left.current;
      if (after === undefined) return;
      left.current = after;
      if (!after) { hand(true); return; }
      const minute = warnings.find(value => before > value * 60000 && after <= value * 60000);
      if (minute) now.current.showToast(`시험이 ${minute}분 남았습니다.`);
    };
    check(); const timer = window.setInterval(check, 1000);
    return () => window.clearInterval(timer);
  }, [ready, running, no, endsAt, hand]);

  const actions = useMemo(() => {
    const on = (change: (book: ReadingBook | undefined, no: number) => ReadingBook | undefined) => () => { const no = now.current.book?.current?.no; if (no) now.current.setBook(old => change(old, no)); };
    return {
      show: () => setOpen(true), close: () => setOpen(false),
      start: (questions: string[], minutes: number) => { setTrouble(''); now.current.setBook(old => old?.current ? old : startReading(old, questions, minutes)); },
      answer: (id: string, answers: string[]) => { const no = now.current.book?.current?.no; if (no) now.current.setBook(old => answerReading(old, no, id, answers)); },
      pause: on(pauseReading), resume: on(resumeReading), drop: on(dropReading),
    };
  }, []);
  /** 시험에 나온 문제는 채점이 끝날 때까지 문법 화면에서 답을 볼 수 없다. */
  const locked = useCallback((id: string) => !!sheet?.questions.includes(id), [sheet?.questions]);
  return { book, sheet, open, grading, trouble, locked, hand, grade, ...actions };
}
export type Reading = ReturnType<typeof useReading>;
