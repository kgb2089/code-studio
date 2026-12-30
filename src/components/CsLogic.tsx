import { useMemo, useState } from 'react';
import { addDigits, badColumns, badRows, boardSteps, convert, digitSteps, firstBoard, firstSums, firstTurns, four, graySteps, randomBoard, randomSums, randomTurns } from '../learning/cs/arch/engine/codes';
import { cellsOf, essentials, firstOnes, mapSteps, order, product, randomOnes } from '../learning/cs/arch/engine/kmap';
import { addSub, callSteps, feedOf, firstCalls, firstPair, firstValues, highest, muxSteps, randomCalls, randomPair, randomValues, sumSteps, sumText } from '../learning/cs/arch/engine/select';
import { after, cell, designSteps, excite, firstMoves, firstPulse, firstRing, inputLogic, inputText, kinds, moveSteps, moveText, pulseSteps, randomMoves, randomPulse, randomRing, states, two, values, type Flip } from '../learning/cs/arch/engine/sequential';
import { CsPick, CsWalk, useFresh } from './CsWalk';

const Bits = ({ text, known, lit, label }: { text: string; known: number; lit?: readonly number[]; label: string }) => <span className="cs-word" role="img" aria-label={`${label} ${[...text].map((bit, i) => i < known ? bit : '?').join('')}`}>{[...text].map((bit, i) => <i key={i} data-lit={lit?.includes(i) || undefined} data-on={i < known && bit === '1' || undefined}>{i < known ? bit : '?'}</i>)}</span>;
const Lane = ({ name, children }: { name: string; children: React.ReactNode }) => <p className="cs-lane"><b>{name}</b>{children}</p>;

function GraySim() {
  const { value: turns, turn, fresh } = useFresh(firstTurns, () => randomTurns(Math.random)), steps = useMemo(() => graySteps(turns), [turns]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="맨 앞 비트는 그대로 씁니다. 그레이 코드를 만들 때는 바로 왼쪽의 2진수 비트와, 2진수로 돌아올 때는 방금 구한 비트와 XOR 합니다."
    end={{ title: '두 방향으로 모두 바꾸었습니다', text: '쓰는 게이트는 둘 다 XOR입니다. 다른 점은 왼쪽 비트를 어디에서 가져오는지뿐입니다.' }}
    draw={at => <>{turns.map((one, i) => { const known = Math.min(5, Math.max(0, at - i * 5)), made = convert(one), here = at < steps.length && Math.floor(at / 5) === i ? at % 5 : -1, up = one.from === 'binary' ? '2진수' : '그레이', down = one.from === 'binary' ? '그레이' : '2진수'; return (i === 0 || at >= 5) && <div key={i} className="cs-lanes"><Lane name={up}><Bits label={up} text={one.bits} known={5} lit={here < 0 ? [] : one.from === 'binary' && here ? [here - 1, here] : [here]} /></Lane><Lane name={down}><Bits label={down} text={made} known={known} lit={here > 0 && one.from === 'gray' ? [here - 1] : []} /></Lane></div>; })}</>} />;
}
function DecimalSim() {
  const { value: sums, turn, fresh } = useFresh(firstSums, () => randomSums(Math.random)), steps = useMemo(() => digitSteps(sums), [sums]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="BCD는 10진수 숫자 하나를 네 비트로 적습니다. 일의 자리부터 2진수로 더하고, 9를 넘으면 6을 더해 고칩니다."
    end={{ title: `${sums.map(([a, b]) => `${a} + ${b} = ${a + b}`).join(', ')}`, text: '네 비트에는 16가지가 있는데 숫자는 열 가지뿐입니다. 남는 여섯을 건너뛰려고 6을 더했습니다.' }}
    draw={at => <>{sums.map(([a, b], i) => { const digits = addDigits(a, b), done = at - i * 4; return done >= 0 && <table key={i} className="cs-grid"><thead><tr><th scope="col">{a} + {b}</th><th scope="col">십의 자리</th><th scope="col">일의 자리</th></tr></thead><tbody>
      <tr><th scope="row">{a}</th><td>{four(digits[1].a)}</td><td>{four(digits[0].a)}</td></tr><tr><th scope="row">{b}</th><td>{four(digits[1].b)}</td><td>{four(digits[0].b)}</td></tr>
      <tr><th scope="row">6 더하기</th><td>{done > 2 ? digits[1].fix ? '0110' : '없음' : '?'}</td><td>{done > 0 ? digits[0].fix ? '0110' : '없음' : '?'}</td></tr>
      <tr data-lit><th scope="row">결과</th><td>{done > 3 ? `${digits[1].out ? '1 ' : ''}${four(digits[1].digit)}` : '?'}</td><td>{done > 1 ? four(digits[0].digit) : '?'}</td></tr></tbody></table>; })}</>} />;
}
function ParitySim() {
  const { value: board, turn, fresh } = useFresh(firstBoard, () => randomBoard(Math.random)), steps = useMemo(() => boardSteps(board), [board]), rows = badRows(board), columns = badColumns(board), height = board.cells.length;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="받은 자료의 맨 오른쪽 열과 맨 아래 행은 짝수 패리티입니다. 보내는 동안 자료 비트 하나가 뒤집혔습니다. 행과 열을 모두 확인해 찾으세요."
    end={{ title: `${board.flip[0] + 1}행 ${board.flip[1] + 1}열을 고쳤습니다`, text: '패리티 한 비트만 있으면 틀린 것만 알고 자리는 모릅니다. 가로와 세로로 두면 자리까지 알아 고칠 수 있습니다.' }}
    draw={at => { const done = at >= steps.length; return <table className="cs-grid cs-parity"><thead><tr><th scope="col">행</th>{columns.map((_, i) => <th key={i} scope="col">{i === columns.length - 1 ? '패리티' : `${i + 1}열`}</th>)}<th scope="col">확인</th></tr></thead><tbody>
      {board.cells.map((row, i) => <tr key={i}><th scope="row">{i === height - 1 ? '패리티' : `${i + 1}행`}</th>{row.map((bit, k) => { const flip = i === board.flip[0] && k === board.flip[1]; return <td key={k} data-now={(at < height ? at === i : at - height === k) || undefined} data-fixed={done && flip || undefined}>{done && flip ? bit ^ 1 : bit}</td>; })}<td>{at > i ? rows[i] ? '홀수' : '짝수' : ''}</td></tr>)}
      <tr><th scope="row">확인</th>{columns.map((bad, k) => <td key={k}>{at > height + k ? bad ? '홀수' : '짝수' : ''}</td>)}<td /></tr></tbody></table>; }} />;
}
const codes = [['gray', '그레이 코드'], ['bcd', 'BCD 덧셈'], ['parity', '2차원 패리티']] as const;
export function CodeSim() {
  const [mode, setMode] = useState<typeof codes[number][0]>('gray');
  return <><CsPick<typeof codes[number][0]> label="해 볼 것" value={mode} options={codes} pick={setMode} />{mode === 'gray' ? <GraySim /> : mode === 'bcd' ? <DecimalSim /> : <ParitySim />}</>;
}

function MapSim() {
  const { value: ones, turn, fresh } = useFresh(firstOnes, () => randomOnes(Math.random)), groups = useMemo(() => essentials(new Set(ones)), [ones]), steps = useMemo(() => mapSteps(ones), [ones]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="1을 가장 큰 네모로 묶습니다. 칸의 차례가 00, 01, 11, 10이라 이웃한 칸은 변수 하나만 다르고, 양 끝도 이웃입니다."
    end={{ title: `F = ${groups.map(({ term }) => product(term)).join(' + ')}`, text: '묶음마다 곱이 하나 나오고, 그 곱을 모두 더하면 가장 간단한 식입니다.' }}
    draw={at => { const now = Math.min(Math.floor(at / 2), groups.length - 1), shown = at % 2 === 1 || at >= steps.length ? cellsOf(groups[now].term) : [], target = at < steps.length ? groups[now].only : undefined; return <><div className="cs-scroll"><table className="cs-grid cs-map"><thead><tr><th scope="col">AB＼CD</th>{order.map(column => <th key={column} scope="col">{two(column)}</th>)}</tr></thead><tbody>
      {order.map(row => <tr key={row}><th scope="row">{two(row)}</th>{order.map(column => { const cell = row * 4 + column; return <td key={column} data-one={ones.includes(cell) || undefined} data-group={shown.includes(cell) || undefined} data-target={cell === target || undefined}>{ones.includes(cell) ? 1 : 0}</td>; })}</tr>)}</tbody></table></div>
      <p className="cs-shared"><b>F =</b>{groups.slice(0, Math.floor(at / 2)).map(({ term }) => <b key={term} className="cs-term">{product(term)}</b>)}{at < steps.length && <b className="cs-term">?</b>}</p></>; }} />;
}
function MuxSim() {
  const { value: truth, turn, fresh } = useFresh(firstValues, () => randomValues(Math.random)), steps = useMemo(() => muxSteps(truth), [truth]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="A와 B를 선택선에 이으면 두 줄마다 자료 입력 하나가 뽑힙니다. 그 두 줄에서 F가 C와 어떤 사이인지 보고 0, 1, C, C' 가운데 하나를 잇습니다."
    end={{ title: `D0 ~ D3 = ${[0, 1, 2, 3].map(row => feedOf(truth, row)).join(', ')}`, text: '변수가 셋인 함수를 4×1 멀티플렉서 하나와 NOT 하나로 만들었습니다. 식을 간단히 할 필요도 없었습니다.' }}
    draw={at => <div className="cs-maps cs-segments"><table className="cs-grid"><caption>진리표</caption><thead><tr>{['A', 'B', 'C', 'F'].map(name => <th key={name} scope="col">{name}</th>)}</tr></thead><tbody>{truth.map((value, i) => <tr key={i} data-lit={i >> 1 === at || undefined}><td>{i >> 2}</td><td>{i >> 1 & 1}</td><td>{i & 1}</td><td><b>{value}</b></td></tr>)}</tbody></table>
      <table className="cs-grid"><caption>4×1 멀티플렉서</caption><thead><tr><th scope="col">A B</th><th scope="col">입력</th><th scope="col">잇는 것</th></tr></thead><tbody>{[0, 1, 2, 3].map(row => <tr key={row} data-lit={row === at || undefined}><td>{two(row)}</td><td>D{row}</td><td><b>{row < at ? feedOf(truth, row) : '?'}</b></td></tr>)}</tbody></table></div>} />;
}
function SumSim() {
  const { value: pair, turn, fresh } = useFresh(firstPair, () => randomPair(Math.random)), steps = useMemo(() => sumSteps(pair), [pair]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="4비트 가감산기입니다. M이 1이면 XOR이 B를 뒤집고 C0에 1이 들어가 뺄셈을 합니다. 수는 2의 보수로 읽습니다."
    end={{ title: '두 계산을 마쳤습니다', text: '더하기와 빼기를 같은 덧셈기로 했습니다. 넘쳤는지는 두 계산 모두 C4와 C3만 보고 알았습니다.' }}
    draw={at => <>{pair.map((sum, i) => { const done = at - i * 3, { fed, result, c4, c3, v } = addSub(sum); return done >= 0 && <table key={i} className="cs-grid"><caption>{sumText(sum)}</caption><tbody>{([['A', four(sum.a), ''], [`B (M = ${sum.m})`, four(sum.b), sum.m ? '모두 뒤집고 C0 = 1' : '그대로, C0 = 0'], ['덧셈기로 들어가는 B', done > 0 ? four(fed) : '?', ''], ['결과', done > 1 ? four(result) : '?', done > 1 ? `C4 = ${c4}, C3 = ${c3}` : ''], ['V', done > 2 ? String(v) : '?', done > 2 ? v ? '오버플로' : '바른 값' : '']] as const).map(([name, value, note]) => <tr key={name}><th scope="row">{name}</th><td><b>{value}</b></td><td>{note}</td></tr>)}</tbody></table>; })}</>} />;
}
function CallSim() {
  const { value: calls, turn, fresh } = useFresh(firstCalls, () => randomCalls(Math.random)), steps = useMemo(() => callSteps(calls), [calls]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="네 장치의 요청 가운데 하나만 고릅니다. D3이 가장 급하고 D0이 가장 덜 급합니다. V는 요청이 하나라도 있는지 알려 줍니다."
    end={{ title: '다섯 번 모두 골랐습니다', text: '급한 입력이 1이면 아래 입력은 무엇이든 상관없습니다. 진리표에서 ×로 적는 까닭입니다.' }}
    draw={at => <table className="cs-grid"><thead><tr>{['D3', 'D2', 'D1', 'D0', '출력', 'V'].map(name => <th key={name} scope="col">{name}</th>)}</tr></thead><tbody>{calls.slice(0, at + 1).map((call, i) => { const top = highest(call); return <tr key={i} data-lit={i === at || undefined}>{[...four(call)].map((bit, k) => <td key={k}>{i < at && top !== undefined && k > 3 - top ? <s>{bit}</s> : bit}</td>)}<td><b>{i < at ? top === undefined ? '×' : two(top) : '?'}</b></td><td>{i < at ? Number(top !== undefined) : '?'}</td></tr>; })}</tbody></table>} />;
}
const gates = [['map', '카르노 맵'], ['mux', '멀티플렉서'], ['sum', '가감산기'], ['call', '우선순위 인코더']] as const;
export function GateSim() {
  const [mode, setMode] = useState<typeof gates[number][0]>('map');
  return <><CsPick<typeof gates[number][0]> label="해 볼 것" value={mode} options={gates} pick={setMode} />{mode === 'map' ? <MapSim /> : mode === 'mux' ? <MuxSim /> : mode === 'sum' ? <SumSim /> : <CallSim />}</>;
}

const rules: Record<Flip, string> = { JK: 'J만 1이면 1, K만 1이면 0, 둘 다 1이면 뒤집힙니다. 둘 다 0이면 그대로입니다.', D: '클록이 들어올 때의 D가 그대로 다음 값이 됩니다.', T: 'T가 1이면 뒤집히고 0이면 그대로입니다.', SR: 'S가 1이면 1, R이 1이면 0이 됩니다. 둘 다 0이면 그대로이고, 둘 다 1은 넣지 않습니다.' };
function PulseSim() {
  const { value: pulse, turn, fresh } = useFresh(firstPulse, () => randomPulse(kinds[Math.floor(Math.random() * kinds.length)], Math.random)), steps = useMemo(() => pulseSteps(pulse), [pulse]), all = states(pulse), { kind } = pulse;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${kind} 플립플롭입니다. ${rules[kind]} 처음 Q는 0입니다.`}
    end={{ title: `Q는 ${all.join(' → ')}입니다`, text: '같은 입력이라도 지금 Q에 따라 다음 값이 달라질 수 있습니다. 다른 값으로를 누르면 플립플롭의 종류도 바뀝니다.',
      more: <section className="exam-stack"><h3>{kind} 플립플롭의 여기표</h3><table className="cs-grid"><thead><tr><th scope="col">Q → 다음 Q</th><th scope="col">넣어야 할 {kind.length > 1 ? [...kind].join(' ') : kind}</th></tr></thead><tbody>{[[0, 0], [0, 1], [1, 0], [1, 1]].map(([from, to]) => <tr key={`${from}${to}`}><td>{from} → {to}</td><td>{[...excite(kind, from, to)].join(' ')}</td></tr>)}</tbody></table></section> }}
    draw={at => <div className="cs-scroll"><table className="cs-pages"><thead><tr><th scope="row">클록</th>{pulse.inputs.map((_, i) => <th key={i} scope="col" data-now={i === at || undefined}>{i + 1}</th>)}</tr></thead><tbody>{[...kind].map((name, k) => <tr key={name}><th scope="row">{name}</th>{pulse.inputs.map((input, i) => <td key={i}>{input[k]}</td>)}</tr>)}<tr><th scope="row">다음 Q</th>{pulse.inputs.map((_, i) => <td key={i} data-new={i < at && all[i + 1] !== all[i] || undefined}>{i < at ? all[i + 1] : ''}</td>)}</tr></tbody></table><p className="exam-note">{at < steps.length ? `지금 ${inputText(kind, pulse.inputs[at])}, Q = ${all[at]}` : `마지막 Q = ${all.at(-1)}`} · 색칠한 칸은 바뀐 때</p></div>} />;
}
function DesignSim() {
  const { value: ring, turn, fresh } = useFresh(firstRing, () => randomRing(Math.random)), steps = useMemo(() => designSteps(ring), [ring]), show = (text: string) => [...text].join(' ');
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${[...ring, 0].map(two).join(' → ')}로 도는 카운터를 JK 플립플롭 A와 B로 만듭니다. 다음 상태로 가려면 무엇을 넣어야 하는지 채우세요. ×는 0이든 1이든 상관없다는 뜻입니다.`}
    end={{ title: '여기표를 모두 채웠습니다', text: `상관없는 칸을 이용해 간단히 하면 ${inputLogic(ring).map(({ name, text }) => `${name} = ${text}`).join(', ')}입니다. 이 식대로 선을 이으면 카운터가 됩니다.` }}
    draw={at => <table className="cs-grid"><thead><tr><th scope="col">지금 A B</th><th scope="col">다음 A B</th><th scope="col">JA KA</th><th scope="col">JB KB</th></tr></thead><tbody>{[0, 1, 2, 3].map(state => <tr key={state} data-lit={state === Math.floor(at / 2) || undefined}><td>{two(state)}</td><td>{two(after(ring, state))}</td>{([0, 1] as const).map(who => <td key={who}><b>{state * 2 + who < at ? show(cell(ring, state, who)) : '?'}</b></td>)}</tr>)}</tbody></table>} />;
}
function ShiftSim() {
  const { value: moves, turn, fresh } = useFresh(firstMoves, () => randomMoves(Math.random)), steps = useMemo(() => moveSteps(moves), [moves]), all = values(moves);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="플립플롭 네 개를 이은 시프트 레지스터입니다. 클록마다 시키는 대로 한 칸씩 밀거나, 네 비트를 한 번에 넣습니다."
    end={{ title: `마지막 값은 ${four(all.at(-1)!)}입니다`, text: '한 비트씩 받아 네 비트를 모으거나, 네 비트를 한 비트씩 내보낼 때 씁니다. 순환하면 비트를 잃지 않습니다.' }}
    draw={at => <div className="cs-lanes">{all.slice(0, at + 1).map((value, i) => <Lane key={i} name={i ? moveText(moves[i - 1]) : '처음'}><Bits label={`${i}번째`} text={four(value)} known={4} /></Lane>)}</div>} />;
}
const flops = [['pulse', '플립플롭'], ['design', '카운터 설계'], ['shift', '시프트 레지스터']] as const;
export function FlopSim() {
  const [mode, setMode] = useState<typeof flops[number][0]>('pulse');
  return <><CsPick<typeof flops[number][0]> label="해 볼 것" value={mode} options={flops} pick={setMode} />{mode === 'pulse' ? <PulseSim /> : mode === 'design' ? <DesignSim /> : <ShiftSim />}</>;
}
