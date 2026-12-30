import { explainExecution } from '../src/diagnostics/explain';
import { gradeOutput } from '../src/grading/grading';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult, TraceStep } from '../src/types/trace';
import outputs from './fixtures/learning-stdout.json';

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

async function both(language: Language, code: string, opts?: Options) {
  const run = await execute(language, 'run', code, opts);
  const trace = await execute(language, 'trace', code, opts);
  return { run, trace };
}

it('기대 출력 목록과 학습 주제 34개의 ID가 정확히 일치한다', () => {
  expect(ALL_LEARNING_TOPICS).toHaveLength(34);
  expect(ALL_LEARNING_TOPICS.map(t => t.id).sort()).toEqual(Object.keys(outputs).sort());
});

for (const lang of ['python', 'c'] as const) {
  describe(lang === 'c' ? 'C17' : 'Python', () => {
    it.each(ALL_LEARNING_TOPICS)('$id 일반·추적 실행을 고정 기대 출력과 비교한다', async topic => {
      const expected = outputs[topic.id as keyof typeof outputs][lang];
      const code = lang === 'c' ? topic.cCode : topic.pythonCode;
      const { run, trace } = await both(lang, code);
      expect(run, run.stderr).toMatchObject({ ok: true, stdout: expected, stderr: '', exitCode: 0 });
      expect(trace.ok, trace.stderr).toBe(true);
      expect(trace.stdout).toBe(expected);
      expect(trace.stdout).toBe(run.stdout);
      expect(trace.stderr).toBe(run.stderr);
      expect(trace.steps.length).toBeGreaterThan(0);
      expect(trace.exitCode).toBe(run.exitCode);
      expect(run.truncatedOutput).toBe(false);
      expect(trace.truncatedOutput).toBe(false);
      expect(trace.steps.every((s, i) => s.index === i && s.line > 0 && s.frames.at(-1)?.functionName === s.functionName
        && expected.startsWith(s.stdout) && s.stdout.startsWith(trace.steps[i - 1]?.stdout ?? ''))).toBe(true);
      // 기본 한도를 넘는 C17 4-Queens도 설정에서 선택할 수 있는 800단계로 끝까지 확인한다.
      if (trace.truncated) {
        expect(trace.steps).toHaveLength(400);
        expect(trace.warnings.join('')).toContain('400단계');
      }
      const complete = trace.truncated ? await execute(lang, 'trace', code, { maxSteps: 800 }) : trace;
      expect(complete.ok).toBe(true);
      expect(complete.truncated).toBe(false);
      expect(complete.stdout).toBe(expected);
      expect(complete.steps.at(-1)?.stdout).toBe(expected);
      expect(complete.steps.at(-1)?.frames).toHaveLength(1);
    });
  });
}

function local(step: TraceStep, name: string) {
  return step.frames.at(-1)!.locals.find(v => v.name === name)!;
}

describe('Python 상태', () => {
  it.each([0, 7, '중단'])('SystemExit(%s)에서도 앞선 출력과 실제 종료 코드를 보존한다', async code => {
    const { run, trace } = await both('python', `print("시작")\nraise SystemExit(${JSON.stringify(code)})`);
    const result = { ok: code === 0, exitCode: typeof code === 'number' ? code : 1,
      stdout: '시작\n', stderr: typeof code === 'string' ? '중단\n' : '' };
    expect(run).toMatchObject(result);
    expect(trace).toMatchObject(result);
    expect(trace.steps.some(s => s.event === 'exception' && s.line === 2)).toBe(true);
  });

  it('런타임 오류의 위치와 표준 오류가 같고 다음 실행에 입력이나 오류가 남지 않는다', async () => {
    const { run, trace } = await both('python', 'print(input())\n1 / 0', { stdin: '먼저\n' });
    expect(run.stderr).toContain('ZeroDivisionError');
    expect(trace).toMatchObject({ ok: false, stdout: '먼저\n', stderr: run.stderr, exitCode: 1,
      terminatedReason: 'runtime_error', diagnostics: [expect.objectContaining({ file: 'main.py', line: 2 })] });
    expect(await execute('python', 'trace', 'print(input())', { stdin: '다음' }))
      .toMatchObject({ ok: true, stdout: '다음\n', stderr: '' });
  });

  it('문법 오류의 파일과 줄을 두 실행에서 보존한다', async () => {
    const { run, trace } = await both('python', 'x = 3\nif x\n    print(x)');
    expect(run.stderr).toContain('SyntaxError');
    expect(trace).toMatchObject({ ok: false, steps: [], stderr: run.stderr, diagnostics: run.diagnostics });
    expect(run.diagnostics[0]).toMatchObject({ file: 'main.py', line: 2 });
  });

  it('추적값의 무한대, NaN과 큰 정수를 JSON에서 손실 없이 표시한다', async () => {
    const { run, trace } = await both('python', 'x = [float("inf"), float("nan"), 2**70]\nprint(x)');
    expect(trace.stdout).toBe(run.stdout);
    expect(local(trace.steps.at(-1)!, 'x').value.items!.map(v => v.display))
      .toEqual(['inf', 'nan', '1180591620717411303424']);
  });

  it('리스트 별칭과 변경 전후, 순환 참조 및 출력 시점을 구분한다', async () => {
    const { trace } = await both('python', 'a = [3, 1, 2]\nb = a\nb.sort()\nprint(a)\nb.append(a)');
    const before = trace.steps.find(s => s.line === 3)!;
    const after = trace.steps.find(s => s.line === 4)!;
    const last = trace.steps.at(-1)!;
    const id = local(before, 'a').value.address;
    expect(id).toBeTruthy();
    expect(local(before, 'b').value.targetAddress).toBe(id);
    expect(before.heap.find(h => h.address === id)?.items?.map(v => v.raw)).toEqual([3, 1, 2]);
    expect(local(after, 'a')).toMatchObject({ changed: true, previousDisplay: '[3, 1, 2]', value: { display: '[1, 2, 3]' } });
    expect(after.stdout).toBe('');
    expect(last.stdout).toBe('[1, 2, 3]\n');
    expect(last.heap.find(h => h.address === id)?.items?.at(-1)?.targetAddress).toBe(id);
  });

  it('같은 깊이에서 새로 호출한 함수의 매개변수를 이전 호출과 비교하지 않는다', async () => {
    const trace = await execute('python', 'trace', 'def f(x):\n    return x\nf(1)\nf(2)');
    const calls = trace.steps.filter(s => s.event === 'call' && s.functionName === 'f');
    expect(calls.map(s => local(s, 'x').changed)).toEqual([false, false]);
  });

  it('같은 워커에서 수정하거나 삭제한 프로젝트 모듈을 다시 읽는다', async () => {
    const code = 'import lesson_value\nprint(lesson_value.n)';
    for (const [type, n] of [['run', 1], ['trace', 2], ['run', 3]] as const) {
      const result = await execute('python', type, code, { files: { 'lesson_value.py': 'n=' + n } });
      expect(result.stdout).toBe(n + '\n');
    }
    expect((await execute('python', 'trace', code)).stderr).toContain('ModuleNotFoundError');
  });
});

for (const lang of ['python', 'c'] as const) {
  describe(lang + ' 공통 제한', () => {
    it('동일한 표준 입력을 받아 단계 제한 이후에도 프로그램 출력을 끝까지 수집한다', async () => {
      const code = lang === 'python' ? 'n=int(input())\nfor i in range(n):\n    print(i)' :
        '#include <stdio.h>\nint main(void) {\n int n = 0;\n scanf("%d", &n);\n for(int i=0;i<n;i++) {\n printf("%d\\n", i);\n }\n return 0;\n}';
      const { run, trace } = await both(lang, code, { stdin: '3\n', maxSteps: 2 });
      expect(run.stdout).toBe('0\n1\n2\n');
      expect(trace).toMatchObject({ ok: true, stdout: run.stdout, truncated: true });
      expect(trace.steps).toHaveLength(2);
      expect(trace.steps.at(-1)?.stdout).toBe('');
      expect(trace.warnings.join('')).toContain('2단계');
    });

    it('표준 출력과 오류의 UTF-8 바이트 제한을 각각 지키며 문자를 쪼개지 않는다', async () => {
      const code = lang === 'python' ? 'import sys\nprint("가나다")\nprint("abcde", file=sys.stderr)' :
        '#include <stdio.h>\nint main(void) {\n puts("가나다");\n fprintf(stderr, "abcde\\n");\n return 0;\n}';
      const { run, trace } = await both(lang, code, { maxOutputBytes: 4 });
      for (const result of [run, trace]) {
        expect(result).toMatchObject({ stdout: '가', stderr: 'abcd', truncatedOutput: true });
      }
      expect(trace.truncated).toBe(false);
      expect(trace.warnings.join('')).toContain('출력');
    });
  });
}

describe('C17 상태', () => {
  it('출력 전과 두 출력 사이의 한글·개행 없는 접두사를 구별한다', async () => {
    const { run, trace } = await both('c', `#include <stdio.h>
int main(void) {
  printf("첫");
  puts("째");
  return 0;
}`);
    expect(run.stdout).toBe('첫째\n');
    expect(trace.steps[0].stdout).toBe('');
    expect(trace.steps.find(s => s.line === 3)?.stdout).toBe('첫');
    expect(trace.steps.at(-1)?.stdout).toBe(run.stdout);
  });

  it('한 줄 조건부 반환과 문자열 안의 return, 원본 줄 번호를 보존한다', async () => {
    const { run, trace } = await both('c', `#include <stdio.h>
int pick(int n) { if (n) return 10; return 20; }
int main(void) { printf("return %d %d %d", pick(0), pick(1), __LINE__); return 0; }`);
    expect(run.stdout).toBe('return 20 10 3');
    expect(trace.stdout, trace.stderr).toBe(run.stdout);
    expect(trace.steps.at(-1)?.frames).toHaveLength(1);
  });

  it('재귀 반환식의 평가가 끝난 뒤 호출 프레임을 제거한다', async () => {
    const { trace } = await both('c', `#include <stdio.h>
int fact(int n) {
  if (n <= 1) return 1;
  return n * fact(n - 1);
}
int main(void) {
  printf("%d", fact(4));
  return 0;
}`);
    expect(trace.stdout).toBe('24');
    const returns = trace.steps.filter(s => s.event === 'return' && s.functionName === 'fact');
    expect(returns.map(s => s.frames.length)).toEqual([5, 4, 3, 2]);
    expect(returns.map(s => local(s, 'n').value.display)).toEqual(['1', '2', '3', '4']);
    expect(returns[0].line).toBe(3);
    expect(trace.steps.at(-1)?.frames.map(f => f.functionName)).toEqual(['main']);
  });

  it('초기화한 배열의 변경, 포인터의 대상과 전역 변수를 기록한다', async () => {
    const trace = await execute('c', 'trace', `int total = 1;
int main(void) {
  int a[] = {3, 1, 2};
  int *p = a;
  *p = 9;
  total = a[0];
  return 0;
}`);
    const before = trace.steps.find(s => s.line === 4)!;
    const after = trace.steps.find(s => s.line === 5)!;
    expect(local(before, 'a').value.items?.map(v => v.raw)).toEqual([3, 1, 2]);
    expect(local(before, 'p').value.targetAddress).toBe(local(before, 'a').value.address);
    expect(local(after, 'a')).toMatchObject({ changed: true, previousDisplay: '[3, 1, 2]', value: { display: '[9, 1, 2]' } });
    expect(trace.steps.at(-1)?.globals.find(v => v.name === 'total')?.value.display).toBe('9');
  });

  it('동적 배열의 할당 크기, 값, 재할당과 해제 시점을 기록한다', async () => {
    const trace = await execute('c', 'trace', `#include <stdlib.h>
int main(void) {
  int *p = calloc(2, sizeof(int));
  p[0] = 11;
  p = realloc(p, 3 * sizeof(int));
  p[1] = 20; p[2] = 30;
  free(p);
  return 0;
}`);
    const first = trace.steps.find(s => s.line === 3)!;
    const grown = trace.steps.find(s => s.line === 6)!;
    expect(first.heap[0]).toMatchObject({ address: local(first, 'p').value.targetAddress, sizeBytes: 8, freed: false });
    expect(first.heap[0].items?.map(v => v.raw)).toEqual([0, 0]);
    expect(grown.heap[0]).toMatchObject({ address: local(grown, 'p').value.targetAddress, sizeBytes: 12, freed: false });
    expect(grown.heap[0].items?.map(v => v.raw)).toEqual([11, 20, 30]);
    expect(trace.steps.find(s => s.line === 7)?.heap[0].freed).toBe(true);
  });

  it('트리 예제의 한 선언에 있는 left와 right가 실제 자식 노드를 가리킨다', async () => {
    const trace = await execute('c', 'trace', ALL_LEARNING_TOPICS.find(t => t.id === 'ds-binary-tree')!.cCode);
    const heap = trace.steps.at(-1)!.heap;
    const node = (value: string) => heap.find(h => h.valueDisplay === value)!;
    expect(heap).toHaveLength(7);
    expect(node('1').leftAddress).toBe(node('2').address);
    expect(node('1').rightAddress).toBe(node('3').address);
  });

  it('컴파일 오류를 계측 전의 행과 열로 보고한다', async () => {
    const { run, trace } = await both('c', 'int main(void) {\n int x = 2;\n return missing + x;\n}');
    expect(run.diagnostics[0]).toMatchObject({ line: 3, column: 9 });
    expect(trace).toMatchObject({ ok: false, compiled: false, exitCode: null, terminatedReason: 'compile_error',
      diagnostics: run.diagnostics, steps: [] });
  });

  it('표준 오류 없이 7로 종료해도 컴파일 성공과 실행 실패를 구별한다', async () => {
    const { run, trace } = await both('c', 'int main(void) { return 7; }');
    for (const r of [run, trace]) {
      expect(r).toMatchObject({ ok: false, compiled: true, exitCode: 7, terminatedReason: 'runtime_error', stderr: '' });
    }
    expect(trace.errorMessage).toContain('7');
  });

  it('WASM 실행 오류 후 다음 실행에서 정상 결과를 받는다', async () => {
    const { run, trace } = await both('c', 'int main(void) { __builtin_trap(); return 0; }');
    for (const r of [run, trace]) {
      expect(r).toMatchObject({ ok: false, compiled: true, exitCode: null, terminatedReason: 'runtime_error' });
      expect(r.stderr).toContain('WebAssembly Trap');
    }
    expect((await execute('c', 'trace', 'int main(void) { return 0; }')).ok).toBe(true);
  });
});

it('C17에서 추적기가 할당 범위 밖의 연결 필드를 따라가지 않는다', async () => {
  const { run, trace } = await both('c', `#include <stdlib.h>
#include <stdint.h>
typedef struct Node { int val; struct Node *next; } Node;
int main(void) {
  Node *p = calloc(1, sizeof(Node));
  p->next = (Node *)(uintptr_t)0xffffffff;
  p->next = NULL;
  free(p);
  return 0;
}`);
  expect(run.ok).toBe(true);
  expect(trace.ok, trace.stderr).toBe(true);
  expect(trace.steps.at(-1)?.heap[0].freed).toBe(true);
});

it('C17 문자열의 한글과 널 문자 없는 char 배열 경계를 지킨다', async () => {
  const trace = await execute('c', 'trace', `int main(void) {
  char word[] = "한글";
  char data[3] = "ABC";
  return 0;
}`);
  const last = trace.steps.at(-1)!;
  expect(local(last, 'word').value.raw).toBe('한글');
  expect(local(last, 'data').value.raw).toBe('ABC');
});

it('Python 객체를 표시하려고 사용자 정의 repr을 호출하지 않는다', async () => {
  const { run, trace } = await both('python', `class Notice:
    def __repr__(self):
        print("부수 효과")
        return "값"
a = [Notice()]
print("끝")`);
  expect(run.stdout).toBe('끝\n');
  expect(trace.stdout).toBe(run.stdout);
});

it('Python 재귀 호출마다 인자와 복귀값이 실제 순서대로 남는다', async () => {
  const trace = await execute('python', 'trace', ALL_LEARNING_TOPICS.find(t => t.id === 'algo-recursion')!.pythonCode);
  const returns = trace.steps.filter(s => s.event === 'return' && s.functionName === 'factorial');
  expect(returns.map(s => local(s, 'n').value.raw)).toEqual([1, 2, 3, 4, 5]);
  expect(returns.map(s => s.frames.at(-1)?.returnValue?.raw)).toEqual([1, 2, 6, 24, 120]);
  expect(returns.map(s => s.frames.length)).toEqual([6, 5, 4, 3, 2]);
});

it('C17 추적용 헤더 때문에 원본의 누락된 stdio.h가 가려지지 않는다', async () => {
  const { run, trace } = await both('c', 'int main(void) { puts("오류"); return 0; }');
  expect(run.terminatedReason).toBe('compile_error');
  expect(trace).toMatchObject({ ok: false, diagnostics: run.diagnostics, terminatedReason: 'compile_error' });
});

it('C17 한 줄 반복문과 주석이 있는 중괄호 없는 분기를 그대로 실행한다', async () => {
  const { run, trace } = await both('c', `#include <stdio.h>
int main(void) {
  int x = 1;
  for (int i=0; i<3; i++) { x *= 2; }
  if (x > 2)
    x++; // 증가
  else
    x--;
  printf("%d %d", x, __LINE__);
  return 0;
}`);
  expect(run.stdout).toBe('9 9');
  expect(trace.stdout, trace.stderr).toBe(run.stdout);
});

it('C17 같은 함수의 연속 호출에서 매개변수 변경 표시를 초기화한다', async () => {
  const trace = await execute('c', 'trace', `int f(int x) {
  return x;
}
int main(void) {
  f(1);
  f(2);
  return 0;
}`);
  expect(trace.steps.filter(s => s.line === 1 && s.event === 'line').map(s => local(s, 'x').changed))
    .toEqual([false, false]);
});

for (const lang of ['python', 'c'] as const) {
  it(lang + '의 출력이 정확히 한도에 도달하면 잘림으로 표시하지 않는다', async () => {
    const code = lang === 'python' ? 'print("가")' : '#include <stdio.h>\nint main(void) { puts("가"); return 0; }';
    const { run, trace } = await both(lang, code, { maxOutputBytes: 4 });
    for (const r of [run, trace]) expect(r).toMatchObject({ stdout: '가\n', truncatedOutput: false });
  });
}

for (const lang of ['python', 'c'] as const) {
  it(lang + '에서 잘린 접두사가 기대 출력과 일치해도 통과시키지 않는다', async () => {
    const code = lang === 'python' ? 'print(12345)' : '#include <stdio.h>\nint main(void) { puts("12345"); return 0; }';
    const run = await execute(lang, 'run', code, { maxOutputBytes: 3 });
    expect(run.stdout).toBe('123');
    const tc = { id: 'limit', name: '출력 제한', input: '', expectedOutput: '123' };
    expect(gradeOutput(tc, run)).toMatchObject({ status: 'error', stderr: expect.stringContaining('출력') });
    expect(gradeOutput({ ...tc, skipOutputCheck: true }, run).status).toBe('skipped');
  });
}

for (const lang of ['python', 'c'] as const) {
  it(lang + '에서 표준 오류만 잘리면 온전한 표준 출력은 채점할 수 있다', async () => {
    const code = lang === 'python' ? 'import sys\nprint(7)\nprint("경고", file=sys.stderr)' :
      '#include <stdio.h>\nint main(void) { puts("7"); fprintf(stderr,"경고"); return 0; }';
    const run = await execute(lang, 'run', code, { maxOutputBytes: 3 });
    expect(run).toMatchObject({ stdout: '7\n', stderr: '경', truncatedOutput: true, stdoutTruncated: false });
    expect(gradeOutput({ id: 'err', name: '경고', input: '', expectedOutput: '7' }, run).status).toBe('pass');
  });
}

for (const lang of ['python', 'c'] as const) {
  it(lang + ' 버블 정렬 예제에서 초기값, 첫 교환, 마지막 정렬 상태가 순서대로 남는다', async () => {
    const topic = ALL_LEARNING_TOPICS.find(t => t.id === 'algo-bubble-sort')!;
    const trace = await execute(lang, 'trace', lang === 'python' ? topic.pythonCode : topic.cCode);
    const arrays = trace.steps.map(s => {
      const arr = lang === 'python' ? s.globals.find(v => v.name === 'nums') : local(s, 'arr');
      return arr?.value.items?.map(item => Number(item.display));
    }).filter(Boolean);
    expect(arrays[0]).toEqual([38, 19, 45, 12, 27, 8, 33]);
    expect(arrays.slice(1, -1)).toContainEqual([19, 38, 45, 12, 27, 8, 33]);
    expect(arrays.at(-1)).toEqual([8, 12, 19, 27, 33, 38, 45]);
  });

  it(lang + ' 연결 리스트 예제의 참조를 따라 10, 20, 30, 40과 끝 지점을 확인한다', async () => {
    const topic = ALL_LEARNING_TOPICS.find(t => t.id === 'ds-linked-list')!;
    const trace = await execute(lang, 'trace', lang === 'python' ? topic.pythonCode : topic.cCode);
    const step = trace.steps.find(s => s.heap.filter(h => h.typeName === 'Node' && !h.freed).length === 4
      && s.heap.some(h => h.valueDisplay === '10' && h.nextAddress));
    expect(step).toBeDefined();
    const nodes = step!.heap.filter(h => h.typeName === 'Node');
    for (const [index, value] of ['10', '20', '30', '40'].entries()) {
      const node = nodes.find(h => h.valueDisplay === value)!;
      expect(node.nextAddress).toBe(index === 3 ? null : nodes.find(h => h.valueDisplay === String(+value + 10))!.address);
    }
    if (lang === 'c') expect(trace.steps.at(-1)?.heap.filter(h => h.freed)).toHaveLength(4);
  });
}

it('C17 실수 배열에 무한대나 NaN이 있어도 단계가 사라지거나 값이 네 자리로 반올림되지 않는다', async () => {
  const trace = await execute('c', 'trace', `#include <math.h>
int main(void) {
  double x = 1.23456789;
  double a[] = {x, INFINITY, -INFINITY, NAN};
  return 0;
}`);
  const step = trace.steps.find(s => s.line === 4)!;
  expect(step).toBeDefined();
  expect(Number(local(step, 'x').value.display)).toBe(1.23456789);
  expect(local(step, 'a').value.items?.map(v => v.display)).toEqual(['1.23456789', 'inf', '-inf', 'nan']);
});


describe('34단계 실제 엔진의 일반 실행과 추적 해설', () => {
  const examples: [Language, string, string][] = [
    ['python', 'print([7][1])', '원소'],
    ['python', 'if True\n    print(1)', '콜론'],
    ['python', 'print(missing)', '이름'],
    ['python', 'print(8 // 0)', '0으로'],
    ['python', 'print(int("hello"))', '숫자'],
    ['python', 'print(input())', '표준 입력'],
    ['python', 'print(2 + "x")', '자료형'],
    ['python', 'print({}["x"])', '키'],
    ['python', 'raise SystemExit(7)', '종료 코드 7'],
    ['c', 'int main(void){ return missing; }', '선언'],
    ['c', 'int main(void){ return 0 }', '세미콜론'],
    ['c', 'int main(void){ puts("hi"); return 0; }', '함수의 선언'],
    ['c', '#include "missing.h"\nint main(void){return 0;}', '헤더'],
    ['c', 'int f(void); int main(void){return f();}', '연결 단계'],
    ['c', 'int main(void){return 7;}', '종료 코드 7'],
    ['c', 'int main(void){__builtin_trap();return 0;}', 'WebAssembly'],
    ['c', 'int main(void){int spare=1;return 0;}', '사용하지 않은'],
  ];
  it.each(examples)('%s · %s',async (lang,code,title)=>{
    const {run,trace}=await both(lang,code);
    expect(trace.diagnostics).toEqual(run.diagnostics);
    const before=JSON.stringify(run);
    const guide=explainExecution(run);
    expect(guide?.title,run.compileOutput || run.stderr).toContain(title);
    expect(explainExecution({...trace,diagnostics:trace.diagnostics ?? [],exitCode:trace.exitCode ?? null})).toEqual(guide);
    expect(JSON.stringify(run)).toBe(before);
  });
});
