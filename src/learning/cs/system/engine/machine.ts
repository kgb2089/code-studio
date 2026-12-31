import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 이 과목에서 쓰는 작은 기계. 명령어와 int는 4바이트이고 스택은 낮은 주소 쪽으로 자란다. */
export interface Op { label?: string; name: string; args: readonly string[]; at: number }
export interface State { regs: Record<string, number>; memory: Record<string, number>; pc: number; flag: number }
const word = /^\s*(?:([A-Za-z]\w*):\s*)?([A-Z]+)\s+((?:[#[\]\w+-]+)(?:,\s*[#[\]\w+-]+)*)?/, bare = /^\s*(?:([A-Za-z]\w*):\s*)?(RET)\b/;
/** 명령이 아닌 글은 건너뛴다. 뒤에 적은 설명도 버린다. */
export function assemble(text: string, start = 100): Op[] {
  const ops: Op[] = []; let label: string | undefined;
  for (const line of text.split('\n')) { const found = bare.exec(line) ?? word.exec(line); if (found) { ops.push({ label: found[1] ?? label, name: found[2], args: found[3]?.split(/,\s*/) ?? [], at: start + ops.length * 4 }); label = undefined; } else label = /^\s*([A-Za-z]\w*):/.exec(line)?.[1] ?? label; }
  if (label) ops.push({ label, name: 'END', args: [], at: start + ops.length * 4 }); return ops;
}
export const branches: Record<string, (flag: number) => boolean> = { JMP: () => true, JEQ: flag => flag === 0, JNE: flag => flag !== 0, JLT: flag => flag < 0, JLE: flag => flag <= 0, JGT: flag => flag > 0, JGE: flag => flag >= 0 };
export const opposite: Record<string, string> = { JEQ: 'JNE', JNE: 'JEQ', JLT: 'JGE', JGE: 'JLT', JGT: 'JLE', JLE: 'JGT' };
export function begin(ops: readonly Op[], memory: Record<string, number> = {}, regs: Record<string, number> = {}, from = ops[0].at): State { return { regs: { R0: 0, R1: 0, R2: 0, R3: 0, SP: 1000, FP: 0, ...regs }, memory: { ...memory }, pc: from, flag: 0 }; }
export function step(ops: readonly Op[], old: State): State {
  const op = ops.find(each => each.at === old.pc)!, regs = { ...old.regs }, memory = { ...old.memory }, [a, b] = op.args; let pc = old.pc + 4, flag = old.flag;
  const where = (text: string) => { const found = /^\[(\w+)([+-]\d+)?\]$/.exec(text); return found ? String(regs[found[1]] + Number(found[2] ?? 0)) : text; }, get = (text: string) => text[0] === '#' ? Number(text.slice(1)) : regs[text] ?? memory[where(text)] ?? 0, push = (value: number) => { regs.SP -= 4; memory[regs.SP] = value; }, pop = () => { const value = memory[regs.SP]; regs.SP += 4; return value; }, target = (name: string) => ops.find(each => each.label === name)!.at;
  if (op.name === 'LOAD' || op.name === 'MOV') regs[a] = get(b); else if (op.name === 'STORE') memory[where(b)] = regs[a]; else if (op.name === 'ADD') regs[a] += get(b); else if (op.name === 'SUB') regs[a] -= get(b); else if (op.name === 'MUL') regs[a] *= get(b);
  else if (op.name === 'CMP') flag = get(a) - get(b); else if (op.name === 'PUSH') push(get(a)); else if (op.name === 'POP') regs[a] = pop(); else if (op.name === 'CALL') { push(pc); pc = target(a); } else if (op.name === 'RET') pc = pop(); else if (branches[op.name]) { if (branches[op.name](flag)) pc = target(a); } else throw new Error(`모르는 명령: ${op.name}`);
  return { regs, memory, pc, flag };
}
/** 끝나는 자리에 이를 때까지의 상태를 모두 돌려준다. */
export function run(ops: readonly Op[], first: State, stop = (state: State) => !ops.some(op => op.at === state.pc && op.name !== 'END')): State[] { const list = [first]; while (!stop(list.at(-1)!)) { if (list.length > 500) throw new Error('끝나지 않는 프로그램'); list.push(step(ops, list.at(-1)!)); } return list; }

/** C 한 도막과 그것을 옮긴 기계어 */
export interface Flow { c: string; code: string; names: Record<string, string>; regs: Record<string, number>; result: string }
type Values = readonly [number, number, number];
const flows: readonly ((values: Values) => Flow)[] = [
  ([a, b]) => ({ c: 'if (a > b) m = a; else m = b;', code: '      CMP   R1, R2\n      JLE   ELSE\n      MOV   R3, R1\n      JMP   END\nELSE: MOV   R3, R2\nEND:', names: { R1: 'a', R2: 'b', R3: 'm' }, regs: { R1: a, R2: b }, result: 'R3' }),
  ([, b, c]) => { const n = b % 3 + 1; return { c: `while (i < n) { s = s + i; i = i + 1; }`, code: 'LOOP: CMP   R1, R2\n      JGE   END\n      ADD   R3, R1\n      ADD   R1, #1\n      JMP   LOOP\nEND:', names: { R1: 'i', R2: 'n', R3: 's' }, regs: { R1: 1, R2: n, R3: c }, result: 'R3' }; },
  ([a, b, c]) => ({ c: 'if (x > 5 && y > 5) z = 0;', code: '      CMP   R1, #5\n      JLE   END\n      CMP   R2, #5\n      JLE   END\n      MOV   R3, #0\nEND:', names: { R1: 'x', R2: 'y', R3: 'z' }, regs: { R1: a, R2: b, R3: c }, result: 'R3' }),
  ([a, , c]) => ({ c: 'do { t = t * 2; k = k - 1; } while (k > 0);', code: 'LOOP: MUL   R2, #2\n      SUB   R1, #1\n      CMP   R1, #0\n      JGT   LOOP\nEND:', names: { R1: 'k', R2: 't' }, regs: { R1: a % 3 + 1, R2: c }, result: 'R2' }),
];
export const firstFlow = flows[0]([4, 9, 2]);
export const flowCount = flows.length;
export const makeFlow = (kind: number, values: Values) => flows[kind](values);
export const randomFlow = (random: Random): Flow => makeFlow(between(random, 0, flows.length - 1), [between(random, 1, 9), between(random, 1, 9), between(random, 1, 9)]);
/** 물을 만한 곳, 곧 조건 분기를 만난 상태와 마지막 상태 */
export function flowPath(flow: Flow) { const ops = assemble(flow.code), states = run(ops, begin(ops, {}, flow.regs)), asks = states.filter(state => { const name = ops.find(op => op.at === state.pc)!.name; return branches[name] && name !== 'JMP'; }); return { ops, states, asks: asks.slice(0, 5), last: states.at(-1)! }; }
export function flowSteps(flow: Flow): WalkStep[] {
  const { ops, states, asks, last } = flowPath(flow), ways = ['건너뛴다', '다음 줄로 간다'], conditional = ops.filter(op => branches[op.name] && op.name !== 'JMP')[0], right = last.regs[flow.result];
  const symbol: Record<string, string> = { JEQ: '=', JNE: '≠', JLT: '<', JLE: '≤', JGT: '>', JGE: '≥' };
  return [
    ...asks.map((state, i): WalkStep => { const op = ops.find(each => each.at === state.pc)!, compare = ops.find(each => each.at === state.pc - 4)!, value = (text: string) => text[0] === '#' ? text.slice(1) : String(state.regs[text]), yes = branches[op.name](state.flag), text = `${value(compare.args[0])} ${symbol[op.name]} ${value(compare.args[1])}`; return { now: `${i + 1}번째 분기 · ${op.name} ${op.args[0]}`, ask: `${op.args[0]}로 건너뛸까요?`, ...listed(ways[yes ? 0 : 1], ways), told: `${josa(text, '은', '는')} ${yes ? '참이라 건너뜁니다' : '거짓이라 다음 줄로 갑니다'}.`, why: () => `바로 앞의 CMP가 견준 두 값을 보세요. ${op.name}는 앞의 것이 ${{ '=': '같을', '≠': '다를', '<': '작을', '≤': '작거나 같을', '>': '클', '≥': '크거나 같을' }[symbol[op.name]]} 때 갑니다.` }; }),
    { now: '끝난 뒤', ask: `${flow.names[flow.result]}의 값은?`, ...numbered(right, [flow.regs[flow.result] ?? right + 1, ...Object.values(flow.regs), right + 1, right + 2]), told: `${flow.result}에 든 ${right}입니다. 실행한 명령은 모두 ${states.length - 1}개입니다.`, why: () => `실행한 줄만 따라가며 ${josa(flow.result, '이', '가')} 어떻게 바뀌었는지 보세요.` },
    { now: 'C와 견주기', ask: `C의 ${flow.c.startsWith('do') ? '반복 조건은 k > 0입니다' : `조건은 ${/\((.+?)(?: &&.*)?\)/.exec(flow.c)![1]}입니다`}. 기계어는 ${conditional.name}를 썼습니다. 언제 뛰는 것일까요?`, ...listed(flow.c.startsWith('do') ? '조건이 참일 때' : '조건이 거짓일 때', ['조건이 참일 때', '조건이 거짓일 때']), told: flow.c.startsWith('do') ? '위로 돌아가야 다시 하므로 참일 때 뜁니다.' : '할 일이 바로 아래에 있으므로 거짓일 때 건너뜁니다.', why: () => '뛰어간 곳이 할 일이 있는 곳인지, 할 일을 지나친 곳인지 보세요.' },
  ];
}

/** 분기 거리. 다음 명령의 주소에서 잰다. */
export interface Jump { start: number; body: number; back: boolean }
export const firstJump: Jump = { start: 300, body: 3, back: true }, randomJump = (random: Random): Jump => ({ start: between(random, 5, 80) * 20, body: between(random, 2, 5), back: random() < .6 });
const bodies = ['ADD   R3, R1', 'ADD   R1, #1', 'MUL   R3, #2', 'SUB   R2, #1', 'STORE R3, s'];
export function jumpCode({ start, body, back }: Jump) { return assemble(`TOP:  CMP   R1, R2\n      JGE   END\n${bodies.slice(0, body).map(line => `      ${line}`).join('\n')}\n${back ? '      JMP   TOP\n' : ''}END:`, start); }
export function jumpSteps(it: Jump): WalkStep[] {
  const ops = jumpCode(it), branch = ops[1], end = ops.at(-1)!, back = ops.find(op => op.name === 'JMP'), signed = (value: number) => value > 0 ? `+${value}` : `−${-value}`, pick = (right: number, others: readonly number[]) => listed(signed(right), [...new Set([right, ...others])].sort((a, b) => a - b).map(signed));
  const far = end.at - branch.at - 4, steps: WalkStep[] = [
    { now: `${branch.at}번지 · JGE END`, ask: '이 명령을 실행할 때 PC가 가리키는 주소는?', ...numbered(branch.at + 4, [branch.at, it.start, end.at]), told: `가져온 뒤에 PC가 늘어 다음 명령인 ${josa(String(branch.at + 4), '을', '를')} 가리킵니다.`, why: () => '명령을 가져오면 PC는 바로 다음 명령의 주소가 됩니다.' },
    { now: `${branch.at}번지 · JGE END`, ask: '명령에 적힐 거리는?', ...pick(far, [far + 4, far - 4, -far]), told: `${end.at} − ${branch.at + 4} = ${signed(far)}입니다.`, why: () => 'END의 주소에서 다음 명령의 주소를 빼세요.' }];
  if (back) { const far = it.start - back.at - 4; steps.push({ now: `${back.at}번지 · JMP TOP`, ask: '뒤로 돌아가는 거리는?', ...pick(far, [far + 4, far - 4, -far]), told: `${it.start} − ${back.at + 4} = ${signed(far)}입니다. 뒤로 가므로 음수입니다.`, why: () => 'TOP의 주소에서 다음 명령의 주소를 빼세요. 뒤로 가면 음수입니다.' }); }
  return [...steps, { now: '옮긴 뒤', ask: `프로그램을 통째로 ${it.start + 1000}번지로 옮기면 거리는?`, ...listed('그대로이다', ['그대로이다', '1000 커진다', '1000 작아진다']), told: '갈 곳과 지금 자리가 함께 움직이므로 거리는 그대로입니다.', why: () => '두 주소에 모두 1000을 더한 뒤 빼 보세요.' }];
}

/** 함수를 부를 때 쌓이는 스택 */
export interface Call { name: string; args: readonly number[]; locals: number; sp: number; fp: number; at: number }
export const firstCall: Call = { name: 'add', args: [3, 5], locals: 1, sp: 1000, fp: 1040, at: 200 };
export function randomCall(random: Random): Call { const sp = between(random, 20, 60) * 40, size = between(random, 1, 3); return { name: ['add', 'max', 'mix', 'area'][between(random, 0, 3)], args: shuffled([2, 3, 4, 5, 6, 7, 8, 9], random).slice(0, size), locals: between(random, 1, 3), sp, fp: sp + between(random, 2, 6) * 4, at: between(random, 10, 90) * 4 }; }
export interface Slot { at: number; text: string; note: string; kind: 'arg' | 'back' | 'frame' | 'local' }
export function slotsOf({ args, locals, sp, fp, at }: Call): Slot[] {
  const list: Omit<Slot, 'at'>[] = [...args.map((value, i) => ({ text: String(value), note: `${i + 1}번째 인수`, kind: 'arg' as const })).reverse(), { text: String(at + 4), note: '복귀 주소', kind: 'back' }, { text: String(fp), note: '부른 쪽의 FP', kind: 'frame' }, ...Array.from({ length: locals }, (_, i) => ({ text: '?', note: `지역 변수 ${i + 1}`, kind: 'local' as const }))];
  return list.map((slot, i) => ({ ...slot, at: sp - (i + 1) * 4 }));
}
export function callWalk(it: Call): WalkStep[] {
  const { args, locals, sp, fp, at, name } = it, count = args.length, afterArgs = sp - count * 4, base = afterArgs - 8, low = base - locals * 4;
  return [
    { now: '인수 넣기', ask: count > 1 ? '가장 먼저 PUSH하는 인수는?' : '인수를 PUSH하면 SP는?', ...count > 1 ? numbered(args.at(-1)!, args) : numbered(sp - 4, [sp + 4, sp, sp - 8]), told: count > 1 ? `오른쪽부터 넣으므로 ${args.at(-1)}입니다. 모두 넣으면 SP는 ${afterArgs}입니다.` : `스택은 낮은 주소 쪽으로 자라 ${sp - 4}입니다.`, why: () => count > 1 ? '첫째 인수가 가장 가까이 놓이려면 나중에 넣어야 합니다.' : 'PUSH는 SP를 4 줄이고 넣습니다.' },
    { now: `${at}번지 · CALL ${name}`, ask: 'CALL이 스택에 넣는 값은?', ...numbered(at + 4, [at, fp, sp]), told: `돌아와 실행할 다음 명령의 주소 ${at + 4}입니다.`, why: () => 'CALL 자신이 아니라 그다음 명령의 주소입니다. 명령어는 4바이트입니다.' },
    { now: `${name}의 첫 명령 · PUSH FP`, ask: '이때 넣는 값은?', ...numbered(fp, [sp, afterArgs - 4, at + 4]), told: `부른 쪽의 FP인 ${josa(String(fp), '을', '를')} 적어 둡니다. 끝날 때 되돌리려는 것입니다.`, why: () => '아직 바꾸지 않은 FP의 값, 곧 부른 쪽의 기준을 넣습니다.' },
    { now: 'MOV FP, SP', ask: '새 FP의 값은?', ...numbered(base, [fp, base + 4, low]), told: `부른 쪽의 FP를 적은 자리 ${base}입니다. 여기부터 거리를 잽니다.`, why: () => `넣은 것은 인수 ${count}개, 복귀 주소, 부른 쪽의 FP입니다. 하나에 4씩 내려오세요.` },
    { now: `지역 변수 ${locals}개`, ask: '자리를 잡은 뒤 SP는?', ...numbered(low, [base, low - 4, base + locals * 4]), told: `${base} − ${locals * 4} = ${low}입니다.`, why: () => '지역 변수 하나에 4바이트씩 SP를 내립니다.' },
    { now: `${name} 안에서`, ask: `${count}번째 인수는 어디에 있을까요?`, ...listed(`[FP+${4 + count * 4}]`, [...new Set([`[FP-4]`, '[FP+4]', '[FP+8]', `[FP+${4 + count * 4}]`, `[FP+${8 + count * 4}]`])].slice(0, 5)), told: `[FP+4]가 복귀 주소이고 그 위로 첫째 인수부터 4씩 놓입니다.`, why: () => 'FP 바로 위는 복귀 주소입니다. 첫째 인수가 [FP+8]입니다.' },
    { now: '돌아온 뒤', ask: `RET까지 마쳤습니다. 부른 쪽이 인수를 치우려면 SP에 얼마를 더할까요?`, ...numbered(count * 4, [count * 4 + 4, count * 4 + 8, 0]), told: `인수 ${count}개, 곧 ${count * 4}바이트입니다. SP는 처음의 ${josa(String(sp), '으로', '로')} 돌아옵니다.`, why: () => '복귀 주소는 RET이, 저장한 FP는 POP이 이미 치웠습니다.' },
  ];
}
