import type { Diagnostic } from '../../types/ide';
import { EventEmitter, markBuiltin } from './events';
import { formatLog, inspect } from './inspect';
import { applyEdits, CodeError, columnFinder, importEdits, moduleEdits, parseCode, type Edit, type Parsed } from './modules';
import { baseModules, FileBuffer, type Host } from './nodeModules';

export interface RunOptions {
  filename: string;
  files: Record<string, string>;
  stdin: string;
  /** 있으면 모자란 입력을 화면에 물어본다. 빈 글은 입력이 끝났다는 뜻이다. */
  ask?(stdout: string, stderr: string): string;
  maxOutput?: number;
  /** 처리하지 않은 Promise 거부를 알린다. 돌려준 함수를 부르면 그만 듣는다. */
  onRejection?(fail: (reason: unknown) => void): () => void;
  /** 실행을 시작하기 전에, 지금까지 나온 출력의 길이를 읽는 함수를 건넨다. */
  attach?(printed: () => number): void;
  /** 추적할 때 코드에 끼워 넣을 것 */
  instrument?(path: string, code: string, parsed: Parsed): Edit[];
  helpers?: Record<string, unknown>;
  /** 워커의 전역에도 같은 이름을 둔다. */
  install?: Record<string, unknown>;
  now?(): number;
  /** 함수 하나로 된 글을 읽어 그 함수와, 오류의 stack에 나올 주소를 돌려준다. shift는 첫 줄 앞에 덧붙인 글자 수다. 없으면 eval을 쓴다. */
  evaluate?(source: string, index: number): { value: unknown; url: string; shift?: number };
}
export interface RunOutcome {
  ok: boolean;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  diagnostics: Diagnostic[];
  terminatedReason?: 'runtime_error' | 'compile_error';
  truncatedOutput: boolean;
  stdoutTruncated: boolean;
  error?: unknown;
}

/** process.exit()과 추적 한도에서 코드를 끝내려고 던진다. 사용자의 오류가 아니다. */
export class Stop { constructor(readonly code: number) {} }

class Output {
  parts: string[] = []; size = 0; cut = false;
  constructor(readonly limit: number) {}
  add(text: string) {
    if (this.cut || !text) return;
    if (this.size + text.length > this.limit) { text = text.slice(0, this.limit - this.size); this.cut = true; }
    this.parts.push(text); this.size += text.length;
  }
  get text() { if (this.parts.length > 1) this.parts = [this.parts.join('')]; return this.parts[0] ?? ''; }
}

class Input {
  private buffer: string; private ended: boolean;
  constructor(text: string, private readonly ask?: () => string) { this.buffer = text; this.ended = !ask || !!text; }
  private more() { if (this.ended) return false; const text = this.ask!(); if (!text) this.ended = true; this.buffer += text; return !this.ended; }
  all() { while (this.more()); const text = this.buffer; this.buffer = ''; return text; }
  /** 줄바꿈을 뺀 한 줄. 더 없으면 null이다. */
  line(): string | null {
    while (!this.buffer.includes('\n') && this.more());
    if (!this.buffer) return null;
    const at = this.buffer.indexOf('\n'), text = at < 0 ? this.buffer : this.buffer.slice(0, at);
    this.buffer = at < 0 ? '' : this.buffer.slice(at + 1);
    return text.replace(/\r$/, '');
  }
  /** 지금 읽을 수 있는 글. 물어보는 실행에서는 한 번에 한 줄이다. */
  chunk(): string | null { if (!this.buffer) this.more(); const text = this.buffer; this.buffer = ''; return text || null; }
}

export interface Frame { path: string; line: number; column: number; name: string }
/** 브라우저마다 다른 stack에서 사용자의 파일에 있는 자리만 꺼낸다. */
export function readStack(stack: string, paths: readonly string[], offsets: readonly number[], urls: readonly string[], columns: readonly ((line: number, column: number) => number)[] = []): Frame[] {
  return stack.split('\n').flatMap(text => {
    const index = urls.findIndex(url => url && text.includes(url + ':')); if (index < 0) return [];
    const [, first, second] = /^:(\d+)(?::(\d+))?/.exec(text.slice(text.indexOf(urls[index]) + urls[index].length)) ?? [], line = Number(first ?? 1), column = Number(second ?? 1);
    const raw = (/^\s*at (?:async )?(.+?) \(/.exec(text)?.[1] ?? /^(.*?)@/.exec(text)?.[1] ?? '').replace(/^Object\.(?=__cs_)/, '');
    const name = /__cs_(?:main|outer)|<anonymous>|^eval|^module code|^global code/.test(raw) ? '' : raw;
    const place = Math.max(1, line === 1 ? column - offsets[index] : column);
    return paths[index] === undefined ? [] : [{ path: paths[index], line, column: columns[index]?.(line, place) ?? place, name }];
  });
}
const frameText = (frames: readonly Frame[]) => frames.slice(0, 10).map(({ path, line, column, name }) => `    at ${name ? `${name} (${path}:${line}:${column})` : `${path}:${line}:${column}`}`).join('\n');

const normal = (path: string) => {
  const parts: string[] = [];
  for (const part of path.split('/')) { if (!part || part === '.') continue; if (part === '..') parts.pop(); else parts.push(part); }
  return parts.join('/');
};

/** 코드를 끝까지 실행한다. 타이머, 입력을 기다리는 콜백과 Promise가 모두 끝나야 끝난 것이다. */
export async function runJavaScript(options: RunOptions): Promise<RunOutcome> {
  const files: Record<string, string> = Object.assign(Object.create(null), options.files), limit = options.maxOutput ?? 512 * 1024;
  // 워커의 전역 setTimeout을 바꾸기 전에 원래 것을 잡아 둔다.
  const native = globalThis.setTimeout.bind(globalThis);
  const out = new Output(limit), err = new Output(limit), now = options.now ?? (() => performance.now());
  const input = new Input(options.stdin, options.ask && (() => options.ask!(out.text, err.text)));
  const paths: string[] = [], offsets: number[] = [], urls: string[] = [], columns: ((line: number, column: number) => number)[] = [];
  const evaluate = options.evaluate ?? ((source: string, index: number) => { const url = `cs-js-${index}.js`; return { value: (0, eval)(`${source}\n//# sourceURL=${url}`), url, shift: 0 }; });
  options.attach?.(() => out.size);
  let failure: { error: unknown } | undefined, stopped: Stop | undefined, group = 0;
  const over = () => !!failure || !!stopped;
  const fail = (error: unknown) => { if (error instanceof Stop) stopped ??= error; else if (!over()) failure = { error }; };
  const locate = (stack: string) => frameText(readStack(stack, paths, offsets, urls, columns));
  const write = (target: Output, text: string) => { if (!over()) target.add(text); };
  const log = (target: Output, args: readonly unknown[]) => { const text = formatLog(args, { locate }); write(target, (group ? text.split('\n').map(line => ' '.repeat(group) + line).join('\n') : text) + '\n'); };

  // --- 할 일 순서: 바로 실행할 것, 타이머, setImmediate, 입력
  interface Timer { id: number; due: number; every?: number; call: () => void }
  const timers = new Map<number, Timer>(), immediates: { id: number; call: () => void }[] = [], ticks: (() => void)[] = [];
  let serial = 0;
  const run = (call: () => void) => {
    try { call(); while (ticks.length && !over()) ticks.shift()!(); } catch (error) { fail(error); }
  };
  const callable = (call: unknown, name: string) => { if (typeof call !== 'function') throw new TypeError(`The "callback" argument must be of type function. (${name})`); return call as (...args: unknown[]) => void; };
  class Timeout { constructor(readonly id: number) { Object.defineProperty(this, 'id', { enumerable: false }); } ref() { return this; } unref() { return this; } hasRef() { return true; } [Symbol.toPrimitive]() { return this.id; } }
  const timer = (call: unknown, delay: unknown, args: unknown[], repeat: boolean) => {
    const wait = Math.max(1, Math.trunc(Number(delay)) || 1), id = ++serial, target = callable(call, repeat ? 'setInterval' : 'setTimeout');
    timers.set(id, { id, due: now() + wait, ...(repeat ? { every: wait } : {}), call: () => target(...args) });
    return new Timeout(id);
  };
  const clear = (handle: unknown) => { timers.delete(Number(handle)); };
  const scheduling = {
    setTimeout: (call: unknown, delay?: unknown, ...args: unknown[]) => timer(call, delay, args, false),
    setInterval: (call: unknown, delay?: unknown, ...args: unknown[]) => timer(call, delay, args, true),
    setImmediate: (call: unknown, ...args: unknown[]) => { const id = ++serial, target = callable(call, 'setImmediate'); immediates.push({ id, call: () => target(...args) }); return new Timeout(id); },
    clearTimeout: clear, clearInterval: clear,
    clearImmediate: (handle: unknown) => { const at = immediates.findIndex(each => each.id === Number(handle)); if (at >= 0) immediates.splice(at, 1); },
  };
  /** 입력을 기다리는 곳. 읽을 사람이 있을 때만 한 번에 한 줄씩 준다. */
  const readers: { wants(): boolean; read(): void }[] = [];

  // --- console과 process
  const counts = new Map<string, number>(), clocks = new Map<string, number>();
  const label = (value: unknown) => value === undefined ? 'default' : String(value);
  const elapsed = (name: string) => { const ms = now() - (clocks.get(name) ?? now()); return ms >= 1000 ? `${(ms / 1000).toFixed(3)}s` : `${Number(ms.toPrecision(3))}ms`; };
  const say = (...args: unknown[]) => log(out, args), warn = (...args: unknown[]) => log(err, args);
  const console_ = {
    log: say, info: say, debug: say, error: warn, warn,
    trace: (...args: unknown[]) => log(err, ['Trace' + (args.length ? ': ' + formatLog(args, { locate }) : '') + '\n' + locate(String(new Error().stack ?? ''))]),
    dir: (value: unknown, settings?: { depth?: number | null }) => log(out, [inspect(value, { depth: settings?.depth, locate })]),
    table: (value: unknown, columns?: string[]) => log(out, [tableText(value, columns)]),
    assert: (right: unknown, ...args: unknown[]) => { if (!right) log(err, typeof args[0] === 'string' ? ['Assertion failed: ' + args[0], ...args.slice(1)] : ['Assertion failed', ...args]); },
    count: (name?: unknown) => { const key = label(name), next = (counts.get(key) ?? 0) + 1; counts.set(key, next); log(out, [`${key}: ${next}`]); },
    countReset: (name?: unknown) => { counts.delete(label(name)); },
    group: (...args: unknown[]) => { if (args.length) log(out, args); group += 2; }, groupCollapsed: (...args: unknown[]) => { if (args.length) log(out, args); group += 2; }, groupEnd: () => { group = Math.max(0, group - 2); },
    time: (name?: unknown) => { clocks.set(label(name), now()); }, timeLog: (name?: unknown, ...args: unknown[]) => log(out, [`${label(name)}: ${elapsed(label(name))}`, ...args]),
    timeEnd: (name?: unknown) => { log(out, [`${label(name)}: ${elapsed(label(name))}`]); clocks.delete(label(name)); },
    clear: () => {},
  };
  class Stdin extends EventEmitter {
    fd = 0; isTTY = false; #ended = false; #paused = false; #held: string | null = null;
    constructor() {
      super(); Object.defineProperties(this, { fd: { enumerable: true }, isTTY: { enumerable: false } });
      readers.push({ wants: () => !this.#ended && !this.#paused && (this.listenerCount('data') > 0 || this.listenerCount('readable') > 0 || this.listenerCount('end') > 0), read: () => {
        const text = input.chunk();
        if (text === null) { this.#ended = true; if (this.listenerCount('readable')) this.emit('readable'); this.emit('end'); this.emit('close'); return; }
        if (this.listenerCount('readable')) { this.#held = text; this.emit('readable'); } else this.emit('data', this.#text ? text : FileBuffer.from(text));
      } });
    }
    #text = false;
    setEncoding() { this.#text = true; return this; }
    resume() { this.#paused = false; return this; }
    pause() { this.#paused = true; return this; }
    read() { const text = this.#held; this.#held = null; return text === null ? null : this.#text ? text : FileBuffer.from(text); }
    async *[Symbol.asyncIterator]() { for (let text = input.chunk(); text !== null; text = input.chunk()) yield this.#text ? text : FileBuffer.from(text); this.#ended = true; }
  }
  const stream = (target: Output) => ({ write: (text: unknown) => { write(target, typeof text === 'string' ? text : text instanceof Uint8Array ? new TextDecoder().decode(text) : String(text)); return true; }, isTTY: false, columns: 80 });
  markBuiltin(Stdin, 'Stdin'); markBuiltin(Timeout, 'Timeout');
  const stdin = new Stdin(), leaving = new EventEmitter();
  const process = {
    argv: ['node', '/' + options.filename], argv0: 'node', execArgv: [], env: {} as Record<string, string>, platform: 'browser', pid: 1, version: 'v22.0.0', versions: { node: '22.0.0' }, exitCode: undefined as number | undefined,
    stdin, stdout: stream(out), stderr: stream(err), cwd: () => '/', uptime: () => now() / 1000,
    exit: (code?: number) => { const stop = new Stop(Number(code ?? process.exitCode ?? 0)); leave(stop.code); stopped ??= stop; throw stop; },
    nextTick: (call: (...args: unknown[]) => void, ...args: unknown[]) => { ticks.push(() => call(...args)); queueMicrotask(() => run(() => {})); },
    hrtime: Object.assign((from?: [number, number]) => { const ns = now() * 1e6 - (from ? from[0] * 1e9 + from[1] : 0); return [Math.floor(ns / 1e9), Math.floor(ns % 1e9)]; }, { bigint: () => BigInt(Math.floor(now() * 1e6)) }),
    memoryUsage: () => ({ rss: 0, heapTotal: 0, heapUsed: 0, external: 0, arrayBuffers: 0 }),
    on(name: string, call: (...args: unknown[]) => void) { leaving.on(name, call); return process; }, once(name: string, call: (...args: unknown[]) => void) { leaving.once(name, call); return process; }, emitWarning: (text: unknown) => warn(`(node:1) Warning: ${text}`),
  };
  let left = false;
  const leave = (code: number) => { if (left) return; left = true; leaving.emit('exit', code); };

  // --- 모듈
  const host: Host = { files, input, readers, write: (fd, text) => write(fd === 2 ? err : out, text), normal, scheduling, process, inspect: (value, settings) => inspect(value, { ...settings, locate }), format: (...args) => formatLog(args, { locate }), now };
  const builtins = baseModules(host);
  const missing = (name: string) => Object.assign(new Error(`Cannot find module '${name}'`), { code: 'MODULE_NOT_FOUND' });
  const resolve = (name: string, from: string): string | undefined => {
    if (!/^\.{0,2}\//.test(name) && name !== '.' && name !== '..') return;
    const path = normal(name.startsWith('/') ? name : from.split('/').slice(0, -1).join('/') + '/' + name);
    return [path, path + '.js', path + '/index.js', ...(path ? [] : ['index.js'])].find(each => typeof files[each] === 'string');
  };
  interface Module { exports: any; loaded: boolean; esm: boolean; ready?: Promise<void> }
  const cache = new Map<string, Module>();
  const globals: Record<string, unknown> = { console: console_, process, ...scheduling, Buffer: FileBuffer, global: globalThis,
    prompt: (message?: unknown) => { if (message !== undefined) write(out, String(message)); return input.line(); }, alert: (message?: unknown) => { write(out, `${message ?? ''}\n`); } };
  Object.assign(options.install ?? {}, globals);
  const outer = { ...globals, ...options.helpers }, outerNames = Object.keys(outer), outerValues = Object.values(outer);

  const load = (path: string): Module => {
    const found = cache.get(path); if (found) return found;
    const code = files[path].replace(/^#!/, '//').replace(/\r\n/g, '\n'), index = paths.push(path) - 1;
    offsets[index] = 0;
    let parsed: Parsed;
    try { parsed = parseCode(code); } catch (error) { if (error instanceof CodeError) Object.assign(error, { path }); throw error; }
    const module: Module = { exports: {}, loaded: false, esm: parsed.esm };
    cache.set(path, module);
    const edits = [...(parsed.esm ? moduleEdits(code, parsed.program) : importEdits(parsed.program)), ...(options.instrument?.(path, code, parsed) ?? [])];
    const head = parsed.esm ? `(function __cs_outer(${[...outerNames, '__import', '__pick', '__share', '__shareAll', '__meta'].join(',')}){return (async function __cs_main(){'use strict';`
      : `(function __cs_outer(${[...outerNames, '__import'].join(',')}){return (function __cs_main(exports,require,module,__filename,__dirname){`;
    offsets[index] = head.length;
    const pieces: [number, number][] = [], made = edits.length ? applyEdits(code, edits, pieces) : code;
    if (edits.length) columns[index] = columnFinder(code, made, pieces);
    const { value, url, shift = 0 } = evaluate(`${head}${made}\n})})`, index);
    urls[index] = url; offsets[index] += shift;
    const compile = value as (...args: unknown[]) => (...args: unknown[]) => unknown;
    const bring = async (name: unknown) => {
      const text = String(name).replace(/^node:/, ''), target = resolve(text, path);
      if (!target) { if (text in builtins) return bridge(builtins[text]); throw missing(String(name)); }
      const other = load(target); await other.ready;
      return other.esm ? other.exports : bridge(other.exports);
    };
    if (parsed.esm) {
      const share = (all: Record<string, () => unknown>) => { for (const [name, get] of Object.entries(all)) Object.defineProperty(module.exports, name, { get, enumerable: true, configurable: true }); };
      const pick = (from: any, name: string, source: string) => { if (!(name in from)) throw new SyntaxError(`The requested module '${source}' does not provide an export named '${name}'`); return from[name]; };
      const shareAll = (from: Record<string, unknown>) => { for (const name of Object.keys(from)) if (name !== 'default' && !(name in module.exports)) Object.defineProperty(module.exports, name, { get: () => from[name], enumerable: true }); };
      module.exports = Object.defineProperty({}, Symbol.toStringTag, { value: 'Module' });
      module.ready = (compile(...outerValues, bring, pick, share, shareAll, { url: 'file:///' + path }) as () => Promise<void>)().then(() => { module.loaded = true; });
      module.ready.catch(() => {});
    } else {
      const folder = path.split('/').slice(0, -1).join('/');
      const require = (name: unknown) => {
        const text = String(name).replace(/^node:/, ''), target = resolve(text, path);
        if (!target) { if (text in builtins) return builtins[text]; throw missing(String(name)); }
        const other = load(target);
        if (other.esm) throw Object.assign(new Error(`require() of ES Module ${target} not supported.`), { code: 'ERR_REQUIRE_ESM' });
        return other.exports;
      };
      try { compile(...outerValues, bring).call(module.exports, module.exports, require, module, '/' + path, '/' + folder); } catch (error) { cache.delete(path); throw error; }
      module.loaded = true;
    }
    return module;
  };
  const bridge = (exports: any) => { const names = exports && (typeof exports === 'object' || typeof exports === 'function') ? Object.keys(exports) : []; return Object.assign(Object.create(null), Object.fromEntries(names.map(name => [name, exports[name]])), { default: exports }); };

  // --- 실행
  const { port1, port2 } = new MessageChannel(), waiting: (() => void)[] = [];
  port1.onmessage = () => waiting.shift()?.();
  const yieldTo = () => new Promise<void>(done => { waiting.push(done); port2.postMessage(0); });
  const silence = options.onRejection?.(fail);
  let settled = true;
  try {
    run(() => { const entry = load(options.filename); if (entry.ready) { settled = false; entry.ready.then(() => { settled = true; }, error => { settled = true; fail(error); }); } });
    for (let idle = 0; !over();) {
      await yieldTo();
      if (over()) break;
      // setTimeout(f, 0)은 setImmediate보다 먼저다. 시계의 한 눈금 차이로 차례가 바뀌지 않게 한다.
      const time = now() + 1, due = [...timers.values()].filter(each => each.due <= time).sort((a, b) => a.due - b.due || a.id - b.id);
      if (due.length) {
        idle = 0;
        for (const each of due) {
          if (over() || !timers.has(each.id)) continue;
          if (each.every) each.due = Math.max(now(), each.due + each.every); else timers.delete(each.id);
          run(each.call); await yieldTo();
        }
        continue;
      }
      if (immediates.length) { idle = 0; for (const each of immediates.splice(0)) { if (!over()) { run(each.call); await yieldTo(); } } continue; }
      const reader = readers.find(each => each.wants());
      if (reader) { idle = 0; run(() => reader.read()); continue; }
      if (timers.size) { idle = 0; await new Promise<void>(done => { native(done, Math.max(0, Math.min(...[...timers.values()].map(each => each.due)) - now())); }); continue; }
      // 거부된 Promise는 한 박자 늦게 알려진다.
      if (++idle > 3) break;
    }
    if (!over()) { if (!settled) { log(err, ['Warning: Detected unsettled top-level await']); process.exitCode ??= 13; } run(() => leave(Number(process.exitCode ?? 0))); }
  } finally { silence?.(); port1.close(); port2.close(); }

  const common = { truncatedOutput: out.cut || err.cut, stdoutTruncated: out.cut };
  if (!failure) {
    const exitCode = stopped?.code ?? Number(process.exitCode ?? 0);
    return { ok: exitCode === 0, stdout: out.text, stderr: err.text, exitCode, diagnostics: [], ...(exitCode ? { terminatedReason: 'runtime_error' as const } : {}), ...common };
  }
  const { error } = failure, syntax = error instanceof CodeError;
  let frames: Frame[], message: string, detail: string;
  if (syntax) { frames = [{ path: (error as CodeError & { path?: string }).path ?? options.filename, line: error.line, column: error.column, name: '' }]; message = `SyntaxError: ${error.message}`; detail = message; }
  else if (isError(error)) { frames = readStack(String(error.stack ?? ''), paths, offsets, urls, columns); message = `${error.name}${error.message ? ': ' + error.message : ''}`; detail = inspect(error, { locate }); }
  else { frames = []; message = detail = `Uncaught ${inspect(error, { locate })}`; }
  const [at] = frames, source = at && files[at.path]?.split(/\r?\n/)[at.line - 1];
  const where = at ? `${at.path}:${at.line}\n${source === undefined ? '' : `${source}\n${' '.repeat(at.column - 1)}^\n`}\n` : '';
  const stderr = err.text + (err.text && !err.text.endsWith('\n') ? '\n' : '') + where + detail + '\n';
  return { ok: false, stdout: out.text, stderr, exitCode: 1, error, terminatedReason: syntax ? 'compile_error' : 'runtime_error', ...common,
    diagnostics: at ? [{ file: at.path, line: at.line, column: at.column, severity: 'error', message, raw: detail }] : [] };
}
const isError = (value: unknown): value is Error => value instanceof Error || Object.prototype.toString.call(value) === '[object Error]';

/** console.table */
function tableText(value: unknown, only?: string[]): string {
  if (value === null || typeof value !== 'object') return formatLog([value]);
  const rows: [string, unknown][] = value instanceof Map ? [...value].map(([key, each], index) => [String(index), { Key: key, Values: each }]) : value instanceof Set ? [...value].map((each, index) => [String(index), each]) : Object.entries(value);
  const first = value instanceof Map || value instanceof Set ? '(iteration index)' : '(index)', columns: string[] = [...only ?? []];
  let plain = false;
  for (const [, row] of rows) { if (row === null || typeof row !== 'object') plain = true; else if (!only) for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key); }
  const cell = (each: unknown) => typeof each === 'object' && each !== null ? inspect(each, { depth: 0 }) : inspect(each);
  const head = [first, ...columns, ...(plain && !only ? ['Values'] : [])];
  const body = rows.map(([key, row]) => { const object = row !== null && typeof row === 'object'; return [key, ...columns.map(name => object && Object.prototype.hasOwnProperty.call(row, name) ? cell((row as Record<string, unknown>)[name]) : ''), ...(plain && !only ? [object ? '' : cell(row)] : [])]; });
  const widths = head.map((title, at) => Math.max(title.length, ...body.map(line => line[at].length)) + 2);
  const line = (cells: string[]) => `│${cells.map((text, at) => ` ${text}`.padEnd(widths[at])).join('│')}│`, rule = (a: string, b: string, c: string) => a + widths.map(size => '─'.repeat(size)).join(b) + c;
  return [rule('┌', '┬', '┐'), line(head), rule('├', '┼', '┤'), ...body.map(line), rule('└', '┴', '┘')].join('\n');
}
