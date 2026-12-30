import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 작은 세계의 도형 하나 */
export const forms = ['세모', '네모', '동그라미'] as const, paints = ['파랑', '주황'] as const;
export interface Thing { form: number; paint: number; big: boolean }
export const thingName = (i: number) => 'abcd'[i];
export type Trait = '세모' | '네모' | '동그라미' | '파랑' | '주황' | '크다' | '작다';
export const has = ({ form, paint, big }: Thing, trait: Trait) => trait === '크다' ? big : trait === '작다' ? !big : trait === forms[form] || trait === paints[paint];
/** all은 ∀x(A→B), some은 ∃x(A∧B), none은 ∀x(A→¬B) */
export interface Claim { kind: 'all' | 'some' | 'none'; a: Trait; b: Trait }
export const claimText = ({ kind, a, b }: Claim) => kind === 'some' ? `∃x (${a}(x) ∧ ${b}(x))` : `∀x (${a}(x) → ${kind === 'none' ? '¬' : ''}${b}(x))`;
const like = (trait: Trait) => /[다]$/.test(trait) ? trait : `${trait}이다`, asWho = (trait: Trait) => trait === '크다' ? '큰 것' : trait === '작다' ? '작은 것' : trait === '파랑' ? '파란 것' : trait === '주황' ? '주황색인 것' : trait, notLike = (trait: Trait) => trait === '크다' ? '크지 않다' : trait === '작다' ? '작지 않다' : `${josa(trait, '이', '가')} 아니다`;
/** 설명에 쓰는 말씨 */
const isSo = (trait: Trait) => trait === '크다' ? '큽니다' : trait === '작다' ? '작습니다' : `${trait}입니다`, isNot = (trait: Trait) => trait === '크다' ? '크지 않습니다' : trait === '작다' ? '작지 않습니다' : `${josa(trait, '이', '가')} 아닙니다`;
export const readClaim = ({ kind, a, b }: Claim) => kind === 'all' ? `모든 ${josa(asWho(a), '은', '는')} ${like(b)}` : kind === 'some' ? `어떤 ${josa(asWho(a), '은', '는')} ${like(b)}` : `모든 ${josa(asWho(a), '은', '는')} ${notLike(b)}`;
/** 참인 까닭이나 거짓인 까닭이 되는 것들. some은 보기, 나머지는 반례 */
export const proof = (things: readonly Thing[], { kind, a, b }: Claim) => things.flatMap((thing, i) => has(thing, a) && has(thing, b) === (kind !== 'all') ? [i] : []);
export const holds = (things: readonly Thing[], claim: Claim) => claim.kind === 'some' ? proof(things, claim).length > 0 : !proof(things, claim).length;
export interface World { things: readonly Thing[]; claims: readonly Claim[] }
export function worldSteps({ things, claims }: World): { claim: number; step: WalkStep }[] {
  return claims.flatMap((claim, i) => {
    const right = holds(things, claim), found = proof(things, claim), names = found.map(thingName), empty = claim.kind !== 'some' && !things.some(thing => has(thing, claim.a)), read = readClaim(claim);
    const asks = [{ claim: i, step: { now: `식 ${i + 1}`, ask: `${claimText(claim)}는 참일까요?`, ...listed(right ? '참' : '거짓', ['참', '거짓']),
      told: claim.kind === 'some' ? right ? `참입니다. ‘${read}’의 보기로 ${josa(names[0], '이', '가')} 있습니다. 하나면 충분합니다.` : '거짓입니다. 둘 다 만족하는 것이 하나도 없습니다.'
        : right ? empty ? `참입니다. ${josa(asWho(claim.a), '이', '가')} 하나도 없어 어기는 것도 없습니다.` : `참입니다. ‘${read}’를 어기는 것이 없습니다.` : `거짓입니다. ‘${read}’를 어기는 것이 있습니다.`,
      why: () => claim.kind === 'some' ? right ? '∃는 하나만 있어도 참입니다. 다시 찾아보세요.' : '두 성질을 함께 가진 것이 있어야 합니다.' : right ? `${asWho(claim.a)}만 살펴보세요. 나머지는 어떻든 상관없습니다.` : '어기는 것이 하나라도 있으면 거짓입니다. 하나씩 살펴보세요.' } as WalkStep }];
    if (claim.kind !== 'some' && !right) { const other = things.flatMap((_, k) => found.includes(k) ? [] : [k]), all = [found[0], ...other].sort((x, y) => x - y); asks.push({ claim: i, step: { now: `식 ${i + 1}의 반례`, ask: `${claimText(claim)}가 거짓임을 보여 주는 것은?`, ...listed(names[0], all.map(thingName)), told: `${josa(names[0], '은', '는')} ${like(claim.a).replace(/다$/, '')}지만 ${claim.kind === 'all' ? isNot(claim.b) : isSo(claim.b)}. 이런 것을 반례라고 합니다.`, why: pick => has(things[all[pick]], claim.a) ? `${josa(thingName(all[pick]), '은', '는')} 식을 지킵니다.` : `${josa(thingName(all[pick]), '은', '는')} ${isNot(claim.a)}. 앞이 거짓이면 식을 어기지 않습니다.` } }); }
    return asks;
  });
}
const thing = (form: number, paint: number, big: boolean): Thing => ({ form, paint, big });
export const firstWorld: World = { things: [thing(0, 0, true), thing(0, 0, false), thing(1, 1, true), thing(2, 0, true)], claims: [{ kind: 'all', a: '세모', b: '파랑' }, { kind: 'all', a: '파랑', b: '세모' }, { kind: 'some', a: '네모', b: '파랑' }, { kind: 'none', a: '세모', b: '주황' }, { kind: 'some', a: '파랑', b: '작다' }, { kind: 'all', a: '크다', b: '파랑' }] };
const groups: readonly (readonly Trait[])[] = [forms, paints, ['크다', '작다']];
export function randomWorld(random: Random): World {
  for (;;) {
    const things = Array.from({ length: 4 }, () => thing(between(random, 0, 2), between(random, 0, 1), random() < 0.5)); if (new Set(things.map(each => JSON.stringify(each))).size < 4) continue;
    const claims = shuffled((['all', 'all', 'all', 'some', 'some', 'none'] as const).map((kind): Claim => { const [x, y] = shuffled(groups, random); return { kind, a: x[between(random, 0, x.length - 1)], b: y[between(random, 0, y.length - 1)] }; }), random);
    const right = claims.filter(claim => holds(things, claim)).length, seen = claims.filter(({ kind, a }) => kind !== 'some' && !things.some(each => has(each, a))).length;
    if (new Set(claims.map(claimText)).size === 6 && right > 1 && right < 5 && seen < 2 && claims.some(claim => claim.kind === 'all' && holds(things, claim)) && new Set(claims.filter(each => each.kind === 'some').map(each => holds(things, each))).size === 2) return { things, claims };
  }
}

/** 우리말 문장과 식. who는 누구, did는 한 일 */
export interface Topic { who: string; did: string; past: string; not: string; /** 뒤의 말을 꾸미는 꼴 */ mod: string }
export const topicsOf: readonly Topic[] = [
  { who: '학생', did: '제출', past: '숙제를 냈다', not: '숙제를 내지 않았다', mod: '숙제를 낸' },
  { who: '새', did: '난다', past: '날 수 있다', not: '날 수 없다', mod: '날 수 있는' },
  { who: '로봇', did: '충전', past: '충전을 마쳤다', not: '충전을 마치지 않았다', mod: '충전을 마친' },
  { who: '선수', did: '연습', past: '연습에 왔다', not: '연습에 오지 않았다', mod: '연습에 온' },
];
export const shapesOf = ({ who, did }: Topic) => ({ all: `∀x (${who}(x) → ${did}(x))`, both: `∀x (${who}(x) ∧ ${did}(x))`, some: `∃x (${who}(x) ∧ ${did}(x))`, loose: `∃x (${who}(x) → ${did}(x))`, none: `∀x (${who}(x) → ¬${did}(x))`, left: `∃x (${who}(x) ∧ ¬${did}(x))` });
export type Shape = keyof ReturnType<typeof shapesOf>;
type Said = 'all' | 'some' | 'none' | 'left';
export const sentence = ({ who, past, not, mod }: Topic, said: Said) => ({ all: `모든 ${josa(who, '은', '는')} ${past}`, some: `${mod} ${josa(who, '이', '가')} 있다`, none: `모든 ${josa(who, '은', '는')} ${not}`, left: `모든 ${josa(who, '이', '가')} ${mod} 것은 아니다` })[said];
export interface Turn { topic: number; said: Said }
const rivals: Record<Said, readonly Shape[]> = { all: ['all', 'both', 'some', 'loose'], some: ['some', 'loose', 'all', 'both'], none: ['none', 'left', 'all', 'both'], left: ['left', 'none', 'some', 'loose'] };
const slip: Record<Shape, string> = {
  all: '이 식은 하나도 빠짐없이 그렇다는 뜻입니다.', both: '∀에 ∧를 쓰면 세상의 모든 것이 그렇다는 뜻이 됩니다. 이름이 같은 무리만 말하려면 →를 씁니다.', some: '이 식은 그런 것이 적어도 하나 있다는 뜻입니다.', loose: '∃에 →를 쓰면 무리에 들지 않는 것 하나만 있어도 참이 됩니다. ∧를 써야 합니다.', none: '이 식은 그런 것이 하나도 없다는 뜻입니다.', left: '이 식은 그렇지 않은 것이 적어도 하나 있다는 뜻입니다.' };
export function turnSteps(turns: readonly Turn[]): WalkStep[] {
  return turns.map(({ topic: at, said }, i) => {
    const topic = topicsOf[at], shapes = shapesOf(topic), order = rivals[said].map((_, k) => rivals[said][(k + i) % 4]);
    return { now: `문장 ${i + 1}`, ask: `‘${sentence(topic, said)}’를 식으로 쓰면?`, ...listed(shapes[said], order.map(shape => shapes[shape])),
      told: { all: '무리를 앞에 두고 →로 잇습니다. 무리에 들지 않는 것은 따지지 않습니다.', some: '무리에 들고 그렇기도 한 것이 하나 있으면 되므로 ∧로 잇습니다.', none: '하나도 빠짐없이 그렇지 않다는 뜻이라 → 뒤에 ¬를 붙입니다.', left: '그렇지 않은 것이 하나라도 있다는 뜻입니다. ∀를 부정하면 ∃와 ¬가 됩니다.' }[said], why: pick => slip[order[pick]] };
  });
}
export const firstTurns: readonly Turn[] = [{ topic: 0, said: 'all' }, { topic: 0, said: 'some' }, { topic: 0, said: 'none' }, { topic: 0, said: 'left' }, { topic: 1, said: 'left' }, { topic: 1, said: 'all' }];
export const randomTurns = (random: Random): Turn[] => { const [a, b] = shuffled([0, 1, 2, 3], random), all = ['all', 'some', 'none', 'left'] as const; return shuffled([...all.map(said => ({ topic: a, said })), ...shuffled(all, random).slice(0, 2).map(said => ({ topic: b, said }))], random); };

/** 단일화. 소문자 한 글자는 변수, 나머지는 상수이다. */
export interface Atom { name: string; args: readonly string[] }
export type Filled = Readonly<Record<string, string>>;
export const isVar = (term: string) => /^[a-z]$/.test(term);
export const atomText = ({ name, args }: Atom) => `${name}(${args.join(', ')})`;
/** 조사는 괄호 안의 마지막 말에 맞춘다. */
const atomWith = (atom: Atom, closed: string, open: string) => atomText(atom) + josa(atom.args.at(-1)!, closed, open).slice(atom.args.at(-1)!.length);
/** 두 식을 같게 만드는 값. 맞출 수 없으면 undefined */
export function unify(a: Atom, b: Atom): Filled | undefined {
  if (a.name !== b.name || a.args.length !== b.args.length) return undefined;
  const filled: Record<string, string> = {}, find = (term: string): string => term in filled ? find(filled[term]) : term;
  for (const [i, term] of a.args.entries()) { const x = find(term), y = find(b.args[i]); if (x === y) continue; if (isVar(x)) filled[x] = y; else if (isVar(y)) filled[y] = x; else return undefined; }
  return Object.fromEntries(Object.keys(filled).sort().map(key => [key, find(key)]));
}
export const fillText = (filled: Filled) => `{${Object.entries(filled).map(([key, value]) => `${key}/${value}`).join(', ')}}`;
export type Pair = readonly [Atom, Atom];
const cant = '맞출 수 없다';
export function unifySteps(pairs: readonly Pair[]): WalkStep[] {
  return pairs.map(([a, b], i): WalkStep => {
    const filled = unify(a, b), vars = [...new Set([...a.args, ...b.args].filter(isVar))].sort(), things = [...new Set([...a.args, ...b.args].filter(term => !isVar(term)))];
    const every = vars.length === 1 ? things.map(value => ({ [vars[0]]: value })) : things.flatMap(x => things.map(y => ({ [vars[0]]: x, [vars[1]]: y }))), right = filled ? fillText(filled) : cant, wrong = [...every.map(fillText).filter(text => text !== right), ...(things.length === 1 ? vars.map(name => fillText({ [name]: things[0] })) : [])];
    // 자리마다 다시 섞여 보이도록 문제의 번호만큼 돌린다.
    const near = [...wrong.slice(i % Math.max(1, wrong.length)), ...wrong.slice(0, i % Math.max(1, wrong.length))].slice(0, filled ? 2 : 3), options = [...(filled ? [...near, right].sort() : near.sort()), cant];
    return { now: `${i + 1}번째 짝`, ask: `${atomWith(a, '과', '와')} ${atomWith(b, '을', '를')} 같게 만드는 값은?`, ...listed(right, options),
      told: filled ? `${Object.entries(filled).map(([key, value]) => `${key}에 ${josa(value, '을', '를')}`).join(', ')} 넣으면 둘 다 ${atomWith({ name: a.name, args: a.args.map(term => filled[term] ?? term) }, '이', '가')} 됩니다.` : [...a.args].some((term, k) => !isVar(term) && !isVar(b.args[k]) && term !== b.args[k]) ? '서로 다른 상수가 같은 자리에 있습니다. 변수에 무엇을 넣어도 같아지지 않습니다.' : '같은 변수에 두 가지 값을 함께 넣어야 해서 맞출 수 없습니다.',
      why: pick => { const chosen = every.find(each => fillText(each) === options[pick]); if (!chosen) return options[pick] !== cant ? '남은 변수에 넣을 값도 정해야 둘이 같아집니다.' : '같은 자리끼리 짝지어 보세요. 변수마다 넣을 값이 하나로 정해집니다.'; const put = (atom: Atom): Atom => ({ ...atom, args: atom.args.map(term => (chosen as Filled)[term] ?? term) }); return `그렇게 넣으면 ${atomWith(put(a), '과', '와')} ${atomWith(put(b), '이', '가')} 됩니다. 서로 다릅니다.`; } };
  });
}
const atom = (name: string, ...args: string[]): Atom => ({ name, args });
export const firstPairs: readonly Pair[] = [[atom('부모', 'x', '민수'), atom('부모', '영희', '민수')], [atom('부모', 'x', '민수'), atom('부모', '영희', 'y')], [atom('친구', '지우', 'x'), atom('친구', 'x', '민수')], [atom('친구', 'x', 'x'), atom('친구', '지우', 'y')], [atom('빌림', 'x', '지도'), atom('빌림', '영희', '사전')], [atom('친구', 'x', 'y'), atom('친구', 'y', '지우')]];
const people = ['민수', '영희', '지우', '서준', '하린'], links = ['부모', '친구', '선배', '이웃'];
export function randomPairs(random: Random): Pair[] {
  const [p, q, r] = shuffled(people, random), name = () => links[between(random, 0, links.length - 1)], swap = ([a, b]: Pair): Pair => random() < 0.5 ? [a, b] : [b, a];
  const make = (a: string[], b: string[]): Pair => { const same = name(); return swap([atom(same, ...a), atom(same, ...b)]); };
  return shuffled([make(['x', p], [q, p]), make(['x', p], [q, 'y']), make(['x', 'x'], [p, 'y']), make(['x', 'y'], ['y', r]), random() < 0.5 ? make([p, 'x'], ['x', q]) : make(['x', 'x'], [q, r]), make(['x', p], [q, r])], random);
}
