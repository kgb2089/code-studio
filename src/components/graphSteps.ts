import { isDictType, isListType } from '../engines/pythonValues';
import type { TraceValue, TraceVariable } from '../types/trace';

interface Arc { from: string; to: string; weight?: string }
export interface GraphEdge extends Arc { both: boolean }
export interface GraphSnapshot {
  name: string;
  labels: string[];
  edges: GraphEdge[];
  current?: string;
  currentName?: string;
  visited: Set<string>;
  order: string[];
  distances: Map<string, string>;
  limited: boolean;
  convention?: string;
}

const MAX_NODES = 12;
const MAX_EDGES = 48;

// Python의 따옴표까지 포함한 표현을 공통으로 사용한다. 문자열 '1'과 정수 1을 구별한다.
function label(value?: TraceValue): string | undefined {
  if (!value || !['string','primitive','null'].includes(value.kind) || value.type === 'ellipsis') return;
  if (value.display.endsWith('...')) return;
  return value.display;
}

function entries(value: TraceValue): [string, TraceValue][] {
  const fields = value.fields ?? {};
  if (!value.dictKeys) return Object.entries(fields);
  return value.dictKeys.filter(k => /^(str|int|float|bool|NoneType|num|null):/.test(k.id))
    .map(k => [k.label, fields[k.field]]);
}

// 반대 방향도 같은 비용으로 존재하는 두 간선만 한 쌍으로 합친다.
function mergeEdges(arcs: Arc[]): GraphEdge[] {
  const used = new Set<number>();
  const result: GraphEdge[] = [];
  for (let i = 0; i < arcs.length && result.length <= MAX_EDGES; i++) {
    if (used.has(i)) continue;
    const a = arcs[i];
    const back = a.from === a.to ? -1 : arcs.findIndex((b, j) =>
      j > i && !used.has(j) && a.from === b.to && a.to === b.from && a.weight === b.weight);
    if (back >= 0) used.add(back);
    result.push({ ...a, both: back >= 0 });
  }
  return result;
}

function topology(variable: TraceVariable, inf?: number) {
  const { name, value } = variable;
  const labels = new Set<string>();
  const arcs: Arc[] = [];
  let limited = false;
  let convention: string | undefined;
  const matrix = value.matrix;
  if (matrix) {
    if (matrix.rows !== matrix.columns || !matrix.rows || !value.items) return;
    const weighted = /^(w|weight|weights|cost)$/i.test(name);
    const count = Math.min(MAX_NODES, matrix.rows, value.items.length);
    limited = matrix.rows > count;
    const weightedZero = weighted && inf !== undefined;
    convention = weightedZero ? 'INF=' + inf + ' 제외 · 대각선 밖의 0도 비용' : '0은 간선 없음';
    for (let i = 0; i < count; i++) labels.add(String(i));
    const showWeight = weighted || value.items.some(row =>
      row.items?.some(cell => Number(cell.display) !== 0 && Number(cell.display) !== 1 && Number(cell.display) !== inf));
    for (let i = 0; i < count; i++) {
      const row = value.items[i].items;
      if (!row || row.length < count) return;
      for (let j = 0; j < count; j++) {
        const w = Number(row[j].display);
        if (!Number.isFinite(w) || w === inf || (w === 0 && (!weightedZero || i === j))) continue;
        arcs.push({from: String(i), to: String(j), weight: showWeight ? row[j].display : undefined});
      }
    }
  } else {
    if (!isDictType(value.type) || !value.fields) return;
    // JavaScript 객체의 키는 모두 글자다. 이웃을 '1'로 적어도 키 1과 같은 정점이다.
    const plain = (text?: string) => value.type === 'Object' ? text?.replace(/^'(0|[1-9]\d*)'$/, '$1') : text;
    const pairs = entries(value);
    if (!pairs.length || pairs.some(([,row]) => row.kind !== 'array' || !row.items)) return;
    for (const [key] of pairs.slice(0, MAX_NODES)) labels.add(key);
    limited = (value.dictSize ?? pairs.length) > labels.size;
    for (const [from, row] of pairs.slice(0, MAX_NODES)) {
      if ((row.listLength ?? 0) > row.items!.length) limited = true;
      for (const item of row.items!) {
        const pair = item.items;
        const to = plain(label(pair ? pair[0] : item));
        const weight = pair ? label(pair[1]) : undefined;
        if (to === undefined || (pair && (pair.length !== 2 || weight === undefined))) {
          limited = true;
          continue;
        }
        if (!labels.has(to) && labels.size >= MAX_NODES) {
          limited = true;
          continue;
        }
        labels.add(to);
        arcs.push({from, to, weight});
      }
    }
  }
  const edges = mergeEdges(arcs);
  return { name, labels: [...labels], edges: edges.slice(0, MAX_EDGES),
    limited: limited || edges.length > MAX_EDGES, convention };
}

type History = { visited: Set<string>; order: string[]; unknown: boolean; signature: string };

// C의 단순한 정수 상수만 읽는다. 매크로 식과 사용자 코드는 평가하지 않는다.
function literalInfinity(code: string) {
  const clean = code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');
  const defs = clean.match(/^[ \t]*#[ \t]*(?:define|undef)[ \t]+INF\b.*$/gm) ?? [];
  const n = defs.length === 1 && defs[0].match(/\bINF[ \t]+\(?([1-9]\d*)\)?[ \t]*$/)?.[1];
  return n && Number.isSafeInteger(Number(n)) ? Number(n) : undefined;
}

export function createGraphTracker(code: string) {
  const macro = literalInfinity(code);
  let previous = new Map<string, History>();
  return (variables: TraceVariable[]) => {
    const next = new Map<string, History>();
    const graphs: GraphSnapshot[] = [];
    let changed = false;
    const find = (pattern: RegExp) => variables.find(v => pattern.test(v.name));
    for (const variable of variables) {
      const {name, value} = variable;
      const c = !!value.matrix;
      if (!(c ? /^(graph|adj|g|w|weight|weights|cost)$/i : /^(graph|adj|g)$/i).test(name)) continue;
      const infValue = Number(find(/^INF$/)?.value.display);
      const inf = Number.isFinite(infValue) && infValue > 0 ? infValue : c ? macro : undefined;
      const base = topology(variable, inf);
      if (!base) continue;
      const key = [value.address ?? name, variable.firstSeenStep, c ? name : ''].join(':');
      if (next.has(key)) continue;
      const history = previous.get(key);
      const known = new Set(base.labels);
      const currentVar = find(/^(current|curr|cur|node)$/i) ?? find(/^u$/i);
      const current = label(currentVar?.value);
      const distances = new Map<string, string>();
      const dist = find(/^(dist|distance)$/i)?.value ?? variables.find(v =>
        /^d$/i.test(v.name) && (v.value.items || v.value.fields))?.value;
      if (dist) {
        const pairs = dist.fields ? entries(dist) : (dist.items ?? []).map((v,i): [string,TraceValue] => [String(i),v]);
        for (const [id,d] of pairs) {
          if (known.has(id) && label(d) !== undefined) distances.set(id,
            d.display === 'inf' || d.display === 'Infinity' || (inf !== undefined && Number(d.display) === inf) ? '∞' : d.display);
        }
      }

      const visited = new Set<string>();
      const flags = find(/^(visited|vis|seen|used)$/i)?.value;
      if (flags?.items) {
        const byIndex = c || (isListType(flags.type) && flags.items.every(v => /^bool(?:ean)?$/.test(v.type)));
        flags.items.forEach((item,i) => {
          const id = byIndex ? String(i) : label(item);
          if (id !== undefined && known.has(id) && (!byIndex || !['0','False','false'].includes(item.display))) visited.add(id);
        });
      } else if (flags?.fields) {
        for (const [id,v] of entries(flags)) if (known.has(id) && ['True','true','1'].includes(v.display)) visited.add(id);
      }

      // 파이썬 order와 C의 선형 큐에서 실제로 꺼낸 앞부분만 방문 순서로 사용한다.
      const sequence = !c ? find(/^order$/i)?.value : undefined;
      let explicit = sequence && (isListType(sequence.type) || sequence.type === 'tuple') ? sequence.items : undefined;
      if (explicit && (sequence?.listLength ?? 0) > explicit.length) base.limited = true;
      if (c && dist && !flags) {
        const q = find(/^(q|queue)$/i)?.value.items;
        const head = Number(find(/^head$/i)?.value.display);
        const tail = Number(find(/^tail$/i)?.value.display);
        if (q && Number.isInteger(head) && Number.isInteger(tail) && head >= 0 && head <= tail && tail <= q.length) {
          explicit = q.slice(0,head);
        }
      }
      let order: string[] = [];
      let unknown = false;
      if (explicit) {
        for (const item of explicit) {
          const id = label(item);
          if (id === undefined || !known.has(id)) {
            unknown = true;
            continue;
          }
          order.push(id);
          visited.add(id);
        }
      } else if (visited.size) {
        // 집합의 나열 순서나 여러 플래그가 한 번에 켜진 순서를 방문 순서로 추측하지 않는다.
        const added = [...visited].filter(id => !history?.visited.has(id));
        unknown = !!history?.unknown || added.length > 1 ||
          !!history?.order.some(id => !visited.has(id));
        if (!unknown) order = [...(history?.order ?? []), ...added];
      }
      if (unknown) order = [];
      const graph = { ...base, current: current && known.has(current) ? current : undefined,
        currentName: currentVar?.name, visited, order, distances };
      const signature = JSON.stringify([base, graph.current, [...visited], order, [...distances]]);
      if (history?.signature !== signature) changed = true;
      next.set(key, {visited, order, unknown, signature});
      graphs.push(graph);
    }
    if (previous.size !== next.size) changed = true;
    previous = next;
    return { graphs, changed };
  };
}
