import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import type { TestCase, TestCaseRunResult } from '../types/ide';
import { gradeCases, type Grade } from './grading';

// 사례는 작업 세션에 저장하고, 그 실행 결과는 현재 화면에서만 유지한다.
export function useGrading(
  cases: TestCase[],
  setCases: Dispatch<SetStateAction<TestCase[]>>,
  showToast: (message: string) => void,
) {
  const [testResults, setResults] = useState<TestCaseRunResult[]>([]);
  const clearResults = useCallback(() => setResults([]), []);
  const grade = useCallback<Grade>(async (run, isCurrent) => {
    clearResults();
    const message = await gradeCases(cases, run, isCurrent, setResults);
    if (message && isCurrent()) showToast(message);
  }, [cases, clearResults, showToast]);

  function addCase() {
    const next = cases.length + 1;
    const item = { id: `tc_${Date.now()}_${next}`, name: `테스트 #${next}`, input: '', expectedOutput: '' };
    setCases(prev => [...prev, item]);
  }

  /** 비교에서 찾은 입력을 목록 끝에 더한다. 같은 입력이 있으면 그대로 두고 false를 돌려준다. */
  function saveCase(name: string, input: string, expectedOutput: string) {
    if (cases.some(tc => tc.input.trim() === input.trim() && !tc.skipOutputCheck)) return false;
    setCases(prev => [...prev, { id: `tc_${Date.now()}_${prev.length + 1}`, name, input, expectedOutput }]);
    return true;
  }

  function updateCase(id: string, patch: Partial<TestCase>) {
    setResults(prev => prev.filter(r => r.testCaseId !== id));
    setCases(prev => prev.map(tc => tc.id === id ? { ...tc, ...patch } : tc));
  }

  function deleteCase(id: string) {
    setCases(prev => prev.filter(tc => tc.id !== id));
    setResults(prev => prev.filter(r => r.testCaseId !== id));
  }

  const loadPractice = useCallback((input: string, expectedOutput: string) => {
    setCases([{ id: `tc_practice_${Date.now()}`, name: '연습 예제 #1', input, expectedOutput }]);
    clearResults();
  }, [setCases, clearResults]);

  return {
    testResults, grade: cases.length ? grade : null, clearResults,
    addCase, saveCase, updateCase, deleteCase, loadPractice,
  };
}
