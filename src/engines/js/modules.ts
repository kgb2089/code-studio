import { parse, type Node, type Program } from 'acorn';

/** 오류가 난 자리. 줄과 열은 1부터 센다. */
export class CodeError extends Error {
  constructor(message: string, readonly line: number, readonly column: number) { super(message); this.name = 'SyntaxError'; }
}
export type Any = Node & Record<string, any>;
export interface Parsed { program: Program; /** import·export나 맨 바깥의 await를 쓴다. */ esm: boolean }

const base = { ecmaVersion: 'latest', locations: true, allowHashBang: true } as const;
/** Node.js처럼 import나 export가 있으면 모듈로, 아니면 require를 쓰는 파일로 읽는다. */
export function parseCode(code: string): Parsed {
  const attempt = (esm: boolean) => parse(code, esm ? { ...base, sourceType: 'module' } : { ...base, sourceType: 'script', allowReturnOutsideFunction: true });
  const fail = (error: unknown): never => {
    const { message, loc } = error as Error & { loc?: { line: number; column: number } };
    const text = message.replace(/ \(\d+:\d+\)$/, ''), atEnd = (error as { pos?: number }).pos !== undefined && !code.slice((error as { pos: number }).pos).trim();
    throw new CodeError(text === 'Unexpected token' && atEnd ? 'Unexpected end of input' : text, loc?.line ?? 1, (loc?.column ?? 0) + 1);
  };
  let first: unknown;
  try { return { program: attempt(false), esm: false }; } catch (error) { first = error; }
  // 모듈로만 읽히는 글이면 모듈이다. 둘 다 안 되면 import·export를 쓴 글은 모듈의 오류를, 아니면 처음 오류를 보여 준다.
  try { return { program: attempt(true), esm: true }; } catch (error) { return fail(/^\s*(?:import\s*[\w*{'"]|export\s)/m.test(code) ? error : first); }
}

/** 자식 노드를 차례로 돌려준다. */
export function* children(node: Any): Generator<Any> {
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'start' || key === 'end') continue;
    const value = node[key];
    if (Array.isArray(value)) { for (const each of value) if (each && typeof each.type === 'string') yield each; }
    else if (value && typeof value.type === 'string') yield value;
  }
}
export function walk(node: Any, visit: (node: Any) => void | false): void {
  if (visit(node) === false) return;
  for (const child of children(node)) walk(child, visit);
}
/** 선언이 만드는 이름 */
export function boundNames(pattern: Any | null, out: string[] = []): string[] {
  if (!pattern) return out;
  switch (pattern.type) {
    case 'Identifier': out.push(pattern.name); break;
    case 'ObjectPattern': for (const each of pattern.properties) boundNames(each.type === 'RestElement' ? each.argument : each.value, out); break;
    case 'ArrayPattern': for (const each of pattern.elements) boundNames(each, out); break;
    case 'AssignmentPattern': boundNames(pattern.left, out); break;
    case 'RestElement': boundNames(pattern.argument, out); break;
  }
  return out;
}

export interface Edit { at: number; end: number; text: string }
/** 앞에서부터 바꾼다. 같은 자리에서는 끼워 넣기를 바꾸기보다 먼저 하고, 넣은 차례를 지킨다. pieces에는 그대로 옮긴 부분의 새 위치와 원래 위치를 담는다. */
export function applyEdits(code: string, edits: readonly Edit[], pieces?: [made: number, from: number][]): string {
  const sorted = edits.map((edit, order) => ({ ...edit, order })).sort((a, b) => a.at - b.at || Number(a.end > a.at) - Number(b.end > b.at) || a.order - b.order), parts: string[] = [];
  let from = 0, size = 0;
  const add = (text: string) => { if (text) { parts.push(text); size += text.length; } };
  const copy = (to: number) => { if (to > from) { pieces?.push([size, from]); add(code.slice(from, to)); from = to; } };
  for (const { at, end, text } of sorted) { copy(at); add(text); from = Math.max(from, end); }
  copy(code.length);
  return parts.join('');
}
/** 바꾼 코드의 줄과 열을 원래 코드의 열로 되돌린다. 끼워 넣은 글이면 그 바로 뒤의 자리다. */
export function columnFinder(code: string, made: string, pieces: readonly [made: number, from: number][]) {
  const starts = (text: string) => { const found = [0]; for (let at = text.indexOf('\n'); at >= 0; at = text.indexOf('\n', at + 1)) found.push(at + 1); return found; };
  let before: number[] | undefined, after: number[] | undefined;
  return (line: number, column: number) => {
    before ??= starts(code); after ??= starts(made);
    const at = (after[line - 1] ?? 0) + column - 1; let low = 0, high = pieces.length - 1;
    while (low < high) { const middle = (low + high + 1) >> 1; if (pieces[middle][0] <= at) low = middle; else high = middle - 1; }
    const piece = pieces[low], next = pieces[low + 1]; if (!piece) return column;
    const place = piece[1] + Math.max(0, at - piece[0]), limit = (before[line] ?? code.length + 1) - 1;
    return Math.max(1, Math.min(limit, next ? Math.min(place, next[1]) : place) - (before[line - 1] ?? 0) + 1);
  };
}
const nameOf = (node: Any): string => node.type === 'Literal' ? String(node.value) : node.name;
const keep = (code: string, node: Any) => '\n'.repeat(code.slice(node.start, node.end).split('\n').length - 1);

/**
 * import와 export를 __import와 __exports로 바꾼다. 줄 수를 바꾸지 않아 오류 위치가 그대로 맞는다.
 * 순환 참조에서 나중에 정해지는 값은 지원하지 않는다.
 */
export function moduleEdits(code: string, program: Program): Edit[] {
  const edits: Edit[] = [], head: string[] = [], getters: string[] = [];
  let count = 0;
  const share = (name: string, local: string) => getters.push(`${JSON.stringify(name)}:()=>${local}`);
  for (const node of program.body as Any[]) {
    const drop = (text = '') => edits.push({ at: node.start, end: node.end, text: text + keep(code, node) });
    if (node.type === 'ImportDeclaration') {
      const from = `__m${count++}`;
      head.push(`const ${from}=await __import(${JSON.stringify(node.source.value)});`);
      for (const each of node.specifiers as Any[]) {
        const local = each.local.name;
        if (each.type === 'ImportNamespaceSpecifier') head.push(`const ${local}=${from};`);
        else head.push(`const ${local}=__pick(${from},${JSON.stringify(each.type === 'ImportDefaultSpecifier' ? 'default' : nameOf(each.imported))},${JSON.stringify(node.source.value)});`);
      }
      drop();
    } else if (node.type === 'ExportAllDeclaration') {
      const from = `__m${count++}`;
      head.push(`const ${from}=await __import(${JSON.stringify(node.source.value)});`, node.exported ? `__share({${JSON.stringify(nameOf(node.exported))}:()=>${from}});` : `__shareAll(${from});`);
      drop();
    } else if (node.type === 'ExportNamedDeclaration') {
      if (node.declaration) {
        edits.push({ at: node.start, end: node.declaration.start, text: '\n'.repeat(code.slice(node.start, node.declaration.start).split('\n').length - 1) });
        const names = node.declaration.type === 'VariableDeclaration' ? node.declaration.declarations.flatMap((each: Any) => boundNames(each.id)) : [node.declaration.id.name];
        for (const name of names) share(name, name);
      } else {
        let from = '';
        if (node.source) { from = `__m${count++}`; head.push(`const ${from}=await __import(${JSON.stringify(node.source.value)});`); }
        for (const each of node.specifiers as Any[]) share(nameOf(each.exported), from ? `${from}[${JSON.stringify(nameOf(each.local))}]` : nameOf(each.local));
        drop();
      }
    } else if (node.type === 'ExportDefaultDeclaration') {
      const { declaration } = node, named = declaration.id?.name as string | undefined;
      // 괄호로 감싼 값이면 괄호까지 남긴다.
      const word = /^export(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*default/.exec(code.slice(node.start, declaration.start))![0];
      edits.push({ at: node.start, end: node.start + word.length, text: '\n'.repeat(word.split('\n').length - 1) + (named ? '' : 'const __default=' + (/^(?:Function|Class)/.test(declaration.type) ? '(' : '')) });
      if (!named && /^(?:Function|Class)/.test(declaration.type)) edits.push({ at: declaration.end, end: declaration.end, text: ');' });
      share('default', named ?? '__default');
    }
  }
  if (getters.length) head.unshift(`__share({${getters.join(',')}});`);
  if (head.length) edits.unshift({ at: 0, end: 0, text: head.join('') });
  return [...edits, ...importEdits(program)];
}
/** import()가 앱의 다른 파일이나 인터넷 주소를 불러오지 않고 프로젝트 안에서 찾게 한다. */
export function importEdits(program: Program): Edit[] {
  const edits: Edit[] = [];
  walk(program as Any, node => {
    if (node.type === 'ImportExpression') edits.push({ at: node.start, end: node.start + 6, text: '__import' });
    if (node.type === 'MetaProperty' && node.meta.name === 'import') edits.push({ at: node.start, end: node.end, text: '__meta' });
  });
  return edits;
}
