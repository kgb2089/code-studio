// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { fibSpaceCode } from '../src/learning/fibSpace';

const runPractice = vi.fn();
const copy = vi.fn();
let root: Root;
let host: HTMLDivElement;
const lab = () => host.querySelector<HTMLElement>('section[aria-label="피보나치 저장 공간 비교"]')!;
const btn = (label:string) => [...host.querySelectorAll('button')].find(b=>b.textContent?.trim()===label)!;
const tap = (label:string) => act(async()=>btn(label).click());
const compare = () => tap('공간 비교 실행');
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

// 화면 검사용 모의 기록이다. 실제 행과 변수는 fib-space.test.ts에서 워커로 확인한다.
function sample(language:'python'|'c'='python', n=4) {
  const py=language==='python';
  const steps:unknown[]=[];
  const slots=Array(n+1).fill(-1);
  const value=(v:number)=>({kind:'primitive',type:'int',display:String(v)});
  const vars:Record<string,number>={n};
  let functionName='fib_table';
  function record(event:string,line:number,result?:number) {
    const locals:unknown[]=Object.entries(vars).map(([name,v])=>({name,value:value(v)}));
    if(functionName==='fib_table' && event!=='call')
      locals.push({name:'dp',value:{kind:'array',items:slots.map(raw=>({raw}))}});
    steps.push({event,line,functionName,frames:[{
      id:functionName,functionName,parameterNames:['n'],locals,
      returnValue:result===undefined?undefined:value(result),
    }]});
  }
  record('call',py?1:3);
  record('line',py?3:4);
  for(let i=0;i<=n;i++) {
    vars.i=i;
    if(py) record('line',i<2?5:7);
    slots[i]=i<2?i:slots[i-1]+slots[i-2];
    record('line',py?3:i<2?8:10);
  }
  record('return',py?8:13,slots[n]);
  functionName='fib_pair';
  delete vars.i;
  record('call',py?10:16);
  if(py) record('line',11);
  vars.prev=0;
  record('line',py?12:17);
  if(n>0) {
    if(py) record('line',14);
    vars.curr=1;
    record('line',py?15:21);
    for(let i=2;i<=n;i++) {
      vars.i=i;
      if(py) record('line',16);
      vars.total=vars.prev+vars.curr;
      record('line',py?17:24);
      vars.prev=vars.curr;
      record('line',py?18:25);
      vars.curr=vars.total;
      record('line',py?15:26);
    }
  }
  record('return',py?(n?19:13):(n?28:19),slots[n]);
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


it.each(['python','c'] as const)('%s 내장 실행과 한 단계씩 왕복하는 두 방식',async lang=>{
  if(lang==='c') await tap('C17 공간 비교');
  runPractice.mockResolvedValueOnce(sample(lang));
  expect(status()).toBeNull();
  await compare();
  expect(runPractice).toHaveBeenCalledWith(lang,fibSpaceCode(4,lang));
  expect(status()?.textContent).toContain('최종값 · 전체 표 3 / 직전 두 항 3');
  expect(status()?.textContent).toContain('전체 표 5개 / 직전 두 항 2개');
  const first=cells();
  expect(first.slice(0,2)).toEqual(['dp[0] 0','dp[1] 빈 칸']);
  expect(btn('이전 갱신').disabled).toBe(true);
  expect(lab().textContent).toContain('아직 없음');
  await tap('다음 갱신');
  expect(lab().textContent).toContain('currfib(1) = 1');
  await tap('다음 갱신');
  expect(lab().textContent).toContain('prevfib(1) = 1');
  expect(lab().textContent).toContain('currfib(2) = 1');
  expect(lab().textContent).toContain('total = 0 + 1 = 1');
  await tap('이전 갱신'); await tap('이전 갱신');
  expect(cells()).toEqual(first);
  expect(runPractice).toHaveBeenCalledTimes(1);
  expect(copy).not.toHaveBeenCalled();
});
it.each([0,1,2,3,4,5,6,7])('fib(%i)에서 갱신별 항 수와 마지막 값',async n=>{
  await apply('fib '+n);
  runPractice.mockResolvedValueOnce(sample('python',n));
  await compare();
  for(let i=0;i<=n;i++) {
    expect(lab().textContent).toContain('전체 표 · '+(i+1)+'개 유지');
    expect(lab().textContent).toContain('직전 두 항 · '+Math.min(i+1,2)+'개 유지');
    expect(cells()).toHaveLength(n+1);
    if(i<n) await tap('다음 갱신');
  }
  expect(btn('다음 갱신').disabled).toBe(true);
  expect(lab().textContent).toContain('갱신 '+(n+1)+' / '+(n+1));
  if(n===0) expect(status()?.textContent).toContain('전체 표 1개 / 직전 두 항 1개');
  if(n===7) expect(lab().textContent).toContain('5 + 8 = 13');
});
it('재실행은 첫 갱신부터 보여주고 유효한 입력과 언어 변경 시 초기화한다',async()=>{
  await compare(); await tap('다음 갱신'); await tap('공간 비교 다시 실행');
  expect(lab().textContent).toContain('갱신 1 / 5');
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
  expect(btn('공간 비교 중…').disabled).toBe(true);
  await tap('C17 공간 비교'); await act(async()=>finish(sample()));
  expect(status()).toBeNull();
  expect(lab().textContent).toContain('C17 실행 비교');
});
it('다른 작업 중에는 요청하지 않는다',async()=>{
  await render(true); await compare();
  expect(runPractice).not.toHaveBeenCalled();
  await render(false); await compare();
  expect(cells()).toHaveLength(5);
});
it.each(['stop','failed','reject','missing','truncated','mismatch'])('재실행 실패 때 낡은 표를 없애고 재시도한다 · %s',async kind=>{
  await compare();
  if(kind==='reject') runPractice.mockRejectedValueOnce(new Error('worker'));
  else runPractice.mockResolvedValueOnce(kind==='stop'?undefined:{...sample(),ok:kind!=='failed',
    truncated:kind==='truncated',steps:kind==='missing'?[]:sample('python',kind==='mismatch'?3:4).steps});
  await tap('공간 비교 다시 실행');
  expect(lab().querySelector('[role=alert]')).not.toBeNull();
  expect(status()).toBeNull();
  await compare();
  expect(cells()).toHaveLength(5);
});

// 29단계에서 추가한 학습 화면. 28단계의 모의 실행 기록으로 두 실습의 독립성도 확인한다.
const quiz=()=>host.querySelector<HTMLElement>('section[aria-label="피보나치 갱신 예측"]')!;
const fields=()=>[...quiz().querySelectorAll('input')];
const submit=()=>quiz().querySelector<HTMLButtonElement>('button[type=submit]')!;
const grade=()=>act(async()=>submit().click());
const fillAnswers=(...answers:string[])=>act(async()=>{
  fields().forEach((field,i)=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(field,answers[i]??'');
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
});
const result=()=>quiz().querySelector('[role=status]');

it.each(['python','c'] as const)('%s fib(5)에서 마지막 갱신을 예측하고 세 답과 해설을 확인한다',async lang=>{
  await apply('fib 5');
  if(lang==='c') await tap('C17 갱신 예측');
  quiz().closest('details')!.open=true;
  expect(btn('이전 문제').disabled).toBe(true);
  for(let j=0;j<3;j++) await tap('다음 문제');
  expect(btn('다음 문제').disabled).toBe(true);
  expect(quiz().textContent).toContain('prev = 2');
  expect(quiz().textContent).toContain('curr = 3');
  expect(result()).toBeNull();
  await fillAnswers('5','3','5');
  runPractice.mockResolvedValueOnce(sample(lang,5));
  await grade();
  expect(runPractice).toHaveBeenCalledWith(lang,fibSpaceCode(5,lang));
  expect(runPractice).toHaveBeenCalledTimes(1);
  expect(result()?.textContent).toContain('3 / 3 정답');
  expect(quiz().textContent).toContain('total = 2 + 3 = 5');
  expect(quiz().textContent).toContain('prev = fib(4) = 3');
  expect(quiz().textContent).toContain('curr = fib(5) = 5');
  expect(quiz().textContent).toContain(lang==='python'?'16~18행':'24~26행');
  expect(copy).not.toHaveBeenCalled();
});
it.each([0,1])('fib(%i)에서 초기화만 설명하고 가짜 문제를 만들지 않는다',async n=>{
  await apply('fib '+n);
  expect(quiz()).toBeNull();
  expect(host.textContent).toContain('반복이 없습니다');
  expect(runPractice).not.toHaveBeenCalled();
});
it.each([2,3,4,5,6,7])('fib(%i) 첫 문제부터 마지막까지 양방향으로 이동한다',async n=>{
  await apply('fib '+n);
  for(let i=2;i<=n;i++){
    expect(quiz().textContent).toContain('문제 '+(i-1)+' / '+(n-1));
    expect(quiz().textContent).toContain('갱신 전 · i = '+i);
    if(i<n) await tap('다음 문제');
  }
  expect(btn('다음 문제').disabled).toBe(true);
  for(let i=n;i>2;i--) await tap('이전 문제');
  expect(btn('이전 문제').disabled).toBe(true);
  expect(runPractice).not.toHaveBeenCalled();
});
it('같은 값의 두 항을 따로 채점하고 다시 풀 때 해당 답만 비운다',async()=>{
  await fillAnswers('0','1','1'); await grade();
  expect(result()?.textContent).toContain('2 / 3 정답');
  expect(result()?.querySelector('tbody tr')?.textContent).toContain('오답');
  expect(quiz().textContent).toContain('서로 다른 항');
  await tap('이 문제 다시 풀기');
  expect(result()).toBeNull();
  expect(fields().map(el=>el.value)).toEqual(['','','']);
  await fillAnswers('0','0','0'); await grade();
  expect(result()?.textContent).toContain('0 / 3 정답');
});
it('이동과 저장 공간 비교 후에도 작성한 답을 유지하고 채점 결과는 구분한다',async()=>{
  await fillAnswers('1','1','1'); await grade();
  await tap('다음 문제');
  expect(result()).toBeNull();
  await fillAnswers('2','1','2'); await compare();
  expect(status()).not.toBeNull();
  expect(fields().map(el=>el.value)).toEqual(['2','1','2']);
  await tap('이전 문제');
  expect(fields().map(el=>el.value)).toEqual(['1','1','1']);
  await grade();
  expect(status()).not.toBeNull();
  expect(result()?.textContent).toContain('3 / 3 정답');
});
it.each(['',' ','-1','123','0.5','a'])('유효하지 않은 예측 %s를 제출하지 않는다',async answer=>{
  await fillAnswers(answer,'1','1');
  expect(submit().disabled).toBe(true);
  if(answer) expect(fields()[0].getAttribute('aria-invalid')).toBe('true');
  await grade();
  expect(runPractice).not.toHaveBeenCalled();
});
it('유효하지 않은 적용은 답을 유지하고 입력이나 언어가 바뀌면 초기화한다',async()=>{
  await fillAnswers('1','1','1');
  await apply('fib 8');
  expect(fields()[0].value).toBe('1');
  await apply('fib 3');
  expect(fields()[0].value).toBe('');
  await fillAnswers('1','1','1'); await tap('C17 갱신 예측');
  expect(fields()[0].value).toBe('');
  await tap('단일 · 4!');
  expect(quiz()).toBeNull();
});
it('작업 중 실행·이동을 막고 언어 전환 전의 늦은 결과를 무시한다',async()=>{
  await render(true); await fillAnswers('1','1','1'); await grade();
  expect(runPractice).not.toHaveBeenCalled();
  await render(false);
  let finish!:(result:unknown)=>void;
  runPractice.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await grade();
  expect(submit().disabled).toBe(true);
  expect(btn('다음 문제').disabled).toBe(true);
  expect(fields().every(el=>el.disabled)).toBe(true);
  await tap('C17 갱신 예측');
  await act(async()=>finish(sample()));
  expect(result()).toBeNull();
  expect(quiz().textContent).toContain('C17 · fib(2)');
});
it.each(['stop','failed','reject','missing','truncated','mismatch'])('답을 유지하고 채점 재시도 · %s',async kind=>{
  await fillAnswers('1','1','1');
  if(kind==='reject') runPractice.mockRejectedValueOnce(new Error('worker'));
  else runPractice.mockResolvedValueOnce(kind==='stop'?undefined:{...sample(),ok:kind!=='failed',
    truncated:kind==='truncated',steps:kind==='missing'?[]:sample('python',kind==='mismatch'?3:4).steps});
  await grade();
  expect(result()).toBeNull();
  expect(quiz().querySelector('[role=alert]')).not.toBeNull();
  expect(fields().map(el=>el.value)).toEqual(['1','1','1']);
  await grade();
  expect(result()?.textContent).toContain('3 / 3 정답');
});

import { emptyNotebook, type Notebook } from '../src/learning/review';
import { emptyProgress } from '../src/learning/progress';

it.each(['python','c'] as const)('%s 갱신 중간 문제에서 틀린 항목을 표시하고 같은 반복에서 해결한다',async lang=>{
  let book: Notebook, show = () => {};
  function Panel() {
    const [state,setNotebook] = React.useState(emptyNotebook), [enter,setEnter] = React.useState<'notes'>(); show = () => setEnter('notes');
    book = state;
    return React.createElement(LearningPanel,{
      topicId:'algo-recursion',isFullscreen:false,onToggleFullscreen:vi.fn(),onSelectTopic:vi.fn(),
      onCopyToEditor:copy,runPractice,busy:false,notebook:state,setNotebook,progress:emptyProgress,setProgress:vi.fn(),enter,onEntered:()=>setEnter(undefined),
    });
  }
  await act(async()=>root.render(React.createElement(Panel)));
  await apply('fib 5');
  if (lang==='c') await tap('C17 갱신 예측');
  await tap('다음 문제');
  await fillAnswers('2','0','2');
  runPractice.mockResolvedValue(sample(lang,5));
  await grade();
  expect(book!.entries[0]).toMatchObject({problem:{kind:'update',lang,n:5,index:1},missed:[false,true,false]});
  await act(async()=>show());
  const box = host.querySelector('dialog')!;
  await act(async()=>box.querySelector<HTMLButtonElement>('[data-retry]')!.click());
  expect(box.querySelector('h4')!.textContent).toContain('fib(3)');
  await act(async()=>box.querySelectorAll('input').forEach((el,i)=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(el,['2','1','2'][i]);
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }));
  await act(async()=>box.querySelector<HTMLButtonElement>('button[type=submit]')!.click());
  expect(book!.entries[0].solvedAt).toBeTruthy();
  expect(runPractice.mock.calls[1]).toEqual(runPractice.mock.calls[0]);
});
