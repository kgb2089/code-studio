import { boundNames, children, walk, type Any, type Edit, type Parsed } from './modules';

/** 문장을 실행하기 직전에 지나는 곳 */
export interface Point {
  line: number;
  /** 안쪽 블록에서 만든 변수. 함수 바로 아래의 변수는 함수에 한 번만 적어 둔다. */
  vars: string[];
  /** 반복문의 머리. 다음 바퀴로 넘어갈 때 앞 바퀴의 변수를 이어서 보여 준다. */
  loop?: number;
  /** 반복문에 처음 들어가는 곳. 지난번에 돌던 값은 버린다. */
  fresh?: boolean;
  /** 함수를 변수에 담는 줄. 중단점은 만들 때가 아니라 부를 때 멈춘다. */
  definition?: boolean;
  /** 반복할 값의 원래 코드 */
  text?: string;
}
export interface FunctionPlan {
  name: string; line: number; params: string[];
  /** 들어올 때 읽을 수 있는 이름. this와 매개변수, 바깥 함수의 변수 순서다. */
  base: string[];
  /** 함수 본문 바로 아래에서 만든 변수 */
  inner: string[];
  constructs: boolean; definition: boolean;
}
export interface TracePlan {
  edits: Edit[]; points: Point[]; functions: FunctionPlan[]; loops: string[][]; privates: string[][];
  /** 파일 맨 바깥의 변수 */
  globals: string[];
  breakable: Set<number>;
}

interface Scope { names: string[]; parent?: Scope; owner: Owner }
interface Owner { root: boolean; /** 같은 줄에서 바로 앞에 지난 곳. 한 줄에 여러 문장이 있어도 한 번만 멈춘다. */ last: number; plain: boolean }

const isFunction = (node?: Any | null) => !!node && /^(?:FunctionExpression|ArrowFunctionExpression)$/.test(node.type);
const lineOf = (node: Any): number => node.loc!.start.line;
const same = (names: string[]) => [...new Set(names)];

/** 주석을 건너뛰어 다음 글자나 낱말을 찾는다. */
function skipTo(code: string, from: number, what: RegExp): number {
  const pattern = new RegExp(`\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|(${what.source})`, 'g');
  pattern.lastIndex = from;
  for (let match; (match = pattern.exec(code));) if (match[1] !== undefined) return match.index;
  return from;
}

/** 블록 안에서 let과 const로 만든 이름. 함수와 클래스는 값으로 보여 주지 않는다. */
const lexical = (body: readonly Any[]) => body.flatMap(node => {
  const each = node.type === 'ExportNamedDeclaration' && node.declaration ? node.declaration as Any : node;
  return each.type === 'VariableDeclaration' && each.kind !== 'var' ? each.declarations.flatMap((one: Any) => boundNames(one.id)) : [];
});
/** var는 어느 블록에 적어도 함수 전체에서 보인다. */
function hoisted(body: Any): string[] {
  const names: string[] = [];
  walk(body, node => {
    if (node !== body && (/^(?:Function|Arrow)/.test(node.type) || /^Class/.test(node.type))) return false;
    if (node.type === 'VariableDeclaration' && node.kind === 'var') for (const each of node.declarations) boundNames(each.id, names);
  });
  return names;
}

/**
 * 문장마다 멈출 곳과 변수를 읽는 함수를 끼워 넣을 자리를 정한다. 줄 수를 바꾸지 않아 줄 번호가 원래 코드와 같다.
 * 끼워 넣는 이름은 모두 __cs_로 시작한다. extra는 중단점의 조건에 나온 이름이다.
 */
export function planTrace(code: string, { program }: Parsed, extra: readonly string[] = []): TracePlan {
  const edits: Edit[] = [], points: Point[] = [], functions: FunctionPlan[] = [], loops: string[][] = [], privates: string[][] = [], breakable = new Set<number>();
  const put = (at: number, text: string) => { if (text) edits.push({ at, end: at, text }); };
  const reader = (names: readonly string[], lead = ',') => !names.length ? '' : `${lead}__cs_n=>{switch(__cs_n){${names.map((name, i) => `case ${i}:return ${name}`).join(';')}}}`;
  /** 함수 안쪽 블록의 이름. 함수 바로 아래까지만 거슬러 올라간다. */
  const inBlocks = (scope: Scope) => { const names: string[] = []; for (let at = scope; at.parent?.owner === at.owner; at = at.parent) names.unshift(...at.names); return same(names); };

  const loopIds = new Map<Any, number>();
  /** 반복문의 머리에서 만든 이름과 그 번호 */
  const headNames = (node: Any): string[] => { const head = node.type === 'ForStatement' ? node.init : node.left; return head?.type === 'VariableDeclaration' && head.kind !== 'var' ? lexical([head]) : []; };
  const loopOf = (node: Any) => { let id = loopIds.get(node); if (id === undefined) loopIds.set(node, id = loops.push(headNames(node)) - 1); return id; };

  const mark = (scope: Scope, line: number, more: Partial<Point> = {}) => {
    const vars = inBlocks(scope), id = points.push({ line, vars, ...more }) - 1;
    breakable.add(line);
    return `__cs_l(__cs_f,${id}${reader(vars)})`;
  };
  /** 문장 앞에 끼워 넣을 글. 같은 줄에서 이미 지났으면 비어 있다. */
  const before = (node: Any, scope: Scope, line = lineOf(node)) => {
    if (scope.owner.last === line) return '';
    scope.owner.last = line;
    const only = node.type === 'VariableDeclaration' && node.declarations.length === 1 ? node.declarations[0].init as Any | null : null;
    return mark(scope, line, isFunction(only) ? { definition: true } : /^For/.test(node.type) ? { loop: loopOf(node), fresh: true } : {}) + ';';
  };

  function list(body: readonly Any[], scope: Scope) { for (const node of body) statement(node, scope); }
  function block(node: Any, scope: Scope, lead = '') {
    put(node.start + 1, lead);
    list(node.body, { names: lexical(node.body), parent: scope, owner: scope.owner });
  }
  /** if나 반복문에 딸린 문장. 중괄호가 없으면 감싼다. */
  function branch(node: Any, scope: Scope, lead = '') {
    if (node.type === 'BlockStatement') return block(node, scope, lead);
    if (node.type === 'FunctionDeclaration') return statement(node, scope);
    const hook = /^(?:Empty|Try|While|DoWhile|Block)Statement$/.test(node.type) ? '' : before(node, scope);
    if (lead || hook) put(node.start, '{' + lead + hook);
    inside(node, scope);
    if (lead || hook) put(node.end, '}');
  }

  function statement(node: Any, scope: Scope): void {
    const { owner } = scope, line = lineOf(node);
    switch (node.type) {
      case 'ImportDeclaration': case 'ExportAllDeclaration': case 'EmptyStatement': return;
      case 'FunctionDeclaration': enter(node, node.id?.name ?? 'default', scope, line, true); owner.last = NaN; return;
      case 'ExportNamedDeclaration': if (!node.declaration) return; if (node.declaration.type !== 'FunctionDeclaration') put(node.start, before(node.declaration, scope, line)); inside(node.declaration, scope); break;
      case 'ExportDefaultDeclaration':
        if (/^Function/.test(node.declaration.type)) { enter(node.declaration, node.declaration.id?.name ?? 'default', scope, line, true); break; }
        if (!/^Class/.test(node.declaration.type)) { put(node.declaration.start, `(${mark(scope, line)},`); expression(node.declaration, scope, 'default'); put(node.declaration.end, ')'); } else expression(node.declaration, scope);
        break;
      case 'BlockStatement': case 'TryStatement': case 'DoWhileStatement': case 'WhileStatement': inside(node, scope); break;
      case 'LabeledStatement': {
        let body = node.body as Any; while (body.type === 'LabeledStatement') body = body.body;
        if (!/^(?:Block|Try|DoWhile|While)Statement$/.test(body.type) && body.type !== 'FunctionDeclaration') put(node.start, before(body, scope, line));
        inside(body, scope); break;
      }
      default: put(node.start, before(node, scope)); inside(node, scope);
    }
    owner.last = /^(?:Block|Try|DoWhile)Statement$/.test(node.type) ? NaN : line;
  }

  /** 문장 앞의 표시는 이미 넣었다. 안쪽만 살핀다. */
  function inside(node: Any, scope: Scope): void {
    const { owner } = scope, line = lineOf(node), back = () => { owner.last = line; };
    switch (node.type) {
      case 'FunctionDeclaration': return enter(node, node.id.name, scope, line, true);
      case 'BlockStatement': return block(node, scope);
      case 'LabeledStatement': return inside(node.body, scope);
      case 'IfStatement': expression(node.test, scope); back(); branch(node.consequent, scope); back(); if (node.alternate) { branch(node.alternate, scope); back(); } return;
      case 'WhileStatement': put(node.test.start, mark(scope, line) + ','); back(); expression(node.test, scope); branch(node.body, scope); return;
      case 'DoWhileStatement': branch(node.body, scope); put(node.test.start, mark(scope, lineOf(node.test)) + ','); expression(node.test, scope); return;
      case 'ForStatement': {
        const names = headNames(node), own: Scope = { names, parent: scope, owner };
        if (node.init) expression(node.init, own);
        if (node.test) expression(node.test, own);
        const next = mark(own, line);
        if (node.update) { put(node.update.start, next + ','); expression(node.update, own); }
        else {
          const first = skipTo(code, node.init ? node.init.end : code.indexOf('(', node.start) + 1, /;/) + 1;
          put(skipTo(code, node.test ? node.test.end : first, /;/) + 1, next);
        }
        back(); branch(node.body, own, names.length ? `__cs_b(__cs_f,${loopOf(node)}${reader(names)});` : ''); return;
      }
      case 'ForInStatement': case 'ForOfStatement': {
        const made = node.left.type === 'VariableDeclaration', names = headNames(node), own: Scope = { names, parent: scope, owner };
        if (!made) expression(node.left, scope);
        const loop = loopOf(node), text = code.slice(node.right.start, node.right.end);
        const vars = inBlocks(scope), id = points.push({ line, vars, loop, text: text.length > 40 || text.includes('\n') ? '' : text }) - 1;
        const word = skipTo(code, node.left.end, node.type === 'ForInStatement' ? /\bin\b/ : /\bof\b/) + 2, close = skipBack(node.body.start);
        const kind = node.type === 'ForInStatement' ? 'in' : node.await ? 'wait' : 'of';
        if (kind === 'in') edits.push({ at: word - 2, end: word, text: 'of' });
        put(word, ` __cs_w(__cs_f,${id},'${kind}',(`);
        expression(node.right, scope);
        put(close, `)${reader(vars)})`);
        back(); branch(node.body, own, names.length ? `__cs_b(__cs_f,${loop}${reader(names)});` : kind === 'wait' ? '__cs_b(__cs_f);' : ''); return;
      }
      case 'SwitchStatement': {
        expression(node.discriminant, scope);
        const own: Scope = { names: lexical(node.cases.flatMap((each: Any) => each.consequent)), parent: scope, owner };
        for (const each of node.cases as Any[]) { if (each.test) expression(each.test, own); back(); list(each.consequent, own); }
        return;
      }
      case 'TryStatement': {
        owner.last = NaN; block(node.block, scope);
        const handler = node.handler as Any | null;
        if (handler) {
          owner.last = NaN;
          const { param, body } = handler, simple = param?.type === 'Identifier';
          if (!param) put(handler.start + 5, '(__cs_e)');
          else if (!simple) edits.push({ at: param.start, end: param.end, text: '__cs_e' });
          const text = param && !simple ? code.slice(param.start, param.end) : '';
          block(body, { names: boundNames(param), parent: scope, owner }, `__cs_c(__cs_f,${simple ? param.name : '__cs_e'});${text ? `let ${text}=__cs_e;` : ''}`);
        }
        owner.last = NaN; if (node.finalizer) block(node.finalizer, scope);
        return;
      }
      case 'ReturnStatement': {
        if (owner.root) { if (node.argument) expression(node.argument, scope); return; }
        const end = code[node.end - 1] === ';' ? node.end - 1 : node.end, call = owner.plain ? '__cs_q' : '__cs_r';
        put(node.start + 6, node.argument ? ` ${call}(__cs_f,(` : ` ${call}(__cs_f)`);
        if (node.argument) { expression(node.argument, scope); put(end, '))'); }
        return;
      }
      case 'ThrowStatement': put(node.start + 5, ' __cs_t(__cs_f,('); expression(node.argument, scope); put(code[node.end - 1] === ';' ? node.end - 1 : node.end, '))'); return;
      default: return expression(node, scope);
    }
  }
  /** 반복문의 머리를 닫는 괄호 */
  function skipBack(to: number): number {
    // 괄호와 본문 사이에는 빈칸과 주석만 있다.
    for (let at = code.lastIndexOf(')', to - 1); ; at = code.lastIndexOf(')', at - 1)) if (/^\)(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*$/.test(code.slice(at, to))) return at;
  }

  const keyName = (node: Any): string => node.computed ? '계산한 이름' : node.key.type === 'PrivateIdentifier' ? '#' + node.key.name : String(node.key.name ?? node.key.value);
  function expression(node: Any, scope: Scope, name = ''): void {
    switch (node.type) {
      case 'FunctionExpression': case 'ArrowFunctionExpression': return enter(node, node.id?.name || name || '익명 함수', scope, lineOf(node), false);
      case 'VariableDeclarator': if (node.id.type !== 'Identifier') expression(node.id, scope); if (node.init) { const own = node.init as Any; if (isFunction(own)) enter(own, own.id?.name || node.id.name || '익명 함수', scope, lineOf(own), true); else expression(own, scope, node.id.name); } return;
      case 'AssignmentExpression': expression(node.left, scope); return expression(node.right, scope, node.left.type === 'Identifier' ? node.left.name : node.left.type === 'MemberExpression' && !node.left.computed ? node.left.property.name : '');
      case 'Property': if (node.computed) expression(node.key, scope); return node.method || node.kind !== 'init' ? enter(node.value, (node.kind === 'init' ? '' : node.kind + ' ') + keyName(node), scope, lineOf(node), true) : expression(node.value, scope, keyName(node));
      case 'ClassDeclaration': case 'ClassExpression': {
        const title = node.id?.name || name || '익명 클래스';
        if (node.superClass) expression(node.superClass, scope);
        const hidden = (node.body.body as Any[]).filter(each => each.type === 'PropertyDefinition' && !each.static && each.key.type === 'PrivateIdentifier').map(each => '#' + each.key.name as string);
        if (hidden.length) put(node.body.start + 1, `static{__cs_p(this,${privates.push(hidden) - 1},(o,n)=>{switch(n){${hidden.map((each, i) => `case ${i}:return ${each} in o?[o.${each}]:0`).join(';')}}})}`);
        for (const each of node.body.body as Any[]) {
          if (each.computed) expression(each.key, scope);
          if (each.type === 'MethodDefinition') enter(each.value, each.kind === 'constructor' ? 'new ' + title : (each.kind === 'method' ? '' : each.kind + ' ') + keyName(each), scope, lineOf(each), true, each.kind === 'constructor', true);
          else if (each.type === 'StaticBlock') { const { last } = scope.owner; scope.owner.last = NaN; list(each.body, { names: [...lexical(each.body), ...hoisted(each)], parent: scope, owner: scope.owner }); scope.owner.last = last; }
          else if (each.value) expression(each.value, scope, keyName(each));
        }
        return;
      }
      case 'AwaitExpression': put(node.start, '__cs_u(__cs_f,'); put(node.start + 5, ' __cs_y(__cs_f,('); expression(node.argument, scope); return put(node.end, ')))');
      case 'YieldExpression': {
        put(node.start, '__cs_u(__cs_f,');
        if (!node.argument) return put(node.end, ' __cs_y(__cs_f))');
        put(node.delegate ? skipTo(code, node.start + 5, /\*/) + 1 : node.start + 5, ' __cs_y(__cs_f,('); expression(node.argument, scope);
        return put(node.end, ')))');
      }
      default: for (const child of children(node)) expression(child, scope);
    }
  }

  function enter(node: Any, name: string, scope: Scope, line: number, definition: boolean, constructs = false, method = false) {
    const params = same((node.params as Any[]).flatMap(each => boundNames(each))), arrow = node.type === 'ArrowFunctionExpression', simple = node.body.type !== 'BlockStatement';
    const body: Any[] = simple ? [] : node.body.body, vars = simple ? [] : hoisted(node.body), inner = same([...vars, ...lexical(body)]).filter(each => !params.includes(each));
    const words = new Set(extra); let self = method;
    walk(node, each => { if (each.type === 'Identifier') words.add(each.name); });
    if (!arrow && !self) walk(node.body, each => { if (/^Function/.test(each.type)) return false; if (each.type === 'ThisExpression') self = true; });
    // 바깥 함수의 변수 가운데 이 함수에서 쓰는 것. 파일 맨 바깥의 변수는 전역으로 따로 보여 준다.
    const outer: string[] = [];
    for (let at: Scope | undefined = scope; at?.parent; at = at.parent) outer.push(...at.names);
    const base = [...(self && !arrow ? ['this'] : []), ...params, ...same(outer).filter(each => words.has(each) && !params.includes(each) && !inner.includes(each))];
    // 함수 본문을 try로 감싸면 var나 다른 함수와 이름이 같은 함수를 만들 수 없다.
    const made = body.filter(each => each.type === 'FunctionDeclaration').map(each => each.id.name as string), declared = [...vars, ...made];
    const plain = made.some(each => declared.filter(one => one === each).length > 1);
    const owner: Owner = { root: false, last: NaN, plain }, first: Scope = { names: params, parent: scope, owner }, own: Scope = { names: inner, parent: { ...first, owner: { ...owner } }, owner };
    const id = functions.push({ name, line, params, base, inner, constructs, definition }) - 1;
    if (definition) breakable.add(line);
    for (const each of node.params as Any[]) expression(each, first);
    const head = `const __cs_f=__cs_i(${id}${reader(base)});${plain ? '' : 'try{'}`, more = inner.length ? `__cs_v(__cs_f${reader(inner)});` : '';
    const tail = plain ? ';__cs_q(__cs_f);' : '}catch(__cs_e){throw __cs_x(__cs_f,__cs_e)}finally{__cs_o(__cs_f)}';
    if (simple) {
      const at = skipTo(code, node.params.length ? node.params[node.params.length - 1].end : node.start, /=>/) + 2, where = lineOf(node.body);
      const hook = where === scope.owner.last || where === line ? '' : mark(own, where) + ',';
      owner.last = where;
      put(at, `{${head}return __cs_r(__cs_f,(${hook}`); expression(node.body, own); put(node.end, `))${tail}}`);
      return;
    }
    let at = node.body.start + 1, lead = '';
    for (const each of body) if (each.directive !== undefined) { at = each.end; lead = ';'; }
    put(at, lead + head + more);
    list(body.filter(each => each.directive === undefined), own);
    put(node.body.end - 1, tail);
  }

  // --- 파일 전체
  const body = program.body as Any[], root: Owner = { root: true, last: NaN, plain: false }, hidden = new Set<string>();
  const relative = (source: unknown) => /^\.{0,2}\//.test(String(source));
  const imported = body.flatMap(node => node.type !== 'ImportDeclaration' ? [] : node.specifiers.filter((each: Any) => each.type !== 'ImportNamespaceSpecifier' && (relative(node.source.value) || each.type !== 'ImportDefaultSpecifier')).map((each: Any) => each.local.name as string));
  // const fs = require('fs')처럼 가져온 모듈은 변수로 보여 주지 않는다.
  for (const node of body) if (node.type === 'VariableDeclaration') for (const each of node.declarations) {
    if (each.id.type === 'Identifier' && each.init?.type === 'CallExpression' && each.init.callee.name === 'require' && !relative(each.init.arguments[0]?.value)) hidden.add(each.id.name);
  }
  const globals = same([...imported, ...hoisted(program as Any), ...lexical(body)]).filter(name => !hidden.has(name)), top: Scope = { names: globals, owner: root };
  const words = body.filter(node => node.directive !== undefined && node.type === 'ExpressionStatement');
  put(words.length ? words[words.length - 1].end : 0, `${words.length ? ';' : ''}__cs_m(${reader(globals, '')});`);
  list(body.filter(node => !words.includes(node)), top);
  const last = body[body.length - 1];
  if (last && !/^(?:Return|Throw)Statement$/.test(last.type)) put(last.end, ';__cs_z();');
  return { edits, points, functions, loops, privates, globals, breakable };
}
