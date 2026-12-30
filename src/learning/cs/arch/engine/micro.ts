import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

export interface Order { op: 'LOAD' | 'ADD' | 'STORE'; indirect: boolean; at: number }
export interface Work { start: number; ac: number; orders: Order[]; data: Record<number, number> }
export interface State { pc: number; ar: number; ir: string; dr: number; ac: number; memory: Record<number, number> }
export const orderText = ({ op, indirect, at }: Order) => `${op}${indirect ? ' I' : ''} ${at}`;
export const micro = { ar: 'AR ← PC', fetch: 'IR ← M[AR], PC ← PC + 1', decode: 'AR ← IR(주소)', point: 'AR ← M[AR]', read: 'DR ← M[AR]', load: 'AC ← DR', add: 'AC ← AC + DR', store: 'M[AR] ← AC' } as const;
export type Micro = keyof typeof micro;
export const plan = ({ op, indirect }: Order): Micro[] => ['ar', 'fetch', 'decode', ...(indirect ? ['point' as const] : []), ...(op === 'STORE' ? ['store' as const] : ['read' as const, op === 'LOAD' ? 'load' as const : 'add' as const])];
export function run({ start, ac, orders, data }: Work): { order: Order; micro: Micro; state: State }[] {
  let state: State = { pc: start, ar: 0, ir: '', dr: 0, ac, memory: { ...data } };
  return orders.flatMap(order => plan(order).map(name => { const { memory } = state; state = name === 'ar' ? { ...state, ar: state.pc } : name === 'fetch' ? { ...state, ir: orderText(order), pc: state.pc + 1 } : name === 'decode' ? { ...state, ar: order.at } : name === 'point' ? { ...state, ar: memory[state.ar] } : name === 'read' ? { ...state, dr: memory[state.ar] } : name === 'load' ? { ...state, ac: state.dr } : name === 'add' ? { ...state, ac: state.ac + state.dr } : { ...state, memory: { ...memory, [state.ar]: state.ac } }; return { order, micro: name, state }; }));
}
export const firstWork: Work = { start: 100, ac: 0, orders: [{ op: 'LOAD', indirect: false, at: 20 }, { op: 'ADD', indirect: true, at: 21 }], data: { 20: 15, 21: 30, 30: 7 } };
export function randomWork(random: Random): Work { const start = between(random, 10, 19) * 10, flip = random() < 0.5, last = random() < 0.5 ? 'ADD' as const : 'STORE' as const; return { start, ac: 0, orders: [{ op: 'LOAD', indirect: flip, at: flip ? 21 : 20 }, { op: last, indirect: !flip, at: flip ? 20 : 21 }], data: { 20: between(random, 11, 40), 21: 30, 30: between(random, 2, 9) } }; }
const reason: Record<Micro, string> = { ar: '메모리를 읽으려면 먼저 주소를 AR에 넣어야 합니다. 다음 명령어의 주소는 어디에 있나요?', fetch: 'AR에 명령어의 주소가 들어 있습니다. 이제 그것을 가져올 차례입니다.', decode: '가져온 명령어에 적힌 주소를 AR로 옮겨야 메모리를 볼 수 있습니다.', point: '간접(I)입니다. 지금 AR이 가리키는 곳에는 값이 아니라 주소가 들어 있습니다.', read: 'AR에 유효 주소가 들어 있습니다. 메모리에서 읽은 값은 DR을 거칩니다.', load: 'DR에 읽어 온 값을 어디에 담아야 하나요?', add: 'DR에 읽어 온 값을 AC에 더해야 합니다.', store: 'AC의 값을 AR이 가리키는 곳에 적어야 합니다.' };
export function microSteps(work: Work): WalkStep[] {
  const pool: Record<Micro, Micro[]> = { ar: ['fetch', 'decode', 'read'], fetch: ['ar', 'read', 'decode'], decode: ['ar', 'point', 'read'], point: ['read', 'store', 'load'], read: ['point', 'load', 'store'], load: ['add', 'store', 'read'], add: ['load', 'store', 'read'], store: ['read', 'load', 'point'] };
  return run(work).map(({ order, micro: name, state }) => { const { pc, ar, dr, ac, ir } = state, all = [name, ...pool[name]].sort((a, b) => Object.keys(micro).indexOf(a) - Object.keys(micro).indexOf(b)), done = { ar: `AR이 ${ar}입니다.`, fetch: `IR에 ${josa(ir, '이', '가')} 들어오고 PC는 ${josa(String(pc), '이', '가')} 됩니다.`, decode: `AR이 ${ar}입니다.`, point: `그곳에 든 주소를 다시 AR에 넣어 ${ar}입니다.`, read: `DR이 ${dr}입니다.`, load: `AC가 ${ac}입니다.`, add: `AC가 ${ac}입니다.`, store: `${ar}번지에 ${josa(String(ac), '을', '를')} 적었습니다.` }[name]; return { now: name === 'ar' || name === 'fetch' ? `${state.pc - Number(name === 'fetch')}번지의 명령어를 인출` : `${orderText(order)} 실행`, ask: '다음 마이크로 연산은?', ...listed(micro[name], all.map(each => micro[each])), told: done, why: () => reason[name] }; });
}

/** 시프트 마이크로 연산. 여덟 비트를 한 칸 민다. */
export type Shift = '논리 왼쪽' | '논리 오른쪽' | '산술 오른쪽' | '순환 왼쪽' | '순환 오른쪽';
export const shifts: readonly Shift[] = ['논리 왼쪽', '논리 오른쪽', '산술 오른쪽', '순환 왼쪽', '순환 오른쪽'];
export const slide = (value: number, kind: Shift) => kind === '논리 왼쪽' ? value << 1 & 255 : kind === '논리 오른쪽' ? value >> 1 : kind === '산술 오른쪽' ? value >> 1 | value & 128 : kind === '순환 왼쪽' ? value << 1 & 255 | value >> 7 : value >> 1 | (value & 1) << 7;
export const eight = (value: number) => value.toString(2).padStart(8, '0');
export const firstByte = 181;
export function randomByte(random: Random): number { for (;;) { const value = between(random, 129, 253); if (new Set(shifts.map(kind => slide(value, kind))).size > 3) return value; } }
export function slideSteps(value: number): WalkStep[] {
  const all = [...new Set([...shifts.map(kind => slide(value, kind)), value << 1 & 255 | 1])], signed = (byte: number) => String(byte > 127 ? byte - 256 : byte).replace('-', '−');
  return shifts.map(kind => { const right = slide(value, kind), list = [right, ...all.filter(each => each !== right)].slice(0, 4).sort((a, b) => a - b); return { now: `${eight(value)} · ${kind} 시프트`, ask: '한 칸 민 결과는?', ...listed(eight(right), list.map(eight)), told: kind.startsWith('논리') ? '빈자리에 0이 들어오고 밀려난 비트는 버립니다.' : kind === '산술 오른쪽' ? `부호 비트를 그대로 베껴 넣습니다. ${josa(signed(value), '을', '를')} 2로 나누어 내림한 ${signed(right)}입니다.` : '밀려난 비트가 반대쪽 끝으로 들어옵니다. 잃는 비트가 없습니다.', why: () => kind.startsWith('논리') ? '새로 생긴 자리에는 늘 0이 들어옵니다.' : kind === '산술 오른쪽' ? '음수가 양수로 바뀌면 안 됩니다. 맨 앞에는 부호 비트와 같은 것이 들어옵니다.' : '끝에서 밀려난 비트를 버리지 말고 반대쪽 끝에 넣으세요.' }; });
}

/** 마이크로프로그램의 다음 주소. 연산 코드 세 비트에 00을 붙이면 루틴이 시작하는 곳이다. */
export const fetchAt = 32, indirectAt = 40;
export interface Call { name: string; opcode: number; indirect: boolean }
export const routines: readonly { name: string; opcode: number }[] = [{ name: 'LOAD', opcode: 1 }, { name: 'STORE', opcode: 2 }, { name: 'ADD', opcode: 3 }, { name: 'SUB', opcode: 5 }];
export const firstCall: Call = { name: 'ADD', opcode: 3, indirect: true };
export const randomCall = (random: Random): Call => { const [routine] = shuffled(routines, random); return { ...routine, indirect: random() < 0.7 }; };
export interface Hop { at: number; does: string; how: '다음' | 'MAP' | '호출' | '복귀' | '분기'; to: number }
export function hops({ name, opcode, indirect }: Call): Hop[] {
  const start = opcode * 4; return [{ at: 32, does: 'AR ← PC', how: '다음', to: 33 }, { at: 33, does: 'IR ← M[AR], PC ← PC + 1', how: '다음', to: 34 }, { at: 34, does: 'AR ← IR(주소)', how: 'MAP', to: start },
    ...(indirect ? [{ at: start, does: 'I가 1이면 간접 루틴 호출', how: '호출' as const, to: 40 }, { at: 40, does: 'DR ← M[AR]', how: '다음' as const, to: 41 }, { at: 41, does: 'AR ← DR', how: '복귀' as const, to: start + 1 }] : [{ at: start, does: 'I가 1이면 간접 루틴 호출', how: '다음' as const, to: start + 1 }]),
    { at: start + 1, does: name === 'STORE' ? 'DR ← AC' : 'DR ← M[AR]', how: '다음', to: start + 2 }, { at: start + 2, does: name === 'STORE' ? 'M[AR] ← DR' : name === 'LOAD' ? 'AC ← DR' : `AC ← AC ${name === 'ADD' ? '+' : '−'} DR`, how: '분기', to: 32 }];
}
export function hopSteps(call: Call): WalkStep[] {
  const start = call.opcode * 4, code = call.opcode.toString(2).padStart(3, '0'); return hops(call).map(({ at, how, to }) => { const others = [at + 1, start, indirectAt, fetchAt, start + 1].filter(value => value !== to), list = [...new Set([to, ...others])].slice(0, 4).sort((a, b) => a - b), tell = { 다음: call.indirect || at !== start ? '바로 다음 번지로 갑니다.' : 'I가 0이라 부르지 않고 다음 번지로 갑니다.', MAP: `연산 코드 ${code} 앞에 0, 뒤에 00을 붙이면 0${code}00, 곧 ${start}번지입니다.`, 호출: `I가 1이므로 돌아올 ${start + 1}번지를 적어 두고 ${indirectAt}번지로 갑니다.`, 복귀: `적어 둔 ${start + 1}번지로 돌아옵니다.`, 분기: `다음 명령어를 가져오러 ${fetchAt}번지로 갑니다.` }[how]; return { now: `제어 기억장치 ${at}번지`, ask: '다음에 읽을 번지는?', ...listed(`${to}번지`, list.map(value => `${value}번지`)), told: tell, why: () => ({ 다음: '따로 정한 것이 없으면 1을 더한 번지입니다.', MAP: `연산 코드는 ${code}입니다. 루틴마다 네 칸씩 쓰므로 뒤에 00을 붙입니다.`, 호출: `I가 1이면 간접 루틴이 있는 ${indirectAt}번지로 갑니다.`, 복귀: '부른 곳의 다음 번지로 돌아가야 합니다. 적어 둔 주소를 보세요.', 분기: '루틴이 끝나면 다음 명령어를 인출하는 곳으로 갑니다.' })[how] }; });
}
