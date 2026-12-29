import { CircleDot } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { conditionLimit, parseCondition, type BreakStop } from '../engines/breakCondition';
import type { Language } from '../types/ide';
import type { BreakpointRun, TraceStep } from '../types/trace';

export interface BreakpointActions {
  language: Language;
  /** 현재 파일의 중단점 */
  stops: readonly BreakStop[];
  /** 편집기에서 조건을 적으려고 고른 줄. 입력칸을 열면 onEdit으로 비운다. */
  edit?: { line: number };
  onEdit(): void;
  onRun(): void;
  onChange(stops: BreakStop[]): void;
}

const button = 'min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50';
const examples = { python: ['i == 5', 'total > 100', 'len(stack) > 3'], c: ['i == 5', 'a[j] > a[j + 1]', 'p == NULL'], javascript: ['i === 5', 'total > 100', 'stack.length > 3'] };

function ConditionForm({ stop, language, onSave, onClose }: {
  stop: BreakStop; language: Language; onSave(condition?: string): void; onClose(): void;
}) {
  const [text, setText] = useState(stop.condition ?? '');
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => { input.current?.focus(); }, []);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return onSave();
    const parsed = parseCondition(text, language);
    if (parsed.ok) onSave(text.trim());
    else { setMessage(parsed.message); input.current?.focus(); }
  };
  return <form onSubmit={submit} className="grid w-full grid-cols-1 gap-2 rounded-lg bg-[var(--bg-root)]/70 p-2"
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); } }}>
    <label htmlFor={id} className="font-semibold">{stop.line}줄에서 멈출 조건</label>
    <input id={id} ref={input} value={text} onChange={event => { setText(event.target.value); setMessage(''); }} maxLength={conditionLimit}
      placeholder={examples[language][0]} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
      aria-invalid={!!message} aria-describedby={id + '-help'}
      className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] px-3 font-mono text-base text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-sky-500 aria-invalid:border-rose-400" />
    <p id={id + '-help'} role={message ? 'alert' : undefined} className={`m-0 ${message ? 'text-rose-400' : 'text-[var(--text-secondary)]'}`}>
      {message || <>이 줄을 실행하기 직전의 값으로 검사합니다. 예: {examples[language].map((text, i) => <span key={text}>{i > 0 && ', '}<code>{text}</code></span>)}</>}</p>
    <div className="flex flex-wrap gap-1.5">
      <button type="submit" className="min-h-9 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500">적용</button>
      {stop.condition && <button type="button" className={button} onClick={() => onSave()}>조건 없애기</button>}
      <button type="button" className={button} onClick={onClose}>취소</button>
    </div>
  </form>;
}

export function BreakpointBar({ actions, run, ended, steps, current, busy, jump }: {
  actions: BreakpointActions;
  run?: BreakpointRun;
  /** 오류나 기록 한도 때문에 프로그램이 끝까지 실행되지 않았다. */
  ended: boolean;
  steps: readonly TraceStep[];
  current: number;
  busy: boolean;
  jump(index: number): void;
}) {
  const { stops, language, edit, onEdit, onRun, onChange } = actions;
  const [editing, setEditing] = useState<number>();
  useEffect(() => {
    if (!edit) return;
    setEditing(edit.line);
    onEdit();
  }, [edit]);
  const has = (line: number) => stops.some(stop => stop.line === line);
  // 같은 줄의 다음 멈춤으로 가고, 마지막이면 처음으로 돌아온다.
  const visit = (line: number) => {
    const hits = steps.filter(step => step.line === line).map(step => step.index);
    if (hits.length) jump(hits.find(index => index > current) ?? hits[0]);
  };
  return <section data-help="trace-stop" aria-label="중단점" className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 flex items-center gap-1.5 text-xs font-bold"><CircleDot size={15} className="text-rose-400" aria-hidden />중단점 {stops.length}개</h3>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={button} disabled={busy || !stops.length} onClick={() => onChange([])}>모두 지우기</button>
        <button type="button" disabled={busy || !stops.length} onClick={onRun}
          className="min-h-9 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-50">중단점 실행</button>
      </div>
    </div>
    {stops.length === 0 ? <p className="m-0 text-[var(--text-secondary)]">편집기의 줄 번호를 눌러 멈출 줄을 고르세요.</p>
      : <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0">
        {stops.map(stop => {
          const { line, condition } = stop;
          const count = steps.filter(step => step.line === line).length;
          const applied = !!run?.lines.includes(line) && (run.conditions?.[line] ?? '') === (condition ?? '');
          const recordable = !!run?.breakable.includes(line);
          const next = run?.breakable.find(value => value > line) ?? run?.breakable[run.breakable.length - 1];
          const check = applied && condition ? run?.checks?.find(value => value.line === line) : undefined;
          const missed = check?.passed ? `${check.passed}번 지났지만 조건에 맞지 않음` : check?.problem ? '조건을 적용하지 못함'
            : ended ? '끝나기 전까지 기록 없음' : '지나지 않음';
          return <li key={line} className="flex flex-wrap items-center gap-2">
            {count > 0 && applied ? <button type="button" className={button} onClick={() => visit(line)}
              aria-label={`${line}줄의 다음 멈춤으로 이동`}>{line}줄 · {count}번 멈춤{check ? ` / ${check.passed}번 지남` : ''}</button>
              : <span className="py-1.5">{line}줄{!run ? '' : !applied ? ' · 다시 실행하면 적용됩니다'
                : recordable || !run.breakable.length ? ` · ${missed}` : ' · 멈출 수 없는 줄'}</span>}
            {applied && !recordable && next !== undefined && !has(next) && <button type="button" className={button} disabled={busy}
              onClick={() => onChange(stops.map(value => value === stop ? { ...value, line: next } : value))}>{next}줄로 옮기기</button>}
            {editing !== line && <button type="button" aria-label={`${line}줄 조건 ${condition ? '바꾸기' : '추가'}`} disabled={busy} onClick={() => setEditing(line)}
              className={`${button} max-w-full break-all text-left ${condition ? 'border-amber-500 font-mono' : ''}`}>{condition ?? '조건'}</button>}
            <button type="button" className={button} disabled={busy} aria-label={`${line}줄 중단점 지우기`}
              onClick={() => onChange(stops.filter(value => value !== stop))}>지우기</button>
            {check?.problem && <p className="m-0 w-full text-amber-400">{check.passed ? `${check.failed}번은 조건을 확인하지 못했습니다. ` : ''}{check.problem}</p>}
            {editing === line && <ConditionForm key={condition ?? ''} stop={stop} language={language} onClose={() => setEditing(undefined)}
              onSave={text => {
                setEditing(undefined);
                onChange(stops.map(value => value === stop ? { line, ...(text ? { condition: text } : {}) } : value));
              }} />}
          </li>;
        })}
      </ul>}
    {!steps.length && <p className="m-0 text-[var(--text-secondary)]">{run && !ended ? '이번 실행에서는 한 번도 멈추지 않았습니다. 입력과 조건을 확인하세요.'
      : '프로그램을 끝까지 실행하면서 이 줄을 지날 때마다 실행 직전의 상태를 기록합니다. C17 반복문은 본문에 들어갈 때 기록합니다.'}</p>}
  </section>;
}

/** 멈춘 때 열려 있던 호출. 맨 위가 지금 실행 중인 함수다. */
export function StopStack({ step, language }: { step: TraceStep; language: Language }) {
  const frames = [...step.frames].reverse();
  const shown = frames.slice(0, 12);
  const total = step.depth ?? frames.length;
  const globals = new Set(step.globals.map(v => v.name + ':' + v.value.address));
  return <section aria-label="멈춘 때의 호출" className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]">
    <h3 className="m-0 text-xs font-bold">호출 스택 · {total}단계</h3>
    <ol className="m-0 grid list-none grid-cols-1 gap-1.5 p-0">
      {shown.map((frame, i) => {
        const locals = frame.functionName === '<전역>' ? []
          : frame.locals.filter(v => language !== 'c' || !globals.has(v.name + ':' + v.value.address));
        return <li key={frame.id} className="rounded-lg bg-[var(--bg-root)]/70 p-2">
          <div className="font-semibold">{i === 0 ? '실행 중' : '기다리는 중'} · {frame.functionName}{frame.functionName === '<전역>' ? '' : '()'} · {frame.line}줄</div>
          {locals.length > 0 && <div className="mt-1 break-words font-mono text-[11px] text-[var(--text-secondary)]">
            {locals.map(v => `${v.name} = ${v.value.display}`).join(', ')}</div>}
        </li>;
      })}
    </ol>
    {total > shown.length && <p className="m-0 text-[var(--text-secondary)]">가까운 호출 {shown.length}개만 표시합니다.</p>}
  </section>;
}
