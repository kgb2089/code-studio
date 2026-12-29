import { EventEmitter, markBuiltin } from './events';
import type { InspectOptions } from './inspect';

/** 글과 바이트를 오가는 최소한의 Buffer. readFileSync가 돌려주는 값에 쓴다. */
export class FileBuffer extends Uint8Array {
  static from(value: any): FileBuffer { const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : Uint8Array.from(value as ArrayLike<number>), out = new FileBuffer(bytes.length); out.set(bytes); return out; }
  static alloc(size: number, fill = 0) { return new FileBuffer(size).fill(fill); }
  static isBuffer(value: unknown) { return value instanceof FileBuffer; }
  static byteLength(value: string) { return new TextEncoder().encode(value).length; }
  static concat(list: readonly Uint8Array[]) { const out = new FileBuffer(list.reduce((sum, each) => sum + each.length, 0)); let at = 0; for (const each of list) { out.set(each, at); at += each.length; } return out; }
  toString(encoding?: string) { return encoding === 'hex' ? Array.from(this, each => each.toString(16).padStart(2, '0')).join('') : encoding === 'base64' ? btoa(String.fromCharCode(...this)) : new TextDecoder().decode(this); }
}
Object.defineProperty(FileBuffer, 'name', { value: 'Buffer' });

export interface Host {
  files: Record<string, string>;
  input: { all(): string; line(): string | null };
  readers: { wants(): boolean; read(): void }[];
  write(fd: number, text: string): void;
  normal(path: string): string;
  scheduling: { setTimeout: Function; setInterval: Function; setImmediate: Function };
  process: object & { stdin: unknown };
  inspect(value: unknown, options?: InspectOptions): string;
  format(...args: unknown[]): string;
  now(): number;
}
type Callback = (...args: any[]) => void;

class Interface extends EventEmitter {
  #questions: ((answer: string) => void)[] = []; #lines: ((line: string | null) => void)[] = []; #mark = '> ';
  closed = false; line = '';
  constructor(private readonly host: Host) {
    super(); Object.defineProperty(this, 'host', { enumerable: false });
    host.readers.push({ wants: () => !this.closed && (this.#questions.length > 0 || this.#lines.length > 0 || this.listenerCount('line') > 0 || this.listenerCount('close') > 0), read: () => {
      const line = host.input.line();
      if (line === null) { this.close(); return; }
      const question = this.#questions.shift(), waiting = question ? undefined : this.#lines.shift();
      if (question) question(line); else if (waiting) waiting(line); else this.emit('line', line);
    } });
  }
  question(text: string, options: unknown, call?: (answer: string) => void) { this.host.write(1, String(text)); this.#questions.push((typeof options === 'function' ? options : call) as (answer: string) => void); }
  setPrompt(text: string) { this.#mark = String(text); }
  getPrompt() { return this.#mark; }
  prompt() { this.host.write(1, this.#mark); }
  write() {} pause() { return this; } resume() { return this; }
  close() { if (this.closed) return; this.closed = true; for (const each of this.#lines.splice(0)) each(null); this.emit('close'); }
  async *[Symbol.asyncIterator]() {
    while (!this.closed) { const line = await new Promise<string | null>(done => { this.#lines.push(done); }); if (line === null) return; yield line; }
  }
}

const same = (a: any, b: any, strict: boolean, seen = new Map<object, object>()): boolean => {
  if (strict ? Object.is(a, b) : a == b || (a !== a && b !== b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (strict && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (seen.get(a) === b) return true; seen.set(a, b);
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof Map && b instanceof Map) return a.size === b.size && [...a].every(([key, value]) => b.has(key) && same(value, b.get(key), strict, seen));
  if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every(each => b.has(each) || [...b].some(other => same(each, other, strict, seen)));
  const names = Object.keys(a); return Array.isArray(a) === Array.isArray(b) && names.length === Object.keys(b).length && (!Array.isArray(a) || a.length === b.length) && names.every(name => Object.prototype.hasOwnProperty.call(b, name) && same(a[name], b[name], strict, seen));
};

markBuiltin(Interface, 'Interface');
markBuiltin(FileBuffer, 'Buffer');

/** 브라우저 안에서 흉내 낼 수 있는 Node.js 모듈. 파일은 실행하는 동안의 사본만 읽고 쓴다. */
export function baseModules(host: Host): Record<string, any> {
  const { files, normal, input } = host;
  const denied = (code: string, text: string, path: string) => Object.assign(new Error(`${code}: ${text}, open '${path}'`), { code, errno: -2, syscall: 'open', path });
  const encoding = (options: any): string | undefined => typeof options === 'string' ? options : options?.encoding;
  const textOf = (value: unknown) => value instanceof Uint8Array ? new TextDecoder().decode(value) : String(value);
  const read = (path: unknown, options?: unknown) => {
    const name = path === 0 || path === '/dev/stdin' ? undefined : normal(String(path).replace(/^file:\/\//, ''));
    if (name !== undefined && typeof files[name] !== 'string') throw denied('ENOENT', 'no such file or directory', String(path));
    const text = name === undefined ? input.all() : files[name];
    return encoding(options) ? text : FileBuffer.from(text);
  };
  const save = (path: unknown, value: unknown, add = false) => {
    if (path === 1 || path === '/dev/stdout') host.write(1, textOf(value)); else if (path === 2 || path === '/dev/stderr') host.write(2, textOf(value));
    else { const name = normal(String(path)); files[name] = (add ? files[name] ?? '' : '') + textOf(value); }
  };
  const later = (work: () => unknown, call: Callback) => { host.scheduling.setImmediate(() => { let value; try { value = work(); } catch (error) { call(error); return; } call(null, value); }); };
  const promised = <T,>(work: () => T) => new Promise<T>((done, fail) => { host.scheduling.setImmediate(() => { try { done(work()); } catch (error) { fail(error); } }); });
  const fs = {
    readFileSync: read, writeFileSync: (path: unknown, value: unknown) => save(path, value), appendFileSync: (path: unknown, value: unknown) => save(path, value, true), writeSync: (fd: number, value: unknown) => { save(fd, value); return textOf(value).length; },
    existsSync: (path: unknown) => { const name = normal(String(path)); return typeof files[name] === 'string' || Object.keys(files).some(each => each.startsWith(name ? name + '/' : '')); },
    readdirSync: (path: unknown = '.') => { const name = normal(String(path)), front = name ? name + '/' : ''; return [...new Set(Object.keys(files).filter(each => each.startsWith(front)).map(each => each.slice(front.length).split('/')[0]))].sort(); },
    readFile: (path: unknown, options: unknown, call?: Callback) => later(() => read(path, options), (call ?? options) as Callback), writeFile: (path: unknown, value: unknown, options: unknown, call?: Callback) => later(() => save(path, value), (call ?? options) as Callback),
    promises: { readFile: (path: unknown, options?: unknown) => promised(() => read(path, options)), writeFile: (path: unknown, value: unknown) => promised(() => save(path, value)), appendFile: (path: unknown, value: unknown) => promised(() => save(path, value, true)) },
  };
  const createInterface = () => new Interface(host);
  const promisesReadline = { createInterface: () => { const rl = createInterface(), ask = rl.question.bind(rl); return Object.assign(rl, { question: (text: string) => new Promise<string>(done => ask(text, done)) }); }, Interface };
  const customPromise = Symbol.for('nodejs.util.promisify.custom');
  const promisify = (call: Function & { [customPromise]?: Function }) => call[customPromise] ?? ((...args: unknown[]) => new Promise((done, fail) => call(...args, (error: unknown, value: unknown) => error ? fail(error) : done(value))));
  const delay = (ms?: number, value?: unknown) => new Promise(done => { host.scheduling.setTimeout(() => done(value), ms); });
  Object.defineProperty(host.scheduling.setTimeout, customPromise, { value: delay, configurable: true });
  class AssertionError extends Error { code = 'ERR_ASSERTION'; constructor(message: string, readonly actual?: unknown, readonly expected?: unknown) { super(message); this.name = 'AssertionError'; } }
  const claim = (right: unknown, message: unknown, fallback: string, a?: unknown, b?: unknown) => { if (!right) throw message instanceof Error ? message : new AssertionError(message === undefined ? fallback : String(message), a, b); };
  const compare = (name: string, test: (a: any, b: any) => boolean, text: string) => (a: unknown, b: unknown, message?: unknown) => claim(test(a, b), message, `${text}\n\n${host.inspect(a)} ${name} ${host.inspect(b)}\n`, a, b);
  const assert = Object.assign((right: unknown, message?: unknown) => claim(right, message, 'The expression evaluated to a falsy value', right, true), {
    ok: (right: unknown, message?: unknown) => claim(right, message, 'The expression evaluated to a falsy value', right, true),
    equal: compare('==', (a, b) => a == b || (a !== a && b !== b), 'Expected values to be loosely equal:'), notEqual: compare('!=', (a, b) => a != b, 'Expected "actual" to be loosely unequal to:'),
    strictEqual: compare('!==', Object.is, 'Expected values to be strictly equal:'), notStrictEqual: compare('===', (a, b) => !Object.is(a, b), 'Expected "actual" to be strictly unequal to:'),
    deepEqual: compare('!=', (a, b) => same(a, b, false), 'Expected values to be loosely deep-equal:'), deepStrictEqual: compare('!==', (a, b) => same(a, b, true), 'Expected values to be strictly deep-equal:'),
    throws: (call: Function, message?: unknown) => { let threw = false; try { call(); } catch { threw = true; } claim(threw, typeof message === 'string' ? message : undefined, 'Missing expected exception.'); }, fail: (message?: unknown) => claim(false, message, 'Failed'), AssertionError,
  });
  Object.assign(assert, { strict: assert });
  const path = {
    sep: '/', delimiter: ':', join: (...parts: string[]) => { const text = parts.filter(Boolean).join('/'), body = tidy(text); return (text.startsWith('/') ? '/' : '') + body + (body && text.endsWith('/') ? '/' : '') || '.'; }, normalize: (text: string) => (text.startsWith('/') ? '/' : '') + tidy(text) || '.',
    resolve: (...parts: string[]) => '/' + normal(parts.reduce((at, part) => part.startsWith('/') ? part : at + '/' + part, '')), basename: (text: string, ext = '') => { const name = text.replace(/\/+$/, '').split('/').pop()!; return ext && name.endsWith(ext) && name !== ext ? name.slice(0, -ext.length) : name; },
    dirname: (text: string) => { const at = text.replace(/\/+$/, '').lastIndexOf('/'); return at < 0 ? '.' : text.slice(0, at) || '/'; }, extname: (text: string) => /[^/.][^/]*?(\.[^./]*)$/.exec(text)?.[1] ?? '', isAbsolute: (text: string) => text.startsWith('/'),
  };
  const util = { inspect: Object.assign((value: unknown, options?: InspectOptions) => host.inspect(value, options), { custom: Symbol.for('nodejs.util.inspect.custom') }), format: host.format, promisify: Object.assign(promisify, { custom: customPromise }), isDeepStrictEqual: (a: unknown, b: unknown) => same(a, b, true), inherits: (child: Function, parent: Function) => { Object.setPrototypeOf(child.prototype, parent.prototype); }, TextEncoder, TextDecoder };
  return {
    fs, 'fs/promises': fs.promises, readline: { createInterface, Interface, promises: promisesReadline, clearLine: () => true, cursorTo: () => true }, 'readline/promises': promisesReadline, util, path, assert, 'assert/strict': assert,
    events: Object.assign(EventEmitter, { EventEmitter }), os: { EOL: '\n', platform: () => 'browser', cpus: () => [] }, perf_hooks: { performance }, timers: host.scheduling, 'timers/promises': { setTimeout: delay, setImmediate: (value?: unknown) => delay(0, value) },
    process: host.process, buffer: { Buffer: FileBuffer }, url: { URL, URLSearchParams },
  };
}
/** 위로 올라가는 ..을 남긴 상대 경로 */
function tidy(text: string) { const parts: string[] = []; for (const part of text.split('/')) { if (!part || part === '.') continue; if (part === '..' && parts.length && parts[parts.length - 1] !== '..') parts.pop(); else parts.push(part); } return parts.join('/'); }
