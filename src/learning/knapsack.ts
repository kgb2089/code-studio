import type { StudyLanguage as Language } from '../types/ide';
import type { AlgoStep } from '../types/learning';
import type { TraceResult, TraceVariable } from '../types/trace';

export const defaultKnapsack = 'cap 7 | 2:3, 3:4, 4:5, 5:8';
export type Bag = {
  cap: number;
  items: { w: number; v: number }[];
};

export function parseBag(raw: string): Bag | undefined {
  const parts = raw.split('|');
  const match = parts.length === 1 ? ['','7'] : parts[0].trim().match(/^(?:cap\s*)?(\d+)$/i);
  if (!match || parts.length > 2 || Number(match[1]) > 10) return;
  const items: Bag['items'] = [];
  let value = 0;
  for (const token of parts.at(-1)!.split(',')) {
    const item = token.trim().match(/^(\d+)\s*:\s*(\d+)$/);
    if (!item || items.length >= 6) return;
    const w = Number(item[1]), v = Number(item[2]);
    value += v;
    if (w > 2147483647 || value > 2147483647) return;
    items.push({ w, v });
  }
  return { cap: Number(match[1]), items };
}

export function bagCode({cap,items}: Bag, lang: Language) {
  const n = items.length;
  const weights = items.map(item => item.w).join(', ');
  const values = items.map(item => item.v).join(', ');
  return lang === 'python' ? `# 0/1 배낭 문제 · 담을 수 없으면 take는 -1
cap = ${cap}
wt = [${weights}]
val = [${values}]
n = len(wt)
dp = [[0] * (cap + 1) for _ in range(n + 1)]

for i in range(1, n + 1):
    w, v = wt[i - 1], val[i - 1]
    for c in range(cap + 1):
        skip = dp[i - 1][c]
        take = dp[i - 1][c - w] + v if c >= w else -1
        dp[i][c] = take if take > skip else skip

print("최대 가치:", dp[n][cap])
for row in dp:
    print(row)
` : `#include <stdio.h>

// 0/1 배낭 문제 · 담을 수 없으면 take는 -1
int main(void) {
    int cap = ${cap}, n = ${n};
    int wt[] = {${weights}};
    int val[] = {${values}};
    int dp[${n+1}][${cap+1}] = {0};
    int i = 0, c = 0;
    for (i = 1; i <= n; i++) {
        int w = wt[i - 1];
        int v = val[i - 1];
        for (c = 0; c <= cap; c++) {
            int skip = dp[i - 1][c];
            int take = c >= w ? dp[i - 1][c - w] + v : -1;
            dp[i][c] = take > skip ? take : skip;
        }
    }
    printf("최대 가치: %d\\n", dp[n][cap]);
    return 0;
}
`;
}

interface Decision {
  i: number;
  c: number;
  skip: number;
  take: number | null;
  choice: 'take' | 'skip' | 'tie' | 'heavy';
}

export type BagState = Bag & {
  dp: number[][];
  activeCell: [number, number] | null;
  decision?: Decision;
};

type BagStep = AlgoStep & { state: BagState };

export function bagSteps(bag: Bag): BagStep[] {
  const {cap,items} = bag;
  const dp = Array.from({length:items.length+1}, () => Array<number>(cap+1).fill(0));
  const steps: BagStep[] = [];
  function add(description: string, decision?: Decision) {
    const state: BagState = { items, cap, dp:dp.map(row => row.slice()), decision,
      activeCell: decision ? [decision.i, decision.c] : null };
    steps.push({stepNumber:steps.length,description,state});
  }
  add('0번 행은 물건이 없어서 모든 값이 0입니다. 표에서 확인할 칸을 선택하세요.');
  for (let i=1; i<=items.length; i++) {
    const {w,v} = items[i-1];
    for (let c=0; c<=cap; c++) {
      const skip=dp[i-1][c];
      const take=c<w ? null : dp[i-1][c-w]+v;
      const choice=take===null ? 'heavy' : take>skip ? 'take' : take===skip ? 'tie' : 'skip';
      dp[i][c]=take!==null && take>skip ? take : skip;
      const reason=choice==='heavy' ? '용량이 부족해 이전 행의 값을 유지합니다.'
        : choice==='tie' ? '두 값이 같습니다. 이 예제는 동점이면 현재 물건을 담지 않습니다.'
        : choice==='take' ? '담을 때의 가치가 더 큽니다.' : '담지 않을 때의 가치가 더 큽니다.';
      add(`dp[${i}][${c}] = ${dp[i][c]} · ${reason}`,{i,c,skip,take,choice});
    }
  }
  return steps;
}

// 선택한 부분 문제부터 역순으로 한 행씩 올라간다. 동점은 새 물건을 제외한다.
export function bagSelection({items,dp,decision}: BagState) {
  const selected: number[]=[];
  let c=decision?.c ?? 0;
  const capacity=c;
  for(let i=decision?.i ?? 0; i>0; i--) {
    if(dp[i][c]>dp[i-1][c]) {
      selected.push(i);
      c-=items[i-1].w;
    }
  }
  return { selected:selected.reverse(), weight:capacity-c };
}

function matchesTable(vars: TraceVariable[], expected: number[][]) {
  const tables=vars.filter(v=>v.name==='dp');
  if(tables.length!==1 || tables[0].value.kind!=='array') return false;
  const rows=tables[0].value.items;
  return rows?.length===expected.length && rows.every((row,i) =>
    row.items?.length===expected[i].length &&
    row.items.every((cell,c) => cell.raw===expected[i][c]));
}

// 표에 같은 숫자를 다시 써도 한 번의 갱신이다. 값의 변화 대신 대입 행을 센다.
export function observeBag(bag: Bag, lang: Language, trace: TraceResult) {
  if (!trace.ok || !trace.isRealExecution || trace.language!==lang || trace.exitCode!==0 ||
      trace.terminatedReason || trace.truncated || trace.steps.some(s=>s.event==='exception')) return;
  const py=lang==='python';
  const name=py?'<전역>':'main';
  const write=bagCode(bag,lang).split('\n').findIndex(s=>s.trim().startsWith('dp[i][c] ='))+1;
  const expected=bagSteps(bag);
  const last=trace.steps.at(-1);
  const id=last?.frames.at(-1)?.id;
  if(!id || last?.event!=='return' || last.functionName!==name || last.frames.at(-1)?.exitKind) return;
  const records: {skip:number; take:number|null; result:number}[]=[];
  for(const [k,step] of trace.steps.entries()) {
    if(step.line!==write) continue;
    const before=trace.steps[k-1], after=py?trace.steps[k+1]:step;
    const inputs=step.frames.at(-1);
    const output=after?.frames.at(-1);
    if(!before || !after || before.line!==write-1 || before.event!=='line' ||
        before.frames.at(-1)?.id!==id || step.event!=='line' || after.event!=='line' ||
        step.functionName!==name || after.functionName!==name || inputs?.id!==id || output?.id!==id ||
        inputs.functionName!==name || output.functionName!==name || inputs.exitKind || output.exitKind) return;
    const pos=records.length+1;
    const state=expected[pos]?.state;
    if(!state?.decision) return;
    const {i,c,skip,take}=state.decision;
    const {w,v}=bag.items[i-1];
    const locals=new Map(inputs.locals.map(x=>[x.name,x.value]));
    if(locals.size!==inputs.locals.length) return;
    const fields={cap:bag.cap,n:bag.items.length,i,c,w,v,skip,take:take ?? -1};
    for(const [key,value] of Object.entries(fields)) {
      const cell=locals.get(key);
      if(cell?.kind!=='primitive' || cell.type!=='int' || cell.display!==String(value) ||
          (cell.raw!==undefined && cell.raw!==value)) return;
    }
    const previous=expected[pos-1].state;
    if(!matchesTable((py?inputs:before.frames.at(-1)!).locals,previous.dp) ||
        !matchesTable(output.locals,state.dp)) return;
    const result=output.locals.find(v=>v.name==='dp')!.value.items![i].items![c].raw as number;
    records.push({skip:Number(locals.get('skip')!.display),take:take===null?null:Number(locals.get('take')!.display),result});
  }
  if(records.length!==expected.length-1 ||
      !matchesTable(last.frames.at(-1)!.locals,expected.at(-1)!.state.dp)) return;
  return {records, line:write, value:records.at(-1)!.result};
}
