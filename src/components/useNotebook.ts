import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';
import { localDay, logPrediction, type DailyLog } from '../learning/daily';
import { gradeNote, problemId, type Notebook, type Problem } from '../learning/review';

import { useAnswered } from './useToday';

export type SetNotebook = Dispatch<SetStateAction<Notebook>>;
export type SetDailyLog = Dispatch<SetStateAction<DailyLog>>;
export const ReviewContext = createContext<{setNotebook?: SetNotebook; setDailyLog?: SetDailyLog}>({});

export function useNotebook() {
  const { setNotebook, setDailyLog } = useContext(ReviewContext), answered = useAnswered();
  return (problem: Problem, answers: string[], matches: boolean[]) => {
    const now = Date.now();
    const day = localDay(new Date(now));
    setDailyLog?.(old => logPrediction(old, day, problem.kind));
    setNotebook?.(old => gradeNote(old, problem, answers, matches, now));
    if (setNotebook) answered('note:' + problemId(problem), matches.every(Boolean));
  };
}
