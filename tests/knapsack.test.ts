import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

// 브라우저 메시지 통로와 설치 경로만 대체하고 앱과 같은 워커·WASM을 재사용한다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult | TraceResult; error?: string };
let serial = 0;

beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
    python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
  } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) {
    if (!['status', 'prepared'].includes(msg.type)) reply = msg;
  } });
  await import('../src/workers/python.worker');
  handlers.set('python', self.onmessage as any);
  await import('../src/workers/c.worker');
  handlers.set('c', self.onmessage as any);
});
afterAll(() => vi.unstubAllGlobals());

interface Options {
  stdin?: string;
  files?: Record<string, string>;
  maxSteps?: number;
  maxOutputBytes?: number;
}

async function execute<T extends 'run' | 'trace'>(language: Language, type: T, code: string, opts: Options = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: {
    type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '', ...opts,
    files: { ...opts.files, [filename]: code },
  } });
  expect(reply?.id).toBe(id);
  expect(reply.type, reply.error).toBe(type + '-result');
  return reply.result as T extends 'run' ? ExecutionResult : TraceResult;
}

import { parseBag, bagCode, bagSelection, bagSteps, defaultKnapsack, observeBag, type Bag } from '../src/learning/knapsack';
import { getLearningTopicById } from '../src/learning';

const inputs = [
  defaultKnapsack, 'cap 3 | 2:5,2:5', 'cap 0 | 0:8,0:2,1:9',
  'cap 4 | 2:5', 'cap 2 | 3:8,5:10', 'cap 1 | 1:0',
  'cap 10 | 0:3,1:2,2:5,3:6,4:1,2:3', 'cap 3 | 2:8,3:1',
];

// 점화식과 독립적으로 모든 부분집합을 열거해 최적값과 동점 기준을 확인한다.
function bruteForce(bag: Bag, i: number, c: number) {
  let best={value:0,weight:0,selected:[] as number[]};
  for(let mask=1;mask<(1<<i);mask++) {
    let value=0, weight=0;
    const selected:number[]=[];
    for(let k=0;k<i;k++) if(mask & (1<<k)) {
      weight+=bag.items[k].w;
      value+=bag.items[k].v;
      selected.push(k+1);
    }
    if(weight<=c && value>best.value) best={value,weight,selected};
  }
  return best;
}

it.each(inputs)('모든 칸의 후보와 선택 조합을 부분집합과 대조한다 · %s',input=>{
  const bag=parseBag(input)!;
  const steps=bagSteps(bag);
  expect(steps).toHaveLength(1+bag.items.length*(bag.cap+1));
  expect(steps[0].state.dp.flat().every(x=>x===0)).toBe(true);
  for(const step of steps.slice(1)){
    const {i,c,skip,take}=step.state.decision!;
    const {w,v}=bag.items[i-1];
    expect(step.stepNumber).toBe((i-1)*(bag.cap+1)+c+1);
    expect(step.state.activeCell).toEqual([i,c]);
    expect(skip).toBe(bruteForce(bag,i-1,c).value);
    expect(take).toBe(c<w?null:bruteForce(bag,i-1,c-w).value+v);
    const best=bruteForce(bag,i,c);
    expect(step.state.dp[i][c]).toBe(best.value);
    expect(bagSelection(step.state)).toEqual({selected:best.selected,weight:best.weight});
  }
});
it.each(['','cap 1 |','cap -1 | 1:2','cap 11 | 1:2','cap 2 | 1:2 | 1:2','2:3,4','2:-1','1.5:3','2:3,',
  '1:2,1:2,1:2,1:2,1:2,1:2,1:2','2147483648:3','0:2147483647,1:1','1:2; print(1)'])('잘못된 입력을 거부한다 · %s',raw=>{
  expect(parseBag(raw)).toBeUndefined();
});
it('용량을 생략한 이전 형식, 공백, 숫자 용량을 지원한다',()=>{
  expect(parseBag(' 2 : 03 , 4:5 ')).toEqual(parseBag('7 | 2:3,4:5'));
});
for(const lang of ['python','c'] as const) describe(lang+' 배낭 실행 대조',()=>{
  let sample:TraceResult;
  const bag=parseBag(defaultKnapsack)!;
  beforeAll(async()=>{sample=await execute(lang,'trace',bagCode(bag,lang));},60000);
  it.each(inputs)('일반 실행과 추적, 각 대입의 두 후보와 결과 · %s',async input=>{
    const problem=parseBag(input)!;
    const code=bagCode(problem,lang);
    const run=await execute(lang,'run',code);
    const trace=await execute(lang,'trace',code,{maxSteps:400});
    const best=bruteForce(problem,problem.items.length,problem.cap);
    expect(run.ok).toBe(true);
    expect(run.stdout.split('\n')[0]).toBe('최대 가치: '+best.value);
    expect(trace).toMatchObject({ok:true,truncated:false,stdout:run.stdout,exitCode:0});
    const actual=observeBag(problem,lang,trace)!;
    expect(actual.value).toBe(best.value);
    expect(actual.records).toEqual(bagSteps(problem).slice(1).map(({state})=>{
      const {i,c,skip,take}=state.decision!;
      return {skip,take,result:state.dp[i][c]};
    }));
  });
  it('기본 예제와 일치하고 표준 출력에 의존하지 않는다',()=>{
    const topic=getLearningTopicById('algo-dp')!;
    expect(bagCode(bag,lang)).toEqual(lang==='c'?topic.cCode:topic.pythonCode);
    expect(observeBag(bag,lang,{...sample,stdout:'다른 출력'})!.records.at(-1)).toEqual({skip:9,take:11,result:11});
  });
  it('워커에서 실제로 잘린 표를 보류한다',async()=>{
    const trace=await execute(lang,'trace',bagCode(bag,lang),{maxSteps:45});
    expect(trace.truncated).toBe(true);
    expect(observeBag(bag,lang,trace)).toBeUndefined();
  });
  it.each(['language','simulation','stop','exception','exit','truncated','missing','duplicate','reorder','line','frame',
    'i','c','w','v','cap','n','skip','take','lost local','duplicate local','old slot','wrong write','short row','return','end'])('불완전한 기록 거부 · %s',kind=>{
    const trace=structuredClone(sample);
    const writes=trace.steps.filter(s=>s.line===(lang==='python'?13:16));
    const step=writes.at(-1)!;
    const pos=trace.steps.indexOf(step);
    const after=trace.steps[pos+Number(lang==='python')];
    const last=trace.steps.at(-1)!;
    const locals=step.frames.at(-1)!.locals;
    const dp=(s:typeof step)=>s.frames.at(-1)!.locals.find(v=>v.name==='dp')!.value.items!;
    switch(kind){
      case 'language': trace.language=lang==='python'?'c':'python'; break;
      case 'simulation': Object.assign(trace,{isRealExecution:false}); break;
      case 'stop': trace.terminatedReason='user'; break;
      case 'exception': step.event='exception'; break;
      case 'exit': trace.exitCode=1; break;
      case 'truncated': trace.truncated=true; break;
      case 'missing': trace.steps.splice(trace.steps.indexOf(writes[0]),1); break;
      case 'duplicate': trace.steps.splice(pos,0,step); break;
      case 'reorder': trace.steps[pos]=writes[1]; break;
      case 'line': step.line++; break;
      case 'frame': step.frames.at(-1)!.id='different'; break;
      case 'lost local': locals.splice(locals.findIndex(v=>v.name==='take'),1); break;
      case 'duplicate local': locals.push(locals[0]); break;
      case 'old slot': dp(after)[1].items![3].raw=5; break;
      case 'wrong write': dp(after)[4].items![7].raw=9; break;
      case 'short row': dp(after)[2].items!.pop(); break;
      case 'return': last.event='line'; break;
      case 'end': dp(last)[4].items![7].raw=1; break;
      default: locals.find(v=>v.name===kind)!.value.display='999';
    }
    expect(observeBag(bag,lang,trace)).toBeUndefined();
  });
});

import { compactCode, compactPlan, observeCompact } from '../src/learning/knapsackSpace';
const spaceInputs=[...inputs,'cap 10 | 0:0,0:0,0:0,0:0,0:0,0:0','cap 1 | 0:2147483647,1:0','cap 0 | 2147483647:1'];
it.each(spaceInputs)('한 줄의 모든 갱신 전후를 독립적인 부분집합 최적값과 대조 · %s',raw=>{
  const bag=parseBag(raw)!;
  const {updates,tableSize,arraySize}=compactPlan(bag);
  expect(tableSize).toBe((bag.cap+1)*(bag.items.length+1));
  expect(arraySize).toBe(bag.cap+1);
  expect(updates).toHaveLength(bag.items.length*arraySize);
  for(const [j,u] of updates.entries()){
    expect(u.c).toBe(bag.cap-j%arraySize);
    for(let c=0;c<=bag.cap;c++){
      expect(u.before[c]).toBe(bruteForce(bag,c>u.c?u.i:u.i-1,c).value);
      expect(u.after[c]).toBe(bruteForce(bag,c>=u.c?u.i:u.i-1,c).value);
    }
  }
});
for(const lang of ['python','c'] as const) describe(lang+' 배낭 저장 공간 비교',()=>{
  const bag=parseBag(defaultKnapsack)!;
  const code=compactCode(bag,lang);
  let sample:TraceResult;
  let table:NonNullable<ReturnType<typeof observeBag>>;
  beforeAll(async()=>{
    table=observeBag(bag,lang,await execute(lang,'trace',bagCode(bag,lang)))!;
    sample=await execute(lang,'trace',code);
  },60000);
  it.each(spaceInputs)('두 실행의 반대 순서와 실제 배열 상태, 최대 가치 · %s',async raw=>{
    const b=parseBag(raw)!;
    const compact=compactCode(b,lang);
    const run=await execute(lang,'run',compact);
    const trace=await execute(lang,'trace',compact,{maxSteps:400});
    const reference=observeBag(b,lang,await execute(lang,'trace',bagCode(b,lang),{maxSteps:400}))!;
    const expected=bruteForce(b,b.items.length,b.cap).value;
    expect(run.ok).toBe(true);
    expect(run.stdout.trim()).toBe('최대 가치: '+expected);
    expect(trace).toMatchObject({ok:true,stdout:run.stdout,truncated:false});
    expect(reference?.value).toBe(expected);
    const result=observeCompact(b,lang,reference,trace);
    expect(result?.value).toBe(expected);
    expect(result?.records).toEqual(compactPlan(b).updates.map(u=>({
      before:u.before,after:u.after,skip:u.skip,take:u.take,result:u.after[u.c],include:u.choice==='take',
    })));
  },20000);
  it('작은 용량부터 갱신하면 같은 물건을 두 번 더해 10이 된다',async()=>{
    const b=parseBag('cap 4 | 2:5')!;
    const wrong=compactCode(b,lang).replace('range(cap, -1, -1)','range(cap + 1)').replace('c = cap; c >= 0; c--','c = 0; c <= cap; c++');
    const trace=await execute(lang,'trace',wrong);
    expect(trace.stdout.trim()).toBe('최대 가치: 10');
    const t=observeBag(b,lang,await execute(lang,'trace',bagCode(b,lang)))!;
    expect(t.value).toBe(5);
    expect(observeCompact(b,lang,t,trace)).toBeUndefined();
  });
  it('실제 추적 제한으로 잘린 배열은 채점하지 않는다',async()=>{
    const trace=await execute(lang,'trace',code,{maxSteps:20});
    expect(trace.truncated).toBe(true);
    expect(observeCompact(bag,lang,table,trace)).toBeUndefined();
  });
  it.each(['language','simulation','stop','exit','exception','missing','extra','swap','frame','before','after','short',
    'end','return','table order','table result','table value','table size','i','c','skip','take','w','v','cap','n'])('불완전한 두 실행의 대조를 거부한다 · %s',kind=>{
    const trace=structuredClone(sample), t=structuredClone(table);
    const writes=trace.steps.filter(s=>s.line===(lang==='python'?13:16));
    const step=writes[3], k=trace.steps.indexOf(step), last=trace.steps.at(-1)!;
    const dp=(s:typeof step)=>s.frames.at(-1)!.locals.find(x=>x.name==='dp')!.value.items!;
    const before=trace.steps[k-Number(lang==='c')],after=trace.steps[k+Number(lang==='python')];
    switch(kind){
      case 'language':trace.language=lang==='python'?'c':'python';break;
      case 'simulation':Object.assign(trace,{isRealExecution:false});break;
      case 'stop':trace.terminatedReason='user';break;
      case 'exit':trace.exitCode=1;break;
      case 'exception':step.event='exception';break;
      case 'missing':trace.steps.splice(k,1);break;
      case 'extra':trace.steps.splice(k,0,step);break;
      case 'swap':trace.steps[k]=writes[4];break;
      case 'frame':step.frames.at(-1)!.id='other';break;
      case 'before':dp(before)[1].raw=42;break;
      case 'after':dp(after)[7].raw=42;break;
      case 'short':dp(after).pop();break;
      case 'end':dp(last)[0].raw=42;break;
      case 'return':last.event='line';break;
      case 'table order':t.records.reverse();break;
      case 'table result':t.records[4].result++;break;
      case 'table value':t.value++;break;
      case 'table size':t.records.pop();break;
      default:step.frames.at(-1)!.locals.find(x=>x.name===kind)!.value.display='999';
    }
    expect(observeCompact(bag,lang,t,trace)).toBeUndefined();
  });
});
