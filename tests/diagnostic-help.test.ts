import { expect, it } from 'vitest';
import { explainDiagnostic, explainExecution } from '../src/diagnostics/explain';
import { parseClangDiagnostics, parsePythonDiagnostics } from '../src/engines/diagnostics';
import { gradeOutput } from '../src/grading/grading';
import type { ExecutionResult } from '../src/types/ide';

const py: ExecutionResult = {language:'python', ok:false, exitCode:1, stdout:'', stderr:'', executionTimeMs:1,
  diagnostics:[], terminatedReason:'runtime_error'};
const c: ExecutionResult = {...py,language:'c',exitCode:null,terminatedReason:'compile_error',compiled:false};

it.each([
  ["SyntaxError: expected ':'", '콜론'], ["SyntaxError: '(' was never closed", '괄호'],
  ['SyntaxError: unterminated string literal', '문자열'], ['SyntaxError: invalid syntax', '문장의 구조'],
  ['IndentationError: unexpected indent', '들여쓰기'], ['TabError: inconsistent use', '들여쓰기'],
  ['UnboundLocalError: variable', '지역 변수'], ['NameError: name', '이름'],
  ['IndexError: list index out of range', '원소'], ['KeyError: 1', '키'],
  ['TypeError: unsupported operand', '자료형'], ["TypeError: 'int' object is not callable", '호출'],
  ['ValueError: invalid literal for int()', '숫자'], ['ValueError: too many values to unpack', '변수 수'],
  ['ValueError: math domain error', '조건'], ['ZeroDivisionError: division by zero','0으로'],
  ['EOFError: EOF when reading a line','표준 입력'], ['ModuleNotFoundError: No module','모듈'],
  ['ImportError: cannot import name','모듈'], ['AttributeError: NoneType','속성'],
  ['RecursionError: depth exceeded','함수 호출'], ['FileNotFoundError: missing file','폴더'],
  ['AssertionError','assert'], ['OtherError: IndexError: user text','예외 이름'],
])('Python 원문과 경로를 유지한다 · %s', (message, title) => {
  const raw = 'Traceback (most recent call last):\n  File "lib/test.py", line 4\n'+message+'\n';
  const d = Object.freeze(parsePythonDiagnostics(raw)[0]);
  const guide = explainDiagnostic('python',d)!;
  expect(guide.title).toContain(title);
  expect(guide.checks).toHaveLength(2);
  expect(d).toEqual({file:'lib/test.py',line:4,column:1,severity:'error',message,raw});
});
it.each([
  ["expected ';' after expression",'세미콜론'], ["expected '}'",'괄호'], ["expected ']'",'괄호'],
  ['missing terminating quote','따옴표'], ["use of undeclared identifier 'x'",'선언'],
  ["call to undeclared function 'puts'",'함수의 선언'], ["'file.h' file not found",'헤더'],
  ["conflicting types for 'fun'",'충돌'], ["redefinition of 'x'",'충돌'],
  ['too few arguments to function call','인자의 수'], ['format specifies type','서식'],
  ['incompatible pointer types','자료형'], ['array index 5 is past the end','배열 범위'],
  ['division by zero','0으로'], ["unused variable 'x'",'사용하지 않은'],
  ['non-void function does not return a value','돌려주지'], ['expected expression','필요한 식'],
  ['unknown: unused variable','원문과 앞뒤'],
])('C17 경로와 행·열을 보존한다 · %s',(message,title)=>{
  const raw = './a/b.h:7:12: error: '+message;
  const d = Object.freeze(parseClangDiagnostics(raw)[0]);
  const guide = explainDiagnostic('c',d)!;
  expect(guide.title).toContain(title);
  expect(guide.checks).toHaveLength(2);
  expect(d).toEqual({file:'a/b.h',line:7,column:12,severity:'error',message,raw});
});
const diagnostics = parseClangDiagnostics("a.c:3:8: warning: unused variable 'x'\na.c:4:1: note: here\na.c:5:9: error: expected ';' after expression");
it('경고보다 첫 오류를 우선하고 메모를 해설로 오인하지 않는다',()=>{
  expect(explainExecution({...c, diagnostics})?.title).toContain('세미콜론');
  expect(explainDiagnostic('c',diagnostics[1])).toBeUndefined();
  expect(explainExecution({...c,ok:true,compiled:true,terminatedReason:undefined,diagnostics:diagnostics.slice(0,2)})?.title).toContain('사용하지 않은');
});
it('정상 실행의 사용자 출력과 오류처럼 보이는 stderr를 해석하지 않는다',()=>{
  expect(explainExecution({...py,ok:true,exitCode:0,terminatedReason:undefined,stdout:'NameError: x',stderr:'IndexError: x'})).toBeUndefined();
});
it('사용자 중단을 오류로 해설하지 않는다',()=>{
  expect(explainExecution({...py,terminatedReason:'user'})).toBeUndefined();
});
it('시간 초과에는 원인을 단정하거나 위치를 만들지 않는다',()=>{
  const r = {...py,terminatedReason:'timeout' as const};
  expect(explainExecution(r)?.title).toContain('제한 시간');
  expect(r.diagnostics).toEqual([]);
});
it('C17 경고가 런타임 실패 원인을 가리지 않는다',()=>{
  expect(explainExecution({...c,compiled:true,terminatedReason:'runtime_error',stderr:'런타임 오류 (WebAssembly Trap): unreachable',
    diagnostics:diagnostics.slice(0,1)})?.title).toContain('WebAssembly');
});
it('위치를 알 수 없는 컴파일 실패와 엔진 오류를 구분한다',()=>{
  expect(explainExecution(c)?.title).toContain('컴파일');
  expect(explainExecution({...py,exitCode:null})?.title).toContain('실행을 마치지');
});
const tc = {id:'t',name:'case',input:'',expectedOutput:'1'};
it('채점 오류의 원문, 해설과 상태를 함께 보존한다',()=>{
  const raw='File "a.py", line 2\nIndexError: list index out of range';
  const r=gradeOutput(tc,{...py,stderr:raw,diagnostics:parsePythonDiagnostics(raw)});
  expect(r.status).toBe('error');
  expect(r.stderr).toBe(raw);
  expect(r.help?.title).toContain('원소');
  expect(tc).not.toHaveProperty('help');
});
it('출력 잘림으로 채점하지 못한 경우에는 출력 한도를 설명한다',()=>{
  const r=gradeOutput(tc,{...py,ok:true,exitCode:0,terminatedReason:undefined,stdoutTruncated:true,truncatedOutput:true});
  expect(r.help?.title).toContain('출력');
});
it.each([['1',false,'pass'],['2',false,'fail'],['2',true,'skipped']] as const)('정상 실행에 대한 %s %s 판정에는 오류 해설이 없다',(stdout,skipOutputCheck,status)=>{
  const r=gradeOutput({...tc,skipOutputCheck},{...py,ok:true,exitCode:0,terminatedReason:undefined,stdout});
  expect(r.status).toBe(status);
  expect(r.help).toBeUndefined();
});
