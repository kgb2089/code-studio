import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { readStack, runJavaScript, type RunOptions } from '../src/engines/js/runner';

/** 시험 도구가 먼저 듣지 않게 하고, 처리하지 않은 거부를 실행기에 넘긴다. */
const onRejection: RunOptions['onRejection'] = fail => { const old = process.listeners('unhandledRejection'); process.removeAllListeners('unhandledRejection'); process.on('unhandledRejection', fail); return () => { process.off('unhandledRejection', fail); old.forEach(each => process.on('unhandledRejection', each)); }; };
const run = (code: string, extra: Partial<RunOptions> = {}) => runJavaScript({ filename: 'main.js', files: { 'main.js': code, ...extra.files }, stdin: '', onRejection, ...extra, ...(extra.files ? { files: { 'main.js': code, ...extra.files } } : {}) });
const folder = mkdtempSync(join(tmpdir(), 'js-')); afterAll(() => rmSync(folder, { recursive: true }));

const programs: [name: string, code: string, stdin?: string][] = [
  ['값 출력', "console.log(1,'a',[1,2,{a:'b'}],null,undefined);console.log([1.5,-0]);console.error('e')"],
  ['표준 입력 한꺼번에', "const lines=require('fs').readFileSync(0).toString().trim().split('\\n');for(const l of lines){const [a,b]=l.split(' ').map(Number);console.log(a+b)}", '3 4\n5 6\n'],
  ['readline 이벤트', "const rl=require('readline').createInterface({input:process.stdin});const a=[];rl.on('line',l=>a.push(l)).on('close',()=>{console.log(a);process.exit()})", '3\n1 2 3\n'],
  ['readline 반복', "const rl=require('readline').createInterface({input:process.stdin});(async()=>{for await(const l of rl)console.log('>',l);console.log('end')})()", 'kim\n20\n'],
  ['readline 질문', "const rl=require('readline').createInterface({input:process.stdin,output:process.stdout});rl.question('a? ',a=>{rl.question('b? ',b=>{console.log(+a + +b);rl.close()})})", '1\n2\n'],
  ['stdin 이벤트', "let d='';process.stdin.setEncoding('utf8');process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.stringify(d)))", 'a b\nc'],
  ['실행 순서', "setTimeout(()=>console.log('t'),0);process.nextTick(()=>console.log('n'));Promise.resolve().then(()=>console.log('p'));console.log('s')"],
  ['타이머 안의 순서', "setTimeout(()=>{console.log('t1');Promise.resolve().then(()=>console.log('p1'));process.nextTick(()=>console.log('n1'))});setTimeout(()=>console.log('t2'))"],
  ['타이머와 반복', "setTimeout(()=>console.log(1),40);setTimeout(()=>console.log(2),5);let n=0;const h=setInterval(()=>{console.log('k',++n);if(n==2)clearInterval(h)},12)"],
  ['async와 await', "async function f(){await null;console.log('a');await new Promise(r=>setTimeout(r,5));console.log('b')}f();f();console.log('c')"],
  ['종료 코드', "process.exitCode=3;process.on('exit',c=>console.log('bye',c));console.log('x')"], ['바로 끝내기', "process.exit(4);console.log('never')"],
  ['묶음과 세기', "console.group('G');console.log('in\\nner');console.groupEnd();console.log('out');console.count();console.count('z');console.count()"], ['표', "console.table([{a:1,b:'x'},{a:2,c:true}]);console.table([1,'b']);console.table([[1,2],[3,4]])"],
  ['클래스', "class A{constructor(){this.x=1}get y(){return 2}static s=1}class B extends A{#p=1}console.log(new B(),A,B,[new A()],{f(){},g:()=>1})"],
  ['events', "const {EventEmitter}=require('events');const e=new EventEmitter();e.once('a',x=>console.log('once',x));e.on('a',x=>console.log('on',x));e.emit('a',1);console.log(e.emit('a',2),e.emit('zz'),e.listenerCount('a'))"],
  ['path', "const p=require('path');console.log(p.join('a','..','b','c.txt'),p.basename('/x/y.js','.js'),p.extname('a.b.c'),p.dirname('/a/b'),p.join('/a','./b/'))"],
  ['util', "const u=require('util');console.log(u.inspect({a:{b:1}},{depth:0}),u.format('%i','42px'));u.promisify(setTimeout)(3).then(()=>console.log('w'))"],
  ['assert', "const a=require('assert');a.strictEqual(1,1);a.deepStrictEqual({a:[1]},{a:[1]});try{a.equal(1,2,'msg')}catch(e){console.log(e.name,e.message)}"], ['Buffer', "const b=Buffer.from('한글');console.log(b.length,b.toString(),b.toString('hex'))"],
  ['느슨한 모드', "x=5;console.log(x,this===module.exports,typeof require);label:for(let i=0;i<3;i++){for(let j=0;j<3;j++){if(j==1)continue label;console.log(i,j)}}"], ['생성기', "function* g(){yield 1;yield* [2,3];return 4}console.log([...g()],g().next())"],
  ['잡은 거부', "new Promise((_, r)=>r(new Error('x'))).catch(e=>console.log('caught',e.message));Promise.allSettled([Promise.reject(1),2]).then(v=>console.log(v))"],
  ['잡지 않은 오류', "console.log(1);throw new Error('bad')"], ['잡지 않은 거부', "Promise.reject(new TypeError('rej'))"], ['타이머 안의 오류', "setTimeout(()=>{nope()},1);setTimeout(()=>console.log('never'),30)"], ['문법 오류', 'let a=1;\nlet a=2;'], ['글을 던지기', "throw 'str'"], ['끝없는 재귀', 'function f(){f()}f()'], ['없는 모듈', "require('nope')"],
];
describe('Node.js와 같은 결과', () => {
  it.each(programs)('%s', async (_, code, stdin = '') => {
    const file = join(folder, 'main.cjs'); writeFileSync(file, code); const real = spawnSync(process.execPath, [file], { input: stdin, encoding: 'utf8' }), mine = await run(code, { stdin });
    expect([mine.stdout, mine.exitCode]).toEqual([real.stdout, real.status]); expect(mine.ok).toBe(real.status === 0);
  });
});
describe('오류의 위치', () => {
  it('줄과 열, 부른 차례를 내 파일의 이름으로 알려 준다', async () => {
    const result = await run("function f(x){\n  return x.a.b;\n}\nf({});"); expect(result.diagnostics).toMatchObject([{ file: 'main.js', line: 2, column: 14, severity: 'error', message: "TypeError: Cannot read properties of undefined (reading 'b')" }]); expect(result.terminatedReason).toBe('runtime_error');
    expect(result.stderr).toBe("main.js:2\n  return x.a.b;\n             ^\n\nTypeError: Cannot read properties of undefined (reading 'b')\n    at f (main.js:2:14)\n    at main.js:4:1\n");
  });
  it('실행하기 전에 문법 오류를 찾는다', async () => {
    const result = await run("console.log('나오지 않음');\nif (1) {\n  let a = ;\n}"); expect(result).toMatchObject({ ok: false, stdout: '', terminatedReason: 'compile_error', diagnostics: [{ line: 3, column: 11, message: 'SyntaxError: Unexpected token' }] });
    expect((await run('function f() {\n  if (1) {\n}')).diagnostics[0].message).toBe('SyntaxError: Unexpected end of input'); expect((await run("const s = 'a;")).diagnostics[0].message).toContain('Unterminated string');
  });
  it('Safari의 stack도 읽는다', () => { expect(readStack('f@blob:x/1:2:9\n@blob:x/1:5:2\nrun@https://app/worker.js:1:1', ['a.js'], [4], ['blob:x/1'])).toEqual([{ path: 'a.js', line: 2, column: 9, name: 'f' }, { path: 'a.js', line: 5, column: 2, name: '' }]); expect(readStack('at g (cs-js-0.js:1:30)', ['a.js'], [20], ['cs-js-0.js'])).toEqual([{ path: 'a.js', line: 1, column: 10, name: 'g' }]); });
  it('첫 줄 앞에 덧붙인 글자를 열에서 뺀다', async () => { expect((await run('  nope();')).diagnostics[0]).toMatchObject({ line: 1, column: 3 }); const shifted = await run('  nope();', { evaluate: source => ({ value: (0, eval)(`          ${source}\n//# sourceURL=shifted.js`), url: 'shifted.js', shift: 10 }) }); expect(shifted.diagnostics[0]).toMatchObject({ line: 1, column: 3 }); });
});
describe('여러 파일', () => {
  it('require로 부르고 같은 모듈은 한 번만 실행한다', async () => {
    const files = { 'lib/a.js': "console.log('load');exports.n=1;exports.up=()=>++exports.n", 'lib/index.js': "module.exports=require('./a')", 'data.txt': '글' };
    expect((await run("const a=require('./lib/a.js'),b=require('./lib');a.up();console.log(b.n,a===b,require('fs').readFileSync('data.txt','utf8'),require('fs').existsSync('no'))", { files })).stdout).toBe('load\n2 true 글 false\n');
  });
  it('import와 export를 쓰고 맨 바깥에서 기다린다', async () => {
    const files = { 'm.js': "export let n = 1;\nexport const up = () => { n++; };\nexport default class Box { v = 1 }\nexport function hi() { return 'hi'; }\nconst a = 2; export { a as b };", 'all.js': "export * from './m.js';\nexport { hi as hello } from './m.js';\nexport * as inner from './m.js';" };
    const result = await run("import Box, { n, up, b,\n  hi } from './m.js';\nimport * as all from './all.js';\nimport fs, { existsSync } from 'node:fs';\nup();\nconsole.log(new Box(), b, hi(), all.n, all.hello(), all.inner.b, existsSync === fs.existsSync, await Promise.resolve(7));\nnope();", { files });
    expect(result.stdout).toBe('Box { v: 1 } 2 hi 2 hi 2 true 7\n'); expect(result.diagnostics).toMatchObject([{ line: 7, column: 1 }]);
    expect((await run("import { zz } from './m.js';", { files })).stderr).toContain("does not provide an export named 'zz'");
    expect((await run("import a from './p.js';\nconsole.log(a);", { files: { 'p.js': 'export default (1 + 2) * 2;' } })).stdout).toBe('6\n'); expect((await run("import a from './p.js';\nconsole.log(a);", { files: { 'p.js': 'export\ndefault (7)' } })).stdout).toBe('7\n');
  });
  it('다른 파일의 오류는 그 파일의 줄로 알려 주고, 프로젝트 밖은 불러오지 않는다', async () => {
    expect((await run("require('./b.js')", { files: { 'b.js': '\n\nboom();' } })).diagnostics).toMatchObject([{ file: 'b.js', line: 3 }]); expect((await run("require('./b.js')", { files: { 'b.js': 'let a;\nlet a;' } })).diagnostics).toMatchObject([{ file: 'b.js', line: 2 }]);
    for (const name of ['../../src/App.tsx', 'https://example.com/a.js', 'react']) expect((await run(`import(${JSON.stringify(name)}).catch(e => console.log(e.code))`)).stdout).toBe('MODULE_NOT_FOUND\n');
  });
});
describe('실행 중 입력과 한도', () => {
  it('모자란 입력을 한 줄씩 물어보고, 끝나면 null이나 close로 알린다', async () => {
    const answers = ['민지\n', '20\n', ''], seen: string[] = [], ask = (stdout: string) => { seen.push(stdout); return answers.shift() ?? ''; };
    const result = await run("const a=prompt('이름? ');console.log('안녕',a);console.log(Number(prompt('나이? '))+1);console.log(prompt())", { ask }); expect(result.stdout).toBe('이름? 안녕 민지\n나이? 21\nnull\n'); expect(seen[0]).toBe('이름? '); expect(seen[1]).toBe('이름? 안녕 민지\n나이? ');
    const lines = ['1\n', '2\n', '']; expect((await run("const rl=require('readline').createInterface({input:process.stdin});let s=0;rl.on('line',l=>s+=+l);rl.on('close',()=>console.log(s))", { ask: () => lines.shift()! })).stdout).toBe('3\n');
  });
  it('적어 둔 입력이 있으면 물어보지 않는다', async () => { let asked = 0; expect((await run('console.log(prompt(),prompt())', { stdin: '1\n', ask: () => { asked++; return '9\n'; } })).stdout).toBe('1 null\n'); expect(asked).toBe(0); });
  it('긴 출력을 자르고 알린다', async () => { const result = await run("for(let i=0;i<999;i++)console.log('0123456789')", { maxOutput: 1000 }); expect(result.stdout).toHaveLength(1000); expect(result).toMatchObject({ ok: true, truncatedOutput: true, stdoutTruncated: true }); });
  it('전역의 setTimeout을 바꿔 두어도 기다린다', async () => { const before = globalThis.setTimeout; try { expect((await run('setTimeout(()=>console.log(1),15)', { install: { set setTimeout(value: typeof globalThis.setTimeout) { globalThis.setTimeout = value; } } })).stdout).toBe('1\n'); } finally { globalThis.setTimeout = before; } });
});
