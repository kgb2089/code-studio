import type { DictKey, HeapBlock, TraceValue } from '../../types/trace';
import { builtinName } from './events';
import { inspect, quoted } from './inspect';

const cut = (text: string, limit: number) => text.length > limit ? text.slice(0, limit - 3) + '...' : text;
/** 비공개 필드는 클래스 안에서만 읽을 수 있어 클래스마다 읽는 함수를 받아 둔다. */
export interface PrivateFields { names: string[]; read(of: object, index: number): [unknown] | 0 | undefined }

const isArray = (value: object): value is unknown[] => Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView));
const isError = (value: object) => value instanceof Error || Object.prototype.toString.call(value) === '[object Error]';
const classOf = (value: object): Function | undefined => {
  for (let at: object | null = value; at; at = Object.getPrototypeOf(at)) { const found = Object.getOwnPropertyDescriptor(at, 'constructor')?.value; if (typeof found === 'function') return found; }
};
const isPlain = (value: object) => { const parent = Object.getPrototypeOf(value); return parent === null || parent === Object.prototype; };
/** 코드가 만든 클래스가 아니라 언어나 모듈에 들어 있는 값. 속을 열지 않고 한 줄로만 보여 준다. */
const isOpaque = (value: object) => {
  const made = classOf(value); if (made && Object.prototype.hasOwnProperty.call(made, builtinName)) return true;
  return !isArray(value) && (isError(value) || (/^\[object (?!Object|Map|Set|Array)/.test(Object.prototype.toString.call(value)) && !Object.prototype.hasOwnProperty.call(value, Symbol.toStringTag) && isNative(made)));
};
const isNative = (made?: Function) => !!made && /\{\s*\[native code\]\s*\}\s*$/.test(Function.prototype.toString.call(made));

/** 사용자의 코드를 부르지 않고 한 줄로 줄여 적는다. */
export function preview(value: unknown, limit = 56, depth = 0): string {
  if (typeof value === 'string') return cut(quoted(value), limit);
  if (typeof value === 'function') return `ƒ ${functionName(value)}`;
  if (value === null || typeof value !== 'object') return cut(inspect(value), limit);
  if (isOpaque(value)) return cut(opaqueText(value), limit);
  if (depth >= 3) return '...';
  const each = (one: unknown) => preview(one, limit, depth + 1), parts: string[] = [];
  let size = 0, marks = ['{', '}'];
  if (isArray(value)) { size = value.length; marks = ['[', ']']; for (let i = 0; i < Math.min(size, 40); i++) parts.push(i in value ? each(value[i]) : '빈 칸'); }
  else if (value instanceof Map) { size = value.size; marks = ['Map{', '}']; for (const [key, one] of value) { if (parts.length === 25) break; parts.push(`${each(key)} => ${each(one)}`); } }
  else if (value instanceof Set) { size = value.size; marks = ['Set{', '}']; for (const one of value) { if (parts.length === 40) break; parts.push(each(one)); } }
  else if (isPlain(value)) { const keys = Object.keys(value); size = keys.length; for (const key of keys.slice(0, 25)) { const found = Object.getOwnPropertyDescriptor(value, key)!; parts.push(`${/^(?:[\p{L}_$][\p{L}\p{N}_$]*|0|[1-9]\d{0,14})$/u.test(key) ? key : quoted(key)}: ${'value' in found ? each(found.value) : '[getter]'}`); } }
  else return `<${classOf(value)?.name || 'Object'}>`;
  if (size > parts.length) parts.push('...');
  return cut(marks[0] + parts.join(', ') + marks[1], limit);
}
const functionName = (value: Function) => { const found = Object.getOwnPropertyDescriptor(value, 'name')?.value; return typeof found === 'string' && found ? found : '익명 함수'; };
function opaqueText(value: object): string {
  const mark = classOf(value), name = mark && (Object.getOwnPropertyDescriptor(mark, builtinName)?.value as string | undefined);
  if (name) return `<${name}>`;
  if (isError(value)) { const read = (key: string) => { for (let at: object | null = value; at; at = Object.getPrototypeOf(at)) { const found = Object.getOwnPropertyDescriptor(at, key); if (found) return String(found.value ?? ''); } return ''; }; return `${read('name') || 'Error'}${read('message') ? ': ' + read('message') : ''}`; }
  return inspect(value, { depth: 0 }).split('\n')[0];
}
/** 1, 2처럼 배열의 번호로도 쓰는 키는 따옴표 없이 적는다. */
const keyLabel = (key: string) => /^(?:0|[1-9]\d{0,14})$/.test(key) ? key : cut(quoted(key), 120);

/** 값과 객체 사이의 연결을 추적 화면이 쓰는 모양으로 옮긴다. 같은 객체는 실행이 끝날 때까지 같은 번호를 쓴다. */
export function createSerializer() {
  const numbers = new WeakMap<object, number>(), privates = new WeakMap<Function, PrivateFields>();
  let serial = 0, heap = new Map<string, HeapBlock>(), links = new Set<object>(), waiting: object[] = [];
  const idOf = (value: object) => { let id = numbers.get(value); if (!id) numbers.set(value, id = ++serial); return `js_${id}`; };
  const hidden = (value: object) => {
    const found: [string, unknown][] = [];
    for (let at: object | null = Object.getPrototypeOf(value); at; at = Object.getPrototypeOf(at)) {
      const fields = privates.get(Object.getOwnPropertyDescriptor(at, 'constructor')?.value);
      if (fields) fields.names.forEach((name, i) => { try { const one = fields.read(value, i); if (one) found.push([name, one[0]]); } catch { /* 아직 만들지 않은 필드 */ } });
    }
    return found;
  };
  /** 접근자를 부르지 않고 속성을 읽는다. */
  const ownFields = (value: object, limit: number): [string, unknown, boolean][] => Object.keys(value).slice(0, limit).map(key => { const found = Object.getOwnPropertyDescriptor(value, key); return [key, found?.value, !!found && !('value' in found)]; });
  const getter: TraceValue = { kind: 'primitive', type: 'getter', display: '[getter]' };
  const follow = (value: unknown) => { if (value !== null && typeof value === 'object' && !links.has(value) && links.size < 48) { links.add(value); waiting.push(value); } };

  function write(value: unknown, depth: number, seen: readonly object[]): TraceValue {
    switch (typeof value) {
      case 'undefined': return { kind: 'null', type: 'undefined', display: 'undefined' };
      case 'boolean': return { kind: 'primitive', type: 'boolean', display: String(value), raw: value };
      case 'number': { const display = Object.is(value, -0) ? '-0' : String(value); return { kind: 'primitive', type: 'number', display, raw: Number.isFinite(value) ? value : display }; }
      case 'string': return { kind: 'string', type: 'string', display: cut(quoted(value), 48), raw: value.slice(0, 120) };
      case 'function': return { kind: 'primitive', type: 'function', display: `ƒ ${functionName(value)}` };
      case 'object': break;
      default: return { kind: 'primitive', type: typeof value, display: cut(inspect(value), 120) };
    }
    if (value === null) return { kind: 'null', type: 'null', display: 'null', raw: null };
    const of: object = value, title = classOf(of)?.name || 'Object';
    if (isOpaque(of)) return { kind: 'primitive', type: title, display: preview(of, 60) };
    const address = idOf(of), place = { address, targetAddress: address };
    if (depth > 2 || seen.includes(of)) return { kind: 'pointer', type: isArray(of) ? 'Array' : title, display: `ref(${title})`, targetAddress: address };
    const inside = [...seen, of], next = (one: unknown) => write(one, depth + 1, inside);
    if (isArray(of)) {
      const items = Array.from({ length: Math.min(40, of.length) }, (_, i): TraceValue => i in of ? next(of[i]) : { kind: 'null', type: 'empty', display: '빈 칸' });
      heap.set(address, { address, label: `${title}[${of.length}]`, kind: 'array', typeName: 'Array', items });
      return { kind: 'array', type: 'Array', display: preview(of), listLength: of.length, items, ...place };
    }
    if (of instanceof Set) {
      const items: TraceValue[] = []; for (const one of of) { if (items.length === 30) break; items.push(next(one)); }
      heap.set(address, { address, label: `Set(${of.size})`, kind: 'array', typeName: 'Set', items });
      return { kind: 'array', type: 'Set', display: preview(of), items, ...place };
    }
    const pairs = (type: string, size: number, rows: { id: string; label: string; field: string; value: TraceValue }[]): TraceValue => {
      const fields: Record<string, TraceValue> = {}, dictKeys: DictKey[] = [];
      for (const row of rows) { let { field } = row; while (Object.prototype.hasOwnProperty.call(fields, field)) field += '#'; Object.defineProperty(fields, field, { value: row.value, enumerable: true, configurable: true, writable: true }); dictKeys.push({ id: row.id, label: row.label, field }); }
      heap.set(address, { address, label: `${type}(${size})`, kind: 'object', typeName: type, fields, dictKeys, dictSize: size });
      return { kind: 'object', type, display: preview(of), fields, dictKeys, dictSize: size, ...place };
    };
    if (of instanceof Map) {
      const rows: Parameters<typeof pairs>[2] = [];
      for (const [key, one] of of) {
        if (rows.length === 25) break;
        const id = typeof key === 'string' && key.length <= 120 ? `str:${key}` : typeof key === 'number' ? `num:${key}` : typeof key === 'boolean' ? `bool:${key}` : key === null || key === undefined ? `null:${key}` : typeof key === 'object' || typeof key === 'function' ? `key_${idOf(key)}` : `other:${preview(key, 120)}`;
        rows.push({ id, label: preview(key, 120), field: typeof key === 'string' && key.length <= 120 ? key : preview(key, 120), value: next(one) });
      }
      return pairs('Map', of.size, rows);
    }
    const plain = isPlain(of), own = Object.prototype.hasOwnProperty, keys = Object.keys(of);
    const has = (...names: string[]) => names.some(name => own.call(of, name));
    // 클래스 없이 { value, next }로 만든 노드도 연결 리스트와 트리로 보여 준다.
    if (plain && !(has('next') && has('val', 'value', 'data', 'key', 'prev')) && !(has('left') && has('right'))) {
      return pairs('Object', keys.length, ownFields(of, 25).map(([key, one, computed]) => ({ id: `str:${key}`, label: keyLabel(key), field: key, value: computed ? getter : next(one) })));
    }
    const fields: Record<string, TraceValue> = {}, at: Record<string, string | null> = { next: null, prev: null, left: null, right: null };
    let shown: string | undefined;
    for (const [key, one, computed] of [...ownFields(of, 16), ...hidden(of).map(([name, one]): [string, unknown, boolean] => [name, one, false])]) {
      const name = key.replace(/^[#_]/, ''), field = computed ? getter : next(one);
      Object.defineProperty(fields, key, { value: field, enumerable: true, configurable: true, writable: true });
      if (/^(?:val|value|data|key)$/.test(name)) shown = field.display;
      if (name in at && Object.prototype.hasOwnProperty.call(at, name) && one !== null && typeof one === 'object') { at[name] = idOf(one); if (name !== 'prev') follow(one); }
    }
    const linked = (name: string) => own.call(fields, name) ? fields[name] : own.call(fields, '_' + name) ? fields['_' + name] : own.call(fields, '#' + name) ? fields['#' + name] : undefined;
    const sides = [linked('left'), linked('right')];
    heap.set(address, { address, label: title, kind: 'struct', typeName: title, fields, ...(linked('next') && linked('next')!.type !== 'function' ? { linkKind: linked('prev') ? 'double' : 'single' } : {}),
      nextAddress: at.next, prevAddress: at.prev, leftAddress: at.left, rightAddress: at.right,
      treeNode: sides.some(side => side && (side.kind === 'pointer' || side.kind === 'null')) && (shown !== undefined || sides.every(Boolean)), valueDisplay: shown ?? title });
    return { kind: 'pointer', type: title, display: shown !== undefined ? `${title}(${shown})` : `${title}@heap`, ...place };
  }
  return {
    /** 한 단계를 적기 시작한다. */
    start() { heap = new Map(); links = new Set(); waiting = []; },
    value: (value: unknown) => write(value, 0, []),
    /** 줄여 적은 노드의 다음과 자식을 이어서 옮기고, 이 단계에서 본 객체를 돌려준다. */
    heap(): HeapBlock[] { for (let i = 0; i < waiting.length; i++) if (!heap.has(idOf(waiting[i]))) write(waiting[i], 2, []); return [...heap.values()]; },
    addPrivate(made: Function, fields: PrivateFields) { privates.set(made, fields); },
    hidden,
  };
}
