import { allLanguages, extensionOf, languageOf, runnableLanguage, shownLanguage } from './engines/languages';
import { showJavaScript } from './engines/shown';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessoryBar } from './components/AccessoryBar';
import { BottomPanel } from './components/BottomPanel';
import { DialogModal, type DialogRequest } from './components/DialogModal';
import { EditorPane, type EditorPaneHandle } from './components/EditorPane';
import { InstallBanner } from './components/InstallBanner';
import { UpdateBar } from './components/UpdateBar';
import { leavePlace, takePlace } from './utils/returnPlace';
import { firstGrammarView, GrammarPanel } from './components/GrammarPanel';
import type { Draft } from './components/GrammarQuestion';
import { recordAnswer, solvedByDay, visitTopic } from './learning/grammar/records';
import { languageOf as grammarLanguageOf, partnerOf } from './learning/grammar/topics';
import { LearningPanel } from './components/LearningPanel';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import type { StudyField } from './components/SidebarLearning';
import { HubList, HubTabs } from './components/StudyHub';
import { hubNames, type Hub, type HubId } from './learning/hub';
import { RestoreDialog } from './components/RestoreDialog';
import type { ZoneId } from './help/topics';
import type { Entry, Lesson } from './help/find';
import type { Tour } from './help/tours';
import { canWaitForInput } from './engines/inputSupport';
import type { WindowId } from './help/windows';
import type { Start } from './components/HelpGuide';
import type { LearningWindow } from './components/LearningPanel';
import { SavePanel } from './components/SavePanel';
import { SaveIndicator, SaveWarning } from './components/SaveIndicator';
import { StatusBar } from './components/StatusBar';
import { TopBar } from './components/TopBar';
import { TraceVisualizer } from './components/TraceVisualizer';
import type { RecordQuery } from './components/recordSearch';
import type { PendingBlocks } from './components/BookDialog';
import type { SqlMemory } from './components/SqlDialog';
import type { CsMemory } from './components/CsDialog';
import type { SceneSource } from './textbook/scene';
import { joinInputs } from './components/LiveInput';
import { ExamBar, ReadingBar, ExamLoadFailed, LoadFailed } from './components/ExamBar';
import { useExam } from './components/useExam';
import { useReading } from './components/useReading';
import { AnsweredContext, useToday } from './components/useToday';
import { TodayBar } from './components/TodayBar';
import type { TodayMemory } from './components/TodayDialog';
import { isReviewName } from './learning/todayFiles';
import { ProblemBank } from './components/ProblemBank';
import type { ProblemSolver } from './components/ProblemSolve';
import type { HintState } from './components/ProblemHints';
import { useGrading } from './grading/useGrading';
import { useSampleGrading } from './grading/useSampleGrading';
import { toProblem } from './learning/own/records';
import { tracedAt } from './learning/hand/records';
import { localDay } from './learning/daily';
import type { HandMemory } from './components/HandDialog';
import { fixFileName, fixIdOf, markFixed, markShown, pickCause } from './learning/fix/records';
import { problemBank, type CodingProblem } from './learning/problemBank';
import { loadedProblems } from './learning/topicProblems';
import { useAnswerCompare } from './grading/useAnswerCompare';
import { modelAnswer, modelAnswerName } from './learning/modelAnswers';
import { joinFiles, splitFiles } from './learning/grammar/listing';
import { findFolder, findNamed, findSolution, languageLabel, solutionName, starterCode } from './learning/problemSolve';
import type { BreakStop } from './engines/breakCondition';
import { useExecution } from './engines/useExecution';
import {
  exportProjectAsZip,
  exportSingleFile,
} from './storage/backup';
import { ProjectPathError } from './storage/projectPaths';
import { useWorkspace } from './storage/useWorkspace';
import { logAnswer, type Records } from './learning/week/log';
import type { FileNode,
  BottomTab,
  Diagnostic,
  FullscreenMode,
  Language,
  StudyLanguage,
  RightPanelMode,
  SidebarTab,
  Space,
} from './types/ide';
import { formatCode } from './utils/formatter';
import {
  forceRefreshAppShell,
  isIPadOrTouchDevice,
  isStandaloneMode,
  useUpdatePercent,
  useUpdateState,
  useVisualViewport,
} from './utils/pwa';

const ExamDialog = lazy(() => import('./components/ExamDialog').then(module => ({ default: module.ExamDialog }), () => ({ default: ExamLoadFailed })));
const OwnDialog = lazy(() => import('./components/OwnDialog').then(module => ({ default: module.OwnDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="내 문제" close={close}>내 문제 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 만든 문제는 저장되어 있습니다.</LoadFailed> })));
const CsDialog = lazy(() => import('./components/CsDialog').then(module => ({ default: module.CsDialog }), () => ({ default: () =>
  <p role="alert" className="p-5 text-sm">이론을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 푼 기록은 그대로 있습니다.</p> })));
const AskDialog = lazy(() => import('./components/AskDialog').then(module => ({ default: module.AskDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="AI에게 문제 받기" close={close}>화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요.</LoadFailed> })));
const FixDialog = lazy(() => import('./components/FixDialog').then(module => ({ default: module.FixDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="틀린 풀이 고치기" close={close}>고칠 풀이를 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 고치던 파일은 그대로 있습니다.</LoadFailed> })));
const HandDialog = lazy(() => import('./components/HandDialog').then(module => ({ default: module.HandDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="손으로 추적하기" close={close}>화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 푼 기록은 그대로 있습니다.</LoadFailed> })));
const PackageDialog = lazy(() => import('./components/PackageDialog').then(module => ({ default: module.PackageDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="Python 패키지" close={close}>패키지 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 받은 패키지는 그대로 있습니다.</LoadFailed> })));
const BookDialog = lazy(() => import('./components/BookDialog').then(module => ({ default: module.BookDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="내 교재" close={close}>교재 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 만든 교재는 저장되어 있습니다.</LoadFailed> })));
const SqlDialog = lazy(() => import('./components/SqlDialog').then(module => ({ default: module.SqlDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="SQL 실습" close={close}>SQL 실습 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 만든 데이터베이스는 저장되어 있습니다.</LoadFailed> })));
const MergeDialog = lazy(() => import('./components/MergeDialog').then(module => ({ default: module.MergeDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="백업 합치기" close={close}>합치기 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 바뀐 것은 없습니다.</LoadFailed> })));
const HelpGuide = lazy(() => import('./components/HelpGuide').then(module => ({ default: module.HelpGuide }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="사용법" close={close}>사용법을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 내용은 그대로 있습니다.</LoadFailed> })));
const HelpFinder = lazy(() => import('./components/HelpFinder').then(module => ({ default: module.HelpFinder }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="사용법 찾기" close={close}>사용법 찾기를 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 내용은 그대로 있습니다.</LoadFailed> })));
const TourGuide = lazy(() => import('./components/TourGuide').then(module => ({ default: module.TourGuide }), () => ({ default: ({ finish }: { finish(keep: boolean): void }) =>
  <LoadFailed name="따라 하기" close={() => finish(false)}>따라 하기를 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 파일은 그대로 있습니다.</LoadFailed> })));
const WindowLanding = lazy(() => import('./components/WindowHelp').then(module => ({ default: module.WindowLanding }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="사용법" close={close}>사용법을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 내용은 그대로 있습니다.</LoadFailed> })));
const TheoryHelp = lazy(() => import('./components/WindowHelp').then(module => ({ default: module.TheoryHelp }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="사용법" close={close}>사용법을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 내용은 그대로 있습니다.</LoadFailed> })));
const ReadingDialog = lazy(() => import('./components/ReadingDialog').then(module => ({ default: module.ReadingDialog }), () => ({ default: ({ reading }: { reading: { close(): void } }) =>
  <LoadFailed name="코드 읽기 시험" close={reading.close}>코드 읽기 시험을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 적은 답은 그대로 있습니다.</LoadFailed> })));
const TodayDialog = lazy(() => import('./components/TodayDialog').then(module => ({ default: module.TodayDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="오늘의 복습" close={close}>오늘의 복습을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 복습 기록은 그대로 있습니다.</LoadFailed> })));
const WeekDialog = lazy(() => import('./components/WeekDialog').then(module => ({ default: module.WeekDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="주간 학습 보고서" close={close}>주간 학습 보고서를 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 학습 기록은 그대로 있습니다.</LoadFailed> })));
const HistoryDialog = lazy(() => import('./components/HistoryDialog').then(module => ({ default: module.HistoryDialog }), () => ({ default: ({ close }: { close(): void }) =>
  <LoadFailed name="변경 이력" close={close}>변경 이력 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 남긴 버전은 그대로 있습니다.</LoadFailed> })));
const noStops: BreakStop[] = [];
const noWatches: string[] = [];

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
    dailyLog, setDailyLog, notebook, setNotebook, grammar, setGrammar, sql, setSql, theory, setTheory, exams, setExams, review, setReview, readings, setReadings, fixes, setFixes, hands, setHands, week, setWeek, ownProblems, setOwnProblems, learningProgress, setLearningProgress, selectedTopicId, setSelectedTopicId,
    recoverCopy, captureVersion, restoreFile, openVersion, saveStatus, hydrated, restoring, restoreLock, editorKey, projects, files, activeProjectId, setActiveProjectId,
    activeFile, activeFileId, openFiles, recentFileIds, language: savedLanguage, setLanguage, settings,
    stdin, setStdin, testCases, setTestCases, selectFile, changeContent, createProject, beginPractice, endPractice,
    exportBackup, prepareImport, saveLearningFile, openSolution, openFolder, handleSave, handleUpdateSettings, handleCloseTab,
    handleSelectLanguage, handleCreateNode, handleRenameNode, handleMoveNode, handleDeleteNode,
    handleRenameProject, handleDeleteProject, handleImportFiles, layout,
  } = useWorkspace(showToast);
  // 숨긴 언어는 그 파일을 열어 둔 동안에만 쓴다. 고르는 창에는 고를 수 있는 언어를 넘긴다.
  const language = activeFile && languageOf(activeFile.name) === savedLanguage ? savedLanguage : shownLanguage(savedLanguage), choice = shownLanguage(language);
  const {
    sidebarOpen, setSidebarOpen, sidebarWidth, setSidebarWidth, rightPanelOpen, setRightPanelOpen,
    rightPanelWidth, setRightPanelWidth, portraitVizHeight, setPortraitVizHeight,
    bottomCollapsed, setBottomCollapsed, bottomHeight, setBottomHeight, resizingAxis, setResizingAxis,
  } = layout;

  // 레이아웃 상태
  const viewport = useVisualViewport();
  const isCompact = viewport.width < 768;
  // 휴대폰에서 그림 칸과 결과 칸이 높이를 다 차지해도 코드가 몇 줄은 보이게 한다. 화면 키보드가 올라오면 입력칸에 내준다.
  const editorRoom = viewport.keyboardOpen ? 0 : Math.max(120, Math.min(190, Math.round(viewport.height * 0.24))), bottomRoom = viewport.keyboardOpen ? 0 : 96;
  const isNarrowSidebar = viewport.width < 960;
  // 사용법을 여는 동안만 접어 둔 구역을 편다. 처음 모습을 기억해 두었다가 되돌린다.
  const [helpLayout, setHelpLayout] = useState<{ side: boolean; right: boolean; folded: boolean; fullscreen: typeof fullscreen; start?: Start }>();
  // 사용법 찾기에서 고른 설명으로 간다. 창 안의 설명은 창이 열린 뒤에 띄운다.
  const [finding, setFinding] = useState(false), [landing, setLanding] = useState<{ window: WindowId; start: Start }>(), [entering, setEntering] = useState<LearningWindow>();
  const showHelpZone = useCallback((zone: ZoneId) => {
    if (!helpLayout) return;
    setSidebarOpen(zone === 'side' || helpLayout.side && !isNarrowSidebar);
    // 휴대폰처럼 좁으면 다른 칸에 밀려 편집기가 보이지 않을 수 있다.
    setRightPanelOpen(zone === 'right' || helpLayout.right && !(zone === 'edit' && isCompact));
    setBottomCollapsed(zone !== 'result' && helpLayout.folded);
    setFullscreen('none');
  }, [helpLayout, isNarrowSidebar, isCompact, setSidebarOpen, setRightPanelOpen, setBottomCollapsed]);
  const closeHelp = () => {
    if (helpLayout) { setSidebarOpen(helpLayout.side); setRightPanelOpen(helpLayout.right); setBottomCollapsed(helpLayout.folded); setFullscreen(helpLayout.fullscreen); }
    setHelpLayout(undefined);
  };
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('explorer');
  const [rightPanelMode, setRightPanelMode] = useState<RightPanelMode>('trace');
  const [bottomTab, setBottomTab] = useState<BottomTab>('output');
  const [fullscreen, setFullscreen] = useState<FullscreenMode>('none');
  const [saveOpen, setSaveOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof prepareImport>>>();
  const [merging, setMerging] = useState(false);
  const readingBackup = useRef(false);
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [shownProblem, setShownProblem] = useState<CodingProblem>();
  const [ownView, setOwnView] = useState<{ id?: string }>();
  const [askView, setAskView] = useState<{ topicId?: string }>();
  const [fixView, setFixView] = useState<{ id?: string; topicId?: string }>();
  const [handOpen, setHandOpen] = useState(false), handMemory = useRef<HandMemory | undefined>(undefined);
  const [packageView, setPackageView] = useState<{ id?: string }>();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [weekOpen, setWeekOpen] = useState(false);
  const [todayOpen, setTodayOpen] = useState(false), todayMemory = useRef<TodayMemory | undefined>(undefined), reviewed = useRef<(id: string, right: boolean) => void>(() => {});
  // 예시 풀이를 채점한 것은 스스로 푼 것이 아니다.
  const onGraded = useCallback((id: string, right: boolean, name?: string) => {
    // 틀린 풀이를 고친 것은 문제를 처음부터 푼 것과 따로 적는다.
    if (name && fixIdOf(name)) { const lang = languageOf(name); if (right && lang) setFixes(old => markFixed(old, id, lang)); return; }
    if (!name || !allLanguages.map(lang => modelAnswerName(id, lang)).includes(name)) reviewed.current(id, right);
  }, [setFixes]);
  const [sqlOpen, setSqlOpen] = useState(false), sqlMemory = useRef<SqlMemory | undefined>(undefined);
  /** 오른쪽 학습 화면의 묶음. 실행 추적을 보다 돌아와도 남는다. */
  const [hub, setHub] = useState<Hub>('learn');
  const [studyField, setStudyField] = useState<StudyField>('learning');
  const [space, setSpace] = useState<Space>('code'), csMemory = useRef<CsMemory | undefined>(undefined), /** 이론을 보다가 다른 주제로 옮길 때 화면을 새로 연다. */ [csTurn, setCsTurn] = useState(0), theoryOn = settings.showTheory !== false, inTheory = theoryOn && space === 'theory';
  const [bookView, setBookView] = useState<{ pending?: PendingBlocks }>();
  const activeProject = projects.find(project => project.id === activeProjectId);
  const openPackage = useCallback((id: string) => setPackageView({ id }), []);
  const own = useMemo(() => (ownProblems?.problems ?? []).map(toProblem), [ownProblems?.problems]);
  // 어디까지 열었는지는 앱을 여는 동안만 기억한다. 저장소와 백업에 넣지 않는다.
  const [hintLevels, setHintLevels] = useState<Record<string, number>>({});

  const { grade, testResults, clearResults, loadPractice, addCase, saveCase, updateCase, deleteCase } =
    useGrading(testCases, setTestCases, showToast);
  // 파일마다 서로 다른 코드로 실행한 마지막 두 번을 기억한다. 고친 뒤 이미 실행했어도 고치기 전과 비교하기 위해서다.
  const [ran, setRan] = useState<Record<string, string[]>>({});
  const [pinned, setPinned] = useState<Record<string, string>>({});
  const runKey = (file: FileNode) => file.id + file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  // 결과와 추적 기록이 어느 파일의 어떤 코드에서 나왔는지 기억한다. 교재에 담을 때 쓴다.
  const executed = useRef<{ file?: FileNode; result?: FileNode; trace?: FileNode }>({});
  const rememberRun = useCallback((file: FileNode) => {
    executed.current.file = file;
    setRan(old => {
      const codes = old[runKey(file)] ?? [];
      return codes[codes.length - 1] === file.content ? old : { ...old, [runKey(file)]: [...codes.slice(-1), file.content] };
    });
  }, []);
  // 적어 둔 표준 입력이 있어도 실행 중에 물어볼지. 앱을 여는 동안만 기억한다.
  const [askInput, setAskInput] = useState(false);
  const exitFullscreen = useCallback(() => setFullscreen('none'), []);
  // 화면 키보드가 올라오면 편집기에 자리를 내주려고 아래 패널을 숨긴다. 그 패널에 글을 쓰는 중이면 남겨 둔다.
  const bottomRef = useRef<HTMLDivElement>(null);
  const [typingBelow, setTypingBelow] = useState(false);
  const samples = useSampleGrading(activeFile, showToast, own, onGraded);
  const comparison = useAnswerCompare(activeFile, samples.solution);
  const {
    pythonEngine, cEngine, jsEngine, isOnline, jobKind, getJobKind, isRunning, isTracing, isRunningTests,
    execResult, traceResult, traceStepIdx, setTraceStepIdx,
    runPractice, traceQuietly, runPracticeOutput, runSnippets, handleRun, handleTrace, handleBreakRun, handleVersusRun, versus, handleRunAllTestCases, gradeWith, handleStop, handleResetWorker,
    handleDownloadEngine, handleClearReinstallEngine, clearTrace, clearOutput: clearExecution, live, sendInput, canAsk,
  } = useExecution({
    activeFile, files, language, stdin, askInput, settings, grade, hydrated, restoreLock,
    blocked: Boolean(dialog || preview || shownProblem) || settingsOpen || saveOpen,
    setLanguage, setBottomTab, setBottomCollapsed, setRightPanelOpen, setRightPanelMode, showToast, onExecute: rememberRun, onAskInput: exitFullscreen,
  });

  useEffect(() => { executed.current.result = executed.current.file; }, [execResult]);
  useEffect(() => { executed.current.trace = executed.current.file; }, [traceResult]);
  const clearOutput = useCallback(() => {
    clearExecution();
    clearResults();
    samples.clear();
    comparison.clear();
  }, [clearExecution, clearResults, samples.clear, comparison.clear]);

  // 중단점은 앱을 여는 동안 파일별로 기억한다. 저장소와 백업에는 넣지 않는다.
  const [breakpoints, setBreakpoints] = useState<Record<string, BreakStop[]>>({});
  const changeBreakpoints = useCallback((fileId: string, stops: BreakStop[]) =>
    setBreakpoints(old => ({ ...old, [fileId]: [...stops].sort((a, b) => a.line - b.line) })), []);
  // 편집기에서 고른 줄의 조건 입력칸을 오른쪽 화면에 연다. 같은 줄을 다시 골라도 열리도록 매번 새 값을 만든다.
  const [conditionAt, setConditionAt] = useState<{ fileId: string; line: number }>();
  const editCondition = useCallback((fileId: string, line: number) => {
    setConditionAt({ fileId, line });
    setRightPanelOpen(true);
    setRightPanelMode('trace');
  }, [setRightPanelOpen, setRightPanelMode]);
  // 관찰할 변수도 같은 방법으로 기억해, 코드를 고쳐 다시 추적해도 이어서 본다.
  const [watches, setWatches] = useState<Record<string, string[]>>({});
  const [searches, setSearches] = useState<Record<string, RecordQuery | undefined>>({});
  const activeStops = (activeFile && runnableLanguage(activeFile.name) && breakpoints[activeFile.id]) || noStops;
  const activeRuns = activeFile ? ran[runKey(activeFile)] ?? [] : [];
  const activePin = activeFile ? pinned[runKey(activeFile)] : undefined;
  const lastRun = [...activeRuns].reverse().find(code => code !== activeFile?.content);
  const baseline = activePin !== undefined ? { code: activePin, pinned: true } : lastRun !== undefined ? { code: lastRun, pinned: false } : undefined;
  const runBreakpoints = () => void handleBreakRun(activeStops);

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
    const lang: Language = languageOf(activeFile.name) ?? 'c';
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
        const reason = error instanceof ProjectPathError ? error.message : '폴더 ZIP을 만들지 못했습니다.';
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
      if (imported) { setMerging(false); setPreview(imported); }
    } catch (err) {
      const message = err instanceof Error ? err.message : '알 수 없는 오류';
      showToast(file ? 'ZIP 복원 실패 · ' + message : '주의 · ' + message);
    } finally {
      readingBackup.current = false;
    }
  }, [prepareImport, showToast]);

  const confirmRestore = async (choices?: Parameters<NonNullable<NonNullable<typeof preview>['merge']>>[0]) => {
    if (!preview || restoreLock.current) return;
    setPreview(undefined);
    if (getJobKind()) {
      showToast(`실행이나 채점을 중단한 뒤 다시 ${choices ? '합쳐' : '복원해'} 주세요.`);
      return;
    }
    if (!(await (choices ? preview.merge?.(choices) : preview.restore()))) return;
    clearTrace();
    clearOutput();
    setBreakpoints({});
    setWatches({});
    setSearches({});
    setRan({});
    setPinned({});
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
      const sources = splitFiles(code), folder = filename.replace(/\.c$/, '');
      if (sources) {
        if (!(await openFolder(folder, sources, 'main.c', true))) return;
        clearTrace();
        if (fullscreen === 'visualizer') setFullscreen('none');
        showToast(`"${folder}" 폴더에 파일 ${sources.length}개를 복사했습니다. main.c에서 실행해 보세요!`);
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
    [saveLearningFile, openFolder, fullscreen, showToast, setStdin, loadPractice, setBottomCollapsed, getJobKind, clearTrace]
  );

  // 문제은행의 풀이는 새 파일로 시작한다. 표준 입력과 내 테스트 케이스는 바꾸지 않는다.
  const openProblemFile = useCallback(async (problem: CodingProblem, lang: Language, answer: boolean) => {
    if (getJobKind() === 'tests') {
      showToast('채점이 끝난 뒤 풀이를 열어 주세요.');
      return false;
    }
    const opened = await openSolution((answer ? modelAnswerName : solutionName)(problem.id, lang), lang,
      answer ? modelAnswer(problem, lang) : starterCode(problem, lang));
    if (!opened) return false;
    clearTrace();
    if (fullscreen !== 'none') setFullscreen('none');
    setBottomCollapsed(false);
    setBottomTab('tests');
    showToast(`${problem.id} ${languageLabel(lang)} ${answer ? '예시 ' : ''}풀이를 ${opened === 'created' ? '새로 만들었습니다.' : '이어서 엽니다.'}`);
    return true;
  }, [getJobKind, openSolution, clearTrace, fullscreen, setBottomCollapsed, showToast]);
  const handleOpenSolution = useCallback((problem: CodingProblem, lang: Language) => { setSpace('code'); return openProblemFile(problem, lang, false); }, [openProblemFile]);

  // 문법 화면에서 보던 자리와 쓰던 답은 앱을 여는 동안만 기억한다. 맞힌 기록만 저장한다.
  const [grammarView, setGrammarView] = useState(firstGrammarView);
  const [grammarDrafts, setGrammarDrafts] = useState<Record<string, Draft>>({});
  const setGrammarDraft = useCallback((id: string, draft: Draft | undefined) => setGrammarDrafts(old => {
    const next = { ...old };
    if (draft) next[id] = draft; else delete next[id];
    return next;
  }), []);
  // 문법, SQL 실습, CS 이론과 손으로 추적하기에서 처음 맞힌 문제를 날마다 함께 센다.
  const solvedDays = useMemo(() => {
    const days = { ...solvedByDay(grammar) };
    for (const book of [sql, theory]) for (const [day, count] of Object.entries(solvedByDay(book))) days[day] = (days[day] ?? 0) + count;
    for (const at of tracedAt(hands)) { const day = localDay(new Date(at)); days[day] = (days[day] ?? 0) + 1; }
    return days;
  }, [grammar, sql, theory, hands]);
  const openGrammarFile = useCallback(async (name: string, lang: Language, code: string) => {
    if (getJobKind()) {
      showToast('실행이나 채점이 끝난 뒤 파일을 열어 주세요.');
      return false;
    }
    const sources = splitFiles(code), folder = name.replace(/\.c$/, '');
    // 직접 작성할 파일을 먼저 연다.
    const opened = sources ? await openFolder(folder, sources, (sources.find(file => file.code.includes('여기에')) ?? sources[0]).name, false) : await openSolution(name, lang, code);
    if (!opened) return false;
    clearTrace();
    setFullscreen('none');
    showToast(`${sources ? folder + ' 폴더' : name}을(를) ${opened === 'created' ? '새로 만들었습니다.' : '이어서 엽니다.'}`);
    return true;
  }, [getJobKind, openSolution, openFolder, clearTrace, showToast]);

  const hints = useMemo<HintState>(() => ({
    level: id => hintLevels[id] ?? 0,
    setLevel: (id, level) => setHintLevels(old => ({ ...old, [id]: level })),
    openAnswer: (problem, lang) => openProblemFile(problem, lang, true),
  }), [hintLevels, openProblemFile]);

  const openExamFile = useCallback(async (problem: CodingProblem, name: string, lang: Language) => {
    if (getJobKind()) {
      showToast('실행이나 채점이 끝난 뒤 문제를 열어 주세요.');
      return false;
    }
    if (!(await openSolution(name, lang, starterCode(problem, lang)))) return false;
    clearTrace();
    setFullscreen('none');
    setBottomCollapsed(false);
    setBottomTab('tests');
    return true;
  }, [getJobKind, openSolution, clearTrace, setBottomCollapsed, showToast]);
  const openFixFile = useCallback(async (problem: CodingProblem, lang: Language, code: string) => {
    if (getJobKind()) {
      showToast('실행이나 채점이 끝난 뒤 열어 주세요.');
      return false;
    }
    const opened = await openSolution(fixFileName(problem.id, lang), lang, code);
    if (!opened) return false;
    clearTrace();
    setFullscreen('none');
    setBottomCollapsed(false);
    setBottomTab('tests');
    showToast(`${problem.id} ${languageLabel(lang)} 틀린 풀이를 ${opened === 'created' ? '새 파일로 열었습니다.' : '이어서 엽니다.'}`);
    return true;
  }, [getJobKind, openSolution, clearTrace, setBottomCollapsed, showToast]);
  const openOtherFix = async (problem: CodingProblem, lang: Language) => {
    try {
      const { fixOf, wrongCode } = await import('./learning/fix/engine'), fix = fixOf(problem.id);
      if (fix) await openFixFile(problem, lang, wrongCode(problem, fix, lang));
    } catch { showToast('고칠 풀이를 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요.'); }
  };
  const exam = useExam({ own, book: exams, setBook: setExams, ready: hydrated && !restoring, files, activeProjectId, run: runSnippets,
    stopRun: () => { if (getJobKind()) handleStop(); }, openFile: openExamFile, showToast, graded: onGraded });

  const readGraded = useRef<(id: string, right: boolean) => void>(() => {});
  const reading = useReading({ book: readings, setBook: setReadings, ready: hydrated && !restoring, run: runSnippets, showToast, graded: (id, right) => readGraded.current(id, right) });
  const { show: showCodeExam, locked: examLocked } = exam, { show: showReading, locked: readingLocked } = reading;
  // 치르는 중인 시험이 있으면 어느 시험을 열어도 그 시험지로 간다.
  const readingNow = !!reading.sheet && !exam.sheet;
  const showExam = useCallback((problem?: string) => readingNow ? showReading() : showCodeExam(problem), [readingNow, showReading, showCodeExam]);
  const testLocked = useCallback((id: string) => examLocked(id) || readingLocked(id), [examLocked, readingLocked]);
  const ownIds = useMemo(() => own.map(problem => problem.id), [own]);
  const records = useMemo<Records>(() => ({ grammar, sql, theory, notebook, dailyLog, exams, readings, hands, fixes }), [grammar, sql, theory, notebook, dailyLog, exams, readings, hands, fixes]);
  const today = useToday({ book: review, setBook: setReview, log: (key, right, at) => setWeek(old => logAnswer(old, records, key, right, at)), locked: testLocked, grammar, sql, theory: theoryOn ? theory : undefined, notebook, exams, own: ownIds });
  // 채점은 여러 화면에서 끝난다. 결과를 복습할 날에 적는다.
  reviewed.current = (id, right) => { if (hydrated && !restoring) today.answered('bank:' + id, right); };
  readGraded.current = (id, right) => { setGrammar(old => recordAnswer(old, id, right)); today.answered('grammar:' + id, right); };
  const grammarTools = {
    busy: jobKind !== null, run: runSnippets, stop: jobKind === 'practice' ? handleStop : undefined,
    copy: (code: string, lang: Language, filename: string) => void handleCopyLearningToEditor(code, lang, filename),
    openFile: openGrammarFile, findFile: (name: string) => findNamed(files, activeProjectId, name),
    findFolder: (name: string) => {
      const folder = findFolder(files, activeProjectId, name);
      const inside = folder && files.filter(f => f.parentId === folder.id && f.type === 'file' && /^[\w.-]+\.[ch]$/.test(f.name));
      return inside?.length ? joinFiles(inside.map(f => ({ name: f.name, code: f.content }))) : undefined;
    },
  };
  const closeToday = useCallback(() => setTodayOpen(false), []);
  const reviewing = !!activeFile && (isReviewName(activeFile.name) || files.some(file => file.id === activeFile.parentId && isReviewName(file.name)));
  // 문법과 그 문제는 두 언어로 되어 있다. JavaScript를 쓰는 중이면 Python을 먼저 보여 준다.
  const study: StudyLanguage = language === 'javascript' ? 'python' : language;
  const solver = useMemo<ProblemSolver>(() => ({
    language: choice, find: (id, lang) => findSolution(files, activeProjectId, id, lang), open: handleOpenSolution, hints,
    exam: { show: () => showExam(), locked: examLocked },
    own: { show: () => setOwnView({}) },
    fix: { show: topicId => setFixView({ topicId }) },
    hand: { show: () => setHandOpen(true) },
    ask: { show: topicId => setAskView({ topicId }) },
    book: { show: () => setBookView({}), write: (blocks, what) => setBookView({ pending: { blocks, what, ink: true } }) },
    today: { show: () => setTodayOpen(true) },
    sql: { show: () => setSqlOpen(true) },
  }), [choice, files, activeProjectId, handleOpenSolution, hints, showExam, examLocked, theoryOn]);

  const keepResult = () => {
    const file = executed.current.result;
    if (!file || !execResult) return;
    const { stdout, stderr, compileOutput, compiled, inputs, usedStdin, figures = [] } = execResult;
    const input = inputs ? joinInputs(inputs) : usedStdin ? stdin : '';
    setBookView({ pending: { what: figures.length ? '코드, 결과와 그림' : '코드와 결과', blocks: [
      { type: 'code', language: execResult.language, name: file.name, code: file.content, ...(input ? { input } : {}), output: [stdout, compiled === false ? compileOutput : stderr].filter(Boolean).join('\n').trimEnd() },
      ...figures.map(image => ({ type: 'figure' as const, image, caption: '' })),
    ] } });
  };
  /** 편집기의 코드를 교재에 담고 그 위에 필기한다. 원래 파일은 바꾸지 않는다. */
  const writeOnCode = () => {
    if (!activeFile || activeFile.type !== 'file' || !languageOf(activeFile.name)) { showToast(`필기할 ${showJavaScript ? 'Python, C나 JavaScript' : 'Python이나 C'} 파일을 먼저 여세요.`); return; }
    if (!activeFile.content.trim()) { showToast('파일이 비어 있습니다. 빈 종이는 내 교재의 빈 필기장으로 만드세요.'); return; }
    setBookView({ pending: { ink: true, what: '코드', blocks: [{ type: 'code', language: languageOf(activeFile.name) ?? 'python', name: activeFile.name, code: activeFile.content }] } });
  };
  const keepScene = async (source: SceneSource) => {
    const file = executed.current.trace;
    try {
      const { captureScene } = await import('./textbook/scene');
      setBookView({ pending: { what: '실행 장면', blocks: [{ type: 'scene', caption: '', scene: captureScene(source, file?.content ?? '', file?.name ?? '') }] } });
    } catch { showToast('장면을 담지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요.'); }
  };
  /** 교재의 코드를 새 파일로 연다. 같은 이름의 파일이 있으면 번호를 붙여 지금 파일을 지킨다. */
  const openBookCode = async (name: string, lang: Language, code: string) => {
    if (getJobKind()) { showToast('실행이나 채점이 끝난 뒤 파일을 열어 주세요.'); return false; }
    const ext = extensionOf(lang), stem = (name.replace(/\.(py|c|js)$/i, '').replace(/[\\/\0]+/g, '_').trim() || '교재') + '_교재';
    let free = stem + ext;
    for (let i = 2; files.some(file => file.name === free); i++) free = `${stem}${i}${ext}`;
    return openSolution(free, lang, code).then(opened => { if (opened) { clearTrace(); setFullscreen('none'); showToast(`${free}을(를) 새로 만들었습니다.`); } return !!opened; });
  };

  // 직접 적은 표준 입력은 확인한 뒤에만 바꾼다. 예시끼리는 바로 바꾼다.
  const handleUseSampleInput = (input: string, typed = false) => {
    const apply = () => {
      setStdin(input);
      setAskInput(false);
      if (typed) setBottomTab('stdin');
      showToast(typed ? '입력한 값을 표준 입력에 넣었습니다. 다음 실행부터 묻지 않고 이 값을 씁니다.'
        : '예시를 표준 입력에 넣었습니다. 실행이나 실행 추적으로 확인하세요.');
    };
    if (!stdin.trim() || [...problemBank, ...loadedProblems(), ...own].some(p => p.samples.some(s => s.input === stdin))) apply();
    else if (stdin !== input) setDialog({
      kind: 'confirm', title: '표준 입력을 바꿀까요?', confirmLabel: '바꾸기',
      message: '직접 적은 표준 입력이 있습니다. 바꾸면 지금 내용은 사라집니다.', onConfirm: apply,
    });
  };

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
      // 이론에서는 보이지 않는 코드를 실행하거나 패널을 여닫지 않는다.
      if (inTheory && e.key !== 'Escape') {
        if (mod && ['enter', 's', 'b', 'j'].includes(key)) e.preventDefault();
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
  }, [handleSave, dialog, preview, settingsOpen, saveOpen, handleRun, handleTrace, handleStop, getJobKind, inTheory]);

  const openFromHub = (id: HubId) => {
    const open: Partial<Record<HubId, () => void>> = { fix: () => setFixView({}), hand: () => setHandOpen(true), sql: () => setSqlOpen(true), exam: () => showExam(), own: () => setOwnView({}), ask: () => setAskView({}), today: () => setTodayOpen(true), week: () => setWeekOpen(true), book: () => setBookView({}) };
    if (id === 'bank' || id === 'notes' || id === 'dashboard') setEntering(id); else open[id]!();
  };
  const openLearning = (mode: RightPanelMode, to: Hub = 'learn') => { setSpace('code'); setHub(to); setRightPanelMode(mode); setRightPanelOpen(true); if (isNarrowSidebar) setSidebarOpen(false); setFullscreen('none'); };
  /** 왼쪽 목록에서 고른 주제를 분야에 맞는 화면에서 연다. */
  const openTopic = (field: StudyField | 'cs', id?: string) => {
    if (field === 'cs') {
      if (!id) { if (csMemory.current) csMemory.current.view = { sort: csMemory.current.view.sort, seen: csMemory.current.view.seen, tab: 'read' }; }
      else if (csMemory.current?.view.topicId !== id) csMemory.current = { view: { subjectId: id.slice(0, 2), topicId: id, seen: id, tab: 'read', sort: csMemory.current?.view.sort }, drafts: csMemory.current?.drafts ?? new Map() };
      if (id && hydrated && !restoring) setTheory(old => visitTopic(old, id));
      if (isNarrowSidebar) setSidebarOpen(false);
      setSpace('theory');
      return;
    }
    setStudyField(field);
    openLearning(field);
    if (field === 'learning') { if (id) setSelectedTopicId(id); }
    else if (!id) setGrammarView(old => ({ ...old, topicId: undefined, questionId: undefined }));
    else {
      if (hydrated && !restoring) setGrammar(old => visitTopic(old, id));
      // 보던 주제를 다시 누르면 그 자리에서 이어 간다.
      setGrammarView(old => old.topicId === id ? old : { ...old, topicId: id, questionId: undefined, tab: 'lesson', only: 'all' });
    }
  };
  /** 주간 보고서에서 고른 주제를 연다. 틀린 채로 남은 문제가 있으면 문제부터 보인다. */
  const openFromWeek = async (topic: string, wrong: boolean) => {
    const { placeOf } = await import('./learning/week/report'), place = placeOf(topic);
    setWeekOpen(false);
    if (place === 'cs') {
      csMemory.current = { view: { subjectId: topic.slice(0, 2), topicId: topic, seen: topic, tab: wrong ? 'ask' : 'read', sort: csMemory.current?.view.sort }, drafts: csMemory.current?.drafts ?? new Map() };
      setCsTurn(turn => turn + 1);
      openTopic('cs', topic);
    } else if (place === 'grammar') { openTopic('grammar', topic); setGrammarView(old => ({ ...old, topicId: topic, questionId: undefined, tab: wrong ? 'questions' : 'lesson', only: wrong ? 'wrong' : 'all' })); }
    else if (place === 'learning') openTopic('learning', topic);
    else if (place === 'sql') { sqlMemory.current = { tab: 'study', base: sqlMemory.current?.base ?? 'sample:library', view: { topicId: topic, tab: wrong ? 'questions' : 'lesson' }, drafts: sqlMemory.current?.drafts ?? new Map() }; setSqlOpen(true); }
    else if (place === 'note') { openLearning('learning', 'record'); setEntering('notes'); }
    else if (place === 'own') setOwnView({});
  };
  /** 위쪽에서 언어를 고르면 열어 둔 문법도 그 언어의 것으로 바뀐다. 짝이 없으면 목록으로 간다. */
  const [picked, setPicked] = useState(false);
  const chooseLanguage = (next: Language) => {
    handleSelectLanguage(next); setPicked(true);
    if (next !== 'javascript') setGrammarView(old => old.topicId && grammarLanguageOf(old.topicId) !== next ? { ...old, topicId: partnerOf(old.topicId), questionId: undefined, tab: 'lesson', only: 'all' } : old);
  };
  // 찾아보기나 복습에서 다른 분야로 가면 왼쪽 목록도 따라간다.
  useEffect(() => { if (rightPanelMode !== 'trace') setStudyField(rightPanelMode); }, [rightPanelMode]);
  // 파일을 열거나 풀이를 시작하면 코드를 쓰는 화면으로 온다.
  useEffect(() => { setSpace('code'); }, [activeFileId]);
  // 새 버전으로 바꾸기 전에 이론을 보고 있었으면 그 주제로 돌아온다.
  useEffect(() => {
    const view = hydrated && takePlace();
    if (view) { csMemory.current = { view, drafts: new Map() }; setSpace('theory'); }
  }, [hydrated]);
  const updateState = useUpdateState(), updatePercent = useUpdatePercent(), [updating, setUpdating] = useState(false);
  const applyUpdate = async () => {
    if (!navigator.onLine && updateState === 'none') { showToast('오프라인 상태입니다. 와이파이 연결 후 업데이트해 주세요.'); return; }
    if (getJobKind()) { showToast('실행이나 채점이 끝난 뒤 적용하세요.'); return; }
    if (updating) return;
    setUpdating(true); setSettingsOpen(false);
    await handleSave();
    showToast(null);
    if (inTheory) leavePlace(csMemory.current?.view);
    try {
      await forceRefreshAppShell();
    } catch {
      takePlace(); setUpdating(false);
      showToast('주의 · 업데이트를 확인하지 못했습니다. 연결과 저장 공간을 확인하고 다시 시도하세요.');
    }
  };
  /** 찾은 설명이 있는 화면을 열고 그 단추를 가리킨다. 설명을 닫아도 연 화면은 그대로 둔다. */
  const goToHelp = ({ key, item, need, at }: Entry) => {
    setFinding(false);
    if ('window' in at) {
      // 파일을 고르기 전에는 열 수 없는 창이다. 파일을 고르는 단추로 간다.
      // 숨긴 화면은 다시 보이게 하는 설정으로 간다.
      if (at.window === 'cs' && !theoryOn) { setSettingsOpen(true); showToast('CS 이론을 숨겨 두었습니다. 설정의 CS 이론 보이기를 켜세요.'); return; }
      // 이론의 첫 화면에 있는 단추는 과목 카드가 보이는 채로 가리킨다.
      if (at.window === 'cs' && /^cs\/cs-(resume|search|subject|sql|sort|week)$/.test(key) && csMemory.current) csMemory.current.view = { tab: 'read', seen: csMemory.current.view.seen };
      const chooseFile = at.window === 'restore' || at.window === 'merge', testing = at.window === 'exam' || at.window === 'reading' ? readingNow ? 'reading' : exam.sheet ? 'exam' : undefined : undefined;
      const window: WindowId = chooseFile ? 'settings' : testing ?? at.window;
      const open: Partial<Record<WindowId, () => void>> = {
        settings: () => setSettingsOpen(true), package: () => setPackageView({}), save: () => setSaveOpen(true), history: () => setHistoryOpen(true), book: () => setBookView({}), sql: () => setSqlOpen(true), cs: () => setSpace('theory'),
        today: () => setTodayOpen(true), week: () => setWeekOpen(true), own: () => setOwnView({}), ask: () => setAskView({}), fix: () => setFixView({}), hand: () => setHandOpen(true), exam: () => showCodeExam(), reading: () => showReading(),
        bank: () => { openLearning('learning', 'solve'); setEntering('bank'); }, notes: () => { openLearning('learning', 'record'); setEntering('notes'); }, dashboard: () => { openLearning('learning', 'record'); setEntering('dashboard'); },
      };
      open[window]!();
      setLanding({ window, start: chooseFile ? { zone: 'settings', item: { ...item, id: 'set-restore' }, need } : { zone: at.window, item, need } });
      return;
    }
    setSpace('code');
    if (at.side) setSidebarTab(at.side);
    if (at.result) setBottomTab(at.result);
    if (at.right) { setRightPanelMode(at.right); setHub(at.hub ?? 'learn'); }
    // 문법의 목록에 있는 단추는 주제를 연 채로는 보이지 않는다.
    if (['grammar-progress', 'grammar-list'].includes(key)) setGrammarView(old => ({ ...old, topicId: undefined, questionId: undefined }));
    setHelpLayout({ side: at.zone === 'side' || sidebarOpen && !isNarrowSidebar, right: at.zone === 'right' || rightPanelOpen, folded: at.zone !== 'result' && bottomCollapsed, fullscreen: 'none', start: { zone: at.zone, item, need } });
  };
  const learnFromHelp = ({ id, kind }: Lesson) => {
    setFinding(false);
    openLearning(kind === 'grammar' ? 'grammar' : 'learning');
    if (kind === 'topic') setSelectedTopicId(id);
    else setGrammarView(old => ({ ...old, topicId: id, questionId: undefined, tab: 'lesson', only: 'all' }));
  };
  const lostWindow = useCallback(() => { setLanding(undefined); showToast('그 화면을 열지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.'); }, [showToast]);
  // 따라 하기를 시작하기 전의 화면을 기억해 두었다가 그만둘 때 되돌린다.
  const [touring, setTouring] = useState<{ tour: Tour; fileId?: string; before: { side: boolean; right: boolean; folded: boolean; fullscreen: FullscreenMode; mode: RightPanelMode; tab: BottomTab; list: SidebarTab; hub: Hub; ask: boolean; grammar: typeof grammarView } }>();
  const startTour = async (tour: Tour) => {
    if (touring || !hydrated || restoring) return;
    if (getJobKind()) { showToast('실행이나 채점이 끝난 뒤 시작하세요.'); return; }
    const before = { side: sidebarOpen, right: rightPanelOpen, folded: bottomCollapsed, fullscreen, mode: rightPanelMode, tab: bottomTab, list: sidebarTab, hub, ask: askInput, grammar: grammarView };
    setFinding(false); setSpace('code');
    let fileId: string | undefined;
    if (tour.code !== undefined) {
      const { practiceName, practiceFile } = await import('./help/tours');
      fileId = await beginPractice(practiceName, practiceFile, 'python', tour.code);
      if (!fileId) return;
      clearTrace(); clearOutput(); setBottomTab('output');
    } else { setHub('learn'); setGrammarView(old => ({ ...old, topicId: undefined, questionId: undefined })); }
    // 적어 둔 표준 입력이 있어도 물어보게 한다.
    setAskInput(true);
    setTouring({ tour, fileId, before });
  };
  const endTour = async (keep: boolean) => {
    if (!touring) return;
    const { before, fileId } = touring;
    setTouring(undefined);
    setAskInput(before.ask);
    if (keep) { await endPractice(true); return; }
    if (getJobKind()) handleStop();
    if (fileId) { clearTrace(); clearOutput(); await endPractice(false); }
    setSidebarOpen(before.side); setRightPanelOpen(before.right); setBottomCollapsed(before.folded); setFullscreen(before.fullscreen); setRightPanelMode(before.mode); setHub(before.hub); setBottomTab(before.tab); setSidebarTab(before.list); setGrammarView(before.grammar);
  };
  const showTourZone = useCallback((zone: ZoneId) => {
    if (zone === 'side') setSidebarOpen(true); else if (isNarrowSidebar) setSidebarOpen(false);
    if (zone === 'right') setRightPanelOpen(true); else if (zone === 'edit' && isCompact) setRightPanelOpen(false);
    if (zone === 'result') setBottomCollapsed(false);
    setFullscreen('none');
  }, [isNarrowSidebar, isCompact, setSidebarOpen, setRightPanelOpen, setBottomCollapsed]);
  const openHelp = () => setHelpLayout({ side: sidebarOpen, right: rightPanelOpen, folded: bottomCollapsed, fullscreen });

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

  const activeEngineStatus = language === 'python' ? pythonEngine : language === 'c' ? cEngine : jsEngine;
  const showAccessory = settings.showAccessoryBar === 'always';

  const handleBackup = async () => {
    try {
      const result = await exportBackup();
      const missing = [result?.missingBooks && '교재', result?.missingBases && 'SQL 실습 자료'].filter(Boolean).join('와 ');
      showToast(!missing ? '전체 백업 ZIP 다운로드를 요청했습니다. 파일을 확인하세요.' : `주의 · ${missing}를 읽지 못해 빼고 백업했습니다. 저장 상태를 확인한 뒤 다시 백업하세요.`);
    } catch {
      showToast('주의 · ZIP을 만들지 못했습니다. 중요한 파일은 개별로 내보내세요.');
    }
  };

  const workspace = (
    <div
      inert={restoring || !hydrated}
      className="flex flex-col w-full overflow-hidden bg-[var(--bg-root)] text-[var(--text-primary)]"
      style={{ height: `${viewport.height}px` }}
      onFocus={event => setTypingBelow(!!bottomRef.current?.contains(event.target))}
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
        space={inTheory ? 'theory' : 'code'} onChangeSpace={theoryOn ? setSpace : undefined}
        language={language}
        isRunning={isRunning}
        isTracing={isTracing}
        isRunningTests={isRunningTests}
        theme={settings.theme}
        sidebarOpen={sidebarOpen}
        rightPanelOpen={rightPanelOpen}
        rightPanelMode={rightPanelMode}
        activeEngineStatus={activeEngineStatus}
        onSelectLanguage={chooseLanguage}
        onRun={handleRun}
        onStop={handleStop}
        onTrace={handleTrace}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onToggleRightPanel={() => setRightPanelOpen((v) => !v)}
        onOpenLearningMode={() => {
          setHub('learn');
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
        onOpenHelp={openHelp}
      />

      {!viewport.keyboardOpen && !touring && <UpdateBar state={updateState} percent={updatePercent} working={updating} busy={!!jobKind} apply={applyUpdate} />}
      {!viewport.keyboardOpen && <ExamBar exam={exam} />}
      {!viewport.keyboardOpen && !exam.sheet && <ReadingBar reading={reading} />}
      {!viewport.keyboardOpen && reviewing && <TodayBar open={() => setTodayOpen(true)} />}

      {/* 메인 IDE 워크스페이스 (가로 화면은 좌우 분할, 좁은 세로 화면은 상하 분할 + 드래그 크기 조절) */}
      <div
        className={`relative flex-1 min-h-0 overflow-hidden ${inTheory ? 'hidden' : 'flex'} ${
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
              data-help-zone="side"
              style={{ width: isNarrowSidebar ? Math.min(300, viewport.width * 0.82) : sidebarWidth }}
              className={
                isNarrowSidebar
                  ? 'fixed inset-y-0 left-0 z-40 shadow-2xl bg-[var(--bg-panel)] pt-[var(--safe-top)]'
                  : 'shrink-0 h-full min-h-0'
              }
            >
              <Sidebar
                onOpenHistory={() => setHistoryOpen(true)}
                onWriteCode={writeOnCode}
                tab={sidebarTab}
                language={language}
                projects={projects}
                activeProjectId={activeProjectId}
                files={files}
                activeFileId={activeFileId}
                recentFileIds={recentFileIds}
                study={{ field: studyField, language: rightPanelMode === 'grammar' && grammarView.topicId ? grammarLanguageOf(grammarView.topicId) : study, progress: learningProgress, grammar, theory, showTheory: theoryOn, open: openTopic,
                  current: { learning: selectedTopicId, grammar: grammarView.topicId ?? grammar?.last } }}
                onChangeTab={setSidebarTab}
                onSelectProject={(pid) => {
                  setActiveProjectId(pid);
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
          <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden"
            style={isCompact && fullscreen === 'none' && rightPanelOpen && rightPanelMode === 'trace' ? { minHeight: editorRoom && editorRoom + (bottomCollapsed ? 36 : bottomRoom + 12) } : undefined}>
            <div data-help-zone="edit" style={{ minHeight: editorRoom }} className="flex-1 overflow-hidden">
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
                breakpoints={activeStops}
                onChangeBreakpoints={changeBreakpoints}
                onEditCondition={editCondition}
                onRunBreakpoints={runBreakpoints}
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
            {showAccessory && !(viewport.keyboardOpen && typingBelow) && (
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
            {fullscreen === 'none' && (!viewport.keyboardOpen || typingBelow || live) && (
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
                  ref={bottomRef}
                  data-help-zone="result"
                  style={bottomCollapsed ? { height: 36, flexShrink: 0 } : { height: bottomHeight, minHeight: bottomRoom, flexShrink: viewport.keyboardOpen ? 0 : 1 }}
                  className="overflow-hidden"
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
                    live={live}
                    onSendInput={sendInput}
                    canAsk={canAsk}
                    askInput={askInput}
                    onAskInput={setAskInput}
                    onOpenPackage={openPackage}
                    onKeepResult={execResult && executed.current.file ? keepResult : undefined}
                    onKeepInput={input => handleUseSampleInput(input, true)}
                    solution={samples.solution && {
                      grading: samples,
                      onGrade: () => void gradeWith(samples.grade),
                      onGradeAll: () => void gradeWith(samples.gradeAll),
                      exam: examLocked(samples.solution.problem.id),
                      onShowProblem: () => examLocked(samples.solution!.problem.id) ? showExam(samples.solution!.problem.id)
                        : samples.solution!.problem.own ? setOwnView({ id: samples.solution!.problem.id }) : setShownProblem(samples.solution!.problem),
                      onOtherLanguage: lang => void (fixIdOf(activeFile!.name) ? openOtherFix : handleOpenSolution)(samples.solution!.problem, lang),
                      fix: fixIdOf(activeFile!.name) ? {
                        mark: fixes?.items[samples.solution.problem.id], content: activeFile!.content,
                        onPick: right => setFixes(old => pickCause(old, samples.solution!.problem.id, right)),
                        onShown: () => setFixes(old => markShown(old, samples.solution!.problem.id)),
                        onReset: code => { handleChangeContent(activeFile!.id, code); clearTrace(); showToast('처음의 틀린 풀이로 되돌렸습니다.'); },
                        onList: () => setFixView({}),
                      } : undefined,
                      onUseInput: input => handleUseSampleInput(input),
                      hints, comparison, stdin,
                      onCompare: input => void gradeWith(comparison.compare(input)),
                      onSearch: () => void gradeWith(comparison.search),
                      onSaveCase: (input, expected) => showToast(saveCase(samples.solution!.problem.id + ' 비교', input, expected)
                        ? '내 테스트 케이스에 추가했습니다.' : '같은 입력이 내 테스트 케이스에 이미 있습니다.'),
                    }}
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
            {fullscreen === 'none' && isCompact && !live && (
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
              data-help-zone="right"
              style={
                fullscreen === 'visualizer'
                  ? { width: '100%', height: '100%' }
                  : isCompact
                    ? { width: '100%', height: portraitVizHeight,
                        maxHeight: rightPanelMode !== 'trace' ? 'calc(100% - 12px)' : undefined }
                    : { width: rightPanelWidth }
              }
              className={
                fullscreen === 'visualizer'
                  ? 'flex-1 h-full min-h-0'
                  : isCompact
                    // 좁은 화면에서는 입력을 주고받는 동안만 입력칸에 자리를 내준다. 보던 내용은 없애지 않는다.
                    ? live ? 'hidden' : `${rightPanelMode === 'trace' ? 'shrink' : 'shrink-0'} min-h-0 overflow-hidden`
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
                  onCapture={source => void keepScene(source)}
                  onRunTrace={handleTrace}
                  breakpoints={activeFile && runnableLanguage(activeFile.name) ? {
                    language: languageOf(activeFile.name) ?? 'python', stops: activeStops, onRun: runBreakpoints, onChange: stops => changeBreakpoints(activeFile.id, stops),
                    edit: conditionAt?.fileId === activeFile.id ? conditionAt : undefined, onEdit: () => setConditionAt(undefined),
                  } : undefined}
                  watch={activeFile ? {
                    keys: watches[activeFile.id] ?? noWatches,
                    onChange: keys => setWatches(old => ({ ...old, [activeFile.id]: keys })),
                  } : undefined}
                  versus={activeFile && runnableLanguage(activeFile.name) ? {
                    code: activeFile.content, baseline, run: versus,
                    onRun: () => { if (baseline) void handleVersusRun(baseline.code); },
                    onPin: () => setPinned(old => ({ ...old, [runKey(activeFile)]: activeFile.content })),
                    onUnpin: () => setPinned(({ [runKey(activeFile)]: _, ...rest }) => rest),
                  } : undefined}
                  search={activeFile ? {
                    query: searches[activeFile.id], onChange: query => setSearches(old => ({ ...old, [activeFile.id]: query })),
                  } : undefined}
                  onToggleFullscreen={() =>
                    setFullscreen((f) => (f === 'visualizer' ? 'none' : 'visualizer'))
                  }
                />
              ) : (
                <div className="flex h-full min-h-0 flex-col">
                <HubTabs hub={hub} change={setHub} today={today.today.left.length}
                  openList={sidebarOpen && !isNarrowSidebar && fullscreen === 'none' && sidebarTab === 'learning' ? undefined : () => { setSidebarTab('learning'); setSidebarOpen(true); setFullscreen('none'); }} />
                <div className="min-h-0 flex-1">
                {rightPanelMode === 'grammar' && hub === 'learn' ? <GrammarPanel
                  key={String(hydrated) + '-' + editorKey}
                  view={grammarView} setView={setGrammarView} drafts={grammarDrafts} setDraft={setGrammarDraft}
                  editorLanguage={study} book={grammar} setBook={hydrated && !restoring ? setGrammar : undefined}
                  tools={grammarTools} locked={readingLocked} openNext={next => openTopic(next.field, next.id)}
                  isFullscreen={fullscreen === 'visualizer'}
                  onToggleFullscreen={() => setFullscreen((f) => (f === 'visualizer' ? 'none' : 'visualizer'))}
                /> : <LearningPanel
                  key={String(hydrated) + '-' + editorKey}
                  topLanguage={study} followTop={picked}
                  solvedDays={solvedDays}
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
                  solver={solver}
                  topicId={selectedTopicId}
                  isFullscreen={fullscreen === 'visualizer'}
                  onSelectTopic={setSelectedTopicId} openNext={next => openTopic(next.field, next.id)}
                  enter={entering} onEntered={() => setEntering(undefined)}
                  cover={hub === 'learn' ? undefined : <HubList hub={hub} open={openFromHub} sql={!theoryOn} counts={{ today: today.today.left.length, notes: notebook?.entries.filter(entry => !entry.solvedAt).length }} />}
                  uncover={() => { setHub('learn'); setRightPanelMode('learning'); }}
                  onCopyToEditor={handleCopyLearningToEditor}
                  onToggleFullscreen={() =>
                    setFullscreen((f) => (f === 'visualizer' ? 'none' : 'visualizer'))
                  }
                />}
                </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* 이론 공간. 코드를 쓰던 화면은 숨기기만 하므로 돌아오면 그대로다. */}
      {inTheory && <div className="learning-panel theory-space"><Suspense fallback={<p role="status" className="p-4 text-sm">이론을 불러오는 중…</p>}>
        <CsDialog key={csTurn} memory={csMemory} book={theory} setBook={hydrated && !restoring ? setTheory : undefined} wide={viewport.width >= 1000}
          openSql={() => setSqlOpen(true)} today={{ left: today.today.left.length, open: () => setTodayOpen(true) }} openWeek={() => setWeekOpen(true)} />
      </Suspense></div>}

      <SaveWarning status={saveStatus} onRetry={handleSave} onBackup={handleBackup} />
      {/* 최하단 상태 표시줄 */}
      {!viewport.keyboardOpen && !inTheory && (
        <StatusBar
          language={language}
          isRunning={isRunning}
          isTracing={isTracing}
          isRunningTests={isRunningTests}
          isWaiting={live?.waiting}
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
          onHistory={() => { setSaveOpen(false); setHistoryOpen(true); }}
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
        onOpenPackages={() => { setSettingsOpen(false); setPackageView({}); }}
        updateState={updateState}
        onRefreshApp={() => void applyUpdate()}
        onOpenDialog={setDialog}
      />

      {preview && !(merging && preview.planMerge) && <RestoreDialog imported={preview.imported} previous={preview.previous}
        onClose={() => setPreview(undefined)} onConfirm={() => void confirmRestore()} onMerge={preview.planMerge && (() => setMerging(true))} />}
      {preview?.planMerge && merging && <div className="learning-panel"><Suspense fallback={null}>
        <MergeDialog exportedAt={preview.imported.kind === 'all' ? preview.imported.exportedAt : undefined} planMerge={preview.planMerge} back={() => setMerging(false)} close={() => setPreview(undefined)} onMerge={choices => void confirmRestore(choices)} />
      </Suspense></div>}

      {/* 풀이 중에는 학습 패널을 열지 않고도 문제를 다시 읽는다. */}
      {shownProblem && <div className="learning-panel">
        <ProblemBank initial={shownProblem} solver={solver} close={() => setShownProblem(undefined)} />
      </div>}

      {exam.view && <div className="learning-panel"><Suspense fallback={null}>
        <ExamDialog exam={exam} language={choice} written={id => files.some(f => f.type === 'file' && f.name.startsWith(id) && !fixIdOf(f.name))}
          toReading={exam.sheet ? undefined : () => { exam.close(); showReading(); }}
          stop={exam.grading && jobKind === 'practice' ? handleStop : undefined} review={problem => { exam.close(); if (problem.own) setOwnView({ id: problem.id }); else setShownProblem(problem); }} />
      </Suspense></div>}

      {reading.open && <div className="learning-panel"><Suspense fallback={null}>
        <ReadingDialog reading={reading} grammar={grammar} language={study} tools={grammarTools} toCode={reading.sheet ? undefined : () => { reading.close(); showCodeExam(); }} />
      </Suspense></div>}
      {bookView && <div className="learning-panel"><Suspense fallback={null}>
        <BookDialog close={() => setBookView(undefined)} pending={bookView.pending} suggestion={`${activeProject?.name ?? '코드'} 정리`}
          current={activeFile ?? undefined} run={runSnippets} busy={!!jobKind} stop={jobKind === 'practice' ? handleStop : undefined} openCode={openBookCode} showToast={showToast} />
      </Suspense></div>}
      {todayOpen && <div className="learning-panel"><Suspense fallback={null}>
        <TodayDialog close={closeToday} state={today} memory={todayMemory} own={own} grammar={grammar} setGrammar={hydrated && !restoring ? setGrammar : undefined} sql={sql} setSql={hydrated && !restoring ? setSql : undefined} theory={theory} setTheory={hydrated && !restoring ? setTheory : undefined}
          notebook={notebook} setNotebook={hydrated && !restoring ? setNotebook : undefined} setDailyLog={hydrated && !restoring ? setDailyLog : undefined} grammarTools={grammarTools}
          sqlTools={{ run: runSnippets, busy: jobKind !== null, stop: jobKind === 'practice' ? handleStop : undefined }} runPractice={runPractice} files={files} activeProjectId={activeProjectId}
          openProblem={async (problem, name, lang) => { const opened = await openExamFile(problem, name, lang); if (opened) closeToday(); return opened; }} />
      </Suspense></div>}
      {weekOpen && <div className="learning-panel"><Suspense fallback={null}>
        <WeekDialog close={() => setWeekOpen(false)} log={week} records={records} theory={theoryOn} left={today.today.left.length} openToday={() => { setWeekOpen(false); setTodayOpen(true); }} go={(topic, wrong) => void openFromWeek(topic, wrong)} />
      </Suspense></div>}
      {sqlOpen && <div className="learning-panel"><Suspense fallback={null}>
        <SqlDialog close={() => setSqlOpen(false)} memory={sqlMemory} run={runSnippets} busy={!!jobKind} stop={jobKind === 'practice' ? handleStop : undefined}
          book={sql} setBook={hydrated && !restoring ? setSql : undefined} showToast={showToast} />
      </Suspense></div>}
      {helpLayout && <Suspense fallback={null}>
        {inTheory ? <TheoryHelp find={() => { closeHelp(); setFinding(true); }} close={closeHelp} /> : <HelpGuide key={helpLayout.start?.item.id} start={helpLayout.start} find={() => { closeHelp(); setFinding(true); }} close={closeHelp} show={showHelpZone} names={{ right: rightPanelMode === 'trace' ? '실행 추적' : hub !== 'learn' ? hubNames[hub] : rightPanelMode === 'grammar' ? '문법' : '학습 모드' }} />}
      </Suspense>}
      {finding && <Suspense fallback={null}><HelpFinder close={() => setFinding(false)} back={() => { setFinding(false); openHelp(); }} go={goToHelp} learn={learnFromHelp} follow={tour => void startTour(tour)} canAsk={canWaitForInput()} /></Suspense>}
      {touring && <Suspense fallback={null}><TourGuide tour={touring.tour} show={showTourZone} finish={keep => void endTour(keep)}
        away={!!touring.fileId && activeFile?.id !== touring.fileId} back={() => { if (!files.some(file => file.id === touring.fileId)) { void endTour(false); return; } if (touring.fileId) handleSelectFile(touring.fileId); }}
        reset={() => { if (touring.fileId) handleChangeContent(touring.fileId, touring.tour.code!); }}
        state={{ code: activeFile?.content ?? '', result: execResult, trace: traceResult, steps: traceResult?.steps.length ?? 0, step: traceStepIdx, running: isRunning || isTracing, waiting: !!live?.waiting, tab: bottomTab, mode: rightPanelOpen ? rightPanelMode : undefined, hub,
          stops: activeStops.length, line: cursor.line, topic: grammarView.topicId }} /></Suspense>}
      {landing && <Suspense fallback={null}><WindowLanding window={landing.window} start={landing.start} close={() => setLanding(undefined)} fail={lostWindow} /></Suspense>}
      {historyOpen && activeProject && <div className="learning-panel"><Suspense fallback={null}>
        <HistoryDialog key={activeProject.id} close={() => setHistoryOpen(false)} project={activeProject} files={files} running={!!jobKind}
          capture={captureVersion} restoreFile={restoreFile} openVersion={openVersion} changed={() => { clearTrace(); clearOutput(); }} showToast={showToast}
          pin={(id, code) => { const file = files.find(item => item.id === id); if (file) setPinned(old => ({ ...old, [runKey(file)]: code })); }} />
      </Suspense></div>}
      {packageView && <div className="learning-panel"><Suspense fallback={null}>
        <PackageDialog close={() => setPackageView(undefined)} initial={packageView.id} resetPython={() => handleResetWorker('python')} showToast={showToast}
          openSample={(name, code) => openGrammarFile(name, 'python', code)} />
      </Suspense></div>}
      {fixView && <div className="learning-panel"><Suspense fallback={null}>
        <FixDialog close={() => setFixView(undefined)} initial={fixView} language={choice} book={fixes} locked={examLocked}
          written={(id, lang) => !!findNamed(files, activeProjectId, fixFileName(id, lang))} open={openFixFile} />
      </Suspense></div>}
      {handOpen && <div className="learning-panel"><Suspense fallback={null}>
        <HandDialog close={() => setHandOpen(false)} memory={handMemory} language={language} book={hands} setBook={hydrated && !restoring ? setHands : undefined}
          current={activeFile?.type === 'file' && runnableLanguage(activeFile.name) ? { name: activeFile.name, language: runnableLanguage(activeFile.name)!, code: activeFile.content, stdin } : undefined}
          trace={traceQuietly} busy={jobKind !== null} stop={jobKind === 'practice' ? handleStop : undefined} openCode={(id, lang, code) => openGrammarFile(`${id}_추적${extensionOf(lang)}`, lang, code)} />
      </Suspense></div>}
      {ownView && <div className="learning-panel"><Suspense fallback={null}>
        <OwnDialog key={ownView.id ?? ''} close={() => setOwnView(undefined)} initial={ownView.id} book={ownProblems} setBook={setOwnProblems} problems={own} solver={solver}
          run={runSnippets} busy={jobKind !== null} stop={jobKind === 'practice' ? handleStop : undefined} current={activeFile?.type === 'file' ? activeFile : undefined} showToast={showToast} ask={() => { setOwnView(undefined); setAskView({}); }} />
      </Suspense></div>}
      {askView && <div className="learning-panel"><Suspense fallback={null}>
        <AskDialog close={() => setAskView(undefined)} topicId={askView.topicId} language={choice} exams={exams} review={review} book={ownProblems} setBook={setOwnProblems}
          run={runSnippets} busy={jobKind !== null} stop={jobKind === 'practice' ? handleStop : undefined} done={id => { setAskView(undefined); setOwnView({ id }); }} showToast={showToast} />
      </Suspense></div>}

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
    <AnsweredContext.Provider value={today.answered}>
      {workspace}
      {restoring && (
        <div role="status" className="fixed inset-0 z-[80] grid place-items-center bg-black/70 text-white">
          전체 백업을 저장하고 있습니다. 잠시 기다려 주세요.
        </div>
      )}
    </AnsweredContext.Provider>
  );
}

export default App;
