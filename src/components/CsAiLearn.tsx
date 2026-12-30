import { useMemo, type ComponentType, type ReactNode } from 'react';
import { cells, centerNames, checkSteps, firstChecks, firstMeans, firstNeighbors, kMeans, matrix, meanSteps, nearest, neighborSteps, percent, randomChecks, randomMeans, randomNeighbors, rates, spotName, spotText, teams, vote, type Spot } from '../learning/cs/ai/engine/cluster';
import { bestOf, curveSteps, firstCurve, firstTasks, kinds, randomCurve, randomTasks, roles, sheetSteps, sheets, taskSteps } from '../learning/cs/ai/engine/learn';
import { corners, firstLesson, firstSums, flow, gates, lessonLooks, lessonSteps, nets, netSteps, neuronText, randomLesson, randomSums, relu, stair, sumSteps, total, train, type Neuron } from '../learning/cs/ai/engine/neuron';
import { CsModes, CsWalk, useFresh } from './CsWalk';

const Log = ({ label, rows }: { label: string; rows: ReactNode[] }) => rows.length > 0 && <ol className="cs-log" aria-label={label}>{rows.map((row, i) => <li key={i}>{row}</li>)}</ol>;

function KindSim() {
  const { value: tasks, turn, fresh } = useFresh(firstTasks, () => randomTasks(Math.random)), steps = useMemo(() => taskSteps(tasks), [tasks]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="정답이 붙은 자료로 배우면 지도 학습, 정답 없이 배우면 비지도 학습입니다. 무엇을 알아내려는지 보고 고르세요."
    end={{ title: '여섯 가지 일을 나누었습니다', text: '분류와 회귀는 지도 학습이고, 군집은 비지도 학습입니다. 강화 학습은 정답 대신 보상으로 배웁니다.' }}
    draw={at => { const now = tasks[at]; return <>{now && <div className="cs-premises"><p><small>할 일</small><b>{now.what}</b></p><p><small>자료</small><b>{now.data}</b></p></div>}<Log label="나눈 일" rows={tasks.slice(0, at).map(each => `${each.what} · ${kinds[each.kind][0]}`)} /></>; }} />;
}
function SheetSim() {
  const { value: sheet, turn, fresh } = useFresh(sheets[0], () => sheets[Math.floor(Math.random() * sheets.length)]), steps = useMemo(() => sheetSteps(sheet), [sheet]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="맞히는 데 쓸 입력이 특성, 맞혀야 할 정답이 레이블입니다. 열마다 무엇인지 정하세요."
    end={{ title: '학습 자료를 정했습니다', text: `특성은 ${sheet.columns.filter(each => !each.role).map(each => each.name).join(', ')}이고 레이블은 ${sheet.columns.find(each => each.role === 1)!.name}입니다. 특성과 레이블의 짝을 많이 모아 배우게 합니다.` }}
    draw={at => <div className="cs-scroll"><table className="cs-grid cs-truth"><thead><tr>{sheet.columns.map(({ name, role }, i) => <th key={name} scope="col" data-now={i === at || undefined}>{name}<br /><small>{i < at ? roles[role][0] : i === at ? '?' : ' '}</small></th>)}</tr></thead><tbody>{sheet.rows.map((row, i) => <tr key={i}>{row.map((cell, k) => <td key={k}>{cell}</td>)}</tr>)}</tbody></table></div>} />;
}
function CurveSim() {
  const { value: curve, turn, fresh } = useFresh(firstCurve, () => randomCurve(Math.random)), steps = useMemo(() => curveSteps(curve), [curve]), best = bestOf(curve), top = Math.max(...curve.train, ...curve.check), x = (i: number) => 34 + i * 54, y = (value: number) => 150 - value / top * 122;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="모델을 점점 복잡하게 만들며 오차를 쟀습니다. 학습 자료에서 잰 오차와 따로 남겨 둔 검증 자료에서 잰 오차를 견주세요."
    end={{ title: `복잡도 ${best + 1}의 모델을 골랐습니다`, text: '단순하면 덜 배우고, 복잡하면 학습 자료를 외웁니다. 검증 오차가 다시 커지기 시작하는 곳이 과적합의 시작입니다.' }}
    draw={at => <><svg className="cs-chart cs-errors" viewBox="0 0 340 184" role="img" aria-label="복잡도에 따른 학습 오차와 검증 오차"><line x1="22" y1="150" x2="318" y2="150" className="cs-rail" />
      {([['train', '학습 오차'], ['check', '검증 오차']] as const).map(([kind]) => <g key={kind} data-line={kind}><polyline points={curve[kind].map((value, i) => `${x(i)},${y(value)}`).join(' ')} />{curve[kind].map((value, i) => <circle key={i} cx={x(i)} cy={y(value)} r="4.5" />)}</g>)}
      {curve.train.map((_, i) => <text key={i} x={x(i)} y="168" textAnchor="middle" className="cs-small">{i + 1}</text>)}{at > 2 && <g><line x1={x(best)} y1="26" x2={x(best)} y2="150" className="cs-trouble" /><text x={x(best)} y="18" textAnchor="middle">고른 모델</text></g>}</svg>
      <table className="cs-grid cs-open cs-truth cs-photos"><thead><tr><th scope="col">복잡도</th>{curve.train.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead><tbody>{([['train', '학습 오차'], ['check', '검증 오차']] as const).map(([kind, name]) => <tr key={kind}><td><i className="cs-key" data-line={kind} aria-hidden />{name}</td>{curve[kind].map((value, i) => <td key={i}>{value}</td>)}</tr>)}</tbody></table></>} />;
}
const LearnSim = () => <CsModes all={[['kind', '어떤 학습일까', KindSim], ['sheet', '특성과 레이블', SheetSim], ['curve', '과적합 찾기', CurveSim]]} />;

/** 가로 1~7, 세로 1~7의 자리 */
const place = ([x, y]: Spot) => [36 + (x - 1) * 45, 250 - (y - 1) * 37] as const;
function Plane({ label, children }: { label: string; children: ReactNode }) {
  return <svg className="cs-net cs-ai cs-plane" viewBox="0 0 340 286" role="img" aria-label={label}>{Array.from({ length: 7 }, (_, i) => <g key={i} className="cs-lattice"><line x1={36 + i * 45} y1="28" x2={36 + i * 45} y2="250" /><line x1="36" y1={250 - i * 37} x2="306" y2={250 - i * 37} /><text x={36 + i * 45} y="279" textAnchor="middle" className="cs-small">{i + 1}</text><text x="11" y={254 - i * 37} textAnchor="middle" className="cs-small">{i + 1}</text></g>)}{children}</svg>;
}
function NeighborSim() {
  const { value: all, turn, fresh } = useFresh(firstNeighbors, () => randomNeighbors(Math.random)), asks = useMemo(() => neighborSteps(all), [all]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), order = useMemo(() => nearest(all), [all]), [ax, ay] = place(all.ask);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="물음표가 어느 무리인지 맞힙니다. 가까운 이웃 k개를 찾고, 그 가운데 더 많은 쪽을 따릅니다."
    end={{ title: `k가 1이면 ${teams[vote(all, 1)]}, 3이면 ${teams[vote(all, 3)]}입니다`, text: 'k가 너무 작으면 유난한 점 하나에 휘둘리고, 너무 크면 먼 점까지 끼어듭니다. 두 무리일 때는 비기지 않게 홀수로 정합니다.' }}
    draw={at => { const found = order.slice(0, asks[at]?.found ?? 3); return <Plane label={`물음표 ${spotText(all.ask)}, ${all.spots.map(({ at: spot, team }, i) => `${spotName(i)} ${teams[team]} ${spotText(spot)}`).join(', ')}`}>{found.map(i => { const [x, y] = place(all.spots[i].at); return <g key={i} data-used><line x1={ax} y1={ay} x2={x} y2={y} /></g>; })}
      {all.spots.map(({ at: spot, team }, i) => { const [x, y] = place(spot); return <g key={i} data-paint={team} data-here={found.includes(i) || undefined}>{team ? <rect x={x - 12} y={y - 12} width="24" height="24" /> : <path d={`M${x} ${y - 16}L${x + 16} ${y + 12}H${x - 16}Z`} />}<text x={x} y={y + 7} textAnchor="middle">{spotName(i)}</text></g>; })}<g><circle cx={ax} cy={ay} r="12" /><text x={ax} y={ay + 5} textAnchor="middle">?</text></g></Plane>; }} />;
}
function MeanSim() {
  const { value: means, turn, fresh } = useFresh(firstMeans, () => randomMeans(Math.random)), asks = useMemo(() => meanSteps(means), [means]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), rounds = useMemo(() => kMeans(means), [means]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="점마다 더 가까운 중심에 묶고, 묶인 점의 평균으로 중심을 옮깁니다. 묶음이 바뀌지 않을 때까지 되풀이합니다."
    end={{ title: `${rounds.length}번 묶어 두 무리로 나누었습니다`, text: '처음 중심을 어디에 두는지에 따라 결과가 달라질 수 있습니다. 무리의 수 k는 사람이 정합니다.' }}
    draw={at => { const ask = asks[at], r = ask?.round ?? rounds.length - 1, { centers, side } = rounds[r], next = rounds[r + 1]?.centers, changed = next ? [0, 1].filter(each => next[each].join() !== centers[each].join()).slice(0, ask?.moved ?? 0) : [], now = centers.map((center, each) => changed.includes(each) ? next![each] : center), shown = ask?.shown ?? means.spots.map((_, i) => i);
      return <><Plane label={`중심 P ${spotText(now[0])}, Q ${spotText(now[1])}. ${means.spots.map((spot, i) => `${spotName(i)} ${spotText(spot)}${shown.includes(i) ? ` ${centerNames[side[i]]}` : ''}`).join(', ')}`}>{means.spots.map((spot, i) => { const [x, y] = place(spot); return <g key={i} data-paint={shown.includes(i) ? side[i] : undefined} data-here={i === ask?.ask || undefined}><circle cx={x} cy={y} r="13" /><text x={x} y={y + 5} textAnchor="middle">{spotName(i)}</text></g>; })}
        {now.map((center, each) => { const [x, y] = place(center); return <g key={each} className="cs-center" data-team={each}><path d={`M${x} ${y - 20}L${x + 20} ${y}L${x} ${y + 20}L${x - 20} ${y}Z`} /><text x={x + 14} y={y - 13}>{centerNames[each]}</text></g>; })}</Plane>
        <p className="cs-rules">{centerNames.map((name, each) => <b key={name}>{name} {spotText(now[each])}: {means.spots.flatMap((_, i) => shown.includes(i) && side[i] === each ? [spotName(i)] : []).join(' ') || '없음'}</b>)}</p></>; }} />;
}
function CheckSim() {
  const { value: checks, turn, fresh } = useFresh(firstChecks, () => randomChecks(Math.random)), steps = useMemo(() => checkSteps(checks), [checks]), table = matrix(checks), cell = (id: keyof typeof table, at: number) => { const i = cells.findIndex(each => each[0] === id); return <td data-now={i === at || undefined}>{i < at ? table[id] : i === at ? '?' : ''}</td>; }, yes = (value: boolean) => value ? '있음' : '없음';
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="사진 열 장에 고양이가 있는지 예측했습니다. 있다고 예측한 것이 양성, 없다고 예측한 것이 음성입니다. 맞았으면 참, 틀렸으면 거짓을 앞에 붙입니다."
    end={{ title: '모델을 세 가지로 재었습니다', text: '찾는 것이 드물면 모두 없다고만 해도 정확도가 높습니다. 그래서 정밀도와 재현율을 함께 봅니다. F1 점수는 이 둘을 하나로 모은 값입니다.' }}
    draw={at => <><table className="cs-grid cs-open cs-truth cs-photos"><thead><tr><th scope="col">사진</th>{checks.real.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</tr></thead><tbody>{([['실제', checks.real], ['예측', checks.said]] as const).map(([name, list]) => <tr key={name}><td>{name}</td>{list.map((value, i) => <td key={i} data-yes={value || undefined} aria-label={yes(value)}>{value ? '●' : '·'}</td>)}</tr>)}</tbody></table><p className="exam-note">●는 고양이가 있음, 작은 점은 없음입니다.</p>
      <table className="cs-grid cs-truth"><thead><tr><th scope="col">실제 \ 예측</th><th scope="col">있음</th><th scope="col">없음</th></tr></thead><tbody><tr><th scope="row">있음</th>{cell('tp', at)}{cell('fn', at)}</tr><tr><th scope="row">없음</th>{cell('fp', at)}{cell('tn', at)}</tr></tbody></table>
      <Log label="구한 비율" rows={rates(checks).slice(0, Math.max(0, at - 4)).map(([name, top, bottom]) => `${name} ${top}/${bottom} = ${percent(top, bottom)}`)} /></>} />;
}
const GroupSim = () => <CsModes all={[['near', '가까운 이웃', NeighborSim], ['mean', 'k-평균', MeanSim], ['check', '성적 매기기', CheckSim]]} />;

/** 동그라미 하나에 이름과 값을 적는다. */
const Dot = ({ x, y, name, value, on }: { x: number; y: number; name: string; value?: ReactNode; on?: boolean }) => <g data-here={on || undefined}><circle cx={x} cy={y} r="19" /><text x={x} y={y + 5} textAnchor="middle">{value ?? name}</text>{value !== undefined && <text x={x} y={y - 25} textAnchor="middle" className="cs-small">{name}</text>}</g>;
function SumSim() {
  const { value: sums, turn, fresh } = useFresh(firstSums, () => randomSums(Math.random)), steps = useMemo(() => sumSteps(sums), [sums]), { neuron, inputs } = sums, spots = useMemo(() => inputs.flatMap((x, i) => { const z = total(neuron, x); return [[i, 0], [i, 1], ...(i < 2 || z < 0 ? [[i, 2]] : [])]; }), [inputs, neuron]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="입력에 가중치를 곱해 더하고 바이어스 b를 더한 것이 z입니다. z를 활성화 함수에 넣은 것이 출력입니다. 계단 함수는 0보다 크면 1, 아니면 0이고, ReLU는 0보다 크면 그대로, 아니면 0입니다."
    end={{ title: '세 입력의 출력을 모두 구했습니다', text: '계단 함수는 어느 쪽인지만 알려 주고, ReLU는 얼마나 큰지도 남깁니다.' }}
    draw={at => { const [i, part] = spots[at] ?? [2, 3], x = inputs[i], z = total(neuron, x); return <><svg className="cs-net cs-ai cs-neuron" viewBox="0 0 340 170" role="img" aria-label={`가중치 ${neuron.w.join(', ')}, 바이어스 ${neuron.b}, 입력 ${x.join(', ')}`}>
      <line x1="44" y1="48" x2="180" y2="88" /><line x1="44" y1="130" x2="180" y2="88" /><line x1="180" y1="88" x2="296" y2="88" /><text x="112" y="58" textAnchor="middle" className="cs-ratio">{neuron.w[0]}</text><text x="112" y="124" textAnchor="middle" className="cs-ratio">{neuron.w[1]}</text><text x="180" y="130" textAnchor="middle" className="cs-ratio">b {neuron.b}</text>
      <Dot x={44} y={48} name="x1" value={x[0]} /><Dot x={44} y={130} name="x2" value={x[1]} /><Dot x={180} y={88} name="z" value={part ? z : '?'} on={!part} /><Dot x={296} y={88} name="출력" value={part ? '?' : ''} on={part > 0 && at < steps.length} /></svg>
      <Log label="구한 출력" rows={inputs.flatMap((each, k) => { const count = spots.slice(0, at).filter(spot => spot[0] === k).length, all = spots.filter(spot => spot[0] === k).length, sum = total(neuron, each); return count === all ? [`입력 (${each.join(', ')}) · z ${sum} · 계단 ${stair(sum)}${all > 2 ? ` · ReLU ${relu(sum)}` : ''}`] : []; })} /></>; }} />;
}
function LessonSim() {
  const { value: lesson, turn, fresh } = useFresh(firstLesson, () => randomLesson(Math.random)), asks = useMemo(() => lessonSteps(lesson), [lesson]), steps = useMemo(() => asks.map(ask => ask.step), [asks]), looks = useMemo(() => lessonLooks(lesson), [lesson]), last = useMemo(() => train(lesson).at(-1)!.after, [lesson]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${lesson.gate}를 가르칩니다. 출력이 목표와 다르면 (목표 - 출력) × 입력만큼 가중치를 고치고, 바이어스도 그 차이만큼 고칩니다. 출력은 계단 함수로 구합니다.`}
    end={{ title: `${lesson.gate}를 배웠습니다`, text: `마지막 값 (w1, w2, b) = ${neuronText(last)}로는 네 입력을 모두 맞힙니다. 직선 하나로 나눌 수 있는 문제는 이렇게 언젠가 배웁니다.` }}
    draw={at => { const ask = asks[at], look = ask && looks[ask.look], now: Neuron = look?.before ?? last; return <><p className="cs-rules"><b>w1 {now.w[0]}</b><b>w2 {now.w[1]}</b><b>b {now.b}</b></p>
      <table className="cs-grid cs-truth"><thead><tr><th scope="col">x1</th><th scope="col">x2</th><th scope="col">목표</th><th scope="col">출력</th></tr></thead><tbody>{corners.map((x, i) => { const here = ask && ask.look % 4 === i; return <tr key={i} data-lit={here || undefined}><td>{x[0]}</td><td>{x[1]}</td><td>{gates[lesson.gate][i]}</td><td>{!ask ? stair(total(last, x)) : here ? ask.fixing ? look!.out : '?' : ''}</td></tr>; })}</tbody></table>
      <Log label="고친 값" rows={looks.slice(0, ask ? ask.look : looks.length).flatMap(each => each.after !== each.before ? [`입력 (${each.x.join(', ')})에서 ${neuronText(each.before)} → ${neuronText(each.after)}`] : [])} /></>; }} />;
}
function NetSim() {
  const { value: net, turn, fresh } = useFresh(nets[0], () => nets[Math.floor(Math.random() * nets.length)]), steps = useMemo(() => netSteps(net), [net]), { hidden, out, names } = net;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="퍼셉트론 하나로는 XOR를 만들 수 없지만 셋을 이으면 됩니다. 앞의 두 출력이 마지막 퍼셉트론의 입력입니다. 0보다 크면 1, 아니면 0을 내보냅니다."
    end={{ title: 'XOR가 되었습니다', text: `h1은 ${names[0]}, h2는 ${names[1]}, y는 h1과 h2의 ${names[2]}입니다. 직선 두 개로 나눈 뒤 합쳐서 하나로는 못 하던 일을 합니다.` }}
    draw={at => { const row = Math.min(3, Math.floor(at / 3)), part = at < 12 ? at % 3 : 3, x = corners[row], { h, y } = flow(net, x); return <><svg className="cs-net cs-ai cs-neuron" viewBox="0 0 340 196" role="img" aria-label={`입력 ${x.join(', ')}. h1 가중치 ${hidden[0].w.join(', ')}, h2 가중치 ${hidden[1].w.join(', ')}, y 가중치 ${out.w.join(', ')}`}>
      {[0, 1].flatMap(from => [0, 1].map(to => { const y1 = 50 + from * 90, y2 = 50 + to * 90, mid = from === to ? 0.5 : 0.27; return <g key={`${from}${to}`}><line x1="36" y1={y1} x2="168" y2={y2} /><text x={36 + 132 * mid} y={y1 + (y2 - y1) * mid + (from === to ? (from ? 16 : -6) : 5)} textAnchor="middle" className="cs-ratio">{hidden[to].w[from]}</text></g>; }))}
      {[0, 1].map(from => <g key={from}><line x1="168" y1={50 + from * 90} x2="300" y2="95" /><text x="238" y={from ? 130 : 66} textAnchor="middle" className="cs-ratio">{out.w[from]}</text></g>)}
      <Dot x={36} y={50} name="x1" value={x[0]} /><Dot x={36} y={140} name="x2" value={x[1]} /><Dot x={168} y={50} name="h1" value={part > 0 ? h[0] : '?'} on={part === 0} /><Dot x={168} y={140} name="h2" value={part > 1 ? h[1] : part === 1 ? '?' : ''} on={part === 1} /><Dot x={300} y={95} name="y" value={part > 2 ? y : part === 2 ? '?' : ''} on={part === 2} />
      <text x="168" y="84" textAnchor="middle" className="cs-small">b {hidden[0].b}</text><text x="168" y="174" textAnchor="middle" className="cs-small">b {hidden[1].b}</text><text x="300" y="129" textAnchor="middle" className="cs-small">b {out.b}</text></svg>
      <table className="cs-grid cs-open cs-truth"><thead><tr>{['x1', 'x2', 'h1', 'h2', 'y'].map(head => <th key={head} scope="col">{head}</th>)}</tr></thead><tbody>{corners.map((each, i) => { const got = flow(net, each), list = [...got.h, got.y]; return <tr key={i} data-lit={at < 12 && i === row || undefined}><td>{each[0]}</td><td>{each[1]}</td>{list.map((value, k) => <td key={k}>{i * 3 + k < at ? value : i * 3 + k === at ? '?' : ''}</td>)}</tr>; })}</tbody></table></>; }} />;
}
const NeuronSim = () => <CsModes all={[['sum', '가중치 합과 출력', SumSim], ['lesson', '틀리면 고치기', LessonSim], ['net', '셋으로 만든 XOR', NetSim]]} />;

export const learnSims: Record<string, ComponentType> = { 'AI-08': LearnSim, 'AI-09': GroupSim, 'AI-10': NeuronSim };
