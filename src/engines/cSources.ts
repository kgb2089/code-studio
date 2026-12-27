import type { Diagnostic } from '../types/ide';

/*
 * 여러 C 파일을 함께 컴파일할 때 어떤 파일을 더할지 정한다.
 * 한 프로젝트에 main이 있는 파일이 여러 개일 수 있어 모두 컴파일하지 않는다.
 * 링커가 찾지 못한 이름을 정의한 파일만 더하므로, 한 파일로 되던 프로그램은 달라지지 않는다.
 */
type Files = Readonly<Record<string, string>>;
interface Place { line: number; column: number }
export interface CUnit {
  /** 다른 파일에서 쓸 수 있는 함수와 변수의 정의 */
  defines: Map<string, Place>;
  /** 함수 안에서 처음 쓴 자리 */
  uses: Map<string, Place>;
  includes: { path: string; place: Place }[];
}

/** 주석, 문자열과 전처리 줄을 같은 길이의 빈칸으로 바꾼다. 줄과 열은 그대로다. */
function blank(code: string) {
  const includes: CUnit['includes'] = [];
  const hide = (text: string) => text.replace(/[^\n]/g, ' ');
  const text = code.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/(?:\\\r?\n|[^\n])*|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?/g, (part, at: number) => {
    // include의 경로만 남겨 두고 읽은 뒤 전처리 줄과 함께 지운다.
    if (part.startsWith('"') && /(?:^|\n)[ \t]*#[ \t]*include[ \t]*$/.test(code.slice(Math.max(0, at - 80), at))) return part;
    return hide(part);
  }).replace(/^[ \t]*#(?:\\\r?\n|[^\n])*/gm, (line, at: number) => {
    const found = /^([ \t]*#[ \t]*include[ \t]*)"([^"\n]+)"/.exec(line);
    if (found) includes.push({ path: found[2], place: placeAt(code, at + found[1].length) });
    return hide(line);
  });
  return { text, includes };
}
function placeAt(code: string, at: number): Place {
  const before = code.slice(0, at), start = before.lastIndexOf('\n') + 1;
  return { line: before.split('\n').length, column: at - start + 1 };
}

const keyword = /^(?:if|for|while|switch|return|sizeof|do|else|case|goto|_Static_assert|_Alignas)$/;
const cache = new Map<string, CUnit>();
export function scanC(code: string): CUnit {
  const known = cache.get(code);
  if (known) return known;
  const { text, includes } = blank(code);
  const unit: CUnit = { defines: new Map(), uses: new Map(), includes };
  let depth = 0, head = '', from = 0;
  // 중괄호 밖의 글만 모은다. 안쪽은 {}로 줄여 구조체 뒤의 이름과 함수의 머리를 구분한다.
  const define = (name: string, start: number) => {
    const at = text.indexOf(name, start), exact = new RegExp(`\\b${name}\\b`, 'g');
    exact.lastIndex = start;
    if (!unit.defines.has(name)) unit.defines.set(name, placeAt(code, exact.exec(text)?.index ?? at));
  };
  const hidden = () => /^\s*(?:typedef|static|extern)\b|\bstatic\b/.test(head);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') {
      if (depth++ === 0) {
        const named = !head.includes('=') && /([A-Za-z_]\w*)\s*\([\s\S]*\)\s*$/.exec(head);
        if (named && !keyword.test(named[1])) {
          // int (*pick(void))(int) 같은 드문 모양은 첫 이름을 쓴다.
          const name = /([A-Za-z_]\w*)\s*\(/.exec(head)?.[1] ?? named[1];
          if (!hidden()) define(name, from);
          head = '\0';
        } else head += '{}';
      }
    } else if (ch === '}') {
      if (depth > 0 && --depth === 0 && head === '\0') { head = ''; from = i + 1; }
    } else if (depth === 0) {
      if (ch === ';') {
        if (!hidden() && !/^\s*(?:struct|union|enum)\s+\w+\s*$/.test(head)) for (const part of head.split(/,(?![^(]*\))/)) {
          const name = part.split('=')[0];
          const pointer = /\(\s*\*+\s*([A-Za-z_]\w*)/.exec(name);
          const plain = name.includes('(') ? undefined : /([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)*$/.exec(name);
          const found = pointer?.[1] ?? plain?.[1];
          if (found) define(found, from);
        }
        head = ''; from = i + 1;
      } else head += ch;
    }
  }
  let level = 0;
  for (const word of text.matchAll(/[{}]|[A-Za-z_]\w*/g)) {
    if (word[0] === '{') level++;
    else if (word[0] === '}') level--;
    else if (level > 0 && !unit.uses.has(word[0])) unit.uses.set(word[0], placeAt(code, word.index));
  }
  if (cache.size > 200) cache.clear();
  cache.set(code, unit);
  return unit;
}
export const hasMain = (code: string) => scanC(code).defines.has('main');

/** 매크로로 만들거나 다른 .c를 포함해 main을 얻는 드문 코드도 main이 있는 것으로 본다. */
export function lacksMain(files: Files, path: string): boolean {
  const stripped = (code: string) => code.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*/g, ' ');
  return [path, ...headersOf(files, path)].every(name => !/\bmain\b/.test(stripped(files[name])));
}

const folder = (path: string) => path.slice(0, path.lastIndexOf('/') + 1);
const base = (path: string) => path.slice(path.lastIndexOf('/') + 1);
function join(from: string, path: string): string | undefined {
  const parts = folder(from).split('/').filter(Boolean);
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') { if (!parts.pop()) return undefined; } else parts.push(part);
  }
  return parts.join('/');
}
const has = (files: Files, path: string | undefined): path is string => path !== undefined && Object.prototype.hasOwnProperty.call(files, path);

/**
 * 컴파일러의 가상 파일 시스템은 경로의 ..를 무시한다. 위 폴더의 파일을 포함하는 줄만 맨 위에서 시작하는 경로로 바꾼다.
 * 가리키는 파일이 프로젝트에 있을 때만 바꾸며 줄의 수는 그대로다.
 */
export function rootIncludes(files: Files): Record<string, string> {
  const result: Record<string, string> = { ...files };
  for (const [path, code] of Object.entries(files)) {
    if (!/\.[ch]$/.test(path) || !code.includes('..')) continue;
    const lines = code.split('\n');
    for (const { path: name, place } of scanC(code).includes) {
      const at = name.split('/').includes('..') ? join(path, name) : undefined;
      if (has(files, at)) lines[place.line - 1] = lines[place.line - 1].replace(`"${name}"`, `"/${at}"`);
    }
    result[path] = lines.join('\n');
  }
  return result;
}
/** 바꾼 경로가 진단에 나오면 프로젝트의 경로로 되돌린다. */
export const projectPaths = (output: string, files: Files) => output.replace(/(^|[\s'"])\/([^\s:'"]+)(?=[:'"])/gm, (all, before: string, path: string) => has(files, path) ? before + path : all);

/** 직접, 또는 다른 헤더를 거쳐 포함하는 프로젝트의 헤더 */
function headersOf(files: Files, path: string, seen = new Set<string>()): Set<string> {
  for (const { path: name } of scanC(files[path]).includes) {
    const at = join(path, name);
    if (has(files, at) && !seen.has(at)) { seen.add(at); headersOf(files, at, seen); }
  }
  return seen;
}
const definers = (files: Files, name: string) => Object.keys(files).filter(path => path.endsWith('.c') && scanC(files[path]).defines.has(name)).sort();

/** 같은 이름을 정의한 파일이 여럿이면 같은 헤더를 쓰는 파일, 그다음에 같은 폴더의 파일로 좁힌다. */
function narrow(files: Files, found: string[], sources: readonly string[]): string[] {
  if (found.length < 2) return found;
  const headers = new Set(sources.flatMap(path => [...headersOf(files, path)]));
  const sharing = found.filter(path => [...headersOf(files, path)].some(header => headers.has(header)));
  if (sharing.length) found = sharing;
  const near = found.length > 1 ? found.filter(path => folder(path) === folder(sources[0])) : [];
  return near.length ? near : found;
}

const info = (file: string, place: Place, message: string): Diagnostic => ({ file, ...place, severity: 'info', message, raw: message });

/** 링커가 찾지 못한 이름마다 더할 파일을 고른다. 정할 수 없으면 까닭을 남긴다. */
export function pickSources(files: Files, sources: readonly string[], names: readonly string[]): { add: string[]; notes: Diagnostic[] } {
  const add = new Set<string>(), notes: Diagnostic[] = [];
  for (const name of names) {
    const all = definers(files, name).filter(path => !sources.includes(path));
    const found = narrow(files, all.filter(path => !hasMain(files[path])), sources);
    if (found.length === 1) add.add(found[0]);
    else if (found.length) for (const path of found) notes.push(info(path, scanC(files[path]).defines.get(name)!, `${name}의 정의가 ${found.length}개 파일에 있어 어느 것을 쓸지 정할 수 없습니다. 하나만 남기거나 이름을 바꾸세요.`));
    else for (const path of narrow(files, all, sources).slice(0, 3)) notes.push(info(path, scanC(files[path]).defines.get(name)!, `${name}의 정의가 있지만 이 파일에도 main이 있어 함께 컴파일하지 않았습니다. main이 없는 .c 파일로 옮기세요.`));
  }
  return { add: [...add], notes };
}

/** main에서 시작해 쓰는 이름을 따라가며 필요한 파일을 모은다. */
function reach(files: Files, start: string): Set<string> {
  const sources = new Set([start]);
  for (const path of sources) {
    const unit = scanC(files[path]);
    const missing = [...unit.uses.keys()].filter(name => !unit.defines.has(name) && ![...sources].some(other => scanC(files[other]).defines.has(name)));
    for (const next of pickSources(files, [...sources], missing).add) sources.add(next);
  }
  return sources;
}
/** main이 없는 파일을 실행하면 그 파일을 쓰는 main을 찾는다. 하나로 정할 수 있을 때만 쓴다. */
export function findMains(files: Files, entry: string): string[] {
  const mains = Object.keys(files).filter(path => path !== entry && path.endsWith('.c') && hasMain(files[path]) && reach(files, path).has(entry)).sort();
  const plain = mains.filter(path => base(path) === 'main.c');
  return plain.length === 1 ? plain : mains;
}

/** 링커의 글에서 이름을 꺼낸다. main을 두 번 정의했을 때의 내부 이름은 뺀다. */
export function linkNames(output: string, kind: 'undefined symbol' | 'duplicate symbol' | 'function signature mismatch'): string[] {
  return [...new Set([...output.matchAll(new RegExp(`(?:^|\\n)(?:wasm-ld|ld\\.lld)[^\\n]*?: (?:error|warning): (?:[^\\n]*?: )?${kind}: (\\S+)`, 'g'))].map(match => match[1]))]
    .filter(name => !/^__(?:original_main|main_void|main_argc_argv)$/.test(name));
}

/** 링커 오류에는 줄이 없으므로 이름을 쓴 곳이나 정의한 곳을 찾아 붙인다. */
export function linkDiagnostics(output: string, files: Files, sources: readonly string[]): Diagnostic[] {
  const result: Diagnostic[] = [];
  const put = (path: string, place: Place | undefined, severity: Diagnostic['severity'], message: string) => {
    if (place) result.push({ file: path, ...place, severity, message, raw: message });
  };
  for (const name of linkNames(output, 'undefined symbol')) {
    const path = sources.find(source => scanC(files[source]).uses.has(name));
    if (path) put(path, scanC(files[path]).uses.get(name), 'error', `undefined symbol: ${name}`);
  }
  // 헤더에 내용까지 적은 함수는 포함한 파일마다 정의가 생긴다.
  const read = [...new Set(sources.flatMap(path => [path, ...headersOf(files, path)]))];
  for (const name of linkNames(output, 'duplicate symbol')) for (const path of read) put(path, scanC(files[path]).defines.get(name), 'error', `duplicate symbol: ${name}`);
  for (const name of linkNames(output, 'function signature mismatch')) for (const path of sources) put(path, scanC(files[path]).defines.get(name), 'warning', `function signature mismatch: ${name}`);
  return result;
}

/** 포함하지 못한 헤더가 프로젝트의 다른 자리에 있으면 적을 경로를 알려 준다. */
export function headerNotes(files: Files, diagnostics: readonly Diagnostic[]): Diagnostic[] {
  return diagnostics.flatMap(({ file, line, column, message }) => {
    const name = /^'([^']+)' file not found/.exec(message)?.[1];
    if (!name || !has(files, file)) return [];
    const found = Object.keys(files).filter(path => base(path) === base(name) && path !== file);
    if (found.length !== 1) return [];
    const from = folder(file).split('/').filter(Boolean), to = found[0].split('/');
    while (from.length && to.length > 1 && from[0] === to[0]) { from.shift(); to.shift(); }
    const written = '../'.repeat(from.length) + to.join('/');
    return [info(file, { line, column }, `${base(name)}는 ${found[0]}에 있습니다. 이 파일에서는 #include "${written}"로 적습니다.`)];
  });
}
