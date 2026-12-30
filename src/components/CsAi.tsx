import { useMemo, type ComponentType } from 'react';
import { blindSteps, depthOf, firstTree, randomTree, visits, type Blind, type Tree } from '../learning/cs/ai/engine/blind';
import { alphaBeta, firstFlat, firstPlain, firstTall, leavesOf, minimax, minimaxSteps, pruneAsks, randomFlat, randomPlain, randomTall, type Play } from '../learning/cs/ai/engine/game';
import { boardSteps, firstBoard, firstRoads, guided, manhattan, outOfPlace, placeName, randomBoard, randomRoads, roadAsks, slidePath, solvedBoard, spots, type Board } from '../learning/cs/ai/engine/informed';
import { firstJugs, firstRiver, firstSorting, jugSteps, measure, peas, randomJugs, randomRiver, randomSorting, riverPath, riverSteps, say, sortSteps } from '../learning/cs/ai/engine/world';
import { josa } from '../learning/cs/josa';
import { learnSims } from './CsAiLearn';
import { logicSims } from './CsAiLogic';
import { CsModes, CsWalk, useFresh } from './CsWalk';

function JugSim() {
  const { value: jugs, turn, fresh } = useFresh(firstJugs, () => randomJugs(Math.random)), steps = useMemo(() => jugSteps(jugs), [jugs]), path = useMemo(() => measure(jugs), [jugs]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${jugs.big}L 통과 ${jugs.small}L 통으로 ${jugs.goal}L를 잽니다. 상태는 두 통에 든 물을 (큰 통, 작은 통)으로 적은 것입니다. 행동을 할 때마다 상태가 어떻게 바뀌는지 맞혀 보세요.`}
    end={{ title: `${path.length}번 만에 ${jugs.goal}L를 쟀습니다`, text: '너비 우선 탐색으로 찾은 가장 짧은 차례입니다. 초기 상태에서 목표 상태까지 이어지는 행동의 차례를 해라고 합니다.' }}
    draw={at => { const now = at ? path[at - 1].to : [0, 0] as const, scale = 104 / jugs.big; return <><svg className="cs-net cs-jugs" viewBox="0 0 300 150" role="img" aria-label={`큰 통 ${now[0]}L, 작은 통 ${now[1]}L`}>
      {([['큰 통', 90, jugs.big, now[0]], ['작은 통', 210, jugs.small, now[1]]] as const).map(([name, x, size, has]) => <g key={name}><rect className="cs-water" x={x - 34} y={124 - has * scale} width="68" height={has * scale} /><path d={`M${x - 35} ${122 - size * scale}V124H${x + 35}V${122 - size * scale}`} /><text x={x} y={116} textAnchor="middle">{has}L</text><text x={x} y={143} textAnchor="middle" className="cs-small">{name} {size}L</text></g>)}</svg>
      <p className="cs-trail">{[[0, 0] as const, ...path.slice(0, at).map(({ to }) => to)].map(say).join(' → ')}</p></>; }} />;
}
function RiverSim() {
  const { value: river, turn, fresh } = useFresh(firstRiver, () => randomRiver(Math.random)), steps = useMemo(() => riverSteps(river), [river]), path = useMemo(() => riverPath(river), [river]), who = [...river.who, '농부'], bank = (state: number, side: number) => who.filter((_, i) => (state >> i & 1) === side);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`배에는 농부와 하나만 탈 수 있습니다. 농부가 없으면 ${josa(river.who[0], '은', '는')} ${josa(river.who[1], '을', '를')}, ${josa(river.who[1], '은', '는')} ${josa(river.who[2], '을', '를')} 먹습니다. 모두 건너편으로 옮기세요.`}
    end={{ title: '일곱 번 만에 모두 건넜습니다', text: '상태는 모두 16가지이고, 아무도 먹히지 않는 것은 10가지입니다. 탐색은 이 10가지 가운데에서 길을 찾습니다.' }}
    draw={at => { const { state } = path[at]; return <><div className="cs-banks">{['처음 쪽', '건너편'].map((name, side) => <section key={name} aria-label={name}><b>{name}</b><p>{bank(state, side).map(each => <span key={each} data-main={each === '농부' || undefined}>{each}</span>)}{!bank(state, side).length && <small>아무도 없음</small>}</p></section>)}</div>
      {at > 0 && <ol className="cs-log" aria-label="지나온 상태">{path.slice(1, at + 1).map(({ load, state: next }, i) => <li key={i}>{i + 1}. {load < 0 ? '혼자' : river.who[load]} · 처음 쪽에 {bank(next, 0).join(', ') || '아무도 없음'}</li>)}</ol>}</>; }} />;
}
function SortSim() {
  const { value: sorting, turn, fresh } = useFresh(firstSorting, () => randomSorting(Math.random)), steps = useMemo(() => sortSteps(sorting), [sorting]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${josa(sorting.machine.name, '을', '를')} 에이전트로 보고, 저마다 네 가지 가운데 무엇인지 가려내세요.`}
    end={{ title: `${sorting.machine.name}의 네 가지를 정했습니다`, text: '감지기로 환경을 알아내고, 행동기로 환경을 바꾸고, 성능 척도로 얼마나 잘했는지 잽니다.' }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">무엇</th><th scope="col">가려낸 것</th></tr></thead><tbody>{peas.map(([name, note], kind) => <tr key={name}><td><b>{name}</b><br /><small>{note}</small></td><td>{sorting.items.slice(0, at).filter(item => item.kind === kind).map(item => item.text).join(', ')}</td></tr>)}</tbody></table>} />;
}
const AgentSim = () => <CsModes all={[['jug', '물통으로 재기', JugSim], ['river', '강 건너기', RiverSim], ['sort', '에이전트 뜯어보기', SortSim]]} />;

/** 잎을 고르게 놓고 부모는 자식의 가운데에 둔다. */
function places(kids: readonly (readonly number[])[], left: number, right: number): number[] {
  const x: number[] = [], leaves: number[] = []; const walk = (node: number): void => { if (!kids[node].length) leaves.push(node); kids[node].forEach(walk); }; walk(0);
  const gap = (right - left) / leaves.length; leaves.forEach((node, i) => { x[node] = left + gap * (i + 0.5); });
  for (let node = kids.length - 1; node >= 0; node--) if (kids[node].length) x[node] = (x[kids[node][0]] + x[kids[node].at(-1)!]) / 2;
  return x;
}
function TreePicture({ tree, seen, now, limit }: { tree: Tree; seen: readonly number[]; now?: number; limit: number }) {
  const x = places(tree.kids, 0, 340), y = (node: number) => 24 + depthOf(tree, node) * 62, off = (node: number) => depthOf(tree, node) > limit || undefined;
  return <svg className="cs-net cs-ai" viewBox="0 0 340 172" role="img" aria-label={`방문한 노드: ${seen.map(node => tree.names[node]).join(', ')}. 목표는 ${tree.names[tree.goal]}`}>
    {tree.kids.map((list, node) => list.map(kid => <g key={kid} data-hidden={off(kid)}><line x1={x[node]} y1={y(node)} x2={x[kid]} y2={y(kid)} /></g>))}
    {tree.kids.map((_, node) => <g key={node} data-sure={seen.includes(node) || undefined} data-here={node === now || undefined} data-off={off(node)}>{node === tree.goal && <circle cx={x[node]} cy={y(node)} r="21" className="cs-ring" />}<circle cx={x[node]} cy={y(node)} r="16" /><text x={x[node]} y={y(node) + 5} textAnchor="middle">{tree.names[node]}</text></g>)}</svg>;
}
const blindRules: Record<Blind, string> = { bfs: '얕은 층부터 왼쪽에서 오른쪽으로 봅니다. 만든 노드는 큐에 넣고 먼저 넣은 것부터 꺼냅니다.', dfs: '한 길을 끝까지 내려갔다가 되돌아옵니다. 자식은 왼쪽부터 봅니다.', ids: '깊이 한계를 정해 두고 깊이 우선으로 봅니다. 목표가 없으면 한계를 1 늘려 처음부터 다시 합니다.' };
function blindSim(rule: Blind) {
  return function BlindSim() {
    const { value: tree, turn, fresh } = useFresh(firstTree, () => randomTree(Math.random)), steps = useMemo(() => blindSteps(tree, rule), [tree]), path = useMemo(() => visits(tree, rule), [tree]), count = (each: Blind) => visits(tree, each).length;
    return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${blindRules[rule]} 두 겹 동그라미 ${tree.names[tree.goal]}가 목표입니다.`}
      end={{ title: `${path.length}번 방문해 목표를 찾았습니다`, text: `같은 트리에서 너비 우선은 ${count('bfs')}번, 깊이 우선은 ${count('dfs')}번, 반복 깊이 심화는 되풀이까지 세어 ${count('ids')}번 방문합니다.` }}
      draw={at => { const { limit, wait, node } = path[at], seen = path.slice(0, at + 1).filter(each => each.limit === limit).map(each => each.node); return <><TreePicture tree={tree} seen={seen} now={node} limit={limit} />
        {rule === 'ids' && <p className="cs-rules"><b data-now>깊이 한계 {limit}</b></p>}<p className="cs-waits"><span>열린 목록</span>{wait.length ? wait.map(each => tree.names[each]).sort().map(name => <b key={name}>{name}</b>) : <small>비어 있음</small>}</p>
        <p className="cs-trail">방문한 차례: {seen.map(each => tree.names[each]).join(' ')}</p></>; }} />;
  };
}
const BlindSims = () => <CsModes all={[['bfs', '너비 우선', BfsSim], ['dfs', '깊이 우선', DfsSim], ['ids', '반복 깊이 심화', IdsSim]]} />;
const BfsSim = blindSim('bfs'), DfsSim = blindSim('dfs'), IdsSim = blindSim('ids');

function roadSim(rule: 'astar' | 'greedy') {
  return function RoadSim() {
    const { value: map, turn, fresh } = useFresh(firstRoads, () => randomRoads(Math.random)), asks = useMemo(() => roadAsks(map, rule), [map]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), { turns, path, cost } = useMemo(() => guided(map, rule), [map]), star = useMemo(() => guided(map, 'astar'), [map]), wide = useMemo(() => guided(map, 'cost'), [map]);
    return <CsWalk key={turn} steps={steps} fresh={fresh} rule={rule === 'astar' ? 'S에서 G까지 가장 짧은 길을 찾습니다. 온 거리 g와 어림값 h를 더한 f가 가장 작은 노드부터 펼칩니다.' : 'S에서 G까지 갑니다. 지금까지 온 거리는 보지 않고, 어림값 h가 가장 작은 노드부터 펼칩니다.'}
      end={{ title: `길이 ${cost}인 길을 찾았습니다`, text: rule === 'astar' ? `노드 ${turns.length}개를 꺼냈습니다. h를 쓰지 않는 균일 비용 탐색은 ${wide.turns.length}개를 꺼냅니다. 찾은 길의 길이는 같습니다.` : `노드 ${turns.length}개만 꺼냈지만 가장 짧은 길은 ${star.cost}입니다. 빨라도 최적이 아닐 수 있습니다.` }}
      draw={at => { const { turn: count, hide } = asks[Math.min(at, asks.length - 1)], open = turns[count]?.open ?? [], closed = turns.slice(0, count).map(each => each.pick.node), on = count >= turns.length ? path : [];
        return <><svg className="cs-net cs-ai" viewBox="0 0 344 192" role="img" aria-label={`펼친 노드: ${closed.map(placeName).join(', ')}`}>{map.roads.map(([a, b, long]) => { const [, ax, ay] = spots[a], [, bx, by] = spots[b], used = on.some((node, i) => i > 0 && [node, on[i - 1]].sort((p, q) => p - q).join() === `${a},${b}`); return <g key={`${a}${b}`} data-used={used || undefined}><line x1={ax} y1={ay} x2={bx} y2={by} /><text x={(ax + bx) / 2} y={(ay + by) / 2 + 5} textAnchor="middle" className="cs-cost">{long}</text></g>; })}
          {spots.map(([name, x, y], node) => <g key={name} data-sure={closed.includes(node) || undefined} data-wait={open.some(each => each.node === node) || undefined}><circle cx={x} cy={y} r="16" /><text x={x} y={y + 5} textAnchor="middle">{name}</text><text x={x} y={y > 120 ? y + 32 : y - 21} textAnchor="middle" className="cs-port">h {map.far[node]}</text></g>)}</svg>
          {open.length > 0 ? <table className="cs-grid cs-open"><caption>열린 목록</caption><thead><tr><th scope="col">노드</th>{(rule === 'astar' ? ['g', 'h', 'f'] : ['h']).map(head => <th key={head} scope="col">{head}</th>)}</tr></thead><tbody>{[...open].sort((a, b) => a.node - b.node).map(({ node, g, f }) => <tr key={node}><td>{placeName(node)}</td>{rule === 'astar' && <td>{node === hide ? '?' : g}</td>}<td>{map.far[node]}</td>{rule === 'astar' && <td>{node === hide ? '?' : f}</td>}</tr>)}</tbody></table> : <p className="cs-trail">{path.map(placeName).join(' → ')}</p>}</>; }} />;
  };
}
const Tiles = ({ board, name, moved }: { board: Board; name: string; moved?: number }) => <figure className="cs-tiles"><figcaption>{name}</figcaption><div>{board.map((tile, i) => <span key={i} data-empty={!tile || undefined} data-right={tile > 0 && tile === solvedBoard[i] || undefined} data-now={tile > 0 && tile === moved || undefined}>{tile || ''}</span>)}</div></figure>;
function BoardSim() {
  const { value: start, turn, fresh } = useFresh(firstBoard, () => randomBoard(Math.random)), steps = useMemo(() => boardSteps(start), [start]), path = useMemo(() => slidePath(start)!, [start]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="조각을 빈칸으로 한 칸씩 밀어 목표 판을 만듭니다. 먼저 어림값 두 가지를 구하고, 그다음은 맨해튼 거리를 h로 써서 옮길 조각을 고르세요."
    end={{ title: `${path.length}번 만에 맞추었습니다`, text: `처음 판의 맨해튼 거리가 ${manhattan(start)}, 제자리에 없는 조각이 ${outOfPlace(start)}개였습니다. 둘 다 실제로 민 ${path.length}번보다 크지 않으므로 허용적입니다.` }}
    draw={at => { const g = Math.max(0, at - 2), board = g ? path[g - 1].board : start; return <><div className="cs-boards"><Tiles board={board} name="지금" moved={g ? path[g - 1].tile : undefined} /><Tiles board={solvedBoard} name="목표" /></div>
      {at > 1 && <p className="cs-rules"><b>g {g}</b><b>h {manhattan(board)}</b><b data-now>f {g + manhattan(board)}</b></p>}</>; }} />;
}
const InformedSim = () => <CsModes all={[['astar', 'A*로 길 찾기', StarSim], ['greedy', '어림값만 보기', GreedySim], ['board', '퍼즐의 어림값', BoardSim]]} />;
const StarSim = roadSim('astar'), GreedySim = roadSim('greedy');

/** 네모는 MAX, 동그라미는 MIN이다. */
function GameTree({ root, values, gone, now, seen }: { root: Play; values: ReadonlyMap<Play, number | '?'>; gone: readonly Play[]; now?: Play; seen?: readonly Play[] }) {
  const all: { node: Play; deep: number; up?: number }[] = [{ node: root, deep: 0 }]; for (let i = 0; i < all.length; i++) for (const kid of all[i].node.kids) all.push({ node: kid, deep: all[i].deep + 1, up: i });
  const x = places(all.map((_, i) => all.flatMap((each, k) => each.up === i ? [k] : [])), 38, 344), last = all.at(-1)!.deep, y = (deep: number) => 24 + deep * 60, cut = (i: number): boolean => gone.includes(all[i].node) || all[i].up !== undefined && cut(all[i].up!);
  return <svg className="cs-net cs-ai cs-game" viewBox={`0 0 344 ${48 + last * 60}`} role="img" aria-label={all.filter(({ node }) => values.has(node)).map(({ node }) => `${node.name} ${values.get(node)}`).join(', ') || '아직 정한 값이 없음'}>
    {Array.from({ length: last }, (_, deep) => <text key={deep} x="2" y={y(deep) + 4} className="cs-small">{deep % 2 ? 'MIN' : 'MAX'}</text>)}
    {all.map(({ up, deep }, i) => up !== undefined && <g key={i} data-hidden={cut(i) || undefined}><line x1={x[up]} y1={y(deep - 1)} x2={x[i]} y2={y(deep)} />{gone.includes(all[i].node) && <path className="cs-snip" d={`M${(x[up] + x[i]) / 2 - 7} ${y(deep) - 24}l14 -12`} />}</g>)}
    {all.map(({ node, deep }, i) => node.kids.length ? <g key={i} data-here={node === now || undefined} data-off={cut(i) || undefined}>{deep % 2 ? <circle cx={x[i]} cy={y(deep)} r="17" /> : <rect x={x[i] - 17} y={y(deep) - 16} width="34" height="32" rx="4" />}<text x={x[i]} y={y(deep) + 5} textAnchor="middle">{node.name}</text>{values.has(node) && <text x={x[i] + 21} y={y(deep) - 6} className="cs-ratio">{values.get(node)}</text>}</g>
      : <g key={i} data-off={cut(i) || undefined} data-seen={seen?.includes(node) || undefined}><circle cx={x[i]} cy={y(deep)} r="14" className="cs-leaf" /><text x={x[i]} y={y(deep) + 5} textAnchor="middle">{node.value}</text></g>)}</svg>;
}
function MinimaxSim() {
  const { value: root, turn, fresh } = useFresh(firstPlain, () => randomPlain(Math.random)), steps = useMemo(() => minimaxSteps(root), [root]), order = useMemo(() => { const list: { node: Play; max: boolean }[] = [], walk = (node: Play, max: boolean) => { if (!node.kids.length) return; node.kids.forEach(kid => walk(kid, !max)); list.push({ node, max }); }; walk(root, true); return list; }, [root]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="맨 아래의 값은 나에게 얼마나 좋은지를 적은 것입니다. 네모는 나(MAX), 동그라미는 상대(MIN)의 차례입니다. 아래에서부터 값을 정해 올리세요."
    end={{ title: `뿌리의 값은 ${minimax(root)}입니다`, text: '둘 다 가장 잘 두면 내가 얻는 값입니다. 나는 이 값이 올라온 쪽의 수를 둡니다.' }}
    draw={at => <GameTree root={root} values={new Map(order.slice(0, at).map(({ node, max }) => [node, minimax(node, max)]))} gone={[]} now={order[at]?.node} />} />;
}
function pruneSim(first: Play, make: (random: () => number) => Play) {
  return function PruneSim() {
    const { value: root, turn, fresh } = useFresh(first, () => make(Math.random)), asks = useMemo(() => pruneAsks(root), [root]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), { looks, skipped, value } = useMemo(() => alphaBeta(root), [root]), left = skipped.flatMap(leavesOf).length, whole = leavesOf(root).length;
    return <CsWalk key={turn} steps={steps} fresh={fresh} rule="왼쪽부터 하나씩 봅니다. 더 보아도 위에서 고를 일이 없으면 남은 자식을 자릅니다. 알파는 MAX가, 베타는 MIN이 지금까지 확보한 값입니다."
      end={{ title: `단말 ${whole}개 가운데 ${left}개를 건너뛰었습니다`, text: `뿌리의 값은 ${value}이고, 모두 보는 미니맥스와 같습니다. 좋은 수를 먼저 볼수록 더 많이 자릅니다.` }}
      draw={at => { const ask = asks[at], done = ask ? looks.slice(0, ask.seen) : looks, here = ask && done.at(-1)!, values = new Map<Play, number | '?'>(done.map(look => [look.node, look.value])), gone = done.filter(look => look.cut && look !== here).flatMap(look => look.left); if (ask?.asking) values.set(ask.asking, '?');
        const show = (bar: number) => Number.isFinite(bar) ? bar : '없음'; return <><GameTree root={root} values={values} gone={gone} now={here?.node} seen={done.map(look => look.kid).filter(kid => !kid.kids.length)} />{here && here.node !== root && <p className="cs-rules"><b data-now={!here.max || undefined}>알파 {show(here.alpha)}</b><b data-now={here.max || undefined}>베타 {show(here.max ? here.beta : Infinity)}</b></p>}<p className="exam-note">색을 칠한 단말이 지금까지 본 것입니다.</p></>; }} />;
  };
}
const FlatSim = pruneSim(firstFlat, randomFlat), TallSim = pruneSim(firstTall, randomTall);
const GameSim = () => <CsModes all={[['minimax', '미니맥스', MinimaxSim], ['flat', '알파로 자르기', FlatSim], ['tall', '알파와 베타', TallSim]]} />;

export const csSims: Record<string, ComponentType> = { 'AI-01': AgentSim, 'AI-02': BlindSims, 'AI-03': InformedSim, 'AI-04': GameSim, ...logicSims, ...learnSims };
