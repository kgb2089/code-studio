import { useMemo, useState, type ComponentType } from 'react';
import { josa } from '../learning/cs/josa';
import { edgesAt, edgeSteps, fakes, firstLimits, firstModules, joinOrder, joinSteps, moduleName, randomLimits, randomModules, wayNames, type Way } from '../learning/cs/se/engine/black';
import { criticalOf, earlySteps, firstPlan, lateSteps, planOf, randomPlan, type Task } from '../learning/cs/se/engine/plan';
import { codeOf, coverSteps, covered, firstBranchy, firstFlow, flowSteps, forks, forksOf, randomBranchy, randomFlow, walkOf } from '../learning/cs/se/engine/white';
import { moreSims } from './CsSoftwareMore';
import { CsModes, CsPick, CsWalk, useFresh } from './CsWalk';

const Tip = ({ id }: { id: string }) => <defs><marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="cs-tip" /></marker></defs>;
const seats: Record<string, [number, number]> = { A: [34, 100], B: [120, 44], C: [120, 156], D: [212, 44], E: [212, 156], F: [306, 100] };
/** 작업 그물. 왼쪽 위에 이른 시작, 오른쪽 위에 늦은 시작을 적는다. */
function PlanNet({ tasks, early, late, here, path }: { tasks: readonly Task[]; early: number; late: number; here?: string; path?: readonly string[] }) {
  const { spans } = planOf(tasks), last = tasks.length - 1, on = (from: string, to: string) => !!path && path.indexOf(to) === path.indexOf(from) + 1 && path.includes(from);
  const shown = (i: number) => ({ early: i < early ? spans.get(tasks[i].name)!.early : undefined, late: i > last - late ? spans.get(tasks[i].name)!.late : undefined });
  return <svg className="cs-net cs-ai cs-plan" viewBox="0 0 340 200" role="img" aria-label={tasks.map(({ name, long, after }, i) => { const { early: first, late: final } = shown(i); return `${name} ${long}일${after.length ? `, 선행 ${after.join('와 ')}` : ''}${first === undefined ? '' : `, 이른 시작 ${first}`}${final === undefined ? '' : `, 늦은 시작 ${final}`}`; }).join('. ')}><Tip id="cs-plan-tip" />
    {tasks.flatMap(({ name, after }) => after.map(from => { const [ax, ay] = seats[from], [bx, by] = seats[name], level = Math.abs(by - ay) < 60 && bx - ax > 80; return <g key={from + name} data-used={on(from, name) || undefined}><line x1={ax + 29} y1={level && ay !== by ? ay + Math.sign(by - ay) * 14 : ay} x2={bx - 32} y2={level && ay !== by ? by - Math.sign(by - ay) * 14 : by} markerEnd="url(#cs-plan-tip)" /></g>; }))}
    {tasks.map(({ name, long }, i) => { const [x, y] = seats[name], { early: first, late: final } = shown(i); return <g key={name} data-here={here === name || undefined}><rect x={x - 29} y={y - 21} width="58" height="42" rx="8" /><text x={x} y={y - 3} textAnchor="middle">{name}</text><text x={x} y={y + 13} textAnchor="middle" className="cs-small">{long}일</text>
      {first !== undefined && <text x={x - 27} y={y - 27} className="cs-cost cs-first">{first}</text>}{final !== undefined && <text x={x + 27} y={y - 27} textAnchor="end" className="cs-cost cs-final">{final}</text>}</g>; })}</svg>;
}
function EarlySim() {
  const { value: tasks, turn, fresh } = useFresh(firstPlan, () => randomPlan(Math.random)), steps = useMemo(() => earlySteps(tasks), [tasks]), { total } = planOf(tasks);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="화살표가 들어오는 작업은 앞의 작업이 모두 끝나야 시작합니다. 앞에서부터 가장 이른 시작을 구합니다. A는 0일에 시작합니다."
    end={{ title: `전체는 ${total}일입니다`, text: '끝나는 때 가운데 가장 늦은 것을 골라 왔습니다. 여유와 임계 경로에서는 이 날부터 거꾸로 돌아갑니다.' }}
    draw={at => <><PlanNet tasks={tasks} early={at + 1} late={0} here={tasks[at + 1]?.name ?? 'F'} /><p className="exam-note">네모 왼쪽 위의 수가 가장 이른 시작입니다.</p></>} />;
}
function LateSim() {
  const { value: tasks, turn, fresh } = useFresh(firstPlan, () => randomPlan(Math.random)), steps = useMemo(() => lateSteps(tasks), [tasks]), { spans, total } = planOf(tasks), path = criticalOf(tasks)[0];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`전체는 ${total}일입니다. 끝에서부터 거꾸로 오며 가장 늦은 시작을 구합니다. 두 수의 차이가 여유입니다.`}
    end={{ title: `${josa(path.join(' → '), '이', '가')} 임계 경로입니다`, text: '여유가 0인 작업은 하루만 늦어져도 전체가 하루 늦어집니다. 앞당기려면 이 길의 작업을 줄이세요.' }}
    draw={at => { const late = Math.min(tasks.length, at + 1), known = tasks.slice(tasks.length - late); return <><PlanNet tasks={tasks} early={tasks.length} late={late} here={at < steps.length - 1 ? tasks[tasks.length - 2 - at].name : undefined} path={at === steps.length ? path : undefined} /><p className="exam-note">네모 왼쪽 위는 가장 이른 시작, 오른쪽 위는 가장 늦은 시작입니다.</p>
      <p className="cs-trail">여유 · {known.map(({ name }) => `${name} ${spans.get(name)!.spare}일`).join(', ')}</p></>; }} />;
}
const PlanSim = () => <CsModes all={[['early', '가장 이른 때', EarlySim], ['late', '여유와 임계 경로', LateSim]]} />;

const spots: Record<number, [number, number]> = { 1: [40, 24], 2: [40, 78], 3: [116, 116], 4: [40, 154], 5: [116, 192], 6: [40, 230] };
const lines = [[1, 2], ...forks, [3, 4], [5, 6]] as const;
function CoverSim() {
  const { value: it, turn, fresh } = useFresh(firstBranchy, () => randomBranchy(Math.random)), steps = useMemo(() => coverSteps(it), [it]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="입력 셋을 차례로 넣으며 어느 줄을 지나는지 따라갑니다. 지나간 화살표는 굵게 바뀝니다."
    end={{ title: '경로 넷 가운데 셋을 지났습니다', text: '분기는 네 갈래만 지나면 되지만 경로는 갈래의 짝까지 모두 지나야 합니다. 그래서 필요한 입력이 더 많습니다.' }}
    draw={at => { const done = it.tests.slice(0, Math.ceil(at / 2)).map(test => walkOf(it, test)), now = covered(done), used = (from: number, to: number) => done.some(route => route.some((line, i) => line === from && route[i + 1] === to)), test = at < steps.length - 1 ? it.tests[Math.floor(at / 2)] : undefined;
      return <div className="cs-flow"><svg className="cs-net cs-ai cs-plan" viewBox="0 0 150 254" role="img" aria-label={`지나간 화살표: ${lines.filter(([a, b]) => used(a, b)).map(([a, b]) => `${a}에서 ${b}`).join(', ') || '없음'}`}><Tip id="cs-flow-tip" />
        {lines.map(([a, b]) => { const [ax, ay] = spots[a], [bx, by] = spots[b], far = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / far, uy = (by - ay) / far; return <g key={`${a}${b}`} data-used={used(a, b) || undefined}><line x1={ax + ux * 16} y1={ay + uy * 16} x2={bx - ux * 19} y2={by - uy * 19} markerEnd="url(#cs-flow-tip)" />{(a === 2 || a === 4) && <text x={(ax + bx) / 2 + (b === a + 1 ? 10 : -8)} y={(ay + by) / 2 + (b === a + 1 ? -6 : 4)} textAnchor={b === a + 1 ? 'start' : 'end'} className="cs-small">{b === a + 1 ? '참' : '거짓'}</text>}</g>; })}
        {Object.entries(spots).map(([line, [x, y]]) => <g key={line}><circle cx={x} cy={y} r="15" /><text x={x} y={y + 5} textAnchor="middle">{line}</text></g>)}</svg>
        <div><ol className="cs-codes cs-numbered">{codeOf(it).map(line => <li key={line}><code>{line}</code></li>)}</ol>{test && <p className="cs-sum">x = {test[0]}, y = {test[1]}</p>}
          {at > 0 && <p className="cs-trail">문장 {now.lines}/6{at > 1 && at % 2 === 1 && at < steps.length ? '' : ` · 분기 ${at === 1 ? '?' : now.forks}/4 · 경로 ${now.routes}/4`}</p>}</div></div>; }} />;
}
function FlowSim() {
  const { value: flow, turn, fresh } = useFresh(firstFlow, () => randomFlow(Math.random)), steps = useMemo(() => flowSteps(flow), [flow]), all = forksOf(flow);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="줄 하나를 노드 하나로 보고 다음에 갈 수 있는 줄을 찾습니다. 화살표를 모두 세면 순환 복잡도를 구할 수 있습니다."
    end={{ title: `독립 경로가 ${all.length + 1}개 필요합니다`, text: '순환 복잡도는 기본 경로 검사에 필요한 경로의 수입니다. 10을 넘으면 함수를 나누는 것이 좋다고 봅니다.' }}
    draw={at => <ol className="cs-codes cs-numbered">{flow.code.map((line, i) => { const fork = all.indexOf(i + 1), known = fork < 0 ? at >= all.length : fork < at; return <li key={i} aria-current={all[at] === i + 1 ? 'step' : undefined}><code>{line}</code>{known && <span className="cs-goes">→ {flow.to[i].join(', ') || '끝'}</span>}</li>; })}</ol>} />;
}
const WhiteSim = () => <CsModes all={[['cover', '길 따라가기', CoverSim], ['count', '순환 복잡도', FlowSim]]} />;

function EdgeSim() {
  const { value: limits, turn, fresh } = useFresh(firstLimits, () => randomLimits(Math.random)), steps = useMemo(() => edgeSteps(limits), [limits]), { low, pass, high } = limits, edges = edgesAt(limits), x = [0, 62, 170, 278, 340];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`명세: 정수를 ${low}부터 ${high}까지 받는다. ${pass}부터는 우대로 처리한다. 나머지는 받지 않는다.`}
    end={{ title: `경계의 여섯 값으로 시험합니다`, text: `${edges.join(', ')}입니다. 동치류의 대표값만 넣으면 부등호 하나를 잘못 적은 것을 놓칩니다.` }}
    draw={at => { const shown = [at > 2, at > 2, at > 3, at > 3, at > 4, at > 4]; return <><svg className="cs-net cs-ai cs-zones" viewBox="0 0 340 118" role="img" aria-label={`경계에서 고른 값: ${edges.filter((_, i) => shown[i]).join(', ') || '아직 없음'}`}>
      {['거절', '보통', '우대', '거절'].map((name, i) => <g key={i} data-zone={i % 3 ? i : 0}><rect x={x[i] + 2} y="38" width={x[i + 1] - x[i] - 4} height="34" rx="6" /><text x={(x[i] + x[i + 1]) / 2} y="60" textAnchor="middle">{name}</text></g>)}
      {[low, pass, high].map((value, i) => <text key={i} x={x[i + 1] + (i === 2 ? -4 : 4)} y="28" textAnchor={i === 2 ? 'end' : 'start'} className="cs-small">{value}{i === 2 ? '까지' : '부터'}</text>)}
      {edges.map((value, i) => shown[i] && <g key={value}><circle cx={x[Math.floor(i / 2) + 1] + (i % 2 ? 13 : -13)} cy="84" r="5" className="cs-spot" /><text x={x[Math.floor(i / 2) + 1] + (i % 2 ? 14 : -14)} y="108" textAnchor="middle">{value}</text></g>)}</svg></>; }} />;
}
function JoinSim() {
  const { value: modules, turn, fresh } = useFresh(firstModules, () => randomModules(Math.random)), [way, setWay] = useState<Way>('top'), steps = useMemo(() => joinSteps(modules, way), [modules, way]), order = joinOrder(modules, way);
  const place = useMemo(() => { const at = new Map<number, [number, number]>(); let free = 0; const walk = (node: number, deep: number): number => { const kids = modules.kids[node].map(kid => walk(kid, deep + 1)), x = kids.length ? (kids[0] + kids.at(-1)!) / 2 : free++; at.set(node, [x, deep]); return x; }; walk(0, 0); return { at, wide: free }; }, [modules]);
  const xy = (node: number): [number, number] => { const [x, deep] = place.at.get(node)!; return [170 + (x - (place.wide - 1) / 2) * 84, 34 + deep * 62]; }, fake = way === 'top' ? '스텁' : '드라이버';
  return <><CsPick<Way> label="이어 붙이는 방향" value={way} options={(['top', 'bottom'] as const).map(id => [id, wayNames[id]] as const)} pick={setWay} />
    <CsWalk key={way + turn} steps={steps} fresh={fresh} rule={way === 'top' ? '위에서부터 층마다 왼쪽 모듈부터 붙입니다. 아직 없는 아래 모듈의 자리에 스텁을 둡니다.' : '아래에 있는 모듈부터 붙입니다. 아직 부르는 쪽이 없는 모듈은 드라이버가 불러 줍니다.'}
      end={{ title: '모든 모듈을 이었습니다', text: way === 'top' ? '큰 흐름은 일찍 보았지만 아래의 계산은 늦게 시험했습니다. 상향식으로도 해 보세요.' : '아래의 계산은 일찍 보았지만 전체의 모습은 마지막에야 나왔습니다. 하향식으로도 해 보세요.' }}
      draw={at => { const joined = order.slice(0, Math.min(order.length, at + 1)), before = order.slice(0, at), stubs = way === 'top' ? before.flatMap(node => modules.kids[node]).filter(kid => !joined.includes(kid)) : [], heads = way === 'bottom' ? before.filter(node => node && !joined.some(up => modules.kids[up].includes(node))) : [];
        return <><svg className="cs-net cs-ai cs-plan" viewBox="0 0 340 246" role="img" aria-label={`붙인 모듈: ${joined.map(moduleName).join(', ')}`}>
          {modules.kids.flatMap((kids, up) => kids.map(kid => { const [ax, ay] = xy(up), [bx, by] = xy(kid); return <g key={kid} data-used={joined.includes(up) && joined.includes(kid) || undefined}><line x1={ax} y1={ay + 16} x2={bx} y2={by - 16} /></g>; }))}
          {modules.kids.map((_, node) => { const [x, y] = xy(node); return <g key={node} data-joined={joined.includes(node) || undefined} data-fake={stubs.includes(node) || undefined} data-here={order[at] === node || undefined}><rect x={x - 26} y={y - 16} width="52" height="32" rx="7" /><text x={x} y={y + 5} textAnchor="middle">{stubs.includes(node) ? '스텁' : moduleName(node)}</text></g>; })}</svg>
          <p className="cs-trail">{at ? `앞에서 센 ${fake} ${fakes(modules, before, way)}개` : '색칠한 모듈이 지금까지 붙인 것입니다.'}{heads.length > 0 && ` · 드라이버가 부르는 모듈 ${heads.map(moduleName).join(', ')}`}</p></>; }} /></>;
}
const BlackSim = () => <CsModes all={[['edge', '값 고르기', EdgeSim], ['join', '이어 붙이기', JoinSim]]} />;

export const csSims: Record<string, ComponentType> = { 'SE-02': PlanSim, 'SE-06': WhiteSim, 'SE-07': BlackSim, ...moreSims };
