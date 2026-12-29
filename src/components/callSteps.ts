import { recursionCode } from '../learning/recursion';
import type { Language } from '../types/ide';
import type { TraceFrame, TraceStep, TraceVariable } from '../types/trace';

interface Call {
  number: number;
  entry: number;
  signature: string;
  args: Map<string, TraceVariable>;
  recursive: boolean;
  recursed: boolean;
  visible: Set<string>;
}

interface ReturnRecord {
  number: number;
  signature: string;
  step: number;
  value?: string;
  parent?: number;
  leaf: boolean;
  base?: string;
}

export interface CallSnapshot {
  depth: number;
  recursive: boolean;
  localAdded: boolean;
  rows: {
    number: number;
    entry: number;
    signature: string;
    line: number;
    parameters: string[];
    locals: string[];
    exitKind?: TraceFrame['exitKind'];
  }[];
  returning?: ReturnRecord;
  returned: ReturnRecord[];
  total: number;
}

const label = (v: TraceVariable) => `${v.name}=${v.value.display}`;
const definition = (f: TraceFrame) => f.functionName + ':' + f.definitionLine;

// 각 단계까지 실제 관찰한 사건만 사용한다. 나중에 돌아올 값이나 다른 가지를 미리 표시하지 않는다.
export function createCallTracker(language: Language, source = '') {
  // 예제 전체가 일치할 때에만 기저 조건의 식과 의미를 확정한다.
  const match = /\b(fib|factorial)\(([0-7])\)/.exec(source);
  const demo = match && language !== 'javascript' && source.trim() === recursionCode(match[1] + ' ' + match[2], language).trim()
    ? match[1] : undefined;
  const active = new Map<string, Call>();
  let serial = 0, total = 0;
  let returned: ReturnRecord[] = [];
  let recursive = false;

  return (step: TraceStep): CallSnapshot | undefined => {
    const frames = step.frames.filter((f,i) => i !== 0 || f.functionName !== (language === 'c' ? 'main' : '<전역>'));
    if (!frames.length && !recursive) return;
    const top = frames.at(-1);
    if (top && step.event === 'call') {
      if (frames.length === 1) {
        returned = [];
        total = 0;
        recursive = false;
      }
      const key = definition(top);
      const ancestor = frames.slice(0,-1).reverse().find(f => definition(f) === key);
      const parent = ancestor && active.get(ancestor.id);
      if (parent) {
        recursive = true;
        parent.recursed = true;
        parent.recursive = true;
      }
      const args = new Map<string, TraceVariable>();
      const parts = (top.parameterNames ?? []).map(name => {
        const arg = top.locals.find(v => v.name === name);
        if (arg) args.set(name, arg);
        return arg ? label(arg) : name + '=미기록';
      });
      active.set(top.id, {
        number: ++serial, entry: step.index,
        signature: top.functionName + '(' + parts.join(', ') + ')',
        args, recursive: !!parent, recursed: false, visible: new Set(),
      });
    }

    let localAdded = false;
    const rows: CallSnapshot['rows'] = [];
    for (const f of frames.slice(-12).reverse()) {
      const call = active.get(f.id);
      if (!call) continue;
      const locals: string[] = [], parameters: string[] = [];
      const visible = new Set<string>();
      for (const v of f.locals) {
        if (language === 'c' && step.globals.some(g => g.name === v.name &&
            g.value.address === v.value.address && g.firstSeenStep === v.firstSeenStep)) continue;
        const arg = call.args.get(v.name);
        if (arg && (language !== 'c' || arg.value.address === v.value.address)) {
          if (arg.value.display !== v.value.display || arg.value.targetAddress !== v.value.targetAddress)
            parameters.push(label(v));
        } else {
          locals.push(label(v));
          visible.add(v.name);
          if (f === top && !call.visible.has(v.name)) localAdded = true;
        }
      }
      call.visible = visible;
      rows.push({number:call.number, entry:call.entry, signature:call.signature,
        line:f.line, parameters, locals, exitKind:f.exitKind});
    }

    let returning: ReturnRecord | undefined;
    if (top && step.event === 'return') {
      const call = active.get(top.id);
      if (call && !top.exitKind) {
        const parent = frames.at(-2);
        const n = call.args.get('n')?.value.display;
        const base = demo === top.functionName && (n === '0' || n === '1') &&
          top.returnValue?.display === (demo === 'fib' ? n : '1');
        returning = {
          number: call.number, signature: call.signature, step: step.index,
          parent: parent && active.get(parent.id)?.number,
          base: base ? `n = ${n} ≤ 1 · ${demo === 'fib' ? 'n을' : '1을'} 바로 반환합니다.` : undefined,
          value: top.returnValue?.display, leaf: call.recursive && !call.recursed,
        };
        returned = [...returned.slice(-11), returning];
        total++;
      }
      // JavaScript에서 yield나 await로 쉬는 호출은 같은 호출로 돌아온다.
      if (!(language === 'javascript' && top.exitKind === 'yield')) active.delete(top.id);
    }
    return {rows, depth:frames.length, recursive, localAdded, returning, returned, total};
  };
}
