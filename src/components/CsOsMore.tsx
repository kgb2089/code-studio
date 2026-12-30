import { useMemo, useState } from 'react';
import { deadlineSteps, earliest, firstTasks, randomTasks, span } from '../learning/cs/os/engine/deadline';
import { families, familySteps, firstDeeds, kids, randomDeeds, tellDeed, type Deed } from '../learning/cs/os/engine/family';
import { feedback, feedbackSteps, firstCrowd, quanta, randomCrowd } from '../learning/cs/os/engine/feedback';
import { firstVisits, randomVisits, resident, residentSteps, wide } from '../learning/cs/os/engine/resident';
import { firstRoom, place, randomRoom, segmentSteps } from '../learning/cs/os/engine/segments';
import { ability, endOf, plans, startBusy, stepBusy, type Busy } from '../learning/cs/os/engine/semaphore';
import { bitmaps, bitmapSteps, chainSteps, firstBitmap, firstChain, firstRaid, follow, fourBits, parityAt, raidSteps, randomBitmap, randomChain, randomRaid, restore } from '../learning/cs/os/engine/storage';
import { firstTables, randomTables, tableSteps, walkTables } from '../learning/cs/os/engine/twolevel';
import { josa } from '../learning/cs/josa';
import { CsGantt } from './CsGantt';
import { CsPick, CsWalk, useFresh } from './CsWalk';

const plain = 'exam-button';
const fateNames = { alive: '실행 중', zombie: '좀비', orphan: '고아 (실행 중)', gone: '' }, parentNames = { run: '실행 중', blocked: 'wait에서 대기', ended: '끝남' };
function FamilySim() {
  const { value: deeds, turn, fresh } = useFresh<readonly Deed[]>(firstDeeds, () => randomDeeds(Math.random)), all = useMemo(() => families(deeds), [deeds]), steps = useMemo(() => familySteps(deeds), [deeds]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="부모가 자식 A, B, C를 만들었습니다. 일이 하나씩 일어날 때마다 어떻게 되는지 맞혀 보세요."
    end={{ title: '모두 끝나고 표가 비었습니다', text: '좀비는 자식이 먼저 끝났을 때, 고아는 부모가 먼저 끝났을 때 생겼습니다. 거두는 것은 부모의 wait나 init입니다.' }}
    draw={at => { const now = all[at]; return <><table className="cs-grid"><caption>프로세스 표</caption><thead><tr><th scope="col">프로세스</th><th scope="col">상태</th><th scope="col">부모</th></tr></thead><tbody>
      <tr><td><b>부모 P</b></td><td>{parentNames[now.parent]}</td><td>셸</td></tr>
      {kids.map(kid => { const fate = now.fates[kid]; return <tr key={kid} data-lit={deeds[at - 1] === kid || undefined} data-gone={fate === 'gone' || undefined}><td><b>자식 {kid}</b></td><td>{fateNames[fate] || '표에서 지워짐'}</td><td>{fate === 'gone' ? '' : fate === 'orphan' ? 'init' : 'P'}</td></tr>; })}</tbody></table>
      <ol className="cs-log" aria-label="일어난 일">{deeds.slice(0, at + 1).map((deed, i) => <li key={i} aria-current={i === at ? 'step' : undefined}>{i + 1}. {tellDeed(deed)}</li>)}</ol></>; }} />;
}
function FeedbackSim() {
  const { value: jobs, turn, fresh } = useFresh(firstCrowd, () => randomCrowd(Math.random)), turns = useMemo(() => feedback(jobs), [jobs]), steps = useMemo(() => feedbackSteps(jobs), [jobs]), total = turns.at(-1)!.to;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="새로 온 것은 0번 줄에 섭니다. 할당 시간을 다 쓰면 한 줄 아래로 갑니다. 위의 줄이 비어야 아래 줄을 실행하고, 쓰던 구간은 마칩니다."
    end={{ title: `${total}초에 모두 끝났습니다`, text: `끝난 차례는 ${turns.filter(each => each.next === undefined).map(each => jobs[each.who].name).join(', ')}입니다. 짧은 일이 먼저 끝나고 긴 일은 아래로 내려갔습니다.` }}
    draw={at => { const index = Math.floor(at / 2), going = at % 2 === 1, now = turns[index], queues = now ? going ? now.queues.map(queue => queue.filter(who => who !== now.who)) : now.queues : quanta.map(() => []); return <><div className="cs-states">
      {queues.map((queue, level) => <div key={level} data-main={going && now.level === level || undefined}><b>{level}번 줄 · {quanta[level]}초</b><p>{going && now.level === level && <span className="cs-chip" data-color={now.who} data-run>{jobs[now.who].name} 실행</span>}{queue.map(who => <span key={who} className="cs-chip" data-color={who}>{jobs[who].name}</span>)}{!queue.length && !(going && now.level === level) && <small>비었음</small>}</p></div>)}</div>
      <CsGantt rows={jobs.map(job => ({ name: job.name, note: `도착 ${job.come} · 실행 ${job.need}` }))} parts={turns} total={total} now={now ? going ? now.to : now.from : total} /></>; }} />;
}
function DeadlineSim() {
  const { value: tasks, turn, fresh } = useFresh(firstTasks, () => randomTasks(Math.random)), { stretches } = useMemo(() => earliest(tasks, span), [tasks]), steps = useMemo(() => deadlineSteps(tasks), [tasks]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="주기마다 같은 일이 다시 오고, 다음 주기가 시작하는 때가 마감입니다. 마감이 가장 빠른 것을 실행합니다. 같으면 쓰던 것, 그다음에는 번호가 작은 것입니다."
    end={{ title: '마감을 모두 지켰습니다', text: `(실행 시간 ÷ 주기)를 모두 더하면 ${tasks.map(task => `${task.need}/${task.period}`).join(' + ')}이고 1을 넘지 않습니다.` }}
    draw={at => <><CsGantt rows={tasks.map(task => ({ name: task.name, note: `주기 ${task.period} · 실행 ${task.need}` }))} parts={stretches} total={span} now={stretches[at]?.from ?? span} marks={(who, second) => second % tasks[who].period === 0} />
      <p className="exam-note cs-legend"><i data-start />왼쪽에 굵은 선이 있는 칸에서 새 일이 옵니다.</p></>} />;
}
const controls = [['family', 'fork와 wait'], ['feedback', '다단계 피드백 큐'], ['deadline', 'EDF']] as const;
export function ControlSim() {
  const [mode, setMode] = useState<typeof controls[number][0]>('family');
  return <><CsPick<typeof controls[number][0]> label="해 볼 것" value={mode} options={controls} pick={setMode} />{mode === 'family' ? <FamilySim /> : mode === 'feedback' ? <FeedbackSim /> : <DeadlineSim />}</>;
}

export function SemaphoreSim() {
  const [id, setId] = useState(plans[0].id), plan = plans.find(item => item.id === id)!, [past, setPast] = useState<Busy[]>([startBusy(plan)]), now = past.at(-1)!, over = endOf(plan, now), able = plan.actors.map((_, who) => ability(plan, now, who));
  const choose = (next: string) => { setId(next); setPast([startBusy(plans.find(item => item.id === next)!)]); };
  const halted = plan.actors.flatMap((actor, who) => able[who] === 'blocked' ? [`${actor.name} (${(actor.lines[now.at[who]] as { sem: string }).sem})`] : []), said = over ? plan[over] : halted.length ? `기다리는 중: ${halted.join(', ')}` : plan.goal;
  return <><CsPick label="풀 문제" value={id} options={plans.map(item => [item.id, item.name] as const)} pick={choose} />
    <div className="cs-walk"><div className="cs-stage exam-stack"><p className="cs-text">{plan.note}</p>
      <div data-guide="cs-draw" className="cs-draw">
        <p className="cs-shared">{Object.entries(now.sems).map(([name, value]) => <b key={name}>{name} = {value}</b>)}{plan.readers && <b>수 = {now.readers}</b>}{plan.room && <span role="img" aria-label={`상자에 ${now.items}개`} className="cs-room">{Array.from({ length: plan.room }, (_, i) => <i key={i} data-on={i < now.items || undefined} />)}</span>}</p>
        <div className="cs-threads cs-actors">{plan.actors.map((actor, who) => <div key={actor.name}><b><span className="cs-chip" data-color={who}>{actor.name}</span>{actor.times > 1 && ` ${Math.min(now.round[who] + 1, actor.times)}/${actor.times}번째`}</b>
          <ol>{actor.lines.map((line, i) => { const done = able[who] === 'done'; return <li key={i} aria-current={!done && i === now.at[who] ? 'step' : undefined} data-past={done || i < now.at[who] || undefined}><code>{line.text}</code></li>; })}</ol></div>)}</div>
        {now.log.length > 0 && <ol className="cs-log" aria-label="한 일">{now.log.map((line, i) => <li key={i}>{i + 1}. {line}</li>)}</ol>}</div></div>
      <section data-guide="cs-guess" className="cs-side exam-stack"><p className="cs-now">{past.length - 1}줄 실행함</p><h3>{over ? '모두 멈췄습니다' : '어느 쪽을 한 줄 실행할까요?'}</h3>
        <div className="cs-picks">{plan.actors.map((actor, who) => <button key={actor.name} type="button" className={plain} disabled={able[who] !== 'go'} onClick={() => setPast([...past, stepBusy(plan, now, who)])}><b>{actor.name}</b><span>{able[who] === 'done' ? '끝남' : able[who] === 'blocked' ? '기다림' : actor.lines[now.at[who]].text}</span></button>)}</div>
        <p role="status" className="cs-said" data-right={over ? over === 'done' : undefined}>{said}</p>
        <div className="exam-row cs-steps"><button type="button" className={plain} disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>이전</button><button data-guide="cs-fresh" type="button" className={plain} disabled={past.length < 2} onClick={() => setPast([startBusy(plan)])}>처음부터</button></div></section></div></>;
}

function SegmentSim() {
  const { value: room, turn, fresh } = useFresh(firstRoom, () => randomRoom(Math.random)), steps = useMemo(() => segmentSteps(room), [room]), starts = useMemo(() => room.asks.reduce<number[]>((all, [which, offset]) => [...all, all.at(-1)! + (place(room.table[which], offset) === undefined ? 1 : 2)], [0]), [room]), top = 7000;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="주소는 (세그먼트 번호, 변위)입니다. 변위가 한계보다 작은지 먼저 보고, 맞으면 기준을 더합니다."
    end={{ title: '주소 네 개를 모두 확인했습니다', text: '한계를 벗어난 주소는 더하기 전에 막았습니다. 다른 프로그램의 메모리를 지키는 방법입니다.' }}
    draw={at => { const which = Math.max(0, starts.findIndex(start => start > at) - 1), ended = at >= steps.length, [segment, offset] = room.asks[ended ? room.asks.length - 1 : which], found = place(room.table[segment], offset), known = ended ? room.asks.length : which; return <>
      <p className="cs-address"><span><small>세그먼트</small><b>{segment}</b></span><span><small>변위</small><b>{offset}</b></span><span aria-hidden>→</span><span><small>물리 주소</small><b>{ended ? found ?? '벗어남' : '?'}</b></span></p>
      <div className="cs-maps cs-segments"><div><b>세그먼트 테이블</b><table className="cs-grid"><thead><tr><th scope="col">번호</th><th scope="col">기준</th><th scope="col">한계</th></tr></thead><tbody>{room.table.map((each, i) => <tr key={each.name} data-lit={i === segment || undefined}><td>{i} {each.name}</td><td>{each.base}</td><td>{each.limit}</td></tr>)}</tbody></table></div>
        <div><b>실제 메모리</b><ol className="cs-frames">{[...room.table].map((each, i) => ({ ...each, i })).sort((a, b) => a.base - b.base).map(each => <li key={each.name} data-lit={each.i === segment || undefined}><small>{each.base}부터 {each.base + each.limit - 1}까지</small><b>{each.name}</b></li>)}</ol><p className="exam-note">0번지부터 {top - 1}번지까지 가운데 세 곳에 놓였습니다.</p></div></div>
      {known > 0 && <ul className="cs-log" aria-label="확인한 주소">{room.asks.slice(0, known).map(([a, b]) => <li key={`${a}-${b}`}>({a}, {b}) → {place(room.table[a], b) ?? '한계를 벗어남'}</li>)}</ul>}</>; }} />;
}
function TableSim() {
  const { value: tables, turn, fresh } = useFresh(firstTables, () => randomTables(Math.random)), steps = useMemo(() => tableSteps(tables), [tables]), starts = useMemo(() => tables.asks.reduce<number[]>((all, ask) => [...all, all.at(-1)! + (walkTables(tables, ask).frame === undefined ? 2 : 3)], [0]), [tables]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="쉽게 하려고 10진수로 나눕니다. 천의 자리는 바깥 번호, 백의 자리는 안쪽 번호, 나머지 두 자리는 변위입니다. 페이지 하나는 100칸입니다."
    end={{ title: '주소 네 개를 모두 따라갔습니다', text: '쓰지 않는 범위에는 안쪽 테이블이 없었습니다. 그만큼 메모리를 아낀 대신, 값 하나를 읽을 때 메모리를 세 번 보았습니다.' }}
    draw={at => { const ended = at >= steps.length, which = ended ? tables.asks.length - 1 : starts.findIndex(start => start > at) - 1, part = ended ? 3 : at - starts[which], logical = tables.asks[which], found = walkTables(tables, logical), known = ended ? tables.asks.length : which; return <>
      <p className="cs-address"><span><small>논리 주소</small><b>{logical.toLocaleString('en')}</b></span><span aria-hidden>→</span><span><small>바깥</small><b>{part > 0 ? found.outer : '?'}</b></span><span><small>안쪽</small><b>{part > 1 ? found.inner : '?'}</b></span><span><small>변위</small><b>{part > 1 ? found.offset : '?'}</b></span></p>
      <div className="cs-tables"><div><b>바깥 테이블</b><table className="cs-grid"><tbody>{tables.outer.map((table, i) => <tr key={i} data-lit={part > 0 && i === found.outer || undefined}><th scope="row">{i}</th><td>{table ? `테이블 ${i}` : '없음'}</td></tr>)}</tbody></table></div>
        {tables.outer.map((table, i) => table && <div key={i}><b>안쪽 테이블 {i}</b><table className="cs-grid"><tbody>{table.map((frame, k) => <tr key={k} data-lit={part > 1 && i === found.outer && k === found.inner || undefined}><th scope="row">{k}</th><td>{frame === null ? '없음' : `프레임 ${frame}`}</td></tr>)}</tbody></table></div>)}</div>
      {known > 0 && <ul className="cs-log" aria-label="바꾼 주소">{tables.asks.slice(0, known).map(each => { const done = walkTables(tables, each); return <li key={each}>{each.toLocaleString('en')} → {done.address?.toLocaleString('en') ?? (done.frame === null ? '페이지 부재' : '안쪽 테이블이 없음')} · 메모리 {done.looks}번</li>; })}</ul>}</>; }} />;
}
function ResidentSim() {
  const { value: refs, turn, fresh } = useFresh(firstVisits, () => randomVisits(Math.random)), visits = useMemo(() => resident(refs, wide), [refs]), steps = useMemo(() => residentSteps(refs), [refs]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`부재가 나면 바로 앞의 부재에서 지난 시간을 봅니다. ${wide}보다 짧으면 넣기만 하고, ${wide} 이상이면 참조 비트가 0인 것을 거두고 나머지를 0으로 바꾼 뒤 넣습니다. 처음에는 시각 0에 부재가 있었다고 봅니다.`}
    end={{ title: `부재 ${visits.filter(visit => !visit.hit).length}번, 거둔 페이지 ${visits.reduce((sum, visit) => sum + visit.out.length, 0)}개`, text: '부재가 잦을 때는 프레임이 늘고, 뜸해지면 한동안 쓰지 않은 것이 거두어졌습니다.' }}
    draw={at => { const set = at ? visits[at - 1].after : []; return <><div className="cs-scroll"><table className="cs-pages"><thead><tr><th scope="row">시각</th>{refs.map((_, i) => <td key={i}>{i + 1}</td>)}</tr><tr><th scope="row">쓰는 페이지</th>{refs.map((page, i) => <th key={i} scope="col" data-now={i === at || undefined}>{page}</th>)}</tr></thead>
      <tbody><tr className="cs-verdicts"><th scope="row">결과</th>{visits.map((visit, i) => <td key={i}>{i < at ? visit.hit ? '적중' : '부재' : ''}</td>)}</tr><tr className="cs-verdicts"><th scope="row">거둠</th>{visits.map((visit, i) => <td key={i}>{i < at ? visit.out.join(',') : ''}</td>)}</tr></tbody></table></div>
      <p className="cs-shared"><b>적재 집합</b>{set.length ? set.map(([page, used]) => <span key={page} className="cs-page" data-used={used || undefined}><b>{page}</b><small>참조 {used}</small></span>) : <span>비었음</span>}</p></>; }} />;
}
const stores = [['segment', '세그먼트'], ['table', '2단계 테이블'], ['resident', '적재 집합']] as const;
export function MemorySim() {
  const [mode, setMode] = useState<typeof stores[number][0]>('segment');
  return <><CsPick<typeof stores[number][0]> label="해 볼 것" value={mode} options={stores} pick={setMode} />{mode === 'segment' ? <SegmentSim /> : mode === 'table' ? <TableSim /> : <ResidentSim />}</>;
}

function ChainSim() {
  const { value: chain, turn, fresh } = useFresh(firstChain, () => randomChain(Math.random)), steps = useMemo(() => chainSteps(chain), [chain]), paths = chain.files.map(file => follow(chain.fat, file.start));
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="파일 할당 표(FAT)에는 블록마다 다음 블록의 번호가 적혀 있습니다. 두 파일을 처음부터 끝까지 따라가세요."
    end={{ title: '두 파일을 모두 읽었습니다', text: '블록이 흩어져 있어도 표만 따라가면 됩니다. 대신 중간 블록의 번호를 알려면 앞에서부터 세어 가야 합니다.' }}
    draw={at => { const first = Math.min(at, paths[0].length - 1), on = at < paths[0].length ? 0 : 1, here = at >= steps.length ? undefined : on ? paths[1][at - paths[0].length] : paths[0][first], seen = [...paths[0].slice(0, at + 1), ...paths[1].slice(0, Math.max(0, at - paths[0].length + 1))]; return <>
      <p className="cs-shared">{chain.files.map((file, i) => <span key={file.name}><span className="cs-chip" data-color={i}>파일 {file.name}</span> 시작 {file.start}번</span>)}</p>
      <ol className="cs-cells" aria-label="파일 할당 표">{chain.fat.map((next, block) => { const owner = paths.findIndex(path => path.includes(block)); return <li key={block} data-color={seen.includes(block) ? owner : undefined} data-here={block === here || undefined}><small>{block}번</small><b>{next === null ? '빈칸' : next < 0 ? '끝' : `→ ${next}`}</b></li>; })}</ol>
      <ul className="cs-log" aria-label="읽은 차례">{chain.files.map((file, i) => { const read = paths[i].filter(block => seen.includes(block)); return read.length > 0 && <li key={file.name}>파일 {file.name}: {read.join(' → ')}</li>; })}</ul></>; }} />;
}
function BitmapSim() {
  const { value: map, turn, fresh } = useFresh(firstBitmap, () => randomBitmap(Math.random)), all = useMemo(() => bitmaps(map), [map]), steps = useMemo(() => bitmapSteps(map), [map]), asks = map.wishes.flatMap((wish, i) => wish.do === 'save' ? [i] : []);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="비트맵에서 1은 쓰는 블록, 0은 빈 블록입니다. 파일을 이어진 블록에 담습니다. 앞에서부터 보아 처음으로 넉넉한 곳에 넣습니다."
    end={{ title: '네 번의 요청을 처리했습니다', text: '빈 블록의 수가 넉넉해도 이어진 자리가 없으면 담지 못했습니다. 연결 할당이나 색인 할당이라면 흩어진 블록에도 담을 수 있습니다.' }}
    draw={at => { const bits = at >= steps.length ? all.at(-1)! : all[asks[at]], old = at > 0 ? all[asks[at - 1]] : bits; return <><ol className="cs-cells" data-wide aria-label="비트맵">{bits.map((bit, i) => <li key={i} data-color={bit ? 0 : undefined} data-here={bit !== old[i] || undefined}><small>{i}</small><b>{bit}</b></li>)}</ol>
      <p className="exam-note cs-legend"><i data-color="0" />쓰는 블록 · 빈 블록 {bits.filter(bit => !bit).length}개 · 테두리는 방금 바뀐 블록</p></>; }} />;
}
function RaidSim() {
  const { value: raid, turn, fresh } = useFresh(firstRaid, () => randomRaid(Math.random)), steps = useMemo(() => raidSteps(raid), [raid]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`RAID 5에서 디스크 ${josa(String(raid.dead + 1), '이', '가')} 고장 났습니다. 줄마다 남은 세 블록을 XOR 해서 사라진 값을 구하세요.`}
    end={{ title: `디스크 ${josa(String(raid.dead + 1), '을', '를')} 모두 되살렸습니다`, text: '패리티의 자리는 줄마다 달랐지만 구하는 방법은 같았습니다. 디스크 두 개가 함께 고장 나면 이 방법으로는 되살릴 수 없습니다.' }}
    draw={at => <><div className="cs-scroll"><table className="cs-grid cs-raid"><thead><tr><th scope="col">줄</th>{[0, 1, 2, 3].map(disk => <th key={disk} scope="col">디스크 {disk + 1}</th>)}</tr></thead><tbody>{raid.rows.map((row, i) => <tr key={i} data-lit={i === at || undefined}><th scope="row">{i + 1}</th>{row.map((value, disk) => <td key={disk} data-dead={disk === raid.dead && i >= at || undefined}><code>{disk === raid.dead ? i < at ? fourBits(restore(row, disk)) : '????' : fourBits(value)}</code>{parityAt(i) === disk && <small>패리티</small>}</td>)}</tr>)}</tbody></table></div></>} />;
}
const disks = [['chain', 'FAT 따라가기'], ['bitmap', '비트맵'], ['raid', 'RAID 5']] as const;
export function StorageSim() {
  const [mode, setMode] = useState<typeof disks[number][0]>('chain');
  return <><CsPick<typeof disks[number][0]> label="해 볼 것" value={mode} options={disks} pick={setMode} />{mode === 'chain' ? <ChainSim /> : mode === 'bitmap' ? <BitmapSim /> : <RaidSim />}</>;
}
