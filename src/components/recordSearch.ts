import { conditionProblem, parseCondition, type ConditionNode } from '../engines/breakCondition';
import type { Language } from '../types/ide';
import { ConditionFailure, evaluateCondition } from '../engines/js/condition';
import { readRecord } from './jsRecord';
import type { HeapBlock, TraceFrame, TraceStep, TraceValue, TraceVariable } from '../types/trace';
import { outerVariables, watchDifference, watchTarget, watchText, type WatchChange } from './variableWatch';

/** 기록에서 읽은 값. 숫자가 아닌 것은 기록한 모양 그대로 둔다. */
type Found =
  | { kind: 'number'; value: number | bigint; bool?: boolean }
  | { kind: 'text'; value: string; clipped?: boolean }
  | { kind: 'none' }
  | { kind: 'value'; value: TraceValue };

/** 계산하지 못한 까닭. 조건부 중단점과 같은 이름을 쓴다. */
class Unknown extends Error {}
const stop = (reason: string): never => { throw new Unknown(reason); };

const none: Found = { kind: 'none' };
const bool = (value: boolean): Found => ({ kind: 'number', value: value ? 1n : 0n, bool: true });
const isWhole = (v: number | bigint): v is bigint => typeof v === 'bigint';

function readNumber(text: string, whole: boolean): Found {
  if (whole && /^-?\d+$/.test(text)) return { kind: 'number', value: BigInt(text) };
  const special = /^([-+]?)(inf|infinity|nan)$/i.exec(text);
  const value = special ? special[2].toLowerCase() === 'nan' ? NaN : special[1] === '-' ? -Infinity : Infinity : Number(text);
  return !special && (text.trim() === '' || Number.isNaN(value)) ? stop('missing') : { kind: 'number', value };
}

/** 원소의 자료형이 따로 없으면 담고 있는 배열의 자료형으로 읽는다. */
function read(value: TraceValue, language: Language, holder = ''): Found {
  const { kind, display, type } = value;
  if (kind === 'null') return none;
  if (kind === 'string') return typeof value.raw !== 'string' ? stop('missing')
    : language === 'c' ? { kind: 'value', value } : { kind: 'text', value: value.raw, clipped: value.raw.length >= 120 };
  if (kind === 'pointer' && language === 'c' && (display === 'NULL' || !value.targetAddress)) return none;
  if (kind !== 'primitive') return { kind: 'value', value };
  if (type === 'bool') return language === 'python' ? bool(display === 'True') : readNumber(display, true);
  if (language === 'python') return type === 'int' ? readNumber(display, true) : type === 'float' ? readNumber(display, false) : stop('missing');
  // C17의 문자는 'a' (97)처럼 글자와 숫자를 함께 적는다.
  const code = /\((-?\d+)\)$/.exec(display)?.[1];
  const from = type === 'num' ? holder : type;
  return readNumber(code ?? display, !/^(?:float|double)/.test(from));
}

function createReader(step: TraceStep, language: Language, source: string) {
  const c = language === 'c';
  const top = step.frames[step.frames.length - 1];
  const names = new Map<string, TraceVariable>();
  for (const v of step.globals) names.set(v.name, v);
  for (const v of top?.locals ?? []) names.set(v.name, v);
  const type = (): never => stop('type');
  const block = (address?: string | null) => {
    const found = step.heap.find(b => b.address === address);
    return !found || found.freed ? stop('missing') : found;
  };
  const listOf = (b: HeapBlock): TraceValue => ({ kind: b.fields ? 'object' : 'array', type: b.typeName ?? '', display: '', address: b.address,
    items: b.items, fields: b.fields, dictKeys: b.dictKeys, dictSize: b.dictSize, listLength: Number(/\[(\d+)\]$/.exec(b.label)?.[1] ?? NaN) || undefined });
  /** Python 기록에서 `ref(list)`로 줄여 적은 자료를 원래 내용으로 바꾼다. */
  const open = (v: TraceValue): TraceValue => !c && v.kind === 'pointer' && /^(?:list|tuple|deque|dict|set)$/.test(v.type) ? listOf(block(v.targetAddress)) : v;
  const address = (v: TraceValue) => v.kind === 'pointer' ? v.targetAddress : v.address;

  function variable(name: string): Found {
    const v = names.get(name);
    if (v) return read(v.value, language);
    const macro = c && new RegExp(`^\\s*#\\s*define\\s+${name}\\s+\\(?(-?\\d+(\\.\\d+)?)\\)?\\s*(?:$|/[/*])`, 'm').exec(source);
    return macro ? readNumber(macro[1], !macro[2]) : stop('name:' + name);
  }

  /** 구조체의 값은 기록에 이름이 남지 않는다. 어느 필드인지 원본 코드에서 확인한다. */
  function nodeField(b: HeapBlock, name: string): Found {
    const links: Record<string, [boolean, string | null | undefined]> = {
      next: [b.linkKind === 'single' || b.linkKind === 'double', b.nextAddress], prev: [b.linkKind === 'double', b.prevAddress],
      left: [!!b.treeNode, b.leftAddress], right: [!!b.treeNode, b.rightAddress],
    };
    const link = Object.hasOwn(links, name) ? links[name] : undefined;
    if (link?.[0]) return link[1] ? { kind: 'value', value: { kind: 'pointer', type: `${b.typeName}*`, display: link[1], targetAddress: link[1] } } : none;
    const kind = b.typeName?.replace(/^struct\s+/, '');
    const body = [...source.matchAll(/struct\s*(\w*)\s*\{([^{}]*)\}\s*(\w*)/g)].find(m => m[1] === kind || m[3] === kind)?.[2];
    const field = body?.split(';').map(text => /^\s*([\w\s]+?)\s+(\w+)\s*$/.exec(text)).find(m => m && /^(?:val|value|data|key)$/.test(m[2]));
    if (!field || field[2] !== name || b.valueDisplay === undefined) return stop('missing');
    return readNumber(b.valueDisplay, !/\b(?:float|double)\b/.test(field[1]));
  }

  function field(of: Found, name: string): Found {
    if (of.kind === 'none') return stop(c ? 'missing' : 'key');
    if (of.kind !== 'value') return type();
    const { value } = of;
    if (c) return nodeField(value.localNode ?? block(address(value)), name);
    if (value.kind !== 'pointer') return stop('missing');
    const found = block(value.targetAddress).fields?.[name];
    // 클래스에 둔 속성은 객체의 기록에 없으므로 없는 속성이라고 단정하지 않는다.
    return found ? read(found, language) : stop('missing');
  }

  function index(of: Found, at: Found): Found {
    if (of.kind === 'text') {
      if (at.kind !== 'number' || !isWhole(at.value)) return type();
      const letters = [...of.value];
      let i = Number(at.value);
      if (i < 0) { if (of.clipped) return stop('missing'); i += letters.length; }
      return i in letters ? { kind: 'text', value: letters[i] } : stop(of.clipped ? 'missing' : 'index');
    }
    if (of.kind !== 'value') return type();
    const value = open(of.value);
    if (value.dictKeys) {
      const key = at.kind === 'text' ? value.dictKeys.find(k => k.id.startsWith('str:') && k.field === at.value)
        : at.kind === 'number' && isWhole(at.value) ? value.dictKeys.find(k => k.id === `int:${at.value}` || (k.id === 'bool:True' && at.value === 1n) || (k.id === 'bool:False' && at.value === 0n))
          : stop('missing');
      return key ? read(value.fields![key.field], language) : stop((value.dictSize ?? 0) > value.dictKeys.length ? 'missing' : 'key');
    }
    if (at.kind !== 'number' || !isWhole(at.value)) return type();
    let i = Number(at.value);
    if (c) {
      if (value.kind === 'string') {
        // 문자열은 끝을 알리는 0까지만 기록한다.
        const text = String(value.raw);
        return i >= 0 && i < text.length && text.charCodeAt(i) < 128 ? { kind: 'number', value: BigInt(text.charCodeAt(i)) } : i === text.length ? { kind: 'number', value: 0n } : stop('missing');
      }
      const [items, holder] = value.kind === 'array' ? [value.items, value.type] : pointed(value);
      return items?.[i] && i >= 0 ? read(items[i], language, holder) : stop('missing');
    }
    if (value.kind !== 'array' || value.type === 'set') return type();
    const items = value.items ?? [];
    const clipped = items[items.length - 1]?.type === 'ellipsis';
    const length = value.listLength ?? items.length;
    if (i < 0) { if (clipped) return stop('missing'); i += length; }
    if (i < 0 || (i >= length && !clipped)) return stop('index');
    return items[i] && items[i].type !== 'ellipsis' ? read(items[i], language, value.type) : stop('missing');
  }

  /** C17 포인터가 가리키는 배열. 호출한 함수의 지역 배열은 옛 기록일 수 있어 읽지 않는다. */
  function pointed(value: TraceValue): [TraceValue[] | undefined, string] {
    const to = value.targetAddress;
    if (value.kind !== 'pointer' || !to) return stop('missing');
    const heap = step.heap.find(b => b.address === to && !b.freed);
    if (heap?.items) return [heap.items, value.type];
    for (const v of names.values()) {
      const at = v.value.kind === 'array' ? v.value.items?.findIndex(item => item.address === to) ?? -1 : -1;
      if (at >= 0) return [v.value.items!.slice(at), v.value.type];
      if (v.value.kind === 'primitive' && v.value.address === to) return [[v.value], v.value.type];
    }
    return stop('missing');
  }

  function truth(v: Found): boolean {
    if (v.kind === 'number') return isWhole(v.value) ? v.value !== 0n : v.value !== 0;
    if (v.kind === 'text') return v.value !== '';
    return v.kind === 'value' && (c || (() => { const value = open(v.value); return value.kind === 'pointer' || length(v) > 0; })());
  }
  function length(v: Found): number {
    if (v.kind === 'text') return v.clipped ? stop('missing') : [...v.value].length;
    if (v.kind !== 'value') return type();
    const value = open(v.value);
    const items = value.items ?? [];
    if (value.dictSize !== undefined) return value.dictSize;
    if (value.kind !== 'array') return stop('missing');
    return value.listLength ?? (items[items.length - 1]?.type === 'ellipsis' || (value.type === 'set' && items.length >= 30) ? stop('missing') : items.length);
  }

  function same(a: Found, b: Found): boolean {
    if (a.kind === 'number' && b.kind === 'number') return a.value == b.value;
    if (a.kind === 'text' && b.kind === 'text') {
      // 긴 문자열은 앞부분만 있다. 겹치는 부분이 다르면 다르고, 같으면 알 수 없다.
      const size = Math.min(a.clipped ? a.value.length : Infinity, b.clipped ? b.value.length : Infinity);
      return size === Infinity ? a.value === b.value : a.value.slice(0, size) !== b.value.slice(0, size) ? false : stop('missing');
    }
    if (c) {
      const place = (v: Found) => v.kind === 'none' ? 0n : v.kind === 'number' ? v.value : v.kind === 'value' ? BigInt(address(v.value) ?? stop('missing')) : type();
      return place(a) == place(b);
    }
    if (a.kind !== 'value' || b.kind !== 'value') return a.kind === 'none' && b.kind === 'none';
    if (address(a.value) && address(a.value) === address(b.value)) return true;
    const x = open(a.value), y = open(b.value);
    if (x.kind === 'pointer' || y.kind === 'pointer' || x.type !== y.type) return false;
    if (length(a) !== length(b)) return false;
    if (x.kind !== 'array' || x.type === 'set' || (x.listLength ?? 0) > (x.items?.length ?? 0) || x.items?.some(item => item.type === 'ellipsis')) return stop('missing');
    return x.items!.every((item, i) => same(read(item, language), read(y.items![i], language)));
  }

  function compare(op: string, a: Found, b: Found): boolean {
    if (op === '==') return same(a, b);
    if (op === '!=') return !same(a, b);
    if (op === 'is' || op === 'is not') {
      const alike = a.kind === 'none' || b.kind === 'none' ? a.kind === b.kind
        : a.kind === 'value' && b.kind === 'value' ? address(a.value) === address(b.value)
          : a.kind === 'number' && b.kind === 'number' && (a.bool || b.bool) ? !!a.bool && !!b.bool && a.value === b.value
            : a.kind !== b.kind ? false : stop('missing');
      return alike === (op === 'is');
    }
    if (op === 'in' || op === 'not in') {
      if (b.kind === 'text') return a.kind !== 'text' ? type() : b.clipped && !b.value.includes(a.value) ? stop('missing') : b.value.includes(a.value) === (op === 'in');
      if (b.kind !== 'value') return type();
      const group = open(b.value);
      if (group.kind === 'pointer') return type();
      let found: boolean;
      if (group.dictKeys) {
        try { index(b, a); found = true; }
        catch (error) { if (error instanceof Unknown && error.message === 'key') found = false; else throw error; }
      } else {
        const items = (group.items ?? []).filter(item => item.type !== 'ellipsis');
        found = items.some(item => same(a, read(item, language)));
        const whole = group.type === 'set' ? items.length < 30 : (group.listLength ?? group.items?.length) === items.length;
        if (!found && !whole) return stop('missing');
      }
      return found === (op === 'in');
    }
    const order = a.kind === 'text' && b.kind === 'text' ? [a.value, b.value] as const
      : a.kind === 'number' && b.kind === 'number' ? [a.value, b.value] as const
        : a.kind === 'value' && b.kind === 'value' ? stop('missing') : type();
    if ((a.kind === 'text' && a.clipped) || (b.kind === 'text' && b.clipped)) return stop('missing');
    const [x, y] = order as [number, number];
    return op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : x >= y;
  }

  function math(op: string, a: Found, b: Found): Found {
    if (!c && op === '+' && a.kind === 'text' && b.kind === 'text') return { kind: 'text', value: a.value + b.value, clipped: a.clipped || b.clipped };
    if (a.kind !== 'number' || b.kind !== 'number') return a.kind === 'value' || b.kind === 'value' || a.kind === 'text' || b.kind === 'text' ? stop('missing') : type();
    const number = (value: number | bigint): Found => ({ kind: 'number', value });
    if (/^[/%]/.test(op) && b.value == 0) return stop('zero');
    if (isWhole(a.value) && isWhole(b.value)) {
      const x = a.value, y = b.value;
      const down = (n: bigint, d: bigint) => n / d - (n % d !== 0n && (n < 0n) !== (d < 0n) ? 1n : 0n);
      switch (op) {
        case '+': return number(x + y);
        case '-': return number(x - y);
        case '*': return number(x * y);
        case '/': return number(c ? x / y : Number(x) / Number(y));
        case '//': return number(down(x, y));
        case '%': return number(c ? x % y : x - down(x, y) * y);
        case '&': return number(x & y);
        case '|': return number(x | y);
        case '^': return number(x ^ y);
        default: return y < 0n || y > 1000n ? stop('missing') : number(op === '<<' ? x << y : x >> y);
      }
    }
    const x = Number(a.value), y = Number(b.value);
    switch (op) {
      case '+': return number(x + y);
      case '-': return number(x - y);
      case '*': return number(x * y);
      case '/': return number(x / y);
      case '//': return number(Math.floor(x / y));
      case '%': return c ? type() : number(x - Math.floor(x / y) * y);
      default: return type();
    }
  }

  return function evaluate(node: ConditionNode): Found {
    switch (node.type) {
      case 'number': return /^0x/i.test(node.text) || /^\d+$/.test(node.text) ? { kind: 'number', value: BigInt(node.text) } : { kind: 'number', value: Number(node.text) };
      case 'text': return c ? { kind: 'number', value: BigInt(node.text.charCodeAt(0)) } : { kind: 'text', value: node.text };
      case 'constant': return node.value === null ? none : bool(node.value);
      case 'name': return variable(node.name);
      case 'group': return evaluate(node.of);
      case 'length': return { kind: 'number', value: BigInt(length(evaluate(node.of))) };
      case 'not': return bool(!truth(evaluate(node.of)));
      case 'pointee': {
        const of = evaluate(node.of);
        if (of.kind !== 'value') return stop('missing');
        const [items, holder] = of.value.kind === 'array' ? [of.value.items, of.value.type] : pointed(of.value);
        return items?.length ? read(items[0], language, holder) : stop('missing');
      }
      case 'sign': {
        const of = evaluate(node.of);
        if (of.kind !== 'number') return type();
        if (node.op === '~') return isWhole(of.value) ? { kind: 'number', value: ~of.value } : type();
        return { kind: 'number', value: node.op === '-' ? -of.value : of.value };
      }
      case 'logic': {
        // Python의 and·or는 마지막에 본 값을 돌려준다. 여기서는 참인지 거짓인지만 쓴다.
        for (const part of node.parts) if (truth(evaluate(part)) === (node.op === 'or')) return bool(node.op === 'or');
        return bool(node.op === 'and');
      }
      case 'compare': return bool(compare(node.op, evaluate(node.left), evaluate(node.right)));
      case 'math': return math(node.op, evaluate(node.left), evaluate(node.right));
      case 'index': return index(evaluate(node.of), evaluate(node.at));
      case 'field': return field(evaluate(node.of), node.name);
    }
  };
}

export interface RecordQuery {
  line?: number;
  condition?: string;
}
export interface RecordMatch {
  /** 기록에서의 위치 */
  step: number;
  /** 조건에 나온 변수의 그때 값 */
  values: { name: string; text: string }[];
}
export interface RecordResult {
  matches: RecordMatch[];
  /** 조건을 계산하지 못한 단계 수와 첫 까닭 */
  failed: number;
  problem?: string;
  /** 조건을 잘못 적었다. */
  error?: string;
}

/** 이미 받은 기록에서 줄과 조건에 맞는 단계를 찾는다. 프로그램을 다시 실행하지 않는다. */
export function searchRecord(steps: readonly TraceStep[], query: RecordQuery, language: Language, source: string): RecordResult {
  const parsed = query.condition?.trim() ? parseCondition(query.condition, language) : undefined;
  if (parsed && !parsed.ok) return { matches: [], failed: 0, error: parsed.message };
  const result: RecordResult = { matches: [], failed: 0 };
  steps.forEach((step, at) => {
    if (query.line !== undefined && step.line !== query.line) return;
    if (!parsed) { result.matches.push({ step: at, values: [] }); return; }
    try {
      if (language === 'javascript') { if (!evaluateCondition(parsed.node, readRecord(step))) return; }
      else {
        const found = createReader(step, language, source)({ type: 'not', of: { type: 'not', of: parsed.node } });
        if (found.kind !== 'number' || found.value !== 1n) return;
      }
    } catch (error) {
      if (!(error instanceof Unknown || error instanceof ConditionFailure)) throw error;
      result.failed++;
      result.problem ??= conditionProblem(error.message);
      return;
    }
    const visible = new Map([...step.globals, ...(step.frames[step.frames.length - 1]?.locals ?? [])].map(v => [v.name, v]));
    result.matches.push({ step: at, values: parsed.names.flatMap(name => {
      const v = visible.get(name);
      return v ? [{ name, text: watchText(v.value) }] : [];
    }) });
  });
  return result;
}

export interface MomentRow {
  /** 전역이면 빈 문자열, 아니면 `f()` */
  scope: string;
  name: string;
  before?: string;
  after?: string;
  /** 리스트나 객체에서 달라진 곳 */
  changes: WatchChange[];
  more: number;
  rebound: boolean;
}
export interface MomentDifference {
  rows: MomentRow[];
  /** 값이 같은 변수 */
  same: string[];
  /** 이름이 같은 함수의 다른 호출끼리 비교한 함수 */
  otherCalls: string[];
  /** 한쪽에서만 열려 있는 호출 */
  only: { before: string[]; after: string[] };
  /** 두 시점 사이에 나온 출력 */
  output: string;
}

const root = (frame: TraceFrame) => frame.functionName === '<전역>';

/** 두 단계의 전역 변수와 열려 있는 호출을 비교한다. */
export function compareMoments(before: TraceStep, after: TraceStep, language: Language): MomentDifference {
  const result: MomentDifference = { rows: [], same: [], otherCalls: [], only: { before: [], after: [] }, output: '' };
  const add = (scope: string, from: readonly TraceVariable[], to: readonly TraceVariable[]) => {
    const old = new Map(from.map(v => [v.name, v]));
    const now = new Map(to.map(v => [v.name, v]));
    for (const name of new Set([...old.keys(), ...now.keys()])) {
      const a = old.get(name)?.value, b = now.get(name)?.value;
      const row = { scope, name, before: a && watchText(a), after: b && watchText(b), changes: [], more: 0, rebound: false };
      if (!a || !b) { result.rows.push(row); continue; }
      const { changes, rebound } = watchDifference({ value: a, inside: watchTarget(a, before) }, { value: b, inside: watchTarget(b, after) });
      if (!changes.length && !rebound) { result.same.push(name); continue; }
      const inner = changes.filter(change => change.path);
      result.rows.push({ ...row, changes: inner.slice(0, 6), more: Math.max(0, inner.length - 6), rebound });
    }
  };
  add('', outerVariables(before), outerVariables(after));

  const shared = new Set([...before.globals, ...after.globals].map(v => v.name + ':' + v.value.address));
  const locals = (frame: TraceFrame) => language === 'c' ? frame.locals.filter(v => !shared.has(v.name + ':' + v.value.address)) : frame.locals;
  const from = before.frames.filter(f => !root(f)), to = after.frames.filter(f => !root(f));
  const pairs: [TraceFrame, TraceFrame][] = [];
  for (const frame of from) {
    const kept = to.find(f => f.id === frame.id);
    if (kept) pairs.push([frame, kept]);
  }
  const restFrom = from.filter(f => !pairs.some(([a]) => a === f)), restTo = to.filter(f => !pairs.some(([, b]) => b === f));
  // 같은 함수의 다른 호출이라면 가장 안쪽끼리 견준다. 재귀나 반복 호출의 차이를 보기 위해서다.
  const a = restFrom[restFrom.length - 1], b = restTo[restTo.length - 1];
  if (a && b && a.functionName === b.functionName && a.definitionLine === b.definitionLine) {
    pairs.push([a, b]);
    restFrom.pop();
    restTo.pop();
    result.otherCalls.push(a.functionName + '()');
  }
  // 깊은 재귀에서도 가까운 호출만 보여 준다.
  for (const [x, y] of pairs.slice(-8)) add(x.functionName + '()', locals(x), locals(y));
  result.only = { before: restFrom.map(f => f.functionName + '()'), after: restTo.map(f => f.functionName + '()') };
  result.output = after.stdout.startsWith(before.stdout) ? after.stdout.slice(before.stdout.length)
    : before.stdout.startsWith(after.stdout) ? before.stdout.slice(after.stdout.length) : '';
  return result;
}
