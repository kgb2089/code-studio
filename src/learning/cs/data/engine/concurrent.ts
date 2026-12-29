import { between, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

export interface Action { who: number; kind: 'r' | 'w'; what: string }
export type Edge = readonly [from: number, to: number];
export const write = ({ who, kind, what }: Action) => `${kind}${who}(${what})`;
export const readActions = (text: string): Action[] => [...text.matchAll(/([rw])(\d)\((\w)\)/g)].map(([, kind, who, what]) => ({ kind: kind as 'r' | 'w', who: Number(who), what }));
const clash = (a: Action, b: Action) => a.who !== b.who && a.what === b.what && (a.kind === 'w' || b.kind === 'w');
/** 연산마다 그 연산 때문에 새로 생기는 화살표 */
export function edgesBy(actions: readonly Action[]): Edge[][] {
  const seen = new Set<string>();
  return actions.map((action, i) => actions.slice(0, i).filter(old => clash(old, action)).flatMap((old): Edge[] => { const key = `${old.who}${action.who}`; if (seen.has(key)) return []; seen.add(key); return [[old.who, action.who]]; }));
}
/** 직렬로 바꾼 차례. 순환이 있으면 없다. */
export function serialOrder(actions: readonly Action[]): number[] | undefined {
  const edges = edgesBy(actions).flat(), left = [...new Set(actions.map(action => action.who))].sort(), order: number[] = [];
  while (left.length) { const at = left.findIndex(who => !edges.some(([from, to]) => to === who && left.includes(from))); if (at < 0) return; order.push(...left.splice(at, 1)); }
  return order;
}
export const firstActions = readActions('r1(A) w2(A) r3(B) w1(B) r2(C) w3(C)');
export function randomActions(random: Random): Action[] {
  for (let turn = 0; turn < 500; turn++) {
    const actions = Array.from({ length: 6 }, (): Action => ({ who: between(random, 1, 3), kind: random() < 0.45 ? 'r' : 'w', what: 'ABC'[between(random, 0, 2)] })), added = edgesBy(actions), count = added.flat().length;
    if (added.every(edges => edges.length < 2) && count >= 2 && count <= 4 && new Set(actions.map(action => action.who)).size === 3 && new Set(actions.map(write)).size === 6) return actions;
  }
  return firstActions;
}
const arrow = ([from, to]: Edge) => `T${from} → T${to}`;
export function graphSteps(actions: readonly Action[]): WalkStep[] {
  const added = edgesBy(actions), order = serialOrder(actions), edges = added.flat();
  const steps = actions.map((action, i): WalkStep => {
    const edge = added[i][0], none = '없음', others = [1, 2, 3].filter(who => who !== action.who), rival = [...actions.slice(0, i)].reverse().find(old => clash(old, action));
    return { now: `${i + 1}번째 · ${write(action)}`, ask: '새로 생기는 화살표는?', ...listed(edge ? arrow(edge) : none, [...others.map(who => arrow([who, action.who])), arrow([action.who, edge ? edge[0] : others[0]]), none]),
      told: edge ? `앞의 ${write([...actions.slice(0, i)].find(old => clash(old, action) && old.who === edge[0])!)}와 충돌합니다. 먼저 한 T${edge[0]}에서 나옵니다.` : rival ? `${write(rival)}와 충돌하지만 그 화살표는 이미 있습니다.` : '앞에 충돌하는 연산이 없습니다.', why: () => `앞에서 다른 트랜잭션이 ${action.what}를 다룬 적이 있는지 보세요. ${action.kind === 'r' ? '이번 것이 읽기이므로 앞의 것이 쓰기여야 합니다.' : '이번 것이 쓰기이므로 앞의 것은 읽기든 쓰기든 충돌합니다.'}` };
  }).slice(1);
  return [...steps, { now: '화살표를 모두 그렸습니다', ask: '충돌 직렬 가능한가요?', ...listed(order ? '가능하다' : '가능하지 않다', [['가능하다', '순환이 없음'], ['가능하지 않다', '순환이 있음']]), told: order ? `화살표를 따르면 ${order.map(who => 'T' + who).join(', ')}의 차례로 하나씩 한 것과 같습니다.` : `${edges.map(arrow).join(', ')}. 돌아오는 길이 있어 어느 쪽도 먼저일 수 없습니다.`, why: () => '한 곳에서 출발해 화살표를 따라 제자리로 돌아올 수 있는지 보세요.' }];
}

export interface Ask { who: 1 | 2; what: string; mode: 'S' | 'X' }
export interface Lock extends Ask { granted: boolean; /** 이 요청 뒤에 걸려 있는 잠금 */ held: Ask[]; waiting: Ask[] }
const blocks = (held: readonly Ask[], ask: Ask) => held.some(lock => lock.who !== ask.who && lock.what === ask.what && (lock.mode === 'X' || ask.mode === 'X'));
export function grant(asks: readonly Ask[]): Lock[] {
  const held: Ask[] = [], waiting: Ask[] = [];
  return asks.map(ask => { const granted = !blocks(held, ask); if (granted) { const old = held.findIndex(lock => lock.who === ask.who && lock.what === ask.what); if (old >= 0) held.splice(old, 1); held.push(ask); } else waiting.push(ask); return { ...ask, granted, held: [...held], waiting: [...waiting] }; });
}
export const deadlocked = (asks: readonly Ask[]) => { const last = grant(asks).at(-1); return !!last && new Set(last.waiting.map(ask => ask.who)).size === 2; };
export const firstAsks: Ask[] = [{ who: 1, what: 'A', mode: 'X' }, { who: 2, what: 'B', mode: 'X' }, { who: 1, what: 'C', mode: 'S' }, { who: 2, what: 'C', mode: 'S' }, { who: 1, what: 'B', mode: 'S' }, { who: 2, what: 'A', mode: 'X' }];
export function randomAsks(random: Random): Ask[] {
  for (let turn = 0; turn < 500; turn++) {
    const asks: Ask[] = [];
    while (asks.length < 6) { const last = grant(asks).at(-1), free = ([1, 2] as const).filter(who => !last?.waiting.some(ask => ask.who === who)); if (!free.length) break; const who = free[between(random, 0, free.length - 1)], ask: Ask = { who, what: 'ABC'[between(random, 0, 2)], mode: random() < 0.4 ? 'S' : 'X' }; if (last?.held.some(lock => lock.who === who && lock.what === ask.what)) { if (last.held.filter(lock => lock.who === who).length === 3) break; continue; } asks.push(ask); }
    if (asks.length >= 4 && grant(asks).some(lock => !lock.granted) && grant(asks).filter(lock => lock.granted).length >= 3) return asks;
  }
  return firstAsks;
}
const modeName = { S: '공유', X: '배타' } as const;
export function lockSteps(asks: readonly Ask[]): WalkStep[] {
  const locks = grant(asks), stuck = deadlocked(asks);
  const steps = locks.map((lock, i): WalkStep => { const rivals = (locks[i - 1]?.held ?? []).filter(old => old.what === lock.what && old.who !== lock.who), rival = rivals[0]; return { now: `${i + 1}번째 · T${lock.who}이 ${lock.what}에 ${modeName[lock.mode]}(${lock.mode}) 잠금 요청`.replace('T2이', 'T2가'), ask: '잠금을 얻을까요?', ...listed(lock.granted ? '얻는다' : '기다린다', ['얻는다', '기다린다']),
    told: lock.granted ? rival ? '둘 다 공유 잠금이라 함께 걸 수 있습니다.' : `${lock.what}를 잠근 다른 트랜잭션이 없습니다.` : `T${rival.who}의 ${modeName[rival.mode]} 잠금이 풀릴 때까지 기다립니다.`, why: () => rival ? `${lock.what}에 T${rival.who}의 ${modeName[rival.mode]} 잠금이 있습니다. 공유끼리만 함께 걸 수 있습니다.` : `${lock.what}에 걸린 잠금이 있는지 보세요.` }; });
  return [...steps, { now: '요청이 끝났습니다', ask: '교착 상태인가요?', ...listed(stuck ? '교착 상태이다' : '아니다', [['교착 상태이다', '서로 기다림'], ['아니다', '나아갈 수 있음']]), told: stuck ? '둘 다 상대가 가진 것을 기다립니다. 하나를 되돌려야 풀립니다.' : '기다리지 않는 쪽이 일을 마치고 잠금을 풀면 나머지도 나아갑니다.', why: () => '두 트랜잭션이 모두 기다리고 있는지 보세요.' }];
}
