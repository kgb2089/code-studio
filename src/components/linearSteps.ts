import type { TraceStep, TraceVariable, TraceValue } from '../types/trace';
import { isListType, sameItem } from '../engines/pythonValues';

export interface ArrayEntry {
  names: string[];
  variable: TraceVariable;
  indices?: number[];
  linear?: LinearState;
}

export interface LinearState {
  kind: '스택' | '큐' | '원형 큐' | '덱';
  count: number;
  capacity?: number;
  front?: number;
  headTail?: boolean;
  rear?: number;
  top?: number;
  ring: boolean;
  warning?: string;
  indices: number[];
  items: TraceValue[];
}

export interface LinearChange {
  text: string;
  highlights: number[];
  mutation: boolean;
}

const stackName = /^(stack|stk|st)$/i;
const queueName = /^(queue|q|dq|deque|buf)$/i;

// 클래스 예제의 self와 cq가 같은 버퍼를 공유해도 물리 배열 하나만 투영한다.
export function ringBuffers(step: TraceStep, vars: TraceVariable[]) {
  const buffers = new Map<string, { entry: ArrayEntry; counters: Map<string, number> }>();
  for (const block of step.heap) {
    const f = block.fields;
    if (block.kind !== 'struct' || !isListType(f?.buf?.type) || !f?.buf || !f.buf.items || !f.buf.address) continue;
    const counters = new Map<string, number>();
    for (const key of ['front', 'rear', 'count', 'cnt']) {
      if (/^(?:int|number)$/.test(f[key]?.type ?? '') && Number.isSafeInteger(f[key].raw)) counters.set(key, Number(f[key].raw));
    }
    if (!counters.has('front') || !counters.has('rear') || counters.size < 3) continue;
    const names = vars.filter(v => v.value.targetAddress === block.address).map(v => v.name + '.buf');
    if (names.length) buffers.set(f.buf.address, { entry: { names, variable: {name:names[0], value:f.buf} }, counters });
  }
  return buffers;
}

/** 화면에 보일 순서와 원본 인덱스를 함께 계산한다. 원본 변수는 변경하지 않는다. */
export function projectLinear(entry: ArrayEntry, counters: Map<string, number>, objectBuffer = false): ArrayEntry {
  const { names, variable } = entry;
  const { value } = variable;
  const raw = value.items ?? [];
  const cLength = /^(?:int|double)\[(\d+)\]$/.exec(value.type);
  const fixed = !!cLength || objectBuffer;
  if (!fixed && !isListType(value.type) && value.type !== 'deque') return entry;
  const stack = names.some(n => stackName.test(n));
  const deque = names.some(n => /^(dq|deque)$/i.test(n)) ||
    (value.type === 'deque' && !names.some(n => /^(q|queue)$/i.test(n)));
  if (!objectBuffer && !stack && !deque && !names.some(n => queueName.test(n) && (fixed || n !== 'buf'))) return entry;
  const capacity = cLength ? Number(cLength[1]) : objectBuffer ? value.listLength ?? raw.length : value.maxLength;
  const length = value.listLength ?? raw.length;
  const headTail = fixed && !stack && !counters.has('front') && !counters.has('rear');
  const front = fixed ? counters.get(headTail ? 'head' : 'front') : 0;
  const rear = fixed ? counters.get(headTail ? 'tail' : 'rear') : length;
  const top = fixed ? counters.get('top') : length - 1;
  const size = fixed ? counters.get('count') ?? counters.get('cnt') : undefined;
  if (fixed && (stack ? top === undefined : front === undefined || rear === undefined)) return entry;
  const ring = !stack && size !== undefined;
  const count = stack ? top! + 1 : size ?? rear! - front!;
  const start = stack ? 0 : front!;
  let warning: string | undefined;
  if (fixed && (count < 0 || count > capacity! || start < 0 || start > capacity! ||
      (!stack && (rear! < 0 || rear! > capacity! || (ring && (start === capacity || rear === capacity)))))) {
    warning = '인덱스 또는 개수가 범위를 벗어남 · 사용 구간 미확정';
  } else if (ring && (start + count) % capacity! !== rear) {
    warning = 'front·rear·개수 불일치 · 사용 구간 미확정';
  }
  const items: TraceValue[] = [];
  const indices: number[] = [];
  if (!warning) {
    for (let i = 0; i < count; i++) {
      const index = ring ? (start + i) % capacity! : start + i;
      if (!raw[index]) break;
      indices.push(index);
      items.push(raw[index]);
    }
  }
  const linear: LinearState = {
    kind: stack ? '스택' : deque ? '덱' : ring ? '원형 큐' : '큐',
    count, capacity, ring, warning, items, indices, headTail,
    ...(stack ? {top} : {front, rear: fixed ? rear : undefined}),
  };
  return { ...entry, linear, indices, variable: {...variable, value:{...value, items}} };
}

const same = (a: TraceValue[], b: TraceValue[]) => a.length === b.length && a.every((v,i) => sameItem(v,b[i]));

// 같은 값이 반복될 때만 직전의 단순 메서드 호출을 보조 근거로 사용한다.
// 복합식, 조건문, 다른 객체의 호출은 해석하지 않는다.
function endHint(line: string, names: string[], adding: boolean): 'first' | 'last' | undefined {
  const match = /^(?:\w+\s*=\s*)?(\w+)\.(appendleft|append|pop|popleft)\(\s*(-?\d+|\w+)?\s*\)\s*(?:#.*)?$/.exec(line);
  const js = /^(?:(?:const|let|var)\s+\w+\s*=\s*|\w+\s*=\s*)?(\w+)\.(push|pop|unshift|shift)\([^()]*\)\s*;?\s*(?:\/\/.*)?$/.exec(line);
  if (js && names.includes(js[1])) return adding === /^(?:push|unshift)$/.test(js[2]) ? (js[2].endsWith('shift') ? 'first' : 'last') : undefined;
  if (!match || !names.includes(match[1])) return;
  const [, , method, arg] = match;
  if (adding && method.startsWith('append')) return method === 'appendleft' ? 'first' : 'last';
  if (!adding && method === 'popleft' && !arg) return 'first';
  if (!adding && method === 'pop') return arg === '0' ? 'first' : !arg || arg === '-1' ? 'last' : undefined;
}

// C는 원래 인덱스와 값이 모두 일치해야 한다.
function compare(old: LinearState, now: LinearState, line: string, names: string[]): LinearChange | undefined {
  const a = old.items, b = now.items;
  const change = (text: string, highlights: number[] = []) => ({text, highlights, mutation: true});
  const delta = now.count - old.count;
  const moved = old.front !== now.front || old.rear !== now.rear;
  if (!delta && !moved && same(a,b)) return;
  const size = `개수 ${old.count} → ${now.count}`;
  if (a.length < old.count || b.length < now.count) return change(`${size} · 일부 값 미기록`);
  if (Math.abs(delta) === 1) {
    const [long, short] = delta > 0 ? [now, old] : [old, now];
    const matches = (start: number) => short.items.every((cell, i) =>
      (now.rear === undefined || short.indices[i] === long.indices[start+i]) &&
      sameItem(cell, long.items[start+i]));
    let first = matches(1), last = matches(0);
    const stack = now.kind === '스택';
    const hint = now.rear === undefined && endHint(line,names,delta > 0);
    if (first && last && hint) {
      first = hint === 'first';
      last = !first;
    } else if (first && last && !short.count) {
      first = !stack && (now.rear !== undefined ? now.front !== old.front : delta < 0);
      last = !first;
    }
    if (first !== last) {
      const pos = first ? 0 : long.count - 1;
      const side = stack && last ? '맨 위' : first ? '앞' : '뒤';
      const value = long.items[pos].display;
      const action = delta > 0 ? `${side}에 ${value} 넣음` : `${side}에서 ${value} 꺼냄`;
      return change(`${action} · [${long.indices[pos]}] · ${size}`, delta > 0 ? [pos] : []);
    }
  }
  if (delta) return change(`${size} · 위치 미확정`);
  if (moved) return change('사용 구간 이동');
  const highlights = b.flatMap((v,i) => sameItem(v,a[i]) ? [] : [i]);
  const text = highlights.slice(0, 3).map(i => `[${now.indices[i]}] ${a[i].display} → ${b[i].display}`).join(', ');
  return change(text, highlights);
}

export function createLinearTracker() {
  const last = new Map<string, LinearState>();
  const warnings = new Map<string, string>();
  return (entries: ArrayEntry[], step: TraceStep, previousLine: string) => {
    const changes = new Map<number, LinearChange>();
    const alive = new Set(step.heap.map(b => b.address));
    for (const key of last.keys()) if (/^(?:py|js)_/.test(key) && !alive.has(key)) last.delete(key);
    entries.forEach(({linear, variable, names},index) => {
      if (!linear) return;
      const address = variable.value.address ?? variable.name;
      const key = variable.firstSeenStep === undefined ? address : address + ':' + variable.firstSeenStep;
      const previous = last.get(key);
      const old = previous?.kind === linear.kind ? previous : undefined;
      const prefix = names.join(' / ') + ' · ';
      if (linear.warning) {
        if (warnings.get(key) !== linear.warning) changes.set(index, {text:prefix+linear.warning, highlights:[], mutation:false});
        warnings.set(key,linear.warning);
        return;
      }
      const recovered = warnings.delete(key);
      const diff = old && compare(old,linear,previousLine,names);
      if (diff) changes.set(index, {...diff, text:prefix+diff.text});
      else if (!old || recovered) changes.set(index, {
        text: prefix + (linear.count ? `${linear.kind} ${linear.count}개` : '빈 ' + linear.kind),
        highlights:[], mutation:false,
      });
      last.set(key,linear);
    });
    return changes;
  };
}
