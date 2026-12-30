// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { jumpPart } from './hub-tools';
import { LearningPanel } from '../src/components/LearningPanel';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
import { syncThemeColor } from '../src/utils/pwa';

let root:Root, host:HTMLDivElement;
const copy=vi.fn(), run=vi.fn(), trace=vi.fn();
const field=()=>host.querySelector<HTMLInputElement>('.learning-input input')!;
const slider=()=>host.querySelector<HTMLInputElement>('[aria-label="학습 단계 이동"]')!;
const btn=(name:string)=>[...host.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===name||b.textContent?.trim()===name)!;
const click=(name:string)=>act(async()=>btn(name).click());
const select=(name:string,value:string)=>act(async()=>{
  const menu=host.querySelector<HTMLSelectElement>('select[aria-label="'+name+'"]')!;
  menu.value=value;
  menu.dispatchEvent(new Event('change',{bubbles:true}));
});
async function key(el:HTMLElement,key:string,options:KeyboardEventInit={}) {
  const e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true,key,...options});
  await act(async()=>{el.dispatchEvent(e);});
  return e.defaultPrevented;
}
const setValue=(input:HTMLInputElement,value:string)=>act(async()=>{
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value);
  input.dispatchEvent(new Event('input',{bubbles:true}));
});
const seek=(n:number)=>setValue(slider(),String(n));
const type=(s:string)=>setValue(field(),s);
const idx=()=>Number(slider().value);
function Harness({initial,busy,away}:{initial:string;busy:boolean;away?:boolean}){
  const [topicId,setTopic]=React.useState(initial);
  const [full,setFull]=React.useState(false);
  return React.createElement(LearningPanel,{
    topicId, isFullscreen:full, onSelectTopic:setTopic, onToggleFullscreen:()=>setFull(!full),
    runPractice:trace,runPracticeOutput:run,onCopyToEditor:copy,busy,cover:away?'목록':undefined,
  });
}
const render=(initial='algo-bubble-sort',busy=false,away=false)=>act(async()=>root.render(React.createElement(Harness,{initial,busy,away})));
beforeEach(()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  syncThemeColor('dark');
  host.remove();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each(ALL_LEARNING_TOPICS)('$id · 240px 패널에서 단계 범위와 조작, 테마 전환 후 값',async topic=>{
  host.style.width='240px';
  await render(topic.id);
  const steps=generateLearningSteps(topic.id,topic.defaultInput);
  const last=steps.length-1;
  expect(field().labels?.[0].textContent).toBe(topic.inputLabel);
  expect(field().value).toBe(topic.defaultInput);
  expect(slider().max).toBe(String(last));
  expect(btn('이전 단계').disabled).toBe(true);
  await click('다음 단계');
  expect(idx()).toBe(Math.min(1,last));
  await key(slider(),'End');
  expect(idx()).toBe(last);
  expect(btn('다음 단계').disabled).toBe(true);
  expect(slider().getAttribute('aria-valuetext')).toBe('전체 '+steps.length+'단계 중 '+steps.length+'단계');
  syncThemeColor('light');
  await render(topic.id);
  expect(idx()).toBe(last);
  expect(field().value).toBe(topic.defaultInput);
  expect(host.textContent).toContain(steps[last].description);
  await key(slider(),'Home');
  expect(idx()).toBe(0);
  expect(copy).not.toHaveBeenCalled();
  expect(run).not.toHaveBeenCalled();
  expect(trace).not.toHaveBeenCalled();
});

it.each([
  ['overview','h3'],['steps','[aria-label="학습 단계 그림"]'],
  ['efficiency','details.border-b[class*=sky]'],['code','[aria-label="예제 코드"]'],['practice','h4[tabindex="-1"]'],
])('이동 단추로 %s에 초점을 옮기고 단계와 미적용 입력을 유지한다',async(value,selector)=>{
  await render();
  await seek(2);
  await type('3, 2, 1');
  const target=host.querySelector<HTMLElement>(selector)!;
  target.scrollIntoView=vi.fn();
  await jumpPart(host,value);
  expect(document.activeElement).toBe(target);
  expect(target.scrollIntoView).toHaveBeenCalledOnce();
  expect(idx()).toBe(2);
  expect(field().value).toBe('3, 2, 1');
  expect(host.querySelector('[data-help=learn-jump] [aria-current]')!.getAttribute('data-part')).toBe(value);
});
it.each([{isComposing:true},{keyCode:229},{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{repeat:true}])(
  '조합 중이거나 변형된 Enter는 적용하지 않는다 · %j',async flags=>{
    await render();
    await seek(2);
    await type('7');
    const old=slider().max;
    const prevented=await key(field(),'Enter',flags);
    expect(slider().max).toBe(old);
    expect(idx()).toBe(2);
    expect(host.textContent).toContain('아직 적용하지');
    if ('ctrlKey' in flags || 'metaKey' in flags) expect(prevented).toBe(true);
    await key(field(),'Enter');
    expect(idx()).toBe(0);
    expect(slider().max).toBe(String(generateLearningSteps('algo-bubble-sort','7').length-1));
  });
it('유효하지 않은 입력 뒤 Esc는 이전 적용값과 단계를 복원한다',async()=>{
  await render();
  await type('4,2,3');
  await click('적용');
  await seek(2);
  await type('4,,2');
  await key(field(),'Enter');
  expect(field().getAttribute('aria-invalid')).toBe('true');
  expect(host.querySelector('[role=alert]')).toBeTruthy();
  expect(await key(field(),'Escape')).toBe(true);
  expect(field().value).toBe('4,2,3');
  expect(idx()).toBe(2);
  expect(field().getAttribute('aria-invalid')).toBe('false');
  expect(host.querySelector('[role=alert]')).toBeNull();
});
it('엔진이 바쁠 때 Esc는 전역 실행 중단에 남긴다',async()=>{
  await render('algo-bubble-sort',true);
  await type('4,1');
  expect(await key(field(),'Escape')).toBe(false);
  expect(field().value).toBe('4,1');
});
it('재생 중 키 반복으로 토글되지 않고 수동 이동으로 타이머를 정지한다',async()=>{
  vi.useFakeTimers();
  await render();
  await select('애니메이션 속도','150');
  await key(slider(),' ');
  await key(slider(),' ',{repeat:true});
  await act(async()=>{vi.advanceTimersByTime(150);});
  expect(idx()).toBe(1);
  await key(slider(),'ArrowRight');
  await act(async()=>{vi.advanceTimersByTime(1500);});
  expect(idx()).toBe(2);
  expect(btn('재생')).toBeTruthy();
  await key(slider(),'ArrowLeft');
  expect(idx()).toBe(1);
  await key(btn('재생'),'End');
  expect(idx()).toBe(Number(slider().max));
  await click('재생');
  expect(idx()).toBe(0);
  await click('일시정지');
  expect(btn('재생')).toBeTruthy();
});
it.each(['input','slider','menu','away'])('재생 중 %s 조작은 자동 이동을 멈춘다',async mode=>{
  vi.useFakeTimers();
  await render();
  await click('재생');
  if (mode==='input') await type('3,1');
  if (mode==='slider') await seek(3);
  if (mode==='menu') await jumpPart(host,'code');
  if (mode==='away') await render('algo-bubble-sort',false,true);
  await act(async()=>{vi.advanceTimersByTime(1000);});
  expect(idx()).toBe(mode==='slider'?3:0);
  expect(btn('재생')).toBeTruthy();
});
it.each(['ArrowLeft','ArrowRight','Home','End',' '])('입력칸과 속도 선택기의 %s 키를 가로채지 않는다',async k=>{
  await render();
  await seek(2);
  expect(await key(field(),k)).toBe(false);
  expect(await key(host.querySelector('select[aria-label="애니메이션 속도"]')!,k)).toBe(false);
  expect(await key(slider(),k,{ctrlKey:true})).toBe(false);
  expect(idx()).toBe(2);
});
it('전체 화면, 테마와 언어 전환을 거쳐도 선택한 단계와 힌트가 남는다',async()=>{
  await render();
  await click('힌트 보기');
  await click('C17 예제');
  await seek(3);
  await click('학습 패널 전체 화면');
  syncThemeColor('light');
  await click('전체 화면 종료');
  expect(idx()).toBe(3);
  expect(btn('C17 예제').getAttribute('aria-pressed')).toBe('true');
  expect(btn('힌트 숨기기').getAttribute('aria-expanded')).toBe('true');
  await click('편집기로 복사하여 실행');
  expect(copy.mock.calls[0][1]).toBe('c');
});
it('주제가 바뀌면 재생을 멈추고 새 입력과 첫 단계를 표시한다',async()=>{
  await render();
  await seek(3);
  await click('재생');
  await select('학습 주제 선택','algo-bfs');
  expect(idx()).toBe(0);
  expect(btn('재생')).toBeTruthy();
  expect(field().value).toContain('start 0');
});
it('터치로 슬라이더를 누른 순간 멈추고 선택한 위치를 유지한다',async()=>{
  vi.useFakeTimers();
  await render();
  await click('재생');
  await act(async()=>{
    const e=new Event('pointerdown',{bubbles:true});
    Object.defineProperty(e,'pointerType',{value:'touch'});
    slider().dispatchEvent(e);
  });
  expect(btn('재생')).toBeTruthy();
  await seek(4);
  await act(async()=>{vi.advanceTimersByTime(2000);});
  expect(idx()).toBe(4);
});
it('재귀 예측에서 입력한 답과 선택 언어를 테마 전환 후에도 유지한다',async()=>{
  await render('algo-recursion');
  await click('두 갈래 · fib(4)');
  await click('C17 예측');
  const region=host.querySelector<HTMLElement>('section[aria-label="피보나치 예측"]')!;
  await act(async()=>region.closest('details')!.querySelector('summary')!.click());
  const answer=region.querySelector<HTMLInputElement>('input[type=text]')!;
  await setValue(answer,'2');
  syncThemeColor('light');
  await render('algo-recursion');
  expect(answer.isConnected).toBe(true);
  expect(answer.value).toBe('2');
  expect(btn('C17 예측').getAttribute('aria-pressed')).toBe('true');
  expect(await key(answer,'Enter',{ctrlKey:true})).toBe(true);
  expect(trace).not.toHaveBeenCalled();
});
