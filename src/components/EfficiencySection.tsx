import { useEffect, useState, type ComponentType, type RefObject } from 'react';
import type { EfficiencyProps } from './EfficiencyLab';

let ready: ComponentType<EfficiencyProps> | undefined;

/** 열었을 때만 분석 화면과 열다섯 주제의 자료를 받는다. */
export function EfficiencySection({ open, setOpen, anchor, ...props }: EfficiencyProps & { open: boolean; setOpen(open: boolean): void; anchor: RefObject<HTMLDetailsElement | null> }) {
  const [, arrived] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open || ready) return;
    let current = true;
    setFailed(false);
    import('./EfficiencyLab').then(module => { ready = module.EfficiencyLab; if (current) arrived(n => n + 1); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [open, attempt]);
  const Lab = ready;
  return <details ref={anchor} tabIndex={-1} open={open} className="border-b border-sky-500/40 bg-sky-500/5 text-xs text-[var(--text-primary)]"
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary data-help="learn-cost" className="cursor-pointer p-3 font-bold">효율 분석 · N이 커지면 횟수는 얼마나 늘까</summary>
    {open && (Lab ? <Lab key={props.topicId} {...props} /> : <div className="grid gap-2 px-3 pb-3">
      {failed ? <><p role="alert" className="m-0">분석 자료를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p>
        <button type="button" className="min-h-11 rounded-lg border border-[var(--border-strong)] px-3 font-semibold" onClick={() => setAttempt(n => n + 1)}>다시 불러오기</button></>
        : <p role="status" className="m-0">분석 자료를 불러오는 중…</p>}
    </div>)}
  </details>;
}
