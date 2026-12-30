import { describe, expect, it } from 'vitest';
import { handSheet, readSheet, writeSheet } from '../src/learning/hand/answers';
import { handExercises, handKinds, handLanguages } from '../src/learning/hand/exercises';
import { sheets } from '../src/learning/hand/sheets';
import { blankEntries, judge, printed, sheetOf, type Sheet } from '../src/learning/hand/sheet';
import type { Language } from '../src/types/ide';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { traceCode, useTraceEngines } from './fixtures/traceRunner';

useTraceEngines();
const full = (sheet: Sheet) => sheet.rows.map(({ line, cells }) => ({ line: String(line), cells: { ...cells } }));
const brief = ({ columns, rows }: Sheet) => rows.map(({ line, cells }) => `${line} ${columns.flatMap(({ key, label }) => cells[key] === undefined ? [] : [`${label}=${cells[key]}`]).join(' ')}`);
const main = (body: string, above = '') => `#include <stdio.h>\n${above}int main(void) {\n${body}\n    return 0;\n}\n`;
async function table(language: Language, code: string, stdin?: string) { const { sheet, notes } = sheetOf(await traceCode(language, code, stdin), code); return { rows: brief(sheet), notes }; }

describe('30문제', () => {
  it('종류마다 다섯 문제이고 난이도가 고루 있다', () => {
    expect(handExercises.map(item => item.id)).toEqual(Array.from({ length: 30 }, (_, i) => `HT-${String(i + 1).padStart(2, '0')}`)); expect(Object.keys(sheets)).toEqual(handExercises.map(item => item.id));
    for (const kind of handKinds) expect(handExercises.filter(item => item.kind === kind), kind).toHaveLength(5);
    expect(['입문', '기초', '중급'].map(level => handExercises.filter(item => item.level === level).length)).toEqual([11, 11, 8]);
    for (const { hint, explain, id } of handExercises) { expect(hint, id).toMatch(/\.$/); expect(explain, id).toMatch(/\.$/); expect(explain.length, id).toBeGreaterThan(20); }
  });
  it.each(handExercises.flatMap(item => handLanguages.map(language => [item.id, language, item] as const)))('%s %s의 표가 실제 실행 기록과 같다', async (id, language, item) => {
    const trace = await traceCode(language, item.code[language]); expect(trace.ok, trace.stderr + trace.compileOutput).toBe(true); expect(trace.stderr).toBe('');
    const { sheet, notes } = sheetOf(trace, item.code[language]); expect(notes).toEqual([]); expect(writeSheet(sheet)).toBe(sheets[id][language].trim());
    const kept = handSheet(id, language), lines = item.code[language].split('\n'); expect(kept.rows.length).toBeGreaterThan(4); expect(kept.rows.length).toBeLessThanOrEqual(16); expect(kept.columns.length).toBeLessThanOrEqual(8);
    for (const { line } of kept.rows) expect(lines[line - 1]?.trim(), `${line}`).toMatch(/[\w;]/); expect(judge(kept, full(kept)).right).toBe(true); expect(judge(kept, full(kept), true).right).toBe(true);
    // 출력 칸을 모으면 프로그램의 출력이다.
    expect(kept.rows.flatMap(row => row.cells[printed] ?? []).join(' ')).toBe(trace.stdout.trim().replace(/\s+/g, ' '));
  });
  it('두 언어의 표는 값이 바뀌는 차례가 같다', () => { for (const { id } of handExercises) { const values = handLanguages.map(language => { const { rows } = handSheet(id, language); return rows.map(row => Object.entries(row.cells).map(([key, value]) => `${key}=${value.replace(/["']/g, '')}`).sort().join()); });
    // d를 미리 만들어야 하는 C의 한 줄과 key를 미리 만든 한 줄만 다르다.
    const extra = id === 'HT-15' ? ['d=0'] : id === 'HT-29' ? ['key=0'] : []; expect(values[1].filter(row => !extra.includes(row)), id).toEqual(values[0]); } });
  it('표를 글로 적었다 읽어도 같다', () => { const sheet = handSheet('HT-22', 'c'); expect(readSheet(writeSheet(sheet))).toEqual(sheet); expect(blankEntries(sheet)).toHaveLength(sheet.rows.length); expect(blankEntries(sheet, true)).toEqual([{ line: '', cells: {} }]); });
});

describe('내 코드로 만드는 표', () => {
  it('C에서 반복문 밖에 선언한 변수의 처음과 마지막 값', async () => { expect((await table('c', main('    int i, sum = 0;\n    for (i = 0; i < 2; i++)\n        sum += i;\n    printf("%d %d", i, sum);'))).rows).toEqual(['3 sum=0', '4 i=0', '4 i=1', '5 sum=1', '4 i=2', '6 출력=2 1']); expect((await table('c', main('    int i = 2, k = 0;\n    while (i-- > 0) {\n        k += 5;\n    }\n    k = 1;'))).rows).toEqual(['3 i=2 k=0', '4 i=1', '5 k=5', '4 i=0', '5 k=10', '4 i=-1', '7 k=1']); });
  it('C에서 한 줄에 쓴 if와 else', async () => { const code = ALL_LEARNING_TOPICS.find(topic => topic.id === 'algo-binary-search')!.cCode, { rows } = await table('c', code); expect(rows.map(row => row.replace(/^\d+ /, '')).slice(1)).toEqual(['n=9 target=35', 'left=0 right=8', 'mid=4', 'left=5', 'mid=6', 'right=5', 'mid=5', '돌려준 값=5', '출력=35 위치: 5']); });
  it('C에서 어느 줄인지 알 수 없으면 그 앞까지만 만든다', async () => { const { rows, notes } = await table('c', main('    int m = 7;\n    switch (m) {\n    case 7: m = 1; break;\n    default: m = 2;\n    }\n    int z = 3;')); expect(rows).toEqual(['3 m=7']); expect(notes[0]).toContain('알 수 없는 곳'); });
  it('포인터로 바꾼 값은 부른 줄에서 적고, 주소의 칸은 만들지 않는다', async () => { const { rows, notes } = await table('c', main('    int a = 1, b = 2;\n    swap(&a, &b);', 'void swap(int *x, int *y) {\n    int t = *x;\n    *x = *y;\n    *y = t;\n}\n')); expect(rows).toEqual(['8 a=1 b=2', '3 t=1', '9 a=2 b=1']); expect(notes[0]).toContain('swap 함수의 x, swap 함수의 y'); });
  it('C의 전역 변수는 선언한 줄에서 시작한다', async () => { expect((await table('c', main('    f(2);\n    total = total + 1;', 'int total = 0;\nint seen[3];\nvoid f(int v) {\n    seen[v] = 1;\n    total += v;\n}\n'))).rows).toEqual(['2 total=0', '3 seen=[0, 0, 0]', '4 v=2', '5 seen=[0, 0, 1]', '6 total=2', '10 total=3']); });
  it('값을 넣지 않은 변수와 배열, 입력과 글자', async () => { const { rows, notes } = await table('c', main('    int n;\n    int a[3];\n    scanf("%d", &n);\n    for (int i = 0; i < 3; i++) a[i] = n;\n    char ch = \'A\';\n    ch++;'), '5'); expect(rows).toEqual(['5 n=5', "7 ch='A' (65)", "8 ch='B' (66)"]); expect(notes[0]).toContain('a'); });
  it('Python에서 넘긴 목록은 돌아온 줄에서도 바뀐다', async () => { expect((await table('python', 'def f(arr, n):\n    arr[0] = n\n    n = 0\n\na = [1, 2]\nk = 5\nf(a, k)\nprint(a, k)\n')).rows).toEqual(['5 a=[1, 2]', '6 k=5', '1 arr=[1, 2] n=5', '2 arr=[5, 2]', '3 n=0', '7 a=[5, 2]', '8 출력=[5, 2] 5']); });
  it('Python의 전역 변수, 튜플과 딕셔너리', async () => { const { rows, notes } = await table('python', 'total = 0\ndef go(v):\n    global total\n    total += v\ngo(2)\nb = {1: 2}\nt = (1, 2)\nx = None\n'); expect(rows).toEqual(['1 total=0', '2 v=2', '4 total=2', '7 t=(1, 2)', '8 x=None']); expect(notes[0]).toContain('b'); });
  it('오류나 yield가 나오면 그 앞까지만 만든다', async () => { for (const code of ['a = 1\nb = a / 0\n', 'a = 1\ndef g():\n    yield 1\nfor v in g():\n    a = v\n']) { const { rows, notes } = await table('python', code); expect(rows).toEqual(['1 a=1']); expect(notes[0]).toContain('나오기 전까지만'); } });
  it('JavaScript도 같은 규칙이다', async () => { expect((await table('javascript', 'let i, s = 0;\nfor (i = 0; i < 2; i++) {\n  s += i;\n}\nfunction f(n) {\n  return n + 1;\n}\nconst r = f(s);\nconsole.log(r);\n')).rows).toEqual(['1 s=0', '2 i=0', '2 i=1', '3 s=1', '2 i=2', '5 n=1', '6 돌려준 값=2', '8 r=2', '9 출력=2']); });
  it('바뀌는 줄이 많으면 처음 30줄까지다', async () => { const { rows, notes } = await table('python', 's = 0\nfor i in range(50):\n    s += 1\n'); expect(rows).toHaveLength(30); expect(notes[0]).toContain('30줄'); });
  it('예제 코드 56개로도 줄 번호가 코드 안에 있고 스스로 맞는 표가 나온다', async () => { for (const topic of ALL_LEARNING_TOPICS) for (const [language, code] of [['python', topic.pythonCode], ['c', topic.cCode]] as const) { const { sheet } = sheetOf(await traceCode(language, code), code), size = code.split('\n').length; expect(sheet.rows.length, topic.id + language).toBeGreaterThan(2); expect(new Set(sheet.columns.map(column => column.label)).size).toBe(sheet.columns.length); for (const { line } of sheet.rows) { expect(line).toBeGreaterThan(0); expect(line).toBeLessThanOrEqual(size); } expect(judge(sheet, full(sheet)).text, topic.id + language).toContain('모두 맞았습니다'); } }, 240_000);
});
