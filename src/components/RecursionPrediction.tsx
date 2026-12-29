import { useNotebook } from './useNotebook';
import { useState, type ReactNode } from 'react';
import type { PracticeRunner } from '../learning/prediction';
import { observeFactorial, observeFib, fibEntries, type FibCall, type FactorialCall } from '../learning/recursionPrediction';
import type { TraceResult } from '../types/trace';
import type { StudyLanguage as Language } from '../types/ide';
import { usePracticeCheck } from './usePracticeCheck';

interface Props {
  retryTarget?: number;
  fib: boolean;
  n: number;
  lang: Language;
  code: string;
  busy: boolean;
  runPractice: PracticeRunner;
}

const primary = 'min-h-11 w-full rounded-lg bg-sky-400 px-3 font-bold text-slate-950 disabled:opacity-50';

export function RecursionPrediction(props: Props) {
  const { n, lang, fib } = props;
  if (fib) return <FibPrediction {...props} />;
  const rows = Array.from({ length: Math.max(1,n) }, (_,i) => ({ number:i+1 }));
  return <CallQuiz<FactorialCall> {...props} rows={rows}
    labels={['진입 인자 n','반환값']} valid={s => /^\d{1,4}$/.test(s)}
    observe={trace => observeFactorial(lang, n, trace)} values={call => [call.argument,call.result]}
    hint="#1부터 호출 순서대로 인자 n을 적고, 같은 호출이 돌려줄 값을 오른쪽에 적어 보세요. 각 칸에 숫자 1~4자리를 입력하세요."
    explain={actual => (
        <ol className="m-0 list-none p-0">
          {actual.slice().reverse().map(({number, argument, result, entryLine, returnLine}) =>
            <li className="mt-2" key={number}>
              <div className="font-semibold">#{number} factorial({argument}) · {entryLine}행 진입 → {returnLine}행 반환</div>
              {number === actual.length
                ? <>기저 조건 충족 · {argument} ≤ 1이므로 {result} 반환</>
                : <div>#{number+1}의 반환값을 받아 {argument} × {actual[number].result} = {result}</div>}
            </li>)}
        </ol>
    )} />;
}

function FibPrediction(props: Props) {
  const { n, lang } = props;
  const entries = fibEntries(n);
  const count = entries.length;
  const [target, setTarget] = useState(props.retryTarget ?? (n >= 4 ? 2 : n === 3 ? 1 : -1));
  const rows = entries.filter(e => target < 0 || e.argument === target);
  const selected = new Set(rows.map(row => row.number));
  return <>
    <label className="flex flex-wrap items-center gap-2 font-semibold">
      예측할 호출
      <select disabled={props.retryTarget !== undefined} value={target} onChange={e => setTarget(Number(e.target.value))}
        className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] px-2">
        <option value={-1}>전체 호출 · {count}개</option>
        {[...new Set(entries.map(e => e.argument))].map(k =>
          <option key={k} value={k}>fib({k}) · {entries.filter(e => e.argument === k).length}개</option>)}
      </select>
    </label>
    <CallQuiz<FibCall> key={target} target={target} {...props} rows={rows}
      labels={['부모 번호','복귀 순번']}
      valid={(s,col) => /^\d{1,2}$/.test(s) && Number(s) >= (col === 0 ? 0 : 1) && Number(s) <= count}
      observe={trace => observeFib(lang, n, trace)} values={call => [call.parent,call.rank]}
      hint={<>
        <p className="m-0 break-keep"><strong>부모 번호</strong>는 이 함수를 직접 부른 호출의 번호입니다. 부모가 없으면 0을 쓰세요.</p>
        <p className="mb-0 mt-1 break-keep"><strong>복귀 순번</strong>은 전체 {count}개 호출 중 몇 번째로 값을 돌려주는지 1부터 세어 적으세요.</p>
        <details className="mt-2">
          <summary className="cursor-pointer py-2 font-semibold">진입 순서 보기 · {count}개</summary>
          <div className="flex flex-wrap gap-1">
            {entries.map(e => <span key={e.number} className={'rounded px-2 py-1 ' +
              (selected.has(e.number) ? 'bg-sky-500/20 font-bold' : 'bg-[var(--bg-root)]')}>
              #{e.number} fib({e.argument})
            </span>)}
          </div>
        </details>
      </>}
      explain={calls => <FibReturns calls={calls} selected={selected} />} />
  </>;
}

function FibReturns({calls,selected}: {calls: FibCall[]; selected: Set<number>}) {
  const entries = new Map(calls.map(c => [c.number, c.argument]));
  return <>
    <div className="mt-2 flex flex-wrap gap-1" aria-label="복귀 순서대로 나열한 호출 번호">
      {calls.map(c => <span key={c.number} className={'rounded px-1.5 py-1 ' +
        (selected.has(c.number) ? 'bg-sky-500/20 font-bold underline' : 'bg-[var(--bg-surface)]')}>
        #{c.number}
      </span>)}
    </div>
    <ol className="m-0 list-none p-0">
      {calls.filter(c => selected.has(c.number)).map(c =>
        <li key={c.number} className="mt-2 border-t border-[var(--border-strong)] pt-2">
          <strong>{c.rank}번째 · #{c.number} fib({c.argument})</strong>
          <div>{c.parent
            ? <>부모 #{c.parent} fib({entries.get(c.parent)})의 {c.branch === 'left' ? '첫 번째 호출(left)' : '두 번째 호출(right)'}입니다.</>
            : '처음 시작한 호출이라 부모가 없습니다.'}</div>
          <div>반환값 {c.result} → {c.parent ? '#' + c.parent : '최종 결과'}</div>
        </li>)}
    </ol>
  </>;
}

interface QuizProps<T> extends Props {
  target?: number;
  rows: { number: number; argument?: number }[];
  labels: [string,string];
  valid: (answer:string, column:number) => boolean;
  observe: (trace:TraceResult) => T[] | undefined;
  values: (call:T) => [number,number];
  hint: ReactNode;
  explain: (calls:T[]) => ReactNode;
}

function CallQuiz<T extends {number:number}>({ n, lang, code, busy, runPractice, fib,
  rows, labels, valid, observe, values, hint, explain, target = -1 }: QuizProps<T>) {
  const record = useNotebook();
  const empty = () => rows.map(() => ['', '']);
  const [answers, setAnswers] = useState(empty);
  const { actual, running, error, heading, clear, check } = usePracticeCheck(
    runPractice, busy, lang, code, observe, calls => {
      const pairs = new Map(calls.map(call => [call.number, values(call)]));
      record(fib ? {kind:'fib', lang, n, target} : {kind:'factorial', lang, n}, answers.flat(),
        rows.flatMap((row,i) => answers[i].map((a,j) => Number(a) === pairs.get(row.number)?.[j])));
    });
  const ready = answers.every(row => row.every(valid));
  const invalid = answers.some(row => row.some((s,col) => s !== '' && !valid(s,col)));
  const byNumber = new Map(actual?.map(call => [call.number, values(call)]));
  const matches = rows.reduce((sum, row, i) =>
    sum + answers[i].filter((s,j) => Number(s) === byNumber.get(row.number)?.[j]).length, 0);
  const total = answers.length * 2;

  return <section className="space-y-2.5" aria-label={fib ? '피보나치 예측' : '팩토리얼 예측'}>
    <h4 tabIndex={-1} ref={heading} className="m-0 text-sm font-bold">
      {fib ? 'fib' : 'factorial'}({n}) · {lang === 'python' ? 'Python' : 'C17'} {actual ? '실행 결과' : '호출 예측'}
    </h4>
    <details className="rounded-lg bg-[var(--bg-root)]">
      <summary className="cursor-pointer p-2.5 font-semibold">실행할 코드 보기</summary>
      <pre className="m-0 overflow-x-auto pb-2 text-[11px] leading-5">
        {code.trimEnd().split('\n').map((line,i) => <span key={i} className="block min-w-max px-2">
          <span className="inline-block w-6 select-none text-[var(--text-secondary)]">{i+1}</span>{line}
        </span>)}
      </pre>
    </details>
    {actual ? <div role="status" className="space-y-1">
      <strong>{matches === total ? '모두 맞았습니다.' : '예측과 다른 칸을 확인하세요.'} {matches} / {total}</strong>
      <div>내 예측 → 실제 값</div>
    </div> : <div className="leading-relaxed">{hint}</div>}
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (ready && !actual) void check(); }}>
      <table className="w-full table-fixed text-center tabular-nums">
        <thead><tr><th className={fib ? 'w-16' : 'w-10'}>호출</th>{labels.map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{answers.map((row,i) => <tr key={i} className="border-b border-[var(--border-subtle)]">
          <th scope="row">#{rows[i].number}{fib && <div className="font-normal">fib({rows[i].argument})</div>}</th>
          {labels.map((label, key) => {
            const answer = row[key];
            const observed = byNumber.get(rows[i].number)?.[key];
            const match = Number(answer) === observed;
            return <td key={key} className="p-1">
              {observed === undefined ? <input type="text" inputMode="numeric" autoComplete="off" required
                aria-label={'호출 #' + rows[i].number + ' ' + label} aria-invalid={!!answer && !valid(answer,key)}
                disabled={running} value={answer} onChange={e => {
                  const value = e.target.value;
                  setAnswers(old => {
                    const next = old.slice();
                    next[i] = old[i].slice();
                    next[i][key] = value;
                    return next;
                  });
                }}
                className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] text-center text-base focus-visible:outline-2 focus-visible:outline-sky-500 aria-invalid:border-rose-400" />
                : <div className={'rounded-md p-1 leading-5 ' + (match ? 'bg-emerald-500/10' : 'bg-amber-500/15')}>
                  <div>{answer} → <strong>{observed}</strong></div>
                  <div className={match ? '' : 'font-bold underline'}>{match ? '일치' : '다름'}</div>
                </div>}
            </td>;
          })}
        </tr>)}</tbody>
      </table>
      {!actual && <>
        {invalid && <div role="alert" className="leading-relaxed">
          {fib ? '부모 번호는 0부터 전체 호출 수까지, 복귀 순번은 1부터 전체 호출 수까지 숫자로 입력하세요.'
            : '각 칸에 숫자 1~4자리를 입력하세요.'}
        </div>}
        <button type="submit" className={primary} disabled={!ready || running || busy}>
          {running ? '실행 기록 확인 중…' : '실행해서 비교'}
        </button>
        {error && <div role="alert">{error}</div>}
        <p className="m-0 leading-relaxed text-[var(--text-secondary)]">
          내장 예제만 실행합니다. 편집 중인 파일은 그대로 두며 틀린 답은 오답 노트에 남습니다.
        </p>
      </>}
    </form>
    {actual && <>
      <div className="rounded-lg bg-[var(--bg-root)] p-2.5 leading-relaxed">
        <strong>실제 복귀 순서</strong>
        {explain(actual)}
      </div>
      <button type="button" className={primary} onClick={() => { setAnswers(empty()); clear(); }}>다시 풀기</button>
    </>}
  </section>;
}
