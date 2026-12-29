import { isSetType } from '../engines/pythonValues';
import type { Language } from '../types/ide';
import type { HeapBlock, TraceFrame, TraceStep, TraceValue, TraceVariable } from '../types/trace';

/** 코드를 고쳐 다시 추적해도 이어지도록 줄 번호 대신 함수와 변수 이름으로 기억한다. */
export interface WatchVariable {
  key: string;
  /** 전역이면 빈 문자열, 아니면 `f()` */
  scope: string;
  name: string;
}

export interface WatchChange {
  /** 리스트의 칸이나 객체의 속성. 값 전체가 바뀌면 빈 문자열 */
  path: string;
  before?: string;
  after?: string;
}

export interface WatchEntry {
  key: string;
  /** 바뀐 값이 처음 보이는 단계 */
  step: number;
  /** 값을 바꾼 줄. 중단점 실행에서는 멈춘 줄 */
  line: number;
  /** C17에서 바꾼 줄을 확인하지 못해, 바뀐 값이 처음 기록된 줄을 적었다. */
  near?: boolean;
  /** C17에서 단계를 기록하지 않는 줄이다. 그 줄을 되풀이하는 동안의 중간값은 알 수 없다. */
  unrecorded?: boolean;
  /** 같은 함수를 여러 번 부른 경우의 순서 */
  call?: number;
  first?: 'argument' | 'new';
  display: string;
  changes: WatchChange[];
  more: number;
  /** 내용과 별개로 다른 리스트나 객체를 가리키게 됐다. */
  rebound: boolean;
}

export const watchLimit = 4;
const root = (frame: TraceFrame) => frame.functionName === '<전역>';

/** 파일 맨 바깥의 변수. JavaScript에서 바깥 반복문이나 블록 안에 만든 변수는 전역이 아니지만 함께 다룬다. */
export function outerVariables(step: TraceStep): TraceVariable[] {
  const frame = step.frames[0];
  if (!frame || !root(frame) || frame.locals.length <= step.globals.length) return step.globals;
  const known = new Set(step.globals.map(v => v.name));
  return [...step.globals, ...frame.locals.filter(v => !known.has(v.name))];
}

interface Seen { key: string; variable: TraceVariable; frame?: TraceFrame }

/** 단계마다 보이는 변수를 함수별로 나눈다. 이름이 같은 다른 함수는 정의 순서로 번호를 붙인다. */
export function createWatchIndex(steps: readonly TraceStep[], language: Language) {
  const places = new Map<string, Set<number>>();
  const calls = new Map<string, number>();
  const counts = new Map<string, number>();
  for (const step of steps) for (const frame of step.frames) {
    if (root(frame) || calls.has(frame.id)) continue;
    calls.set(frame.id, 0);
    const lines = places.get(frame.functionName) ?? new Set();
    places.set(frame.functionName, lines.add(frame.definitionLine ?? 0));
  }
  const order = new Map([...places].map(([name, lines]) => [name, [...lines].sort((a, b) => a - b)]));
  const scopeOf = (frame: TraceFrame) => {
    const at = order.get(frame.functionName)!.indexOf(frame.definitionLine ?? 0);
    return frame.functionName + (at > 0 ? '#' + (at + 1) : '');
  };
  for (const step of steps) for (const frame of step.frames) {
    if (calls.get(frame.id) !== 0) continue;
    const scope = scopeOf(frame);
    counts.set(scope, (counts.get(scope) ?? 0) + 1);
    calls.set(frame.id, counts.get(scope)!);
  }

  function visible(step: TraceStep): Seen[] {
    const found: Seen[] = outerVariables(step).map(variable => ({ key: '|' + variable.name, variable }));
    const shared = new Set(step.globals.map(v => v.name + ':' + v.value.address));
    for (const frame of step.frames) {
      if (root(frame)) continue;
      const scope = scopeOf(frame);
      for (const variable of frame.locals) {
        // C17의 함수 기록에는 전역 변수도 함께 들어 있다.
        if (language === 'c' && shared.has(variable.name + ':' + variable.value.address)) continue;
        found.push({ key: scope + '|' + variable.name, variable, frame });
      }
    }
    return found;
  }

  const variables = new Map<string, WatchVariable>();
  for (const step of steps) for (const { key, variable, frame } of visible(step)) {
    if (variables.has(key)) continue;
    const at = frame && order.get(frame.functionName)!.indexOf(frame.definitionLine ?? 0);
    variables.set(key, { key, name: variable.name,
      scope: frame ? `${frame.functionName}()${at ? ` ${frame.definitionLine}줄` : ''}` : '' });
  }
  return {
    visible, variables: [...variables.values()],
    callOf: (frame?: TraceFrame) => frame && counts.get(scopeOf(frame))! > 1 ? calls.get(frame.id) : undefined,
  };
}
export type WatchIndex = ReturnType<typeof createWatchIndex>;

const container = (v: TraceValue) => v.kind === 'array' || (v.kind === 'object' && !!v.fields);
/** 튜플은 고칠 때마다 새로 만들어지므로 다른 객체가 됐다고 따로 알리지 않는다. */
const mutable = (v: TraceValue) => (container(v) && v.type !== 'tuple') || v.kind === 'pointer';

/** 추적 기록에서 줄여 적은 `ref(Node)`와 `Node@heap`을 읽기 쉽게 바꾼다. */
export const watchText = ({ kind, display }: TraceValue) =>
  kind === 'pointer' ? display.replace(/^ref\((.+)\)$|^(.+)@heap$/, (_, a, b) => (a ?? b) + ' 객체') : display;

/** 리스트의 칸, 딕셔너리의 키, 객체의 속성을 바뀌지 않는 이름과 화면에 쓸 이름으로 나눈다. */
const children = (value: TraceValue): [id: string, path: string, child: TraceValue][] =>
  value.kind === 'array' ? (value.items ?? []).map((item, i) => [String(i), `[${i}]`, item])
    : value.dictKeys ? value.dictKeys.map(k => [k.id, `[${k.label}]`, value.fields![k.field]])
      : Object.entries(value.fields ?? {}).map(([name, field]) => [name, '.' + name, field]);

function compare(before: TraceValue, after: TraceValue, path: string, out: WatchChange[]) {
  if (container(before) && container(after) && before.kind === after.kind && before.type === after.type) {
    if (isSetType(after.type)) {
      // 집합은 순서가 없다. 원소가 있는지만 비교한다.
      const texts = (v: TraceValue) => new Set(v.items?.map(item => item.display));
      const from = texts(before), to = texts(after);
      for (const text of from) if (!to.has(text)) out.push({ path, before: text });
      for (const text of to) if (!from.has(text)) out.push({ path, after: text });
      return;
    }
    const from = new Map(children(before).map(([id, name, child]) => [id, { name, child }]));
    for (const [id, name, child] of children(after)) {
      const old = from.get(id);
      from.delete(id);
      if (old) compare(old.child, child, path + name, out);
      else out.push({ path: path + name, after: watchText(child) });
    }
    for (const { name, child } of from.values()) out.push({ path: path + name, before: watchText(child) });
    return;
  }
  // 이미 펼친 객체는 `ref(...)`로 줄여 적으므로 글자가 달라도 같은 대상이면 바뀐 것이 아니다.
  const id = (v: TraceValue) => v.targetAddress ?? (container(v) ? v.address : undefined);
  if (id(before) && id(before) === id(after)) return;
  if (before.display !== after.display || before.kind !== after.kind || id(before) !== id(after)) {
    out.push({ path, before: watchText(before), after: watchText(after) });
  }
}
function compareParts(before: TraceValue, after: TraceValue) {
  const out: WatchChange[] = [];
  compare(before, after, '', out);
  return out;
}

const blockValue = (block?: HeapBlock): TraceValue | undefined => !block || block.freed ? undefined
  : block.fields ? { kind: 'object', type: block.typeName ?? '', display: '', fields: block.fields, dictKeys: block.dictKeys }
    : block.items ? { kind: 'array', type: block.typeName ?? '', display: '', items: block.items } : undefined;
/** 포인터나 객체 변수가 가리키는 내용 */
export const watchTarget = (v: TraceValue, step: TraceStep) => v.kind === 'pointer' && v.targetAddress
  ? blockValue(step.heap.find(b => b.address === v.targetAddress)) : undefined;

interface Snapshot { value: TraceValue; inside?: TraceValue }

/** 두 때의 값에서 달라진 칸, 키와 속성을 찾는다. */
export function watchDifference(before: Snapshot, after: Snapshot): Pick<WatchEntry, 'changes' | 'rebound'> {
  const a = before.value, b = after.value;
  const whole = [{ path: '', before: watchText(a), after: watchText(b) }];
  const id = (v: TraceValue) => v.targetAddress ?? undefined;
  const rebound = mutable(a) && mutable(b) && !!id(a) && !!id(b) && id(a) !== id(b);
  if (container(a) && container(b) && a.kind === b.kind && a.type === b.type) {
    const changes = compareParts(a, b);
    const length = (v: TraceValue) => v.listLength ?? v.dictSize;
    // 앞부분만 기록한 긴 자료는 뒤쪽의 추가와 삭제를 길이로 안다.
    if (!changes.length && length(a) !== length(b)) changes.push({ path: '길이', before: String(length(a)), after: String(length(b)) });
    return { changes, rebound };
  }
  if (a.kind === 'pointer' && b.kind === 'pointer' && id(a) === id(b)) {
    // C17에서 해제한 메모리의 내용은 견주지 않는다.
    const changes = before.inside && after.inside ? compareParts(before.inside, after.inside) : [];
    return { changes: changes.length || a.display === b.display ? changes : whole, rebound: false };
  }
  // C17의 지역 노드는 값과 연결을 따로 기록한다.
  const link = (v: TraceValue) => v.localNode && [v.localNode.nextAddress, v.localNode.prevAddress, v.localNode.leftAddress, v.localNode.rightAddress].join();
  return { changes: a.display !== b.display || a.kind !== b.kind ? whole : [], rebound: rebound || link(a) !== link(b) };
}

/**
 * C17 기록은 문장을 실행한 뒤에 남지만 `if (a) b = 1;`의 뒷문장이나 for의 마지막 증감에는 단계가 없다.
 * 기록된 줄이 그 변수를 고치지 않으면 단계가 없는 줄에서 하나뿐인 후보를 찾는다.
 */
function createWriteFinder(source: string, steps: readonly TraceStep[]) {
  const lines = source.split('\n').map(text => text.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*|\/\*.*?(?:\*\/|$)/g, ' '));
  const recorded = new Set(steps.map(step => step.line));
  const starts = [...new Set(steps.flatMap(step => step.frames.map(f => f.definitionLine ?? 0)))].sort((a, b) => a - b);
  const cached = <T,>(cache: Map<string, T>, key: string, make: () => T) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key)!;
  };
  const patterns = new Map<string, RegExp>();
  const candidates = new Map<string, number[]>();
  const writes = (line: number, { name, value }: TraceVariable) => {
    // 배열과 포인터는 넘겨받은 함수가 내용을 바꿀 수 있다.
    const shared = value.kind !== 'primitive';
    const pattern = cached(patterns, name + shared, () => {
      const index = '\\[(?:[^\\[\\]]|\\[(?:[^\\[\\]]|\\[[^\\]]*\\])*\\])*\\]';
      const place = `\\b${name}\\b(?:\\s*${index}|\\s*(?:->|\\.)\\s*\\w+)*`;
      return new RegExp(`${place}\\s*(?:[-+*/%&|^]|<<|>>)?=(?!=)|${place}\\s*(?:\\+\\+|--)|(?:\\+\\+|--)\\s*${place}|&\\s*${place}`
        + (shared ? `|\\b(?!(?:if|for|while|switch|return|sizeof|printf)\\b)\\w+\\s*\\([^;]*\\b${name}\\b` : ''));
    });
    return pattern.test(lines[line - 1] ?? '');
  };
  return (step: TraceStep, variable: TraceVariable, frame?: TraceFrame): Pick<WatchEntry, 'line' | 'near' | 'unrecorded'> => {
    if (writes(step.line, variable)) return { line: step.line };
    const from = frame ? frame.definitionLine ?? 1 : 1;
    const to = (frame && starts.find(line => line > from)) ?? lines.length + 1;
    const found = cached(candidates, `${variable.name}:${from}`, () => lines.map((_, i) => i + 1).filter(line => line >= from && line < to
      && (!recorded.has(line) || /\bfor\b/.test(lines[line - 1])) && writes(line, variable)));
    return found.length === 1 ? { line: found[0], unrecorded: !recorded.has(found[0]) } : { line: step.line, near: true };
  };
}

/** 고른 변수마다 처음 값과 달라진 때만 남긴다. 같은 값을 다시 넣은 것은 변화로 보지 않는다. */
export function watchChanges(steps: readonly TraceStep[], index: WatchIndex, keys: readonly string[],
  { language, stops, source }: { language: Language; stops: boolean; source: string }): WatchEntry[] {
  const locate = language === 'c' && !stops ? createWriteFinder(source, steps) : undefined;
  const wanted = new Set(keys);
  const last = new Map<string, Snapshot>();
  const entries: WatchEntry[] = [];
  if (!wanted.size) return entries;
  steps.forEach((step, at) => {
    const previous = steps[at - 1];
    // Python은 줄을 실행하기 직전에 기록하므로 바뀐 까닭은 앞 단계의 줄에 있다.
    // 함수가 끝난 직후에는 돌아온 줄에서 값을 받는다.
    const cause = language === 'c' || stops || !previous ? step.line
      : previous.event === 'return' ? previous.frames[previous.frames.length - 2]?.line ?? previous.line : previous.line;
    for (const { key, variable, frame } of index.visible(step)) {
      if (!wanted.has(key)) continue;
      // C17은 같은 호출 안에서도 블록에 들어갈 때마다 새 변수를 만든다.
      const id = [key, frame?.id, ...(language === 'c' ? [variable.value.address, variable.firstSeenStep] : [])].join('\n');
      const now = { value: variable.value, inside: watchTarget(variable.value, step) };
      const before = last.get(id);
      last.set(id, now);
      const base = { key, step: step.index, line: cause, call: index.callOf(frame), display: watchText(variable.value) };
      if (!before) {
        const argument = !stops && step.event === 'call' && frame === step.frames[step.frames.length - 1];
        entries.push({ ...base, ...(argument ? { line: step.line } : {}), first: argument ? 'argument' : 'new', changes: [], more: 0, rebound: false });
        continue;
      }
      const { changes, rebound } = watchDifference(before, now);
      if (changes.length || rebound) entries.push({ ...base, ...locate?.(step, variable, frame), changes: changes.slice(0, 3), more: Math.max(0, changes.length - 3), rebound });
    }
  });
  return entries;
}

/** 지금 단계의 값. 같은 함수가 여러 번 열려 있으면 가장 안쪽 호출을 고른다. */
export const watchValue = (step: TraceStep, index: WatchIndex, key: string) =>
  index.visible(step).filter(seen => seen.key === key).pop()?.variable.value;

/** 앞부분만 기록해 뒤쪽의 변화를 놓칠 수 있는 값 */
export const watchClipped = (value?: TraceValue) => !!value && (isSetType(value.type) ? (value.items?.length ?? 0) >= 30
  : (value.listLength ?? value.dictSize ?? 0) > (value.items?.length ?? value.dictKeys?.length ?? 0)
    || (value.type !== 'tuple' && value.listLength === undefined && (value.items?.length ?? 0) >= 32));
