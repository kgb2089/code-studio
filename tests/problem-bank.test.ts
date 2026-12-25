import { expect, it } from 'vitest';
import { concepts, findProblems, levels, problemBank } from '../src/learning/problemBank';
import { ALL_LEARNING_TOPICS, getLearningTopicById } from '../src/learning';

// 공개 예시가 지문대로 계산되는지 작은 입력용 독립 계산으로 대조한다.
// 시험용 함수는 앱에 넣지 않는다.
function checkSample(id: string, input: string): string {
  const [n, ...a] = input.split(/\s+/).map(Number);
  const [k, ...b] = a;
  const chars = [...input];
  const lines = input.split('\n').slice(1).map(row => row.split(' ').map(Number));
  const sum = (items: number[]) => items.reduce((s,x) => s+x,0);
  const neighbors = (v: number) => lines.filter(edge => edge.includes(v)).map(([x,y]) => x===v ? y : x);
  switch (id) {
    case 'CS-101': return String(a.findIndex(v=>v<0)+1);
    case 'CS-102': return String(chars.slice(1).filter((c,i)=>chars[i]!==c).length);
    case 'CS-103': return a.reverse().join(' ');
    case 'CS-104': return String(b[k] ?? 0);
    case 'CS-105': return String(a.sort((x,y)=>x-y)[Math.floor(n/2)]);
    case 'CS-106': return String(b.sort((x,y)=>Math.abs(x-k)-Math.abs(y-k)||x-y)[0]);
    case 'CS-107': return String(Array.from({length:n},(_,i)=>neighbors(i+1)).filter(row=>!row.length).length);
    case 'CS-108': {
      const grow = (i: number): number => i===1 ? n : i===2 ? k : grow(i-1)+grow(i-2);
      return String(grow(b[0]));
    }
    case 'CS-201': {
      const totals = Array.from({length:n-k+1},(_,i)=>sum(b.slice(i,i+k)));
      const best = Math.max(...totals);
      return [totals.indexOf(best)+1,best].join(' ');
    }
    case 'CS-202': return input.match(/([A-Z])\1*/g)!.map(group=>group[0]+group.length).join('');
    case 'CS-203': {
      const kept: number[] = [];
      for (const v of a) v===0 ? kept.pop() : kept.push(v);
      return [kept.length,sum(kept)].join(' ');
    }
    case 'CS-204': return a.map((v,i)=>[v,i+1]).sort(([x],[y])=>x-y).map(row=>row[1]).join(' ');
    case 'CS-205': return lines.map(([s,t],i)=>[-s,t,i+1]).sort((x,y)=>x[0]-y[0] || x[1]-y[1] || x[2]-y[2]).map(x=>x[2]).join(' ');
    case 'CS-206': return lines.slice(1).map(([l,r])=>lines[0].filter(x=>x>=l && x<=r).length).join('\n');
    case 'CS-207': {
      const first = neighbors(1);
      const reached = new Set([...first,...first.flatMap(neighbors)]);
      reached.delete(1);
      return String(reached.size);
    }
    case 'CS-208': {
      const options = Array.from({length:2**n},(_,mask)=>mask)
        .filter(mask=>!(mask & (mask<<1))).map(mask=>sum(a.filter((_,i)=>mask & (1<<i))));
      return String(Math.max(...options));
    }
    case 'CS-301': {
      let longest = 0;
      for (let i=0;i<n;i++) for (let j=i+1;j<=n;j++) {
        if (sum(a.slice(i,j))===0) longest=Math.max(longest,j-i);
      }
      return String(longest);
    }
    case 'CS-302': {
      for (let i=1;i<=input.length;i++) {
        const prefix=input.slice(0,i);
        if (input.length%i===0 && prefix.repeat(input.length/i)===input) return prefix+' '+input.length/i;
      }
      throw Error(id);
    }
    case 'CS-303': return a.map((v,i)=>a.slice(i+1).findIndex(x=>x>v)+1).join(' ');
    case 'CS-304': {
      let denied=0;
      const ends: number[]=[];
      for (const [t,w] of lines) {
        if (ends.filter(x=>x>t).length===k) denied++;
        else ends.push(Math.max(t,...ends)+w);
      }
      return denied+' '+Math.max(...ends);
    }
    case 'CS-305': {
      const hours=new Set<number>();
      for(const [start,end] of lines) for(let i=start;i<end;i++) hours.add(i);
      return String(hours.size);
    }
    case 'CS-306': {
      const cost=(items:number[], boxes:number):number => boxes===1 ? sum(items) :
        Math.min(sum(items),...items.slice(1).map((_,i)=>Math.max(sum(items.slice(0,i+1)),cost(items.slice(i+1),boxes-1))));
      return String(cost(b,k));
    }
    case 'CS-307': {
      const dist=Array(n).fill(Infinity);
      dist[0]=0;
      for(let i=1;i<n;i++) for (const [u,v,w] of lines) dist[v-1]=Math.min(dist[v-1],dist[u-1]+w);
      return dist.includes(Infinity)?'-1':String(Math.max(...dist));
    }
    case 'CS-308': {
      function best(r:number,c:number):number {
        if(r<0 || c<0 || lines[r][c]<0) return -Infinity;
        if(r+c===0) return lines[0][0];
        return lines[r][c]+Math.max(best(r-1,c),best(r,c-1));
      }
      return String(Math.max(-1,best(n-1,k-1)));
    }
    default: throw Error('검산 누락 '+id);
  }
}

it('기존 28개 주제의 연습과 새 문제를 구분하고 번호와 제목이 겹치지 않는다',()=>{
  expect(ALL_LEARNING_TOPICS).toHaveLength(28);
  expect(problemBank).toHaveLength(24);
  expect(new Set(problemBank.map(p=>p.id)).size).toBe(24);
  expect(new Set(problemBank.map(p=>p.title)).size).toBe(24);
  for (const p of problemBank) {
    expect(p.id).toMatch(/^CS-\d{3}$/);
    expect(getLearningTopicById(p.topicId)).toBeTruthy();
    expect(ALL_LEARNING_TOPICS.some(t=>t.practice.title===p.title)).toBe(false);
    expect(p.samples).toHaveLength(2);
    expect(p.samples[0].input).not.toBe(p.samples[1].input);
    expect([p.title,p.statement,p.input,p.output,...p.tags].every(s=>s.trim())).toBe(true);
  }
});
it.each(problemBank.flatMap(p=>p.samples.map((s,i)=>[p.id,i+1,s] as const)))('%s 예시 %d의 출력 검산',(id,_,sample)=>{
  expect(checkSample(id,sample.input)).toBe(sample.output);
});
it.each(concepts)('%s 개념에는 각 난이도별로 한 문제가 있고 교차 필터가 일치한다',concept=>{
  expect(findProblems({concept})).toHaveLength(3);
  for (const level of levels) {
    const found = findProblems({concept,level});
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({level,concept});
  }
});
it.each(levels)('%s의 8문제를 기존 순서대로 찾는다', level=>{
  expect(findProblems({level}).map(p=>p.concept)).toEqual(concepts);
});
it.each([
  ['  cs  203 ', 'CS-203'], ['CS-303','CS-303'],['ＣＳ３０５','CS-305'],
  ['두 번  bfs','CS-207'], ['이진탐색   상자','CS-306'],['dp 격자','CS-308'],
  ['색이 달라지는', 'CS-102'], ['스택  파도', 'CS-303'], ['입문 영하','CS-101'],
])('검색어의 표기와 순서를 처리한다 · %s',(query,id)=>{
  expect(findProblems({query}).map(p=>p.id)).toEqual([id]);
});
it('빈 검색과 일치하지 않는 검색 후에도 원본을 보존한다',()=>{
  const before = JSON.stringify(problemBank);
  expect(findProblems({query:'  '})).toEqual(problemBank);
  expect(findProblems({level:'기초',concept:'큐',query:'배열'})).toEqual([]);
  expect(findProblems({query:'[.*+?'})).toEqual([]);
  expect(JSON.stringify(problemBank)).toBe(before);
});
