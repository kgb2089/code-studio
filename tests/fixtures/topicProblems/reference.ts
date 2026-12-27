import type { Values } from '../../../src/learning/topicProblems/spec';

export interface Reference {
  /** 지문을 그대로 옮긴 느린 계산. 앱의 예시 풀이와 다른 방법으로 적는다. 작은 입력에만 쓴다. */
  solve(values: { n: number; k: number; x: number; m: number; q: number; a: number[]; b: number[]; s: string; t: string; rows: number[][]; all: Values }): string | number | readonly (string | number)[];
  /** 두 예시는 통과하지만 틀린 Python 풀이. 시작 코드의 풀이 자리에 넣는다. */
  wrong: string;
  mistake: string;
}
export type References = Record<string, Reference>;

export function answerOf(reference: Reference, all: Values, shape: 'one' | 'line' | 'lines'): string {
  const { head, texts, lists } = all, names = Object.values(lists), table = names.find(rows => rows.length !== 1 || rows[0]?.length !== undefined && !lists.a?.includes(rows[0]) && !lists.b?.includes(rows[0]));
  const result = reference.solve({ n: head.n, k: head.k, x: head.x, m: head.m, q: head.q, a: lists.a?.[0] ?? [], b: lists.b?.[0] ?? [], s: texts[0] ?? '', t: texts[1] ?? '', rows: table ?? [], all });
  return Array.isArray(result) ? result.join(shape === 'lines' ? '\n' : ' ') : String(result);
}
export const sum = (list: readonly number[]) => list.reduce((total, value) => total + value, 0);
export const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => i + from);
/** 이어진 모든 구간 */
export const spans = <T,>(list: readonly T[]) => list.flatMap((_, i) => range(list.length - i, 1).map(size => list.slice(i, i + size)));
