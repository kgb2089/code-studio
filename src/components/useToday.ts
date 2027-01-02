import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { localDay } from '../learning/daily';
import { addMore, collectMisses, listItems, retire, setSize, settle, todayOf, type Sources, type TodayBook } from '../learning/today';

/** 문제에 답한 화면이 결과를 알린다. 복습할 날은 받는 쪽이 정한다. */
export type Answered = (key: string, right: boolean) => void;
const quiet: Answered = () => {};
export const AnsweredContext = createContext<Answered>(quiet);
export const useAnswered = () => useContext(AnsweredContext);

interface Options extends Sources { book?: TodayBook; setBook: Dispatch<SetStateAction<TodayBook | undefined>>; /** 답 하나마다 부른다. 주간 보고서가 날마다 푼 횟수를 적는다. */ log?(key: string, right: boolean, at: number): void; /** 치르는 중인 시험의 문제는 복습에 내지 않는다. 문제의 번호는 갈래가 달라도 겹치지 않는다. */ locked(id: string): boolean }
export function useToday({ book, setBook, log, locked, grammar, sql, theory, notebook, exams, own }: Options) {
  const [day, setDay] = useState(() => localDay());
  useEffect(() => {
    // 앱을 켜 둔 채 날이 바뀌어도 새 몫을 낸다.
    const check = () => setDay(localDay()), timer = window.setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  const items = useMemo(() => {
    const sources = { grammar, sql, theory, notebook, exams, own };
    return listItems(book, sources, collectMisses(sources)).filter(item => !locked(item.id));
  }, [book, grammar, sql, theory, notebook, exams, own, locked]);
  const today = useMemo(() => todayOf(book, items, day), [book, items, day]);
  const now = useRef(items), write = useRef(log); now.current = items; write.current = log;
  const answered = useCallback<Answered>((key, right) => { const list = now.current, at = Date.now(); setBook(old => settle(old, list, key, right, at)); write.current?.(key, right, at); }, [setBook]);
  const more = useCallback(() => { const list = now.current; setBook(old => addMore(old, list, localDay())); }, [setBook]);
  const drop = useCallback((key: string) => { const list = now.current, at = Date.now(); setBook(old => retire(old, list, key, at)); }, [setBook]);
  const resize = useCallback((size: number) => setBook(old => setSize(old, size)), [setBook]);
  return { book, items, today, answered, more, drop, resize };
}
export type TodayState = ReturnType<typeof useToday>;
