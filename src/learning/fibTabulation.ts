import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult } from '../types/trace';
import { memoDefinition, observeMemo, readFibSlots } from './fibComparison';
import { integer } from './recursionPrediction';

export function tableDefinition(lang: Language, size = 8) {
  return lang === 'python' ? `def fib_table(n):
    dp = [-1] * ${size}
    for i in range(n + 1):
        if i <= 1:
            dp[i] = i
        else:
            dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]` : `int fib_table(int n) {
    int dp[${size}] = {${Array(size).fill(-1).join(', ')}};
    int i = 0;
    for (i = 0; i <= n; i++) {
        if (i <= 1) {
            dp[i] = i;
        } else {
            dp[i] = dp[i - 1] + dp[i - 2];
        }
    }
    return dp[n];
}`;
}

export function tabulationCode(n: number, lang: Language) {
  if (!Number.isInteger(n) || n < 0 || n > 7) return '';
  const memo = memoDefinition(lang);
  return lang === 'python' ? `${memo}

${tableDefinition(lang)}

print("메모이제이션", fib_memo(${n}))
print("상향식", fib_table(${n}))
` : `#include <stdio.h>

${memo}

${tableDefinition(lang)}

int main(void) {
    printf("메모이제이션 %d\\n", fib_memo(${n}));
    printf("상향식 %d\\n", fib_table(${n}));
    return 0;
}
`;
}

export interface TableWrite {
  argument: number;
  result: number;
  line: number;
  slots: number[];
}

export function observeTabulation(n: number, lang: Language, trace: TraceResult) {
  const code = tabulationCode(n, lang);
  const returns = observeMemo(n, lang, trace, code);
  if (!returns) return;
  const memo = returns.filter(r => r.reusedFrom === undefined);
  const table = observeTable(n, lang, trace, code);
  if (!table || trace.steps.slice(table.start).some(s => s.functionName === 'fib_memo')) return;
  const { writes, result } = table;
  const memoResult = returns.at(-1)!.result;
  if (result !== memoResult ||
      memo.some(row => writes[row.argument]?.result !== row.result)) return;
  return { memo, writes, memoResult, result };
}

export type Tabulation = NonNullable<ReturnType<typeof observeTabulation>>;

// 27단계는 항상 여덟 칸, 28단계는 입력에 맞춰 n+1칸을 만든다.
export function observeTable(n: number, lang: Language, trace: TraceResult, code: string, size = 8) {
  let start = -1;
  let end = -1;
  const lines = code.split('\n');
  const baseLine = lines.findIndex(s => s.trim().startsWith('dp[i] = i')) + 1;
  const sumLine = lines.findIndex(s => s.trim().startsWith('dp[i] = dp')) + 1;
  const returnLine = lines.findIndex(s => s.trim().startsWith('return dp[n]')) + 1;
  const writes: TableWrite[] = [];
  let id: string | undefined;
  let previous: number[] | undefined;
  let result: number | undefined;

  for (const [index, step] of trace.steps.entries()) {
    const frame = step.frames.at(-1);
    if (step.functionName !== 'fib_table' && frame?.functionName !== 'fib_table') continue;
    if (step.functionName !== 'fib_table' || frame?.functionName !== 'fib_table' ||
        !frame.id || frame.exitKind || result !== undefined) return;
    const args = frame.locals.filter(v => v.name === 'n');
    if (args.length !== 1 || integer(args[0].value) !== n) return;

    if (step.event === 'call') {
      if (id || frame.parameterNames?.length !== 1 || frame.parameterNames[0] !== 'n') return;
      start = index;
      id = frame.id;
      continue;
    }
    if (frame.id !== id || (step.event !== 'line' && step.event !== 'return')) return;
    const slots = readFibSlots(frame.locals, 'dp', size);
    if (!previous) {
      if (step.event !== 'line') return;
      if (!slots && !frame.locals.some(v => v.name === 'dp')) continue;
      if (!slots || slots.some(value => value !== -1)) return;
      previous = slots;
      continue;
    }
    if (!slots) return;
    // Python은 대입 행 직전, C17은 대입 직후의 상태를 기록한다.
    const source = lang === 'python' ? trace.steps[index-1] : step;
    const line = source.line;
    const changed = slots.flatMap((v,i) => v === previous![i] ? [] : [i]);
    if (line === baseLine || line === sumLine) {
      const indices = frame.locals.filter(v => v.name === 'i');
      const i = changed[0];
      if (source.frames.at(-1)?.id !== id || source.event !== 'line' || step.event !== 'line' ||
          changed.length !== 1 || i !== writes.length || i > n || previous[i] !== -1 ||
          indices.length !== 1 || integer(indices[0].value) !== i ||
          line !== (i < 2 ? baseLine : sumLine) ||
          slots[i] !== (i < 2 ? i : previous[i-1] + previous[i-2])) return;
      writes.push({argument:i, result:slots[i], line, slots});
    } else if (changed.length) return;
    previous = slots;
    if (step.event === 'return') {
      end = index;
      result = integer(frame.returnValue);
      if (step.line !== returnLine || result === undefined || result !== slots[n]) return;
    }
  }

  if (result === undefined || writes.length !== n + 1) return;
  return { writes, result, start, end, id };
}
