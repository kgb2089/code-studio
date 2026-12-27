/// <reference lib="webworker" />
import { ConsoleStdout, Fd, File, OpenFile, PreopenDirectory, WASI, wasi as wasiDefs } from '@bjorn3/browser_wasi_shim';
import { breakDepthNote, breakLimitNote, breakTrapNote, findBadConditions, mergeChecks, readConditions } from '../engines/breakpoints';
import { findMains, headerNotes, lacksMain, linkDiagnostics, linkNames, pickSources, projectPaths, rootIncludes } from '../engines/cSources';
import { instrumentCCode, parseCStops, parseCTraceJsonl } from '../engines/cInstrumenter';
import { parseClangDiagnostics } from '../engines/diagnostics';
import { openInput, type InputChannel } from '../engines/inputChannel';
import type { Diagnostic, ExecutionResult } from '../types/ide';
import type { TraceResult } from '../types/trace';

interface CWorkerRequest {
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
  sources: readonly string[],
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
    ...sources,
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

/** 입력이 모자랄 때마다 화면에 물어보는 표준 입력. ask가 빈 문자열을 돌려주면 입력이 끝난 것이다. */
class AskStdin extends Fd {
  private bytes = new Uint8Array(0);
  private ended = false;

  constructor(private readonly ask: () => string) {
    super();
  }

  fd_fdstat_get() {
    const fdstat = new wasiDefs.Fdstat(wasiDefs.FILETYPE_CHARACTER_DEVICE, 0);
    fdstat.fs_rights_base = BigInt(wasiDefs.RIGHTS_FD_READ);
    return { ret: 0, fdstat };
  }

  fd_read(size: number) {
    if (size && !this.bytes.length && !this.ended) {
      this.bytes = new TextEncoder().encode(this.ask());
      this.ended = !this.bytes.length;
    }
    const data = this.bytes.slice(0, size);
    this.bytes = this.bytes.slice(size);
    return { ret: 0, data };
  }
}

/** 줄바꿈 없이 출력한 안내 문장도 입력을 기다리기 전에 보이도록 출력 버퍼를 비울 함수를 내보낸다. */
const askFlags = ['-Wl,--undefined=fflush', '-Wl,--export-if-defined=fflush'];

async function executeWasiBinary(
  wasmBytes: Uint8Array,
  stdinText: string,
  extraTxtFiles: Record<string, string>,
  maxOutputBytes: number,
  input?: InputChannel,
  inspect?: (exports: WebAssembly.Exports) => void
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

  let exports: WebAssembly.Exports | undefined;
  const wasi = new WASI(
    ['main.wasm'],
    [],
    [input ? new AskStdin(() => {
      (exports?.fflush as ((file: number) => number) | undefined)?.(0);
      return input.next(stdout, stderr);
    }) : new OpenFile(new File(stdinBytes)), out.fd, errOut.fd, preopen]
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
    exports = instance.exports;
    const code = wasi.start(instance as any);
    exitCode = typeof code === 'number' ? code : 0;
    ok = exitCode === 0;
  } catch (err) {
    ok = false;
    exitCode = null;
    runtimeError = err instanceof Error ? err.message : String(err);
    stderr += (stderr ? '\n' : '') + `런타임 오류 (WebAssembly Trap): ${runtimeError}`;
  }

  // 도중에 오류로 끝나도 메모리는 남아 있다.
  if (exports) inspect?.(exports);
  out.finish();
  errOut.finish();
  const executionTimeMs = Math.round(performance.now() - t0 - (input?.waitedMs ?? 0));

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
    const input = openInput(msg);
    const flags = input ? askFlags : [];
    // main이 없는 파일이면 그 파일을 쓰는 main에서 시작한다. 하나로 정할 수 없으면 까닭을 알린다.
    const mainless = entryFilename.endsWith('.c') && lacksMain(rawFiles, entryFilename);
    const mains = mainless ? findMains(rawFiles, entryFilename) : [];
    const sources = mains.length === 1 ? [mains[0], entryFilename] : [entryFilename];
    let notes: Diagnostic[] = mains.length < 2 ? [] : mains.map(file => ({ file, line: 1, column: 1, severity: 'info' as const,
      message: '이 파일의 main도 지금 파일을 씁니다. 실행할 main이 있는 파일을 열고 실행하세요.', raw: '' }));
    const compile = async (files: Record<string, string>, extra: string[]) => {
      const done = await compileC(clangMod, sources, buildVirtualFsTree(rootIncludes(files)), extra);
      return { ...done, compileOutput: projectPaths(done.compileOutput, files) };
    };
    const original = await compile(rawFiles, flags);
    // 한 파일로 연결되지 않을 때만, 링커가 찾지 못한 이름을 정의한 파일을 더한다.
    while (!original.ok) {
      const picked = pickSources(rawFiles, sources, linkNames(original.compileOutput, 'undefined symbol'));
      notes = picked.notes.length ? picked.notes : notes;
      if (!picked.add.length) break;
      sources.push(...picked.add);
      const next = await compile(rawFiles, flags);
      Object.assign(original, { wasmBytes: undefined }, next, { compileTimeMs: original.compileTimeMs + next.compileTimeMs });
    }
    const compilerDiagnostics = parseClangDiagnostics(original.compileOutput);
    const diagnostics = [...compilerDiagnostics, ...linkDiagnostics(original.compileOutput, rawFiles, sources), ...headerNotes(rawFiles, compilerDiagnostics), ...notes];
    const linked = sources.filter(name => name !== entryFilename);
    const maxSteps = msg.maxSteps || 400;
    let compiled = original;
    let inst: ReturnType<typeof instrumentCCode> | undefined;
    let instrumentTimeMs = 0;
    const { tests, problems } = readConditions(msg.type === 'trace' ? msg.conditions : undefined, 'c');
    let counts: number[] = [];
    if (msg.type === 'trace' && original.ok) {
      // 따옴표로 포함하는 헤더는 진입 파일과 같은 가상 폴더에 둔다.
      // 사용자가 같은 이름의 헤더를 작성한 경우 그 파일을 가리지 않는다.
      const directory = entryFilename.slice(0, entryFilename.lastIndexOf('/') + 1);
      let headerName = '__cs_trace.h';
      let suffix = 0;
      while (Object.prototype.hasOwnProperty.call(rawFiles, directory + headerName)) {
        headerName = `__cs_trace_${++suffix}.h`;
      }
      // 조건의 이름이나 자료형이 틀리면 그 중단점만 빼고 다시 컴파일한다.
      while (true) {
        inst = instrumentCCode(rawFiles[entryFilename], maxSteps, headerName,
          msg.breakpoints?.map(line => problems.has(line) ? -line : line), tests);

        const traceFiles: Record<string, string> = {
          ...(msg.files || {}),
          [entryFilename]: inst.instrumentedCode,
          [directory + headerName]: inst.traceHeader,
        };
        // 계측 시 미사용 경고로 방해되지 않도록 -Wno-unused-function 추가
        compiled = await compile(traceFiles, ['-Wno-unused-function', '-D__CS_CAPTURE_STDOUT',
          // 기록용 지역 변수 때문에 원래 되던 깊이의 재귀가 실패하지 않게 한다.
          '-Wl,-z,stack-size=262144', ...flags]);
        instrumentTimeMs += compiled.compileTimeMs;
        const bad = compiled.ok || !tests.size ? undefined : findBadConditions(compiled.compileOutput);
        if (!bad?.size) break;
        for (const [line, problem] of bad) { tests.delete(line); problems.set(line, problem); }
      }
    }
    const compileTimeMs = original.compileTimeMs + instrumentTimeMs;
    const common = {
      language: 'c' as const, preparationTimeMs, compileTimeMs, diagnostics,
      compileOutput: compiled.ok ? original.compileOutput : compiled.compileOutput,
      ...(linked.length ? { linked, ...(mains.length === 1 ? { startedIn: mains[0] } : {}) } : {}),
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
      msg.maxOutputBytes || MAX_OUTPUT_DEFAULT, input, exports => {
        if (!inst || !tests.size) return;
        const at = (exports.__cs_checks as () => number)() >>> 0;
        counts = [...new Uint32Array((exports.memory as WebAssembly.Memory).buffer, at, tests.size * 2)];
      });
    // main이 없어도 연결은 되고, 시작하자마자 멈춘다.
    if (mainless && mains.length !== 1 && !execRes.ok && execRes.runtimeError) diagnostics.unshift({ file: entryFilename, line: 1, column: 1, severity: 'error', message: 'undefined symbol: main', raw: '' });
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

    const stopping = !!msg.breakpoints?.length;
    const parsed = stopping ? parseCStops(execRes.traceJsonl || '', execRes.stdout)
      : { ...parseCTraceJsonl(execRes.traceJsonl || '', execRes.stdout), missed: false };
    const warnings = [...inst.warnings];
    if (linked.length) warnings.push(`${linked.join(', ')} 안은 기록하지 않았습니다. 보려면 그 파일을 열고 실행 추적을 누르세요.`);
    if (!execRes.ok && execRes.runtimeError && tests.size) warnings.push(breakTrapNote);
    if (parsed.missed) warnings.push(breakDepthNote);
    if (execRes.truncated) warnings.push('출력 크기 제한을 초과하여 뒷부분이 잘렸습니다.');
    if (parsed.truncated && stopping) warnings.push(breakLimitNote(parsed.steps.length));
    else if (parsed.truncated) {
      warnings.push(`최대 추적 단계(${maxSteps}단계)에 도달하여 이후 단계는 생략되었습니다.`);
    }

    const traceResult: TraceResult = {
      ...result, ok: execRes.ok && (stopping || parsed.steps.length > 0), isRealExecution: true,
      steps: parsed.steps, truncated: parsed.truncated, maxSteps, warnings,
      ...(stopping ? { breakpoints: { lines: msg.breakpoints!, breakable: inst.breakableLines, stopped: parsed.truncated,
        ...(msg.conditions ? { conditions: msg.conditions, checks: mergeChecks([...tests.keys()].map((line, i) =>
          [line, counts[i * 2] ?? 0, counts[i * 2 + 1] ?? 0, counts[i * 2 + 1] ? 'zero' : undefined]), problems) } : {}) } } : {}),
      unsupportedNotes: inst.unsupportedNotes,
      errorMessage: !execRes.ok ? execRes.stderr || `프로그램이 종료 코드 ${execRes.exitCode}로 끝났습니다.`
        : stopping || parsed.steps.length ? undefined : '실행은 끝났지만 추적 가능한 단계를 찾지 못했습니다.',
    };
    self.postMessage({ type: 'trace-result', id: msg.id, result: traceResult });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ type: 'error', id: msg.id, error: message });
  }
};
