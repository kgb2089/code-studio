import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import type { UpdateState } from '../utils/appUpdate';

/** 쓰는 중에 새 버전이 나왔을 때의 알림. 누르기 전에는 아무것도 바뀌지 않는다. */
export function UpdateBar({ state, percent = 0, working = false, busy, apply }: { state: UpdateState; percent?: number; /** 사용자가 눌러 바꾸는 중이다 */ working?: boolean; /** 실행이나 채점 중에는 바꾸지 않는다. */ busy: boolean; apply(): Promise<void> }) {
  const [later, setLater] = useState<UpdateState>();
  if (working) return <section role="status" aria-label="새 버전" className="ide-chrome shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]">
    <p className="m-0"><b>새 버전으로 바꾸는 중입니다{percent ? ` · ${percent}%` : ''}.</b> 앱을 닫지 말고 기다려 주세요. 끝나면 저절로 다시 열립니다.</p><progress className="mt-1.5 block h-1.5 w-full accent-teal-500" max={100} value={percent || undefined} aria-label="새 버전을 받은 비율" /></section>;
  if (state !== 'ready' && state !== 'replaced' || later === state) return null;
  return <section role="status" aria-label="새 버전" className="ide-chrome flex shrink-0 items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[13px] text-[var(--text-primary)]">
    <RefreshCw size={15} aria-hidden className="shrink-0 text-teal-500" />
    <span className="min-w-0 flex-1"><b>{state === 'ready' ? '새 버전이 있습니다.' : '다른 탭에서 새 버전으로 바꾸었습니다.'}</b> {busy ? '실행이 끝나면 적용할 수 있습니다.' : '쓰던 파일과 기록은 그대로입니다.'}</span>
    <button type="button" disabled={busy} className="min-h-11 shrink-0 rounded-md bg-teal-700 px-3 font-semibold text-white hover:bg-teal-600 disabled:opacity-50" onClick={() => void apply()}>지금 적용</button>
    <button type="button" aria-label="새 버전 알림 닫기" className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]" onClick={() => setLater(state)}><X size={16} aria-hidden /></button>
  </section>;
}
