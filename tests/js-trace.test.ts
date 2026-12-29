import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { conditionProblem, parseCondition } from '../src/engines/breakCondition';
import { traceJavaScript, type TraceOptions } from '../src/engines/js/trace';
import { searchRecord } from '../src/components/recordSearch';
import type { TraceStep, TraceValue } from '../src/types/trace';

const onRejection: TraceOptions['onRejection'] = fail => { const old = process.listeners('unhandledRejection'); process.removeAllListeners('unhandledRejection'); process.on('unhandledRejection', fail); return () => { process.off('unhandledRejection', fail); old.forEach(each => process.on('unhandledRejection', each as never)); }; };
const trace = (code: string, extra: Partial<TraceOptions> = {}) => traceJavaScript({ filename: 'main.js', stdin: '', onRejection, ...extra, files: { 'main.js': code, ...extra.files } });
const folder = mkdtempSync(join(tmpdir(), 'js-trace-')); afterAll(() => rmSync(folder, { recursive: true }));
const text = (value?: TraceValue) => value?.display;
const locals = (step: TraceStep, depth = -1) => Object.fromEntries(step.frames.at(depth)!.locals.map(each => [each.name, text(each.value)]));
/** 단계마다 줄, 사건과 함수의 지역 변수를 한 줄로 적는다. */
const brief = (steps: readonly TraceStep[]) => steps.map(step => `${step.line} ${step.event === 'line' ? '' : step.event + ' '}${step.functionName === '<전역>' ? '' : step.functionName} ${step.frames.at(-1)!.locals.map(each => `${each.name}=${text(each.value)}`).join(' ')}`.replace(/\s+/g, ' ').trim());

const programs: [name: string, code: string][] = [
 ['라벨과 중첩 반복', "outer: for (let i=0;i<4;i++) { for (const j of [1,2,3]) { if (j===2) continue outer; if (i===2) break outer; console.log(i,j) } }"],
 ['if else 사슬', "for (let i=0;i<5;i++) if (i<1) console.log('a'); else if (i<2) console.log('b')\nelse if (i<3) { console.log('c') } else\n console.log('d')"],
 ['do while', "let i=0; do i++; while (i<3)\nconsole.log(i); do { i--; if (i===1) continue; console.log(i) } while (i>0); console.log(i)"],
 ['switch', "function f(x){switch(x){case 1:let a=2;return a;case 2:case 3:{const b=1;return b+x}default:break}return 'z'}console.log(f(1),f(2),f(3),f(4));switch(f(1)){case f(1):console.log('hit')\n case 9:console.log('fall');break;default:console.log('no')}"],
 ['try와 finally', "function f(){try{return 1}finally{console.log('fin')}}function g(){for(const x of [1,2,3]){try{if(x==2)return x;continue}finally{console.log('g',x)}}}function h(){try{throw 1}catch{return 'c'}finally{return 'f'}}console.log(f(),g(),h());try{throw {a:1,b:[2]}}catch({a,b:[c]}){console.log(a,c)}"],
 ['화살표', "const f=x=>({x}),g=(a,b=a*2,...c)=>a+b+c.length,h=(/* => */)=>// 주석 =>\n (1,2);const k=async x=>await x;console.log(f(1),g(1),g(1,2,3),h(),[3,1,2].sort((a,b)=>a-b));k(3).then(v=>console.log(v));const c=a=>b=>c=>a+b+c;console.log(c(1)(2)(3))"],
 ['세미콜론 없이', "const a = [1,2]\nlet s = 0\nfor (const x of a) s += x\nconst f = function () { return s }\nconsole.log(f())\nif (s) console.log('y')\nelse console.log('n')\nlet t = s\n++t\nconsole.log(t)\nvar q = 1; var q = 2\nconsole.log(q)"],
 ['이름이 같은 함수', "function f(){var g=1;function g(){}return typeof g}function h(a){function a(){return 5}return a()}function k(){function z(){return 1}function z(){return 2}try{return z()}finally{console.log('k')}}console.log(f(),h(2),k());function r(n){var r2=1;function r2(){}if(n)return r(n-1);console.log('끝')}r(3)"],
 ['제너레이터', "function* g(n){try{const x=yield n;console.log('받음',x);yield* [1,2];const r=yield* inner();console.log(r)}finally{console.log('닫힘')}}function* inner(){yield 'i';return 'ret'}const it=g(5);console.log(it.next(),it.next('v'),[...it]);for(const v of g(1))break;const e=g(2);e.next();try{e.throw(new Error('밖'))}catch(x){console.log(x.message)}console.log(e.next(),g(3).return(7));const o={*[Symbol.iterator](){yield 1;yield}};console.log([...o])"],
 ['async 순서', "async function a(n){for(let i=0;i<3;i++){await null;console.log(n,i)}return n}async function b(){try{await Promise.reject(new Error('x'))}catch(e){console.log(e.message)}finally{console.log('fb')}for await(const v of [Promise.resolve(1),2])console.log('fa',v)}a('p').then(console.log);a('q');b().then(()=>console.log('b끝'));(async()=>{for await(const v of (async function*(){yield 1;await null;yield 2})()){console.log('gen',v)}})();Promise.resolve().then(()=>console.log('t1')).then(()=>console.log('t2')).then(()=>console.log('t3')).then(()=>console.log('t4'))"],
 ['클래스 전부', "class A{#x=1;static n=0;static{A.n=3;for(const q of [1,2])A.n+=q}static #p(){return 7}static q(){return A.#p()}y=this.#x+1;f=()=>this.y;get x(){return this.#x}set x(v){this.#x=v}['c'+1](){return 'cc'}async m(){return this}*g(){yield this.#x}has(o){return #x in o}}class B extends A{constructor(){const a=1;super();this.b=a}m(){return super.m()}toString(){return 'B!'}}const b=new B();b.x=5;console.log(b.x,b.y,b.f(),A.n,A.q(),b.c1(),[...b.g()],b.has(b),b.has({}),`${b}`,b);b.m().then(v=>console.log(v===b));const C=class extends Array{last(){return this[this.length-1]}};const c=C.from([1,2]);console.log(c.last(),c);function Old(v){this.v=v}Old.prototype.get=function(){return this.v};console.log(new Old(3).get(),new Old(1))"],
 ['구조 분해', "let a=1,b=2;[a,b]=[b,a];console.log(a,b);for(const [k,{v}] of Object.entries({p:{v:1},q:{v:2}}))console.log(k,v);const {x=(()=>4)(),...r}={y:1,z:2};console.log(x,r);function f({a,b=2}={},[c]=[3]){return a+b+c}console.log(f({a:1}));for(var i in 'ab')console.log(i);for(const k in {a:1,b:2}){if(k==='a')continue;console.log(k)}for(let i=0,n=2;i<n;)console.log(i++);for(;;){break}let o={};for(o.k of [1,2]);console.log(o)"],
 ['클로저', "const fs=[];for(let i=0;i<3;i++)fs.push(()=>i);console.log(fs.map(f=>f()));function c(){let n=0;return{up(){return ++n},get n(){return n}}}const k=c();k.up();k.up();console.log(k.n);var gs=[];for(var j=0;j<3;j++)gs.push(()=>j);console.log(gs.map(f=>f()))"],
 ['뒤섞인 식', "const v=(1,2);const t=`a${[1,2].map(x=>`<${x}>`).join('')}b`;console.log(v,t,(function(){return arguments.length})(1,2,3),(()=>typeof this)());console.log([1,2,3].reduce((a,b)=>{return a+b}),new (class{z=1})());var u;console.log(u?.x,u??'d',typeof und);if(1){function inIf(){return 'if'}}console.log(inIf());a:{console.log('라벨');break a}while(0);;{let z=1;{let z=2;console.log(z)}console.log(z)}"],
 ['느슨한 전역과 끌어올림', "console.log(typeof later,later());function later(){return h}var h=3;(function(){'use strict';try{undef=1}catch(e){console.log(e.name)}})();function s(){return this===globalThis}console.log(s())"],
 ['끝의 주석', "const a=1; // 끝\nfunction f() { return a // 돌려준다\n}\nconsole.log(f()) // 마지막"],
 ['예외 전파', "function a(){b()}function b(){c()}function c(){throw new RangeError('깊다')}try{a()}catch(e){console.log(e instanceof RangeError,e.message)}function d(n){return n?d(n-1):n}console.log(d(500));function inf(){return inf()+1}try{inf()}catch(e){console.log(e.constructor.name)}"],
 ['종료를 잡지 못한다', "try{process.exit(2)}catch(e){console.log('잡음')}finally{console.log('fin')}console.log('x')"],
 ['반복할 수 없는 값', "try{for(const x of 5);}catch(e){console.log(e.name)}try{const n=null;for(const x of n){}}catch(e){console.log(e.message)}try{for(const x of {a:1}){}}catch(e){console.log(e.name)}for(const x in null){}"],
];
describe('추적해도 결과가 같다', () => {
  it.each(programs)('%s', async (_, code) => {
    const file = join(folder, 'main.cjs'); writeFileSync(file, code); const real = spawnSync(process.execPath, [file], { encoding: 'utf8' });
    for (const maxSteps of [2, 1000]) { const mine = await trace(code, { maxSteps }); expect([mine.stdout, mine.exitCode]).toEqual([real.stdout, real.status]); if (!real.status) expect(mine.stderr).toBe(real.stderr); expect(mine.steps.length).toBeLessThanOrEqual(maxSteps); }
    // 모든 줄에서 멈춰도 프로그램의 뜻은 바뀌지 않는다.
    const all = await trace(code, { maxSteps: 1000, breakpoints: code.split('\n').map((_, i) => i + 1) }); if (!all.truncated) expect([all.stdout, all.exitCode]).toEqual([real.stdout, real.status]);
  });
  it('모듈과 맨 바깥의 await도 추적한다', async () => {
    const files = { 'm.js': 'export const up = n => n + 1;\nexport default (3);' };
    const result = await trace("import three, { up } from './m.js';\nexport const a = await Promise.resolve(up(three));\nexport default (a * 2);\nexport function f() { return a; }\nconsole.log(f());", { files });
    expect(result.stdout).toBe('4\n'); expect(brief(result.steps)).toEqual(['2 three=3', '3 three=3 a=4', '5 three=3 a=4', '4 call f', '4 f', '4 return f', '5 return three=3 a=4']);
  });
});

describe('단계', () => {
  it('줄을 실행하기 직전의 값을 남기고, 반복문은 바퀴마다 머리로 돌아온다', async () => {
    const { steps, breakpoints } = await trace('let sum = 0;\nfor (const x of [5, 6]) {\n  sum += x;\n}\nfor (let i = 0; i < 2; i++) sum--;\nconst done = true;');
    expect(brief(steps)).toEqual(['1', '2 sum=0', '3 sum=0 x=5', '2 sum=5 x=5', '3 sum=5 x=6', '2 sum=11 x=6', '5 sum=11', '5 sum=10 i=0', '5 sum=9 i=1', '6 sum=9', '6 return sum=9 done=true']);
    expect(breakpoints).toBeUndefined(); expect(steps[3].globals[0]).toMatchObject({ name: 'sum', changed: true, previousDisplay: '0' }); expect(steps[3].description).toBe('줄 2 실행 전 — 변경: sum: 0 → 5');
  });
  it('호출과 반환, 매개변수와 바깥 함수의 변수를 남긴다', async () => {
    const { steps } = await trace('function outer(a) {\n  let hits = 0, unused = 1;\n  const add = b => {\n    hits++;\n    return a + b;\n  };\n  return add(2);\n}\nouter(1);');
    expect(brief(steps)).toEqual(['9', '1 call outer a=1', '2 outer a=1', '3 outer a=1 hits=0 unused=1', '7 outer a=1 hits=0 unused=1', '3 call add b=2 hits=0 a=1', '4 add b=2 hits=0 a=1', '5 add b=2 hits=1 a=1', '5 return add b=2 hits=1 a=1', '7 return outer a=1 hits=1 unused=1', '9 return']);
    expect(steps[5]).toMatchObject({ frames: [{ functionName: '<전역>' }, { functionName: 'outer', line: 7 }, { parameterNames: ['b'], isNew: true, definitionLine: 3 }] }); expect(steps[8].frames[2]).toMatchObject({ returnValue: { display: '3' }, isReturning: true });
  });
  it('예외가 난 곳과 전파, 잡은 곳을 남긴다', async () => {
    const { steps } = await trace("function f() {\n  null.x;\n}\ntry {\n  f();\n} catch (error) {\n  console.log('잡음');\n}");
    expect(steps.map(step => [step.line, step.event])).toEqual([[5, 'line'], [1, 'call'], [2, 'line'], [2, 'exception'], [2, 'return'], [7, 'line'], [7, 'return']]); expect(steps[4].frames[1].exitKind).toBe('exception'); expect(locals(steps[5]).error).toContain('TypeError');
    const last = (await trace('let a = 1;\nnope();')).steps.at(-1)!; expect([last.line, last.event, last.description]).toEqual([2, 'exception', '예외 발생: ReferenceError: nope is not defined (줄 2)']);
  });
  it('yield와 await에서 쉬는 호출은 돌아올 때 같은 호출로 이어진다', async () => {
    const { steps } = await trace('async function f(n) {\n  await null;\n  n++;\n}\nf(1);\nlet a = 2;'), own = steps.filter(step => step.frames.length > 1);
    expect(brief(steps)).toEqual(['5', '1 call f n=1', '2 f n=1', '2 return f n=1', '6', '6 return a=2', '3 f n=1', '3 return f n=2']); expect(own[2].frames[1].exitKind).toBe('yield'); expect(new Set(own.map(step => step.frames[1].id)).size).toBe(1);
  });
  it('출력은 그 단계까지만 보이고, 한도를 넘으면 기록만 멈춘다', async () => {
    const result = await trace('for (let i = 0; i < 50; i++) {\n  console.log(i);\n}', { maxSteps: 5 }); expect(result.steps.map(step => step.stdout)).toEqual(['', '', '0\n', '0\n', '0\n1\n']);
    expect(result).toMatchObject({ truncated: true, ok: true, maxSteps: 5, warnings: ['최대 추적 단계(5단계)에 도달하여 이후 단계는 생략되었습니다.'] }); expect(result.stdout.endsWith('49\n')).toBe(true);
  });
  it('문법 오류는 단계 없이 위치를 알려 준다', async () => { expect(await trace('let a = ;')).toMatchObject({ ok: false, steps: [], terminatedReason: 'compile_error', diagnostics: [{ line: 1, column: 9 }] }); });
  it('끼워 넣은 코드가 있어도 오류의 줄과 열이 원래 코드와 같다', async () => {
    const code = 'function f(a) { if (a) { return a.b.c; } }\nconst g = x => f(x); for (const x of [1]) g({ x });'; const { diagnostics, stderr } = await trace(code);
    expect(diagnostics).toMatchObject([{ line: 1, column: 37 }]); expect(stderr).toContain('at f (main.js:1:37)\n    at g (main.js:2:16)\n    at main.js:2:43');
  });
});

describe('값', () => {
  const values = async (code: string) => { const { steps } = await trace(code), last = steps.at(-1)!; return { last, of: (name: string) => last.globals.find(each => each.name === name)!.value, heap: (name: string) => { const { targetAddress } = last.globals.find(each => each.name === name)!.value; return last.heap.find(block => block.address === targetAddress)!; } }; };
  it('기본값과 묶음', async () => {
    const { of } = await values("const a = [1, , 'x'], s = 'a\\'b', big = 10n, u = undefined, z = null, neg = -0, n = NaN, m = new Map([['k', a], [1, 2]]), st = new Set([a]), o = { 0: 'p', 'a b': 1, get g() { throw 1; } }, long = Array(60).fill(7), t = new Int32Array(2), d = new Date(0), sym = Symbol('q'), e = new RangeError('r'), p = Promise.resolve();");
    expect(['a', 's', 'big', 'u', 'z', 'neg', 'n', 'm', 'st', 'o', 't', 'd', 'sym', 'e'].map(name => text(of(name)))).toEqual(["[1, 빈 칸, 'x']", `"a'b"`, '10n', 'undefined', 'null', '-0', 'NaN', "Map{'k' => [1, 빈 칸, 'x'], 1 => 2}", "Set{[1, 빈 칸, 'x']}", "{0: 'p', 'a b': 1, g: [getter]}", '[0, 0]', '1970-01-01T00:00:00.000Z', 'Symbol(q)', 'RangeError: r']);
    expect(of('a')).toMatchObject({ kind: 'array', type: 'Array', listLength: 3 }); expect(of('long')).toMatchObject({ listLength: 60, items: { length: 40 } }); expect(of('o').dictKeys).toEqual([{ id: 'str:0', label: '0', field: '0' }, { id: 'str:a b', label: "'a b'", field: 'a b' }, { id: 'str:g', label: "'g'", field: 'g' }]);
    expect(of('m').fields!.k.targetAddress).toBe(of('a').address);
  });
  it('함수와 모듈은 변수로 보이지 않고, 넘겨받은 함수는 보인다', async () => {
    const { steps } = await trace("const fs = require('fs'), path = require('path');\nconst twice = f => f(f(1));\nclass A {}\ntwice(x => x * 2);"); expect(steps.at(-1)!.globals).toEqual([]); expect(locals(steps.find(step => step.event === 'call')!)).toEqual({ f: 'ƒ 익명 함수' });
  });
  it('클래스의 비공개 필드와 this', async () => {
    const { steps } = await trace('class Box {\n  #items = [];\n  count = 0;\n  add(x) {\n    this.#items.push(x);\n    this.count++;\n  }\n}\nconst box = new Box();\nbox.add(4);'), call = steps.find(step => step.functionName === 'add' && step.event === 'return')!, self = call.frames[1].locals[0];
    expect(self.name).toBe('this'); expect(call.heap.find(block => block.address === self.value.targetAddress)).toMatchObject({ typeName: 'Box', kind: 'struct', fields: { '#items': { display: '[4]' }, count: { display: '1' } } });
  });
  it('연결 리스트와 트리의 노드는 클래스가 아니어도 알아본다', async () => {
    const chain = Array.from({ length: 6 }, (_, i) => i).reduceRight((rest, i) => `{ value: ${i}, next: ${rest} }`, 'null'), { of, heap, last } = await values(`const head = ${chain}, root = { key: 5, left: null, right: { key: 7, left: null, right: null } }, plain = { next: 1 };`);
    expect(heap('head')).toMatchObject({ linkKind: 'single', valueDisplay: '0' }); expect(last.heap.filter(block => block.linkKind)).toHaveLength(6); expect(heap('root')).toMatchObject({ treeNode: true, leftAddress: null }); expect(of('plain').type).toBe('Object'); expect(of('plain').kind).toBe('object');
  });
  it('서로 가리키는 값에서도 끝난다', async () => { const { of } = await values('const a = []; a.push(a); const o = {}; o.self = o; const p = { value: 1 }; p.next = p;'); expect(of('a').items![0]).toMatchObject({ kind: 'pointer', targetAddress: of('a').address }); expect(text(of('p'))).toBe('Object(1)'); });
});

describe('중단점과 조건', () => {
  const code = 'let total = 0;\nfunction add(n, list) {\n  total += n;\n  return total;\n}\nconst twice = n => {\n  return n * 2;\n};\nfor (let i = 0; i < 5; i++) {\n  add(i, [i, i + 1]);\n}\ntwice(1); // 끝';
  it('고른 줄에서만 남기고, 함수를 만드는 줄에서는 부를 때 멈춘다', async () => {
    const result = await trace(code, { breakpoints: [2, 6, 11] }); expect(result.steps.map(step => [step.line, step.functionName, step.depth])).toEqual([...Array(5).fill([2, 'add', 2]), [6, 'twice', 2]]); expect(result.steps[0].description).toBe('줄 2에서 멈춤');
    expect(result.breakpoints).toEqual({ lines: [2, 6, 11], breakable: [1, 2, 3, 4, 6, 7, 9, 10, 12], stopped: false }); expect(locals(result.steps[1])).toEqual({ n: '1', list: '[1, 2]' });
  });
  it('한도에 닿으면 프로그램을 끝낸다. try로도 막을 수 없다', async () => {
    const result = await trace("let i = 0;\nwhile (true) {\n  try { i++; } catch { console.log('잡음'); } finally { console.log(i); }\n}", { breakpoints: [3], maxSteps: 3 }); expect(result).toMatchObject({ truncated: true, ok: true, exitCode: 0, breakpoints: { stopped: true } }); expect(result.steps).toHaveLength(3); expect(result.stdout).not.toContain('잡음'); expect(result.warnings[0]).toContain('중단점을 3번');
  });
  it('긴 반복에서도 빠르게 지나가고, 깊은 재귀에서는 최근 호출만 옮긴다', async () => {
    const started = performance.now(), result = await trace('let s = 0;\nfor (let i = 0; i < 300000; i++) {\n  s += i;\n}\nconsole.log(s);', { breakpoints: [5] }); expect(result.steps).toHaveLength(1); expect(performance.now() - started).toBeLessThan(5000);
    const deep = await trace('function f(n) {\n  if (!n) return 0;\n  return f(n - 1);\n}\nf(200);', { breakpoints: [2], conditions: { 2: 'n === 0' } }); expect(deep.steps).toHaveLength(1); expect(deep.steps[0].depth).toBe(202); expect(deep.steps[0].frames).toHaveLength(41); expect(deep.steps[0].frames[0].functionName).toBe('<전역>');
  });
  it.each<[condition: string, lines: number[]]>([
    ['n === 3', [3]], ['n % 2 === 1 && total > 0', [3]], ['list[1] === 3', [2]], ['list.length > 1 && n >= 3', [3, 4]], ['!(n < 4)', [4]], ['0 < n < 3', [1, 2]], ["'0' in list && n == '2'", [2]], ['list[9] === undefined && n / 2 === 0.5', [1]], ['(n << 1 | 1) === 9', [4]], ['total - -n === 2', []],
  ])('조건 %s은 실행 중에도, 받은 기록에서도 같은 때를 찾는다', async (condition, expected) => {
    const live = await trace(code, { breakpoints: [3], conditions: { 3: condition } }), whole = await trace(code);
    expect(live.steps.map(step => Number(locals(step).n))).toEqual(expected); const found = searchRecord(whole.steps, { line: 3, condition }, 'javascript', code); expect(found).toMatchObject({ failed: 0 }); expect(found.matches.map(({ step }) => Number(locals(whole.steps[step]).n))).toEqual(expected);
  });
  it('계산하지 못한 조건은 까닭을 알려 주고 사용자의 함수를 부르지 않는다', async () => {
    const source = "class A { get size() { console.log('불림'); return 1; } valueOf() { console.log('불림'); return 1; } }\nconst a = new A();\nlet none = null;\nconsole.log('줄');";
    const problem = async (condition: string) => { const result = await trace(source, { breakpoints: [4], conditions: { 4: condition } }); expect(result.stdout).toBe('줄\n'); expect(result.steps).toHaveLength(0); return result.breakpoints!.checks![0]; };
    expect(await problem('a.size === 1')).toMatchObject({ passed: 1, failed: 1, problem: conditionProblem('getter') }); expect((await problem('a > 1')).problem).toBe(conditionProblem('type')); expect((await problem('none.x === 1')).problem).toBe(conditionProblem('key')); expect((await problem('zz === 1')).problem).toBe(conditionProblem('name:zz')); expect(await problem('a = 1')).toMatchObject({ passed: 0, problem: '같은지 비교하려면 ===를 쓰세요.' });
  });
  it('JavaScript에 맞는 말로 고쳐 준다', () => {
    const message = (source: string) => { const parsed = parseCondition(source, 'javascript'); return parsed.ok ? 'ok' : parsed.message; };
    expect(['a === b', '$x !== null', 'this.#n > 1', "s.length >= 2 || !done", "'k' in map"].map(message)).toEqual(Array(5).fill('ok')); expect(message('len(a) > 1')).toContain('a.length'); expect(message('a is None')).toContain('Python 조건'); expect(message('a == None')).toContain('null이나 undefined'); expect(message('a?.b === 1')).toContain('?.'); expect(message('f(1) > 0')).toContain('함수를 부를 수 없습니다'); expect(message('a // 2 == 1')).toContain('/를 쓰세요');
    for (const [source, language] of [['i === 5', 'python'], ['i === 5', 'c']] as const) expect(parseCondition(source, language)).toEqual({ ok: false, message: '같은지 비교하려면 ==를 쓰세요.' });
  });
  it('기록하지 않은 값은 없는 값으로 단정하지 않는다', async () => {
    const source = "const long = Array(60).fill(1), o = Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['k' + i, i])), m = new Map([[1, 2]]);\nlet end = 1;\nend++;", { steps } = await trace(source), ask = (condition: string) => { const { matches, problem } = searchRecord(steps, { line: 3, condition }, 'javascript', source); return problem === conditionProblem('missing') ? '모름' : matches.length > 0; };
    expect(['long.length === 60', 'long[50] === 1', 'long[70] === undefined', 'o.k3 === 3', 'o.k29 === 29', "'k2' in o", 'm.size === 1', 'm.a === 1', 'long === long', 'long === o'].map(ask)).toEqual([true, '모름', true, true, '모름', true, true, '모름', true, false]);
  });
});
