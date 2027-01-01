import { showJavaScript } from '../engines/shown';
import {
  Activity,
  BookOpen,
  CircleHelp,
  Maximize,
  Moon,
  PanelLeft,
  PanelRight,
  Play,
  Settings,
  Square,
  Sun,
} from 'lucide-react';
import type { EngineStatus, Language, RightPanelMode, Space } from '../types/ide';
import { canUseFullscreen } from '../utils/pwa';

const shortName = { python: 'Py', c: 'C17', javascript: 'JS' };

interface TopBarProps {
  space: Space;
  /** 이론을 숨겼으면 없다. 공간을 고르는 단추도 나오지 않는다. */
  onChangeSpace?: (space: Space) => void;
  language: Language;
  isRunning: boolean;
  isTracing: boolean;
  isRunningTests: boolean;
  theme: 'dark' | 'light';
  sidebarOpen: boolean;
  rightPanelOpen: boolean;
  rightPanelMode: RightPanelMode;
  activeEngineStatus: EngineStatus;
  onSelectLanguage: (lang: Language) => void;
  onRun: () => void;
  onStop: () => void;
  onTrace: () => void;
  onToggleSidebar: () => void;
  onToggleRightPanel: () => void;
  onOpenLearningMode: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
}

export function TopBar({
  space,
  onChangeSpace,
  language,
  isRunning,
  isTracing,
  isRunningTests,
  theme,
  sidebarOpen,
  rightPanelOpen,
  rightPanelMode,
  activeEngineStatus,
  onSelectLanguage,
  onRun,
  onStop,
  onTrace,
  onToggleSidebar,
  onToggleRightPanel,
  onOpenLearningMode,
  onToggleTheme,
  onOpenSettings,
  onOpenHelp,
}: TopBarProps) {
  const busy = isRunning || isTracing || isRunningTests, coding = space === 'code';

  const handleNativeFullscreen = () => {
    if (!canUseFullscreen()) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  return (
    <header data-help-zone="top" data-space={space} data-split={!!onChangeSpace || undefined} className="app-toolbar ide-chrome safe-top flex items-center justify-between gap-2 px-2.5 pb-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] shrink-0">
      {/* 왼쪽 목록 여닫기와 이름. 공간을 고르는 단추는 어느 화면에서나 바로 옆에 있다. */}
      <div className="toolbar-brand flex shrink-0 items-center gap-2">
        {coding && <button data-help="toggle"
          type="button"
          onClick={onToggleSidebar}
          aria-label="사이드바 열기/닫기"
          className={`p-2 rounded-lg transition-colors ${
            sidebarOpen
              ? 'bg-[var(--bg-elevated)] text-[var(--accent)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>}

        <div className="hidden md:flex items-center gap-1.5 pr-1">
          <svg className="h-7 w-7 shrink-0" viewBox="0 0 192 192" aria-hidden><rect width="192" height="192" rx="43" fill="#0f766e" /><path d="M50 62l34 34-34 34M102 132h40" fill="none" stroke="#fff" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="app-name font-bold text-sm tracking-tight text-[var(--text-primary)]">
            합격 실습실
          </span>
        </div>

      </div>

      {onChangeSpace && <div data-help="space" role="group" aria-label="공간" className="toolbar-space">
        {([['code', '코딩'], ['theory', '이론']] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={space === id} onClick={() => onChangeSpace(id)}>{name}</button>)}
      </div>}

      <div className="toolbar-language">
        {/* 언어 선택 세그먼트 */}
        {coding && <div data-help="language"
          className="flex shrink-0 items-center whitespace-nowrap p-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          role="group"
          aria-label="프로그래밍 언어 선택"
        >
          <button
            type="button"
            onClick={() => onSelectLanguage('python')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
              language === 'python'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Python<span className="lang-version"> 3</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectLanguage('c')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
              language === 'c'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            C17
          </button>
          {showJavaScript && <button
            type="button"
            onClick={() => onSelectLanguage('javascript')}
            aria-label="JavaScript"
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
              language === 'javascript'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            JS
          </button>}
        </div>}
      </div>

      {/* 중앙: 실행 / 중단 / 실행 추적 / 학습 모드 */}
      {(coding || busy) && <div className="toolbar-actions flex items-center gap-1.5">
        {!busy ? (
          <button data-help="run"
            type="button"
            onClick={onRun}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-semibold text-xs shadow-sm transition-all"
            title="코드 실행 (Cmd/Ctrl+Enter)"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>실행</span>
          </button>
        ) : (
          <button data-help="run"
            type="button"
            onClick={onStop}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 active:scale-95 text-white font-semibold text-xs shadow-sm transition-all animate-pulse"
            title={isRunningTests ? '채점 중단' : '실행 강제 중단'}
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>중단</span>
          </button>
        )}

        {coding && <><button data-help="trace"
          type="button"
          onClick={onTrace}
          aria-label="실행 추적"
          disabled={busy}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs border transition-all disabled:opacity-50 ${
            rightPanelOpen && rightPanelMode === 'trace'
              ? 'bg-sky-500/20 border-sky-400/60 text-sky-400'
              : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
          title="실제 코드 실행 과정 단계별 추적"
        >
          <Activity className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">실행 추적</span>
        </button>

        <button data-help="learn"
          type="button"
          onClick={onOpenLearningMode}
          aria-label="학습 모드"
          aria-pressed={rightPanelOpen && rightPanelMode !== 'trace'}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs border transition-all ${
            rightPanelOpen && rightPanelMode !== 'trace'
              ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-400'
              : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
          title="자료구조·알고리즘 학습 모드"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">학습 모드</span>
        </button></>}
      </div>}

      {/* 우측: 엔진 상태 + 우측패널 + 테마 + 전체화면 + 설정 */}
      <div className="toolbar-settings flex items-center gap-1">
        {coding && <button
          type="button"
          onClick={onOpenHelp}
          aria-label="사용법"
          title="화면의 단추마다 설명 보기"
          className="flex items-center gap-1 p-2 rounded-lg text-xs font-semibold text-[var(--text-primary)] bg-amber-500/15 border border-amber-500/50 hover:bg-amber-500/25"
        >
          <CircleHelp className="w-4 h-4" />
          <span className="hidden lg:inline">사용법</span>
        </button>}
        {coding && <button data-help="engine"
          type="button"
          onClick={onOpenSettings}
          title="실행 엔진 및 오프라인 캐시 관리"
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              activeEngineStatus.cached
                ? 'bg-emerald-400'
                : activeEngineStatus.state === 'downloading' ||
                    activeEngineStatus.state === 'initializing'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-slate-400'
            }`}
          />
          <span>
            {activeEngineStatus.state === 'downloading'
              ? `엔진 다운로드 ${activeEngineStatus.progress}%`
              : activeEngineStatus.cached
                ? `${shortName[language]} 오프라인 준비`
                : `${shortName[language]} 미캐시`}
          </span>
        </button>}

        {coding && <button data-help="view"
          type="button"
          onClick={onToggleRightPanel}
          aria-label="시각화 패널 열기/닫기"
          className={`p-2 rounded-lg transition-colors ${
            rightPanelOpen
              ? 'bg-[var(--bg-elevated)] text-[var(--accent)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <PanelRight className="w-4 h-4" />
        </button>}

        <button data-help="view"
          type="button"
          onClick={onToggleTheme}
          aria-label="다크/라이트 테마 전환"
          className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {canUseFullscreen() && (
          <button data-help="view"
            type="button"
            onClick={handleNativeFullscreen}
            aria-label="전체 화면 전환"
            className="hidden sm:flex p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <Maximize className="w-4 h-4" />
          </button>
        )}

        <button data-help="settings"
          type="button"
          onClick={onOpenSettings}
          aria-label="설정 및 엔진 관리"
          className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
