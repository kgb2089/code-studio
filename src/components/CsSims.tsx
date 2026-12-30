import { useMemo, useState, type ComponentType } from 'react';
import { Lock } from 'lucide-react';
import { addressSteps, firstMemory, randomMemory, translate } from '../learning/cs/os/engine/address';
import { diskSteps, firstDisk, randomDisk, sweepDisk, type Sweep } from '../learning/cs/os/engine/disk';
import { firstRefs, pageSteps, randomRefs, replacePages, type Swap } from '../learning/cs/os/engine/pages';
import { firstJobs, randomJobs, schedule, scheduleSteps, type Rule } from '../learning/cs/os/engine/schedule';
import { firstStory, moments, randomStory, stateSteps, tell } from '../learning/cs/os/engine/states';
import { ability, ending, setups, startThreads, stepThread, type Threads } from '../learning/cs/os/engine/threads';
import { ControlSim, MemorySim, SemaphoreSim, StorageSim } from './CsOsMore';
import { CsBars, CsPick, CsWalk, useFresh } from './CsWalk';

const short = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });

function StatesSim() {
  const { value: story, turn, fresh } = useFresh(firstStory, () => randomStory(Math.random)), all = useMemo(() => moments(story), [story]), steps = useMemo(() => stateSteps(story), [story]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="CPU는 하나입니다. 비면 준비 줄의 맨 앞이 씁니다. 사건이 일어난 프로세스의 다음 상태를 맞혀 보세요."
    end={{ title: '상태를 끝까지 따라갔습니다', text: '대기에서 돌아올 때는 늘 준비를 거쳤습니다. 그림의 화살표에 대기 → 실행이 없는 까닭입니다.' }}
    draw={at => { const now = all[at], chip = (who: number) => <span key={who} className="cs-chip" data-color={who}>{story.names[who]}</span>; return <><div className="cs-states">
      <div><b>준비 줄</b><p>{now.ready.length ? now.ready.map(chip) : <small>비었음</small>}</p></div><div data-main><b>CPU 실행</b><p>{now.running === undefined ? <small>쉬는 중</small> : chip(now.running)}</p></div><div><b>대기</b><p>{now.waiting.length ? now.waiting.map(chip) : <small>비었음</small>}</p></div></div>
      {now.ended.length > 0 && <p className="exam-note">종료 · {now.ended.map(who => story.names[who]).join(', ')}</p>}
      <ol className="cs-log" aria-label="일어난 사건">{story.events.slice(0, at + 1).map((event, i) => <li key={i} aria-current={i === at ? 'step' : undefined}>{i + 1}. {tell(story, event)}</li>)}</ol></>; }} />;
}

const rules: [Rule, string, string][] = [['fcfs', 'FCFS', '먼저 도착한 차례대로, 한번 시작하면 끝날 때까지 실행합니다.'], ['sjf', 'SJF', '기다리는 것 가운데 실행 시간이 가장 짧은 것을 끝까지 실행합니다.'],
  ['srtf', 'SRTF', '새로 도착할 때마다 남은 시간을 견주어 가장 적게 남은 것을 실행합니다. 같으면 쓰던 것이 이어서 씁니다.'], ['rr', '라운드 로빈', '줄 맨 앞을 2초까지만 실행하고, 남았으면 줄 뒤로 보냅니다. 같은 때에 도착한 것이 있으면 그 뒤에 섭니다.']];
function ScheduleSim() {
  const { value: jobs, turn, fresh } = useFresh<readonly typeof firstJobs[number][]>(firstJobs, () => randomJobs(Math.random)), [rule, setRule] = useState<Rule>('fcfs');
  const plans = useMemo(() => new Map(rules.map(([id]) => [id, schedule(jobs, id)])), [jobs]), plan = plans.get(rule)!, steps = useMemo(() => scheduleSteps(jobs, rule), [jobs, rule]);
  return <><CsPick<Rule> label="스케줄링 방법" value={rule} options={rules.map(([id, name]) => [id, name] as const)} pick={setRule} />
    <CsWalk key={rule + turn} steps={steps} fresh={fresh} rule={rules.find(([id]) => id === rule)![2]}
      end={{ title: `평균 ${short(plan.averages.wait)}초를 기다렸습니다`, text: `기다린 시간은 ${jobs.map((job, i) => `${job.name} ${plan.waits[i]}초`).join(', ')}입니다. 위에서 다른 방법을 골라 같은 프로세스를 다시 실행해 보세요.`,
        more: <><CsBars title="평균 대기 시간" rows={rules.map(([id, name]) => ({ name, value: plans.get(id)!.averages.wait, text: short(plans.get(id)!.averages.wait) + '초', on: id === rule }))} /><CsBars title="평균 응답 시간" rows={rules.map(([id, name]) => ({ name, value: plans.get(id)!.averages.reply, text: short(plans.get(id)!.averages.reply) + '초', on: id === rule }))} /></> }}
      draw={at => { const now = plan.slices[at]?.from ?? plan.total, seconds = Array.from({ length: plan.total }, (_, i) => i); return <div className="cs-scroll"><div className="cs-gantt" style={{ gridTemplateColumns: `96px repeat(${plan.total}, minmax(20px, 1fr))` }}>
        {jobs.map((job, who) => <div key={job.name} className="cs-row"><span><b>{job.name}</b><small>도착 {job.come} · 실행 {job.need}</small></span>{seconds.map(second => {
          const run = second < now && plan.slices.some(slice => slice.who === who && slice.from <= second && second < slice.to), wait = second < now && !run && second >= job.come && second < plan.end[who];
          return <i key={second} data-color={run ? who : undefined} data-wait={wait || undefined} title={run ? `${second}초 실행` : wait ? `${second}초 대기` : undefined} />; })}</div>)}
        <div className="cs-row cs-ticks"><span><small>시간(초)</small></span>{seconds.map(second => <small key={second} data-now={second === now || undefined}>{second}</small>)}</div></div>
        <p className="exam-note cs-legend"><i data-color="0" />색칠한 칸은 실행 <i data-wait />점선 칸은 대기</p></div>; }} /></>;
}

function ThreadsSim() {
  const [id, setId] = useState(setups[0].id), setup = setups.find(item => item.id === id)!, [past, setPast] = useState<Threads[]>([startThreads()]), now = past.at(-1)!, over = ending(setup, now), able = [ability(setup, now, 0), ability(setup, now, 1)];
  const choose = (next: string) => { setId(next); setPast([startThreads()]); };
  const said = over === 'lost' ? `count가 ${now.count}입니다. 한쪽이 쓴 값을 다른 쪽이 옛 값으로 덮어썼습니다. 갱신이 하나 사라졌습니다.` : over === 'stuck' ? '교착 상태입니다. T1은 T2가 가진 자물쇠를, T2는 T1이 가진 자물쇠를 기다립니다. 아무도 나아갈 수 없습니다.'
    : over ? 'count가 2입니다. 이번에는 차례가 겹치지 않아 맞게 나왔습니다.' : able[0] === 'blocked' || able[1] === 'blocked' ? `${able[0] === 'blocked' ? 'T1' : 'T2'}은 자물쇠가 풀리기를 기다립니다.`.replace('T2은', 'T2는') : setup.goal;
  return <><CsPick label="지키는 방법" value={id} options={setups.map(item => [item.id, item.name] as const)} pick={choose} />
    <div className="cs-walk"><div className="cs-stage exam-stack"><p className="cs-text">{setup.note}</p>
      <div data-guide="cs-draw" className="cs-draw"><div className="cs-threads">{([0, 1] as const).map(who => <div key={who}><b><span className="cs-chip" data-color={who}>T{who + 1}</span> r = {now.own[who] ?? '?'}</b>
        <ol>{setup.programs[who].map((line, i) => <li key={i} aria-current={i === now.at[who] ? 'step' : undefined} data-past={i < now.at[who] || undefined}><code>{line.text}</code></li>)}</ol></div>)}</div>
        <p className="cs-shared"><b>count = {now.count}</b>{setup.keys.map(key => <span key={key}><Lock size={15} aria-hidden />{key}: {now.holders[key] === undefined ? '비었음' : `T${now.holders[key]! + 1}이 가짐`.replace('T2이', 'T2가')}</span>)}</p></div></div>
      <section data-guide="cs-guess" className="cs-side exam-stack"><p className="cs-now">{past.length - 1}줄 실행함</p><h3>{over ? '모두 멈췄습니다' : '어느 스레드를 한 줄 실행할까요?'}</h3>
        <div className="cs-picks">{([0, 1] as const).map(who => <button key={who} type="button" className={plain} disabled={able[who] !== 'go'} onClick={() => setPast([...past, stepThread(setup, now, who)])}><b>T{who + 1} 한 줄</b><span>{able[who] === 'done' ? '끝남' : able[who] === 'blocked' ? '기다림' : setup.programs[who][now.at[who]].text}</span></button>)}</div>
        <p role="status" className="cs-said" data-right={over ? over === 'right' : undefined}>{said}</p>
        <div className="exam-row cs-steps"><button type="button" className={plain} disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>이전</button><button data-guide="cs-fresh" type="button" className={plain} disabled={past.length < 2} onClick={() => setPast([startThreads()])}>처음부터</button></div></section></div></>;
}
const plain = 'exam-button';

function AddressSim() {
  const { value: memory, turn, fresh } = useFresh(firstMemory, () => randomMemory(Math.random)), steps = useMemo(() => addressSteps(memory), [memory]), { size, table } = memory;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`페이지 하나는 ${size}칸입니다. 논리 주소를 페이지 번호와 변위로 나누고, 표에서 프레임을 찾아 물리 주소를 구합니다.`}
    end={{ title: '주소 네 개를 모두 바꾸었습니다', text: '페이지 번호는 표를 보고 프레임 번호로 바꾸고, 변위는 그대로 붙였습니다. 표에 없으면 페이지 부재입니다.' }}
    draw={at => { const which = Math.min(Math.floor(at / 3), memory.asks.length - 1), part = at >= steps.length ? 3 : at % 3, logical = memory.asks[which], place = translate(memory, logical), lit = part >= 1 ? place.page : undefined, frame = part >= 2 ? place.frame : undefined; return <>
      <p className="cs-address"><span><small>논리 주소</small><b>{logical}</b></span><span aria-hidden>→</span><span><small>페이지</small><b>{part >= 1 ? place.page : '?'}</b></span><span><small>변위</small><b>{part >= 2 ? place.offset : '?'}</b></span><span aria-hidden>→</span><span><small>물리 주소</small><b>{part < 3 ? '?' : place.address ?? '부재'}</b></span></p>
      <div className="cs-maps"><div><b>페이지 테이블</b><table className="cs-grid"><thead><tr><th scope="col">페이지</th><th scope="col">프레임</th></tr></thead><tbody>{table.map((value, page) => <tr key={page} data-lit={page === lit || undefined}><td>{page}</td><td>{value ?? '없음'}</td></tr>)}</tbody></table></div>
        <div><b>실제 메모리</b><ol className="cs-frames">{Array.from({ length: 8 }, (_, i) => <li key={i} data-lit={i === frame || undefined}><small>{i}번 프레임 · {i * size}부터</small><b>{table.includes(i) ? `페이지 ${table.indexOf(i)}` : ''}</b></li>)}</ol></div></div>
      {at > 0 && <ul className="cs-log" aria-label="바꾼 주소">{memory.asks.slice(0, Math.floor(at / 3)).map(each => { const done = translate(memory, each); return <li key={each}>{each} → {done.address ?? '페이지 부재'}</li>; })}</ul>}</>; }} />;
}

const swaps: [Swap, string, string][] = [['fifo', 'FIFO', '메모리에는 페이지가 세 개까지 들어갑니다. 가득 차면 가장 먼저 들어온 것을 내보냅니다.'], ['lru', 'LRU', '메모리에는 페이지가 세 개까지 들어갑니다. 가득 차면 가장 오래전에 쓴 것을 내보냅니다.'], ['opt', 'OPT', '메모리에는 페이지가 세 개까지 들어갑니다. 가득 차면 가장 나중에 쓸 것을 내보냅니다. 다시 쓰지 않는 것이 여럿이면 먼저 들어온 것입니다.']];
function PagesSim() {
  const { value: refs, turn, fresh } = useFresh(firstRefs, () => randomRefs(Math.random)), [rule, setRule] = useState<Swap>('fifo'), results = useMemo(() => new Map(swaps.map(([id]) => [id, replacePages(refs, 3, id)])), [refs]);
  const { turns, faults } = results.get(rule)!, steps = useMemo(() => pageSteps(refs, 3, rule), [refs, rule]);
  return <><CsPick<Swap> label="교체 규칙" value={rule} options={swaps.map(([id, name]) => [id, name] as const)} pick={setRule} />
    <CsWalk key={rule + turn} steps={steps} fresh={fresh} rule={swaps.find(([id]) => id === rule)![2]}
      end={{ title: `페이지 부재는 ${faults}번입니다`, text: '위에서 다른 규칙을 골라 같은 차례로 다시 해 보세요. OPT보다 적게 할 수는 없습니다.', more: <CsBars title="페이지 부재 횟수" rows={swaps.map(([id, name]) => ({ name, value: results.get(id)!.faults, text: results.get(id)!.faults + '번', on: id === rule }))} /> }}
      draw={at => <div className="cs-scroll"><table className="cs-pages"><thead><tr><th scope="row">쓰는 페이지</th>{refs.map((page, i) => <th key={i} scope="col" data-now={i === at || undefined}>{page}</th>)}</tr></thead>
        <tbody>{[0, 1, 2].map(slot => <tr key={slot}><th scope="row">{slot + 1}번 칸</th>{turns.map((each, i) => <td key={i} data-new={i < at && !each.hit && each.slot === slot || undefined} data-hit={i < at && each.hit && each.slot === slot || undefined}>{i < at ? each.after[slot] ?? '' : ''}</td>)}</tr>)}
          <tr className="cs-verdicts"><th scope="row">결과</th>{turns.map((each, i) => <td key={i}>{i < at ? each.hit ? '적중' : '부재' : ''}</td>)}</tr><tr className="cs-verdicts"><th scope="row">내보냄</th>{turns.map((each, i) => <td key={i}>{i < at ? each.out ?? '' : ''}</td>)}</tr></tbody></table></div>} /></>;
}

const sweeps: [Sweep, string, string][] = [['fcfs', 'FCFS', '요청이 들어온 차례대로 갑니다.'], ['sstf', 'SSTF', '지금 자리에서 가장 가까운 요청부터 갑니다. 거리가 같으면 번호가 작은 쪽입니다.'], ['scan', 'SCAN', '번호가 커지는 쪽으로 끝(199)까지 가며 처리하고, 돌아오며 나머지를 처리합니다.'], ['cscan', 'C-SCAN', '끝(199)까지 가며 처리하고, 0으로 돌아온 뒤 다시 커지는 쪽으로 처리합니다. 돌아오는 거리도 셉니다.'], ['look', 'LOOK', '커지는 쪽을 처리하고, 그쪽에 요청이 없으면 바로 돌아섭니다.']];
function DiskSim() {
  const { value: disk, turn, fresh } = useFresh(firstDisk, () => randomDisk(Math.random)), [rule, setRule] = useState<Sweep>('fcfs'), results = useMemo(() => new Map(sweeps.map(([id]) => [id, sweepDisk(disk, id)])), [disk]), { moves, total } = results.get(rule)!, steps = useMemo(() => diskSteps(disk, rule), [disk, rule]);
  const x = (track: number) => 20 + track / disk.last * 460;
  return <><CsPick<Sweep> label="디스크 규칙" value={rule} options={sweeps.map(([id, name]) => [id, name] as const)} pick={setRule} />
    <CsWalk key={rule + turn} steps={steps} fresh={fresh} rule={sweeps.find(([id]) => id === rule)![2]}
      end={{ title: `모두 ${total}칸 움직였습니다`, text: '위에서 다른 규칙을 골라 같은 요청을 다시 처리해 보세요.', more: <CsBars title="움직인 거리" rows={sweeps.map(([id, name]) => ({ name, value: results.get(id)!.total, text: results.get(id)!.total + '칸', on: id === rule }))} /> }}
      draw={at => { let served = 0, end = 0; while (end < moves.length && served < at) { if (!moves[end].stop) served++; end++; } const path = [{ to: disk.head, stop: false }, ...moves.slice(0, end)], gap = 30, height = 80 + moves.length * gap, gone = new Set(path.slice(1).filter(move => !move.stop).map(move => move.to));
        return <svg className="cs-disk" viewBox={`0 0 500 ${height}`} role="img" aria-label={`머리가 지나온 자리 ${path.map(move => move.to).join(', ')}`}>
          <line x1={x(0)} x2={x(disk.last)} y1="34" y2="34" className="cs-track" /><text x={x(0)} y="58" textAnchor="middle">0</text><text x={x(disk.last)} y="58" textAnchor="middle">{disk.last}</text>
          {disk.requests.map(track => <g key={track} data-done={gone.has(track) || undefined}><line x1={x(track)} x2={x(track)} y1="26" y2="42" className="cs-track" /><text x={x(track)} y="18" textAnchor="middle">{track}</text></g>)}
          <polyline points={path.map((move, i) => `${x(move.to)},${64 + i * gap}`).join(' ')} className="cs-path" />{path.map((move, i) => {
            // 선이 지나가지 않는 쪽에 적는다. 자리가 좁은 양 끝에서는 안쪽에 적는다.
            const sides = [path[i - 1], path[i + 1]].flatMap(each => each ? [each.to - move.to] : []), left = move.to > 165 && move.stop || move.to > 40 && move.to < 180 && sides.length > 0 && sides.every(side => side > 0);
            return <g key={i}><circle cx={x(move.to)} cy={64 + i * gap} r={i === path.length - 1 ? 7 : 4.5} className="cs-dot" data-stop={move.stop || undefined} /><text x={x(move.to) + (left ? -12 : 12)} y={69 + i * gap} textAnchor={left ? 'end' : 'start'}>{move.to}{i === 0 ? ' 시작' : move.stop ? ' (끝자리)' : ''}</text></g>; })}</svg>; }} /></>;
}

/** 주제마다 직접 해 보는 화면. 없으면 설명과 문제만 나온다. */
export const csSims: Record<string, ComponentType> = { 'OS-01': StatesSim, 'OS-02': ScheduleSim, 'OS-03': ThreadsSim, 'OS-04': AddressSim, 'OS-05': PagesSim, 'OS-06': DiskSim, 'OS-07': ControlSim, 'OS-08': SemaphoreSim, 'OS-09': MemorySim, 'OS-10': StorageSim };
