import { useNotebook } from './useNotebook';
import { relations } from '../learning/review';
import { usePracticeCheck } from './usePracticeCheck';
import { useId, useState } from 'react';
import { comparePrediction, observePrediction, predictionLesson, type PracticeRunner } from '../learning/prediction';
import type { memoryExamples } from '../learning/memory';
import type { StudyLanguage as Language } from '../types/ide';

const primary = 'min-h-10 px-3 rounded-lg bg-sky-400 font-bold text-slate-950 disabled:opacity-50';
const secondary = 'min-h-10 px-2 rounded-lg border border-[var(--border-strong)] aria-pressed:bg-sky-500/15 aria-pressed:border-sky-500';

function Choices({label, options, value, select}: {
  label: string; options: string[]; value?: string; select: (option: string) => void;
}) {
  const name = useId();
  return <fieldset className="min-w-0 space-y-1">
    <legend className="font-semibold">{label}</legend>
    <div className="flex gap-1.5">
      {options.map(option => <label key={option} className="flex-1 cursor-pointer">
        <input type="radio" className="peer sr-only" name={name} value={option}
          checked={value === option} onChange={() => select(option)} />
        <span className="flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-strong)] font-medium peer-checked:bg-sky-500/20 peer-checked:border-sky-500 peer-checked:ring-1 peer-checked:ring-sky-500 peer-checked:font-bold peer-focus-visible:outline-2 peer-focus-visible:outline-sky-500">
          {option}
        </span>
      </label>)}
    </div>
  </fieldset>;
}


export function PredictionLab({example, lang, runPractice, busy, retry}: {
  retry?: { index: number; variant: boolean };
  example: typeof memoryExamples[number]; lang: Language; runPractice: PracticeRunner; busy: boolean;
}) {
  const record = useNotebook();
  const [variant, setVariant] = useState(retry?.variant ?? false);
  const [index, setIndex] = useState(retry?.index ?? 0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const lesson = predictionLesson(lang, example, variant);
  const question = lesson.questions[index];
  const {labels, relation, line, stage} = question;
  const fields = [...labels, relation];
  const compare = (result: NonNullable<ReturnType<typeof observePrediction>>) =>
    comparePrediction(result, labels.map(k => Number(answers[k])), answers[relation] === relations[0]);
  const { actual, running, error, heading, clear, check } = usePracticeCheck(
    runPractice, busy, lang, lesson.code, trace => observePrediction(lesson, question, trace), result => {
      const checked = compare(result);
      record({ kind: 'memory', example: example.id, lang, variant, index },
        fields.map(k => answers[k]), [...checked.matches, checked.relation]);
    });
  const ready = fields.every(label => answers[label] !== undefined);
  const last = index === lesson.questions.length - 1;
  const lines = lesson.code.split('\n');
  const comparison = actual && compare(actual);
  const names = stage === 'return' ? ['box', 'saved'] : ['a', 'b'];

  function reset(next: number) {
    setIndex(next);
    setAnswers({});
    clear();
  }

  return <section aria-label="예측 연습" className="flex min-w-0 flex-col gap-2.5">
    {!retry && example.id === 'share' && <div className="flex gap-1.5">
      {['기본', '응용'].map((label, i) => <button key={label} type="button" className={secondary}
        aria-pressed={variant === !!i} disabled={running}
        onClick={() => { if (variant !== !!i) { setVariant(!!i); reset(0); } }}>{label}</button>)}
    </div>}
    <h4 tabIndex={-1} ref={heading} className="m-0 text-sm font-bold">
      {index+1} / {lesson.questions.length} · {line}행 실행 직후{actual ? ' 비교' : '를 예측하세요'}
    </h4>
    <pre className="m-0 overflow-auto rounded-lg bg-[var(--bg-root)] py-1.5 text-[11px] leading-5" aria-label="예측할 코드">
      {lines.slice(0,line).map((source,i) => <span key={i}
        className={'block min-w-max px-2 ' + (i+1 === line ? 'bg-sky-500/20 font-bold' : '')}>
        <span className="inline-block w-6 select-none text-[var(--text-secondary)]">{i+1}</span>{source}
      </span>)}
    </pre>
    {actual && comparison ? <>
      <div role="status" className="flex flex-col gap-2">
        <strong>{comparison.correct ? '모두 맞았습니다.' : '예측과 다른 항목을 확인하세요.'}</strong>
        <table className="w-full text-left text-xs leading-6 break-words">
          <thead><tr><th>항목</th><th>내 예측</th><th>실제</th><th>결과</th></tr></thead>
          <tbody>{fields.map((label,i) => {
            const match = label === relation ? comparison.relation : comparison.matches[i];
            return <tr key={label} className="border-t border-[var(--border-subtle)]">
              <th scope="row">{label === relation ? '참조' : label}</th><td>{answers[label]}</td>
              <td>{label === relation ? relations[actual.same ? 0 : 1] : actual.values[i]}</td>
              <td className={match ? 'font-semibold' : 'font-bold underline'}>{match ? '일치' : '다름'}</td>
            </tr>;
          })}</tbody>
        </table>
        <div className="rounded-lg bg-[var(--bg-root)] p-2 leading-relaxed">
          <div>{lang === 'python' ? '객체 ID' : '할당 번호'} · {actual.line}행 실행 {lang === 'python' ? '전' : '후'}</div>
          {actual.targets.map((target,i) => <div key={names[i]} className="font-mono break-all">
            {names[i]}{stage === 'return' && !i ? ' (반환 전)' : ''} → {target.id} · {target.value}
          </div>)}
        </div>
        <p className="m-0 leading-relaxed">{question.reason}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={primary} type="button" onClick={() => reset(retry ? index : last ? 0 : index+1)}>
          {retry ? '다시 풀기' : last ? '처음부터 다시' : '다음 문제'}
        </button>
        {!retry && !last && <button className={secondary} type="button" onClick={() => reset(index)}>다시 풀기</button>}
      </div>
    </> : <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (ready) void check(); }}>
      <fieldset disabled={running} className="min-w-0 space-y-2">
        {fields.map(label => <Choices key={label} label={label} value={answers[label]}
          options={label === relation ? relations : lesson.choices.map(String)}
          select={value => setAnswers(old => ({...old, [label]:value}))} />)}
      </fieldset>
      <button className={primary + ' w-full'} type="submit" disabled={!ready || running || busy}>
        {running ? '실행 기록 확인 중…' : '실행해서 비교'}
      </button>
      {error && <div role="alert" className="leading-relaxed">{error}</div>}
      <p className="m-0 leading-relaxed text-[var(--text-secondary)]">값과 참조를 모두 고르세요. 실습 예제만 실행하며 편집 중인 파일은 그대로 둡니다.</p>
    </form>}
  </section>;
}
