import { useNotebook } from './useNotebook';
import { useState } from 'react';
import type { StudyLanguage as Language } from '../types/ide';
import type { PracticeRunner } from '../learning/prediction';
import { fibSpaceCode } from '../learning/fibSpace';
import { checkUpdate, updateQuestions, validAnswer, variables, type UpdateAnswers } from '../learning/fibUpdatePrediction';
import { usePracticeCheck } from './usePracticeCheck';

const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-2 font-semibold disabled:opacity-40';
const primary = 'min-h-11 w-full rounded-lg bg-sky-400 px-3 font-bold text-slate-950 disabled:opacity-50';
const panel = 'rounded-lg bg-[var(--bg-root)] p-2.5';
const empty = (): UpdateAnswers => ({ total: '', prev: '', curr: '' });

interface Props {
  retryIndex?: number;
  n: number;
  lang: Language;
  runPractice: PracticeRunner;
  busy: boolean;
}

export function FibUpdateQuiz({ n, lang, runPractice, busy, retryIndex }: Props) {
  const record = useNotebook();
  const questions = updateQuestions(n);
  const [index, setIndex] = useState(retryIndex ?? 0);
  const [drafts, setDrafts] = useState(() => questions.map(empty));
  const answers = drafts[index];
  const question = questions[index];
  const code = fibSpaceCode(n, lang);
  const { actual, running, error, heading, check, clear } = usePracticeCheck(
    runPractice, busy, lang, code, trace => checkUpdate(n, lang, question.i, answers, trace),
    result => record({kind:'update', lang, n, index}, result.rows.map(row => row.predicted), result.rows.map(row => row.correct)));

  if (!question) return <p className={panel+' m-0 break-keep leading-relaxed'}>
    fib({n})에서는 초깃값을 바로 반환합니다. 반환값은 {n}입니다. 반복이 없습니다. 입력란에 fib 2부터 fib 7까지 입력하고 적용하세요.
  </p>;

  const { i, prev, curr } = question;
  const ready = variables.every(key => validAnswer(answers[key]));
  const invalid = variables.some(key => answers[key] !== '' && !validAnswer(answers[key]));
  function edit(values: UpdateAnswers) {
    setDrafts(old => old.map((draft,k) => k === index ? values : draft));
  }
  function move(next: number) {
    clear();
    setIndex(next);
  }

  return <section aria-label="피보나치 갱신 예측" className="space-y-2.5 break-keep leading-relaxed tabular-nums">
    <h4 ref={heading} tabIndex={-1} className="m-0 text-sm font-bold">
      {lang === 'python' ? 'Python' : 'C17'} · fib({i}) {actual ? '실행 결과' : '계산하기'}
    </h4>
    <div className="flex items-center justify-between gap-1">
      <button type="button" className={button} disabled={retryIndex !== undefined || running || index===0} onClick={() => move(index-1)}>이전 문제</button>
      <strong>문제 {index+1} / {questions.length}</strong>
      <button type="button" className={button} disabled={retryIndex !== undefined || running || index===questions.length-1} onClick={() => move(index+1)}>다음 문제</button>
    </div>
    <div className={panel}>
      <div className="mb-2 flex flex-wrap justify-between gap-1">
        <strong>갱신 전 · i = {i}</strong>
        <span className="text-[var(--text-secondary)]">fib({i-2})와 fib({i-1})</span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center font-mono text-sm font-bold">
        <div className="rounded bg-sky-500/15 py-2">prev = {prev}</div>
        <div className="rounded bg-emerald-500/15 py-2">curr = {curr}</div>
      </div>
      <pre className="mb-0 mt-2 overflow-x-auto leading-5">{lang === 'python'
        ? 'total = prev + curr\nprev = curr\ncurr = total'
        : 'int total = prev + curr;\nprev = curr;\ncurr = total;'}</pre>
    </div>
    {actual ? <>
      <div role="status" className="space-y-2">
        <strong className="block rounded-lg bg-sky-500/10 p-2">
          {actual.score === 3 ? '모두 맞았어요!' : '대입 순서를 확인해 보세요.'} · {actual.score} / 3 정답
        </strong>
        <table className="w-full text-center leading-7" aria-label="예측과 실제 갱신 값">
          <thead><tr><th>변수</th><th>내 예측</th><th>실제 값</th><th>판정</th></tr></thead>
          <tbody>{actual.rows.map(row => <tr key={row.key} className="border-t border-[var(--border-strong)]">
            <th scope="row">{row.key}</th><td>{row.predicted}</td><td className="font-bold">{row.actual}</td>
            <td className={row.correct ? 'bg-emerald-500/10' : 'bg-amber-500/15 font-bold'}>{row.correct ? '정답' : '오답'}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className={panel}>
        <strong>실제 대입 순서 · {actual.sum.line}~{actual.line}행</strong>
        <ol className="my-1 list-decimal space-y-1 pl-5">
          <li>두 값을 더합니다. total = {actual.sum.left} + {actual.sum.right} = {actual.sum.total}</li>
          <li>기존 curr 값을 옮깁니다. prev = {actual.prev}</li>
          <li>보관한 합을 넣습니다. curr = {actual.curr}</li>
        </ol>
        <div className="mt-2 font-semibold">갱신 후 · prev = fib({i-1}) = {actual.prev} · curr = fib({i}) = {actual.curr}</div>
        <p className="mb-0 mt-1">{i === 2 ? '두 값이 모두 1이어도 서로 다른 항입니다.' :
          'prev를 먼저 바꾸면 덧셈에 필요한 원래 값을 잃습니다. 그래서 합을 먼저 구합니다.'}</p>
      </div>
      <button type="button" className={primary} onClick={() => { edit(empty()); clear(); }}>이 문제 다시 풀기</button>
    </> : <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (ready) void check(); }}>
      <div className="grid grid-cols-3 gap-2 text-center">
        {variables.map(key => <label key={key} className="min-w-0 font-semibold">
          {key === 'total' ? '임시 합' : '다음'} {key}
          <input type="text" inputMode="numeric" required autoComplete="off" disabled={running}
            aria-label={key === 'total' ? '임시 합 total' : '다음 '+key}
            aria-invalid={!!answers[key] && !validAnswer(answers[key])}
            value={answers[key]} onChange={e => edit({...answers, [key]:e.target.value})}
            className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] text-center text-base focus-visible:outline-2 focus-visible:outline-sky-500 aria-invalid:border-rose-400" />
        </label>)}
      </div>
      <div role={invalid ? 'alert' : undefined} className={invalid ? 'font-bold' : 'text-[var(--text-secondary)]'}>
        {invalid ? '숫자 1~2자리만 입력할 수 있습니다.' : '각 칸에 숫자 1~2자리를 입력하세요.'}
      </div>
      <button className={primary} type="submit" disabled={busy || running || !ready}>
        {running ? '갱신 확인 중…' : '실행해서 비교'}
      </button>
      {error && <div role="alert">{error}</div>}
    </form>}
    <details className="rounded-lg bg-[var(--bg-root)]">
      <summary className="cursor-pointer p-2.5 font-semibold">갱신 예측 전체 코드 보기</summary>
      <pre className="m-0 max-h-64 overflow-auto pb-2 text-[11px] leading-5">
        {code.trimEnd().split('\n').map((line,k) => <span key={k} className="block min-w-max px-2">
          <span className="inline-block w-6 select-none text-[var(--text-secondary)]">{k+1}</span>{line}
        </span>)}
      </pre>
    </details>
    {retryIndex === undefined && <p className="m-0 text-[var(--text-secondary)]">내장 예제만 실행합니다. 다른 문제로 이동해도 입력한 답은 남습니다. 언어나 적용한 수를 바꾸면 초기화됩니다.</p>}
  </section>;
}
