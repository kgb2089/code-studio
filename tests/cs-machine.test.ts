import { describe, expect, it } from 'vitest';
import { answerText, fullMarks } from '../src/learning/cs/check';
import { bankSteps, chainSteps, chips, firstBank, firstRings, firstRounds, locate, nest, nestSteps, randomBank, randomRings, randomRounds, span, taker } from '../src/learning/cs/arch/engine/device';
import { addressSteps, effective, firstScene, firstTrip, firstZero, infix, modes, operand, points, randomScene, randomTrip, randomZero, stacks, tripSteps, zeroSteps, type Zero } from '../src/learning/cs/arch/engine/instruct';
import { eight, firstByte, firstCall, firstWork, hops, hopSteps, micro, microSteps, plan, randomByte, randomCall, randomWork, routines, run, shifts, slide, slideSteps } from '../src/learning/cs/arch/engine/micro';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['CA-10', 'CA-11', 'CA-12'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
/** 걸음마다 답이 하나 있고, 틀린 것을 고르면 까닭이 나온다. */
const sound = (steps: readonly WalkStep[], fewest = 4) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(13);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels[step.right], step.now + step.ask).toBeTruthy(); const all = [step.now, step.ask, step.told, ...step.options.map(option => option.label + (option.note ?? '')), ...labels.map((_, i) => step.why(i))].join('\n'); expect(all).not.toMatch(/undefined|NaN|null|\[object/); expect(step.told).toMatch(/다\.$/); for (let i = 0; i < labels.length; i++) if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); } };
const many = <T>(make: (random: () => number) => T, look: (value: T) => void) => { for (let seed = 1; seed <= 150; seed++) look(make(seeded(seed))); };
/** 적힌 식을 그대로 계산한다. */
const evaluate = (text: string) => Number(new Function(`return ${text.replace(/−/g, '-').replace(/×/g, '*')}`)());

describe('명령어', () => {
  it('스택으로 계산한 값이 식의 값과 같다', () => { const check = (code: readonly Zero[]) => { const all = stacks(code); expect(all.at(-1)).toHaveLength(1); expect(all.at(-1)![0]).toBe(evaluate(infix(code))); sound(zeroSteps(code), 7); }; check(firstZero); expect(infix(firstZero)).toBe('(4 + 3) × (6 − 2)'); many(randomZero, check); });
  it('주소 지정 방식마다 유효 주소와 값이 정해진다', () => {
    expect(modes.map(mode => [effective(firstScene, mode), operand(firstScene, mode)])).toEqual([[undefined, 40], [40, 620], [620, 74], [240, 25], [540, 52], [48, 11], [300, 37]]);
    const check = (scene: typeof firstScene) => { expect(Object.keys(scene.memory)).toHaveLength(6); for (const mode of modes) expect(operand(scene, mode)).toBeTypeOf('number'); sound(addressSteps(scene), 7); }; check(firstScene); many(randomScene, check);
  });
  it('서브루틴을 겹쳐 불러도 부른 곳으로 돌아온다', () => { const check = (trip: typeof firstTrip) => { const all = points(trip); expect(all.map(each => each.stack)).toEqual([[], [trip.main + 1], [trip.main + 1, trip.inner + 1], [trip.main + 1], []]); expect(all.map(each => each.sp + each.stack.length)).toEqual(Array(5).fill(trip.sp)); expect(all.at(-1)!.pc).toBe(trip.main + 1); expect(all[3].pc).toBe(trip.inner + 1); sound(tripSteps(trip), 6); }; check(firstTrip); many(randomTrip, check); });
});

describe('마이크로 연산', () => {
  it('마이크로 연산을 차례로 하면 명령어의 결과가 나온다', () => {
    const check = (work: typeof firstWork) => { const all = run(work), last = all.at(-1)!.state; let ac = work.ac; const memory = { ...work.data }; for (const { op, indirect, at } of work.orders) { const place = indirect ? memory[at] : at; if (op === 'STORE') memory[place] = ac; else ac = op === 'LOAD' ? memory[place] : ac + memory[place]; } expect(last.ac).toBe(ac); expect(last.memory).toEqual(memory); expect(last.pc).toBe(work.start + 2); sound(microSteps(work), 9); };
    check(firstWork); expect(run(firstWork).at(-1)!.state.ac).toBe(22); many(randomWork, check); expect(plan({ op: 'LOAD', indirect: true, at: 0 }).map(name => micro[name])).toEqual(find('CA-1106', 'order').items);
  });
  it('시프트', () => { const signed = (value: number) => value > 127 ? value - 256 : value; for (let value = 0; value < 256; value++) { expect(signed(slide(value, '산술 오른쪽'))).toBe(Math.floor(signed(value) / 2)); expect(slide(slide(value, '순환 왼쪽'), '순환 오른쪽')).toBe(value); expect(slide(value, '논리 왼쪽')).toBe(value * 2 % 256); expect(slide(value, '논리 오른쪽')).toBe(Math.floor(value / 2)); } sound(slideSteps(firstByte), shifts.length); many(randomByte, value => sound(slideSteps(value), shifts.length)); });
  it('마이크로프로그램은 번지를 따라가 다시 인출로 돌아온다', () => { for (const routine of routines) for (const indirect of [true, false]) { const all = hops({ ...routine, indirect }); all.slice(1).forEach((hop, i) => expect(hop.at).toBe(all[i].to)); expect(all.at(-1)!.to).toBe(32); expect(all.some(hop => hop.at === 40)).toBe(indirect); if (indirect) expect(all.find(hop => hop.how === '복귀')!.to).toBe(all.find(hop => hop.how === '호출')!.at + 1); sound(hopSteps({ ...routine, indirect }), 6); } expect(routines.flatMap(({ opcode }) => [0, 1, 2, 3].map(i => opcode * 4 + i)).some(at => [32, 33, 34, 40, 41].includes(at))).toBe(false); sound(hopSteps(firstCall), 8); many(randomCall, call => sound(hopSteps(call), 6)); });
});

describe('입출력과 기억장치', () => {
  it('데이지 체인은 요청한 장치 가운데 가장 가까운 것을 고른다', () => { expect(firstRounds.map(taker)).toEqual([1, 0, 2]); sound(chainSteps(firstRounds)); many(randomRounds, rounds => { for (const wants of rounds) { expect(wants[taker(wants)]).toBe(true); expect(wants.slice(0, taker(wants)).some(Boolean)).toBe(false); } sound(chainSteps(rounds)); }); });
  it('겹친 인터럽트: 시각마다 가장 급한 것이 실행된다', () => {
    const check = (rings: typeof firstRings) => { const slices = nest(rings, span), rest = rings.map(ring => ring.need); for (let time = 0; time < span; time++) { const ready = rings.map((_, i) => i).filter(i => rings[i].at <= time && rest[i]).sort((a, b) => rings[b].level - rings[a].level), who = slices.find(slice => slice.from <= time && time < slice.to)!.who; expect(who).toBe(ready[0] ?? -1); if (who >= 0) rest[who]--; } expect(rest).toEqual([0, 0, 0]); sound(nestSteps(rings), 5); }; check(firstRings); many(randomRings, check);
  });
  it('메모리 칩: 주소마다 칩과 칸이 하나씩 정해진다', () => { for (let address = 0; address < 512; address++) { const { chip, inner } = locate({ size: 128 }, address), bits = address.toString(2).padStart(9, '0'); expect(chip).toBe(parseInt(bits.slice(0, 2), 2)); expect(inner).toBe(parseInt(bits.slice(2), 2)); expect(chip).toBeLessThan(chips); } sound(bankSteps(firstBank), 8); many(randomBank, bank => sound(bankSteps(bank), 8)); });
});

describe('문제의 답은 계산기와 같다', () => {
  it('명령어 형식과 주소 지정', () => {
    expect(2 ** (16 - 1 - 4)).toBe(number('CA-1004')); const scene = { field: 50, pc: 300, base: 1000, index: 20, register: 0, memory: {} }; expect(find('CA-1005', 'fill').grid.rows.map(([mode]) => String(effective(scene, mode as '직접')))).toEqual(blanks('CA-1005'));
    const read = (lines: readonly string[]) => lines.filter(line => !line.startsWith('POP')).map((line): Zero => line.startsWith('PUSH') ? Number(line.slice(5)) : line as 'ADD'); expect(stacks(read(find('CA-1006', 'order').items)).at(-1)).toEqual([(3 + 4) * 5]); expect(stacks(read(find('CA-1007', 'number').code!.split('\n'))).at(-1)).toEqual([number('CA-1007')]);
    expect(points({ main: 120, first: 300, inner: 305, second: 400, sp: 900 })[2].stack.at(-1)).toBe(number('CA-1008'));
  });
  it('마이크로 연산과 제어 장치', () => { expect(blanks('CA-1105')).toEqual((['논리 오른쪽', '산술 오른쪽', '순환 왼쪽'] as const).map(kind => eight(slide(0b10110100, kind)))); expect(0b0101 * 4).toBe(number('CA-1108')); expect(18 + 3 + 2 + Math.log2(512)).toBe(number('CA-1109')); });
  it('입출력과 기억장치 연결', () => {
    expect(4 * 1024 * 8 / (1024 * 4)).toBe(number('CA-1204')); expect(blanks('CA-1205')).toEqual([1024 / 128, Math.log2(128), Math.log2(1024 / 128)].map(String)); expect(find('CA-1207', 'choice').right).toEqual([taker([false, true, true])]); expect(2000 * 500 / 1e8 * 100).toBe(number('CA-1208'));
    const slices = nest([{ name: 'A', level: 1, at: 5, need: 10 }, { name: 'B', level: 2, at: 8, need: 4 }], 30); expect(slices.filter(slice => slice.who === 0).at(-1)!.to).toBe(number('CA-1209'));
  });
  it('서술형은 주제마다 마지막 하나이고 만점은 4점이다', () => { for (const content of contents) { const essays = content.questions.filter(question => question.form === 'essay'); expect(essays).toEqual([content.questions.at(-1)]); expect(fullMarks(essays[0])).toBe(4); expect(answerText(essays[0]).split('\n')).toHaveLength(3); } });
});
