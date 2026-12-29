import type { TraceFrame, TraceStep, TraceVariable } from '../../types/trace';
import type { ConditionNode } from '../breakCondition';
import { ConditionFailure, evaluateCondition, unable, type ConditionReader } from './condition';
import { planTrace, type FunctionPlan, type Point, type TracePlan } from './instrument';
import type { Edit, Parsed } from './modules';
import { Stop, type RunOptions } from './runner';
import { createSerializer, preview } from './values';

export interface TraceSettings {
  maxSteps: number;
  /** 있으면 이 줄을 지날 때만 기록한다. */
  breakpoints?: readonly number[];
  /** 줄마다 해석해 둔 조건 */
  tests?: ReadonlyMap<number, { node: ConditionNode; names: string[] }>;
  /** 해석하지 못한 조건이 있어 멈추지 않을 줄 */
  skip?: ReadonlySet<number>;
}
type Read = (index: number) => unknown;
/** 열려 있는 호출 하나 */
interface Frame {
  plan?: FunctionPlan; id?: string; line: number;
  base?: Read; inner?: Read; point?: Point; read?: Read;
  /** 반복문의 머리에서 볼 앞 바퀴의 변수 */
  loops: Map<number, Read | undefined>;
  /** yield나 await에서 쉬는 중이다. */
  away: boolean;
  /** 쉬는 까닭이 for await의 다음 값을 기다리는 것이다. 반복이 끝나면 따로 알려 주는 곳이 없다. */
  turning?: boolean;
  failed: boolean; value?: unknown;
}
const mainName = '<전역>', stopFrames = 40;

/** 끼워 넣은 코드가 부르는 도우미와, 그 도우미가 남긴 단계 */
export function createTracer(filename: string, settings: TraceSettings) {
  const { maxSteps, tests } = settings, stops = settings.breakpoints ? new Set(settings.breakpoints.filter(line => !settings.skip?.has(line))) : undefined;
  const steps: (Omit<TraceStep, 'stdout'> & { stdout: number })[] = [], checks = new Map<number, [number, number, string | null]>([...tests?.keys() ?? []].map(line => [line, [0, 0, null]]));
  const root: Frame = { line: 1, loops: new Map(), away: false, failed: false }, stack: Frame[] = [root], writer = createSerializer();
  let plan: TracePlan = { edits: [], points: [], functions: [], loops: [], privates: [], globals: [], breakable: new Set() };
  let printed = () => 0, full = false, busy = false, serial = 0, lastError: { value: unknown } | undefined;

  const nameOf = (frame: Frame) => frame.plan?.name ?? mainName;
  /** 이름을 읽는다. 아직 선언하지 않은 이름은 건너뛴다. */
  function gather(frame: Frame, next: boolean): Map<string, unknown> {
    const found = new Map<string, unknown>(), params = new Set(frame.plan?.params);
    const take = (names: readonly string[], read?: Read) => {
      if (read) names.forEach((name, i) => {
        let value: unknown; try { value = read(i); } catch { return; }
        if (name === 'this' ? value === undefined || value === globalThis : typeof value === 'function' ? !params.has(name) : isModule(value)) return;
        found.set(name, value);
      });
    };
    take(frame.plan?.base ?? [], frame.base);
    take(frame.plan?.inner ?? plan.globals, frame.inner);
    take(frame.point?.vars ?? [], frame.read);
    if (next && frame.point?.loop !== undefined) take(plan.loops[frame.point.loop], frame.loops.get(frame.point.loop));
    return found;
  }
  const isModule = (value: unknown) => !!value && typeof value === 'object' && Object.getOwnPropertyDescriptor(value, Symbol.toStringTag)?.value === 'Module';
  const variables = (values: Map<string, unknown>): TraceVariable[] => [...values].map(([name, value]) => ({ name, value: writer.value(value) }));

  function record(event: TraceStep['event'], frame: Frame, description: string, more?: () => Partial<TraceFrame>) {
    if (full) return;
    if (steps.length >= maxSteps) { full = true; if (stops) throw new Stop(0); return; }
    busy = true;
    try {
      writer.start();
      const shown = stops && stack.length > stopFrames + 1 ? [stack[0], ...stack.slice(-stopFrames)] : stack;
      const globals = variables(gather({ ...root, point: undefined }, false));
      const frames = shown.map((each): TraceFrame => ({
        id: each.id ??= `f_${serial++}_${nameOf(each)}`, functionName: nameOf(each), line: each.line, definitionLine: each.plan?.line ?? 1,
        locals: variables(gather(each, true)), ...(each === frame ? more?.() : undefined),
      }));
      steps.push({ index: steps.length, line: frame.line, event, functionName: nameOf(frame), description, ...(stops ? { depth: stack.length } : {}), frames, globals, heap: writer.heap(), stdout: printed() });
    } finally { busy = false; }
  }

  // --- 조건부 중단점
  const native = (of: object, key: string) => (key === 'size' && (of instanceof Map || of instanceof Set)) || (key === 'length' && ArrayBuffer.isView(of));
  function readerOf(frame: Frame): ConditionReader {
    let values: Map<string, unknown> | undefined;
    return {
      name(name) {
        // 함수 안에서는 맨 바깥 블록의 변수를 읽을 수 없다.
        values ??= new Map([...gather({ ...root, point: undefined }, false), ...gather(frame, false)]);
        return values.has(name) ? values.get(name) : unable('name:' + name);
      },
      field(of, key) {
        if (native(of, key)) return (of as Record<string, unknown>)[key];
        for (let at: object | null = of; at; at = Object.getPrototypeOf(at)) { const found = Object.getOwnPropertyDescriptor(at, key); if (found) return 'value' in found ? found.value : unable('getter'); }
        return writer.hidden(of).find(([name]) => name === key)?.[1];
      },
      has: (of, key) => key in of,
      same: (a, b) => a === b,
    };
  }
  function matches(frame: Frame, line: number): boolean {
    const test = tests?.get(line); if (!test) return true;
    const check = checks.get(line)!; check[0]++;
    busy = true;
    try { return !!evaluateCondition(test.node, readerOf(frame)); }
    catch (error) { check[1]++; check[2] ??= error instanceof ConditionFailure ? error.message : 'other'; return false; }
    finally { busy = false; }
  }

  // --- 코드에 끼워 넣은 도우미
  const idle = () => busy || full;
  /** 지금 실행하는 호출을 맨 위에 둔다. 쉬다가 돌아온 호출은 다시 올린다. */
  const at = (frame: Frame) => {
    if (stack[stack.length - 1] === frame) return;
    const found = stack.lastIndexOf(frame);
    if (found >= 0) stack.length = found + 1; else stack.push(frame);
    frame.away = frame.turning = false;
  };
  const guard = () => { if (full && stops && !busy) throw new Stop(0); };
  const pass = (frame: Frame, id: number, read?: Read) => {
    guard(); if (idle()) return;
    at(frame);
    const point = plan.points[id];
    frame.line = point.line; frame.point = point; frame.read = read;
    if (point.fresh) frame.loops.delete(point.loop!);
    if (!stops) record('line', frame, `줄 ${point.line} 실행 (${nameOf(frame)})`);
    else if (stops.has(point.line) && !point.definition && matches(frame, point.line)) record('line', frame, `줄 ${point.line}에서 멈춤`);
  };
  const seen = (error: unknown) => !!lastError && Object.is(lastError.value, error);
  const raised = (frame: Frame, error: unknown) => {
    if (idle() || error instanceof Stop || seen(error)) return;
    at(frame); lastError = { value: error };
    if (!stops) record('exception', frame, `예외 발생: ${preview(error, 60)} (줄 ${frame.line})`);
  };
  const leave = (frame: Frame) => { const found = stack.lastIndexOf(frame); if (found > 0) stack.length = found; };
  const close = (frame: Frame) => {
    if (idle()) { if (!busy) leave(frame); return; }
    // return()으로 닫힌 제너레이터는 이미 쉬는 중이다.
    if (frame.away && !frame.turning) return;
    at(frame);
    if (!stops) {
      const name = nameOf(frame), { value } = frame, made = frame.plan!.constructs && value === undefined;
      if (frame.failed) record('return', frame, `${name}() 예외 전파 (줄 ${frame.line})`, () => ({ exitKind: 'exception' }));
      else record('return', frame, `${name}() 반환${made ? '' : ` → ${preview(value, 36)}`} (줄 ${frame.line})`, () => ({ isReturning: true, ...(made ? {} : { returnValue: writer.value(value) }) }));
    }
    leave(frame);
  };
  /** yield나 await에서 쉬는 호출은 돌아올 때까지 열려 있지 않은 것으로 본다. */
  const rest = (frame: Frame) => {
    if (idle() || frame === root) return;
    at(frame);
    if (!stops) record('return', frame, `${nameOf(frame)}() 실행 일시 중단 (줄 ${frame.line})`, () => ({ exitKind: 'yield' }));
    leave(frame); frame.away = true;
  };
  const back = (frame: Frame) => { if (!idle()) at(frame); };
  const helpers: Record<string, unknown> = {
    __cs_f: root,
    __cs_m: (read?: Read) => { root.inner = read; },
    __cs_l: pass,
    __cs_i(id: number, read?: Read): Frame {
      guard();
      const made: Frame = { plan: plan.functions[id], line: plan.functions[id].line, base: read, loops: new Map(), away: false, failed: false };
      if (idle()) return made;
      stack.push(made);
      const { name, line, params, definition } = made.plan!;
      if (!stops) record('call', made, `${name}() 함수 호출 (줄 ${line})`, () => ({ isNew: true, parameterNames: params }));
      else if (definition && stops.has(line) && matches(made, line)) record('line', made, `줄 ${line}에서 멈춤`);
      return made;
    },
    __cs_v: (frame: Frame, read: Read) => { frame.inner = read; },
    __cs_r: (frame: Frame, value?: unknown) => { frame.value = value; return value; },
    __cs_q: (frame: Frame, value?: unknown) => { frame.value = value; close(frame); return value; },
    __cs_o: close,
    __cs_x: (frame: Frame, error: unknown) => { raised(frame, error); frame.failed = true; if (frame.away && !idle()) at(frame); return error; },
    __cs_t: (frame: Frame, error: unknown) => { raised(frame, error); return error; },
    __cs_c: (frame: Frame, error: unknown) => { if (error instanceof Stop) throw error; if (idle()) return; raised(frame, error); at(frame); },
    __cs_b: (frame: Frame, loop?: number, read?: Read) => { if (idle()) return; at(frame); if (loop !== undefined) frame.loops.set(loop, read); },
    __cs_y: (frame: Frame, value?: unknown) => { rest(frame); return value; },
    __cs_u: (frame: Frame, value?: unknown) => { back(frame); return value; },
    __cs_z: () => { if (idle()) return; stack.length = 1; root.point = root.read = undefined; if (!stops) record('return', root, `프로그램의 끝까지 실행 (줄 ${root.line})`, () => ({ isReturning: true })); },
    __cs_p: (made: Function, id: number, read: (of: object, index: number) => [unknown] | 0 | undefined) => { writer.addPrivate(made, { names: plan.privates[id], read }); },
    __cs_w(frame: Frame, id: number, kind: 'in' | 'of' | 'wait', source: any, read?: Read) {
      const point = plan.points[id], bad = () => { throw new TypeError(`${point.text || preview(source)} is not ${kind === 'wait' ? 'async iterable' : 'iterable'}`); };
      const again = () => pass(frame, id, read);
      if (kind === 'in') return (function* () { let first = true; for (const key in source) { if (!first) again(); first = false; yield key; } if (!first) again(); })();
      if (kind === 'wait') {
        const open = source?.[Symbol.asyncIterator], plain = source?.[Symbol.iterator]; if (typeof (open ?? plain) !== 'function') bad();
        const it = (open ?? plain).call(source);
        let first = true;
        return { [Symbol.asyncIterator]: () => ({
          next() {
            if (!first) again(); first = false; rest(frame); frame.turning = frame.away;
            // 기다리는 차례가 늘지 않게 받은 약속을 그대로 돌려준다.
            const result = it.next(); return open ? result : Promise.resolve(result.value).then(value => ({ done: result.done, value }));
          },
          return: (value: unknown) => Promise.resolve(it.return ? it.return(value) : { done: true, value }),
        }) };
      }
      const open = source === null || source === undefined ? undefined : source[Symbol.iterator]; if (typeof open !== 'function') bad();
      let first = true;
      const it = open.call(source);
      return { [Symbol.iterator]: () => ({
        next: () => { if (!first) again(); first = false; return it.next(); },
        return: (value: unknown) => it.return ? it.return(value) : { done: true, value },
      }) };
    },
  };

  const options: Pick<RunOptions, 'attach' | 'instrument' | 'helpers'> = {
    attach: read => { printed = read; }, helpers,
    instrument(path: string, code: string, parsed: Parsed): Edit[] {
      if (path !== filename) return [];
      plan = planTrace(code, parsed, [...tests?.values() ?? []].flatMap(test => test.names));
      return plan.edits;
    },
  };
  return {
    options,
    /** 실행이 끝난 뒤 부른다. 아무 함수에서도 잡지 않은 오류를 마지막 단계로 남긴다. */
    finish(stdout: string, error?: unknown) {
      if (error !== undefined && !full && root.inner) { const inside = seen(error); stack.length = 1; if (!inside) raised(root, error); }
      return { steps: steps.map((step): TraceStep => ({ ...step, stdout: stdout.slice(0, step.stdout) })), truncated: full, breakable: [...plan.breakable].sort((a, b) => a - b),
        checks: [...checks].sort(([a], [b]) => a - b).map(([line, check]): [number, number, number, string | null] => [line, ...check]) };
    },
  };
}
