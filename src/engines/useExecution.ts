import { snippetFiles } from '../learning/grammar/listing';
import type { BreakStop } from './breakCondition';
import type { LiveRun } from '../components/LiveInput';
import type { VersusRun } from '../components/VersusPanel';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type {
  AppSettings, BottomTab, EngineStatus, ExecutionResult, FileNode, InputEntry, Language, RightPanelMode, StudyLanguage,
} from '../types/ide';
import type { Grade } from '../grading/grading';
import type { TraceResult } from '../types/trace';
import {
  checkEngineCacheStatus,
  downloadAndCacheEngine,
} from './engineManager';
import { ProjectPathError } from '../storage/projectPaths';
import { buildProjectFiles } from './projectFiles';
import { canWaitForInput } from './inputSupport';
import { languageInfo, languageName, runnableLanguage } from './languages';
import { RuntimeController, type InputRequest } from './runtimeController';

type JobKind = 'run' | 'trace' | 'tests' | 'practice';
interface ActiveJob {
  kind: JobKind;
  language: Language;
}

const INITIAL_ENGINE_STATUS: EngineStatus = {
  state: 'checking',
  cached: false,
  version: '확인 중...',
  totalBytes: 0,
  downloadedBytes: 0,
  progress: 0,
  message: '상태 확인 중...',
};

/** 브라우저가 직접 실행하므로 받을 것이 없다. */
export const JS_ENGINE_STATUS: EngineStatus = {
  state: 'ready', cached: true, version: '브라우저 내장', totalBytes: 0, downloadedBytes: 0, progress: 100, message: '받지 않고 바로 실행합니다.',
};
const hasEngine = (language: Language): language is StudyLanguage => language !== 'javascript';

interface ExecutionOptions {
  activeFile: FileNode | null;
  files: FileNode[];
  language: Language;
  stdin: string;
  /** 표준 입력에 적은 값이 있어도 실행 중에 물어본다. */
  askInput: boolean;
  settings: AppSettings;
  grade: Grade | null;
  hydrated: boolean;
  blocked: boolean;
  restoreLock: RefObject<boolean>;
  setLanguage: (language: Language) => void;
  setBottomTab: (tab: BottomTab) => void;
  setBottomCollapsed: (collapsed: boolean) => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightPanelMode: (mode: RightPanelMode) => void;
  showToast: (message: string) => void;
  /** 실행을 시작한 코드를 알린다. 고친 뒤의 코드와 비교할 때 쓴다. */
  onExecute?: (file: FileNode) => void;
  /** 입력칸이 보이도록 전체 화면을 푼다. */
  onAskInput?: () => void;
}

export function useExecution({
  activeFile, files, language, stdin, askInput, settings, grade, hydrated, blocked, restoreLock,
  setLanguage, setBottomTab, setBottomCollapsed, setRightPanelOpen, setRightPanelMode, showToast, onExecute, onAskInput,
}: ExecutionOptions) {
  const currentJob = useRef<ActiveJob | null>(null);
  const [jobKind, setJobKind] = useState<JobKind | null>(null);
  const isRunning = jobKind === 'run';
  const isTracing = jobKind === 'trace' || jobKind === 'practice';
  const isRunningTests = jobKind === 'tests';
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  // 입력을 물어본 실행에만 있다. 저장하지 않는다.
  const [live, setLive] = useState<LiveRun | null>(null);
  const reply = useRef<((text: string | null) => void) | null>(null);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [versus, setVersus] = useState<VersusRun>();
  const [traceStepIdx, setTraceStepIdx] = useState(0);
  const [pythonEngine, setPythonEngine] = useState<EngineStatus>(INITIAL_ENGINE_STATUS);
  const [cEngine, setCEngine] = useState<EngineStatus>(INITIAL_ENGINE_STATUS);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const runtimeRef = useRef<RuntimeController | null>(null);

  // Web Worker 런타임 컨트롤러 및 엔진 캐시 상태 확인
  useEffect(() => {
    runtimeRef.current = new RuntimeController((lang, phase, message, progress) => {
      if (!hasEngine(lang)) return;
      const setter = lang === 'python' ? setPythonEngine : setCEngine;
      setter((prev) => ({
        ...prev,
        state:
          phase === 'ready'
            ? 'ready'
            : phase === 'initializing'
              ? 'initializing'
              : 'idle',
        message,
        progress: typeof progress === 'number' ? progress : prev.progress,
      }));
    });

    let checkId = 0;
    const refreshCaches = () => {
      const id = ++checkId;
      void Promise.all([checkEngineCacheStatus('python'), checkEngineCacheStatus('c')]).then(([py, c]) => {
        if (id !== checkId) return;
        setPythonEngine(prev => prev.state === 'downloading' ? prev : py);
        setCEngine(prev => prev.state === 'downloading' ? prev : c);
      });
    };
    refreshCaches();
    navigator.serviceWorker?.addEventListener('controllerchange', refreshCaches);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      checkId++;
      navigator.serviceWorker?.removeEventListener('controllerchange', refreshCaches);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      currentJob.current = null;
      runtimeRef.current?.dispose();
      runtimeRef.current = null;
    };
  }, []);

  // 이미 설치된 첫 언어 한 개만 미리 준비한다. 실행과 겹치면 워커의 초기화 Promise를 공유한다.
  const warmed = useRef(false);
  const cached = (language === 'python' ? pythonEngine : cEngine).cached;
  useEffect(() => {
    if (!hydrated || !hasEngine(language) || !cached || warmed.current || !navigator.serviceWorker?.controller) return;
    const timer = window.setTimeout(() => {
      if (document.hidden || currentJob.current || !runtimeRef.current) return;
      warmed.current = true;
      void runtimeRef.current.initEngine(language).catch(() => {
        if (!currentJob.current && runtimeRef.current) {
          void checkEngineCacheStatus(language).then(language === 'python' ? setPythonEngine : setCEngine);
        }
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [hydrated, language, cached]);

  const finishJob = useCallback((job: ActiveJob) => {
    if (currentJob.current !== job) return;
    currentJob.current = null;
    setJobKind(null);
    reply.current = null;
    setLive(null);
    if (hasEngine(job.language)) void checkEngineCacheStatus(job.language).then(job.language === 'python' ? setPythonEngine : setCEngine);
  }, []);

  // 편집기의 파일·입력·결과와 분리하되 중단, 복원 잠금, 동시 실행 방지는 공유한다.
  const practiceJob = useCallback(async <T,>(lang: Language, code: string,
    run: (runtime: RuntimeController, params: Parameters<RuntimeController['runCode']>[0]) => Promise<T>) => {
    const runtime = runtimeRef.current;
    if (!runtime || currentJob.current || restoreLock.current || !hydrated || blocked) return;
    const job: ActiveJob = {kind: 'practice', language: lang};
    currentJob.current = job;
    setJobKind(job.kind);
    const filename = languageInfo[lang].main;
    try {
      const result = await run(runtime, {
        language: lang, code, filename, files: {[filename]: code},
        stdin: '', timeoutSec: settings.timeoutSec,
      });
      if (currentJob.current === job) return result;
    } catch (error) {
      if (currentJob.current === job) {
        runtime.stop(lang);
        throw error;
      }
    } finally {
      finishJob(job);
    }
  }, [restoreLock, hydrated, blocked, settings.timeoutSec, finishJob]);

  const runPractice = useCallback((lang: Language, code: string) =>
    practiceJob(lang, code, (runtime, params) => runtime.traceCode({...params, maxSteps: settings.maxTraceSteps})),
    [practiceJob, settings.maxTraceSteps]);

  /** 지금 파일을 추적하되 결과를 화면에 띄우지 않는다. 손으로 추적하는 동안 답이 보이지 않게 한다. */
  const traceQuietly = useCallback(async () => {
    const lang = activeFile && runnableLanguage(activeFile.name);
    if (!activeFile || !lang) return;
    const project = buildProjectFiles(activeFile, files);
    if (project.conflict) return void showToast('같은 경로가 겹칩니다. 이름이나 위치를 변경하세요.');
    return practiceJob(lang, activeFile.content, (runtime, params) => runtime.traceCode({ ...params, filename: project.filename, files: project.contents, stdin, maxSteps: settings.maxTraceSteps }));
  }, [practiceJob, activeFile, files, stdin, settings.maxTraceSteps, showToast]);

  // 여섯 정렬의 집계 출력은 전체 추적을 만들지 않고 일반 실행으로 확인한다.
  const runPracticeOutput = useCallback((lang: Language, code: string) =>
    practiceJob(lang, code, (runtime, params) => runtime.runCode(params)), [practiceJob]);

  /** 실행 한 번에서 오간 입력을 모은다. replay가 있으면 앞 실행에서 보낸 입력을 먼저 그대로 쓴다. */
  const listen = useCallback((job: ActiveJob, replay: readonly InputEntry[] = []) => {
    const session: { inputs: InputEntry[]; stdout: string; onInput: (request: InputRequest) => void } = {
      inputs: [], stdout: '',
      onInput: ({ stdout, stderr, send }) => {
        if (currentJob.current !== job) return;
        session.stdout = stdout;
        const before = replay[session.inputs.length];
        if (before) {
          session.inputs.push({ at: stdout.length, text: before.text });
          send(before.text);
          return;
        }
        reply.current = text => {
          reply.current = null;
          session.inputs.push({ at: stdout.length, text });
          // 답을 받은 프로그램이 곧바로 다시 물을 수 있어 화면을 먼저 바꾼다.
          setLive({ stdout, stderr, inputs: [...session.inputs], waiting: false });
          send(text);
        };
        setLive({ stdout, stderr, inputs: [...session.inputs], waiting: true });
        setBottomCollapsed(false);
        setBottomTab('output');
        onAskInput?.();
      },
    };
    return session;
  }, [setBottomCollapsed, setBottomTab, onAskInput]);
  const sendInput = useCallback((text: string | null) => reply.current?.(text), []);

  /** 문법 문제처럼 짧은 코드를 차례로 실행한다. 중단하거나 until이 참이면 남은 코드를 실행하지 않는다. */
  const runSnippets = useCallback((lang: Language, snippets: readonly { code: string; stdin: string }[],
    until?: (result: ExecutionResult, index: number) => boolean) =>
    practiceJob(lang, '', async (runtime, params) => {
      const results: ExecutionResult[] = [];
      for (const [index, { code, stdin }] of snippets.entries()) {
        const result = await runtime.runCode({ ...params, ...snippetFiles(code, params.filename), stdin });
        if (result.terminatedReason === 'user') break;
        results.push(result);
        if (until?.(result, index)) break;
      }
      return results;
    }), [practiceJob]);

  // 버튼, 에디터, 전역 단축키가 같은 작업을 공유한다. 렌더링 전 중복 요청도 차단한다.
  const execute = useCallback(async (kind: Exclude<JobKind, 'practice'>, grader: Grade | null = grade,
    breakpoints?: readonly BreakStop[], beforeCode?: string) => {
    const runtime = runtimeRef.current;
    if (!runtime || currentJob.current || restoreLock.current || !hydrated || blocked) return;
    if (!activeFile) {
      showToast('파일을 먼저 선택해 주세요.');
      return;
    }
    if (kind === 'tests' && !grader) return;
    const runLang: Language = runnableLanguage(activeFile.name) ?? language;
    const job = { kind, language: runLang };
    currentJob.current = job;
    setJobKind(kind);
    setLanguage(runLang);
    onExecute?.(activeFile);
    try {
      const project = buildProjectFiles(activeFile, files);
      if (project.conflict) throw new ProjectPathError('같은 경로가 겹칩니다. 이름이나 위치를 변경하세요.');
      const params = {
        language: runLang,
        code: activeFile.content,
        filename: project.filename,
        files: project.contents,
        stdin,
        timeoutSec: settings.timeoutSec,
      };
      // 표준 입력을 적어 두었으면 지금까지처럼 그 값만 쓴다. 채점은 언제나 정해진 입력만 쓴다.
      const canAsk = kind !== 'tests' && canWaitForInput();
      const asks = canAsk && (!stdin || askInput);
      if (asks) params.stdin = '';
      const reads = (code: string) => /\b(?:input|scanf|fscanf|getchar|getc|fgetc|fgets|fread|getline|prompt|createInterface)\s*\(|\bstdin\b|\breadFileSync\(\s*0\b/.test(code);
      const inputNote = ({ linked }: { linked?: string[] }) => canAsk && !asks
        && [activeFile.content, ...(linked ?? []).map(name => project.contents[name] ?? '')].some(reads) ? { usedStdin: true } : {};
      const withInputs = <T extends { stdout: string; terminatedReason?: ExecutionResult['terminatedReason'] }>(result: T, session: ReturnType<typeof listen>) =>
        !session.inputs.length ? {} : { inputs: session.inputs, ...(result.terminatedReason === 'timeout' ? { stdout: session.stdout } : {}) };

      if (kind === 'trace') {
        setRightPanelOpen(true);
        setRightPanelMode('trace');
        // 수정 전 코드도 같은 입력과 같은 프로젝트 파일로 먼저 실행한다. 진입 파일의 내용만 바꾼다.
        const first = listen(job);
        const before = beforeCode === undefined ? undefined : await runtime.traceCode({ ...params, ...(asks ? { onInput: first.onInput } : {}), code: beforeCode,
          files: { ...params.files, [project.filename]: beforeCode }, maxSteps: settings.maxTraceSteps });
        if (currentJob.current !== job) return;
        const session = listen(job, first.inputs);
        const conditions = breakpoints?.flatMap(({ line, condition }) => condition ? [[line, condition] as const] : []);
        const res = await runtime.traceCode({ ...params, ...(asks ? { onInput: session.onInput } : {}), maxSteps: settings.maxTraceSteps,
          ...(breakpoints ? { breakpoints: breakpoints.map(stop => stop.line) } : {}),
          ...(conditions?.length ? { conditions: Object.fromEntries(conditions) } : {}) });
        if (currentJob.current !== job) return;
        setTraceResult(res);
        setVersus(before && { before, after: res, beforeCode: beforeCode!, afterCode: activeFile.content });
        setTraceStepIdx(0);
        setExecResult({
          language: runLang, ok: res.ok, compiled: res.compiled,
          stdout: res.stdout, stderr: res.stderr, compileOutput: res.compileOutput,
          preparationTimeMs: res.preparationTimeMs, compileTimeMs: res.compileTimeMs,
          diagnostics: (res.diagnostics ?? []).map(project.locate), exitCode: res.exitCode ?? null,
          executionTimeMs: res.executionTimeMs, truncatedOutput: res.truncatedOutput,
          terminatedReason: res.terminatedReason, stdoutTruncated: res.stdoutTruncated,
          ...(res.figures ? { figures: res.figures, skippedFigures: res.skippedFigures } : {}),
          ...withInputs(res, session), ...inputNote(res),
          ...(res.linked ? { linked: res.linked, startedIn: res.startedIn } : {}),
        });
        if (!res.ok) {
          setBottomCollapsed(false);
          setBottomTab(res.diagnostics?.length ? 'problems' : 'output');
        }
        return;
      }

      setBottomCollapsed(false);
      if (kind === 'run') {
        setBottomTab('output');
        const session = listen(job);
        const res = await runtime.runCode({ ...params, ...(asks ? { onInput: session.onInput } : {}) });
        if (currentJob.current !== job) return;
        setExecResult({ ...res, ...withInputs(res, session), ...inputNote(res), diagnostics: res.diagnostics.map(project.locate) });
        if (!res.ok && res.diagnostics.length && res.terminatedReason === 'compile_error') {
          setBottomTab('problems');
        }
        return;
      }

      setBottomTab('tests');
      await grader?.(
        // 견줄 코드는 프로젝트의 다른 파일과 섞이지 않게 혼자 실행한다.
        (input, code) => runtime.runCode({ ...params, stdin: input,
          ...(code === undefined ? {} : { code, files: { [project.filename]: code } }) }),
        () => currentJob.current === job,
      );
    } catch (err) {
      if (currentJob.current === job) {
        if (err instanceof ProjectPathError) {
          showToast('주의 · ' + err.message);
          return;
        }
        runtime.stop(runLang);
        console.error('[실행] 작업 실패', err);
        showToast('실행을 시작하거나 결과를 받지 못했습니다. 엔진을 확인하고 다시 시도하세요.');
      }
    } finally {
      // 취소 전에 시작한 작업의 늦은 응답이 새 작업의 상태를 풀지 않게 한다.
      finishJob(job);
    }
  }, [finishJob, activeFile, hydrated, blocked, restoreLock, grade, language, files, stdin, askInput,
    settings.timeoutSec, settings.maxTraceSteps, showToast, setLanguage, setBottomTab,
    setBottomCollapsed, setRightPanelOpen, setRightPanelMode, onExecute, listen]);

  const handleRun = useCallback(() => execute('run'), [execute]);
  const handleTrace = useCallback(() => execute('trace'), [execute]);
  const handleBreakRun = useCallback(async (stops: readonly BreakStop[]) => {
    if (!stops.length) showToast('편집기의 줄 번호를 눌러 중단점을 먼저 추가하세요.');
    else await execute('trace', null, stops);
  }, [execute, showToast]);
  const handleVersusRun = useCallback((beforeCode: string) => execute('trace', null, undefined, beforeCode), [execute]);
  const handleRunAllTestCases = useCallback(() => execute('tests'), [execute]);
  // 문제의 예시도 같은 채점 경로와 중단 방식을 쓴다. 내 테스트 케이스는 읽지 않는다.
  const gradeWith = useCallback((grader: Grade | null) => execute('tests', grader), [execute]);

  const handleStop = useCallback(() => {
    const job = currentJob.current;
    if (!job) return;
    currentJob.current = null;
    setJobKind(null);
    runtimeRef.current?.stop(job.language);
    // 입력을 주고받던 실행이면 멈추기 전까지의 내용을 남긴다.
    if (live) setExecResult({ language: job.language, ok: false, stdout: live.stdout, stderr: live.stderr, diagnostics: [], exitCode: null,
      executionTimeMs: 0, terminatedReason: 'user', inputs: live.inputs });
    reply.current = null;
    setLive(null);
    showToast(job.kind === 'tests' ? '채점을 중단했습니다. 완료된 결과만 표시합니다.' : '실행을 중단했습니다.');
  }, [showToast, live]);

  const handleResetWorker = useCallback(
    (lang: Language) => {
      if (currentJob.current?.language === lang) handleStop();
      runtimeRef.current?.reset(lang);
      showToast(`${languageName(lang)} 워커를 초기화했습니다.`);
    },
    [handleStop, showToast]
  );

  // 오프라인 엔진 다운로드 & 재설치
  const handleDownloadEngine = useCallback(
    async (lang: Language, reinstall = false) => {
      if (!hasEngine(lang)) return;
      const setter = lang === 'python' ? setPythonEngine : setCEngine;
      try {
        await downloadAndCacheEngine(lang, (st) => setter(st), reinstall);
        showToast(`${lang === 'python' ? 'Python 3' : 'C17 Clang'} 오프라인 캐시 설치 완료!`);
      } catch (err) {
        const remaining = await checkEngineCacheStatus(lang);
        setter(() => ({
          ...remaining,
          state: 'error',
          error: err instanceof Error ? err.message : String(err),
          message: '다운로드 실패 (네트워크 연결 확인)',
        }));
      }
    },
    [showToast]
  );

  const handleClearReinstallEngine = useCallback(
    async (lang: Language) => {
      handleResetWorker(lang);
      await handleDownloadEngine(lang, true);
    },
    [handleDownloadEngine, handleResetWorker]
  );

  const getJobKind = useCallback(() => currentJob.current?.kind ?? null, []);
  const clearTrace = useCallback(() => {
    setTraceResult(null);
    setVersus(undefined);
    setTraceStepIdx(0);
  }, []);
  const clearOutput = useCallback(() => {
    setExecResult(null);
  }, []);

  return {
    pythonEngine, cEngine, jsEngine: JS_ENGINE_STATUS, isOnline, jobKind, getJobKind, isRunning, isTracing, isRunningTests,
    execResult, traceResult, traceStepIdx, setTraceStepIdx,
    runPractice, traceQuietly, runPracticeOutput, runSnippets, handleRun, handleTrace, handleBreakRun, handleVersusRun, versus, handleRunAllTestCases, gradeWith, handleStop, handleResetWorker,
    handleDownloadEngine, handleClearReinstallEngine, clearTrace, clearOutput,
    live, sendInput, canAsk: canWaitForInput(),
  };
}
