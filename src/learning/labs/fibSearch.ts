import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'fib' | 'half';
export interface SearchInput { values: number[]; target: number }
const MAX = 20;

function parse(raw: string): SearchInput | string {
  const [left, right, more] = raw.split('|');
  if (right === undefined || more !== undefined) return '정렬된 숫자와 찾을 값을 | 하나로 나누어 적으세요.';
  const values: number[] = [];
  for (const token of left.split(',').map(text => text.trim())) {
    if (!/^-?\d{1,3}$/.test(token)) return `${token || '빈 항목'}을(를) 읽을 수 없습니다. -999~999의 정수만 쓸 수 있습니다.`;
    values.push(Number(token) || 0);
  }
  if (values.length > MAX) return `숫자는 ${MAX}개까지 적을 수 있습니다.`;
  if (values.some((value, i) => i > 0 && values[i - 1] >= value)) return '앞의 것보다 큰 숫자를 차례로 적으세요. 정렬되어 있어야 버릴 쪽을 정할 수 있습니다.';
  const target = right.trim();
  return /^-?\d{1,3}$/.test(target) ? { values, target: Number(target) || 0 } : '찾을 값은 -999~999의 정수 하나로 적으세요.';
}

/** 칸의 수보다 1 큰 수가 피보나치 수가 되도록 뒤에 빈칸을 붙인다. [i, p, q]는 처음 볼 자리와 그다음 두 피보나치 수다. */
export function firstMove(count: number): { room: number; i: number; p: number; q: number } {
  let q = 0, p = 1, i = 1;
  while (i + p - 1 < count) [q, p, i] = [p, i, i + p];
  return { room: i + p - 1, i, p, q };
}

export function runSearch({ values, target }: SearchInput, mode: Mode): LabRun & { probes: number[]; found: number; compares: number } {
  const steps: LabStep[] = [], output: string[] = [], probes: number[] = [], n = values.length;
  const start = firstMove(n), room = mode === 'fib' ? start.room : n;
  let low = 1, high = room, compares = 0, found = 0;
  const record = (text: string, at = 0, tone: LabTone = 'active', facts: [string, string][] = []) => {
    const cells = Array.from({ length: room }, (_, k) => { const no = k + 1;
      return { label: String(no), text: no > n ? '빈칸' : String(values[k]), tone: no === at ? tone : no < low || no > high ? 'muted' as const : undefined, note: no === at ? '지금' : undefined }; });
    steps.push({ text, view: { arrays: [{ title: '정렬된 배열 · 번호는 1부터', cells }], facts: [['찾는 값', String(target)], ...facts, ['지금까지 견줌', `${compares}번`]] } });
  };
  /** 자리 하나를 보고 견준 결과를 적는다. 빈칸은 견주지 않고 큰 값으로 여긴다. */
  const look = (at: number, facts: [string, string][]) => {
    probes.push(at);
    if (at > n) { output.push(`check ${at} empty`); return 1; }
    compares++;
    output.push(`check ${at} value ${values[at - 1]}`);
    const way = Math.sign(values[at - 1] - target);
    if (!way) { found = at; record(`${at}번의 ${values[at - 1]}이(가) 찾는 값입니다.`, at, 'good', facts); }
    return way;
  };
  const guess = (at: number) => { steps[steps.length - 1].ask = choices('다음에는 몇 번을 볼까요?', `${at}번`, [`${at > 1 ? at - 1 : at + 2}번`, `${at + 1}번`]); };
  if (mode === 'fib') {
    let { i, p, q } = start;
    record(`칸이 ${n}개입니다. 피보나치 수보다 1 작은 수로 맞추면 ${room}개입니다.${room > n ? ` 뒤의 ${room - n}칸은 비어 있고, 찾는 값보다 크다고 여깁니다.` : ' 빈칸은 필요 없습니다.'} 가장 큰 피보나치 수 ${i}번부터 봅니다.`, i, 'active', [['피보나치 수', `${i}, ${p}, ${q}`]]);
    for (;;) {
      const facts = (): [string, string][] => [['피보나치 수', `${p + q}, ${p}, ${q}`]], way = look(i, facts());
      if (!way) break;
      const name = i > n ? `${i}번은 빈칸이라 크다고 여깁니다.` : `${i}번의 ${values[i - 1]}은(는) ${target}보다 ${way > 0 ? '큽니다.' : '작습니다.'}`;
      if (way > 0) {
        high = i - 1;
        if (!q) { record(`${name} 왼쪽에 남은 칸이 없습니다. 찾는 값이 없습니다.`, i, 'bad', facts()); break; }
        const old = i; i -= q; [p, q] = [q, p - q];
        record(`${name} ${old}번부터 오른쪽을 버리고 왼쪽으로 ${old - i}칸 옮깁니다. ${old} − ${old - i} = ${i}`, i, 'active', facts());
      } else {
        low = i + 1;
        if (p === 1) { record(`${name} 오른쪽에 남은 칸이 없습니다. 찾는 값이 없습니다.`, i, 'bad', facts()); break; }
        const old = i; i += q; p -= q; q -= p;
        record(`${name} ${old}번부터 왼쪽을 버리고 오른쪽으로 ${i - old}칸 옮깁니다. ${old} + ${i - old} = ${i}`, i, 'active', facts());
      }
      if (steps.length > 1) { const last = steps.pop()!; guess(i); steps.push(last); }
    }
  } else {
    record(`1번부터 ${n}번까지 모두 후보입니다. 가운데를 봅니다.`);
    while (low <= high) {
      const at = Math.floor((low + high) / 2);
      guess(at);
      const range: [string, string][] = [['남은 범위', `${low}~${high}번`]];
      record(`(${low} + ${high}) ÷ 2의 몫은 ${at}입니다. ${at}번을 봅니다.`, at, 'active', range);
      const way = look(at, range);
      if (!way) break;
      if (way > 0) high = at - 1; else low = at + 1;
      record(`${at}번의 ${values[at - 1]}은(는) ${target}보다 ${way > 0 ? '큽니다. 오른쪽을' : '작습니다. 왼쪽을'} 버립니다.${low > high ? ' 남은 칸이 없습니다. 찾는 값이 없습니다.' : ''}`, at, low > high ? 'bad' : 'seen', low > high ? [] : [['남은 범위', `${low}~${high}번`]]);
    }
  }
  output.push(found ? `found ${found} compares ${compares}` : `not found compares ${compares}`);
  return { steps, output, probes, found, compares };
}

function code({ values, target }: SearchInput, mode: string, lang: Language): string {
  const fib = mode === 'fib', title = fib ? '피보나치 탐색 · 더하기와 빼기로만 다음 자리를 정합니다.' : '이진 탐색 · 가운데를 봅니다.';
  if (lang === 'python') return `# ${title}
values = [${values.join(', ')}]
target = ${target}
n = len(values)
found = 0
compares = 0
${fib ? `# i번을 먼저 보고, p와 q는 그다음 두 피보나치 수다.
i, p, q = 1, 1, 0
while i + p - 1 < n:
    i, p, q = i + p, i, p
while True:
    if i <= n:
        value = values[i - 1]
        compares += 1
        print("check", i, "value", value)
        if value == target:
            found = i
            break
    else:
        print("check", i, "empty")
    if i > n or value > target:
        if q == 0:
            break
        i -= q
        p, q = q, p - q
    else:
        if p == 1:
            break
        i += q
        p -= q
        q -= p
` : `low = 1
high = n
while low <= high:
    i = (low + high) // 2
    value = values[i - 1]
    compares += 1
    print("check", i, "value", value)
    if value == target:
        found = i
        break
    if value > target:
        high = i - 1
    else:
        low = i + 1
`}if found:
    print("found", found, "compares", compares)
else:
    print("not found compares", compares)
`;
  return `#include <stdio.h>

// ${title}
#define N ${values.length}

int values[N] = {${values.join(', ')}};

int main(void) {
    int target = ${target};
    int found = 0;
    int compares = 0;
${fib ? `    // i번을 먼저 보고, p와 q는 그다음 두 피보나치 수다.
    int i = 1, p = 1, q = 0;
    while (i + p - 1 < N) {
        int next = i + p;
        q = p;
        p = i;
        i = next;
    }
    while (1) {
        int larger = 1;
        if (i <= N) {
            int value = values[i - 1];
            compares++;
            printf("check %d value %d\\n", i, value);
            if (value == target) {
                found = i;
                break;
            }
            larger = value > target;
        } else {
            printf("check %d empty\\n", i);
        }
        if (larger) {
            if (q == 0) {
                break;
            }
            int rest = p - q;
            i -= q;
            p = q;
            q = rest;
        } else {
            if (p == 1) {
                break;
            }
            i += q;
            p -= q;
            q -= p;
        }
    }
` : `    int low = 1;
    int high = N;
    while (low <= high) {
        int i = (low + high) / 2;
        int value = values[i - 1];
        compares++;
        printf("check %d value %d\\n", i, value);
        if (value == target) {
            found = i;
            break;
        }
        if (value > target) {
            high = i - 1;
        } else {
            low = i + 1;
        }
    }
`}    if (found) {
        printf("found %d compares %d\\n", found, compares);
    } else {
        printf("not found compares %d\\n", compares);
    }
    return 0;
}
`;
}

/** 있는 값과 없는 값을 모두 찾아 보고 가장 많이 견준 횟수를 센다. */
const worst = (values: number[], mode: Mode) => Math.max(...[...values, -1000, ...values.map(value => value + 0.5)].map(target => runSearch({ values, target }, mode).compares));

export const fibSearchLab: DeepLab<SearchInput> = {
  id: 'fibonacci-search', title: '피보나치 탐색',
  intro: ['이진 탐색은 가운데를 보려고 매번 2로 나눕니다. 피보나치 탐색은 나누지 않고 더하기와 빼기만으로 다음에 볼 자리를 정합니다. 2016학년도 임용에 나왔습니다.',
    '피보나치 수는 앞의 두 수를 더해 만듭니다. 1, 1, 2, 3, 5, 8, 13처럼 이어집니다. 칸이 12개면 13보다 1 작으므로 13의 바로 앞 수인 8번을 먼저 봅니다. 찾는 값이 더 작으면 왼쪽에 7칸, 더 크면 오른쪽에 4칸이 남습니다. 둘 다 피보나치 수보다 1 작은 수라서 같은 방법을 되풀이합니다.'],
  inputLabel: '정렬된 숫자 | 찾을 값', inputHint: `작은 것부터 ${MAX}개까지. 예: 3, 8, 15, 22 | 15`,
  examples: [
    { label: '12칸에서 찾기', value: '3, 8, 15, 22, 27, 34, 41, 49, 56, 63, 70, 88 | 63' },
    { label: '없는 값', value: '3, 8, 15, 22, 27, 34, 41, 49, 56, 63, 70, 88 | 30' },
    { label: '빈칸이 생길 때', value: '4, 9, 13, 20, 26, 31, 45, 52, 60 | 60' },
  ],
  modes: [
    { id: 'fib', label: '피보나치 탐색', note: '피보나치 수만큼 왼쪽이나 오른쪽으로 옮깁니다.' },
    { id: 'half', label: '이진 탐색', note: '남은 범위의 가운데를 봅니다. 번호는 견주기 쉽게 1부터 셉니다.' },
  ],
  parse, build: (input, mode) => runSearch(input, mode as Mode), code,
  compare: input => ({
    title: '같은 배열에서 견주기', columns: ['지금 견준 횟수', '가장 많을 때', '다음 자리 구하기'],
    rows: (['fib', 'half'] as const).map(mode => ({ mode, values: [`${runSearch(input, mode).compares}번`, `${worst(input.values, mode)}번`, mode === 'fib' ? '더하기와 빼기' : '더하고 2로 나누기'] })),
    note: '둘 다 O(log n)입니다. 피보나치 탐색이 조금 더 많이 견줄 수 있지만 나눗셈을 하지 않습니다. 나눗셈이 느린 컴퓨터에서 쓰려고 만든 방법입니다.',
  }),
};
