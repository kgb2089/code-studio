import { useMemo, type ComponentType, type ReactNode } from 'react';
import { josa } from '../learning/cs/josa';
import { chromatic, connected, degree, firstFull, firstPaint, firstPlane, firstStroke, firstTwin, fullSteps, greedy, imageOf, kidsOf, letter, leavesOf, oddOnes, paintSteps, planes, planeSteps, randomFull, randomPaint, randomPlane, randomStroke, randomTwin, strokeSteps, trailOf, twinOrder, twinSteps, type Edge, type Net } from '../learning/cs/dm/engine/graph';
import { arrowSteps, both, braces, claims, claimSteps, either, firstArrows, firstClaim, firstPair, firstRecur, minus, pairSteps, randomArrows, randomClaim, randomPair, randomRecur, recurSteps, shiftOf, sortings, valuesOf } from '../learning/cs/dm/engine/logic';
import { classSteps, closure, covers, firstClasses, firstOrder, firstPaths, firstRelation, greatest, groupsOf, levelOf, maximal, minimal, orders, orderSteps, pairsOf, randomClasses, randomOrder, randomPaths, randomRelation, relationKind, relationKinds, relationSteps, warshall, warshallSteps, type Matrix } from '../learning/cs/dm/engine/relation';
import { modes, SortSim } from './CsSort';
import { CsWalk, useFresh } from './CsWalk';

const Tip = ({ id }: { id: string }) => <defs><marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="cs-tip" /></marker></defs>;
/** 두 점 사이를, 점의 둘레에서 시작하고 끝나게 줄인다. */
function cut([ax, ay]: Edge, [bx, by]: Edge, from: number, to = from, side = 0) { const far = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / far, uy = (by - ay) / far; return { x1: ax + ux * from - uy * side, y1: ay + uy * from + ux * side, x2: bx - ux * to - uy * side, y2: by - uy * to + ux * side }; }

const zones = [[[68, 98], [106, 84], [62, 130], [100, 126], [98, 164]], [[170, 70], [170, 104], [170, 138], [170, 160]], [[272, 98], [234, 84], [278, 130], [240, 126], [242, 164]]] as const;
function SetSim() {
  const { value: it, turn, fresh } = useFresh(firstPair, () => randomPair(Math.random)), steps = useMemo(() => pairSteps(it), [it]), parts = [minus(it.a, it.b), both(it), minus(it.b, it.a)], lit = [[], [1], [0, 1, 2], [0], [0, 2], [], []];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`A = ${braces(it.a)}, B = ${braces(it.b)}입니다. 왼쪽 원이 A, 오른쪽 원이 B입니다.`} end={{ title: '여섯 가지를 셌습니다', text: `A ∪ B = ${braces(either(it))}입니다. 합집합의 크기는 두 크기를 더하고 겹친 것을 한 번 빼면 됩니다.` }}
    draw={at => <><svg className="cs-net cs-ai cs-venn" viewBox="0 0 340 200" role="img" aria-label={`A에만 ${braces(parts[0])}, 둘 다 ${braces(parts[1])}, B에만 ${braces(parts[2])}`}><circle cx="124" cy="112" r="82" /><circle cx="216" cy="112" r="82" /><text x="34" y="34" className="cs-name">A</text><text x="296" y="34" className="cs-name">B</text>
      {parts.map((list, part) => list.map((value, i) => { const [x, y] = zones[part][i]; return <g key={value} data-lit={lit[at].includes(part) || undefined}><circle cx={x} cy={y} r="14" className="cs-item" /><text x={x} y={y + 5} textAnchor="middle">{value}</text></g>; }))}</svg><p className="cs-trail">{at ? steps[at - 1].told : '원 두 개가 겹친 곳이 교집합입니다.'}</p></>} />;
}
function ArrowSim() {
  const { value: list, turn, fresh } = useFresh(firstArrows, () => randomArrows(Math.random)), steps = useMemo(() => arrowSteps(list), [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="왼쪽이 정의역, 오른쪽이 공역입니다. 화살표를 보고 어떤 짝인지 가립니다." end={{ title: '다섯 그림을 가렸습니다', text: '왼쪽에서는 화살표가 꼭 하나씩 나가는지, 오른쪽에서는 겹치거나 남는 점이 있는지 봅니다. 전단사일 때만 화살표를 거꾸로 돌려도 함수입니다.' }}
    draw={at => { const now = Math.min(at, list.length - 1), { to, size } = list[now], left = (i: number): Edge => [84, 100 + (i - (to.length - 1) / 2) * 46], right = (i: number): Edge => [256, 100 + (i - (size - 1) / 2) * 46]; return <><svg className="cs-net cs-ai cs-plan" viewBox="0 0 340 200" role="img" aria-label={to.map((each, i) => `${i + 1}에서 ${each.map(one => 'abcd'[one]).join('와 ') || '없음'}`).join(', ')}><Tip id="cs-map-tip" />
      {to.flatMap((each, i) => each.map(one => <line key={`${i}${one}`} {...cut(left(i), right(one), 18, 20)} markerEnd="url(#cs-map-tip)" />))}
      {to.map((_, i) => { const [x, y] = left(i); return <g key={i}><circle cx={x} cy={y} r="16" /><text x={x} y={y + 5} textAnchor="middle">{i + 1}</text></g>; })}{Array.from({ length: size }, (_, i) => { const [x, y] = right(i); return <g key={i}><circle cx={x} cy={y} r="16" /><text x={x} y={y + 5} textAnchor="middle">{'abcd'[i]}</text></g>; })}</svg><p className="exam-note">{now + 1}번째 그림 / {list.length}</p></>; }} />;
}
const SetSims = modes([['set', '집합의 연산', SetSim], ['map', '함수 가리기', ArrowSim]]);
const ProofSims = modes([['turn', '역, 이, 대우', () => <SortSim sorting={sortings.turns} rule="처음 문장을 바꾸었습니다. 자리를 바꾸었는지, 부정했는지 두 가지만 보세요." end={{ title: '여섯 문장을 나누었습니다', text: '처음 문장과 언제나 함께 참인 것은 대우뿐입니다. 역과 이는 서로 대우라서 둘끼리 함께 갑니다.' }} />],
  ['law', '동치 법칙', () => <SortSim sorting={sortings.laws} rule="왼쪽 식을 오른쪽 식으로 바꿀 때 쓴 법칙을 고릅니다." end={{ title: '여섯 식을 나누었습니다', text: '법칙은 양쪽으로 모두 쓸 수 있습니다. 헷갈리면 진리표로 두 식의 값을 견주어 보세요.' }} />],
  ['proof', '증명 방법', () => <SortSim sorting={sortings.proofs} rule="무엇에서 시작해 무엇에 이르는지 보고 증명하는 방법을 고릅니다." end={{ title: '여섯 증명을 나누었습니다', text: '결론을 부정한 데서 시작했다면 대우나 모순입니다. 가정의 부정에 이르면 대우, 다른 모순을 찾으면 모순 증명입니다.' }} />]]);

/** 같은 것이 잇달아 나오지 않게 고른다. */
function another(first: number, make: (random: () => number) => number) { let last = first; return () => { let next = last; while (next === last) next = make(Math.random); return last = next; }; }
const nextClaim = another(firstClaim, randomClaim), nextPlane = another(firstPlane, randomPlane);
function ClaimSim() {
  const { value: which, turn, fresh } = useFresh(firstClaim, nextClaim), steps = useMemo(() => claimSteps(which), [which]), { left, right, hypo, adds, next, total } = claims[which];
  const lines = [['n = 1', `양쪽이 모두 ${total(1)}`], ['n = k', hypo], ['양쪽에 더하기', `+ ${adds[0]}`], ['n = k + 1', `오른쪽 = ${next[0]}`], ['결론', '모든 자연수 n에 대해 참']];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`보일 것: ${left} = ${right}`} end={{ title: '증명을 마쳤습니다', text: '귀납 가정을 쓴 곳은 셋째 걸음입니다. 왼쪽의 긴 합을 짧은 식으로 바꾸어 준 것이 바로 가정입니다.' }}
    draw={at => <table className="cs-grid"><tbody>{lines.map(([name, text], i) => <tr key={name} data-lit={i === at || undefined}><th scope="row">{name}</th><td>{i < at ? text : '?'}</td></tr>)}</tbody></table>} />;
}
function RecurSim() {
  const { value: it, turn, fresh } = useFresh(firstRecur, () => randomRecur(Math.random)), steps = useMemo(() => recurSteps(it), [it]), list = valuesOf(it, 5), shift = shiftOf(it), rule = `${it.first + shift} × ${it.times}ⁿ⁻¹ − ${shift}`;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`a(1) = ${it.first}, a(n) = ${it.times} × a(n − 1) + ${it.plus}입니다. 몇 개를 구한 뒤 일반항을 찾습니다.`} end={{ title: `a(n) = ${rule}`, text: `양쪽에 ${josa(String(shift), '을', '를')} 더하면 a(n) + ${shift} = ${it.times} × (a(n − 1) + ${shift})이 됩니다. 곱하기만 남기는 것이 이 방법의 핵심입니다.` }}
    draw={at => <><table className="cs-grid"><thead><tr><th scope="col">n</th><th scope="col">a(n)</th><th scope="col">{at > 3 ? `a(n) + ${shift}` : '더한 값'}</th></tr></thead><tbody>{list.map((value, i) => { const known = i <= at && i < 4 || at > 5; return <tr key={i} data-lit={i === at + 1 && at < 3 || at === 5 && i === 4 || undefined}><td>{i + 1}</td><td><b>{known ? value : '?'}</b></td><td>{known && at > 3 ? value + shift : '?'}</td></tr>; })}</tbody></table>{at > 4 && <p className="cs-trail">일반항 · a(n) = {rule}</p>}</>} />;
}
const InductSims = modes([['claim', '귀납법 따라가기', ClaimSim], ['recur', '재귀식 풀기', RecurSim]]);

const corner: readonly Edge[] = [[70, 52], [230, 52], [230, 172], [70, 172]];
/** 방향 그래프. 고리는 바깥쪽에 그린다. */
function Digraph({ matrix, added, here }: { matrix: Matrix; added?: Matrix; here?: number }) {
  return <svg className="cs-net cs-ai cs-plan cs-loops" viewBox="0 0 300 224" role="img" aria-label={`화살표 ${pairsOf(matrix).map(([a, b]) => `${a}에서 ${b}`).join(', ')}`}><Tip id="cs-rel-tip" />
    {pairsOf(matrix).map(([a, b]) => { const fresh = added && !added[a - 1][b - 1], [x, y] = corner[a - 1], out = x < 150 ? -1 : 1, up = y < 110 ? -1 : 1; return <g key={`${a}${b}`} data-used={fresh || undefined}>{a === b ? <path d={`M${x + out * 15} ${y - up * 4}C${x + out * 46} ${y - up * 8} ${x + out * 30} ${y + up * 42} ${x + out * 3} ${y + up * 19}`} markerEnd="url(#cs-rel-tip)" /> : <line {...cut(corner[a - 1], corner[b - 1], 18, 20, matrix[b - 1][a - 1] ? 6 : 0)} markerEnd="url(#cs-rel-tip)" />}</g>; })}
    {corner.map(([x, y], i) => <g key={i} data-here={here === i || undefined}><circle cx={x} cy={y} r="16" /><text x={x} y={y + 5} textAnchor="middle">{i + 1}</text></g>)}</svg>;
}
const Board = ({ matrix, lit, old }: { matrix: Matrix; lit?(a: number, b: number): boolean; old?: Matrix }) => <table className="cs-grid cs-matrix"><thead><tr><th scope="col" aria-label="앞 \ 뒤" />{matrix.map((_, b) => <th key={b} scope="col">{b + 1}</th>)}</tr></thead><tbody>{matrix.map((row, a) => <tr key={a}><th scope="row">{a + 1}</th>{row.map((on, b) => <td key={b} data-on={on || undefined} data-new={old && on && !old[a][b] || undefined} data-look={lit?.(a, b) || undefined}>{on ? 1 : 0}</td>)}</tr>)}</tbody></table>;
function NatureSim() {
  const { value: matrix, turn, fresh } = useFresh(firstRelation, () => randomRelation(Math.random)), steps = useMemo(() => relationSteps(matrix), [matrix]), kind = relationKind(matrix), names = ['반사', '대칭', '반대칭', '추이'];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="집합 {1, 2, 3, 4} 위의 관계입니다. 행이 앞, 열이 뒤입니다. 행렬과 그림을 함께 보며 성질을 가립니다." end={{ title: kind === 2 ? '동치도 순서도 아닙니다' : `${relationKinds[kind]}입니다`, text: '성질은 모든 곳에서 지켜야 합니다. 어긴 곳을 하나만 찾아도 그 성질은 없습니다.' }}
    draw={at => <><div className="cs-pair"><Board matrix={matrix} lit={at === 0 ? (a, b) => a === b : undefined} /><Digraph matrix={matrix} /></div><p className="cs-trail">{at ? names.slice(0, at).map((name, i) => `${name} ${steps[i].options[steps[i].right].label === '그렇다' ? '○' : '×'}`).join(' · ') : '대각선부터 보세요.'}</p></>} />;
}
function WarshallSim() {
  const { value: matrix, turn, fresh } = useFresh(firstPaths, () => randomPaths(Math.random)), steps = useMemo(() => warshallSteps(matrix), [matrix]), list = useMemo(() => warshall(matrix), [matrix]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="거쳐 가도 되는 점을 1번부터 하나씩 늘립니다. 그 점으로 들어오는 것과 나가는 것을 모두 이으세요." end={{ title: `추이 폐쇄는 순서쌍 ${pairsOf(closure(matrix)).length}개입니다`, text: '앞에서 더한 짝도 다음 걸음에서 함께 씁니다. 그래서 네 번만 돌아도 아무리 긴 길까지 모두 찾습니다.' }}
    draw={at => { const step = Math.min(at, 4), now = list[step], old = step ? list[step - 1] : undefined; return <><div className="cs-pair"><Board matrix={now} old={old} lit={at < 4 ? (a, b) => a === at || b === at : undefined} /><Digraph matrix={now} added={old} here={at < 4 ? at : undefined} /></div><p className="cs-trail">{at < 4 ? `테두리를 두른 ${at + 1}행과 ${at + 1}열을 보세요.` : '더할 것이 없습니다.'}{step > 0 && ' 색칠한 칸이 방금 더한 것입니다.'}</p></>; }} />;
}
const RelateSims = modes([['nature', '성질 가리기', NatureSim], ['warshall', '추이 폐쇄 구하기', WarshallSim]]);

function ClassSim() {
  const { value: it, turn, fresh } = useFresh(firstClasses, () => randomClasses(Math.random)), steps = useMemo(() => classSteps(it), [it]), groups = groupsOf(it);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`집합 ${braces(it.list)}에서 “${josa(String(it.by), '으로', '로')} 나눈 나머지가 같다”로 묶습니다.`} end={{ title: `${groups.length}개의 묶음으로 나누었습니다`, text: '동치 관계는 집합을 겹치지도 빠지지도 않게 나눕니다. 거꾸로 묶음을 먼저 나누어도 동치 관계가 하나 정해집니다.' }}
    draw={at => { const left = groups.slice(at).flat().sort((a, b) => a - b); return <><div className="cs-teams">{groups.map((group, i) => <p key={group[0]} data-main={i === at || undefined}><small>[{group[0]}]</small>{i < at ? group.map(value => <b key={value} data-color={i}>{value}</b>) : <span>?</span>}</p>)}</div><p className="cs-trail">{left.length ? `아직 묶지 않은 수 · ${left.join(', ')}` : '모두 묶었습니다.'}</p></>; }} />;
}
function OrderSim() {
  const { value: it, turn, fresh } = useFresh(firstOrder, () => randomOrder(Math.random)), steps = useMemo(() => orderSteps(it), [it]), list = orders[it.which], most = greatest(list);
  const place = useMemo(() => { const levels = list.map(value => levelOf(list, value)), high = Math.max(...levels); return list.map((_, i): Edge => { const row = levels.flatMap((level, at) => level === levels[i] ? [at] : []); return [170 + (row.indexOf(i) - (row.length - 1) / 2) * 92, 204 - levels[i] * (176 / high)]; }); }, [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`집합 ${braces(list)}에 약수 관계로 순서를 주고 하세 도표로 그렸습니다. 아래의 수는 선으로 이어진 위의 수를 나누어떨어지게 합니다.`} end={{ title: most === undefined ? '최대 원소가 없는 순서입니다' : `최대 원소는 ${most}입니다`, text: '극대 원소가 하나뿐이면 여기서는 그것이 최대 원소입니다. 최소 상계와 최대 하계는 집합 안에 있는 것에서만 찾습니다.' }}
    draw={at => { const glow = at === 1 ? maximal(list) : at === 2 ? minimal(list) : at === 3 && most !== undefined ? [most] : at > 2 ? it.pair : []; return <svg className="cs-net cs-ai cs-plan" viewBox="0 0 340 232" role="img" aria-label={`선: ${covers(list).map(([a, b]) => `${josa(String(a), '과', '와')} ${b}`).join(', ')}`}>
      {covers(list).map(([a, b]) => <line key={`${a}-${b}`} {...cut(place[list.indexOf(a)], place[list.indexOf(b)], 17)} />)}{list.map((value, i) => { const [x, y] = place[i]; return <g key={value} data-lit={glow.includes(value) || undefined}><circle cx={x} cy={y} r="17" /><text x={x} y={y + 5} textAnchor="middle">{value}</text></g>; })}</svg>; }} />;
}
const OrderSims = modes([['class', '동치류로 묶기', ClassSim], ['hasse', '하세 도표 읽기', OrderSim]]);

/** 정점과 간선을 그린다. */
function Graph({ net, at, name = letter, label, paint, lit, here, used, wide = 216 }: { net: Net; at: readonly Edge[]; name?(i: number): string; label?(i: number): ReactNode; paint?(i: number): number | undefined; lit?(i: number): boolean; here?(i: number): boolean; used?(a: number, b: number): boolean; wide?: number }) {
  return <svg className="cs-net cs-ai cs-graph" viewBox={`0 0 340 ${wide}`} role="img" aria-label={`간선: ${net.edges.map(([a, b]) => `${name(a)}${name(b)}`).join(', ')}`}>{net.edges.map(([a, b]) => <g key={`${a}-${b}`} data-used={used?.(a, b) || undefined}><line {...cut(at[a], at[b], 15)} /></g>)}
    {at.map(([x, y], i) => <g key={i} data-lit={lit?.(i) || undefined} data-here={here?.(i) || undefined} data-paint={paint?.(i)}><circle cx={x} cy={y} r="15" /><text x={x} y={y + 5} textAnchor="middle">{name(i)}</text>{label && <text x={x + (x < 120 ? -20 : 20)} y={y + (y < 40 ? 0 : 5)} textAnchor={x < 120 ? 'end' : 'start'} className="cs-cost">{label(i)}</text>}</g>)}</svg>;
}
const five: readonly Edge[] = [[170, 26], [276, 96], [236, 192], [104, 192], [64, 96]], six: readonly Edge[] = [[110, 26], [230, 26], [292, 108], [230, 190], [110, 190], [48, 108]];
function StrokeSim() {
  const { value: net, turn, fresh } = useFresh(firstStroke, () => randomStroke(Math.random)), steps = useMemo(() => strokeSteps(net), [net]), odd = oddOnes(net), trail = trailOf(net);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="붓을 떼지 않고 모든 선을 한 번씩 그릴 수 있을까요? 정점에 붙은 선의 수만 세어도 알 수 있습니다." end={{ title: trail ? odd.length ? '홀수인 두 점을 잇는 오일러 경로입니다' : '어디서 시작해도 되는 오일러 회로입니다' : '한붓으로 그릴 수 없습니다', text: '지나가는 정점에서는 들어오는 선과 나가는 선이 짝을 이룹니다. 짝이 맞지 않는 정점은 시작이나 끝이어야 합니다.' }}
    draw={at => <><Graph net={net} at={five} label={at > 1 ? i => degree(net, i) : undefined} lit={i => at > 1 && odd.includes(i)} used={() => at > 3 && !!trail} /><p className="cs-trail">{at > 3 && trail ? `그린 차례 · ${trail.map(letter).join(' → ')}` : at > 1 ? '정점 옆의 수가 차수입니다. 색칠한 정점의 차수가 홀수입니다.' : connected(net) ? '모두 이어져 있습니다. 정점마다 선을 세어 보세요.' : ''}</p></>} />;
}
const EulerSims = modes([['stroke', '한붓그리기', StrokeSim], ['walk', '오일러와 해밀턴', () => <SortSim sorting={sortings.walks} rule="한 번씩 지나야 하는 것이 정점인지 간선인지, 처음으로 돌아오는지 보고 고릅니다." end={{ title: '여섯 가지 길을 나누었습니다', text: '선을 모두 지나면 오일러, 점을 모두 지나면 해밀턴입니다. 처음으로 돌아오면 회로입니다.' }} />]]);

function TwinSim() {
  const { value: twin, turn, fresh } = useFresh(firstTwin, () => randomTwin(Math.random)), steps = useMemo(() => twinSteps(twin), [twin]), order = twinOrder(twin), image = imageOf(twin), small = (i: number) => 'abcdef'[i];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="G와 H는 동형입니다. 차수와 이웃의 차수를 견주어 G의 정점마다 H의 짝을 찾으세요." end={{ title: '동형임을 보였습니다', text: `짝지은 대로 G의 간선 ${twin.net.edges.length}개를 옮기면 H의 간선과 꼭 같습니다. 차수가 같다는 것만으로는 부족하고, 이렇게 대응을 찾아야 합니다.` }}
    draw={at => { const known = at > steps.length - 1 ? order : order.slice(0, Math.max(0, at - 1)), found = (i: number) => known.includes(i) ? known.at(-1) === i ? 1 : 0 : undefined, from = (i: number) => twin.map.indexOf(i); return <><div className="cs-pair"><figure><figcaption>G</figcaption><Graph net={twin.net} at={six} name={small} paint={found} here={i => at > 0 && order[at - 1] === i} /></figure><figure><figcaption>H</figcaption><Graph net={image} at={six} name={i => String(i + 1)} paint={i => found(from(i))} label={i => known.includes(from(i)) ? small(from(i)) : ''} /></figure></div><p className="cs-trail">{known.length ? `짝 · ${known.map(i => `${small(i)} → ${twin.map[i] + 1}`).join(', ')}` : '아직 짝지은 것이 없습니다.'}</p></>; }} />;
}
function PlaneSim() {
  const { value: which, turn, fresh } = useFresh(firstPlane, nextPlane), steps = useMemo(() => planeSteps(which), [which]), it = planes[which];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${it.name}입니다. 선이 겹치지 않게 고쳐 그릴 수 있는지 간선의 수로 따져 봅니다.`} end={{ title: it.flat ? '평면 그래프입니다' : '평면 그래프가 아닙니다', text: it.flat ? `${it.how} 겹치지 않는 그림이 하나라도 있으면 평면 그래프입니다.` : '간선이 한도를 넘거나, K₅나 K₃,₃을 늘인 것이 들어 있으면 아무리 고쳐 그려도 겹칩니다.' }}
    draw={at => <><Graph net={it.net} at={at > 3 && it.flat ? it.flat : it.drawn} wide={204} /><p className="cs-trail">{[`정점 ${it.net.size}`, at > 0 && `간선 ${it.net.edges.length}`, at > 1 && steps[1].options[steps[1].right].label === '있다' && '삼각형 있음', at > 1 && steps[1].options[steps[1].right].label === '없다' && '삼각형 없음', at > 2 && `한도 ${steps[2].options[steps[2].right].label}`, at > 4 && it.flat && `면 ${2 - it.net.size + it.net.edges.length}`].filter(Boolean).join(' · ')}{at > 3 && it.flat && ' (겹치지 않게 고쳐 그렸습니다)'}</p></>} />;
}
const PlaneSims = modes([['twin', '짝 맞추기', TwinSim], ['plane', '평면에 그리기', PlaneSim]]);

function PaintSim() {
  const { value: net, turn, fresh } = useFresh(firstPaint, () => randomPaint(Math.random)), steps = useMemo(() => paintSteps(net), [net]), colors = greedy(net), used = Math.max(...colors), least = chromatic(net);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="A부터 차례로 칠합니다. 이미 칠한 이웃이 쓰지 않은 색 가운데 번호가 가장 작은 것을 줍니다. A는 1번입니다." end={{ title: `${used}가지로 칠했고 채색수는 ${least}입니다`, text: used > least ? '욕심쟁이 채색은 차례에 따라 색을 더 쓰기도 합니다. 차수가 큰 정점부터 칠하면 나아질 때가 많습니다.' : '이번에는 욕심쟁이 채색이 가장 적은 색을 썼습니다. 언제나 그런 것은 아니므로 더 줄일 수 없는 까닭을 함께 찾아야 합니다.' }}
    draw={at => <><Graph net={net} at={six} paint={i => i <= at ? colors[i] - 1 : undefined} label={i => i <= at ? colors[i] : ''} here={i => i === at + 1} /><p className="cs-trail">정점 옆의 수가 색의 번호입니다. {colors.slice(0, at + 1).map((color, i) => `${letter(i)} ${color}`).join(', ')}</p></>} />;
}
function FullSim() {
  const { value: it, turn, fresh } = useFresh(firstFull, () => randomFull(Math.random)), steps = useMemo(() => fullSteps(it), [it]), kids = kidsOf(it);
  const place = useMemo(() => { const at: Edge[] = []; let free = 0; const walk = (node: number, deep: number): number => { const each = kids[node].map(kid => walk(kid, deep + 1)), x = each.length ? (each[0] + each.at(-1)!) / 2 : free++; at[node] = [x, deep]; return x; }; walk(0, 0); const deep = Math.max(...at.map(([, y]) => y)); return at.map(([x, y]): Edge => [170 + (x - (free - 1) / 2) * Math.min(44, 308 / free), 26 + y * (150 / deep)]); }, [kids]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`내부 정점마다 자식이 꼭 ${it.arity}개인 트리입니다. 색칠한 것이 내부 정점, 테두리만 있는 것이 잎입니다.`} end={{ title: `내부 정점 ${it.inner}개에 잎 ${leavesOf(it)}개`, text: '내부 정점을 하나 늘릴 때마다 잎 하나가 내부 정점으로 바뀌고 새 잎이 생깁니다. 그래서 모양이 달라도 잎의 수는 같습니다.' }}
    draw={at => <><svg className="cs-net cs-ai cs-graph" viewBox="0 0 340 204" role="img" aria-label={`내부 정점 ${it.inner}개, 자식은 ${it.arity}개씩`}>{kids.flatMap((list, up) => list.map(kid => <line key={kid} {...cut(place[up], place[kid], 9)} />))}{place.map(([x, y], i) => <g key={i} data-paint={i < it.inner ? 0 : undefined}><circle cx={x} cy={y} r="9" /></g>)}</svg><p className="cs-trail">{[`내부 정점 ${it.inner}`, ...['정점', '간선', '잎'].slice(0, at).map((name, i) => `${name} ${steps[i].options[steps[i].right].label}`)].join(' · ')}</p></>} />;
}
const TreeSims = modes([['paint', '욕심쟁이 채색', PaintSim], ['full', '트리 세기', FullSim]]);

export const csSims: Record<string, ComponentType> = { 'DM-01': SetSims, 'DM-02': ProofSims, 'DM-03': InductSims, 'DM-04': RelateSims, 'DM-05': OrderSims, 'DM-06': EulerSims, 'DM-07': PlaneSims, 'DM-08': TreeSims };
