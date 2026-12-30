import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 길의 그림. 0번이 출발, 마지막이 목표이고 far는 목표까지의 어림값 h이다. */
export interface Roads { roads: readonly (readonly [from: number, to: number, cost: number])[]; far: readonly number[] }
export const spots = [['S', 28, 96], ['A', 106, 36], ['B', 106, 156], ['C', 176, 96], ['D', 240, 36], ['E', 240, 156], ['G', 316, 96]] as const;
export const pairs = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 6], [5, 6]] as const;
export const placeName = (node: number) => spots[node][0];
export const end = spots.length - 1;
export type Guide = 'astar' | 'greedy' | 'cost';
export interface Open { node: number; g: number; f: number; from: number }
export interface Turn { /** 꺼내기 전의 후보 */ open: readonly Open[]; pick: Open; /** 꺼낸 뒤 새로 넣거나 고친 노드 */ added: readonly Open[]; closed: readonly number[] }
export function guided({ roads, far }: Roads, rule: Guide): { turns: Turn[]; path: number[]; cost: number } {
  const score = (node: number, g: number) => rule === 'astar' ? g + far[node] : rule === 'greedy' ? far[node] : g;
  let open: Open[] = [{ node: 0, g: 0, f: score(0, 0), from: -1 }]; const turns: Turn[] = [], done = new Map<number, Open>();
  while (open.length) {
    const before = open, pick = open.reduce((best, each) => each.f < best.f ? each : best); open = open.filter(each => each !== pick); done.set(pick.node, pick);
    const added: Open[] = [];
    if (pick.node !== end) for (const [a, b, cost] of roads) {
      const node = a === pick.node ? b : b === pick.node ? a : -1, g = pick.g + cost, old = open.find(each => each.node === node);
      if (node < 0 || done.has(node) || old && old.g <= g) continue;
      const next = { node, g, f: score(node, g), from: pick.node }; open = [...open.filter(each => each !== old), next]; added.push(next);
    }
    turns.push({ open: before, pick, added, closed: [...done.keys()] });
    if (pick.node === end) { const path = [end]; while (path[0]) path.unshift(done.get(path[0])!.from); return { turns, path, cost: pick.g }; }
  }
  return { turns, path: [], cost: Infinity };
}
/** 목표까지의 실제 거리 */
export function realFar({ roads }: Pick<Roads, 'roads'>): number[] {
  const far = Array<number>(spots.length).fill(Infinity); far[end] = 0;
  for (let i = 0; i < spots.length; i++) for (const [a, b, cost] of roads) { far[a] = Math.min(far[a], far[b] + cost); far[b] = Math.min(far[b], far[a] + cost); }
  return far;
}
const built = (costs: readonly number[], part: number): Roads => { const roads = pairs.map(([a, b], i) => [a, b, costs[i]] as const); return { roads, far: realFar({ roads }).map(value => Math.floor(value * part)) }; };
const clear = ({ turns }: ReturnType<typeof guided>) => turns.every(({ open, pick }) => open.filter(each => each.f === pick.f).length === 1);
export const goodRoads = (map: Roads) => { const star = guided(map, 'astar'), greedy = guided(map, 'greedy'); return clear(star) && clear(greedy) && star.turns.length > 4 && star.turns.length < 7 && greedy.turns.length > 3 && greedy.cost > star.cost && greedy.turns.length < star.turns.length; };
export function randomRoads(random: Random): Roads { for (;;) { const map = built(pairs.map(() => between(random, 1, 9)), 0.55 + random() * 0.4); if (goodRoads(map)) return map; } }
export const firstRoads: Roads = { roads: [[0, 1, 7], [0, 2, 1], [1, 3, 5], [2, 3, 1], [1, 4, 7], [2, 5, 5], [3, 4, 5], [3, 5, 2], [4, 6, 3], [5, 6, 5]], far: [5, 6, 5, 4, 1, 3, 0] };
const cap = (text: string) => josa(text, '을', '를');
export interface RoadAsk { step: WalkStep; /** 지금까지 꺼낸 수 */ turn: number; /** f를 묻고 있는 노드 */ hide?: number }
export function roadAsks(map: Roads, rule: 'astar' | 'greedy'): RoadAsk[] {
  const { turns, path, cost } = guided(map, rule), star = guided(map, 'astar'), steps: RoadAsk[] = [];
  turns.forEach(({ open, pick }, i) => {
    if (!i) return;
    const { pick: last, added } = turns[i - 1], fresh = added.at(-1);
    if (rule === 'astar' && fresh) steps.push({ turn: i, hide: fresh.node, step: { now: `${cap(placeName(last.node))} 펼친 뒤`, ask: `${placeName(last.node)}에서 ${josa(placeName(fresh.node), '으로', '로')} 갈 때 f(${placeName(fresh.node)})는?`, ...numbered(fresh.f, [fresh.g, map.far[fresh.node], fresh.f - last.g, fresh.f + 1, fresh.f + 2]),
      told: `g는 ${last.g} + ${fresh.g - last.g} = ${fresh.g}, h는 ${map.far[fresh.node]}이므로 f는 ${fresh.f}입니다.`, why: () => '출발부터 여기까지 온 거리 g에 어림값 h를 더하세요. 간선 하나의 거리만 더하면 안 됩니다.' } });
    const list = [...open].sort((a, b) => a.node - b.node), low = rule === 'astar' ? 'f' : 'h', shown = list.length > 4 ? list.filter(each => each === pick || list.filter(one => one !== pick).indexOf(each) < 3) : list;
    if (shown.length > 1) steps.push({ turn: i, step: { now: `후보 ${list.length}개`, ask: '다음에 펼칠 노드는?', ...listed(placeName(pick.node), shown.map(each => placeName(each.node))), told: `${low}가 ${josa(String(pick.f), '으로', '로')} 가장 작은 ${cap(placeName(pick.node))} 꺼냅니다.${pick.node === end ? ' 목표를 꺼냈으므로 끝납니다.' : ''}`,
      why: k => { const chosen = shown[k]; return rule === 'greedy' ? `h(${placeName(chosen.node)})는 ${chosen.f}입니다. 더 작은 것이 있습니다.` : chosen.node === end ? '목표가 후보에 들어왔어도, f가 더 작은 노드가 남아 있으면 더 짧은 길이 있을 수 있습니다.' : `f(${placeName(chosen.node)})는 ${chosen.f}입니다. 더 작은 것이 있습니다.`; } } });
  });
  steps.push({ turn: turns.length, step: { now: '목표에 닿음', ask: '찾은 길의 거리는 모두 얼마일까요?', ...numbered(cost, [star.cost, cost + 1, cost - 2, cost + 3, map.far[0]]), told: `${path.map(placeName).join(' → ')}, 거리는 ${cost}입니다.${rule === 'greedy' ? ` 가장 짧은 길은 ${star.path.map(placeName).join(' → ')}로 ${star.cost}입니다.` : ''}`, why: () => '굵게 칠한 길의 거리를 모두 더하세요. 어림값은 더하지 않습니다.' } });
  return steps;
}

/** 8-퍼즐. 0은 빈칸이고 왼쪽 위부터 적는다. */
export type Board = readonly number[];
export const solvedBoard: Board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
export const outOfPlace = (board: Board) => board.filter((tile, i) => tile && tile !== solvedBoard[i]).length;
export const wayOf = (board: Board, tile: number) => { const at = board.indexOf(tile), to = solvedBoard.indexOf(tile); return Math.abs(at % 3 - to % 3) + Math.abs(Math.floor(at / 3) - Math.floor(to / 3)); };
export const manhattan = (board: Board) => board.reduce((sum, tile) => sum + (tile ? wayOf(board, tile) : 0), 0);
/** 빈칸으로 옮길 수 있는 조각과 옮긴 뒤의 판 */
export function slides(board: Board): { tile: number; board: Board }[] {
  const at = board.indexOf(0), next = [at - 3, at + 3, ...(at % 3 ? [at - 1] : []), ...(at % 3 < 2 ? [at + 1] : [])].filter(i => i >= 0 && i < 9);
  return next.map(i => ({ tile: board[i], board: board.map((tile, k) => k === at ? board[i] : k === i ? 0 : tile) })).sort((a, b) => a.tile - b.tile);
}
/** f가 가장 작은 것이 늘 하나뿐인 판이면 그 차례를, 아니면 undefined */
export function slidePath(start: Board): { tile: number; board: Board }[] | undefined {
  const path: { tile: number; board: Board }[] = []; let now = start, before = '';
  while (manhattan(now)) { const able = slides(now).filter(({ board }) => board.join() !== before), low = Math.min(...able.map(({ board }) => manhattan(board))), best = able.filter(({ board }) => manhattan(board) === low); if (best.length !== 1 || low >= manhattan(now)) return undefined; before = now.join(); now = best[0].board; path.push(best[0]); }
  return path;
}
const goodBoard = (board: Board) => { const path = slidePath(board); return !!path && path.length > 3 && path.length < 7 && outOfPlace(board) < manhattan(board); };
export function randomBoard(random: Random): Board {
  for (;;) { let board = solvedBoard, before = 0; const times = between(random, 4, 6); for (let i = 0; i < times; i++) { const able = slides(board).filter(({ tile }) => tile !== before), next = able[Math.floor(random() * able.length)]; before = next.tile; board = next.board; } if (goodBoard(board)) return board; }
}
export const firstBoard: Board = [1, 2, 3, 4, 8, 0, 7, 6, 5];
export function boardSteps(start: Board): WalkStep[] {
  const path = slidePath(start)!, far = manhattan(start), out = outOfPlace(start), moved = [1, 2, 3, 4, 5, 6, 7, 8].filter(tile => wayOf(start, tile));
  let now = start;
  return [
    { now: '첫 번째 어림값', ask: '제자리에 없는 조각은 몇 개일까요?', ...numbered(out, [out + 1, 8 - out, out - 1, out + 2], '개'), told: `${moved.join(', ')}의 ${out}개입니다. 빈칸은 조각이 아니므로 세지 않습니다.`, why: () => '목표 판과 한 칸씩 견주세요. 빈칸은 세지 않습니다.' },
    { now: '두 번째 어림값', ask: '조각마다 제자리까지 가로세로로 몇 칸인지 모두 더하면?', ...numbered(far, [out, far + 1, far + 2, far - 1]), told: `${moved.map(tile => `${tile}번 ${wayOf(start, tile)}`).join(', ')}입니다. 모두 더하면 ${far}이고, 이것이 맨해튼 거리입니다.`, why: () => '비스듬히는 갈 수 없습니다. 조각마다 가로로 간 칸과 세로로 간 칸을 더하세요.' },
    ...path.map(({ tile, board }, i): WalkStep => { const able = slides(now), g = i + 1; now = board; return { now: `g = ${i}, h = ${manhattan(path[i - 1]?.board ?? start)}`, ask: '어느 조각을 옮긴 판의 f가 가장 작을까요?', ...listed(`${tile}번`, able.map(each => `${each.tile}번`)),
      told: `g는 ${g}, h는 ${manhattan(board)}이므로 f는 ${g + manhattan(board)}입니다.${manhattan(board) ? '' : ' h가 0이면 목표입니다.'}`, why: k => `${able[k].tile}번을 옮기면 h가 ${josa(String(manhattan(able[k].board)), '이', '가')} 되어 f는 ${g + manhattan(able[k].board)}입니다.` }; }),
  ];
}
