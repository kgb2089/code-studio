import { useMemo, useState, type ComponentType } from 'react';
import { cacheSteps, firstBlocks, randomBlocks, runCache, type Ways } from '../learning/cs/arch/engine/caching';
import { circuits, circuitSteps, randomInputs, runCircuit, type Circuit, type Signals } from '../learning/cs/arch/engine/circuit';
import { floatSteps } from '../learning/cs/arch/engine/floating';
import { firstProgram, machineSteps, randomProgram, runProgram } from '../learning/cs/arch/engine/machine';
import { bitsOf, firstFloats, firstGoals, floatOf, minus, randomFloats, randomGoals, signedOf, weights } from '../learning/cs/arch/engine/number';
import { firstCode, pipeline, pipeSteps, randomCode, stages } from '../learning/cs/arch/engine/pipe';
import { CodeSim, FlopSim, GateSim } from './CsLogic';
import { DeviceSim, InstructionSim, MicroSim } from './CsMachine';
import { CsBars, CsPick, CsWalk, useFresh } from './CsWalk';

const plain = 'exam-button', main = 'study-action px-4 font-semibold';

/** 비트를 직접 눌러 목표한 수를 만든다. */
function BitsSim() {
  const [byte, setByte] = useState(45), [goals, setGoals] = useState(firstGoals), [at, setAt] = useState(0), [hinted, setHinted] = useState(false);
  const value = signedOf(byte), goal = goals[at], made = value === goal.value, on = weights.filter((_, i) => byte >> (7 - i) & 1), gap = goal.value - value;
  const next = () => { setHinted(false); if (at + 1 < goals.length) setAt(at + 1); else { setAt(0); setGoals(randomGoals(Math.random)); } };
  return <div className="cs-walk"><div className="cs-stage exam-stack"><p className="cs-text">비트를 누르면 0과 1이 바뀝니다. 맨 앞자리만 −128로 셉니다.</p>
    <div data-guide="cs-draw" className="cs-draw"><div className="cs-bits" role="group" aria-label="8비트">{weights.map((weight, i) => { const lit = !!(byte >> (7 - i) & 1); return <div key={weight}><small>{minus(weight)}</small><button type="button" aria-pressed={lit} aria-label={`${minus(weight)} 자리, 지금 ${Number(lit)}`} onClick={() => setByte(byte ^ 1 << 7 - i)}>{Number(lit)}</button></div>; })}</div>
      <p className="cs-sum">{on.length ? `${on.map(minus).join(' + ').replace(/\+ −/g, '− ')} = ${minus(value)}` : '켜진 자리가 없으므로 0'}</p>
      <dl className="cs-reads">{([['2의 보수로', minus(value)], ['부호 없이', String(byte)], ['16진수', byte.toString(16).toUpperCase().padStart(2, '0')]] as const).map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
      <div className="exam-row"><button type="button" className={plain} onClick={() => setByte(byte ^ 255)}>모든 비트 뒤집기</button><button type="button" className={plain} onClick={() => setByte(byte + 1 & 255)}>1 더하기</button><button type="button" className={plain} onClick={() => setByte(45)}>45로 돌아가기</button></div></div></div>
    <section data-guide="cs-guess" className="cs-side exam-stack"><p className="cs-now">만들기 {at + 1} / {goals.length}</p><h3>비트를 눌러 이 수를 만드세요</h3><p className="cs-goal">{minus(goal.value)}</p>
      <p role="status" className="cs-said" data-right={made || undefined}>{made ? '만들었습니다. 맨 앞자리와 나머지를 더한 값을 확인해 보세요.' : `지금은 ${minus(value)}입니다. ${Math.abs(gap)}만큼 ${gap > 0 ? '커져야' : '작아져야'} 합니다.`}</p>
      {hinted && !made && <p className="cs-text">{goal.hint}</p>}
      <div className="exam-row cs-steps">{!made && <button type="button" className={plain} disabled={hinted} onClick={() => setHinted(true)}>힌트</button>}<button data-guide="cs-fresh" type="button" className={made ? main : plain} onClick={next}>{made ? '다음 수' : '건너뛰기'}</button></div></section></div>;
}

function FloatSim() {
  const { value: values, turn, fresh } = useFresh(firstFloats, () => randomFloats(Math.random)), steps = useMemo(() => floatSteps(values), [values]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="10진 소수를 IEEE 754 단정도로 바꿉니다. 부호, 점 옮기기, 지수, 가수의 차례로 채웁니다."
    end={{ title: '두 수를 모두 바꾸었습니다', text: '지수에는 127을 더하고, 가수에는 맨 앞의 1을 적지 않았습니다.' }}
    draw={at => <>{values.map((value, i) => { const { sign, field, fraction, power, binary } = floatOf(value), part = Math.min(4, Math.max(0, at - i * 4)); return part || at >= i * 4 ? <div key={i} className="cs-float" aria-label={`${minus(value)}의 비트`}><b>{minus(value)}</b><span>{part >= 1 && `크기 ${binary}`}{part >= 2 && ` = 1.${fraction} × 2^${minus(power)}`}</span>
      <p><i data-on={part >= 1 || undefined}><small>부호 1</small>{part >= 1 ? sign : '?'}</i><i data-on={part >= 3 || undefined}><small>지수 8</small>{part >= 3 ? bitsOf(field) : '????????'}</i><i data-on={part >= 4 || undefined}><small>가수 23</small>{part >= 4 ? fraction.padEnd(10, '0').slice(0, 10) + '…' : '??????????…'}</i></p></div> : null; })}</>} />;
}

function Wires({ circuit, inputs, at }: { circuit: Circuit; inputs: Signals; at: number }) {
  const all = runCircuit(circuit, inputs), known = (id: string) => circuit.inputs.includes(id) || circuit.gates.findIndex(gate => gate.id === id) < at, rows = 3, high = 76, x = (column: number) => 40 + column * 112, y = (row: number) => 42 + row * high;
  const seat = (id: string): [number, number] => { const gate = circuit.gates.find(each => each.id === id); if (gate) return [x(gate.at[0]) + 62, y(gate.at[1])]; const i = circuit.inputs.indexOf(id); return [44, circuit.inputs.length === 3 ? y(i) : y(i * 2)]; };
  const sources = [...circuit.inputs, ...circuit.gates.map(gate => gate.id)], wide = x(Math.max(...circuit.gates.map(gate => gate.at[0]))) + 130;
  return <svg className="cs-circuit" viewBox={`0 0 ${wide} ${y(rows - 1) + 40}`} role="img" aria-label={`${circuit.name} 회로. 입력 ${circuit.inputs.map(id => `${id} ${inputs[id]}`).join(', ')}`}>
    {circuit.gates.flatMap(gate => gate.from.map((from, i) => { const [sx, sy] = seat(from), tx = x(gate.at[0]), ty = y(gate.at[1]) + (gate.from.length === 1 ? 0 : i ? 13 : -13), order = sources.indexOf(from), bend = Math.min(tx - 8, sx + 10 + order % 4 * 9); return <path key={gate.id + i} d={`M${sx} ${sy}H${bend}V${ty}H${tx}`} data-on={known(from) ? all[from] : undefined} />; }))}
    {circuit.gates.map((gate, i) => { const left = x(gate.at[0]), middle = y(gate.at[1]); return <g key={gate.id} data-now={i === at || undefined}><rect x={left} y={middle - 24} width="62" height="48" rx="12" /><text x={left + 31} y={middle - 3} textAnchor="middle">{gate.kind}</text><text x={left + 31} y={middle + 14} textAnchor="middle" className="cs-small">{i + 1}번</text>
      {i < at && <text x={left + 72} y={middle - 7} className="cs-value">{all[gate.id]}</text>}{gate.out && <><path d={`M${left + 62} ${middle}H${left + 92}`} data-on={i < at ? all[gate.id] : undefined} /><text x={left + 98} y={middle + 6} className="cs-value">{gate.out}</text></>}</g>; })}
    {circuit.inputs.map(id => { const [sx, sy] = seat(id); return <g key={id}><text x={6} y={sy + 6} className="cs-value">{id}={inputs[id]}</text><circle cx={sx} cy={sy} r="3" /></g>; })}</svg>;
}
function CircuitSim() {
  const [id, setId] = useState(circuits[0].id), circuit = circuits.find(item => item.id === id)!, first = (each: Circuit): Signals => Object.fromEntries(each.inputs.map(name => [name, 1]));
  const [state, setState] = useState({ inputs: first(circuit), turn: 0 }), steps = useMemo(() => circuitSteps(circuit, state.inputs), [circuit, state]), outs = circuit.gates.filter(gate => gate.out);
  const choose = (next: string) => { setId(next); setState(old => ({ inputs: first(circuits.find(item => item.id === next)!), turn: old.turn + 1 })); };
  const rows = Array.from({ length: 2 ** circuit.inputs.length }, (_, n) => Object.fromEntries(circuit.inputs.map((name, i) => [name, n >> circuit.inputs.length - 1 - i & 1])) as Signals), all = runCircuit(circuit, state.inputs);
  return <><CsPick label="회로" value={id} options={circuits.map(item => [item.id, item.name] as const)} pick={choose} />
    <CsWalk key={id + state.turn} steps={steps} fresh={() => setState(old => ({ inputs: randomInputs(circuit, Math.random), turn: old.turn + 1 }))} rule={circuit.note}
      end={{ title: outs.map(gate => `${gate.out} = ${all[gate.id]}`).join(', '), text: '아래 진리표에서 이번 입력의 줄을 확인하고, 다른 값으로도 해 보세요.',
        more: <section className="exam-stack"><h3>진리표</h3><div className="cs-scroll"><table className="cs-grid"><thead><tr>{[...circuit.inputs, ...outs.map(gate => gate.out!)].map(name => <th key={name} scope="col">{name}</th>)}</tr></thead><tbody>{rows.map((row, i) => { const result = runCircuit(circuit, row); return <tr key={i} data-lit={circuit.inputs.every(name => row[name] === state.inputs[name]) || undefined}>{[...circuit.inputs, ...outs.map(gate => gate.id)].map(name => <td key={name}>{result[name]}</td>)}</tr>; })}</tbody></table></div></section> }}
      draw={at => <Wires circuit={circuit} inputs={state.inputs} at={at} />} /></>;
}

function MachineSim() {
  const { value: program, turn, fresh } = useFresh(firstProgram, () => randomProgram(Math.random)), all = useMemo(() => runProgram(program), [program]), steps = useMemo(() => machineSteps(program), [program]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="명령어를 하나씩 가져와 실행합니다. 레지스터의 값이 어떻게 바뀌는지 맞혀 보세요."
    end={{ title: `AC는 ${minus(all.at(-1)!.ac)}입니다`, text: '명령어마다 PC가 가리키는 곳에서 가져오고, PC를 늘리고, 실행했습니다. 이 세 가지를 끝없이 되풀이합니다.' }}
    draw={at => { const one = Math.floor(at / 3), part = at % 3, before = all[one * 2], after = all[Math.min(one * 2 + 1, all.length - 1)], now = part ? { ...before, ir: after.ir, pc: part > 1 ? after.pc : before.pc } : before, cell = (address: number) => <tr key={address} data-lit={address === (part ? undefined : now.pc) || undefined}><td>{address}</td><td>{program.code[address - program.start] ? program.code[address - program.start].join(' ') : now.memory[address]}</td></tr>;
      return <div className="cs-maps"><div><b>CPU 안의 레지스터</b><table className="cs-grid"><tbody>{([['PC', now.pc, '다음 명령어의 주소'], ['IR', now.ir || '비었음', '지금 명령어'], ['AC', minus(now.ac), '계산한 값']] as const).map(([name, value, note]) => <tr key={name}><th scope="row">{name}</th><td><b>{value}</b></td><td><small>{note}</small></td></tr>)}</tbody></table></div>
        <div><b>메모리</b><table className="cs-grid"><thead><tr><th scope="col">주소</th><th scope="col">든 것</th></tr></thead><tbody>{program.code.map((_, i) => cell(program.start + i))}{Object.keys(program.data).map(key => cell(Number(key)))}</tbody></table></div></div>; }} />;
}

function PipeSim() {
  const { value: code, turn, fresh } = useFresh(firstCode, () => randomCode(Math.random)), [mode, setMode] = useState<'none' | 'forward'>('none'), forward = mode === 'forward', { lines, total } = useMemo(() => pipeline(code, forward), [code, forward]), steps = useMemo(() => pipeSteps(code, forward), [code, forward]);
  const none = pipeline(code, false).total, quick = pipeline(code, true).total, widest = Math.max(none, quick);
  return <><CsPick<'none' | 'forward'> label="결과를 넘겨주는 방법" value={mode} options={[['none', '전방 전달 없음'], ['forward', '전방 전달 있음']]} pick={setMode} />
    <CsWalk key={mode + turn} steps={steps} fresh={fresh} rule={forward ? '계산한 결과를 다음 명령어의 EX로 바로 넘겨줍니다. 메모리에서 읽은 값은 MEM이 끝나야 넘길 수 있습니다.' : '결과를 WB에서 레지스터에 적은 뒤에야 읽을 수 있습니다. 같은 클록의 ID에서는 읽을 수 있습니다.'}
      end={{ title: `모두 ${total}클록이 걸렸습니다`, text: `멈춘 것은 ${lines.reduce((sum, line) => sum + line.stall, 0)}클록입니다. 위에서 다른 방법을 골라 같은 명령어를 다시 실행해 보세요.`, more: <CsBars title="걸린 클록" rows={[['겹치지 않음', code.length * 5, false], ['전달 없음', none, !forward], ['전달 있음', quick, forward]].map(([name, value, on]) => ({ name: String(name), value: Number(value), text: `${value}클록`, on: !!on }))} /> }}
      draw={at => <div className="cs-scroll"><div className="cs-gantt cs-pipe" style={{ gridTemplateColumns: `132px repeat(${widest}, minmax(30px, 1fr))` }}>{code.map((item, i) => <div key={i} className="cs-row"><span><b>{item.text}</b></span>{Array.from({ length: widest }, (_, clock) => { const line = lines[i], stage = i < at ? line.at.indexOf(clock + 1) : -1, wait = i < at && clock + 1 > line.at[1] - 1 - line.stall && clock + 1 < line.at[1] && clock + 1 > line.at[0]; return <i key={clock} data-stage={stage < 0 ? undefined : stage} data-wait={wait || undefined}>{stage < 0 ? wait ? '멈춤' : '' : stages[stage]}</i>; })}</div>)}
        <div className="cs-row cs-ticks"><span><small>클록</small></span>{Array.from({ length: widest }, (_, clock) => <small key={clock}>{clock + 1}</small>)}</div></div></div>} /></>;
}

const ways: [Ways, string, string][] = [[1, '직접 사상', '줄이 네 개입니다. 블록 번호를 4로 나눈 나머지 자리에만 들어갑니다.'], [2, '2-way 집합 연관', '두 줄씩 묶은 집합이 두 개입니다. 번호를 2로 나눈 나머지의 집합 안에서 아무 줄에나 들어가고, 차면 가장 오래전에 쓴 것을 내보냅니다.'], [4, '완전 연관', '네 줄 가운데 아무 곳에나 들어갑니다. 차면 가장 오래전에 쓴 것을 내보냅니다.']];
function CacheSim() {
  const { value: refs, turn, fresh } = useFresh(firstBlocks, () => randomBlocks(Math.random)), [way, setWay] = useState('1'), size = Number(way) as Ways, results = useMemo(() => new Map(ways.map(([id]) => [id, runCache(refs, id)])), [refs]), { turns, misses } = results.get(size)!, steps = useMemo(() => cacheSteps(refs, size), [refs, size]), each = size === 4 ? 1 : 2;
  return <><CsPick label="사상 방법" value={way} options={ways.map(([id, name]) => [String(id), name] as const)} pick={setWay} />
    <CsWalk key={way + turn} steps={steps} fresh={fresh} rule={ways.find(([id]) => id === size)![2]} end={{ title: `실패는 ${misses}번입니다`, text: '위에서 다른 사상 방법을 골라 같은 차례로 다시 해 보세요.', more: <CsBars title="실패한 횟수" rows={ways.map(([id, name]) => ({ name, value: results.get(id)!.misses, text: results.get(id)!.misses + '번', on: id === size }))} /> }}
      draw={at => { const done = Math.floor(at / each); return <div className="cs-scroll"><table className="cs-pages"><thead><tr><th scope="row">쓰는 블록</th>{refs.map((block, i) => <th key={i} scope="col" data-now={i === done || undefined}>{block}</th>)}</tr></thead>
        <tbody>{[0, 1, 2, 3].map(slot => <tr key={slot} data-split={size < 4 && slot > 0 && slot % size === 0 || undefined}><th scope="row">{size === 1 ? `${slot}번 줄` : size === 2 ? `${Math.floor(slot / 2)}번 집합` : `줄 ${slot + 1}`}</th>{turns.map((item, i) => <td key={i} data-new={i < done && !item.hit && item.slot === slot || undefined} data-hit={i < done && item.hit && item.slot === slot || undefined}>{i < done ? item.after[slot] ?? '' : ''}</td>)}</tr>)}
          <tr className="cs-verdicts"><th scope="row">결과</th>{turns.map((item, i) => <td key={i}>{i < done ? item.hit ? '적중' : '실패' : ''}</td>)}</tr></tbody></table></div>; }} /></>;
}

export const csSims: Record<string, ComponentType> = { 'CA-01': BitsSim, 'CA-02': FloatSim, 'CA-03': CircuitSim, 'CA-04': MachineSim, 'CA-05': PipeSim, 'CA-06': CacheSim, 'CA-07': CodeSim, 'CA-08': GateSim, 'CA-09': FlopSim, 'CA-10': InstructionSim, 'CA-11': MicroSim, 'CA-12': DeviceSim };
