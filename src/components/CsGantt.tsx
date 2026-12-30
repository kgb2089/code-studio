export type Row = { name: string; note: string }; type Part = { who?: number; from: number; to: number };
/** 누가 언제 CPU를 썼는지 그린다. now까지만 채운다. */
export function CsGantt({ rows, parts, total, now, unit = '초', marks }: { rows: Row[]; parts: readonly Part[]; total: number; now: number; unit?: string; /** 줄마다 표시할 때 */ marks?: (row: number, second: number) => boolean }) {
  const seconds = Array.from({ length: total }, (_, i) => i);
  return <div className="cs-scroll"><div className="cs-gantt" style={{ gridTemplateColumns: `96px repeat(${total}, minmax(20px, 1fr))` }}>
    {rows.map(({ name, note }, who) => <div key={name} className="cs-row"><span><b>{name}</b><small>{note}</small></span>{seconds.map(second => <i key={second} data-start={marks?.(who, second) || undefined} data-color={second < now && parts.some(part => part.who === who && part.from <= second && second < part.to) ? who : undefined} />)}</div>)}
    <div className="cs-row cs-ticks"><span><small>시간({unit})</small></span>{seconds.map(second => <small key={second} data-now={second === now || undefined}>{second}</small>)}</div></div></div>;
}
