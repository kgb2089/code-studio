import type { AlgoStep } from '../types/learning';
import { josa } from './cs/josa';
import { sortInput } from './sortComparison';

/** 길이의 절반부터 1까지 반씩 줄인 간격 */
export const halves = (n: number) => { const gaps: number[] = []; for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) gaps.push(gap); return gaps; };

export function shellSteps(raw: string): AlgoStep[] {
  const a = [...sortInput(raw) ?? sortInput(defaultShell)!], n = a.length, gaps = halves(n), steps: AlgoStep[] = [];
  let comparisons = 0, moves = 0;
  const add = (description: string, more: Partial<AlgoStep> = {}) => steps.push({ stepNumber: steps.length, description, comparisons, moves, state: { values: [...a] }, ...more });
  add(gaps.length ? `셸 정렬 시작. 값이 ${n}개이므로 간격은 ${gaps.join(', ')}의 차례로 줄어듭니다.` : '값이 하나뿐이라 정렬할 것이 없습니다.');
  for (const gap of gaps) {
    add(gap > 1 ? `간격 ${gap}: ${gap}칸 떨어진 값끼리 한 무리로 보고 삽입 정렬을 합니다.` : '간격 1: 보통의 삽입 정렬입니다. 이미 거의 정렬되어 조금만 밀면 됩니다.', { secondaryHighlights: Array.from({ length: n }, (_, i) => i).filter(i => i % gap === 0) });
    for (let i = gap; i < n; i++) {
      const key = a[i]; let j = i;
      while (j >= gap) {
        comparisons++;
        if (a[j - gap] <= key) break;
        a[j] = a[j - gap]; moves++;
        add(`${key}보다 큰 a[${j - gap}] = ${josa(String(a[j]), '을', '를')} ${gap}칸 뒤로 옮깁니다.`, { highlights: [j - gap, j] });
        j -= gap;
      }
      a[j] = key;
      add(j === i ? `a[${i}] = ${josa(String(key), '은', '는')} ${gap}칸 왼쪽의 ${josa(String(a[i - gap]), '과', '와')} 견주어 그대로 둡니다.` : `빈자리 a[${j}]에 ${josa(String(key), '을', '를')} 놓습니다.`, { highlights: j === i ? [i - gap, i] : [], secondaryHighlights: j === i ? [] : [j] });
    }
  }
  if (gaps.length) add(`셸 정렬 완료! (비교 ${comparisons}회, 이동 ${moves}회)`, { sortedIndices: a.map((_, i) => i) });
  return steps;
}
export const defaultShell = '31, 12, 27, 8, 19, 5, 24, 10';

/** 기수 정렬의 입력. 0 이상의 정수 1~10개, 세 자리까지 */
export function bucketInput(raw: string) {
  const text = raw.trim(); if (!/^\d{1,3}(?:(?:\s*,\s*|\s+)\d{1,3})*$/.test(text)) return;
  const values = text.split(/[,\s]+/).map(Number); return values.length > 10 ? undefined : values;
}
export const bucketHint = '0부터 999까지의 정수를 1~10개 입력하세요.';
export const places = ['일', '십', '백'] as const;
export interface BucketState { values: number[]; buckets: number[][]; /** 지금 보는 자리. 1, 10, 100 */ place: number; /** 방금 넣은 통 */ active?: number }
export const defaultRadix = '53, 204, 7, 431, 126, 84, 350, 62';
export function radixSteps(raw: string): AlgoStep[] {
  let values = [...bucketInput(raw) ?? bucketInput(defaultRadix)!]; const steps: AlgoStep[] = [], rounds = String(Math.max(...values)).length, empty = () => Array.from({ length: 10 }, (): number[] => []); let moves = 0;
  const add = (description: string, state: BucketState, more: Partial<AlgoStep> = {}) => steps.push({ stepNumber: steps.length, description, moves, state: { ...state, values: [...state.values], buckets: state.buckets.map(list => [...list]) }, ...more });
  add(`기수 정렬 시작. 가장 큰 수가 ${rounds}자리이므로 ${rounds}번 나누어 담습니다. 값끼리 크기를 견주지 않습니다.`, { values, buckets: empty(), place: 1 });
  for (let round = 0, place = 1; round < rounds; round++, place *= 10) {
    const buckets = empty();
    values.forEach((value, i) => { const digit = Math.floor(value / place) % 10; buckets[digit].push(value); moves++; add(`${value}의 ${places[round]}의 자리는 ${digit}입니다. ${digit}번 통의 뒤에 넣습니다.`, { values, buckets, place, active: digit }, { highlights: [i] }); });
    values = buckets.flat(); moves += values.length;
    add(`0번 통부터 차례로, 통마다 먼저 넣은 것부터 꺼냅니다. ${round ? `아래 ${['두', '세'][round - 1]} 자리까지` : '일의 자리만'} 보면 정렬되어 있습니다.`, { values, buckets: empty(), place }, round === rounds - 1 ? {} : { secondaryHighlights: values.map((_, i) => i) });
  }
  add(`기수 정렬 완료! (비교 0회, 이동 ${moves}회)`, { values, buckets: empty(), place: 10 ** (rounds - 1) }, { sortedIndices: values.map((_, i) => i) });
  return steps;
}
