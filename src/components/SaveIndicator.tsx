import { AlertTriangle, Check, Clock3, RotateCcw, Save } from 'lucide-react';
import type { SaveStatus } from '../storage/useSaveStatus';

export function describeSave(s: SaveStatus) {
  if (s.failed && s.local === false) return '저장 실패';
  if (s.failed) return '부분 저장';
  if (s.pending) return '저장 중';
  if (s.local === false) return s.manual ? '저장 실패' : '부분 저장';
  if (s.manual) return '수동 저장 필요';
  return s.lastSaved ? '저장됨' : '저장 상태';
}

export function saveTime(time: number) {
  return new Date(time).toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function SaveIndicator({ status, onOpen }: { status: SaveStatus; onOpen: () => void }) {
  const warning = status.failed || status.local === false;
  const Icon = warning ? AlertTriangle : status.pending ? Clock3 : status.lastSaved && !status.manual ? Check : Save;
  return (
    <button data-help="state-save" type="button" aria-label="저장 상태 및 복구" onClick={onOpen}
      className={`flex items-center shrink-0 gap-1 min-h-7 px-1.5 rounded-md hover:bg-[var(--bg-hover)] ${warning ? 'text-[var(--warning)]' : 'text-[var(--text-secondary)]'}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{describeSave(status)}</span>
      {status.lastSaved && <time className="hidden sm:inline tabular-nums">{saveTime(status.lastSaved)}</time>}
    </button>
  );
}

export function SaveWarning({ status, onRetry, onBackup }: {
  status: SaveStatus; onRetry: () => void; onBackup: () => void;
}) {
  if (!status.failed && status.local !== false) return null;
  const lost = status.local === false && (status.failed || status.manual);
  const message = lost ? '저장 실패 · 닫기 전 백업하세요.'
    : status.blocked ? 'IndexedDB 확인 필요 · 백업 후 앱을 다시 여세요.'
    : status.failed ? '부분 저장 · localStorage에만 최신 사본이 있습니다.'
    : status.pending ? 'localStorage 쓰기 실패 · IndexedDB 저장 중'
    : '부분 저장 · IndexedDB에만 저장했습니다.';
  return (
    <div role="alert" className={`flex flex-wrap shrink-0 items-center gap-x-3 gap-y-1 px-3 py-1 border-t text-xs ${lost
      ? 'bg-rose-500/10 border-rose-500/40 text-[var(--danger)]'
      : 'bg-amber-500/10 border-amber-500/40 text-[var(--warning)]'}`}>
      <span className="flex-1 min-w-[150px] font-medium break-keep">{message}</span>
      <div className="flex items-center gap-2">
        <button type="button" className="py-2 px-1 underline" onClick={onBackup}>ZIP 백업</button>
        <button type="button" className="flex items-center gap-1 py-2 px-2 border rounded-md font-semibold" onClick={onRetry}>
          <RotateCcw className="w-3.5 h-3.5" />다시 저장
        </button>
      </div>
    </div>
  );
}
