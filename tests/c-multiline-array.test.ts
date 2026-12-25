import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import path from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { ExecutionResult } from '../src/types/ide';
import type { TraceResult, TraceStep } from '../src/types/trace';

// 메시지 통로만 대체한다. 앱의 C17 워커가 원본과 계측본을 각각 Clang/WASI로 실행한다.
type Reply = { type: string; id: string; result?: ExecutionResult | TraceResult; error?: string };
let reply: Reply | undefined;
let serial = 0;
beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { c: { directory: '@yowasp/clang/gen/' } } });
  vi.stubGlobal('self', { postMessage(message: Reply) {
    if (message.type.endsWith('-result') || message.type === 'error') reply = message;
  } });
  await import('../src/workers/c.worker');
});
afterAll(() => vi.unstubAllGlobals());

async function execute(type: 'run' | 'trace', code: string, maxSteps = 400) {
  const id = String(++serial);
  await self.onmessage!(new MessageEvent('message', { data: {
    type, id, baseUrl: path.resolve('node_modules'), filename: 'main.c',
    files: { 'main.c': code }, code, maxSteps,
  } }));
  expect(reply?.id).toBe(id);
  expect(reply?.type, reply?.error).toBe(type + '-result');
  return reply!.result!;
}

async function compare(code: string, stdout: string, maxSteps?: number) {
  const run = await execute('run', code);
  const trace = await execute('trace', code, maxSteps) as TraceResult;
  for (const result of [run, trace]) {
    expect(result.ok, result.stderr).toBe(true);
    expect(result).toMatchObject({ stdout, stderr: '', exitCode: 0, truncatedOutput: false });
  }
  expect(trace.stdout).toBe(run.stdout);
  return trace;
}

function variable(step: TraceStep, name = 'a') {
  return step.frames.at(-1)?.locals.find(v => v.name === name);
}

function atLine(trace: TraceResult, line: number, name = 'a') {
  const step = trace.steps.find(s => s.line === line && s.event === 'line');
  expect(step, line + '행 기록 누락').toBeDefined();
  const v = variable(step!, name);
  expect(v, line + '행 ' + name + ' 누락').toBeDefined();
  return v!;
}

it('선언이 끝난 줄에 초기값을 기록하고 첫 대입 전후를 구분한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int a[] = {
    3, 1, 2
  };
  a[0] = 9;
  printf("%d %d %d", a[0], a[1], a[2]);
  return 0;
}`, '9 1 2');
  expect(trace.steps.some(s => s.line < 5 && variable(s))).toBe(false);
  const first = atLine(trace, 5);
  const next = atLine(trace, 6);
  expect(first.value.items?.map(v => v.raw)).toEqual([3, 1, 2]);
  expect(first.changed).toBe(false);
  expect(next).toMatchObject({ changed: true, previousDisplay: '[3, 1, 2]',
    value: { display: '[9, 1, 2]', address: first.value.address } });
  expect(first.value.address).toMatch(/^0x[0-9a-f]+$/);
  expect(trace.steps.at(-1)?.stdout).toBe('9 1 2');
});

it('CRLF, 빈 줄, 주석 속 괄호·세미콜론을 무시하고 원본 줄 번호를 유지한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int
  a[4] =
  {
    3, // }; 가짜 끝
    /* ;
       { */
    [2] = __LINE__,
  }
  ; // 여기서 선언 완료
  a[1] = __LINE__;
  printf("%d %d %d", a[2], a[1], __LINE__);
  return 0;
}`.replaceAll('\n', '\r\n'), '9 12 13');
  expect(atLine(trace, 11).value.display).toBe('[3, 0, 9, 0]');
  expect(atLine(trace, 12).value.display).toBe('[3, 12, 9, 0]');
});

it('전역 배열은 함수 진입 후 처음 보이고 변경 전후의 전역 기록을 유지한다', async () => {
  const trace = await compare(`#include <stdio.h>
static int a[] = {
  12, 4,
};
int main(void) {
  a[1] += 3;
  printf("%d", a[1]);
  return 0;
}`, '7');
  expect(trace.steps.every(s => s.line >= 5)).toBe(true);
  const snapshots = trace.steps.filter(s => s.event === 'line').map(s => s.globals.find(v => v.name === 'a'));
  expect(snapshots[0]?.value.display).toBe('[12, 4]');
  expect(snapshots[1]).toMatchObject({ changed: true, previousDisplay: '[12, 4]', value: { display: '[12, 7]' } });
});

it('한 선언에 있는 double 배열과 다른 변수를 모두 추적한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  double a[] = {
    0.5, 1.25
  }, b[2] = {
    1.5, 4
  }, k = 2;
  a[0] += b[0] * k;
  printf("%.1f", a[0]);
  return 0;
}`, '3.5');
  expect(atLine(trace, 7).value.display).toBe('[0.5, 1.25]');
  expect(atLine(trace, 7, 'b').value.display).toBe('[1.5, 4]');
  expect(atLine(trace, 7, 'k').value.display).toBe('2');
  expect(atLine(trace, 8).value.display).toBe('[3.5, 1.25]');
});

it('char 배열의 문자열 리터럴 안에 있는 구분자와 한글을 보존한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  char a[] =
    "A;{"
    "}한글";
  a[0] = 'Z';
  puts(a);
  return 0;
}`, 'Z;{}한글\n');
  expect(atLine(trace, 5).value.raw).toBe('A;{}한글');
  expect(atLine(trace, 6).value.raw).toBe('Z;{}한글');
});

it('초기화 식의 함수 호출을 중복 실행하지 않고 첫 변경이 같은 줄에 있어도 구분한다', async () => {
  const trace = await compare(`#include <stdio.h>
int count = 0;
int add(int x, int y) { count++; return x + y; }
int main(void) {
  int a[] = {
    add(2, 5), 3
  }; a[0] += 1;
  printf("%d %d", count, a[0]);
  return 0;
}`, '1 8');
  expect(trace.steps.filter(s => s.event === 'call' && s.functionName === 'add')).toHaveLength(1);
  expect(trace.steps.filter(s => s.line === 7).map(s => variable(s)?.value.display))
    .toEqual(['[7, 3]', '[8, 3]']);
});

it('블록을 벗어나면 내부 배열을 제외하고 가려졌던 외부 배열을 다시 표시한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int a[] = {8, 9};
  {
    int a[] = {
      1, 2
    };
    a[1] = 3;
    printf("%d ", a[1]);
  }
  printf("%d", a[1]);
  return 0;
}`, '3 9');
  const outer = atLine(trace, 3);
  const inner = atLine(trace, 7);
  expect(inner.value.address).not.toBe(outer.value.address);
  expect(atLine(trace, 8).previousDisplay).toBe('[1, 2]');
  expect(atLine(trace, 11).value).toEqual(outer.value);
});

it('반복문마다 선언을 다시 실행하고 블록을 벗어나면 배열을 제거한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  for (int i=0; i<2; i++) {
    int a[2] = {
      i, 8
    };
    a[0] += 1;
    printf("%d", a[0]);
  }
  return 0;
}`, '12');
  expect(trace.steps.filter(s => s.line === 6).map(s => variable(s)?.value.display))
    .toEqual(['[0, 8]', '[1, 8]']);
  expect(trace.steps.filter(s => s.line === 7).map(s => variable(s)?.previousDisplay))
    .toEqual(['[0, 8]', '[1, 8]']);
  expect(variable(trace.steps.at(-1)!)).toBeUndefined();
});

function renderLine(sourceCode: string, traceResult: TraceResult, line: number) {
  const currentStepIndex = traceResult.steps.findIndex(s => s.line === line && s.event === 'line');
  expect(currentStepIndex).toBeGreaterThanOrEqual(0);
  return renderToStaticMarkup(React.createElement(TraceVisualizer, {
    language: 'c', isTracing: false, sourceCode, traceResult, currentStepIndex, isFullscreen: false,
    onChangeStep() {}, onRunTrace() {}, onToggleFullscreen() {},
  }));
}

it('핵심 변화만 보기에서 두 번째 배열의 생성과 첫 변경을 해당 배열에 표시한다', async () => {
  const source = `#include <stdio.h>
int main(void) {
  int base[] = {7, 8};
  int a[] = {
    3, 1, 2
  };
  a[0] = 9;
  printf("%d", a[0] + base[0]);
  return 0;
}`;
  const trace = await compare(source, '16');
  expect(renderLine(source, trace, 6)).toContain('배열 a 생성: [3, 1, 2]');
  expect(renderLine(source, trace, 7)).toContain('배열 값 변경: a[0]=9');
});

it('같은 이름의 다른 주소에 있는 배열을 원소 교환으로 표시하지 않는다', async () => {
  const source = `int main(void) {
  int a[] = {1, 2};
  {
    int a[] = {
      2, 1
    };
    a[1] = 9;
  }
  return 0;
}`;
  const trace = await compare(source, '');
  const html = renderLine(source, trace, 6);
  expect(html).not.toContain('교환됨');
  expect(html).toContain('배열 a 생성: [2, 1]');
});

it('선언이 끝난 줄 뒤의 주석과 문자열 내부의 줄 연결을 보존한다', async () => {
  const source = `#include <stdio.h>
int main(void) {
  char a[] = "A\\
BC"; /* ; }
        다음 줄까지 주석 */
  a[1] = 'Z';
  printf("%s %d", a, __LINE__);
  return 0;
}`;
  const trace = await compare(source, 'AZC 7');
  expect(atLine(trace, 4).value.raw).toBe('ABC');
  expect(atLine(trace, 6).value.raw).toBe('AZC');
});

it('여러 줄 초기화에서 오류가 나면 계측 전 파일명·줄·열을 유지한다', async () => {
  const source = `int main(void) {
  int a[] = {
    1,
    missing
  };
  return a[0];
}`;
  const run = await execute('run', source);
  const trace = await execute('trace', source);
  expect(run.diagnostics?.[0]).toMatchObject({ file: 'main.c', line: 4, column: 5 });
  expect(trace).toMatchObject({ ok: false, terminatedReason: 'compile_error', diagnostics: run.diagnostics, steps: [] });
});

it('기록 한도에 도달해도 초기 스냅샷과 완전한 최종 출력을 보존한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int a[40] = {
    1, 2, [39] = 10
  };
  a[1] += a[39];
  printf("%d", a[1]);
  return 0;
}`, '12', 2);
  expect(trace.truncated).toBe(true);
  expect(trace.steps).toHaveLength(2);
  const value = atLine(trace, 5).value;
  expect(value.type).toBe('int[40]');
  expect(value.items).toHaveLength(32);
  expect(value.items?.[1].raw).toBe(2);
});

it('문자 배열의 초기값도 핵심 변화만 보기에서 첫 대입에 앞서 표시한다', async () => {
  const source = `#include <stdio.h>
int main(void) {
  char word[] =
    "abc";
  word[0] = 'Z';
  puts(word);
  return 0;
}`;
  const trace = await compare(source, 'Zbc\n');
  expect(renderLine(source, trace, 4)).toContain('L4');
  expect(renderLine(source, trace, 5)).toContain('L5');
});

it('두 번째 배열을 비교하는 조건에서 해당 배열의 실제 값만 사용한다', async () => {
  const source = `int main(void) {
  int base[] = {1, 2};
  int a[] = {
    9, 5
  };
  if (a[0] > a[1]) {
    a[1] = 4;
  }
  return 0;
}`;
  const trace = await compare(source, '');
  const html = renderLine(source, trace, 6);
  expect(html).toContain('a[0](9) vs a[1](5)');
  expect(html).not.toContain('base[0](1)');
});

it('호출 중 보이지 않던 배열을 함수가 수정한 뒤 호출자의 이전 값과 대조한다', async () => {
  const source = `void change(int *p) {
  *p = 3;
}
int main(void) {
  int a[2] = {
    1, 2
  };
  change(a);
  return 0;
}`;
  const trace = await compare(source, '');
  expect(atLine(trace, 8).previousDisplay).toBe('[1, 2]');
  expect(renderLine(source, trace, 8)).toContain('배열 값 변경: a[0]=3');
});

it('다차원 초기화 뒤의 별도 1차원 선언과 다음 함수의 범위를 구분한다', async () => {
  const source = `#include <stdio.h>
int f(void) {
  int matrix[2][2] = {
    {1, 2},
    {3, 4}
  };
  int a[] = {
    matrix[0][1], matrix[1][1]
  };
  return a[0] + a[1];
}
int main(void) {
  printf("%d", f());
  return 0;
}`;
  const trace = await compare(source, '6');
  expect(atLine(trace, 9).value.display).toBe('[2, 4]');
  expect(trace.steps.some(s => s.functionName === 'main' && variable(s))).toBe(false);
});

it('수식으로 정해지는 크기와 const 배열의 원소를 정확히 읽는다', async () => {
  const source = `#include <stdio.h>
#define SIZE 3
int main(void) {
  static const int a[
    SIZE + 1
  ] = {
    -3, [SIZE] = 11
  };
  printf("%d", a[0] + a[3]);
  return 0;
}`;
  const trace = await compare(source, '8');
  expect(atLine(trace, 8).value.items?.map(v => v.raw)).toEqual([-3, 0, 0, 11]);
});
