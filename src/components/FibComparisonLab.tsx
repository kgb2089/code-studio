import { FibUpdateQuiz } from './FibUpdateQuiz';
import { FibSpaceView } from './FibSpaceView';
import { fibSpaceCode, observeFibSpace, type FibSpace } from '../learning/fibSpace';
import { TabulationView } from './TabulationView';
import { observeTabulation, tabulationCode, type Tabulation } from '../learning/fibTabulation';
import { useState } from 'react';
import { fibComparisonCode, observeFibComparison, type FibComparison } from '../learning/fibComparison';
import type { PracticeRunner } from '../learning/prediction';
import type { StudyLanguage as Language } from '../types/ide';
import { usePracticeCheck } from './usePracticeCheck';

const option = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-3 font-semibold aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15 disabled:opacity-40';
const primary = 'min-h-11 w-full rounded-lg bg-sky-400 px-3 font-bold text-slate-950 disabled:opacity-50';

const modes = {
  predict: {
    title: '다음 갱신 예측', language: '갱신 예측',
    intro: '세 줄을 차례로 실행하면 값이 어떻게 바뀔까요? 임시 합과 갱신 후 두 변수의 값을 예측해 보세요.',
  },
  memo: {
    title: '메모이제이션 비교', label: '피보나치 실행 비교', language: '비교', codeTitle: '비교 코드 보기',
    intro: '한 번 구한 값을 표에 저장하고 다시 쓰는 방법을 메모이제이션이라고 합니다. 같은 입력에서 함수 호출이 얼마나 줄어드는지 확인해 보세요.',
    run: '두 방식 실행', running: '두 방식 실행 중…', retry: '빈 표로 다시 실행',
    code: fibComparisonCode, observe: observeFibComparison,
  },
  table: {
    title: '상향식 DP 비교', label: '상향식 표 비교', language: '표 비교', codeTitle: '표 채우기 코드 보기',
    intro: '상향식 동적 계획법(DP)은 작은 문제부터 차례로 풉니다. 반복문과 재귀가 어느 칸을 먼저 채우는지 비교해 보세요.',
    run: '표 채우기 실행', running: '표 채우는 중…', retry: '표 다시 채우기',
    code: tabulationCode, observe: observeTabulation,
  },
  space: {
    title: '저장 공간 최적화', label: '피보나치 저장 공간 비교', language: '공간 비교', codeTitle: '공간 비교 코드 보기',
    intro: '마지막 값만 필요하다면 앞의 모든 항을 저장해야 할까요? 전체 표를 채우는 방법과 직전 두 항만 남기는 방법을 비교해 보세요.',
    run: '공간 비교 실행', running: '공간 비교 중…', retry: '공간 비교 다시 실행',
    code: fibSpaceCode, observe: observeFibSpace,
  },
};

interface Props {
  mode: keyof typeof modes;
  n: number;
  lang: Language;
  runPractice: PracticeRunner;
  busy: boolean;
}

export function FibComparisonLab({n, lang, setLang, pause, runPractice, busy, mode}: Props & {
  setLang: (lang: Language) => void;
  pause: () => void;
}) {
  const config = modes[mode];
  return <details className="border-b border-emerald-500/40 bg-emerald-500/5 text-xs text-[var(--text-primary)]"
    onToggle={e => { if (e.currentTarget.open) pause(); }}>
    <summary className="cursor-pointer p-3 font-bold">{config.title} · fib({n})</summary>
    <div className="space-y-2.5 px-3 pb-3">
      <p className="m-0 break-keep leading-relaxed">
        {config.intro}
      </p>
      <div className="flex flex-wrap gap-2">
        {(['python','c'] as const).map(l => <button key={l} type="button" className={option}
          aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'python' ? 'Python' : 'C17'} {config.language}</button>)}
      </div>
      {mode === 'predict'
        ? <FibUpdateQuiz key={lang + n} n={n} lang={lang} busy={busy} runPractice={runPractice} />
        : <ComparisonRun mode={mode} key={lang + n} n={n} lang={lang} busy={busy} runPractice={runPractice} />}
    </div>
  </details>;
}

function ComparisonRun({n, lang, runPractice, busy, mode}: Props & { mode: Exclude<keyof typeof modes, 'predict'> }) {
  const config = modes[mode];
  const code = config.code(n, lang);
  const { actual, running, error, heading, check } = usePracticeCheck<FibComparison | Tabulation | FibSpace>(
    runPractice, busy, lang, code, trace => config.observe(n, lang, trace));
  return <section aria-label={config.label} className="space-y-2.5">
    <h4 ref={heading} tabIndex={-1} className="m-0 text-sm font-bold">
      fib({n}) · {lang === 'python' ? 'Python' : 'C17'} {actual ? '실제 실행 결과' : '실행 비교'}
    </h4>
    <details className="rounded-lg bg-[var(--bg-root)]">
      <summary className="cursor-pointer p-2.5 font-semibold">{config.codeTitle}</summary>
      <pre className="m-0 max-h-64 overflow-auto pb-2 text-[11px] leading-5">
        {code.trimEnd().split('\n').map((line,i) => <span key={i} className="block min-w-max px-2">
          <span className="inline-block w-6 select-none text-[var(--text-secondary)]">{i+1}</span>{line}
        </span>)}
      </pre>
    </details>
    {actual && ('pairs' in actual ? <FibSpaceView data={actual} /> :
      'writes' in actual ? <TabulationView data={actual} /> : <Results data={actual} />)}
    <button className={primary} type="button" disabled={busy || running} onClick={() => void check()}>
      {running ? config.running : actual ? config.retry : config.run}
    </button>
    {error && <p role="alert" className="m-0 leading-relaxed">{error}</p>}
    <p className="m-0 leading-relaxed text-[var(--text-secondary)]">
      빈 표로 내장 예제를 실행합니다. 편집 파일과 이전 출력은 유지됩니다.
    </p>
  </section>;
}

function Results({data}: {data: FibComparison}) {
  const { basic, memo, returns } = data;
  const [index,setIndex] = useState(0);
  const row = returns[index];
  const saved = basic.calls - memo.calls;
  return <>
    <div role="status" className="space-y-2">
      <strong className="block rounded-lg bg-emerald-500/15 p-2.5 leading-relaxed">
        두 결과 모두 {basic.result} · {saved ? '호출 ' + saved + '회 감소' : '호출 수가 같습니다.'}
      </strong>
      <table aria-label="기본 재귀와 메모이제이션 비교" className="w-full text-center leading-7 tabular-nums">
        <thead><tr><th className="text-left">항목</th><th>기본 재귀</th><th>메모이제이션</th></tr></thead>
        <tbody>
          {([['최종값', basic.result, memo.result], ['전체 호출', basic.calls, memo.calls],
            ['저장값 재사용', 0, memo.hits], ['직접 계산', basic.calls, memo.calls - memo.hits]] as const)
            .map(([label,a,b]) => <tr key={label} className="border-t border-[var(--border-strong)]">
              <th scope="row" className="text-left font-medium">{label}</th><td>{a}</td><td className="font-bold">{b}</td>
            </tr>)}
        </tbody>
      </table>
      <p className="m-0 break-keep leading-relaxed">
        {saved > 0
          ? '저장값을 바로 돌려줘도 호출 1회로 셉니다. 그 아래의 재귀 호출은 건너뜁니다.'
          : memo.hits
            ? '재사용한 fib(1)은 자식 호출이 없습니다. 값을 다시 구하지 않아도 전체 호출 수는 같습니다.'
            : '같은 인자가 두 번 나오지 않아 저장값을 다시 쓸 일이 없습니다.'}
        {' '}0과 1을 처음 구하는 경우도 직접 계산에 포함합니다.
      </p>
    </div>
    <div className="space-y-2 rounded-lg bg-[var(--bg-root)] p-2.5">
      <strong>메모 표 따라가기</strong>
      <div aria-live="polite" className="space-y-2">
        <div className="leading-relaxed">
          <div>복귀 {index+1} / {returns.length} · 호출 #{row.number} · {row.line}행</div>
          <div className="font-semibold">fib_memo({row.argument}) → {row.result}
            {' · '}{row.reusedFrom ? '#' + row.reusedFrom + '의 저장값 재사용' : '처음 저장'}</div>
        </div>
        <div className="grid learning-memo gap-0.5 text-center tabular-nums">
          {row.slots.map((value,i) => <div key={i} role="group" aria-label={'memo[' + i + '] ' + (value < 0 ? '빈 칸' : value)}
            className={'rounded border py-1 ' + (i===row.argument
              ? 'border-sky-500 bg-sky-500/20 font-bold' : 'border-[var(--border-strong)]')}>
            <div className="text-[10px] text-[var(--text-secondary)]">[{i}]</div>
            <div className="mt-1">{value < 0 ? '·' : value}</div>
          </div>)}
        </div>
      </div>
      <div className="text-[var(--text-secondary)]">· 표시는 아직 비어 있는 칸입니다. 0은 저장된 값입니다.</div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={option+' flex-1'} disabled={index===0}
          onClick={() => setIndex(index-1)}>이전 복귀</button>
        <button type="button" className={option+' flex-1'} disabled={index===returns.length-1}
          onClick={() => setIndex(index+1)}>다음 복귀</button>
      </div>
      {memo.hits > 0 && <div className="flex flex-wrap items-center gap-1.5">
        <span>재사용으로 이동</span>
        {returns.map((r,i) => r.reusedFrom && <button key={r.number} type="button"
          className={option} onClick={() => setIndex(i)} aria-pressed={index===i}>#{r.number} · n={r.argument}</button>)}
      </div>}
    </div>
  </>;
}
