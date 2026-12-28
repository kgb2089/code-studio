import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { conditionLimit, parseCondition } from '../engines/breakCondition';
import type { Language } from '../types/ide';
import type { TraceStep } from '../types/trace';
import { compareMoments, searchRecord, type MomentRow, type RecordQuery } from './recordSearch';
import { StepRows } from './StepRows';
import { changeText } from './WatchPanel';

const button = 'min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50';
const input = 'min-h-11 w-full min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] px-3 font-mono text-base text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-sky-500 aria-invalid:border-rose-400';

const place = (step: TraceStep) => {
  const name = step.frames[step.frames.length - 1]?.functionName;
  return `${step.line}줄${name && name !== '<전역>' ? ` · ${name}()` : ''}${step.event === 'call' ? ' · 호출' : step.event === 'return' ? ' · 반환' : ''}`;
};

function RowText({ row }: { row: MomentRow }) {
  if (row.before === undefined) return <>새로 생김 <code>{row.after}</code></>;
  if (row.after === undefined) return <><code>{row.before}</code> · 지금은 없음</>;
  const inside = row.changes.map(changeText).join(', ') + (row.more ? ` 외 ${row.more}곳` : '');
  return <>{inside ? <code>{inside}</code> : row.before !== row.after && <code>{row.before} → {row.after}</code>}
    {row.rebound && `${inside || row.before !== row.after ? ' · ' : ''}다른 객체를 가리킴`}</>;
}

/** 기준으로 잡은 단계와 지금 단계의 차이 */
function Comparison({ steps, base, current, language, jump, clear }: {
  steps: readonly TraceStep[]; base: number; current: number; language: Language; jump(index: number): void; clear(): void;
}) {
  const [showSame, setShowSame] = useState(false);
  const difference = useMemo(() => compareMoments(steps[base], steps[current], language), [steps, base, current, language]);
  const { rows, same, otherCalls, only, output } = difference;
  const gap = current - base;
  const scopes = [...new Set(rows.map(row => row.scope))];
  return <div role="group" aria-label="두 시점 비교" className="grid grid-cols-1 gap-2 rounded-lg bg-[var(--bg-root)]/70 p-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="m-0 min-w-0"><b>기준</b> {base + 1}단계 · {place(steps[base])}<br /><b>지금</b> {current + 1}단계 · {place(steps[current])}
        {gap !== 0 && <span className="text-[var(--text-secondary)]"> · 기준보다 {Math.abs(gap)}단계 {gap > 0 ? '뒤' : '앞'}</span>}</p>
      <div className="flex flex-wrap gap-1.5">
        {gap !== 0 && <button type="button" className={button} onClick={() => jump(base)}>기준으로 이동</button>}
        <button type="button" className={button} onClick={clear}>비교 끝내기</button>
      </div>
    </div>
    {gap === 0 ? <p className="m-0 text-[var(--text-secondary)]">다른 단계로 이동하면 달라진 값을 보여 줍니다.</p> : <>
      {otherCalls.length > 0 && <p className="m-0 text-amber-400">{otherCalls.join(', ')}의 서로 다른 호출을 비교합니다.</p>}
      {rows.length === 0 && <p className="m-0">달라진 변수가 없습니다.</p>}
      {scopes.map(scope => <div key={scope}>
        <p className="m-0 text-[11px] text-[var(--text-secondary)]">{scope || '전역'}</p>
        <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0">
          {rows.filter(row => row.scope === scope).map(row => <li key={row.name} className="break-words"><b className="font-mono">{row.name}</b>{' '}<RowText row={row} /></li>)}
        </ul>
      </div>)}
      {only.before.length > 0 && <p className="m-0">기준에서만 열려 있던 호출 · {only.before.slice(-6).join(' → ')}</p>}
      {only.after.length > 0 && <p className="m-0">지금만 열려 있는 호출 · {only.after.slice(-6).join(' → ')}</p>}
      {output && <div><p className="m-0 text-[11px] text-[var(--text-secondary)]">두 시점 사이의 출력</p>
        <pre className="selectable-text m-0 max-h-32 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11px]">{output.length > 2000 ? output.slice(0, 2000) + '\n…' : output}</pre></div>}
      {same.length > 0 && <div><button type="button" aria-expanded={showSame} className={button} onClick={() => setShowSame(!showSame)}>같은 변수 {same.length}개</button>
        {showSame && <p className="m-0 mt-1 break-words font-mono text-[var(--text-secondary)]">{same.join(', ')}</p>}</div>}
    </>}
  </div>;
}

export interface SearchActions {
  /** 이 파일에서 마지막으로 찾은 줄과 조건 */
  query?: RecordQuery;
  onChange(query?: RecordQuery): void;
}

export function RecordPanel({ search, steps, current, language, source, stops, base, setBase, jump }: {
  search: SearchActions;
  steps: readonly TraceStep[];
  /** 지금 보는 단계의 위치 */
  current: number;
  language: Language;
  source: string;
  /** 중단점 실행의 기록이다. */
  stops: boolean;
  base?: number;
  setBase(index?: number): void;
  jump(index: number): void;
}) {
  const [open, setOpen] = useState(false);
  const { query, onChange: setQuery } = search;
  const [line, setLine] = useState(String(query?.line ?? ''));
  const [condition, setCondition] = useState(query?.condition ?? '');
  const [message, setMessage] = useState('');
  const id = useId();
  const result = useMemo(() => query && searchRecord(steps, query, language, source), [steps, query, language, source]);
  const matches = result?.matches ?? [];
  const at = matches.findIndex(match => match.step === current);
  const rows = useMemo(() => matches.map(match => ({ step: match.step, content: <>
    <span className="text-[var(--text-secondary)]">{match.step + 1}단계 · {place(steps[match.step])}</span>{' '}
    {match.values.map(({ name, text }, i) => <span key={name}>{i > 0 && ', '}<b className="font-mono">{name}</b> = {text}</span>)}
  </> })), [result, steps]);
  const next = matches.find(match => match.step > current) ?? matches[0];
  const previous = [...matches].reverse().find(match => match.step < current) ?? matches[matches.length - 1];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = condition.trim();
    const parsed = text ? parseCondition(text, language) : undefined;
    const problem = parsed && !parsed.ok ? parsed.message : !text && !line ? '줄 번호나 조건을 적어 주세요.' : '';
    setMessage(problem);
    if (problem) return;
    const wanted: RecordQuery = { ...(line ? { line: Number(line) } : {}), ...(text ? { condition: text } : {}) };
    setQuery(wanted);
    // 찾으면 바로 지금 단계나 그 뒤의 첫 결과로 간다.
    const { matches } = searchRecord(steps, wanted, language, source);
    const target = matches.find(match => match.step >= current) ?? matches[0];
    if (target) jump(target.step);
  };

  return <section data-help="trace-find" aria-label="기록 찾기와 비교" className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 flex items-center gap-1.5 text-xs font-bold"><History size={15} className="text-emerald-400" aria-hidden />기록 찾기와 비교</h3>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-expanded={open} className={button} onClick={() => setOpen(!open)}>{open ? '찾기 닫기' : '찾기'}</button>
        <button type="button" className={button} disabled={base === current} onClick={() => setBase(current)}>{base === undefined ? '지금 단계를 기준으로' : '기준 다시 잡기'}</button>
      </div>
    </div>

    {open && <form onSubmit={submit} className="grid grid-cols-1 gap-2 rounded-lg bg-[var(--bg-root)]/70 p-2">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
        <label className="font-semibold">줄 번호<input value={line} inputMode="numeric" autoComplete="off" placeholder="모든 줄" className={`${input} mt-1`}
          onChange={event => { setLine(event.target.value.replace(/\D/g, '').slice(0, 5)); setMessage(''); }} /></label>
        <label className="font-semibold">조건<input value={condition} maxLength={conditionLimit} placeholder={language === 'c' ? 'a[j] > a[j + 1]' : 'total > 100'} aria-invalid={!!message} aria-describedby={id}
          autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} className={`${input} mt-1`}
          onChange={event => { setCondition(event.target.value); setMessage(''); }} /></label>
      </div>
      <p id={id} role={message ? 'alert' : undefined} className={`m-0 ${message ? 'text-rose-400' : 'text-[var(--text-secondary)]'}`}>{message
        || (stops || language === 'python' ? '그 줄을 실행하기 직전의 값으로 찾습니다. 한쪽만 적어도 됩니다.' : '그 줄을 실행한 직후의 값으로 찾습니다. 한쪽만 적어도 됩니다.')}</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="submit" className="min-h-9 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500">찾기</button>
        {(query || line || condition) && <button type="button" className={button} onClick={() => { setQuery(undefined); setLine(''); setCondition(''); setMessage(''); }}>지우기</button>}
      </div>
    </form>}

    {query && result && <div className="grid grid-cols-1 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 min-w-0 break-words" role="status"><b>{query.line ? `${query.line}줄 ` : ''}{query.condition && <code>{query.condition}</code>}</b> · {
          result.error ? result.error : matches.length ? `${matches.length}곳${at >= 0 ? ` 중 ${at + 1}번째` : ''}` : '찾지 못함'}</p>
        {matches.length > 0 && <div className="flex gap-1.5">
          <button type="button" className={button} aria-label="이전 결과" onClick={() => jump(previous.step)}><ChevronLeft size={14} aria-hidden /></button>
          <button type="button" className={button} aria-label="다음 결과" onClick={() => jump(next.step)}><ChevronRight size={14} aria-hidden /></button>
        </div>}
      </div>
      {result.failed > 0 && <p className="m-0 text-amber-400">{result.failed}단계에서는 확인하지 못했습니다. {result.problem}</p>}
      {matches.length > 0 && <StepRows label="찾은 단계" rows={rows} current={at} pick={jump} />}
    </div>}

    {base !== undefined && steps[base] && steps[current] && <Comparison steps={steps} base={base} current={current} language={language} jump={jump} clear={() => setBase(undefined)} />}
  </section>;
}
