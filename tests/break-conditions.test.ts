import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { parseCondition } from '../src/engines/breakCondition';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult, TraceStep } from '../src/types/trace';

// 브라우저 메시지 통로와 설치 경로만 대체하고 앱과 같은 워커·WASM을 재사용한다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: TraceResult; error?: string };
let serial = 0;

beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
    python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
  } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) {
    if (!['status', 'prepared'].includes(msg.type)) reply = msg;
  } });
  await import('../src/workers/python.worker');
  handlers.set('python', self.onmessage as any);
  await import('../src/workers/c.worker');
  handlers.set('c', self.onmessage as any);
});
afterAll(() => vi.unstubAllGlobals());

async function send(language: Language, type: 'run' | 'trace', code: string, extra: object = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: { type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '',
    files: { [filename]: code }, maxSteps: 800, ...extra } });
  expect(reply.id).toBe(id);
  expect(reply.type, reply.error).toBe(type + '-result');
  return reply.result;
}
/** 조건이 없으면 지날 때마다 멈춘다. */
const stop = (language: Language, code: string, stops: Record<number, string | undefined>, extra: object = {}) => {
  const conditions = Object.fromEntries(Object.entries(stops).filter(([, text]) => text !== undefined));
  return send(language, 'trace', code, { breakpoints: Object.keys(stops).map(Number),
    ...(Object.keys(conditions).length ? { conditions } : {}), ...extra });
};
const lineOf = (code: string, text: string) => code.split('\n').findIndex(line => line.includes(text)) + 1;
const value = (step: TraceStep, name: string) =>
  [...step.frames.at(-1)!.locals, ...step.globals].find(v => v.name === name)?.value.display;
const check = (result: TraceResult) => result.breakpoints!.checks!.map(c => [c.line, c.passed, c.failed, ...(c.problem ? [c.problem] : [])]);

describe('조건 해석', () => {
  const both = (text: string) => (['python', 'c'] as const).map(lang => {
    const parsed = parseCondition(text, lang);
    return parsed.ok ? parsed.code : '오류: ' + parsed.message;
  });
  it.each([
    ['i == 5', '(i == 5)', '(i == 5)'],
    ['i > 2 and not done or x', '(((i > 2) and (not done)) or x)', '(((i > 2) && (!done)) || x)'],
    ['i > 2 && !done || x', '(((i > 2) and (not done)) or x)', '(((i > 2) && (!done)) || x)'],
    ['0 < i <= n + 1', '((0 < i) and (i <= (n + 1)))', '((0 < i) && (i <= (n + 1)))'],
    ['a[j] > a[j + 1]', '(a[j] > a[(j + 1)])', '(a[j] > a[(j + 1)])'],
    ['(mask & 1) == 0', '(((mask & 1)) == 0)', '(((mask & 1)) == 0)'],
    ['i % 3 == 0', '((i % 3) == 0)', '(((3) != 0 ? i % 3 : (__cs_bad = 1, 0)) == 0)'],
    ['node.next != None', '(node.next != None)', '(node.next != ((void *)0))'],
    ['ok == true', '(ok == True)', '(ok == 1)'],
    ['-x < .5', '((-x) < .5)', '((-x) < .5)'],
    ['a - b - c == 0', '(((a - b) - c) == 0)', '(((a - b) - c) == 0)'],
    ['x ≥ 3', '(x >= 3)', '(x >= 3)'],
    ['not a == b', '(not (a == b))', '(!(a == b))'],
  ])('%s', (text, python, c) => expect(both(text)).toEqual([python, c]));

  it.each([
    ['python', "name == ‘kim’", '(name == "kim")'], ['python', "s == 'a\\'b\\n'", '(s == "a\'b\\n")'],
    ['python', 'len(stack) > 2', '(__cs_len(stack) > 2)'], ['python', 'x not in seen', '(not __cs_in(x, seen))'],
    ['python', 'cur is not None', '(cur is not None)'], ['python', "d['a'][0] == 1", '(d["a"][0] == 1)'], ['python', '값 == 3', '(값 == 3)'],
    ['c', 'p->next->val == 3', '(p->next->val == 3)'], ['c', '*p == 3', '((*p) == 3)'], ['c', "s[0] == '\\n'", "(s[0] == '\\n')"], ['c', 'p == NULL', '(p == ((void *)0))'],
  ] as [Language, string, string][])('%s %s', (lang, text, code) => expect(parseCondition(text, lang)).toMatchObject({ ok: true, code }));

  it.each([
    ['python', '', '조건을 적어'], ['python', 'i = 5', '==를'], ['c', 'i = 5', '==를'], ['python', '(i := 5)', '==를'], ['c', 'a[i] = 5', '==를'],
    ['c', 'i++', '바꿀 수 없습니다'], ['c', 'i += 1', '바꿀 수 없습니다'], ['c', '++i == 1', '값이 필요합니다'],
    ['python', 'f(3) == 1', '함수를 부를 수 없습니다'], ['python', 'a.pop() == 1', '함수를 부를 수 없습니다'], ['c', 'f(3)', '함수를 부를 수 없습니다'],
    ['python', 'a.__class__ == 1', '__로 시작'], ['python', '__import__ == 1', '이름으로 쓸 수 없습니다'], ['c', '__cs_bad == 1', '이름으로 쓸 수 없습니다'],
    ['c', 'len(a) > 1', 'len을 쓸 수 없습니다'], ['c', 'x in a', 'Python 조건'], ['c', 's == "ab"', '한 글자씩'], ['c', "c == '가'", '한 글자만'], ['c', 'a // 2 == 1', '/를 쓰세요'],
    ['python', 'p->x == 1', '.을 쓰세요'], ['python', '*p == 3', '값이 빠졌습니다'], ['python', 'a[1:2] == b', '칸 하나만'], ['python', 'a[] == 1', '칸 번호'],
    ['python', '(i == 5', '닫아'], ['python', 'i == 5)', '여는 괄호'], ['python', 'i ==', '끝나지 않았습니다'], ['python', "s == 'a", '따옴표'], ['python', '5 == 5', '변수가 없습니다'],
    ['python', 'i 5', '조건이 끝났습니다'], ['python', 'i @ 5', '쓸 수 없습니다'], ['python', '007 == i', '앞자리 0'], ['c', 'mask & 1 == 0', '괄호로 묶어'], ['c', '0 == mask & 1', '괄호로 묶어'],
    ['c', 'sizeof == 1', '이름으로 쓸 수 없습니다'], ['python', 'lambda == 1', '이름으로 쓸 수 없습니다'], ['python', 'x'.repeat(161), '160자'],
    ['c', 'a / b / c / d / e / f / g / h == 1', '나눗셈이 너무 많습니다'], ['python', 'a, b', '조건이 끝났습니다'], ['python', "x == '\\q'", '쓸 수 없습니다'],
  ] as [Language, string, string][])('%s에서 받지 않음 · %s', (lang, text, message) =>
    expect(parseCondition(text, lang)).toEqual({ ok: false, message: expect.stringContaining(message) }));
});

const loops = {
  python: 'nums = [4, 8, 15, 16, 23, 42]\ntotal = 0\nfor i in range(6):\n    total += nums[i]\nprint(total)\n',
  c: '#include <stdio.h>\nint main(void) {\n    int nums[6] = {4, 8, 15, 16, 23, 42};\n    int total = 0;\n    for (int i = 0; i < 6; i++) {\n        total += nums[i];\n    }\n    printf("%d\\n", total);\n    return 0;\n}\n',
};
describe.each(['python', 'c'] as const)('%s · 조건이 맞을 때만 멈춤', lang => {
  const code = loops[lang];
  const line = lineOf(code, 'total += ');
  it.each([
    ['i == 3', [3]], ['i % 2 == 0', [0, 2, 4]], ['1 < i < 4', [2, 3]], ['nums[i] > 15 and total < 60', [3, 4]],
    ['total', [1, 2, 3, 4, 5]], ['not (i == 1 or i >= 3)', [0, 2]], ['(i & 1) == 1', [1, 3, 5]], ['nums[i] - total == -12', []], ['i == 1.0', [1]],
    ['i > 100', []],
  ])('%s', async (condition, expected) => {
    const result = await stop(lang, code, { [line]: condition });
    expect(result).toMatchObject({ ok: true, stdout: '108\n', breakpoints: { lines: [line], stopped: false, conditions: { [line]: condition } } });
    expect(result.steps.map(s => Number(value(s, 'i')))).toEqual(expected);
    expect(check(result)).toEqual([[line, 6, 0]]);
  }, 60000);

  it('조건이 있는 줄과 없는 줄을 함께 쓰고 앞의 멈춤과 비교한다', async () => {
    const last = lineOf(code, 'print');
    const result = await stop(lang, code, { [line]: 'i == 2', [last]: undefined });
    expect(result.steps.map(s => [s.line, value(s, 'total')])).toEqual([[line, '12'], [last, '108']]);
    expect(check(result)).toEqual([[line, 6, 0]]);
    expect(result.steps[1].globals.concat(result.steps[1].frames.at(-1)!.locals).find(v => v.name === 'total')).toMatchObject({ changed: true, previousDisplay: '12' });
  }, 60000);

  it('조건이 없으면 결과에 조건 정보를 넣지 않는다', async () => {
    const result = await stop(lang, code, { [line]: undefined });
    expect(Object.keys(result.breakpoints!).sort()).toEqual(['breakable', 'lines', 'stopped']);
    expect(result.steps).toHaveLength(6);
  }, 60000);

  it('0으로 나누는 조건은 프로그램을 멈추지 않고 횟수를 센다', async () => {
    const result = await stop(lang, code, { [line]: '12 % i == 0' });
    expect(result).toMatchObject({ ok: true, stdout: '108\n' });
    expect(result.steps.map(s => value(s, 'i'))).toEqual(['1', '2', '3', '4']);
    expect(check(result)).toEqual([[line, 6, 1, '0으로 나눴습니다.']]);
  }, 60000);

  it('모르는 이름과 잘못 쓴 조건은 그 줄만 빼고 나머지에서 멈춘다', async () => {
    const last = lineOf(code, 'print'), first = lineOf(code, 'total = 0');
    const result = await stop(lang, code, { [first]: 'i ==', [line]: 'count > 3', [last]: 'total > 100' });
    expect(result).toMatchObject({ ok: true, stdout: '108\n' });
    expect(result.steps.map(s => s.line)).toEqual([last]);
    const checks = result.breakpoints!.checks!;
    expect(checks.map(c => c.line)).toEqual([first, line, last]);
    expect(checks[0]).toMatchObject({ passed: 0, problem: expect.stringContaining('끝나지 않았습니다') });
    // Python은 실행하면서, C17은 컴파일할 때 이름을 확인한다.
    expect(checks[1]).toMatchObject({ passed: lang === 'python' ? 6 : 0, failed: lang === 'python' ? 6 : 0, problem: expect.stringContaining('count 변수를') });
    expect(checks[2]).toEqual({ line: last, passed: 1, failed: 0 });
    expect(result.compileOutput ?? '').toBe('');
  }, 60000);

  it('일반 추적과 코드 실행은 조건을 받아도 그대로다', async () => {
    const plain = await send(lang, 'trace', code);
    const ignored = await send(lang, 'run', code, { conditions: { [line]: 'i == 1' } }) as ExecutionResult;
    expect(plain.breakpoints).toBeUndefined();
    expect(ignored).toMatchObject({ ok: true, stdout: '108\n' });
    expect(ignored).not.toHaveProperty('breakpoints');
  }, 60000);

  it('기록 한도는 조건에 맞아 멈춘 횟수로만 센다', async () => {
    const long = lang === 'python' ? 't = 0\nfor i in range(200000):\n    t += i\nprint(t)\n'
      : '#include <stdio.h>\nint main(void) {\n    long long t = 0;\n    for (int i = 0; i < 200000; i++) {\n        t += i;\n    }\n    printf("%lld\\n", t);\n    return 0;\n}\n';
    const at = lineOf(long, 't += i');
    const result = await stop(lang, long, { [at]: 'i == 199999' }, { maxSteps: 200 });
    expect(result).toMatchObject({ ok: true, truncated: false, stdout: '19999900000\n' });
    expect(result.steps.map(s => value(s, 'i'))).toEqual(['199999']);
    expect(check(result)).toEqual([[at, 200000, 0]]);
    const many = await stop(lang, long, { [at]: 'i >= 1000' }, { maxSteps: 200 });
    expect(many).toMatchObject({ truncated: true, breakpoints: { stopped: true } });
    expect([many.steps.length, value(many.steps[0], 'i'), check(many)[0][1]]).toEqual([200, '1000', 1201]);
  }, 60000);

  it('재귀에서 원하는 호출에만 멈추고 함수 첫 줄에서는 인자를 비교한다', async () => {
    const code = lang === 'python' ? 'def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)\n\nprint(f(6))\n'
      : '#include <stdio.h>\nint f(int n) {\n    if (n == 0) {\n        return 0;\n    }\n    return n + f(n - 1);\n}\nint main(void) {\n    printf("%d\\n", f(6));\n    return 0;\n}\n';
    const head = lineOf(code, 'f('), test = lineOf(code, 'if ');
    const result = await stop(lang, code, { [head]: 'n == 4', [test]: 'n == 2' });
    expect(result.steps.map(s => [s.line, value(s, 'n'), s.depth])).toEqual([[head, '4', 4], [test, '2', 6]]);
    expect(check(result)).toEqual([[head, 7, 0], [test, 7, 0]]);
  }, 60000);
});

/** 예제마다 반복문 안에서 자주 쓰는 정수 변수를 골라, 조건 없이 멈춘 기록을 직접 걸러낸 결과와 견준다. */
describe.each(['python', 'c'] as const)('%s · 예제에서 조건 없이 거른 결과와 비교', lang => {
  const programs = [
    ...ALL_LEARNING_TOPICS.map(t => [t.id, lang === 'python' ? t.pythonCode : t.cCode, ''] as const),
    ...problemBank.map(p => [p.id, modelAnswer(p, lang), p.samples[0].input] as const),
  ];
  it.each(programs)('%s', async (_, code, stdin) => {
    const all = await send(lang, 'trace', code, { stdin, breakpoints: code.split('\n').map((_, i) => i + 1) });
    const seen = new Map<string, { line: number; name: string; values: string[] }>();
    for (const step of all.steps) for (const v of new Map([...step.globals, ...step.frames.at(-1)!.locals].map(v => [v.name, v])).values()) {
      if (v.value.type !== 'int' || !/^-?\d+$/.test(v.value.display)) continue;
      const id = step.line + ':' + v.name;
      const entry = seen.get(id) ?? { line: step.line, name: v.name, values: [] };
      entry.values.push(v.value.display);
      seen.set(id, entry);
    }
    const best = [...seen.values()].filter(e => e.values.length === all.steps.filter(s => s.line === e.line).length)
      .sort((a, b) => new Set(b.values).size - new Set(a.values).size)[0];
    if (!best) { expect(seen.size).toBeGreaterThanOrEqual(0); return; }
    const pivot = best.values[Math.floor(best.values.length / 2)];
    const condition = `${best.name} == ${pivot}`;
    const result = await stop(lang, code, { [best.line]: condition }, { stdin });
    const plain = await send(lang, 'run', code, { stdin });
    expect(result.stdout, condition).toBe(plain.stdout);
    const wanted = all.steps.filter(s => s.line === best.line && value(s, best.name) === pivot);
    const show = (steps: TraceStep[]) => steps.map(s => [s.line, s.stdout, s.frames.at(-1)!.locals.map(v => v.value.kind === 'pointer' ? v.name : `${v.name}=${v.value.display}`)]);
    if (!all.truncated) {
      expect(show(result.steps), condition).toEqual(show(wanted));
      expect(check(result)).toEqual([[best.line, best.values.length, 0]]);
    } else expect(show(result.steps).slice(0, wanted.length)).toEqual(show(wanted));
  }, 60000);
});

it('Python 함수의 첫 줄에서 멈춘 호출도 안쪽 중단점에서 멈춘다', async () => {
  const code = 'def f(n):\n    a = n\n    return a\n\nf(1)\nf(2)\n';
  const result = await stop('python', code, { 1: undefined, 2: undefined, 3: undefined });
  expect(result.steps.map(s => [s.line, value(s, 'n')])).toEqual([[1, '1'], [2, '1'], [3, '1'], [1, '2'], [2, '2'], [3, '2']]);
}, 60000);

describe('언어마다 다른 조건', () => {
  it('Python의 문자열·리스트·딕셔너리·객체와 None', async () => {
    const code = `class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = Node(1, Node(2, Node(3)))
seen = {}
words = []
cur = head
while cur:
    words.append('w' + str(cur.val))
    seen[cur.val] = len(words)
    cur = cur.next
print(words)
`;
    const at = lineOf(code, 'seen[cur.val]');
    const run = async (condition: string) => {
      const result = await stop('python', code, { [at]: condition });
      expect(result.stdout).toBe("['w1', 'w2', 'w3']\n");
      return [result.steps.map(s => /\((\d)\)/.exec(value(s, 'cur')!)?.[1]).join(''), ...check(result)[0].slice(1)];
    };
    expect(await run('cur.next is None')).toEqual(['3', 3, 0]);
    expect(await run("words[-1] == 'w2'")).toEqual(['2', 3, 0]);
    expect(await run('len(words) >= 2')).toEqual(['23', 3, 0]);
    expect(await run("'w2' in words and 2 not in seen")).toEqual(['2', 3, 0]);
    expect(await run('seen[1] == 1')).toEqual(['23', 3, 1, '없는 키나 속성을 읽었습니다.']);
    expect(await run('words[1] > words[0]')).toEqual(['23', 3, 1, '리스트의 범위를 벗어난 칸을 읽었습니다.']);
    expect(await run('cur.next.val == 3')).toEqual(['2', 3, 1, '없는 키나 속성을 읽었습니다.']);
    expect(await run('words > 3')).toEqual(['', 3, 3, '값의 종류가 달라 비교할 수 없습니다.']);
    expect(await run('1 in cur')).toEqual(['', 3, 3, '값의 종류가 달라 비교할 수 없습니다.']);
  }, 60000);

  it('Python은 아직 없는 변수를 만들어진 뒤부터 비교하고, 내장 함수 이름을 덮어써도 len을 계산한다', async () => {
    const code = 'len = 3\nfor k in range(4):\n    a = [0] * k\n    if k > 1:\n        late = k\nprint(len)\n';
    const result = await stop('python', code, { 4: 'late == 2', 3: 'len(a) == 1' });
    expect(result.stdout).toBe('3\n');
    expect(result.steps.map(s => [s.line, value(s, 'k')])).toEqual([[3, '2'], [4, '3']]);
    expect(check(result)).toEqual([[3, 4, 1, expect.stringContaining('a 변수를')], [4, 4, 3, expect.stringContaining('late 변수를')]]);
  }, 60000);

  it('Python의 조건은 안쪽 함수에서 바깥 변수와 전역 변수를 구분한다', async () => {
    const code = 'x = 100\ndef outer(x):\n    def inner(y):\n        return x + y\n    return inner(1) + inner(2)\nouter(5)\n';
    const result = await stop('python', code, { 4: 'x == 5 and y == 2' });
    expect(result.steps).toHaveLength(1);
  }, 60000);

  it('C17의 포인터·구조체·문자·실수와 #define 이름', async () => {
    const code = `#include <stdio.h>
#define GOAL 3
typedef struct Node { int val; struct Node *next; } Node;
int main(void) {
    Node c = {3, NULL};
    Node b = {2, &c};
    Node a = {1, &b};
    char s[5] = "abca";
    double half = 0;
    int k = 0;
    for (Node *p = &a; p != NULL; p = p->next) {
        half += 0.5;
        k++;
    }
    printf("%d %s\\n", k, s);
    return 0;
}
`;
    const at = lineOf(code, 'k++');
    for (const [condition, expected] of [['p->next == NULL', ['2']], ['p->val == GOAL', ['2']], ["s[k] == 'c'", ['2']], ['half > 0.9', ['1', '2']], ['(*p).val < 3', ['0', '1']]] as const) {
      const result = await stop('c', code, { [at]: condition });
      expect(result.stdout).toBe('3 abca\n');
      expect(result.steps.map(s => value(s, 'k')), condition).toEqual(expected);
    }
  }, 60000);

  it('C17에서 자료형이 맞지 않는 조건과 뒤에서 선언한 변수를 알리고 원래 경고는 유지한다', async () => {
    const code = `#include <stdio.h>
struct Box { int size; };
int main(void) {
    struct Box box = {3};
    int unused;
    int a = 1;
    a += box.size;
    int later = a;
    printf("%d\\n", later);
    return 0;
}
`;
    const result = await stop('c', code, { 6: 'box == 3', 7: 'later == 4', 8: 'a == 4', 9: 'box.width == 1' });
    expect(result).toMatchObject({ ok: true, stdout: '4\n' });
    expect(result.steps.map(s => s.line)).toEqual([8]);
    expect(check(result)).toEqual([[6, 0, 0, expect.stringContaining('C17로 계산할 수 없습니다')], [7, 0, 0, expect.stringContaining('later 변수를')], [8, 1, 0],
      [9, 0, 0, expect.stringContaining('C17로 계산할 수 없습니다')]]);
    expect(result.compileOutput).toContain("unused variable 'unused'");
    expect(result.compileOutput).not.toContain('__CS_COND');
    expect(result.diagnostics!.map(d => d.severity)).toEqual(['warning']);
  }, 60000);

  it('C17의 중괄호 없는 문장과 else, 여러 줄 조건에서도 제어문의 짝이 바뀌지 않는다', async () => {
    const code = `#include <stdio.h>
int main(void) {
    int odd = 0, even = 0;
    for (int i = 0; i < 6; i++)
        if (i % 2)
            odd += i;
        else
            even += i;
    for (int i = 0; i < 6; i++) {
        if (i > 1 &&
            i < 4) {
            odd++;
        } else {
            even++;
        }
    }
    printf("%d %d\\n", odd, even);
    return 0;
}
`;
    const lines = Object.fromEntries(code.split('\n').map((_, i) => [i + 1, 'i == 3']));
    const result = await stop('c', code, lines);
    expect(result).toMatchObject({ ok: true, stdout: '11 10\n' });
    expect(result.steps.map(s => s.line)).toEqual([6, 9, 10, 12]);
  }, 60000);

  it('실행 오류로 끝나도 그때까지 검사한 횟수를 돌려주고 C17에서는 조건도 확인하게 안내한다', async () => {
    const python = await stop('python', 'for i in range(5):\n    x = 6 // (3 - i)\n', { 2: 'i == 1' });
    expect(python).toMatchObject({ ok: false });
    expect([python.steps.length, check(python)]).toEqual([1, [[2, 4, 0]]]);
    const c = await stop('c', 'int main(void) {\n    int t = 0;\n    for (int i = 0; i < 5; i++) {\n        t += 6 / (3 - i);\n    }\n    return t;\n}\n', { 4: 'i == 1' });
    expect(c).toMatchObject({ ok: false });
    expect([c.steps.length, check(c)]).toEqual([1, [[4, 4, 0]]]);
    expect(c.warnings.join()).toContain('조건 없이 다시 실행해');
  }, 60000);
});
