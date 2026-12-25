import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessoryBar } from './components/AccessoryBar';
import { BottomPanel } from './components/BottomPanel';
import { DialogModal, type DialogRequest } from './components/DialogModal';
import { EditorPane, type EditorPaneHandle } from './components/EditorPane';
import { InstallBanner } from './components/InstallBanner';
import { LearningPanel } from './components/LearningPanel';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { RestoreDialog } from './components/RestoreDialog';
import { SavePanel } from './components/SavePanel';
import { SaveIndicator, SaveWarning } from './components/SaveIndicator';
import { StatusBar } from './components/StatusBar';
import { TopBar } from './components/TopBar';
import { TraceVisualizer } from './components/TraceVisualizer';
import { useGrading } from './grading/useGrading';
import { useExecution } from './engines/useExecution';
import {
  exportProjectAsZip,
  exportSingleFile,
} from './storage/backup';
import { ProjectPathError } from './storage/projectPaths';
import { useWorkspace } from './storage/useWorkspace';
import type {
  BottomTab,
  Diagnostic,
  FullscreenMode,
  Language,
  RightPanelMode,
  SidebarTab,
} from './types/ide';
import { formatCode } from './utils/formatter';
import {
  forceRefreshAppShell,
  isIPadOrTouchDevice,
  isStandaloneMode,
  useVisualViewport,
} from './utils/pwa';

export function App() {
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const clearToastTimer = useCallback(() => {
    if (toastTimer.current !== undefined) {
      window.clearTimeout(toastTimer.current);
      toastTimer.current = undefined;
    }
  }, []);
  useEffect(() => clearToastTimer, [clearToastTimer]);

  const showToast = useCallback((msg: string | null) => {
    clearToastTimer();
    setToast(msg);
    if (msg === null) return;
    toastTimer.current = window.setTimeout(() => {
      toastTimer.current = undefined;
      setToast((prev) => (prev === msg ? null : prev));
    }, /^(주의|저장 실패|복원 실패|ZIP 복원 실패)/.test(msg) ? 8000 : 2600);
  }, [clearToastTimer]);

  const {
    dailyLog, setDailyLog, notebook, setNotebook, learningProgress, setLearningProgress, selectedTopicId, setSelectedTopicId,
    recoverCopy, saveStatus, hydrated, restoring, restoreLock, editorKey, projects, files, activeProjectId, setActiveProjectId,
    activeFile, activeFileId, openFiles, recentFileIds, language, setLanguage, settings,
    stdin, setStdin, testCases, setTestCases, selectFile, changeContent, createProject,
    exportBackup, prepareImport, saveLearningFile, handleSave, handleUpdateSettings, handleCloseTab,
    handleSelectLanguage, handleCreateNode, handleRenameNode, handleMoveNode, handleDeleteNode,
    handleRenameProject, handleDeleteProject, handleImportFiles, layout,
  } = useWorkspace(showToast);
  const {
    sidebarOpen, setSidebarOpen, sidebarWidth, setSidebarWidth, rightPanelOpen, setRightPanelOpen,
    rightPanelWidth, setRightPanelWidth, portraitVizHeight, setPortraitVizHeight,
    bottomCollapsed, setBottomCollapsed, bottomHeight, setBottomHeight, resizingAxis, setResizingAxis,
  } = layout;

  // 레이아웃 상태
  const viewport = useVisualViewport();
  const isCompact = viewport.width < 768;
  const isNarrowSidebar = viewport.width < 960;
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('explorer');
  const [rightPanelMode, setRightPanelMode] = useState<RightPanelMode>('trace');
  const [bottomTab, setBottomTab] = useState<BottomTab>('output');
  const [fullscreen, setFullscreen] = useState<FullscreenMode>('none');
  const [saveOpen, setSaveOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof prepareImport>>>();
  const readingBackup = useRef(false);
  const [dialog, setDialog] = useState<DialogRequest | null>(null);

  const { grade, testResults, clearResults, loadPractice, addCase, updateCase, deleteCase } =
    useGrading(testCases, setTestCases, showToast);
  const {
    pythonEngine, cEngine, isOnline, jobKind, getJobKind, isRunning, isTracing, isRunningTests,
    execResult, traceResult, traceStepIdx, setTraceStepIdx,
    runPractice, runPracticeOutput, handleRun, handleTrace, handleRunAllTestCases, handleStop, handleResetWorker,
    handleDownloadEngine, handleClearReinstallEngine, clearTrace, clearOutput: clearExecution,
  } = useExecution({
    activeFile, files, language, stdin, settings, grade, hydrated, restoreLock,
    blocked: Boolean(dialog || preview) || settingsOpen || saveOpen,
    setLanguage, setBottomTab, setBottomCollapsed, setRightPanelOpen, setRightPanelMode, showToast,
  });

  const clearOutput = useCallback(() => {
    clearExecution();
    clearResults();
  }, [clearExecution, clearResults]);

  const [cursor, setCursor] = useState({ line: 1, col: 1 });

  const [standalone] = useState(() => isStandaloneMode());
  const [touchDevice] = useState(() => isIPadOrTouchDevice());
  const [dismissInstallBanner, setDismissInstallBanner] = useState(() => {
    try {
      return localStorage.getItem('cs_dismiss_install') === '1';
    } catch {
      return false;
    }
  });

  const editorRef = useRef<EditorPaneHandle | null>(null);

  const activeTraceLine = useMemo(() => {
    if (!rightPanelOpen || rightPanelMode !== 'trace' || !traceResult?.steps.length) {
      return null;
    }
    const step = traceResult.steps[traceStepIdx];
    return step ? step.line : null;
  }, [rightPanelOpen, rightPanelMode, traceResult, traceStepIdx]);

  // 파일 선택 시 탭 열기 및 언어 자동 맞춤
  const handleSelectFile = useCallback(
    (fileId: string) => {
      if (!selectFile(fileId)) return;
      clearTrace();
      if (isCompact) setSidebarOpen(false);
    },
    [selectFile, isCompact, setSidebarOpen, clearTrace]
  );

  const handleChangeContent = useCallback((fileId: string, content: string) => {
    if (changeContent(fileId, content)) clearTrace();
  }, [changeContent, clearTrace]);

  // 코드 자동 정렬
  const handleFormat = useCallback(() => {
    if (!activeFile) return;
    const lang: Language = activeFile.name.endsWith('.py') ? 'python' : 'c';
    const formatted = formatCode(activeFile.content, lang, settings.tabSize);
    handleChangeContent(activeFile.id, formatted);
    showToast('코드를 정리했습니다.');
  }, [activeFile, settings.tabSize, handleChangeContent, showToast]);

  const handleCreateProject = useCallback((name: string) => {
    setSidebarTab('explorer');
    return createProject(name);
  }, [createProject]);

  const handleExportProjectZip = useCallback(
    async (projectId: string) => {
      const proj = projects.find((p) => p.id === projectId);
      if (!proj) return;
      const pFiles = files.filter((f) => f.projectId === projectId);
      try {
        await exportProjectAsZip(proj, pFiles);
        showToast(`"${proj.name}" ZIP 다운로드를 요청했습니다. 파일을 확인하세요.`);
      } catch (error) {
        const reason = error instanceof ProjectPathError ? error.message : '프로젝트 ZIP을 만들지 못했습니다.';
        showToast(`주의 · ${reason} 설정에서 전체 백업 (ZIP)을 시도하세요.`);
      }
    },
    [projects, files, showToast]
  );

  const handleImportProjectZip = useCallback(async (file?: File) => {
    if (readingBackup.current || restoreLock.current) return;
    readingBackup.current = true;
    try {
      const imported = await prepareImport(file);
      if (imported) setPreview(imported);
    } catch (err) {
      const message = err instanceof Error ? err.message : '알 수 없는 오류';
      showToast(file ? 'ZIP 복원 실패 · ' + message : '주의 · ' + message);
    } finally {
      readingBackup.current = false;
    }
  }, [prepareImport, showToast]);

  const confirmRestore = async () => {
    if (!preview || restoreLock.current) return;
    setPreview(undefined);
    if (getJobKind()) {
      showToast('실행이나 채점을 중단한 뒤 다시 복원해 주세요.');
      return;
    }
    if (!(await preview.restore())) return;
    clearTrace();
    clearOutput();
    setSidebarTab('explorer');
    setSettingsOpen(false);
    setFullscreen('none');
  };

  // 학습 모드 예제/연습 코드를 사용자 프로젝트로 복사
  const handleCopyLearningToEditor = useCallback(
    async (
      code: string,
      lang: Language,
      filename: string,
      sampleInput?: string,
      expectedOutput?: string
    ) => {
      if (getJobKind() === 'tests') {
        showToast('채점이 끝난 뒤 예제를 복사해 주세요.');
        return;
      }
      if (!(await saveLearningFile(code, lang, filename))) return;
      clearTrace();
      if (sampleInput !== undefined) setStdin(sampleInput);
      if (sampleInput !== undefined && expectedOutput !== undefined) {
        loadPractice(sampleInput, expectedOutput);
        setBottomCollapsed(false);
        setBottomTab('tests');
      }
      if (fullscreen === 'visualizer') setFullscreen('none');
      showToast(`"${filename}"을(를) 편집기로 복사했습니다. 자유롭게 수정 후 실행해 보세요!`);
    },
    [saveLearningFile, fullscreen, showToast, setStdin, loadPractice, setBottomCollapsed, getJobKind, clearTrace]
  );

  // 문서가 실제로 바뀐 뒤에만 이동한다. 지연 시간으로 탭 전환 완료를 추측하지 않는다.
  const [jump, setJump] = useState<Diagnostic | null>(null);
  const handleJumpToDiagnostic = useCallback((d: Diagnostic) => {
    const target = files.find(f => f.type === 'file' && f.id === d.fileId);
    if (!target) {
      showToast('오류 파일을 특정할 수 없습니다. 경로를 확인하고 다시 실행해 주세요.');
      return;
    }
    if (target.id !== activeFileId) handleSelectFile(target.id);
    setJump(d);
  }, [files, activeFileId, handleSelectFile, showToast]);

  useEffect(() => {
    if (!jump) return;
    if (activeFileId === jump.fileId) editorRef.current?.jumpToLine(jump.line);
    setJump(null);
  }, [jump, activeFileId]);

  // 전역 외장 키보드 단축키 (VS Code 호환)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (restoreLock.current) { e.preventDefault(); return; }
      if (preview) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setPreview(undefined);
        }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') e.preventDefault();
        return;
      }
      if (dialog || e.defaultPrevented) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (saveOpen) {
        if (mod && key === 's') {
          e.preventDefault();
          if (!e.repeat) void handleSave();
        }
        return;
      }
      if (mod && e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) void handleTrace();
      } else if (mod && !e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) void handleRun();
      } else if (mod && key === 's') {
        e.preventDefault();
        void handleSave();
      } else if (mod && !e.shiftKey && key === 'b') {
        e.preventDefault();
        setSidebarOpen((v) => !v);
      } else if (mod && !e.shiftKey && key === 'j') {
        e.preventDefault();
        setBottomCollapsed((v) => !v);
      } else if (mod && e.shiftKey && key === 'v') {
        e.preventDefault();
        setRightPanelOpen((v) => !v);
      } else if (e.key === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
        } else if (getJobKind()) {
          handleStop();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, dialog, preview, settingsOpen, saveOpen, handleRun, handleTrace, handleStop, getJobKind]);

  // 터치(iPad) + 트랙패드/마우스 모두 부드럽게 작동하는 패널 리사이즈 핸들러
  const startResize = (
    axis: 'sidebar' | 'right' | 'bottom' | 'portraitViz',
    startEvent: React.PointerEvent<HTMLDivElement>
  ) => {
    startEvent.preventDefault();
    const targetEl = startEvent.currentTarget;
    try {
      targetEl.setPointerCapture(startEvent.pointerId);
    } catch {
      // 일부 브라우저 무시
    }
    setResizingAxis(axis);

    const startX = startEvent.clientX;
    const startY = startEvent.clientY;
    const initSidebar = sidebarWidth;
    const initRight = rightPanelWidth;
    const initBottom = bottomHeight;
    const initPortraitViz = portraitVizHeight;

    const onMove = (ev: PointerEvent) => {
      if (axis === 'sidebar') {
        const maxSide = Math.min(420, Math.round(viewport.width * 0.42));
        setSidebarWidth(Math.max(170, Math.min(maxSide, initSidebar + (ev.clientX - startX))));
      } else if (axis === 'right') {
        const maxRight = Math.max(300, viewport.width - (sidebarOpen && !isNarrowSidebar ? sidebarWidth : 0) - 220);
        setRightPanelWidth(Math.max(240, Math.min(maxRight, initRight - (ev.clientX - startX))));
      } else if (axis === 'portraitViz') {
        const maxH = Math.max(220, Math.round(viewport.height * 0.72));
        setPortraitVizHeight(Math.max(160, Math.min(maxH, initPortraitViz - (ev.clientY - startY))));
      } else {
        const maxBottom = Math.max(180, Math.round(viewport.height * 0.6));
        setBottomHeight(Math.max(96, Math.min(maxBottom, initBottom - (ev.clientY - startY))));
      }
    };
    const onUp = () => {
      setResizingAxis(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const activeEngineStatus = language === 'python' ? pythonEngine : cEngine;
  const showAccessory = settings.showAccessoryBar === 'always';

  const handleBackup = async () => {
    try {
      await exportBackup();
      showToast('전체 백업 ZIP 다운로드를 요청했습니다. 파일을 확인하세요.');
    } catch {
      showToast('주의 · ZIP을 만들지 못했습니다. 중요한 파일은 개별로 내보내세요.');
    }
  };

  const workspace = (
    <div
      inert={restoring || !hydrated}
      className="flex flex-col w-full overflow-hidden bg-[var(--bg-root)] text-[var(--text-primary)]"
      style={{ height: `${viewport.height}px` }}
    >
      {/* 일반 브라우저 접속 시 홈 화면 설치 안내 배너 */}
      {!standalone && !dismissInstallBanner && (
        <InstallBanner
          onDismiss={() => {
            setDismissInstallBanner(true);
            try {
              localStorage.setItem('cs_dismiss_install', '1');
            } catch {
              // 무시
            }
          }}
        />
      )}

      {/* 상단 툴바 */}
      <TopBar
        language={language}
        isRunning={isRunning}
        isTracing={isTracing}
        isRunningTests={isRunningTests}
        theme={settings.theme}
        sidebarOpen={sidebarOpen}
        rightPanelOpen={rightPanelOpen}
        rightPanelMode={rightPanelMode}
        activeEngineStatus={activeEngineStatus}
        onSelectLanguage={handleSelectLanguage}
        onRun={handleRun}
        onStop={handleStop}
        onTrace={handleTrace}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onToggleRightPanel={() => setRightPanelOpen((v) => !v)}
        onOpenLearningMode={() => {
          setRightPanelMode('learning');
          setRightPanelOpen(true);
          setSidebarTab('learning');
          if (fullscreen === 'editor') setFullscreen('none');
          if (!isNarrowSidebar) setSidebarOpen(true);
          else setSidebarOpen(false);
        }}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* 메인 IDE 워크스페이스 (가로 화면은 좌우 분할, 좁은 세로 화면은 상하 분할 + 드래그 크기 조절) */}
      <div
        className={`relative flex flex-1 min-h-0 overflow-hidden ${
          isCompact ? 'flex-col' : 'flex-row'
        }`}
      >
        {/* 좌측 사이드바 */}
        {sidebarOpen && fullscreen === 'none' && (
          <>
            {isNarrowSidebar && (
              <div
                className="fixed inset-0 z-30 bg-black/50"
                onClick={() => setSidebarOpen(false)}
              />
            )}
            <div
              style={{ width: isNarrowSidebar ? Math.min(300, viewport.width * 0.82) : sidebarWidth }}
              className={
                isNarrowSidebar
                  ? 'fixed inset-y-0 left-0 z-40 shadow-2xl pt-[env(safe-area-inset-top)]'
                  : 'shrink-0 h-full min-h-0'
              }
            >
              <Sidebar
                tab={sidebarTab}
                language={language}
                projects={projects}
                activeProjectId={activeProjectId}
                files={files}
                activeFileId={activeFileId}
                recentFileIds={recentFileIds}
                selectedTopicId={selectedTopicId}
                learningProgress={learningProgress}
                onChangeTab={setSidebarTab}
                onSelectProject={(pid) => {
                  setActiveProjectId(pid);
                  setSidebarTab('explorer');
                  const first = files.find((f) => f.projectId === pid && f.type === 'file');
                  if (first) handleSelectFile(first.id);
                }}
                onCreateProject={handleCreateProject}
                onRenameProject={handleRenameProject}
                onDeleteProject={handleDeleteProject}
                onSelectFile={handleSelectFile}
                onCreateNode={handleCreateNode}
                onRenameNode={handleRenameNode}
                onMoveNode={handleMoveNode}
                onDeleteNode={handleDeleteNode}
                onImportFiles={handleImportFiles}
                onExportFile={exportSingleFile}
                onExportProjectZip={handleExportProjectZip}
                onImportProjectZip={handleImportProjectZip}
                onSelectLearningTopic={(tid) => {
                  setSelectedTopicId(tid);
                  setRightPanelMode('learning');
                  setRightPanelOpen(true);
                  if (isNarrowSidebar) setSidebarOpen(false);
                }}
                onOpenDialog={setDialog}
              />
            </div>

            {!isNarrowSidebar && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="사이드바 너비 조절"
                onPointerDown={(e) => startResize('sidebar', e)}
                className={`touch-none select-none w-3 cursor-col-resize flex items-center justify-center shrink-0 transition-colors ${
                  resizingAxis === 'sidebar'
                    ? 'bg-sky-500/30'
                    : 'bg-[var(--bg-root)] hover:bg-sky-500/15'
                }`}
              >
                <div className="w-1 h-10 rounded-full bg-[var(--border-strong)]" />
              </div>
            )}
          </>
        )}

        {/* 중앙: 코드 에디터 + 보조 키 바 + 하단 패널 */}
        {fullscreen !== 'visualizer' && (
          <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-hidden">
              <EditorPane
                key={editorKey}
                ref={editorRef}
                openFiles={openFiles}
                activeFile={activeFile}
                language={language}
                theme={settings.theme}
                fontSize={settings.fontSize}
                tabSize={settings.tabSize}
                wordWrap={settings.wordWrap}
                diagnostics={execResult?.diagnostics || []}
                activeTraceLine={activeTraceLine}
                isFullscreen={fullscreen === 'editor'}
                onSelectTab={handleSelectFile}
                onCloseTab={handleCloseTab}
                onChangeContent={handleChangeContent}
                onCursorChange={(line, col) => setCursor({ line, col })}
                onFormat={handleFormat}
                onRunShortcut={handleRun}
                onTraceShortcut={handleTrace}
                onChangeFontSize={(delta) =>
                  handleUpdateSettings({
                    fontSize: Math.max(12, Math.min(24, settings.fontSize + delta)),
                  })
                }
                onToggleFullscreen={() =>
                  setFullscreen((f) => (f === 'editor' ? 'none' : 'editor'))
                }
              />
            </div>

            {/* iPad 가상 키보드 보조 입력 바 */}
            {showAccessory && (
              <AccessoryBar
                language={language}
                tabSize={settings.tabSize}
                onInsert={(txt) => editorRef.current?.insertText(txt)}
                onMoveCursor={(d) => editorRef.current?.moveCursor(d)}
                onUndo={() => editorRef.current?.undo()}
                onRedo={() => editorRef.current?.redo()}
                onSearch={() => editorRef.current?.openSearch()}
              />
            )}

            {/* 하단 입출력 패널 (터치 드래그로 높이 조절 가능) */}
            {fullscreen === 'none' && !viewport.keyboardOpen && (
              <>
                {!bottomCollapsed && (
                  <div
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="하단 출력 패널 높이 조절"
                    onPointerDown={(e) => startResize('bottom', e)}
                    className={`touch-none select-none h-3 cursor-row-resize flex items-center justify-center shrink-0 transition-colors ${
                      resizingAxis === 'bottom'
                        ? 'bg-sky-500/30'
                        : 'bg-[var(--bg-root)] hover:bg-sky-500/15'
                    }`}
                  >
                    <div className="h-1 w-12 rounded-full bg-[var(--border-strong)]" />
                  </div>
                )}
                <div
                  style={{ height: bottomCollapsed ? 36 : bottomHeight }}
                  className="shrink-0 min-h-0 overflow-hidden"
                >
                  <BottomPanel
                    tab={bottomTab}
                    collapsed={bottomCollapsed}
                    stdin={stdin}
                    language={language}
                    isRunning={isRunning}
                    isTracing={isTracing}
                    isRunningTests={isRunningTests}
                    result={execResult}
                    traceResult={traceResult}
                    engineStatus={activeEngineStatus}
                    testCases={testCases}
                    testResults={testResults}
                    onChangeTab={setBottomTab}
                    onToggleCollapse={() => setBottomCollapsed((c) => !c)}
                    onChangeStdin={setStdin}
                    onClearOutput={clearOutput}
                    onJumpToDiagnostic={handleJumpToDiagnostic}
                    onResetEngine={() => handleResetWorker(language)}
                    onAddTestCase={addCase}
                    onUpdateTestCase={updateCase}
                    onDeleteTestCase={deleteCase}
                    onRunAllTestCases={handleRunAllTestCases}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* 우측(가로) 또는 하단(세로): 실행 시뮬레이션 / 학습 패널 (드래그 크기 조절 지원) */}
        {rightPanelOpen && fullscreen !== 'editor' && (
          <>
            {fullscreen === 'none' && !isCompact && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="에디터와 시각화 패널 비율 조절"
                onPointerDown={(e) => startResize('right', e)}
                className={`touch-none select-none w-3 cursor-col-resize flex items-center justify-center shrink-0 transition-colors ${
                  resizingAxis === 'right'
                    ? 'bg-sky-500/30'
                    : 'bg-[var(--bg-root)] hover:bg-sky-500/15'
                }`}
              >
                <div className="w-1 h-12 rounded-full bg-[var(--border-strong)]" />
              </div>
            )}
            {fullscreen === 'none' && isCompact && (
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label="에디터와 시각화 패널 높이 조절"
                onPointerDown={(e) => startResize('portraitViz', e)}
                className={`touch-none select-none h-3.5 cursor-row-resize flex items-center justify-center shrink-0 border-t border-[var(--border-subtle)] transition-colors ${
                  resizingAxis === 'portraitViz'
                    ? 'bg-sky-500/30'
                    : 'bg-[var(--bg-root)] hover:bg-sky-500/15'
                }`}
              >
                <div className="h-1 w-14 rounded-full bg-[var(--border-strong)]" />
              </div>
            )}
            <div
              style={
                fullscreen === 'visualizer'
                  ? { width: '100%', height: '100%' }
                  : isCompact
                    ? { width: '100%', height: portraitVizHeight,
                        maxHeight: rightPanelMode === 'learning' ? 'calc(100% - 12px)' : undefined }
                    : { width: rightPanelWidth }
              }
              className={
                fullscreen === 'visualizer'
                  ? 'flex-1 h-full min-h-0'
                  : isCompact
                    ? 'shrink-0 min-h-0 overflow-hidden'
                    : 'shrink-0 h-full min-h-0 overflow-hidden'
              }
            >
              {rightPanelMode === 'trace' ? (
                <TraceVisualizer
                  language={language}
                  sourceCode={activeFile?.content || ''}
                  isTracing={isTracing}
                  busy={jobKind !== null}
                  traceResult={traceResult}
                  currentStepIndex={traceStepIdx}
                  isFullscreen={fullscreen === 'visualizer'}
                  onChangeStep={setTraceStepIdx}
                  onRunTrace={handleTrace}
                  onToggleFullscreen={() =>
                    setFullscreen((f) => (f === 'visualizer' ? 'none' : 'visualizer'))
                  }
                />
              ) : (
                <LearningPanel
                  key={String(hydrated) + '-' + editorKey}
                  dailyLog={dailyLog}
                  setDailyLog={hydrated && !restoring ? setDailyLog : undefined}
                  notebook={notebook}
                  setNotebook={hydrated && !restoring ? setNotebook : undefined}
                  stopPractice={jobKind === 'practice' ? handleStop : undefined}
                  progress={learningProgress}
                  setProgress={hydrated && !restoring ? setLearningProgress : undefined}
                  runPractice={runPractice}
                  runPracticeOutput={runPracticeOutput}
                  busy={jobKind !== null}
                  existingNames={files.map(f => f.name)}
                  topicId={selectedTopicId}
                  isFullscreen={fullscreen === 'visualizer'}
                  onSelectTopic={setSelectedTopicId}
                  onCopyToEditor={handleCopyLearningToEditor}
                  onToggleFullscreen={() =>
                    setFullscreen((f) => (f === 'visualizer' ? 'none' : 'visualizer'))
                  }
                />
              )}
            </div>
          </>
        )}
      </div>

      <SaveWarning status={saveStatus} onRetry={handleSave} onBackup={handleBackup} />
      {/* 최하단 상태 표시줄 */}
      {!viewport.keyboardOpen && (
        <StatusBar
          language={language}
          isRunning={isRunning}
          isTracing={isTracing}
          isRunningTests={isRunningTests}
          isOnline={isOnline}
          isStandalone={standalone}
          cursor={cursor}
          pythonEngine={pythonEngine}
          cEngine={cEngine}
          onOpenSettings={() => setSettingsOpen(true)}
        >
          <SaveIndicator status={saveStatus} onOpen={() => setSaveOpen(true)} />
        </StatusBar>
      )}

      {saveOpen && (
        <SavePanel status={saveStatus} file={activeFile} running={!!jobKind}
          onClose={() => setSaveOpen(false)} onSave={handleSave} onBackup={handleBackup}
          onRecover={async point => {
            if (getJobKind() || !await recoverCopy(point)) return;
            clearTrace();
            clearOutput();
            setSaveOpen(false);
          }} />
      )}

      {/* 설정 및 오프라인 엔진 관리 모달 */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        pythonEngine={pythonEngine}
        cEngine={cEngine}
        isStandalone={standalone}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onDownloadEngine={handleDownloadEngine}
        onClearReinstallEngine={handleClearReinstallEngine}
        onResetWorker={handleResetWorker}
        onExportAllBackup={handleBackup}
        onImportBackupZip={handleImportProjectZip}
        onOpenPrevious={() => handleImportProjectZip()}
        onRefreshApp={async () => {
          if (!navigator.onLine) {
            showToast('오프라인 상태입니다. 와이파이 연결 후 업데이트해 주세요.');
            return;
          }
          showToast('최신 버전을 불러오는 중입니다...');
          try {
            await forceRefreshAppShell();
          } catch {
            showToast('주의 · 업데이트를 확인하지 못했습니다. 연결과 저장 공간을 확인하고 다시 시도하세요.');
          }
        }}
        onOpenDialog={setDialog}
      />

      {preview && <RestoreDialog imported={preview.imported} previous={preview.previous}
        onClose={() => setPreview(undefined)} onConfirm={confirmRestore} />}

      {/* 커스텀 앱 내 다이얼로그 모달 (prompt/confirm/폴더 선택 대체) */}
      <DialogModal dialog={dialog} onClose={() => setDialog(null)} />

      {/* 알림 토스트 */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[75] w-max max-w-[92vw] px-4 py-2 rounded-xl bg-slate-900/95 text-slate-100 border border-sky-400/40 shadow-xl text-xs font-medium pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );

  return (
    <>
      {workspace}
      {restoring && (
        <div role="status" className="fixed inset-0 z-[80] grid place-items-center bg-black/70 text-white">
          전체 백업을 저장하고 있습니다. 잠시 기다려 주세요.
        </div>
      )}
    </>
  );
}

export default App;
