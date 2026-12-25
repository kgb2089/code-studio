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
    })).replaceAll('&#x27;', "'");
  }
  const local = (line: number, name: string) => step(line).frames.at(-1)!.locals.find(v => v.name === name)!;
  return { html, local, step, traceResult };
}

const demo = "a={'x':1}\nb=a\nb['x']=2\nb=a.copy()\nb['y']=3\ndel b['x']\nb=a\nprint(a,b,a is b)";
const cards = (view: string) => [...view.matchAll(/data-dict-number="(\d+)"/g)].map(m => m[1]);
const changes = (view: string) => [...view.matchAll(/data-dict-change="([^"]+)"/g)].map(m => m[1]);

it('공유·수정·복사·추가·삭제 후 다시 공유할 때 표와 횟수를 보존한다', async () => {
  const {html, local} = await sample(demo, "{'x': 2} {'x': 2} True\n");
  expect(local(3,'b').value.address).toBe(local(3,'a').value.address);
  expect(cards(html(3))).toEqual(['1']);
  expect(html(3)).toContain('a / b → 딕셔너리 #1 공유');
  expect(html(4)).toContain("공유 딕셔너리 #1['x'] 1 → 2");
  expect(changes(html(4))).toEqual(['수정']);
  expect(local(5,'b')).toMatchObject({changed: true, dictBinding: 'rebound'});
  expect(cards(html(5))).toEqual(['1','2']);
  expect(html(5)).toContain('b → 딕셔너리 #2 참조 변경');
  expect(changes(html(5))).toEqual([]);
  expect(html(5)).toContain('변경/교환 1');
  expect(html(6)).toContain("b['y'] 추가 3");
  expect(html(7)).toContain("b['x'] 삭제 2");
  expect(local(7,'a').value.fields!.x.raw).toBe(2);
  expect(cards(html(8))).toEqual(['1']);
  expect(html(8)).toContain('변경/교환 3');
  expect(changes(html(8))).toEqual([]);
  expect(changes(html(7))).toEqual(['삭제']);
});

it.each(['a.copy()','dict(a)',"{'x':1}",'{**a}'])('값이 같아도 %s는 새 참조로 표시한다', async expr => {
  const {local,html} = await sample("a={'x':1}\nb=a\nb="+expr+"\nprint(a is b)", 'False\n');
  expect(local(4,'a').changed).toBe(false);
  expect(local(4,'b').dictBinding).toBe('rebound');
  expect(html(4)).toContain('참조 변경');
  expect(html(4)).not.toContain('변경/교환');
});
it.each(['b=None','del b','b=0'])('%s 뒤에 남은 딕셔너리의 키가 삭제되지 않는다', async op => {
  const {html} = await sample('a={}\nb=a\n'+op+'\nprint(a)', '{}\n');
  expect(html(4)).toContain('b의 딕셔너리 참조 종료');
  expect(cards(html(4))).toEqual(['1']);
  expect(changes(html(4))).toEqual([]);
});
it('같은 참조와 같은 값 대입은 건너뛰고 다른 키로 이동한다', async () => {
  const {html,local} = await sample("a={'x':1}\nb=a\nb=a\nb['x']=1\na['y']=0\nprint(a)", "{'x': 1, 'y': 0}\n");
  expect(local(4,'b').changed).toBe(false);
  expect(local(5,'a').changed).toBe(false);
  expect(html(4)).toContain('L6');
  expect(html(6)).toContain('변경/교환 1');
});
it('호출자와 매개변수를 묶고 함수 안 재대입과 복귀를 구분한다', async () => {
  const {html,local} = await sample("def f(d):\n    d['x']=2\n    d=d.copy()\n    d['x']=3\na={'x':1}\nf(a)\nprint(a)", "{'x': 2}\n");
  expect(cards(html(3))).toEqual(['1']);
  expect(local(4,'d').dictBinding).toBe('rebound');
  expect(html(7)).toContain('변경/교환 2');
  expect(changes(html(7))).toEqual([]);
});
it('동명 매개변수의 연속 호출과 전역을 구별한다', async () => {
  const {traceResult} = await sample("def f(d):\n    d['v']=1\nd={}\nf({})\nf({})\nprint(d)", '{}\n');
  const calls = traceResult.steps.filter(s=>s.event==='call' && s.functionName==='f');
  expect(calls.map(s=>s.frames.at(-1)!.locals[0].changed)).toEqual([false,false]);
  expect(traceResult.steps.every(s=>!s.globals.some(v=>v.changed))).toBe(true);
});
it.each([
  ["d['b']=0", "{'a': 1, 'b': 0}", ['추가']],
  ["d['a']=None", "{'a': None}", ['수정']],
  ["d.setdefault('b', 3)", "{'a': 1, 'b': 3}", ['추가']],
  ["d.pop('a')", '{}', ['삭제']],
  ['d.popitem()', '{}', ['삭제']],
  ["d.update(a=2,b=3)", "{'a': 2, 'b': 3}", ['수정','추가']],
  ["d |= {'a': 0, 'c': 5}", "{'a': 0, 'c': 5}", ['수정','추가']],
  ["del d['a']", '{}', ['삭제']],
] as const)('%s의 키별 변화와 횟수를 기록한다', async (op,result,kinds) => {
  const {html} = await sample("d={'a':1}\n"+op+"\nprint(d)",result+'\n');
  expect(changes(html(3))).toEqual(kinds);
  expect(html(3)).toContain('변경/교환 1');
});
it('clear 후 이전 키와 값을 삭제된 행으로 한 단계만 보여 준다', async () => {
  const {html,local} = await sample("d={'a':1,'b':2}\nd.clear()\nd['c']=3\nprint(d)", "{'c': 3}\n");
  expect(local(3,'d').value.dictSize).toBe(0);
  expect(changes(html(3))).toEqual(['삭제','삭제']);
  expect(html(3)).toContain("d['b'] 삭제 2");
  expect(changes(html(4))).toEqual(['추가']);
});
it('두 딕셔너리와 리스트를 한 줄에서 변경해도 한 단계로 센다', async () => {
  const {html} = await sample("a={'x':1}\nb={'x':2}\nc=[0]\na['x'],b['x'],c[0]=2,1,3\nprint(c)", '[3]\n');
  expect(changes(html(5))).toEqual(['수정','수정']);
  expect(html(5)).toContain('data-list-change="0"');
  expect(html(5)).toContain('변경/교환 1');
});
it('숫자와 문자열, 자바스크립트 특수 이름도 각각 보존하고 삽입 순서로 표시한다', async () => {
  const {html,local} = await sample("d={2:0,1:2,'1':3,'__proto__':4,'constructor':5}\nd[1]=7\nprint(d[1],d['1'],len(d))", '7 3 5\n');
  const d=local(3,'d').value;
  expect(Object.keys(d.fields!)).toHaveLength(5);
  expect(d.dictKeys?.map(k=>k.label)).toEqual(['2','1',"'1'","'__proto__'","'constructor'"]);
  expect(html(3)).toContain('d[1] 2 → 7');
  expect(changes(html(3))).toEqual(['수정']);
});
it('한글과 빈 문자열, 튜플 키를 보존한다', async () => {
  const {html,local} = await sample("d={'한글':1,'':2,(1,2):3}\nd['한글']=4\nprint(d['한글'])",'4\n');
  expect(local(3,'d').value.dictKeys?.map(k=>k.label)).toEqual(["'한글'","''",'(1, 2)']);
  expect(html(3)).toContain("d['한글'] 1 → 4");
});
it('키 재삽입에 따른 순서만 바뀌면 값 변경과 구분한다', async () => {
  const {html} = await sample("d={'a':1,'b':2}\nd['a']=d.pop('a')\nprint(list(d))","['b', 'a']\n");
  expect(html(3)).toContain('키 순서 변경');
  expect(changes(html(3))).toEqual([]);
});
it('같은 표시 이름인 객체 키를 구분하고 사용자 repr을 호출하지 않는다',async()=>{
  const {local,html}=await sample("class K:\n    def __repr__(self):\n        print('호출')\na,b=K(),K()\nd={a:1,b:2}\nd[b]=3\nprint(len(d))",'2\n');
  expect(Object.keys(local(7,'d').value.fields!)).toHaveLength(2);
  expect(changes(html(7))).toEqual(['수정']);
});
it('얕은 복사 뒤 공유 리스트의 변경과 값이 같은 새 리스트를 구분한다', async () => {
  const {html} = await sample("a={'x':[1]}\nb=a.copy()\nb['x'].append(2)\nb['x']=[1,2]\nprint(a['x'] is b['x'])",'False\n');
  expect(html(3).match(/data-dict-target="리스트 #1"/g)).toHaveLength(2);
  expect(changes(html(4))).toEqual(['내부 변경','내부 변경']);
  expect(html(4)).toContain('변경/교환 1');
  expect(changes(html(5))).toEqual(['참조 변경']);
  expect(html(5)).toContain('리스트 #2');
});
it('중첩 딕셔너리의 공유와 분리를 추적한다', async () => {
  const {html} = await sample("a={'v':{'k':1}}\nb=a.copy()\nb['v']['k']=2\nb['v']=a['v'].copy()\nprint(a==b)",'True\n');
  expect(html(4).match(/data-dict-target="딕셔너리 #1"/g)).toHaveLength(2);
  expect(changes(html(4))).toEqual(['내부 변경','내부 변경']);
  expect(changes(html(5))).toEqual(['참조 변경']);
});
it('자기 참조의 대상이 원본을 가리키며 과거 값이 보존된다', async () => {
  const {local,html} = await sample("d={}\nd['self']=d\nd['n']=3\nprint(d['self'] is d)",'True\n');
  expect(local(3,'d').value.fields!.self.targetAddress).toBe(local(3,'d').value.address);
  expect(html(3)).toContain('data-dict-target="딕셔너리 #1"');
  expect(changes(html(4))).toEqual(['추가']);
});
it('앞 25개 안에서 축약 표시 뒤의 수정도 잡는다', async () => {
  const {html,local}=await sample("d=dict.fromkeys(range(25),0)\nd[24]=9\nprint(d[24])",'9\n');
  expect(local(3,'d').changed).toBe(true);
  expect(html(3)).toContain('d[24] 0 → 9');
});
it('표시 밖 키 추가와 삭제는 개수만 알린다', async () => {
  const {html,local}=await sample("d=dict.fromkeys(range(25),0)\nd[25]=5\nd.pop(25)\nprint(len(d))",'25\n');
  expect(local(3,'d').value.dictKeys).toHaveLength(25);
  expect(html(3)).toContain('앞 25개');
  expect(html(3)).toContain('크기 25 → 26');
  expect(html(4)).toContain('크기 26 → 25');
  expect(changes(html(3))).toEqual([]);
  expect(changes(html(4))).toEqual([]);
});
it('삭제 뒤 처음 보인 26번째 키를 추가로 잘못 표시하지 않는다',async()=>{
  const {html} = await sample('d=dict.fromkeys(range(26),0)\nd.pop(0)\nprint(len(d))','25\n');
  expect(changes(html(3))).toEqual(['삭제']);
  expect(html(3)).toContain('d[0] 삭제 0');
});
it('기존 그래프와 최단 거리 그림을 유지한다',async()=>{
  const {html}=await sample("graph={0:[1],1:[]}\ndist={0:0,1:7}\ndist[1]=3\nprint(dist[1])",'3\n');
  expect(html(4)).toContain('그래프 실시간 시각화');
  expect(html(4)).toContain('d=3');
  expect(html(4)).toContain('dist[1] 7 → 3');
});

it('더 이상 남지 않은 내부 리스트의 이전 번호도 보여 준다', async () => {
  const {html} = await sample("d={'x':[]}\nd['x']=[]\nprint(d)", "{'x': []}\n");
  expect(html(3)).toContain('리스트 #1 → 리스트 #2');
  expect(changes(html(3))).toEqual(['참조 변경']);
});
it('축약된 키 표시가 같아도 두 항목의 번호와 값은 분리된다', async () => {
  const {html,local} = await sample("s='k'*130\nd={s+'a':1,s+'b':2}\nd[s+'b']=3\nprint(len(d))",'2\n');
  expect(local(4,'d').value.dictKeys).toHaveLength(2);
  expect(html(4)).toContain('키 #1');
  expect(html(4)).toContain('키 #2');
  expect(changes(html(4))).toEqual(['수정']);
});
it('OrderedDict가 바꾼 순서를 보존한다', async () => {
  const {html,local} = await sample("from collections import OrderedDict\nd=OrderedDict(a=1,b=2)\nd.move_to_end('a')\nprint(list(d))","['b', 'a']\n");
  expect(local(4,'d').value.dictKeys?.map(k=>k.label)).toEqual(["'b'","'a'"]);
  expect(html(4)).toContain('키 순서 변경');
});
it('이전과 현재 모두 잘린 경우 표시 범위의 이동을 추가나 삭제로 단정하지 않는다', async () => {
  const {html}=await sample("d=dict.fromkeys(range(27),0)\nd.pop(0)\nprint(len(d))",'26\n');
  expect(changes(html(3))).toEqual([]);
  expect(html(3)).toContain('크기 27 → 26');
});
it('리스트 안의 딕셔너리도 축약된 표시 밖에서 바뀐 키를 감지한다', async () => {
  const {html,local}=await sample("a=[dict.fromkeys(range(25),0)]\na[0][24]=7\nprint(a[0][24])",'7\n');
  expect(local(3,'a').changed).toBe(true);
  expect(html(3)).toContain('data-list-change="0"');
});
it('리스트에서 딕셔너리로 바꾸면 두 종류의 번호를 서로 혼동하지 않는다', async () => {
  const {html,local}=await sample("a=[]\na={}\nprint(a)",'{}\n');
  expect(local(3,'a')).toMatchObject({dictBinding:'rebound',listBinding:'released'});
  expect(html(3)).toContain('a의 리스트 참조 종료');
  expect(html(3)).toContain('딕셔너리 #1 참조 변경');
  expect(html(3)).not.toContain('변경/교환');
});
