// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { fibComparisonCode } from '../src/learning/fibComparison';

const runPractice = vi.fn();
const copy = vi.fn();
let root: Root;
let host: HTMLDivElement;
const lab = () => host.querySelector<HTMLElement>('section[aria-label="피보나치 실행 비교"]')!;
const btn = (label:string) => [...host.querySelectorAll('button')].find(b=>b.textContent?.trim()===label)!;
const tap = (label:string) => act(async()=>btn(label).click());
const compare = () => tap('두 방식 실행');
const table = () => lab().querySelector('table');
const read = () => [...table()!.querySelectorAll('td')].map(td=>Number(td.textContent));
const cells = () => [...lab().querySelectorAll('[aria-label^="memo"]')].map(el=>el.getAttribute('aria-label'));

function render(busy=false) {
  return act(async()=>root.render(React.createElement(LearningPanel,{
    topicId:'algo-recursion', isFullscreen:false, onToggleFullscreen:vi.fn(),
    onSelectTopic:vi.fn(), onCopyToEditor:copy, runPractice, busy,
  })));
}

async function apply(text:string) {
  const field=host.querySelector<HTMLInputElement>('input[aria-label^="팩토리얼 또는"]')!;
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(field,text);
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await tap('적용');
}

// 워커 검사는 별도 파일에서 수행한다. 화면 검사에는 진입·복귀 경로와 표 사본만 넣는다.
function sample(language='python',n=4) {
  const steps:unknown[]=[];
  const stack:{id:string;functionName:string}[]=[];
  const memo=Array(8).fill(-1);
  const globals=()=>[{name:'memo',value:{kind:'array',items:memo.map(raw=>({raw}))}}];
  const value=(v:number)=>({kind:'primitive',type:'int',display:String(v)});
  function visit(k:number,functionName:string):number {
    const frame={id:String(steps.length),functionName};
    steps.push({event:'call',functionName,globals:globals(),frames:[...stack,
      {...frame,parameterNames:['n'],locals:[{name:'n',value:value(k)}]}]});
    stack.push(frame);
    const cached=functionName==='fib_memo' && memo[k]!==-1;
    const result=cached?memo[k]:k<=1?k:visit(k-1,functionName)+visit(k-2,functionName);
    if(functionName==='fib_memo') memo[k]=result;
    const line=language==='python'?(cached?14:21):(cached?16:25);
    stack.pop();
    steps.push({event:'return',functionName,line,globals:globals(),frames:[...stack,{...frame,returnValue:value(result)}]});
    return result;
  }
  visit(n,'fib');
  visit(n,'fib_memo');
  return {language,ok:true,exitCode:0,isRealExecution:true,steps};
}
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  runPractice.mockReset().mockResolvedValue(sample());
  copy.mockClear();
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
  await render();
  await tap('두 갈래 · fib(4)');
  lab().closest('details')!.open=true;
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it.each(['python','c'] as const)('%s의 내장 코드 한 번으로 두 결과를 비교한다',async lang=>{
  if(lang==='c') await tap('C17 비교');
  expect(table()).toBeNull();
  expect(runPractice).not.toHaveBeenCalled();
  runPractice.mockResolvedValueOnce(sample(lang));
  await compare();
  expect(runPractice).toHaveBeenCalledTimes(1);
  expect(runPractice).toHaveBeenCalledWith(lang,fibComparisonCode(4,lang));
  expect(read()).toEqual([3,3,9,7,0,2,9,5]);
  expect(lab().textContent).toContain('호출 2회 감소');
  expect(copy).not.toHaveBeenCalled();
});
it('빈 칸과 값 0을 구분하고 이전·다음 복귀에서 당시 표를 보여준다',async()=>{
  await compare();
  const before=cells();
  expect(before.slice(0,2)).toEqual(['memo[0] 빈 칸','memo[1] 1']);
  expect(btn('이전 복귀').disabled).toBe(true);
  await tap('다음 복귀');
  expect(cells()[0]).toBe('memo[0] 0');
  await tap('이전 복귀');
  expect(cells()).toEqual(before);
});
it('재사용한 호출과 처음 저장한 호출 번호를 연결하고 마지막에서 멈춘다',async()=>{
  await compare();
  await tap('#6 · n=1');
  expect(lab().textContent).toContain('#4의 저장값 재사용');
  await tap('#7 · n=2');
  expect(lab().textContent).toContain('#3의 저장값 재사용');
  expect(cells()[4]).toBe('memo[4] 빈 칸');
  await tap('다음 복귀');
  expect(btn('다음 복귀').disabled).toBe(true);
  expect(cells()[4]).toBe('memo[4] 3');
  await tap('빈 표로 다시 실행');
  expect(runPractice).toHaveBeenCalledTimes(2);
  expect(lab().textContent).toContain('복귀 1 / 7');
});
it.each([0,1,2,3,7])('fib(%i)에서 재사용 여부와 호출 감소를 구분한다',async n=>{
  await apply('fib '+n);
  runPractice.mockResolvedValueOnce(sample('python',n));
  await compare();
  if(n<=2){
    expect(lab().textContent).toContain('호출 수가 같습니다.');
    expect(lab().textContent).not.toContain('재사용으로 이동');
    expect(read()[5]).toBe(0);
  } else if(n===3) {
    expect(read()).toEqual([2,2,5,5,0,1,5,4]);
    expect(lab().textContent).toContain('fib(1)은 자식 호출이 없습니다');
    expect(lab().textContent).toContain('호출 수가 같습니다.');
  } else {
    expect(read()).toEqual([13,13,41,13,0,5,41,8]);
    expect(lab().textContent).toContain('호출 28회 감소');
  }
});
it('적용 전이나 입력 오류 때는 기존 표를 유지하며 새 입력과 언어 변경에는 초기화한다',async()=>{
  await compare(); await apply('fib 8');
  expect(read()[0]).toBe(3);
  await tap('C17 예제');
  expect(table()).toBeNull();
  expect(lab().textContent).toContain('int fib_memo');
  runPractice.mockResolvedValueOnce(sample('c'));
  await compare(); await apply('fib 6');
  expect(table()).toBeNull();
  await tap('단일 · 4!');
  expect(lab()).toBeNull();
});
it('피보나치 예측 답안을 지우지 않고 비교한다',async()=>{
  const field=host.querySelector<HTMLInputElement>('input[aria-label="호출 #3 부모 번호"]')!;
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(field,'2');
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await compare();
  expect(field.isConnected && field.value).toBe('2');
});
it('실행 중에는 추가 실행을 막고 언어 변경 전의 늦은 결과를 무시한다',async()=>{
  let finish!:(result:unknown)=>void;
  runPractice.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await compare();
  expect(btn('두 방식 실행 중…').disabled).toBe(true);
  await tap('C17 비교'); await act(async()=>finish(sample()));
  expect(table()).toBeNull();
  expect(lab().textContent).toContain('C17 실행 비교');
});
it('다른 작업 중에는 요청하지 않는다',async()=>{
  await render(true); await compare();
  expect(runPractice).not.toHaveBeenCalled();
  await render(false); await compare();
  expect(read()[0]).toBe(3);
});
it.each(['stop','failed','reject','missing','truncated','mismatch'])('재실행 실패 때 낡은 표를 없애고 재시도한다 · %s',async kind=>{
  await compare();
  if(kind==='reject') runPractice.mockRejectedValueOnce(new Error('worker'));
  else runPractice.mockResolvedValueOnce(kind==='stop'?undefined:{...sample(),ok:kind!=='failed',
    truncated:kind==='truncated',steps:kind==='missing'?[]:sample('python',kind==='mismatch'?3:4).steps});
  await tap('빈 표로 다시 실행');
  expect(lab().querySelector('[role=alert]')).not.toBeNull();
  expect(table()).toBeNull();
  await compare();
  expect(read()[0]).toBe(3);
});
