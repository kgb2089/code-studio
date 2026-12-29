import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult, TraceVariable } from '../types/trace';
import { integer, observeFib } from './recursionPrediction';
import { fibDefinition } from './recursion';

export function memoDefinition(language: Language) {
  return language === 'python' ? `# -1은 아직 계산하지 않은 칸입니다.
memo = [-1] * 8

def fib_memo(n):
    if memo[n] >= 0:
        return memo[n]
    result = n
    if n > 1:
        left = fib_memo(n - 1)
        right = fib_memo(n - 2)
        result = left + right
    memo[n] = result
    return result` : `// -1은 아직 계산하지 않은 칸입니다.
int memo[8] = {-1, -1, -1, -1, -1, -1, -1, -1};

int fib_memo(int n) {
    if (memo[n] >= 0) {
        return memo[n];
    }
    int result = n;
    if (n > 1) {
        int left = fib_memo(n - 1);
        int right = fib_memo(n - 2);
        result = left + right;
    }
    memo[n] = result;
    return result;
}`;
}

export function fibComparisonCode(n: number, language: Language) {
  if (!Number.isInteger(n) || n < 0 || n > 7) return '';
  const basic = fibDefinition(language);
  return language === 'python' ? `${basic}

${memoDefinition(language)}

print("기본 재귀", fib(${n}))
print("메모이제이션", fib_memo(${n}))
` : `#include <stdio.h>

${basic}

${memoDefinition(language)}

int main(void) {
    printf("기본 재귀 %d\\n", fib(${n}));
    printf("메모이제이션 %d\\n", fib_memo(${n}));
    return 0;
}
`;
}

interface MemoReturn {
  number: number;
  argument: number;
  result: number;
  line: number;
  slots: number[];
  reusedFrom?: number;
}

interface Pending {
  number: number;
  id: string;
  argument: number;
  children: number;
  reusedFrom?: number;
}

export function readFibSlots(vars: TraceVariable[], name: 'memo' | 'dp', size = 8) {
  const values = vars.filter(v => v.name === name);
  const array = values[0]?.value;
  if (values.length !== 1 || array.kind !== 'array' || array.items?.length !== size) return;
  const slots: number[] = [];
  for (const item of array.items) {
    if (typeof item.raw !== 'number' || !Number.isSafeInteger(item.raw) || item.raw < -1) return;
    slots.push(item.raw);
  }
  return slots;
}

// 내장 예제는 한 프로그램에서 fib를 먼저 끝낸 뒤 빈 표로 fib_memo를 시작한다.
export function observeFibComparison(n: number, lang: Language, trace: TraceResult) {
  const basic = observeFib(lang, n, trace);
  if (!basic) return;
  const returns = observeMemo(n, lang, trace, fibComparisonCode(n, lang));
  if (!returns) return;
  const root = returns.at(-1)!;
  const basicResult = basic.at(-1)!.result;
  if (root.result !== basicResult) return;
  return {
    basic: { result: basicResult, calls: basic.length },
    memo: { result: root.result, calls: returns.length, hits: returns.filter(r => r.reusedFrom !== undefined).length },
    returns,
  };
}

export type FibComparison = NonNullable<ReturnType<typeof observeFibComparison>>;

export function observeMemo(n: number, lang: Language, trace: TraceResult, code: string) {
  if (!code || !trace.ok || trace.exitCode !== 0 || trace.terminatedReason || trace.truncated ||
      !trace.isRealExecution || trace.language !== lang || trace.steps.some(s => s.event === 'exception')) return;
  const lines = code.split('\n');
  const hitLine = lines.findIndex(line => line.trim().startsWith('return memo[n]')) + 1;
  const storeLine = lines.findIndex(line => line.trim().startsWith('return result')) + 1;
  const seen = new Set<string>();
  const stack: Pending[] = [];
  const savedBy = new Map<number, number>();
  const returns: MemoReturn[] = [];
  let previous: number[] = Array(8).fill(-1);

  for (const step of trace.steps) {
    if (step.event !== 'call' && step.event !== 'return') continue;
    const frame = step.frames.at(-1);
    if (seen.size && step.functionName === 'fib') return;
    if (step.functionName !== 'fib_memo' && frame?.functionName !== 'fib_memo') continue;
    if (step.functionName !== 'fib_memo' || frame?.functionName !== 'fib_memo' || !frame.id || frame.exitKind) return;
    const entering = step.event === 'call';
    const outer = lang === 'python' ? '<전역>' : 'main';
    const path = step.frames.slice(step.frames[0]?.functionName === outer ? 1 : 0);
    if (path.length !== stack.length + Number(entering) ||
        stack.some((call,i) => path[i].id !== call.id || path[i].functionName !== 'fib_memo')) return;
    const slots = readFibSlots(step.globals, 'memo');
    if (!slots) return;
    if (entering) {
      const args = frame.locals.filter(v => v.name === 'n');
      const argument = integer(args[0]?.value);
      if (seen.has(frame.id) || args.length !== 1 || argument === undefined ||
          frame.parameterNames?.length !== 1 || frame.parameterNames[0] !== 'n' ||
          slots.some((value,i) => value !== previous[i])) return;
      const parent = stack.at(-1);
      if (!parent) {
        if (seen.size || argument !== n) return;
      } else {
        if (parent.reusedFrom || parent.argument <= 1 || parent.children >= 2 ||
            argument !== parent.argument - parent.children - 1) return;
        parent.children++;
      }
      seen.add(frame.id);
      stack.push({ number: seen.size, id: frame.id, argument, children: 0, reusedFrom: savedBy.get(argument) });
    } else {
      const call = stack.pop();
      const result = integer(frame.returnValue);
      if (!call || frame.id !== call.id || result === undefined) return;
      const { number, argument, children, reusedFrom } = call;
      // 캐시 재사용은 이전 저장, 실제 반환 경로, 자식 호출 유무와 표 내용을 함께 확인한다.
      if (reusedFrom !== undefined) {
        if (step.line !== hitLine || children !== 0 || previous[argument] !== result) return;
      } else {
        if (step.line !== storeLine || previous[argument] !== -1 ||
            children !== (argument <= 1 ? 0 : 2)) return;
        savedBy.set(argument, number);
      }
      if (slots.some((value,i) => value !== (i === argument ? result : previous[i]))) return;
      returns.push({ number, argument, result, line: step.line, reusedFrom, slots });
      previous = slots;
    }
  }
  const root = returns.at(-1);
  if (stack.length || !root || root.number !== 1 || returns.length !== seen.size) return;
  return returns;
}
