// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { tabulationCode } from '../src/learning/fibTabulation';

const runPractice = vi.fn();
const copy = vi.fn();
let root: Root;
let host: HTMLDivElement;
const lab = () => host.querySelector<HTMLElement>('section[aria-label="상향식 표 비교"]')!;
const btn = (label:string) => [...host.querySelectorAll('button')].find(b=>b.textContent?.trim()===label)!;
const tap = (label:string) => act(async()=>btn(label).click());
const compare = () => tap('표 채우기 실행');
const cells = () => [...lab().querySelectorAll('[role=group]')].map(el=>el.getAttribute('aria-label'));
const status = () => lab().querySelector('[role=status]');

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
function sample(language:'python'|'c'='python',n=4) {
  const lines=tabulationCode(n,language).split('\n');
  const at=(start:string)=>lines.findIndex(l=>l.trim().startsWith(start))+1;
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
    const line=at(cached?'return memo[n]':'return result');
    stack.pop();
    steps.push({event:'return',functionName,line,globals:globals(),frames:[...stack,{...frame,returnValue:value(result)}]});
    return result;
  }
  visit(n,'fib_memo');
  const slots=Array(8).fill(-1);
  function record(event:string,line:number,i=0) {
    const locals=[{name:'n',value:value(n)},{name:'i',value:value(i)},
      {name:'dp',value:{kind:'array',items:slots.map(raw=>({raw}))}}];
    steps.push({event,line,functionName:'fib_table',frames:[{
      id:'table',functionName:'fib_table',parameterNames:['n'],locals,
      returnValue:event==='return'?value(slots[n]):undefined,
    }]});
  }
  record('call',at('def fib_table')||at('int fib_table'));
  record('line',at('for '));
  for(let i=0;i<=n;i++) {
    const line=at(i<2?'dp[i] = i':'dp[i] = dp');
    if(language==='python') record('line',line,i);
    slots[i]=i<2?i:slots[i-1]+slots[i-2];
    record('line',language==='python'?at('for '):line,i);
  }
  record('return',at('return dp[n]'));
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

it.each(['python','c'] as const)('%s 내장 코드를 한 번 실행해 저장 순서와 최종값을 표시한다',async lang=>{
  if(lang==='c') await tap('C17 표 비교');
  expect(status()).toBeNull();
  runPractice.mockResolvedValueOnce(sample(lang));
  await compare();
  expect(runPractice).toHaveBeenCalledTimes(1);
  expect(runPractice).toHaveBeenCalledWith(lang,tabulationCode(4,lang));
  expect(status()?.textContent).toContain('메모이제이션 3 / 상향식 3');
  expect(lab().textContent).toContain('1→0→2→3→4');
  expect(lab().textContent).toContain('0→1→2→3→4');
  expect(lab().textContent).toContain('행 대입');
  expect(lab().textContent).toContain('행 반환');
  expect(copy).not.toHaveBeenCalled();
});
it('값 0과 빈 칸을 구분하고 앞뒤로 이동해도 원래 표를 유지한다',async()=>{
  await compare();
  const first=cells();
  expect(first.slice(0,2)).toEqual(['0번 칸 비어 있음','1번 칸 1']);
  expect(first.slice(8,10)).toEqual(['0번 칸 0','1번 칸 비어 있음']);
  expect(btn('이전 저장').disabled).toBe(true);
  await tap('다음 저장');
  expect(cells().slice(0,8)).toEqual(cells().slice(8));
  await tap('이전 저장');
  expect(cells()).toEqual(first);
});
it.each([0,1,2,3,7])('fib(%i)에서 첫 저장만 세고 마지막 합과 이동 경계를 확인한다',async n=>{
  await apply('fib '+n);
  runPractice.mockResolvedValueOnce(sample('python',n));
  await compare();
  for(let i=0;i<n;i++) await tap('다음 저장');
  expect(btn('다음 저장').disabled).toBe(true);
  expect(lab().textContent).toContain('저장 '+(n+1)+' / '+(n+1));
  if(n===1) {
    expect(lab().textContent).toContain('저장 완료');
    expect(cells()[0]).toBe('0번 칸 비어 있음');
    expect(cells()[8]).toBe('0번 칸 0');
  } else expect(cells().slice(0,8)).toEqual(cells().slice(8));
  if(n===0) expect(status()?.textContent).toContain('0번 칸만');
  if(n===7) expect(lab().textContent).toContain('8 + 5 = 13');
});
it('재실행은 첫 저장부터 보여주고 유효한 입력과 언어 변경 시 초기화한다',async()=>{
  await compare(); await tap('다음 저장'); await tap('표 다시 채우기');
  expect(lab().textContent).toContain('저장 1 / 5');
  await apply('fib 8');
  expect(status()).not.toBeNull();
  await tap('C17 예제');
  expect(status()).toBeNull();
  expect(lab().textContent).toContain('int fib_table');
  runPractice.mockResolvedValueOnce(sample('c'));
  await compare(); await apply('fib 6');
  expect(status()).toBeNull();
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
  expect(btn('표 채우는 중…').disabled).toBe(true);
  await tap('C17 표 비교'); await act(async()=>finish(sample()));
  expect(status()).toBeNull();
  expect(lab().textContent).toContain('C17 실행 비교');
});
it('다른 작업 중에는 요청하지 않는다',async()=>{
  await render(true); await compare();
  expect(runPractice).not.toHaveBeenCalled();
  await render(false); await compare();
  expect(cells()).toHaveLength(16);
});
it.each(['stop','failed','reject','missing','truncated','mismatch'])('재실행 실패 때 낡은 표를 없애고 재시도한다 · %s',async kind=>{
  await compare();
  if(kind==='reject') runPractice.mockRejectedValueOnce(new Error('worker'));
  else runPractice.mockResolvedValueOnce(kind==='stop'?undefined:{...sample(),ok:kind!=='failed',
    truncated:kind==='truncated',steps:kind==='missing'?[]:sample('python',kind==='mismatch'?3:4).steps});
  await tap('표 다시 채우기');
  expect(lab().querySelector('[role=alert]')).not.toBeNull();
  expect(status()).toBeNull();
  await compare();
  expect(cells()).toHaveLength(16);
});
