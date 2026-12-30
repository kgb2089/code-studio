import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { closureSteps, firstScheme, randomScheme } from '../learning/cs/data/engine/closure';
import { edgesBy, firstActions, firstAsks, grant, graphSteps, lockSteps, randomActions, randomAsks, write, type Ask } from '../learning/cs/data/engine/concurrent';
import { firstKeys, levels, randomKeys, treeSteps, type Node } from '../learning/cs/data/engine/btree';
import { firstPair, operations, randomPair, type Table } from '../learning/cs/data/engine/operate';
import { checkpoint, crash, firstRuns, randomRuns, recoverSteps, type Mode } from '../learning/cs/data/engine/recover';
import { cases, cut, fixes, judge } from '../learning/cs/data/engine/split';
import { josa } from '../learning/cs/josa';
import { DesignSim, QuerySim } from './CsDesign';
import { CsPick, CsWalk, useFresh } from './CsWalk';

const plain = 'exam-button', main = 'study-action px-4 font-semibold';

function KeySim() {
  const { value: scheme, turn, fresh } = useFresh(firstScheme, () => randomScheme(Math.random)), steps = useMemo(() => closureSteps(scheme), [scheme]), { all, rules, sets } = scheme;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`R(${[...all].join(', ')})입니다. 화살표의 왼쪽을 모두 알면 오른쪽도 알 수 있습니다.`}
    end={{ title: '네 묶음을 모두 살폈습니다', text: '폐포가 모든 속성이면 슈퍼키이고, 하나도 뺄 수 없으면 후보키입니다.' }}
    draw={at => { const now = Math.min(Math.floor(at / 2), sets.length - 1); return <><div className="cs-rules">{rules.map(([from, to]) => <b key={from + to}>{from} → {to}</b>)}</div>
      <table className="cs-grid"><thead><tr><th scope="col">묶음</th><th scope="col">폐포</th><th scope="col">무엇일까</th></tr></thead><tbody>{sets.map((set, i) => { const [reach, kind] = [steps[i * 2], steps[i * 2 + 1]]; return <tr key={set} data-lit={i === now || undefined}><td><b>{set}</b></td><td>{at > i * 2 ? reach.options[reach.right].label : '?'}</td><td>{at > i * 2 + 1 ? kind.options[kind.right].label : '?'}</td></tr>; })}</tbody></table></>; }} />;
}

const Sheet = ({ table }: { table: Table }) => <div className="cs-sheet"><b>{table.name}</b><div className="cs-scroll"><table className="cs-grid"><thead><tr>{table.head.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead><tbody>{table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div></div>;
function AlgebraSim() {
  const { value: pair, turn, fresh } = useFresh(firstPair, () => randomPair(Math.random)), list = useMemo(() => operations(pair), [pair]), steps = useMemo(() => list.map(item => item.step), [list]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="두 표에 연산을 하면 몇 줄이 나올지 먼저 맞혀 보세요. 맞히면 결과가 아래에 나옵니다."
    end={{ title: '여섯 연산을 모두 해 보았습니다', text: '조인은 줄을 늘릴 수도 줄일 수도 있습니다. 짝의 수에 달려 있습니다.' }}
    draw={at => <><div className="cs-maps"><Sheet table={pair.left} /><Sheet table={pair.right} /></div>{at > 0 && <Sheet table={{ ...list[at - 1].result, name: `방금 한 연산의 결과 · ${list[at - 1].step.now}` }} />}</>} />;
}

/** 열을 골라 새 표로 떼어 낸다. */
function SplitSim() {
  const [turn, setTurn] = useState(0), item = cases[turn % cases.length], [at, setAt] = useState(0), [picked, setPicked] = useState<string[]>([]), [said, setSaid] = useState<{ right: boolean; text: string }>(), [missed, setMissed] = useState<ReadonlySet<number>>(new Set());
  const stage = item.stages[at], shown = stage?.show ?? item.last, count = item.stages.length;
  const go = (next: number, text?: string) => { setAt(next); setPicked([]); setSaid(text ? { right: true, text } : undefined); };
  const check = () => { const verdict = judge(item, stage, picked); if (verdict.right) go(at + 1, verdict.text); else { setSaid(verdict); if (picked.some(name => !stage.want.includes(name))) setMissed(old => new Set(old).add(at)); } };
  return <div className="cs-walk"><div className="cs-stage exam-stack"><p className="cs-text">{stage ? '열 이름을 눌러 고릅니다.' : '표를 모두 나누었습니다.'} 밑줄이 있는 열은 기본키입니다. 지금은 <b>{stage?.form ?? '제3정규형'}</b>입니다.</p>
    <div data-guide="cs-draw" className="cs-draw">{shown.map(id => { const sheet = item.sheets[id], now = stage?.table === id; return <div key={id} className="cs-sheet"><b>{sheet.name}</b><div className="cs-scroll"><table className="cs-grid cs-split" data-now-table={now || undefined}><thead><tr>{sheet.head.map(name => { const key = sheet.keys.includes(name); return <th key={name} scope="col">{now && !key && name !== stage.by ? <button type="button" aria-pressed={picked.includes(name)} onClick={() => { setSaid(undefined); setPicked(picked.includes(name) ? picked.filter(each => each !== name) : [...picked, name]); }}>{name}</button> : key ? <u>{name}</u> : name}</th>; })}</tr></thead>
      <tbody>{cut(item, id).map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} data-same={cell === item.repeat.value && sheet.head[j] === item.repeat.column || undefined} data-picked={now && picked.includes(sheet.head[j]) || undefined}>{cell}</td>)}</tr>)}</tbody></table></div></div>; })}</div></div>
    <section data-guide="cs-guess" className="cs-side exam-stack">{stage ? <><p className="cs-now">나누기 {at + 1} / {count} · {stage.kind} 함수 종속</p><h3>{josa(stage.by, '을', '를')} 알면 정해지는 열을 모두 고르세요</h3><button type="button" className={main} onClick={check}>고른 열 떼어 내기</button></>
      : <><p className="cs-now">모두 끝남</p><h3>한 사실을 한 곳에만 적었습니다</h3><p className="cs-text">{count}번 가운데 {count - missed.size}번을 한 번에 맞혔습니다. 표는 늘었지만 고칠 곳은 줄었습니다.</p></>}
      <p role="status" className="cs-said" data-right={said?.right}>{said?.text}</p>
      <p className="cs-text">‘{item.repeat.value}’{josa(item.repeat.value, '이', '가').slice(item.repeat.value.length)} 바뀌면 고쳐야 하는 칸 <b className="cs-fixes">{fixes(item, shown)}</b></p>
      <progress max={count} value={at} aria-label="지나온 걸음" />
      <div className="exam-row cs-steps"><button type="button" className={plain} disabled={!at} onClick={() => go(at - 1)}>이전</button>
        {stage ? <button type="button" className={plain} onClick={() => { setMissed(old => new Set(old).add(at)); go(at + 1, stage.told); }}>답 보고 넘기기</button> : <button type="button" className={main} onClick={() => { setMissed(new Set()); go(0); }}>처음부터</button>}
        <button data-guide="cs-fresh" type="button" className={plain} onClick={() => { setTurn(turn + 1); setMissed(new Set()); go(0); }}>다른 값으로</button></div></section></div>;
}

function RecoverSim() {
  const { value: runs, turn, fresh } = useFresh(firstRuns, () => randomRuns(Math.random)), [mode, setMode] = useState<Mode>('now'), steps = useMemo(() => recoverSteps(runs, mode), [runs, mode]), x = (time: number) => 34 + time * 3, high = 40 + runs.length * 34;
  return <><CsPick<Mode> label="갱신 방식" value={mode} options={[['now', '즉시 갱신'], ['later', '지연 갱신']]} pick={setMode} />
    <CsWalk key={mode + turn} steps={steps} fresh={fresh} rule={mode === 'now' ? '확정하기 전에도 고친 값이 디스크에 적힐 수 있습니다. 장애 뒤에 트랜잭션마다 할 일을 고르세요.' : '확정할 때까지 로그에만 적고 디스크는 건드리지 않습니다. 장애 뒤에 트랜잭션마다 할 일을 고르세요.'}
      end={{ title: '회복을 마쳤습니다', text: mode === 'now' ? '지연 갱신에서는 무엇이 달라지는지 같은 것으로 해 보세요.' : '지연 갱신에서는 되돌릴 것이 없어 UNDO가 나오지 않았습니다.' }}
      draw={at => <><svg className="cs-lines" viewBox={`0 0 340 ${high + 8}`} role="img" aria-label={runs.map(({ name, commit }) => `${name} ${commit === undefined ? '확정 못 함' : commit < checkpoint ? '검사점 앞에서 확정' : '검사점 뒤에 확정'}`).join(', ')}>
        <line x1={x(checkpoint)} x2={x(checkpoint)} y1="22" y2={high} className="cs-check" /><line x1={x(crash)} x2={x(crash)} y1="22" y2={high} className="cs-crash" /><text x={x(checkpoint)} y="15" textAnchor="middle">검사점</text><text x={x(crash)} y="15" textAnchor="middle">장애</text>
        {runs.map((run, i) => { const y = 42 + i * 34, end = run.commit ?? crash; return <g key={run.name} data-main={i === at || undefined} data-open={run.commit === undefined || undefined}><text x="4" y={y + 5}>{run.name}</text><path d={`M${x(run.from)} ${y}H${x(end)}`} /><circle cx={x(run.from)} cy={y} r="4" />{run.commit !== undefined && <><circle cx={x(end)} cy={y} r="7" /><path d={`M${x(end) - 3} ${y}l2.5 3l4 -6`} className="cs-tick" /></>}</g>; })}</svg>
        <p className="cs-legend">큰 동그라미는 COMMIT입니다. 선이 장애까지 이어지면 확정하지 못한 것입니다.</p>
        {at > 0 && <div className="cs-rules">{steps.slice(0, at).map((step, i) => <b key={i}>{runs[i].name} {step.options[step.right].label}</b>)}</div>}</>} /></>;
}

const seats: Record<number, readonly [number, number]> = { 1: [60, 34], 2: [220, 34], 3: [140, 132] };
function Graph({ edges }: { edges: readonly (readonly [number, number])[] }) {
  return <svg className="cs-net cs-prec" viewBox="0 0 280 166" role="img" aria-label={'선행 그래프: ' + (edges.map(([a, b]) => `T${a}에서 T${b}`).join(', ') || '화살표 없음')}><defs><marker id="cs-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" /></marker></defs>
    {edges.map(([a, b]) => { const [ax, ay] = seats[a], [bx, by] = seats[b], far = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / far, uy = (by - ay) / far, side = edges.some(([from, to]) => from === b && to === a) ? 9 : 0; return <line key={`${a}${b}`} x1={ax + ux * 24 - uy * side} y1={ay + uy * 24 + ux * side} x2={bx - ux * 24 - uy * side} y2={by - uy * 24 + ux * side} markerEnd="url(#cs-tip)" />; })}
    {[1, 2, 3].map(who => <g key={who}><circle cx={seats[who][0]} cy={seats[who][1]} r="21" /><text x={seats[who][0]} y={seats[who][1] + 5} textAnchor="middle">T{who}</text></g>)}</svg>;
}
function LockTable({ asks, at }: { asks: readonly Ask[]; at: number }) {
  const locks = grant(asks), now = locks[Math.min(at, asks.length) - 1], items = ['A', 'B', 'C'];
  return <><table className="cs-grid"><thead><tr><th scope="col">데이터</th><th scope="col">걸린 잠금</th><th scope="col">기다리는 것</th></tr></thead><tbody>{items.map(what => <tr key={what} data-lit={asks[at]?.what === what || undefined}><td><b>{what}</b></td>{[now?.held, now?.waiting].map((list, i) => <td key={i}>{list?.filter(ask => ask.what === what).map(ask => `T${ask.who} ${ask.mode}`).join(', ') || '없음'}</td>)}</tr>)}</tbody></table>
    <ol className="cs-log">{asks.slice(0, at + 1).map((ask, i) => <li key={i} aria-current={i === at || undefined}>{i + 1}. T{ask.who} · {ask.what}에 {ask.mode} 잠금{i < at && (locks[i].granted ? ' → 얻음' : ' → 기다림')}</li>)}</ol></>;
}
function ConcurrentSim() {
  const [way, setWay] = useState<'graph' | 'lock'>('graph'), graph = useFresh(firstActions, () => randomActions(Math.random)), lock = useFresh(firstAsks, () => randomAsks(Math.random)), steps = useMemo(() => way === 'graph' ? graphSteps(graph.value) : lockSteps(lock.value), [way, graph.value, lock.value]), { turn, fresh } = way === 'graph' ? graph : lock;
  const added = useMemo(() => edgesBy(graph.value), [graph.value]);
  return <><CsPick<'graph' | 'lock'> label="살펴볼 것" value={way} options={[['graph', '선행 그래프'], ['lock', '잠금과 교착 상태']]} pick={setWay} />
    <CsWalk key={way + turn} steps={steps} fresh={fresh} rule={way === 'graph' ? '연산을 하나씩 보며, 앞의 것과 충돌하면 먼저 한 쪽에서 화살표를 그립니다. r은 읽기, w는 쓰기입니다.' : '두 트랜잭션이 잠금을 요청합니다. 아무도 아직 풀지 않습니다. S는 공유, X는 배타입니다.'}
      end={{ title: way === 'graph' ? '스케줄을 판정했습니다' : '기다림을 판정했습니다', text: way === 'graph' ? '순환이 없으면 화살표를 거스르지 않는 차례가 직렬 차례입니다.' : '서로 기다리면 교착 상태입니다. 2단계 로킹만으로는 막지 못합니다.' }}
      draw={(at): ReactNode => way === 'graph' ? <><div className="cs-rules">{graph.value.map((action, i) => <b key={i} data-now={i === at + 1 || undefined} data-later={i > at + 1 || undefined}>{write(action)}</b>)}</div><Graph edges={added.slice(0, at + 1).flat()} /></> : <LockTable asks={lock.value} at={at} />} /></>;
}

function Tree({ root, full }: { root: Node; full?: Node }) {
  const rows = levels(root), size = (node: Node) => node.keys.length * 28 + 12, place = new Map<Node, number>(); let edge = 6;
  for (const leaf of rows.at(-1)!) { place.set(leaf, edge + size(leaf) / 2); edge += size(leaf) + 12; }
  for (const row of rows.slice(0, -1).reverse()) for (const node of row) place.set(node, (place.get(node.kids[0])! + place.get(node.kids.at(-1)!)!) / 2);
  const wide = Math.max(edge, 320), shift = (wide - edge) / 2;
  return <svg className="cs-net cs-tree" viewBox={`0 0 ${wide} ${rows.length * 74 - 24}`} role="img" aria-label={rows.map((row, i) => `${i + 1}층 ${row.map(node => node.keys.join(' ')).join(' / ')}`).join(', ')}>
    {rows.flatMap((row, i) => row.flatMap((node, k) => node.kids.map((kid, j) => <line key={`${i}${k}${j}`} x1={shift + place.get(node)! - size(node) / 2 + size(node) * j / (node.kids.length - 1)} y1={i * 74 + 42} x2={shift + place.get(kid)!} y2={i * 74 + 82} />)))}
    {rows.flatMap((row, i) => row.map((node, k) => <g key={`${i}-${k}`} data-full={node === full || undefined}><rect x={shift + place.get(node)! - size(node) / 2} y={i * 74 + 8} width={size(node)} height="34" rx="8" />{node.keys.map((key, j) => <text key={key} x={shift + place.get(node)! - size(node) / 2 + 20 + j * 28} y={i * 74 + 30} textAnchor="middle">{key}</text>)}</g>))}</svg>;
}
function TreeSim() {
  const { value: keys, turn, fresh } = useFresh(firstKeys, () => randomKeys(Math.random)), { steps, scenes, root } = useMemo(() => treeSteps(keys), [keys]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="차수 3인 B-트리입니다. 한 노드에 키는 둘까지 들어가고, 셋이 되면 나눕니다."
    end={{ title: `${levels(root).length}층 나무가 되었습니다`, text: '어느 잎이든 깊이가 같습니다. 루트가 나뉠 때만 한 층이 늘었습니다.' }}
    draw={at => { const scene = scenes[at]; return <><div className="cs-rules">{keys.map(key => <b key={key} data-now={scene?.key === key || undefined} data-later={scene && keys.indexOf(key) > keys.indexOf(scene.key) || undefined}>{key}</b>)}</div><Tree root={scene?.root ?? root} full={scene?.full} /></>; }} />;
}

export const csSims: Record<string, ComponentType> = { 'DB-01': KeySim, 'DB-02': AlgebraSim, 'DB-03': SplitSim, 'DB-04': RecoverSim, 'DB-05': ConcurrentSim, 'DB-06': TreeSim, 'DB-07': DesignSim, 'DB-08': QuerySim };
