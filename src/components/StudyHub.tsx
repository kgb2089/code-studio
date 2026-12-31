import { ArrowUpRight, List } from 'lucide-react';
import { hubLists, hubNames, sqlRow, type Hub, type HubId } from '../learning/hub';

const Count = ({ value }: { value?: number }) => value ? <b aria-hidden className="rounded-full bg-emerald-700 px-1.5 text-[11px] leading-5 text-white">{value}</b> : null;

export function HubTabs({ hub, change, today, openList }: { hub?: Hub; change(hub: Hub): void; /** 오늘 남은 복습 문제 */ today: number; /** 왼쪽 학습 목록이 보이지 않을 때만 있다. */ openList?: () => void }) {
  return <div className="ide-chrome flex shrink-0 gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-root)] p-1">
    {openList && <button data-help="learn-list" type="button" aria-label="학습 목록 열기" onClick={openList}
      className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"><List className="h-4 w-4" aria-hidden />목록</button>}
    <div data-help="learn-hub" role="group" aria-label="학습에서 할 일" className="flex min-w-0 flex-1 gap-1">
      {(Object.keys(hubNames) as Hub[]).map(id => <button key={id} type="button" aria-pressed={hub === id} aria-label={id === 'record' && today ? `기록, 오늘의 복습 ${today}문제 남음` : undefined} onClick={() => change(id)}
        className={`flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 text-[13px] font-bold ${hub === id ? 'bg-indigo-600 text-white' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
        {hubNames[id]}{id === 'record' && <Count value={today} />}</button>)}
    </div></div>;
}

type Row = readonly [HubId, string, string];
export function HubList({ hub, open, sql, counts }: { hub: Exclude<Hub, 'learn'>; open(id: HubId): void; /** 이론을 숨겨 SQL 실습을 여기에서 열어야 한다. */ sql?: boolean; counts: Partial<Record<HubId, number>> }) {
  return <div className="scroll-pane min-h-0 flex-1 space-y-4 p-3">
    {hubLists[hub].map(([title, rows]) => <section key={title} aria-label={title}><h3 className="m-0 mb-1.5 text-xs font-bold text-[var(--accent)]">{title}</h3>
      <div className="space-y-1.5">{(sql && hub === 'solve' && title === '풀어 보기' ? [...rows, sqlRow] : rows as readonly Row[]).map(([id, name, note]) => <button key={id} data-help={`learn-${id}`} type="button" aria-haspopup="dialog" aria-label={counts[id] ? `${name} ${counts[id]}문제 남음` : name} onClick={() => open(id)}
        className="flex min-h-14 w-full items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left hover:bg-[var(--bg-elevated)]">
        <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-[15px] font-bold text-[var(--text-primary)]">{name}<Count value={counts[id]} /></span><span className="block text-xs text-[var(--text-secondary)]">{note}</span></span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden /></button>)}</div></section>)}
  </div>;
}
