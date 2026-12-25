import type { TraceValue } from '../types/trace';
import { sameItem } from './pythonValues';

export interface ListDiff {
  indices: number[];
  summary: string;
  swap?: [number, number];
}

/** 앞뒤가 모두 일치하는 한 구간으로 설명할 수 있을 때만 추가·삭제 위치를 정한다. */
export function diffList(name: string, before: TraceValue, after: TraceValue): ListDiff | undefined {
  const old = before.items ?? [];
  const items = after.items ?? [];
  const from = before.listLength ?? old.length;
  const to = after.listLength ?? items.length;
  if (from !== to) {
    const adding = to > from;
    const [short, long] = adding ? [old, items] : [items, old];
    const size = '크기 ' + from + ' → ' + to;
    const unknown = { indices: [], summary: name + ' ' + size + ' (위치 미확정)' };
    if (old.length !== from || items.length !== to) return unknown;
    const count = long.length - short.length;
    let start = 0;
    let end = short.length;
    while (start < short.length && sameItem(short[start], long[start])) start++;
    while (end > 0 && sameItem(short[end - 1], long[end - 1 + count])) end--;
    if (start !== end) return unknown;
    const op = adding ? '추가' : '삭제';
    const detail = count === 1
      ? start + (adding ? '번에 ' : '번의 ') + long[start].display
      : start + '번부터 ' + count + '개';
    return {
      indices: adding ? Array.from({ length: count }, (_, i) => start + i) : [],
      summary: name + ' ' + detail + ' ' + op + ' (' + size + ')',
    };
  }
  const indices = items.flatMap((item, i) => old[i] && !sameItem(old[i], item) ? [i] : []);
  if (!indices.length) return;
  const [i, j] = indices;
  if (indices.length === 2 && sameItem(old[i], items[j]) && sameItem(old[j], items[i])) {
    return { indices, swap: [i, j], summary: name + '[' + i + '] ↔ ' + name + '[' + j + '] 교환' };
  }
  const summary = indices.slice(0, 3).map(index => {
    const prefix = name + '[' + index + '] ';
    const prev = old[index], next = items[index];
    if (prev.targetAddress !== next.targetAddress) return prefix + '참조 변경';
    return prefix + (prev.display === next.display ? '내용 변경' : prev.display + ' → ' + next.display);
  }).join(', ');
  return { indices, summary: summary + (indices.length > 3 ? ' 외 ' + (indices.length - 3) + '칸' : '') };
}
