import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult, TraceStep } from '../src/types/trace';

// 브라우저 메시지 통로와 설치 경로만 대체하고 앱과 같은 워커·WASM을 재사용한다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult | TraceResult; error?: string };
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

interface Options {
  stdin?: string;
  files?: Record<string, string>;
  maxSteps?: number;
  maxOutputBytes?: number;
  breakpoints?: number[];
}

async function execute<T extends 'run' | 'trace'>(language: Language, type: T, code: string, opts: Options = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: {
    type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '', ...opts,
    files: { ...opts.files, [filename]: code },
  } });
  expect(reply?.id).toBe(id);
  expect(reply.type, reply.error).toBe(type + '-result');
  return reply.result as T extends 'run' ? ExecutionResult : TraceResult;
}


const stop = (language: Language, code: string, breakpoints: number[], opts: Options = {}) =>
  execute(language, 'trace', code, { ...opts, breakpoints });
const lineOf = (code: string, text: string) => code.split('\n').findIndex(line => line.includes(text)) + 1;
const value = (step: TraceStep, name: string, depth = 0) =>
  [...step.frames.at(-1 - depth)!.locals, ...step.globals].find(v => v.name === name)?.value.display;
const everyLine = (code: string) => code.split('\n').map((_, i) => i + 1);

// 모든 줄에 중단점을 두어도 원래 프로그램의 뜻과 출력이 바뀌지 않아야 한다.
describe.each(['python', 'c'] as const)('%s · 모든 줄에 중단점', lang => {
  const programs = [
    ...ALL_LEARNING_TOPICS.map(t => [t.id, lang === 'python' ? t.pythonCode : t.cCode, ''] as const),
    ...problemBank.map(p => [p.id, modelAnswer(p, lang), p.samples[0].input] as const),
  ];
  it.each(programs)('%s', async (_, code, stdin) => {
    const plain = await execute(lang, 'run', code, { stdin });
    const result = await stop(lang, code, everyLine(code), { stdin, maxSteps: 1000 });
    expect(result.ok, result.stderr.slice(0, 1500)).toBe(true);
    expect(result.steps.length).toBeGreaterThan(0);
    if (result.truncated) expect(plain.stdout.startsWith(result.stdout)).toBe(true);
    else expect(result.stdout).toBe(plain.stdout);
    const { breakable } = result.breakpoints!;
    expect(result.steps.every(s => breakable.includes(s.line))).toBe(true);
    expect(result.steps.every(s => s.frames.length > 0 && s.frames.at(-1)!.functionName === s.functionName)).toBe(true);
  }, 60000);
});

const loops = {
  python: `total = 0
for i in range(5):
    total += i * i
    if total > 5:
        total -= 1
print(total)
`,
  c: `#include <stdio.h>
int main(void) {
    int total = 0;
    for (int i = 0; i < 5; i++) {
        total += i * i;
        if (total > 5) {
            total -= 1;
        }
    }
    printf("%d\\n", total);
    return 0;
}
`,
};
describe.each(['python', 'c'] as const)('%s · 멈춘 때의 상태', lang => {
  const code = loops[lang];
  it('줄을 실행하기 직전의 값을 지날 때마다 기록하고 앞의 멈춤과 비교한다', async () => {
    const line = lineOf(code, 'total += i');
    const result = await stop(lang, code, [line]);
    expect(result).toMatchObject({ ok: true, stdout: '28\n', breakpoints: { lines: [line], stopped: false } });
    expect(result.steps.map(s => [value(s, 'i'), value(s, 'total')])).toEqual([['0', '0'], ['1', '0'], ['2', '1'], ['3', '5'], ['4', '13']]);
    expect(result.steps.every(s => s.event === 'line' && s.line === line && s.description.includes(String(line)))).toBe(true);
    const total = result.steps[3].frames.at(-1)!.locals.find(v => v.name === 'total')
      ?? result.steps[3].globals.find(v => v.name === 'total')!;
    expect(total).toMatchObject({ changed: true, previousDisplay: '1' });
  });
  it('조건이 참일 때만 지나는 줄에서는 그때만 멈춘다', async () => {
    const result = await stop(lang, code, [lineOf(code, 'total -= 1')]);
    expect(result.steps.map(s => value(s, 'total'))).toEqual(['14', '29']);
  });
  it('조건문 줄에서는 결과와 관계없이 검사하기 직전에 멈춘다', async () => {
    const result = await stop(lang, code, [lineOf(code, 'if ')]);
    expect(result.steps.map(s => value(s, 'total'))).toEqual(['0', '1', '5', '14', '29']);
  });
  it('여러 중단점은 실행한 순서대로 섞여 나온다', async () => {
    const [a, b] = [lineOf(code, 'if '), lineOf(code, 'total -= 1')];
    expect((await stop(lang, code, [b, a])).steps.map(s => s.line)).toEqual([a, a, a, a, b, a, b]);
  });
  it('출력은 멈춘 때까지 나온 만큼만 붙인다', async () => {
    const text = lang === 'python' ? 'for i in range(3):\n    print("값", i)\n'
      : '#include <stdio.h>\nint main(void) {\n    for (int i = 0; i < 3; i++) {\n        printf("값 %d\\n", i);\n    }\n    return 0;\n}\n';
    const result = await stop(lang, text, [lineOf(text, '값')]);
    expect(result.steps.map(s => s.stdout)).toEqual(['', '값 0\n', '값 0\n값 1\n']);
  });
});

const calls = {
  python: `def fib(n):
    if n < 2:
        return n
    left = fib(n - 1)
    right = fib(n - 2)
    return left + right

answer = fib(4)
print(answer)
`,
  c: `#include <stdio.h>
int fib(int n) {
    if (n < 2) {
        return n;
    }
    int left = fib(n - 1);
    int right = fib(n - 2);
    return left + right;
}

int main(void) {
    int answer = fib(4);
    printf("%d\\n", answer);
    return 0;
}
`,
};
describe.each(['python', 'c'] as const)('%s · 호출 스택', lang => {
  const code = calls[lang];
  it('멈춘 함수와 기다리는 호출의 지역 변수를 함께 기록한다', async () => {
    const result = await stop(lang, code, [lineOf(code, 'return n')]);
    expect(result.steps).toHaveLength(5);
    expect(result.steps[0].frames.map(f => f.functionName)).toEqual([lang === 'c' ? 'main' : '<전역>', 'fib', 'fib', 'fib', 'fib']);
    expect(result.steps[0].frames.slice(1).map(f => f.locals.find(v => v.name === 'n')!.value.display)).toEqual(['4', '3', '2', '1']);
    expect(value(result.steps[1], 'left', 1)).toBe('1');
    expect(result.steps[4].frames.map(f => f.locals.find(v => v.name === 'left')?.value.display).filter(Boolean)).toEqual(['2', '1']);
  });
  it('같은 호출은 번호를 유지하고 끝난 뒤의 새 호출은 다른 번호를 쓴다', async () => {
    const { steps } = await stop(lang, code, [lineOf(code, 'if ')]);
    expect(steps).toHaveLength(9);
    expect(new Set(steps.map(s => s.frames.at(-1)!.id)).size).toBe(9);
    expect(new Set(steps.map(s => s.frames[1].id)).size).toBe(1);
    expect(steps.every(s => new Set(s.frames.map(f => f.id)).size === s.frames.length)).toBe(true);
  });
  it('함수 머리 줄에서는 정의할 때가 아니라 호출될 때 멈춘다', async () => {
    const { steps } = await stop(lang, code, [lineOf(code, 'fib(n)') || lineOf(code, 'fib(int n)')]);
    expect(steps.map(s => value(s, 'n'))).toEqual(['4', '3', '2', '1', '0', '1', '2', '1', '0']);
    expect(steps.every(s => s.functionName === 'fib')).toBe(true);
  });
});

describe('한도와 오류', () => {
  it.each([
    ['python', 'n = 0\nwhile True:\n    n += 1\n    if n % 100000 == 0:\n        print(n)\n', 'print(n)'],
    ['c', '#include <stdio.h>\nint main(void) {\n    int n = 0;\n    while (1) {\n        n++;\n        if (n % 100000 == 0) {\n            printf("%d\\n", n);\n        }\n    }\n}\n', 'printf'],
  ] as const)('%s · 끝나지 않는 반복도 한도까지 기록한 뒤 끝내고 상태를 돌려준다', async (lang, code, text) => {
    const result = await stop(lang, code, [lineOf(code, text)], { maxSteps: 3 });
    expect(result).toMatchObject({ ok: true, truncated: true, breakpoints: { stopped: true } });
    expect(result.steps.map(s => value(s, 'n'))).toEqual(['100000', '200000', '300000']);
    expect(result.warnings.join()).toContain('중단점을 3번 지나');
    expect(result.stdout).toBe('100000\n200000\n300000\n');
  }, 30000);
  it.each([
    ['python', 'total = 0\nfor i in range(100000):\n    total += i\nprint(total)\n', 'print'],
    ['c', '#include <stdio.h>\nint main(void) {\n    long long total = 0;\n    for (int i = 0; i < 100000; i++) {\n        total += i;\n    }\n    printf("%lld\\n", total);\n    return 0;\n}\n', 'printf'],
  ] as const)('%s · 일반 추적이 닿지 못하는 뒤쪽 줄의 상태를 본다', async (lang, code, text) => {
    const line = lineOf(code, text);
    const normal = await execute(lang, 'trace', code);
    expect(normal.truncated).toBe(true);
    expect(normal.steps.some(s => s.line === line)).toBe(false);
    expect(normal.breakpoints).toBeUndefined();
    const result = await stop(lang, code, [line]);
    expect(result.steps.map(s => value(s, 'total'))).toEqual(['4999950000']);
    expect(result.truncated).toBe(false);
    expect(result.executionTimeMs).toBeLessThan(5000);
  }, 30000);
  it.each([
    ['python', 'a = [1, 2]\nfor i in range(4):\n    x = a[i]\n', 'x = a[i]', 3],
    ['c', '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    for (int i = 0; i < 4; i++) {\n        if (i == 2) abort();\n        printf("%d\\n", i);\n    }\n    return 0;\n}\n', 'if (i', 3],
  ] as const)('%s · 실행 오류가 나도 그 전에 멈춘 상태를 돌려준다', async (lang, code, text, count) => {
    const result = await stop(lang, code, [lineOf(code, text)]);
    expect(result.ok).toBe(false);
    expect(result.steps).toHaveLength(count);
    expect(result.stderr).not.toBe('');
  });
  it('실행이 지나지 않은 줄과 기록할 수 없는 줄을 구분한다', async () => {
    const python = await stop('python', '# 설명\nx = 1\nif x > 5:\n    x = 2\n\nprint(x)\n', [1, 4, 5]);
    expect(python).toMatchObject({ ok: true, steps: [], breakpoints: { breakable: [2, 3, 4, 6] } });
    const c = await stop('c', '#include <stdio.h>\n\nint main(void) {\n    int x = 1;\n    // 설명\n    if (x > 5) {\n        x = 2;\n    } else {\n        x = 3;\n    }\n    printf("%d\\n",\n        x);\n    return 0;\n}\n', [5, 7, 12]);
    expect(c).toMatchObject({ ok: true, steps: [], stdout: '3\n', breakpoints: { breakable: [3, 4, 6, 7, 8, 9, 11, 13] } });
  });
  it('컴파일 오류는 일반 추적과 같은 진단을 돌려준다', async () => {
    for (const [lang, code] of [['python', 'if True\n    pass\n'], ['c', 'int main(void) { return missing; }\n']] as const) {
      const normal = await execute(lang, 'trace', code);
      const result = await stop(lang, code, [1]);
      expect(result.steps).toEqual([]);
      expect(result.diagnostics).toEqual(normal.diagnostics);
      expect(result.ok).toBe(false);
    }
  });
});

it('Python · 끝난 함수가 부른 함수와 제너레이터, 예외 처리에서도 상태를 섞지 않는다', async () => {
  const code = `class Box:
    def __init__(self, v):
        self.v = v

def items(n):
    for k in range(n):
        yield k

def outer():
    seen = []
    for k in items(3):
        seen.append(Box(k))
    try:
        return seen[9]
    except IndexError:
        return len(seen)

print(outer())
`;
  const box = await stop('python', code, [lineOf(code, 'self.v = v'), lineOf(code, 'yield k'), lineOf(code, 'return len')]);
  expect(box.stdout).toBe('3\n');
  expect(box.steps.map(s => s.functionName)).toEqual(['items', '__init__', 'items', '__init__', 'items', '__init__', 'outer']);
  expect(new Set(box.steps.filter(s => s.functionName === '__init__').map(s => s.frames.at(-1)!.id)).size).toBe(3);
  expect(new Set(box.steps.map(s => s.frames[1].id)).size).toBe(1);
  const definition = await stop('python', code, [lineOf(code, 'def outer'), lineOf(code, 'class Box')]);
  const onDef = definition.steps.filter(s => s.line === lineOf(code, 'def outer'));
  expect(onDef.map(s => s.functionName)).toEqual(['outer']);
});

it('C17 · 중괄호 없는 제어문, 한 줄 함수, switch와 배열 선언에 멈춰도 결과가 같다', async () => {
  const code = `#include <stdio.h>
int twice(int v) { return v * 2; }
int pick(int v)
{
    switch (v) {
    case 0:
        return 7;
    default:
        break;
    }
    return v;
}
int main(void) {
    int a[] = {
        3, 1,
        2
    };
    int sum = 0;
    for (int i = 0; i < 3; i++)
        sum += a[i];
    if (sum == 6)
        sum = twice(sum);
    else
        sum = 0;
    int k = 0;
    while (k < 2) k++;
    do {
        k--;
    } while (k > 0);
    printf("%d %d %d\\n", sum, pick(0), pick(k + 5));
    return 0;
}
`;
  const expected = '12 7 5\n';
  const every = await stop('c', code, everyLine(code));
  expect(every, every.stderr).toMatchObject({ ok: true, stdout: expected });
  const run = async (text: string) => (await stop('c', code, [lineOf(code, text)])).steps;
  expect((await run('sum += a[i]')).map(s => value(s, 'sum'))).toEqual(['0', '3', '4']);
  expect((await run('sum = twice')).map(s => value(s, 'sum'))).toEqual(['6']);
  expect((await run('int twice')).map(s => value(s, 'v'))).toEqual(['6']);
  expect((await run('int pick')).map(s => value(s, 'v'))).toEqual(['0', '5']);
  expect((await run('int a[]'))).toHaveLength(1);
  expect((await run('return 7')).map(s => value(s, 'v'))).toEqual(['0']);
  expect((await run('k--')).map(s => value(s, 'k'))).toEqual(['2', '1']);
});
it('C17 · 사용자의 파일 출력과 표준 오류를 기록용 버퍼와 섞지 않는다', async () => {
  const code = `#include <stdio.h>
int main(void) {
    fprintf(stderr, "경고 %d\\n", 1);
    fputs("줄\\n", stdout);
    fputc('!', stdout);
    puts("");
    return 0;
}
`;
  const result = await stop('c', code, everyLine(code));
  expect(result).toMatchObject({ ok: true, stdout: '줄\n!\n', stderr: '경고 1\n' });
  expect(result.steps.map(s => s.line)).toEqual([2, 3, 4, 5, 6, 7]);
});

// 44단계에서 남긴 T1. 일반 추적에서도 조건을 여러 줄로 나눌 수 있어야 한다.
describe('T1 · 여러 줄로 나눈 C17 조건', () => {
  it.each([
    ['조건 끝줄에 문장', '    if (a > 5\n        || b == 0) a = 2;\n'],
    ['다음 줄에 문장과 else', '    if (a > 5\n        || b == 0)\n        a = 2;\n    else\n        a = 9;\n'],
    ['나눈 호출 뒤의 else', '    if (b == 0)\n        a = add(1,\n                1);\n    else\n        a = 9;\n'],
    ['블록을 여는 조건', '    if (a > 5\n        || b == 0) {\n        a = 2;\n    }\n'],
    ['나눈 while', '    while (a < 2\n           && b == 0) a++;\n'],
  ])('%s', async (_, body) => {
    const code = `#include <stdio.h>\nint add(int x, int y) {\n    return x + y;\n}\nint main(void) {\n    int a = 1, b = 0;\n${body}    printf("%d\\n", a);\n    return add(0, 0);\n}\n`;
    const plain = await execute('c', 'run', code);
    expect(plain).toMatchObject({ ok: true, stdout: '2\n' });
    const traced = await execute('c', 'trace', code);
    expect(traced, traced.stderr.slice(0, 1200)).toMatchObject({ ok: true, stdout: '2\n' });
    expect(value(traced.steps.find(s => s.line === lineOf(code, 'printf'))!, 'a')).toBe('2');
    const stopped = await stop('c', code, everyLine(code));
    expect(stopped, stopped.stderr.slice(0, 1200)).toMatchObject({ ok: true, stdout: '2\n' });
  });
});

describe('부른 함수에서 멈춘 때의 호출한 쪽 상태', () => {
  // 부르기 직전에만 기록하므로 부르는 방법마다 바깥 함수의 값이 최신인지 확인한다.
  const forms: [string, string, string[]][] = [
    ['대입문', '        t = g(i);', ['0', '1', '2']],
    ['여러 줄로 나눈 호출', '        t = g(\n            i\n        );', ['0', '1', '2']],
    ['if 조건', '        if (g(i) > 1) {\n            t++;\n        }', ['0', '1', '2']],
    ['else if 조건', '        if (i < 0) {\n            t--;\n        } else if (g(i)) {\n            t++;\n        }', ['0', '1', '2']],
    ['한 줄에 둘', '        t = 1; t += g(i);', ['0', '1', '2']],
    ['return 없는 안쪽 반복', '        for (int j = g(i); j < 1; j++) {\n            t++;\n        }', ['0', '1', '2']],
    ['함수 포인터', '        int (*fn)(int) = g;\n        t = fn(i);', ['0', '1', '2']],
    ['매크로', '        t = CALL(i);', ['0', '1', '2']],
  ];
  it.each(forms)('C17 %s', async (_, body, expected) => {
    const code = '#include <stdio.h>\n#define CALL(x) g(x)\nint g(int x) {\n    int y = x + 1;\n    return y;\n}\nint main(void) {\n    int t = 0;\n'
      + `    for (int i = 0; i < 3; i++) {\n${body}\n    }\n    printf("%d\\n", t);\n    return 0;\n}\n`;
    const plain = await execute('c', 'run', code);
    const result = await stop('c', code, [lineOf(code, 'return y;')]);
    expect(result.stdout).toBe(plain.stdout);
    expect(result.steps.map(s => value(s, 'x'))).toEqual(expected);
    expect(result.steps.map(s => value(s, 'i', 1))).toEqual(expected);
  }, 60000);

  it('while 조건에서 부르는 함수도 앞 바퀴에서 바뀐 값을 본다', async () => {
    const code = '#include <stdio.h>\nint more(int x) {\n    return x < 3;\n}\nint main(void) {\n    int n = 0;\n    while (more(n)) {\n        n++;\n    }\n    printf("%d\\n", n);\n    return 0;\n}\n';
    const result = await stop('c', code, [3]);
    expect(result.stdout).toBe('3\n');
    expect(result.steps.map(s => value(s, 'n', 1))).toEqual(['0', '1', '2', '3']);
  }, 60000);
});

describe.each(['python', 'c'] as const)('%s · 큰 실행', lang => {
  const big = lang === 'python'
    ? 'def f(n):\n    if n == 0:\n        return 0\n    return 1 + f(n - 1)\n\nt = 0\nfor i in range(300000):\n    t += i\nprint(t, f(900))\n'
    : '#include <stdio.h>\nint f(int n) {\n    if (n == 0) {\n        return 0;\n    }\n    return 1 + f(n - 1);\n}\nint main(void) {\n    long long t = 0;\n    for (int i = 0; i < 300000; i++) {\n        t += i;\n    }\n    printf("%lld %d\\n", t, f(900));\n    return 0;\n}\n';

  it('긴 반복 뒤의 중단점에도 단계 한도와 관계없이 도달하고, 깊은 재귀는 가까운 호출만 담는다', async () => {
    const line = lineOf(big, 'return 0');
    expect((await execute(lang, 'trace', big, { maxSteps: 400 })).truncated).toBe(true);
    const result = await stop(lang, big, [line], { maxSteps: 400 });
    expect(result).toMatchObject({ ok: true, truncated: false, stdout: '44999850000 900\n' });
    expect(result.steps).toHaveLength(1);
    const [only] = result.steps;
    expect(only.frames).toHaveLength(41);
    expect(only.depth).toBe(902);
    expect([0, 1, 39].map(depth => value(only, 'n', depth))).toEqual(['0', '1', '39']);
    expect(only.frames[0].functionName).toBe(lang === 'python' ? '<전역>' : 'main');
    // 정해 둔 한도보다 빠르게 끝난다. 느린 검사 환경을 감안해 기본 제한 시간 10초로만 확인한다.
    expect(result.executionTimeMs).toBeLessThan(10000);
  }, 60000);
});
