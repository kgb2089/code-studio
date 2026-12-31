import { useMemo } from 'react';
import { josa } from '../learning/cs/josa';
import { circuitSteps, firstCircuit, firstGram, firstHome, follow, gramSteps, homeSteps, local, outside, pieces, randomCircuit, randomGram, randomHome, server } from '../learning/cs/net/engine/address';
import { airSteps, airtime, busSteps, checksum, crc, crcSteps, divide, firstAir, firstBus, firstFrame, firstMessage, four, knows, names, place, polynomials, randomAir, randomBus, randomFrame, randomMessage, received, sumSteps, winner, wrap } from '../learning/cs/net/engine/link';
import { alphabet, firstLetter, firstPair, firstSecret, letterSteps, pairSteps, phi, power, randomLetter, randomPair, randomSecret, secretSteps, slide } from '../learning/cs/net/engine/secure';
import { arrives, delaySteps, depth, firstBits, firstSound, firstTrip, going, halves, levels, lineSteps, nearest, randomBits, randomSound, randomTrip, sending, soundSteps, three, turns } from '../learning/cs/net/engine/signal';
import { CsGantt } from './CsGantt';
import { CsModes, CsWalk, useFresh } from './CsWalk';

const Bits = ({ text, label, lit }: { text: string; label: string; lit?: number }) => <p className="cs-lane"><b>{label}</b><span className="cs-word" role="img" aria-label={`${label} ${text}`}>{[...text].map((bit, i) => <i key={i} data-on={bit === '1' || undefined} data-lit={lit === i || undefined}>{bit}</i>)}</span></p>;

/** 전압을 따라가는 선. parts는 고르게 나눈 칸마다의 높낮이다. */
const wave = (parts: readonly number[], step: number, left: number, top: number) => parts.map((high, i) => `${i ? 'V' : `M${left} `}${top + (high ? 0 : 26)}H${left + (i + 1) * step}`).join('');
function LineSim() {
  const { value: bits, turn, fresh } = useFresh(firstBits, () => randomBits(Math.random)), steps = useMemo(() => lineSteps(bits), [bits]), wide = 75, left = 20;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="같은 비트를 네 가지 전압으로 보냅니다. NRZ-I는 1이면 뒤집습니다. 맨체스터는 1이면 가운데에서 올라가고 0이면 내려갑니다. 차분 맨체스터는 가운데에서 늘 바뀌고, 0이면 비트의 시작에서도 바뀝니다. 모두 낮은 전압에서 시작합니다."
    end={{ title: `${josa(bits, '을', '를')} 네 가지로 보냈습니다`, text: 'NRZ는 같은 전압이 길게 이어질 수 있어 받는 쪽이 박자를 놓치기 쉽습니다. 두 맨체스터는 비트마다 바뀌어 박자를 맞추지만, 전압이 두 배 자주 바뀝니다.' }}
    draw={at => { const second = Math.min(bits.length, Math.max(0, at - bits.length)), third = Math.max(0, at - bits.length * 2), rows: [string, string][] = [['NRZ-L', wave([...bits].map(Number), wide, left, 48)], ['NRZ-I', wave(levels(bits).slice(0, at), wide, left, 108)], ['맨체스터', wave(halves(bits).slice(0, second * 2), wide / 2, left, 168)], ['차분 맨체스터', wave(turns(bits).slice(0, third * 2), wide / 2, left, 228)]]; return <><svg className="cs-chart cs-wave" viewBox="0 0 340 266" role="img" aria-label={`비트 ${bits}. NRZ-I ${levels(bits).slice(0, at).map(high => high ? '높음' : '낮음').join(', ') || '아직 없음'}. 맨체스터 ${[...bits].slice(0, second).map(bit => bit === '1' ? '올라감' : '내려감').join(', ') || '아직 없음'}. 차분 맨체스터 ${[...bits].slice(0, third).map((_, i) => turns(bits)[i * 2] ? '내려감' : '올라감').join(', ') || '아직 없음'}`}>
      {[...bits].map((bit, i) => <g key={i}><rect x={left + i * wide} y="24" width={wide} height="236" className="cs-band" data-now={at < steps.length && at % bits.length === i || undefined} /><text x={left + (i + .5) * wide} y="17" textAnchor="middle" className="cs-bit">{bit}</text></g>)}
      {rows.map(([name, path], i) => <g key={name}><text x={left + 2} y={40 + i * 60} className="cs-small">{name}</text>{path && <path d={path} className="cs-path" />}</g>)}</svg><p className="exam-note">위가 높은 전압입니다. NRZ-L은 1이면 높고 0이면 낮습니다.</p></>; }} />;
}
function SoundSim() {
  const { value: sound, turn, fresh } = useFresh(firstSound, () => randomSound(Math.random)), steps = useMemo(() => soundSteps(sound), [sound]), { high, samples } = sound, x = (i: number) => 62 + i * 74, y = (value: number) => 186 - value * 23;
  const curve = samples.map((value, i) => i ? `C${x(i) - 37} ${y(samples[i - 1])} ${x(i) - 37} ${y(value)} ${x(i)} ${y(value)}` : `M${x(0)} ${y(value)}`).join('');
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`가장 높은 주파수가 ${high}kHz인 소리를 디지털로 바꿉니다. 일정한 간격으로 재고, 눈금에 맞추고, 2진수로 적습니다.`}
    end={{ title: `${josa(samples.map(value => three(nearest(value))).join(' '), '으로', '로')} 적었습니다`, text: '눈금에 맞추며 조금씩 달라진 것이 양자화 오차입니다. 비트를 늘리면 눈금이 촘촘해져 오차가 줄지만 보낼 양이 늘어납니다.' }}
    draw={at => { const done = Math.max(0, Math.min(samples.length, at - 2)); return <><svg className="cs-chart cs-wave" viewBox="0 0 340 206" role="img" aria-label={`표본 ${samples.map((value, i) => `${value}${i < done ? ` → ${three(nearest(value))}` : ''}`).join(', ')}`}>
      {at > 1 && Array.from({ length: 2 ** depth }, (_, i) => <g key={i}><line x1="34" x2="330" y1={y(i)} y2={y(i)} className="cs-trouble" /><text x="26" y={y(i) + 4} textAnchor="end" className="cs-small">{i}</text></g>)}
      <path d={curve} className="cs-path" />{at > 0 && samples.map((value, i) => <g key={i}><line x1={x(i)} x2={x(i)} y1={y(0)} y2={y(value)} className="cs-rail" /><circle cx={x(i)} cy={y(value)} r="5" className="cs-dot" />{i < done && <circle cx={x(i)} cy={y(nearest(value))} r="8" className="cs-ring" />}</g>)}</svg>
      {at > 1 && <table className="cs-grid"><tbody><tr><th scope="row">잰 값</th>{samples.map((value, i) => <td key={i}>{value}</td>)}</tr><tr><th scope="row">적은 것</th>{samples.map((value, i) => <td key={i}><b>{i < done ? three(nearest(value)) : '?'}</b></td>)}</tr></tbody></table>}</>; }} />;
}
function DelaySim() {
  const { value: trip, turn, fresh } = useFresh(firstTrip, () => randomTrip(Math.random)), steps = useMemo(() => delaySteps(trip), [trip]), { size, rate, far, links } = trip, send = sending(trip), each = send + going(trip), whole = arrives(trip, 1);
  const parts = Array.from({ length: links }, (_, i) => [0, 1].map(packet => ({ who: i, from: i * each + packet * send, to: i * each + (packet + 1) * send }))).flat();
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`A에서 B까지 라우터 ${links - 1}개를 지납니다. 패킷은 ${(size * 1000).toLocaleString('en')}비트, 전송률은 ${rate}Mbps, 링크 하나는 ${far}km입니다. 신호는 1초에 20만 km를 갑니다.`}
    end={{ title: `패킷 둘이 ${whole}ms에 모두 닿았습니다`, text: '전송 지연은 패킷의 크기에, 전파 지연은 거리에 달렸습니다. 라우터마다 모두 받은 뒤에 넘기므로 링크가 늘면 둘 다 그만큼 더 듭니다.' }}
    draw={at => <><CsGantt unit="ms" rows={Array.from({ length: links }, (_, i) => ({ name: i ? `R${i}` : 'A', note: `${i === links - 1 ? 'B' : `R${i + 1}`}로 보냄` }))} parts={parts} total={whole} now={[0, send, each, each, links * each, whole][at]} marks={(row, time) => time < [0, send, each, each, links * each, whole][at] && parts.some(part => part.who === row && part.from === time)} /><p className="exam-note cs-legend"><i data-start />굵은 선에서 새 패킷을 보내기 시작합니다. 색칠한 칸은 비트를 넣고 있는 동안입니다.</p></>} />;
}
export const SignalSim = () => <CsModes all={[['line', '라인 코딩', LineSim], ['sound', '소리를 디지털로', SoundSim], ['delay', '지연 시간', DelaySim]]} />;

function SumSim() {
  const { value: message, turn, fresh } = useFresh(firstMessage, () => randomMessage(Math.random)), steps = useMemo(() => sumSteps(message), [message]), { words, broken } = message, got = received(message), first = wrap(words[0], words[1]), sum = wrap(first, words[2]), check = checksum(words), all = got.reduce(wrap);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="네 비트씩 나눈 자료 셋에 검사합을 붙입니다. 1의 보수로 더한다는 것은, 넘친 1을 버리지 않고 맨 끝에 다시 더하는 것입니다."
    end={{ title: broken < 0 ? '오류 없이 받았습니다' : '오류를 찾아냈습니다', text: '검사합은 더하기만 하면 되어 빠릅니다. 그러나 두 군데가 서로 상쇄되게 바뀌면 알아채지 못합니다. 고치지는 못하고, 버린 것을 다시 받습니다.' }}
    draw={at => <><div className="cs-lanes">{words.map((word, i) => <Bits key={i} label={`자료 ${i + 1}`} text={four(word)} />)}{at > 0 && <Bits label={at > 1 ? '셋의 합' : '둘의 합'} text={four(at > 1 ? sum : first)} />}{at > 2 && <Bits label="검사합" text={four(check)} />}</div>
      {at > 2 && <div className="cs-lanes">{got.map((word, i) => <Bits key={i} label={`받은 ${i + 1}`} text={four(word)} />)}<Bits label="받은 검사합" text={four(check)} />{at > 3 && <Bits label="모두의 합" text={four(wrap(all, check))} />}</div>}</>} />;
}
function CrcSim() {
  const { value: frame, turn, fresh } = useFresh(firstFrame, () => randomFrame(Math.random)), steps = useMemo(() => crcSteps(frame), [frame]), parts = useMemo(() => divide(frame.data + '000', frame.key), [frame]), rest = crc(frame);
  const line = (text: string, from: number, name: string, kind?: string) => <div className="cs-digits" role="img" aria-label={`${name} ${text}`} data-kind={kind}>{Array.from({ length: 8 }, (_, i) => <span key={i}>{text[i - from] ?? ''}</span>)}</div>;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`자료 ${frame.data}에 CRC를 붙입니다. 생성 다항식 ${polynomials[frame.key]}을 비트로 적으면 ${frame.key}입니다. 빼기 대신 XOR을 씁니다.`}
    end={{ title: `${frame.data + rest}을 보냈습니다`, text: '받는 쪽은 같은 다항식으로 나누어 나머지가 0인지만 봅니다. 여러 비트가 이어서 망가져도 잘 찾아내므로 이더넷과 무선 LAN이 씁니다.' }}
    draw={at => { const seen = Math.min(parts.length, Math.max(0, at - 1)); return <><div className="cs-division">{line(frame.data + (at ? '000' : ''), 0, '나눌 것', 'top')}{parts.slice(0, seen).map(({ at: from, take, left }, i) => <div key={i}>{line(take, from, '뺄 것')}{line(left + ((frame.data + '000')[from + 4] ?? ''), from, '남은 것', 'left')}</div>)}</div>
      {at > parts.length + 1 && <p className="cs-sum">보낼 프레임: {frame.data} <mark className="cs-marked">{rest}</mark></p>}</>; }} />;
}
function BusSim() {
  const { value: bus, turn, fresh } = useFresh(firstBus, () => randomBus(Math.random)), steps = useMemo(() => busSteps(bus), [bus]), far = place(bus, 3), end = knows(bus) + 1, x = (who: number) => 40 + place(bus, who) / far * 234, y = (time: number) => 44 + time * 22, tries = [{ ...bus.busy, bad: false }, { ...bus.early, bad: true }].sort((a, b) => a.at - b.at);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`한 줄에 이은 네 단말입니다. 전파 지연은 A에서 B까지 ${bus.gaps[0]}, B에서 C까지 ${bus.gaps[1]}, C에서 D까지 ${bus.gaps[2]}입니다. A가 시각 0에 보내기 시작했고 한참 동안 보냅니다.`}
    end={{ title: `시각 ${knows(bus)}에 A가 멈춥니다`, text: '살피고 보내도 부딪히는 것은 신호가 가는 데 시간이 걸리기 때문입니다. CSMA/CD는 멈춘 뒤 아무 때나 다시 보내는데, 거듭 부딪힐수록 더 넓은 범위에서 고릅니다.' }}
    draw={at => { const known = (i: number) => at > i * 2, acted = (i: number) => at > i * 2 + 1, crashed = tries.findIndex(each => each.bad), front = Math.max(0, ...tries.map((each, i) => known(i) ? place(bus, each.who) : 0), at > 4 ? far : 0); return <><svg className="cs-chart cs-wave" viewBox={`0 0 340 ${y(end) + 8}`} role="img" aria-label={`A의 신호가 간 거리 ${front}`}>
      {[...names].map((name, i) => <g key={name}><text x={x(i)} y="18" textAnchor="middle" className="cs-bit">{name}</text><line x1={x(i)} x2={x(i)} y1="28" y2={y(end)} className="cs-rail" /></g>)}
      {Array.from({ length: Math.floor(end / 2) + 1 }, (_, i) => <text key={i} x="14" y={y(i * 2) + 4} textAnchor="middle" className="cs-small">{i * 2}</text>)}
      <circle cx={x(0)} cy={y(0)} r="5" className="cs-dot" />{front > 0 && <path d={`M${x(0)} ${y(0)}L${40 + front / far * 234} ${y(front)}`} className="cs-path" />}
      {tries.map((each, i) => at >= i * 2 + 1 && <g key={each.who}><circle cx={x(each.who)} cy={y(each.at)} r="6" className="cs-ring" /><text x={x(each.who) + (each.bad ? 11 : 6)} y={y(each.at) + (each.bad ? 1 : 21)} textAnchor={each.bad ? 'start' : 'end'} className="cs-small">{names[each.who]} {acted(i) ? each.bad ? '보냄' : '물러남' : '?'}</text></g>)}
      {acted(crashed) && <path d={`M${x(bus.early.who)} ${y(bus.early.at)}L${at > 4 ? x(0) : (x(bus.early.who) + x(0)) / 2} ${y(bus.early.at + place(bus, bus.early.who) * (at > 4 ? 1 : .5))}`} className="cs-path cs-second" />}</svg><p className="exam-note">아래로 갈수록 나중입니다. 비스듬한 선은 신호의 맨 앞이 가는 길입니다.</p></>; }} />;
}
function AirSim() {
  const { value: air, turn, fresh } = useFresh(firstAir, () => randomAir(Math.random)), steps = useMemo(() => airSteps(air), [air]), sent = useMemo(() => airtime(air), [air]), total = sent[3].to, shown = [0, 0, 0, 1, 1, 2, 3, 4, 4], now = (at: number) => at < 1 ? 0 : at < 2 ? 2 : shown[at] ? sent[shown[at] - 1].to : sent[0].from;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`A와 B가 함께 보낼 것이 있어 저마다 백오프를 골랐습니다. A는 ${air.backoffs[0]}, B는 ${air.backoffs[1]}입니다. 큰 자료라서 RTS와 CTS를 씁니다.`}
    end={{ title: `${'AB'[winner(air)]}의 자료를 잘 보냈습니다`, text: '충돌을 알아채는 대신 미리 피했습니다. 간격이 짧은 쪽이 먼저 보내므로, 답하는 프레임에는 SIFS를 써서 다른 단말이 끼어들지 못하게 합니다.' }}
    draw={at => <><CsGantt unit="칸" rows={[{ name: '단말 A', note: `백오프 ${air.backoffs[0]}` }, { name: '단말 B', note: `백오프 ${air.backoffs[1]}` }, { name: 'AP', note: '받는 쪽' }]} parts={sent.slice(0, shown[at])} total={total} now={now(at)} />
      <ol className="cs-log" aria-label="일어난 일">{at > 0 ? <li>0~2칸 · DIFS</li> : <li>채널이 비어 있습니다.</li>}{at > 1 && <li>2~{sent[0].from}칸 · 백오프</li>}{sent.slice(0, shown[at]).map(each => <li key={each.name}>{each.from}~{each.to}칸 · {['A', 'B', 'AP'][each.who]}의 {each.name}</li>)}</ol></>} />;
}
export const LinkSim = () => <CsModes all={[['sum', '검사합', SumSim], ['crc', 'CRC', CrcSim], ['bus', 'CSMA와 충돌', BusSim], ['air', '무선 LAN', AirSim]]} />;

function GramSim() {
  const { value: gram, turn, fresh } = useFresh(firstGram, () => randomGram(Math.random)), steps = useMemo(() => gramSteps(gram), [gram]), all = useMemo(() => pieces(gram), [gram]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`전체 길이가 ${gram.total.toLocaleString('en')}바이트인 IPv4 패킷이 MTU가 ${gram.mtu}바이트인 링크를 지납니다. 머리말은 20바이트입니다.`}
    end={{ title: `모두 더하면 ${all.reduce((sum, each) => sum + each.total, 0).toLocaleString('en')}바이트입니다`, text: `머리말이 ${all.length - 1}개 늘어난 만큼 커졌습니다. 조각은 목적지에서만 다시 맞춥니다. 하나라도 없으면 모두 버립니다.` }}
    draw={at => { return <><table className="cs-grid"><caption>나눈 조각의 머리말</caption><thead><tr><th scope="col">조각</th><th scope="col">전체 길이</th><th scope="col">MF</th><th scope="col">오프셋</th></tr></thead><tbody>{at > 2 ? all.map((each, i) => { const [flag, offset] = [[4, 0], [5, 5], [8, 6]][i]; return <tr key={i} data-lit={at < 8 && i === (at === 3 ? 0 : at === 4 ? 1 : 2) || undefined}><td>{i + 1}</td><td>{i < 2 || at > 6 ? each.total : '?'}</td><td>{at >= flag ? Number(each.more) : '?'}</td><td>{at >= offset ? each.offset : '?'}</td></tr>; }) : <tr><td colSpan={4}>아직 나누지 않았습니다.</td></tr>}</tbody></table>
      <p className="cs-shared"><span>자료 <b>{at > 0 ? gram.total - 20 : '?'}</b></span><span>한 조각에 <b>{at > 1 ? all[0].total - 20 : '?'}</b></span></p></>; }} />;
}
function HomeSim() {
  const { value: home, turn, fresh } = useFresh(firstHome, () => randomHome(Math.random)), steps = useMemo(() => homeSteps(home), [home]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`집 안의 두 컴퓨터가 공인 주소 ${outside} 하나를 함께 씁니다. 라우터는 포트 번호까지 바꾸며 표에 적어 둡니다.`}
    end={{ title: '주소 하나로 둘이 함께 썼습니다', text: '포트 번호로 가리므로 수만 개의 연결이 주소 하나를 나누어 씁니다. 안에서 서버를 열려면 표에 짝을 미리 적어 두어야 합니다. 이것이 포트 포워딩입니다.' }}
    draw={at => <><div className="cs-hops"><div data-main={at < 3 || undefined}><b>집 안</b>{home.hosts.map(host => <small key={host}>{local(host)}</small>)}</div><div data-main={at > 2 || undefined}><b>라우터</b><small>안쪽 192.168.0.1</small><small>바깥쪽 {outside}</small></div><div><b>서버</b><small>{server.split(':')[0]}</small><small>포트 {server.split(':')[1]}</small></div></div>
      <table className="cs-grid"><caption>NAT 표</caption><thead><tr><th scope="col">안쪽</th><th scope="col">바깥쪽</th></tr></thead><tbody>{at > 0 ? home.hosts.slice(0, at > 2 ? 2 : 1).map((host, i) => <tr key={host} data-lit={at === 4 && i === home.asked || undefined}><td>{local(host)}:<wbr />{home.port}</td><td>{outside}:<wbr />{home.outs[i]}</td></tr>) : <tr><td colSpan={2}>비어 있습니다.</td></tr>}</tbody></table></>} />;
}
const seats: Record<string, readonly [number, number]> = { A: [22, 96], R1: [92, 96], R2: [172, 34], R3: [172, 158], R4: [252, 96], B: [320, 96] };
function CircuitSim() {
  const { value: net, turn, fresh } = useFresh(firstCircuit, () => randomCircuit(Math.random)), steps = useMemo(() => circuitSteps(net), [net]), path = useMemo(() => follow(net), [net]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`레이블 ${net.start}번을 단 패킷이 A에서 R1로 들어옵니다. 라우터는 IP 주소를 보지 않고, 들어온 포트와 레이블만 표에서 찾아 넘깁니다.`}
    end={{ title: `${path.map(each => each.router).join(' → ')}로 지났습니다`, text: '레이블은 라우터를 지날 때마다 바뀌었고, 두 라우터 사이에서만 뜻이 있습니다. 길은 미리 정해져 있어 같은 연결의 패킷은 늘 같은 길로 갑니다.' }}
    draw={at => { const where = at < 1 ? 0 : at < 3 ? 1 : at < 4 ? 2 : 3, done = at > 0 ? where : 0, router = path[at < 2 ? 0 : at < 3 ? 1 : 2].router, used = path.slice(0, at < 2 ? 0 : at < 4 ? 1 : 2).map(each => each.wire); return <><svg className="cs-net" viewBox="0 0 342 192" role="img" aria-label={net.wires.map(wire => `${wire.from} 포트 ${wire.out}에서 ${wire.to} 포트 ${wire.in}까지 ${wire.far}km`).join(', ')}>
      {([['A', 'R1'], ['R4', 'B']] as const).map(([a, b]) => <g key={a}><line x1={seats[a][0]} y1={seats[a][1]} x2={seats[b][0]} y2={seats[b][1]} /><text x={a === 'A' ? 66 : 279} y="90" textAnchor="middle" className="cs-port">{a === 'A' ? 1 : 3}</text></g>)}
      {net.wires.map(wire => { const [ax, ay] = seats[wire.from], [bx, by] = seats[wire.to], end = (t: number) => [ax + (bx - ax) * t, ay + (by - ay) * t + (by > ay ? -6 : 0)], up = Math.min(ay, by) < 60; return <g key={wire.from + wire.to} data-used={used.includes(wire) || undefined}><line x1={ax} y1={ay} x2={bx} y2={by} /><text x={end(.33)[0] + (up === ay > by ? -7 : 7)} y={end(.33)[1] + (up ? 0 : 12)} textAnchor="middle" className="cs-port">{wire.out}</text><text x={end(.7)[0] + (up === ay > by ? -7 : 7)} y={end(.7)[1] + (up ? 0 : 12)} textAnchor="middle" className="cs-port">{wire.in}</text><text x={(ax + bx) / 2 + (up === ay > by ? -30 : 30)} y={(ay + by) / 2 + (up ? -8 : 20)} textAnchor="middle" className="cs-small">{wire.far}km</text></g>; })}
      {Object.entries(seats).map(([name, [cx, cy]]) => <g key={name} data-sure={path.slice(0, at < 2 ? 1 : at < 3 ? 2 : 3).some(each => each.router === name) || undefined}><circle cx={cx} cy={cy} r="17" /><text x={cx} y={cy + 5} textAnchor="middle">{name}</text></g>)}</svg>
      <table className="cs-grid"><caption>{router}의 표</caption><thead><tr><th scope="col">들어온 포트</th><th scope="col">레이블</th><th scope="col">나갈 포트</th><th scope="col">레이블</th></tr></thead><tbody>{net.tables[router].map((row, i) => <tr key={i}><td>{row.port}</td><td>{row.label}</td><td>{row.out}</td><td>{row.next}</td></tr>)}</tbody></table>
      {done > 0 && <ol className="cs-log" aria-label="지나온 길">{path.slice(0, done).map(each => <li key={each.router}>{each.router} · 레이블 {each.label} → {each.row.next}</li>)}</ol>}</>; }} />;
}
export const AddressSim = () => <CsModes all={[['gram', '단편화', GramSim], ['home', 'NAT', HomeSim], ['circuit', '레이블 교환', CircuitSim]]} />;

function SecretSim() {
  const { value: secret, turn, fresh } = useFresh(firstSecret, () => randomSecret(Math.random)), steps = useMemo(() => secretSteps(secret), [secret]), { key, send, got } = secret, made = slide(send, key), hidden = slide(got, key), row = (name: string, text: string, known: number) => <tr><th scope="row">{name}</th>{[...text].map((letter, i) => <td key={i}><b>{i < known ? letter : '?'}</b></td>)}</tr>;
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`글자를 알파벳에서 ${key}칸 뒤로 밀어 암호로 만듭니다. 열쇠는 옮긴 칸의 수 ${key}입니다.`}
    end={{ title: `받은 글은 ${got}입니다`, text: '열쇠가 스물다섯 가지뿐이라 하나씩 해 보면 금세 풀립니다. 요즘 쓰는 AES는 열쇠가 128비트가 넘어 모두 해 볼 수 없습니다.' }}
    draw={at => <><div className="cs-alphabet" role="img" aria-label="A부터 Z까지의 차례">{[...alphabet].map(letter => <span key={letter} data-lit={at < 6 && (at < 3 ? send[at] : hidden[at - 3]) === letter || undefined}>{letter}</span>)}</div>
      <table className="cs-grid cs-letters"><caption>보낼 때</caption><tbody>{row('원래 글', send, 3)}{row('암호', made, at)}</tbody></table>{at > 2 && <table className="cs-grid cs-letters"><caption>받았을 때</caption><tbody>{row('암호', hidden, 3)}{row('원래 글', got, at - 3)}</tbody></table>}</>} />;
}
function PairSim() {
  const { value: pair, turn, fresh } = useFresh(firstPair, () => randomPair(Math.random)), steps = useMemo(() => pairSteps(pair), [pair]), { p, q, e, d, m } = pair, n = p * q, c = power(m, e, n);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`RSA를 아주 작은 수로 해 봅니다. 두 소수 ${josa(String(p), '과', '와')} ${josa(String(q), '으로', '로')} 열쇠 한 쌍을 만들고, 공개키로 잠근 것을 개인키로 풉니다.`}
    end={{ title: `${m} → ${c} → ${m}`, text: '실제로는 수백 자리의 소수를 씁니다. n을 두 소수로 쪼개기가 매우 어려워서, 공개키를 알아도 d를 구할 수 없습니다.' }}
    draw={at => <><table className="cs-grid"><tbody>{([['n = p × q', at > 0 ? n : '?', '모두에게 알림'], ['(p − 1)(q − 1)', at > 1 ? phi(pair) : '?', '비밀'], ['공개키 e', e, '모두에게 알림'], ['개인키 d', at > 2 ? d : '?', '혼자만 가짐']] as const).map(([name, value, note]) => <tr key={name}><th scope="row">{name}</th><td><b>{value}</b></td><td>{note}</td></tr>)}</tbody></table>
      <div className="cs-hops"><div data-main={at < 4 || undefined}><b>{m}</b><small>보낼 수</small></div><div data-main={at === 4 || undefined}><b>{at > 3 ? c : '?'}</b><small>암호. {e}제곱의 나머지</small></div><div data-main={at > 4 || undefined}><b>{at > 4 ? m : '?'}</b><small>푼 것. 개인키로</small></div></div></>} />;
}
function LetterSim() {
  const { value: letter, turn, fresh } = useFresh(firstLetter, () => randomLetter(Math.random)), steps = useMemo(() => letterSteps(letter), [letter]), { from, to, changed } = letter;
  const done = [`${to}의 공개키로 잠갔습니다.`, `${to}의 개인키로 열었습니다.`, '문서를 해시값으로 줄였습니다.', `${from}의 개인키로 잠가 서명을 만들었습니다.`, `${from}의 공개키로 서명을 열었습니다.`, `두 해시값을 견주니 ${changed ? '달랐습니다' : '같았습니다'}.`, '인증서로 공개키의 주인을 확인했습니다.'];
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule={`${josa(from, '이', '가')} ${to}에게 문서를 보냅니다. 두 사람은 저마다 공개키와 개인키를 한 쌍씩 가지고 있습니다. 잠글 때 쓴 것과 짝이 되는 것으로만 열립니다.`}
    end={{ title: '감추기와 보증하기는 다릅니다', text: '감출 때는 받는 사람의 열쇠를, 내가 썼다고 보일 때는 보내는 사람의 열쇠를 씁니다. 둘 다 하려면 서명한 뒤에 잠급니다.' }}
    draw={at => <><div className="cs-states cs-owners">{[from, to].map((name, i) => <div key={name} data-main={([0, 2, 3].includes(at) ? 0 : 1) === i || undefined}><b>{name}</b><small> {i ? '받는 사람' : '보내는 사람'}</small><p><span className="cs-chip" data-color={i ? 2 : 0}>{name} 공개키</span><span className="cs-chip" data-color="1">{name} 개인키</span></p></div>)}</div>
      <ol className="cs-log" aria-label="한 일">{at ? done.slice(0, at).map((each, i) => <li key={i}>{i + 1}. {each}</li>) : <li>아직 아무것도 하지 않았습니다.</li>}</ol></>} />;
}
export const SecureSim = () => <CsModes all={[['secret', '자리 옮김 암호', SecretSim], ['pair', '공개키 암호', PairSim], ['letter', '디지털 서명', LetterSim]]} />;
