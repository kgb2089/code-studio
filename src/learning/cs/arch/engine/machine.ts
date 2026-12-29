import { josa } from '../../josa';
import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export type Op = 'LOAD' | 'ADD' | 'SUB' | 'STORE';
export interface Program { start: number; code: [Op, number][]; data: Record<number, number> }
export interface Registers { pc: number; ir: string; ac: number; memory: Record<number, number> }
export const firstProgram: Program = { start: 100, code: [['LOAD', 200], ['ADD', 201], ['STORE', 202]], data: { 200: 15, 201: 7, 202: 0 } };
export function randomProgram(random: Random): Program { return { start: between(random, 1, 9) * 10, code: [['LOAD', 200], [random() < 0.5 ? 'ADD' : 'SUB', 201], [random() < 0.5 ? 'ADD' : 'SUB', 200], ['STORE', 202]], data: { 200: between(random, 11, 40), 201: between(random, 2, 10), 202: 0 } }; }
/** 명령어마다 가져온 뒤와 실행한 뒤의 레지스터 */
export function runProgram({ start, code, data }: Program): Registers[] {
  let now: Registers = { pc: start, ir: '', ac: 0, memory: { ...data } }; const all = [now];
  for (const [op, at] of code) {
    now = { ...now, pc: now.pc + 1, ir: `${op} ${at}` }; all.push(now);
    const value = now.memory[at]; now = op === 'STORE' ? { ...now, memory: { ...now.memory, [at]: now.ac } } : { ...now, ac: op === 'LOAD' ? value : op === 'ADD' ? now.ac + value : now.ac - value }; all.push(now);
  }
  return all;
}
const choices = (right: number, others: number[]) => { const list = [right]; for (const each of others) if (!list.includes(each) && list.length < 4) list.push(each); return list.sort((a, b) => a - b); };
/** 명령어 하나에 물음 셋: 무엇을 가져오나, PC는, 실행하면 */
export function machineSteps(program: Program): WalkStep[] {
  const all = runProgram(program), { start, code } = program;
  return code.flatMap(([op, at], i): WalkStep[] => {
    const before = all[i * 2], after = all[i * 2 + 2], now = `${i + 1}번째 명령어`, pcs = choices(before.pc + 1, [before.pc, at, before.pc + 2]), value = before.memory[at];
    const result = op === 'STORE' ? before.ac : after.ac, results = choices(result, [value, before.ac, before.ac + value, at, result + 1]);
    return [
      { now: `${now} · 인출`, ask: `PC가 ${before.pc}입니다. IR에 들어올 명령어는?`, options: code.map(([name, to], j) => ({ label: `${name} ${to}`, note: `${start + j}번지` })), right: i, told: `${before.pc}번지의 ${josa(`${op} ${at}`, '을', '를')} 가져왔습니다.`, why: () => `메모리에서 ${before.pc}번지를 찾아보세요.` },
      { now: `${now} · 인출`, ask: '가져온 뒤 PC의 값은?', options: pcs.map(label => ({ label: String(label) })), right: pcs.indexOf(before.pc + 1), told: `다음 명령어를 가리키도록 1을 더해 ${before.pc + 1}입니다.`, why: () => 'PC는 방금 가져온 것이 아니라 다음에 가져올 명령어의 자리입니다.' },
      { now: `${now} · 실행`, ask: op === 'STORE' ? `${at}번지에 들어가는 값은?` : '실행한 뒤 AC의 값은?', options: results.map(label => ({ label: String(label) })), right: results.indexOf(result),
        told: op === 'LOAD' ? `${at}번지의 ${josa(String(value), '을', '를')} AC에 담았습니다.` : op === 'STORE' ? `AC의 ${josa(String(before.ac), '을', '를')} ${at}번지에 적었습니다.` : `${before.ac} ${op === 'ADD' ? '+' : '−'} ${value} = ${after.ac}입니다.`,
        why: () => op === 'LOAD' ? `${josa(String(at), '은', '는')} 값이 아니라 주소입니다. ${at}번지에 든 값을 보세요.` : op === 'STORE' ? 'STORE는 AC의 값을 메모리에 적습니다.' : `AC의 ${before.ac}에 ${at}번지의 값을 ${op === 'ADD' ? '더하세요' : '빼세요'}.` },
    ];
  });
}
