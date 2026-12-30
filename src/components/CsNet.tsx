import { useMemo, useState, type ComponentType } from 'react';
import { firstStart, randomStart, talkSteps, type Scene } from '../learning/cs/net/engine/handshake';
import { firstLinks, nodes, offers, randomLinks, settle, stateSteps, vectorSteps } from '../learning/cs/net/engine/routes';
import { firstHost, randomHost, subnet, subnetSteps } from '../learning/cs/net/engine/subnetting';
import { firstTrip, macs, packetAt, randomTrip, tripSteps } from '../learning/cs/net/engine/travel';
import { firstSite, people, randomSite, visit, type Trip } from '../learning/cs/net/engine/visit';
import { firstPlan, randomPlan, runWindow, troubleNames, windowSteps, type Tcp } from '../learning/cs/net/engine/window';
import { AddressSim, LinkSim, SecureSim, SignalSim } from './CsNetMore';
import { CsBars, CsPick, CsWalk, useFresh } from './CsWalk';

function LayerSim() {
  const { value: trip, turn, fresh } = useFresh(firstTrip, () => randomTrip(Math.random)), steps = useMemo(() => tripSteps(trip), [trip]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="내 컴퓨터가 라우터를 지나 서버로 자료를 보냅니다. 층마다 붙는 머리말을 채워 보세요."
    end={{ title: '서버의 프로그램에 닿았습니다', text: 'IP 주소와 포트 번호는 그대로였고, MAC 주소는 라우터에서 새로 적었습니다. TTL은 1 줄었습니다.' }}
    draw={at => { const { place, carry, ip, link, ttl } = packetAt(trip, at), port = at > 1 ? trip.port : '?';
      return <><div className="cs-hops">{([['내 컴퓨터', trip.me, `MAC ${macs.me}`], ['라우터', `${trip.near} · ${trip.far}`, `MAC ${macs.near} · ${macs.far}`], ['서버', trip.server, `MAC ${macs.server}`]] as const).map(([name, address, mac], i) => <div key={name} data-main={i === place || undefined}><b>{name}</b><small>{address}</small><small>{mac}</small></div>)}</div>
        <div className="cs-packet" role="img" aria-label={`지금 패킷: ${[link && '이더넷 머리말', ip && 'IP 머리말', carry && `${trip.carry} 머리말`, '자료'].filter(Boolean).join(', ')}`}>
          {link && <div data-color="3"><b>이더넷</b><span>{link[0]} → {link[1]}</span></div>}{ip && <div data-color="1"><b>IP</b><span>{trip.me} → {trip.server}</span><span>TTL {ttl}</span></div>}{carry && <div data-color="2"><b>{trip.carry}</b><span>포트 {port}</span></div>}<div data-color="0"><b>자료</b><span>{trip.app}</span></div></div></>; }} />;
}

function SubnetSim() {
  const { value: host, turn, fresh } = useFresh(firstHost, () => randomHost(Math.random)), steps = useMemo(() => subnetSteps(host), [host]), { head, last, prefix, other } = host, { size, network, broadcast, mask, hosts } = subnet(`${head}.${last}`, prefix), own = prefix - 24, start = Number(network.split('.')[3]);
  return <CsWalk key={turn} steps={steps} fresh={fresh} rule="주소에서 네트워크 부분을 가려내고, 그 네트워크의 처음과 끝을 구합니다."
    end={{ title: `${network}/${prefix}`, text: `덩어리의 크기 ${size}만 알면 나머지는 더하고 빼서 구할 수 있습니다.` }}
    draw={at => <><p className="cs-sum">{head}.<b>{last}</b>/{prefix}</p>
      <div className="cs-octet" role="img" aria-label={`마지막 수 ${last}의 2진수 ${last.toString(2).padStart(8, '0')}`}>{[...last.toString(2).padStart(8, '0')].map((bit, i) => <span key={i} data-color={at > 0 ? i < own ? 0 : 1 : undefined}>{bit}</span>)}</div>
      <p className="cs-legend">{at > 0 && <><i data-color="0" />네트워크<i data-color="1" />호스트</>}{at === 0 && `마지막 수 ${last}의 여덟 비트입니다. 앞의 세 수는 모두 네트워크 부분입니다.`}</p>
      {at > 1 && <div className="cs-blocks" role="img" aria-label={`0부터 255까지를 ${size}씩 나눈 것`}>{Array.from({ length: 256 / size }, (_, i) => <i key={i} data-on={at > 3 && i * size === start || undefined}>{size >= 32 && i * size}</i>)}</div>}
      <table className="cs-grid"><tbody>{([['서브넷 마스크', mask, 2], ['네트워크 주소', network, 3], ['브로드캐스트 주소', broadcast, 4], ['줄 수 있는 주소', `${hosts}개`, 5], [`${head}.${other}`, `${other}번`, 6]] as const).slice(0, 4).map(([name, value, need]) => <tr key={name}><th scope="row">{name}</th><td>{at > need ? <b>{value}</b> : '?'}</td></tr>)}</tbody></table></>} />;
}

const scenes: [Scene, string, string][] = [['open', '맺고 보내기', '연결을 맺고 자료를 보냅니다. 확인 번호는 다음에 받을 번호입니다.'], ['lost', '하나가 사라지면', '자료 셋 가운데 두 번째가 사라집니다. 받는 쪽이 무엇을 바라는지 맞혀 보세요.'], ['close', '연결 끊기', '클라이언트가 먼저 끊습니다. 양쪽이 저마다 FIN을 보냅니다.']];
function TcpSim() {
  const { value: start, turn, fresh } = useFresh(firstStart, () => randomStart(Math.random)), [scene, setScene] = useState<Scene>('open'), { steps, shown, messages } = useMemo(() => talkSteps(start, scene), [start, scene]);
  return <><CsPick<Scene> label="장면" value={scene} options={scenes.map(([id, name]) => [id, name] as const)} pick={setScene} />
    <CsWalk key={scene + turn} steps={steps} fresh={fresh} rule={scenes.find(([id]) => id === scene)![2]} end={{ title: scene === 'open' ? '연결을 맺고 자료를 보냈습니다' : scene === 'lost' ? '모두 받았습니다' : '연결을 닫았습니다', text: scene === 'open' ? '연결을 맺는 데 세 번, 그 뒤로는 자료와 확인이 오갔습니다.' : scene === 'lost' ? '두 번째만 다시 보냈고, 받아 둔 세 번째까지 한 번에 확인했습니다.' : 'FIN과 ACK가 두 번씩 오가 네 번입니다. 마지막에는 잠시 기다립니다.' }}
      draw={at => { const until = shown[at] ?? messages.length, asking = shown[at] === undefined ? undefined : steps[at].ask.startsWith('클라') ? undefined : shown[at] - 1, high = 40 + messages.length * 46;
        return <svg className="cs-ladder" viewBox={`0 0 340 ${high}`} role="img" aria-label={`오간 것 ${until}줄`}><text x="34" y="16" textAnchor="middle">클라이언트</text><text x="306" y="16" textAnchor="middle">서버</text><line x1="34" x2="34" y1="24" y2={high} className="cs-rail" /><line x1="306" x2="306" y1="24" y2={high} className="cs-rail" />
          {messages.slice(0, until).map((message, i) => { const y = 54 + i * 46, right = message.from === 0, ends = right ? [38, message.lost ? 190 : 298] : [302, 42], mark = (kind: 'seq' | 'ack') => asking === i && message.ask === kind ? '?' : message[kind], tip = ends[1], back = right ? -8 : 8;
            const label = [message.name, message.seq !== undefined && `순서 ${mark('seq')}`, message.ack !== undefined && `확인 ${mark('ack')}`, message.size && `${message.size}바이트`].filter(Boolean).join(' · ');
            return <g key={i} data-from={message.from} data-lost={message.lost || undefined} data-asking={asking === i || undefined}><text x="170" y={y - 7} textAnchor="middle">{label}</text><path d={`M${ends[0]} ${y}H${tip}`} /><path d={message.lost ? `M${tip - 6} ${y - 6}l12 12m0 -12l-12 12` : `M${tip + back} ${y - 5}L${tip} ${y}L${tip + back} ${y + 5}`} />{message.lost && <text x="206" y={y + 15}>사라짐</text>}</g>; })}</svg>; }} /></>;
}

function WindowSim() {
  const { value: plan, turn, fresh } = useFresh(firstPlan, () => randomPlan(Math.random)), [kind, setKind] = useState<Tcp>('tahoe'), rounds = useMemo(() => runWindow(plan, kind), [plan, kind]), steps = useMemo(() => windowSteps(plan, kind), [plan, kind]);
  const sent = (each: Tcp) => runWindow(plan, each).reduce((sum, round) => sum + round.cwnd, 0), top = Math.max(...rounds.flatMap(round => [round.cwnd, round.limit]), ...runWindow(plan, 'reno').map(round => round.cwnd)) + 1, x = (i: number) => 30 + i * 25, y = (value: number) => 196 - value / top * 150;
  return <><CsPick<Tcp> label="TCP의 방식" value={kind} options={[['tahoe', 'Tahoe'], ['reno', 'Reno']]} pick={setKind} />
    <CsWalk key={kind + turn} steps={steps} fresh={fresh} rule={kind === 'tahoe' ? '잃은 것을 알면 까닭과 관계없이 cwnd를 1로 줄입니다. 문턱값은 그때 cwnd의 절반입니다.' : '중복 ACK 3개면 새 문턱값까지만, 타임아웃이면 1로 줄입니다. 문턱값은 그때 cwnd의 절반입니다.'}
      end={{ title: `모두 ${sent(kind)}MSS를 보냈습니다`, text: '위에서 다른 방식을 골라 같은 일이 일어났을 때와 견주어 보세요.', more: <CsBars title={`왕복 ${rounds.length}번 동안 보낸 양`} rows={(['tahoe', 'reno'] as const).map(each => ({ name: each === 'tahoe' ? 'Tahoe' : 'Reno', value: sent(each), text: `${sent(each)}MSS`, on: each === kind }))} /> }}
      draw={at => { const seen = rounds.slice(0, at + 1); return <><svg className="cs-chart" viewBox="0 0 346 222" role="img" aria-label={`왕복마다의 cwnd: ${seen.map(round => round.cwnd).join(', ')}`}>
        <line x1="20" x2="340" y1="196" y2="196" className="cs-rail" />{rounds.map((_, i) => <text key={i} x={x(i)} y="213" textAnchor="middle" className="cs-small">{i + 1}</text>)}
        {seen.map((round, i) => <line key={i} x1={x(i) - 12} x2={x(i) + 13} y1={y(round.limit)} y2={y(round.limit)} className="cs-limit" />)}
        {seen.map((round, i) => round.trouble !== 'none' && <g key={i}><line x1={x(i)} x2={x(i)} y1={round.trouble === 'triple' ? 18 : 34} y2="196" className="cs-trouble" /><text x={x(i)} y={round.trouble === 'triple' ? 13 : 29} textAnchor="middle" className="cs-small">{troubleNames[round.trouble]}</text></g>)}
        <polyline points={seen.map((round, i) => `${x(i)},${y(round.cwnd)}`).join(' ')} className="cs-path" />{seen.map((round, i) => <g key={i}><circle cx={x(i)} cy={y(round.cwnd)} r="4.5" className="cs-dot" /><text x={x(i)} y={y(round.cwnd) - 9} textAnchor="middle">{round.cwnd}</text></g>)}</svg>
        <p className="cs-legend"><i data-color="0" />cwnd(MSS)<i data-color="1" />문턱값 · 가로는 왕복의 차례입니다.</p></>; }} /></>;
}

const seats: Record<string, readonly [number, number]> = { A: [34, 96], B: [120, 32], C: [120, 160], D: [230, 32], E: [306, 160] };
function RouteSim() {
  const { value: links, turn, fresh } = useFresh(firstLinks, () => randomLinks(Math.random)), [way, setWay] = useState<'state' | 'vector'>('state'), done = useMemo(() => settle(links), [links]), steps = useMemo(() => way === 'state' ? stateSteps(links) : vectorSteps(links), [links, way]);
  return <><CsPick<'state' | 'vector'> label="라우팅 방식" value={way} options={[['state', '링크 상태'], ['vector', '거리 벡터']]} pick={setWay} />
    <CsWalk key={way + turn} steps={steps} fresh={fresh} rule={way === 'state' ? 'A가 전체 지도를 보고 다익스트라로 계산합니다. 가장 가까운 곳부터 하나씩 확정합니다.' : 'A는 지도를 모릅니다. 이웃 B와 C가 말한 거리에 이웃까지의 거리를 더해 견줍니다.'}
      end={{ title: 'A의 라우팅 표를 만들었습니다', text: way === 'state' ? '거리 벡터 방식으로도 해 보세요. 지도 없이도 같은 거리가 나옵니다.' : '링크 상태 방식과 거리가 같습니다. 다만 A는 이웃 너머의 모양을 모릅니다.' }}
      draw={at => { const sure = way === 'state' ? done.slice(0, Math.min(at + 1, done.length)) : [], known = new Map(sure.map(item => [item.who, item])), used = (a: string, b: string) => known.get(a)?.via === b || known.get(b)?.via === a;
        const reach = Math.ceil(at / 2), row = Math.floor(at / 2);
        return <><svg className="cs-net" viewBox="0 0 340 192" role="img" aria-label={'링크의 비용: ' + links.map(([a, b, cost]) => `${a}-${b} ${cost}`).join(', ')}>
          {links.map(([a, b, cost]) => { const [ax, ay] = seats[a], [bx, by] = seats[b], hidden = way === 'vector' && a !== 'A'; return <g key={a + b} data-used={used(a, b) || undefined} data-hidden={hidden || undefined}><line x1={ax} y1={ay} x2={bx} y2={by} />{!hidden && <text x={(ax + bx) / 2} y={(ay + by) / 2 + 5} textAnchor="middle">{cost}</text>}</g>; })}
          {nodes.map(name => { const [cx, cy] = seats[name]; return <g key={name} data-sure={known.has(name) || way === 'vector' && name === 'A' || undefined}><circle cx={cx} cy={cy} r="18" /><text x={cx} y={cy + 5} textAnchor="middle">{name}</text></g>; })}</svg>
          {way === 'state' ? <table className="cs-grid"><thead><tr><th scope="col">라우터</th><th scope="col">확정한 거리</th><th scope="col">바로 앞</th></tr></thead><tbody>{nodes.map(name => <tr key={name}><td>{name}</td><td>{known.get(name)?.distance ?? '?'}</td><td>{name === 'A' ? '시작' : known.get(name)?.via ?? '?'}</td></tr>)}</tbody></table>
            : <div className="cs-scroll"><table className="cs-grid"><thead><tr><th scope="col">목적지</th>{offers(links, 'B').map(({ name, cost }) => <th key={name} scope="col">{name}의 말 <small>(+{cost})</small></th>)}<th scope="col">거리</th><th scope="col">넘길 곳</th></tr></thead><tbody>{nodes.slice(1).map((to, i) => { const list = offers(links, to), best = list.reduce((a, b) => b.sum < a.sum ? b : a); return <tr key={to} data-lit={i === row || undefined}><td>{to}</td>{list.map(item => <td key={item.name}>{item.says}</td>)}<td>{i < reach ? best.sum : '?'}</td><td>{i < row ? best.name : '?'}</td></tr>; })}</tbody></table></div>}</>; }} /></>;
}

function WebSim() {
  const { value: site, turn, fresh } = useFresh(firstSite, () => randomSite(Math.random)), [trip, setTrip] = useState<Trip>('first'), { steps, talks, trips } = useMemo(() => visit(site, trip), [site, trip]);
  return <><CsPick<Trip> label="방문" value={trip} options={[['first', '처음 방문'], ['again', '잠시 뒤 다시 방문']]} pick={setTrip} />
    <CsWalk key={trip + turn} steps={steps} fresh={fresh} rule={`브라우저에 ${site.name}${site.page}를 입력했습니다. 화면이 나올 때까지 일어나는 일을 맞혀 보세요.`}
      end={{ title: `왕복 ${trips}번이 걸렸습니다`, text: trip === 'first' ? '주소를 찾는 데만 네 번 오갔습니다. 다시 방문할 때는 어떤지 해 보세요.' : '주소를 캐시에서 찾았으므로 DNS에 묻지 않았습니다.', more: <CsBars title="기다린 왕복" rows={(['first', 'again'] as const).map(each => ({ name: each === 'first' ? '처음' : '다시', value: each === 'first' ? 6 : 2, text: `${each === 'first' ? 6 : 2}번`, on: each === trip }))} /> }}
      draw={at => { const seen = talks.filter(talk => talk.at <= at), now = seen.at(-1); return <><div className="cs-hops cs-people">{people.map((name, i) => <div key={name} data-main={now && (now.from === i || now.to === i) || !now && i === 0 || undefined}><b>{name}</b></div>)}</div>
        <ol className="cs-log">{seen.length ? seen.map((talk, i) => <li key={i} aria-current={talk.at === at || undefined}>{people[talk.from]} → {people[talk.to]}: {talk.say}</li>) : <li>아직 아무 데도 묻지 않았습니다.</li>}</ol></>; }} /></>;
}

export const csSims: Record<string, ComponentType> = { 'NW-01': LayerSim, 'NW-02': SubnetSim, 'NW-03': TcpSim, 'NW-04': WindowSim, 'NW-05': RouteSim, 'NW-06': WebSim, 'NW-07': SignalSim, 'NW-08': LinkSim, 'NW-09': AddressSim, 'NW-10': SecureSim };
