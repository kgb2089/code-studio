// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LearningPanel } from '../src/components/LearningPanel';
import { defaultGraph, graphInput } from '../src/learning/graphComparison';
import { graphCode } from '../src/learning/graphCode';

const run = vi.fn(), trace = vi.fn(), copy = vi.fn();
const stdout = 'DFS order 0 1 3 4 5 2\nDFS path 0 1 4 5\nBFS order 0 1 2 3 4 5\nBFS path 0 2 5\n';
const ok = {language:'python',ok:true,exitCode:0,stdout};
let root: Root, host: HTMLDivElement;
const lab = () => host.querySelector<HTMLElement>('section[aria-label="그래프 탐색 비교"]')!;
const button = (text:string) => [...host.querySelectorAll('button')].find(b =>
  b.textContent?.trim() === text || b.getAttribute('aria-label') === text)!;
const click = (text:string) => act(async () => button(text).click());
const input = () => host.querySelector<HTMLInputElement>('input[aria-label="간선 목록 | 시작 정점"]')!;
const status = () => lab().querySelector('[role=status]');
const alert = () => host.querySelector('[role=alert]')?.textContent;
const select = (label:string,value:string) => act(async()=>{
  const menu = host.querySelector<HTMLSelectElement>('select[aria-label="'+label+'"]')!;
  menu.value = value;
  menu.dispatchEvent(new Event('change',{bubbles:true}));
});
async function apply(value:string) {
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input(),value);
    input().dispatchEvent(new Event('input',{bubbles:true}));
  });
  await act(async()=>{input().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));});
}
function Harness({busy}:{busy:boolean}) {
  const [topicId,setTopic] = React.useState('algo-dfs');
  return React.createElement(LearningPanel,{
    topicId,isFullscreen:false,onToggleFullscreen:vi.fn(),onSelectTopic:setTopic,
    onCopyToEditor:copy,runPractice:trace,runPracticeOutput:run,busy,
  });
}
const render = (busy=false) => act(async()=>root.render(React.createElement(Harness,{busy})));
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  run.mockReset().mockResolvedValue(ok);
  copy.mockReset();
  trace.mockReset();
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
  await render();
  await act(async()=>lab().closest('details')!.querySelector('summary')!.click());
});
afterEach(async()=>{await act(async()=>root.unmount()); host.remove(); vi.unstubAllGlobals();});

it('기본 그래프의 첫 차이와 두 경로를 표시하고 자동 실행하지 않는다',()=>{
  expect(lab().textContent).toContain('3번째 방문');
  expect(lab().textContent).toContain('0 → 1 → 4 → 5 · 간선 3개');
  expect(lab().textContent).toContain('0 → 2 → 5 · 간선 2개');
  expect(run).not.toHaveBeenCalled();
});
it.each([['DFS',3],['BFS',2]] as const)('%s 발견 직전과 발견 순간의 경로', async(method,length)=>{
  await click(method+' 목표 발견 단계');
  expect(host.querySelectorAll('line[stroke-width="5"]')).toHaveLength(length);
  expect(button(method+' 단계 보기').getAttribute('aria-pressed')).toBe('true');
  await click('이전 단계');
  expect(host.textContent).toContain('목표 5 · 발견 전');
  expect(host.querySelectorAll('line[stroke-width="5"]')).toHaveLength(0);
  await click('다음 단계');
  expect(host.querySelectorAll('line[stroke-width="5"]')).toHaveLength(length);
});
it('입력과 목표, 방향을 두 주제와 애니메이션에서 공유한다',async()=>{
  const raw='0-1,0-2,1-3,2-3,3-4 | start 0';
  await apply(raw);
  await select('목표 정점','3');
  await click('큰 번호부터');
  await click('BFS 단계 보기');
  await click('마지막 단계');
  expect(input().value).toBe(raw);
  expect(host.textContent).toContain('목표 3 · 0 → 2 → 3');
  await select('학습 주제 선택','algo-dfs');
  expect(input().value).toBe(raw);
  expect(button('큰 번호부터').getAttribute('aria-pressed')).toBe('true');
  await click('DFS 목표 발견 단계');
  expect(host.textContent).toContain('목표 3 · 0 → 2 → 3');
  await click('작은 번호부터');
  expect(lab().textContent).toContain('0 → 1 → 3 · 간선 2개');
});
it('기본 입력 복원 시 목표와 순서를 초기화한다',async()=>{
  await apply('7-2 | start 2');
  await click('큰 번호부터');
  await act(async()=>host.querySelector<HTMLButtonElement>('[title="기본 입력으로 복원"]')!.click());
  expect(input().value).toBe(defaultGraph);
  expect(button('작은 번호부터').getAttribute('aria-pressed')).toBe('true');
  expect(lab().textContent).toContain('0 → 1 → 4 → 5');
});
it('시작점과 같은 목표와 도달 불가를 구분한다',async()=>{
  await apply('0-1,2-3');
  expect(lab().textContent).toContain('도달 불가');
  await click('마지막 단계');
  expect(host.textContent).toContain('목표 3 · 도달 불가');
  await select('목표 정점','0');
  expect(lab().textContent).toContain('간선 0개');
  await click('BFS 목표 발견 단계');
  expect(host.textContent).toContain('목표 0 · 0');
});
it('정점 13개도 기존 개별 단계를 유지한다',async()=>{
  await apply(Array.from({length:12},(_,i)=>i+'-'+(i+1)).join(','));
  expect(lab()).toBeNull();
  await click('마지막 단계');
  expect(host.textContent).toContain('10 → 11 → 12');
});
it.each(['algo-dijkstra','ds-graph','algo-bubble-sort'])('다른 주제에서 비교가 사라진다 · %s',async id=>{
  await apply('2-3');
  await select('학습 주제 선택',id);
  expect(lab()).toBeNull();
  await select('학습 주제 선택','algo-bfs');
  expect(input().value).toBe(defaultGraph);
});
it.each(['0-1,broken','1-2:4','1-2 | start -1',''])('잘못된 입력 뒤 이전 비교와 판정 유지 · %s',async raw=>{
  await click('두 탐색 실행');
  await apply(raw);
  expect(alert()).toContain('이전 그래프');
  expect(status()?.textContent).toContain('실행 일치');
  expect(lab().textContent).toContain('0 → 2 → 5');
});
it.each(['python','c'] as const)('%s 현재 입력 코드 실행과 명시적 복사',async lang=>{
  if(lang==='c') await click('C17 탐색');
  run.mockResolvedValue({...ok,language:lang});
  await click('두 탐색 실행');
  const code=graphCode(graphInput(defaultGraph)!,5,false,lang);
  expect(run).toHaveBeenCalledWith(lang,code);
  expect(status()?.textContent).toContain('실행 일치');
  expect(copy).not.toHaveBeenCalled();
  expect(trace).not.toHaveBeenCalled();
  await click('비교 코드 편집기로 복사');
  expect(copy).toHaveBeenCalledWith(code,lang,lang==='c'?'graph-compare.c':'graph-compare.py');
  await click('큰 번호부터');
  expect(status()).toBeNull();
});
it.each([undefined,{...ok,terminatedReason:'user'},{...ok,ok:false},{...ok,stdout:'DFS'},{...ok,stdoutTruncated:true}])(
  '중단, 실패 또는 불완전한 결과 후 재시도 · %j',async result=>{
    run.mockResolvedValueOnce(result);
    await click('두 탐색 실행');
    expect(alert()).toBeTruthy();
    expect(status()).toBeNull();
    await click('두 탐색 실행');
    expect(status()?.textContent).toContain('실행 일치');
    expect(alert()).toBeUndefined();
  });
it('실행 중 중복 실행과 이전 목표의 지연 응답을 막는다',async()=>{
  let finish!:(result:typeof ok)=>void;
  run.mockReturnValueOnce(new Promise(resolve=>{finish=resolve;}));
  await click('두 탐색 실행');
  expect(button('대조 중…').disabled).toBe(true);
  await select('목표 정점','2');
  await act(async()=>finish(ok));
  expect(status()).toBeNull();
  await render(true);
  expect(button('두 탐색 실행').disabled).toBe(true);
});
