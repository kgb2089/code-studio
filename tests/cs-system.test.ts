import { describe, expect, it } from 'vitest';
import { blankAt } from '../src/learning/cs/check';
import { fdSteps, firstFds, firstPair, firstSeek, pairCode, pairSteps, randomFds, randomPair, randomSeek, runFds, runSeek, seekSteps, type FdLine, type Seek } from '../src/learning/cs/system/engine/calls';
import { addresses, firstLink, firstSource, firstStruct, linkSteps, randomLink, randomSource, randomStruct, sortings, sourceSteps, startsOf, structSteps, tableOf } from '../src/learning/cs/system/engine/build';
import { assemble, begin, branches, callWalk, firstCall, firstFlow, firstJump, flowCount, flowPath, flowSteps, jumpCode, jumpSteps, makeFlow, opposite, randomCall, randomFlow, randomJump, run, slotsOf } from '../src/learning/cs/system/engine/machine';
import { seeded } from '../src/learning/cs/random';
import { firstCases, pickCases, sortSteps } from '../src/learning/cs/sorting';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const topics = csSubjects.find(subject => subject.id === 'SP')!.topics, contents = await Promise.all(topics.map(topic => loadCs(topic.id))), questions = contents.flatMap(content => content.questions), whole = JSON.stringify(contents);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, done = (id: string) => { const { grid, blanks } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => { const at = blankAt(cell); return at === undefined ? cell : cell.replace(/\[\[\d+\]\]/, blanks[at][0]); })); };
const picked = (step: WalkStep) => step.options[step.right].label, many = <T>(first: T, make: (random: () => number) => T, count = 80) => [first, ...Array.from({ length: count }, (_, seed) => make(seeded(seed + 1)))];
const sound = (steps: readonly WalkStep[], count?: number) => { if (count) expect(steps).toHaveLength(count); for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length, step.ask + labels).toBeGreaterThan(1); expect(labels.length).toBeLessThan(6); expect(labels[step.right], step.ask).toBeTruthy(); expect(step.told).toMatch(/다\.$/); labels.forEach((_, i) => { if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); }); expect(JSON.stringify(step) + labels.map((_, i) => step.why(i)).join()).not.toMatch(/undefined|NaN|\[object/); } };
/** 설명에 적힌 기계어를 그대로 실행한다. */
const code = (topic: number, part: number) => contents[topic].parts[part].code!, go = (text: string, memory: Record<string, number> = {}, regs: Record<string, number> = {}, from?: string) => { const ops = assemble(text); return run(ops, begin(ops, memory, regs, from ? ops.find(op => op.label === from)!.at : undefined)); };
const pcs = [1, 2, 3, 4, 7, 9];

it('공식 범위의 두 영역을 여섯 주제로 다룬다', () => { expect(topics.map(topic => topic.id)).toEqual(['SP-01', 'SP-02', 'SP-03', 'SP-04', 'SP-05', 'SP-06']); for (const word of ['레지스터 참조', '메모리 참조', '즉시값', 'bss', '점프 표', '스택 프레임', '복귀 주소', '호출 규약', '기호표', '재배치', '동적 연결', '로더', 'fork', 'exec', 'wait', '파이프', '파일 디스크립터', 'lseek', 'dup2', 'O_CREAT']) expect(whole.includes(word), word).toBe(true); });
describe('상황을 나누는 실습', () => {
  it.each(Object.entries(sortings))('%s: 종류마다 둘 이상이고 고른 여섯에 모든 종류가 있다', (_, sorting) => {
    expect(sorting.notes).toHaveLength(sorting.names.length); expect(new Set(sorting.cases.map(item => item.text)).size).toBe(sorting.cases.length); sorting.names.forEach((_, kind) => expect(sorting.cases.filter(item => item.kind === kind).length).toBeGreaterThanOrEqual(2));
    for (const note of sorting.notes) expect(note).toMatch(/다\.$/); for (const item of sorting.cases) { expect(item.why).toMatch(/다\.$/); if (item.text !== 'END') expect(whole.includes(item.text), item.text).toBe(false); }
    for (const list of many(firstCases(sorting), random => pickCases(sorting, random), 30)) { expect(new Set(list.map(item => item.kind)).size).toBe(sorting.names.length); const steps = sortSteps(sorting, list); sound(steps, 6); steps.forEach((step, i) => expect(picked(step)).toBe(sorting.names[list[i].kind])); }
  });
});
describe('작은 기계', () => {
  it('설명의 기계어를 실행하면 C와 같은 답이 나온다', () => {
    expect(go(code(0, 1), { a: 7, b: 5 }).at(-1)!.memory.c).toBe(12); expect(go(code(0, 3), { i: 3, 1012: 88 }).at(-1)!.memory.x).toBe(88);
    for (const [a, b] of [[3, 8], [8, 3], [5, 5]]) expect(go(code(1, 1), { a, b }).at(-1)!.memory.m).toBe(Math.max(a, b));
    for (const n of pcs) expect(go(code(1, 2), {}, { R2: n }).at(-1)!.regs.R3).toBe(n * (n - 1) / 2);
    for (const x of [-1, 0, 2]) for (const y of [-1, 0, 2]) expect(go(code(1, 3), { z: 9 }, { R1: x, R2: y, R3: 1 }).at(-1)!.memory.z).toBe(x > 0 && y > 0 ? 1 : 9);
  });
  it('함수를 부르고 돌아오면 SP와 FP가 처음으로 돌아온다', () => {
    const ops = assemble(`${code(2, 1)}\nJMP DONE\n${code(2, 3)}\nDONE:`), states = run(ops, begin(ops, {}, { FP: 1040 })), last = states.at(-1)!; expect(last.memory.y).toBe(8); expect([last.regs.SP, last.regs.FP]).toEqual([1000, 1040]);
    const low = states.reduce((least, state) => state.regs.SP < least.regs.SP ? state : least), call = ops.find(op => op.name === 'CALL')!, slots = slotsOf({ ...firstCall, at: call.at }); expect(low.regs.SP).toBe(slots.at(-1)!.at); slots.filter(slot => slot.kind !== 'local').forEach(slot => expect(low.memory[slot.at], slot.note).toBe(Number(slot.text)));
    const frame = code(2, 2); for (const [offset, name] of [[12, 'b'], [8, 'a']]) { expect(frame).toMatch(new RegExp(`\\[FP\\+${offset}\\]\\s+${name}`)); expect(low.memory[low.regs.FP + Number(offset)]).toBe(name === 'a' ? 3 : 5); }
  });
  it('분기 문제와 표', () => {
    const rows = contents[1].parts[0].table!.rows; for (const [pair, note] of rows) { const [one, two] = pair.split(' / '); expect(opposite[one]).toBe(two); expect(opposite[two]).toBe(one); expect(note).toContain(' / '); for (const flag of [-3, 0, 3]) expect(branches[one](flag)).toBe(!branches[two](flag)); }
    expect(go(find('SP-0205', 'number').code!, {}, { R2: 3 }).length - 1).toBe(number('SP-0205')); const body = done('SP-0204').map(([label, name, rest]) => `${label && name !== '…' ? `${label}: ` : ''}${name === '…' ? `${label}:` : `${name} ${rest}`}`).join('\n'); for (const k of [0, 1, 4]) expect(go(body, {}, { R1: k, R2: 1 }).at(-1)!.regs.R2).toBe([1, 1, 2, 6, 24][k]);
    const { items } = find('SP-0206', 'order'); for (const [a, b] of [[3, 3], [3, 4]]) expect(go(items.join('\n'), {}, { R1: a, R2: b }).at(-1)!.memory.r).toBe(a === b ? 1 : 2);
    const kept = find('SP-0207', 'choice'); expect(kept.options[kept.right[0]]).toBe('if (x >= 1 && x <= 9) ok = x;'); for (const x of [0, 1, 5, 9, 10]) expect(go(kept.code!, { ok: -1 }, { R1: x }).at(-1)!.memory.ok).toBe(x >= 1 && x <= 9 ? x : -1);
    const [jeq, jmp] = done('SP-0208'), ops = assemble(find('SP-0208', 'fill').code!.replace(/^\d+ +/gm, ''), 200), place = (label: string) => ops.find(op => op.label === label)!.at, from = (name: string) => ops.find(op => op.name === name)!.at + 4; expect(Number(jeq[3])).toBe(place('END') - from('JEQ')); expect([jmp[1], jmp[3]].map(Number)).toEqual([from('JMP'), place('LOOP') - from('JMP')]); expect((5 * 50 + 2) - (4 * 50 + 2)).toBe(number('SP-0209'));
  });
  it('따라가기 실습의 답은 실행한 것과 같다', () => {
    for (let kind = 0; kind < flowCount; kind++) for (const values of [[1, 1, 1], [9, 8, 7], [5, 6, 2], [6, 6, 9]] as const) { const flow = makeFlow(kind, values), [a, b, c] = values; expect(run(assemble(flow.code), begin(assemble(flow.code), {}, flow.regs)).at(-1)!.regs[flow.result]).toBe([Math.max(a, b), c + b % 3 * (b % 3 + 1) / 2, a > 5 && b > 5 ? 0 : c, c * 2 ** (a % 3 + 1)][kind]); }
    for (const flow of many(firstFlow, randomFlow, 120)) { const steps = flowSteps(flow), { asks, last, ops } = flowPath(flow); sound(steps, asks.length + 2); expect(steps.length).toBeLessThan(8); asks.forEach((state, i) => expect(picked(steps[i]) === '건너뛴다').toBe(branches[ops.find(op => op.at === state.pc)!.name](state.flag))); expect(Number(picked(steps[asks.length]))).toBe(last.regs[flow.result]); }
    for (const jump of many(firstJump, randomJump)) { const steps = jumpSteps(jump), ops = jumpCode(jump); sound(steps, jump.back ? 4 : 3); const signed = (text: string) => Number(text.replace('−', '-')); expect(ops[1].at + 4 + signed(picked(steps[1]))).toBe(ops.at(-1)!.at); if (jump.back) expect(ops.at(-2)!.at + 4 + signed(picked(steps[2]))).toBe(jump.start); }
    for (const call of many(firstCall, randomCall)) { const steps = callWalk(call), slots = slotsOf(call); sound(steps, 7); expect(Number(picked(steps[1]))).toBe(call.at + 4); expect(Number(picked(steps[4]))).toBe(slots.at(-1)!.at); const base = Number(picked(steps[3])); expect(slots.find(slot => slot.kind === 'frame')!.at).toBe(base); const where = Number(picked(steps[5]).match(/\d+/)![0]); expect(slots.find(slot => slot.at === base + where)!.note).toBe(`${call.args.length}번째 인수`); expect(call.sp - call.args.length * 4 + Number(picked(steps[6]))).toBe(call.sp); }
    expect(1000 - 7 * 4).toBe(number('SP-0306')); expect(done('SP-0305').map(row => Number(row[1]))).toEqual([8, 16, 4, -4, -8]); expect(10 * 4 * 4).toBe(number('SP-0309'));
  });
});
describe('주소, 기호표와 링커', () => {
  it('구조체와 배열의 주소', () => {
    for (const it of many(firstStruct, randomStruct)) { const steps = structSteps(it), size = it.fields.reduce((sum, field) => sum + field[1], 0); sound(steps, 4); let at = it.start; for (let i = 0; i < it.index; i++) at += size; for (let i = 0; i < it.field; i++) at += it.fields[i][1]; expect(Number(picked(steps[3]))).toBe(at); expect(Number(picked(steps[1])) + Number(picked(steps[2]))).toBe(at); }
    expect(4000 + 6 * 8).toBe(number('SP-0105')); expect(6000 + 3 * 16 + 8).toBe(number('SP-0109')); expect(find('SP-0108', 'number').code!.split('\n').filter(line => /^(LOAD|STORE)/.test(line))).toHaveLength(number('SP-0108'));
    const body = done('SP-0104').map(row => row.join(' ')).join('\n'); expect(go(body, { a: 50, b: 6, c: 7 }).at(-1)!.memory.d).toBe(50 - 6 * 7);
  });
  it('기호표', () => {
    const place = (text: string) => { let at = 0; const table: Record<string, number> = {}; for (const line of text.split('\n')) { const [, label, name, rest] = /^\s*(?:([A-Z]+):)?\s*([A-Z]+)\s*(.*)$/.exec(line)!; if (name === 'START') { at = Number(rest); continue; } if (label) table[label] = at; at += name === 'SPACE' ? Number(rest) : name === 'END' ? 0 : 4; } return table; };
    for (const it of many(firstSource, randomSource)) { const steps = sourceSteps(it), table = place([`START ${it.start}`, ...it.lines.map(line => `${line.label ? `${line.label}:` : ''} ${line.text}`)].join('\n')); sound(steps, 5); expect(Object.fromEntries(tableOf(it))).toEqual(table); tableOf(it).forEach(([name], i) => expect(Number(picked(steps[i + 1]))).toBe(table[name])); expect(addresses(it)[0]).toBe(it.start); const goal = it.lines.find(line => line.text.startsWith('JMP'))!.text.split(/\s+/)[1]; expect(Number(picked(steps[4]))).toBe(table[goal]); }
    expect(done('SP-0404').map(([name, at]) => [name, Number(at)])).toEqual(Object.entries(place(find('SP-0404', 'fill').code!)));
    const shown = code(3, 1).split('\n').slice(1).map(line => line.replace(/^\d+\s+/, '').replace(/\s{4,}\w+\s+\d+$/, '')).join('\n'); expect(place(shown)).toEqual({ X: 104, T: 108, MAIN: 120 });
  });
  it('링커의 주소', () => {
    for (const it of many(firstLink, randomLink)) { const steps = linkSteps(it), starts = startsOf(it); sound(steps, 5); expect(starts[2]).toBe(it.base + it.units[0].size + it.units[1].size); expect(steps.slice(0, 2).map(step => Number(picked(step)))).toEqual(starts.slice(1)); it.use.forEach(([, to], i) => expect(Number(picked(steps[i + 2])) - it.units[to].at).toBe(starts[to])); for (const unit of it.units) expect(unit.at).toBeLessThan(unit.size); }
    expect(1000 + 500 + 260 + 72).toBe(number('SP-0405')); expect(done('SP-0408').map(row => Number(row[2]))).toEqual([900 + 24, 400 + 60, 400 + 60]); expect(code(3, 3)).toContain(`→ ${300 + 40}`); expect(code(3, 3)).toContain(`→ ${500 + 16}`);
  });
});
describe('시스템 호출', () => {
  it('부모와 자식의 변수', () => {
    for (const it of many(firstPair, randomPair)) { const steps = pairSteps(it); sound(steps, it.pipe ? 6 : 5); const child = it.start + it.child, parent = it.start + (it.pipe ? child : 0) + it.exit; expect(Number(picked(steps.at(-1)!))).toBe(parent); expect(pairCode(it).join('\n')).toContain(`exit(${it.exit})`); }
    expect(20 * 2).toBe(number('SP-0504')); expect([1, 2, 3, 4].reduce((sum, i) => sum + i * 3, 0)).toBe(number('SP-0508')); expect(done('SP-0509').map(row => row.slice(1).map(Number))).toEqual([[3, 15], [18, 15]]);
  });
  it('가장 작은 빈 번호를 준다', () => {
    for (const lines of many(firstFds, randomFds, 150)) { const steps = fdSteps(lines), { tables, given } = runFds(lines); sound(steps); expect(steps.length).toBeGreaterThan(3); let used = new Set([0, 1, 2]); const names: Record<string, number> = {}; lines.forEach((line, i) => { if (line[0] === 'close') used.delete(names[line[1]]); else { let free = 0; while (used.has(free)) free++; names[line[1]] = free; used.add(free); expect(given[i]).toBe(free); } expect(Object.keys(tables[i]).map(Number).sort()).toEqual([...used].sort()); }); used = new Set(); expect(lines.some(line => line[0] === 'close')).toBe(true); }
    const lines: FdLine[] = [['open', 'a', 'one'], ['open', 'b', 'two'], ['close', 'a'], ['open', 'c', 'three'], ['open', 'd', 'four']]; expect(done('SP-0604').map(row => Number(row[1]))).toEqual(runFds(lines).given.filter(value => value !== undefined));
  });
  it('위치와 내용', () => {
    for (const it of many(firstSeek, randomSeek, 150)) { const steps = seekSteps(it), states = runSeek(it); sound(steps, it.lines.length); states.forEach(({ at, text }) => { expect(text).toHaveLength(8); expect(at).toBeGreaterThanOrEqual(0); expect(at).toBeLessThanOrEqual(8); }); expect(it.lines.at(-1)![0]).toBe('read'); }
    const shown: Seek = { text: 'ABCDEFGHIJ', lines: [['read', 4], ['seek', 2, 'CUR'], ['write', 'xy'], ['read', 4], ['read', 4]] }, states = runSeek(shown); expect(states.map(state => state.at)).toEqual([0, 4, 6, 8, 10, 10]); expect(states[3].text).toBe('ABCDEFxyIJ'); expect([states[4].got, states[5].got]).toEqual(['IJ', '']); expect(code(5, 2)).toContain(states[3].text);
    const moved = runSeek({ text: 'x'.repeat(100), lines: [['read', 30], ['seek', -10, 'CUR'], ['write', 'y'.repeat(25)], ['seek', 5, 'CUR']] }).at(-1)!; expect(moved.at).toBe(number('SP-0606')); expect(moved.text).toHaveLength(100);
    expect(done('SP-0608').map(row => row[1])).toEqual(['KLMNOPQR'.slice(0, 3), 'KLMNOPQR'.slice(0, 2), 'KLMNOPQR'.slice(3, 5)]); expect(8192 + 1 - (8192 / 512 + 1)).toBe(number('SP-0609'));
  });
});
