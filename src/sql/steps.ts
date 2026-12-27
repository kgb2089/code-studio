import type { Cell, Report, Table } from './runner';
import { parseSelect, planStages, type Stage, type StageKind } from './query';

/** 조건을 확인한 행의 상태. NULL은 참이 아니므로 빠진다. */
export type Mark = 'keep' | 'drop' | 'null';
export interface Pair { left?: number; right?: number }
export interface Step {
  kind: StageKind;
  clause: string;
  /** 이 단계를 마친 뒤의 표 */
  table: Table;
  /** 조건을 보는 단계에서 행마다의 상태 */
  marks?: Mark[];
  groups?: { label: string; rows: Cell[][] }[];
  /** 짝을 하나씩 따라갈 수 있는 조인. pairs의 차례는 table의 행과 같다. */
  join?: { left: Table; right: Table; pairs: Pair[]; name: string };
  /** 앞 단계의 행 수 */
  before?: number;
}
/** 과정을 볼 질의. 볼 수 없으면 까닭을 돌려준다. */
export function planSql(sql: string): Stage[] | string {
  const parts = parseSelect(sql);
  return typeof parts === 'string' ? parts : planStages(parts);
}

const key = (row: readonly Cell[]) => JSON.stringify(row.map(cell => cell && cell.type + cell.text));
const show = (cell: Cell) => cell === null ? 'NULL' : cell.text;
export const markOf = (cell: Cell): Mark => cell === null ? 'null' : (parseFloat(cell.text) || 0) !== 0 ? 'keep' : 'drop';

/** 이은 결과의 행마다 왼쪽과 오른쪽의 어느 행에서 왔는지 찾는다. 행이 잘렸거나 찾을 수 없으면 undefined다. */
export function pairUp(left: Table, right: Table, joined: Table): { pairs: Pair[]; rows: Cell[][] } | undefined {
  const cut = left.columns.length;
  if (left.more || right.more || joined.more || joined.columns.length !== cut + right.columns.length) return;
  const waiting = new Map<string, number[]>(), pairs: Pair[] = [], rows: Cell[][] = [];
  joined.rows.forEach((row, i) => { const name = key(row); waiting.set(name, [...waiting.get(name) ?? [], i]); });
  const take = (row: Cell[], pair: Pair) => { const found = waiting.get(key(row))?.shift(); if (found === undefined) return false; pairs.push(pair); rows.push(row); return true; };
  const noLeft = left.columns.map((): Cell => null), noRight = right.columns.map((): Cell => null);
  left.rows.forEach((row, i) => {
    let any = false;
    right.rows.forEach((other, j) => { if (take([...row, ...other], { left: i, right: j })) any = true; });
    if (!any) take([...row, ...noRight], { left: i });
  });
  right.rows.forEach((other, j) => { take([...noLeft, ...other], { right: j }); });
  return rows.length === joined.rows.length ? { pairs, rows } : undefined;
}

/** 단계마다 실행한 결과를 화면에 보일 모양으로 바꾼다. */
export function buildSteps(stages: readonly Stage[], results: Report['then']): Step[] | string {
  const steps: Step[] = [];
  const failed = results.find(item => 'error' in item);
  if (failed && 'error' in failed) return failed.error;
  const tables = results as Table[], many = stages.some(stage => stage.kind === 'join');
  const name = (stage: Stage, columns: string[]) => many && stage.source ? columns.map(column => `${stage.source}.${column}`) : columns;
  let columns: string[] = [], current: Table = { columns: [], rows: [], more: false };
  stages.forEach((stage, i) => {
    const raw = tables[i], extra = stage.extra ?? 0, before = current.rows.length;
    if (stage.kind === 'table') {
      // 두 번째 표부터는 조인 단계에서 함께 보여 준다.
      if (steps.length) return;
      columns = name(stage, raw.columns); current = { ...raw, columns };
      steps.push({ kind: 'table', clause: stage.clause, table: current });
      return;
    }
    if (stage.kind === 'join') {
      const right = { ...tables[i - 1], columns: name(stage, tables[i - 1].columns) }, left = current;
      const all = raw.columns.length === left.columns.length + right.columns.length ? [...left.columns, ...right.columns] : raw.columns;
      const found = pairUp(left, right, raw);
      columns = all; current = { columns: all, rows: found?.rows ?? raw.rows, more: raw.more };
      steps.push({ kind: 'join', clause: stage.clause, table: current, before, ...(found ? { join: { left, right, pairs: found.pairs, name: stages[i - 1].clause } } : {}) });
      return;
    }
    const width = raw.columns.length - extra;
    if (stage.kind === 'where' || stage.kind === 'having') {
      const heads = stage.kind === 'where' && columns.length === width ? columns : raw.columns.slice(0, width);
      const marks = raw.rows.map(row => markOf(row[width])), rows = raw.rows.map(row => row.slice(0, width));
      steps.push({ kind: stage.kind, clause: stage.clause, table: { columns: heads, rows, more: raw.more }, marks, before: raw.rows.length });
      current = { columns: heads, rows: rows.filter((_, n) => marks[n] === 'keep'), more: raw.more };
      return;
    }
    if (stage.kind === 'group') {
      const groups = new Map<string, { label: string; rows: Cell[][] }>();
      for (const row of raw.rows) {
        const values = row.slice(width), id = key(values);
        if (!groups.has(id)) groups.set(id, { label: stage.keys!.map((text, n) => `${text} = ${show(values[n])}`).join(', ') || '전체', rows: [] });
        groups.get(id)!.rows.push(row.slice(0, width));
      }
      if (!groups.size && !stage.keys!.length) groups.set('', { label: '전체', rows: [] });
      const heads = columns.length === width ? columns : raw.columns.slice(0, width);
      steps.push({ kind: 'group', clause: stage.clause, table: { columns: heads, rows: raw.rows.map(row => row.slice(0, width)), more: raw.more }, groups: [...groups.values()], before: raw.rows.length });
      current = { columns: heads, rows: [...groups.values()].map(() => []), more: raw.more };
      return;
    }
    steps.push({ kind: stage.kind, clause: stage.clause, table: raw, ...(steps.length ? { before } : {}) });
    current = raw;
  });
  return steps;
}
