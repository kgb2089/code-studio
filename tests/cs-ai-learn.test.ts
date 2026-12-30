import { describe, expect, it } from 'vitest';
import { cells, checkSteps, far, firstChecks, firstMeans, firstNeighbors, goodChecks, goodMeans, goodNeighbors, kMeans, matrix, meanSteps, nearest, neighborSteps, percent, randomChecks, randomMeans, randomNeighbors, rates, vote, type Spot } from '../src/learning/cs/ai/engine/cluster';
import { bestOf, curveSteps, firstCurve, firstTasks, goodCurve, kinds, randomCurve, randomTasks, sheetSteps, sheets, tasks, taskSteps } from '../src/learning/cs/ai/engine/learn';
import { corners, done, firstLesson, firstSums, flow, gates, goodLesson, goodSums, lessonSteps, nets, netSteps, randomLesson, randomSums, relu, stair, sumSteps, total, train, type Gate, type Neuron } from '../src/learning/cs/ai/engine/neuron';
import { fullMarks } from '../src/learning/cs/check';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['AI-08', 'AI-09', 'AI-10'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, chosen = (id: string) => { const { options, right } = find(id, 'choice'); return right.map(i => options[i]); }, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
const sound = (steps: readonly WalkStep[], fewest = 5) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(13);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels.length).toBeLessThan(5); expect(labels[step.right], step.now + step.ask).toBeTruthy(); for (const text of [step.now, step.ask, step.told, ...labels.flatMap((label, i) => i === step.right ? [label] : [label, step.why(i)])]) { expect(text, step.ask).toBeTruthy(); expect(text).not.toMatch(/undefined|NaN|Infinity|-0\b|입니다입니다/); } expect(step.told).toMatch(/니다\.$/); } };
const answers = (steps: readonly WalkStep[]) => steps.map(step => step.options[step.right].label);
const both = <T>(first: T, make: (random: () => number) => T, look: (value: T) => void) => { look(first); for (let seed = 1; seed <= 120; seed++) look(make(seeded(seed))); };
const mean = (list: readonly number[]) => list.reduce((sum, each) => sum + each, 0) / list.length;

describe('학습의 종류와 자료', () => {
  it('네 가지 학습이 골고루 나온다', () => { expect(new Set(tasks.map(each => each.what)).size).toBe(tasks.length); both(firstTasks, randomTasks, list => { sound(taskSteps(list), 6); expect(new Set(list.map(each => each.kind)).size).toBe(4); expect(new Set(list).size).toBe(6); expect(answers(taskSteps(list))).toEqual(list.map(each => kinds[each.kind][0])); }); });
  it('표마다 레이블이 하나이고, 레이블이 수이면 회귀이다', () => { for (const sheet of sheets) { sound(sheetSteps(sheet)); expect(sheet.columns.filter(each => each.role === 1)).toHaveLength(1); expect(sheet.columns.filter(each => each.role === 0).length).toBeGreaterThan(1); for (const row of sheet.rows) expect(row).toHaveLength(sheet.columns.length); const at = sheet.columns.findIndex(each => each.role === 1); expect(sheet.rows.every(row => /^\d+$/.test(row[at]))).toBe(sheet.kind === 1); } });
  it('검증 오차는 한 번 내려갔다 올라가고 학습 오차는 줄기만 한다', () => both(firstCurve, randomCurve, curve => { expect(goodCurve(curve)).toBe(true); sound(curveSteps(curve)); expect(curve.check.filter(error => error <= curve.check[bestOf(curve)])).toHaveLength(1); expect(answers(curveSteps(curve)).slice(0, 3)).toEqual(['과소적합', '과적합', `복잡도 ${bestOf(curve) + 1}`]); for (let i = 1; i < 6; i++) expect(curve.train[i]).toBeLessThan(curve.train[i - 1]); }));
  it('문제의 답', () => {
    expect(number('AI-0806')).toBe(240 - 240 / 6); const { table } = find('AI-0808', 'choice'); expect(chosen('AI-0808')).toEqual([[...table!.rows].sort((a, b) => Number(a[2]) - Number(b[2]))[0][0]]);
    expect(number('AI-0809')).toBe(mean(find('AI-0809', 'number').table!.rows.map(([goal, said]) => (Number(goal) - Number(said)) ** 2)));
  });
});

describe('분류와 군집, 평가', () => {
  it('가까운 차례와 다수결', () => both(firstNeighbors, randomNeighbors, all => {
    expect(goodNeighbors(all)).toBe(true); const order = nearest(all), long = order.map(i => Math.hypot(all.spots[i].at[0] - all.ask[0], all.spots[i].at[1] - all.ask[1])); for (let i = 1; i < long.length; i++) expect(long[i]).toBeGreaterThan(long[i - 1]); for (const k of [1, 3, 5, 7]) { const ones = order.slice(0, k).reduce((sum: number, i) => sum + all.spots[i].team, 0); expect(vote(all, k)).toBe(ones > k - ones ? 1 : 0); } expect(vote(all, 1)).not.toBe(vote(all, 3)); const asks = neighborSteps(all); sound(asks.map(ask => ask.step)); expect(asks.map(ask => ask.found)).toEqual([0, 1, 1, 2, 3]);
  }));
  it('k-평균은 제곱 거리의 합을 줄이다가 멈춘다', () => both(firstMeans, randomMeans, means => {
    expect(goodMeans(means)).toBe(true); const rounds = kMeans(means), cost = rounds.map(({ centers, side }) => means.spots.reduce((sum, spot, i) => sum + far(spot, centers[side[i]]), 0)); for (let i = 1; i < cost.length; i++) expect(cost[i]).toBeLessThanOrEqual(cost[i - 1]); const { centers, side } = rounds.at(-1)!;
    for (const each of [0, 1]) { const mine = means.spots.filter((_, i) => side[i] === each); expect(centers[each]).toEqual([mean(mine.map(spot => spot[0])), mean(mine.map(spot => spot[1]))]); } means.spots.forEach((spot, i) => expect(far(spot, centers[side[i]])).toBeLessThan(far(spot, centers[1 - side[i]])));
    const asks = meanSteps(means); sound(asks.map(ask => ask.step)); expect(asks.map(ask => ask.round)).toEqual([...asks.map(ask => ask.round)].sort((a, b) => a - b)); for (const { ask, shown } of asks) if (ask !== undefined) expect(shown).not.toContain(ask); expect(answers(asks.map(ask => ask.step)).at(-1)).toBe('끝낸다');
  }));
  it('혼동 행렬과 세 점수', () => both(firstChecks, randomChecks, checks => {
    expect(goodChecks(checks)).toBe(true); const { tp, fn, fp, tn } = matrix(checks), right = checks.real.filter((each, i) => each === checks.said[i]).length; expect(tp + fn + fp + tn).toBe(10); expect(tp + tn).toBe(right); expect(tp + fn).toBe(checks.real.filter(Boolean).length); expect(tp + fp).toBe(checks.said.filter(Boolean).length);
    const steps = checkSteps(checks); sound(steps, 7); expect(answers(steps).slice(0, 4)).toEqual(cells.map(([id]) => `${matrix(checks)[id]}장`)); expect(rates(checks).map(([, top, bottom]) => top / bottom)).toEqual([right / 10, tp / (tp + fp), tp / (tp + fn)]);
  }));
  it('문제와 설명의 답', () => {
    expect(percent(2, 3)).toBe('66.7%'); const { table } = find('AI-0904', 'fill'), order = [...table!.rows].sort((a, b) => Number(a[1]) - Number(b[1])).map(row => row[2]); expect([1, 3, 5].map(k => { const list = order.slice(0, k), pine = list.filter(each => each === '솔').length; return pine * 2 > k ? '솔' : '잣'; })).toEqual(blanks('AI-0904'));
    expect(blanks('AI-0905').map(Number)).toEqual([20, 25 - 20, 30 - 20, 100 - 30 - (25 - 20)]); expect(number('AI-0906')).toBe(34 / 40 * 100); expect(34 / 50).toBe(0.68); const [p, r] = [6 / 8, 6 / 12]; expect(2 * p * r / (p + r)).toBeCloseTo(number('AI-0909'), 12);
    const line = (list: number[], a: number, b: number) => kMeans({ spots: list.map(x => [x, 0] as const), start: [[a, 0], [b, 0]] }).map(({ centers }) => centers.map(([x]) => x)); const run = line([2, 3, 4, 10, 12, 14], 2, 3); expect(run).toEqual([[2, 3], [2, 8.6], [3, 12]]); expect(run.at(-1)![0] + run.at(-1)![1]).toBe(number('AI-0908')); expect(line([1, 2, 9, 10, 11], 1, 2)).toEqual([[1, 2], [1, 8], [1.5, 10]]);
    const near: Spot = [0, 0]; expect(far(near, [3, 4])).toBe(25); expect((1000 - 20) / 1000).toBe(0.98);
  });
});

describe('선형 모델과 퍼셉트론', () => {
  const read = (text: string): Neuron => { const [a, b, c] = text.slice(1, -1).split(', ').map(Number); return { w: [a, b], b: c }; };
  it('가중치 합과 두 활성화 함수', () => { expect([-2, 0, 3].map(stair)).toEqual([0, 0, 1]); expect([-2, 0, 3].map(relu)).toEqual([0, 0, 3]); both(firstSums, randomSums, sums => { expect(goodSums(sums)).toBe(true); const steps = sumSteps(sums); sound(steps, 7); expect(answers(steps).filter((_, i) => steps[i].ask.includes('더한 z는'))).toEqual(sums.inputs.map(([a, b]) => String(a * sums.neuron.w[0] + b * sums.neuron.w[1] + sums.neuron.b))); }); });
  it('틀릴 때만 고치고 끝나면 네 입력을 모두 맞힌다', () => both(firstLesson, randomLesson, lesson => { expect(goodLesson(lesson)).toBe(true); sound(lessonSteps(lesson).map(ask => ask.step), 6); const log = train(lesson); let now = lesson.start; for (const { x, goal, before, out, after } of log) { expect(before).toEqual(now); expect(out).toBe(stair(total(before, x))); expect(after).toEqual({ w: before.w.map((w, k) => w + (goal - out) * x[k]), b: before.b + goal - out }); now = after; } expect(done(now, lesson.gate)).toBe(true); }));
  it('XOR는 하나로 안 되고 셋으로 된다', () => {
    // 가중치와 바이어스를 -6부터 6까지 모두 넣어 본다.
    const able = (gate: Gate) => { for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) for (let c = -6; c <= 6; c++) if (done({ w: [a, b], b: c }, gate)) return true; return false; }; expect((['AND', 'OR', 'NAND', 'XOR'] as const).map(able)).toEqual([true, true, true, false]); expect(done(train({ gate: 'XOR', start: { w: [0, 0], b: 0 } }, 400).at(-1)!.after, 'XOR')).toBe(false);
    for (const net of nets) { expect(corners.map(x => flow(net, x).y)).toEqual([...gates.XOR]); sound(netSteps(net), 12); for (const [i, name] of net.names.slice(0, 2).entries()) if (name in gates) expect(done(net.hidden[i], name as Gate), name).toBe(true); if (net.names[2] in gates) { const used = corners.map(x => flow(net, x)); for (const { h, y } of used) expect(y).toBe(gates[net.names[2] as Gate][h[0] * 2 + h[1]]); } }
  });
  it('문제와 설명의 답', () => {
    expect(number('AI-1001')).toBe(total({ w: [2, -3], b: 1 }, [4, 2])); expect(blanks('AI-1004').map(Number)).toEqual([stair(5), relu(5), relu(-4), stair(0)]);
    const { code } = find('AI-1005', 'number'), list = (name: string) => new RegExp(`${name}\\[\\] = \\{(.+?)\\}`).exec(code!)![1].split(', ').map(Number), bias = Number(/score\(w, x, 3, (-?\d+)\)/.exec(code!)![1]); expect(total({ w: list('w'), b: bias }, list('x'))).toBe(number('AI-1005'));
    expect(find('AI-1006', 'choice').options.filter(text => done(read(text), 'OR'))).toEqual(chosen('AI-1006')); expect(done(read('(1, 1, -1)'), 'AND') && done(read('(-1, -1, 2)'), 'NAND')).toBe(true); const [h1, h2, y]: Neuron[] = [{ w: [1, 1], b: 0 }, { w: [1, 1], b: -1 }, { w: [1, -2], b: 0 }], net = { hidden: [h1, h2] as const, out: y, names: ['', '', ''] as const }; expect(corners.map(x => flow(net, x).y)).toEqual([...gates.XOR]); expect([corners[1], corners[3]].flatMap(x => { const { h, y: end } = flow(net, x); return [h[1], end]; })).toEqual(blanks('AI-1008').map(Number));
    const out = stair(total({ w: [1, -1], b: 0 }, [0, 1])); expect(chosen('AI-1009')).toEqual([`(${1 + (1 - out) * 0}, ${-1 + (1 - out) * 1}, ${1 - out})`]);
    for (const [x1, x2, or, nand, end] of contents[2].parts[4].table!.rows.map(row => row.map(Number))) expect([or, nand, end]).toEqual([gates.OR, gates.NAND, gates.XOR].map(gate => gate[x1 * 2 + x2])); expect(contents[2].parts[2].code).toContain('w1 = 1, w2 = 1, b = -1'); expect(1 / (1 + Math.exp(-3))).toBeCloseTo(0.95, 2); expect(1 / (1 + Math.exp(2))).toBeCloseTo(0.12, 2);
  });
  it('서술형은 4점이다', () => { for (const question of questions) if (question.form === 'essay') expect(fullMarks(question)).toBe(4); });
});
