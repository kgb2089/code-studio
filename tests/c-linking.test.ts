import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { explainExecution } from '../src/diagnostics/explain';
import { findMains, hasMain, headerNotes, linkNames, pickSources, rootIncludes, scanC } from '../src/engines/cSources';
import type { ExecutionResult } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

let reply: { type: string; result: ExecutionResult & TraceResult; error?: string };
beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { c: { directory: '@yowasp/clang/gen/' } } });
  vi.stubGlobal('self', { postMessage(message: typeof reply) { if (!['status', 'prepared'].includes(message.type)) reply = message; } });
  await import('../src/workers/c.worker');
});
afterAll(() => vi.unstubAllGlobals());
type Files = Record<string, string>;
async function go(files: Files, filename = 'main.c', extra: object = {}) {
  await (self.onmessage as unknown as (event: { data: object }) => Promise<void>)({ data: { type: 'run', id: '1', baseUrl: path.resolve('node_modules'), filename, code: files[filename], files, stdin: '', ...extra } });
  expect(reply.type, reply.error).not.toBe('error');
  return reply.result;
}
const at = (result: ExecutionResult) => result.diagnostics.map(({ file, line, severity, message }) => `${severity} ${file}:${line} ${message}`);

const header = '#ifndef CALC_H\n#define CALC_H\nextern int calls;\nint add(int a, int b);\n#endif\n';
const calc = '#include "calc.h"\n\nint calls = 0;\n\nint add(int a, int b) {\n    calls++;\n    int sum = a + b;\n    return sum;\n}\n';
const main = '#include <stdio.h>\n#include "calc.h"\n\nint main(void) {\n    printf("%d\\n", add(2, 3));\n    printf("%d\\n", calls);\n    return 0;\n}\n';
const project: Files = { 'main.c': main, 'calc.h': header, 'calc.c': calc };

describe('소스에서 정의와 쓰임 찾기', () => {
  it('다른 파일에서 쓸 수 있는 함수와 변수만 정의로 본다', () => {
    const unit = scanC(`#include "a.h"
#define HIDDEN int fake(void) { return 1; }
/* int comment(void) {} */ // int line(void) {}
typedef struct { int x; } Point;
struct node { int value; struct node *next; };
struct node;
enum color { RED, BLUE };
extern int outside;
static int own(void) { return 1; }
static int kept = 3;
int declared(int a, int b);
int one, *two = 0, three[3] = {1, 2, 3};
int (*handler)(int, int) = 0;
struct node first = { 1, 0 }, *head;
const char *text = "int inText(void) { }";
struct node *make(int value)
{
    int local = '{';
    return declared(value, local) ? &first : 0;
}
int main(void) { return own() + outside; }
`);
    expect([...unit.defines.keys()]).toEqual(['one', 'two', 'three', 'handler', 'first', 'head', 'text', 'make', 'main']);
    expect(unit.defines.get('make')).toEqual({ line: 16, column: 14 }); expect(unit.defines.get('three')).toMatchObject({ line: 12 });
    expect(unit.uses.get('declared')).toEqual({ line: 19, column: 12 }); expect(unit.uses.has('inText')).toBe(false); expect(unit.uses.has('fake')).toBe(false);
    expect(unit.includes).toEqual([{ path: 'a.h', place: { line: 1, column: 10 } }]);
  });
  it('주석과 문자열 안의 main은 세지 않는다', () => {
    expect(hasMain('// int main(void) {}\nconst char *s = "int main(void) {}";\nint domain(void) { return 0; }')).toBe(false);
    expect(hasMain('int main(int argc, char **argv)\n{\n  return argc && argv;\n}')).toBe(true); expect(hasMain('int main() { return 0; }')).toBe(true);
    expect(hasMain('int main(void);')).toBe(false); expect(hasMain('int f(void) { return 1; ')).toBe(false);
  });
  it('링커의 글에서 이름만 꺼내고 main의 내부 이름은 뺀다', () => {
    const text = 'wasm-ld: error: /tmp/main-62bf3f.o: undefined symbol: add\nwasm-ld: error: /tmp/main-62bf3f.o: undefined symbol: calls\nwasm-ld: error: duplicate symbol: __original_main\n>>> defined in /tmp/a.o\nwasm-ld: error: duplicate symbol: main\n';
    expect(linkNames(text, 'undefined symbol')).toEqual(['add', 'calls']); expect(linkNames(text, 'duplicate symbol')).toEqual(['main']); expect(linkNames('main.c:1:1: error: x', 'undefined symbol')).toEqual([]);
  });
  it('같은 이름이 여러 파일에 있으면 같은 헤더, 같은 폴더의 순서로 고르고 못 고르면 알린다', () => {
    const f = 'int f(void) { return 1; }\n', files = { 'main.c': '#include "f.h"\nint main(void) { return f(); }', 'f.h': 'int f(void);', 'old.c': f, 'f.c': '#include "f.h"\n' + f };
    expect(pickSources(files, ['main.c'], ['f'])).toEqual({ add: ['f.c'], notes: [] });
    expect(pickSources({ 'a/main.c': 'int f(void); int main(void) { return f(); }', 'a/x.c': f, 'b/x.c': f }, ['a/main.c'], ['f']).add).toEqual(['a/x.c']);
    const both = pickSources({ 'main.c': 'int f(void); int main(void) { return f(); }', 'x.c': f, 'y.c': f }, ['main.c'], ['f']);
    expect(both.add).toEqual([]); expect(both.notes.map(note => note.file)).toEqual(['x.c', 'y.c']); expect(both.notes[0].message).toContain('2개 파일');
    const other = pickSources({ 'main.c': 'int f(void); int main(void) { return f(); }', 'C-0108.c': f + 'int main(void) { return 0; }' }, ['main.c'], ['f']);
    expect(other.add).toEqual([]); expect(other.notes[0]).toMatchObject({ file: 'C-0108.c', line: 1, severity: 'info' }); expect(other.notes[0].message).toContain('main이 있어');
  });
  it('main이 없는 파일을 쓰는 main을 거쳐서도 찾는다', () => {
    const files = { ...project, 'C-0108.c': 'int main(void) { return 0; }', 'deep.c': 'int deep(void) { return 1; }', 'calc.c': calc.replace('calls++;', 'calls += deep();').replace('#include "calc.h"', '#include "calc.h"\nint deep(void);') };
    expect(findMains(files, 'calc.c')).toEqual(['main.c']); expect(findMains(files, 'deep.c')).toEqual(['main.c']);
    expect(findMains({ ...files, 'extra.c': main }, 'calc.c')).toEqual(['main.c']); expect(findMains({ 'a.c': main, 'b.c': main, 'calc.h': header, 'calc.c': calc }, 'calc.c')).toEqual(['a.c', 'b.c']);
    expect(findMains({ 'main.c': 'int main(void) { return 0; }', 'calc.h': header, 'calc.c': calc }, 'calc.c')).toEqual([]);
  });
  it('다른 폴더에 있는 헤더의 경로를 적어 준다', () => {
    const missing = (file: string) => [{ file, line: 1, column: 10, severity: 'error' as const, message: "'calc.h' file not found", raw: '' }];
    const files = { 'src/main.c': '', 'include/calc.h': '', 'src/deep/a.c': '', 'main.c': '' };
    expect(headerNotes(files, missing('src/main.c'))[0].message).toContain('"../include/calc.h"'); expect(headerNotes(files, missing('src/deep/a.c'))[0].message).toContain('"../../include/calc.h"');
    expect(headerNotes(files, missing('main.c'))[0].message).toContain('"include/calc.h"'); expect(headerNotes({ ...files, 'src/lib/calc.h': '' }, missing('src/main.c'))).toEqual([]);
    expect(headerNotes({ 'src/main.c': '', 'src/lib/calc.h': '' }, missing('src/main.c'))[0].message).toContain('"lib/calc.h"');
  });
});

describe('실제 컴파일러와 링커', () => {
  it('필요한 파일을 더해 실행하고 무엇을 더했는지 알린다', async () => {
    const result = await go(project);
    expect(result).toMatchObject({ ok: true, stdout: '5\n1\n', linked: ['calc.c'], diagnostics: [], compileOutput: '' }); expect(result.startedIn).toBeUndefined();
  });
  it('한 파일로 되는 프로그램은 다른 파일을 더하지 않는다', async () => {
    const own = '#include <stdio.h>\n#include "calc.h"\nint calls = 9;\nint add(int a, int b) { return a * b; }\nint main(void) { printf("%d %d\\n", add(2, 3), calls); return 0; }\n';
    const result = await go({ ...project, 'main.c': own, 'broken.c': 'int add(int a, int b) { return', 'C-0108.c': main });
    expect(result).toMatchObject({ ok: true, stdout: '6 9\n', diagnostics: [] }); expect('linked' in result).toBe(false);
  });
  it('거쳐서 필요한 파일과 하위 폴더의 같은 이름도 연결한다', async () => {
    const result = await go({ 'main.c': '#include <stdio.h>\n#include "lib/a.h"\nint main(void) { printf("%d\\n", a()); return 0; }', 'lib/a.h': 'int a(void);', 'lib/a.c': '#include "a.h"\n#include "in/a.h"\nint a(void) { return deep() + 1; }',
      'lib/in/a.h': 'int deep(void);', 'lib/in/a.c': '#include "a.h"\nint deep(void) { return 41; }', 'unused.c': 'int nothing(void) { return 0; }' });
    expect(result).toMatchObject({ ok: true, stdout: '42\n', linked: ['lib/a.c', 'lib/in/a.c'] });
  });
  it('더한 파일의 컴파일 오류와 경고를 그 파일의 줄에 붙인다', async () => {
    const broken = await go({ ...project, 'calc.c': calc.replace('return sum;', 'return sum') }); expect(broken.ok).toBe(false); expect(at(broken)).toEqual([expect.stringMatching(/^error calc\.c:8 expected ';'/)]);
    const warned = await go({ ...project, 'calc.c': calc.replace('calls++;', 'calls++;\n    int spare = 1;') }); expect(warned).toMatchObject({ ok: true, stdout: '5\n1\n' }); expect(at(warned)).toEqual([expect.stringMatching(/^warning calc\.c:7 unused variable/)]);
  });
  it('정의를 찾지 못하면 쓴 줄을, 두 번 정의하면 두 곳을 모두 알린다', async () => {
    const none = await go({ 'main.c': main, 'calc.h': header }); expect(none.terminatedReason).toBe('compile_error');
    expect(at(none)).toEqual(['error main.c:5 undefined symbol: add', 'error main.c:6 undefined symbol: calls']); expect(explainExecution(none)!.title).toContain('연결 단계');
    const twice = await go({ ...project, 'main.c': main.replace('int main', 'int add(int a, int b) {\n    return a - b;\n}\n\nint main') }); expect(at(twice)).toEqual(['error main.c:4 duplicate symbol: add', 'error calc.c:5 duplicate symbol: add']); expect(explainExecution(twice)!.title).toContain('두 번');
  });
  it('main이 있는 파일에만 정의가 있으면 옮기라고 알린다', async () => {
    const result = await go({ 'main.c': 'int f(void);\nint main(void) {\n    return f();\n}\n', 'other.c': 'int f(void) { return 0; }\nint main(void) { return 1; }\n' });
    expect(at(result)).toEqual(['error main.c:3 undefined symbol: f', expect.stringMatching(/^info other\.c:1 f의 정의가 있지만/)]);
  });
  it('선언과 정의의 자료형이 다르면 정의한 줄에 경고한다', async () => {
    const result = await go({ ...project, 'calc.h': header.replace('int add(int a, int b)', 'double add(double a, double b)'), 'calc.c': calc.replace('#include "calc.h"', '') });
    expect(at(result)).toContain('warning calc.c:5 function signature mismatch: add'); expect(result.ok).toBe(false); expect(explainExecution({ ...result, ok: true, diagnostics: result.diagnostics.filter(d => d.message.startsWith('function')) })!.title).toContain('자료형');
  });
  it('헤더를 다른 폴더에서 찾지 못하면 적을 경로를 알린다', async () => {
    const files = { 'src/main.c': main, 'include/calc.h': header, 'src/calc.c': calc.replace('"calc.h"', '"../include/calc.h"') };
    expect(at(await go(files, 'src/main.c'))).toEqual(["error src/main.c:2 'calc.h' file not found", expect.stringContaining('info src/main.c:2 calc.h는 include/calc.h에')]);
    expect(await go({ ...files, 'src/main.c': main.replace('"calc.h"', '"../include/calc.h"') }, 'src/main.c')).toMatchObject({ ok: true, stdout: '5\n1\n', linked: ['src/calc.c'] });
  });
  it('위 폴더의 헤더를 바르게 고르고, 그 안의 오류도 프로젝트 경로로 알린다', async () => {
    const files = { 'calc.h': '#define WHERE "위"\n', 'src/calc.h': '#define WHERE "안"\n', 'src/main.c': '#include <stdio.h>\n#include "../calc.h"\nint main(void) { puts(WHERE); return 0; }\n' };
    expect(await go(files, 'src/main.c')).toMatchObject({ ok: true, stdout: '위\n', diagnostics: [] }); expect(await go(files, 'src/main.c', { type: 'trace', maxSteps: 50 })).toMatchObject({ ok: true, stdout: '위\n' });
    const broken = await go({ ...files, 'calc.h': '\nint broken = ;\n' }, 'src/main.c'); expect(at(broken)[0]).toMatch(/^error calc\.h:2 /); expect(broken.compileOutput).not.toContain('/calc.h');
    expect(rootIncludes({ 'a/b.c': '  #  include "../x.h" // "../y.h"\nchar *s = "../x.h";', 'x.h': '' })['a/b.c']).toBe('  #  include "/x.h" // "../y.h"\nchar *s = "../x.h";'); expect(rootIncludes({ 'a/b.c': '#include "../none.h"' })['a/b.c']).toBe('#include "../none.h"');
  });
  it('헤더에 내용까지 적은 함수는 헤더의 자리를 알린다', async () => {
    const result = await go({ 'main.c': '#include "bad.h"\nint other(void);\nint main(void) { return twice(1) + other(); }\n', 'other.c': '#include "bad.h"\nint other(void) { return twice(4); }\n', 'bad.h': '#ifndef BAD_H\n#define BAD_H\nint twice(int n) { return n * 2; }\n#endif\n' }, 'main.c');
    expect(at(result)).toEqual(['error bad.h:3 duplicate symbol: twice']);
  });
  it('매크로나 포함한 파일로 main을 얻는 코드는 전처럼 혼자 실행한다', async () => {
    expect(await go({ 'main.c': main, 'calc.h': header, 'calc.c': calc + '#define START int main(void)\nSTART { return 0; }\n' }, 'calc.c')).toMatchObject({ ok: true, stdout: '' });
    expect(await go({ 'all.c': '#include "part.c"\n', 'part.c': '#include <stdio.h>\nint main(void) { puts("ok"); return 0; }\n' }, 'all.c')).toMatchObject({ ok: true, stdout: 'ok\n' });
  });
  it('main이 없는 파일을 실행하면 그 파일을 쓰는 main에서 시작한다', async () => {
    expect(await go({ ...project, 'C-0108.c': 'int main(void) { return 3; }' }, 'calc.c')).toMatchObject({ ok: true, stdout: '5\n1\n', linked: ['main.c'], startedIn: 'main.c' });
    const many = await go({ 'a.c': main, 'b.c': main, 'calc.h': header, 'calc.c': calc }, 'calc.c'); expect(many.ok).toBe(false); expect(at(many).filter(text => text.startsWith('info'))).toHaveLength(2);
    const alone = await go({ 'calc.h': header, 'calc.c': calc }, 'calc.c'); expect(alone.ok).toBe(false); expect(at(alone)[0]).toContain('main'); expect(explainExecution(alone)!.title).toContain('main');
  });
  it('표준 입력과 텍스트 파일을 다른 파일의 함수에서도 읽는다', async () => {
    const files = { 'main.c': '#include <stdio.h>\nint total(void);\nint main(void) { printf("%d\\n", total()); return 0; }', 'read.c': '#include <stdio.h>\nint total(void) { int x, sum = 0; while (scanf("%d", &x) == 1) sum += x; FILE *f = fopen("more.txt", "r"); if (f && fscanf(f, "%d", &x) == 1) sum += x; return sum; }', 'more.txt': '100' };
    expect(await go(files, 'main.c', { stdin: '1 2 3' })).toMatchObject({ ok: true, stdout: '106\n' });
  });
});

describe('추적과 중단점', () => {
  it('연 파일을 기록하고 다른 파일은 건너뛴다고 알린다', async () => {
    const result = await go(project, 'main.c', { type: 'trace', maxSteps: 100 });
    expect(result).toMatchObject({ ok: true, stdout: '5\n1\n', linked: ['calc.c'] }); expect(new Set(result.steps.map(step => step.functionName ?? step.callStack?.at(-1)?.functionName))).toEqual(new Set(['main']));
    expect(result.warnings.join()).toContain('calc.c 안은 기록하지 않았습니다');
  });
  it('main이 없는 파일을 열고 추적하면 그 파일의 함수를 기록한다', async () => {
    const result = await go({ ...project, 'main.c': main.replace('add(2, 3)', 'add(add(2, 3), 10)') }, 'calc.c', { type: 'trace', maxSteps: 100 });
    expect(result).toMatchObject({ ok: true, stdout: '15\n2\n', startedIn: 'main.c' });
    expect(result.steps.every(step => step.line >= 5 && step.line <= 9)).toBe(true); const before = result.steps.filter(step => step.line === 8 && step.event === 'line'); expect(before).toHaveLength(2);
    expect(before.map(step => JSON.stringify(step).match(/"name":"sum"[^}]*?"display":"(\d+)"/)?.[1])).toEqual(['5', '15']);
  });
  it('main이 없는 파일의 중단점과 조건도 쓴다', async () => {
    const result = await go({ ...project, 'main.c': main.replace('add(2, 3)', 'add(add(2, 3), 10)') }, 'calc.c', { type: 'trace', maxSteps: 100, breakpoints: [8], conditions: { 8: 'sum > 10' } });
    expect(result.ok, result.errorMessage).toBe(true); expect(result.steps).toHaveLength(1); expect(result.breakpoints!.checks![0]).toMatchObject({ line: 8 });
  });
  it('여러 파일이 함께 쓰는 연결 리스트도 끝까지 실행한다', async () => {
    const files = { 'list.h': '#ifndef L\n#define L\ntypedef struct Node { int value; struct Node *next; } Node;\nNode *push(Node *head, int value);\nvoid clear(Node *head);\n#endif\n',
      'list.c': '#include <stdlib.h>\n#include "list.h"\nNode *push(Node *head, int value) {\n    Node *n = malloc(sizeof *n);\n    n->value = value;\n    n->next = head;\n    return n;\n}\nvoid clear(Node *head) {\n    while (head) {\n        Node *next = head->next;\n        free(head);\n        head = next;\n    }\n}\n',
      'main.c': '#include <stdio.h>\n#include "list.h"\nint main(void) {\n    Node *head = NULL;\n    for (int i = 0; i < 3; i++) {\n        head = push(head, i);\n    }\n    for (Node *n = head; n; n = n->next) {\n        printf("%d ", n->value);\n    }\n    clear(head);\n    return 0;\n}\n' };
    for (const entry of ['main.c', 'list.c']) { expect(await go(files, entry), entry).toMatchObject({ ok: true, stdout: '2 1 0 ' }); const trace = await go(files, entry, { type: 'trace', maxSteps: 200 }); expect(trace, entry).toMatchObject({ ok: true, stdout: '2 1 0 ' }); expect(trace.steps.length, entry).toBeGreaterThan(8); }
  });
});
