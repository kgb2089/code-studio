import type { AlgoStep } from '../types/learning';
import { josa } from './cs/josa';

/* 연결 리스트로 만든 다항식과 가용 공간 */
export interface Term { coef: number; exp: number }
export interface PolyState { a: Term[]; b: Term[]; /** 결과. from은 노드를 얻은 곳이다. */ c: (Term & { reused: boolean })[]; /** 지금 보는 항의 자리 */ at: [number, number]; /** 가용 공간에 있는 빈 노드의 수 */ free: number; /** 새로 만든 노드의 수 */ made: number; returned?: boolean }
/** 계수:지수를 쉼표로 나눈 두 식. 지수는 큰 것부터 서로 다르게 적는다. */
export function polyInput(raw: string): [Term[], Term[]] | undefined {
  const sides = raw.split('|'); if (sides.length !== 2) return;
  const read = (side: string) => { const terms: Term[] = []; for (const part of side.trim().split(/\s*,\s*/)) { const match = /^([-+]?\d{1,2})\s*:\s*(\d{1,2})$/.exec(part); if (!match) return; const coef = Number(match[1]), exp = Number(match[2]); if (!coef || terms.length && terms.at(-1)!.exp <= exp) return; terms.push({ coef, exp }); } return terms.length <= 5 ? terms : undefined; };
  const a = read(sides[0]), b = read(sides[1]); return a && b ? [a, b] : undefined;
}
export const polyHint = '계수:지수를 쉼표로 나누고 두 식 사이에 |를 넣으세요. 식마다 1~5개이고, 계수는 0이 아니며, 지수는 큰 것부터 서로 다르게 적습니다.';
export const defaultPoly = '5:4, 2:2, 7:0 | 3:5, 4:4, -2:2';
const raised = (exp: number) => exp < 2 ? '' : [...String(exp)].map(digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('');
/** 3x² - x + 7처럼 사람이 적는 모양 */
export const polyText = (terms: readonly Term[]) => terms.map(({ coef, exp }, i) => (i ? coef < 0 ? ' - ' : ' + ' : coef < 0 ? '-' : '') + (Math.abs(coef) === 1 && exp ? '' : Math.abs(coef)) + (exp ? 'x' + raised(exp) : '')).join('') || '0';
/** 처음부터 가용 공간에 있던 빈 노드의 수 */
export const freeAtFirst = 2;
export function polySteps(raw: string): AlgoStep[] {
  const [a, b] = polyInput(raw) ?? polyInput(defaultPoly)!, c: PolyState['c'] = [], steps: AlgoStep[] = []; let i = 0, j = 0, free = freeAtFirst, made = 0;
  const add = (description: string, more: Partial<PolyState> = {}) => steps.push({ stepNumber: steps.length, description, state: { a, b, c: [...c], at: [i, j], free, made, ...more } });
  const take = (term: Term) => { const reused = free > 0; if (reused) free--; else made++; c.push({ ...term, reused }); return reused ? '가용 공간의 빈 노드를 꺼내 씁니다.' : '가용 공간이 비어 새 노드를 만듭니다.'; };
  add(`두 식을 더합니다. 노드마다 계수와 지수가 있고 지수가 큰 것부터 이어져 있습니다. 가용 공간에는 전에 쓰고 돌려준 빈 노드가 ${free}개 있습니다.`);
  while (i < a.length && j < b.length) {
    const x = a[i], y = b[j];
    if (x.exp === y.exp) {
      const coef = x.coef + y.coef, how = coef ? take({ coef, exp: x.exp }) : ''; i++; j++;
      add(coef ? `지수가 ${josa(String(x.exp), '으로', '로')} 같으므로 계수를 더합니다. ${x.coef} + ${y.coef < 0 ? `(${y.coef})` : y.coef} = ${coef}. ${how}` : `지수가 ${josa(String(x.exp), '으로', '로')} 같고 계수의 합이 0입니다. 항이 사라지므로 노드를 만들지 않습니다.`, { at: [i - 1, j - 1] });
    } else {
      const first = x.exp > y.exp, term = first ? x : y, how = take(term); add(`지수 ${josa(String(x.exp), '과', '와')} ${y.exp} 가운데 큰 쪽인 ${first ? '첫째' : '둘째'} 식의 항을 옮깁니다. ${how}`); if (first) i++; else j++;
    }
  }
  while (i < a.length || j < b.length) { const first = i < a.length, how = take(first ? a[i] : b[j]); add(`${first ? '둘째' : '첫째'} 식이 끝났으므로 남은 항을 그대로 옮깁니다. ${how}`); if (first) i++; else j++; }
  add(`더하기 완료! 결과는 ${polyText(c)}입니다. 새로 만든 노드는 ${made}개입니다.`);
  free += a.length + b.length;
  add(`다 쓴 두 식의 노드 ${a.length + b.length}개를 가용 공간에 돌려줍니다. 식마다 마지막 노드의 next만 바꾸면 통째로 이어집니다.`, { returned: true });
  return steps;
}
