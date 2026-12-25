/// <reference lib="webworker" />
import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from '@bjorn3/browser_wasi_shim';
import { instrumentCCode, parseCTraceJsonl } from '../engines/cInstrumenter';
import { parseClangDiagnostics } from '../engines/diagnostics';
import type { ExecutionResult } from '../types/ide';
import type { TraceResult } from '../types/trace';

interface CWorkerRequest {
  type: 'init' | 'run' | 'trace';
  id: string;
  baseUrl: string;
  code?: string;
  filename?: string;
  files?: Record<string, string>;
  stdin?: string;
  maxOutputBytes?: number;
  maxSteps?: number;
}

const MAX_OUTPUT_DEFAULT = 512 * 1024;
let clangModule: any = null;
let loadPromise: Promise<any> | null = null;

async function ensureClang(baseUrl: string) {
  if (clangModule) return clangModule;
  if (loadPromise) return loadPromise;

  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const bundleUrl = `${cleanBase}${__ENGINE_MANIFEST__.engines.c.directory}bundle.js`;

  self.postMessage({ type: 'status', phase: 'initializing', message: 'C17(Clang/LLVM) 컴파일러 초기화 중...' });

  loadPromise = (async () => {
    const mod = await import(/* @vite-ignore */ bundleUrl);
    // 첫 워밍업 버전 체크로 WASM 모듈 및 sysroot 언팩 완료
    await mod.runClang(['clang', '--version'], {}, {
      stdout: () => {},
      stderr: () => {},
      fetchProgress: (ev: { doneLength: number; totalLength: number }) => {
        if (ev.totalLength > 0) {
          const pct = Math.min(100, Math.round((ev.doneLength / ev.totalLength) * 100));
          self.postMessage({
            type: 'status',
            phase: 'initializing',
            progress: pct,
            message: `Clang/LLVM WASM 로딩 중 (${pct}%)`,
          });
        }
      },
    });
    clangModule = mod;
    self.postMessage({ type: 'status', phase: 'ready', message: 'Clang/LLVM (C17) 준비 완료' });
    return mod;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

async function compileC(
  clangMod: any,
  entryFilename: string,
  virtualFiles: Record<string, string | Uint8Array>,
  extraFlags: string[] = []
): Promise<{
  ok: boolean;
  wasmBytes?: Uint8Array;
  compileOutput: string;
  compileTimeMs: number;
}> {
  const decoder = new TextDecoder('utf-8');
  let diagOutput = '';
  const c0 = performance.now();

  const args = [
    'clang',
    '-std=c17',
    '-Wall',
    '-Wextra',
    ...extraFlags,
    entryFilename,
    '-lm',
    '-o',
    'main.wasm',
  ];

  try {
    const outFiles = await clangMod.runClang(args, virtualFiles, {
      stdout: (chunk: Uint8Array | null) => {
        if (chunk) diagOutput += decoder.decode(chunk, { stream: true });
      },
      stderr: (chunk: Uint8Array | null) => {
        if (chunk) diagOutput += decoder.decode(chunk, { stream: true });
      },
    });
    const compileTimeMs = Math.round(performance.now() - c0);
    const wasmBytes = outFiles?.['main.wasm'] as Uint8Array | undefined;
    if (!wasmBytes) {
      return { ok: false, compileOutput: diagOutput || '컴파일 결과 바이너리를 생성하지 못했습니다.', compileTimeMs };
    }
    return { ok: true, wasmBytes, compileOutput: diagOutput, compileTimeMs };
  } catch (err: any) {
    const compileTimeMs = Math.round(performance.now() - c0);
    const msg = diagOutput.trim() || (err instanceof Error ? err.message : String(err));
    return { ok: false, compileOutput: msg, compileTimeMs };
  }
}

async function executeWasiBinary(
  wasmBytes: Uint8Array,
  stdinText: string,
  extraTxtFiles: Record<string, string>,
  maxOutputBytes: number
): Promise<{
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  truncated: boolean;
  stdoutTruncated: boolean;
  executionTimeMs: number;
  traceJsonl?: string;
  runtimeError?: string;
}> {
  const encoder = new TextEncoder();
  const stdoutDec = new TextDecoder('utf-8');
  const stderrDec = new TextDecoder('utf-8');

  let stdout = '';
  let stderr = '';

  // 바이트 경계에서 잘린 UTF-8 문자는 마지막에 강제로 디코딩하지 않는다.
  function output(decoder: TextDecoder, append: (text: string) => void) {
    let remaining = maxOutputBytes;
    let clipped = false;
    const fd = new ConsoleStdout(chunk => {
      if (chunk.byteLength > remaining) clipped = true;
      if (remaining === 0) return;
      const bytes = chunk.subarray(0, remaining);
      remaining -= bytes.length;
      append(decoder.decode(bytes, { stream: true }));
    });
    return { fd, get clipped() { return clipped; }, finish: () => { if (!clipped) append(decoder.decode()); } };
  }
  const out = output(stdoutDec, text => { stdout += text; });
  const errOut = output(stderrDec, text => { stderr += text; });

  const dirEntries = new Map<string, File>();
  for (const [name, content] of Object.entries(extraTxtFiles)) {
    // 단순 파일명만 루트 작업 디렉터리에 마운트
    if (!name.includes('/')) {
      dirEntries.set(name, new File(encoder.encode(content)));
    }
  }
  const preopen = new PreopenDirectory('.', dirEntries);
  const stdinBytes = encoder.encode(stdinText);

  const wasi = new WASI(
    ['main.wasm'],
    [],
    [new OpenFile(new File(stdinBytes)), out.fd, errOut.fd, preopen]
  );

  const t0 = performance.now();
  let exitCode: number | null = 0;
  let ok = true;
  let runtimeError: string | undefined;

  try {
    const wasmModule = await WebAssembly.compile(new Uint8Array(wasmBytes));
    const instance = await WebAssembly.instantiate(wasmModule, {
      wasi_snapshot_preview1: wasi.wasiImport,
      // 계측 헤더가 출력 버퍼를 비운 직후의 JS 문자열 길이만 기록한다.
      code_studio: { stdout_length: () => stdout.length },
    });
    const code = wasi.start(instance as any);
    exitCode = typeof code === 'number' ? code : 0;
    ok = exitCode === 0;
  } catch (err) {
    ok = false;
    exitCode = null;
    runtimeError = err instanceof Error ? err.message : String(err);
    stderr += (stderr ? '\n' : '') + `런타임 오류 (WebAssembly Trap): ${runtimeError}`;
  }

  out.finish();
  errOut.finish();
  const executionTimeMs = Math.round(performance.now() - t0);

  let traceJsonl: string | undefined;
  const traceEntry = preopen.dir.contents.get('__cs_trace.jsonl');
  if (traceEntry && traceEntry instanceof File) {
    traceJsonl = new TextDecoder('utf-8').decode(traceEntry.data);
  }

  return {
    ok,
    exitCode,
    stdout,
    stderr,
    truncated: out.clipped || errOut.clipped,
    stdoutTruncated: out.clipped,
    executionTimeMs,
    traceJsonl,
    runtimeError,
  };
}

function buildVirtualFsTree(files: Record<string, string>): Record<string, any> {
  const tree: Record<string, any> = Object.create(null);
  for (const [path, content] of Object.entries(files)) {
    const parts = path.replace(/^\/+/, '').split('/').filter(Boolean);
    let cur = tree;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1) {
        cur[part] = content;
      } else {
        if (!cur[part] || typeof cur[part] !== 'object') {
          cur[part] = Object.create(null);
        }
        cur = cur[part];
      }
    }
  }
  return tree;
}

self.onmessage = async (event: MessageEvent<CWorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === 'init') {
      await ensureClang(msg.baseUrl);
      self.postMessage({ type: 'init-result', id: msg.id, ok: true });
      return;
    }

    const started = performance.now();
    const clangMod = await ensureClang(msg.baseUrl);
    const preparationTimeMs = Math.round(performance.now() - started);
    self.postMessage({ type: 'prepared', id: msg.id });
    const entryFilename = msg.filename || 'main.c';
    const rawFiles: Record<string, string> = {
      ...(msg.files || {}),
      [entryFilename]: msg.code ?? msg.files?.[entryFilename] ?? '',
    };

    // 추적 헤더가 빠진 include를 대신하거나 원본 진단의 위치를 바꾸지 않도록 먼저 검증한다.
    const original = await compileC(clangMod, entryFilename, buildVirtualFsTree(rawFiles));
    const diagnostics = parseClangDiagnostics(original.compileOutput);
    const maxSteps = msg.maxSteps || 400;
    let compiled = original;
    let inst: ReturnType<typeof instrumentCCode> | undefined;
    if (msg.type === 'trace' && original.ok) {
      // 따옴표로 포함하는 헤더는 진입 파일과 같은 가상 폴더에 둔다.
      // 사용자가 같은 이름의 헤더를 작성한 경우 그 파일을 가리지 않는다.
      const directory = entryFilename.slice(0, entryFilename.lastIndexOf('/') + 1);
      let headerName = '__cs_trace.h';
      let suffix = 0;
      while (Object.prototype.hasOwnProperty.call(rawFiles, directory + headerName)) {
        headerName = `__cs_trace_${++suffix}.h`;
      }
      inst = instrumentCCode(rawFiles[entryFilename], maxSteps, headerName);

      const traceFiles: Record<string, string> = {
        ...(msg.files || {}),
        [entryFilename]: inst.instrumentedCode,
        [directory + headerName]: inst.traceHeader,
      };
      const vfs = buildVirtualFsTree(traceFiles);
      // 계측 시 미사용 경고로 방해되지 않도록 -Wno-unused-function 추가
      compiled = await compileC(clangMod, entryFilename, vfs, ['-Wno-unused-function', '-D__CS_CAPTURE_STDOUT']);
    }
    const compileTimeMs = original.compileTimeMs + (inst ? compiled.compileTimeMs : 0);
    const common = {
      language: 'c' as const, preparationTimeMs, compileTimeMs, diagnostics,
      compileOutput: compiled.ok ? original.compileOutput : compiled.compileOutput,
    };
    if (!compiled.ok || !compiled.wasmBytes) {
      const result: ExecutionResult = {
        ...common, ok: false, compiled: false, stdout: '', stderr: compiled.compileOutput,
        exitCode: null, executionTimeMs: 0, terminatedReason: 'compile_error',
      };
      if (msg.type === 'run') {
        self.postMessage({ type: 'run-result', id: msg.id, result });
      } else {
        const traceResult: TraceResult = {
          ...result, isRealExecution: true, steps: [],
          warnings: [inst ? '원본 컴파일은 성공했지만 추적용 코드 컴파일에 실패했습니다. 일반 실행을 이용하세요.'
            : '원본 C17 코드의 컴파일 오류를 확인하세요.'],
          unsupportedNotes: inst?.unsupportedNotes, errorMessage: compiled.compileOutput,
        };
        self.postMessage({ type: 'trace-result', id: msg.id, result: traceResult });
      }
      return;
    }

    const txtFiles = Object.fromEntries(Object.entries(rawFiles).filter(([name]) => name.endsWith('.txt')));
    const execRes = await executeWasiBinary(compiled.wasmBytes, msg.stdin || '', txtFiles,
      msg.maxOutputBytes || MAX_OUTPUT_DEFAULT);
    const result: ExecutionResult = {
      ...common, ok: execRes.ok, compiled: true, stdout: execRes.stdout, stderr: execRes.stderr,
      exitCode: execRes.exitCode, executionTimeMs: execRes.executionTimeMs,
      truncatedOutput: execRes.truncated, stdoutTruncated: execRes.stdoutTruncated,
      terminatedReason: execRes.ok ? undefined : 'runtime_error',
    };
    if (!inst) {
      self.postMessage({ type: 'run-result', id: msg.id, result });
      return;
    }

    const parsed = parseCTraceJsonl(execRes.traceJsonl || '', execRes.stdout);
    const warnings = [...inst.warnings];
    if (execRes.truncated) warnings.push('출력 크기 제한을 초과하여 뒷부분이 잘렸습니다.');
    if (parsed.truncated) {
      warnings.push(`최대 추적 단계(${maxSteps}단계)에 도달하여 이후 단계는 생략되었습니다.`);
    }

    const traceResult: TraceResult = {
      ...result, ok: execRes.ok && parsed.steps.length > 0, isRealExecution: true,
      steps: parsed.steps, truncated: parsed.truncated, maxSteps, warnings,
      unsupportedNotes: inst.unsupportedNotes,
      errorMessage: !execRes.ok ? execRes.stderr || `프로그램이 종료 코드 ${execRes.exitCode}로 끝났습니다.`
        : parsed.steps.length ? undefined : '실행은 끝났지만 추적 가능한 단계를 찾지 못했습니다.',
    };
    self.postMessage({ type: 'trace-result', id: msg.id, result: traceResult });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ type: 'error', id: msg.id, error: message });
  }
};
