/** 스레드 두 개를 한 줄씩 실행한다. 어느 쪽을 먼저 실행할지는 사용자가 고른다. */
export type Line = { do: 'read' | 'add' | 'write'; text: string } | { do: 'lock' | 'unlock'; key: string; text: string };
export interface Setup { id: string; name: string; note: string; goal: string; programs: [Line[], Line[]]; keys: string[] }

const read: Line = { do: 'read', text: 'r = count' }, add: Line = { do: 'add', text: 'r = r + 1' }, write: Line = { do: 'write', text: 'count = r' };
const lock = (key: string): Line => ({ do: 'lock', key, text: `lock(${key})` }), unlock = (key: string): Line => ({ do: 'unlock', key, text: `unlock(${key})` });
const guarded = [lock('A'), read, add, write, unlock('A')], pair = (one: string, two: string) => [lock(one), lock(two), read, add, write, unlock(two), unlock(one)];
export const setups: readonly Setup[] = [
  { id: 'none', name: '잠금 없음', note: '두 스레드가 count를 1씩 늘립니다. 둘 다 끝나면 2가 되어야 합니다.', goal: '둘 다 끝났는데 count가 1이 되게 해 보세요.', programs: [[read, add, write], [read, add, write]], keys: [] },
  { id: 'lock', name: '잠금 하나', note: '읽고 고치고 쓰는 세 줄을 자물쇠 A로 묶었습니다.', goal: '차례를 바꾸어도 늘 2가 되는지 확인해 보세요.', programs: [guarded, guarded], keys: ['A'] },
  { id: 'cross', name: '엇갈린 잠금', note: '자물쇠가 둘입니다. T1은 A부터, T2는 B부터 잠급니다.', goal: '두 스레드가 서로 기다리다 멈추게 해 보세요.', programs: [pair('A', 'B'), pair('B', 'A')], keys: ['A', 'B'] },
  { id: 'same', name: '같은 순서', note: '자물쇠가 둘이지만 두 스레드 모두 A부터 잠급니다.', goal: '아무리 섞어도 멈추지 않는지 확인해 보세요.', programs: [pair('A', 'B'), pair('A', 'B')], keys: ['A', 'B'] },
];
export interface Threads { at: [number, number]; own: [number | null, number | null]; count: number; holders: Record<string, 0 | 1 | undefined> }
export const startThreads = (): Threads => ({ at: [0, 0], own: [null, null], count: 0, holders: {} });
export type Ability = 'go' | 'blocked' | 'done';
export function ability(setup: Setup, state: Threads, who: 0 | 1): Ability {
  const line = setup.programs[who][state.at[who]];
  return !line ? 'done' : line.do === 'lock' && state.holders[line.key] !== undefined ? 'blocked' : 'go';
}
export function stepThread(setup: Setup, state: Threads, who: 0 | 1): Threads {
  if (ability(setup, state, who) !== 'go') return state;
  const line = setup.programs[who][state.at[who]], at: Threads['at'] = [...state.at], own: Threads['own'] = [...state.own], holders = { ...state.holders };
  let { count } = state; at[who]++;
  if ('key' in line) holders[line.key] = line.do === 'lock' ? who : undefined; else if (line.do === 'read') own[who] = count; else if (line.do === 'add') own[who]!++; else count = own[who]!;
  return { at, own, count, holders };
}
export type Ending = 'right' | 'lost' | 'stuck';
export function ending(setup: Setup, state: Threads): Ending | undefined {
  const both = [ability(setup, state, 0), ability(setup, state, 1)];
  if (both.includes('go')) return;
  return both.includes('blocked') ? 'stuck' : state.count === 2 ? 'right' : 'lost';
}
