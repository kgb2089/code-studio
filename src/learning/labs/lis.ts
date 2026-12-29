import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'pairs' | 'tails';
const MAX = 14;

function parse(raw: string): number[] | string {
  const values: number[] = [];
  for (const token of raw.split(',').map(text => text.trim())) {
    if (!/^-?\d{1,3}$/.test(token)) return `${token || '빈 항목'}을(를) 읽을 수 없습니다. -999~999의 정수만 쓸 수 있습니다.`;
    values.push(Number(token) || 0);
  }
  return values.length > MAX ? `숫자는 ${MAX}개까지 적을 수 있습니다.` : values;
}

export function runLis(values: readonly number[], mode: Mode): LabRun & { found: number[]; compares: number; stored: number } {
  const steps: LabStep[] = [];
  const output: string[] = [];
  const n = values.length;
  const length: number[] = [], before: number[] = [], tails: number[] = [];
  let compares = 0;
  const record = (text: string, marks: Record<number, LabTone> = {}, slots: Record<number, LabTone> = {}) => {
    const cells = (list: readonly (string | number)[], tones: Record<number, LabTone>) => list.map((item, i) => ({ label: String(i), text: String(item), tone: tones[i] }));
    steps.push({ text, view: {
      arrays: [{ title: '수열', cells: cells(values, marks) },
        mode === 'pairs' ? { title: '여기서 끝나는 가장 긴 길이', cells: cells(values.map((_, i) => length[i] ?? ''), marks) }
          : { title: '길이별로 가장 작은 끝 값', cells: tails.map((index, i) => ({ label: `길이 ${i + 1}`, text: String(values[index]), tone: slots[i], note: `${index}번` })) },
        { title: '바로 앞 값의 번호', cells: cells(values.map((_, i) => before[i] === undefined ? '' : before[i] < 0 ? '-' : before[i]), marks) }],
      facts: [['지금까지 비교', `${compares}번`]],
    } });
  };
  record(mode === 'pairs' ? '숫자마다 그 숫자로 끝나는 가장 긴 증가 부분 수열을 구합니다. 앞의 답을 모두 살펴봅니다.' : '길이마다 끝 값이 가장 작은 것만 남깁니다. 끝이 작을수록 뒤에 더 많은 수를 이을 수 있습니다.');
  let end = -1;
  if (mode === 'pairs') {
    for (let i = 0; i < n; i++) {
      let best = 1, from = -1;
      for (let j = 0; j < i; j++) {
        compares++;
        const fits = values[j] < values[i], better = fits && length[j] + 1 > best;
        if (better) { best = length[j] + 1; from = j; }
        record(`${values[j]} 뒤에 ${values[i]}을(를) 이을 수 ${fits ? `있습니다. 길이는 ${length[j]} + 1 = ${length[j] + 1}${better ? '로 지금까지 가장 깁니다.' : '이며 지금의 답보다 길지 않습니다.'}` : '없습니다. 앞의 값이 더 작아야 합니다.'}`, { [i]: 'active', [j]: fits ? 'seen' : 'bad' });
      }
      if (i) steps[steps.length - 1].ask = choices(`${i}번 숫자 ${values[i]}에서 끝나는 가장 긴 길이는 얼마일까요?`, String(best), [String(best + 1), String(best > 1 ? best - 1 : best + 2)]);
      length[i] = best; before[i] = from;
      if (end < 0 || best > length[end]) end = i;
      record(`${i}번 숫자 ${values[i]}에서 끝나는 길이는 ${best}입니다.${from < 0 ? ' 앞에 이을 숫자가 없어 혼자입니다.' : ` 바로 앞은 ${from}번의 ${values[from]}입니다.`}`, { [i]: 'good', ...(from < 0 ? {} : { [from]: 'seen' as const }) });
      output.push(`index ${i} value ${values[i]} length ${best} before ${from}`);
    }
  } else {
    for (let i = 0; i < n; i++) {
      let low = 0, high = tails.length;
      record(`${i}번 숫자 ${values[i]}을(를) 넣을 자리를 찾습니다. 끝 값은 언제나 작은 순서라 반씩 좁힐 수 있습니다.`, { [i]: 'active' });
      while (low < high) {
        const middle = (low + high) >> 1;
        compares++;
        const smaller = values[tails[middle]] < values[i];
        record(`길이 ${middle + 1}의 끝 값 ${values[tails[middle]]}은(는) ${values[i]}보다 ${smaller ? '작습니다. 더 긴 쪽을 봅니다.' : '작지 않습니다. 이 자리이거나 더 짧은 쪽입니다.'}`, { [i]: 'active' }, { [middle]: 'active' });
        if (smaller) low = middle + 1; else high = middle;
      }
      if (tails.length) steps[steps.length - 1].ask = choices(`${values[i]}은(는) 어느 자리에 들어갈까요?`, `길이 ${low + 1}`, [`길이 ${low + 2}`, `길이 ${low || 3}`]);
      const old = tails[low];
      before[i] = low ? tails[low - 1] : -1;
      tails[low] = i;
      length[i] = low + 1;
      record(old === undefined ? `${values[i]}이(가) 모든 끝 값보다 커서 길이 ${low + 1}을(를) 새로 만듭니다.` : values[old] === values[i] ? `길이 ${low + 1}의 끝 값은 이미 ${values[i]}입니다. 같은 값이라 길어지지 않습니다.` : `길이 ${low + 1}의 끝 값을 ${values[old]}에서 더 작은 ${values[i]}(으)로 바꿉니다. 길이는 그대로입니다.`, { [i]: 'good' }, { [low]: 'good' });
      output.push(`value ${values[i]} put ${low + 1} tails ${tails.map(index => values[index]).join(' ')}`);
    }
    end = tails[tails.length - 1];
  }
  const path: number[] = [];
  for (let at = end; at >= 0; at = before[at]) path.unshift(at);
  const found = path.map(index => values[index]);
  output.push(`length ${found.length} values ${found.join(' ')}`);
  record(`가장 긴 길이는 ${found.length}입니다. 앞 값의 번호를 거꾸로 따라가면 ${found.join(', ')}입니다.${mode === 'tails' && tails.map(index => values[index]).join() !== found.join() ? ' 끝 값 목록은 답의 수열과 다릅니다.' : ''}`, Object.fromEntries(path.map(index => [index, 'good' as const])));
  return { steps, output, found, compares, stored: mode === 'pairs' ? 2 * n : n + tails.length };
}

function code(values: readonly number[], mode: string, lang: Language): string {
  const pairs = mode === 'pairs';
  const title = pairs ? '최장 증가 부분 수열 · 앞의 답을 모두 살펴봅니다.' : '최장 증가 부분 수열 · 길이별로 가장 작은 끝 값을 남깁니다.';
  if (lang === 'python') return `# ${title}
values = [${values.join(', ')}]
n = len(values)
before = [-1] * n
${pairs ? `length = [1] * n
end = 0
for i in range(n):
    for j in range(i):
        if values[j] < values[i] and length[j] + 1 > length[i]:
            length[i] = length[j] + 1
            before[i] = j
    if length[i] > length[end]:
        end = i
    print("index", i, "value", values[i], "length", length[i], "before", before[i])
` : `tails = []
for i in range(n):
    low = 0
    high = len(tails)
    while low < high:
        middle = (low + high) // 2
        if values[tails[middle]] < values[i]:
            low = middle + 1
        else:
            high = middle
    if low > 0:
        before[i] = tails[low - 1]
    if low == len(tails):
        tails.append(i)
    else:
        tails[low] = i
    print("value", values[i], "put", low + 1, "tails", *[values[t] for t in tails])
end = tails[-1]
`}
found = []
while end >= 0:
    found.append(values[end])
    end = before[end]
print("length", len(found), "values", *reversed(found))
`;
  return `#include <stdio.h>

// ${title}
#define N ${values.length}

int values[N] = {${values.join(', ')}};
int before[N];

int main(void) {
${pairs ? `    int length[N];
    int end = 0;
    for (int i = 0; i < N; i++) {
        length[i] = 1;
        before[i] = -1;
        for (int j = 0; j < i; j++) {
            if (values[j] < values[i] && length[j] + 1 > length[i]) {
                length[i] = length[j] + 1;
                before[i] = j;
            }
        }
        if (length[i] > length[end]) {
            end = i;
        }
        printf("index %d value %d length %d before %d\\n", i, values[i], length[i], before[i]);
    }
` : `    int tails[N];
    int size = 0;
    for (int i = 0; i < N; i++) {
        int low = 0;
        int high = size;
        while (low < high) {
            int middle = (low + high) / 2;
            if (values[tails[middle]] < values[i]) {
                low = middle + 1;
            } else {
                high = middle;
            }
        }
        before[i] = low > 0 ? tails[low - 1] : -1;
        tails[low] = i;
        if (low == size) {
            size++;
        }
        printf("value %d put %d tails", values[i], low + 1);
        for (int t = 0; t < size; t++) {
            printf(" %d", values[tails[t]]);
        }
        printf("\\n");
    }
    int end = tails[size - 1];
`}
    int found[N];
    int count = 0;
    while (end >= 0) {
        found[count++] = values[end];
        end = before[end];
    }
    printf("length %d values", count);
    while (count > 0) {
        printf(" %d", found[--count]);
    }
    printf("\\n");
    return 0;
}
`;
}

export const lisLab: DeepLab<number[]> = {
  id: 'lis',
  title: '최장 증가 부분 수열 · 끝나는 곳으로 나누기',
  intro: ['순서를 지키며 몇 개를 골라 계속 커지게 만들 때 가장 많이 고르는 문제입니다. 떨어져 있는 숫자를 골라도 됩니다.',
    '어디에서 끝나는지로 문제를 나눕니다. 같은 문제라도 무엇을 저장하느냐에 따라 비교 횟수가 달라집니다.'],
  inputLabel: '수열',
  inputHint: `3, 1, 4, 1, 5 · -999~999, ${MAX}개까지`,
  examples: [
    { label: '섞인 수열', value: '10, 20, 5, 30, 15, 25, 8, 40' },
    { label: '계속 커지는 수열', value: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10' },
    { label: '끝 값 목록이 답과 다름', value: '3, 7, 9, 1, 8' },
  ],
  modes: [
    { id: 'pairs', label: '앞의 답 모두 보기', note: '숫자마다 앞의 모든 숫자와 견줍니다. 비교는 O(n²)입니다.' },
    { id: 'tails', label: '끝 값만 남기기', note: '길이마다 가장 작은 끝 값만 저장하고 이진 탐색으로 자리를 찾습니다. 비교는 O(n log n)입니다. 끝 값 목록은 길이만 알려 주므로 답의 수열은 앞 값의 번호로 되찾습니다.' },
  ],
  parse,
  build: (input, mode) => runLis(input, mode as Mode),
  code,
  compare(input) {
    return { title: '풀이별 비교와 저장 공간', columns: ['길이', '찾은 수열', '비교 횟수', '저장한 칸'],
      rows: lisLab.modes.map(({ id }) => { const { found, compares, stored } = runLis(input, id as Mode); return { mode: id, values: [String(found.length), found.join(' '), String(compares), String(stored)] }; }),
      note: '저장한 칸은 입력을 뺀 배열의 칸 수입니다. 가장 긴 수열이 여러 개면 방법마다 다른 것을 찾을 수 있습니다.' };
  },
};
