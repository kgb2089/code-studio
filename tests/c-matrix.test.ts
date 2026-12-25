import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { getLearningTopicById } from '../src/learning';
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

const example = `#include <stdio.h>
int main(void) {
  int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};
  grid[1][2] = 9;
  printf("%d %d", grid[0][2], grid[1][2]);
  return 0;
}`;

function local(step: TraceStep, name = 'grid') {
  return step.frames.at(-1)!.locals.find(v => v.name === name)!;
}

function at(trace: TraceResult, line: number, name = 'grid') {
  const step = trace.steps.find(s => s.event === 'line' && s.line === line);
  expect(step, line + '행 누락').toBeDefined();
  const v = local(step!, name);
  expect(v, line + '행 ' + name + ' 누락').toBeDefined();
  return v;
}

it('일반·추적 출력이 같고 초기값과 첫 변경을 각각 기록한다', async () => {
  const trace = await compare(example, '3 9');
  const first = at(trace, 3);
  expect(first.changed).toBe(false);
  expect(first.value).toMatchObject({ type: 'int[2][3]', display: '[[1, 2, 3], [4, 5, 6]]' });
  expect(at(trace, 4)).toMatchObject({ changed: true, previousDisplay: first.value.display,
    value: { display: '[[1, 2, 3], [4, 5, 9]]', address: first.value.address } });
  expect(at(trace, 5).changed).toBe(false);
});

function render(sourceCode: string, traceResult: TraceResult, step: TraceStep) {
  return renderToStaticMarkup(React.createElement(TraceVisualizer, {
    language: 'c', isTracing: false, sourceCode, traceResult, currentStepIndex: step.index,
    isFullscreen: false, onChangeStep() {}, onRunTrace() {}, onToggleFullscreen() {},
  }));
}

function highlights(html: string) {
  return [...html.matchAll(/<td [^>]*data-changed="true"[^>]*>/g)].map(m => m[0].match(/aria-label="([^"]+)"/)![1]);
}

it('핵심 변화에서 초기 표와 바뀐 한 칸을 구별하고 같은 값에는 강조를 남기지 않는다', async () => {
  const trace = await compare(example, '3 9');
  const html = (line: number) => render(example, trace, trace.steps.find(s => s.line === line)!);
  expect(html(3)).toContain('2차원 배열 grid 생성');
  expect(html(3)).toContain('2×3');
  expect(highlights(html(3))).toEqual([]);
  expect(html(4)).toContain('grid[1][2] 6 → 9');
  expect(highlights(html(4))).toEqual(['grid[1][2] 6 → 9']);
  expect(highlights(html(5))).toEqual([]);
});

it('여러 줄 선언의 행 수를 추론하고 지정 초기화와 생략한 값, 원본 줄 번호를 보존한다', async () => {
  const trace = await compare(`#include <stdio.h>
#define N 2
int main(void) {
  int grid[] [N+1] = {
    {1}, /* }; */
    [1][2] = __LINE__
  };
  grid[1][0] = __LINE__;
  printf("%d %d", grid[1][2], grid[1][0]);
  return 0;
}`, '6 8');
  expect(trace.steps.some(s => s.line < 7 && local(s))).toBe(false);
  expect(at(trace, 7).value.items?.map(row => row.items?.map(x => x.raw))).toEqual([[1,0,0],[0,0,6]]);
  expect(at(trace, 8).value.display).toBe('[[1, 0, 0], [8, 0, 6]]');
});

it('실제 C 포인터와 각 원소의 주소 및 간접 대입 결과가 일치한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};
  int *p = &grid[1][2];
  *p += 10;
  printf("%d %d", *p, grid[1][2]);
  return 0;
}`, '16 16');
  const before = at(trace, 4).value;
  const after = at(trace, 5).value;
  expect(before.matrix).toEqual({rows: 2, columns: 3, elementBytes: 4});
  expect(before.items![0].address).toBe(before.address);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const cell = after.items![r].items![c];
    expect(Number(cell.address)).toBe(Number(before.address) + 4 * (r * 3 + c));
    expect(cell.raw).toBe(r === 1 && c === 2 ? 16 : 1 + r * 3 + c);
  }
  expect(after.items![1].items![2].address).toBe(at(trace, 5, 'p').value.targetAddress);
  expect(before.items![1].items![2].raw).toBe(6);
});

it('중첩 for에서 여섯 번의 대입마다 전체 배열과 강조 좌표를 대조한다', async () => {
  const code = `#include <stdio.h>
int main(void) {
  int grid[2][3] = {0};
  for (int r=0; r<2; ++r) {
    for (int c=0; c<3; ++c) {
      grid[r][c] += 10*r+c+1;
      printf("%d ", grid[r][c]);
    }
  }
  return 0;
}`;
  const trace = await compare(code, '1 2 3 11 12 13 ');
  const writes = trace.steps.filter(s => s.line === 6);
  expect(writes).toHaveLength(6);
  const expected = [[0,0,0],[0,0,0]];
  writes.forEach((s, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    expected[r][c] = 10*r+c+1;
    expect(local(s).value.items!.map(row => row.items!.map(x => x.raw))).toEqual(expected);
    expect(highlights(render(code, trace, s))).toEqual([`grid[${r}][${c}] 0 → ${expected[r][c]}`]);
  });
});

it('같은 줄의 중첩 반복문에서도 원소를 바꾼 직후마다 기록한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int grid[2][2] = {0};
  for (int i=0;i<2;i++) for (int j=0;j<2;j++) grid[i][j]++;
  printf("%d", grid[1][1]);
  return 0;
}`, '1');
  expect(trace.steps.filter(s => s.line === 4).map(s => local(s).value.display)).toEqual([
    '[[1, 0], [0, 0]]', '[[1, 1], [0, 0]]', '[[1, 1], [1, 0]]', '[[1, 1], [1, 1]]',
  ]);
});

it('전역 배열은 0으로 시작하고 함수에서 바뀐 뒤 호출자에게 같은 값을 전달한다', async () => {
  const code = `#include <stdio.h>
int grid[2][2];
void set(void) {
  grid[1][0] = 7;
}
int main(void) {
  set();
  printf("%d", grid[1][0]);
  return 0;
}`;
  const trace = await compare(code, '7');
  const change = trace.steps.find(s => s.line === 4)!;
  expect(change.globals[0]).toMatchObject({previousDisplay: '[[0, 0], [0, 0]]', changed: true});
  expect(change.globals[0].value).toEqual(local(change).value);
  expect(highlights(render(code, trace, change))).toEqual(['grid[1][0] 0 → 7']);
  expect(at(trace, 7).value).toEqual(change.globals[0].value);
  expect(at(trace, 7).changed).toBe(false);
});

it('함수 호출로 바뀐 두 칸을 복귀 후 모두 강조한다', async () => {
  const code = `#include <stdio.h>
void edit(int a[][2]) {
  a[0][1]++;
  a[1][0]--;
}
int main(void) {
  int grid[2][2] = {{1,2},{3,4}};
  edit(grid);
  printf("%d %d", grid[0][1], grid[1][0]);
  return 0;
}`;
  const trace = await compare(code, '3 2');
  expect(at(trace, 8).previousDisplay).toBe('[[1, 2], [3, 4]]');
  expect(highlights(render(code, trace, trace.steps.find(s => s.line === 8)!)))
    .toEqual(['grid[0][1] 2 → 3', 'grid[1][0] 3 → 2']);
});

it('초기화 식을 한 번만 평가하고 같은 줄의 대입 전후를 구분한다', async () => {
  const trace = await compare(`#include <stdio.h>
int count = 0;
int next(void) { return ++count; }
int main(void) {
  int grid[1][2] = {{next(), 2}}; grid[0][1] += 1;
  printf("%d %d", count, grid[0][1]);
  return 0;
}`, '1 3');
  expect(trace.steps.filter(s => s.line === 5).map(s => local(s).value.display))
    .toEqual(['[[1, 2]]', '[[1, 3]]']);
});

it('동명 지역 배열의 주소를 구별하고 안쪽 초기값을 변경으로 오인하지 않는다', async () => {
  const code = `int main(void) {
  int grid[1][2] = {{1,2}};
  {
    int grid[1][2] = {{2,1}};
    grid[0][1]++;
  }
  return grid[0][0] - 1;
}`;
  const trace = await compare(code, '');
  expect(at(trace, 2).value.address).not.toBe(at(trace, 4).value.address);
  expect(highlights(render(code, trace, trace.steps.find(s => s.line === 4)!))).toEqual([]);
  expect(at(trace, 7).value).toEqual(at(trace, 2).value);
});

it('서로 다른 두 표와 1차원 배열에서 실제로 바뀐 칸만 강조한다', async () => {
  const code = `int main(void) {
  int base[] = {8,9};
  int grid[1][2] = {{1,2}}, other[2][1] = {{3},{4}};
  other[1][0] = base[0];
  grid[0][1] = 2;
  return 0;
}`;
  const trace = await compare(code, '');
  expect(at(trace, 4).changed).toBe(false);
  expect(highlights(render(code, trace, trace.steps.find(s => s.line === 4)!))).toEqual(['other[1][0] 4 → 8']);
  expect(at(trace, 5).changed).toBe(false);
});

it('double과 float의 원소 크기, 음수와 무한대를 유지한다', async () => {
  const trace = await compare(`#include <stdio.h>
#include <math.h>
int main(void) {
  double grid[2][2] = {{0.25, INFINITY}, {-0.0, 2}};
  float f[1][2] = {{1.5f,-1}};
  grid[1][1] += f[0][0];
  printf("%.1f", grid[1][1]);
  return 0;
}`, '3.5');
  expect(at(trace, 4).value.matrix?.elementBytes).toBe(8);
  expect(at(trace, 5, 'f').value.matrix?.elementBytes).toBe(4);
  expect(at(trace, 6).value.display).toBe('[[0.25, inf], [-0, 3.5]]');
});

it('char 표의 널 문자와 뒤쪽 원소, unsigned int의 범위를 유지한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  char grid[][3] = {"A","BC"};
  unsigned int n[1][1] = {{4294967295U}};
  grid[0][2] = 'Z';
  printf("%c %u", grid[0][2], n[0][0]);
  return 0;
}`, 'Z 4294967295');
  expect(at(trace, 5).value.display).toBe('[[65, 0, 90], [66, 67, 0]]');
  expect(at(trace, 5, 'n').value).toMatchObject({type:'unsigned int[1][1]', display:'[[4294967295]]'});
});

it('큰 표에서 표시 한도와 실제 행 간격을 구분하고 범위 밖 연산도 실행한다', async () => {
  const code = `#include <stdio.h>
int main(void) {
  int grid[17][19] = {[16][18]=9, [1][0]=3};
  int *p = &grid[1][0];
  grid[16][18] += *p;
  printf("%d", grid[16][18]);
  return 0;
}`;
  const trace = await compare(code, '12');
  const v = at(trace, 4).value;
  expect(v.items).toHaveLength(16);
  expect(v.items!.every(r => r.items?.length === 16)).toBe(true);
  expect(v.items![1].address).toBe(at(trace, 4,'p').value.targetAddress);
  expect(v.items![1].items![0].raw).toBe(3);
  const html = render(code, trace, trace.steps.find(s => s.line === 3)!);
  expect(html).toContain('17×19');
  expect(html).toContain('앞 16행 × 16열만 기록');
});

it('한도에서 추적이 잘려도 전체 출력과 첫 표를 보존한다', async () => {
  const trace = await compare(example, '3 9', 2);
  expect(trace.truncated).toBe(true);
  expect(trace.steps).toHaveLength(2);
  expect(at(trace, 3).value.items![1].items![2].raw).toBe(6);
});

it('초기화되지 않은 자동 배열을 읽지 않고 정적 배열의 0 초기화를 기록한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int unsafe[2][3];
  static int grid[2][3];
  unsafe[0][0] = 2;
  grid[0][1] = unsafe[0][0];
  printf("%d", grid[0][1]);
  return 0;
}`, '2');
  expect(trace.steps.some(s => local(s,'unsafe'))).toBe(false);
  expect(trace.unsupportedNotes?.join(' ')).toContain('unsafe');
  expect(at(trace, 4).value.display).toBe('[[0, 0, 0], [0, 0, 0]]');
  expect(at(trace, 6).value.display).toBe('[[0, 2, 0], [0, 0, 0]]');
});

it('컴파일 오류는 계측 전의 파일과 줄·열을 전달한다', async () => {
  const code = `int main(void) {
  int grid[2][2] = {
    {1,2}, {3,bad}
  };
  return 0;
}`;
  const normal = await execute('run', code);
  expect(normal.diagnostics?.[0]).toMatchObject({file: 'main.c', line: 3, column: 15});
  expect(await execute('trace', code)).toMatchObject({ok: false, steps: [], diagnostics: normal.diagnostics});
});

it('배낭 문제 예제의 마지막 5×8 표 전체를 검산한다', async () => {
  const code = getLearningTopicById('algo-dp')!.cCode;
  const trace = await compare(code, '최대 가치: 11\n');
  expect(trace.truncated).toBe(false);
  expect(local(trace.steps.at(-1)!, 'dp').value.items!.map(row => row.items!.map(v => v.raw))).toEqual([
    [0,0,0,0,0,0,0,0], [0,0,3,3,3,3,3,3], [0,0,3,4,4,7,7,7],
    [0,0,3,4,5,7,8,9], [0,0,3,4,5,8,8,11],
  ]);
});

it('같은 이름의 배열 매개변수를 전역 표로 읽지 않는다', async () => {
  const code = `#include <stdio.h>
int grid[2][2] = {{1,2},{3,4}};
void set(int grid[][2]) {
  grid[0][0] = 7;
}
int main(void) {
  int other[1][2] = {{5,6}};
  set(other);
  printf("%d %d", grid[0][0], other[0][0]);
  return 0;
}`;
  const trace = await compare(code, '1 7');
  const initial = at(trace, 6).value;
  expect(trace.steps.find(s => s.line === 4)!.globals[0].value).toEqual(initial);
  expect(at(trace, 4).value).toMatchObject({kind: 'pointer', type: 'int (*)[2]',
    targetAddress: at(trace, 7, 'other').value.address});
  expect(at(trace, 8, 'other').value.display).toBe('[[7, 6]]');
});

it('한 줄 while의 후위 증가를 한 번만 실행하고 변경을 추적한다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) {
  int grid[1][3] = {0};
  int j = 0;
  while (j < 3) { grid[0][j++] = 8; }
  printf("%d %d", j, grid[0][2]);
  return 0;
}`, '3 8');
  expect(trace.steps.filter(s => s.line === 5).map(s => local(s).value.display))
    .toEqual(['[[8, 0, 0]]','[[8, 8, 0]]','[[8, 8, 8]]']);
});

// 12단계. 함수 전체가 같은 행인 경우에는 줄 번호 대신 실행 순서로 단계를 찾는다.
const compact = example.slice(0, example.indexOf('\n') + 1) + example.slice(example.indexOf('\n') + 1).replace(/\n\s*/g, ' ');
function records(trace: TraceResult, name = 'grid') {
  return trace.steps.filter(s => s.event === 'line' && local(s, name)?.value.matrix);
}
function values(trace: TraceResult, name = 'grid') {
  return records(trace, name).map(s => local(s, name).value.display);
}

it('한 줄 함수와 여러 줄 함수의 표, 출력 시점과 이벤트 순서가 같다', async () => {
  const normal = await compare(example, '3 9');
  const short = await compare(compact, '3 9');
  const events = (trace: TraceResult) => trace.steps.map(s => [s.event, local(s)?.value.display, s.stdout]);
  expect(events(short)).toEqual(events(normal));
  expect(short.steps.every(s => s.line === 2)).toBe(true);
  const [a,b] = records(short);
  expect(local(b)).toMatchObject({changed:true, previousDisplay:local(a).value.display, value:{address:local(a).value.address}});
});

it('같은 행을 앞뒤로 탐색해도 생성, 한 칸 강조, 출력 단계가 구별된다', async () => {
  const trace = await compare(compact, '3 9');
  const steps = records(trace);
  expect(steps.length).toBeGreaterThanOrEqual(3);
  const html = (n: number) => render(compact, trace, steps[n]);
  expect(html(0)).toContain('2차원 배열 grid 생성');
  expect(highlights(html(1))).toEqual(['grid[1][2] 6 → 9']);
  expect(highlights(html(2))).toEqual([]);
  expect(highlights(html(0))).toEqual([]);
});

it('한 줄의 연속 대입과 같은 값 재대입을 구별한다', async () => {
  const trace = await compare(`int main(void) { int grid[1][1]={0}; grid[0][0]=2; grid[0][0]=2; ++grid[0][0]; return 0; }`, '');
  expect(values(trace)).toEqual(['[[0]]','[[2]]','[[2]]','[[3]]','[[3]]']);
  expect(records(trace).map(s => local(s).changed)).toEqual([false,true,false,true,false]);
});

it('주석과 문자, 문자열의 괄호와 세미콜론, return을 문장으로 나누지 않는다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) { char grid[][3]={";}"}; /* } ; return */ grid[0][0]='{'; printf("return; %s",grid[0]); return 0; } // ; }`, 'return; {}');
  expect(values(trace).slice(0,2)).toEqual(['[[59, 125, 0]]','[[123, 125, 0]]']);
});

it('초기화 호출, 첨자 증감과 원본 __LINE__을 한 번씩 평가한다', async () => {
  const trace = await compare(`#include <stdio.h>
int calls = 0;
int init(void) { return ++calls; }
int main(void) { int i=0; int grid[1][2]={{init(),__LINE__}}; grid[0][i++] += __LINE__; printf("%d %d %d %d",calls,i,grid[0][0],grid[0][1]); return 0; }`, '1 1 5 4');
  expect(values(trace).slice(0,2)).toEqual(['[[1, 4]]','[[5, 4]]']);
  expect(records(trace).every(s => s.line === 4)).toBe(true);
});

it('정적 배열을 기록하고 미초기화 지역 배열은 읽지 않는다', async () => {
  const trace = await compare(`int main(void) { int other[1][2]; static int grid[1][1]; other[0][0]=8; grid[0][0]=other[0][0]; return 0; }`, '');
  expect(trace.steps.some(s => local(s,'other'))).toBe(false);
  expect(trace.unsupportedNotes?.join(' ')).toContain('other');
  expect(values(trace)[0]).toBe('[[0]]');
  expect(values(trace).at(-1)).toBe('[[8]]');
});

it('두 표의 주소와 포인터를 통한 변경을 구별한다', async () => {
  const trace = await compare(`int main(void) { double a[1][1]={{1.5}}, grid[1][1]={{2}}; double *p=&grid[0][0]; *p+=a[0][0]; return 0; }`, '');
  expect(values(trace,'a')).toEqual(Array(4).fill('[[1.5]]'));
  expect(values(trace)).toEqual(['[[2]]','[[2]]','[[3.5]]','[[3.5]]']);
  const step = records(trace)[0];
  expect(local(step).value.address).not.toBe(local(step,'a').value.address);
});

it('한 줄 함수의 동명 지역 배열이 전역 표를 덮어쓰지 않는다', async () => {
  const trace = await compare(`#include <stdio.h>
int grid[1][1]={{7}};
int pick(int n) { int grid[1][1]={{n}}; grid[0][0]++; return grid[0][0]; }
int main(void) { printf("%d %d",pick(2),grid[0][0]); return 0; }`, '3 7');
  const step = records(trace).find(s => local(s).value.display === '[[3]]')!;
  expect(step.globals.find(v => v.name === 'grid')?.value.display).toBe('[[7]]');
});

it('조건부 조기 반환과 재귀 호출에서 프레임별 표를 유지한다', async () => {
  const trace = await compare(`#include <stdio.h>
int sum(int n) { int grid[1][1]={{n}}; if (!n) return 0; grid[0][0] += sum(n-1); return grid[0][0]; }
int main(void) { printf("%d",sum(3)); return 0; }`, '6');
  const returns = trace.steps.filter(s => s.functionName === 'sum' && s.event === 'return');
  expect(returns.map(s => s.frames.length)).toEqual([5,4,3,2]);
  expect(returns.map(s => local(s)?.value.display)).toEqual(['[[0]]','[[1]]','[[3]]','[[6]]']);
});

it('한 줄 함수 속 for 헤더를 보존하고 반복마다 값을 기록한다', async () => {
  const trace = await compare(`int main(void) { int grid[1][2]={0}; for(int i=0;i<2;i++) grid[0][i]=i+1; return 0; }`, '');
  expect(values(trace)).toEqual(['[[0, 0]]','[[1, 0]]','[[1, 2]]','[[1, 2]]']);
});

it('한 줄 함수의 단계 한도 뒤에도 출력을 끝까지 실행한다', async () => {
  const trace = await compare(compact, '3 9', 2);
  expect(trace.truncated).toBe(true);
  expect(values(trace)).toEqual(['[[1, 2, 3], [4, 5, 6]]']);
});

it('복합 분기는 기존 실행을 유지하고 세부 기록 제한을 알린다', async () => {
  const trace = await compare(`#include <stdio.h>
int main(void) { int grid[1][1]={0}; if (1) { grid[0][0]=3; } else { grid[0][0]=5; } printf("%d",grid[0][0]); return 0; }`, '3');
  expect(trace.unsupportedNotes?.join(' ')).toContain('한 줄 함수');
});

it('반복 인덱스가 전역 표와 동명이면 반복 안에서 전역 표를 읽지 않는다', async () => {
  const trace = await compare(`#include <stdio.h>
int i[1][1]={{7}};
int main(void) { int grid[1][2]={0}; for(int i=0;i<2;i++) grid[0][i]=i+1; printf("%d %d",i[0][0],grid[0][1]); return 0; }`, '7 2');
  expect(values(trace).slice(0,3)).toEqual(['[[0, 0]]','[[1, 0]]','[[1, 2]]']);
  expect(records(trace)[1].globals.find(v => v.name === 'i')?.value.display).toBe('[[7]]');
});

it('반환문이 없는 한 줄 함수에서 미초기화 지역 표가 동명 전역 표를 가린다', async () => {
  const trace = await compare(`#include <stdio.h>
int grid[1][1]={{7}};
void set(void) { int grid[2][2]; grid[0][0]=3; printf("%d",grid[0][0]); }
int main(void) { set(); printf(" %d",grid[0][0]); return 0; }`, '3 7');
  expect(records(trace).every(s => local(s).value.display === '[[7]]')).toBe(true);
  expect(trace.unsupportedNotes?.join(' ')).toContain('grid');
});

it('복합 본문을 그대로 둘 때도 동명 지역 표를 전역 값으로 기록하지 않는다', async () => {
  const trace = await compare(`#include <stdio.h>
int grid[1][1]={{7}};
void show(void) { int grid[1][1]={{2}}; if (grid[0][0]) { printf("%d", grid[0][0]); } }
int main(void) { show(); printf(" %d",grid[0][0]); return 0; }`, '2 7');
  expect(trace.steps.every(s => s.globals.every(v => v.name !== 'grid' || v.value.display === '[[7]]'))).toBe(true);
  expect(trace.unsupportedNotes?.join(' ')).toContain('show');
});

it('지역 표가 없는 한 줄 함수는 복합 분기 뒤 전역 배열의 최종값을 유지한다', async () => {
  const trace = await compare(`#include <stdio.h>
int grid[1][1]={{7}};
void update(void) { if (grid[0][0]) { grid[0][0]=9; } }
int main(void) { update(); printf("%d",grid[0][0]); return 0; }`, '9');
  const step = records(trace).find(s => s.functionName === 'update')!;
  expect(local(step).value.display).toBe('[[9]]');
});

it('핵심 변화 보기에서 버튼과 방향키로 같은 행의 초기값과 변경값을 왕복한다', async () => {
  const trace = await compare(compact, '3 9');
  // 워커는 Node에서 실행하고 화면 조작에만 임시 DOM을 사용한다.
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="host"></div>');
  vi.stubGlobal('window', dom.window);
  vi.stubGlobal('document', dom.window.document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const { createRoot } = await import('react-dom/client');
  const host = document.getElementById('host')!;
  const root = createRoot(host);
  function Panel() {
    const [index, setIndex] = React.useState(0);
    return React.createElement(TraceVisualizer, {
      language: 'c', isTracing: false, sourceCode: compact, traceResult: trace,
      currentStepIndex: index, isFullscreen: false, onChangeStep: setIndex,
      onRunTrace() {}, onToggleFullscreen() {},
    });
  }
  const key = (key: string) => React.act(async () => {
    document.body.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true }));
  });
  const click = (title: string) => React.act(async () => {
    host.querySelector<HTMLButtonElement>(`button[title^="${title}"]`)!.click();
  });
  const changed = () => [...host.querySelectorAll('td[data-changed="true"]')].map(td => td.getAttribute('aria-label'));
  try {
    await React.act(async () => root.render(React.createElement(Panel)));
    expect(host.textContent).toContain('2차원 배열 grid 생성');
    await click('다음 단계');
    expect(changed()).toEqual(['grid[1][2] 6 → 9']);
    await key('ArrowLeft');
    expect(host.textContent).toContain('2차원 배열 grid 생성');
    expect(changed()).toEqual([]);
    await key('ArrowRight');
    expect(changed()).toEqual(['grid[1][2] 6 → 9']);
    await click('다음 단계');
    expect(host.textContent).toContain('출력: 3 9');
    expect(changed()).toEqual([]);
    await click('이전 단계');
    expect(changed()).toEqual(['grid[1][2] 6 → 9']);
  } finally {
    await React.act(async () => root.unmount());
    dom.window.close();
    // 워커와 임시 DOM의 전역 대체는 이 파일의 afterAll에서 함께 해제한다.
  }
});
