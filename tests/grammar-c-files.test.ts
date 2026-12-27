import { describe, expect, it } from 'vitest';
import { program as main, raw, sources } from '../src/learning/grammar/c/program';
import headers from '../src/learning/grammar/c/headers';
import { proofRuns } from '../src/learning/grammar/check';
import { joinFiles, lineName, listLines, snippetFiles, splitFiles } from '../src/learning/grammar/listing';
import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

// 돌려준 자리나 없는 칸을 쓰는 답은 결과가 정해지지 않으므로 표에 넣지 않는다.
useSnippetEngines();
const student = 'struct Student { char name[20]; int score; };', lib = ['stdio.h', 'stdlib.h'];
const readAll = raw`int n; struct Student list[50]; scanf("%d", &n); for (int i = 0; i < n; i++) scanf("%19s %d", list[i].name, &list[i].score);` + '\n';
const rect = raw`struct Rect r; scanf("%d %d", &r.width, &r.height); printf("%d\n", area(r));`;
const show = raw`for (int i = 0; i < n; i++) printf("%s\n", list[i].name);`;
const evens = raw`int n, count, a[100]; scanf("%d", &n); for (int i = 0; i < n; i++) scanf("%d", &a[i]); int *e = evens(a, n, &count); if (e == NULL) return 1; printf("%d개\n", count); for (int i = 0; i < count; i++) printf("%d\n", e[i]); free(e);`;
const starterOf = (id: string) => { const question = headers.questions.find(item => item.id === id)!; if (question.form !== 'write') throw new Error(); return question.starter; };
/** 시작 코드에서 파일 몇 개만 바꾼 풀이 */
const files = (id: string, change: Record<string, string>) => sources({ ...Object.fromEntries(splitFiles(starterOf(id))!.map(file => [file.name, file.code])), ...change });
const rectHeader = 'struct Rect { int width; int height; };\nint area(struct Rect r);\nint around(struct Rect r);\nvoid doubleSize(struct Rect *r);';
const rectBody = (twice: string) => `#include "rect.h"\nint area(struct Rect r) { return r.width * r.height; }\nint around(struct Rect r) { return 2 * r.width + 2 * r.height; }\n${twice}`;
const stack = (pop: string, before = '') => `${before}#include "stack.h"\nstatic int items[100], top;\nvoid push(int v) { items[top++] = v; }\nint pop(void) { ${pop} }\nint size(void) { return top; }`;

checkAnswers({
  구조체: [
    ['C-1004', ['Book.price', 'book.title'], false], ['C-1004', ['book.price', '"C book"'], false], ['C-1004', ['(&book)->price', 'book.title'], true],
    ['C-1005', ['.', 'p->max'], false], ['C-1005', ['->', '100'], false], ['C-1005', ['->max += 0, p->', 'p[0].max'], true],
    ['C-1008', main(rect, 'struct Rect { int height; int width; };\nint area(struct Rect r) { return r.width + r.height; }'), false], ['C-1008', main(rect, 'struct Rect { int width, height; };\nint area(const struct Rect r) { return r.height * r.width; }'), true],
    ['C-1009', main(readAll + raw`int b = 0; for (int i = 0; i < n; i++) if (list[i].score >= list[b].score) b = i; printf("%s %d\n", list[b].name, list[b].score);`, student), false],
    ['C-1009', main(readAll + raw`struct Student b = {"", 0}; for (int i = 0; i < n; i++) if (list[i].score > b.score) b = list[i]; printf("%s %d\n", b.name, b.score);`, student), false],
    ['C-1009', main(readAll + raw`struct Student b = list[0]; for (int i = 1; i < n; i++) if (list[i].score > b.score) b = list[i]; printf("%s %d\n", b.name, b.score);`, student), true],
    ['C-1010', main(readAll + 'for (int i = 0; i < n; i++) { int b = i; for (int j = i + 1; j < n; j++) if (list[j].score > list[b].score) b = j; struct Student t = list[i]; list[i] = list[b]; list[b] = t; }\n' + show, student), false],
    ['C-1010', main(readAll + 'for (int i = 0; i < n; i++) for (int j = 0; j + 1 < n - i; j++) if (list[j].score < list[j + 1].score) { int t = list[j].score; list[j].score = list[j + 1].score; list[j + 1].score = t; }\n' + show, student), false],
    ['C-1010', main(readAll + 'for (int i = 0; i < n; i++) for (int j = 0; j + 1 < n - i; j++) if (list[j].score < list[j + 1].score) { struct Student t = list[j]; list[j] = list[j + 1]; list[j + 1] = t; }\n' + show, student), true],
  ],
  '동적 메모리': [
    ['C-1104', ['malloc', 'free'], false], ['C-1104', ['calloc', 'delete'], false], ['C-1104', ['(int *)calloc', '(free)'], true],
    ['C-1105', ['NULL', 'bigger'], false], ['C-1105', ['bigger', 'bigger'], false], ['C-1105', ['(void *)a', '(int *)bigger'], true],
    ['C-1108', main(raw`int n; scanf("%d", &n); int a[100]; for (int i = 0; i < n && i < 100; i++) scanf("%d", &a[i]); for (int i = (n > 100 ? 100 : n) - 1; i >= 0; i--) printf("%d\n", a[i]);`), false],
    ['C-1108', main(raw`int n; scanf("%d", &n); int *a = calloc(n, sizeof *a); for (int *p = a; p < a + n; p++) scanf("%d", p); while (n--) printf("%d\n", a[n]); free(a);`, '', lib), true],
    ['C-1109', main(evens, 'int *evens(const int *a, int n, int *count) { int *r = malloc(n * sizeof(int)); *count = 0; for (int i = 0; i < n; i++) if (a[i] % 2 == 0) r[*count] = a[i]; return r; }', lib), false],
    ['C-1109', main(evens, 'int *evens(const int *a, int n, int *count) { int *r = malloc(n * sizeof *r), k = 0; for (int i = 0; i < n; i++) if (!(a[i] & 1)) r[k++] = a[i]; *count = k; return r; }', lib), true],
    ['C-1110', main(raw`int v, n = 0, max = 0, a[300]; while (scanf("%d", &v) == 1) { a[n++] = v; if (v > max) max = v; } for (int i = 0; i < n; i++) printf("%d\n", max - a[i]);`), false],
    ['C-1110', main(raw`int v, n = 0, *a = NULL; while (scanf("%d", &v) == 1) { a = realloc(a, (n + 1) * sizeof(int)); a[n++] = v; } int max = a[0]; for (int i = 0; i < n; i++) if (a[i] > max) max = a[i]; for (int i = 0; i < n; i++) printf("%d\n", max - a[i]); free(a);`, '', lib), true],
  ],
  '헤더와 파일 나누기': [
    ['C-1204', ['<calc.h>', ';'], false], ['C-1204', ['"calc"', ';'], false], ['C-1204', ['"calc.h"', '{}'], false], ['C-1204', ['"calc.h" // 헤더', ' ;'], true],
    ['C-1205', ['include', 'endif'], false], ['C-1205', ['define', 'end'], false], ['C-1205', ['define', 'endif // POINT_H'], true],
    ['C-1208', files('C-1208', { 'compare.c': 'int bigger(int a, int b) { return a > b; }\nint smaller(int a, int b) { return a < b; }' }), false],
    ['C-1208', files('C-1208', { 'compare.c': '#include "compare.h"\nint bigger(int a, int b) { return a > b ? a : b; }' }), false],
    ['C-1208', files('C-1208', { 'compare.c': '#include "compare.h"\nint smaller(int a, int b) { if (a < b) return a; return b; }\nint bigger(int a, int b) { return a + b - smaller(a, b); }' }), true],
    ['C-1208', files('C-1208', { 'compare.c': '#include "compare.h"\n#include "help.h"\nint smaller(int a, int b) { return pick(a, b, a < b); }\nint bigger(int a, int b) { return pick(a, b, a > b); }', 'help.h': 'int pick(int a, int b, int first);', 'help.c': '#include "help.h"\nint pick(int a, int b, int first) { return first ? a : b; }' }), true],
    ['C-1209', files('C-1209', { 'rect.h': rectHeader, 'rect.c': rectBody('void doubleSize(struct Rect *r) { struct Rect n = *r; n.width *= 2; n.height *= 2; }') }), false],
    ['C-1209', files('C-1209', { 'rect.h': rectHeader, 'rect.c': rectBody('') }), false],
    ['C-1209', files('C-1209', { 'rect.h': rectHeader, 'rect.c': rectBody('void doubleSize(struct Rect *r) { r->width += r->width; r->height += r->height; }') }), true],
    ['C-1210', files('C-1210', { 'stack.c': stack('return items[--top];').replace('items[100], top', 'room[101], *items = room + 1, top') }), false],
    ['C-1210', files('C-1210', { 'stack.c': stack('return top ? items[top - 1] : -1;') }), false],
    ['C-1210', files('C-1210', { 'stack.c': stack('return top > 0 ? items[--top] : -1;') }), true],
  ],
});

describe('여러 파일로 된 코드', () => {
  const text = joinFiles([{ name: 'main.c', code: 'a\nb\n' }, { name: 'calc.h', code: 'c' }]);
  it('파일을 나누고 다시 잇는다. 한 파일짜리 코드는 그대로다', () => {
    expect(splitFiles(text)).toEqual([{ name: 'main.c', code: 'a\nb\n' }, { name: 'calc.h', code: 'c\n' }]); expect(joinFiles(splitFiles(text)!)).toBe(text);
    expect(snippetFiles(text, 'main.c')).toEqual({ filename: 'main.c', code: 'a\nb\n', files: { 'main.c': 'a\nb\n', 'calc.h': 'c\n' } });
    for (const plain of ['int main(void) {}', '// ── 그림 ──\nint x;', '\n' + text]) { expect(splitFiles(plain)).toBeUndefined(); expect(snippetFiles(plain, 'main.c')).toEqual({ filename: 'main.c', code: plain, files: { 'main.c': plain } }); }
  });
  it('줄 번호는 파일마다 새로 센다', () => {
    expect(listLines(text).map(({ text: line, at, line: n, file }) => [line, at, n, file])).toEqual([['main.c', 1, 0, 'main.c'], ['a', 2, 1, 'main.c'], ['b', 3, 2, 'main.c'], ['calc.h', 4, 0, 'calc.h'], ['c', 5, 1, 'calc.h']]);
    expect([lineName(text, 5), lineName('a\nb', 2)]).toEqual(['calc.h의 1번째 줄', '2번째 줄']);
  });
  it('헤더 주제의 문제와 예제는 모두 main.c에서 시작한다', () => {
    for (const code of [...headers.parts.map(part => part.code!), ...headers.questions.flatMap(question => question.form === 'write' ? [question.starter, question.solution] : proofRuns(question).map(run => run.code))]) {
      const list = splitFiles(code)!; expect(list[0].name).toBe('main.c'); expect(new Set(list.map(file => file.name)).size).toBe(list.length); expect(list.length).toBeGreaterThan(1);
    }
  });
});
