import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { FileNode } from '../types/ide';
import { readRecoveryPoint, saveRecoveryPoint } from '../storage/db';
import { MAX_RECOVERY_LENGTH, type RecoveryPoint } from '../storage/recovery';
import type { SaveStatus } from '../storage/useSaveStatus';
import { describeSave, saveTime } from './SaveIndicator';
import { HelpButton } from './HelpButton';

const button = 'rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 font-medium hover:bg-[var(--bg-hover)] disabled:opacity-50';
const primary = 'rounded-lg bg-blue-600 text-white px-3 py-2.5 font-semibold hover:bg-blue-700 disabled:opacity-50';

export function SavePanel({ status, file, running, onClose, onSave, onBackup, onRecover, onHistory }: {
  status: SaveStatus; file: FileNode | null; running: boolean;
  onHistory(): void;
  onClose(): void; onSave(): Promise<void>; onBackup(): void; onRecover(point: RecoveryPoint): Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [point, setPoint] = useState<RecoveryPoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [revision, refresh] = useState(0);
  const warning = status.failed || status.local === false;
  const oversized = file && file.content.length > MAX_RECOVERY_LENGTH;

  useEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);

  useEffect(() => {
    if (!file) return;
    let current = true;
    setLoading(true);
    setError(false);
    readRecoveryPoint(file).then(result => {
      if (current) setPoint(result);
    }).catch(() => {
      if (current) setError(true);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [file, revision, status.pending, status.blocked]);

  async function makePoint() {
    if (busy || !file) return;
    setBusy(true);
    setConfirm(false);
    const ok = await saveRecoveryPoint(file, 'manual');
    setMessage(ok ? '현재 내용을 복구 지점으로 보관했습니다.' : '복구 지점을 저장할 수 없습니다. 저장 공간과 권한을 확인하세요.');
    refresh(n => n + 1);
    setBusy(false);
  }

  const db = status.blocked ? '확인 필요' : status.failed ? '저장 실패'
    : status.pending ? '저장 중' : status.manual ? '수동 저장 필요' : '정상';
  return (
    <dialog data-guide-zone="save" ref={dialog} aria-labelledby="save-title" onCancel={onClose}
      className="m-auto w-[min(92vw,29rem)] max-h-[88dvh] overflow-y-auto rounded-2xl p-5 text-sm shadow-2xl bg-[var(--bg-panel)] text-[var(--text-primary)] backdrop:bg-black/60">
      <header className="flex items-center justify-between mb-3">
        <h2 id="save-title" className="text-lg font-semibold">저장 상태 및 복구</h2>
        <HelpButton window="save" />
        <button aria-label="저장 창 닫기" className="p-2 rounded-lg hover:bg-[var(--bg-hover)]" onClick={onClose}><X size={20} /></button>
      </header>
      <section data-guide="save-state" className="rounded-xl bg-[var(--bg-surface)] p-3 space-y-2">
        <div className="flex flex-wrap gap-2 items-baseline justify-between">
          <strong className={warning ? 'text-[var(--warning)]' : ''}>{describeSave(status)}</strong>
          <span className="text-xs text-[var(--text-secondary)]">두 곳에 마지막 저장 · {status.lastSaved ? saveTime(status.lastSaved) : '이번 세션 기록 없음'}</span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span>IndexedDB · {db}</span>
          <span>localStorage · {status.local === null ? '확인 전' : status.local ? '정상' : '저장 실패'}</span>
        </div>
        {warning && <p className="text-xs leading-relaxed">닫기 전에 ZIP으로 백업하세요. 기기 저장 공간과 사이트 데이터 저장 권한을 확인하세요.
          {status.blocked && ' 이전 데이터 보호를 위해 IndexedDB 쓰기를 중지했습니다. 백업 후 앱을 다시 여세요.'}</p>}
      </section>
      <div className="my-3 flex gap-2">
        <button data-guide="save-now" className={primary} disabled={busy} onClick={onSave}>{warning ? '다시 저장' : '지금 저장'}</button>
        <button data-guide="save-zip" className={button} onClick={() => { onClose(); onBackup(); }}>ZIP 백업</button>
      </div>
      <section className="border-t border-[var(--border-subtle)] py-4 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 basis-48"><h3 className="font-semibold">변경 이력</h3>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">프로젝트의 이전 모습을 견주고 되돌립니다.</p></div>
        <button data-guide="save-history" className={button} onClick={onHistory}>변경 이력 보기</button>
      </section>
      <section className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
        <h3 className="font-semibold break-all">복구 지점{file && ' · ' + file.name}</h3>
        {!file ? <p>복구할 파일을 먼저 열어 주세요.</p>
          : loading ? <p>복구 지점 확인 중…</p>
          : error ? <p>복구 지점을 읽지 못했습니다. 저장소 확인 후 다시 열어 주세요.</p>
          : <>
            {point ? <>
              <p className="text-xs text-[var(--text-secondary)]">{point.source === 'auto' ? '자동 보관' : '직접 보관'} · {new Date(point.recordedAt).toLocaleString('ko-KR')}</p>
              <pre data-guide="save-preview" className="rounded-lg bg-[var(--bg-root)] p-3 text-xs max-h-36 overflow-auto whitespace-pre-wrap break-all select-text">{point.content ? point.content.slice(0, 1000) : '(빈 파일)'}{point.content.length > 1000 && '…'}</pre>
              <p className="text-xs">{running ? '실행이 끝나면 복구할 수 있습니다.' : '미리보기는 최대 1,000자입니다. 복구하면 같은 폴더에 전체 내용으로 새 파일을 만듭니다.'}</p>
            </> : <p>보관된 복구 지점이 없습니다.</p>}
            {oversized && <p>현재 파일이 보관 한도를 초과했습니다. ZIP으로 백업하세요.</p>}
            {confirm ? <>
              <p>기존 복구 지점을 현재 파일 내용으로 교체할까요?</p>
              <div className="flex gap-2">
                <button className={button} onClick={() => setConfirm(false)}>취소</button>
                <button className={primary} disabled={busy} onClick={makePoint}>교체 확인</button>
              </div>
            </> : <div className="flex flex-wrap gap-2">
              {point && <button data-guide="save-recover" className={primary} disabled={busy || running} onClick={async () => {
                setBusy(true);
                try { await onRecover(point); } finally { setBusy(false); }
              }}>새 파일로 복구</button>}
              <button data-guide="save-point" className={button} disabled={busy || !!oversized} onClick={() => point ? setConfirm(true) : makePoint()}>
                {point ? '복구 지점 교체' : '복구 지점 만들기'}
              </button>
            </div>}
          </>}
        {message && <p role="status">{message}</p>}
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          첫 편집 전 내용이 있으면 저장 후 이 기기에 한 번 보관합니다. 파일당 한 지점만 보관합니다. 한글 기준 최대 262,144자이며 이모지는 더 많이 차지할 수 있습니다.
          파일 삭제나 전체 복원 시 사라지며 ZIP에는 포함되지 않습니다.
        </p>
      </section>
    </dialog>
  );
}
