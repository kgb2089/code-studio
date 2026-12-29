import type { Random } from '../../random';
import type { WalkStep } from '../../walk';

export type Kind = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOT';
export interface Gate { id: string; kind: Kind; from: string[]; /** 그림에서의 칸 */ at: [column: number, row: number]; out?: string }
export interface Circuit { id: string; name: string; note: string; inputs: string[]; gates: Gate[] }
export const circuits: readonly Circuit[] = [
  { id: 'half', name: '반가산기', note: '한 자리 수 둘을 더합니다. S는 그 자리의 합, C는 올림입니다.', inputs: ['A', 'B'], gates: [{ id: 'g1', kind: 'XOR', from: ['A', 'B'], at: [1, 0], out: 'S' }, { id: 'g2', kind: 'AND', from: ['A', 'B'], at: [1, 2], out: 'C' }] },
  { id: 'full', name: '전가산기', note: '아랫자리에서 올라온 Z까지 셋을 더합니다. 반가산기 둘과 OR 하나로 만듭니다.', inputs: ['A', 'B', 'Z'], gates: [{ id: 'g1', kind: 'XOR', from: ['A', 'B'], at: [1, 0] }, { id: 'g2', kind: 'AND', from: ['A', 'B'], at: [1, 2] }, { id: 'g3', kind: 'XOR', from: ['g1', 'Z'], at: [2, 0], out: 'S' }, { id: 'g4', kind: 'AND', from: ['g1', 'Z'], at: [2, 1] }, { id: 'g5', kind: 'OR', from: ['g4', 'g2'], at: [3, 2], out: 'C' }] },
  { id: 'mux', name: '멀티플렉서', note: '선택선 S가 0이면 A를, 1이면 B를 내보냅니다.', inputs: ['A', 'B', 'S'], gates: [{ id: 'g1', kind: 'NOT', from: ['S'], at: [1, 2] }, { id: 'g2', kind: 'AND', from: ['A', 'g1'], at: [2, 0] }, { id: 'g3', kind: 'AND', from: ['B', 'S'], at: [2, 2] }, { id: 'g4', kind: 'OR', from: ['g2', 'g3'], at: [3, 1], out: 'Y' }] },
  { id: 'nand', name: 'NAND만으로 XOR', note: 'NAND 네 개만으로 XOR을 만듭니다. NAND만 있으면 어떤 회로든 만들 수 있습니다.', inputs: ['A', 'B'], gates: [{ id: 'g1', kind: 'NAND', from: ['A', 'B'], at: [1, 1] }, { id: 'g2', kind: 'NAND', from: ['A', 'g1'], at: [2, 0] }, { id: 'g3', kind: 'NAND', from: ['g1', 'B'], at: [2, 2] }, { id: 'g4', kind: 'NAND', from: ['g2', 'g3'], at: [3, 1], out: 'Y' }] },
];
export type Signals = Record<string, 0 | 1>;
export function gateOut(kind: Kind, values: readonly (0 | 1)[]): 0 | 1 {
  const [a, b] = values, on = kind === 'NOT' ? !a : kind === 'AND' ? a && b : kind === 'OR' ? a || b : kind === 'XOR' ? a !== b : !(a && b);
  return on ? 1 : 0;
}
export function runCircuit(circuit: Circuit, inputs: Signals): Signals {
  const all = { ...inputs };
  for (const gate of circuit.gates) all[gate.id] = gateOut(gate.kind, gate.from.map(id => all[id]));
  return all;
}
export const randomInputs = (circuit: Circuit, random: Random): Signals => Object.fromEntries(circuit.inputs.map(id => [id, random() < 0.5 ? 0 : 1]));
const meaning: Record<Kind, string> = { AND: 'AND는 둘 다 1일 때만 1입니다.', OR: 'OR은 하나라도 1이면 1입니다.', XOR: 'XOR은 둘이 다를 때 1입니다.', NAND: 'NAND는 둘 다 1일 때만 0입니다.', NOT: 'NOT은 0과 1을 뒤집습니다.' };
export function circuitSteps(circuit: Circuit, inputs: Signals): WalkStep[] {
  const all = runCircuit(circuit, inputs), name = (id: string) => circuit.inputs.includes(id) ? id : `게이트 ${id.slice(1)}`;
  return circuit.gates.map(gate => ({ now: `게이트 ${gate.id.slice(1)} · ${gate.kind}`, ask: gate.out ? `출력 ${gate.out}의 값은?` : `게이트 ${gate.id.slice(1)}의 출력은?`, options: [{ label: '0' }, { label: '1' }], right: all[gate.id],
    told: `${gate.kind}에 ${gate.from.map(id => all[id]).join('과 ')}이 들어와 ${all[gate.id]}이 나옵니다.`, why: () => `${gate.from.map(id => `${name(id)} = ${all[id]}`).join(', ')}. ${meaning[gate.kind]}` }));
}
