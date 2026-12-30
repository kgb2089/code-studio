// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { recursionCode } from '../src/learning/recursion';

const runner = vi.fn();
const copy = vi.fn();
let root: Root;
let host: HTMLDivElement;
function render(busy=false) {
  return act(async()=>root.render(React.createElement(LearningPanel,{
    topicId:'algo-recursion', isFullscreen:false, onToggleFullscreen:vi.fn(),
    onSelectTopic:vi.fn(), onCopyToEditor:copy, runPractice:runner, busy,
  })));
}
const lab = () => host.querySelector<HTMLElement>('section[aria-label="팩토리얼 예측"]')!;
const button = (text:string) => [...host.querySelectorAll('button')].find(b=>b.textContent?.trim()===text)!;
const tap = (text:string) => act(async()=>button(text).click());
const fields = () => [...lab().querySelectorAll('input')];
const submit = () => tap('실행해서 비교');
const input = () => host.querySelector<HTMLInputElement>('input[aria-label^="팩토리얼 또는"]')!;
function fill(field:HTMLInputElement, value:string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(field,value);
  field.dispatchEvent(new Event('input',{bubbles:true}));
}
async function apply(value:string) {
  await act(async()=>fill(input(),value));
  await tap('적용');
}
const answers = ['4','24','3','6','2','2','1','1'];
const write = (values=answers) => act(async()=>values.forEach((v,i)=>fill(fields()[i],v)));
function sample(language='python',args=[4,3,2,1],results=[24,6,2,1]) {
  const value = (n:number) => ({kind:'primitive', type:'int', display:String(n)});
  const frame = (i:number) => ({id:'id'+i, functionName:'factorial'});
  const calls = args.map((n,i)=>({event:'call',functionName:'factorial',line:1,
    frames:[{...frame(i),parameterNames:['n'],locals:[{name:'n',value:value(n)}]}]}));
  const returns = results.map((n,i)=>({event:'return',functionName:'factorial',line:i===args.length-1?5:8,
    frames:[{...frame(i),returnValue:value(n)}]})).reverse();
  return {language,ok:true,exitCode:0,isRealExecution:true,steps:[...calls,...returns]};
}
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  runner.mockReset().mockResolvedValue(sample());
  copy.mockClear();
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
  await render();
  await tap('단일 · 4!');
  lab().closest('details')!.open=true;
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it('진입 순으로 두 칸씩 제공하며 제출 전에는 복귀 해설을 숨긴다',()=>{
  expect(fields()).toHaveLength(8);
  expect(fields()[2].getAttribute('aria-label')).toBe('호출 #2 진입 인자 n');
  expect(fields()[3].getAttribute('aria-label')).toBe('호출 #2 반환값');
  expect(lab().textContent).not.toContain('실제 복귀 순서');
  expect(button('실행해서 비교').disabled).toBe(true);
});
it.each(['',' ','-1','1.5','2e1','10000'])('미완성·잘못된 답은 실행하지 않는다 · "%s"',async v=>{
  await write([...answers.slice(0,7),v]); await submit();
  expect(runner).not.toHaveBeenCalled();
  expect(button('실행해서 비교').disabled).toBe(true);
});
it('정답은 같은 호출끼리 비교하고 해설은 실제 복귀 순서로 보여준다',async()=>{
  await write(); await submit();
  expect(runner).toHaveBeenCalledWith('python',recursionCode('4','python'));
  expect(copy).not.toHaveBeenCalled();
  expect(lab().textContent).toContain('모두 맞았습니다. 8 / 8');
  expect([...lab().querySelectorAll('li')].map(li=>li.textContent?.slice(0,2))).toEqual(['#4','#3','#2','#1']);
  expect(lab().textContent).toContain('3 × 2 = 6');
  await tap('다시 풀기');
  expect(fields().every(f=>f.value==='')).toBe(true);
  expect(lab().querySelector('[role=status]')).toBeNull();
});
it('잘못 쓴 인자와 반환값을 서로 다른 칸에 표시한다',async()=>{
  await write(['4','1','2','6',...answers.slice(4)]); await submit();
  expect(lab().textContent).toContain('6 / 8');
  expect([...lab().querySelectorAll('td')].map(td=>td.textContent?.includes('다름')))
    .toEqual([false,true,true,false,false,false,false,false]);
});
it('예제와 예측 언어를 동기화하고 변경 전의 답을 제거한다',async()=>{
  await write(); await tap('C17 예측');
  expect(fields()[0].value).toBe('');
  expect(lab().textContent).toContain('int factorial');
  runner.mockResolvedValueOnce(sample('c'));
  await write(); await submit();
  expect(runner).toHaveBeenCalledWith('c',recursionCode('4','c'));
  expect(lab().textContent).toContain('모두 맞았습니다.');
  await tap('Python 예제');
  expect(fields()[0].value).toBe('');
});
it('잘못된 입력은 이전 연습을 유지하고 새 입력 0은 한 번만 호출한다',async()=>{
  await write(); await apply('8');
  expect(fields()[1].value).toBe('24');
  await apply('0');
  expect(fields()).toHaveLength(2);
  expect(fields()[0].value).toBe('');
  runner.mockResolvedValueOnce(sample('python',[0],[1]));
  await write(['0','1']); await submit();
  expect(lab().textContent).toContain('기저 조건 충족 · 0 ≤ 1');
  expect(lab().textContent).toContain('2 / 2');
});
it('피보나치 전환 시 팩토리얼 예측을 닫고 기존 학습을 유지한다',async()=>{
  await write(); await tap('두 갈래 · fib(4)');
  expect(lab()).toBeNull();
  expect(host.textContent).toContain('def fib(n)');
  await tap('단일 · 4!');
  expect(fields()[0].value).toBe('');
});
it('다른 작업 중 실행을 막고 작업이 끝나면 같은 답을 사용할 수 있다',async()=>{
  await write(); await render(true); await submit();
  expect(runner).not.toHaveBeenCalled();
  await render(false); await submit();
  expect(lab().textContent).toContain('8 / 8');
});
it('실행 중에는 답을 잠그고 입력 전환 뒤 늦게 온 결과를 무시한다',async()=>{
  let finish!:(result:unknown)=>void;
  runner.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await write(); await submit();
  expect(fields().every(f=>f.disabled)).toBe(true);
  await apply('7'); await act(async()=>finish(sample()));
  expect(fields()).toHaveLength(14);
  expect(lab().querySelector('[role=status]')).toBeNull();
});
it.each(['stop','error','reject','missing','truncated'])('판정을 보류하고 답을 유지한 채 재시도한다 · %s',async kind=>{
  if(kind==='reject') runner.mockRejectedValueOnce(new Error('worker'));
  else runner.mockResolvedValueOnce(kind==='stop'?undefined:{...sample(),ok:kind!=='error',truncated:kind==='truncated',
    steps:kind==='missing'?[]:sample().steps});
  await write(); await submit();
  expect(lab().querySelector('[role=alert]')).not.toBeNull();
  expect(lab().querySelector('[role=status]')).toBeNull();
  expect(fields().map(f=>f.value)).toEqual(answers);
  await submit();
  expect(lab().textContent).toContain('8 / 8');
});

const fibLab = () => host.querySelector<HTMLElement>('section[aria-label="피보나치 예측"]')!;
const fibFields = () => [...fibLab().querySelectorAll('input')];
const fibAnswers = ['2','3','1','8'];
const fibWrite = (values=fibAnswers) => act(async()=>values.forEach((v,i)=>fill(fibFields()[i],v)));
const group = (n:number) => act(async()=>{
  const select = fibLab().parentElement!.querySelector('select')!;
  select.value=String(n);
  select.dispatchEvent(new Event('change',{bubbles:true}));
});
function fibTrace(language='python', n=4) {
  const steps:unknown[]=[];
  const stack:{id:string;functionName:string}[]=[];
  let id=0;
  const value=(v:number)=>({kind:'primitive',type:'int',display:String(v)});
  function visit(k:number):number {
    const frame={id:'fib'+(++id),functionName:'fib'};
    steps.push({event:'call',functionName:'fib',frames:[...stack,
      {...frame,parameterNames:['n'],locals:[{name:'n',value:value(k)}]}]});
    stack.push(frame);
    const result=k<=1?k:visit(k-1)+visit(k-2);
    stack.pop();
    steps.push({event:'return',functionName:'fib',frames:[...stack,{...frame,returnValue:value(result)}]});
    return result;
  }
  visit(n);
  return {language,ok:true,exitCode:0,isRealExecution:true,steps};
}
async function openFib() {
  await tap('두 갈래 · fib(4)');
  runner.mockResolvedValue(fibTrace());
}
it('두 fib(2)를 먼저 보여 주고 부모와 실제 복귀 순서는 숨긴다',async()=>{
  await openFib();
  expect(fibFields().map(f=>f.getAttribute('aria-label'))).toEqual([
    '호출 #3 부모 번호','호출 #3 복귀 순번','호출 #7 부모 번호','호출 #7 복귀 순번']);
  expect(fibLab().textContent).not.toContain('실제 복귀 순서');
  expect(fibLab().textContent).toContain('진입 순서 보기 · 9개');
  expect(button('실행해서 비교').disabled).toBe(true);
});
it.each(['python','c'])('두 호출의 부모와 복귀 순번을 한 번에 비교한다 · %s',async lang=>{
  await openFib();
  if(lang==='c') await tap('C17 예측');
  runner.mockResolvedValueOnce(fibTrace(lang));
  await fibWrite(); await submit();
  expect(runner).toHaveBeenCalledTimes(1);
  expect(runner).toHaveBeenCalledWith(lang,recursionCode('fib 4',lang as 'python'|'c'));
  expect(copy).not.toHaveBeenCalled();
  expect(fibLab().textContent).toContain('모두 맞았습니다. 4 / 4');
  const rows=[...fibLab().querySelectorAll('li')].map(li=>li.textContent);
  expect(rows[0]).toContain('3번째 · #3 fib(2)부모 #2 fib(3)의 첫 번째 호출(left)');
  expect(rows[1]).toContain('8번째 · #7 fib(2)부모 #1 fib(4)의 두 번째 호출(right)');
  await tap('다시 풀기');
  expect(fibFields().every(f=>!f.value)).toBe(true);
});
it('선택한 두 호출의 순서 1·2를 전체 복귀 순번 3·8과 구분한다',async()=>{
  await openFib(); await fibWrite(['2','1','1','2']); await submit();
  expect(fibLab().textContent).toContain('2 / 4');
  expect([...fibLab().querySelectorAll('td')].map(td=>td.textContent?.includes('다름')))
    .toEqual([false,true,false,true]);
});
it('다른 인자와 전체 호출 전환 시 번호와 결과를 새로 연결한다',async()=>{
  await openFib(); await fibWrite(); await group(0);
  expect(fibFields()).toHaveLength(4);
  expect(fibFields()[0].getAttribute('aria-label')).toContain('#5');
  expect(fibFields().every(f=>!f.value)).toBe(true);
  await fibWrite(['3','2','7','7']); await submit();
  expect(fibLab().textContent).toContain('4 / 4');
  await group(-1);
  expect(fibFields()).toHaveLength(18);
  expect(fibLab().querySelector('[role=status]')).toBeNull();
  await fibWrite('0 9 1 5 2 3 3 1 3 2 2 4 1 8 7 6 7 7'.split(' ')); await submit();
  expect(fibLab().textContent).toContain('18 / 18');
  expect(fibLab().querySelectorAll('li')).toHaveLength(9);
});
it.each([0,1])('fib(%i)의 최초 호출은 부모 없음 0, 순번 1이다',async n=>{
  await apply('fib '+n);
  runner.mockResolvedValueOnce(fibTrace('python',n));
  await fibWrite(['0','1']); await submit();
  expect(fibLab().textContent).toContain('2 / 2');
  expect(fibLab().textContent).toContain('부모가 없습니다');
});
it('fib(7)은 41개 호출 중 여덟 fib(2)를 골라 표시한다',async()=>{
  await apply('fib 7');
  expect(fibFields()).toHaveLength(16);
  await group(-1);
  expect(fibFields()).toHaveLength(82);
});
it.each([['','1'],['2','0'],['10','1'],['1','10'],['1','-1'],['2','3.5']])
('입력 범위 검사 · 부모 %s 순번 %s',async (parent,rank)=>{
  await openFib(); await fibWrite([parent,rank,'1','8']); await submit();
  expect(runner).not.toHaveBeenCalled();
  expect(button('실행해서 비교').disabled).toBe(true);
});
it('언어·주제·적용된 수에 따라 이전 답이 사라진다',async()=>{
  await openFib(); await fibWrite(); await tap('C17 예측');
  expect(fibFields().every(f=>!f.value)).toBe(true);
  await fibWrite(); await apply('fib 3');
  expect(fibFields().every(f=>!f.value)).toBe(true);
  await tap('단일 · 4!');
  expect(fibLab()).toBeNull();
  expect(fields().every(f=>!f.value)).toBe(true);
});
it('예측할 호출을 바꾸면 진행 중이던 응답이 새 표에 들어가지 않는다',async()=>{
  let finish!:(result:unknown)=>void;
  await openFib();
  runner.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await fibWrite(); await submit();
  expect(fibFields().every(f=>f.disabled)).toBe(true);
  await group(1); await act(async()=>finish(fibTrace()));
  expect(fibFields()).toHaveLength(6);
  expect(fibLab().querySelector('[role=status]')).toBeNull();
});
it.each(['stop','missing','truncated','reject'])('두 갈래 비교 실패 시 입력 유지 후 재시도 · %s',async kind=>{
  await openFib();
  if(kind==='reject') runner.mockRejectedValueOnce(new Error('worker'));
  else runner.mockResolvedValueOnce(kind==='stop'?undefined:{...fibTrace(),truncated:kind==='truncated',
    steps:kind==='missing'?[]:fibTrace().steps});
  await fibWrite(); await submit();
  expect(fibLab().querySelector('[role=alert]')).not.toBeNull();
  expect(fibFields().map(f=>f.value)).toEqual(fibAnswers);
  await submit();
  expect(fibLab().textContent).toContain('4 / 4');
});

import { emptyNotebook, type Notebook } from '../src/learning/review';
import { emptyProgress } from '../src/learning/progress';

it.each(['팩토리얼','피보나치'])('%s의 호출 범위, 언어, 오답 칸을 복습 화면에서 재현하고 해결한다',async kind => {
  let book: Notebook, show = () => {};
  function Panel() {
    const [state,setNotebook] = React.useState(emptyNotebook), [enter,setEnter] = React.useState<'notes'>(); show = () => setEnter('notes');
    book = state;
    return React.createElement(LearningPanel,{
      topicId:'algo-recursion',isFullscreen:false,onToggleFullscreen:vi.fn(),onSelectTopic:vi.fn(),
      onCopyToEditor:copy,runPractice:runner,busy:false,notebook:state,setNotebook,progress:emptyProgress,setProgress:vi.fn(),enter,onEntered:()=>setEnter(undefined),
    });
  }
  await act(async () => root.render(React.createElement(Panel)));
  const fib = kind === '피보나치';
  if (fib) await openFib();
  else await tap('단일 · 4!');
  await tap('C17 예측');
  runner.mockResolvedValue(fib ? fibTrace('c') : sample('c'));
  const correct = fib ? fibAnswers : answers;
  await (fib ? fibWrite : write)(['0',...correct.slice(1)]);
  await submit();
  expect(book!.entries[0].missed).toEqual(correct.map((_,i) => !i));
  await act(async()=>show());
  const box = host.querySelector('dialog')!;
  await act(async () => box.querySelector<HTMLButtonElement>('[data-retry]')!.click());
  const form = box.querySelector('form')!;
  const inputs = [...form.querySelectorAll('input')];
  expect(inputs).toHaveLength(correct.length);
  if (fib) expect(box.querySelector('select')!.value).toBe('2');
  expect(inputs.every(el => !el.value)).toBe(true);
  await act(async () => inputs.forEach((el,i) => fill(el,correct[i])));
  await act(async () => form.querySelector('button')!.click());
  expect(runner.mock.calls[1]).toEqual(runner.mock.calls[0]);
  expect(book!.entries[0].solvedAt).toBeTruthy();
  expect(copy).not.toHaveBeenCalled();
});
