import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult, TraceValue } from '../types/trace';

export interface FactorialCall {
  number: number;
  argument: number;
  result: number;
  entryLine: number;
  returnLine: number;
}

export function integer(value?: TraceValue) {
  // C17의 숫자형 반환에는 raw가 없다. 빈 표시나 미기록을 0으로 바꾸지 않는다.
  if (value?.kind !== 'primitive' || value.type !== 'int' || !/^\d+$/.test(value.display)) return;
  const n = Number(value.display);
  if (Number.isSafeInteger(n)) return n;
}

// 단일 팩토리얼 예제에서만 사용한다. 진입 순서로 번호를 매기고 같은 ID의 복귀를 연결한다.
export function observeFactorial(language: Language, n: number, trace: TraceResult): FactorialCall[] | undefined {
  if (!trace.ok || trace.exitCode !== 0 || trace.terminatedReason || trace.truncated ||
      !trace.isRealExecution || trace.language !== language) return;
  const stack: { id: string; number: number; argument: number; entryLine: number }[] = [];
  const returned: FactorialCall[] = [];
  const count = Math.max(1, n);
  for (const step of trace.steps) {
    if (step.event === 'exception') return;
    if (step.functionName !== 'factorial' || (step.event !== 'call' && step.event !== 'return')) continue;
    const frame = step.frames.at(-1);
    if (!frame?.id || frame.functionName !== 'factorial' || frame.exitKind ||
        !Number.isInteger(step.line) || step.line < 1) return;
    if (step.event === 'call') {
      if (returned.length || stack.length >= count || stack.some(call => call.id === frame.id)) return;
      if (frame.parameterNames?.length !== 1 || frame.parameterNames[0] !== 'n') return;
      const args = frame.locals.filter(v => v.name === 'n');
      const argument = integer(args[0]?.value);
      if (args.length !== 1 || argument === undefined || (!stack.length && argument !== n)) return;
      stack.push({ id: frame.id, number: stack.length + 1, argument, entryLine: step.line });
    } else {
      const call = stack.pop();
      const result = integer(frame.returnValue);
      if (!call || call.id !== frame.id || result === undefined) return;
      returned.push({ number: call.number, argument: call.argument, entryLine: call.entryLine,
        result, returnLine: step.line });
    }
  }
  if (!stack.length && returned.length === count) return returned.reverse();
}

// 출제에 필요한 진입 번호와 인자만 만든다. 부모와 복귀 순번은 실행 전에는 정하지 않는다.
export function fibEntries(n: number) {
  const entries: { number: number; argument: number }[] = [];
  function visit(argument: number) {
    entries.push({ number: entries.length + 1, argument });
    if (argument > 1) {
      visit(argument - 1);
      visit(argument - 2);
    }
  }
  if (Number.isInteger(n) && n >= 0 && n <= 7) visit(n);
  return entries;
}

export interface FibCall {
  number: number;
  argument: number;
  parent: number;
  branch: 'root' | 'left' | 'right';
  rank: number;
  result: number;
}

export function observeFib(language: Language, n: number, trace: TraceResult): FibCall[] | undefined {
  if (!trace.ok || trace.exitCode !== 0 || trace.terminatedReason || trace.truncated ||
      !trace.isRealExecution || trace.language !== language) return;
  const entries = fibEntries(n);
  if (!entries.length) return;
  const seen = new Set<string>();
  const stack: (Omit<FibCall,'rank' | 'result'> & { id: string; children: number })[] = [];
  const returned: FibCall[] = [];
  for (const step of trace.steps) {
    if (step.event === 'exception') return;
    if (step.event !== 'call' && step.event !== 'return') continue;
    const frame = step.frames.at(-1);
    if (step.functionName !== 'fib' && frame?.functionName !== 'fib') continue;
    if (step.functionName !== 'fib' || frame?.functionName !== 'fib' || !frame.id || frame.exitKind) return;

    // Python 전역과 C17 main을 제외한 실제 프레임 경로가 아직 복귀하지 않은 호출과 일치해야 한다.
    const path = step.frames.slice(step.frames[0]?.functionName === (language === 'python' ? '<전역>' : 'main') ? 1 : 0);
    const entering = step.event === 'call';
    if (path.length !== stack.length + Number(entering) ||
        stack.some((call,i) => path[i].functionName !== 'fib' || path[i].id !== call.id)) return;
    if (entering) {
      const entry = entries[seen.size];
      const args = frame.locals.filter(v => v.name === 'n');
      if (!entry || seen.has(frame.id) || frame.parameterNames?.length !== 1 ||
          frame.parameterNames[0] !== 'n' || args.length !== 1 || integer(args[0].value) !== entry.argument) return;
      const parent = stack.at(-1);
      if (parent) {
        if (parent.argument <= 1 || parent.children >= 2 ||
            entry.argument !== parent.argument - parent.children - 1) return;
        parent.children++;
      } else if (seen.size) return;
      seen.add(frame.id);
      stack.push({ ...entry, id: frame.id, children: 0, parent: parent?.number ?? 0,
        branch: !parent ? 'root' : parent.children === 1 ? 'left' : 'right' });
    } else {
      const call = stack.pop();
      const result = integer(frame.returnValue);
      if (!call || call.id !== frame.id || result === undefined ||
          call.children !== (call.argument <= 1 ? 0 : 2)) return;
      const { number, argument, parent, branch } = call;
      returned.push({ number, argument, parent, branch, rank: returned.length + 1, result });
    }
  }
  if (!stack.length && returned.length === entries.length) return returned;
}
