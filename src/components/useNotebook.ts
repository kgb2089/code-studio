import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';
import { localDay, logPrediction, type DailyLog } from '../learning/daily';
import { gradeNote, type Notebook, type Problem } from '../learning/review';

export type SetNotebook = Dispatch<SetStateAction<Notebook>>;
export type SetDailyLog = Dispatch<SetStateAction<DailyLog>>;
export const ReviewContext = createContext<{setNotebook?: SetNotebook; setDailyLog?: SetDailyLog}>({});

export function useNotebook() {
  const { setNotebook, setDailyLog } = useContext(ReviewContext);
  return (problem: Problem, answers: string[], matches: boolean[]) => {
    const now = Date.now();
    const day = localDay(new Date(now));
    setDailyLog?.(old => logPrediction(old, day, problem.kind));
    setNotebook?.(old => gradeNote(old, problem, answers, matches, now));
  };
}
