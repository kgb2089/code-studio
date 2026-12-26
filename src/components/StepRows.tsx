import { useEffect, useRef, useState, type ReactNode } from 'react';

const page = 100;

/** 누르면 그 단계로 가는 긴 목록. 100개씩 늘리되 지금 줄까지는 늘 포함하고, 목록 안에서만 움직인다. */
export function StepRows({ label, rows, current, pick }: {
  label: string;
  rows: readonly { step: number; content: ReactNode }[];
  /** 지금 단계에 해당하는 줄. 없으면 -1 */
  current: number;
  pick(step: number): void;
}) {
  const [limit, setLimit] = useState(page);
  const list = useRef<HTMLOListElement>(null);
  const shown = Math.max(limit, current + 1);
  useEffect(() => {
    // 바깥 화면은 그대로 두고 목록 안에서만 지금 줄로 옮긴다.
    const box = list.current, row = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
  }, [current, rows]);
  return <ol ref={list} aria-label={label} className="relative m-0 grid max-h-64 list-none grid-cols-1 gap-1 overflow-y-auto p-0">
    {rows.slice(0, shown).map(({ step, content }, i) => <li key={i}>
      <button type="button" aria-current={i === current ? 'step' : undefined} onClick={() => pick(step)}
        className={`min-h-9 w-full break-words rounded-lg border px-2 py-1.5 text-left ${i === current ? 'border-sky-500 bg-sky-500/20 text-[var(--text-primary)]' : 'border-transparent hover:bg-[var(--bg-hover)]'}`}>{content}</button>
    </li>)}
    {rows.length > shown && <li><button type="button" onClick={() => setLimit(shown + page)}
      className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]">
      다음 {Math.min(page, rows.length - shown)}개 더 보기</button></li>}
  </ol>;
}
