import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult } from '../types/trace';
import { observeTable, tableDefinition } from './fibTabulation';
import { integer } from './recursionPrediction';

export function fibSpaceCode(n: number, lang: Language) {
  if (!Number.isInteger(n) || n < 0 || n > 7) return '';
  const table = tableDefinition(lang, n + 1);
  return lang === 'python' ? `${table}

def fib_pair(n):
    prev = 0
    if n == 0:
        return prev
    curr = 1
    for i in range(2, n + 1):
        total = prev + curr
        prev = curr
        curr = total
    return curr

print("전체 표", fib_table(${n}))
print("직전 두 항", fib_pair(${n}))
` : `#include <stdio.h>

${table}

int fib_pair(int n) {
    int prev = 0;
    if (n == 0) {
        return prev;
    }
    int curr = 1;
    int i = 2;
    for (i = 2; i <= n; i++) {
        int total = prev + curr;
        prev = curr;
        curr = total;
    }
    return curr;
}

int main(void) {
    printf("전체 표 %d\\n", fib_table(${n}));
    printf("직전 두 항 %d\\n", fib_pair(${n}));
    return 0;
}
`;
}

interface PairUpdate {
  line: number;
  prev: number;
  curr?: number;
  sum?: { line: number; left: number; right: number; total: number };
}

// 같은 1을 다시 대입해도 항 번호는 바뀐다. 값의 변화만으로 갱신을 찾지 않는다.
export function observeFibSpace(n: number, lang: Language, trace: TraceResult) {
  const code = fibSpaceCode(n, lang);
  if (!code || !trace.ok || trace.exitCode !== 0 || trace.terminatedReason || trace.truncated ||
      !trace.isRealExecution || trace.language !== lang || trace.steps.some(s => s.event === 'exception')) return;
  const table = observeTable(n, lang, trace, code, n + 1);
  if (!table) return;

  const lines = code.split('\n');
  const at = (prefix: string) => lines.findIndex(s => s.trim().replace(/^int /, '').startsWith(prefix)) + 1;
  const initPrev = at('prev = 0'), initCurr = at('curr = 1');
  const add = at('total = prev'), shift = at('prev = curr'), store = at('curr = total');
  const exit = at(n === 0 ? 'return prev' : 'return curr');
  const pairs: PairUpdate[] = [];
  let id: string | undefined;
  let result: number | undefined;
  let sum: PairUpdate['sum'];
  let expected = initPrev;
  let prev: number | undefined;
  let curr: number | undefined;
  for (const [index, step] of trace.steps.entries()) {
    const frame = step.frames.at(-1);
    if (step.functionName !== 'fib_pair' && frame?.functionName !== 'fib_pair') continue;
    if (index <= table.end || step.functionName !== 'fib_pair' || frame?.functionName !== 'fib_pair' ||
        !frame.id || frame.id === table.id || frame.exitKind || result !== undefined) return;
    const locals = new Map(frame.locals.map(v => [v.name, integer(v.value)]));
    if (locals.size !== frame.locals.length || locals.get('n') !== n ||
        [...locals.values()].includes(undefined)) return;
    if (step.event === 'call') {
      if (id || frame.parameterNames?.length !== 1 || frame.parameterNames[0] !== 'n' ||
          locals.size !== 1 || step.line !== at(lang === 'python' ? 'def fib_pair' : 'fib_pair(')) return;
      id = frame.id;
      continue;
    }
    if (frame.id !== id || (step.event !== 'line' && step.event !== 'return')) return;
    if (step.event === 'return') {
      result = integer(frame.returnValue);
      if (expected !== exit || step.line !== exit || result !== (curr ?? prev) ||
          locals.get('prev') !== prev || locals.get('curr') !== curr) return;
      continue;
    }

    // Python의 줄 이벤트는 실행 전이다. 다음 이벤트에서 대입 결과를 읽는다.
    const source = lang === 'python' ? trace.steps[index - 1] : step;
    if (source.frames.at(-1)?.id !== id) return;
    const line = source.line;
    const p = locals.get('prev'), c = locals.get('curr');
    const i = pairs.length;
    if (![initPrev, initCurr, add, shift, store].includes(line)) {
      if (p !== prev || c !== curr || sum) return;
      continue;
    }
    if (source.event !== 'line' || line !== expected || p === undefined) return;
    if (line === initPrev || line === initCurr) {
      if (p !== 0 || c !== (i === 0 ? undefined : 1)) return;
      expected = i === n ? exit : i === 0 ? initCurr : add;
    } else {
      const total = locals.get('total');
      if (i > n || locals.get('i') !== i || c === undefined || total === undefined) return;
      if (line === add) {
        if (p !== prev || c !== curr || total !== p + c) return;
        sum = { line, left: p, right: c, total };
        expected = shift;
      } else {
        if (!sum || total !== sum.total || p !== sum.right || c !== (line === shift ? sum.right : total)) return;
        expected = line === shift ? store : i === n ? exit : add;
      }
    }
    prev = p;
    curr = c;
    if (line === initPrev || line === initCurr || line === store) {
      const row = table.writes[i];
      if (!row || (c ?? p) !== row.result || (i > 0 && p !== row.slots[i-1])) return;
      pairs.push({ line, prev: p, curr: c, sum });
      sum = undefined;
    }
  }
  if (pairs.length !== n + 1 || result !== table.result) return;
  return { writes: table.writes, pairs, tableResult: table.result, result };
}

export type FibSpace = NonNullable<ReturnType<typeof observeFibSpace>>;
