import { useMemo, type ComponentType, type ReactNode } from 'react';
import { backs, bondText, colorList, colors, firstLand, firstNet, landName, landSpots, lean, leanAsks, paint, paintSteps, randomLand, randomNet, solve, trim, trimSteps, varName, type Land } from '../learning/cs/ai/engine/csp';
import { caseSteps, conclude, dig, digSteps, firstBase, firstCases, forward, forwardSteps, premises, randomBase, randomCases, show, tables, tableSteps, truth, ways, word, worlds, type Base } from '../learning/cs/ai/engine/logic';
import { atomText, claimText, fillText, firstPairs, firstTurns, firstWorld, forms, holds, paints, randomPairs, randomTurns, randomWorld, shapesOf, sentence, thingName, topicsOf, turnSteps, unify, unifySteps, worldSteps } from '../learning/cs/ai/engine/predicate';
import { CsModes, CsWalk, useFresh } from './CsWalk';

const Log = ({ label, rows }: { label: string; rows: ReactNode[] }) => rows.length > 0 && <ol className="cs-log" aria-label={label}>{rows.map((row, i) => <li key={i}>{row}</li>)}</ol>;

/** 선으로 이은 두 지역은 이웃이다. */
function LandPicture({ land, filled, here }: { land: Land; filled: readonly (number | undefined)[]; here?: number }) {
  const spot = (node: number) => landSpots[land.places[node]], has = (node: number) => filled[node] !== undefined && filled[node]! >= 0;
  return <svg className="cs-net cs-ai cs-land" viewBox="0 0 340 186" role="img" aria-label={land.places.map((_, node) => `${landName(node)} ${has(node) ? colors[filled[node]!] : '비어 있음'}`).join(', ')}>
    {land.roads.map(([a, b]) => <line key={`${a}${b}`} x1={spot(a)[0]} y1={spot(a)[1]} x2={spot(b)[0]} y2={spot(b)[1]} />)}
    {land.places.map((_, node) => { const [x, y] = spot(node); return <g key={node} data-here={node === here || undefined} data-paint={has(node) ? filled[node] : undefined}><circle cx={x} cy={y} r="19" /><text x={x} y={y + 5} textAnchor="middle">{landName(node)}</text>{has(node) && <text x={x} y={y + 35} textAnchor="middle" className="cs-small">{colors[filled[node]!]}</text>}</g>; })}</svg>;
}
function PaintSim() {
  const { value: land, turn, fresh } = useFresh(firstLand, () => randomLand(Math.random)), steps = useMemo(() => paintSteps(land), [land]), log = useMemo(() => paint(land), [land]), last = log.at(-1)!;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="선으로 이은 지역은 다른 색이어야 합니다. A부터 이름의 차례로 칠하고, 칠할 색이 없으면 바로 앞 지역으로 되돌아갑니다."
    end={{ title: `${backs(land)}번 되돌아가 모두 칠했습니다`, text: '되돌아가며 찾는 방법이 되추적입니다. 옆의 단추로 남은 색이 적은 곳부터 칠해 보세요. 되돌아가는 일이 줄어듭니다.' }}
    draw={at => { const now = log[at]; return <><LandPicture land={land} filled={now?.filled ?? [...last.filled, last.pick]} here={now?.node} /><p className="cs-trail">되돌아간 횟수: {log.slice(0, at).filter(each => each.pick < 0).length}번</p></>; }} />;
}
function LeanSim() {
  const { value: land, turn, fresh } = useFresh(firstLand, () => randomLand(Math.random)), asks = useMemo(() => leanAsks(land), [land]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), whole = useMemo(() => { const list: number[] = []; for (const { node, color } of lean(land)) list[node] = color; return list; }, [land]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="한 곳을 칠할 때마다 이웃에서 그 색을 지웁니다. 그다음에는 남은 색이 가장 적은 지역을 칠합니다."
    end={{ title: '한 번도 되돌아가지 않았습니다', text: `같은 지도를 이름의 차례로 칠하면 ${backs(land)}번 되돌아갑니다. 막힐 만한 곳을 먼저 정하면 헛일이 줄어듭니다.` }}
    draw={at => { const ask = asks[at], filled = ask?.filled ?? whole; return <><LandPicture land={land} filled={filled} here={ask?.here} />
      <table className="cs-grid cs-open"><thead><tr><th scope="col">지역</th><th scope="col">남은 색</th></tr></thead><tbody>{land.places.map((_, node) => <tr key={node} data-lit={node === ask?.hide || undefined}><td>{landName(node)}</td><td>{filled[node] >= 0 ? `${colors[filled[node]]}으로 칠함` : node === ask?.hide ? '?' : colorList(ask!.left[node])}</td></tr>)}</tbody></table></>; }} />;
}
function TrimSim() {
  const { value: net, turn, fresh } = useFresh(firstNet, () => randomNet(Math.random)), steps = useMemo(() => trimSteps(net), [net]), { log, ranges } = useMemo(() => trim(net), [net]), count = useMemo(() => solve(net).length, [net]), one = ranges.every(list => list.length === 1);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`X, Y, Z에는 1부터 ${net.most}까지 넣을 수 있습니다. 제약을 하나씩 보며, 상대에게 짝이 없는 값을 지웁니다.`}
    end={{ title: one ? '값이 하나씩만 남았습니다' : '더 지울 값이 없습니다', text: one ? '지우기만 해도 답이 나왔습니다.' : `남은 값마다 이웃에 짝이 있습니다. 세 값이 모두 맞는 답은 ${count}가지라서, 이제 하나씩 골라 넣으며 찾습니다.` }}
    draw={at => { const now = log[at], left = now?.ranges ?? ranges; return <><p className="cs-rules">{net.bonds.map((bond, i) => <b key={i} data-now={now?.bond === bond || undefined}>{bondText(bond)}</b>)}</p>
      <table className="cs-grid cs-ranges"><tbody>{left.map((list, node) => <tr key={node} data-lit={now?.node === node || undefined}><th scope="row">{varName(node)}</th>{Array.from({ length: net.most }, (_, i) => <td key={i}>{list.includes(i + 1) ? i + 1 : <s aria-label="지움">{i + 1}</s>}</td>)}</tr>)}</tbody></table></>; }} />;
}
const RuleSim = () => <CsModes all={[['paint', '차례로 칠하기', PaintSim], ['lean', '급한 곳부터 칠하기', LeanSim], ['trim', '영역 줄이기', TrimSim]]} />;

function TableSim() {
  const { value: table, turn, fresh } = useFresh(tables[0], () => tables[Math.floor(Math.random() * tables.length)]), steps = useMemo(() => tableSteps(table), [table]), [part, whole] = table;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`¬는 아니다, ∧는 그리고, ∨는 또는, →는 이면입니다. ${show(part)}를 먼저 구한 뒤 전체 값을 구하세요.`}
    end={{ title: '진리표를 모두 채웠습니다', text: '항진식은 언제나 참, 모순식은 언제나 거짓입니다. 한 줄이라도 참이면 충족 가능하다고 합니다.' }}
    draw={at => <table className="cs-grid cs-truth"><thead><tr>{['P', 'Q', show(part), show(whole)].map(head => <th key={head} scope="col">{head}</th>)}</tr></thead><tbody>{worlds.map((world, i) => <tr key={i} data-lit={Math.floor(at / 2) === i || undefined}><td>{word(world.P)}</td><td>{word(world.Q)}</td>{table.map((formula, k) => <td key={k}>{i * 2 + k < at ? word(truth(formula, world)) : i * 2 + k === at ? '?' : ''}</td>)}</tr>)}</tbody></table>} />;
}
function CaseSim() {
  const { value: cases, turn, fresh } = useFresh(firstCases, () => randomCases(Math.random)), steps = useMemo(() => caseSteps(cases), [cases]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="아래 두 줄이 참일 때 반드시 참인 것을 고르세요. 그럴 수도 있고 아닐 수도 있으면 ‘알 수 없다’입니다."
    end={{ title: '여섯 번 모두 따져 보았습니다', text: '긍정논법, 부정논법, 삼단논법은 언제나 바릅니다. 거꾸로 읽는 두 가지는 오류입니다.' }}
    draw={at => { const now = cases[at]; return <>{now && <div className="cs-premises">{premises(now).map((line, i) => <p key={line}><small>{now.way === 'chain' ? `규칙 ${i + 1}` : i ? '사실' : '규칙'}</small><b>{line}</b></p>)}</div>}
      <Log label="지나온 결론" rows={cases.slice(0, at).map((each, i) => `${i + 1}. ${premises(each).join(' / ')} · ${conclude(each)} (${ways[each.way]})`)} /></>; }} />;
}
function Rules({ base, used, now, known, todo }: { base: Base; used: readonly number[]; now?: number; known: readonly string[]; todo?: readonly string[] }) {
  return <><ol className="cs-ruleset" aria-label="규칙">{base.rules.map(({ need, get }, i) => <li key={get + need} data-used={used.includes(i) || undefined} data-now={i === now || undefined}><b>{i + 1}</b><span>{need.join(' 그리고 ')} → {get}</span></li>)}</ol>
    <p className="cs-waits"><span>사실</span>{known.map(each => <b key={each} data-new={!base.facts.includes(each) || undefined}>{each}</b>)}</p>{todo && <p className="cs-waits"><span>보일 것</span>{todo.length ? todo.map(each => <b key={each}>{each}</b>) : <small>모두 보임</small>}</p>}</>;
}
function ForwardSim() {
  const { value: base, turn, fresh } = useFresh(firstBase, () => randomBase(Math.random)), steps = useMemo(() => forwardSteps(base), [base]), log = useMemo(() => forward(base), [base]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${base.name}입니다. 조건이 모두 사실에 있는 규칙을 쓰면 결론이 새 사실이 됩니다. ‘${base.goal}’에 닿을 때까지 이어 가세요.`}
    end={{ title: `규칙 ${log.length}개로 ‘${base.goal}’에 닿았습니다`, text: '사실에서 시작해 결론으로 나아가는 방법이 전향 추론입니다. 목표와 상관없는 사실도 알게 될 수 있습니다.' }}
    draw={at => <Rules base={base} used={log.slice(0, at).map(each => each.rule)} known={log[at]?.known ?? [...log.at(-1)!.known, base.goal]} />} />;
}
function DigSim() {
  const { value: base, turn, fresh } = useFresh(firstBase, () => randomBase(Math.random)), steps = useMemo(() => digSteps(base), [base]), log = useMemo(() => dig(base), [base]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${base.name}입니다. 이번에는 목표 ‘${base.goal}’에서 시작합니다. 목표를 결론으로 내는 규칙을 찾고, 그 조건을 새 목표로 삼으세요.`}
    end={{ title: `‘${base.goal}’를 보였습니다`, text: '목표에서 시작해 사실로 거슬러 가는 방법이 후향 추론입니다. 목표와 상관없는 규칙은 보지 않습니다.' }}
    draw={at => { const now = log[at]; return <Rules base={base} used={log.slice(0, at).filter(each => each.kind === 'rule').map(each => each.rule)} now={now?.kind === 'check' ? now.rule : undefined} known={base.facts} todo={now?.todo ?? []} />; }} />;
}
const LogicSim = () => <CsModes all={[['table', '진리표', TableSim], ['case', '세 가지 논법', CaseSim], ['forward', '규칙 이어 가기', ForwardSim], ['dig', '거꾸로 따지기', DigSim]]} />;

function WorldSim() {
  const { value: world, turn, fresh } = useFresh(firstWorld, () => randomWorld(Math.random)), asks = useMemo(() => worldSteps(world), [world]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), { things, claims } = world;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="∀x는 모든 x, ∃x는 어떤 x라는 뜻입니다. 도형 네 개만 있는 세계에서 식이 참인지 따지세요."
    end={{ title: `여섯 식 가운데 ${claims.filter(claim => holds(things, claim)).length}개가 참입니다`, text: '∀는 반례 하나로 거짓이 되고, ∃는 보기 하나로 참이 됩니다.' }}
    draw={at => <><svg className="cs-net cs-ai cs-things" viewBox="0 0 340 118" role="img" aria-label={things.map((each, i) => `${thingName(i)} ${each.big ? '큰' : '작은'} ${paints[each.paint]} ${forms[each.form]}`).join(', ')}>{things.map(({ form, paint: color, big }, i) => { const x = 44 + i * 84, r = big ? 27 : 14, y = 42; return <g key={i} data-paint={color}>{form === 0 ? <path d={`M${x} ${y - r}L${x + r} ${y + r * 0.8}H${x - r}Z`} /> : form === 1 ? <rect x={x - r * 0.85} y={y - r * 0.85} width={r * 1.7} height={r * 1.7} /> : <circle cx={x} cy={y} r={r} />}<text x={x} y="91" textAnchor="middle">{thingName(i)}</text><text x={x} y="109" textAnchor="middle" className="cs-small">{paints[color]}, {big ? '크다' : '작다'}</text></g>; })}</svg>
      <Log label="따져 본 식" rows={claims.flatMap((claim, i) => asks.findIndex(ask => ask.claim === i) < at ? [`${claimText(claim)} · ${word(holds(things, claim))}`] : [])} /></>} />;
}
function TurnSim() {
  const { value: turns, turn, fresh } = useFresh(firstTurns, () => randomTurns(Math.random)), steps = useMemo(() => turnSteps(turns), [turns]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="우리말 문장과 뜻이 같은 식을 고르세요. ∀는 →와, ∃는 ∧와 함께 쓰는 일이 많습니다."
    end={{ title: '문장 여섯 개를 식으로 옮겼습니다', text: '‘모든 것이 그렇다’를 부정하면 ‘그렇지 않은 것이 있다’입니다. ¬∀x P(x)와 ∃x ¬P(x)는 같습니다.' }}
    draw={at => { const topic = topicsOf[turns[Math.min(at, turns.length - 1)].topic]; return <><table className="cs-grid"><thead><tr><th scope="col">식</th><th scope="col">뜻</th></tr></thead><tbody><tr><td>{topic.who}(x)</td><td>x는 {topic.who}이다</td></tr><tr><td>{topic.did}(x)</td><td>x는 {topic.past}</td></tr></tbody></table>
      <Log label="옮긴 문장" rows={turns.slice(0, at).map(each => `${sentence(topicsOf[each.topic], each.said)} · ${shapesOf(topicsOf[each.topic])[each.said]}`)} /></>; }} />;
}
function UnifySim() {
  const { value: pairs, turn, fresh } = useFresh(firstPairs, () => randomPairs(Math.random)), steps = useMemo(() => unifySteps(pairs), [pairs]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="x와 y는 변수이고 이름은 상수입니다. {x/영희}는 x에 영희를 넣는다는 뜻입니다. 두 식이 똑같아지는 값을 찾으세요."
    end={{ title: `여섯 짝 가운데 ${pairs.filter(([a, b]) => unify(a, b)).length}짝을 맞추었습니다`, text: '이렇게 맞추는 일이 단일화입니다. 규칙의 변수에 사실의 값을 넣어 긍정논법을 쓸 수 있게 합니다.' }}
    draw={at => { const now = pairs[at]; return <>{now && <table className="cs-grid cs-atoms"><tbody>{now.map((atom, i) => <tr key={i}><th scope="row">{atom.name}</th>{atom.args.map((term, k) => <td key={k}>{term}</td>)}</tr>)}</tbody></table>}
      <Log label="맞춘 짝" rows={pairs.slice(0, at).map(([a, b]) => { const filled = unify(a, b); return `${atomText(a)}, ${atomText(b)} · ${filled ? fillText(filled) : '맞출 수 없다'}`; })} /></>; }} />;
}
const PredicateSim = () => <CsModes all={[['world', '작은 세계', WorldSim], ['turn', '문장을 식으로', TurnSim], ['unify', '변수에 값 넣기', UnifySim]]} />;

export const logicSims: Record<string, ComponentType> = { 'AI-05': RuleSim, 'AI-06': LogicSim, 'AI-07': PredicateSim };
