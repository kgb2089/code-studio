import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type {
  AppSettings, BottomTab, EngineStatus, ExecutionResult, FileNode, Language, RightPanelMode,
} from '../types/ide';
import type { Grade } from '../grading/grading';
import type { TraceResult } from '../types/trace';
import {
  checkEngineCacheStatus,
  downloadAndCacheEngine,
} from './engineManager';
import { ProjectPathError } from '../storage/projectPaths';
import { buildProjectFiles } from './projectFiles';
import { RuntimeController } from './runtimeController';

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

interface ExecutionOptions {
  activeFile: FileNode | null;
  files: FileNode[];
  language: Language;
  stdin: string;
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
}

export function useExecution({
  activeFile, files, language, stdin, settings, grade, hydrated, blocked, restoreLock,
  setLanguage, setBottomTab, setBottomCollapsed, setRightPanelOpen, setRightPanelMode, showToast,
}: ExecutionOptions) {
  const currentJob = useRef<ActiveJob | null>(null);
  const [jobKind, setJobKind] = useState<JobKind | null>(null);
  const isRunning = jobKind === 'run';
  const isTracing = jobKind === 'trace' || jobKind === 'practice';
  const isRunningTests = jobKind === 'tests';
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [traceStepIdx, setTraceStepIdx] = useState(0);
  const [pythonEngine, setPythonEngine] = useState<EngineStatus>(INITIAL_ENGINE_STATUS);
  const [cEngine, setCEngine] = useState<EngineStatus>(INITIAL_ENGINE_STATUS);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const runtimeRef = useRef<RuntimeController | null>(null);

  // Web Worker 런타임 컨트롤러 및 엔진 캐시 상태 확인
  useEffect(() => {
    runtimeRef.current = new RuntimeController((lang, phase, message, progress) => {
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
    if (!hydrated || !cached || warmed.current || !navigator.serviceWorker?.controller) return;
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
    void checkEngineCacheStatus(job.language).then(job.language === 'python' ? setPythonEngine : setCEngine);
  }, []);

  // 편집기의 파일·입력·결과와 분리하되 중단, 복원 잠금, 동시 실행 방지는 공유한다.
  const practiceJob = useCallback(async <T,>(lang: Language, code: string,
    run: (runtime: RuntimeController, params: Parameters<RuntimeController['runCode']>[0]) => Promise<T>) => {
    const runtime = runtimeRef.current;
    if (!runtime || currentJob.current || restoreLock.current || !hydrated || blocked) return;
    const job: ActiveJob = {kind: 'practice', language: lang};
    currentJob.current = job;
    setJobKind(job.kind);
    const filename = lang === 'python' ? 'main.py' : 'main.c';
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

  // 여섯 정렬의 집계 출력은 전체 추적을 만들지 않고 일반 실행으로 확인한다.
  const runPracticeOutput = useCallback((lang: Language, code: string) =>
    practiceJob(lang, code, (runtime, params) => runtime.runCode(params)), [practiceJob]);

  // 버튼, 에디터, 전역 단축키가 같은 작업을 공유한다. 렌더링 전 중복 요청도 차단한다.
  const execute = useCallback(async (kind: Exclude<JobKind, 'practice'>) => {
    const runtime = runtimeRef.current;
    if (!runtime || currentJob.current || restoreLock.current || !hydrated || blocked) return;
    if (!activeFile) {
      showToast('파일을 먼저 선택해 주세요.');
      return;
    }
    if (kind === 'tests' && !grade) return;
    const runLang: Language = activeFile.name.endsWith('.py') ? 'python'
      : activeFile.name.endsWith('.c') ? 'c' : language;
    const job = { kind, language: runLang };
    currentJob.current = job;
    setJobKind(kind);
    setLanguage(runLang);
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

      if (kind === 'trace') {
        setRightPanelOpen(true);
        setRightPanelMode('trace');
        const res = await runtime.traceCode({ ...params, maxSteps: settings.maxTraceSteps });
        if (currentJob.current !== job) return;
        setTraceResult(res);
        setTraceStepIdx(0);
        setExecResult({
          language: runLang, ok: res.ok, compiled: res.compiled,
          stdout: res.stdout, stderr: res.stderr, compileOutput: res.compileOutput,
          preparationTimeMs: res.preparationTimeMs, compileTimeMs: res.compileTimeMs,
          diagnostics: (res.diagnostics ?? []).map(project.locate), exitCode: res.exitCode ?? null,
          executionTimeMs: res.executionTimeMs, truncatedOutput: res.truncatedOutput,
          terminatedReason: res.terminatedReason, stdoutTruncated: res.stdoutTruncated,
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
        const res = await runtime.runCode(params);
        if (currentJob.current !== job) return;
        setExecResult({ ...res, diagnostics: res.diagnostics.map(project.locate) });
        if (!res.ok && res.diagnostics.length && res.terminatedReason === 'compile_error') {
          setBottomTab('problems');
        }
        return;
      }

      setBottomTab('tests');
      await grade?.(
        input => runtime.runCode({ ...params, stdin: input }),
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
  }, [finishJob, activeFile, hydrated, blocked, restoreLock, grade, language, files, stdin,
    settings.timeoutSec, settings.maxTraceSteps, showToast, setLanguage, setBottomTab,
    setBottomCollapsed, setRightPanelOpen, setRightPanelMode]);

  const handleRun = useCallback(() => execute('run'), [execute]);
  const handleTrace = useCallback(() => execute('trace'), [execute]);
  const handleRunAllTestCases = useCallback(() => execute('tests'), [execute]);

  const handleStop = useCallback(() => {
    const job = currentJob.current;
    if (!job) return;
    currentJob.current = null;
    setJobKind(null);
    runtimeRef.current?.stop(job.language);
    showToast(job.kind === 'tests' ? '채점을 중단했습니다. 완료된 결과만 표시합니다.' : '실행을 중단했습니다.');
  }, [showToast]);

  const handleResetWorker = useCallback(
    (lang: Language) => {
      if (currentJob.current?.language === lang) handleStop();
      runtimeRef.current?.reset(lang);
      showToast(`${lang === 'python' ? 'Python' : 'C17'} 워커를 초기화했습니다.`);
    },
    [handleStop, showToast]
  );

  // 오프라인 엔진 다운로드 & 재설치
  const handleDownloadEngine = useCallback(
    async (lang: Language, reinstall = false) => {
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
    setTraceStepIdx(0);
  }, []);
  const clearOutput = useCallback(() => {
    setExecResult(null);
  }, []);

  return {
    pythonEngine, cEngine, isOnline, jobKind, getJobKind, isRunning, isTracing, isRunningTests,
    execResult, traceResult, traceStepIdx, setTraceStepIdx,
    runPractice, runPracticeOutput, handleRun, handleTrace, handleRunAllTestCases, handleStop, handleResetWorker,
    handleDownloadEngine, handleClearReinstallEngine, clearTrace, clearOutput,
  };
}
