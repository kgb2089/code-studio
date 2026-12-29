import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRow, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'full' | 'two' | 'one';
export type TextPair = [string, string];
const MAX = 8;

function parse(raw: string): TextPair | string {
  const parts = raw.split(',').map(text => text.trim());
  if (parts.length !== 2) return '두 문자열을 쉼표 하나로 나눠 적으세요.';
  for (const part of parts) if (!new RegExp(`^[A-Za-z0-9]{1,${MAX}}$`).test(part)) return `${part || '빈 문자열'}을(를) 읽을 수 없습니다. 영문자와 숫자로 1~${MAX}글자를 적으세요.`;
  return parts as TextPair;
}

export function runLcs([a, b]: TextPair, mode: Mode): LabRun & { length: number; text?: string; stored: number } {
  const steps: LabStep[] = [];
  const output: string[] = [];
  const grid: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i && j ? -1 : 0));
  // 한 줄 방식에서 화면에 보일 줄과 대각선 값
  const row = [...grid[0]];
  let diagonal = 0;
  const columns = ['', ...b];
  const show = (value: number) => value < 0 ? '' : String(value);
  const record = (text: string, i: number, marks: [number, number, LabTone][] = []) => {
    const cells = (r: number, values: readonly number[]) => values.map((value, j) => ({ text: show(value), tone: marks.find(([x, y]) => x === r && y === j)?.[2] }));
    const rows: LabRow[] = mode === 'full' ? grid.map((values, r) => ({ label: r ? a[r - 1] : '처음', cells: cells(r, values) }))
      : mode === 'two' ? [Math.max(0, i - 1), i].filter((r, at, all) => all.indexOf(r) === at).map(r => ({ label: `${r === i && i ? '지금 줄' : '앞 줄'} · ${r ? a[r - 1] : '처음'}`, cells: cells(r, grid[r]) }))
        : [{ label: i ? `한 줄 · ${a[i - 1]}` : '한 줄', cells: cells(i, row) }];
    steps.push({ text, view: { table: { title: '앞부분끼리의 가장 긴 공통 부분 수열 길이', corner: '', columns, rows },
      facts: [['저장한 칸', `${stored}칸`], ...(mode === 'one' ? [['따로 둔 대각선 값', String(diagonal)] as [string, string]] : [])] } });
  };
  const stored = mode === 'full' ? (a.length + 1) * (b.length + 1) : mode === 'two' ? 2 * (b.length + 1) : b.length + 2;
  record(`${a}의 앞부분과 ${b}의 앞부분을 견줍니다. 한쪽이 비어 있으면 공통 부분은 0글자입니다.`, 0);
  for (let i = 1; i <= a.length; i++) {
    if (mode === 'one') diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1], up = grid[i - 1][j], left = grid[i][j - 1], corner = grid[i - 1][j - 1];
      const value = same ? corner + 1 : Math.max(up, left);
      record(same ? `${i}번째 ${a[i - 1]}와(과) ${j}번째 ${b[j - 1]}이(가) 같습니다. 둘 다 빼고 얻은 대각선의 ${corner}에 1을 더합니다.`
        : `${i}번째 ${a[i - 1]}와(과) ${j}번째 ${b[j - 1]}이(가) 다릅니다. ${mode === 'one' ? '아직 바꾸지 않은 이 칸의' : '위의'} ${up}와(과) 왼쪽의 ${left} 중 큰 값을 씁니다.`, i,
        [[i, j, 'active'], ...(same ? [[i - 1, j - 1, 'seen'] as [number, number, LabTone]] : [[i - 1, j, 'seen'], [i, j - 1, 'seen']] as [number, number, LabTone][])]);
      steps[steps.length - 1].ask = choices('이 칸에 들어갈 값은 얼마일까요?', String(value), [String(value + 1), String(value ? value - 1 : value + 2)]);
      grid[i][j] = value;
      if (mode === 'one') { diagonal = up; row[j] = value; }
      record(`${a.slice(0, i)}와(과) ${b.slice(0, j)}의 답은 ${value}입니다.${mode === 'one' ? ` 덮어쓰기 전의 ${up}은(는) 다음 칸의 대각선으로 남깁니다.` : ''}`, i, [[i, j, 'good']]);
    }
    output.push(`row ${a[i - 1]} ${grid[i].join(' ')}`);
  }
  const length = grid[a.length][b.length];
  let text: string | undefined;
  if (mode === 'full') {
    const path: [number, number, LabTone][] = [];
    let i = a.length, j = b.length;
    text = '';
    while (i && j) {
      if (a[i - 1] === b[j - 1]) {
        path.push([i, j, 'good']); text = a[i - 1] + text;
        record(`${a[i - 1]}이(가) 같은 칸입니다. ${a[i - 1]}을(를) 답의 앞에 붙이고 대각선으로 갑니다.`, a.length, [...path]);
        i--; j--;
      } else {
        path.push([i, j, 'seen']);
        const goUp = grid[i - 1][j] >= grid[i][j - 1];
        record(`글자가 다릅니다. 값이 ${goUp ? '작지 않은 위쪽' : '더 큰 왼쪽'}으로 갑니다.`, a.length, [...path]);
        if (goUp) i--; else j--;
      }
    }
    output.push(`length ${length} text ${text || '-'} cells ${stored}`);
    record(length ? `가장 긴 공통 부분 수열은 ${text}, ${length}글자입니다. 표를 모두 남겨 두어 글자를 되찾을 수 있습니다.` : '공통으로 들어 있는 글자가 없습니다.', a.length, path);
  } else {
    output.push(`length ${length} cells ${stored}`);
    record(`길이는 ${length}입니다. 앞 줄을 지웠기 때문에 어떤 글자인지는 알 수 없습니다.`, a.length, [[a.length, b.length, 'good']]);
  }
  return { steps, output, length, text, stored };
}

function code([a, b]: TextPair, mode: string, lang: Language): string {
  const title = { full: '최장 공통 부분 수열 · 표를 모두 저장합니다.', two: '최장 공통 부분 수열 · 두 줄만 저장합니다.', one: '최장 공통 부분 수열 · 한 줄과 대각선 값 하나만 저장합니다.' }[mode];
  if (lang === 'python') return `# ${title}
a = "${a}"
b = "${b}"
${mode === 'full' ? `table = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
for i in range(1, len(a) + 1):
    for j in range(1, len(b) + 1):
        if a[i - 1] == b[j - 1]:
            table[i][j] = table[i - 1][j - 1] + 1
        else:
            table[i][j] = max(table[i - 1][j], table[i][j - 1])
    print("row", a[i - 1], *table[i])

text = ""
i, j = len(a), len(b)
while i > 0 and j > 0:
    if a[i - 1] == b[j - 1]:
        text = a[i - 1] + text
        i -= 1
        j -= 1
    elif table[i - 1][j] >= table[i][j - 1]:
        i -= 1
    else:
        j -= 1
print("length", table[-1][-1], "text", text or "-", "cells", len(table) * len(table[0]))
` : mode === 'two' ? `before = [0] * (len(b) + 1)
now = [0] * (len(b) + 1)
for letter in a:
    for j in range(1, len(b) + 1):
        if letter == b[j - 1]:
            now[j] = before[j - 1] + 1
        else:
            now[j] = max(before[j], now[j - 1])
    print("row", letter, *now)
    before, now = now, before
print("length", before[-1], "cells", len(before) + len(now))
` : `row = [0] * (len(b) + 1)
for letter in a:
    diagonal = 0
    for j in range(1, len(b) + 1):
        up = row[j]
        if letter == b[j - 1]:
            row[j] = diagonal + 1
        else:
            row[j] = max(up, row[j - 1])
        diagonal = up
    print("row", letter, *row)
print("length", row[-1], "cells", len(row) + 1)
`}`;
  return `#include <stdio.h>

// ${title}
#define A ${a.length}
#define B ${b.length}

const char a[] = "${a}";
const char b[] = "${b}";

int max(int x, int y) {
    return x > y ? x : y;
}

void show(char letter, const int row[]) {
    printf("row %c", letter);
    for (int j = 0; j <= B; j++) {
        printf(" %d", row[j]);
    }
    printf("\\n");
}

int main(void) {
${mode === 'full' ? `    int table[A + 1][B + 1] = {0};
    for (int i = 1; i <= A; i++) {
        for (int j = 1; j <= B; j++) {
            if (a[i - 1] == b[j - 1]) {
                table[i][j] = table[i - 1][j - 1] + 1;
            } else {
                table[i][j] = max(table[i - 1][j], table[i][j - 1]);
            }
        }
        show(a[i - 1], table[i]);
    }

    int length = table[A][B];
    char text[A + 1];
    int at = length;
    text[at] = 0;
    int i = A;
    int j = B;
    while (i > 0 && j > 0) {
        if (a[i - 1] == b[j - 1]) {
            text[--at] = a[i - 1];
            i--;
            j--;
        } else if (table[i - 1][j] >= table[i][j - 1]) {
            i--;
        } else {
            j--;
        }
    }
    printf("length %d text %s cells %d\\n", length, length > 0 ? text : "-", (A + 1) * (B + 1));
` : mode === 'two' ? `    int rows[2][B + 1] = {0};
    for (int i = 1; i <= A; i++) {
        int *before = rows[(i - 1) % 2];
        int *now = rows[i % 2];
        for (int j = 1; j <= B; j++) {
            if (a[i - 1] == b[j - 1]) {
                now[j] = before[j - 1] + 1;
            } else {
                now[j] = max(before[j], now[j - 1]);
            }
        }
        show(a[i - 1], now);
    }
    printf("length %d cells %d\\n", rows[A % 2][B], 2 * (B + 1));
` : `    int row[B + 1] = {0};
    for (int i = 1; i <= A; i++) {
        int diagonal = 0;
        for (int j = 1; j <= B; j++) {
            int up = row[j];
            if (a[i - 1] == b[j - 1]) {
                row[j] = diagonal + 1;
            } else {
                row[j] = max(up, row[j - 1]);
            }
            diagonal = up;
        }
        show(a[i - 1], row);
    }
    printf("length %d cells %d\\n", row[B], B + 2);
`}    return 0;
}
`;
}

export const lcsLab: DeepLab<TextPair> = {
  id: 'lcs',
  title: '최장 공통 부분 수열 · 저장 공간 줄이기',
  intro: ['두 문자열에 같은 순서로 들어 있는 글자를 가장 많이 고르는 문제입니다. 글자가 붙어 있지 않아도 됩니다.',
    '두 문자열의 앞부분으로 문제를 나눕니다. 칸 하나를 채울 때 필요한 것은 위, 왼쪽과 대각선뿐이라 앞 줄만 남겨도 길이를 구할 수 있습니다.'],
  inputLabel: '두 문자열',
  inputHint: `ABCBDAB, BDCABA · 영문자와 숫자, 각각 ${MAX}글자까지 · 대소문자를 구분합니다`,
  examples: [
    { label: '짧은 예', value: 'ABCD, ACBD' },
    { label: '일곱 글자와 여섯 글자', value: 'ABCBDAB, BDCABA' },
    { label: '같은 글자 없음', value: 'ABC, XYZ' },
  ],
  modes: [
    { id: 'full', label: '표 모두 저장', note: 'm×n 표를 모두 남깁니다. 끝 칸에서 거꾸로 따라가면 어떤 글자인지 되찾을 수 있습니다.' },
    { id: 'two', label: '두 줄만 저장', note: '앞 줄과 지금 줄만 번갈아 씁니다. 길이는 같지만 지나온 줄을 지우므로 글자는 되찾지 못합니다.' },
    { id: 'one', label: '한 줄만 저장', note: '한 줄을 덮어쓰면서 채웁니다. 덮어쓰기 전의 값을 하나만 따로 두면 다음 칸의 대각선으로 쓸 수 있습니다.' },
  ],
  parse,
  build: (input, mode) => runLcs(input, mode as Mode),
  code,
  compare(input) {
    return { title: '풀이별 저장 공간', columns: ['길이', '저장한 칸', '되찾은 글자'],
      rows: lcsLab.modes.map(({ id }) => { const { length, stored, text } = runLcs(input, id as Mode); return { mode: id, values: [String(length), String(stored), id === 'full' ? text || '없음' : '되찾을 수 없음'] }; }),
      note: '채우는 칸의 수는 세 방법이 모두 같습니다. 두 번째 문자열을 짧은 쪽으로 두면 줄의 길이가 더 줄어듭니다.' };
  },
};
