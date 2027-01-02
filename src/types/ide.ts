export type Language = 'python' | 'c' | 'javascript';
/** 설명과 실습이 있는 언어 */
export type StudyLanguage = 'python' | 'c';

export type SupportedExtension = '.py' | '.c' | '.h' | '.js' | '.txt';

export type FileNodeType = 'file' | 'folder';

export interface FileNode {
  id: string;
  projectId: string;
  parentId: string | null;
  name: string;
  type: FileNodeType;
  content: string;
  isExample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  isExample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Diagnostic {
  // 워커 응답을 실행 당시의 프로젝트에 연결한 뒤에만 존재한다.
  fileId?: string;
  file: string;
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
  raw?: string;
}

/** 실행 중에 보낸 입력. 결과 화면에서 출력 사이에 끼워 보여 준다. */
export interface InputEntry {
  /** 이 입력을 기다릴 때까지 나온 표준 출력의 길이 */
  at: number;
  /** 보낸 그대로의 글자. null이면 입력을 끝낸 것이다. */
  text: string | null;
}

/** 그림 한 장. PNG를 담은 data 주소다. */
export type Figure = string;

export interface ExecutionResult {
  language: Language;
  ok: boolean;
  compiled?: boolean;
  stdout: string;
  stderr: string;
  compileOutput?: string;
  diagnostics: Diagnostic[];
  exitCode: number | null;
  preparationTimeMs?: number;
  compileTimeMs?: number;
  executionTimeMs: number;
  terminatedReason?: 'user' | 'timeout' | 'output_limit' | 'runtime_error' | 'compile_error';
  /** 표준 출력 또는 표준 오류가 잘렸을 때 화면에 경고한다. */
  truncatedOutput?: boolean;
  /** 채점에 쓰는 표준 출력 자체가 잘렸는지 구분한다. */
  stdoutTruncated?: boolean;
  /** C17에서 함께 컴파일한 다른 소스 파일 */
  linked?: string[];
  /** main이 없는 파일을 실행해 이 파일의 main에서 시작했다. */
  startedIn?: string;
  /** plt.show()로 보인 그림 */
  figures?: Figure[];
  /** 너무 많아서 보내지 않은 그림의 수 */
  skippedFigures?: number;
  inputs?: InputEntry[];
  /** 입력을 읽는 코드에 표준 입력 탭의 값을 썼다. 실행 중에 물어볼 수도 있었을 때만 남긴다. */
  usedStdin?: boolean;
}

export type EngineState = 'idle' | 'checking' | 'downloading' | 'initializing' | 'ready' | 'error';

export interface EngineStatus {
  state: EngineState;
  cached: boolean;
  version: string;
  totalBytes: number;
  downloadedBytes: number;
  progress: number; // 0 ~ 100
  message: string;
  error?: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  fontSize: number;
  tabSize: number;
  timeoutSec: number;
  maxTraceSteps: number;
  showAccessoryBar: 'auto' | 'always' | 'never';
  wordWrap: boolean;
  autoSave: boolean;
  /** false면 CS 이론을 숨긴다. 이전 설정에는 없으며 없으면 보인다. */
  showTheory?: boolean;
}

export interface TestCase {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  skipOutputCheck?: boolean;
}

// 화면에서만 쓰며 저장하는 TestCase에는 포함하지 않는다.
export interface DiagnosticHelp {
  title: string;
  checks: readonly [string, string];
}

export interface TestCaseRunResult {
  help?: DiagnosticHelp;
  testCaseId: string;
  status: 'pass' | 'fail' | 'error' | 'skipped';
  actualOutput: string;
  stderr: string;
  executionTimeMs: number;
}

export interface LayoutState {
  sidebarWidth: number;
  rightPanelWidth: number;
  bottomHeight: number;
  portraitVizHeight: number;
  sidebarOpen: boolean;
  rightPanelOpen: boolean;
  bottomCollapsed: boolean;
}

export interface WorkspaceSession {
  dailyLog?: import('../learning/daily').DailyLog;
  notebook?: import('../learning/review').Notebook;
  /** 문법 문제를 처음 풀거나 설명을 읽었다고 표시할 때부터 생긴다. */
  grammar?: import('../learning/grammar/records').GrammarBook;
  /** 모의시험을 처음 시작할 때부터 생긴다. */
  exams?: import('../learning/exam/records').ExamBook;
  /** 문제를 처음 만들거나 받을 때부터 생긴다. */
  /** SQL 실습의 문제 기록. 문법 기록과 모양이 같다. */
  sql?: import('../learning/grammar/records').GrammarBook;
  ownProblems?: import('../learning/own/records').OwnBook;
  /** 코드 읽기 시험을 처음 시작할 때부터 생긴다. */
  readings?: import('../learning/reading/records').ReadingBook;
  /** 오늘의 복습. 처음 답할 때부터 생긴다. */
  review?: import('../learning/today').TodayBook;
  /** CS 이론의 읽은 주제와 문제 기록. 처음 풀거나 다 읽었을 때부터 생긴다. */
  theory?: import('../learning/grammar/records').GrammarBook;
  /** 틀린 풀이 고치기. 까닭을 처음 고르거나 처음 고칠 때부터 생긴다. */
  fixes?: import('../learning/fix/records').FixBook;
  /** 손으로 추적하기. 처음 채점하거나 답을 열 때부터 생긴다. */
  hands?: import('../learning/hand/records').HandBook;
  /** 날마다 주제별로 푼 횟수. 주간 보고서가 쓰며 처음 답할 때부터 생긴다. */
  week?: import('../learning/week/log').WeekLog;
  learningProgress?: import('../learning/progress').LearningProgress;
  activeProjectId: string;
  activeFileId: string | null;
  openFileIds: string[];
  recentFileIds: string[];
  language: Language;
  stdin: string;
  testCases?: TestCase[];
}

export type BottomTab = 'output' | 'stdin' | 'tests' | 'problems' | 'debug';
export type SidebarTab = 'explorer' | 'learning';
/** 코드를 쓰는 화면과 편집기 없이 이론만 보는 화면 */
export type Space = 'code' | 'theory';
export type RightPanelMode = 'trace' | 'learning' | 'grammar';
export type FullscreenMode = 'none' | 'editor' | 'visualizer';
