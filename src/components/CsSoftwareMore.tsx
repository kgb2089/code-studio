import { useMemo, type ComponentType } from 'react';
import { josa } from '../learning/cs/josa';
import { costOf, costSteps, exposure, fanSteps, firstChart, firstGuess, firstRisks, firstStory, letters, machines, randomChart, randomGuess, randomRisks, randomStory, riskSteps, runStory, sortings, storySteps, worst } from '../learning/cs/se/engine/people';
import { modes, SortSim } from './CsSort';
import { CsWalk, useFresh } from './CsWalk';

const ModelSim = modes([['model', '모형 고르기', () => <SortSim sorting={sortings.models} rule="만들려는 것과 처지를 읽고 가장 알맞은 개발 모형을 고릅니다." end={{ title: '여섯 상황을 나누었습니다', text: '요구가 얼마나 분명한지, 얼마나 자주 바뀌는지, 위험이 얼마나 큰지를 보면 고를 수 있습니다. 실제로는 여러 모형을 섞어 쓰기도 합니다.' }} />],
  ['repair', '유지보수 나누기', () => <SortSim sorting={sortings.repairs} rule="다 만든 뒤에 한 일을 까닭에 따라 넷으로 나눕니다." end={{ title: '여섯 가지 일을 나누었습니다', text: '잘못을 고치는 것은 유지보수의 일부일 뿐입니다. 바뀐 환경에 맞추고 더 좋게 만드는 일이 더 많습니다.' }} />]]);

function CostSim() {
  const { value: guess, turn, fresh } = useFresh(firstGuess, () => randomGuess(Math.random)), steps = useMemo(() => costSteps(guess), [guess]), { lines, effort, months, money } = costOf(guess), comma = (value: number) => value.toLocaleString('en');
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`코드가 적으면 ${comma(guess.low)}줄, 보통이면 ${comma(guess.mid)}줄, 많으면 ${comma(guess.high)}줄일 것 같습니다. ${guess.people}명이 함께 만듭니다.`}
    end={{ title: `${guess.people}명이 ${months}달 동안 ${comma(money)}만 원`, text: '사람을 두 배로 늘려도 기간이 꼭 절반이 되지는 않습니다. 말을 맞추는 길이 훨씬 빠르게 늘어나기 때문입니다.' }}
    draw={at => <table className="cs-grid"><tbody>{([['예상 줄 수', `${comma(lines)}줄`, '(적을 때 + 4 × 보통 + 많을 때) ÷ 6'], ['노력', `${effort}인월`, `줄 수 ÷ ${guess.speed}줄`], ['기간', `${months}달`, `노력 ÷ ${guess.people}명`], ['비용', `${comma(money)}만 원`, `노력 × ${guess.pay}만 원`], ['의사소통 경로', `${guess.people * (guess.people - 1) / 2}개`, 'n(n − 1) ÷ 2']] as const).map(([name, value, how], i) => <tr key={name} data-lit={i === at || undefined}><th scope="row">{name}</th><td><b>{i < at ? value : '?'}</b></td><td>{how}</td></tr>)}</tbody></table>} />;
}
function RiskSim() {
  const { value: risks, turn, fresh } = useFresh(firstRisks, () => randomRisks(Math.random)), steps = useMemo(() => riskSteps(risks), [risks]), top = worst(risks), comma = (value: number) => value.toLocaleString('en');
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="위험마다 일어날 확률과 손실을 곱해 위험 노출도를 구하고, 무엇부터 막을지 정합니다."
    end={{ title: `${josa(top.name, '을', '를')} 먼저 살핍니다`, text: '확률이나 손실이 가장 큰 것이 언제나 먼저는 아닙니다. 막는 비용보다 줄어드는 노출도가 커야 합니다.' }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">위험</th><th scope="col">확률</th><th scope="col">손실</th><th scope="col">노출도</th></tr></thead><tbody>{risks.list.map((risk, i) => <tr key={risk.name} data-lit={at > 3 ? risk === top || undefined : i === at || undefined}><td>{risk.name}</td><td>{risk.odds}%</td><td>{comma(risk.loss)}만 원</td><td><b>{i < at ? `${comma(exposure(risk))}만 원` : '?'}</b></td></tr>)}</tbody></table>} />;
}
const CostSims = modes([['cost', '비용 어림하기', CostSim], ['risk', '위험 견주기', RiskSim]]);

const NeedSim = modes([['need', '기능과 비기능', () => <SortSim sorting={sortings.needs} rule="요구를 읽고 시스템이 하는 일인지, 일을 얼마나 잘해야 하는지 가려냅니다." end={{ title: '여섯 요구를 나누었습니다', text: '비기능적 요구는 “2초 안에”처럼 수로 적어야 나중에 시험할 수 있습니다.' }} />],
  ['link', '포함과 확장', () => <SortSim sorting={sortings.links} rule="두 유스케이스나 액터 사이의 관계를 고릅니다. 언제나 하는지, 때에 따라 하는지 보세요." end={{ title: '여섯 관계를 나누었습니다', text: '포함의 화살표는 부르는 쪽에서 불리는 쪽으로, 확장의 화살표는 더해지는 쪽에서 원래 일 쪽으로 그립니다.' }} />]]);

const Tip = ({ id }: { id: string }) => <defs><marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="cs-tip" /></marker></defs>;
const floor = [[170, 28], [62, 96], [170, 96], [278, 96], [62, 168], [170, 168], [278, 168]] as const;
function FanSim() {
  const { value: chart, turn, fresh } = useFresh(firstChart, () => randomChart(Math.random)), steps = useMemo(() => fanSteps(chart), [chart]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="위의 모듈이 아래의 모듈을 부릅니다. 들어오는 선과 나가는 선을 세어 보세요."
    end={{ title: '들어오고 나가는 선을 세었습니다', text: '팬인이 큰 모듈은 여러 곳에서 다시 쓰이므로 고칠 때 조심해야 합니다. 팬아웃이 너무 크면 맡은 일이 많은 것입니다.' }}
    draw={at => { const now = steps[at] ? letters.indexOf(steps[at].now.at(-1)!) : -1, enter = steps[at]?.ask.includes('팬인'); return <svg className="cs-net cs-ai cs-plan" viewBox="0 0 340 196" role="img" aria-label={chart.calls.map((list, i) => list.length ? `${letters[i]}: ${list.map(to => letters[to]).join(', ')}` : '').filter(Boolean).join('. ')}><Tip id="cs-fan-tip" />
      {chart.calls.flatMap((list, from) => list.map(to => { const [ax, ay] = floor[from], [bx, by] = floor[to]; return <g key={`${from}${to}`} data-used={now >= 0 && (enter ? to : from) === now || undefined}><line x1={ax + (bx - ax) * .18} y1={ay + 17} x2={bx - (bx - ax) * .12} y2={by - 20} markerEnd="url(#cs-fan-tip)" /></g>; }))}
      {floor.map(([x, y], i) => <g key={i} data-here={i === now || undefined}><rect x={x - 26} y={y - 16} width="52" height="32" rx="7" /><text x={x} y={y + 5} textAnchor="middle">{letters[i]}</text></g>)}</svg>; }} />;
}
const DesignSims = modes([['bond', '결합도', () => <SortSim sorting={sortings.bonds} rule="두 모듈이 무엇으로 이어지는지 보고 결합도를 고릅니다. 표의 위에 있을수록 느슨합니다." end={{ title: '여섯 가지 이음을 나누었습니다', text: '필요한 값만 주고받는 자료 결합이 가장 좋습니다. 전역 변수는 매개변수와 반환값으로 바꾸어 보세요.' }} />],
  ['glue', '응집도', () => <SortSim sorting={sortings.glues} rule="왜 한 모듈에 모였는지 보고 응집도를 고릅니다. 표의 위에 있을수록 단단합니다." end={{ title: '여섯 모듈을 나누었습니다', text: '하는 일을 “그리고” 없이 한 문장으로 말할 수 있으면 응집도가 높습니다.' }} />], ['fan', '팬인과 팬아웃', FanSim]]);

/** 관계를 그리는 네 가지 선. 방금 고른 것을 굵게 한다. */
const TieKey = (kind?: number) => <svg className="cs-net cs-ai cs-ties" viewBox="0 0 340 116" role="img" aria-label="일반화는 빈 세모, 집합은 빈 마름모, 합성은 채운 마름모, 의존은 점선 화살표">{(['일반화', '집합', '합성', '의존'] as const).map((name, i) => { const x = 12 + i % 2 * 170, y = 28 + Math.floor(i / 2) * 56; return <g key={name} data-here={i === kind || undefined}><line x1={x} x2={x + (i === 3 ? 92 : 74)} y1={y} y2={y} strokeDasharray={i === 3 ? '5 4' : undefined} />
  <path d={i === 0 ? `M${x + 74} ${y - 9}L${x + 92} ${y}L${x + 74} ${y + 9}Z` : i === 3 ? `M${x + 82} ${y - 7}L${x + 92} ${y}L${x + 82} ${y + 7}` : `M${x + 70} ${y}L${x + 81} ${y - 7}L${x + 92} ${y}L${x + 81} ${y + 7}Z`} data-full={i === 2 || undefined} data-open={i === 3 || undefined} /><text x={x + 100} y={y + 5}>{name}</text><text x={x} y={y + 22} className="cs-small">{['아래 클래스 → 위 클래스', '부분 → 전체', '부분 → 전체', '쓰는 쪽 → 쓰이는 쪽'][i]}</text></g>; })}</svg>;
const homes: readonly (readonly (readonly [number, number])[])[] = [[[60, 100], [170, 100], [280, 100]], [[60, 100], [170, 36], [280, 100]], [[56, 48], [170, 48], [284, 48], [56, 140]]];
function StateSim() {
  const { value: story, turn, fresh } = useFresh(firstStory, () => randomStory(Math.random)), steps = useMemo(() => storySteps(story), [story]), run = useMemo(() => runStory(story), [story]), machine = machines[story.machine], home = homes[story.machine];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${machine.title}의 상태 다이어그램입니다. 화살표에 적힌 사건이 일어날 때만 옮겨 가고, 나가는 화살표가 없는 사건은 아무 일도 일으키지 않습니다.`}
    end={{ title: `마지막 상태는 ${machine.states[run.at(-1)!.to]}입니다`, text: '같은 사건이라도 지금 상태에 따라 하는 일이 다릅니다. 이것이 상태 다이어그램을 그리는 까닭입니다.' }}
    draw={at => { const now = at ? run[at - 1].to : 0; return <><svg className="cs-net cs-ai cs-plan" viewBox="0 0 340 172" role="img" aria-label={`지금 상태 ${machine.states[now]}. ` + machine.moves.map(([from, event, to]) => `${machine.states[from]}에서 ${machine.events[event]}이면 ${machine.states[to]}`).join(', ')}><Tip id="cs-state-tip" />
      {machine.moves.map(([from, event, to]) => { const [ax, ay] = home[from], [bx, by] = home[to], far = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / far, uy = (by - ay) / far, both = machine.moves.some(([a, , b]) => a === to && b === from), side = both ? 9 : 0, px = -uy * side, py = ux * side, cut = Math.abs(ux) > .9 ? 37 : Math.abs(ux) > .5 ? 36 : 20; return <g key={`${from}${event}${to}`}><line x1={ax + ux * cut + px} y1={ay + uy * cut + py} x2={bx - ux * (cut + 3) + px} y2={by - uy * (cut + 3) + py} markerEnd="url(#cs-state-tip)" /><text x={(ax + bx) / 2 + (both ? px * 2.4 : 0) + (Math.abs(ux) < .1 ? 8 : 0)} y={(ay + by) / 2 + (both ? py * 2.2 : -8) + 4 + (Math.abs(ux) < .1 ? 8 : 0)} textAnchor={Math.abs(ux) < .1 ? 'start' : 'middle'} className="cs-small">{machine.events[event]}</text></g>; })}
      {machine.states.map((name, i) => { const [x, y] = home[i]; return <g key={name} data-joined={i === now || undefined}><rect x={x - 33} y={y - 16} width="66" height="32" rx="14" /><text x={x} y={y + 5} textAnchor="middle">{name}</text></g>; })}</svg>
      <p className="cs-trail">지나온 상태 · {[machine.states[0], ...run.slice(0, at).map(each => machine.states[each.to])].join(' → ')}</p></>; }} />;
}
const ObjectSim = modes([['tie', '클래스의 관계', () => <SortSim sorting={sortings.ties} picture={TieKey} rule="두 클래스의 관계를 고릅니다. 한 종류인지, 전체가 없어질 때 남는지 보세요." end={{ title: '여섯 관계를 나누었습니다', text: '세모는 위 클래스 쪽에, 마름모는 전체 쪽에 그립니다.' }} />], ['state', '상태 따라가기', StateSim]]);

export const moreSims: Record<string, ComponentType> = { 'SE-01': ModelSim, 'SE-08': CostSims, 'SE-03': NeedSim, 'SE-04': DesignSims, 'SE-05': ObjectSim };
