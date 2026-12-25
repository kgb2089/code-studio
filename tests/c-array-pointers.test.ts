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

// 포인터만 이동해도 핵심 단계로 남아야 한다. 같은 실행의 칸 주소와 대상 주소를 비교한다.
const example = `#include <stdio.h>
int main(void) {
  int a[] = {10, 20, 30, 40};
  int *p = a;
  p += 2;
  *p = 35;
  p = NULL;
  printf("%d", a[2]);
  return 0;
}`;

function targets(html: string) {
  return [...html.matchAll(/data-pointer-target="([^"]+)"/g)].map(m => m[1]);
}

function screen(code: string, trace: TraceResult, row: number) {
  return render(code, trace, line(trace, row));
}

it.each([['int', 4], ['double', 8]] as const)('%s 배열의 첫 칸과 중간 칸 주소를 실제 포인터와 비교한다', async (type, bytes) => {
  const code = example.replace('int a[]', type + ' a[]').replace('int *p', type + ' *p').replace('", a[2]', '", (int)a[2]');
  const trace = await compare(code, '35');
  const a = local(line(trace, 4), 'a').value;
  const p = (row: number) => local(line(trace, row), 'p').value;
  expect(a.items![0].address).toBe(p(4).targetAddress);
  expect(a.items![2].address).toBe(p(5).targetAddress);
  expect(Number(p(5).targetAddress) - Number(p(4).targetAddress)).toBe(2 * bytes);
  expect(p(4).address).toBe(p(5).address);
  expect(p(5).targetAddress).not.toBe(p(5).address);
  expect(a.items!.map(it => Number(it.address))).toEqual([0,1,2,3].map(i => Number(a.address) + i * bytes));
});

it('핵심 변화에서 첫 연결과 이동, 간접 쓰기, NULL 전환을 모두 구별한다', async () => {
  const trace = await compare(example, '35');
  for (const [row, target] of [[4,'a[0]'], [5,'a[2]'], [6,'a[2]']] as const) {
    const html = screen(example, trace, row);
    expect(targets(html)).toEqual([target]);
    expect(html).toContain('p → ' + target);
    expect(html).toContain(local(line(trace, row), 'p').value.targetAddress);
  }
  expect(screen(example, trace, 5)).not.toContain('배열 값 변경');
  expect(screen(example, trace, 6)).toContain('배열 값 변경: a[2]=35');
  expect(screen(example, trace, 7)).toContain('p → NULL');
  expect(targets(screen(example, trace, 7))).toEqual([]);
});

it('여러 배열에서 두 포인터의 합류와 분리를 정확한 칸에만 표시한다', async () => {
  const code = `int main(void) {
  int a[] = {1, 2}, b[] = {1, 2};
  int *p = a, *q = b;
  q = p;
  p = &b[1];
  return 0;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 3))).toEqual(['a[0]', 'b[0]']);
  const shared = screen(code, trace, 4);
  expect(targets(shared)).toEqual(['a[0]']);
  expect(shared).toContain('p → a[0]');
  expect(shared).toContain('q → a[0]');
  expect(targets(screen(code, trace, 5))).toEqual(['a[0]', 'b[1]']);
});

it.each(['int','float','double','char'])('%s 표의 대상 이동과 변경 강조가 함께 보인다', async type => {
  const code = `int main(void) {
  ${type} grid[2][3] = {{1,2,3},{4,5,6}};
  ${type} *p = &grid[0][0];
  p = &grid[1][1];
  *p = 7;
  return grid[1][1] - 7;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 3))).toEqual(['grid[0][0]']);
  const next = screen(code, trace, 4);
  expect(targets(next)).toEqual(['grid[1][1]']);
  expect(highlights(next)).toEqual([]);
  const final = screen(code, trace, 5);
  expect(highlights(final)).toEqual(['grid[1][1] 5 → 7']);
  expect(targets(final)).toEqual(['grid[1][1]']);
  expect(final).toContain('p → grid[1][1]');
});

it('표의 실제 열 수로 행 간격을 계산하고 잘린 열은 연결하지 않는다', async () => {
  const code = `int main(void) {
  int grid[2][19] = {0};
  int *p = &grid[1][0];
  p = &grid[0][17];
  return 0;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 3))).toEqual(['grid[1][0]']);
  const html = screen(code, trace, 4);
  expect(targets(html)).toEqual([]);
  expect(html).toContain(local(line(trace, 4), 'p').value.targetAddress);
});

it('앞 32칸 밖과 끝 다음 주소를 마지막 칸에 붙이지 않는다', async () => {
  const code = `int main(void) {
  int a[35] = {0};
  int *p = &a[31];
  p++;
  p = a + 35;
  return 0;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 3))).toEqual(['a[31]']);
  for (const row of [4,5]) {
    const html = screen(code, trace, row);
    expect(targets(html)).toEqual([]);
    expect(html).toContain(local(line(trace, row), 'p').value.targetAddress);
  }
});

it('주소가 같은 행 포인터나 다른 자료형은 원소 포인터로 표시하지 않는다', async () => {
  const code = `int grid[2][2];
int read(int rows[][2]) {
  char *bytes = (char *)grid;
  return rows[0][0];
}
int main(void) {
  return read(grid);
}`;
  const trace = await compare(code, '');
  const step = line(trace, 3);
  const address = local(step, 'grid').value.address;
  for (const name of ['rows','bytes']) expect(local(step, name).value.targetAddress).toBe(address);
  expect(targets(render(code, trace, step))).toEqual([]);
});

it('동명 배열에 가려져도 바깥 배열의 주소를 안쪽 칸에 붙이지 않는다', async () => {
  const code = `int main(void) {
  int a[] = {1, 2};
  int *p = &a[1];
  {
    int a[] = {1, 2};
    *p = 8;
  }
  a[1]++;
  return *p - 9;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 5))).toEqual([]);
  expect(targets(screen(code, trace, 8))).toEqual(['a[1]']);
});

it('인덱스 후보인 정수 p와 포인터를 구분한다', async () => {
  const code = `int main(void) {
  int a[] = {1, 2};
  int p = 1;
  a[0]++;
  return 0;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 4))).toEqual([]);
  expect(screen(code, trace, 4)).not.toContain('p → a[1]');
});

it('큐의 앞부분을 잘라 보여줄 때도 원본 인덱스를 유지한다', async () => {
  const code = `int main(void) {
  int front = 2, rear = 5;
  int queue[8] = {0,0,3,4,5};
  int *p = &queue[3];
  p = &queue[0];
  return 0;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 4))).toEqual(['queue[3]']);
  expect(targets(screen(code, trace, 5))).toEqual([]);
});

it('스택의 활성 원소만 연결한다', async () => {
  const code = `int main(void) {
  int top = 1;
  int stack[8] = {1, 2};
  int *p = &stack[1];
  p++;
  return 0;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 4))).toEqual(['stack[1]']);
  expect(targets(screen(code, trace, 5))).toEqual([]);
});

it('단계 제한이 있어도 포인터의 증감식을 한 번만 실행한다', async () => {
  const code = `#include <stdio.h>
int main(void) {
  int a[] = {3, 4};
  int *p = a;
  (*p++)++;
  printf("%d %d", a[0], *p);
  return 0;
}`;
  const trace = await compare(code, '4 4', 3);
  expect(trace.truncated).toBe(true);
  expect(trace.steps).toHaveLength(3);
});

it('별표가 자료형에 붙은 선언도 같은 주소를 표시한다', async () => {
  const code = example.replace('int *p', 'int* p');
  const trace = await compare(code, '35');
  expect(targets(screen(code, trace, 5))).toEqual(['a[2]']);
});

it('한 줄 함수의 표 뒤에서 초기화한 포인터와 변경 위치가 일치한다', async () => {
  const code = 'int main(void) { int a[1][2]={{3,4}}; int *p=&a[0][0]; p++; *p=8; return a[0][1]-8; }';
  const trace = await compare(code, '');
  const steps = trace.steps.filter(s => s.event === 'line');
  expect(targets(render(code, trace, steps[1]))).toEqual(['a[0][0]']);
  expect(targets(render(code, trace, steps[2]))).toEqual(['a[0][1]']);
  expect(highlights(render(code, trace, steps[3]))).toEqual(['a[0][1] 4 → 8']);
});

it('함수 호출 중 보이지 않는 호출자의 지역 배열에 임의로 연결하지 않는다', async () => {
  const code = `void set(int *p) {
  *p = 6;
}
int main(void) {
  int a[] = {1, 2};
  int *p = a + 1;
  set(p);
  return *p - 6;
}`;
  const trace = await compare(code, '');
  expect(targets(screen(code, trace, 1))).toEqual([]);
  expect(targets(screen(code, trace, 7))).toEqual(['a[1]']);
  expect(screen(code, trace, 7)).toContain('배열 값 변경: a[1]=6');
});

it('한 줄 함수에서 초기화하지 않은 포인터를 새로 읽지 않는다', async () => {
  const code = 'int main(void) { int a[1][2]={{3,4}}; int *p; a[0][1]++; return 0; }';
  const trace = await compare(code, '');
  for (const step of trace.steps) {
    expect(step.frames.at(-1)?.locals.some(v => v.name === 'p')).toBe(false);
  }
});

it('이전 배열 로그에 원소 크기가 없으면 주소를 추측하지 않는다', async () => {
  const { parseCTraceJsonl } = await import('../src/engines/cInstrumenter');
  const result = parseCTraceJsonl(JSON.stringify({fn:'main', line:1, event:'line', vars:[
    {name:'a', kind:'array', address:'0x100', type:'int[2]', items:[10,20]},
  ]}), '');
  const a = local(result.steps[0], 'a').value;
  expect(a.display).toBe('[10, 20]');
  expect(a.items![1].address).toBeUndefined();
});
