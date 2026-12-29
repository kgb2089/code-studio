import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { sameOutput, type DeepLab } from '../learning/labs/types';
import type { OutputRunner } from '../learning/sortComparison';
import type { StudyLanguage as Language } from '../types/ide';
import { LabFigure } from './LabFigure';

const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-2.5 font-semibold disabled:opacity-45 aria-pressed:border-violet-500 aria-pressed:bg-violet-500/15';

interface Props {
  lab: DeepLab;
  lang: Language;
  setLang(lang: Language): void;
  busy: boolean;
  run?: OutputRunner;
  copy(code: string, lang: Language, name: string): void;
}

/** 실습에서 계산한 결과와 실제 프로그램의 출력을 한 줄씩 대조한다. */
function LabCode({ lab, code, expected, lang, setLang, mode, busy, run, copy }: Props & { code: string; expected: string[]; mode: string }) {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const label = lang === 'python' ? 'Python' : 'C17';
  async function check() {
    if (busy || running || !run) return;
    setRunning(true);
    setMessage(undefined);
    let next: typeof message;
    try {
      const result = await run(lang, code);
      next = !result || result.terminatedReason === 'user' ? { ok: false, text: '대조를 중단했습니다. 다시 시도하세요.' }
        : !result.ok ? { ok: false, text: '실행하지 못했습니다. 엔진과 시간 제한을 확인하세요.' }
          : sameOutput(result.stdout, expected) ? { ok: true, text: `${label} 실행 일치 · ${expected.length}줄` }
            : { ok: false, text: '실행 결과가 실습과 다릅니다.' };
    } catch {
      next = { ok: false, text: '실행 결과를 받지 못했습니다. 엔진을 확인한 뒤 다시 시도하세요.' };
    }
    if (!mounted.current) return;
    setMessage(next);
    setRunning(false);
  }
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-1.5">
      {(['python', 'c'] as const).map(value => <button key={value} type="button" className={button} aria-pressed={lang === value} disabled={running}
        onClick={() => setLang(value)}>{value === 'python' ? 'Python' : 'C17'} 코드</button>)}
      <button type="button" className="min-h-11 flex-1 whitespace-nowrap rounded-lg bg-violet-700 px-3 font-bold text-white hover:bg-violet-600 disabled:opacity-50"
        disabled={busy || running || !run} onClick={() => void check()}>{running ? '실행 중…' : '실제 코드로 확인'}</button>
    </div>
    {message && <p role={message.ok ? 'status' : 'alert'} className={`m-0 rounded-lg p-2 font-semibold ${message.ok ? 'bg-emerald-500/15' : 'bg-rose-500/15'}`}>{message.text}</p>}
    <details>
      <summary className="cursor-pointer py-2 font-semibold">{label} 코드와 출력 보기</summary>
      <pre className="selectable-text max-h-72 overflow-auto text-[11px]">{code}</pre>
      <p className="mb-1 mt-2 font-semibold">출력</p>
      <pre className="selectable-text max-h-40 overflow-auto text-[11px]">{expected.join('\n')}</pre>
      <button type="button" className={`${button} mt-2`} onClick={() => copy(code, lang, `${lab.id}-${mode}.${lang === 'python' ? 'py' : 'c'}`)}>코드를 편집기로 복사</button>
    </details>
  </div>;
}

export function DeepLabPanel(props: Props) {
  const { lab, lang } = props;
  const [raw, setRaw] = useState(lab.examples[0].value);
  const [applied, setApplied] = useState(raw);
  const [error, setError] = useState('');
  const [mode, setMode] = useState(lab.modes[0].id);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [predict, setPredict] = useState(false);
  /** 예측한 단계와 고른 보기 */
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const id = useId();
  const input = useMemo(() => lab.parse(applied), [lab, applied]);
  const { steps, output } = useMemo(() => lab.build(input, mode), [lab, input, mode]);
  const comparison = useMemo(() => lab.compare?.(input), [lab, input]);
  const code = useMemo(() => lab.code(input, mode, lang), [lab, input, mode, lang]);
  const at = Math.min(index, steps.length - 1);
  const step = steps[at];
  const ask = predict && at + 1 < steps.length ? step.ask : undefined;
  const answer = answers[at];
  const waiting = !!ask && answer === undefined;
  const solved = Object.entries(answers).filter(([k, choice]) => steps[Number(k)]?.ask?.answer === choice).length;

  const move = (next: number) => { setPlaying(false); setIndex(Math.max(0, Math.min(steps.length - 1, next))); };
  const restart = () => { setPlaying(false); setIndex(0); setAnswers({}); };
  const apply = (value: string) => {
    setRaw(value);
    const parsed = lab.parse(value);
    if (typeof parsed === 'string') { setPlaying(false); setError(parsed); return; }
    setError('');
    setApplied(value);
    restart();
  };
  useEffect(() => {
    if (!playing) return;
    // 예측할 차례에서는 답을 고를 때까지 기다린다.
    if (waiting || at >= steps.length - 1) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setIndex(at + 1), 900);
    return () => window.clearTimeout(timer);
  }, [playing, at, waiting, steps.length]);

  const current = lab.modes.find(value => value.id === mode)!;
  const control = (label: string, Icon: typeof Play, target: number, disabled: boolean) => <button type="button" aria-label={`실습 ${label}`} className={`${button} grid min-w-11 place-items-center`}
    disabled={disabled} onClick={() => move(target)}><Icon size={17} aria-hidden /></button>;
  return <section aria-label={lab.title} className="space-y-3 px-3 pb-3 leading-relaxed">
    {lab.intro.map(text => <p key={text} className="m-0">{text}</p>)}

    <form onSubmit={(event: FormEvent) => { event.preventDefault(); apply(raw); }} className="space-y-1.5">
      <label htmlFor={id} className="font-semibold">{lab.inputLabel}</label>
      <div className="flex gap-1.5">
        <input id={id} value={raw} onChange={event => { setRaw(event.target.value); setError(''); }} maxLength={400} aria-invalid={!!error} aria-describedby={id + '-hint'}
          autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done"
          className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] px-3 font-mono text-base aria-invalid:border-rose-400" />
        <button type="submit" className={button}>적용</button>
      </div>
      <p id={id + '-hint'} role={error ? 'alert' : undefined} className={`m-0 ${error ? 'text-rose-400' : 'text-[var(--text-secondary)]'}`}>{error ? `${error} 앞의 입력을 유지합니다.` : lab.inputHint}</p>
      <div className="flex flex-wrap gap-1.5">{lab.examples.map(example => <button key={example.label} type="button" className={button} aria-pressed={applied === example.value} onClick={() => apply(example.value)}>{example.label}</button>)}</div>
    </form>

    <div role="group" aria-label="방법" className="flex flex-wrap gap-1.5">{lab.modes.map(value => <button key={value.id} type="button" className={button} aria-pressed={mode === value.id}
      onClick={() => { setMode(value.id); restart(); }}>{value.label}</button>)}</div>
    <p className="m-0">{current.note}</p>

    <div className="space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5">
      <p aria-live={playing ? 'off' : 'polite'} className="m-0 min-h-10 font-semibold"><span className="text-[var(--text-secondary)]">{at + 1} / {steps.length}</span> {step.text}</p>
      <LabFigure view={step.view} />
      {ask && <div role="group" aria-label="다음 단계 예측" className="space-y-2 rounded-lg bg-violet-500/10 p-2">
        <p className="m-0 font-bold">{ask.question}</p>
        <div className="flex flex-wrap gap-1.5">{ask.options.map((option, i) => <button key={option} type="button" className={button} disabled={answer !== undefined} aria-pressed={answer === i}
          onClick={() => setAnswers(old => ({ ...old, [at]: i }))}>{option}</button>)}</div>
        {answer !== undefined && <p role="status" className="m-0 font-semibold">{answer === ask.answer ? '맞았습니다.' : `답은 ${ask.options[ask.answer]}입니다.`} 다음 단계에서 까닭을 확인하세요.</p>}
      </div>}
      <div className="flex flex-wrap items-center gap-1.5">
        {control('처음 단계', SkipBack, 0, at === 0)}
        {control('이전 단계', ChevronLeft, at - 1, at === 0)}
        <button type="button" className={`${button} flex items-center gap-1`} disabled={waiting || steps.length < 2} aria-label={playing ? '실습 일시정지' : '실습 재생'}
          onClick={() => { if (!playing && at === steps.length - 1) setIndex(0); setPlaying(!playing); }}>{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{playing ? '정지' : '재생'}</button>
        {control('다음 단계', ChevronRight, at + 1, waiting || at === steps.length - 1)}
        {control('마지막 단계', SkipForward, steps.length - 1, waiting || at === steps.length - 1)}
        <button type="button" className={button} aria-pressed={predict} onClick={() => { setPlaying(false); setPredict(!predict); setAnswers({}); }}>예측하며 보기</button>
        {predict && <span role="status">맞힌 예측 {solved} / {Object.keys(answers).length}</span>}
      </div>
      <input type="range" aria-label="실습 단계 이동" className="w-full" min={0} max={steps.length - 1} value={at} disabled={waiting} onChange={event => move(Number(event.target.value))} />
    </div>

    {comparison && <figure className="m-0"><figcaption className="mb-1 font-bold">{comparison.title}</figcaption>
      <div className="overflow-auto"><table className="w-full border-collapse text-center">
        <thead><tr><th scope="col" className="p-1.5 text-left">방법</th>{comparison.columns.map(name => <th key={name} scope="col" className="p-1.5">{name}</th>)}</tr></thead>
        <tbody>{comparison.rows.map(row => <tr key={row.mode} className={`border-t border-[var(--border-subtle)] ${row.mode === mode ? 'bg-violet-500/15 font-bold' : ''}`}>
          <th scope="row" className="p-1.5 text-left">{lab.modes.find(value => value.id === row.mode)!.label}</th>{row.values.map((value, i) => <td key={i} className="p-1.5 font-mono">{value}</td>)}</tr>)}</tbody>
      </table></div>
      <p className="m-0 mt-1 text-[var(--text-secondary)]">{comparison.note}</p>
    </figure>}

    <LabCode key={applied + mode + lang} {...props} code={code} expected={output} mode={mode} />
  </section>;
}
