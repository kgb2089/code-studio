// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { sortCode } from '../src/learning/sortCode';
import { methods } from '../src/learning/sortComparison';

const run=vi.fn(), trace=vi.fn(), copy=vi.fn();
let root:Root, host:HTMLDivElement;
const lab=()=>host.querySelector<HTMLElement>('section[aria-label="정렬 연산 비교"]')!;
const btn=(s:string)=>[...host.querySelectorAll('button')].find(b=>b.textContent?.trim()===s || b.getAttribute('aria-label')===s)!;
const click=(s:string)=>act(async()=>btn(s).click());
const input=()=>host.querySelector<HTMLInputElement>('input[aria-label="정렬할 정수 배열"]')!;
const status=()=>lab().querySelector('[role=status]');
const summary=()=>[...lab().querySelectorAll('tbody tr')].map(row=>[...row.querySelectorAll('td')].map(cell=>Number(cell.textContent)));
const stdout='input 3 1 2\nbubble 3 2 0 1 2 3\nselection 3 2 0 1 2 3\ninsertion 3 0 2 1 2 3\nmerge 3 0 5 1 2 3\nquick 2 2 0 1 2 3\nheap 3 2 0 1 2 3\n';
const ok={language:'python',ok:true,exitCode:0,stdout};
function Harness({busy}:{busy:boolean}){
  const [topicId,setTopic]=React.useState('algo-bubble-sort');
  return React.createElement(LearningPanel,{
    topicId,isFullscreen:false,onToggleFullscreen:vi.fn(),onSelectTopic:setTopic,
    onCopyToEditor:copy,runPractice:trace,runPracticeOutput:run,busy,
  });
}
const render=(busy=false)=>act(async()=>root.render(React.createElement(Harness,{busy})));
async function apply(raw:string) {
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input(),raw);
    input().dispatchEvent(new Event('input',{bubbles:true}));
  });
  await click('적용');
}
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  run.mockReset().mockResolvedValue(ok);
  copy.mockReset();
  trace.mockReset();
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
  await render();
  await apply('3,1,2');
});
afterEach(async()=>{await act(async()=>root.unmount()); host.remove(); vi.unstubAllGlobals();});

it('세 가지 집계, 입력과 결과를 모두 표시한다',()=>{
  expect(summary()).toEqual([[3,2,0],[3,2,0],[3,0,2],[3,0,5],[2,2,0],[3,2,0]]);
  expect(lab().textContent).toContain('공통 입력 · 3, 1, 2');
  expect(lab().textContent).toContain('정렬 결과 · 1, 2, 3');
  expect(lab().textContent).toContain('최소 비교 2회 · 퀵');
  expect(run).not.toHaveBeenCalled();
});
it.each(methods)('%s 비교표의 주제 전환과 마지막 단계의 집계가 일치한다',async(name,title)=>{
  const row=summary()[methods.findIndex(m=>m[0]===name)];
  await click(title+' 정렬 단계 보기');
  expect(btn(title+' 정렬 단계 보기').getAttribute('aria-pressed')).toBe('true');
  expect(input().value).toBe('3,1,2');
  await click('마지막 단계');
  expect(host.textContent).toContain('비교 '+row[0]+'회교환 '+row[1]+'회이동 '+row[2]+'회');
  expect(lab().textContent).toContain('공통 입력 · 3, 1, 2');
});
it('순서 전환과 정렬 변경 후 원래 입력을 복구한다',async()=>{
  await click('오름차순');
  expect(summary()[4]).toEqual([3,0,0]);
  await click('퀵 정렬 단계 보기');
  await click('내림차순');
  expect(summary()[0]).toEqual([3,3,0]);
  await click('원래 순서');
  expect(input().value).toBe('3, 1, 2');
  expect(summary()[4]).toEqual([2,2,0]);
  await apply('-2 3 0 3');
  await click('내림차순');
  await click('원래 순서');
  expect(input().value).toBe('-2, 3, 0, 3');
});
it('일반 주제 메뉴 이동 시 새 주제의 기본값을 쓴다',async()=>{
  const menu=host.querySelector('select')!;
  await act(async()=>{menu.value='algo-heap-sort';menu.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(input().value).toBe('19, 36, 12, 45, 8, 27, 31');
  await act(async()=>{menu.value='algo-dp';menu.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(lab()).toBeNull();
});
it('한 원소는 연산이 없고 모든 막대가 유효하다',async()=>{
  await apply('0');
  expect(lab().textContent).toContain('최소 비교 0회 · 여섯 정렬 모두');
  expect(summary().flat().every(n=>n===0)).toBe(true);
  expect(lab().querySelectorAll('td span[style*="width: 0%"]')).toHaveLength(18);
});
it.each(['bad','3,,2','1,2,3,4,5,6,7,8,9,10,11,12,13','2147483648',''])('오류 시 배열과 실행 판정 유지 · %s',async raw=>{
  await click('여섯 정렬 실행');
  await apply(raw);
  expect(host.querySelector('[role=alert]')?.textContent).toContain('이전 배열');
  expect(status()?.textContent).toContain('실행 일치');
  expect(summary()[4]).toEqual([2,2,0]);
});
it.each(['python','c'] as const)('%s에서 실제 대조와 예제 복사, 언어 변경 시 판정 지우기',async lang=>{
  if(lang==='c') await click('C17 정렬');
  run.mockResolvedValueOnce({...ok,language:lang});
  await click('여섯 정렬 실행');
  expect(run).toHaveBeenCalledWith(lang,sortCode([3,1,2],lang));
  expect(trace).not.toHaveBeenCalled();
  expect(copy).not.toHaveBeenCalled();
  expect(status()?.textContent).toContain('정렬 결과 6개와 연산 횟수 18개');
  await click('비교 코드 편집기로 복사');
  expect(copy).toHaveBeenCalledWith(sortCode([3,1,2],lang),lang,lang==='python'?'sort-compare.py':'sort-compare.c');
  await click(lang==='c'?'Python 정렬':'C17 정렬');
  expect(status()).toBeNull();
});
it('다른 실행을 보호하고 배열 변경 전의 늦은 응답을 무시한다',async()=>{
  await render(true);await click('여섯 정렬 실행');
  expect(run).not.toHaveBeenCalled();
  await render();
  let finish!:(x:unknown)=>void;
  run.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await click('여섯 정렬 실행');
  expect(btn('대조 중…').disabled).toBe(true);
  await click('오름차순');
  await act(async()=>finish(ok));
  expect(status()).toBeNull();
});
it.each(['stop','failed','wrong','truncated','error'])('실행 실패 후 재시도 · %s',async kind=>{
  if(kind==='error')run.mockRejectedValueOnce(new Error('engine'));
  else run.mockResolvedValueOnce(kind==='stop'?undefined:{...ok,ok:kind!=='failed',
    stdout:kind==='wrong'?stdout.replace('heap 3','heap 4'):stdout,truncatedOutput:kind==='truncated'});
  await click('여섯 정렬 실행');
  expect(lab().querySelector('[role=alert]')).not.toBeNull();
  expect(status()).toBeNull();
  await click('여섯 정렬 실행');
  expect(status()?.textContent).toContain('실행 일치');
  expect(lab().querySelector('[role=alert]')).toBeNull();
});
