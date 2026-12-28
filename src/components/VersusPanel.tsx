import { ChevronLeft, ChevronRight, GitCompareArrows } from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeOutput } from '../grading/normalize';
import type { Language } from '../types/ide';
import type { TraceResult } from '../types/trace';
import { compareRuns, diffCode, type RunPoint, type ValueRow } from './runDiff';
import { changeText } from './WatchPanel';

/** 같은 입력으로 이어서 실행한 수정 전후의 기록 */
export interface VersusRun {
  before: TraceResult;
  after: TraceResult;
  beforeCode: string;
  afterCode: string;
}

export interface VersusActions {
  code: string;
  /** 비교할 수정 전 코드. 직전에 실행한 코드이거나 사용자가 고정한 코드다. */
  baseline?: { code: string; pinned: boolean };
  run?: VersusRun;
  onRun(): void;
  onPin(): void;
  onUnpin(): void;
}

const button = 'min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50';
const muted = 'text-[var(--text-secondary)]';
const clip = (text: string) => text.length > 2000 ? text.slice(0, 2000) + '\n…' : text || '(출력 없음)';

/** 달라진 줄을 그대로 보여 준다. 아주 긴 줄은 달라진 값 근처만 쓴다. */
function outputLine(text: string, line: number, excerpt: string) {
  const found = normalizeOutput(text).split('\n')[line - 1];
  return found === undefined || (!found && !normalizeOutput(text)) ? '(없음)' : found.length > 160 ? excerpt : found || '(빈 줄)';
}

function ended(result: TraceResult) {
  if (result.ok) return '';
  if (result.terminatedReason === 'compile_error') return '컴파일되지 않았습니다.';
  if (result.terminatedReason === 'timeout') return '제한 시간을 넘어 멈췄습니다.';
  const last = (result.errorMessage ?? result.stderr).trim().split('\n').pop();
  return `오류로 끝났습니다.${last ? ' ' + last.slice(0, 160) : ''}`;
}

function Hunks({ code }: { code: ReturnType<typeof diffCode> }) {
  const lines = code.hunks.flatMap(({ before, after }) => [
    ...before.map(l => ({ ...l, sign: '-' })), ...after.map(l => ({ ...l, sign: '+' })),
  ]).filter(l => l.text.trim());
  return <ul aria-label="달라진 줄" className="m-0 max-h-48 list-none overflow-y-auto rounded-lg bg-[var(--bg-root)]/70 p-2 font-mono text-[11px]">
    {lines.slice(0, 60).map(({ sign, line, text }, i) => <li key={i} className={`whitespace-pre-wrap break-words ${sign === '-' ? 'text-rose-400' : 'text-emerald-400'}`}>
      <span aria-label={sign === '-' ? '수정 전' : '수정 후'}>{sign}</span> {line} {text}</li>)}
    {lines.length > 60 && <li className={muted}>외 {lines.length - 60}줄</li>}
  </ul>;
}

const rowText = (row: ValueRow) => row.changes.length ? row.changes.map(changeText).join(', ') + (row.more ? ` 외 ${row.more}곳` : '') : `${row.before} → ${row.after}`;

function Result({ run, language, current, jump }: { run: VersusRun; language: Language; current: number; jump(index: number): void }) {
  const { before, after, beforeCode, afterCode } = run;
  const [showOutput, setShowOutput] = useState(false);
  const difference = useMemo(() => compareRuns(before, after, beforeCode, afterCode, language), [run, language]);
  const { output, points, pairs, only, limited } = difference;
  const rows = useMemo(() => difference.valuesAt(current), [difference, current]);
  const here = points.filter(point => point.after === current);
  const next = points.find(point => point.after > current) ?? points[0];
  const previous = [...points].reverse().find(point => point.after < current) ?? points[points.length - 1];
  const describe = ({ kind, before: at, after: j }: RunPoint) => {
    const from = at === undefined ? undefined : before.steps[at].line;
    const to = after.steps[j].line;
    if (kind === 'end') return `수정 후는 여기서 끝났고, 수정 전은 ${from}줄부터 더 실행했습니다.`;
    return from === undefined ? `수정 전은 끝났고, 수정 후는 ${to}줄을 더 실행했습니다.`
      : `여기서 실행이 갈라졌습니다. 수정 전은 ${from}줄, 수정 후는 ${to}줄로 갔습니다.`;
  };
  const failures = [['수정 전', ended(before)], ['수정 후', ended(after)]].filter(([, text]) => text);
  return <div className="grid grid-cols-1 gap-2">
    {failures.map(([name, text]) => <p key={name} className="m-0 break-words text-amber-400">{name} 실행은 {text}</p>)}
    <div className="grid grid-cols-1 gap-1 rounded-lg bg-[var(--bg-root)]/70 p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 font-semibold">{!output ? '출력이 같습니다.' : `출력 ${output.line}번째 줄${output.token ? `의 ${output.token}번째 값` : '의 띄어쓰기'}부터 다릅니다.`}</p>
        <button type="button" aria-expanded={showOutput} className={button} onClick={() => setShowOutput(!showOutput)}>출력 전체</button>
      </div>
      {output && <p className="m-0 break-words font-mono text-[11px]"><span className={muted}>수정 전</span> {outputLine(before.stdout, output.line, output.mine)}<br /><span className={muted}>수정 후</span> {outputLine(after.stdout, output.line, output.model)}</p>}
      {showOutput && <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[['수정 전', before.stdout], ['수정 후', after.stdout]].map(([name, text]) => <div key={name} className="min-w-0"><p className={`m-0 text-[11px] ${muted}`}>{name}</p>
          <pre className="selectable-text m-0 max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px]">{clip(text)}</pre></div>)}
      </div>}
    </div>

    {after.steps.length > 0 && before.steps.length > 0 && <div role="group" aria-label="중간 상태 비교" className="grid grid-cols-1 gap-2 rounded-lg bg-[var(--bg-root)]/70 p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 font-semibold" role="status">{points.length ? `중간 상태가 달라지는 곳 ${points.length}곳${here.length ? ` 중 ${points.indexOf(here[0]) + 1}번째` : ''}` : '중간 상태가 같습니다.'}</p>
        {points.length > 0 && <div className="flex gap-1.5">
          <button type="button" className={button} onClick={() => jump(points[0].after)}>처음 달라진 곳</button>
          <button type="button" className={button} aria-label="앞의 달라진 곳" onClick={() => jump(previous.after)}><ChevronLeft size={14} aria-hidden /></button>
          <button type="button" className={button} aria-label="다음 달라진 곳" onClick={() => jump(next.after)}><ChevronRight size={14} aria-hidden /></button>
        </div>}
      </div>
      <p className="m-0">수정 후 {current + 1}단계 · {after.steps[current].line}줄{' '}
        <span className={muted}>{pairs[current] === undefined ? '· 수정 전에는 이 단계가 없습니다.' : `↔ 수정 전 ${pairs[current]! + 1}단계 · ${before.steps[pairs[current]!].line}줄`}</span></p>
      {here.filter(point => point.kind !== 'value').map(point => <p key={point.kind} className="m-0 text-amber-400">{describe(point)}</p>)}
      {rows && (rows.length ? <ul aria-label="수정 전 → 수정 후" className="m-0 grid list-none grid-cols-1 gap-1 p-0">
        {rows.map(row => <li key={row.scope + row.name} className="break-words"><b className="font-mono">{row.name}</b>
          <span className={muted}>{row.scope && ` · ${row.scope}`}</span>{' '}<code>{rowText(row)}</code></li>)}
      </ul> : <p className={`m-0 ${muted}`}>이 단계의 값은 같습니다.</p>)}
      {(only.before.length > 0 || only.after.length > 0) && <p className={`m-0 break-words ${muted}`}>
        {only.before.length > 0 && `수정 전에만 있는 변수: ${only.before.slice(0, 8).join(', ')}. `}{only.after.length > 0 && `수정 후에만 있는 변수: ${only.after.slice(0, 8).join(', ')}.`}</p>}
      {limited && <p className={`m-0 ${muted}`}>추적 단계 한도에 닿아 그 뒤의 중간 상태는 비교하지 않았습니다. 출력은 끝까지 비교했습니다.</p>}
    </div>}
  </div>;
}

export function VersusPanel({ actions, language, current, busy, jump }: {
  actions: VersusActions; language: Language; current: number; busy: boolean; jump(index: number): void;
}) {
  const { code, baseline, run, onRun, onPin, onUnpin } = actions;
  const [showLines, setShowLines] = useState(false);
  const from = run?.beforeCode ?? baseline?.code;
  const difference = useMemo(() => from === undefined ? undefined : diffCode(from, code), [from, code]);
  const changed = !!difference?.hunks.length;
  return <section data-help="trace-versus" aria-label="수정 전후 비교" className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 flex items-center gap-1.5 text-xs font-bold"><GitCompareArrows size={15} className="text-violet-400" aria-hidden />수정 전후 비교</h3>
      <div className="flex flex-wrap gap-1.5">
        {baseline?.pinned ? <button type="button" className={button} disabled={busy} onClick={onUnpin}>고정 해제</button>
          : <button type="button" className={button} disabled={busy} onClick={onPin}>지금 코드를 수정 전으로 고정</button>}
        {changed && <button type="button" disabled={busy} onClick={onRun}
          className="min-h-9 rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-600 disabled:opacity-50">{run ? '다시 비교' : '전후 비교 실행'}</button>}
      </div>
    </div>
    {!difference ? <p className={`m-0 ${muted}`}>코드를 고치면 지금 실행한 코드와 비교할 수 있습니다.</p>
      : !changed ? <p className={`m-0 ${muted}`}>{baseline?.pinned ? '고정한 코드와' : '앞에서 실행한 코드와'} 같습니다. 코드를 고친 뒤 비교하세요.</p>
        : <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 min-w-0">{baseline?.pinned ? '고정한 코드' : '앞에서 실행한 코드'}에서 <b>{difference.changed}줄</b> 달라졌습니다.
            {!run && <span className={muted}> 두 코드를 지금의 표준 입력으로 차례로 실행합니다.</span>}</p>
          <button type="button" aria-expanded={showLines} className={button} onClick={() => setShowLines(!showLines)}>달라진 줄</button>
        </div>}
    {changed && showLines && <Hunks code={difference!} />}
    {run && <Result run={run} language={language} current={current} jump={jump} />}
  </section>;
}
