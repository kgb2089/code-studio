import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import type { TraceResult } from '../src/types/trace';

let reply: { type: string; result: TraceResult; error?: string };
beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' } } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) {
    if (msg.type.endsWith('-result') || msg.type === 'error') reply = msg;
  } });
  await import('../src/workers/python.worker');
});
afterAll(() => vi.unstubAllGlobals());

// 일반 실행과 추적은 같은 Pyodide 워커로 실행한다. 줄 이벤트는 다음 줄 실행 직전이다.
async function sample(code: string, stdout: string) {
  for (const type of ['run', 'trace']) {
    await self.onmessage!(new MessageEvent('message', { data: {
      type, id: type, baseUrl: path.resolve('node_modules'), filename: 'main.py',
      files: { 'main.py': code }, code, stdin: '', maxSteps: 400,
    } }));
    expect(reply.type, reply.error).toBe(type + '-result');
    expect(reply.result).toMatchObject({ ok: true, stdout, stderr: '', exitCode: 0 });
  }
  const traceResult = reply.result;
  const step = (line: number) => traceResult.steps.find(s => s.event === 'line' && s.line === line)!;
  function html(line: number) {
    return renderToStaticMarkup(React.createElement(TraceVisualizer, {
      language: 'python', isTracing: false, sourceCode: code, traceResult,
      currentStepIndex: step(line).index, isFullscreen: false,
      onChangeStep() {}, onRunTrace() {}, onToggleFullscreen() {},
    }));
  }
  const local = (line: number, name: string) => step(line).frames.at(-1)!.locals.find(v => v.name === name)!;
  return { html, local, step, traceResult };
}

const shared = 'a = [1, 2]\nb = a\nb[0] = 9\nb = a.copy()\nb[1] = 7\nb = a\nprint(a, b, a is b)';
it('공유, 변경, 복사, 독립 변경, 재합류를 단계별로 구분한다', async () => {
  const { html, local } = await sample(shared, '[9, 2] [9, 2] True\n');
  expect(local(3,'a').value.address).toBe(local(3,'b').value.address);
  expect(html(3)).toContain('a / b → 리스트 #1 공유');
  expect(html(4)).toContain('공유 리스트 #1[0] 1 → 9');
  expect(html(4)).toContain('변경/교환 1');
  expect(local(5,'a').changed).toBe(false);
  expect(local(5,'b')).toMatchObject({ changed: true, listBinding: 'rebound' });
  expect(html(5)).toContain('b → 리스트 #2 참조 변경');
  expect(html(5)).toContain('변경/교환 1');
  expect(html(5)).not.toContain('data-list-change=');
  expect(html(6)).toContain('b[1] 2 → 7');
  expect(html(6)).toContain('변경/교환 2');
  expect(local(6,'a').value.display).toBe('[9, 2]');
  expect(html(7)).toContain('a / b → 리스트 #1 공유');
  expect(html(7)).not.toContain('변경/교환 3');
  expect(html(3)).toContain('a / b → 리스트 #1 공유');
});

it.each(['a.copy()', 'a[:]', 'list(a)', '[1, 2]'])('값이 같은 %s로 바꿔도 참조 변경을 표시한다', async expr => {
  const {html,local} = await sample('a=[1,2]\nb=a\nb='+expr+'\nprint(a is b)', 'False\n');
  expect(local(4,'a').value.address).not.toBe(local(4,'b').value.address);
  expect(local(4,'b').changed).toBe(true);
  expect(html(4)).toContain('b → 리스트 #2 참조 변경');
  expect(html(4)).not.toContain('변경/교환');
});

it('서로 다른 리스트로 이동해도 교환으로 세지 않는다', async () => {
  const {html} = await sample('a=[1,2]\nb=a\nb=[2,1]\nprint(a,b)', '[1, 2] [2, 1]\n');
  expect(html(4)).toContain('참조 변경');
  expect(html(4)).not.toContain('교환됨');
  expect(html(4)).not.toContain('변경/교환');
});
it('빈 리스트와 같은 참조 재대입, None으로 분리되는 경우를 구분한다', async () => {
  const {html,local} = await sample('a=[]\nb=a\nb=a\nb=None\nprint(a,b)', '[] None\n');
  expect(local(4,'b').changed).toBe(false);
  expect(html(4)).not.toContain('참조 변경');
  expect(html(5)).toContain('b의 리스트 참조 종료');
});
it('함수의 매개변수 재대입을 호출자의 원소 변경과 구분한다', async () => {
  const {html,local} = await sample('def f(x):\n    x[0]=3\n    x=x.copy()\n    x[0]=4\na=[1]\nf(a)\nprint(a)', '[3]\n');
  expect(local(3,'x').changed).toBe(true);
  expect(local(4,'x').listBinding).toBe('rebound');
  expect(html(4)).toContain('x → 리스트 #2 참조 변경');
  expect(html(7)).toContain('변경/교환 2');
});
it.each([
  ['b.insert(0,9)', '[9, 1, 2]', '0번에 9 추가', '0'],
  ['b.insert(1,7)', '[1, 7, 2]', '1번에 7 추가', '1'],
  ['b.append(5)', '[1, 2, 5]', '2번에 5 추가', '2'],
  ['b.pop(0)', '[2]', '0번의 1 삭제', ''],
  ['b.pop()', '[1]', '1번의 2 삭제', ''],
  ['b.remove(1)', '[2]', '0번의 1 삭제', ''],
  ['del b[1]', '[1]', '1번의 2 삭제', ''],
  ['b.extend([3,4])', '[1, 2, 3, 4]', '2번부터 2개 추가', '2,3'],
  ['b.clear()', '[]', '0번부터 2개 삭제', ''],
])('%s의 실제 변경 구간과 값을 확인한다', async (op,result,summary,indices) => {
  const {html} = await sample('a=[1,2]\nb=a\n'+op+'\nprint(a)', result+'\n');
  const view = html(4);
  expect(view).toContain(summary);
  expect(view).toContain('변경/교환 1');
  expect([...view.matchAll(/data-list-change="(\d+)"/g)].map(m=>m[1]).join(',')).toBe(indices);
});
it.each(['a.insert(1,1)', 'a.pop(0)'])('%s의 중복 원소 위치를 추측하지 않는다', async op => {
  const {html} = await sample('a=[1,1]\n'+op+'\nprint(a)', op.includes('pop') ? '[1]\n' : '[1, 1, 1]\n');
  expect(html(3)).toContain('위치 미확정');
  expect(html(3)).not.toContain('data-list-change=');
});
it('실제 교환과 값이 같은 대입을 구분한다', async () => {
  const {html} = await sample('a=[1,2]\na[0],a[1]=a[1],a[0]\na[0]=2\nprint(a)', '[2, 1]\n');
  expect(html(3)).toContain('교환됨');
  expect(html(4)).toContain('변경/교환 1');
  expect(html(4)).not.toContain('교환됨');
});
it('문자열 요약이 같은 긴 리스트에서 25번 값 변경을 감지한다', async () => {
  const {html,local} = await sample('a=list(range(30))\nb=a\nb[25]=99\nprint(a[25])', '99\n');
  expect(local(4,'a').changed).toBe(true);
  expect(local(4,'b').changed).toBe(true);
  expect(html(4)).toContain('공유 리스트 #1[25] 25 → 99');
});
it('앞 40개와 전체 길이를 구분하며 생략 기호를 변경 칸으로 쓰지 않는다', async () => {
  const {html,local} = await sample('a=list(range(42))\na[39]=99\na[40]=88\na.append(9)\nprint(len(a))', '43\n');
  expect(local(3,'a').value.items).toHaveLength(40);
  expect(html(3)).toContain('a[39] 39 → 99');
  expect(local(4,'a').changed).toBe(false);
  expect(html(5)).toContain('크기 42 → 43');
  expect(html(5)).toContain('앞 40개');
  expect(html(5)).not.toContain('data-list-change=');
});
it('같은 중첩 리스트는 하나의 표로 묶고 변경을 한 번만 센다', async () => {
  const {html} = await sample('a=[[1,2]]\nb=a\nb[0][0]=7\nprint(a)', '[[7, 2]]\n');
  const view=html(4);
  expect(view.match(/<table /g)).toHaveLength(1);
  expect(view).toContain('a / b');
  expect(view).toContain('[0][0] 1 → 7');
  expect(view).toContain('변경/교환 1');
});
it('얕은 복사 뒤 공유한 내부 행과 독립적으로 바꾼 행을 구분한다', async () => {
  const {html,local} = await sample('a=[[1]]\nb=a.copy()\nb[0][0]=3\nb[0]=[3]\nb[0][0]=8\nprint(a,b)', '[[3]] [[8]]\n');
  expect(html(4).match(/data-list-row="1"/g)).toHaveLength(2);
  expect(html(4).match(/data-changed="true"/g)).toHaveLength(2);
  expect(html(4)).toContain('변경/교환 1');
  expect(local(5,'b').changed).toBe(true);
  expect(html(5)).toContain('b[0] 참조 변경');
  expect(html(6).match(/data-changed="true"/g)).toHaveLength(1);
});
it('자기 참조를 따라 재귀하지 않고 기존 기록을 보존한다', async () => {
  const {local,html} = await sample('a=[]\na.append(a)\na.append(2)\nprint(a)', '[[...], 2]\n');
  expect(local(3,'a').value.items?.[0].targetAddress).toBe(local(3,'a').value.address);
  expect(html(4)).toContain('1번에 2 추가');
});

it('한 단계에 두 리스트를 변경하면 각각 표시하고 한 단계로 집계한다', async () => {
  const {html} = await sample('a=[1]\nb=[2]\na[0],b[0]=b[0],a[0]\nprint(a,b)', '[2] [1]\n');
  expect(html(4)).toContain('a[0] 1 → 2');
  expect(html(4)).toContain('b[0] 2 → 1');
  expect(html(4).match(/data-list-change="0"/g)).toHaveLength(2);
  expect(html(4)).toContain('변경/교환 1');
});
it('+=는 같은 객체를 변경하고 +는 새 참조로 이동한다', async () => {
  const {local,html} = await sample('a=[1]\nb=a\nb+=[2]\nb=b+[3]\nprint(a,b)', '[1, 2] [1, 2, 3]\n');
  expect(local(4,'b').listBinding).toBeUndefined();
  expect(html(4)).toContain('1번에 2 추가');
  expect(html(5)).toContain('참조 변경');
  expect(html(5)).toContain('변경/교환 1');
});
it('동일한 전역 이름과 매개변수 및 두 번의 호출을 섞지 않는다', async () => {
  const {traceResult} = await sample('def f(a):\n    a=a.copy()\n    return a\na=[1]\nf(a)\nf(a)\nprint(a)', '[1]\n');
  const calls = traceResult.steps.filter(s => s.event === 'call' && s.functionName === 'f');
  expect(calls.map(s => s.frames.at(-1)!.locals[0].changed)).toEqual([false,false]);
  expect(traceResult.steps.every(s => !s.globals.find(v => v.name === 'a')?.changed)).toBe(true);
});
it('별칭을 삭제해도 남은 리스트를 변경한 것으로 세지 않는다', async () => {
  const {html} = await sample('a=[]\nb=a\ndel b\nprint(a)', '[]\n');
  expect(html(4)).toContain('b의 리스트 참조 종료');
  expect(html(4)).not.toContain('변경/교환');
});
it('한 줄에서 삽입과 교체가 섞인 경우 끝 원소를 추가했다고 추정하지 않는다', async () => {
  const {html} = await sample('a=[1,2]\na[:]=[4,5,6]\nprint(a)', '[4, 5, 6]\n');
  expect(html(3)).toContain('위치 미확정');
  expect(html(3)).not.toContain('data-list-change=');
});
it('같은 내부 리스트가 반복되는 두 행을 모두 갱신한다', async () => {
  const {html} = await sample('a=[[0]]*2\na[0][0]=5\nprint(a)', '[[5], [5]]\n');
  expect(html(3).match(/data-changed="true"/g)).toHaveLength(2);
  expect(html(3)).toContain('변경/교환 1');
});

it('긴 내부 행은 전체 너비를 알리고 기록한 범위의 변경만 표시한다', async () => {
  const {html} = await sample('a=[list(range(50))]\na[0][39]=70\nprint(a[0][39])', '70\n');
  expect(html(3)).toContain('1×50');
  expect(html(3)).toContain('앞 40개');
  expect(html(3)).toContain('a[0][39] 39 → 70');
  expect(html(3).match(/<td /g)).toHaveLength(40);
});

it('길이가 같은 두 이름의 대상이 뒤바뀌어도 원소 교환은 아니다', async () => {
  const {html,local} = await sample('a=[1]\nb=[1]\na,b=b,a\nprint(a is b)', 'False\n');
  expect(local(4,'a').value.address).toBe(local(3,'b').value.address);
  expect(html(4)).toContain('a → 리스트 #2 참조 변경');
  expect(html(4)).toContain('b → 리스트 #1 참조 변경');
  expect(html(4)).not.toContain('변경/교환');
});

it('같은 참조 재대입은 핵심 보기에서 건너뛰고 새 참조는 유지한다', async () => {
  const {html,local} = await sample('a=[1]\nb=a\nb=a\nb=a.copy()\nprint(a is b)', 'False\n');
  expect(local(4,'b').changed).toBe(false);
  expect(html(4)).toContain('L5');
  expect(html(4)).toContain('b → 리스트 #2 참조 변경');
});
