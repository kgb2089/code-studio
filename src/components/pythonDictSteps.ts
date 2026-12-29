import { sameItem } from '../engines/pythonValues';
import type { Language } from '../types/ide';
import type { TraceStep, TraceValue, TraceVariable } from '../types/trace';
import { createReferenceTracker } from './pythonReferences';

type Change = '추가' | '수정' | '삭제' | '내부 변경' | '참조 변경';
export interface DictRow {
  id: string;
  label: string;
  value: TraceValue;
  old?: TraceValue;
  change?: Change;
}
export interface DictCard {
  name: string;
  /** JavaScript의 Map이면 'Map' */
  type?: string;
  number: number;
  size: number;
  rows: DictRow[];
  limited: boolean;
}
export interface DictStep {
  cards: DictCard[];
  numbers: Map<string, number>;
  notes: string[];
  changed: boolean;
}

function entries(value: TraceValue): DictRow[] {
  const fields = value.fields ?? {};
  // 이전 기록은 fields만 있었다. 새 기록은 문자열 변환이나 JS 속성 순서에 의존하지 않는다.
  const keys = value.dictKeys ?? Object.keys(fields).map(field => ({ id: field, field, label: field }));
  return keys.map(({ id, label, field }) => ({ id, label, value: fields[field] }));
}

function classify(old: TraceValue, value: TraceValue): Change {
  if (old.targetAddress && value.targetAddress && old.targetAddress !== value.targetAddress) return '참조 변경';
  if (old.targetAddress && old.targetAddress === value.targetAddress) return '내부 변경';
  return '수정';
}

function describe(subject: string, row: DictRow) {
  const key = subject + '[' + row.label + '] ';
  const { old, value, change } = row;
  if (change === '참조 변경') return key + change;
  if (!old) return key + change + ' ' + value.display;
  if (old.display === value.display) return key + change;
  return key + (change === '내부 변경' ? '내부 변경 ' : '') + old.display + ' → ' + value.display;
}

export function createDictTracker(language: Language = 'python') {
  const track = createReferenceTracker('dict', language);
  // 축약된 키 이름이 겹치면 추가 번호를 부여해서 같은 표 안의 행을 구분한다.
  const keyNumbers = new Map<string, number>();
  function distinguish(rows: DictRow[]) {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const row of rows) {
      if (seen.has(row.label)) repeated.add(row.label);
      seen.add(row.label);
    }
    for (const row of rows) {
      if (!repeated.has(row.label) && !keyNumbers.has(row.id)) continue;
      if (!keyNumbers.has(row.id)) keyNumbers.set(row.id, keyNumbers.size + 1);
      row.label += ' · 키 #' + keyNumbers.get(row.id);
    }
  }
  return (step: TraceStep, visible: TraceVariable[]): DictStep => {
    const { numbers, groups, notes } = track(step, visible);
    const cards: DictCard[] = [];
    let changed = false;
    for (const { name, subject, number, value, before } of groups) {
      const rows = entries(value);
      const size = value.dictSize ?? rows.length;
      const limited = size > rows.length;
      cards.push({ name, type: value.type, number, rows, size, limited });
      if (!before) {
        distinguish(rows);
        continue;
      }

      const oldRows = entries(before);
      const oldSize = before.dictSize ?? oldRows.length;
      const wasLimited = oldSize > oldRows.length;
      const oldById = new Map(oldRows.map(row => [row.id, row.value]));
      const reordered = rows.some((row, index) => oldRows[index]?.id !== row.id);
      for (const row of rows) {
        const old = oldById.get(row.id);
        oldById.delete(row.id);
        if (!old) {
          // 직전 기록이 잘렸다면 앞쪽 삭제로 처음 보이게 된 키일 수 있다.
          if (!wasLimited) row.change = '추가';
        } else if (!sameItem(old, row.value)) {
          row.old = old;
          row.change = classify(old, row.value);
        }
      }
      // 현재 기록이 완전할 때만 사라진 키의 삭제를 확정한다.
      if (!limited) {
        for (const row of oldRows) {
          if (oldById.has(row.id)) rows.push({ ...row, change: '삭제' });
        }
      }
      distinguish(rows);
      const updates = rows.filter(row => row.change);
      if (!updates.length && oldSize === size && !reordered) continue;
      changed = true;
      if ((limited || wasLimited) && oldSize !== size) notes.push(subject + ' 크기 ' + oldSize + ' → ' + size);
      if (!updates.length && reordered && oldSize === size) {
        notes.push(subject + (limited || wasLimited ? ' 기록된 키 목록 변경' : ' 키 순서 변경'));
      }
      for (const row of updates) notes.push(describe(subject, row));
    }
    return { cards, numbers, notes, changed };
  };
}
