// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryLab } from '../src/components/MemoryLab';
import { memoryExamples } from '../src/learning/memory';
import { useExecution } from '../src/engines/useExecution';
import { DEFAULT_SETTINGS, createInitialData } from '../src/storage/defaults';

const runtime = vi.hoisted(() => ({traceCode:vi.fn(), stop:vi.fn(), dispose:vi.fn()}));
vi.mock('../src/engines/runtimeController', () => ({
  RuntimeController: class { constructor() { return runtime; } },
}));
vi.mock('../src/engines/engineManager', () => ({checkEngineCacheStatus: async () => ({cached:false})}));

let root: Root;
let host: HTMLDivElement;
let job: ReturnType<typeof useExecution>;
const copy = vi.fn();
const change = vi.fn();
const restoreLock = {current:false};
const source = createInitialData().files.find(f=>f.type==='file' && f.name.endsWith('.py'))!;
function Harness() {
  job = useExecution({
    activeFile: source, files:[source], language:'python', stdin:'private input',
    settings: DEFAULT_SETTINGS, grade:null, hydrated:true, blocked:false, restoreLock,
    setLanguage:change, setBottomTab:change, setBottomCollapsed:change, setRightPanelOpen:change,
    setRightPanelMode:change, showToast:vi.fn(),
  });
  return React.createElement(MemoryLab, {names:[],copy,runPractice:job.runPractice,busy:!!job.jobKind});
}
function result() {
  const vars = ['a','b'].map(name=>({name, value:{targetAddress:'py_ref'}}));
  return {ok:true, language:'python', isRealExecution:true, exitCode:0, stdout:'12 20\n', steps:[
    {line:4,event:'line',functionName:'<전역>',globals:vars,heap:[{address:'py_ref',items:[{raw:12}]}]},
    {line:5,event:'line',functionName:'<전역>',globals:[vars[0],{name:'b',value:{targetAddress:'py_other'}}],
      heap:[{address:'py_ref',items:[{raw:12}]},{address:'py_other',items:[{raw:20}]}]},
  ]};
}
const btn = (s:string) => [...host.querySelectorAll('button')].find(b=>b.textContent===s)!;
const tap = (s:string) => act(async()=>btn(s).click());
const choose = (...answers:string[]) => act(async()=>{
  answers.forEach((value,i)=>host.querySelectorAll('fieldset fieldset')[i]
    .querySelector<HTMLInputElement>('input[value="'+value+'"]')!.click());
});
const submit = () => tap('실행해서 비교');
const correct = () => choose('12','12','같은 대상');
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.clearAllMocks();
  runtime.traceCode.mockReset().mockResolvedValue(result());
  restoreLock.current=false;
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
  await act(async()=>root.render(React.createElement(Harness)));
  host.querySelector('details')!.open=true;
  await tap('예측 연습');
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it('모든 항목이 선택되기 전에는 실행하거나 정답을 보여주지 않는다',async()=>{
  await choose('12','12');
  await submit();
  expect(btn('실행해서 비교').disabled).toBe(true);
  expect(runtime.traceCode).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain('12와 20이 출력');
  expect(host.textContent).not.toContain('b = [20]');
});
it('정답을 비교한 뒤 다음 문제와 처음으로 이동하면 이전 선택을 지운다',async()=>{
  await correct(); await submit();
  expect(host.textContent).toContain('모두 맞았습니다.');
  await tap('다음 문제');
  expect(host.querySelector('input:checked')).toBeNull();
  expect(host.textContent).toContain('b = [20]');
  await choose('12','20','다른 대상'); await submit();
  expect(host.textContent).toContain('py_other');
  expect(host.textContent).toContain('모두 맞았습니다.');
  await tap('처음부터 다시');
  expect(host.textContent).toContain('1 / 2');
  expect(btn('실행해서 비교').disabled).toBe(true);
});
it('오답은 항목별로 알려주며 재도전할 수 있다',async()=>{
  await choose('10','12','다른 대상'); await submit();
  expect([...host.querySelectorAll('tbody tr')].map(tr=>tr.lastElementChild?.textContent)).toEqual(['다름','일치','다름']);
  await tap('다시 풀기');
  await correct(); await submit();
  expect(host.textContent).toContain('모두 맞았습니다.');
});
it('언어를 바꾸면 새 문제에서 선택을 시작한다',async()=>{
  await correct(); await tap('C17 실습');
  expect(host.textContent).toContain('1 / 3');
  expect(host.querySelector('input:checked')).toBeNull();
  await correct(); await submit();
  expect(runtime.traceCode).toHaveBeenCalledWith(expect.objectContaining({language:'c',code:memoryExamples[0].c}));
});
it('응용과 반환 실습으로 바꾸면 다른 문제의 답을 쓰지 않는다',async()=>{
  await correct(); await tap('응용');
  expect(host.textContent).toContain('b[0] = 15');
  expect(host.querySelector('input:checked')).toBeNull();
  await choose('15','15','같은 대상'); await tap('함수가 끝난 뒤');
  expect(host.textContent).toContain('saved = make()');
  expect(host.querySelector('input:checked')).toBeNull();
});
it('기존 복사 버튼은 기본 예제만 복사하고 예측 실행은 복사하지 않는다',async()=>{
  await tap('응용'); await choose('15','15','같은 대상'); await submit();
  expect(copy).not.toHaveBeenCalled();
  await tap('코드와 해설'); await tap('새 실습 파일로 복사');
  expect(copy).toHaveBeenCalledWith(memoryExamples[0].python,'python','memory-share.py');
});
it('편집기 입력과 기존 출력·추적을 보존하고 내장 파일 하나만 사용한다',async()=>{
  await act(async()=>{await job.handleTrace();});
  const {traceResult,execResult}=job;
  expect(traceResult?.ok).toBe(true);
  change.mockClear();
  await correct(); await submit();
  const code=memoryExamples[0].python;
  expect(runtime.traceCode.mock.calls.at(-1)![0]).toMatchObject({filename:'main.py',code,stdin:''});
  expect(runtime.traceCode.mock.calls.at(-1)![0].files).toEqual({'main.py':code});
  expect(change).not.toHaveBeenCalled();
  expect(job.traceResult).toBe(traceResult);
  expect(job.execResult).toBe(execResult);
});
it('복원 잠금 중에는 실행하지 않는다',async()=>{
  restoreLock.current=true;
  await correct(); await submit();
  expect(runtime.traceCode).not.toHaveBeenCalled();
  expect(host.querySelector('table')).toBeNull();
});
it('중복 실행 차단과 중단 후 늦은 응답을 처리한다',async()=>{
  let finish!: (r:unknown)=>void;
  runtime.traceCode.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await correct(); await submit();
  expect(job.jobKind).toBe('practice');
  await act(async()=>{await job.handleTrace(); await job.runPractice('c','');});
  expect(runtime.traceCode).toHaveBeenCalledTimes(1);
  await act(async()=>{job.handleStop(); finish(result());});
  expect(runtime.stop).toHaveBeenCalledWith('python');
  expect(host.textContent).toContain('중단');
  expect(host.querySelector('table')).toBeNull();
  await submit();
  expect(host.textContent).toContain('모두 맞았습니다.');
});
it('문제를 전환한 뒤에는 늦게 도착한 결과를 표시하지 않는다',async()=>{
  let finish!: (r:unknown)=>void;
  runtime.traceCode.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await correct(); await submit(); await tap('함수가 끝난 뒤');
  await act(async()=>finish(result()));
  expect(host.querySelector('table')).toBeNull();
  expect(host.textContent).toContain('saved = make()');
});
it.each(['error','reject','truncated','missing'])('실패한 실행은 판정 대신 재시도를 지원한다 · %s',async(kind)=>{
  if(kind==='reject') runtime.traceCode.mockRejectedValueOnce(new Error('worker'));
  else runtime.traceCode.mockResolvedValueOnce({...result(),ok:kind!=='error',truncated:kind==='truncated',
    steps:kind==='missing'?[]:result().steps});
  await correct(); await submit();
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect(host.querySelector('table')).toBeNull();
  expect(btn('실행해서 비교').disabled).toBe(false);
  await submit();
  expect(host.textContent).toContain('모두 맞았습니다.');
});
