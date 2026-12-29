import { createReferenceTracker } from './pythonReferences';
import { diffList, type ListDiff } from '../engines/pythonLists';
import type { Language } from '../types/ide';
import type { TraceStep, TraceValue, TraceVariable } from '../types/trace';

export function is2DArray(items: TraceValue[]): boolean {
  return (
    items.length > 0 &&
    items.length <= 16 &&
    items.every((row) => row.kind === 'array' && Array.isArray(row.items))
  );
}

export interface ListStep {
  numbers: Map<string, number>;
  diffs: Map<string, ListDiff>;
  notes: string[];
  cells: Map<string, Map<string, string>>;
}

export function createListTracker(language: Language = 'python') {
  const track = createReferenceTracker('list', language);
  return (step: TraceStep, visible: TraceVariable[], managed?: Set<string>): ListStep => {
    const { numbers, notes, groups } = track(step, visible);
    const diffs = new Map<string, ListDiff>();
    const cells = new Map<string, Map<string, string>>();
    for (const { id, name, value, before, subject } of groups) {
      if (!before || managed?.has(id)) continue;
      const diff = diffList(subject, before, value);
      if (!diff) continue;
      diffs.set(id, diff);
      // 같은 내부 리스트에서 바뀐 칸만 비교한다. 다른 행으로 갈아 끼운 경우에는 참조 변경이다.
      const changes = new Map<string, string>();
      const details: string[] = [];
      if (value.items && is2DArray(value.items) && value.items.length === before.items?.length) {
        for (const r of diff.indices) {
          const row = value.items[r], oldRow = before.items![r];
          const prefix = subject + '[' + r + ']';
          if (row.address !== oldRow.address || !oldRow.items) {
            details.push(prefix + ' 참조 변경');
            continue;
          }
          const rowDiff = diffList(prefix, oldRow, row);
          if (!rowDiff) continue;
          details.push(rowDiff.summary);
          for (const c of rowDiff.indices) {
            const next = row.items![c].display;
            const old = oldRow.items[c];
            const text = oldRow.items.length !== row.items!.length ? next + ' 추가' :
              old.targetAddress !== row.items![c].targetAddress ? '참조 변경' :
              old.display === next ? '내용 변경' : old.display + ' → ' + next;
            changes.set(r + ',' + c, prefix + '[' + c + '] ' + text);
          }
        }
      }
      if (changes.size) cells.set(name, changes);
      notes.push(details.length && !diff.swap ? details.slice(0, 3).join(', ') : diff.summary);
    }
    return { numbers, notes, diffs, cells };
  };
}
