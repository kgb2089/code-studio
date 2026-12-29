import { useLayoutEffect, useRef, useState } from 'react';
import type { PracticeRunner } from '../learning/prediction';
import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult } from '../types/trace';

// 내장 실습은 문제별로 결과만 보관하고 실패 시 작성한 답을 유지한다.
export function usePracticeCheck<T>(runPractice: PracticeRunner, busy: boolean,
  lang: Language, code: string, observe: (trace: TraceResult) => T | undefined,
  onChecked?: (result: T) => void) {
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [actual, setActual] = useState<T>();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  function clear() {
    setActual(undefined);
    setError('');
    heading.current?.focus();
  }

  async function check() {
    if (running || busy) return;
    setError('');
    setActual(undefined);
    setRunning(true);
    try {
      const trace = await runPractice(lang, code);
      if (!mounted.current) return;
      if (!trace || trace.terminatedReason === 'user') {
        setError('비교를 중단했습니다. 같은 실습을 다시 실행할 수 있습니다.');
      } else if (!trace.ok) {
        setError('실행하지 못했습니다. 설정에서 해당 언어의 엔진과 시간 제한을 확인하세요.');
      } else {
        const observed = observe(trace);
        if (observed !== undefined) {
          setActual(observed);
          onChecked?.(observed);
        }
        else setError('비교할 기록이 부족하거나 일치하지 않습니다. 추적 단계 수를 확인하고 다시 시도하세요.');
      }
    } catch {
      setError('실행 기록을 받지 못했습니다. 엔진을 확인하고 다시 시도하세요.');
    } finally {
      if (mounted.current) {
        setRunning(false);
        heading.current?.focus();
      }
    }
  }

  return { actual, running, error, heading, clear, check };
}
