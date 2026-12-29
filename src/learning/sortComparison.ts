import type { ExecutionResult, StudyLanguage as Language } from '../types/ide';
import { generateLearningSteps } from './generators';

export const methods = [
  ['bubble','버블','한 바퀴 동안 교환이 없으면 멈춥니다.'],
  ['selection','선택','최솟값을 찾기 위해 남은 구간을 끝까지 비교합니다.'],
  ['insertion','삽입','새 값보다 큰 원소를 오른쪽으로 한 칸씩 밉니다.'],
  ['merge','병합','홀수 길이는 왼쪽을 한 칸 더 길게 나눕니다. 남은 원소를 배치해도 이동을 셉니다.'],
  ['quick','퀵','마지막 값을 피벗으로 삼습니다. 피벗이 한쪽 끝에 치우치면 비교가 늘어납니다.'],
  ['heap','힙','최대 힙을 만들고 루트를 끝으로 보내는 과정과 힙을 다시 맞추는 과정을 모두 셉니다.'],
] as const;

export function sortInput(raw:string) {
  const text=raw.trim();
  if(!/^[+-]?\d+(?:(?:\s*,\s*|\s+)[+-]?\d+)*$/.test(text)) return;
  const values=text.split(/[,\s]+/).map(Number);
  if(values.length>12 || values.some(n=>n < -2147483648 || n > 2147483647)) return;
  return values.map(n=>n===0?0:n);
}

export function compareSorts(values:number[]) {
  const raw=values.join(',');
  return methods.map(([name,title,note])=>{
    const id='algo-'+name+'-sort';
    const last=generateLearningSteps(id,raw).at(-1)!;
    return {name,id,title,note,comparisons:last.comparisons!,swaps:last.swaps??0,moves:last.moves??0,
      sorted:last.state.values as number[]};
  });
}

export type OutputRunner=(lang:Language,code:string)=>Promise<ExecutionResult | undefined>;

// 입력과 정렬 방법, 세 집계, 전체 결과가 일치해야 성공이다.
export function matchesSorts(values:number[],lang:Language,result:ExecutionResult) {
  if(!result.ok || result.language!==lang || result.exitCode!==0 || result.terminatedReason ||
    result.stdoutTruncated || result.truncatedOutput) return false;
  const lines=result.stdout.replace(/\r\n/g,'\n').trim().split('\n');
  const sorted=values.slice().sort((a,b)=>a-b);
  return lines.length===methods.length+1 && lines[0]==='input '+values.join(' ') &&
    compareSorts(values).every(({name,comparisons,swaps,moves,sorted:actual},i)=>
      actual.length===sorted.length && sorted.every((x,k)=>x===actual[k]) &&
      lines[i+1]===[name,comparisons,swaps,moves,...sorted].join(' '));
}
