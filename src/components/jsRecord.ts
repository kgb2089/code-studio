import { unable, type ConditionReader } from '../engines/js/condition';
import type { HeapBlock, TraceStep, TraceValue } from '../types/trace';

/** 기록에 남은 배열이나 객체. 조건은 이 묶음으로 같은 대상인지만 가리고, 안쪽은 필요할 때 읽는다. */
class Held { constructor(readonly value: TraceValue) {} }

/** 이미 받은 JavaScript 기록을 조건 계산이 읽을 수 있게 한다. 기록하지 않은 값은 없는 값으로 단정하지 않는다. */
export function readRecord(step: TraceStep): ConditionReader {
  const names = new Map([...step.globals, ...step.frames[step.frames.length - 1]?.locals ?? []].map(v => [v.name, v.value]));
  const live = (value: TraceValue): unknown => {
    if (value.kind === 'null') return value.type === 'null' ? null : undefined;
    if (value.kind === 'string') return typeof value.raw === 'string' && value.raw.length < 120 ? value.raw : unable('missing');
    switch (value.type) {
      case 'boolean': return value.display === 'true';
      case 'number': return Number(value.display);
      case 'bigint': return value.display.endsWith('n') ? BigInt(value.display.slice(0, -1)) : unable('missing');
      case 'getter': return unable('getter');
      case 'ellipsis': return unable('missing');
      default: return new Held(value);
    }
  };
  const address = (of: Held) => of.value.targetAddress ?? of.value.address;
  const block = (of: object): HeapBlock => step.heap.find(each => each.address === address(of as Held)) ?? unable('missing');
  const size = (found: HeapBlock) => found.dictSize ?? Number(/[[(](\d+)[\])]$/.exec(found.label)?.[1] ?? unable('missing'));
  const keyOf = (found: HeapBlock, key: string) => found.dictKeys?.find(each => each.id === 'str:' + key);
  return {
    name: name => { const value = names.get(name); return value ? live(value) : unable('name:' + name); },
    field(of, key) {
      const found = block(of);
      if (found.typeName === 'Map' || found.typeName === 'Set') return key === 'size' ? size(found) : unable('missing');
      if (found.items) {
        if (key === 'length') return size(found);
        if (!/^(?:0|[1-9]\d*)$/.test(key)) return unable('missing');
        const item = found.items[Number(key)]; return item ? live(item) : Number(key) >= size(found) ? undefined : unable('missing');
      }
      const known = keyOf(found, key), field = known ? found.fields![known.field] : found.dictKeys ? undefined : found.fields && Object.prototype.hasOwnProperty.call(found.fields, key) ? found.fields[key] : undefined;
      if (field) return live(field);
      // 클래스의 객체는 물려받은 속성이 있을 수 있고, 키가 많은 객체는 앞부분만 기록한다.
      return found.dictKeys && size(found) <= found.dictKeys.length ? undefined : unable('missing');
    },
    has(of, key) {
      const found = block(of);
      if (found.typeName === 'Map' || found.typeName === 'Set') return unable('missing');
      if (found.items) return /^(?:0|[1-9]\d*)$/.test(key) ? Number(key) < size(found) : unable('missing');
      if (keyOf(found, key) || (!found.dictKeys && Object.prototype.hasOwnProperty.call(found.fields ?? {}, key))) return true;
      return found.dictKeys && size(found) <= found.dictKeys.length ? false : unable('missing');
    },
    same: (a, b) => address(a as Held) && address(b as Held) ? address(a as Held) === address(b as Held) : unable('missing'),
  };
}
