import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 함수 종속. 속성은 한 글자이고 AB처럼 이어 적는다. */
export type Rule = readonly [from: string, to: string];
export interface Scheme { all: string; rules: readonly Rule[]; sets: readonly string[] }
const sorted = (letters: Iterable<string>) => [...new Set(letters)].sort().join('');
const holds = (have: string, need: string) => [...need].every(letter => have.includes(letter));
/** 폐포와, 차례로 쓴 종속의 번호 */
export function closure(rules: readonly Rule[], start: string): { reach: string; used: number[] } {
  let reach = sorted(start); const used: number[] = [];
  for (let more = true; more;) { more = false; rules.forEach(([from, to], i) => { if (holds(reach, from) && !holds(reach, to)) { reach = sorted(reach + to); used.push(i); more = true; } }); }
  return { reach, used };
}
export type Kind = '후보키' | '슈퍼키' | '키가 아님';
export function kindOf({ all, rules }: Pick<Scheme, 'all' | 'rules'>, set: string): Kind {
  if (closure(rules, set).reach !== all) return '키가 아님';
  return [...set].some(letter => closure(rules, set.replace(letter, '')).reach === all) ? '슈퍼키' : '후보키';
}
const subsets = (all: string) => Array.from({ length: 2 ** all.length - 1 }, (_, n) => [...all].filter((_, i) => n + 1 >> i & 1).join(''));
export const candidates = (scheme: Pick<Scheme, 'all' | 'rules'>) => subsets(scheme.all).filter(set => kindOf(scheme, set) === '후보키').sort((a, b) => a.length - b.length || a.localeCompare(b));
const shapes: Rule[][] = [[['A', 'B'], ['B', 'C'], ['CD', 'E']], [['A', 'BC'], ['CD', 'E'], ['E', 'A']], [['AB', 'C'], ['C', 'D'], ['D', 'E']], [['A', 'B'], ['BC', 'D'], ['D', 'E']], [['AB', 'CD'], ['D', 'E'], ['E', 'A']]];
export const firstScheme: Scheme = { all: 'ABCDE', rules: shapes[0], sets: ['A', 'AD', 'ACD', 'CD'] };
export function randomScheme(random: Random): Scheme {
  const all = 'ABCDE', mixed = shuffled([...all], random), swap = (letters: string) => sorted([...letters].map(letter => mixed[all.indexOf(letter)])), rules = shapes[between(random, 0, shapes.length - 1)].map(([from, to]) => [swap(from), swap(to)] as Rule);
  const small = subsets(all).filter(set => set.length < 4), of = (kind: Kind) => shuffled(small.filter(set => kindOf({ all, rules }, set) === kind), random), wrong = of('키가 아님').filter(set => closure(rules, set).used.length), sets = [of('후보키')[0], of('슈퍼키')[0], wrong[0], wrong[1]];
  return { all, rules, sets: shuffled(sets, random) };
}
export function closureSteps(scheme: Scheme): WalkStep[] {
  const { all, rules, sets } = scheme;
  return sets.flatMap((set, i): WalkStep[] => {
    const { reach, used } = closure(rules, set), kind = kindOf(scheme, set), partial = used.length > 1 ? closure([rules[used[0]]], set).reach : set, extra = [...all].find(letter => !reach.includes(letter)), others = [partial, set, extra ? sorted(reach + extra) : all.replace(rules.at(-1)![1][0], ''), all, all.slice(1)].map(sorted), options = [...new Set([reach, ...others])].slice(0, 4).sort((a, b) => a.length - b.length || a.localeCompare(b));
    const spare = [...set].find(letter => closure(rules, set.replace(letter, '')).reach === all), now = `${i + 1}번째 묶음 · ${set}`;
    return [{ now, ask: `${set}의 폐포는?`, ...listed(reach, options), told: used.length ? used.map(at => rules[at].join(' → ')).join(', ') + `의 차례로 써서 ${reach}입니다.` : '쓸 수 있는 화살표가 없습니다.', why: pick => { const mine = options[pick]; return mine !== reach && [...reach].every(letter => mine.includes(letter)) ? `${[...mine].find(letter => !reach.includes(letter))}를 알아낼 길이 없습니다.` : '화살표를 더 쓸 수 있습니다. 왼쪽을 모두 가진 화살표를 찾으세요.'; } },
      { now, ask: `${set}는 무엇일까요?`, ...listed(kind, [['후보키', '더 뺄 수 없음'], ['슈퍼키', '뺄 것이 있음'], ['키가 아님', '모두 알 수 없음']]), told: kind === '후보키' ? '폐포가 모든 속성이고, 하나라도 빼면 그렇지 않습니다.' : kind === '슈퍼키' ? `${spare}를 빼도 폐포가 모든 속성입니다. 최소성이 없습니다.` : `${[...all].filter(letter => !reach.includes(letter)).join(', ')}를 알 수 없습니다.`, why: () => kind === '키가 아님' ? '폐포가 모든 속성인지 먼저 보세요.' : '폐포는 모든 속성입니다. 하나씩 빼 보아도 그런지 확인하세요.' }];
  });
}
