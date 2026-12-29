import { firstDifference, type Difference } from '../grading/compare';
import type { Language } from '../types/ide';
import type { TraceResult, TraceStep, TraceValue, TraceVariable } from '../types/trace';
import { outerVariables, watchDifference, watchTarget, watchText, type WatchChange } from './variableWatch';

export interface CodeLine { line: number; text: string }
export interface CodeHunk { before: CodeLine[]; after: CodeLine[] }

/** 가장 긴 공통 부분을 찾아 둘째 목록의 자리마다 짝지은 첫째 목록의 자리를 돌려준다. 앞에서 같으면 먼저 잇는다. */
function align<T>(a: readonly T[], b: readonly T[], same: (x: T, y: T) => boolean): (number | undefined)[] {
  const pairs: (number | undefined)[] = Array(b.length).fill(undefined);
  let start = 0;
  while (start < a.length && start < b.length && same(a[start], b[start])) { pairs[start] = start; start++; }
  const rows = a.length - start, columns = b.length - start;
  const width = columns + 1;
  const best = new Uint32Array((rows + 1) * width);
  for (let i = rows - 1; i >= 0; i--) for (let j = columns - 1; j >= 0; j--) {
    best[i * width + j] = same(a[start + i], b[start + j]) ? best[(i + 1) * width + j + 1] + 1
      : Math.max(best[(i + 1) * width + j], best[i * width + j + 1]);
  }
  for (let i = 0, j = 0; i < rows && j < columns;) {
    if (same(a[start + i], b[start + j])) pairs[start + j++] = start + i++;
    else if (best[(i + 1) * width + j] >= best[i * width + j + 1]) i++;
    else j++;
  }
  return pairs;
}

const words = (text: string): string[] => text.match(/\w+|[^\s\w]/g) ?? [];
function similar(a: string, b: string) {
  const x = words(a), rest = words(b), size = x.length + rest.length;
  let shared = 0;
  for (const word of x) { const at = rest.indexOf(word); if (at >= 0) { shared++; rest.splice(at, 1); } }
  return size > 0 && shared * 2 / size >= 0.6;
}

/** 두 코드의 달라진 줄과, 수정 뒤의 줄마다 대응하는 수정 전의 줄을 찾는다. 들여쓰기만 바뀐 줄도 같은 문장으로 잇는다. */
export function diffCode(before: string, after: string): { hunks: CodeHunk[]; origin: Map<number, number>; changed: number } {
  const a = before.split(/\r?\n/), b = after.split(/\r?\n/);
  const pairs = align(a, b, (x, y) => x.trim() === y.trim());
  const hunks: CodeHunk[] = [];
  const origin = new Map<number, number>();
  let from = 0;
  let hunk: CodeHunk = { before: [], after: [] };
  const close = () => {
    if (hunk.before.length || hunk.after.length) hunks.push(hunk);
    // 고친 줄은 수가 같으면 차례대로, 다르면 비슷한 줄끼리 잇는다. 나머지는 새로 넣거나 지운 줄이다.
    let next = 0;
    hunk.after.forEach(({ line, text }, i) => {
      const at = hunk.before.length === hunk.after.length ? i : hunk.before.findIndex((old, k) => k >= next && similar(old.text, text));
      if (at < 0) return;
      origin.set(line, hunk.before[at].line);
      next = at + 1;
    });
    hunk = { before: [], after: [] };
  };
  const drop = (to: number) => { while (from < to) hunk.before.push({ line: from + 1, text: a[from++] }); };
  b.forEach((text, j) => {
    const at = pairs[j];
    if (at === undefined) { hunk.after.push({ line: j + 1, text }); return; }
    drop(at);
    if (a[at].trimEnd() !== text.trimEnd()) { hunk.before.push({ line: at + 1, text: a[at] }); hunk.after.push({ line: j + 1, text }); origin.set(j + 1, at + 1); from = at + 1; return; }
    close();
    origin.set(j + 1, at + 1);
    from = at + 1;
  });
  drop(a.length);
  close();
  const solid = (lines: CodeLine[]) => lines.filter(({ text }) => text.trim()).length;
  return { hunks, origin, changed: hunks.reduce((sum, h) => sum + Math.max(solid(h.before), solid(h.after)), 0) };
}

export interface ValueRow {
  /** 전역이면 빈 문자열, 아니면 `f()` */
  scope: string;
  name: string;
  before: string;
  after: string;
  changes: WatchChange[];
  more: number;
}

export interface RunPoint {
  kind: 'value' | 'path' | 'end';
  /** 수정 후 기록에서 보여 줄 위치 */
  after: number;
  /** 대응하는 수정 전 기록의 위치 */
  before?: number;
}

export interface RunDifference {
  code: ReturnType<typeof diffCode>;
  /** 출력이 처음 달라지는 곳. mine은 수정 전, model은 수정 후다. */
  output?: Difference;
  /** 수정 후의 단계마다 짝지은 수정 전의 단계 */
  pairs: (number | undefined)[];
  /** 값이나 실행 순서가 새로 달라지는 곳 */
  points: RunPoint[];
  /** 한쪽 실행에만 나온 변수. 이름을 바꾸거나 새로 만든 경우라 값의 차이로 세지 않는다. */
  only: { before: string[]; after: string[] };
  /** 짝지은 두 단계에서 값이 다른 변수. 짝이 없으면 undefined다. */
  valuesAt(after: number): ValueRow[] | undefined;
  /** 한쪽 기록이 단계 한도에서 끝나 뒤쪽을 비교하지 못했다. */
  limited: boolean;
}

const scopeOf = (step: TraceStep) => step.functionName === '<전역>' ? '' : step.functionName + '()';

/** 실행마다 달라지는 주소를 지워 내용만 비교할 수 있게 한다. */
function settle(value: TraceValue, language: Language): TraceValue {
  if (value.kind === 'pointer') return language === 'c'
    ? { kind: 'pointer', type: value.type, display: value.targetAddress ? '주소 있음' : 'NULL', targetAddress: value.targetAddress ? '#' : undefined }
    : { kind: 'pointer', type: value.type, display: watchText(value), targetAddress: '#' };
  return { ...value, address: undefined, targetAddress: undefined, localNode: undefined,
    items: value.items?.map(item => settle(item, language)),
    fields: value.fields && Object.fromEntries(Object.entries(value.fields).map(([name, field]) => [name, settle(field, language)])) };
}

function variablesOf(step: TraceStep, language: Language): Map<string, TraceVariable> {
  const scope = scopeOf(step);
  const found = new Map(outerVariables(step).map(v => ['|' + v.name, v]));
  const shared = new Set(step.globals.map(v => v.name + ':' + v.value.address));
  if (scope) for (const v of step.frames[step.frames.length - 1]?.locals ?? []) {
    if (language !== 'c' || !shared.has(v.name + ':' + v.value.address)) found.set(scope + '|' + v.name, v);
  }
  return found;
}

/** C17에서 값을 넣지 않은 변수와 malloc 메모리의 처음 값. 실행마다 달라지는 쓰레기 값을 가려낸다. */
export interface UnsetValues {
  local(frame: string | undefined, v: TraceVariable): TraceValue | undefined;
  block(step: TraceStep, address?: string | null): TraceValue[] | undefined;
}
export function findUnset(steps: readonly TraceStep[], source: string, language: Language): UnsetValues {
  const locals = new Map<string, TraceValue>();
  const blocks = new Map<number, TraceValue[]>();
  const id = (frame: string | undefined, v: TraceVariable) => [frame, v.name, v.value.address, v.firstSeenStep].join('|');
  if (language === 'c') {
    const lines = source.split(/\r?\n/);
    const known = new Set<string>();
    for (const step of steps) {
      const frame = step.frames[step.frames.length - 1];
      for (const v of frame?.locals ?? []) {
        const key = id(frame.id, v);
        if (known.has(key)) continue;
        known.add(key);
        // 선언만 하고 =로 값을 넣지 않은 변수
        if (new RegExp(`[\\w*\\s,]\\b${v.name}\\b\\s*(?:\\[[^\\]]*\\]\\s*)*[,;]`).test(lines[step.line - 1] ?? '') && step.event !== 'call') locals.set(key, v.value);
      }
      for (const block of step.heap) if (block.allocationId !== undefined && block.items && block.typeName?.startsWith('malloc') && !blocks.has(block.allocationId)) blocks.set(block.allocationId, block.items);
    }
  }
  return {
    local: (frame, v) => locals.get(id(frame, v)),
    block: (step, address) => blocks.get(step.heap.find(b => b.address === address && !b.freed)?.allocationId ?? -1),
  };
}
/** 두 실행에서 모두 처음 그대로인 칸은 아직 값을 넣지 않았으므로 같다고 본다. */
function ignoreUnset(a: TraceValue, firstA: TraceValue | undefined, b: TraceValue, firstB: TraceValue | undefined): TraceValue {
  if (!firstA || !firstB) return b;
  if (a.items && b.items) return { ...b, items: b.items.map((item, i) => a.items![i] ? ignoreUnset(a.items![i], firstA.items?.[i], item, firstB.items?.[i]) : item) };
  return a.display === firstA.display && b.display === firstB.display ? a : b;
}

/** 짝지은 두 단계에서 값이 다른 변수. 한쪽에만 있는 변수는 그 단계에서 아직 없는 경우만 적는다. */
export function differentValues(before: TraceStep, after: TraceStep, language: Language, skip: ReadonlySet<string> = new Set(),
  unset?: [before: UnsetValues, after: UnsetValues]): ValueRow[] {
  const from = variablesOf(before, language), to = variablesOf(after, language);
  const rows: ValueRow[] = [];
  for (const key of new Set([...from.keys(), ...to.keys()])) {
    if (skip.has(key)) continue;
    const [scope, name] = key.split('|');
    const v = from.get(key), w = to.get(key);
    const a = v?.value, b = w?.value;
    if (!a || !b) { rows.push({ scope, name, before: a ? watchText(a) : '없음', after: b ? watchText(b) : '없음', changes: [], more: 0 }); continue; }
    const top = (step: TraceStep) => step.frames[step.frames.length - 1]?.id;
    const x = settle(a, language), y = settle(ignoreUnset(a, unset?.[0].local(top(before), v!), b, unset?.[1].local(top(after), w!)), language);
    const insideX = watchTarget(a, before), insideY = watchTarget(b, after);
    const wrap = (items?: TraceValue[]): TraceValue | undefined => items && { kind: 'array', type: '', display: '', items };
    const settled = insideX && insideY && settle(ignoreUnset(insideX, wrap(unset?.[0].block(before, a.targetAddress)), insideY, wrap(unset?.[1].block(after, b.targetAddress))), language);
    const { changes } = watchDifference({ value: x, inside: insideX && settle(insideX, language) }, { value: y, inside: settled });
    if (!changes.length) continue;
    const inner = changes.filter(change => change.path);
    rows.push({ scope, name, before: watchText(x), after: watchText(y), changes: inner.slice(0, 4), more: Math.max(0, inner.length - 4) });
  }
  return rows;
}

/** 같은 입력으로 실행한 수정 전후의 두 기록을 짝짓고 달라지는 곳을 찾는다. */
export function compareRuns(before: TraceResult, after: TraceResult, beforeCode: string, afterCode: string, language: Language): RunDifference {
  const code = diffCode(beforeCode, afterCode);
  const kept = new Set(code.origin.values());
  const a = before.steps, b = after.steps;
  const key = (step: TraceStep, line: number | undefined) => line === undefined ? NaN : line * 4096 + Math.min(step.depth ?? step.frames.length, 1023) * 4 + (step.event === 'call' ? 1 : step.event === 'return' ? 2 : 0);
  const keysA = a.map(step => key(step, kept.has(step.line) ? step.line : undefined));
  const keysB = b.map(step => key(step, code.origin.get(step.line)));
  const pairs = align(keysA, keysB, (x, y) => x === y);

  const names = (steps: readonly TraceStep[]) => new Set(steps.flatMap(step => [...variablesOf(step, language).keys()]));
  const namesA = names(a), namesB = names(b);
  const label = (name: string) => name.split('|').reverse().filter(Boolean).join(' · ');
  const onlyBefore = [...namesA].filter(name => !namesB.has(name)), onlyAfter = [...namesB].filter(name => !namesA.has(name));
  const skip = new Set([...onlyBefore, ...onlyAfter]);

  const unset: [UnsetValues, UnsetValues] = [findUnset(a, beforeCode, language), findUnset(b, afterCode, language)];
  const valuesAt = (j: number) => pairs[j] === undefined ? undefined : differentValues(a[pairs[j]!], b[j], language, skip, unset);

  // C17은 매개변수나 전역 변수가 있을 때만 함수의 첫 줄에 한 단계를 더 기록한다. 있거나 없는 것은 실행의 차이가 아니다.
  const extra = (step: TraceStep) => language === 'c' && step.event === 'line' && step.line === step.frames[step.frames.length - 1]?.definitionLine;
  const missed = (from: number, to: number) => {
    for (let i = from; i < to; i++) if (!Number.isNaN(keysA[i]) && !extra(a[i])) return i;
    return -1;
  };

  const points: RunPoint[] = [];
  let used = -1;
  let split = false;
  let seen = '';
  b.forEach((step, j) => {
    const at = pairs[j];
    if (at === undefined) {
      // 새로 넣은 줄을 지나는 것은 실행 순서가 달라진 것이 아니다.
      if (code.origin.has(step.line) && !extra(step) && !split) { points.push({ kind: 'path', after: j, before: a[used + 1] && used + 1 }); split = true; }
      return;
    }
    const skipped = missed(used + 1, at);
    if (skipped >= 0 && !split) points.push({ kind: 'path', after: j, before: skipped });
    split = false;
    used = at;
    const text = valuesAt(j)!.map(row => `${row.scope}|${row.name}:${row.before}>${row.after}:${row.changes.map(c => c.path + c.before + c.after).join()}`).join('\n');
    // 앞에서 이미 알린 차이가 그대로 이어지는 단계는 다시 세지 않는다.
    if (text && text !== seen) points.push({ kind: 'value', after: j, before: at });
    seen = text;
  });
  const rest = missed(used + 1, a.length);
  if (b.length && rest >= 0 && !split && !after.truncated) points.push({ kind: 'end', after: b.length - 1, before: rest });
  // 수정 전 기록이 한도에서 끝났다면 그 뒤의 단계는 실행 순서가 달라졌다고 볼 수 없다.
  const last = points[points.length - 1];
  if (before.truncated && last?.kind === 'path' && last.before === undefined) points.pop();

  return { code, output: firstDifference(before.stdout, after.stdout), pairs, points, valuesAt,
    only: { before: onlyBefore.map(label), after: onlyAfter.map(label) }, limited: !!before.truncated || !!after.truncated };
}
