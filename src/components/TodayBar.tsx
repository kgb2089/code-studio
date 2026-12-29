import { CalendarCheck } from 'lucide-react';

/** 복습용 풀이 파일을 여는 동안 보이는 줄. 창을 닫고 코드를 쓰다가 돌아갈 길이다. */
export function TodayBar({ open }: { open(): void }) {
  return <section aria-label="복습 진행" className="ide-chrome flex shrink-0 items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]">
    <CalendarCheck size={15} aria-hidden className="shrink-0 text-emerald-500" /><span className="flex-1 font-semibold">복습할 문제를 푸는 중입니다.</span>
    <button type="button" className="min-h-11 shrink-0 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 font-semibold hover:bg-[var(--bg-hover)]" onClick={open}>복습으로 돌아가기</button>
  </section>;
}
