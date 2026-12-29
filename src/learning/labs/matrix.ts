import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'plain' | 'memo' | 'table';
const MAX = 6;
const span = (i: number, j: number) => i === j ? `A${i + 1}` : `A${i + 1}~A${j + 1}`;

function parse(raw: string): number[] | string {
  const sizes: number[] = [];
  for (const token of raw.split(',').map(text => text.trim())) {
    if (!/^\d{1,2}$/.test(token) || Number(token) === 0) return `${token || '빈 항목'}을(를) 읽을 수 없습니다. 1~99의 정수만 쓸 수 있습니다.`;
    sizes.push(Number(token));
  }
  return sizes.length < 3 || sizes.length > MAX + 1 ? `숫자를 3~${MAX + 1}개 적으세요. 숫자가 4개면 행렬은 3개입니다.` : sizes;
}

export function runMatrix(sizes: readonly number[], mode: Mode): LabRun & { best: number; calls: number; tried: number; stored: number } {
  const n = sizes.length - 1;
  const steps: LabStep[] = [];
  const output: string[] = [];
  const cost = new Map<string, number>(), cut = new Map<string, number>(), counts = new Map<string, number>();
  let calls = 0, tried = 0, reused = 0;
  const key = (i: number, j: number) => `${i},${j}`;
  const value = (i: number, j: number) => i === j ? 0 : cost.get(key(i, j))!;
  const record = (text: string, marks: [number, number, LabTone][] = [], seen: string[] = []) => {
    steps.push({ text, view: {
      table: { title: mode === 'plain' ? '구간마다 계산한 횟수' : '구간마다 가장 적은 곱셈 횟수', corner: '처음 \\ 끝', columns: Array.from({ length: n }, (_, j) => `A${j + 1}`),
        rows: Array.from({ length: n }, (_, i) => ({ label: `A${i + 1}`, cells: Array.from({ length: n }, (_, j) => {
          const text = j < i ? '' : mode === 'plain' ? String(counts.get(key(i, j)) ?? 0) : i === j ? '0' : String(cost.get(key(i, j)) ?? '');
          return { text, tone: marks.find(([a, b]) => a === i && b === j)?.[2] ?? (j < i ? 'muted' as const : undefined) };
        }) })) },
      facts: [...(seen.length ? [['나눈 곳별 횟수', seen.join(', ')] as [string, string]] : []), ...(mode === 'table' ? [] : [['함수를 부른 횟수', `${calls}번`] as [string, string]]),
        ...(mode === 'memo' ? [['저장한 값을 다시 쓴 횟수', `${reused}번`] as [string, string]] : []), ['나눠 본 횟수', `${tried}번`]],
    } });
  };
  /** 한 구간을 나눌 수 있는 모든 곳에서 비교한다. */
  function decide(i: number, j: number, part: (a: number, b: number) => number): number {
    let best = Infinity, at = i;
    const seen: string[] = [], all: number[] = [];
    for (let k = i; k < j; k++) {
      const left = part(i, k), right = part(k + 1, j), join = sizes[i] * sizes[k + 1] * sizes[j + 1];
      const sum = left + right + join;
      tried++; all.push(sum); seen.push(`A${k + 1} 뒤 ${sum}`);
      if (sum < best) { best = sum; at = k; }
      if (mode !== 'plain') record(`${span(i, j)}을(를) A${k + 1} 뒤에서 나눕니다. 왼쪽 ${left} + 오른쪽 ${right} + 마지막 곱셈 ${sizes[i]}×${sizes[k + 1]}×${sizes[j + 1]} = ${sum}번입니다.`,
        [[i, j, 'active'], [i, k, 'seen'], [k + 1, j, 'seen']], [...seen]);
    }
    if (mode !== 'plain') {
      const others = all.flatMap((sum, index) => sum === best ? [] : [`A${i + index + 1} 뒤`]);
      if (others.length) steps[steps.length - 1].ask = choices(`${span(i, j)}은(는) 어디에서 나눌까요?`, `A${at + 1} 뒤`, others);
      cost.set(key(i, j), best); cut.set(key(i, j), at);
      record(`${span(i, j)}의 답은 ${best}번이고 A${at + 1} 뒤에서 나눕니다. ${mode === 'memo' ? '다시 필요할 때 쓰도록 저장합니다.' : '더 긴 구간에서 이 값을 씁니다.'}`, [[i, j, 'good']], seen);
      output.push(`${i + 1}-${j + 1} cost ${best} split ${at + 1}`);
    }
    return best;
  }
  function recurse(i: number, j: number): number {
    calls++;
    const count = (counts.get(key(i, j)) ?? 0) + 1;
    counts.set(key(i, j), count);
    if (mode === 'plain') {
      record(`${span(i, j)}을(를) ${count > 1 ? `${count}번째로 다시 계산합니다` : '처음 계산합니다'}.${i === j ? ' 행렬 하나는 곱할 것이 없어 0번입니다.' : ` 나눌 수 있는 곳 ${j - i}군데를 모두 봅니다.`}`, [[i, j, count > 1 ? 'bad' : 'active']]);
      return i === j ? 0 : decide(i, j, recurse);
    }
    if (i === j) return 0;
    const saved = cost.get(key(i, j));
    record(`${span(i, j)}의 답이 필요합니다. 저장한 값이 있는지 봅니다.`, [[i, j, 'active']]);
    steps[steps.length - 1].ask = choices('어떻게 할까요?', saved === undefined ? '새로 계산한다' : '저장한 값을 쓴다', ['새로 계산한다', '저장한 값을 쓴다']);
    if (saved !== undefined) { reused++; record(`${span(i, j)}은(는) 이미 ${saved}번으로 계산했습니다. 나누지 않고 그대로 씁니다.`, [[i, j, 'good']]); return saved; }
    record(`${span(i, j)}은(는) 처음입니다. 나눌 수 있는 곳 ${j - i}군데를 봅니다.`, [[i, j, 'active']]);
    return decide(i, j, recurse);
  }
  const order = (i: number, j: number): string => {
    if (i === j) return `A${i + 1}`;
    const k = cut.get(key(i, j))!;
    return `(${order(i, k)} ${order(k + 1, j)})`;
  };

  record(`A1은 ${sizes[0]}×${sizes[1]} 행렬${n > 1 ? `, A${n}은 ${sizes[n - 1]}×${sizes[n]} 행렬` : ''}입니다. a×b와 b×c 행렬을 곱하면 숫자를 a×b×c번 곱합니다.`);
  if (mode === 'table') for (let length = 2; length <= n; length++) for (let i = 0; i + length <= n; i++) decide(i, i + length - 1, value);
  else recurse(0, n - 1);
  let straight = 0;
  for (let k = 1; k < n; k++) straight += sizes[0] * sizes[k] * sizes[k + 1];
  let best = cost.get(key(0, n - 1))!;
  if (mode === 'plain') {
    // 단계를 남기지 않고 같은 점화식으로 답을 구한다.
    const memo = new Map<string, number>();
    const solve = (i: number, j: number): number => {
      if (i === j) return 0;
      const known = memo.get(key(i, j));
      if (known !== undefined) return known;
      let low = Infinity;
      for (let k = i; k < j; k++) low = Math.min(low, solve(i, k) + solve(k + 1, j) + sizes[i] * sizes[k + 1] * sizes[j + 1]);
      memo.set(key(i, j), low);
      return low;
    };
    best = solve(0, n - 1);
    output.push(`best ${best} calls ${calls} tried ${tried}`);
    record(`답은 ${best}번입니다. 서로 다른 구간은 ${n * (n + 1) / 2}개뿐인데 함수를 ${calls}번 불렀습니다.`, [[0, n - 1, 'good']]);
  } else {
    output.push(`best ${best} order ${order(0, n - 1)}${mode === 'memo' ? ` calls ${calls} reused ${reused}` : ''} tried ${tried}`);
    record(`${order(0, n - 1)} 순서로 곱하면 ${best}번입니다. 왼쪽부터 차례로 곱하면 ${straight}번입니다.`, [[0, n - 1, 'good']]);
  }
  return { steps, output, best, calls, tried, stored: mode === 'plain' ? 0 : cost.size };
}

function code(sizes: readonly number[], mode: string, lang: Language): string {
  const python = lang === 'python', table = mode === 'table', memo = mode === 'memo', saves = table || memo;
  const title = { plain: '행렬 곱셈 순서 · 저장하지 않는 재귀', memo: '행렬 곱셈 순서 · 저장하는 재귀', table: '행렬 곱셈 순서 · 짧은 구간부터 채우는 표' }[mode];
  if (python) return `# ${title}
sizes = [${sizes.join(', ')}]
n = len(sizes) - 1
${saves ? 'cost = [[0] * n for _ in range(n)]\nsplit = [[0] * n for _ in range(n)]\n' : ''}${memo ? 'known = [[False] * n for _ in range(n)]\nreused = 0\n' : ''}${table ? '' : 'calls = 0\n'}tried = 0
${table ? '' : `
def solve(i, j):
    global calls, ${memo ? 'reused, ' : ''}tried
    calls += 1
    if i == j:
        return 0
${memo ? `    if known[i][j]:
        reused += 1
        return cost[i][j]
` : ''}    best = None
    for k in range(i, j):
        total = solve(i, k) + solve(k + 1, j) + sizes[i] * sizes[k + 1] * sizes[j + 1]
        tried += 1
        if best is None or total < best:
            best = total
${memo ? `            split[i][j] = k
    known[i][j] = True
    cost[i][j] = best
    print(f"{i + 1}-{j + 1} cost {best} split {split[i][j] + 1}")
` : ''}    return best
`}${saves ? `
def order(i, j):
    if i == j:
        return f"A{i + 1}"
    k = split[i][j]
    return f"({order(i, k)} {order(k + 1, j)})"
` : ''}
${table ? `for length in range(2, n + 1):
    for i in range(n - length + 1):
        j = i + length - 1
        best = None
        for k in range(i, j):
            total = cost[i][k] + cost[k + 1][j] + sizes[i] * sizes[k + 1] * sizes[j + 1]
            tried += 1
            if best is None or total < best:
                best = total
                split[i][j] = k
        cost[i][j] = best
        print(f"{i + 1}-{j + 1} cost {best} split {split[i][j] + 1}")
print("best", cost[0][n - 1], "order", order(0, n - 1), "tried", tried)
` : memo ? `best = solve(0, n - 1)
print("best", best, "order", order(0, n - 1), "calls", calls, "reused", reused, "tried", tried)
` : `best = solve(0, n - 1)
print("best", best, "calls", calls, "tried", tried)
`}`;
  return `#include <stdio.h>
${memo ? '#include <stdbool.h>\n' : ''}
// ${title}
#define N ${sizes.length - 1}

int sizes[N + 1] = {${sizes.join(', ')}};
${saves ? 'int cost[N][N];\nint split[N][N];\n' : ''}${memo ? 'bool known[N][N];\nint reused = 0;\n' : ''}${table ? '' : 'int calls = 0;\n'}int tried = 0;
${table ? '' : `
int solve(int i, int j) {
    calls++;
    if (i == j) {
        return 0;
    }
${memo ? `    if (known[i][j]) {
        reused++;
        return cost[i][j];
    }
` : ''}    int best = -1;
    for (int k = i; k < j; k++) {
        int total = solve(i, k) + solve(k + 1, j) + sizes[i] * sizes[k + 1] * sizes[j + 1];
        tried++;
        if (best < 0 || total < best) {
            best = total;
${memo ? '            split[i][j] = k;\n' : ''}        }
    }
${memo ? `    known[i][j] = true;
    cost[i][j] = best;
    printf("%d-%d cost %d split %d\\n", i + 1, j + 1, best, split[i][j] + 1);
` : ''}    return best;
}
`}${saves ? `
void order(int i, int j) {
    if (i == j) {
        printf("A%d", i + 1);
        return;
    }
    printf("(");
    order(i, split[i][j]);
    printf(" ");
    order(split[i][j] + 1, j);
    printf(")");
}
` : ''}
int main(void) {
${table ? `    for (int length = 2; length <= N; length++) {
        for (int i = 0; i + length <= N; i++) {
            int j = i + length - 1;
            int best = -1;
            for (int k = i; k < j; k++) {
                int total = cost[i][k] + cost[k + 1][j] + sizes[i] * sizes[k + 1] * sizes[j + 1];
                tried++;
                if (best < 0 || total < best) {
                    best = total;
                    split[i][j] = k;
                }
            }
            cost[i][j] = best;
            printf("%d-%d cost %d split %d\\n", i + 1, j + 1, best, split[i][j] + 1);
        }
    }
    printf("best %d order ", cost[0][N - 1]);
    order(0, N - 1);
    printf(" tried %d\\n", tried);
` : memo ? `    int best = solve(0, N - 1);
    printf("best %d order ", best);
    order(0, N - 1);
    printf(" calls %d reused %d tried %d\\n", calls, reused, tried);
` : `    int best = solve(0, N - 1);
    printf("best %d calls %d tried %d\\n", best, calls, tried);
`}    return 0;
}
`;
}

export const matrixLab: DeepLab<number[]> = {
  id: 'matrix',
  title: '행렬 곱셈 순서 · 구간으로 나누기',
  intro: ['행렬 여러 개를 곱할 때는 묶는 순서에 따라 숫자를 곱하는 횟수가 크게 달라집니다. 답은 어느 순서로 묶어도 같습니다.',
    '마지막에 곱하는 곳을 하나 정하면 왼쪽 구간과 오른쪽 구간의 문제로 나뉩니다. 저장하는 단위는 구간의 처음과 끝입니다.'],
  inputLabel: '행렬의 크기',
  inputHint: `10, 30, 5, 60은 10×30, 30×5, 5×60 행렬 3개 · 1~99, 숫자 ${MAX + 1}개까지`,
  examples: [
    { label: '행렬 4개', value: '10, 30, 5, 60, 8' },
    { label: '행렬 3개', value: '10, 90, 5, 50' },
    { label: '행렬 6개', value: '30, 35, 15, 5, 10, 20, 25' },
  ],
  modes: [
    { id: 'table', label: '짧은 구간부터 표', note: '길이 2인 구간부터 채우면 긴 구간을 볼 때 필요한 값이 이미 있습니다. 구간은 O(n²)개, 나눠 보는 횟수는 O(n³)입니다.' },
    { id: 'memo', label: '저장하는 재귀', note: '필요한 구간만 재귀로 내려가고 한 번 구한 답은 저장합니다. 나눠 보는 횟수와 저장 공간은 표와 같습니다.' },
    { id: 'plain', label: '저장하지 않는 재귀', note: '저장 공간은 쓰지 않지만 같은 구간을 여러 번 계산합니다. 행렬이 하나 늘 때마다 함수를 부르는 횟수가 3배가 됩니다.' },
  ],
  parse,
  build: (input, mode) => runMatrix(input, mode as Mode),
  code,
  compare(input) {
    return { title: '풀이별 계산과 저장 공간', columns: ['가장 적은 곱셈', '함수를 부른 횟수', '나눠 본 횟수', '저장한 구간'],
      rows: matrixLab.modes.map(({ id }) => { const { best, calls, tried, stored } = runMatrix(input, id as Mode); return { mode: id, values: [String(best), id === 'table' ? '-' : String(calls), String(tried), String(stored)] }; }),
      note: '저장한 구간마다 횟수와 나눈 곳을 적습니다. 저장하지 않는 재귀도 함수 호출이 쌓이는 만큼은 메모리를 씁니다.' };
  },
};
