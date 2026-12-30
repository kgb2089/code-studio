import { josa } from '../../josa';
import { shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 명제 논리의 식. 변수는 글자 하나이다. */
export type Formula = string | readonly ['not', Formula] | readonly [Op, Formula, Formula];
export type Op = '∧' | '∨' | '→';
export type World = Readonly<Record<string, boolean>>;
export function truth(formula: Formula, world: World): boolean {
  if (typeof formula === 'string') return world[formula];
  if (formula[0] === 'not') return !truth(formula[1], world);
  const a = truth(formula[1], world), b = truth(formula[2], world); return formula[0] === '∧' ? a && b : formula[0] === '∨' ? a || b : !a || b;
}
export function show(formula: Formula, inside = false): string {
  if (typeof formula === 'string') return formula;
  if (formula[0] === 'not') return '¬' + show(formula[1], true);
  const text = `${show(formula[1], true)} ${formula[0]} ${show(formula[2], true)}`; return inside ? `(${text})` : text;
}
export const worlds: readonly World[] = [[true, true], [true, false], [false, true], [false, false]].map(([P, Q]) => ({ P, Q }));
export const word = (value: boolean) => value ? '참' : '거짓';
/** 앞은 먼저 구할 부분, 뒤는 전체 식 */
export type Table = readonly [part: Formula, whole: Formula];
const imp: Formula = ['→', 'P', 'Q'], and: Formula = ['∧', 'P', 'Q'], or: Formula = ['∨', 'P', 'Q'], noP: Formula = ['not', 'P'], noQ: Formula = ['not', 'Q'];
export const tables: readonly Table[] = [[imp, ['∧', imp, noQ]], [imp, ['∧', imp, 'P']], [and, ['→', and, 'P']], [or, ['→', 'P', or]], [and, ['∧', and, noP]], [or, ['∧', noP, ['not', or]]], [or, ['∧', or, noP]], [imp, ['not', imp]], [imp, ['∨', imp, 'P']], [or, ['→', or, 'Q']], [and, ['∧', noQ, and]], [and, ['not', and]]];
export const kindWords = ['항진식', '모순식', '둘 다 아님'] as const;
export const kindOfTable = ([, whole]: Table) => { const count = worlds.filter(world => truth(whole, world)).length; return count === 4 ? 0 : count ? 2 : 1; };
const reason = (formula: Formula, world: World): string => {
  if (typeof formula === 'string') return ''; if (formula[0] === 'not') return '¬는 참과 거짓을 뒤집습니다.';
  const [op, a] = formula; return op === '∧' ? '∧는 양쪽이 모두 참일 때만 참입니다.' : op === '∨' ? '∨는 한쪽이라도 참이면 참입니다.' : truth(a, world) ? '→는 앞이 참인데 뒤가 거짓일 때만 거짓입니다.' : '→는 앞이 거짓이면 뒤와 상관없이 참입니다.';
};
export function tableSteps(table: Table): WalkStep[] {
  const kind = kindOfTable(table), count = worlds.filter(world => truth(table[1], world)).length;
  return [...worlds.flatMap(world => table.map((formula): WalkStep => { const value = truth(formula, world); return { now: `P ${word(world.P)}, Q ${word(world.Q)}`, ask: `${show(formula)}의 값은?`, ...listed(word(value), ['참', '거짓']), told: `${word(value)}입니다. ${reason(formula, world)}`, why: () => reason(formula, world) }; })),
    { now: '네 줄을 모두 채운 뒤', ask: `${josa(show(table[1]), '은', '는')} 어떤 식일까요?`, ...listed(kindWords[kind], [['항진식', '언제나 참'], ['모순식', '언제나 거짓'], '둘 다 아님']), told: `네 줄 가운데 ${count}줄이 참이므로 ${['항진식입니다', '모순식입니다', '항진식도 모순식도 아닙니다'][kind]}.`, why: () => `마지막 칸에서 참인 줄을 세어 보세요. ${count}줄입니다.` }];
}

/** 조건문으로 이어지는 명제. when은 '~면', not은 부정, unless는 부정의 '~면' */
export interface Claim { yes: string; not: string; when: string }
const claim = (yes: string, not: string, when: string): Claim => ({ yes, not, when });
/** 셋이 차례로 A이면 B, B이면 C이다. */
export const chains: readonly (readonly [Claim, Claim, Claim])[] = [
  [claim('비가 온다', '비가 오지 않는다', '비가 오면'), claim('운동장이 젖는다', '운동장이 젖지 않는다', '운동장이 젖으면'), claim('체육을 강당에서 한다', '체육을 강당에서 하지 않는다', '체육을 강당에서 하면')],
  [claim('전원이 끊긴다', '전원이 끊기지 않는다', '전원이 끊기면'), claim('서버가 멈춘다', '서버가 멈추지 않는다', '서버가 멈추면'), claim('예약을 할 수 없다', '예약을 할 수 있다', '예약을 할 수 없으면')],
  [claim('화분의 흙이 마른다', '화분의 흙이 마르지 않는다', '화분의 흙이 마르면'), claim('물 뿌리개가 켜진다', '물 뿌리개가 켜지지 않는다', '물 뿌리개가 켜지면'), claim('물통의 물이 줄어든다', '물통의 물이 줄지 않는다', '물통의 물이 줄면')],
  [claim('문이 열린다', '문이 열리지 않는다', '문이 열리면'), claim('복도의 불이 켜진다', '복도의 불이 켜지지 않는다', '복도의 불이 켜지면'), claim('카메라가 녹화한다', '카메라가 녹화하지 않는다', '카메라가 녹화하면')],
];
export type Way = 'affirm' | 'deny' | 'chain' | 'back' | 'front';
export const ways: Record<Way, string> = { affirm: '긍정논법', deny: '부정논법', chain: '삼단논법', back: '후건 긍정의 오류', front: '전건 부정의 오류' };
export interface Case { chain: number; from: 0 | 1; way: Way }
export const ruleText = (a: Claim, b: Claim) => `${a.when} ${b.yes}`;
const cannot = '알 수 없다';
export function premises({ chain, from, way }: Case): string[] {
  const all = chains[chain], a = all[from], b = all[from + 1]; return way === 'chain' ? [ruleText(all[0], all[1]), ruleText(all[1], all[2])] : [ruleText(a, b), way === 'affirm' ? a.yes : way === 'deny' ? b.not : way === 'back' ? b.yes : a.not];
}
export function conclude({ chain, from, way }: Case): string {
  const all = chains[chain]; return way === 'affirm' ? all[from + 1].yes : way === 'deny' ? all[from].not : way === 'chain' ? ruleText(all[0], all[2]) : cannot;
}
export function caseSteps(cases: readonly Case[]): WalkStep[] {
  return cases.map((each): WalkStep => {
    const all = chains[each.chain], a = all[each.from], b = all[each.from + 1], { way } = each, right = conclude(each);
    const options = way === 'chain' ? [ruleText(all[0], all[2]), ruleText(all[2], all[0]), `${all[0].when} ${all[2].not}`, cannot] : way === 'affirm' || way === 'front' ? [b.yes, b.not, cannot] : [a.yes, a.not, cannot];
    return { now: way === 'chain' ? '규칙 두 개' : '규칙과 사실 하나씩', ask: '두 줄에서 반드시 나오는 결론은?', ...listed(right, options),
      told: { affirm: '긍정논법입니다. 앞이 참이므로 뒤도 참입니다.', deny: '부정논법입니다. 뒤가 거짓이므로 앞도 거짓입니다.', chain: '삼단논법입니다. 첫 규칙의 뒤와 둘째 규칙의 앞이 같아 이어집니다.', back: '뒤가 참이어도 까닭은 다른 것일 수 있습니다. 거꾸로 짐작하는 것을 후건 긍정의 오류라고 합니다.', front: '앞이 거짓일 때 뒤가 어떤지는 규칙에 없습니다. 이렇게 짐작하는 것을 전건 부정의 오류라고 합니다.' }[way],
      why: () => ({ affirm: '규칙의 앞부분이 사실에 있습니다.', deny: '앞이 참이었다면 뒤도 참이어야 합니다. 그런데 뒤가 거짓입니다.', chain: '첫 규칙의 뒤가 둘째 규칙의 앞과 같습니다. 이어서 읽어 보세요.', back: `다른 까닭으로 그렇게 될 수도 있습니다. 규칙은 앞에서 뒤로만 읽습니다.`, front: '규칙은 앞이 참일 때만 알려 줍니다. 앞이 거짓일 때는 아무 말도 하지 않습니다.' })[way] };
  });
}
const waysAll: readonly Way[] = ['affirm', 'deny', 'back', 'chain', 'front', 'deny'];
export const firstCases: readonly Case[] = waysAll.map((way, i) => ({ chain: i % 2, from: i === 5 ? 1 : 0, way }));
export function randomCases(random: Random): Case[] {
  for (;;) { const order = shuffled(chains.map((_, i) => i), random), cases = shuffled(waysAll, random).map((way, i): Case => ({ chain: order[i % order.length], from: random() < 0.5 && way !== 'chain' ? 1 : 0, way })); if (new Set(cases.map(each => premises(each).join())).size === cases.length) return cases; }
}

/** 사실과 규칙. 규칙의 앞은 모두 만족해야 한다. */
export interface Rule { need: readonly string[]; get: string }
export interface Base { name: string; facts: readonly string[]; rules: readonly Rule[]; goal: string }
const rule = (text: string): Rule => { const [need, get] = text.split(' > '); return { need: need.split(' + '), get }; };
const books: readonly { name: string; rules: readonly Rule[]; cases: readonly { facts: readonly string[]; goal: string }[] }[] = [
  { name: '동물 알아맞히기', rules: ['털이 있다 > 포유류이다', '깃털이 있다 > 새이다', '이빨이 날카롭다 > 고기를 먹는다', '포유류이다 + 고기를 먹는다 > 육식 동물이다', '육식 동물이다 + 줄무늬가 있다 > 호랑이이다', '새이다 + 헤엄을 친다 > 펭귄이다', '포유류이다 + 목이 길다 > 기린이다'].map(rule),
    cases: [{ facts: ['털이 있다', '이빨이 날카롭다', '줄무늬가 있다'], goal: '호랑이이다' }] },
  { name: '컴퓨터 고장 찾기', rules: ['팬이 돈다 > 전기가 들어온다', '전기가 들어온다 > 전원은 정상이다', '전원은 정상이다 + 화면이 까맣다 > 화면 쪽 문제이다', '화면 쪽 문제이다 + 다른 화면은 나온다 > 모니터를 바꾼다', '팬이 안 돈다 > 전원 쪽 문제이다', '전원 쪽 문제이다 + 콘센트는 정상이다 > 전원 장치를 바꾼다', '화면 쪽 문제이다 + 삑 소리가 난다 > 메모리를 다시 꽂는다'].map(rule),
    cases: [{ facts: ['팬이 돈다', '화면이 까맣다', '다른 화면은 나온다'], goal: '모니터를 바꾼다' }, { facts: ['팬이 돈다', '화면이 까맣다', '삑 소리가 난다'], goal: '메모리를 다시 꽂는다' }] },
  { name: '온실 돌보기', rules: ['감지기가 붉다 > 흙이 말랐다', '흙이 말랐다 > 물이 모자라다', '물이 모자라다 + 한낮이 아니다 > 물을 준다', '물을 준다 + 비료를 준 지 오래다 > 비료를 섞는다', '잎이 노랗다 + 흙이 젖었다 > 물이 넘친다', '물이 넘친다 > 물 주기를 멈춘다', '온도가 높다 > 창문을 연다'].map(rule),
    cases: [{ facts: ['감지기가 붉다', '한낮이 아니다', '비료를 준 지 오래다'], goal: '비료를 섞는다' }, { facts: ['감지기가 붉다', '한낮이 아니다', '온도가 높다'], goal: '물을 준다' }] },
  { name: '도서관 안내', rules: ['학생증이 있다 > 학생이다', '학생이다 > 회원이다', '회원이다 + 밀린 책이 없다 > 책을 빌릴 수 있다', '책을 빌릴 수 있다 + 찾는 책이 있다 > 대출 창구로 간다', '회원이다 + 밀린 책이 있다 > 책을 먼저 돌려준다', '책을 빌릴 수 있다 + 찾는 책이 없다 > 예약을 한다', '가족증이 있다 > 회원이다'].map(rule),
    cases: [{ facts: ['학생증이 있다', '밀린 책이 없다', '찾는 책이 있다'], goal: '대출 창구로 간다' }, { facts: ['가족증이 있다', '밀린 책이 없다', '찾는 책이 없다'], goal: '예약을 한다' }] },
];
export const everyBase = books.flatMap(({ name, rules, cases }) => cases.map(({ facts, goal }): Base => ({ name, rules, facts, goal })));
export const firstBase: Base = { ...everyBase[0], rules: [3, 1, 0, 5, 2, 6, 4].map(i => everyBase[0].rules[i]) };
export const randomBase = (random: Random): Base => { const base = everyBase[Math.floor(random() * everyBase.length)]; return { ...base, rules: shuffled(base.rules, random) }; };
/** 번호가 앞선 것부터, 조건이 모두 있고 새 사실을 주는 규칙을 하나씩 쓴다. */
export function forward({ facts, rules, goal }: Base): { rule: number; known: readonly string[] }[] {
  const known = [...facts], log: { rule: number; known: readonly string[] }[] = [];
  while (!known.includes(goal)) { const at = rules.findIndex(({ need, get }) => !known.includes(get) && need.every(each => known.includes(each))); if (at < 0) break; log.push({ rule: at, known: [...known] }); known.push(rules[at].get); }
  return log;
}
const ruleName = (i: number) => `규칙 ${i + 1}`;
export function forwardSteps(base: Base): WalkStep[] {
  const log = forward(base), { rules, goal } = base;
  return log.map(({ rule: at, known }, i): WalkStep => {
    const used = log.slice(0, i).map(each => each.rule), ready = (k: number) => !known.includes(rules[k].get) && rules[k].need.every(each => known.includes(each)), rest = rules.flatMap((_, k) => k === at ? [] : [k]), all = [at, ...[...used, ...rest.filter(k => !used.includes(k) && rules[k].need.some(each => known.includes(each))), ...rest].filter((k, j, list) => list.indexOf(k) === j).slice(0, 3)].sort((a, b) => a - b);
    return { now: `사실 ${known.length}가지`, ask: '번호가 앞선 것부터 볼 때, 다음에 쓸 규칙은?', ...listed(ruleName(at), all.map(ruleName)), told: `${ruleName(at)}의 조건이 모두 있으므로 ‘${rules[at].get}’를 사실에 더합니다.${rules[at].get === goal ? ' 목표에 닿았습니다.' : ''}`,
      why: pick => { const k = all[pick], lack = rules[k].need.find(each => !known.includes(each)); return used.includes(k) ? '이미 쓴 규칙입니다. 새로 알게 되는 것이 없습니다.' : lack ? `‘${lack}’가 아직 사실에 없습니다.` : ready(k) ? '쓸 수 있지만 번호가 더 앞선 규칙이 있습니다.' : '새로 알게 되는 것이 없습니다.'; } };
  });
}
/** 목표에서 거꾸로. 규칙을 고르고 그 조건을 왼쪽부터 따진다. */
export interface Dig { kind: 'rule' | 'check'; what: string; rule: number; shown: readonly string[]; todo: readonly string[] }
export function dig({ facts, rules, goal }: Base): Dig[] {
  const log: Dig[] = [], shown: string[] = []; let todo: string[] = [goal];
  const prove = (what: string) => { const at = rules.findIndex(each => each.get === what && each.need.every(need => can(need))); log.push({ kind: 'rule', what, rule: at, shown: [...shown], todo: [...todo] }); todo = todo.flatMap(each => each === what ? [...rules[at].need] : [each]);
    for (const need of rules[at].need) { log.push({ kind: 'check', what: need, rule: at, shown: [...shown], todo: [...todo] }); if (facts.includes(need)) { shown.push(need); todo = todo.filter(each => each !== need); } else prove(need); } shown.push(what); };
  const can = (what: string): boolean => facts.includes(what) || rules.some(each => each.get === what && each.need.every(can)); prove(goal); return log;
}
export function digSteps(base: Base): WalkStep[] {
  const { rules, facts } = base;
  return dig(base).map(({ kind, what, rule: at }): WalkStep => {
    if (kind === 'check') { const has = facts.includes(what); return { now: `${ruleName(at)}의 조건`, ask: `‘${what}’는 어떻게 할까요?`, ...listed(has ? '사실에 있다' : '새 목표로 삼는다', ['사실에 있다', '새 목표로 삼는다']), told: has ? '처음 사실에 있으므로 확인했습니다.' : '사실에 없으므로 이것을 결론으로 내는 규칙을 찾습니다.', why: () => has ? '처음 사실을 다시 보세요. 이미 있습니다.' : '처음 사실에는 없습니다.' }; }
    const same = rules.flatMap((each, k) => k !== at && each.get === what ? [k] : []), needs = rules.flatMap((each, k) => each.need.includes(what) ? [k] : []), all = [at, ...[...needs, ...rules.keys()].filter((k, j, list) => k !== at && !same.includes(k) && list.indexOf(k) === j).slice(0, 3)].sort((a, b) => a - b);
    return { now: `목표: ${what}`, ask: '어떤 규칙을 볼까요?', ...listed(ruleName(at), all.map(ruleName)), told: `${ruleName(at)}의 결론이 목표와 같습니다. 이제 ${rules[at].need.map(each => `‘${each}’`).join('와 ')}를 따집니다.`, why: pick => needs.includes(all[pick]) ? '목표가 조건에 있는 규칙입니다. 결론에 있는 규칙을 찾으세요.' : `이 규칙의 결론은 ‘${rules[all[pick]].get}’입니다.` };
  });
}
