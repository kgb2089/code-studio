import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Language } from '../types/ide';
import { blankEntries, judge, type Entry, type Sheet, type Verdict } from '../learning/hand/sheet';
import { Prose } from './GrammarQuestion';

export interface HandDraft { entries: Entry[]; verdict?: Verdict; hinted?: boolean }
interface Props {
  code: string; language: Language; sheet: Sheet; alone: boolean;
  draft?: HandDraft; setDraft(draft: HandDraft): void;
  hint?: string; explain?: string;
  /** 채점할 때마다 한 번 부른다. */
  graded?(right: boolean): void;
  peeked?(): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
/** 글자 수에 맞춘 칸의 너비. 목록을 적는 칸은 넓다. */
const widthOf = ({ rows }: Sheet, key: string, label: string) => Math.min(190, Math.max(62, 32 + 8.5 * Math.max(label.length * 1.5, ...rows.map(row => row.cells[key]?.length ?? 0))));

/** 코드를 보며 값이 바뀌는 줄마다 새 값을 적는다. */
export function HandTable({ code, language, sheet, alone, draft: kept, setDraft, hint, explain, graded, peeked }: Props) {
  const draft = kept ?? { entries: blankEntries(sheet, alone) }, { entries, verdict } = draft, [row, setRow] = useState(0), box = useRef<HTMLOListElement>(null), table = useRef<HTMLTableElement>(null);
  const lines = useMemo(() => code.trimEnd().split('\n'), [code]), now = Number(entries[row]?.line) || 0;
  const edit = (at: number, change: (entry: Entry) => Entry) => setDraft({ ...draft, verdict: undefined, entries: entries.map((entry, i) => i === at ? change(entry) : entry) });
  // 적고 있는 줄이 코드에서도 보이게 한다. 창 전체는 움직이지 않는다.
  useEffect(() => { const el = box.current, spot = el?.children[now - 1] as HTMLElement | undefined; if (el && spot && el.scrollHeight > el.clientHeight) el.scrollTop = spot.offsetTop - el.clientHeight / 2 + spot.offsetHeight / 2; }, [now]);
  /** 넓은 표에서는 다시 볼 칸이 옆으로 밀려 있을 수 있어 칸까지 옮긴다. */
  const show = (at: number, column?: string) => { setRow(at); const line = table.current?.querySelectorAll('tbody tr:not(.hand-say)')[at], cell = sheet.columns.findIndex(({ key }) => key === column); (cell >= 0 && line?.querySelectorAll('td')[cell] || line)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); };
  function check() {
    const next = judge(sheet, entries, alone);
    setDraft({ ...draft, verdict: next }); graded?.(next.right);
    if (!next.right) show(Math.min(next.good, entries.length - 1), next.column);
  }
  /** 처음 틀린 한 줄만 바른 값으로 채운다. */
  function peek() {
    const at = verdict!.good, real = sheet.rows[at], next = [...entries];
    next[at] = { line: String(real.line), cells: { ...real.cells } };
    setDraft({ ...draft, entries: next, verdict: undefined }); peeked?.(); setRow(at);
  }
  /** Enter를 누르면 다음 칸으로 간다. */
  const go = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); const all = [...table.current!.querySelectorAll('input')]; all[all.indexOf(event.currentTarget) + 1]?.focus();
  };
  const field = { type: 'text', autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off', spellCheck: false, onKeyDown: go } as const;
  const said = verdict && <p role="status" className="hand-verdict" data-right={verdict.right}>{verdict.right ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}{verdict.text}</p>;
  return <div className="hand-work">
    <ol ref={box} data-guide="hand-code" className="hand-code" tabIndex={0} aria-label={`${language === 'c' ? 'C17' : language === 'python' ? 'Python' : 'JavaScript'} 코드`}>{lines.map((line, i) => <li key={i} aria-current={i + 1 === now ? 'step' : undefined}><span aria-hidden>{i + 1}</span><code>{line || ' '}</code></li>)}</ol>
    <div className="hand-side exam-stack">
      <div data-guide="hand-table" className="hand-scroll"><table ref={table} className="hand-table"><thead><tr><th scope="col">줄</th>{sheet.columns.map(({ key, label }) => <th key={key} scope="col" style={{ minWidth: widthOf(sheet, key, label) }}>{label}</th>)}</tr></thead>
        <tbody>{entries.map((entry, i) => { const state = !verdict ? undefined : i < verdict.good ? 'good' : i === verdict.good && !verdict.right ? 'bad' : undefined; return <Fragment key={i}><tr data-now={i === row || undefined} data-state={state} onFocus={() => setRow(i)}>
          <th scope="row" data-wrong={state === 'bad' && verdict?.column === 'line' || undefined}>{alone ? <input {...field} inputMode="numeric" aria-label={`${i + 1}번째 줄 번호`} value={entry.line} onChange={event => edit(i, old => ({ ...old, line: event.target.value }))} /> : <button type="button" aria-label={`${entry.line}번 줄 보기`} onClick={() => setRow(i)}>{entry.line}</button>}{state === 'good' && <Check size={13} aria-label="맞음" />}{state === 'bad' && <X size={13} aria-label="다시 볼 줄" />}</th>
          {sheet.columns.map(({ key, label }) => <td key={key} data-wrong={state === 'bad' && verdict?.column === key || undefined}><input {...field} aria-label={`${i + 1}번째 줄 ${label}`} value={entry.cells[key] ?? ''} onChange={event => edit(i, old => ({ ...old, cells: { ...old.cells, [key]: event.target.value } }))} /></td>)}</tr>
          {/* 좁은 화면에서도 틀린 줄과 안내가 함께 보이게 바로 밑에 둔다. */}
          {state === 'bad' && <tr className="hand-say"><td colSpan={sheet.columns.length + 1}>{said}</td></tr>}</Fragment>; })}</tbody></table></div>
      {alone && !verdict?.right && <div className="exam-row"><button type="button" className={plain} disabled={entries.length > 60} onClick={() => { setDraft({ ...draft, verdict: undefined, entries: [...entries, { line: '', cells: {} }] }); setRow(entries.length); }}>줄 더하기</button>
        <button type="button" className={plain} disabled={entries.length < 2} onClick={() => { setDraft({ ...draft, verdict: undefined, entries: entries.slice(0, -1) }); setRow(Math.min(row, entries.length - 2)); }}>마지막 줄 지우기</button></div>}
      {verdict && (verdict.right || verdict.good >= entries.length) && said}
      {!verdict?.right && <div className="exam-row"><button data-guide="hand-check" type="button" className={main} onClick={check}>채점하기</button>
        {verdict && verdict.good < sheet.rows.length && <button data-guide="hand-peek" type="button" className={plain} onClick={peek}>이 줄 답 보기</button>}
        {hint && !draft.hinted && <button type="button" className={plain} onClick={() => setDraft({ ...draft, hinted: true })}>힌트</button>}
        {entries.some(entry => Object.values(entry.cells).some(text => text.trim())) && <button type="button" className={plain} onClick={() => { setDraft({ entries: blankEntries(sheet, alone), hinted: draft.hinted }); setRow(0); }}>모두 지우기</button>}</div>}
      {hint && draft.hinted && !verdict?.right && <p className="exam-note"><b>힌트</b> · <Prose text={hint} /></p>}
      {verdict?.right && explain && <div className="exam-stack"><h3>풀이</h3><p><Prose text={explain} /></p></div>}
    </div>
  </div>;
}
