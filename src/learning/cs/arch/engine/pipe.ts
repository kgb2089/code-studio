import { josa } from '../../josa';
import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export interface Instruction { text: string; /** 쓰는 레지스터 */ to?: string; from: string[]; load?: boolean }
export const stages = ['IF', 'ID', 'EX', 'MEM', 'WB'] as const;
export interface Line { /** 단계마다 들어간 클록. 1부터 센다. */ at: number[]; stall: number; /** 기다린 레지스터 */ by?: string }
/**
 * 앞지르지 않는 5단계 파이프라인. 전달이 없으면 WB에서 쓴 값을 같은 클록의 ID에서 읽는다.
 * 전달이 있으면 계산한 값은 바로 다음 EX에서, 메모리에서 읽은 값은 MEM 뒤의 EX에서 쓴다.
 */
export function pipeline(code: readonly Instruction[], forward: boolean): { lines: Line[]; total: number } {
  const lines: Line[] = [], ready = new Map<string, number>();
  code.forEach((item, i) => {
    const before = lines[i - 1], first = before ? before.at[1] : 1, free = Math.max(first + 1, before ? before.at[2] : 0);
    // ready는 그 레지스터를 읽을 수 있는 첫 ID 클록이다.
    let start = free, by: string | undefined;
    for (const name of item.from) if ((ready.get(name) ?? 0) > start) { start = ready.get(name)!; by = name; }
    const at = [first, start, start + 1, start + 2, start + 3]; lines.push({ at, stall: start - free, ...(by ? { by } : {}) });
    if (item.to) ready.set(item.to, forward ? item.load ? start + 2 : start + 1 : start + 3);
  });
  return { lines, total: lines.at(-1)!.at[4] };
}
const add = (to: string, a: string, b: string): Instruction => ({ text: `ADD ${to}, ${a}, ${b}`, to, from: [a, b] }), sub = (to: string, a: string, b: string): Instruction => ({ text: `SUB ${to}, ${a}, ${b}`, to, from: [a, b] });
const load = (to: string, base: string): Instruction => ({ text: `LW ${to}, 0(${base})`, to, from: [base], load: true }), store = (from: string, base: string): Instruction => ({ text: `SW ${from}, 0(${base})`, from: [from, base] });
export const firstCode: readonly Instruction[] = [load('R1', 'R9'), add('R2', 'R1', 'R3'), sub('R4', 'R5', 'R6'), add('R7', 'R2', 'R4'), store('R7', 'R9')];
/** 문제에 쓰는 글을 명령어로 읽는다. */
export function readCode(text: string): Instruction[] {
  return text.trim().split('\n').map(line => { const [, op, rest] = /^(\w+)\s+(.+)$/.exec(line.trim())!, names = rest.match(/R\d+/g)!; return op === 'LW' ? load(names[0], names[1]) : op === 'SW' ? store(names[0], names[1]) : op === 'SUB' ? sub(names[0], names[1], names[2]) : add(names[0], names[1], names[2]); });
}
export function randomCode(random: Random): Instruction[] {
  const code: Instruction[] = [load('R1', 'R9')];
  for (let i = 2; i <= 5; i++) { const near = `R${i - 1}`, far = i > 2 ? `R${i - 2}` : 'R8', a = random() < 0.45 ? near : random() < 0.5 ? far : 'R8'; code.push(i === 4 && random() < 0.6 ? load(`R${i}`, a) : (random() < 0.5 ? add : sub)(`R${i}`, a, `R${between(random, 6, 9)}`)); }
  return code;
}
export function pipeSteps(code: readonly Instruction[], forward: boolean): WalkStep[] {
  const { lines } = pipeline(code, forward);
  return code.map((item, i) => { const { stall, by } = lines[i], order = by && code.map(each => each.to).lastIndexOf(by, i - 1); return { now: `${i + 1}번째 · ${item.text}`, ask: 'ID에서 몇 클록을 멈춰야 할까요?', options: [0, 1, 2].map(n => ({ label: `${n}클록`, note: n ? undefined : '멈추지 않음' })), right: stall,
    told: stall ? `${by}의 값이 아직 준비되지 않아 ${stall}클록 멈춥니다.` : by ? '멈추지 않습니다.' : `기다릴 값이 없어 바로 나아갑니다.`,
    why: () => stall ? `${josa(by!, '은', '는')} ${Number(order) + 1}번째 명령어가 만듭니다. ${forward ? '메모리에서 읽은 값은 MEM이 끝나야 넘겨줄 수 있습니다.' : 'WB에서 쓴 값은 같은 클록의 ID에서 읽을 수 있습니다.'}` : forward ? '계산한 값은 EX가 끝나면 바로 다음 명령어의 EX로 넘어갑니다.' : '읽는 레지스터를 만드는 명령어가 가까운 앞에 있는지, 이미 WB를 지났는지 보세요.' }; });
}
