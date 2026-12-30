import { describe, expect, it } from 'vitest';
import { answerText, fullMarks } from '../src/learning/cs/check';
import { addDigits, badColumns, badRows, boardSteps, digitSteps, firstBoard, firstSums, firstTurns, four, fromGray, graySteps, randomBoard, randomSums, randomTurns, toGray, withParity } from '../src/learning/cs/arch/engine/codes';
import { cellsOf, covers, essentials, firstOnes, mapSteps, order, primes, product, randomOnes, simplest } from '../src/learning/cs/arch/engine/kmap';
import { addSub, callSteps, feedOf, firstCalls, firstPair, firstValues, highest, muxSteps, randomCalls, randomPair, randomValues, signed, sumSteps } from '../src/learning/cs/arch/engine/select';
import { after, cell, designSteps, excite, firstMoves, firstPulse, firstRing, inputLogic, kinds, moveSteps, nextOf, pulseSteps, randomMoves, randomPulse, randomRing, shift, two, values } from '../src/learning/cs/arch/engine/sequential';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['CA-07', 'CA-08', 'CA-09'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]), sixteen = Array.from({ length: 16 }, (_, i) => i);
/** 걸음마다 답이 하나 있고, 틀린 것을 고르면 까닭이 나온다. */
const sound = (steps: readonly WalkStep[], fewest = 4) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(12);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels[step.right], step.now + step.ask).toBeTruthy(); const all = [step.now, step.ask, step.told, ...step.options.map(option => option.label + (option.note ?? '')), ...labels.map((_, i) => step.why(i))].join('\n'); expect(all).not.toMatch(/undefined|NaN|null|\[object/); expect(step.told).toMatch(/다\.$/); for (let i = 0; i < labels.length; i++) if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); } };
const many = <T>(make: (random: () => number) => T, look: (value: T) => void) => { for (let seed = 1; seed <= 150; seed++) look(make(seeded(seed))); };

describe('이진 코드', () => {
  it('그레이 코드는 이웃끼리 한 비트만 다르고 되돌릴 수 있다', () => {
    const codes = sixteen.map(i => toGray(four(i))); expect(new Set(codes).size).toBe(16); codes.forEach((code, i) => { expect(fromGray(code)).toBe(four(i)); expect([...code].filter((bit, k) => bit !== codes[(i + 1) % 16][k])).toHaveLength(1); });
    expect(find('CA-0702', 'word').answers[0]).toBe('그레이 코드'); const table = contents[0].parts.find(part => part.title.includes('그레이'))!.table!.rows; for (const [value, binary, gray] of table) { expect(binary).toBe(Number(value).toString(2).padStart(3, '0')); expect(gray).toBe(toGray(binary)); } expect(toGray('1011')).toBe('1110');
    sound(graySteps(firstTurns)); many(randomTurns, turns => { expect(turns.map(turn => turn.from)).toEqual(['binary', 'gray']); sound(graySteps(turns), 10); });
  });
  it('BCD로 더한 값이 10진수로 더한 값과 같다', () => { for (let a = 0; a < 100; a += 7) for (let b = 0; b < 100; b += 3) { const [low, high] = addDigits(a, b); expect(high.out * 100 + high.digit * 10 + low.digit).toBe(a + b); expect(low.fix ? (low.raw + 6) % 16 : low.raw).toBe(low.digit); expect(high.fix ? (high.raw + 6) % 16 : high.raw).toBe(high.digit); } sound(digitSteps(firstSums)); many(randomSums, sums => sound(digitSteps(sums), 8)); });
  it('2차원 패리티: 어긋난 행과 열이 하나씩이고 그 자리를 고치면 맞는다', () => { const check = (board: typeof firstBoard) => { expect(badRows(board).filter(Boolean)).toHaveLength(1); expect(badColumns(board).filter(Boolean)).toHaveLength(1); expect([badRows(board).indexOf(1), badColumns(board).indexOf(1)]).toEqual(board.flip); sound(boardSteps(board), 10); }; check(firstBoard); many(randomBoard, check); });
});

describe('간소화와 조합 회로', () => {
  it('카르노 맵: 구한 식이 원래 함수와 같고 더 짧은 식이 없다', () => {
    const check = (list: readonly number[]) => { const ones = new Set(list), chosen = simplest(ones)!; expect(chosen).toBeTruthy(); for (const i of sixteen) expect(chosen.some(term => cellsOf(term).includes(i))).toBe(ones.has(i)); for (const term of chosen) expect(covers(chosen.filter(each => each !== term), ones)).toBe(false); expect(essentials(ones).every(({ term, only }) => primes(ones).filter(each => cellsOf(each).includes(only)).join() === term)).toBe(true); sound(mapSteps(list), 4); };
    check(firstOnes); expect(simplest(new Set(firstOnes))!.map(term => product(term)).sort()).toEqual(["B'D'", 'BD']); many(randomOnes, check); expect(product('0-1-')).toBe("A'C"); expect(order.map(two)).toEqual(['00', '01', '11', '10']);
  });
  it('멀티플렉서에 이은 것이 진리표와 같다', () => { const check = (list: readonly number[]) => { list.forEach((value, i) => { const feed = feedOf(list, i >> 1), c = i & 1; expect(feed === '0' ? 0 : feed === '1' ? 1 : feed === 'C' ? c : 1 - c).toBe(value); }); sound(muxSteps(list)); }; check(firstValues); many(randomValues, check); });
  it('가감산기: 모든 두 수에서 V가 0일 때만 바른 값이 나온다', () => { for (const a of sixteen) for (const b of sixteen) for (const m of [0, 1] as const) { const { result, v } = addSub({ a, b, m }), real = signed(a) + (m ? -signed(b) : signed(b)); expect(v === 0, `${a} ${b} ${m}`).toBe(signed(result) === real); } sound(sumSteps(firstPair)); many(randomPair, pair => sound(sumSteps(pair), 6)); });
  it('우선순위 인코더는 가장 큰 번호를 낸다', () => { expect([0, 1, 2, 3, 6, 8, 15].map(highest)).toEqual([undefined, 0, 1, 1, 2, 3, 3]); sound(callSteps(firstCalls)); many(randomCalls, calls => { expect(calls).toHaveLength(5); expect(calls.filter(call => !call)).toHaveLength(1); sound(callSteps(calls)); }); });
});

describe('순차 회로', () => {
  it('여기표대로 넣으면 특성표의 다음 값이 나온다', () => { for (const kind of kinds) for (const q of [0, 1]) for (const to of [0, 1]) { const text = excite(kind, q, to); for (const a of [0, 1]) for (const b of [0, 1]) { const given = [a, b].slice(0, text.length); if (kind === 'SR' && a && b) continue; if (given.every((bit, i) => text[i] === '×' || Number(text[i]) === bit)) expect(nextOf(kind, q, a, b), `${kind} ${q}${to} ${given}`).toBe(to); } }
    const table = contents[2].parts.find(part => part.title.includes('여기표'))!.table!.rows; for (const [move, sr, d, t, jk] of table) { const [q, to] = move.split(' → ').map(Number); expect([sr, d, t, jk].map(cellText => cellText.replace(' ', ''))).toEqual([excite('SR', q, to), excite('D', q, to), excite('T', q, to), excite('JK', q, to)]); } });
  it('플립플롭 실습의 걸음이 온전하다', () => { sound(pulseSteps(firstPulse)); for (const kind of kinds) many(random => randomPulse(kind, random), pulse => { if (kind === 'SR') expect(pulse.inputs.some(([s, r]) => s && r)).toBe(false); sound(pulseSteps(pulse), 6); }); });
  it('카운터 설계: 줄인 식대로 돌리면 정한 차례가 나온다', () => {
    const run = (text: string, a: number, b: number) => ({ 0: 0, 1: 1, A: a, B: b, "A'": 1 - a, "B'": 1 - b })[text]!;
    const check = (ring: number[]) => { const logic = Object.fromEntries(inputLogic(ring).map(({ name, text }) => [name, text])); for (const state of ring) { const a = state >> 1, b = state & 1, next = nextOf('JK', a, run(logic.JA, a, b), run(logic.KA, a, b)) * 2 + nextOf('JK', b, run(logic.JB, a, b), run(logic.KB, a, b)); expect(next).toBe(after(ring, state)); } sound(designSteps(ring), 8); };
    check(firstRing); expect(inputLogic(firstRing).map(({ name, text }) => `${name}=${text}`)).toEqual(['JA=B', 'KA=B', 'JB=1', 'KB=1']); many(randomRing, check);
    const table = contents[2].parts.find(part => part.title === '새 회로를 만들기')!.table!.rows; expect(table).toEqual([0, 1, 2, 3].map(state => [two(state), two(after(firstRing, state)), ...([0, 1] as const).map(who => [...cell(firstRing, state, who)].join(' '))]));
  });
  it('시프트 레지스터', () => { expect(values(firstMoves).map(four)).toEqual(['0000', '1011', '0101', '1010', '0100', '0010', '0001']); expect(shift(9, { do: 'turn' })).toBe(12); sound(moveSteps(firstMoves)); many(randomMoves, moves => sound(moveSteps(moves), 6)); });
});

describe('문제의 답은 계산기와 같다', () => {
  it('이진 코드와 패리티', () => {
    expect(find('CA-0701', 'choice').options[3]).toBe(`${four(5)} ${four(9)}`); expect(find('CA-0701', 'choice').options[0].replace(' ', '')).toBe((59).toString(2).padStart(8, '0')); expect(blanks('CA-0704')).toEqual([toGray('101100'), fromGray('110110')]); expect(3 * 4 - (999).toString(2).length).toBe(number('CA-0705'));
    const [low, high] = addDigits(28, 47); expect(blanks('CA-0706')).toEqual([four(low.raw), four(low.digit), four(high.digit)]); const rows = find('CA-0708', 'fill').grid.rows.slice(0, 3).map(row => [...row[1]].map(Number)), all = withParity(rows); expect(blanks('CA-0708')).toEqual([all[0][4], all[1][4], all[2][4], all[3].slice(0, 4).join(''), all[3][4]].map(String));
  });
  it('간소화와 조합 회로', () => {
    for (const a of [0, 1]) for (const b of [0, 1]) expect(a | (1 - a) & b).toBe(a | b); const truth = Array.from({ length: 8 }, (_, i) => Number([1, 2, 6, 7].includes(i))); expect(blanks('CA-0805')).toEqual([0, 1, 2, 3].map(row => feedOf(truth, row))); expect(find('CA-0806', 'choice').options[2]).toBe(two(highest(6)!)); const sum = addSub({ a: 5, b: 3, m: 1 }); expect(blanks('CA-0807')).toEqual([four(sum.fed), '1', four(sum.result)]);
    const map = find('CA-0808', 'choice'), ones = new Set(map.table!.rows.flatMap((row, i) => row.slice(1).flatMap((value, k) => value === '1' ? [order[i] * 4 + order[k]] : []))); expect(simplest(ones)!.map(term => product(term)).sort()).toEqual(map.options[0].split(' + ').sort()); expect(Array.from({ length: 8 }, (_, i) => [...i.toString(2)].filter(bit => bit === '1').length % 2).filter(Boolean)).toHaveLength(number('CA-0809'));
    const drawn = contents[1].parts.find(part => part.title.includes('카르노'))!.table!; expect(simplest(new Set(drawn.rows.flatMap((row, i) => row.slice(1).flatMap((value, k) => value === '1' ? [order[i] * 4 + order[k]] : []))))!.map(term => product(term)).sort()).toEqual(["B'D'", 'BD']);
  });
  it('순차 회로와 카운터', () => {
    expect(blanks('CA-0904')).toEqual([excite('JK', 0, 1)[0], excite('JK', 1, 0)[1], ...excite('JK', 1, 1)]); expect(Math.ceil(Math.log2(60))).toBe(number('CA-0905')); expect((14 + 5) % 16).toBe(number('CA-0906')); find('CA-0908', 'fill').grid.rows.forEach(([now, ta, tb], i) => { const [a, b] = [...now].map(Number); expect([ta, tb]).toEqual([String(1 - b), '1']); expect(`${nextOf('T', a, Number(ta))}${nextOf('T', b, Number(tb))}`).toBe(blanks('CA-0908')[i]); });
  });
  it('서술형은 주제마다 마지막 하나이고 만점은 4점이다', () => { for (const content of contents) { const essays = content.questions.filter(question => question.form === 'essay'); expect(essays).toEqual([content.questions.at(-1)]); expect(fullMarks(essays[0])).toBe(4); expect(answerText(essays[0]).split('\n')).toHaveLength(3); } });
});
