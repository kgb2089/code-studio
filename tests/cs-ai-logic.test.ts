import { describe, expect, it } from 'vitest';
import { backs, bondText, colors, firstLand, firstNet, goodLand, goodNet, keeps, lean, leanAsks, near, paint, paintSteps, randomLand, randomNet, solve, trim, trimSteps, type Land, type Net } from '../src/learning/cs/ai/engine/csp';
import { caseSteps, chains, conclude, dig, digSteps, everyBase, firstBase, firstCases, forward, forwardSteps, kindOfTable, kindWords, premises, randomBase, randomCases, show, tables, tableSteps, truth, worlds, type Base, type Formula, type Way } from '../src/learning/cs/ai/engine/logic';
import { atomText, claimText, firstPairs, firstTurns, firstWorld, forms, holds, isVar, paints, proof, randomPairs, randomTurns, randomWorld, sentence, shapesOf, topicsOf, turnSteps, unify, unifySteps, worldSteps, type Atom, type Claim, type Shape, type Thing } from '../src/learning/cs/ai/engine/predicate';
import { fullMarks } from '../src/learning/cs/check';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['AI-05', 'AI-06', 'AI-07'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, chosen = (id: string) => { const { options, right } = find(id, 'choice'); return right.map(i => options[i]); }, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
const sound = (steps: readonly WalkStep[], fewest = 5) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(13);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels.length).toBeLessThan(5); expect(labels[step.right], step.now + step.ask).toBeTruthy(); for (const text of [step.now, step.ask, step.told, ...labels.flatMap((label, i) => i === step.right ? [label] : [label, step.why(i)])]) { expect(text, step.ask).toBeTruthy(); expect(text).not.toMatch(/undefined|NaN|다이다|[은는이가을를]\(|이다입니다/); } expect(step.told).toMatch(/니다\.$/); } };
const answers = (steps: readonly WalkStep[]) => steps.map(step => step.options[step.right].label);
const both = <T>(first: T, make: (random: () => number) => T, look: (value: T) => void) => { look(first); for (let seed = 1; seed <= 150; seed++) look(make(seeded(seed))); };
/** 'A-B  A-C'로 적은 이웃 */
const read = (code: string): Land => { const roads = [...code.matchAll(/([A-F])-([A-F])/g)].map(([, a, b]) => [a.charCodeAt(0) - 65, b.charCodeAt(0) - 65] as const); return { size: Math.max(...roads.flat()) + 1, roads, places: [] }; };
const every = (land: Land) => Array.from({ length: 3 ** land.size }, (_, i) => Array.from({ length: land.size }, (__, k) => Math.floor(i / 3 ** (land.size - 1 - k)) % 3)).filter(list => land.roads.every(([a, b]) => list[a] !== list[b]));

describe('제약 조건 만족', () => {
  it('되추적은 이름의 차례로 가장 앞선 답을 찾고, 급한 곳부터 하면 되돌아가지 않는다', () => both(firstLand, randomLand, land => {
    expect(goodLand(land)).toBe(true); const log = paint(land), last = log.at(-1)!; expect([...last.filled, last.pick]).toEqual(every(land)[0]); for (const { node, filled, pick, tried } of log) { expect(filled).toHaveLength(node); if (pick < 0) for (let color = tried + 1; color < 3; color++) expect(near(land, node).some(other => filled[other] === color)).toBe(true); }
    sound(paintSteps(land), 8); expect(answers(paintSteps(land)).filter(label => label === '칠할 색이 없다')).toHaveLength(backs(land));
    const order = lean(land), filled: number[] = []; for (const { node, color, left } of order) { const free = left.map((list, i) => [i, list.length]).filter(([i]) => filled[i] === undefined); expect(left[node].length).toBe(Math.min(...free.map(each => each[1]))); for (const [i] of free) expect(left[i]).toEqual([0, 1, 2].filter(each => !near(land, i).some(other => filled[other] === each))); filled[node] = color; } expect(land.roads.every(([a, b]) => filled[a] !== filled[b])).toBe(true); sound(leanAsks(land).map(ask => ask.step));
  }));
  it('영역을 줄여도 답은 하나도 잃지 않고 남은 값마다 짝이 있다', () => both(firstNet, randomNet, net => {
    expect(goodNet(net)).toBe(true); const { ranges, log } = trim(net), found = solve(net); expect(found.length).toBeGreaterThan(0); for (const value of found) value.forEach((each, i) => expect(ranges[i]).toContain(each));
    for (const bond of net.bonds) { for (const a of ranges[bond.a]) expect(ranges[bond.b].some(b => keeps(bond, a, b))).toBe(true); for (const b of ranges[bond.b]) expect(ranges[bond.a].some(a => keeps(bond, a, b))).toBe(true); } expect(trimSteps(net)).toHaveLength(log.length); sound(trimSteps(net), 4);
  }));
  it('문제와 설명의 답', () => {
    expect(number('AI-0503')).toBe(3 ** 5); expect(3 ** 20).toBeGreaterThan(34e8); expect(3 ** 20).toBeLessThan(35e8); const map = read(find('AI-0508', 'number').code!); expect(map.roads).toHaveLength(5); expect(every(map)).toHaveLength(number('AI-0508')); expect(every(map).every(list => list[3] === list[0])).toBe(true);
    expect(find('AI-0506', 'fill').code).toBe(find('AI-0508', 'number').code); const left = (done: readonly number[], node: number) => [0, 1, 2].filter(color => !near(map, node).some(other => done[other] === color)).length; expect(blanks('AI-0506').map(Number)).toEqual([left([0], 1), left([0], 3), left([0, 1], 2), left([0, 1], 3)]);
    const rows = find('AI-0505', 'choice').table!.rows, sizes = rows.map(row => row[1].split(', ').length); expect(sizes.filter(size => size === Math.min(...sizes))).toHaveLength(1); expect(chosen('AI-0505')).toEqual([rows[sizes.indexOf(Math.min(...sizes))][0]]);
    const net: Net = { most: 5, bonds: [{ a: 0, b: 1, kind: 'gap', gap: 2 }, { a: 2, b: 1, kind: 'less' }] }; expect(net.bonds.map(bondText)).toEqual(['X = Y + 2', 'Z < Y']); expect(chosen('AI-0509')).toEqual([trim(net).ranges[0].join(', ')]); expect(trim(net).ranges).toEqual([[4, 5], [2, 3], [1, 2]]);
    const shown = read(contents[0].parts[2].code!.split('\n')[0]); expect(paint(shown).map(({ node, pick }) => 'ABCDE'[node] + (pick < 0 ? '' : ' ' + colors[pick]))).toEqual(['A 파랑', 'B 주황', 'C 초록', 'D 파랑', 'E', 'D 주황', 'E 파랑']); expect(trim(firstNet).log.map(({ after }) => after.join(' '))).toEqual(['1 2 3', '2 3 4', '2 3', '3 4', '1 2']);
    // 서로 이웃한 세 지역에 색이 두 가지이면 둘씩은 짝이 있어도 답이 없다.
    expect(Array.from({ length: 8 }, (_, i) => [i & 1, i >> 1 & 1, i >> 2]).filter(([a, b, c]) => a !== b && b !== c && a !== c)).toHaveLength(0);
  });
});

describe('명제 논리', () => {
  const cases = (count: number) => Array.from({ length: 2 ** count }, (_, i) => Array.from({ length: count }, (__, k) => !(i >> (count - 1 - k) & 1)));
  it('진리표', () => {
    for (const table of tables) { sound(tableSteps(table)); expect(answers(tableSteps(table)).filter((_, i) => i < 8 && i % 2).filter(label => label === '참').length).toBe({ 항진식: 4, 모순식: 0, '둘 다 아님': worlds.filter(world => truth(table[1], world)).length }[kindWords[kindOfTable(table)]]); } expect(new Set(tables.map(kindOfTable)).size).toBe(3); expect(new Set(tables.map(table => show(table[1]))).size).toBe(tables.length);
    // 자바스크립트의 연산으로 따로 구한다.
    const plain = (formula: Formula) => show(formula).replace(/¬/g, '!'); for (const [, whole] of tables) for (const { P, Q } of worlds) { let text = plain(whole).replace(/P/g, String(P)).replace(/Q/g, String(Q)); for (let i = 0; i < 9; i++) text = text.replace(/!true/g, 'false').replace(/!false/g, 'true').replace(/\((true|false)\)/g, '$1').replace(/\((true|false) ([∧∨→]) (true|false)\)|^(true|false) ([∧∨→]) (true|false)$/g, (_, a, b, c, d, e, f) => { const [x, op, y] = [a ?? d, b ?? e, c ?? f].map(each => each === 'true' ? true : each === 'false' ? false : each); return String(op === '∧' ? x && y : op === '∨' ? x || y : !x || y); }); expect(text).toBe(String(truth(whole, { P, Q }))); }
    const { head, rows } = contents[1].parts[1].table!, on = (text: string) => text === '참'; expect(head).toHaveLength(7); for (const [p, q, ...rest] of rows) { const [P, Q] = [on(p), on(q)]; expect(rest.map(on)).toEqual([!P, P && Q, P || Q, !P || Q, P === Q]); }
  });
  it('반드시 나오는 결론만 고른다', () => {
    // 규칙 A → B, B → C를 지키는 모든 경우에서 참인지 살펴본다.
    const must = (given: (list: boolean[]) => boolean, end: (list: boolean[]) => boolean) => cases(3).filter(given).every(end), A = 0, B = 1, C = 2;
    expect(must(l => (!l[A] || l[B]) && l[A], l => l[B])).toBe(true); expect(must(l => (!l[A] || l[B]) && !l[B], l => !l[A])).toBe(true); expect(must(l => (!l[A] || l[B]) && (!l[B] || l[C]), l => !l[A] || l[C])).toBe(true); for (const [given, end] of [[B, A], [B, A]] as const) { expect(must(l => (!l[A] || l[B]) && l[given], l => l[end])).toBe(false); expect(must(l => (!l[A] || l[B]) && l[given], l => !l[end])).toBe(false); expect(must(l => (!l[A] || l[B]) && !l[A], l => l[B])).toBe(false); expect(must(l => (!l[A] || l[B]) && !l[A], l => !l[B])).toBe(false); }
    const right: Record<Way, (chain: number, from: number) => string> = { affirm: (c, f) => chains[c][f + 1].yes, deny: (c, f) => chains[c][f].not, chain: c => `${chains[c][0].when} ${chains[c][2].yes}`, back: () => '알 수 없다', front: () => '알 수 없다' };
    both(firstCases, randomCases, list => { sound(caseSteps(list), 6); expect(new Set(list.map(each => each.way)).size).toBe(5); expect(new Set(list.map(each => premises(each).join())).size).toBe(6); expect(answers(caseSteps(list))).toEqual(list.map(each => right[each.way](each.chain, each.from))); expect(list.map(conclude)).toEqual(answers(caseSteps(list))); });
  });
  it('앞으로 가도 거꾸로 가도 같은 목표에 닿는다', () => {
    const close = ({ facts, rules }: Base) => { let known = new Set(facts); for (let i = 0; i < 9; i++) known = new Set([...known, ...rules.filter(rule => rule.need.every(each => known.has(each))).map(rule => rule.get)]); return known; };
    for (const base of everyBase) { expect(close(base)).toContain(base.goal); for (const { need } of base.rules) for (const each of need) expect(each).toMatch(/다$/); }
    both(firstBase, randomBase, base => { const log = forward(base), steps = digSteps(base); expect(close(base)).toContain(base.goal); for (const { rule, known } of log) { expect(base.rules[rule].need.every(each => known.includes(each))).toBe(true); expect(base.rules.slice(0, rule).every(each => known.includes(each.get) || !each.need.every(need => known.includes(need)))).toBe(true); } expect(base.rules[log.at(-1)!.rule].get).toBe(base.goal); sound(forwardSteps(base), 3); sound(steps, 7);
      const used = dig(base).filter(each => each.kind === 'rule').map(each => each.rule); expect(log.map(each => each.rule)).toEqual(expect.arrayContaining(used)); });
  });
  it('문제의 답', () => {
    expect(blanks('AI-0604')).toEqual(cases(2).map(([P, Q]) => !P || Q ? '참' : '거짓')); expect(number('AI-0608')).toBe(cases(3).filter(([P, Q, R]) => !(P || Q) || R).length);
    const order = find('AI-0607', 'order'), rules = [...order.code!.matchAll(/규칙 \d: (.+) → (\w)/g)].map(([, need, get]) => ({ need: need.split(' ∧ '), get })); expect(rules).toHaveLength(4); expect(forward({ name: '', facts: ['A', 'B'], rules, goal: 'G' }).map(({ rule }) => rules[rule].get)).toEqual(order.items);
    // 가, 나, 라는 두 규칙에서 언제나 나오고 다는 그렇지 않다. H 습도, W 창문, N 난방을 끈다
    const world = cases(3).filter(([H, W, N]) => (!H || W) && (!W || N)), sure = [world.filter(([H]) => H).every(([, , N]) => N), world.filter(([, , N]) => !N).every(([H]) => !H), world.filter(([, , N]) => N).every(([, W]) => W), world.filter(([, W]) => !W).every(([H]) => !H)]; expect(chosen('AI-0609')).toEqual(['가', '나', '다', '라'].filter((_, i) => !sure[i]));
  });
});

describe('술어 논리', () => {
  it('작은 세계의 식을 하나하나 넣어 본 것과 같다', () => {
    const is = (thing: Thing, trait: string) => [forms[thing.form], paints[thing.paint], thing.big ? '크다' : '작다'].includes(trait as never), value = (things: readonly Thing[], { kind, a, b }: Claim) => kind === 'some' ? things.some(each => is(each, a) && is(each, b)) : things.every(each => !is(each, a) || is(each, b) === (kind === 'all'));
    both(firstWorld, randomWorld, ({ things, claims }) => { const asks = worldSteps({ things, claims }); sound(asks.map(ask => ask.step), 6); expect(new Set(claims.map(claimText)).size).toBe(6); for (const claim of claims) { expect(holds(things, claim)).toBe(value(things, claim)); if (claim.kind !== 'some') for (const i of proof(things, claim)) expect(value([things[i]], claim)).toBe(false); }
      expect(asks.filter(ask => ask.step.now.includes('반례'))).toHaveLength(claims.filter(claim => claim.kind !== 'some' && !value(things, claim)).length); });
  });
  it('우리말 문장과 식의 참 거짓이 모든 세계에서 같다', () => {
    // 무리에 드는지와 그러한지의 네 가지로 이루어진 모든 세계
    const kinds = [[true, true], [true, false], [false, true], [false, false]] as const, every = Array.from({ length: 15 }, (_, i) => kinds.filter((__, k) => (i + 1) >> k & 1)); type One = (typeof kinds)[number];
    const formula: Record<Shape, (list: readonly One[]) => boolean> = { all: l => l.every(([S, P]) => !S || P), both: l => l.every(([S, P]) => S && P), some: l => l.some(([S, P]) => S && P), loose: l => l.some(([S, P]) => !S || P), none: l => l.every(([S, P]) => !S || !P), left: l => l.some(([S, P]) => S && !P) };
    const said = { all: (l: readonly One[]) => !l.some(([S, P]) => S && !P), some: (l: readonly One[]) => l.filter(([S, P]) => S && P).length > 0, none: (l: readonly One[]) => l.filter(([S, P]) => S && P).length === 0, left: (l: readonly One[]) => l.some(([S, P]) => S && !P) };
    for (const key of ['all', 'some', 'none', 'left'] as const) for (const shape of Object.keys(formula) as Shape[]) expect(every.every(list => formula[shape](list) === said[key](list)), key + shape).toBe(shape === key);
    both(firstTurns, randomTurns, turns => { sound(turnSteps(turns), 6); expect(answers(turnSteps(turns))).toEqual(turns.map(turn => shapesOf(topicsOf[turn.topic])[turn.said])); expect(new Set(turns.map(turn => sentence(topicsOf[turn.topic], turn.said))).size).toBe(6); }); expect(sentence(topicsOf[0], 'left')).toBe('모든 학생이 숙제를 낸 것은 아니다'); expect(sentence(topicsOf[1], 'some')).toBe('날 수 있는 새가 있다');
  });
  it('단일화는 두 식을 똑같게 만들고, 값을 모두 넣어 본 결과와 같다', () => {
    const put = (atom: Atom, filled: Record<string, string>) => atomText({ ...atom, args: atom.args.map(term => filled[term] ?? term) });
    both(firstPairs, randomPairs, pairs => { sound(unifySteps(pairs), 6); let none = 0; for (const [a, b] of pairs) { const names = [...new Set([...a.args, ...b.args])], vars = names.filter(isVar), things = names.filter(name => !isVar(name)), all = things.flatMap(x => things.map(y => ({ x, y }))), good = all.filter(filled => put(a, filled) === put(b, filled)), found = unify(a, b); if (found) { expect(put(a, found)).toBe(put(b, found)); expect(Object.keys(found)).toEqual([...vars].sort()); expect(good.some(each => vars.every(name => each[name as 'x' | 'y'] === found[name]))).toBe(true); } else { none++; expect(good).toHaveLength(0); } } expect(none).toBeGreaterThan(0); expect(none).toBeLessThan(4); });
    expect(unify({ name: '부모', args: ['x', '민수'] }, { name: '친구', args: ['영희', '민수'] })).toBeUndefined();
  });
  it('문제와 설명의 답', () => {
    const { table } = find('AI-0704', 'fill'), people = table!.rows.map(row => row.slice(1).map(cell => cell === '예')), text = (value: boolean) => value ? '참' : '거짓'; expect(blanks('AI-0704')).toEqual([people.every(([s, c]) => !s || c), people.some(([s, , g]) => s && !g), people.every(([s, , g]) => s || g), people.some(([, c, g]) => !c && !g)].map(text));
    const facts = [...find('AI-0708', 'number').code!.split('\n')[0].matchAll(/부모\((\S+), (\S+)\)/g)].map(([, a, b]) => [a, b]); expect(facts).toHaveLength(3); expect(facts.flatMap(([a, b]) => facts.filter(([c]) => c === b).map(([, d]) => a + d))).toHaveLength(number('AI-0708'));
    const atom = (text: string): Atom => { const [, name, args] = /^(.+)\((.+)\)$/.exec(text)!; return { name, args: args.split(', ') }; }, pair = (text: string) => { const [a, b] = text.split('), '); return unify(atom(a + ')'), atom(b)); };
    expect(find('AI-0707', 'fill').grid.rows.flatMap(row => Object.values(pair(row[0])!))).toEqual(blanks('AI-0707')); expect(contents[2].parts[5].table!.rows.map(([text]) => pair(text))).toEqual([{ x: '영희' }, { x: '영희', y: '민수' }, undefined]);
  });
  it('서술형은 4점이다', () => { for (const question of questions) if (question.form === 'essay') expect(fullMarks(question)).toBe(4); });
});
