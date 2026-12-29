import type { StudyLanguage as Language } from '../types/ide';
import type { TraceResult, TraceVariable } from '../types/trace';
import { bagSteps, type Bag, type observeBag } from './knapsack';

export function compactCode({items,cap}: Bag, lang: Language) {
  const weights = items.map(x=>x.w).join(', ');
  const values = items.map(x=>x.v).join(', ');
  return lang==='python' ? `# 0/1 배낭 · 큰 용량부터 갱신하기
cap = ${cap}
wt = [${weights}]
val = [${values}]
n = len(wt)
dp = [0] * (cap + 1)

for i in range(1, n + 1):
    w, v = wt[i - 1], val[i - 1]
    for c in range(cap, -1, -1):
        skip = dp[c]
        take = dp[c - w] + v if c >= w else -1
        dp[c] = take if take > skip else skip

print("최대 가치:", dp[cap])
` : `#include <stdio.h>

// 0/1 배낭 · 큰 용량부터 갱신하기
int main(void) {
    int cap = ${cap}, n = ${items.length};
    int wt[] = {${weights}};
    int val[] = {${values}};
    int dp[${cap+1}] = {0};
    int i = 0, c = 0;
    for (i = 1; i <= n; i++) {
        int w = wt[i - 1];
        int v = val[i - 1];
        for (c = cap; c >= 0; c--) {
            int skip = dp[c];
            int take = c >= w ? dp[c - w] + v : -1;
            dp[c] = take > skip ? take : skip;
        }
    }
    printf("최대 가치: %d\\n", dp[cap]);
    return 0;
}
`;
}

// 같은 물건을 처리하는 동안 큰 용량 쪽만 이번 행의 값으로 바뀐다.
export function compactPlan(bag: Bag) {
  const width=bag.cap+1;
  const steps=bagSteps(bag);
  const row=Array<number>(width).fill(0);
  const updates=[];
  for(let i=1;i<=bag.items.length;i++) {
    for(let c=bag.cap;c>=0;c--) {
      const tableIndex=(i-1)*width+c;
      const {dp,decision}=steps[tableIndex+1].state;
      const before=row.slice();
      row[c]=dp[i][c];
      updates.push({...decision!, tableIndex, before, after:row.slice()});
    }
  }
  return {updates, tableSize:(bag.items.length+1)*width, arraySize:width};
}

function readRow(locals:TraceVariable[], expected:number[]) {
  const arrays=locals.filter(x=>x.name==='dp');
  if(arrays.length!==1) return;
  const {kind,items}=arrays[0].value;
  if(kind!=='array' || items?.length!==expected.length ||
      !expected.every((x,c)=>items[c]?.raw===x)) return;
  return items.map(v=>v.raw as number);
}

type TableResult = NonNullable<ReturnType<typeof observeBag>>;

// 두 실행의 순서가 반대이므로 물건과 용량으로 2차원 기록을 찾아 짝짓는다.
export function observeCompact(bag:Bag, lang:Language, table:TableResult, trace:TraceResult) {
  if(!trace.ok || trace.exitCode!==0 || !trace.isRealExecution || trace.language!==lang ||
     trace.terminatedReason || trace.truncated || trace.steps.some(s=>s.event==='exception')) return;
  const {updates}=compactPlan(bag);
  if(table.records.length!==updates.length) return;
  const py=lang==='python';
  const name=py?'<전역>':'main';
  const last=trace.steps.at(-1);
  const end=last?.frames.at(-1);
  if(!end?.id || end.exitKind || end.functionName!==name || last?.event!=='return' || last.functionName!==name) return;
  const write=compactCode(bag,lang).split('\n').findIndex(s=>s.trim().startsWith('dp[c] ='))+1;
  const records: {
    before:number[]; after:number[]; skip:number; take:number|null; result:number; include:boolean;
  }[]=[];
  for(const [k,step] of trace.steps.entries()) {
    if(step.line!==write) continue;
    const update=updates[records.length];
    if(!update) return;
    const {i,c,tableIndex}=update;
    const {w,v}=bag.items[i-1];
    const prev=trace.steps[k-1];
    const next=py?trace.steps[k+1]:step;
    if(prev?.line!==write-1 || !next || [prev,step,next].some(s=>{
      const frame=s.frames.at(-1);
      return s.event!=='line' || s.functionName!==name || frame?.id!==end.id ||
        frame.functionName!==name || frame.exitKind;
    })) return;
    const vars=step.frames.at(-1)!.locals;
    const locals=new Map(vars.map(x=>[x.name,x.value]));
    if(locals.size!==vars.length) return;
    const before=readRow(py?vars:prev.frames.at(-1)!.locals,update.before);
    const after=readRow(next.frames.at(-1)!.locals,update.after);
    if(!before || !after) return;
    const skip=before[c];
    const take=c<w?null:before[c-w]+v;
    for(const [key,x] of Object.entries({cap:bag.cap,n:bag.items.length,i,c,w,v,skip,take:take??-1})) {
      const field=locals.get(key);
      if(field?.kind!=='primitive' || field.type!=='int' || field.display!==String(x) ||
        (field.raw!==undefined && field.raw!==x)) return;
    }
    const ref=table.records[tableIndex];
    if(!ref || ref.skip!==skip || ref.take!==take || ref.result!==after[c]) return;
    records.push({before,after,skip,take,result:after[c],include:take!==null && take>skip});
  }
  const final=readRow(end.locals,updates.at(-1)!.after);
  if(!final || records.length!==updates.length || final[bag.cap]!==table.value) return;
  return {records, tableValue:table.value, value:final[bag.cap], line:write};
}
