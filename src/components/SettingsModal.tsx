import type { UpdateState } from '../utils/appUpdate';
import { versionText } from '../version';
import { showJavaScript } from '../engines/shown';
import { useRef } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  HardDrive,
  Package,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatBytes } from '../engines/engineManager';
import type { AppSettings, EngineStatus, Language } from '../types/ide';
import type { DialogRequest } from './DialogModal';
import { HelpButton } from './HelpButton';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  pythonEngine: EngineStatus;
  cEngine: EngineStatus;
  isStandalone: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onDownloadEngine: (lang: Language) => void;
  onClearReinstallEngine: (lang: Language) => void;
  onResetWorker: (lang: Language) => void;
  onExportAllBackup: () => void;
  onImportBackupZip: (file: File) => void;
  onOpenPrevious: () => void;
  onOpenPackages: () => void;
  /** 새 버전이 어디까지 왔는지 */
  updateState?: UpdateState;
  onRefreshApp: () => void;
  onOpenDialog: (dialog: DialogRequest) => void;
}

const updateText: Record<UpdateState, string> = { none: '새 버전이 나오면 저절로 받습니다.', getting: '새 버전을 받는 중입니다.', ready: '새 버전을 받아 두었습니다. 누르면 바뀝니다.', replaced: '다른 탭에서 새 버전으로 바꾸었습니다. 누르면 다시 엽니다.' };

const OPEN_SOURCE_LICENSES = [
  { name: 'React / React DOM', license: 'MIT', purpose: 'UI 프레임워크' },
  { name: 'CodeMirror 6', license: 'MIT', purpose: 'iPad Safari 호환 코드 에디터' },
  { name: 'Pyodide', license: 'MPL-2.0', purpose: 'WebAssembly Python 3 실행 엔진' },
  { name: '@yowasp/clang (LLVM/Clang)', license: 'ISC / Apache-2.0', purpose: 'WebAssembly C17 컴파일러' },
  { name: '@bjorn3/browser_wasi_shim', license: 'MIT OR Apache-2.0', purpose: '브라우저 WASI 런타임' },
  { name: 'idb', license: 'ISC', purpose: 'IndexedDB 로컬 저장소 래퍼' },
  { name: 'JSZip', license: 'MIT / GPL-3.0', purpose: '폴더 ZIP 백업 및 복원' },
  { name: 'Lucide Icons', license: 'ISC', purpose: 'UI 아이콘' },
];

export function SettingsModal({
  open,
  settings,
  pythonEngine,
  cEngine,
  isStandalone,
  onClose,
  onUpdateSettings,
  onDownloadEngine,
  onClearReinstallEngine,
  onResetWorker,
  onExportAllBackup,
  onImportBackupZip,
  onOpenPrevious,
  onOpenPackages,
  updateState = 'none',
  onRefreshApp,
  onOpenDialog,
}: SettingsModalProps) {
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const renderEngineCard = (lang: Language, title: string, status: EngineStatus) => {
    const busy = status.state === 'downloading' || status.state === 'initializing';
    return (
      <div data-guide="set-engine" className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">{title}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                  status.cached
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : busy
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-slate-500/20 text-[var(--text-muted)]'
                }`}
              >
                {status.cached
                  ? '오프라인 준비 완료'
                  : busy
                    ? `${status.progress}% 진행 중`
                    : '미설치'}
              </span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono">
              버전: {status.version} · 용량: {formatBytes(status.totalBytes)}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!status.cached ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDownloadEngine(lang)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>다운로드</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onResetWorker(lang)}
                  title="워커 재시작"
                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onOpenDialog({
                      kind: 'confirm',
                      title: '실행 엔진 재설치',
                      message: `${title} 파일을 다시 받아 검증한 뒤 교체하시겠습니까?\n작성한 코드는 그대로 유지됩니다.`,
                      confirmLabel: '재설치',
                      danger: true,
                      onConfirm: () => onClearReinstallEngine(lang),
                    });
                  }}
                  title="파일 검증 및 재설치"
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>재설치</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 진행률 바 */}
        {(busy || status.cached) && (
          <div className="space-y-1">
            <div className="w-full h-2 rounded-full bg-[var(--bg-root)] overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  status.cached ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
                style={{ width: `${status.cached ? 100 : status.progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
              <span>{status.message}</span>
              <span className="font-mono">
                {formatBytes(status.downloadedBytes)} / {formatBytes(status.totalBytes)}
              </span>
            </div>
          </div>
        )}
        {status.error && (
          <div className="text-[11px] text-rose-400">오류: {status.error}</div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 safe-overlay"
      onClick={onClose}
    >
      <div data-guide-zone="settings"
        className="w-full max-w-2xl max-h-[min(88dvh,100%)] flex flex-col rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-strong)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ide-chrome flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-root)]">
          <h2 className="text-sm font-bold m-0">TraceLab 설정 및 오프라인 엔진 관리</h2>
          <HelpButton window="settings" />
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="scroll-pane flex-1 p-4 space-y-5">
          {/* 1. 오프라인 실행 엔진 관리 */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                <HardDrive className="w-4 h-4" />
                <span>오프라인 실행 엔진 (외부 서버 · CDN 미사용)</span>
              </div>
              {isStandalone && (
                <span className="flex items-center gap-1 text-[11px] text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 독립 실행 앱 모드
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] m-0">
              최초 1회 다운로드 후 Service Worker 캐시에 저장되어 비행기 모드나 오프라인 환경에서도
              Python 3와 C17 코드를 컴파일·실행·추적할 수 있습니다.
            </p>
            {renderEngineCard('python', 'Python 3 (Pyodide WASM)', pythonEngine)}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <div className="min-w-0 flex-1 basis-52">
                <b className="text-xs text-[var(--text-primary)]">Python 패키지</b>
                <p className="m-0 mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">NumPy, pandas, Matplotlib처럼 필요한 것만 골라 받습니다. 패키지 파일은 공식 배포처(jsDelivr)에서 받아 이 기기에 저장하고, 작성한 코드는 보내지 않습니다.</p>
              </div>
              <button data-guide="set-package" type="button" onClick={onOpenPackages}
                className="flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold">
                <Package className="h-3.5 w-3.5" /><span>패키지 관리</span></button>
            </div>
            {renderEngineCard('c', 'C17 컴파일러 (YoWASP Clang/LLVM + WASI)', cEngine)}
            {showJavaScript && <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <b className="text-xs text-[var(--text-primary)]">JavaScript</b>
              <p className="m-0 mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">브라우저가 직접 실행하므로 따로 받지 않습니다. 오프라인에서도 바로 실행됩니다.</p>
            </div>}
          </section>

          {/* 2. 에디터 및 실행 설정 */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">에디터 및 실행 옵션</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label data-guide="set-theme" className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>화면 테마</span>
                <select
                  value={settings.theme}
                  onChange={(e) => onUpdateSettings({ theme: e.target.value as 'dark' | 'light' })}
                  className="px-2 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  <option value="dark">다크 모드</option>
                  <option value="light">라이트 모드</option>
                </select>
              </label>

              <label data-guide="set-font" className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>글꼴 크기 ({settings.fontSize}px)</span>
                <input
                  type="range"
                  min={12}
                  max={22}
                  value={settings.fontSize}
                  onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                  className="w-24 accent-sky-400"
                />
              </label>

              <label data-guide="set-time" className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>실행 시간 제한 (초)</span>
                <select
                  value={settings.timeoutSec}
                  onChange={(e) => onUpdateSettings({ timeoutSec: Number(e.target.value) })}
                  className="px-2 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  <option value={5}>5초</option>
                  <option value={10}>10초</option>
                  <option value={20}>20초</option>
                  <option value={30}>30초</option>
                </select>
              </label>

              <label data-guide="set-steps" className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>최대 추적 단계</span>
                <select
                  value={settings.maxTraceSteps}
                  onChange={(e) => onUpdateSettings({ maxTraceSteps: Number(e.target.value) })}
                  className="px-2 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  <option value={200}>200단계</option>
                  <option value={400}>400단계</option>
                  <option value={800}>800단계</option>
                </select>
              </label>

              <label data-guide="set-bar" className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>화면 보조 키보드 바</span>
                <select
                  value={settings.showAccessoryBar === 'always' ? 'always' : 'never'}
                  onChange={(e) =>
                    onUpdateSettings({
                      showAccessoryBar: e.target.value as AppSettings['showAccessoryBar'],
                    })
                  }
                  className="px-2 py-1 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  <option value="never">숨기기 (외장 키보드 권장)</option>
                  <option value="always">표시</option>
                </select>
              </label>

              <label data-guide="set-wrap" className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>자동 줄 바꿈</span>
                <input
                  type="checkbox"
                  checked={settings.wordWrap}
                  onChange={(e) => onUpdateSettings({ wordWrap: e.target.checked })}
                  className="w-4 h-4 accent-sky-400"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span>CS 이론 보이기 <small className="block text-[11px] text-[var(--text-secondary)]">끄면 위쪽의 이론 단추와 복습에서 사라집니다. 푼 기록은 남습니다.</small></span>
                <input
                  type="checkbox"
                  checked={settings.showTheory !== false}
                  onChange={(e) => onUpdateSettings({ showTheory: e.target.checked })}
                  className="w-4 h-4 accent-sky-400"
                />
              </label>
            </div>
          </section>

          {/* 지금 버전. Safari와 홈 화면 앱을 나란히 열어 번호를 견준다. */}
          <section aria-label="지금 버전" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div data-guide="set-version" className="min-w-0 flex-1 basis-52 space-y-1">
              <p className="m-0 text-sm font-bold">지금 버전 {versionText()}</p>
              <p className="m-0 text-xs text-[var(--text-secondary)]">{updateText[updateState]} Safari와 홈 화면 앱은 저장 공간이 달라 따로 바뀝니다.</p>
            </div>
            <button data-guide="set-update" type="button" onClick={onRefreshApp} title="새 버전 설치를 확인한 뒤 앱을 다시 엽니다"
              className="flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]">
              <RefreshCw className="h-3.5 w-3.5 text-amber-400" /><span>최신 버전 새로고침</span>
            </button>
          </section>

          {/* 3. 개인정보 보호 & 데이터 백업/복원 */}
          <section className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>100% 로컬 실행 · 데이터 백업 및 복원</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed">
                모든 코드는 기기 내부에만 저장됩니다. iPadOS 정책상 <strong>Safari</strong>와{' '}
                <strong>홈 화면 웹앱</strong>의 저장소는 서로 분리되어 있으므로, 웹앱을 새로 추가하거나 기기를 옮길 때{' '}
                <strong>전체 백업 (ZIP)</strong>으로 저장한 뒤 <strong>백업 불러오기 (ZIP)</strong>로 복원하세요. 두 기기에서 따로 쓴 작업은 불러올 때 <strong>이 기기에 합치기</strong>를 고르면 더할 수 있습니다.
                전체 ZIP에는 설정, 표준 입력, 테스트 케이스, 열린 탭, 화면 배치, 학습 진도, 오답 노트, 학습 목표와 일별 기록, 문법 학습 기록, 모의시험 결과, 내 문제, CS 이론 기록, 교재와 SQL 실습 자료도 들어갑니다. 받은 패키지와 변경 이력은 넣지 않습니다. 공유 전에 학습 입력과 완료 날짜, 이전 오답을 확인하세요.
                전체 복원 직전의 작업 사본 한 개를 이 기기에서 다시 열 수 있습니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button data-guide="set-backup"
                type="button"
                onClick={onExportAllBackup}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shrink-0"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>전체 백업 (ZIP)</span>
              </button>
              <button data-guide="set-restore"
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 font-semibold text-xs shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>백업 불러오기 (ZIP)</span>
              </button>
              <button data-guide="set-previous" type="button" onClick={onOpenPrevious}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-semibold">
                <Archive className="w-3.5 h-3.5" />
                <span>복원 전 사본 열기</span>
              </button>
              <input
                ref={backupInputRef}
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportBackupZip(file);
                  e.target.value = '';
                }}
              />
            </div>
          </section>

          {/* 4. 오픈소스 라이선스 */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">사용된 오픈소스 라이브러리</h3>
            <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden text-[11px]">
              {OPEN_SOURCE_LICENSES.map((lib) => (
                <div
                  key={lib.name}
                  className="flex items-center justify-between px-3 py-1.5 border-b last:border-b-0 border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                >
                  <span className="font-medium text-[var(--text-primary)]">{lib.name}</span>
                  <span className="text-[var(--text-muted)]">
                    {lib.purpose} · <strong className="text-sky-400">{lib.license}</strong>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
