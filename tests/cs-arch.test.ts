import { describe, expect, it } from 'vitest';
import { blankAt, gradeCs, sameWord } from '../src/learning/cs/check';
import { cacheSteps, firstBlocks, randomBlocks, runCache } from '../src/learning/cs/arch/engine/caching';
import { circuits, circuitSteps, randomInputs, runCircuit, type Signals } from '../src/learning/cs/arch/engine/circuit';
import { floatSteps } from '../src/learning/cs/arch/engine/floating';
import { firstProgram, machineSteps, randomProgram, runProgram, type Op } from '../src/learning/cs/arch/engine/machine';
import { addBytes, bitsOf, firstFloats, firstGoals, floatOf, randomFloats, randomGoals, signedOf } from '../src/learning/cs/arch/engine/number';
import { firstCode, pipeline, pipeSteps, randomCode, readCode } from '../src/learning/cs/arch/engine/pipe';
import { seeded } from '../src/learning/cs/random';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import { seeds, sound } from './fixtures/walk';

const questions = (await Promise.all(csSubjects.find(subject => subject.id === 'CA')!.topics.map(topic => loadCs(topic.id)))).flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]), refs = (id: string) => find(id, 'number').code!.split(' ').map(Number);
/** 비트를 브라우저의 단정도에서 그대로 꺼낸다. */
const real = (value: number) => { const view = new DataView(new ArrayBuffer(4)); view.setFloat32(0, value); return bitsOf(view.getUint32(0), 32); };

describe('문제의 답을 따로 계산해 확인한다', () => {
  it('진법과 보수', () => {
    expect(parseInt('101101', 2)).toBe(number('CA-0102')); expect([(58).toString(16).toUpperCase(), bitsOf(0xc8), String(0x7f)]).toEqual(blanks('CA-0104')); expect([bitsOf(~58), bitsOf(-58)]).toEqual(blanks('CA-0105')); expect(signedOf(0b11110110)).toBe(number('CA-0107')); expect(addBytes(0b01100100, 0b00110010)).toEqual({ value: number('CA-0108'), bits: '10010110', overflow: true });
    const sums = [[60, 60], [-70, -80], [100, -120], [90, 40]]; expect(sums.flatMap(([a, b], i) => addBytes(a & 255, b & 255).value === a + b ? [] : [i])).toEqual(find('CA-0109', 'choice').right); expect(-(~0b11101011 & 255)).toBe(number('CA-0110'));
  });
  it('부동소수점', () => {
    expect(0b1011).toBe(number('CA-0204')); expect(0b1101 / 16).toBe(number('CA-0205')); const { sign, power, field, fraction } = floatOf(-13.5); expect([String(sign), String(power), String(field), fraction]).toEqual(blanks('CA-0207')); expect(0.1 + 0.2 === 0.3).toBe(false);
    const row = find('CA-0208', 'number').table!.rows[0]; expect(real(number('CA-0208'))).toBe(row[0] + row[1] + '01'.padEnd(23, '0')); expect(real(Infinity)).toBe('0' + '1'.repeat(8) + '0'.repeat(23)); expect(Math.fround(2 ** 30 + 1)).toBe(2 ** 30);
  });
  it('논리 회로', () => {
    const half = circuits.find(circuit => circuit.id === 'half')!; const table = [[0, 1], [1, 0], [1, 1]].map(([A, B]) => runCircuit(half, { A, B } as Signals)); expect([table[0].g1, table[1].g2, table[2].g1, table[2].g2].map(String)).toEqual(blanks('CA-0304'));
    const pairs = [[0, 0], [0, 1], [1, 0], [1, 1]]; expect(pairs.every(([a, b]) => Number(!(a || b)) === Number(!a && !b))).toBe(true); expect(pairs.every(([a, b]) => Boolean(a && b || a && !b || !a && b) === Boolean(a || b))).toBe(true); expect(Array.from({ length: 8 }, (_, n) => n >> 2 || (n & 3) === 3).filter(Boolean)).toHaveLength(number('CA-0310')); expect(8 * 3).toBe(number('CA-0306')); expect(Math.log2(16)).toBe(number('CA-0307'));
  });
  it('명령어 실행', () => {
    const program = find('CA-0406', 'number').code!.split('\n').map(line => { const [op, at] = line.split(' '); return [op, Number(at)] as [Op, number]; }); expect(runProgram({ start: 1, code: program, data: { 20: 15, 21: 7, 22: 4 } }).at(-1)!.ac).toBe(number('CA-0406'));
    const memory = Object.fromEntries(find('CA-0405', 'fill').table!.rows) as Record<string, string>; expect(['100', memory['100'], memory[memory['100']]]).toEqual(blanks('CA-0405')); expect(500 - 20).toBe(number('CA-0407')); expect(2e8 * 2.5 / 1e9).toBe(number('CA-0408')); expect(find('CA-0409', 'number').table!.rows.reduce((sum, [, share, clock]) => sum + parseInt(share) / 100 * Number(clock), 0)).toBeCloseTo(number('CA-0409'), 9);
  });
  it('파이프라인', () => {
    expect(5 + 99).toBe(number('CA-0505')); expect(20 * 5 * 2 - (5 + 19) * 2).toBe(number('CA-0506')); expect(pipeline(readCode(find('CA-0508', 'number').code!), false).total).toBe(number('CA-0508')); expect(pipeline(readCode(find('CA-0509', 'number').code!), true).total).toBe(number('CA-0509')); expect(1 + 0.2 * 0.1 * 3).toBeCloseTo(number('CA-0510'), 9);
    const { options, right } = find('CA-0507', 'choice'), stalls = options.map(option => pipeline(readCode('ADD R1, R2, R3\n' + option), false).lines[1].stall); expect(stalls.flatMap((stall, i) => stall ? [i] : [])).toEqual(right);
  });
  it('캐시', () => {
    expect(2 + 0.05 * 100).toBe(number('CA-0604')); expect(29 % 8).toBe(number('CA-0605')); const turns = runCache(find('CA-0606', 'fill').grid.rows.map(row => Number(row[0])), 1).turns, cells = find('CA-0606', 'fill').grid.rows.flatMap((row, i) => [[row[1], String(turns[i].set)], [row[2], turns[i].hit ? '적중' : '실패']]);
    for (const [cell, right] of cells) { const at = blankAt(cell); expect(at === undefined ? cell : blanks('CA-0606')[at]).toBe(right); } expect(blanks('CA-0607').map(Number)).toEqual([Math.log2(16), Math.log2(64), 16 - 4 - 6]); expect(runCache(refs('CA-0608'), 2).misses).toBe(number('CA-0608')); expect(2 + 0.1 * (10 + 0.2 * 100)).toBe(number('CA-0609'));
  });
});

describe('직접 해 보기의 계산', () => {
  it('목표한 수는 모두 8비트로 만들 수 있다', () => { for (const goals of [firstGoals, ...seeds.map(seed => randomGoals(seeded(seed)))]) for (const { value, hint } of goals) { expect(signedOf(value & 255)).toBe(value); expect(hint).not.toMatch(/undefined/); } });
  it('부동소수점의 세 부분이 실제 단정도와 같다', () => { for (const values of [firstFloats, ...seeds.map(seed => randomFloats(seeded(seed)))]) { sound(floatSteps(values), 'float'); for (const value of values) { const { sign, field, fraction } = floatOf(value); expect(sign + bitsOf(field) + fraction.padEnd(23, '0'), String(value)).toBe(real(value)); } } });
  it('회로가 이름대로 계산한다', () => {
    const truth: Record<string, (value: Signals) => number[]> = { half: ({ A, B }) => [A + B & 1, A + B >> 1], full: ({ A, B, Z }) => [A + B + Z & 1, A + B + Z >> 1], mux: ({ A, B, S }) => [S ? B : A], nand: ({ A, B }) => [A ^ B] };
    for (const circuit of circuits) for (let n = 0; n < 2 ** circuit.inputs.length; n++) { const inputs = Object.fromEntries(circuit.inputs.map((name, i) => [name, n >> i & 1])) as Signals; expect(circuit.gates.filter(gate => gate.out).map(gate => runCircuit(circuit, inputs)[gate.id]), circuit.name + n).toEqual(truth[circuit.id](inputs)); sound(circuitSteps(circuit, inputs), circuit.name); expect(Object.keys(randomInputs(circuit, seeded(n + 1)))).toEqual(circuit.inputs); }
  });
  it('프로그램이 값을 바르게 옮긴다', () => { expect(runProgram(firstProgram).at(-1)).toMatchObject({ pc: 103, ac: 22, memory: { 202: 22 } }); for (const seed of seeds) { const program = randomProgram(seeded(seed)); sound(machineSteps(program), 'machine'); const end = runProgram(program).at(-1)!; expect(end.memory[202]).toBe(end.ac); expect(end.pc).toBe(program.start + 4); } });
  it('파이프라인은 앞지르지 않고 한 단계에 하나만 있으며, 전달이 있으면 느려지지 않는다', () => {
    expect(pipeline(firstCode, false).total).toBe(15); expect(pipeline(firstCode, true).total).toBe(10);
    for (const seed of seeds) { const code = randomCode(seeded(seed)); for (const forward of [false, true]) { const { lines } = pipeline(code, forward); sound(pipeSteps(code, forward), 'pipe'); lines.forEach(({ at, stall }, i) => { expect(stall).toBeLessThanOrEqual(forward ? 1 : 2); expect(at.every((clock, j) => !j || clock > at[j - 1])).toBe(true); if (i) expect(at.every((clock, j) => clock > lines[i - 1].at[j])).toBe(true); }); } expect(pipeline(code, true).total).toBeLessThanOrEqual(pipeline(code, false).total); }
  });
  it('캐시는 정해진 집합에만 넣고, 완전 연관은 LRU와 같다', () => {
    expect([1, 2, 4].map(ways => runCache(firstBlocks, ways).misses)).toEqual([7, 6, 4]);
    for (const seed of seeds) { const blocks = randomBlocks(seeded(seed)); for (const ways of [1, 2, 4] as const) { sound(cacheSteps(blocks, ways), 'cache'); for (const turn of runCache(blocks, ways).turns) { expect(Math.floor(turn.slot / ways)).toBe(turn.block % (4 / ways)); expect(turn.after[turn.slot]).toBe(turn.block); } } const recent: number[] = []; let misses = 0; for (const block of blocks) { const at = recent.indexOf(block); if (at >= 0) recent.splice(at, 1); else misses++; recent.push(block); if (recent.length > 4) recent.shift(); } expect(runCache(blocks, 4).misses).toBe(misses); }
  });
});

it('표의 빈칸은 부호와 앞의 0, 주소의 점을 바르게 가린다', () => {
  expect(sameWord('−106', ['-106'])).toBe(true); expect(sameWord('106', ['-106'])).toBe(false); expect(sameWord('0011 1010', ['00111010'])).toBe(true); expect(sameWord('1100 0101', ['11000101'])).toBe(true); expect(sameWord('3a', ['3A'])).toBe(true); expect(sameWord('192.168.11.0', ['192.168.1.10'])).toBe(false); expect(sameWord(' 192.168.1.10 ', ['192.168.1.10'])).toBe(true);
  expect(gradeCs(find('CA-0107', 'number'), ['–10']).right).toBe(true); expect(gradeCs(find('CA-0107', 'number'), ['10']).right).toBe(false);
});
