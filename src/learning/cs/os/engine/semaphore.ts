/** 세마포어를 쓰는 프로세스를 한 줄씩 실행한다. 어느 쪽을 먼저 실행할지는 사용자가 고른다. */
export type Op = { do: 'wait' | 'signal'; sem: string; /** 읽는 이의 수가 이 값일 때만 한다. */ when?: number } | { do: 'put' | 'take' | 'in' | 'out' | 'read' | 'write' | 'A' | 'B' };
export type Line = Op & { text: string };
export interface Actor { name: string; lines: Line[]; times: number }
export interface Plan { id: string; name: string; note: string; goal: string; sems: Record<string, number>; room?: number; readers?: boolean; actors: Actor[]; /** 모두 끝났을 때 */ done: string; /** 멈췄을 때 */ stuck: string }

const wait = (sem: string): Line => ({ do: 'wait', sem, text: `wait(${sem})` }), signal = (sem: string): Line => ({ do: 'signal', sem, text: `signal(${sem})` });
const say = (what: Exclude<Op['do'], 'wait' | 'signal'>, text: string): Line => ({ do: what, text });
const put = say('put', '상자에 넣기'), take = say('take', '상자에서 꺼내기'), eater: Actor = { name: '소비자', times: 3, lines: [wait('full'), wait('mutex'), take, signal('mutex'), signal('empty')] };
const reader = (name: string): Actor => ({ name, times: 1, lines: [wait('mutex'), say('in', '수 = 수 + 1'), { do: 'wait', sem: 'wrt', when: 1, text: '수가 1이면 wait(wrt)' }, signal('mutex'), say('read', '읽기'), wait('mutex'), say('out', '수 = 수 - 1'), { do: 'signal', sem: 'wrt', when: 0, text: '수가 0이면 signal(wrt)' }, signal('mutex')] });
export const plans: readonly Plan[] = [
  { id: 'order', name: '순서 맞추기', note: 'A가 끝난 뒤에만 B를 해야 합니다. s는 0에서 시작합니다.', goal: 'T2부터 실행해 B를 먼저 해 보세요.', sems: { s: 0 }, actors: [{ name: 'T1', times: 1, lines: [say('A', 'A 하기'), signal('s')] }, { name: 'T2', times: 1, lines: [wait('s'), say('B', 'B 하기')] }],
    done: 'A가 먼저였습니다. T1이 signal을 부를 때까지 T2는 wait를 지나지 못합니다.', stuck: '' },
  { id: 'box', name: '생산자와 소비자', note: '상자에는 두 개까지 들어갑니다. empty는 빈 칸의 수, full은 든 물건의 수입니다. 저마다 세 번씩 합니다.', goal: '생산자만 이어서 실행해 상자가 가득 찼을 때 멈추는지 보세요.', sems: { empty: 2, full: 0, mutex: 1 }, room: 2,
    actors: [{ name: '생산자', times: 3, lines: [wait('empty'), wait('mutex'), put, signal('mutex'), signal('full')] }, eater], done: '세 개를 모두 넣고 꺼냈습니다. 상자가 넘치거나 빈 상자에서 꺼내는 일은 없었습니다.', stuck: '' },
  { id: 'swap', name: '차례를 바꾼 wait', note: '생산자가 상자부터 잠그고 빈 칸을 기다리도록 두 wait의 차례를 바꾸었습니다.', goal: '두 프로세스가 서로 기다리다 멈추게 해 보세요.', sems: { empty: 2, full: 0, mutex: 1 }, room: 2,
    actors: [{ name: '생산자', times: 3, lines: [wait('mutex'), wait('empty'), put, signal('mutex'), signal('full')] }, eater], done: '이번에는 끝까지 갔습니다. 상자가 가득 찼을 때 생산자를 한 번 더 실행해 보세요.', stuck: '교착 상태입니다. 생산자는 상자를 잠근 채 빈 칸을, 소비자는 잠긴 상자가 풀리기를 기다립니다.' },
  { id: 'readers', name: '읽기와 쓰기', note: '읽기는 여럿이 함께 하고 쓰기는 혼자 합니다. 처음 들어온 읽기가 wrt를 잡고, 마지막에 나가는 읽기가 놓습니다.', goal: '한쪽이 읽는 동안 다른 읽기와 쓰기가 들어갈 수 있는지 보세요.', sems: { mutex: 1, wrt: 1 }, readers: true,
    actors: [reader('읽기 1'), reader('읽기 2'), { name: '쓰기', times: 1, lines: [wait('wrt'), say('write', '쓰기'), signal('wrt')] }], done: '모두 끝났습니다. 누군가 읽는 동안에는 쓰기가 wrt에서 기다렸습니다.', stuck: '' },
];
export interface Busy { at: number[]; round: number[]; sems: Record<string, number>; items: number; readers: number; log: string[] }
export const startBusy = (plan: Plan): Busy => ({ at: plan.actors.map(() => 0), round: plan.actors.map(() => 0), sems: { ...plan.sems }, items: 0, readers: 0, log: [] });
export type Ability = 'go' | 'blocked' | 'done';
const skips = (line: Line, now: Busy) => 'sem' in line && line.when !== undefined && line.when !== now.readers;
export function ability(plan: Plan, now: Busy, who: number): Ability {
  if (now.round[who] >= plan.actors[who].times) return 'done';
  const line = plan.actors[who].lines[now.at[who]];
  return line.do === 'wait' && !skips(line, now) && !now.sems[line.sem] ? 'blocked' : 'go';
}
export function stepBusy(plan: Plan, now: Busy, who: number): Busy {
  if (ability(plan, now, who) !== 'go') return now;
  const { lines, name } = plan.actors[who], line = lines[now.at[who]], at = [...now.at], round = [...now.round], sems = { ...now.sems }; let { items, readers, log } = now;
  if ('sem' in line) { if (!skips(line, now)) sems[line.sem] += line.do === 'wait' ? -1 : 1; }
  else { if (line.do === 'put') items++; else if (line.do === 'take') items--; else if (line.do === 'in') readers++; else if (line.do === 'out') readers--; if (line.do !== 'in' && line.do !== 'out') log = [...log, `${name}: ${line.text}`]; }
  if (++at[who] === lines.length) { at[who] = 0; round[who]++; }
  return { at, round, sems, items, readers, log };
}
export function endOf(plan: Plan, now: Busy): 'done' | 'stuck' | undefined {
  const all = plan.actors.map((_, who) => ability(plan, now, who));
  return all.includes('go') ? undefined : all.includes('blocked') ? 'stuck' : 'done';
}
