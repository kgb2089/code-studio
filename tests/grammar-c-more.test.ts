import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildProjectFiles } from '../src/engines/projectFiles';
import bits from '../src/learning/grammar/c/bits';
import files from '../src/learning/grammar/c/files';
import { program as main, raw } from '../src/learning/grammar/c/program';
import type { ExecutionResult, FileNode } from '../src/types/ide';
import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
let serial = 0;
/** 앱처럼 프로젝트의 파일과 실행 방법을 함께 보낸다. */
async function run(type: 'run' | 'trace', code: string, others: Record<string, string> = {}) {
  let reply: { id: string; result: ExecutionResult & { steps?: unknown[] } } | undefined; const id = `more-${++serial}`, scope = self as unknown as { postMessage(msg: { type: string }): void; onmessage(event: unknown): Promise<void> }, before = scope.postMessage;
  scope.postMessage = msg => { if (!['status', 'prepared'].includes(msg.type)) reply = msg as never; };
  try { await scope.onmessage({ data: { type, id, baseUrl: path.resolve('node_modules'), filename: 'main.c', code, stdin: '', maxSteps: 400, files: { ...others, 'main.c': code } } }); } finally { scope.postMessage = before; }
  expect(reply?.id).toBe(id); return reply!.result;
}
const same = (mine: string, output: string) => expect(mine.trimEnd()).toBe(output.trimEnd());

const text = ['stdio.h', 'string.h'], measure = (body: string) => files.questions.find(item => item.id === 'C-1409')!.form === 'write' ? (files.questions.find(item => item.id === 'C-1409') as { solution: string }).solution.replace(/void measure[\s\S]*?\n}\n/, body + '\n') : '';
const change = (body: string) => (files.questions.find(item => item.id === 'C-1410') as { solution: string }).solution.replace(/void change[\s\S]*?\n}\n/, body + '\n');
const loop = (body: string) => main(raw`int q, state = 0; scanf("%d", &q);
for (int i = 0; i < q; i++) { char w[10]; int k; scanf("%9s %d", w, &k); ${body} }
int c = 0; for (int n = state; n; n &= n - 1) c++; printf("%d\n%d\n", state, c);`, '', text);
checkAnswers({
  '비트 연산자': [
    ['C-1304', ['+=', '~'], false], ['C-1304', ['|=', '!'], false], ['C-1304', ['^=', '~'], false], ['C-1304', ['= state |', '-1 ^ '], true],
    ['C-1305', ['4', '4'], false], ['C-1305', ['8', '0xF'], false], ['C-1305', ['2 * 2', '0x0F'], true],
    ['C-1308', main(raw`int v, k; scanf("%d %d", &v, &k); printf("%d\n%d\n", v + k, v);`), false], ['C-1308', main(raw`int v, k; scanf("%d %d", &v, &k); printf("%d\n%d\n", (v | k) - (v & k), v);`), true],
    ['C-1309', main(raw`int n; scanf("%d", &n); for (int k = 0; k < 8; k++) printf("%d", n >> k & 1); printf("\n");`), false], ['C-1309', main(raw`int n; scanf("%d", &n); while (n) { printf("%d", n % 2); n /= 2; } printf("\n");`), false], ['C-1309', main(raw`int n; scanf("%d", &n); for (int p = 128; p; p /= 2) printf("%d", n / p % 2); printf("\n");`), true],
    ['C-1310', loop(raw`if (!strcmp(w, "on")) state += 1 << k; else if (!strcmp(w, "off")) state &= ~(1 << k); else state ^= 1 << k;`), false], ['C-1310', loop(raw`if (!strcmp(w, "on")) state |= 1 << k; else state ^= 1 << k;`), false], ['C-1310', loop(raw`int bit = 1 << k; if (w[0] == 'f') state ^= bit; else state = (state | bit) - (w[1] == 'n' ? 0 : bit);`), true],
  ],
  '파일 입출력': [
    ['C-1404', ['"w"', '== 1'], false], ['C-1404', ['"a"', '== 1'], false], ['C-1404', ['"rb"', '>= 1'], true],
    ['C-1405', ['1', '2'], false], ['C-1405', ['3', '3'], false], ['C-1405', ['sizeof a / sizeof a[0]', '(3 - 1)'], true],
    ['C-1408', main(raw`int n, s = 0; scanf("%d", &n); FILE *fp = fopen("data.txt", "w"); for (int i = 0, x; i < n; i++) { scanf("%d", &x); fprintf(fp, "%d", x); } fclose(fp); fp = fopen("data.txt", "r"); for (int x; fscanf(fp, "%d", &x) == 1; ) s += x; printf("%d\n", s);`), false], ['C-1408', main(raw`int n, x, s = 0; scanf("%d", &n); FILE *fp = fopen("data.txt", "w+"); for (int i = 0; i < n; i++) { scanf("%d", &x); fprintf(fp, "%d ", x); } rewind(fp); while (fscanf(fp, "%d", &x) > 0) s += x; fclose(fp); printf("%d\n", s);`), true],
    ['C-1409', measure(raw`void measure(const char *name, int *letters, int *lines) { FILE *fp = fopen(name, "r"); char w[50]; while (fscanf(fp, "%49s", w) == 1) { for (int i = 0; w[i]; i++) (*letters)++; (*lines)++; } }`), false], ['C-1409', measure(raw`void measure(const char *name, int *letters, int *lines) { FILE *fp = fopen(name, "r"); char s[99]; while (fgets(s, sizeof s, fp)) { ++*lines; for (int i = 0; s[i] != '\n'; i++) ++*letters; } fclose(fp); }`), true],
    ['C-1410', change(raw`void change(FILE *fp, int number, int score) { struct Student s = {number, score}; fseek(fp, number * sizeof s, SEEK_SET); fwrite(&s, sizeof s, 1, fp); }`), false], ['C-1410', change(raw`void change(FILE *fp, int number, int score) { struct Student s; rewind(fp); while (fread(&s, sizeof s, 1, fp) == 1) if (s.number == number) { s.score = score; fseek(fp, -(long)sizeof s, SEEK_CUR); fwrite(&s, sizeof s, 1, fp); break; } }`), true],
  ],
});

describe('실행기에서 파일 쓰기', () => {
  const codes = [...bits.parts, ...files.parts].map(part => [part.title, part.code!, part.output!] as const);
  it.each(codes)('실행 추적에서도 같은 출력이 나온다 · %s', async (_, code, output) => {
    const result = await run('trace', code); expect(result.ok, result.stderr).toBe(true); same(result.stdout, output); expect(result.steps!.length).toBeGreaterThan(2);
  }, 30000);
  it('한 번의 실행에서 만든 파일은 다음 실행에 남지 않는다', async () => {
    const peek = main(raw`FILE *fp = fopen("left.txt", "r"); printf("%s\n", fp ? "있음" : "없음"); fp = fopen("left.txt", "w"); fputs("x", fp); fclose(fp);`);
    for (let i = 0; i < 2; i++) same((await run('run', peek)).stdout, '없음');
  }, 30000);
  it('프로젝트의 폴더 밖에 있는 txt 파일을 읽는다', async () => {
    const node = (id: string, name: string, content: string, parentId: string | null = null, type: 'file' | 'folder' = 'file') => ({ id, projectId: 'p', parentId, name, type, content, isExample: false, createdAt: 1, updatedAt: 1 }) as FileNode;
    const code = main(raw`const char *name[3] = {"data.txt", "box/in.txt", "note.md"};
for (int i = 0; i < 3; i++) { FILE *fp = fopen(name[i], "r"); int x = -1; if (fp) { fscanf(fp, "%d", &x); fclose(fp); } printf("%d\n", x); }`), active = node('m', 'main.c', code);
    const { contents } = buildProjectFiles(active, [active, node('d', 'data.txt', '41\n'), node('b', 'box', '', null, 'folder'), node('i', 'in.txt', '42\n', 'b'), node('n', 'note.md', '43\n')]);
    for (const type of ['run', 'trace'] as const) same((await run(type, code, contents)).stdout, '41\n-1\n-1');
  }, 30000);
});
