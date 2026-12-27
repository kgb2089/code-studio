import type { LinkedStep } from '../components/linkedListSteps';
import type { TreeSnapshot } from '../components/treeSteps';
import type { Language } from '../types/ide';
import type { TraceStep, TraceValue, TraceVariable } from '../types/trace';
import type { Scene, SceneItem } from './records';

/** 추적 화면이 지금 보고 있는 단계 */
export interface SceneSource {
  step: TraceStep;
  previous?: TraceStep;
  total: number;
  text: string;
  tree?: TreeSnapshot;
  linked: LinkedStep;
  language: Language;
}
const show = { cells: 30, rows: 16, columns: 16, pairs: 25, items: 24, around: 4 };
const short = (text: string, limit = 80) => text.length > limit ? text.slice(0, limit - 1) + '…' : text;
/** 전역 위에 지금 함수의 지역 변수를 겹쳐, 코드에서 보이는 이름만 남긴다. */
const visible = (step: TraceStep) => new Map([...step.globals, ...step.frames.at(-1)?.locals ?? []].map((variable): [string, TraceVariable] => [variable.name, variable]));

function plainText(value: TraceValue, step: TraceStep): string {
  if (value.kind !== 'pointer') return short(value.display);
  const target = step.heap.find(block => block.address === value.targetAddress);
  if (target?.valueDisplay) return '→ ' + short(target.valueDisplay, 40);
  return value.targetAddress ? /^(?:0x|py_)/.test(value.display) ? '→ 다른 값' : short(value.display) : value.display;
}
const isRow = (value: TraceValue) => value.kind === 'array' && !!value.items;
const plainItems = (value: TraceValue) => (value.items ?? []).filter(item => item.type !== 'ellipsis');

function itemOf({ name, value }: TraceVariable, before: TraceValue | undefined, step: TraceStep, previous?: TraceStep): SceneItem {
  const text = (item: TraceValue) => plainText(item, step), old = (item?: TraceValue) => item && previous ? plainText(item, previous) : undefined;
  const items = plainItems(value);
  if (isRow(value) && items.length && items.every(isRow)) {
    const rows = items.slice(0, show.rows).map(row => plainItems(row).slice(0, show.columns).map(text)), marks: [number, number][] = [], was = before && isRow(before) ? plainItems(before) : undefined;
    if (was) rows.forEach((row, r) => row.forEach((cell, c) => { const from = old(plainItems(was[r] ?? { kind: 'array', type: '', display: '' })[c]); if (from !== undefined && from !== cell) marks.push([r, c]); }));
    const { matrix } = value;
    return { kind: 'grid', name, rows, marks, more: items.length > show.rows || (value.listLength ?? 0) > items.length || items.some(row => (row.items?.length ?? 0) > show.columns) || !!matrix && (matrix.rows > rows.length || matrix.columns > (rows[0]?.length ?? 0)) };
  }
  if (isRow(value)) {
    const cells = items.slice(0, show.cells).map(text), was = before && isRow(before) ? plainItems(before) : undefined;
    // 앞에서 빠지면 모든 칸이 밀린다. 길이가 줄었을 때는 칸을 표시하지 않는다.
    const marks = was && was.length <= items.length ? cells.flatMap((cell, i) => old(was[i]) !== cell ? [i] : []) : [];
    const hidden = value.items!.find(item => item.type === 'ellipsis')?.display.match(/\d+/)?.[0];
    return { kind: 'cells', name, items: cells, marks, more: (value.listLength ?? items.length + Number(hidden ?? 0)) - cells.length };
  }
  const fields = value.fields ?? value.localNode?.fields;
  if (fields) {
    const keys = value.dictKeys ?? Object.keys(fields).map(field => ({ label: field, field })), was = before?.fields ?? before?.localNode?.fields;
    const rows = keys.slice(0, show.pairs).map(({ label, field }): [string, string] => [short(label, 60), text(fields[field])]);
    const marks = was ? keys.slice(0, show.pairs).flatMap(({ field }, i) => old(was[field]) !== rows[i][1] ? [i] : []) : [];
    return { kind: 'pairs', name, rows, marks, more: (value.dictSize ?? keys.length) - rows.length };
  }
  const now = text(value), then = old(before);
  return { kind: 'value', name, text: now, ...(then !== undefined && then !== now ? { changed: true } : {}) };
}

/** 지금 단계에서 보이는 값만 글자로 옮긴다. 주소와 추적 기록은 담지 않는다. */
export function captureScene({ step, previous, total, text, tree, linked, language }: SceneSource, code: string, file: string): Scene {
  const variables = visible(step), before = previous?.frames.at(-1)?.functionName === step.frames.at(-1)?.functionName ? visible(previous!) : new Map<string, TraceVariable>();
  const items: SceneItem[] = [];
  const nodes = new Set([...step.heap.filter(block => block.treeNode || block.linkKind).map(block => block.address)]);
  if (tree?.nodes.length) items.push({ kind: 'tree', name: '트리', ...(tree.root === undefined ? {} : { root: tree.root }),
    nodes: tree.nodes.map(({ id, value, left, right, changed }) => ({ id, text: short(value, 20), ...(left === undefined ? {} : { left }), ...(right === undefined ? {} : { right }), ...(changed || id === tree.active ? { mark: true } : {}) })) });
  for (const chain of linked.chains) if (chain.nodes.length) items.push({ kind: 'chain', name: chain.primary ? 'head' : chain.nodes[0].names[0] ?? '다른 노드',
    items: chain.nodes.map(node => short(node.block.valueDisplay ?? '?', 40)), marks: chain.nodes.flatMap((node, i) => node.changes.length ? [i] : []), end: chain.end.replace(/\s*0x[0-9a-f]+/g, '') });
  const drawn = items.length > 0;
  for (const variable of variables.values()) {
    // 그림으로 그린 노드를 가리키는 변수는 어떤 값인지만 적는다.
    if (items.length >= show.items) break;
    items.push(itemOf(variable, before.get(variable.name)?.value, step, previous));
    if (drawn && variable.value.targetAddress && nodes.has(variable.value.targetAddress)) { const item = items.at(-1)!; if (item.kind === 'pairs') items[items.length - 1] = { kind: 'value', name: variable.name, text: plainText({ ...variable.value, kind: 'pointer' }, step) }; }
  }
  const lines = code.split(/\r\n?|\n/), from = Math.max(1, Math.min(step.line, lines.length) - show.around);
  const calls = step.frames.map(frame => frame.functionName === '<전역>' ? '전역' : frame.functionName + '()');
  const names = calls.length > 8 ? [calls[0], `… ${calls.length - 7}개`, ...calls.slice(-6)] : calls;
  const output = step.stdout.trimEnd().split('\n').slice(-6).join('\n').slice(-600);
  return { language, file, step: step.index + 1, total, line: step.line, text: short(text.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '').replace(/→ 0x[0-9a-f]+/g, '→ (주소)'), 300), from, code: lines.slice(from - 1, step.line + show.around).map(line => line.slice(0, 400)), calls: names, items, ...(output ? { output } : {}) };
}
