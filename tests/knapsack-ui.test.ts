// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { bagCode, parseBag } from '../src/learning/knapsack';

const runPractice=vi.fn(), copy=vi.fn();
let root:Root, host:HTMLDivElement;
const lab=()=>host.querySelector<HTMLElement>('section[aria-label="0/1 배낭 선택 비교"]')!;
const btn=(s:string)=>[...host.querySelectorAll('button')].find(b=>b.textContent?.trim()===s || b.getAttribute('aria-label')===s)!;
const click=(s:string)=>act(async()=>btn(s).click());
const cell=(i:number,c:number)=>lab().querySelector<HTMLButtonElement>(`button[aria-label^="dp[${i}][${c}] "]`)!;
const jump=(i:number,c:number)=>act(async()=>cell(i,c).click());
const input=()=>host.querySelector<HTMLInputElement>('input[aria-label^="배낭 용량"]')!;
function render(busy=false){
  return act(async()=>root.render(React.createElement(LearningPanel,{
    topicId:'algo-dp', isFullscreen:false, onToggleFullscreen:vi.fn(),onSelectTopic:vi.fn(),
    onCopyToEditor:copy, runPractice,busy,
  })));
}
async function apply(raw:string){
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input(),raw);
    input().dispatchEvent(new Event('input',{bubbles:true}));
  });
  await click('적용');
}
// 한 칸짜리 모의 기록으로 판정과 화면의 연결을 확인한다. 실제 워커 검사는 knapsack.test.ts에 둔다.
function sample(){
  const frame=(raw:number)=>({id:'main',functionName:'<전역>',locals:[
    ...Object.entries({i:1,c:0,n:1,cap:0,w:0,v:8,skip:0,take:8}).map(([name,x])=>({name,value:{kind:'primitive',type:'int',display:String(x)}})),
    {name:'dp',value:{kind:'array',items:[0,raw].map(value=>({items:[{raw:value}]}))}},
  ]});
  const steps=[12,13,10,16].map((line,k)=>({line,event:k===3?'return':'line',functionName:'<전역>',frames:[frame(k>=2?8:0)]}));
  return {ok:true,language:'python',isRealExecution:true,exitCode:0,steps};
}
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  runPractice.mockReset().mockResolvedValue(sample());
  copy.mockClear();
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
  await render();
});
afterEach(async()=>{await act(async()=>root.unmount()); host.remove(); vi.unstubAllGlobals();});

it('계산 전의 점과 0을 구분하고 선택한 두 참조와 최적 조합을 표시한다',async()=>{
  expect(cell(1,0).textContent).toBe('·');
  await jump(1,0);
  expect(cell(1,0).textContent).toBe('0');
  expect(lab().textContent).toContain('불가');
  await click('최적 조합 보기');
  expect(cell(3,7).getAttribute('aria-label')).toBe('dp[3][7] 9 · A');
  expect(cell(3,2).getAttribute('aria-label')).toBe('dp[3][2] 3 · B');
  expect(cell(4,7).getAttribute('aria-pressed')).toBe('true');
  expect(lab().textContent).toContain('3 + 8 = 11');
  expect(lab().textContent).toContain('최적 조합 · #1 + #4');
  expect(lab().textContent).toContain('총 무게 7 / 7 · 최대 가치 11');
  await click('처음으로');
  expect(cell(4,7).textContent).toBe('·');
  expect(runPractice).not.toHaveBeenCalled();
});
it('동점과 담기 불가, 가치가 더 작은 경우를 구분한다',async()=>{
  await apply('cap 3 | 2:5,2:5,3:2');
  await jump(2,2);
  expect(lab().textContent).toContain('선택 · 동점');
  expect(lab().textContent).toContain('이 칸의 조합 · #1');
  await click('마지막 단계');
  expect(lab().textContent).toContain('최적 조합 · #1');
  expect(host.textContent).toContain('담지 않을 때의 가치가 더');
  await click('이전 단계');
  expect(lab().textContent).toContain('불가');
  await click('다음 단계');
  expect(cell(3,3).getAttribute('aria-pressed')).toBe('true');
});
it('무게 0은 두 후보가 같은 칸을 읽어도 한 번만 담는다',async()=>{
  await apply('cap 0 | 0:8,0:3');
  await click('최적 조합 보기');
  expect(cell(1,0).getAttribute('aria-label')).toContain('A·B');
  expect(lab().textContent).toContain('총 무게 0 / 0 · 최대 가치 11');
});
it.each(['python','c'] as const)('%s에서 적용한 입력으로 예제를 복사한다',async lang=>{
  const raw='cap 4 | 1:7, 4:5';
  await apply(raw);
  if(lang==='c') await click('C17 배낭');
  await click('편집기로 복사하여 실행');
  expect(copy).toHaveBeenCalledWith(bagCode(parseBag(raw)!,lang),lang,lang==='python'?'dp.py':'dp.c');
});
it.each(['cap -2 | 1:2','cap 11 | 1:2','cap 2 | 3:a','1:1,2:2,3:3,4:4,5:5,6:6,7:7'])('잘못된 입력은 기존 칸을 유지한다 · %s',async raw=>{
  await jump(2,4);
  await apply(raw);
  expect(host.querySelector('[role=alert]')).not.toBeNull();
  expect(cell(2,4).getAttribute('aria-pressed')).toBe('true');
});
it('실행 대조 결과를 이동 중 유지하고 언어 변경 후 지운다',async()=>{
  await apply('cap 0 | 0:8');
  await click('실행해서 대조');
  expect(runPractice).toHaveBeenCalledWith('python',bagCode(parseBag('cap 0 | 0:8')!,'python'));
  await click('최적 조합 보기');
  expect(lab().querySelector('[role=status]')?.textContent).toContain('1칸 일치 · 최대 가치 8');
  await click('C17 예제');
  expect(lab().querySelector('[role=status]')).toBeNull();
  expect(cell(1,0).getAttribute('aria-pressed')).toBe('true');
  expect(copy).not.toHaveBeenCalled();
});
it('다른 작업을 방해하지 않고 입력 변경 전의 응답을 무시한다',async()=>{
  await apply('cap 0 | 0:8');
  await render(true); await click('실행해서 대조');
  expect(runPractice).not.toHaveBeenCalled();
  await render(false);
  let finish!:(trace:unknown)=>void;
  runPractice.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await click('실행해서 대조');
  expect(btn('대조 중…').disabled).toBe(true);
  await apply('cap 2 | 1:3');
  await act(async()=>finish(sample()));
  expect(lab().querySelector('[role=status]')).toBeNull();
});
it.each(['stop','truncated','empty','failed','reject'])('실행 실패 후 기존 표를 유지하고 다시 대조한다 · %s',async kind=>{
  await apply('cap 0 | 0:8');
  await jump(1,0); await click('실행해서 대조');
  if(kind==='reject') runPractice.mockRejectedValueOnce(new Error('worker'));
  else runPractice.mockResolvedValueOnce(kind==='stop'?undefined:{...sample(),truncated:kind==='truncated',ok:kind!=='failed',
    steps:kind==='empty'?[]:sample().steps});
  await click('다시 대조');
  expect(lab().querySelector('[role=status]')).toBeNull();
  expect(lab().querySelector('[role=alert]')).not.toBeNull();
  expect(cell(1,0).textContent).toBe('8');
  await click('실행해서 대조');
  expect(lab().querySelector('[role=status]')).not.toBeNull();
});

import { compactCode } from '../src/learning/knapsackSpace';
const space=()=>host.querySelector<HTMLElement>('section[aria-label="배낭 선택 예측과 공간 비교"]')!;
const answerButton=(take:boolean)=>[...space().querySelectorAll('button')].find(b=>b.textContent?.startsWith(take?'B ·':'A ·'))!;
const choose=(take:boolean)=>act(async()=>answerButton(take).click());
const status=()=>space().querySelector('[role=status]');
const select=()=>space().querySelector('select')!;
function compactSample(){
  const trace=sample();
  for(const step of trace.steps) {
    const dp=step.frames[0].locals.at(-1)!.value as any;
    dp.items=dp.items[1].items;
  }
  return trace;
}
it('표와 배열의 저장 칸을 구분하고 처음에는 답과 실행 결과를 감춘다',async()=>{
  expect(space().textContent).toContain('5 × 8 = 40칸');
  expect(space().textContent).toContain('8칸 · 32칸 절약');
  expect(space().querySelector('tbody')?.textContent).toContain('?');
  expect(select().options).toHaveLength(32);
  expect(select().options[0].text).toBe('물건 #1 · 용량 7');
  expect(btn('이전 예측').disabled).toBe(true);
  expect(btn('실행해서 비교').disabled).toBe(true);
  expect(status()).toBeNull();
  expect(runPractice).not.toHaveBeenCalled();
});
it('예측 이동은 답을 보존하고 기존 표의 이동과 독립적이다',async()=>{
  await jump(3,7);
  await choose(true); await click('다음 예측');
  expect(select().selectedOptions[0].text).toContain('용량 6');
  expect(answerButton(true).getAttribute('aria-pressed')).toBe('false');
  await choose(false); await click('이전 예측');
  expect(answerButton(true).getAttribute('aria-pressed')).toBe('true');
  await click('다시 풀기');
  expect(btn('실행해서 비교').disabled).toBe(true);
  await click('다음 예측');
  expect(answerButton(false).getAttribute('aria-pressed')).toBe('true');
  expect(cell(3,7).getAttribute('aria-pressed')).toBe('true');
});
it('한 칸도 두 실행을 모두 검사하고 오답 수정은 같은 기록을 사용한다',async()=>{
  await apply('cap 0 | 0:8');
  expect(btn('다음 예측').disabled).toBe(true);
  expect(space().textContent).toContain('무게가 0');
  await choose(false);
  runPractice.mockResolvedValueOnce(sample()).mockResolvedValueOnce(compactSample());
  await click('실행해서 비교');
  expect(status()?.textContent).toContain('다시 생각해 보세요');
  expect(status()?.textContent).toContain('표의 최대 가치 8 · 배열의 최대 가치 8');
  expect(runPractice.mock.calls.map(args=>args[1])).toEqual([bagCode(parseBag('cap 0 | 0:8')!,'python'),compactCode(parseBag('cap 0 | 0:8')!,'python')]);
  await choose(true);
  expect(status()).toBeNull();
  await click('예측 확인');
  expect(status()?.textContent).toContain('정답 · B 담기 · dp[0] = 8');
  expect(runPractice).toHaveBeenCalledTimes(2);
  await click('다시 풀기');
  expect(status()).toBeNull();
  expect(copy).not.toHaveBeenCalled();
});
it.each(['python','c'] as const)('적용한 입력과 언어의 한 줄 예제를 별도 이름으로 복사 · %s',async lang=>{
  await apply('cap 1 | 2:5');
  if(lang==='c') await click('C17 공간 비교');
  await click('1차원 예제 편집기로 복사');
  expect(copy).toHaveBeenCalledWith(compactCode(parseBag('cap 1 | 2:5')!,lang),lang,lang==='c'?'dp-space.c':'dp-space.py');
});
it('잘못된 입력은 답을 유지하고 다른 언어와 새 입력은 답을 초기화한다',async()=>{
  await choose(false); await apply('cap -1 | 0:8');
  expect(answerButton(false).getAttribute('aria-pressed')).toBe('true');
  await click('C17 공간 비교');
  expect(btn('실행해서 비교').disabled).toBe(true);
  await choose(true); await apply('cap 1 | 2:5');
  expect(btn('실행해서 비교').disabled).toBe(true);
  expect(select().options).toHaveLength(2);
});
it('다른 작업 중에는 실행을 막고 이전 입력의 늦은 응답으로 두 번째 실행을 시작하지 않는다',async()=>{
  await apply('cap 0 | 0:8'); await choose(true);
  await render(true);await click('실행해서 비교');
  expect(runPractice).not.toHaveBeenCalled();
  await render(false);
  let finish!:(trace:unknown)=>void;
  runPractice.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await click('실행해서 비교');
  expect(btn('2차원 표 실행 중…').disabled).toBe(true);
  expect(select().disabled).toBe(true);
  await apply('cap 1 | 2:5');
  await act(async()=>finish(sample()));
  expect(status()).toBeNull();
  expect(runPractice).toHaveBeenCalledTimes(1);
});
for(const stage of [1,2])it.each(['stop','truncated','reject','failed','mismatch'])(
  stage+'번째 실행 실패 시 선택을 유지하고 재시도한다 · %s',async kind=>{
    await apply('cap 0 | 0:8'); await choose(true);
    if(stage===2)runPractice.mockResolvedValueOnce(sample());
    if(kind==='reject')runPractice.mockRejectedValueOnce(new Error('engine'));
    else runPractice.mockResolvedValueOnce(kind==='stop'?undefined:{...(stage===1?sample():compactSample()),
      truncated:kind==='truncated',ok:kind!=='failed',language:kind==='mismatch'?'c':'python'});
    await click('실행해서 비교');
    expect(runPractice).toHaveBeenCalledTimes(stage);
    expect(status()).toBeNull();
    expect(space().querySelector('[role=alert]')).not.toBeNull();
    expect(answerButton(true).getAttribute('aria-pressed')).toBe('true');
    runPractice.mockResolvedValueOnce(sample()).mockResolvedValueOnce(compactSample());
    await click('실행해서 비교');
    expect(status()?.textContent).toContain('정답');
    expect(space().querySelector('[role=alert]')).toBeNull();
  });

import { emptyNotebook, type Notebook } from '../src/learning/review';
import { emptyProgress } from '../src/learning/progress';

it.each(['같은 실행 기록','오답 노트'])('배낭 선택을 %s에서 바로잡으면 원래 오답을 해결한다',async mode=>{
  let book: Notebook, show = () => {};
  function Panel() {
    const [state,setNotebook] = React.useState(emptyNotebook), [enter,setEnter] = React.useState<'notes'>(); show = () => setEnter('notes');
    book = state;
    return React.createElement(LearningPanel,{
      topicId:'algo-dp',isFullscreen:false,onToggleFullscreen:vi.fn(),onSelectTopic:vi.fn(),
      onCopyToEditor:copy,runPractice,busy:false,notebook:state,setNotebook,progress:emptyProgress,setProgress:vi.fn(),enter,onEntered:()=>setEnter(undefined),
    });
  }
  await act(async()=>root.render(React.createElement(Panel)));
  await apply('cap 0 | 0:8');
  await choose(false);
  runPractice.mockResolvedValueOnce(sample()).mockResolvedValueOnce(compactSample());
  await click('실행해서 비교');
  expect(book!.entries[0]).toMatchObject({problem:{kind:'bag',index:0,input:'cap 0 | 0:8'},answers:['A · 담지 않기']});
  if (mode==='오답 노트') {
    await apply('cap 3 | 1:7');
    await act(async()=>show());
    await click('다시 풀기');
    expect(select().disabled).toBe(true);
    runPractice.mockResolvedValueOnce(sample()).mockResolvedValueOnce(compactSample());
    await choose(true);
    await click('실행해서 비교');
    expect(runPractice.mock.calls.slice(2)).toEqual(runPractice.mock.calls.slice(0,2));
    expect(input().value).toBe('cap 3 | 1:7');
  } else {
    await choose(true);
    await click('예측 확인');
    expect(runPractice).toHaveBeenCalledTimes(2);
  }
  expect(book!.entries[0].solvedAt).toBeTruthy();
});
