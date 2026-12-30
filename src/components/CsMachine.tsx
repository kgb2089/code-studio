import { useMemo, useState } from 'react';
import { chainSteps, chips, bankSteps, firstBank, firstRings, firstRounds, locate, nest, nestSteps, randomBank, randomRings, randomRounds, span, taker } from '../learning/cs/arch/engine/device';
import { addressSteps, effective, firstScene, firstTrip, firstZero, infix, modes, operand, points, randomScene, randomTrip, randomZero, rules, stacks, tripSteps, zeroSteps, zeroText } from '../learning/cs/arch/engine/instruct';
import { eight, fetchAt, firstByte, firstCall, firstWork, hops, hopSteps, indirectAt, micro, microSteps, orderText, randomByte, randomCall, randomWork, run, shifts, slide, slideSteps } from '../learning/cs/arch/engine/micro';
import { CsGantt } from './CsGantt';
import { CsPick, CsWalk, useFresh } from './CsWalk';

const Stack = ({ items, label, empty = '비었음' }: { items: readonly number[]; label: string; empty?: string }) => <div className="cs-stackbox" role="img" aria-label={`${label}. 위에서부터 ${items.length ? [...items].reverse().join(', ') : empty}`}><b>{label}</b><ol>{items.length ? [...items].reverse().map((value, i) => <li key={items.length - i} data-top={!i || undefined}>{value}</li>) : <li><small>{empty}</small></li>}</ol></div>;

function ZeroSim() {
  const { value: code, turn, fresh } = useFresh(firstZero, () => randomZero(Math.random)), all = useMemo(() => stacks(code), [code]), steps = useMemo(() => zeroSteps(code), [code]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="0-주소 명령어입니다. 계산할 값을 적지 않고 스택의 맨 위 두 개를 씁니다. SUB는 아래에 있던 것에서 맨 위의 것을 뺍니다."
    end={{ title: `${infix(code)} = ${all.at(-1)![0]}`, text: '괄호도 레지스터도 없이 계산했습니다. 명령어에 주소를 적지 않아 짧지만, 명령어의 수는 늘어납니다.' }}
    draw={at => <div className="cs-maps"><div><b>프로그램</b><ol className="cs-codes">{code.map((op, i) => <li key={i} aria-current={i === at ? 'step' : undefined} data-past={i < at || undefined}><code>{zeroText(op)}</code></li>)}</ol></div><Stack items={all[Math.min(at, code.length)]} label="스택" /></div>} />;
}
function AddressModeSim() {
  const { value: scene, turn, fresh } = useFresh(firstScene, () => randomScene(Math.random)), steps = useMemo(() => addressSteps(scene), [scene]), { field, pc, base, index, register, memory } = scene;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`명령어 LOAD에 적힌 값은 ${field}입니다. 같은 값이라도 주소 지정 방식에 따라 다른 곳을 가리킵니다.`}
    end={{ title: '일곱 가지로 읽어 보았습니다', text: '상대, 베이스, 인덱스는 모두 더하기입니다. 무엇에 더하는지만 다릅니다.' }}
    draw={at => <><div className="cs-maps"><table className="cs-grid"><caption>레지스터</caption><tbody>{([['PC', pc], ['BR (베이스)', base], ['XR (인덱스)', index], ['R1', register]] as const).map(([name, value]) => <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>)}</tbody></table>
      <table className="cs-grid"><caption>메모리</caption><thead><tr><th scope="col">주소</th><th scope="col">든 것</th></tr></thead><tbody>{Object.entries(memory).map(([address, value]) => <tr key={address} data-lit={at > 0 && effective(scene, modes[at - 1]) === Number(address) || undefined}><td>{address}</td><td>{value}</td></tr>)}</tbody></table></div>
      {at > 0 && <ul className="cs-log" aria-label="읽은 결과">{modes.slice(0, at).map(mode => <li key={mode}><b>{mode}</b> · {effective(scene, mode) === undefined ? '주소 없음' : `${effective(scene, mode)}번지`} → {operand(scene, mode)}{mode !== '즉시' && ` (${rules[mode]})`}</li>)}</ul>}</>} />;
}
function TripSim() {
  const { value: trip, turn, fresh } = useFresh(firstTrip, () => randomTrip(Math.random)), all = useMemo(() => points(trip), [trip]), steps = useMemo(() => tripSteps(trip), [trip]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="주 프로그램이 서브루틴을 부르고, 그 안에서 또 다른 서브루틴을 부릅니다. CALL은 돌아올 주소를 스택에 넣고, RET은 맨 위에서 꺼냅니다."
    end={{ title: `${trip.main + 1}번지로 돌아왔습니다`, text: '나중에 부른 것부터 돌아왔습니다. 스택이라서 몇 겹으로 불러도, 자기를 다시 불러도 돌아올 곳이 섞이지 않습니다.' }}
    draw={at => { const step = at >= steps.length ? 4 : at < 4 ? Math.floor(at / 2) : at - 2, pushed = at < 4 && at % 2 === 1, now = all[step], next = all[step + 1]; return <><div className="cs-maps"><table className="cs-grid"><tbody><tr><th scope="row">PC</th><td><b>{step === 1 ? trip.inner : step === 2 ? `${trip.second}부터` : now.pc}</b></td></tr><tr><th scope="row">SP</th><td><b>{pushed ? next.sp : now.sp}</b></td></tr><tr><th scope="row">명령어</th><td>{next ? next.doing : '끝'}</td></tr></tbody></table><Stack items={pushed ? next.stack : now.stack} label="스택" /></div>
      {step > 0 && <ol className="cs-log" aria-label="실행한 것">{all.slice(1, step + 1).map(({ doing, pc }, i) => <li key={i}>{i + 1}. {doing} → PC {pc}</li>)}</ol>}</>; }} />;
}
const formats = [['zero', '스택으로 계산'], ['address', '주소 지정'], ['trip', '서브루틴 호출']] as const;
export function InstructionSim() {
  const [mode, setMode] = useState<typeof formats[number][0]>('zero');
  return <><CsPick<typeof formats[number][0]> label="해 볼 것" value={mode} options={formats} pick={setMode} />{mode === 'zero' ? <ZeroSim /> : mode === 'address' ? <AddressModeSim /> : <TripSim />}</>;
}

function MicroOpSim() {
  const { value: work, turn, fresh } = useFresh(firstWork, () => randomWork(Math.random)), all = useMemo(() => run(work), [work]), steps = useMemo(() => microSteps(work), [work]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="명령어 두 개를 마이크로 연산으로 실행합니다. 메모리의 주소는 늘 AR에, 메모리에서 읽은 자료는 DR에 담깁니다. I가 붙으면 간접 주소입니다."
    end={{ title: `마이크로 연산 ${steps.length}번으로 명령어 두 개를 마쳤습니다`, text: '인출하는 걸음은 모든 명령어가 같고, 그 뒤가 명령어마다 달랐습니다. 간접 주소는 메모리를 한 번 더 보았습니다.' }}
    draw={at => { const now = at ? all[at - 1].state : { pc: work.start, ar: undefined, ir: '', dr: undefined, ac: work.ac, memory: work.data }, seen = all.slice(0, at), known = (name: 'ar' | 'dr') => name === 'ar' ? seen.length > 0 : seen.some(each => each.micro === 'read'); return <><div className="cs-maps"><table className="cs-grid"><caption>레지스터</caption><tbody>{([['PC', now.pc], ['AR', known('ar') ? now.ar : '?'], ['IR', now.ir || '?'], ['DR', known('dr') ? now.dr : '?'], ['AC', now.ac]] as const).map(([name, value]) => <tr key={name}><th scope="row">{name}</th><td><b>{value}</b></td></tr>)}</tbody></table>
      <table className="cs-grid"><caption>메모리</caption><tbody>{work.orders.map((order, i) => <tr key={i} data-lit={known('ar') && now.ar === work.start + i || undefined}><th scope="row">{work.start + i}</th><td>{orderText(order)}</td></tr>)}{Object.entries(now.memory).map(([address, value]) => <tr key={address} data-lit={known('ar') && now.ar === Number(address) || undefined}><th scope="row">{address}</th><td>{value}</td></tr>)}</tbody></table></div>
      {at > 0 && <ol className="cs-log" aria-label="한 일">{seen.map((each, i) => <li key={i}>{i + 1}. <code>{micro[each.micro]}</code></li>)}</ol>}</>; }} />;
}
function SlideSim() {
  const { value, turn, fresh } = useFresh(firstByte, () => randomByte(Math.random)), steps = useMemo(() => slideSteps(value), [value]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="같은 여덟 비트를 다섯 가지 방법으로 한 칸씩 밉니다. 다른 점은 빈자리에 무엇이 들어오는지입니다."
    end={{ title: '다섯 가지로 밀어 보았습니다', text: '왼쪽으로 한 칸 밀면 두 배, 오른쪽으로 밀면 절반입니다. 음수를 나눌 때는 부호를 지키는 산술 시프트를 씁니다.' }}
    draw={at => <table className="cs-grid"><tbody><tr><th scope="row">처음</th><td><code>{eight(value)}</code></td></tr>{shifts.map((kind, i) => <tr key={kind} data-lit={i === at || undefined}><th scope="row">{kind}</th><td><code>{i < at ? eight(slide(value, kind)) : '????????'}</code></td></tr>)}</tbody></table>} />;
}
function HopSim() {
  const { value: call, turn, fresh } = useFresh(firstCall, () => randomCall(Math.random)), all = useMemo(() => hops(call), [call]), steps = useMemo(() => hopSteps(call), [call]), rows = [...new Map(all.map(each => [each.at, each.does])), ...(call.indirect ? [] : [[indirectAt, 'DR ← M[AR]'], [indirectAt + 1, 'AR ← DR']] as [number, string][])].sort((a, b) => a[0] - b[0]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${call.name}${call.indirect ? ' (간접, I = 1)' : ' (직접, I = 0)'} 명령어를 마이크로프로그램으로 실행합니다. 연산 코드는 ${call.opcode.toString(2).padStart(3, '0')}이고, 루틴의 시작 주소는 앞에 0, 뒤에 00을 붙인 여섯 비트입니다.`}
    end={{ title: `다시 ${fetchAt}번지로 돌아왔습니다`, text: '명령어 하나를 실행한 것이 제어 기억장치에서는 작은 프로그램 하나를 실행한 것입니다. 명령어를 바꾸려면 이 프로그램을 고치면 됩니다.' }}
    draw={at => { const now = at < all.length ? all[at].at : undefined, back = all.slice(0, at).some(each => each.how === '호출') && !all.slice(0, at).some(each => each.how === '복귀'); return <><table className="cs-grid"><caption>제어 기억장치</caption><thead><tr><th scope="col">번지</th><th scope="col">마이크로 연산</th></tr></thead><tbody>{rows.map(([address, does]) => <tr key={address} data-lit={address === now || undefined}><td>{address}</td><td><code>{does}</code></td></tr>)}</tbody></table>
      <p className="cs-shared"><b>돌아올 번지: {back ? call.opcode * 4 + 1 : '없음'}</b></p><p className="exam-note">지나온 번지 · {all.slice(0, at).map(each => each.at).join(' → ') || '아직 없음'}</p></>; }} />;
}
const controls = [['micro', '레지스터 전송'], ['slide', '시프트'], ['hop', '마이크로프로그램']] as const;
export function MicroSim() {
  const [mode, setMode] = useState<typeof controls[number][0]>('micro');
  return <><CsPick<typeof controls[number][0]> label="해 볼 것" value={mode} options={controls} pick={setMode} />{mode === 'micro' ? <MicroOpSim /> : mode === 'slide' ? <SlideSim /> : <HopSim />}</>;
}

function ChainSim() {
  const { value: rounds, turn, fresh } = useFresh(firstRounds, () => randomRounds(Math.random)), steps = useMemo(() => chainSteps(rounds), [rounds]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="세 장치가 한 줄로 이어져 있습니다. CPU의 확인 신호는 장치 1부터 차례로 지나갑니다. 요청한 장치가 신호를 받으면 막고 자기 벡터 주소를 알립니다."
    end={{ title: `고른 장치는 ${rounds.map(wants => taker(wants) + 1).join(', ')}번입니다`, text: '함께 요청하면 늘 CPU에 가까운 쪽이 이겼습니다. 이어진 차례가 곧 우선순위입니다.' }}
    draw={at => { let left = Math.min(at, steps.length - 1), i = 0; while (left > taker(rounds[i])) { left -= taker(rounds[i]) + 1; i++; } const wants = rounds[i], over = at >= steps.length; return <><div className="cs-hops">{wants.map((want, k) => <div key={k} data-main={!over && k === left || undefined}><b>장치 {k + 1}</b><small>{want ? '요청함' : '요청 없음'}</small><small>{k < left ? '신호를 넘김' : k > left ? '신호가 안 옴' : over ? '벡터를 실음' : '신호가 옴'}</small></div>)}</div>
      {i > 0 && <ol className="cs-log" aria-label="앞의 결과">{rounds.slice(0, i).map((each, k) => <li key={k}>{k + 1}번째 · 장치 {taker(each) + 1}</li>)}</ol>}</>; }} />;
}
function NestSim() {
  const { value: rings, turn, fresh } = useFresh(firstRings, () => randomRings(Math.random)), slices = useMemo(() => nest(rings, span), [rings]), steps = useMemo(() => nestSteps(rings), [rings]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="급한 인터럽트는 덜 급한 것을 처리하는 도중에도 끼어듭니다. 끼어든 처리가 끝나면 멈춘 자리로 돌아갑니다."
    end={{ title: '모든 요청을 처리했습니다', text: '하던 처리의 자리를 스택에 쌓아 두었기 때문에 안쪽 것부터 차례로 돌아왔습니다. 서브루틴을 겹쳐 부른 것과 같습니다.' }}
    draw={at => <><CsGantt unit="ms" rows={[{ name: '주 프로그램', note: '평소에 실행' }, ...rings.map(ring => ({ name: ring.name, note: `급함 ${ring.level} · ${ring.need}ms` }))]} parts={slices.map(slice => ({ ...slice, who: slice.who + 1 }))} total={span} now={slices[at]?.from ?? span} marks={(row, time) => row > 0 && rings[row - 1].at === time} /><p className="exam-note cs-legend"><i data-start />굵은 선이 있는 칸에서 요청이 옵니다.</p></>} />;
}
function BankSim() {
  const { value: bank, turn, fresh } = useFresh(firstBank, () => randomBank(Math.random)), steps = useMemo(() => bankSteps(bank), [bank]), { size, asks } = bank, low = Math.log2(size);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${size}칸짜리 칩 네 개로 ${(size * chips).toLocaleString('en')}칸을 만듭니다. 주소의 위 비트로 칩을 고르고, 아래 비트로 칩 안의 칸을 고릅니다.`}
    end={{ title: `주소선 ${low + 2}개를 ${low}개와 2개로 나누었습니다`, text: '칩을 두 배로 늘리면 칩을 고르는 선이 하나 늘어납니다. 칸의 비트 수를 늘리려면 칩을 옆으로 나란히 놓고 같은 주소를 줍니다.' }}
    draw={at => { const which = Math.min(Math.max(0, Math.floor((at - 2) / 2)), asks.length - 1), address = asks[which], { chip, inner } = locate(bank, address), over = at >= steps.length, bits = address.toString(2).padStart(low + 2, '0'); return <>
      {at > 1 && <><p className="cs-sum">주소 {address}</p><div className="cs-lines-bits" role="img" aria-label={`2진수 ${bits}`}>{[...bits].map((bit, i) => <span key={i} data-color={i < 2 ? 1 : 0}>{bit}</span>)}</div><p className="exam-note cs-legend"><i data-color="1" />칩을 고르는 비트<i data-color="0" />칩 안의 칸</p></>}
      <ol className="cs-frames">{Array.from({ length: chips }, (_, i) => <li key={i} data-lit={at > 1 && (over || at % 2 === 1) && i === chip || undefined}><small>{i * size}부터 {(i + 1) * size - 1}까지</small><b>칩 {i}{over && i === chip ? ` · ${inner}번째 칸` : ''}</b></li>)}</ol>
      {at > 3 && <ul className="cs-log" aria-label="찾은 주소">{asks.slice(0, Math.floor((at - 2) / 2)).map(each => { const found = locate(bank, each); return <li key={each}>{each} → 칩 {found.chip}의 {found.inner}번째 칸</li>; })}</ul>}</>; }} />;
}
const links = [['chain', '데이지 체인'], ['nest', '겹친 인터럽트'], ['bank', '메모리 칩 잇기']] as const;
export function DeviceSim() {
  const [mode, setMode] = useState<typeof links[number][0]>('chain');
  return <><CsPick<typeof links[number][0]> label="해 볼 것" value={mode} options={links} pick={setMode} />{mode === 'chain' ? <ChainSim /> : mode === 'nest' ? <NestSim /> : <BankSim />}</>;
}
