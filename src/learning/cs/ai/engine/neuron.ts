import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 퍼셉트론 하나. 가중치는 입력의 차례이다. */
export interface Neuron { w: readonly number[]; b: number }
export const total = ({ w, b }: Neuron, x: readonly number[]) => w.reduce((sum, weight, i) => sum + weight * x[i], b);
/** 0보다 크면 1, 아니면 0 */
export const stair = (z: number) => z > 0 ? 1 : 0;
export const relu = (z: number) => Math.max(0, z);
/** 음수에는 괄호를 붙여 식을 적는다. */
export const num = (value: number) => value < 0 ? `(${value})` : String(value);
export const sumText = ({ w, b }: Neuron, x: readonly number[]) => `${w.map((weight, i) => `${num(weight)}×${num(x[i])}`).join(' + ')} + ${num(b)}`;
/** 음수도 넣을 수 있는 보기. 작은 것부터 놓는다. */
const among = (right: number, others: readonly number[]) => { const list = [...new Set([right, ...others])].slice(0, 4).sort((a, b) => a - b); return listed(String(right), list.map(String)); };

export interface Sums { neuron: Neuron; inputs: readonly (readonly number[])[] }
export const firstSums: Sums = { neuron: { w: [2, -1], b: 1 }, inputs: [[1, 2], [3, 1], [0, 4]] };
export const goodSums = ({ neuron, inputs }: Sums) => { const list = inputs.map(x => total(neuron, x)); return new Set(list).size === 3 && list.some(z => z > 1) && list.some(z => z < 0) && list.every(z => Math.abs(z) < 13) && neuron.w.every(Boolean) && neuron.b !== 0 && neuron.w[0] !== neuron.w[1]; };
export function randomSums(random: Random): Sums { for (;;) { const sums: Sums = { neuron: { w: [between(random, -3, 3), between(random, -3, 3)], b: between(random, -4, 4) }, inputs: Array.from({ length: 3 }, () => [between(random, 0, 4), between(random, 0, 4)]) }; if (goodSums(sums)) return sums; } }
export const sumSteps = ({ neuron, inputs }: Sums): WalkStep[] => inputs.flatMap((x, i): WalkStep[] => {
  const z = total(neuron, x), plain = z - neuron.b;
  return [{ now: `입력 (${x.join(', ')})`, ask: '가중치를 곱해 더하고 바이어스까지 더한 z는?', ...among(z, [plain, z + 1, z - 2, x[0] + x[1] + neuron.b]), told: `z = ${sumText(neuron, x)} = ${z}입니다.`, why: () => `입력마다 가중치를 곱하세요. ${sumText(neuron, x)}입니다.` },
    { now: `z = ${z}`, ask: '활성화 함수가 계단 함수이면 출력은?', ...among(stair(z), [1 - stair(z), z === 0 || z === 1 ? 2 : z]), told: `${josa(String(z), '은', '는')} 0보다 ${z > 0 ? '크므로 1' : '크지 않으므로 0'}입니다.`, why: () => '계단 함수는 0보다 크면 1, 아니면 0입니다. 다른 값은 나오지 않습니다.' },
    ...(i < 2 || z < 0 ? [{ now: `z = ${z}`, ask: '활성화 함수가 ReLU이면 출력은?', ...among(relu(z), [z, 1, -z, 0]), told: z > 0 ? `0보다 크므로 ${josa(String(z), '을', '를')} 그대로 내보냅니다.` : '0보다 크지 않으므로 0입니다.', why: () => 'ReLU는 0보다 크면 그대로, 아니면 0을 내보냅니다.' } as WalkStep] : [])];
});

export const corners = [[0, 0], [0, 1], [1, 0], [1, 1]] as const;
export const gates = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], XOR: [0, 1, 1, 0] } as const;
export type Gate = keyof typeof gates;
/** 틀리면 (목표 - 출력) × 입력만큼 가중치를 고친다. 학습률은 1이다. */
export interface Lesson { gate: Exclude<Gate, 'XOR'>; start: Neuron }
export interface Look { x: readonly number[]; goal: number; before: Neuron; out: number; after: Neuron; round: number }
export function train({ gate, start }: { gate: Gate; start: Neuron }, most = 40): Look[] {
  const log: Look[] = []; let now = start, clean = 0;
  while (clean < 4 && log.length < most) { const i = log.length % 4, x = corners[i], goal = gates[gate][i], out = stair(total(now, x)), miss = goal - out, after = miss ? { w: now.w.map((weight, k) => weight + miss * x[k]), b: now.b + miss } : now; log.push({ x, goal, before: now, out, after, round: Math.floor(log.length / 4) + 1 }); clean = miss ? 0 : clean + 1; now = after; }
  return log;
}
export const done = (neuron: Neuron, gate: Gate) => corners.every((x, i) => stair(total(neuron, x)) === gates[gate][i]);
export const neuronText = ({ w, b }: Neuron) => `(${[...w, b].join(', ')})`;
/** 실습에 보일 것. 마지막에 틀리지 않고 한 바퀴를 도는 부분은 한 번에 보여 준다. */
export const lessonLooks = (lesson: Lesson) => { const log = train(lesson); return log.slice(0, log.length - 4); };
export function lessonSteps(lesson: Lesson): { look: number; fixing: boolean; step: WalkStep }[] {
  return lessonLooks(lesson).flatMap(({ x, goal, before, out, after }, look) => {
    const z = total(before, x), head = `입력 (${x.join(', ')}), 목표 ${goal}`, asks = [{ look, fixing: false, step: { now: head, ask: '지금 가중치로 구한 출력은?', ...listed(String(out), ['0', '1']), told: `z는 ${z}이므로 출력은 ${out}입니다.${out === goal ? ' 목표와 같아 고치지 않습니다.' : ' 목표와 달라 고쳐야 합니다.'}`, why: () => `z = ${sumText(before, x)}입니다. 0보다 큰지 보세요.` } as WalkStep }];
    if (out !== goal) { const miss = goal - out, right = neuronText(after), wrong = [neuronText({ w: before.w.map((weight, k) => weight - miss * x[k]), b: before.b - miss }), neuronText({ w: before.w.map(weight => weight + miss), b: before.b + miss }), neuronText({ w: before.w, b: before.b }), neuronText({ w: after.w, b: before.b })], all = [...new Set([right, ...wrong])].slice(0, 4).sort();
      asks.push({ look, fixing: true, step: { now: `목표 ${goal}, 출력 ${out}`, ask: `(w1, w2, b)를 ${miss > 0 ? '키워야' : '줄여야'} 합니다. 고친 값은?`, ...listed(right, all), told: `입력이 1인 가중치와 바이어스만 ${miss > 0 ? '1씩 늘립니다' : '1씩 줄입니다'}.`, why: () => `차이 ${josa(String(miss), '을', '를')} 입력에 곱해 더합니다. 입력이 0이면 그 가중치는 그대로입니다.` } }); }
    return asks;
  });
}
export const firstLesson: Lesson = { gate: 'AND', start: { w: [0, 2], b: 0 } };
export const goodLesson = (lesson: Lesson) => { const count = lessonSteps(lesson).length, log = train(lesson); return done(log.at(-1)!.after, lesson.gate) && count > 5 && count < 13; };
export function randomLesson(random: Random): Lesson { for (;;) { const lesson: Lesson = { gate: (['AND', 'OR', 'NAND'] as const)[between(random, 0, 2)], start: { w: [between(random, -2, 2), between(random, -2, 2)], b: between(random, -2, 2) } }; if (goodLesson(lesson)) return lesson; } }

/** 숨은 퍼셉트론 둘과 출력 하나로 만든 XOR */
export interface Net { hidden: readonly [Neuron, Neuron]; out: Neuron; names: readonly [string, string, string] }
export const nets: readonly Net[] = [
  { hidden: [{ w: [2, 2], b: -1 }, { w: [-1, -1], b: 2 }], out: { w: [1, 1], b: -1 }, names: ['OR', 'NAND', 'AND'] },
  { hidden: [{ w: [1, 1], b: 0 }, { w: [1, 1], b: -1 }], out: { w: [1, -2], b: 0 }, names: ['OR', 'AND', '앞만 1일 때 1'] },
  { hidden: [{ w: [2, -2], b: -1 }, { w: [-2, 2], b: -1 }], out: { w: [3, 3], b: -2 }, names: ['x1만 1일 때 1', 'x2만 1일 때 1', 'OR'] },
  { hidden: [{ w: [-2, -2], b: 3 }, { w: [2, 2], b: -1 }], out: { w: [2, 2], b: -3 }, names: ['NAND', 'OR', 'AND'] },
];
export const flow = ({ hidden, out }: Net, x: readonly number[]) => { const h = hidden.map(each => stair(total(each, x))), z = total(out, h); return { sums: hidden.map(each => total(each, x)), h, z, y: stair(z) }; };
export const netSteps = (net: Net): WalkStep[] => corners.flatMap(x => { const { sums, h, z, y } = flow(net, x), head = `입력 (${x.join(', ')})`; const one = (name: string, value: number, neuron: Neuron, input: readonly number[], sum: number): WalkStep => ({ now: head, ask: `${name}의 출력은?`, ...listed(String(value), ['0', '1']), told: `z = ${sumText(neuron, input)} = ${sum}이므로 ${value}입니다.`, why: () => `z = ${sumText(neuron, input)}입니다. 0보다 크면 1입니다.` }); return [one('h1', h[0], net.hidden[0], x, sums[0]), one('h2', h[1], net.hidden[1], x, sums[1]), one('y', y, net.out, h, z)]; });
