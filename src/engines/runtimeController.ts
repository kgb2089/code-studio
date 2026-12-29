import { canWaitForInput } from './inputSupport';
import type { ExecutionResult, Language } from '../types/ide';
import type { TraceResult } from '../types/trace';

type WorkerStatusCallback = (lang: Language, phase: string, message: string, progress?: number) => void;

/** 실행 중인 프로그램이 입력을 기다린다. */
export interface InputRequest {
  /** 기다리기 전까지의 출력 */
  stdout: string;
  stderr: string;
  /** 줄바꿈까지 포함한 입력. null이면 더 입력할 것이 없다고 알린다. */
  send: (text: string | null) => void;
}

interface PendingJob<T> {
  id: string;
  resolve: (value: T) => void;
  reject: (err: Error) => void;
  timer: number;
  startExecution?: () => number;
  /** 입력을 받은 뒤 시간 제한을 처음부터 다시 잰다. */
  restart?: () => number;
  onInput?: (request: InputRequest) => void;
  /** 답이 전달됐다고 확인할 때까지 다시 보내는 타이머 */
  resend?: number;
}

/**
 * Python(Pyodide) 및 C(YoWASP Clang + WASI) Web Worker 생명주기를 관리하는 컨트롤러.
 * - 실행 중 UI 프리징 방지
 * - 시간 제한(Timeout) 초과 시 워커 강제 종료 후 자동 재생성
 * - 사용자 강제 중단(Stop) 및 엔진 초기화(Reset) 지원
 */
export class RuntimeController {
  private workers: Partial<Record<Language, Worker>> = {};
  private preparing: Partial<Record<Language, PendingJob<void>>> = {};
  private pending: Partial<Record<Language, PendingJob<any>>> = {};
  /** 서비스 워커가 화면을 맡은 뒤에 만든 워커인지 기억한다. 그 전에 만든 워커의 요청은 가로챌 수 없다. */
  private controlled: Partial<Record<Language, boolean>> = {};
  private onStatus?: WorkerStatusCallback;

  constructor(onStatus?: WorkerStatusCallback) {
    this.onStatus = onStatus;
  }

  private getBaseUrl(): string {
    return new URL('./', window.location.href).href;
  }

  private spawnWorker(lang: Language, asks = false): Worker {
    if (asks && !this.controlled[lang] && !this.preparing[lang]) this.terminateWorker(lang);
    const existing = this.workers[lang];
    if (existing) return existing;
    this.controlled[lang] = canWaitForInput();

    const worker =
      lang === 'python'
        ? new Worker(new URL('../workers/python.worker.ts', import.meta.url), { type: 'module' })
        : lang === 'javascript'
        // 배포한 앱에서는 코드를 importScripts로 불러오려고 모듈이 아닌 워커를 쓴다.
        ? import.meta.env.DEV ? new Worker(new URL('../workers/javascript.worker.ts', import.meta.url), { type: 'module' })
          : new Worker(new URL('../workers/javascript.worker.ts', import.meta.url))
        : new Worker(new URL('../workers/c.worker.ts', import.meta.url), { type: 'module' });

    worker.onmessage = (event: MessageEvent<any>) => {
      if (this.workers[lang] !== worker) return;
      const data = event.data;
      if (data.type === 'status') {
        this.onStatus?.(lang, data.phase, data.message, data.progress);
        return;
      }

      const init = this.preparing[lang];
      if (init && data.id === init.id) {
        window.clearTimeout(init.timer);
        delete this.preparing[lang];
        if (data.type === 'init-result') init.resolve();
        else init.reject(new Error(data.error || '엔진 준비 실패'));
        return;
      }
      const job = this.pending[lang];
      if (!job || data.id !== job.id) return;

      if (data.type === 'prepared') {
        if (job.startExecution) {
          window.clearTimeout(job.timer);
          job.timer = job.startExecution();
          job.startExecution = undefined;
        }
        return;
      }
      if (data.type === 'input') {
        // 사람을 기다리는 동안은 시간 제한을 멈춘다.
        window.clearTimeout(job.timer);
        job.onInput?.({ stdout: data.stdout, stderr: data.stderr, send: text => this.answer(lang, job, data.key, text) });
        return;
      }
      if (data.type === 'input-done') {
        this.clearTimers(job);
        if (job.restart) job.timer = job.restart();
        return;
      }
      this.clearTimers(job);
      delete this.pending[lang];
      // JavaScript 코드는 워커의 전역을 바꿀 수 있어 한 번 쓴 워커를 다시 쓰지 않는다.
      if (lang === 'javascript') this.terminateWorker(lang);

      if (data.type === 'error') {
        job.reject(new Error(data.error || '알 수 없는 실행 오류'));
      } else if (data.type === 'run-result' || data.type === 'trace-result') {
        job.resolve(data.result);
      }
    };

    worker.onerror = (err) => {
      if (this.workers[lang] !== worker) return;
      const job = this.pending[lang];
      if (job) {
        this.clearTimers(job);
        delete this.pending[lang];
        job.reject(new Error(err.message || 'Web Worker 실행 중 오류가 발생했습니다.'));
      }
      this.terminateWorker(lang);
    };

    this.workers[lang] = worker;
    return worker;
  }

  private clearTimers(job: PendingJob<unknown>) {
    window.clearTimeout(job.timer);
    window.clearInterval(job.resend);
  }

  /** 서비스 워커가 그사이 다시 시작하면 맡긴 답이 사라진다. 워커가 받았다고 알릴 때까지 다시 보낸다. */
  private answer(lang: Language, job: PendingJob<unknown>, key: string, text: string | null) {
    if (this.pending[lang] !== job) return;
    const post = () => navigator.serviceWorker?.controller?.postMessage({ type: 'INPUT', key, text });
    window.clearInterval(job.resend);
    job.resend = window.setInterval(post, 1000);
    post();
  }

  private terminateWorker(lang: Language) {
    const init = this.preparing[lang];
    if (init) {
      window.clearTimeout(init.timer);
      delete this.preparing[lang];
      init.reject(new Error('엔진 준비가 중단되었습니다.'));
    }
    const w = this.workers[lang];
    if (w) {
      w.terminate();
      delete this.workers[lang];
    }
  }

  /**
   * 실행 엔진 초기화(워밍업)
   */
  public async initEngine(lang: Language): Promise<void> {
    if (this.workers[lang]) return;
    const worker = this.spawnWorker(lang);
    const id = `${lang}_init_${Date.now()}`;
    return new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        delete this.preparing[lang];
        if (!this.pending[lang]) this.terminateWorker(lang);
        reject(new Error('엔진 초기화 시간이 초과되었습니다.'));
      }, 120000);

      this.preparing[lang] = {
        id,
        resolve,
        reject,
        timer,
      };
      worker.postMessage({ type: 'init', id, baseUrl: this.getBaseUrl() });
    });
  }

  // 초기 다운로드가 실행 제한 시간을 소모하지 않도록 준비 단계에 별도 상한을 둔다.
  private preparationTimer(lang: Language, id: string) {
    return window.setTimeout(() => {
      const job = this.pending[lang];
      if (job?.id !== id) return;
      delete this.pending[lang];
      this.terminateWorker(lang);
      job.reject(new Error('엔진 준비 시간(120초)을 초과했습니다. 연결 상태와 오프라인 설치를 확인하세요.'));
    }, 120000);
  }

  /**
   * 실제 코드 실행
   */
  public async runCode(params: {
    language: Language;
    code: string;
    filename: string;
    files: Record<string, string>;
    stdin: string;
    timeoutSec: number;
    /** 있으면 모자란 입력을 실행 중에 물어본다. */
    onInput?: (request: InputRequest) => void;
  }): Promise<ExecutionResult> {
    const { language, code, filename, files, stdin, timeoutSec, onInput } = params;
    const asks = !!onInput && canWaitForInput();
    // 이전 실행이 남아있다면 중단
    if (this.pending[language]) {
      this.stop(language);
    }

    const worker = this.spawnWorker(language, asks);
    const id = `${language}_run_${Date.now()}`;
    const timeoutMs = Math.max(2000, timeoutSec * 1000);

    return new Promise<ExecutionResult>((resolve) => {
      const startExecution = () => window.setTimeout(() => {
        this.terminateWorker(language);
        delete this.pending[language];
        resolve({
          language,
          ok: false,
          stdout: '',
          stderr: `실행 시간 제한(${timeoutSec}초)을 초과하여 강제 중단되었습니다.\n무한 반복문이 있는지 확인하세요.`,
          diagnostics: [],
          exitCode: null,
          executionTimeMs: timeoutMs,
          terminatedReason: 'timeout',
        });
      }, timeoutMs);

      this.pending[language] = {
        id,
        resolve,
        reject: (err) => {
          resolve({
            language,
            ok: false,
            stdout: '',
            stderr: err.message,
            diagnostics: [],
            exitCode: null,
            executionTimeMs: 0,
            terminatedReason: 'runtime_error',
          });
        },
        timer: this.preparationTimer(language, id),
        startExecution,
        ...(asks ? { restart: startExecution, onInput } : {}),
      };

      worker.postMessage({
        type: 'run',
        id,
        baseUrl: this.getBaseUrl(),
        code,
        filename,
        files,
        stdin,
        ...(asks ? { interactive: true } : {}),
      });
    });
  }

  /**
   * 실제 코드 실행 추적 (Python: sys.settrace, C: Clang 계측 실행)
   */
  public async traceCode(params: {
    language: Language;
    code: string;
    filename: string;
    files: Record<string, string>;
    stdin: string;
    timeoutSec: number;
    maxSteps: number;
    /** 있으면 이 줄을 지날 때만 상태를 기록한다. */
    breakpoints?: number[];
    /** 조건을 붙인 줄. 조건이 맞을 때만 멈춘다. */
    conditions?: Record<number, string>;
    onInput?: (request: InputRequest) => void;
  }): Promise<TraceResult> {
    const { language, code, filename, files, stdin, timeoutSec, maxSteps, breakpoints, conditions, onInput } = params;
    const asks = !!onInput && canWaitForInput();
    if (this.pending[language]) {
      this.stop(language);
    }

    const worker = this.spawnWorker(language, asks);
    const id = `${language}_trace_${Date.now()}`;
    const timeoutMs = Math.max(4000, timeoutSec * 1000);

    return new Promise<TraceResult>((resolve) => {
      const startExecution = () => window.setTimeout(() => {
        this.terminateWorker(language);
        delete this.pending[language];
        resolve({
          language,
          ok: false,
          isRealExecution: true,
          steps: [],
          stdout: '',
          stderr: `실행 추적 시간 제한(${timeoutSec}초)을 초과하여 중단되었습니다.`,
          executionTimeMs: timeoutMs,
          warnings: ['무한 반복문이 있거나 입력 크기가 너무 큽니다.'],
          errorMessage: '실행 추적 시간 초과',
          terminatedReason: 'timeout', exitCode: null,
        });
      }, timeoutMs);

      this.pending[language] = {
        id,
        resolve,
        reject: (err) => {
          resolve({
            language,
            ok: false,
            isRealExecution: true,
            steps: [],
            stdout: '',
            stderr: err.message,
            executionTimeMs: 0,
            warnings: [],
            errorMessage: err.message,
            terminatedReason: 'runtime_error', exitCode: null,
          });
        },
        timer: this.preparationTimer(language, id),
        startExecution,
        ...(asks ? { restart: startExecution, onInput } : {}),
      };

      worker.postMessage({
        type: 'trace',
        id,
        baseUrl: this.getBaseUrl(),
        code,
        filename,
        files,
        stdin,
        ...(asks ? { interactive: true } : {}),
        maxSteps,
        ...(breakpoints?.length ? { breakpoints, ...(conditions ? { conditions } : {}) } : {}),
      });
    });
  }

  /**
   * 실행 강제 중단 (무한 루프 즉시 정지)
   */
  public stop(lang: Language): void {
    const job = this.pending[lang];
    if (job) {
      this.clearTimers(job);
      delete this.pending[lang];
      job.resolve({
        language: lang,
        ok: false,
        isRealExecution: true,
        steps: [],
        stdout: '',
        stderr: '사용자가 실행을 중단했습니다.',
        diagnostics: [],
        exitCode: null,
        executionTimeMs: 0,
        warnings: [],
        terminatedReason: 'user',
        errorMessage: '사용자가 실행을 중단했습니다.',
      });
    }
    this.terminateWorker(lang);
  }

  /**
   * 실행 엔진(Worker) 완전 초기화
   */
  public reset(lang: Language): void {
    this.stop(lang);
    this.onStatus?.(lang, 'idle', '엔진이 초기화되었습니다.');
  }

  public dispose(): void {
    this.stop('python');
    this.stop('c');
    this.stop('javascript');
  }
}
