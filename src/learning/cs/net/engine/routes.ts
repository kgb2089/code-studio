import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

export type Link = readonly [from: string, to: string, cost: number];
export type Distances = Record<string, number>;
export const nodes = ['A', 'B', 'C', 'D', 'E'] as const;
const around = (links: readonly Link[], who: string) => links.flatMap(([a, b, cost]) => a === who ? [[b, cost] as const] : b === who ? [[a, cost] as const] : []);
export const costOf = (links: readonly Link[], a: string, b: string) => around(links, a).find(([name]) => name === b)?.[1];
export interface Settled { who: string; distance: number; via?: string; /** 확정하기 전에 알던 거리 */ known: Distances }
/** 다익스트라. 확정한 차례대로 돌려준다. */
export function settle(links: readonly Link[], start = 'A'): Settled[] {
  const best = new Map<string, { distance: number; via?: string }>([[start, { distance: 0 }]]), done: Settled[] = [];
  while (true) {
    const open = [...best].filter(([who]) => !done.some(item => item.who === who)); if (!open.length) return done;
    const [who, { distance, via }] = open.reduce((a, b) => b[1].distance < a[1].distance ? b : a);
    done.push({ who, distance, via, known: Object.fromEntries(open.map(([name, item]) => [name, item.distance])) });
    for (const [name, cost] of around(links, who)) if (!done.some(item => item.who === name) && distance + cost < (best.get(name)?.distance ?? Infinity)) best.set(name, { distance: distance + cost, via: who });
  }
}
export const distancesFrom = (links: readonly Link[], start: string): Distances => Object.fromEntries(settle(links, start).map(({ who, distance }) => [who, distance]));
/** A에서 to로 갈 때 처음 넘길 이웃 */
export function firstHop(links: readonly Link[], to: string): string { const done = settle(links); let now = done.find(item => item.who === to)!; while (now.via !== 'A') now = done.find(item => item.who === now.via)!; return now.who; }
/** 이웃의 말에 이웃까지의 거리를 더한 것 */
export const offers = (links: readonly Link[], to: string) => around(links, 'A').map(([name, cost]) => ({ name, cost, says: distancesFrom(links, name)[to], sum: cost + distancesFrom(links, name)[to] }));

const shape = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E']] as const;
export const firstLinks: Link[] = [['A', 'B', 2], ['A', 'C', 7], ['B', 'C', 3], ['B', 'D', 6], ['C', 'D', 2], ['C', 'E', 8], ['D', 'E', 4]];
/** 거리가 겹치면 답이 여럿이 되므로 그런 것은 쓰지 않는다. */
export function randomLinks(random: Random): Link[] {
  for (let turn = 0; turn < 500; turn++) {
    const links = shape.map(([a, b]) => [a, b, between(random, 1, 9)] as Link), done = settle(links), unique = done.every(({ known, distance }) => Object.values(known).filter(value => value === distance).length === 1);
    if (unique && nodes.slice(1).every(to => new Set(offers(links, to).map(item => item.sum)).size === 2) && done.some(item => item.via && item.via !== 'A' && costOf(links, 'A', item.who))) return links;
  }
  return firstLinks;
}
export function stateSteps(links: readonly Link[]): WalkStep[] {
  const done = settle(links), steps = done.slice(1).map(({ who, distance, via, known }, i): WalkStep => {
    const names = Object.keys(known).sort(), before = done[i], told = `${who}까지 ${josa(String(distance), '으로', '로')} 확정합니다. 바로 앞은 ${via}입니다.`;
    return names.length > 1 ? { now: `${before.who}까지 확정했습니다`, ask: '다음에 확정되는 라우터는?', ...listed(who, names), told, why: () => `${before.who}를 거치는 거리까지 견주어 가장 가까운 것을 고르세요. 확정한 것은 ${done.slice(0, i + 1).map(item => item.who).join(', ')}입니다.` }
      : { now: `${before.who}까지 확정했습니다`, ask: `남은 ${who}까지의 거리는?`, ...numbered(distance, [distance + 1, distance + 3, Math.max(1, distance - 2), distance + 2]), told, why: () => `${who}와 이어진 곳마다 (확정한 거리) + (링크의 비용)을 구해 가장 작은 것을 고르세요.` };
  });
  const last = done.at(-1)!.who, hop = firstHop(links, last);
  return [...steps, { now: '라우팅 표 만들기', ask: `${last}로 가는 패킷을 A는 어디로 넘길까요?`, ...listed(hop, around(links, 'A').map(([name]) => name)), told: `${last}까지 가는 가장 짧은 길의 첫 라우터는 ${hop}입니다. 표에는 이것만 적습니다.`, why: () => `${last}에서 바로 앞의 라우터를 따라 A까지 거슬러 올라가 보세요.` }];
}
export function vectorSteps(links: readonly Link[]): WalkStep[] {
  return nodes.slice(1).flatMap((to): WalkStep[] => {
    const list = offers(links, to), best = list.reduce((a, b) => b.sum < a.sum ? b : a), now = `목적지 ${to}`, why = () => list.map(({ name, cost, says }) => `${name}를 거치면 ${cost} + ${says}`).join(', ') + '입니다.';
    return [{ now, ask: `A에서 ${to}까지의 거리는?`, ...numbered(best.sum, [...list.map(item => item.sum), ...list.map(item => item.says).filter(Boolean), best.sum + 1, best.sum + 2]), told: list.map(({ name, sum }) => `${name}로 ${sum}`).join(', ') + ` 가운데 작은 ${josa(String(best.sum), '을', '를')} 적습니다.`, why },
      { now, ask: '다음에 넘길 곳은?', ...listed(best.name, list.map(item => item.name)), told: `${to}로 가는 것은 ${best.name}에게 넘깁니다.`, why }];
  });
}
