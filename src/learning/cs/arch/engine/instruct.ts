import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { numbered, type WalkStep } from '../../walk';

/** 스택으로 계산하는 0-주소 명령어 */
export type Zero = number | 'ADD' | 'SUB' | 'MUL';
export const calc = (op: Exclude<Zero, number>, under: number, top: number) => op === 'ADD' ? under + top : op === 'SUB' ? under - top : under * top;
export const stacks = (code: readonly Zero[]) => code.reduce<number[][]>((all, op) => { const stack = [...all.at(-1)!]; if (typeof op === 'number') stack.push(op); else { const top = stack.pop()!, under = stack.pop()!; stack.push(calc(op, under, top)); } return [...all, stack]; }, [[]]);
export const zeroText = (op: Zero) => typeof op === 'number' ? `PUSH ${op}` : op;
const sign = { ADD: '+', SUB: '−', MUL: '×' };
/** 명령어를 사람이 읽는 식으로 되돌린다. */
export function infix(code: readonly Zero[]): string { const stack: [string, boolean][] = []; for (const op of code) { if (typeof op === 'number') stack.push([String(op), false]); else { const wrap = ([text, joined]: [string, boolean]) => joined ? `(${text})` : text, top = stack.pop()!, under = stack.pop()!; stack.push([`${wrap(under)} ${sign[op]} ${wrap(top)}`, true]); } } return stack[0][0]; }
export const firstZero: readonly Zero[] = [4, 3, 'ADD', 6, 2, 'SUB', 'MUL'];
export function randomZero(random: Random): Zero[] {
  const op = () => (['ADD', 'SUB', 'MUL'] as const)[between(random, 0, 2)], n = () => between(random, 2, 9);
  for (;;) { const code: Zero[] = random() < 0.5 ? [n(), n(), op(), n(), n(), op(), op()] : [n(), n(), n(), op(), op(), n(), op()], all = stacks(code); if (code.includes('SUB') && all.every(stack => stack.every(value => value >= 0 && value < 200)) && new Set(code.filter(each => typeof each === 'number')).size === 4) return code; }
}
export function zeroSteps(code: readonly Zero[]): WalkStep[] {
  const all = stacks(code); return code.map((op, i) => { const before = all[i], right = all[i + 1].at(-1)!, now = `${i + 1}번째 · ${zeroText(op)}`; if (typeof op === 'number') return { now, ask: '실행한 뒤 스택의 맨 위는?', ...numbered(right, [before.at(-1) ?? right + 1, right + 2, right + 5]), told: `${josa(String(op), '을', '를')} 맨 위에 넣었습니다.`, why: () => 'PUSH는 적힌 값을 맨 위에 올립니다. 아래에 있던 것은 그대로입니다.' };
    const top = before.at(-1)!, under = before.at(-2)!; return { now, ask: '실행한 뒤 스택의 맨 위는?', ...numbered(right, [calc(op, top, under), calc('ADD', under, top), calc('MUL', under, top), Math.abs(under - top), top]), told: `맨 위의 ${josa(String(top), '과', '와')} 그 아래 ${josa(String(under), '을', '를')} 꺼내 ${under} ${sign[op]} ${top} = ${josa(String(right), '을', '를')} 넣었습니다.`, why: () => `맨 위 두 값은 ${top}, 그 아래 ${under}입니다.${op === 'SUB' ? ' 아래 있던 것에서 맨 위의 것을 뺍니다.' : ''} 둘을 꺼내고 결과 하나를 넣습니다.` }; });
}

/** 주소 지정 방식마다 유효 주소 */
export type Mode = '즉시' | '직접' | '간접' | '상대' | '베이스' | '인덱스' | '레지스터 간접';
export interface Scene { field: number; pc: number; base: number; index: number; register: number; memory: Record<number, number> }
export const modes: readonly Mode[] = ['즉시', '직접', '간접', '상대', '베이스', '인덱스', '레지스터 간접'];
export const rules: Record<Mode, string> = { 즉시: '적힌 값이 곧 값', 직접: '적힌 주소', 간접: '적힌 주소에 든 주소', 상대: 'PC + 적힌 값', 베이스: 'BR + 적힌 값', 인덱스: 'XR + 적힌 값', '레지스터 간접': 'R1에 든 주소' };
export const effective = (scene: Scene, mode: Mode): number | undefined => { const { field, pc, base, index, register, memory } = scene; return mode === '즉시' ? undefined : mode === '직접' ? field : mode === '간접' ? memory[field] : mode === '상대' ? pc + field : mode === '베이스' ? base + field : mode === '인덱스' ? index + field : register; };
export const operand = (scene: Scene, mode: Mode) => { const at = effective(scene, mode); return at === undefined ? scene.field : scene.memory[at]; };
const scene = (field: number, pc: number, base: number, index: number, register: number, pointer: number, values: readonly number[]): Scene => ({ field, pc, base, index, register, memory: Object.fromEntries([[field, pointer], ...[field + index, field + pc, register, field + base, pointer].map((at, i) => [at, values[i]])]) });
export const firstScene = scene(40, 200, 500, 8, 300, 620, [11, 25, 37, 52, 74]);
export function randomScene(random: Random): Scene { const values = shuffled(Array.from({ length: 80 }, (_, i) => i + 11), random).slice(0, 5); return scene(between(random, 2, 9) * 10, between(random, 10, 19) * 10 + 1, between(random, 4, 5) * 100, between(random, 1, 9), between(random, 30, 38) * 10, between(random, 60, 89) * 10, values); }
export function addressSteps(now: Scene): WalkStep[] {
  return modes.map(mode => { const at = effective(now, mode), all = [now.field, now.pc + now.field, now.base + now.field, now.memory[now.field]]; if (at === undefined) return { now: `${mode} 주소 지정`, ask: 'AC에 들어오는 값은?', ...numbered(now.field, [now.memory[now.field], now.pc, now.index]), told: `적힌 ${josa(String(now.field), '이', '가')} 곧 값입니다. 메모리를 보지 않습니다.`, why: () => '적힌 숫자를 주소로 보지 않습니다.' };
    return { now: `${mode} 주소 지정`, ask: '유효 주소는?', ...numbered(at, [...all, now.index + now.field, now.register]), told: `${rules[mode]}이므로 ${at}번지이고, 그곳의 ${josa(String(now.memory[at]), '이', '가')} AC에 들어옵니다.`, why: () => `${mode} 방식의 유효 주소는 "${rules[mode]}"입니다. 레지스터와 메모리에서 찾아보세요.` }; });
}

/** 서브루틴 두 개를 차례로 부른다. 스택은 주소가 작아지는 쪽으로 자란다. */
export interface Trip { main: number; first: number; inner: number; second: number; sp: number }
export interface Point { at: number; doing: string; pc: number; sp: number; stack: number[] }
export const firstTrip: Trip = { main: 104, first: 300, inner: 302, second: 400, sp: 900 };
export function randomTrip(random: Random): Trip { const first = between(random, 30, 39) * 10, second = between(random, 50, 59) * 10; return { main: between(random, 101, 119), first, inner: first + between(random, 2, 7), second, sp: between(random, 8, 9) * 100 }; }
export function points({ main, first, inner, second, sp }: Trip): Point[] { return [{ at: main, doing: '시작', pc: main, sp, stack: [] }, { at: main, doing: `CALL ${first}`, pc: first, sp: sp - 1, stack: [main + 1] }, { at: inner, doing: `CALL ${second}`, pc: second, sp: sp - 2, stack: [main + 1, inner + 1] }, { at: second, doing: 'RET', pc: inner + 1, sp: sp - 1, stack: [main + 1] }, { at: inner + 1, doing: 'RET', pc: main + 1, sp, stack: [] }]; }
export function tripSteps(trip: Trip): WalkStep[] {
  const all = points(trip); return all.slice(1).flatMap(({ at, doing, pc, sp, stack }, i): WalkStep[] => { const call = doing.startsWith('CALL'), now = `${i < 2 ? `${at}번지` : i === 2 ? '안쪽 서브루틴의 끝' : '바깥 서브루틴의 끝'} · ${doing}`, before = all[i], go: WalkStep = { now, ask: '실행한 뒤 PC는?', ...numbered(pc, [at, at + 1, trip.first, trip.main + 1, trip.second]), told: call ? `서브루틴의 첫 명령어인 ${pc}번지로 갑니다.` : `스택의 맨 위에서 ${josa(String(pc), '을', '를')} 꺼내 돌아갑니다. SP는 ${sp}입니다.`, why: () => call ? 'CALL에 적힌 주소가 서브루틴이 시작하는 곳입니다.' : `스택의 맨 위에 있는 값은 ${before.stack.at(-1)}입니다. 가장 나중에 부른 것부터 돌아갑니다.` };
    if (!call) return [go]; const back = stack.at(-1)!; return [{ now, ask: '스택에 넣는 주소는?', ...numbered(back, [at, pc, back + 1]), told: `돌아와서 실행할 ${back}번지를 넣습니다. SP는 ${before.sp}에서 ${josa(String(sp), '으로', '로')} 줄어듭니다.`, why: () => 'CALL 자신이 아니라 그다음 명령어의 주소여야 합니다. 같은 CALL로 돌아오면 끝없이 부르게 됩니다.' }, go]; });
}
