/**
 * console.log가 값을 글로 바꾸는 규칙. Node.js의 util.inspect와 같은 모양을 낸다.
 * 브라우저의 콘솔은 값을 글로 돌려주지 않고, 문제의 정답은 대부분 Node.js의 출력으로 적혀 있다.
 */
const breakLength = 80, compact = 3, maxItems = 100, maxDepth = 2;

interface Context { seen: object[]; circular: Map<object, number>; indentation: number; currentDepth: number; depth: number; locate(text: string): string }
const identifier = /^[A-Za-z_][A-Za-z_0-9]*$/;
const own = Object.prototype.hasOwnProperty, tagOf = Object.prototype.toString;
const typedArray = Object.getPrototypeOf(Uint8Array) as { new(): Uint8Array };

function escaped(text: string, quote: string) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], code = text.charCodeAt(i);
    if (ch === quote || ch === '\\') out += '\\' + ch;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (ch === '\v') out += '\\v';
    else if (code < 32 || (code >= 127 && code <= 159)) out += '\\x' + code.toString(16).toUpperCase().padStart(2, '0');
    else if (code >= 0xd800 && code <= 0xdfff) {
      const next = text.charCodeAt(i + 1);
      if (code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) out += ch + text[++i];
      else out += '\\u' + code.toString(16);
    } else out += ch;
  }
  return out;
}
export function quoted(text: string) {
  const quote = !text.includes("'") ? "'" : !text.includes('"') ? '"' : !text.includes('`') && !text.includes('${') ? '`' : "'";
  return quote + escaped(text, quote) + quote;
}

function primitive(value: unknown, context?: Context): string {
  switch (typeof value) {
    case 'string': {
      // 긴 글이 여러 줄이면 줄마다 나누어 보여 준다.
      if (context && value.length > 16 && value.length > breakLength - context.indentation - 4 && value.includes('\n')) {
        return value.split(/(?<=\n)/).map(quoted).join(` +\n${' '.repeat(context.indentation + 2)}`);
      }
      return quoted(value);
    }
    case 'number': return Object.is(value, -0) ? '-0' : String(value);
    case 'bigint': return `${value}n`;
    case 'symbol': return value.toString();
    default: return String(value);
  }
}

function constructorName(value: object): string | null {
  for (let at: object | null = value; at; at = Object.getPrototypeOf(at)) {
    const found = Object.getOwnPropertyDescriptor(at, 'constructor');
    if (found && typeof found.value === 'function' && found.value.name) return found.value.name as string;
  }
  return null;
}
function prefix(name: string | null, tag: string, fallback: string, size = '') {
  if (name === null) return `[${fallback}${size}: null prototype] ${tag && tag !== fallback ? `[${tag}] ` : ''}`;
  return `${name}${size} ${tag && tag !== name ? `[${tag}] ` : ''}`;
}
function keysOf(value: object, array: boolean): PropertyKey[] {
  const names: PropertyKey[] = array ? Object.keys(value).filter(key => !/^(?:0|[1-9]\d*)$/.test(key)) : Object.keys(value);
  return [...names, ...Object.getOwnPropertySymbols(value).filter(symbol => Object.prototype.propertyIsEnumerable.call(value, symbol))];
}
const keyText = (key: PropertyKey) => typeof key === 'symbol' ? `[${key.toString()}]` : identifier.test(String(key)) ? String(key) : quoted(String(key));

/** 함수는 이름만 보여 준다. 클래스는 물려받은 이름까지 적는다. */
function functionText(value: Function, name: string | null, tag: string): string {
  const source = Function.prototype.toString.call(value);
  if (source.startsWith('class') && source.endsWith('}')) {
    const own_ = own.call(value, 'name') && value.name ? value.name : '(anonymous)';
    let text = `[class ${own_}`;
    if (name !== 'Function' && name !== null) text += ` [${name}]`;
    if (tag && name !== tag) text += ` [${tag}]`;
    const parent = Object.getPrototypeOf(value) as Function | null;
    if (parent && parent.name) text += ` extends ${parent.name}`; else if (parent === null) text += ' extends [null prototype]';
    return text + ']';
  }
  let kind = 'Function';
  const real = tagOf.call(value).slice(8, -1);
  if (real === 'AsyncFunction' || real === 'GeneratorFunction' || real === 'AsyncGeneratorFunction') kind = real;
  let text = `[${kind}`;
  if (name === null) text += ' (null prototype)';
  text += value.name ? `: ${value.name}` : ' (anonymous)';
  text += ']';
  if (tag && tag !== name && tag !== kind) text += ` [${tag}]`;
  return text;
}

function groupItems(context: Context, output: string[], value: readonly unknown[] | undefined): string[] {
  let total = 0, longest = 0, i = 0;
  const count = output.length - (value && value.length > maxItems ? 1 : 0), separator = 2, sizes = new Array<number>(count);
  for (; i < count; i++) {
    const size = width(output[i]);
    sizes[i] = size;
    total += size + separator;
    if (longest < size) longest = size;
  }
  const actual = longest + separator;
  if (actual * 3 + context.indentation < breakLength && (total / actual > 5 || longest <= 6)) {
    const bias = Math.sqrt(actual - total / output.length), biased = Math.max(actual - 3 - bias, 1);
    const columns = Math.min(Math.round(Math.sqrt(2.5 * biased * count) / biased), Math.floor((breakLength - context.indentation) / actual), compact * 4, 15);
    if (columns <= 1) return output;
    const grouped: string[] = [], widest: number[] = [];
    for (let column = 0; column < columns; column++) {
      let line = 0;
      for (let j = column; j < sizes.length; j += columns) if (sizes[j] > line) line = sizes[j];
      widest.push(line + separator);
    }
    const numeric = !!value && value.slice(0, output.length).every(each => typeof each === 'number' || typeof each === 'bigint');
    for (let row = 0; row < count; row += columns) {
      const end = Math.min(row + columns, count);
      let text = '', j = row;
      for (; j < end - 1; j++) {
        const cell = `${output[j]}, `, room = widest[j - row] + output[j].length - sizes[j];
        text += numeric ? cell.padStart(room) : cell.padEnd(room);
      }
      if (numeric) text += output[j].padStart(widest[j - row] + output[j].length - sizes[j] - separator);
      else text += output[j];
      grouped.push(text);
    }
    if (value && value.length > maxItems) grouped.push(output[count]);
    return grouped;
  }
  return output;
}
/** 한글처럼 두 칸을 차지하는 글자를 센다. */
export function width(text: string) {
  let size = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x300 && code <= 0x36f || code >= 0x200b && code <= 0x200f || code >= 0xfe00 && code <= 0xfe0f) continue;
    size += code >= 0x1100 && (code <= 0x115f || code >= 0x2e80 && code <= 0x3247 && code !== 0x303f || code >= 0x3250 && code <= 0x4dbf || code >= 0x4e00 && code <= 0xa4c6 || code >= 0xa960 && code <= 0xa97c || code >= 0xac00 && code <= 0xd7a3 || code >= 0xf900 && code <= 0xfaff || code >= 0xfe30 && code <= 0xfe6b || code >= 0xff01 && code <= 0xff60 || code >= 0xffe0 && code <= 0xffe6 || code >= 0x1f300 && code <= 0x1f64f || code >= 0x1f900 && code <= 0x1f9ff || code >= 0x20000 && code <= 0x3fffd) ? 2 : 1;
  }
  return size;
}

function single(context: Context, output: string[], base: string, braces: [string, string], array: boolean, depth: number, value: unknown): string {
  const entries = output.length;
  if (array && entries > 6) output = groupItems(context, output, value as readonly unknown[]);
  if (context.currentDepth - depth < compact && entries === output.length) {
    const start = output.length + context.indentation + braces[0].length + base.length + 10;
    if (output.reduce((sum, each) => sum + each.length, output.length + start) <= breakLength && !base.includes('\n')) {
      const joined = output.join(', ');
      if (!joined.includes('\n')) return `${base ? `${base} ` : ''}${braces[0]} ${joined} ${braces[1]}`;
    }
  }
  const gap = `\n${' '.repeat(context.indentation)}`;
  return `${base ? `${base} ` : ''}${braces[0]}${gap}  ${output.join(`,${gap}  `)}${gap}${braces[1]}`;
}

function property(context: Context, value: object, key: PropertyKey, depth: number, array: boolean): string {
  const found = Object.getOwnPropertyDescriptor(value, key) ?? { value: (value as Record<PropertyKey, unknown>)[key], enumerable: true };
  let text: string;
  if (found.value !== undefined || !found.get && !found.set) {
    context.indentation += 2;
    text = format(context, found.value, depth);
    context.indentation -= 2;
  } else text = found.get ? found.set ? '[Getter/Setter]' : '[Getter]' : '[Setter]';
  if (array) return text;
  return `${keyText(key)}: ${text}`;
}

function errorText(context: Context, error: Error, keys: PropertyKey[]): string {
  const name = error.name || constructorName(error) || 'Error', message = error.message;
  const head = message ? `${name}: ${message}` : name, lines = context.locate(String(error.stack ?? ''));
  for (const key of ['name', 'message', 'stack']) { const at = keys.indexOf(key); if (at >= 0) keys.splice(at, 1); }
  const body = lines ? `${head}\n${lines}` : `[${head}]`;
  return context.indentation ? body.replaceAll('\n', `\n${' '.repeat(context.indentation)}`) : body;
}

function format(context: Context, value: unknown, depth: number, typed = false): string {
  if ((typeof value !== 'object' && typeof value !== 'function') || value === null) return primitive(value, typed ? undefined : context);
  const custom = (value as Record<symbol, unknown>)[customInspect];
  if (typeof custom === 'function' && custom !== inspect) {
    const text = custom.call(value, context.depth - depth, {}, inspect);
    if (text !== value) return typeof text === 'object' && text !== null ? format(context, text, depth) : String(text).replaceAll('\n', `\n${' '.repeat(context.indentation)}`);
  }
  if (context.seen.includes(value)) {
    let index = context.circular.get(value);
    if (index === undefined) { index = context.circular.size + 1; context.circular.set(value, index); }
    return `[Circular *${index}]`;
  }
  return formatRaw(context, value, depth);
}

function formatRaw(context: Context, value: object, depth: number): string {
  const name = constructorName(value);
  let tag = (value as Record<symbol, unknown>)[Symbol.toStringTag] as string;
  if (typeof tag !== 'string') tag = '';
  let base = '', keys: PropertyKey[], braces: [string, string] = ['{', '}'], array = false, list: () => string[] = () => [];
  const nested = <T,>(run: () => T): T => { context.indentation += 2; const out = run(); context.indentation -= 2; return out; };
  const type = tagOf.call(value).slice(8, -1);

  if (Array.isArray(value)) {
    keys = keysOf(value, true); array = true;
    const front = name !== 'Array' || tag ? prefix(name, tag, 'Array', `(${value.length})`) : '';
    braces = [`${front}[`, ']'];
    if (!value.length && !keys.length) return `${braces[0]}]`;
    list = () => {
      const out: string[] = [];
      let index = 0;
      for (; index < value.length && out.length < maxItems; index++) {
        if (own.call(value, index)) { out.push(property(context, value, index, depth, true)); continue; }
        let hole = index; while (hole < value.length && !own.call(value, hole)) hole++;
        out.push(`<${hole - index} empty item${hole - index > 1 ? 's' : ''}>`); index = hole - 1;
      }
      const rest = value.length - index;
      if (rest > 0) out.push(`... ${rest} more item${rest > 1 ? 's' : ''}`);
      return out;
    };
  } else if (value instanceof Set) {
    keys = keysOf(value, false);
    braces = [`${prefix(name, tag, 'Set', `(${value.size})`)}{`, '}'];
    if (!value.size && !keys.length) return `${braces[0]}}`;
    list = () => nested(() => limited([...value].slice(0, maxItems).map(each => format(context, each, depth)), value.size));
  } else if (value instanceof Map) {
    keys = keysOf(value, false);
    braces = [`${prefix(name, tag, 'Map', `(${value.size})`)}{`, '}'];
    if (!value.size && !keys.length) return `${braces[0]}}`;
    list = () => nested(() => limited([...value].slice(0, maxItems).map(([key, each]) => `${format(context, key, depth)} => ${format(context, each, depth)}`), value.size));
  } else if (value instanceof typedArray) {
    const items = value as Uint8Array;
    keys = keysOf(value, true); array = true;
    braces = [`${prefix(name, tag, type, `(${items.length})`)}[`, ']'];
    if (!items.length && !keys.length) return `${braces[0]}]`;
    list = () => limited(Array.from(items.subarray(0, maxItems), each => primitive(each)), items.length);
  } else if (type === 'Map Iterator' || type === 'Set Iterator') {
    keys = keysOf(value, false); braces = [`[${tag}] {`, '}'];
    // 반복자를 읽으면 소비되므로 내용을 읽지 않는다.
    list = () => ['<items unknown>'];
  } else {
    keys = keysOf(value, false);
    if (type === 'Arguments' && !tag) {
      const items = Array.from(value as ArrayLike<unknown>); array = true; keys = [];
      braces = ['[Arguments] [', ']']; if (!items.length) return '[Arguments] []';
      list = () => items.map((_, index) => property(context, value, index, depth, true));
    } else if (typeof value === 'function') {
      base = functionText(value, name, tag); if (!keys.length) return base;
    } else if (value instanceof RegExp) { base = RegExp.prototype.toString.call(value); if (!keys.length) return base; }
    else if (value instanceof Date) { base = Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString(); if (!keys.length) return base; }
    else if (value instanceof Error) { base = errorText(context, value, keys); if (value.cause !== undefined && !keys.includes('cause')) keys.push('cause'); if (!keys.length) return base; }
    else if (value instanceof Promise) { braces[0] = `${prefix(name, tag, 'Promise')}{`; if (!keys.length) return `${braces[0]} <상태를 알 수 없음> }`; }
    else if (value instanceof WeakSet || value instanceof WeakMap) { braces[0] = `${prefix(name, tag, type)}{`; list = () => ['<items unknown>']; }
    else if (value instanceof ArrayBuffer) { braces[0] = `${prefix(name, tag, 'ArrayBuffer')}{`; list = () => [`byteLength: ${value.byteLength}`]; }
    else if (value instanceof Number || value instanceof String || value instanceof Boolean) {
      const kind = value instanceof Number ? 'Number' : value instanceof String ? 'String' : 'Boolean', inner = value.valueOf();
      if (kind === 'String') keys = keys.filter(key => !/^\d+$/.test(String(key)));
      base = `[${kind}${name !== kind ? name === null ? ' (null prototype)' : ` (${name})` : ''}: ${primitive(inner)}]`;
      if (!keys.length) return base;
    } else if (name === 'Object') { if (tag) braces[0] = `${prefix(name, tag, 'Object')}{`; if (!keys.length) return `${braces[0]}}`; }
    else { braces[0] = `${prefix(name, tag, 'Object')}{`; if (!keys.length) return `${braces[0]}}`; }
  }

  if (depth > context.depth) return `[${`${prefix(name, tag, Array.isArray(value) ? 'Array' : 'Object')}`.slice(0, -1)}]`;
  depth++;
  context.seen.push(value);
  context.currentDepth = depth;
  let output: string[];
  try { output = list(); for (const key of keys) output.push(property(context, value, key, depth, false)); }
  finally { context.seen.pop(); }
  const index = context.circular.get(value);
  if (index !== undefined) base = base ? `<ref *${index}> ${base}` : `<ref *${index}>`;
  return single(context, output, base, braces, array, depth, value);
}
const limited = (output: string[], size: number) => size > maxItems ? [...output, `... ${size - maxItems} more item${size - maxItems > 1 ? 's' : ''}`] : output;

export const customInspect = Symbol.for('nodejs.util.inspect.custom');
export interface InspectOptions { depth?: number | null; /** 오류의 위치를 사용자의 파일로 옮긴다. */ locate?(stack: string): string }
export function inspect(value: unknown, options: InspectOptions = {}): string {
  const depth = options.depth === null ? Infinity : options.depth ?? maxDepth;
  return format({ seen: [], circular: new Map(), indentation: 0, currentDepth: 0, depth, locate: options.locate ?? (() => '') }, value, 0);
}

/** 직접 만든 toString이 없는 객체인가 */
function plainText(value: object) {
  for (let at: object | null = value; at; at = Object.getPrototypeOf(at)) {
    if (own.call(at, 'toString')) return /\[native code\]/.test(Function.prototype.toString.call((at as { toString: Function }).toString));
  }
  return true;
}
/** console.log의 첫 글에 있는 %d, %s 같은 자리를 채우고 나머지를 빈칸으로 잇는다. */
export function formatLog(args: readonly unknown[], options: InspectOptions = {}): string {
  let at = 0, out = '';
  const [first] = args;
  if (typeof first === 'string' && args.length > 1 && first.includes('%')) {
    at = 1;
    out = first.replace(/%[sdifjoOc%]/g, mark => {
      if (mark === '%%') return '%';
      if (at >= args.length) return mark;
      const value = args[at++];
      switch (mark[1]) {
        case 's': return typeof value === 'string' ? value : typeof value === 'bigint' ? `${value}n` : typeof value === 'number' ? primitive(value) : typeof value === 'object' && value !== null && plainText(value) ? inspect(value, { ...options, depth: 0 }) : String(value);
        case 'd': return typeof value === 'bigint' ? `${value}n` : typeof value === 'symbol' ? 'NaN' : primitive(Number(value));
        case 'i': return typeof value === 'bigint' ? `${value}n` : typeof value === 'symbol' ? 'NaN' : primitive(parseInt(String(value), 10));
        case 'f': return typeof value === 'symbol' ? 'NaN' : primitive(parseFloat(String(value)));
        case 'j': try { return JSON.stringify(value) ?? 'undefined'; } catch { return '[Circular]'; }
        case 'c': return '';
        case 'o': return inspect(value, { ...options, depth: 4 });
        default: return inspect(value, options);
      }
    });
  } else if (args.length) { at = 1; out = typeof first === 'string' ? first : inspect(first, options); }
  for (; at < args.length; at++) out += ' ' + (typeof args[at] === 'string' ? args[at] as string : inspect(args[at], options));
  return out;
}
