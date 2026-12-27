/** 질의를 낱말로 나누고, 데이터베이스가 처리하는 차례대로 작은 질의를 만든다. 계산은 모두 SQLite가 한다. */
export interface Token { kind: 'word' | 'name' | 'text' | 'number' | 'mark' | 'gap'; text: string; at: number }

/** iPad 키보드가 바꿔 넣는 둥근 따옴표도 따옴표로 읽는다. */
const straight: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"' };
export function tokenize(sql: string): Token[] {
  const list: Token[] = [];
  for (let at = 0; at < sql.length;) {
    const c = sql[at], two = sql.slice(at, at + 2), rest = sql.slice(at);
    let end = at + 1, kind: Token['kind'] = 'mark', text: string | undefined;
    const quote = straight[c] ?? c;
    if (/\s/.test(c)) { end = at + /^\s+/.exec(rest)![0].length; kind = 'gap'; }
    else if (two === '--') { const n = sql.indexOf('\n', at); end = n < 0 ? sql.length : n; kind = 'gap'; }
    else if (two === '/*') { const n = sql.indexOf('*/', at + 2); end = n < 0 ? sql.length : n + 2; kind = 'gap'; }
    else if (quote === "'" || quote === '"' || quote === '`') {
      const curly = c !== quote;
      const closes = (i: number) => sql[i] === quote || (curly && straight[sql[i]] === quote);
      while (end < sql.length && !(closes(end) && !closes(end + 1))) end += closes(end) ? 2 : 1;
      const closed = end < sql.length;
      kind = quote === "'" ? 'text' : 'name';
      text = quote + sql.slice(at + 1, end) + (closed ? quote : '');
      if (closed) end++;
    } else if (c === '[') { const n = sql.indexOf(']', at); end = n < 0 ? sql.length : n + 1; kind = 'name'; }
    else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(sql[at + 1] ?? ''))) { end = at + /^(?:0x[0-9a-f]+|[0-9.]+(?:e[+-]?[0-9]+)?)/i.exec(rest)![0].length; kind = 'number'; }
    else if (/[A-Za-z_\u0080-\uffff]/.test(c)) { end = at + /^[A-Za-z0-9_$\u0080-\uffff]+/.exec(rest)![0].replace(/[‘’“”].*$/s, '').length; kind = 'word'; }
    else if (/^(?:<=|>=|<>|!=|==|\|\||->|<<|>>)/.test(two)) end = at + 2;
    list.push({ kind, text: text ?? sql.slice(at, end), at });
    at = Math.max(end, at + 1);
  }
  return list;
}
export const straighten = (sql: string) => /[‘’“”]/.test(sql) ? tokenize(sql).map(token => token.text).join('') : sql;

const upper = (token?: Token) => token?.kind === 'word' ? token.text.toUpperCase() : token?.kind === 'mark' ? token.text : '';
const join = (tokens: readonly Token[]) => tokens.map(token => token.text.startsWith('--') ? ' ' : token.text).join('').trim();
/** 괄호 밖에 있는 낱말의 자리 */
function outside(tokens: readonly Token[]) {
  let depth = 0;
  return tokens.map(token => { if (token.text === ')' && token.kind === 'mark') depth--; const at = depth; if (token.text === '(' && token.kind === 'mark') depth++; return at === 0; });
}
function split(tokens: readonly Token[], mark = ',') {
  const open = outside(tokens), parts: Token[][] = [[]];
  tokens.forEach((token, i) => { if (open[i] && token.kind === 'mark' && token.text === mark) parts.push([]); else parts[parts.length - 1].push(token); });
  return parts;
}
const solid = (tokens: readonly Token[]) => tokens.filter(token => token.kind !== 'gap');

interface Source { join: string; text: string; name?: string; on: string }
interface Item { text: string; alias?: string; expr: Token[] }
export interface Parts {
  with: string; distinct: boolean; items: Item[]; from: Source[];
  where?: Token[]; group?: Token[]; having?: Token[]; window?: Token[]; order?: Token[]; limit?: Token[];
}
const reserved = /^(?:SELECT|FROM|WHERE|GROUP|HAVING|WINDOW|ORDER|LIMIT|ON|USING|JOIN|LEFT|RIGHT|FULL|INNER|CROSS|NATURAL|OUTER|AS|END|NULL|DESC|ASC)$/i;
const joiners = new Set(['NATURAL', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'INNER', 'CROSS', 'JOIN']);

function readSource(join_: string, tokens: Token[]): Source {
  const open = outside(tokens), cut = tokens.findIndex((token, i) => open[i] && (upper(token) === 'ON' || upper(token) === 'USING'));
  const table = cut < 0 ? tokens : tokens.slice(0, cut), words = solid(table), last = words[words.length - 1];
  const named = last && (last.kind === 'name' || (last.kind === 'word' && !reserved.test(last.text))) ? last.text : undefined;
  return { join: join_, text: join(table), name: named, on: cut < 0 ? '' : join(tokens.slice(cut)) };
}
function readFrom(tokens: Token[]): Source[] {
  const open = outside(tokens), list: Source[] = [];
  let word = '', part: Token[] = [];
  const push = () => { if (solid(part).length) list.push(readSource(word, part)); part = []; word = ''; };
  tokens.forEach((token, i) => {
    const name = upper(token);
    if (open[i] && name === ',') { push(); word = ','; }
    else if (open[i] && joiners.has(name) && upper(solid(tokens.slice(i + 1))[0]) !== '(') { if (!word || solid(part).length) push(); word = (word + ' ' + name).trim(); }
    else part.push(token);
  });
  push();
  return list;
}
function readItem(tokens: Token[]): Item {
  const words = solid(tokens), last = words[words.length - 1], before = words[words.length - 2];
  const at = tokens.indexOf(last), named = !!last && (last.kind === 'name' || last.kind === 'word');
  if (named && upper(before) === 'AS') return { text: join(tokens), alias: last.text, expr: tokens.slice(0, tokens.indexOf(before)) };
  // AS를 쓰지 않은 별칭
  if (named && before && (before.kind !== 'mark' || before.text === ')') && !reserved.test(last.text) && !(before.kind === 'word' && reserved.test(before.text) && upper(before) !== 'END')) return { text: join(tokens), alias: last.text, expr: tokens.slice(0, at) };
  return { text: join(tokens), expr: tokens };
}

/** 한 번 고르는 SELECT만 나눈다. 나눌 수 없으면 까닭을 돌려준다. */
export function parseSelect(sql: string): Parts | string {
  let tokens = tokenize(sql);
  while (tokens.length && (tokens[tokens.length - 1].kind === 'gap' || tokens[tokens.length - 1].text === ';')) tokens.pop();
  let open = outside(tokens);
  if (tokens.some((token, i) => open[i] && token.kind === 'mark' && token.text === ';')) return '과정은 질의 하나씩 볼 수 있습니다. 보려는 SELECT 하나만 남기세요.';
  let prefix = '';
  if (upper(solid(tokens)[0]) === 'WITH') {
    const main = tokens.findIndex((token, i) => open[i] && /^(?:SELECT|INSERT|UPDATE|DELETE|REPLACE|VALUES)$/.test(upper(token)));
    if (main < 0) return 'WITH 다음의 SELECT를 찾지 못했습니다.';
    prefix = join(tokens.slice(0, main)) + ' ';
    tokens = tokens.slice(main); open = outside(tokens);
  }
  if (upper(solid(tokens)[0]) !== 'SELECT') return '과정은 SELECT로 시작하는 질의에서 볼 수 있습니다.';
  const clauses: Record<string, Token[]> = {};
  let current = '', spare = 0;
  const words = tokens.map((token, i) => ({ token, i })).filter(({ token }) => token.kind !== 'gap');
  words.forEach(({ token, i }, n) => {
    if (spare > 0) { spare--; return; }
    const name = open[i] ? upper(token) : '', next = upper(words[n + 1]?.token);
    if (/^(?:UNION|INTERSECT|EXCEPT)$/.test(name)) { clauses.compound = []; return; }
    // IS DISTINCT FROM의 FROM은 표를 고르는 자리가 아니다.
    const starts = /^(?:SELECT|WHERE|HAVING|WINDOW|LIMIT)$/.test(name) || (name === 'FROM' && !(upper(words[n - 1]?.token) === 'DISTINCT' && /^(?:IS|NOT)$/.test(upper(words[n - 2]?.token)))) || ((name === 'GROUP' || name === 'ORDER') && next === 'BY');
    if (starts) { current = name; clauses[name] = []; if (name === 'GROUP' || name === 'ORDER') spare = 1; } else if (current) clauses[current].push(token);
  });
  if (clauses.compound) return 'UNION, INTERSECT, EXCEPT로 이은 질의는 과정을 나누어 보여 주지 않습니다. 앞뒤의 SELECT를 하나씩 확인하세요.';
  // 낱말 사이의 빈칸을 되살린다.
  const spaced = (list?: Token[]) => list?.flatMap((token, i) => i && token.at > list[i - 1].at + list[i - 1].text.length ? [{ kind: 'gap', text: ' ', at: token.at } as Token, token] : [token]);
  let picked = spaced(clauses.SELECT) ?? [];
  const first = upper(solid(picked)[0]), distinct = first === 'DISTINCT';
  if (distinct || first === 'ALL') picked = picked.slice(picked.findIndex(token => token.kind !== 'gap') + 1);
  const items = split(picked).filter(part => solid(part).length).map(readItem);
  if (!items.length) return 'SELECT 다음에 고를 열을 적으세요.';
  return { with: prefix, distinct, items, from: readFrom(spaced(clauses.FROM) ?? []), where: spaced(clauses.WHERE), group: spaced(clauses.GROUP), having: spaced(clauses.HAVING), window: spaced(clauses.WINDOW), order: spaced(clauses.ORDER), limit: spaced(clauses.LIMIT) };
}

const grouping = /^(?:count|sum|avg|total|group_concat|string_agg|min|max)$/i;
/** 묶음 함수를 쓰는지 본다. 괄호로 싼 SELECT와 OVER가 붙은 창 함수, 값을 여러 개 견주는 MIN·MAX는 세지 않는다. */
export function hasAggregate(tokens: readonly Token[]): boolean {
  const list = solid(tokens);
  for (let i = 0; i < list.length; i++) {
    if (list[i].text !== '(' && !(grouping.test(list[i].text) && list[i + 1]?.text === '(')) continue;
    const from = list[i].text === '(' ? i : i + 1;
    let depth = 0, end = from;
    for (; end < list.length; end++) { if (list[end].text === '(') depth++; if (list[end].text === ')' && --depth === 0) break; }
    const inside = list.slice(from + 1, end);
    if (from === i) { if (upper(inside[0]) !== 'SELECT' && upper(inside[0]) !== 'WITH' && hasAggregate(inside)) return true; }
    else if (!(/^(?:min|max)$/i.test(list[i].text) && split(inside).length > 1) && upper(list[end + 1]) !== 'OVER' && upper(list[end + 1]) !== 'FILTER') return true;
    else if (upper(list[end + 1]) === 'FILTER') return true;
    i = end;
  }
  return false;
}

export type StageKind = 'table' | 'join' | 'where' | 'group' | 'having' | 'select' | 'distinct' | 'order' | 'limit';
export interface Stage {
  kind: StageKind;
  /** 화면에 보일 절. 예: WHERE price >= 20000 */
  clause: string;
  /** 차례로 해 보고 먼저 되는 질의를 쓴다. */
  sql: string[];
  /** 조인: 오른쪽 표의 이름 */
  source?: string;
  /** 뒤에 덧붙인 확인용 열의 수 */
  extra?: number;
  /** 묶음의 기준. 없으면 전체가 한 묶음이다. */
  keys?: string[];
}
const label = (text: string) => text.replace(/\s+/g, ' ').trim();

export function planStages(parts: Parts): Stage[] {
  const { from, items } = parts, stages: Stage[] = [];
  const names = from.map(source => source.name), all = names.every(Boolean) && new Set(names.map(name => name!.toLowerCase())).size === names.length;
  const fromText = (count: number) => from.slice(0, count).map(({ join: word, text, on }, i) => (i ? (word === ',' ? ', ' : ` ${word} `) : '') + text + (on ? ' ' + on : '')).join('');
  const every = (count: number) => all ? names.slice(0, count).map(name => name + '.*').join(', ') : '*';
  const source = from.length ? ' FROM ' + fromText(from.length) : '';
  // SQLite는 WHERE와 GROUP BY에서도 SELECT의 별칭을 받는다. 확인용 열에서는 별칭을 원래 식으로 바꾼다.
  const aliases = new Map(items.filter(item => item.alias).map(item => [item.alias!.toLowerCase(), item]));
  const swap = (tokens: readonly Token[]) => join(tokens.map((token, i) => {
    const item = token.kind === 'word' || token.kind === 'name' ? aliases.get(token.text.toLowerCase()) : undefined;
    return item && tokens[i - 1]?.text !== '.' && tokens[i + 1]?.text !== '.' && tokens[i + 1]?.text !== '(' ? { ...token, text: `(${join(item.expr)})` } : token;
  }));
  const both = (make: (text: (tokens: readonly Token[]) => string) => string) => [...new Set([make(join), make(swap)])].map(sql => parts.with + sql);

  from.forEach((item, i) => {
    stages.push({ kind: 'table', clause: (i ? '' : 'FROM ') + label(item.text), source: item.name, sql: [`${parts.with}SELECT * FROM ${item.text}`] });
    if (i) stages.push({ kind: 'join', clause: label(`${item.join === ',' ? 'CROSS JOIN' : item.join} ${item.text} ${item.on}`), source: item.name, sql: [`${parts.with}SELECT ${every(i + 1)} FROM ${fromText(i + 1)}`] });
  });
  const where = parts.where ? ' WHERE ' + join(parts.where) : '';
  if (parts.where && from.length) stages.push({ kind: 'where', clause: label(where), extra: 1, sql: both(text => `SELECT ${every(from.length)}, (${text(parts.where!)})${source}`) });
  const groups = parts.group ? split(parts.group).map(part => {
    const only = solid(part), nth = only.length === 1 && /^\d+$/.test(only[0].text) ? items[Number(only[0].text) - 1] : undefined;
    return nth ? nth.expr : part;
  }) : [];
  const aggregate = items.some(item => hasAggregate(item.expr)) || !!parts.having;
  if (from.length && (groups.length || aggregate)) stages.push({ kind: 'group', clause: groups.length ? 'GROUP BY ' + label(join(parts.group!)) : '전체를 한 묶음으로', keys: groups.map(part => label(join(part))), extra: groups.length,
    sql: both(text => `SELECT ${every(from.length)}${groups.map(part => `, (${text(part)})`).join('')}${source}${where}`) });
  const group = parts.group ? ' GROUP BY ' + join(parts.group) : '', having = parts.having ? ' HAVING ' + join(parts.having) : '', window_ = parts.window ? ' WINDOW ' + join(parts.window) : '';
  const list = items.map(item => item.text).join(', ');
  if (parts.having) stages.push({ kind: 'having', clause: label(having), extra: 1, sql: both(text => `SELECT ${list}, (${text(parts.having!)})${source}${where}${group}`) });
  const body = `${source}${where}${group}${having}${window_}`;
  stages.push({ kind: 'select', clause: 'SELECT ' + label(list), sql: [`${parts.with}SELECT ${list}${body}`] });
  const pick = `${parts.with}SELECT ${parts.distinct ? 'DISTINCT ' : ''}${list}${body}`;
  if (parts.distinct) stages.push({ kind: 'distinct', clause: 'DISTINCT', sql: [pick] });
  const order = parts.order ? ' ORDER BY ' + join(parts.order) : '';
  if (parts.order) stages.push({ kind: 'order', clause: label(order), sql: [pick + order] });
  if (parts.limit) stages.push({ kind: 'limit', clause: 'LIMIT ' + label(join(parts.limit)), sql: [`${pick}${order} LIMIT ${join(parts.limit)}`] });
  return stages;
}

/** 줄 순서가 정해진 질의인지 본다. 정하지 않았으면 줄 순서가 달라도 같은 결과로 본다. */
export function isOrdered(sql: string) {
  const tokens = tokenize(sql), open = outside(tokens);
  return tokens.some((token, i) => open[i] && upper(token) === 'ORDER');
}
