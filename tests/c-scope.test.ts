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

function render(sourceCode: string, traceResult: TraceResult, step: TraceStep) {
  return renderToStaticMarkup(React.createElement(TraceVisualizer, {
    language: 'c', isTracing: false, sourceCode, traceResult, currentStepIndex: step.index,
    isFullscreen: false, onChangeStep() {}, onRunTrace() {}, onToggleFullscreen() {},
  }));
}

function highlights(html: string) {
  return [...html.matchAll(/<td [^>]*data-changed="true"[^>]*>/g)].map(m => m[0].match(/aria-label="([^"]+)"/)![1]);
}

function line(trace: TraceResult, row: number) {
  const step = trace.steps.find(s => s.event === 'line' && s.line === row);
  expect(step, row + '행의 실행 기록').toBeDefined();
  return step!;
}

function local(step: TraceStep, name = 'x') {
  const matching = step.frames.at(-1)!.locals.filter(v => v.name === name);
  expect(matching, step.line + '행의 ' + name).toHaveLength(1);
  return matching[0];
}

const branch = `#include <stdio.h>
int main(void) {
  int grid[1][2] = {{1, 2}};
  if (0) {
    int grid = 20;
    printf("%d", grid);
  } else {
    grid[0][1] = 9;
    printf("%d", grid[0][1]);
  }
  return 0;
}`;

it.each(['} else {', '} /* } { */ else {', '}\n  else {', '} else\n  {'])(
  '분기 표기 %s와 무관하게 바깥 표의 주소와 변경한 칸을 유지한다', async separator => {
    const code = branch.replace('} else {', separator);
    const trace = await compare(code, '9');
    const outer = local(line(trace, 3), 'grid');
    const change = line(trace, separator.includes('\n') ? 9 : 8);
    expect(local(change, 'grid')).toMatchObject({ previousDisplay: '[[1, 2]]', changed: true,
      value: { type: 'int[1][2]', address: outer.value.address, display: '[[1, 9]]' } });
    expect(highlights(render(code, trace, change))).toEqual(['grid[0][1] 2 → 9']);
  });

it('바깥 정수를 이전 분기의 동명 표로 읽지 않는다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int x = 10;
  if (0) {
    int x[1][2] = {{1, 2}};
    printf("%d", x[0][1]);
  } else {
    x++;
    printf("%d", x);
  }
  return 0;
}`, '11');
  expect(local(line(trace, 8))).toMatchObject({previousDisplay: '10', value: {type: 'int', display: '11'}});
});

it.each([0, 1, 2])('연속 분기에서 종료한 블록의 이름을 참조하지 않는다 (선택 %i)', async n => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int n = ${n};
  if (n == 0) {
    int a = 0;
    printf("%d", a);
  } else if (n == 1) {
    int b = 1;
    printf("%d", b);
  } else {
    int c = 2;
    printf("%d", c);
  }
  return 0;
}`, String(n));
  const names = (row: number) => line(trace, row).frames.at(-1)!.locals.map(v => v.name);
  expect(names(6 + n * 3)).toEqual(['n', 'abc'[n]]);
  expect(names(14)).toEqual(['n']);
});

it('else의 즉시 반환도 종료한 분기의 지역 변수를 읽지 않는다', async () => {
  const trace = await compare(`int main(void) {
  int x = 0;
  if (x) {
    int y = 1;
    return y;
  } else return x;
}`, '');
  expect(line(trace, 6).frames.at(-1)!.locals.map(v => v.name)).toEqual(['x']);
});

it('바깥 변수 복귀 직후의 증가를 그 변수의 이전 값과 비교한다', async () => {
  const code = `#include <stdio.h>
int main(void) {
  int x = 10;
  {
    int x = 20;
    printf("%d ", x);
  }
  x++;
  printf("%d", x);
  return 0;
}`;
  const trace = await compare(code, '20 11');
  const outer = local(line(trace, 3));
  expect(local(line(trace, 5)).value.address).not.toBe(outer.value.address);
  expect(local(line(trace, 8))).toMatchObject({ changed: true, previousDisplay: '10',
    value: { address: outer.value.address, display: '11' } });
  expect(render(code, trace, line(trace, 8))).toContain('x: 10 → 11');
  expect(local(line(trace, 9)).changed).toBe(false);
});

it('세 겹의 동명 변수와 포인터로 변경한 바깥 값을 구분한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int x = 10;
  int *p = &x;
  {
    int x = 20;
    {
      int x = 30;
      *p += x;
    }
    x++;
  }
  printf("%d", x);
  return 0;
}`, '40');
  expect(new Set([3,6,8].map(r => local(line(trace,r)).value.address)).size).toBe(3);
  expect(local(line(trace,11))).toMatchObject({previousDisplay:'20', value:{display:'21'}});
  expect(local(line(trace,13))).toMatchObject({previousDisplay:'10', value:{display:'40'}});
});

it('변경 없이 복귀하면 안쪽 값과 비교하지 않는다', async () => {
  const trace = await compare(`int main(void) {
  int x = 1;
  {
    int x = 9;
    x++;
  }
  return x - 1;
}`, '');
  expect(local(line(trace,7))).toEqual(local(line(trace,2)));
});

it('전역, 함수 인자, 지역 변수와 재귀 호출의 이력을 분리한다', async () => {
  const trace = await compare(`#include <stdio.h>
int x = 7;
int f(int x) {
  if (x > 0) {
    int x = 30;
    x += f(0);
  }
  x++;
  return x;
}
int main(void) {
  printf("%d %d", f(1), x);
  return 0;
}`, '2 7');
  const changes = trace.steps.filter(s => s.event === 'line' && s.line === 8);
  expect(changes.map(s => local(s).previousDisplay)).toEqual(['0', '1']);
  expect(changes.map(s => s.globals.find(g => g.name === 'x')?.value.display)).toEqual(['7','7']);
});

it('반복 변수와 바깥 동명 변수의 변경을 구분한다', async () => {
  const trace = await compare(`int main(void) {
  int x = 8;
  for (int x = 0; x < 2; x++) {
    int y = x;
  }
  x++;
  return x - 9;
}`, '');
  expect(local(line(trace,6)).previousDisplay).toBe('8');
});

it('가려졌다 다시 보인 1차원 배열은 생성 대신 변경을 표시한다', async () => {
  const code = `int main(void) {
  int a[] = {1, 2};
  {
    int a[] = {2, 1};
    a[1]++;
  }
  a[0] = 9;
  return 0;
}`;
  const trace = await compare(code, '');
  expect(render(code, trace, line(trace,7))).toContain('배열 값 변경: a[0]=9');
  expect(local(line(trace,7), 'a').previousDisplay).toBe('[1, 2]');
});

it('가려진 표가 복귀할 때 바깥 칸의 이전 값과 비교한다', async () => {
  const code = `int main(void) {
  int grid[1][2] = {{1, 2}};
  {
    int grid[1][2] = {{8, 7}};
    grid[0][1]++;
  }
  grid[0][1] = 9;
  return 0;
}`;
  const trace = await compare(code, '');
  expect(highlights(render(code, trace, line(trace,5)))).toEqual(['grid[0][1] 7 → 8']);
  expect(highlights(render(code, trace, line(trace,7)))).toEqual(['grid[0][1] 2 → 9']);
  expect(local(line(trace,7),'grid').previousDisplay).toBe('[[1, 2]]');
});

it('동일 주소를 재사용하는 반복문의 새 선언은 이전 반복과 비교하지 않는다', async () => {
  const code = `int main(void) {
  for (int i=0; i<2; i++) {
    int x = i;
    int a[1][1] = {{i}};
    a[0][0] += 10;
  }
  return 0;
}`;
  const trace = await compare(code, '');
  const declarations = trace.steps.filter(s => s.line === 4);
  expect(declarations).toHaveLength(2);
  for (const s of declarations) {
    expect(local(s).changed).toBe(false);
    expect(local(s, 'a').changed).toBe(false);
    expect(render(code, trace, s)).toContain('2차원 배열 a 생성');
  }
});

it('한도에 도달해도 분기와 원본 줄 번호, 출력은 동일하다', async () => {
  const code = branch.replace('printf("%d", grid[0][1]);', 'printf("%d %d", __LINE__, grid[0][1]);');
  const trace = await compare(code, '9 9', 2);
  expect(trace.truncated).toBe(true);
  expect(trace.steps).toHaveLength(2);
});

it('전역 표를 가린 지역 정수가 사라진 뒤 첫 변경을 전역 표와 비교한다', async () => {
  const code = `int grid[1][2] = {{4, 5}};
int main(void) {
  {
    int grid = 7;
    grid++;
  }
  grid[0][1]++;
  return grid[0][1] - 6;
}`;
  const trace = await compare(code, '');
  expect(line(trace, 5).globals[0].value.display).toBe('[[4, 5]]');
  expect(local(line(trace, 5), 'grid').value.display).toBe('8');
  expect(highlights(render(code, trace, line(trace, 7)))).toEqual(['grid[0][1] 5 → 6']);
});

it('정적 배열은 반복 중 같은 선언을 지날 때도 기존 값을 유지한다', async () => {
  const code = `int main(void) {
  for (int i = 0; i < 2; i++) {
    static int grid[1][1] = {{1}};
    grid[0][0]++;
  }
  return 0;
}`;
  const trace = await compare(code, '');
  const entries = trace.steps.filter(s => s.line === 3).map(s => local(s, 'grid'));
  expect(entries.map(v => v.value.display)).toEqual(['[[1]]', '[[2]]']);
  expect(entries[1].firstSeenStep).toBe(entries[0].firstSeenStep);
  const changes = trace.steps.filter(s => s.line === 4);
  expect(highlights(render(code, trace, changes[1]))).toEqual(['grid[0][0] 2 → 3']);
});

it('문자 배열의 복귀 직후 변경과 새 선언을 구분한다', async () => {
  const code = `int main(void) {
  char word[] = "ab";
  {
    char word[] = "cd";
    word[0] = 'e';
  }
  word[1] = 'f';
  return 0;
}`;
  const trace = await compare(code, '');
  const step = line(trace, 7);
  expect(local(step, 'word')).toMatchObject({previousDisplay: '"ab"', value: {display: '"af"'}});
  expect(render(code, trace, step)).not.toContain('문자 배열 word 생성');
});

it('사용 설명서의 두 표를 단계별로 구분하고 마지막에 10을 출력한다', async () => {
  const code = `#include <stdio.h>
int main(void) {
  int grid[1][2] = {{1, 2}};
  if (0) {
    int grid = 20;
    printf("%d", grid);
  } else {
    grid[0][1] = 9;
  }
  {
    int grid[1][2] = {{7, 8}};
    grid[0][1]++;
  }
  grid[0][1]++;
  printf("%d", grid[0][1]);
  return 0;
}`;
  const trace = await compare(code, '10');
  const addr = (row: number) => local(line(trace, row), 'grid').value.address;
  expect(addr(3)).toBe(addr(14));
  expect(addr(11)).not.toBe(addr(14));
  for (const [row, diff] of [[8, '2 → 9'], [12, '8 → 9'], [14, '9 → 10']] as const) {
    expect(highlights(render(code, trace, line(trace, row)))).toEqual(['grid[0][1] ' + diff]);
  }
  expect(highlights(render(code, trace, line(trace, 15)))).toEqual([]);
});
