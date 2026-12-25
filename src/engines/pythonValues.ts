import type { TraceValue } from '../types/trace';

export function listId(value?: TraceValue) {
  return value?.type === 'list' && value.kind === 'array' ? value.address : undefined;
}

export function dictId(value?: TraceValue) {
  return value?.type === 'dict' && value.kind === 'object' ? value.address : undefined;
}

// 이미 직렬화된 범위만 비교한다. 순환 경로는 targetAddress를 가진 말단 참조로 끝난다.
export function sameItem(a: TraceValue, b: TraceValue): boolean {
  if (a.kind !== b.kind || a.type !== b.type || a.targetAddress !== b.targetAddress ||
      a.address !== b.address || a.listLength !== b.listLength) return false;
  if (a.dictKeys && b.dictKeys && a.fields && b.fields) {
    return a.dictSize === b.dictSize && a.dictKeys.length === b.dictKeys.length &&
      a.dictKeys.every((key, index) => {
        const other = b.dictKeys![index];
        return key.id === other.id && sameItem(a.fields![key.field], b.fields![other.field]);
      });
  }
  if (a.items && b.items) {
    return a.items.length === b.items.length && a.items.every((item, i) => sameItem(item, b.items![i]));
  }
  return a.raw === b.raw && a.display === b.display;
}
