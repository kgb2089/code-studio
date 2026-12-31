import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import type { Sorting } from '../../sorting';
import { listed, numbered, type WalkStep } from '../../walk';

/** 두 집합의 연산 */
export interface Pair { a: readonly number[]; b: readonly number[] }
export const both = ({ a, b }: Pair) => a.filter(x => b.includes(x)), either = ({ a, b }: Pair) => [...new Set([...a, ...b])].sort((x, y) => x - y);
export const minus = (a: readonly number[], b: readonly number[]) => a.filter(x => !b.includes(x));
export const braces = (list: readonly (number | string)[]) => list.length ? `{${list.join(', ')}}` : '∅';
export const firstPair: Pair = { a: [1, 2, 4, 6], b: [2, 3, 6, 7, 8] };
export function randomPair(random: Random): Pair {
  for (;;) { const pick = () => shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random).slice(0, between(random, 4, 5)).sort((x, y) => x - y), it = { a: pick(), b: pick() }; if (both(it).length > 0 && both(it).length < 4 && minus(it.a, it.b).length > 0 && minus(it.b, it.a).length > 0) return it; }
}
const sets = (right: readonly number[], others: readonly (readonly number[])[]) => { const labels = [...new Set([right, ...others].map(braces))].slice(0, 4); return listed(braces(right), [...labels].sort((x, y) => x.length - y.length || (x < y ? -1 : 1))); };
export function pairSteps(it: Pair): WalkStep[] {
  const { a, b } = it, cap = both(it), cup = either(it), left = minus(a, b), right = minus(b, a), odd = left.length + right.length;
  return [
    { now: '교집합', ask: 'A ∩ B는?', ...sets(cap, [cup, left, right]), told: `두 원이 겹친 곳에 있는 ${braces(cap)}입니다.`, why: () => 'A와 B에 모두 들어 있는 것만 고르세요.' },
    { now: '합집합의 크기', ask: 'A ∪ B의 원소는 몇 개일까요?', ...numbered(cup.length, [a.length + b.length, cap.length, odd], '개'), told: `${a.length} + ${b.length} − ${cap.length} = ${cup.length}개입니다.`, why: () => '두 집합의 크기를 더하면 겹친 것을 두 번 세게 됩니다.' },
    { now: '차집합', ask: 'A − B는?', ...sets(left, [right, cap, [...left, ...right].sort((x, y) => x - y)]), told: `A에만 있는 ${braces(left)}입니다.`, why: () => 'A에서 B에도 있는 것을 지우고 남은 것입니다. 앞뒤를 바꾸면 달라집니다.' },
    { now: '대칭 차집합', ask: 'A ⊕ B의 원소는 몇 개일까요?', ...numbered(odd, [cup.length, left.length, cap.length], '개'), told: `한쪽에만 있는 것이 ${left.length} + ${right.length} = ${odd}개입니다.`, why: () => '둘 가운데 꼭 한쪽에만 있는 것을 세세요.' },
    { now: '곱집합', ask: 'A × B의 원소는 몇 개일까요?', ...numbered(a.length * b.length, [a.length + b.length, cup.length, a.length * b.length + 1], '개'), told: `순서쌍의 앞을 ${a.length}가지, 뒤를 ${b.length}가지로 고르므로 ${a.length * b.length}개입니다.`, why: () => '앞은 A에서, 뒤는 B에서 고른 순서쌍을 모두 셉니다.' },
    { now: '멱집합', ask: 'A의 부분집합은 모두 몇 개일까요?', ...numbered(2 ** a.length, [a.length * 2, a.length ** 2 + 1, 2 ** a.length - 1], '개'), told: `원소마다 넣거나 빼므로 2를 ${a.length}번 곱한 ${2 ** a.length}개입니다. 공집합과 A 자신도 셉니다.`, why: () => '원소 하나마다 넣는 것과 빼는 것의 두 가지입니다.' },
  ];
}

/** 화살표 그림. to[i]는 i에서 나가는 화살표가 닿는 곳들이다. */
export interface Arrows { to: readonly (readonly number[])[]; size: number }
export const kinds = ['함수가 아니다', '단사이기만 하다', '전사이기만 하다', '전단사이다', '함수이지만 둘 다 아니다'] as const;
export function kindOfArrows({ to, size }: Arrows): number {
  if (to.some(list => list.length !== 1)) return 0;
  const hit = new Set(to.map(([at]) => at)), one = hit.size === to.length, onto = hit.size === size; return one && onto ? 3 : one ? 1 : onto ? 2 : 4;
}
export const firstArrows: readonly Arrows[] = [{ to: [[1], [0], [3]], size: 4 }, { to: [[0], [0, 2], [1]], size: 3 }, { to: [[2], [0], [1]], size: 3 }, { to: [[0], [2], [0], [1]], size: 3 }, { to: [[1], [1], [0]], size: 3 }];
export function randomArrows(random: Random): readonly Arrows[] {
  const found = new Map<number, Arrows>();
  while (found.size < kinds.length) { const size = between(random, 3, 4), from = between(random, 3, 4), to = Array.from({ length: from }, () => [between(random, 0, size - 1)]); if (random() < .25) { const at = between(random, 0, from - 1), more = between(random, 0, size - 1); to[at] = random() < .5 ? [] : [...new Set([...to[at], more])]; } const it = { to, size }, kind = kindOfArrows(it); if (!found.has(kind)) found.set(kind, it); }
  return shuffled([...found.values()], random);
}
export const arrowSteps = (list: readonly Arrows[]): WalkStep[] => list.map((it, i): WalkStep => {
  const kind = kindOfArrows(it), none = it.to.findIndex(each => !each.length), many = it.to.findIndex(each => each.length > 1), hits = Array.from({ length: it.size }, (_, at) => it.to.filter(each => each.includes(at)).length), met = hits.findIndex(count => count > 1), left = hits.indexOf(0), name = (at: number) => 'abcd'[at] ?? '';
  const told = [none >= 0 ? `${none + 1}에서 나가는 화살표가 없으므로 함수가 아닙니다.` : `${many + 1}에서 화살표가 둘 나가므로 함수가 아닙니다.`, `화살표가 모인 곳은 없지만 ${josa(name(left), '이', '가')} 남았습니다.`, `모두 화살표를 받았지만 ${name(met)}에 둘 이상 모였습니다.`, '오른쪽 점마다 화살표가 꼭 하나씩입니다. 역함수도 있습니다.', `${name(met)}에 둘 이상 모였고 ${name(left)}에는 하나도 없습니다.`][kind];
  return { now: `${i + 1}번째 그림`, ask: '어떤 짝일까요?', ...listed(kinds[kind], kinds), told, why: () => '먼저 왼쪽 점마다 화살표가 꼭 하나씩 나가는지 보세요. 그다음 오른쪽 점에 둘이 모이는지, 남는 점이 있는지 봅니다.' };
});

export const turns: Sorting = { names: ['역', '이', '대우', '부정'], ask: '처음 문장의 무엇일까요?', notes: ['앞뒤를 바꾼 것입니다.', '자리는 그대로 두고 둘 다 부정한 것입니다.', '앞뒤를 바꾸고 둘 다 부정한 것입니다.', '앞은 참인데 뒤가 거짓이라고 한 것입니다.'],
  cases: [
    { text: '새이면 날개가 있다 ⇒ 날개가 있으면 새이다', kind: 0, why: '앞뒤만 바꾸었습니다. 잠자리도 날개가 있으므로 이것은 거짓입니다.' }, { text: '로그인하면 글을 쓴다 ⇒ 글을 쓰면 로그인한 것이다', kind: 0, why: '부정하지 않고 자리만 바꾸었습니다.' },
    { text: '새이면 날개가 있다 ⇒ 새가 아니면 날개가 없다', kind: 1, why: '자리는 그대로이고 둘 다 부정했습니다. 역과 참 거짓이 같습니다.' }, { text: '로그인하면 글을 쓴다 ⇒ 로그인하지 않으면 글을 쓰지 않는다', kind: 1, why: '앞은 앞에, 뒤는 뒤에 두고 부정했습니다.' },
    { text: '새이면 날개가 있다 ⇒ 날개가 없으면 새가 아니다', kind: 2, why: '바꾸고 부정했습니다. 처음 문장과 언제나 함께 참입니다.' }, { text: '로그인하면 글을 쓴다 ⇒ 글을 쓰지 않으면 로그인하지 않은 것이다', kind: 2, why: '자리를 바꾸고 둘 다 부정한 대우입니다.' },
    { text: '새이면 날개가 있다 ⇒ 새인데 날개가 없는 것이 있다', kind: 3, why: '이면이 거짓이 되는 단 한 경우를 말합니다. P ∧ ¬Q입니다.' }, { text: '로그인하면 글을 쓴다 ⇒ 로그인했는데 글을 쓰지 않는다', kind: 3, why: '앞은 참, 뒤는 거짓이라고 했습니다.' }] };
export const laws: Sorting = { names: ['이면 바꾸기', '드모르간', '분배', '흡수'], ask: '어떤 법칙일까요?', notes: ['화살표를 없애고 앞을 부정해 ∨로 잇습니다.', '¬이 안으로 들어가며 ∧와 ∨가 바뀝니다.', '밖의 것을 괄호 안에 나누어 줍니다.', '넓은 쪽이 좁은 쪽을 삼켜 하나만 남습니다.'],
  cases: [
    { text: '¬A → B ≡ A ∨ B', kind: 0, why: '화살표의 앞을 부정하고 ∨로 바꾸었습니다. ¬¬A는 A입니다.' }, { text: 'A → ¬B ≡ ¬A ∨ ¬B', kind: 0, why: '화살표가 ∨로 바뀌며 앞의 A가 부정되었습니다.' },
    { text: '¬(A ∧ ¬B) ≡ ¬A ∨ B', kind: 1, why: '¬이 안으로 들어가며 ∧가 ∨로 바뀌었습니다.' }, { text: '¬(¬A ∨ B) ≡ A ∧ ¬B', kind: 1, why: '¬이 안으로 들어가며 ∨가 ∧로 바뀌었습니다.' },
    { text: 'A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C)', kind: 2, why: 'A를 B와 C에 나누어 주었습니다.' }, { text: '(A ∨ B) ∧ (A ∨ C) ≡ A ∨ (B ∧ C)', kind: 2, why: '함께 든 A를 밖으로 묶어 냈습니다. 거꾸로 써도 분배입니다.' },
    { text: 'A ∧ (A ∨ B) ≡ A', kind: 3, why: 'A가 참이면 괄호도 참이고, A가 거짓이면 모두 거짓입니다. B는 상관없습니다.' }, { text: '(A ∧ B) ∨ B ≡ B', kind: 3, why: 'B가 참이면 참, 거짓이면 거짓이므로 B만 남습니다.' }] };
export const proofs: Sorting = { names: ['직접 증명', '대우 증명', '모순 증명', '반례'], ask: '어떤 방법일까요?', notes: ['가정에서 시작해 결론에 이릅니다.', '결론의 부정에서 시작해 가정의 부정에 이릅니다.', '가정과 결론의 부정을 함께 두고 모순을 찾습니다.', '맞지 않는 것 하나를 들어 거짓임을 보입니다.'],
  cases: [
    { text: '두 홀수를 2a + 1, 2b + 1이라 하고 더해서 짝수임을 보인다', kind: 0, why: '가정한 두 홀수에서 바로 계산해 결론에 이르렀습니다.' }, { text: 'n이 6의 배수라 하고 n = 6k = 3 × 2k로 써서 3의 배수임을 보인다', kind: 0, why: '가정을 식으로 바꾸어 결론까지 갔습니다.' },
    { text: 'n²이 홀수이면 n도 홀수임을 보이려고 n이 짝수라 하고 n²이 짝수임을 보인다', kind: 1, why: '결론의 부정에서 시작해 가정의 부정에 이르렀습니다.' }, { text: 'xy가 홀수이면 둘 다 홀수임을 보이려고, 하나가 짝수이면 xy가 짝수임을 보인다', kind: 1, why: '뒤를 부정한 것에서 앞을 부정한 것을 얻었습니다.' },
    { text: '√2를 기약분수라고 하면 위와 아래가 모두 짝수가 되어 약분된다', kind: 2, why: '기약분수라는 것과 어긋나는 일이 생겼습니다.' }, { text: '소수가 유한하다고 하고 모두 곱해 1을 더하면 새 소수가 나온다', kind: 2, why: '모두 모았다고 했는데 빠진 것이 나와 모순입니다.' },
    { text: '모든 n에 대해 n² + n + 11이 소수라는 말에 n = 10이면 121 = 11 × 11임을 보인다', kind: 3, why: '맞지 않는 n 하나로 거짓임을 보였습니다.' }, { text: '제곱이 같으면 두 수가 같다는 말에 3과 −3을 든다', kind: 3, why: '3² = (−3)²이지만 두 수는 다릅니다.' }] };
export const walks: Sorting = { names: ['오일러 경로', '오일러 회로', '해밀턴 경로', '해밀턴 회로'], ask: '무엇을 찾는 일일까요?', notes: ['간선을 한 번씩, 처음과 끝이 다릅니다.', '간선을 한 번씩, 처음으로 돌아옵니다.', '정점을 한 번씩, 처음과 끝이 다릅니다.', '정점을 한 번씩, 처음으로 돌아옵니다.'],
  cases: [
    { text: '제설차가 모든 도로를 한 번씩 지나며, 끝나는 곳은 어디든 좋다', kind: 0, why: '도로는 간선이고 돌아오지 않아도 되므로 오일러 경로입니다.' }, { text: '붓을 떼지 않고 모든 선을 한 번씩 그려 다른 점에서 끝낸다', kind: 0, why: '선을 한 번씩 지나고 처음과 끝이 다릅니다.' },
    { text: '청소차가 차고에서 나와 모든 골목을 한 번씩 지나 차고로 돌아온다', kind: 1, why: '골목은 간선이고 처음으로 돌아옵니다.' }, { text: '전시관의 모든 복도를 한 번씩 지나 들어온 문으로 나간다', kind: 1, why: '복도가 간선이고 들어온 곳으로 돌아옵니다.' },
    { text: '체스의 말이 64칸을 한 번씩 밟고 아무 데서나 멈춘다', kind: 2, why: '칸이 정점이고 돌아오지 않아도 됩니다.' }, { text: '모든 역을 한 번씩만 들르고 마지막 역에서 여행을 마친다', kind: 2, why: '역은 정점이고 처음과 끝이 다릅니다.' },
    { text: '외판원이 모든 도시를 한 번씩 들르고 집으로 돌아온다', kind: 3, why: '도시는 정점이고 처음으로 돌아옵니다.' }, { text: '모든 비트열을 한 번씩 적되 한 비트씩만 바꾸어 처음으로 돌아온다', kind: 3, why: '비트열이 정점입니다. 그레이 코드가 초입방체의 해밀턴 회로입니다.' }] };
export const sortings = { turns, laws, proofs, walks };

/** 귀납법으로 보일 식. sum(n)은 왼쪽의 합, term(n)은 n번째 항이다. */
export interface Claim { left: string; right: string; term(n: number): number; total(n: number): number; hypo: string; adds: readonly [string, string, string]; next: readonly [string, string, string] }
export const claims: readonly Claim[] = [
  { left: '1 + 2 + … + n', right: 'n(n + 1) ÷ 2', term: n => n, total: n => n * (n + 1) / 2, hypo: '1 + 2 + … + k = k(k + 1) ÷ 2', adds: ['k + 1', 'k', '1'], next: ['(k + 1)(k + 2) ÷ 2', 'k(k + 2) ÷ 2', '(k + 1)² ÷ 2'] },
  { left: '2 + 4 + … + 2n', right: 'n(n + 1)', term: n => 2 * n, total: n => n * (n + 1), hypo: '2 + 4 + … + 2k = k(k + 1)', adds: ['2(k + 1)', '2k', '2'], next: ['(k + 1)(k + 2)', 'k(k + 3)', '(k + 1)² + 2'] },
  { left: '1 + 2 + 4 + … + 2ⁿ⁻¹', right: '2ⁿ − 1', term: n => 2 ** (n - 1), total: n => 2 ** n - 1, hypo: '1 + 2 + … + 2ᵏ⁻¹ = 2ᵏ − 1', adds: ['2ᵏ', '2ᵏ⁺¹', '1'], next: ['2ᵏ⁺¹ − 1', '2ᵏ⁺¹ + 1', '3 × 2ᵏ − 1'] },
  { left: '1 + 5 + 9 + … + (4n − 3)', right: 'n(2n − 1)', term: n => 4 * n - 3, total: n => n * (2 * n - 1), hypo: '1 + 5 + … + (4k − 3) = k(2k − 1)', adds: ['4k + 1', '4k − 3', '4'], next: ['(k + 1)(2k + 1)', '(k + 1)(2k − 1)', 'k(2k + 3)'] },
];
export const firstClaim = 0, randomClaim = (random: Random) => between(random, 0, claims.length - 1);
export function claimSteps(which: number): WalkStep[] {
  const { left, right, term, total, hypo, adds, next } = claims[which], swap = (list: readonly [string, string, string]) => which % 2 ? [list[1], list[0], list[2]] : [list[2], list[1], list[0]];
  return [
    { now: '기초 단계', ask: `n = 1일 때 왼쪽은 ${term(1)}입니다. 오른쪽 ${right}의 값은?`, ...numbered(total(1), [total(1) + 1, total(1) + 2, 0]), told: `양쪽이 ${total(1)}로 같으므로 n = 1일 때 참입니다.`, why: () => '식의 n 자리에 모두 1을 넣으세요.' },
    { now: '귀납 가정', ask: '무엇을 참이라고 할까요?', ...listed('n = k일 때의 식', ['n = k일 때의 식', 'n = k + 1일 때의 식', '모든 n에 대한 식']), told: `${hypo}이라고 합니다.`, why: pick => pick === 1 ? '그것은 이제부터 보여야 할 것입니다.' : '모두 참이라고 하면 증명할 것이 남지 않습니다.' },
    { now: '귀납 단계', ask: '양쪽에 무엇을 더하면 왼쪽이 n = k + 1일 때의 합이 될까요?', ...listed(adds[0], swap(adds)), told: `더할 것은 (k + 1)번째 항 ${adds[0]}입니다.`, why: () => `왼쪽 ${left}에서 n이 k + 1일 때의 마지막 항을 구하세요.` },
    { now: '식 정리하기', ask: '오른쪽을 정리하면 어떤 꼴이 되어야 할까요?', ...listed(next[0], swap(next)), told: `${right}의 n에 k + 1을 넣은 꼴이므로 n = k + 1일 때도 참입니다.`, why: () => `오른쪽 식 ${right}의 n 자리에 k + 1을 넣어 보세요. k에 작은 수를 넣어 견주어도 됩니다.` },
    { now: '결론', ask: '이제 무엇을 말할 수 있을까요?', ...listed('모든 자연수 n에 대해 참이다', ['k와 k + 1일 때만 참이다', '모든 자연수 n에 대해 참이다', '충분히 큰 n에 대해서만 참이다']), told: `1에서 시작해 2, 3, 4로 끝없이 이어집니다. n = 5이면 양쪽이 ${total(5)}입니다.`, why: () => '첫 도미노가 넘어졌고, 하나가 넘어지면 다음도 넘어집니다.' },
  ];
}
/** a(1) = first, a(n) = times × a(n − 1) + plus */
export interface Recur { first: number; times: number; plus: number }
export const valuesOf = ({ first, times, plus }: Recur, count: number) => { const list = [first]; while (list.length < count) list.push(list.at(-1)! * times + plus); return list; };
export const shiftOf = ({ times, plus }: Recur) => plus / (times - 1);
export const firstRecur: Recur = { first: 1, times: 3, plus: 2 };
export const randomRecur = (random: Random): Recur => { const times = between(random, 2, 4), shift = between(random, 1, 3); return { first: between(random, 1, 4), times, plus: shift * (times - 1) }; };
export function recurSteps(it: Recur): WalkStep[] {
  const { first, times, plus } = it, list = valuesOf(it, 6), shift = shiftOf(it), head = first + shift;
  return [...[1, 2, 3].map((at): WalkStep => ({ now: `n = ${at + 1}`, ask: `a(${at + 1})은?`, ...numbered(list[at], [list[at] - plus, times * (list[at - 1] + plus), list[at] + times]), told: `${times} × ${list[at - 1]} + ${plus} = ${list[at]}입니다.`, why: () => `바로 앞의 값에 먼저 ${josa(String(times), '을', '를')} 곱하고 ${josa(String(plus), '을', '를')} 더하세요.` })),
    { now: '규칙 찾기', ask: `모든 값에 같은 수를 더했더니 꼭 ${times}배씩 커집니다. 더한 수는?`, ...numbered(shift, [plus, shift + 1, plus + 1, shift + 2, shift + 3]), told: `${list.slice(0, 4).map(value => value + shift).join(', ')}이므로 ${times}배씩 커집니다.`, why: pick => { const value = numbered(shift, [plus, shift + 1, plus + 1, shift + 2, shift + 3]).options[pick].label; return `${josa(value, '을', '를')} 더하면 ${list.slice(0, 3).map(each => each + Number(value)).join(', ')}입니다. 나누어 보세요.`; } },
    { now: '일반항', ask: `a(n) + ${shift}은 첫 값 ${head}에 ${josa(String(times), '을', '를')} 몇 번 곱한 것일까요?`, ...listed('n − 1번', ['n − 1번', 'n번', 'n + 1번']), told: `a(n) = ${head} × ${times}ⁿ⁻¹ − ${shift}입니다.`, why: () => 'n = 1이면 아직 한 번도 곱하지 않았습니다.' },
    { now: '확인하기', ask: `일반항으로 a(5)를 구하면?`, ...numbered(list[4], [list[4] + shift, head * times ** 5 - shift, list[3] + plus]), told: `${head} × ${times ** 4} − ${shift} = ${list[4]}입니다. 앞에서부터 구한 값과 같습니다.`, why: () => `${josa(String(times), '을', '를')} 네 번 곱한 뒤 처음에 더했던 ${josa(String(shift), '을', '를')} 다시 빼세요.` }];
}
