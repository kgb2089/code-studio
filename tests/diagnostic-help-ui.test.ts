// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BottomPanel } from '../src/components/BottomPanel';
import { parseClangDiagnostics, parsePythonDiagnostics } from '../src/engines/diagnostics';
import type { BottomTab, ExecutionResult } from '../src/types/ide';

const stderr = 'Traceback (most recent call last):\n  File "sub/a.py", line 4\nIndexError: list index out of range\n';
const py:ExecutionResult = { language:'python',ok:false,stdout:'before\n',stderr,executionTimeMs:2,
  diagnostics:parsePythonDiagnostics(stderr).map(d=>({...d,fileId:'sub-a'})),exitCode:1,terminatedReason:'runtime_error' };
const compileOutput = "a.c:2:1: warning: unused variable 'a'\na.c:3:4: error: expected ';' after expression\na.c:1:1: note: opening here";
const c:ExecutionResult = {language:'c',ok:false,compiled:false,stdout:'',stderr:compileOutput,compileOutput,
  diagnostics:parseClangDiagnostics(compileOutput),exitCode:null,executionTimeMs:0,terminatedReason:'compile_error'};
let root:Root, host:HTMLDivElement;
const jump=vi.fn(), change=vi.fn();
const noop=()=>{};
function render(result: ExecutionResult|null, tab: BottomTab='output', running=false) {
  return act(async()=>root.render(React.createElement(BottomPanel,{
    tab, result, collapsed:false, stdin:'', language:result?.language==='python'?'c':'python',
    isRunning:running, isTracing:false, isRunningTests:false,traceResult:null,
    engineStatus:{state:'ready',version:'1',cached:true,totalBytes:1,downloadedBytes:1,progress:100,message:''},
    testCases:[],testResults:[],onChangeTab:change,onJumpToDiagnostic:jump,
    onToggleCollapse:noop,onChangeStdin:noop,onClearOutput:noop,onResetEngine:noop,onAddTestCase:noop,
    onUpdateTestCase:noop,onDeleteTestCase:noop,onRunAllTestCases:noop,
  })));
}
const summaries=()=>[...host.querySelectorAll('summary')];
const click=(el:HTMLElement)=>act(async()=>el.click());
const findButton=(s:string)=>[...host.querySelectorAll('button')].find(b=>b.textContent?.includes(s))!;
beforeEach(()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
});
afterEach(async()=>{await act(async()=>root.unmount()); host.remove();vi.clearAllMocks();vi.unstubAllGlobals();});

it('선택 언어가 바뀌어도 실행 언어에 맞는 해설과 표준 출력을 유지한다',async()=>{
  await render(py);
  expect(summaries()[0].textContent).toContain('원소');
  expect([...host.querySelectorAll('pre')].map(el=>el.textContent)).toEqual([py.stdout,py.stderr]);
  await click(summaries()[0]);
  expect(host.querySelector('details')?.open).toBe(true);
  expect(host.querySelectorAll('li')).toHaveLength(2);
  await click(findButton('오류/경고에서 위치 확인'));
  expect(change).toHaveBeenCalledWith('problems');
  expect(jump).not.toHaveBeenCalled();
  await render(py,'problems');
  await click(findButton('IndexError'));
  expect(jump.mock.calls[0][0]).toBe(py.diagnostics[0]);
});
it('여러 진단의 순서와 행·열, 메모를 유지하고 오류와 경고만 해설한다',async()=>{
  await render(c,'problems');
  expect(summaries()).toHaveLength(2);
  expect(summaries()[0].textContent).toContain('경고 해설');
  expect(summaries()[1].textContent).toContain('세미콜론');
  expect(findButton('opening here').textContent).toContain('메모');
  for (const d of c.diagnostics) {
    const b=findButton(d.message);
    expect(b.textContent).toContain(d.file+' : 줄 '+d.line+', 열 '+d.column);
    await click(b);
    expect(jump.mock.lastCall![0]).toBe(d);
  }
  await render(c);
  expect(summaries()[0].textContent).toContain('세미콜론');
  expect(host.querySelector('pre')?.textContent).toBe(compileOutput);
});
it('컴파일에 성공해도 경고 원문을 열 수 있다', async()=>{
  const warning=compileOutput.split('\n')[0];
  await render({...c,ok:true,compiled:true,terminatedReason:undefined,exitCode:0,stderr:'',
    diagnostics:c.diagnostics.slice(0,1),compileOutput:warning});
  expect(summaries()[0].textContent).toContain('경고 해설');
  await click(summaries()[1]);
  expect(host.querySelector('pre')?.textContent).toBe(warning);
});
it.each(['timeout','compile_error','runtime_error'] as const)('위치가 없는 실패에서 이동 버튼과 가짜 행이 없다 · %s',async reason=>{
  const r={...c,diagnostics:[],terminatedReason:reason,compiled:reason!=='compile_error'};
  await render(r,'problems');
  expect(host.textContent).toContain('위치 정보가 없습니다');
  expect(host.textContent).not.toContain('줄 1');
  expect(host.textContent).not.toContain('오류가 없습니다');
  await render(r);
  expect(findButton('오류/경고에서 위치 확인')).toBeUndefined();
});
it('원문에 HTML처럼 보이는 글자가 있어도 텍스트로 표시한다',async()=>{
  const message='<img src=x onerror=alert(1)>';
  await render({...py,diagnostics:[{...py.diagnostics[0],message}]},'problems');
  expect(host.textContent).toContain(message);
  expect(host.querySelector('img')).toBeNull();
});
it('실행 중이거나 정상 종료, 출력 삭제 후에는 이전 해설이 남지 않는다',async()=>{
  await render(py);
  expect(summaries()).toHaveLength(1);
  await render(py,'output',true);
  expect(summaries()).toHaveLength(0);
  await render({...py,ok:true,stderr:'',exitCode:0,terminatedReason:undefined,diagnostics:[]});
  expect(summaries()).toHaveLength(0);
  await render(null,'problems');
  expect(host.textContent).not.toContain('IndexError');
});
