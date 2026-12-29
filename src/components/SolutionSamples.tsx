import { lazy, Suspense } from 'react';
import { BookOpen, EyeOff, FlaskConical } from 'lucide-react';
import { DiagnosticGuide } from './DiagnosticGuide';
import { ProblemHints, type HintState } from './ProblemHints';
import { AnswerCompare } from './AnswerCompare';
import type { AnswerComparison } from '../grading/useAnswerCompare';
import { explanationLevel } from '../learning/problemHints';
import type { SampleGrading } from '../grading/useSampleGrading';
import type { Language, TestCaseRunResult } from '../types/ide';
import { languageLabel, otherLanguages } from '../learning/problemSolve';
import type { FixActions } from './FixGuide';

const FixGuide = lazy(() => import('./FixGuide').then(module => ({ default: module.FixGuide }), () => ({ default: () => <p role="alert" className="m-0 text-xs">고치기 안내를 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 채점은 할 수 있습니다.</p> })));

export interface SolutionActions {
  grading: SampleGrading;
  onGrade(): void;
  onGradeAll(): void;
  onShowProblem(): void;
  onOtherLanguage(language: Language): void;
  onUseInput(input: string): void;
  hints: HintState;
  comparison: AnswerComparison;
  stdin: string;
  onCompare(input: string): void;
  onSearch(): void;
  onSaveCase(input: string, expected: string): void;
  /** 치르는 중인 모의시험의 문제. 제출할 때까지 숨겨진 테스트와 힌트를 닫아 둔다. */
  exam?: boolean;
  /** 틀린 풀이를 고치는 파일일 때만 있다. */
  fix?: FixActions;
}

const boxed = 'selectable-text m-0 min-h-[30px] overflow-x-auto rounded-md p-1.5 font-mono text-xs bg-[var(--bg-root)]/70 border border-[var(--border-subtle)] text-[var(--text-primary)]';
const plain = 'rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] px-2.5 py-1 text-xs font-semibold disabled:opacity-50';

function Verdict({ result }: { result?: TestCaseRunResult }) {
  if (!result) return null;
  return <span className={'ml-2 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold ' + (result.status === 'pass'
    ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400')}>
    {result.status === 'pass' ? `통과 · ${result.executionTimeMs}ms` : result.status === 'error' ? '실행 오류' : '출력이 다름'}
  </span>;
}

/** 풀이 파일을 편집할 때만 나온다. 예시는 문제에서 읽으며 내 테스트 케이스에 섞지 않는다. */
export function SolutionSamples({ grading, onGrade, onGradeAll, onShowProblem, onOtherLanguage, onUseInput, hints, comparison, stdin, onCompare, onSearch, onSaveCase, exam, fix, busy, running }: SolutionActions & {
  busy: boolean;
  running: boolean;
}) {
  const { solution, cases, hidden, results, edited, progress, missed } = grading;
  if (!solution) return null;
  const { problem, language } = solution;
  const byId = new Map(results.map(r => [r.testCaseId, r]));
  const passes = (ids: { id: string }[]) => ids.filter(({ id }) => byId.get(id)?.status === 'pass').length;
  const samplesPassed = passes(cases) === cases.length;
  const hiddenPassed = passes(hidden);
  const hiddenRun = hidden.filter(test => byId.has(test.id)).length;
  const mending = !exam && fix;
  return <section data-help="case-problem" aria-label={problem.id + ' 예시 채점'} className="space-y-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 min-w-0 text-xs font-bold text-[var(--text-primary)]">
        {problem.id} · {problem.title} · {languageLabel(language)}{mending && ' · 고치기'}
      </h3>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className={plain + ' flex items-center gap-1'} onClick={onShowProblem}>
          <BookOpen className="h-3.5 w-3.5" aria-hidden />문제 보기
        </button>
        {!exam && otherLanguages(language).map(other => <button key={other} type="button" className={plain} disabled={busy} onClick={() => onOtherLanguage(other)}>
          {languageLabel(other)} {mending ? '고치기' : '풀이 열기'}
        </button>)}
        <button type="button" disabled={busy} onClick={onGrade}
          className="flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden />{running && !comparison.progress ? '채점 중...' : '예시 채점'}
        </button>
      </div>
    </div>
    <p role="status" className="m-0 text-[11px] text-[var(--text-secondary)]">
      {running && progress ? `채점 중 · ${progress.total}개 가운데 ${progress.done}개 완료`
        : edited ? '채점한 뒤 코드가 바뀌었습니다. 다시 채점하세요.'
        : samplesPassed && exam ? '예시를 모두 통과했습니다. 예시에 없는 입력도 생각해 본 뒤 다음 문제로 넘어가세요.'
        : samplesPassed && !hidden.length ? '예시를 모두 통과했습니다. 이 문제에는 숨겨진 테스트가 없습니다.'
        : samplesPassed && hiddenPassed === hidden.length && mending ? '예시와 숨겨진 테스트를 모두 통과했습니다. 다른 언어의 틀린 풀이도 고쳐 보세요.'
        : samplesPassed && hiddenPassed === hidden.length ? '예시와 숨겨진 테스트를 모두 통과했습니다. 다른 언어로도 풀어 보세요.'
        : samplesPassed && hiddenRun ? '예시를 모두 통과했습니다. 숨겨진 테스트에서 놓친 조건을 확인하세요.'
        : samplesPassed ? '예시를 모두 통과했습니다. 숨겨진 테스트까지 채점해 보세요.'
        : '문제에 실린 예시로 채점합니다. 내 테스트 케이스는 바뀌지 않습니다.'}
    </p>
    {mending && <Suspense fallback={null}><FixGuide key={problem.id + language} problem={problem} language={language} passed={samplesPassed && hidden.length > 0 && hiddenPassed === hidden.length} busy={busy} comparison={comparison} stdin={stdin}
      onCompare={onCompare} onSearch={onSearch} onSaveCase={onSaveCase} onUseInput={onUseInput} {...mending} /></Suspense>}
    {cases.map(tc => {
      const result = byId.get(tc.id);
      return <div key={tc.id} role="group" aria-label={tc.name} className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--text-primary)]">{tc.name}
            <Verdict result={result} />
          </span>
          <button type="button" className={plain} aria-label={tc.name + ' 입력을 표준 입력에 넣기'}
            onClick={() => onUseInput(tc.input)}>표준 입력에 넣기</button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div><div className="mb-0.5 text-[10px] text-[var(--text-muted)]">입력</div><pre className={boxed}>{tc.input}</pre></div>
          <div><div className="mb-0.5 text-[10px] text-[var(--text-muted)]">기대 출력</div><pre className={boxed}>{tc.expectedOutput}</pre></div>
        </div>
        {result && result.status !== 'pass' && <div className="space-y-1">
          <div className="text-[10px] font-semibold text-[var(--text-secondary)]">실제 출력</div>
          <pre className={boxed}>{result.actualOutput || '(출력 없음)'}</pre>
          {result.status === 'error' && <DiagnosticGuide guide={result.help} />}
          {result.stderr && <pre className="m-0 whitespace-pre-wrap font-mono text-[11px] text-rose-300">{result.stderr}</pre>}
        </div>}
      </div>;
    })}
    {exam ? <p className="m-0 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-secondary)]">모의시험을 치르는 중입니다. 숨겨진 테스트 {hidden.length}개, 힌트와 해설은 제출한 뒤에 열립니다.</p> : <>
    {hidden.length > 0 && <div role="group" aria-label="숨겨진 테스트" className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
          <EyeOff className="h-3.5 w-3.5" aria-hidden />숨겨진 테스트 {hiddenRun ? `${hiddenPassed}/${hidden.length} 통과` : `${hidden.length}개`}
        </span>
        <button type="button" className={plain} disabled={busy} onClick={onGradeAll}>숨겨진 테스트까지 채점</button>
      </div>
      {hiddenRun === 0 ? <p className="m-0 text-[11px] text-[var(--text-secondary)]">
        {problem.own ? '문제를 만들 때 적은 입력으로 확인합니다.' : '예시에 없는 경계 입력과 가장 큰 입력으로 확인합니다.'} 채점하면 어떤 조건인지 나오고 입력과 기대 출력은 보여 주지 않습니다.
      </p> : <>
        <ul className="m-0 list-none space-y-1.5 p-0">
          {hidden.map(test => {
            const result = byId.get(test.id);
            return <li key={test.id} className="text-xs text-[var(--text-primary)]">
              {test.label}{result ? <Verdict result={result} /> : <span className="ml-2 text-[11px] text-[var(--text-secondary)]">실행하지 않음</span>}
              {result?.status === 'error' && <div className="mt-1 space-y-1">
                <DiagnosticGuide guide={result.help} />
                {result.stderr && <details className="text-[11px] text-[var(--text-secondary)]">
                  <summary className="min-h-11 cursor-pointer py-3">오류 원문 보기 · 입력 일부가 보일 수 있습니다</summary>
                  <pre className="selectable-text m-0 whitespace-pre-wrap font-mono text-rose-300">{result.stderr}</pre>
                </details>}
              </div>}
            </li>;
          })}
        </ul>
        {hiddenPassed < hidden.length && <p className="m-0 text-[11px] text-[var(--text-secondary)]">
          통과하지 못한 조건과 비슷한 작은 입력을 직접 만들어 내 테스트 케이스에서 확인해 보세요.
        </p>}
      </>}
    </div>}
    {!mending && <div className="border-t border-[var(--border-subtle)] pt-2">
      <ProblemHints problem={problem} language={language} hints={hints} failed={missed}
        solved={samplesPassed && hiddenPassed === hidden.length} />
    </div>}
    {!mending && !problem.own && hints.level(problem.id) >= explanationLevel && <AnswerCompare key={problem.id} problem={problem} comparison={comparison} stdin={stdin}
      busy={busy} onCompare={onCompare} onSearch={onSearch} onSave={onSaveCase} onUseInput={onUseInput} />}</>}
  </section>;
}
