import type { Language } from '../types/ide';

/** 중단점 한 개. 조건이 없으면 지날 때마다 멈춘다. */
export interface BreakStop {
  line: number;
  condition?: string;
}

/** 해석한 식. 추적기에는 코드로 바꿔 보내고, 이미 받은 기록에서는 그대로 계산한다. */
export type ConditionNode =
  | { type: 'number'; text: string }
  | { type: 'text'; text: string; code: string }
  | { type: 'constant'; value: boolean | null; code: string }
  | { type: 'name'; name: string }
  | { type: 'group' | 'length' | 'not' | 'pointee'; of: ConditionNode }
  | { type: 'sign'; op: string; of: ConditionNode }
  | { type: 'logic'; op: 'and' | 'or'; parts: ConditionNode[] }
  | { type: 'compare' | 'math'; op: string; left: ConditionNode; right: ConditionNode }
  | { type: 'index'; of: ConditionNode; at: ConditionNode }
  | { type: 'field'; op: string; of: ConditionNode; name: string };

export type ParsedCondition =
  | { ok: true; /** 추적기가 그대로 계산할 식 */ code: string; /** 식에 나온 변수 */ names: string[]; node: ConditionNode }
  | { ok: false; message: string };

export const conditionLimit = 160;

interface Token { kind: 'name' | 'number' | 'text' | 'op' | 'end'; text: string; quote?: string }
class ConditionError extends Error {}
const fail = (message: string): never => { throw new ConditionError(message); };

const pythonWords = /^(?:lambda|yield|await|async|def|class|return|if|else|elif|for|while|import|from|as|with|try|except|raise|del|global|nonlocal|pass|break|continue|assert)$/;
const jsWords = /^(?:var|let|const|function|return|if|else|for|while|do|switch|case|break|continue|new|delete|typeof|instanceof|void|yield|await|async|class|extends|super|import|export|throw|try|catch|finally|with|of)$/;
const cWords = /^(?:sizeof|return|if|else|for|while|do|switch|case|goto|break|continue|int|char|long|short|float|double|void|struct|union|enum|const|static|unsigned|signed|typedef|register|volatile|auto|extern|inline)$/;

function tokenize(source: string, js: boolean): Token[] {
  // iPad의 스마트 문장 부호를 코드에서 쓰는 기호로 되돌린다.
  const text = source.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '!=');
  const tokens: Token[] = [];
  const pattern = js
    ? /\s+|(#?[\p{L}_$][\p{L}\p{N}_$]*)|(0[xX][\da-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(=>|->|\?\.|\?\?|\/\/|\*\*|<<|>>>|>>|<=|>=|===|!==|==|!=|&&|\|\||\+\+|--|[-+*/%&|^]=|[-+*/%<>=!&|^~()[\].,:?;{}])|(.)/gsuy
    : /\s+|([\p{L}_][\p{L}\p{N}_]*)|(0[xX][\da-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(->|\/\/|\*\*|<<|>>|<=|>=|==|!=|&&|\|\||\+\+|--|[-+*/%&|^]=|:=|[-+*/%<>=!&|^~()[\].,:?;{}])|(.)/gsuy;
  let at = 0;
  for (const match of text.matchAll(pattern)) {
    at = match.index! + match[0].length;
    const [, name, number, literal, op, other] = match;
    if (name) tokens.push({ kind: 'name', text: name });
    else if (number) {
      if (/^0\d/.test(number)) fail(`숫자 ${number}의 앞자리 0을 빼 주세요.`);
      tokens.push({ kind: 'number', text: number });
    } else if (literal) {
      const body = literal.slice(1, -1).replace(/\\(.)/gsu, (_, ch: string) =>
        ({ n: '\n', t: '\t', r: '\r', 0: '\0', '\\': '\\', "'": "'", '"': '"' })[ch] ?? fail(`\\${ch}는 조건에 쓸 수 없습니다.`));
      tokens.push({ kind: 'text', text: body, quote: literal[0] });
    } else if (op) tokens.push({ kind: 'op', text: op });
    else if (other) fail(/['"]/.test(other) ? '따옴표를 닫아 주세요.' : `${other} 기호는 조건에 쓸 수 없습니다.`);
  }
  if (at < text.length) fail('조건을 읽을 수 없습니다.');
  tokens.push({ kind: 'end', text: '' });
  return tokens;
}

/** 해석한 식을 추적기가 계산할 코드로 바꾼다. */
function toCode(node: ConditionNode, c: boolean): string {
  const code = (child: ConditionNode) => toCode(child, c);
  switch (node.type) {
    case 'number': return node.text;
    case 'text': case 'constant': return node.code;
    case 'name': return node.name;
    case 'group': return `(${code(node.of)})`;
    case 'length': return `__cs_len(${code(node.of)})`;
    case 'not': return c ? `(!${code(node.of)})` : `(not ${code(node.of)})`;
    case 'pointee': return `(*${code(node.of)})`;
    case 'sign': return `(${node.op}${code(node.of)})`;
    case 'logic': return `(${node.parts.map(code).join(c ? (node.op === 'and' ? ' && ' : ' || ') : ` ${node.op} `)})`;
    case 'compare': {
      const left = code(node.left), right = code(node.right);
      return node.op === 'in' ? `__cs_in(${left}, ${right})` : node.op === 'not in' ? `(not __cs_in(${left}, ${right}))` : `(${left} ${node.op} ${right})`;
    }
    case 'math': {
      const left = code(node.left), right = code(node.right);
      return c && /^[/%]/.test(node.op) ? `((${right}) != 0 ? ${left} ${node.op} ${right} : (__cs_bad = 1, 0))` : `(${left} ${node.op} ${right})`;
    }
    case 'index': return `${code(node.of)}[${code(node.at)}]`;
    case 'field': return `${code(node.of)}${node.op}${node.name}`;
  }
}

/**
 * 조건을 해석해 두 언어에서 같은 뜻으로 계산할 식을 만든다. 값을 읽기만 하는 식만 받아
 * 조건 때문에 프로그램의 결과가 달라지지 않게 한다.
 */
export function parseCondition(source: string, language: Language): ParsedCondition {
  const c = language === 'c', js = language === 'javascript';
  const names = new Set<string>();
  let tokens: Token[];
  let at = 0;
  /** 0으로 나누는지 확인하려고 나누는 수를 두 번 쓴다. 겹치면 식이 급히 길어진다. */
  let divisions = 0;
  const peek = () => tokens[at];
  const is = (...texts: string[]) => (peek().kind === 'op' || peek().kind === 'name') && texts.includes(peek().text);
  const take = (...texts: string[]) => is(...texts) ? tokens[at++].text : undefined;
  const refuse = () => {
    if (is('=', ':=')) fail(`같은지 비교하려면 ${js ? '===' : '=='}를 쓰세요.`);
    if (is('=>', '?', '??', '?.')) fail(`${peek().text} 기호는 조건에 쓸 수 없습니다.`);
    if (is('++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=')) fail('조건에서는 변수의 값을 바꿀 수 없습니다.');
  };
  const need = (text: string, message: string) => { if (take(text)) return; refuse(); fail(message); };

  const logic = (op: 'and' | 'or', symbol: string, next: () => ConditionNode) => (): ConditionNode => {
    let left = next();
    while (take(op, symbol)) left = { type: 'logic', op, parts: [left, next()] };
    return left;
  };
  const and = logic('and', '&&', not);
  const or = logic('or', '||', and);
  function not(): ConditionNode {
    return take('not') ? { type: 'not', of: not() } : comparison();
  }
  function comparison(): ConditionNode {
    let start = at;
    let left = bits();
    const mixed = () => {
      // C17은 비교를 &보다 먼저 계산한다. 어느 쪽인지 헷갈리지 않게 괄호를 요구한다.
      let depth = 0;
      for (let i = start; i < at; i++) {
        if ('(['.includes(tokens[i].text) && tokens[i].kind === 'op') depth++;
        else if (')]'.includes(tokens[i].text) && tokens[i].kind === 'op') depth--;
        else if (!depth && tokens[i].kind === 'op' && ['&', '|', '^'].includes(tokens[i].text)) {
          fail(`${tokens[i].text} 계산과 비교를 함께 쓰려면 (a ${tokens[i].text} b) == 0처럼 괄호로 묶어 주세요.`);
        }
      }
    };
    const links: ConditionNode[] = [];
    while (true) {
      let op = take('===', '!==', '==', '!=', '<', '<=', '>', '>=');
      if (!op && is('in', 'is', 'not')) {
        const word = tokens[at++].text;
        if (c || (js && word !== 'in')) fail(`${word}은(는) Python 조건에서만 쓸 수 있습니다.`);
        if (word === 'not') { need('in', 'not 뒤에는 in을 쓰세요. 예: x not in seen'); op = 'not in'; }
        else op = word === 'is' && take('not') ? 'is not' : word;
      }
      if (!op) break;
      if (!links.length) mixed();
      start = at;
      const right = bits();
      mixed();
      links.push({ type: 'compare', op, left, right });
      left = right;
    }
    // 0 < i < 5는 두 비교를 모두 만족한다는 뜻이다. C17에서도 같게 계산한다.
    return !links.length ? left : links.length === 1 ? links[0] : { type: 'logic', op: 'and', parts: links };
  }
  const chain = (next: () => ConditionNode, ...ops: string[]) => (): ConditionNode => {
    let left = next();
    let op;
    while ((op = take(...ops))) {
      if (op === '//' && language !== 'python') fail(`${js ? 'JavaScript' : 'C17'}에서는 // 대신 /를 쓰세요.`);
      if (/^[/%]/.test(op) && ++divisions > 6) fail('나눗셈이 너무 많습니다. 조건을 나눠 주세요.');
      left = { type: 'math', op, left, right: next() };
    }
    return left;
  };
  const product = chain(unary, '*', '/', '//', '%');
  const sum = chain(product, '+', '-');
  const shift = chain(sum, '<<', '>>');
  const bitAnd = chain(shift, '&');
  const xor = chain(bitAnd, '^');
  const bits = chain(xor, '|');

  function unary(): ConditionNode {
    const op = take('-', '+', '~', '!');
    if (op === '!') return { type: 'not', of: unary() };
    if (op) return { type: 'sign', op, of: unary() };
    if (is('*')) {
      if (!c) fail('계산할 값이 빠졌습니다.');
      at++;
      return { type: 'pointee', of: unary() };
    }
    return postfix();
  }
  function postfix(): ConditionNode {
    let value = primary();
    while (true) {
      if (take('[')) {
        if (is(']')) fail('대괄호 안에 칸 번호를 적어 주세요.');
        const index = or();
        if (is(':', ',')) fail('대괄호 안에는 칸 하나만 적을 수 있습니다.');
        need(']', '대괄호 ]를 닫아 주세요.');
        value = { type: 'index', of: value, at: index };
      } else if (is('.', '->')) {
        const op = tokens[at++].text;
        if (op === '->' && !c) fail(`${js ? 'JavaScript' : 'Python'}에서는 -> 대신 .을 쓰세요.`);
        const field = tokens[at++];
        if (field.kind !== 'name') fail(`${op} 뒤에 속성 이름을 적어 주세요.`);
        if (field.text.startsWith('__')) fail('__로 시작하는 속성은 쓸 수 없습니다.');
        value = { type: 'field', op, of: value, name: field.text };
      } else if (is('(')) fail('조건에서는 함수를 부를 수 없습니다. 결과를 변수에 넣은 뒤 그 변수를 비교하세요.');
      else return value;
    }
  }
  function primary(): ConditionNode {
    const token = tokens[at++];
    if (token.kind === 'number') return { type: 'number', text: token.text };
    if (token.kind === 'text') {
      if (!c) return { type: 'text', text: token.text, code: JSON.stringify(token.text) };
      if (token.quote === '"') fail("C17 문자열은 한 번에 비교할 수 없습니다. s[0] == 'a'처럼 한 글자씩 비교하세요.");
      if (token.text.length !== 1 || token.text > '~') fail('작은따옴표 안에는 영문이나 숫자, 기호 한 글자만 적어 주세요.');
      return { type: 'text', text: token.text, code: `'${({ '\n': '\\n', '\t': '\\t', '\r': '\\r', '\0': '\\0', '\\': '\\\\', "'": "\\'" } as Record<string, string>)[token.text] ?? token.text}'` };
    }
    if (token.kind === 'name') {
      const { text } = token;
      if (js && /^(?:True|False|None|NULL)$/.test(text)) fail(`JavaScript에서는 ${/^N/.test(text) ? 'null이나 undefined' : text.toLowerCase()}로 쓰세요.`);
      if (js && text === 'undefined') return { type: 'constant', code: text, value: null };
      if (js && (text === 'null' || text === 'true' || text === 'false')) return { type: 'constant', code: text, value: text === 'null' ? null : text === 'true' };
      const constant = js ? undefined : { True: ['True', '1'], true: ['True', '1'], False: ['False', '0'], false: ['False', '0'],
        None: ['None', '((void *)0)'], NULL: ['None', '((void *)0)'] }[text];
      if (constant) return { type: 'constant', code: constant[c ? 1 : 0], value: /^none|null$/i.test(text) ? null : /^true$/i.test(text) };
      if (text === 'len' && is('(')) {
        if (c) fail('C17에서는 len을 쓸 수 없습니다. 개수를 담은 변수를 비교하세요.');
        if (js) fail('JavaScript에서는 len(a) 대신 a.length를 쓰세요.');
        at++;
        const value = or();
        need(')', '괄호 )를 닫아 주세요.');
        return { type: 'length', of: value };
      }
      if (text.startsWith('__') || (c ? cWords : js ? jsWords : pythonWords).test(text) || /^(?:and|or|in|is|not)$/.test(text)) fail(`${text}은(는) 변수 이름으로 쓸 수 없습니다.`);
      names.add(text);
      return { type: 'name', name: text };
    }
    if (token.text === '(') {
      const value = or();
      if (is(',')) fail('괄호 안에는 식 하나만 적을 수 있습니다.');
      need(')', '괄호 )를 닫아 주세요.');
      return { type: 'group', of: value };
    }
    if (/^:?=$/.test(token.text)) return fail(`같은지 비교하려면 ${js ? '===' : '=='}를 쓰세요.`);
    return fail(token.kind === 'end' ? '조건이 끝나지 않았습니다. 비교할 값을 적어 주세요.' : `${token.text} 앞에 값이 필요합니다.`);
  }

  try {
    if (!source.trim()) fail(`조건을 적어 주세요. 예: i ${js ? '===' : '=='} 5`);
    if (source.length > conditionLimit) fail(`조건은 ${conditionLimit}자까지 적을 수 있습니다.`);
    tokens = tokenize(source, js);
    const node = or();
    const rest = peek();
    if (rest.kind !== 'end') {
      refuse();
      if (rest.text === ')') fail('여는 괄호 (가 없습니다.');
      fail(`${rest.text} 앞에서 조건이 끝났습니다. 식을 확인하세요.`);
    }
    if (!names.size) fail(`비교할 변수가 없습니다. 예: i ${js ? '===' : '=='} 5`);
    return { ok: true, code: toCode(node, c), names: [...names], node };
  } catch (error) {
    if (error instanceof ConditionError) return { ok: false, message: error.message };
    throw error;
  }
}

/** 추적기가 조건을 계산하지 못한 까닭을 설명한다. */
export function conditionProblem(reason: string): string {
  const [kind, detail = ''] = reason.split(/:(.*)/s);
  return ({
    name: `${detail} 변수를 이 줄에서 읽을 수 없습니다. 아직 만들지 않았거나 이름이 다릅니다.`,
    index: '리스트의 범위를 벗어난 칸을 읽었습니다.',
    key: '없는 키나 속성을 읽었습니다.',
    type: '값의 종류가 달라 비교할 수 없습니다.',
    zero: '0으로 나눴습니다.',
    getter: 'get으로 만든 속성은 조건에서 계산하지 않습니다. 그 속성이 읽는 변수를 비교하세요.',
    missing: '추적 기록에 남지 않은 값입니다. 정확히 확인하려면 이 조건을 중단점에 붙여 실행하세요.',
  } as Record<string, string>)[kind] ?? (detail || '조건을 계산하지 못했습니다.');
}
