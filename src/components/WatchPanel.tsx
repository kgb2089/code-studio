import { Eye, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TraceStep } from '../types/trace';
import { StepRows } from './StepRows';
import { watchClipped, watchLimit, watchText, watchValue, type WatchChange, type WatchEntry, type WatchIndex } from './variableWatch';

export interface WatchActions {
  /** 이 파일에서 고른 변수 */
  keys: readonly string[];
  onChange(keys: string[]): void;
}

const button = 'min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50';
const plain = 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';
const chosen = 'border-sky-500 bg-sky-500/20 text-[var(--text-primary)]';

export const changeText = ({ path, before, after }: WatchChange) => `${path && path + ' '}${
  before === undefined ? `추가 ${after}` : after === undefined ? `${before} 삭제` : `${before} → ${after}`}`;

function entryText(entry: WatchEntry) {
  if (entry.first) return `${entry.first === 'argument' ? '전달받은 값' : '처음 값'} ${entry.display}`;
  const text = entry.changes.map(changeText).join(', ') + (entry.more ? ` 외 ${entry.more}곳` : '');
  return entry.rebound ? `${text ? text + ' · ' : ''}다른 객체를 가리킴` : text;
}

export function WatchPanel({ actions, index, entries, step, stops, only, onOnly, jump }: {
  actions: WatchActions;
  index: WatchIndex;
  entries: readonly WatchEntry[];
  step: TraceStep;
  /** 중단점 실행의 기록이다. 멈춤 사이의 변화는 알 수 없다. */
  stops: boolean;
  /** 바뀐 단계만 재생하는 중 */
  only: boolean;
  onOnly(): void;
  jump(index: number): void;
}) {
  const { keys, onChange } = actions;
  const [open, setOpen] = useState(false);
  const names = new Map(index.variables.map(v => [v.key, v]));
  const labelOf = (key: string) => {
    const [scope, name] = key.split('|');
    return names.get(key)?.name ?? (name || scope);
  };
  const scopeOf = (key: string) => names.get(key)?.scope ?? (key.startsWith('|') ? '' : key.split('|')[0].replace(/#\d+$/, '') + '()');
  // 지금 단계까지 일어난 마지막 변화
  let current = -1;
  entries.forEach((entry, i) => { if (entry.step <= step.index) current = i; });
  const scopes = [...new Set(index.variables.map(v => v.scope))];
  const toggle = (key: string) => onChange(keys.includes(key) ? keys.filter(k => k !== key) : [...keys, key]);

  const rows = useMemo(() => entries.map(entry => ({ step: entry.step, content: <>
    <span className="text-[var(--text-secondary)]">{entry.line}줄{entry.near ? '에서 확인' : ''}{entry.call ? ` · ${entry.call}번째 호출` : ''}</span>{' '}
    <b className="font-mono">{labelOf(entry.key)}</b>{' '}
    {entryText(entry)}
  </> })), [entries, index]);

  if (!index.variables.length && !keys.length) return null;
  return <section data-help="trace-watch" aria-label="변수 집중 관찰" className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 flex items-center gap-1.5 text-xs font-bold"><Eye size={15} className="text-sky-400" aria-hidden />변수 집중 관찰</h3>
      <div className="flex flex-wrap gap-1.5">
        {entries.length > 0 && <button type="button" aria-pressed={only} onClick={onOnly} className={`${button} ${only ? chosen : plain}`}>바뀐 단계만 재생</button>}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${button} ${plain}`}>{open ? '고르기 닫기' : '변수 고르기'}</button>
      </div>
    </div>

    {open && <div className="grid grid-cols-1 gap-2 rounded-lg bg-[var(--bg-root)]/70 p-2">
      {scopes.map(scope => <div key={scope} role="group" aria-label={scope || '전역'} className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[11px] text-[var(--text-secondary)]">{scope || '전역'}</span>
        {index.variables.filter(v => v.scope === scope).map(v => {
          const on = keys.includes(v.key);
          return <button key={v.key} type="button" aria-pressed={on} disabled={!on && keys.length >= watchLimit}
            onClick={() => toggle(v.key)} className={`${button} max-w-full break-all font-mono ${on ? chosen : plain}`}>{v.name}</button>;
        })}
      </div>)}
      <p className="m-0 text-[var(--text-secondary)]">{watchLimit}개까지 고를 수 있습니다.{keys.length >= watchLimit && ' 다른 변수를 보려면 하나를 해제하세요.'}</p>
    </div>}

    {keys.length > 0 && <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0" aria-label="지금 값">
      {keys.map(key => {
        const value = watchValue(step, index, key);
        const scope = scopeOf(key);
        return <li key={key} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-root)]/70 py-1 pl-2 pr-1">
          <span className="min-w-0 break-words"><b className="font-mono">{labelOf(key)}</b>
            <span className="text-[var(--text-secondary)]">{scope && ` · ${scope}`}</span>{' '}
            {value ? <span className="font-mono">= {watchText(value)}</span>
              : <span className="text-[var(--text-secondary)]">{names.has(key) ? '이 단계에는 없음' : '이번 실행에는 없는 변수'}</span>}
            {watchClipped(value) && <span className="block text-[11px] text-[var(--text-secondary)]">길어서 앞부분의 변화만 찾습니다.</span>}</span>
          <button type="button" aria-label={`${labelOf(key)} 관찰 해제`} onClick={() => toggle(key)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-[var(--bg-hover)]"><X size={14} aria-hidden /></button>
        </li>;
      })}
    </ul>}

    {entries.length > 0 && <StepRows label="값이 바뀐 순서" rows={rows} current={current} pick={jump} />}

    <p className="m-0 text-[var(--text-secondary)]">{!keys.length ? '변수를 고르면 값이 바뀐 순간만 모아 봅니다.'
      : stops ? '멈춘 때의 값끼리 비교합니다. 멈춤 사이에 여러 번 바뀌었을 수 있습니다.'
        : entries.length ? `줄 번호는 값을 바꾼 줄입니다. 누르면 바뀐 직후로 이동합니다.${
          entries.some(entry => entry.near) ? ' 바꾼 줄을 알 수 없으면 바뀐 값을 처음 확인한 줄을 적습니다.' : ''}${
          entries.some(entry => entry.near || entry.unrecorded) ? ' 조건문과 같은 줄에 쓴 문장은 단계가 기록되지 않아 중간값이 빠질 수 있습니다. 줄을 나누고 중괄호로 감싸면 모두 볼 수 있습니다.' : ''}` : ''}</p>
  </section>;
}
