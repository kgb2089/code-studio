import type { TraceFrame, TraceResult, TraceStep, TraceValue, TraceVariable } from '../../types/trace';

export interface Column { key: string; label: string }
/** 값이 바뀐 줄 하나. cells에는 바뀐 것만 있다. */
export interface Row { line: number; cells: Record<string, string> }
export interface Sheet { columns: Column[]; rows: Row[] }
/** 적은 줄 하나. 줄 번호도 스스로 적을 때가 있어 글로 둔다. */
export interface Entry { line: string; cells: Record<string, string> }
export const returned = 'return', printed = 'output', maxRows = 30, maxItems = 12;

const outer = '<전역>', starts = (name: string) => name === outer || name === 'main';
const flat = (value: TraceValue): TraceValue[] => value.items?.flatMap(flat) ?? [value];
/** 표에 적을 수 있는 값인가. 주소, 딕셔너리와 객체는 적지 않는다. */
export function writable(value: TraceValue): boolean {
  if (value.type.includes('*')) return false;
  if (value.kind !== 'array') return value.kind === 'primitive' || value.kind === 'string' || value.kind === 'null';
  const all = flat(value);
  return (value.listLength ?? 0) <= maxItems && all.length <= maxItems && all.every(item => item.kind !== 'array' || !item.items?.length) && all.every(item => item.kind === 'array' || writable(item));
}
const escape = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** C의 한 줄이 그 변수의 값을 바꾸는가 */
const changes = (text: string, name: string) => { const it = escape(name); return new RegExp(`(?:\\+\\+|--|&)\\s*${it}\\b|\\b${it}\\b\\s*(?:\\[[^=;]*\\]\\s*)*(?:=(?!=)|\\+\\+|--|[-+*/%&|^]=|<<=|>>=)`).test(text); };
/** 값을 주지 않고 선언만 한 줄인가. 이때 보이는 값은 쓰레기 값이다. */
const bare = (text: string, name: string) => new RegExp(`\\b${escape(name)}\\b\\s*(?:\\[[^\\]]*\\]\\s*)*[,;]`).test(text) && !changes(text, name);

/** 이름이 보이지 않아도 부른 함수나 주소로 값을 바꿀 수 있는 줄인가 */
const touches = (text: string, name: string) => { const rest = text.replace(/\b(?:printf|puts|putchar|if|while|for|switch|return|sizeof)\s*\(/g, ' '); return changes(text, name) || /\w\s*\(/.test(rest) || /\*\s*\w+\s*(?:\+\+|--|[-+*/%&|^]?=(?!=))|[\])]\s*(?:\+\+|--|[-+*/%&|^]?=(?!=))|->/.test(rest); };
/** 전역 변수를 선언한 줄 */
const declared = (lines: readonly string[], name: string) => lines.findIndex(line => new RegExp(`^(?!\\s)[\\w\\s]+\\b${escape(name)}\\b[^()]*[=;,]`).test(line)) + 1;

interface Seen { frame: string; column: string; name: string; value: TraceValue }
/** 이 단계에서 볼 수 있는 변수. 실행 중인 함수의 것과 전역 변수다. */
function visible(step: TraceStep, isC: boolean): Seen[] {
  const top = step.frames.at(-1), out = new Map<string, Seen>(), add = (frame: string, owner: string, { name, value }: TraceVariable) => out.set(`${frame}:${name}`, { frame, column: `${owner}:${name}`, name, value });
  // 전역 변수가 지금 함수의 매개변수와 같은 목록이면 매개변수에만 적고, 돌아온 줄에서 함께 적는다.
  const mine = new Set((isC ? [] : top?.locals)?.flatMap(({ value }) => value.kind === 'array' ? [value.address ?? value.targetAddress].filter(Boolean) : []) ?? []);
  const inside = top && top.functionName !== outer;
  for (const each of step.globals) if (!inside || !mine.has(each.value.address ?? each.value.targetAddress ?? undefined)) add(outer, outer, each);
  // C의 기록에는 전역 변수가 함수의 변수에도 함께 들어 있다.
  if (top) for (const each of top.locals) if (!each.name.startsWith('.') && !(isC && step.globals.some(item => item.name === each.name && item.value.address === each.value.address))) add(inside ? top.id : outer, top.functionName, each);
  return [...out.values()];
}

/** 실행 기록에서 값이 바뀐 줄만 모아 표를 만든다. */
export function sheetOf(trace: TraceResult, code: string): { sheet: Sheet; notes: string[] } {
  const text = code.split('\n'), isC = trace.language === 'c', rows: Row[] = [], state = new Map<string, string>(), empty = new Set<string>(), hidden = new Map<string, string>(), names = new Map<string, string>(), notes: string[] = [];
  let before: TraceStep | undefined, cut = false, unsure = false;
  const put = (line: number, key: string, value: string, join?: Row) => { if (join && join.line === line && join.cells[key] === undefined) { join.cells[key] = value; return join; } const row: Row = { line, cells: { [key]: value } }; rows.push(row); return row; };
  const loops = text.flatMap((each, i) => /\b(?:for|while)\b/.test(each) ? [i + 1] : []);
  const recorded = new Set(trace.steps.flatMap(step => step.event === 'line' ? [step.line] : []));
  for (const step of trace.steps) {
    const top: TraceFrame | undefined = step.frames.at(-1), last = before;
    if (top?.exitKind || step.event === 'exception') { cut = true; break; }
    // Python과 JavaScript는 줄을 실행하기 전에, C는 실행한 뒤에 적는다. 함수에서 막 돌아왔으면 부른 줄이다.
    const line = isC || step.event === 'call' || !last ? step.line : last.event === 'return' ? last.frames.at(-2)?.line ?? step.line : last.line;
    const late: Row[] = [], here: Row[] = [];
    const write = (at: number, key: string, value: string) => { const list = at === line ? here : late, row = list.find(each => each.line === at); if (row) row.cells[key] = value; else list.push({ line: at, cells: { [key]: value } }); };
    for (const { frame, column, name, value } of visible(step, isC)) {
      const id = `${frame}:${name}`, old = state.get(id), source = text[step.line - 1] ?? '';
      // 값을 넣지 않은 C 배열에는 남은 칸에 쓰레기 값이 보인다.
      if (!writable(value) || isC && old === undefined && value.kind === 'array' && step.event === 'line' && bare(source, name)) { hidden.set(column, name); continue; }
      if (hidden.has(column)) continue;
      names.set(column, name); state.set(id, value.display);
      if (value.display === 'undefined' && old === undefined) continue;
      if (isC && old === undefined && step.event === 'line' && bare(source, name)) { empty.add(id); continue; }
      // 중괄호 없는 for는 머리의 기록이 따로 없다. 방금 지나온 반복문에서 처음 값을 받았는지 본다.
      const passed = isC && last && step.event === 'line' ? loops.find(each => each > last.line && each < step.line && changes(text[each - 1], name)) : undefined;
      if (old === value.display && !(empty.has(id) && (changes(source, name) || passed))) continue;
      empty.delete(id);
      if (isC && old === undefined && frame === outer) { write(declared(text, name) || line, column, value.display); continue; }
      // 반복문의 마지막 변화는 C에서 다음 줄의 기록에 나온다. 그 반복문의 줄로 옮긴다.
      const loop = isC && step.event === 'line' && old !== undefined && !changes(source, name) ? loops.filter(each => each !== step.line && changes(text[each - 1], name)).sort((a, b) => Math.abs(a - step.line) - Math.abs(b - step.line))[0] : undefined;
      let place = passed && !changes(source, name) ? passed : loop ?? line;
      if (isC && place === line && step.event === 'line' && old !== undefined && !touches(source, name)) {
        // 기록이 없는 줄에서 바뀌었다. 그럴 수 있는 줄이 하나일 때만 그 줄로 적는다.
        const from = last?.line ?? 0, between = (at: number) => from < step.line ? at > from && at < step.line : at > from || at < step.line;
        const spots = text.flatMap((each, i) => between(i + 1) && !recorded.has(i + 1) && changes(each, name) ? [i + 1] : []);
        if (spots.length === 1) place = spots[0]; else unsure = true;
      }
      write(place, column, value.display);
    }
    if (unsure) break;
    late.sort((a, b) => a.line - b.line);
    const shown = step.stdout.slice(last?.stdout.length ?? 0);
    if (shown.trim()) write(line, printed, shown.trim().replace(/\s+/g, ' '));
    rows.push(...late, ...here);
    const value = top?.returnValue;
    if (step.event === 'return' && top && !starts(top.functionName) && value && writable(value) && !/^(?:None|undefined|void)?$/.test(value.display)) put(step.line, returned, value.display, here[0]);
    before = step;
    if (rows.length > maxRows) break;
  }
  if (rows.length > maxRows) { rows.length = maxRows; notes.push(`바뀌는 줄이 많아 처음 ${maxRows}줄까지만 표로 만들었습니다.`); }
  else if (unsure) notes.push('C의 기록만으로는 어느 줄에서 바뀌었는지 알 수 없는 곳이 있어, 그 앞까지만 표로 만들었습니다.');
  else if (cut) notes.push('오류나 yield가 나오기 전까지만 표로 만들었습니다.');
  else if (trace.truncated) notes.push('기록 한도까지만 표로 만들었습니다.');
  for (const row of rows) for (const key of Object.keys(row.cells)) if (hidden.has(key)) delete row.cells[key];
  if (hidden.size) {
    const which = [...hidden].map(([key, name]) => { const owner = key.slice(0, key.lastIndexOf(':')); return starts(owner) ? name : `${owner} 함수의 ${name}`; });
    notes.push(`칸을 만들지 않은 변수: ${which.slice(0, 5).join(', ')}${which.length > 5 ? ` 등 ${which.length}개` : ''}. 주소, 긴 자료나 값을 넣지 않은 배열입니다.`);
  }
  const left = rows.filter(row => Object.keys(row.cells).length), used = new Set(left.flatMap(row => Object.keys(row.cells))), keys = [...names.keys()].filter(key => used.has(key));
  const twice = (key: string) => keys.filter(each => names.get(each) === names.get(key)).length > 1, owner = (key: string) => key.slice(0, key.lastIndexOf(':'));
  const columns: Column[] = keys.map(key => ({ key, label: twice(key) ? `${names.get(key)} (${owner(key) === outer ? '전역' : owner(key)})` : names.get(key)! }));
  if (used.has(returned)) columns.push({ key: returned, label: '돌려준 값' });
  if (used.has(printed)) columns.push({ key: printed, label: '출력' });
  return { sheet: { columns, rows: left }, notes };
}

const numeric = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;
const unquote = (text: string) => /^(['"`]).*\1$/s.test(text) && text.length > 1 ? text.slice(1, -1) : text;
const pieces = (text: string) => { const inside = text.replace(/^\w+\(/, '').replace(/[[\](){}]/g, ' ').trim(); return inside ? inside.split(inside.includes(',') ? /\s*,\s*/ : /\s+/).map(each => each.trim()).filter(Boolean) : []; };
/** 적은 값이 기록의 값과 같은가. 따옴표, 괄호와 쉼표는 없어도 된다. */
export function same(written: string, real: string): boolean {
  const mine = written.normalize('NFKC').replace(/[−–]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim(), letter = /^'(.*)' \((-?\d+)\)$/s.exec(real);
  if (!mine) return false;
  if (written.trim() === real) return true;
  if (letter) return unquote(mine) === letter[1] || mine === letter[2];
  if (/^['"`]/.test(real)) return unquote(mine) === unquote(real);
  if (/^(?:\w+\()?[[({]/.test(real)) { const a = pieces(mine), b = pieces(real); return a.length === b.length && (a.length > 0 || /[[({]/.test(mine)) && a.every((each, i) => same(each, b[i])); }
  if (numeric.test(real) && numeric.test(mine)) { const a = Number(mine), b = Number(real); return a === b || Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)) && /[.e]/i.test(real); }
  return mine.replace(/\s+/g, ' ').toLowerCase() === real.replace(/\s+/g, ' ').toLowerCase();
}

export interface Verdict { right: boolean; /** 여기까지 맞은 줄의 수. 틀렸으면 그다음 줄이 처음 틀린 줄이다. */ good: number; column?: string; text: string }
/** 위에서부터 견주어 처음 틀린 줄을 알려 준다. 틀린 뒤의 줄은 판정하지 않는다. */
export function judge({ columns, rows }: Sheet, entries: readonly Entry[], alone = false): Verdict {
  const known = new Map<string, string>();
  for (const [i, { line, cells }] of rows.entries()) {
    const mine = entries[i], at = `${i + 1}번째 줄`, fail = (text: string, column?: string): Verdict => ({ right: false, good: i, text, ...(column ? { column } : {}) });
    const blank = !mine || (!alone || !mine.line.trim()) && columns.every(({ key }) => !mine.cells[key]?.trim());
    if (blank) return fail(i ? alone ? '여기까지 맞습니다. 값이 바뀌는 줄이 더 있습니다.' : `${i}번째 줄까지 맞습니다. ${at}부터 이어서 적어 보세요.` : '첫 줄부터 적어 보세요.');
    if (alone && Number(mine.line) !== line) return fail(`${at}에서 값이 바뀌는 곳은 ${mine.line.trim() || '빈칸'}번 줄이 아닙니다.`, 'line');
    for (const { key, label } of columns) {
      const text = mine.cells[key]?.trim() ?? '', real = cells[key];
      if (real === undefined) { if (text && !(known.has(key) && same(text, known.get(key)!))) return fail(`${at}의 ‘${label}’ 칸은 비워 두세요. 이 줄에서는 바뀌지 않습니다.`, key); }
      else if (text && !same(text, real)) return fail(`${at}의 ‘${label}’ 칸을 다시 보세요.`, key);
    }
    if (columns.some(({ key }) => cells[key] !== undefined && !mine.cells[key]?.trim())) return fail(`${at}에서 바뀌는 것이 더 있습니다. 비워 둔 칸을 다시 보세요.`);
    for (const [key, value] of Object.entries(cells)) known.set(key, value);
  }
  const extra = entries.slice(rows.length).findIndex(entry => entry.line.trim() || Object.values(entry.cells).some(text => text.trim()));
  if (extra >= 0) return { right: false, good: rows.length, text: `${rows.length}번째 줄에서 끝납니다. 그 뒤의 줄은 지우세요.` };
  return { right: true, good: rows.length, text: '모두 맞았습니다. 실제 실행 기록과 같습니다.' };
}
export const blankEntries = ({ rows }: Sheet, alone = false): Entry[] => alone ? [{ line: '', cells: {} }] : rows.map(({ line }) => ({ line: String(line), cells: {} }));
