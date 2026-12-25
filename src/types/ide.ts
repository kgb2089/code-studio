export type Language = 'python' | 'c';

export type SupportedExtension = '.py' | '.c' | '.h' | '.txt';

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
export type SidebarTab = 'explorer' | 'projects' | 'learning';
export type RightPanelMode = 'trace' | 'learning';
export type FullscreenMode = 'none' | 'editor' | 'visualizer';
