import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { compareRuns, diffCode, type RunDifference } from '../src/components/runDiff';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { modelAnswer } from '../src/learning/modelAnswers';
import { smallInput } from '../src/learning/problemInputs';
import { problemBank } from '../src/learning/problemBank';
import { starterCode } from '../src/learning/problemSolve';
import type { Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';
import { wrongSolutions } from './fixtures/wrongSolutions';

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

async function trace(language: Language, code: string, stdin = '', maxSteps = 400) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: { type: 'trace', id, baseUrl: path.resolve('node_modules'), filename, code, stdin,
    files: { [filename]: code }, maxSteps } });
  expect(reply.id).toBe(id);
  expect(reply.type, reply.error).toBe('trace-result');
  return reply.result;
}
async function versus(language: Language, before: string, after: string, stdin = '', maxSteps?: number) {
  const a = await trace(language, before, stdin, maxSteps), b = await trace(language, after, stdin, maxSteps);
  const d = compareRuns(a, b, before, after, language);
  return { a, b, d, points: d.points.map(p => `${p.kind} ${p.before === undefined ? '-' : a.steps[p.before].line}>${b.steps[p.after].line}`) };
}
const values = (d: RunDifference, at: number) => d.valuesAt(at)!.map(r => `${r.scope}${r.name} ${r.changes.map(c => `${c.path}:${c.before ?? '없음'}>${c.after ?? '없음'}`).join() || r.before + '>' + r.after}`);

describe('달라진 줄 찾기', () => {
  const lines = (code: string, next: string) => {
    const { hunks, origin, changed } = diffCode(code, next);
    return { hunks: hunks.map(h => [h.before.map(l => l.line), h.after.map(l => l.line)]), origin: [...origin].sort((a, b) => a[0] - b[0]).map(([to, from]) => `${from}>${to}`).join(' '), changed };
  };
  it('넣은 줄, 지운 줄, 고친 줄과 들여쓰기만 바뀐 줄을 구분한다', () => {
    expect(lines('a\nb\nc', 'a\nb\nc')).toEqual({ hunks: [], origin: '1>1 2>2 3>3', changed: 0 });
    expect(lines('a\nb\nc', 'a\nx\nb\nc')).toEqual({ hunks: [[[], [2]]], origin: '1>1 2>3 3>4', changed: 1 });
    expect(lines('a\nb\nc', 'a\nc')).toEqual({ hunks: [[[2], []]], origin: '1>1 3>2', changed: 1 });
    expect(lines('a\nb < 1\nc', 'a\nb <= 1\nc')).toEqual({ hunks: [[[2], [2]]], origin: '1>1 2>2 3>3', changed: 1 });
    expect(lines('for:\n  t += i\nprint', 'for:\n  if i:\n    t += i\nprint')).toEqual({ hunks: [[[2], [2, 3]]], origin: '1>1 2>3 3>4', changed: 2 });
    expect(lines('t = a + b\nend', 'n = 0\nt = a + b + c\nend')).toEqual({ hunks: [[[1], [1, 2]]], origin: '1>2 2>3', changed: 2 });
    expect(lines('a\r\nb', 'a\nb\n').changed).toBe(0);
    expect(lines('', 'a').changed).toBe(1);
  });
});

/** 뜻이 바뀌지 않는 수정에서는 아무 차이도 알리지 않아야 한다. */
describe.each(['python', 'c'] as const)('%s · 결과가 같은 수정', lang => {
  const programs = [
    ...ALL_LEARNING_TOPICS.map(t => [t.id, lang === 'python' ? t.pythonCode : t.cCode, ''] as const),
    ...problemBank.map(p => [p.id, modelAnswer(p, lang), p.samples[0].input] as const),
  ];
  it.each(programs)('%s', async (_, code, stdin) => {
    const [mark, extra] = lang === 'python' ? ['#', 'added = [1, 2]\nadded.append(3)\n'] : ['//', 'int added = 3;\n'];
    const at = lang === 'python' ? 0 : code.lastIndexOf('\nint main') >= 0 ? code.lastIndexOf('\nint main') + 1 : code.indexOf('int main');
    const edited = code.slice(0, at) + `${mark} 설명\n\n` + extra + code.slice(at).replace(/\n/g, `\n${mark} 메모\n`).replace(/(\\\n)(?:#|\/\/) 메모\n/g, '$1');
    const safe = lang === 'python' && /"""|'''|\\\n/.test(code) ? extra + code : edited;
    const { a, b, d } = await versus(lang, code, safe, stdin);
    expect(b.ok, b.stderr).toBe(true);
    expect(d.output).toBeUndefined();
    expect(d.points.map(p => [p, a.steps[p.before ?? 0]?.line, b.steps[p.after]?.line, p.kind === 'value' ? values(d, p.after) : ''])).toEqual([]);
    expect(d.only.before).toEqual([]);
    expect(d.only.after).toEqual(['added']);
    const paired = d.pairs.filter(p => p !== undefined);
    if (!d.limited) expect(paired).toEqual(a.steps.map((_, i) => i));
  }, 60000);
});

describe('틀린 풀이를 고친 경우', () => {
  it.each(problemBank.map(p => p.id))('%s', async id => {
    const problem = problemBank.find(p => p.id === id)!;
    const wrong = starterCode(problem, 'python') + wrongSolutions[id].python + '\n';
    const right = modelAnswer(problem, 'python');
    // 결과가 달라지는 작은 입력을 찾아 같은 입력으로 비교한다.
    for (let seed = 0; seed < 60; seed++) {
      const { a, b, d, points } = await versus('python', wrong, right, smallInput(problem, seed));
      const mine = a.stdout.trim(), model = b.stdout.trim();
      if (a.ok && mine === model) continue;
      expect(d.output !== undefined || !a.ok).toBe(true);
      expect(points.length + d.only.after.length + d.code.changed).toBeGreaterThan(0);
      const order = d.points.map(p => p.after);
      expect([...order].sort((x, y) => x - y)).toEqual(order);
      return;
    }
    expect.unreachable('결과가 달라지는 입력을 찾지 못했다.');
  }, 60000);
});

describe('달라지는 곳', () => {
  it('부등호를 고치면 조건의 다른 쪽으로 간 곳을 찾는다', async () => {
    const code = 'def f(x):\n    if x > 3:\n        return "big"\n    return "small"\nfor v in [1, 3, 5]:\n    print(f(v))\n';
    const { points, d } = await versus('python', code, code.replace('x > 3', 'x >= 3'));
    expect(points).toEqual(['path 4>3']);
    expect(d.output).toEqual({ line: 2, token: 1, mine: '[small]', model: '[big]' });
    expect(d.only).toEqual({ before: [], after: [] });
  }, 60000);

  it('시작 값과 계산을 고치면 값이 달라진 때와 변수를 찾고 이어지는 같은 차이는 다시 세지 않는다', async () => {
    const code = 'scale = 2\ntotal = 0\nfor i in range(3):\n    total += i * scale\nprint(total)\n';
    const { points, d } = await versus('python', code, code.replace('scale = 2', 'scale = 3'));
    expect(points).toEqual(['value 2>2', 'value 3>3', 'value 3>3']);
    expect(d.points.map(p => values(d, p.after))).toEqual([['scale 2>3'], ['scale 2>3', 'total 2>3'], ['scale 2>3', 'total 6>9']]);
  }, 60000);

  it('반복이 늘거나 줄고 일찍 끝난 실행을 구분한다', async () => {
    const code = 't = 0\nfor i in range(3):\n    t += 1\nprint("끝")\n';
    const longer = await versus('python', code, code.replace('range(3)', 'range(5)'));
    expect(longer.points[0]).toBe('path 4>3');
    expect(longer.d.output).toBeUndefined();
    const cut = await versus('python', code + 'print("더")\n', code + 'raise SystemExit\nprint("더")\n');
    expect(cut.points).toEqual(['end 5>5']);
    const none = await versus('python', code, code.replace('range(3)', 'range(0)'));
    expect(none.points[0]).toBe('path 3>4');
  }, 60000);

  it('이름을 바꾼 변수와 들여쓴 줄은 차이로 세지 않는다', async () => {
    const code = 'def add(a):\n    s = 0\n    for v in a:\n        s += v\n    return s\nprint(add([1, 2]))\n';
    const renamed = await versus('python', code, code.replace(/\bs\b/g, 'total'));
    expect([renamed.points, renamed.d.only]).toEqual([[], { before: ['s · add()'], after: ['total · add()'] }]);
    const wrapped = await versus('python', code, code.replace('        s += v', '        if v > 0:\n            s += v'));
    expect(wrapped.points).toEqual([]);
  }, 60000);

  it('리스트의 달라진 칸, 객체의 속성과 재귀 깊이를 비교한다', async () => {
    const code = `class Node:
    def __init__(self, v):
        self.v = v
        self.next = None
nums = [3, 1, 2]
head = Node(1)
head.next = Node(2)
nums[1] = 7
head.v = 5
print(nums)
`;
    const { d } = await versus('python', code, code.replace('= 7', '= 8').replace('head.v = 5', 'head.v = 6'));
    expect(values(d, d.points[0].after)).toEqual(['nums [1]:7>8']);
    expect(values(d, d.points[1].after)).toEqual(['nums [1]:7>8', 'head .v:5>6']);
    const fact = 'def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 1)\nprint(f(4))\n';
    const deep = await versus('python', fact, fact.replace('n <= 1', 'n <= 2'));
    expect([deep.points[0], deep.d.output]).toEqual(['path 4>3', { line: 1, token: 1, mine: '[24]', model: '[12]' }]);
  }, 60000);

  it('C17의 주소와 값을 넣지 않은 메모리는 비교하지 않고 넣은 값은 비교한다', async () => {
    const code = `#include <stdio.h>
#include <stdlib.h>
int main(void) {
    int *p = malloc(4 * sizeof(int));
    int late;
    int some[3];
    p[0] = 1;
    late = 4;
    some[1] = 6;
    int *q = p;
    printf("%d %d %d\\n", q[0], late, some[1]);
    free(p);
    return 0;
}
`;
    const same = await versus('c', code, code.replace('    int *p', '    double waste[8] = {1.5, 2.5};\n    waste[1] = 7;\n    char *other = malloc(40);\n    other[0] = 1;\n    int *p'));
    expect(same.d.points.map(p => values(same.d, p.after))).toEqual([]);
    const other = await versus('c', code, code.replace('p[0] = 1', 'p[0] = 2').replace('late = 4', 'late = 5').replace('some[1] = 6', 'some[1] = 7'));
    expect(other.d.points.map(p => values(other.d, p.after).map(v => v.replace('main()', '')))).toEqual([
      ['p [0]:1>2'], ['p [0]:1>2', 'late 4>5'], ['p [0]:1>2', 'late 4>5', 'some [1]:6>7'], ['p [0]:1>2', 'late 4>5', 'some [1]:6>7', 'q [0]:1>2'], ['late 4>5', 'some [1]:6>7']]);
  }, 60000);

  it('같은 입력을 쓰고, 단계 한도에서 끝난 기록은 끝났다고 단정하지 않는다', async () => {
    const code = 'n = int(input())\nt = 0\nfor i in range(n):\n    t += i\nprint(t)\n';
    const { a, b, d, points } = await versus('python', code, code.replace('t = 0', 't = 0  # 합'), '300', 200);
    expect([a.truncated, b.truncated, d.limited, d.output, points]).toEqual([true, true, true, undefined, []]);
    const { d: changed } = await versus('python', code, code.replace('t += i', 't += i * 2'), '300', 200);
    expect([changed.limited, changed.output?.mine, changed.output?.model]).toEqual([true, '[44850]', '[89700]']);
    expect(changed.points.some(p => p.kind === 'end')).toBe(false);
  }, 60000);

  it('한쪽이 실행되지 않아도 줄과 출력은 비교한다', async () => {
    const code = '#include <stdio.h>\nint main(void) {\n    int a = 3;\n    printf("%d\\n", a);\n    return 0;\n}\n';
    const { b, d } = await versus('c', code, code.replace('int a = 3;', 'int a = 3'));
    expect(b.terminatedReason).toBe('compile_error');
    expect([d.points, d.code.changed, d.output?.mine]).toEqual([[], 1, '[3]']);
    const crash = await versus('python', 'x = 1\nprint(x)\ny = 2\n', 'x = 1\nprint(x)\ny = 2 / 0\n');
    expect(crash.b.ok).toBe(false);
    expect(crash.d.output).toBeUndefined();
  }, 60000);
});
