/// <reference lib="webworker" />
import { breakLimitNote, mergeChecks, readConditions } from '../engines/breakpoints';
import { parsePythonDiagnostics } from '../engines/diagnostics';
import { openInput } from '../engines/inputChannel';
import { buildPythonTraceScript } from '../engines/pythonTracer';
import { createPackageLoader } from '../engines/packages/load';
import type { ExecutionResult } from '../types/ide';
import { dictId, listId, sameItem } from '../engines/pythonValues';
import type { TraceResult, TraceStep, TraceValue, TraceVariable } from '../types/trace';

interface RunRequest {
  type: 'init' | 'run' | 'trace';
  id: string;
  baseUrl: string;
  code?: string;
  filename?: string;
  files?: Record<string, string>;
  stdin?: string;
  /** 표준 입력이 비어 있어 모자란 입력을 화면에 물어본다. */
  interactive?: boolean;
  breakpoints?: number[];
  conditions?: Record<number, string>;
  maxOutputBytes?: number;
  maxSteps?: number;
}

const MAX_OUTPUT_DEFAULT = 512 * 1024;
let pyodideInstance: any = null;
let initPromise: Promise<any> | null = null;
let driverLoaded = false;
let packages: ReturnType<typeof createPackageLoader> | undefined;

async function ensurePyodide(baseUrl: string) {
  if (pyodideInstance) return pyodideInstance;
  if (initPromise) return initPromise;

  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const indexURL = `${cleanBase}${__ENGINE_MANIFEST__.engines.python.directory}`;

  self.postMessage({ type: 'status', phase: 'initializing', message: 'Python(Pyodide) 런타임 초기화 중...' });

  initPromise = (async () => {
    const mod = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`);
    const py = await mod.loadPyodide({
      indexURL,
    });
    pyodideInstance = py;
    self.postMessage({ type: 'status', phase: 'ready', message: `Python ${py.version} 준비 완료` });
    return py;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

function writeWorkspaceFiles(py: any, files: Record<string, string>) {
  const root = '/home/pyodide/workspace';
  // 이전 실행의 메모리 내 사본과 프로젝트 모듈만 비운다. 앱 저장소와는 별개다.
  py.runPython(`
import sys, os, shutil, importlib, linecache
def __cs_reset_workspace(root):
    os.chdir("/home/pyodide")
    for name, module in tuple(sys.modules.items()):
        path = getattr(module, "__file__", None)
        if isinstance(path, str) and path.startswith(root + "/"):
            sys.modules.pop(name, None)
    if os.path.islink(root):
        os.unlink(root)
    elif os.path.isdir(root):
        shutil.rmtree(root)
    sys.dont_write_bytecode = True
    linecache.clearcache()
__cs_reset_workspace("${root}")
`);
  py.FS.mkdirTree(root);
  for (const [relPath, content] of Object.entries(files)) {
    const normalized = relPath.replace(/^\/+/, '');
    if (normalized.split('/').includes('..')) throw new Error('프로젝트 밖의 파일 경로입니다.');
    const fullPath = `${root}/${normalized}`;
    const lastSlash = fullPath.lastIndexOf('/');
    if (lastSlash > 0) py.FS.mkdirTree(fullPath.slice(0, lastSlash));
    py.FS.writeFile(fullPath, content, { encoding: 'utf8' });
  }
}

/**
 * 이전 단계와 비교해 변경된 변수에 changed / previousDisplay를 표시합니다.
 */
function annotateStepDiffs(steps: TraceStep[]): TraceStep[] {
  let prevMap = new Map<string, TraceValue>();
  return steps.map((step) => {
    const nextMap = new Map<string, TraceValue>();
    function annotate(v: TraceVariable, key: string, fresh = false): TraceVariable {
      const prev = fresh ? undefined : prevMap.get(key);
      function binding(getId: typeof listId): TraceVariable['listBinding'] {
        const from = getId(prev), to = getId(v.value);
        if (from === to) return;
        if (!to) return 'released';
        return prev ? 'rebound' : 'new';
      }
      const listBinding = binding(listId);
      const dictBinding = binding(dictId);
      const compareContents = listId(v.value) || dictId(v.value) || v.value.kind === 'pointer' || v.value.type === 'deque' || v.value.type === 'ndarray';
      const changed = !!prev && (!!listBinding || !!dictBinding ||
        (compareContents ? !sameItem(prev, v.value) : prev.display !== v.value.display));
      nextMap.set(key, v.value);
      return { ...v, changed, previousDisplay: changed ? prev?.display : undefined, listBinding, dictBinding };
    }
    const frames = step.frames.map(frame => ({
      ...frame,
      locals: frame.locals.map(v => annotate(v, 'f:' + frame.id + ':' + v.name, frame.isNew)),
    }));
    const globals = step.globals.map(v => annotate(v, 'g:' + v.name));
    prevMap = nextMap;
    const changedList: string[] = [];
    const topFrame = frames[frames.length - 1];
    if (topFrame) {
      for (const lv of topFrame.locals) {
        if (lv.changed) {
          if (lv.listBinding === 'rebound' || lv.dictBinding === 'rebound') changedList.push(lv.name + ' 참조 변경');
          else if (lv.listBinding === 'released') changedList.push(lv.name + '의 리스트 참조 종료');
          else if (lv.dictBinding === 'released') changedList.push(lv.name + '의 딕셔너리 참조 종료');
          else if (lv.value.kind === 'pointer' && lv.previousDisplay === lv.value.display) changedList.push(lv.name + ' 참조 변경');
          else if (dictId(lv.value)) changedList.push(lv.name + ' 딕셔너리 내용 변경');
          else if (listId(lv.value)) changedList.push(lv.name + ' 리스트 내용 변경');
          else changedList.push(`${lv.name}: ${lv.previousDisplay} → ${lv.value.display}`);
        }
      }
    }
    const description =
      step.event === 'line' && changedList.length > 0
        ? `줄 ${step.line} 실행 전 — 변경: ${changedList.slice(0, 3).join(', ')}`
        : step.description;

    return { ...step, frames, globals, description };
  });
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === 'init') {
      await ensurePyodide(msg.baseUrl);
      self.postMessage({ type: 'init-result', id: msg.id, ok: true });
      return;
    }

    const started = performance.now();
    const py = await ensurePyodide(msg.baseUrl);
    const filename = msg.filename || 'main.py';
    const files = { ...msg.files, [filename]: msg.code ?? msg.files?.[filename] ?? '' };
    writeWorkspaceFiles(py, files);
    packages ??= createPackageLoader(py);
    let opened = false;
    await packages.load(msg.baseUrl, filename, files, () => {
      opened = true;
      self.postMessage({ type: 'status', phase: 'initializing', message: 'Python 패키지를 불러오는 중...' });
    });
    if (opened) self.postMessage({ type: 'status', phase: 'ready', message: `Python ${py.version} 준비 완료` });
    const preparationTimeMs = Math.round(performance.now() - started);
    self.postMessage({ type: 'prepared', id: msg.id });

    const input = openInput(msg);
    const start = performance.now();
    if (!driverLoaded) {
      await py.runPythonAsync(buildPythonTraceScript());
      driverLoaded = true;
    }

    const { tests, problems } = readConditions(msg.type === 'trace' ? msg.conditions : undefined, 'python');
    // 같은 드라이버를 사용하되 일반 실행에는 sys.settrace를 설치하지 않는다.
    py.globals.set('__cs_code', files[filename]);
    py.globals.set('__cs_stdin', msg.stdin ?? '');
    py.globals.set('__cs_ask', input ? (stdout: string, stderr: string) => input.next(stdout, stderr) : false);
    py.globals.set('__cs_filename', filename);
    py.globals.set('__cs_max_steps', msg.type === 'trace' ? msg.maxSteps || 400 : null);
    py.globals.set('__cs_breakpoints', msg.type === 'trace' ? JSON.stringify(msg.breakpoints?.map(line => problems.has(line) ? -line : line) ?? []) : '[]');
    // 조건을 해석하지 못한 줄은 조건 없이 멈추지 않도록 중단점에서 뺀다. 남은 줄이 없어도 중단점 실행으로 다룬다.
    py.globals.set('__cs_conditions', JSON.stringify(Object.fromEntries([...tests].map(([line, { code, names }]) => [line, [code, names]]))));
    py.globals.set('__cs_max_out', msg.maxOutputBytes || MAX_OUTPUT_DEFAULT);

    const rawJson = await py.runPythonAsync(`
importlib.invalidate_caches()
os.chdir("/home/pyodide/workspace")
if "/home/pyodide/workspace" not in sys.path:
    sys.path.append("/home/pyodide/workspace")
__cs_run_with_trace(__cs_code, __cs_filename, __cs_stdin, __cs_max_steps or None, int(__cs_max_out), compact=True,
    breakpoints=json.loads(__cs_breakpoints), conditions=json.loads(__cs_conditions), ask=__cs_ask)
`);
    const parsed = JSON.parse(rawJson);
    const shown = packages.finish();
    const result: ExecutionResult = {
      language: 'python', preparationTimeMs,
      ok: parsed.ok, stdout: parsed.stdout, stderr: parsed.stderr,
      diagnostics: parsed.ok ? [] : parsePythonDiagnostics(parsed.stderr, filename),
      exitCode: parsed.exitCode,
      executionTimeMs: Math.round(performance.now() - start - (input?.waitedMs ?? 0)),
      truncatedOutput: parsed.truncatedOutput, stdoutTruncated: parsed.stdoutTruncated,
      terminatedReason: parsed.ok ? undefined : 'runtime_error', ...shown,
    };
    if (msg.type === 'run') {
      self.postMessage({ type: 'run-result', id: msg.id, result });
      return;
    }

    for (const step of parsed.steps) step.stdout = parsed.stdout.slice(0, step.stdout);
    const warnings: string[] = [];
    if (parsed.truncated && msg.breakpoints?.length) warnings.push(breakLimitNote(parsed.maxSteps));
    else if (parsed.truncated) warnings.push(`최대 추적 단계(${parsed.maxSteps}단계)에 도달하여 이후 단계는 생략되었습니다.`);
    if (parsed.truncatedOutput) warnings.push('출력 크기 제한을 초과하여 뒷부분이 잘렸습니다.');
    const traceResult: TraceResult = {
      ...result, isRealExecution: true,
      steps: annotateStepDiffs(parsed.steps), truncated: parsed.truncated,
      ...(msg.breakpoints?.length ? { breakpoints: { lines: msg.breakpoints, breakable: parsed.breakable, stopped: parsed.truncated,
        ...(msg.conditions ? { conditions: msg.conditions, checks: mergeChecks(parsed.checks, problems) } : {}) } } : {}),
      maxSteps: parsed.maxSteps, warnings, errorMessage: parsed.errorMessage || undefined,
    };
    self.postMessage({ type: 'trace-result', id: msg.id, result: traceResult });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({
      type: 'error',
      id: msg.id,
      error: message,
    });
  }
};
