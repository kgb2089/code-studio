import { describe, expect, it } from 'vitest';
import { blankAt, gradeCs } from '../src/learning/cs/check';
import { firstStart, randomStart, talk, talkSteps, type Scene } from '../src/learning/cs/net/engine/handshake';
import { distancesFrom, firstHop, firstLinks, nodes, offers, randomLinks, settle, stateSteps, vectorSteps, type Link } from '../src/learning/cs/net/engine/routes';
import { firstHost, randomHost, sameNet, subnet, subnetSteps, toNumber } from '../src/learning/cs/net/engine/subnetting';
import { firstTrip, packetAt, randomTrip, tripSteps } from '../src/learning/cs/net/engine/travel';
import { firstSite, randomSite, visit } from '../src/learning/cs/net/engine/visit';
import { firstPlan, nextRound, randomPlan, runWindow, windowSteps, type Round, type Trouble } from '../src/learning/cs/net/engine/window';
import { seeded } from '../src/learning/cs/random';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion, Grid } from '../src/learning/cs/types';
import { listed, numbered } from '../src/learning/cs/walk';
import { seeds, sound } from './fixtures/walk';

const questions = (await Promise.all(csSubjects.find(subject => subject.id === 'NW')!.topics.map(topic => loadCs(topic.id)))).flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
/** 빈칸에 답을 넣은 표 */
const filled = (id: string) => { const { grid, blanks: list } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => { const at = blankAt(cell); return at === undefined ? cell : list[at][0]; })); };
const linksOf = (grid: Grid) => grid.rows.map(([pair, cost]) => { const [a, b] = pair.split('-'); return [a, b, Number(cost)] as Link; });
/** 플로이드-워셜. 앱의 다익스트라와 따로 만든 계산이다. */
function every(links: readonly Link[]) {
  const far: Record<string, Record<string, number>> = {}; for (const a of nodes) { far[a] = {}; for (const b of nodes) far[a][b] = a === b ? 0 : Infinity; }
  for (const [a, b, cost] of links) far[a][b] = far[b][a] = Math.min(far[a][b], cost); for (const k of nodes) for (const a of nodes) for (const b of nodes) far[a][b] = Math.min(far[a][b], far[a][k] + far[k][b]); return far;
}

describe('문제의 답을 따로 계산해 확인한다', () => {
  it('머리말의 크기와 비율', () => { expect(1000 + 20 + 20 + 18).toBe(number('NW-0106')); expect(232 / (232 + 58) * 100).toBeCloseTo(number('NW-0108'), 9); });
  it('서브넷과 단편화', () => {
    expect(subnet('10.0.0.0', 27).hosts).toBe(number('NW-0204')); const net = subnet('172.16.5.200', 28); expect([net.mask, net.network, net.broadcast]).toEqual(blanks('NW-0205'));
    for (const [prefix, mask, hosts] of filled('NW-0206')) { const { mask: real, hosts: count } = subnet('192.168.1.1', Number(prefix.slice(1))); expect([real.split('.')[3], String(count)]).toEqual([mask, hosts]); }
    const { options, right } = find('NW-0207', 'choice'); expect(options.flatMap((option, i) => sameNet(option, '192.168.1.100', 27) ? [i] : [])).toEqual(right); expect([30, 29, 28, 27, 26, 25].find(prefix => subnet('10.0.0.0', prefix).hosts >= 50)).toBe(number('NW-0208'));
    const table = find('NW-0209', 'choice'), fits = table.table!.rows.map(([net, out]) => { const [address, prefix] = net.split('/'); return { out, prefix: Number(prefix), fit: subnet('10.1.3.7', Number(prefix)).network === address }; }).filter(row => row.fit).sort((a, b) => b.prefix - a.prefix); expect(fits).toHaveLength(3); expect(table.options[table.right[0]]).toBe(fits[0].out);
    const pieces: string[][] = []; for (let sent = 0; sent < 3980; sent += 1480) { const part = Math.min(1480, 3980 - sent); pieces.push([String(pieces.length + 1), String(part + 20), String(sent / 8), sent + part < 3980 ? '1' : '0']); } expect(pieces).toEqual(filled('NW-0210'));
  });
  it('TCP의 번호', () => {
    const [syn, both, ack] = talk({ x: 300, y: 700, size: 100 }, 'open'); expect([syn.seq, both.ack, ack.seq, ack.ack]).toEqual([300, ...blanks('NW-0304').map(Number)]); expect(5001 + 1000).toBe(number('NW-0305')); expect(2501 - 2001).toBe(number('NW-0307'));
    let next = 1; const kept = new Set<number>(); for (const seq of [1, 1001, 1501]) { kept.add(seq); while (kept.has(next)) next += 500; } expect(next).toBe(number('NW-0308')); kept.add(501); while (kept.has(next)) next += 500; expect(next).toBe(2001);
  });
  it('창의 크기와 이용률', () => {
    const slow = (limit: number, count: number) => runWindow({ limit, troubles: Array<Trouble>(count).fill('none') }, 'reno').map(round => round.cwnd); expect(slow(64, 5).at(-1)).toBe(number('NW-0404')); expect(slow(8, 6)).toEqual(filled('NW-0405').map(row => Number(row[1])));
    expect(nextRound({ cwnd: 16, limit: 30, trouble: 'triple' }, 'reno')).toEqual({ cwnd: 8, limit: 8 }); expect(nextRound({ cwnd: 24, limit: 30, trouble: 'timeout' }, 'reno')).toEqual({ cwnd: 1, limit: number('NW-0407') });
    const names: Record<string, Trouble> = { 없음: 'none', '중복 ACK 3개': 'triple', 타임아웃: 'timeout' }; let round: Round = { cwnd: 10, limit: 10, trouble: 'none' }; for (const [, cwnd, what] of filled('NW-0408')) { expect(round.cwnd).toBe(Number(cwnd)); round = { ...nextRound({ ...round, trouble: names[what] }, 'reno'), trouble: 'none' }; }
    expect(1 / (1 + 2 * 4.5) * 100).toBeCloseTo(number('NW-0409'), 9);
  });
  it('가장 짧은 길', () => {
    expect(every(linksOf(find('NW-0504', 'number').table!)).A.E).toBe(number('NW-0504')); const order = find('NW-0508', 'order'), done = settle(linksOf(order.table!)); expect(done.map(item => item.who)).toEqual(order.items); expect(done.map(item => item.distance)).toEqual([0, 2, 5, 8, 9]);
    const near = { B: 2, C: 7 }, says = { B: { C: 3, D: 5 }, C: { C: 0, D: 1 } }; for (const [to, distance, hop] of filled('NW-0505').slice(1)) { const list = (['B', 'C'] as const).map(name => [near[name] + says[name][to as 'C' | 'D'], name] as const).sort((a, b) => a[0] - b[0]); expect([String(list[0][0]), list[0][1]]).toEqual([distance, hop]); } expect(2 + 1).toBe(number('NW-0509'));
  });
  it('연결마다 드는 왕복', () => { expect(4 * 2 * 50).toBe(number('NW-0606')); expect((1 + 4) * 50).toBe(number('NW-0608')); });
});

describe('직접 해 보기의 계산', () => {
  it('라우터를 지나며 MAC과 TTL만 바뀐다', () => {
    for (const trip of [firstTrip, ...seeds.map(seed => randomTrip(seeded(seed)))]) { const steps = tripSteps(trip); sound(steps, 'trip'); const packets = steps.map((_, i) => packetAt(trip, i)).concat(packetAt(trip, steps.length)); expect(packets.map(packet => packet.place)).toEqual([0, 0, 0, 0, 1, 1, 1, 2, 2]); expect(packets.flatMap(packet => packet.link ? [packet.link] : [])).toEqual([['AA', 'R1'], ['R2', 'BB']]); expect(packets.at(-1)!.ttl).toBe(trip.ttl - 1); expect(trip.me.split('.').slice(0, 3)).toEqual(trip.near.split('.').slice(0, 3)); expect(trip.server.split('.').slice(0, 3)).toEqual(trip.far.split('.').slice(0, 3)); }
  });
  it('서브넷의 처음과 끝이 비트 계산과 같다', () => {
    const kinds = new Set<boolean>(); for (const host of [firstHost, ...seeds.map(seed => randomHost(seeded(seed)))]) { sound(subnetSteps(host), 'subnet'); const address = `${host.head}.${host.last}`, { network, broadcast, mask } = subnet(address, host.prefix), bits = ~0 << 32 - host.prefix >>> 0; expect(toNumber(mask)).toBe(bits); expect(toNumber(network)).toBe((toNumber(address) & bits) >>> 0); expect(toNumber(broadcast)).toBe((toNumber(address) | ~bits) >>> 0); expect(host.last).toBeGreaterThan(Number(network.split('.')[3])); expect(host.last).toBeLessThan(Number(broadcast.split('.')[3])); expect(host.other).not.toBe(host.last); expect(host.other).toBeGreaterThanOrEqual(0); kinds.add(sameNet(address, `${host.head}.${host.other}`, host.prefix)); } expect(kinds.size).toBe(2);
  });
  it('확인 번호는 빠짐없이 받은 곳의 다음이다', () => {
    for (const start of [firstStart, ...seeds.map(seed => randomStart(seeded(seed)))]) for (const scene of ['open', 'lost', 'close'] as Scene[]) { const { steps, shown, messages } = talkSteps(start, scene); sound(steps, scene); expect(shown).toHaveLength(steps.length); expect(shown.at(-1)).toBe(messages.length); const got: [Set<number>, Set<number>] = [new Set(), new Set()], base = [messages.find(item => item.from === 1 && item.seq)?.seq, messages[0].seq];
      messages.forEach((message, i) => { const to = 1 - message.from as 0 | 1; if (message.ack !== undefined) { let next = base[message.from]!; while (got[message.from].has(next)) next++; expect(message.ack, `${scene} ${i}`).toBe(next); } if (message.seq !== undefined && !message.lost) { const length = message.size ?? (/SYN|FIN/.test(message.name) ? 1 : 0); for (let n = 0; n < length; n++) got[to].add(message.seq + n); } }); }
  });
  it('Tahoe는 늘 1로, Reno는 중복 ACK에서 절반으로 줄인다', () => {
    expect(runWindow(firstPlan, 'tahoe').map(round => round.cwnd)).toEqual([1, 2, 4, 8, 9, 10, 11, 1, 2, 4, 1, 2, 3]); expect(runWindow(firstPlan, 'reno').map(round => round.cwnd)).toEqual([1, 2, 4, 8, 9, 10, 11, 5, 6, 7, 1, 2, 3]);
    for (const plan of [firstPlan, ...seeds.map(seed => randomPlan(seeded(seed)))]) for (const kind of ['tahoe', 'reno'] as const) { sound(windowSteps(plan, kind), kind); const rounds = runWindow(plan, kind); expect(rounds).toHaveLength(13); expect(rounds.filter(round => round.trouble !== 'none').map(round => round.trouble)).toEqual(['triple', 'timeout']); rounds.slice(1).forEach((round, i) => { const { cwnd, trouble } = rounds[i]; if (trouble === 'none') expect(round.cwnd).toBeGreaterThan(cwnd); else expect(round.cwnd).toBe(kind === 'reno' && trouble === 'triple' ? Math.floor(cwnd / 2) : 1); }); }
  });
  it('두 라우팅 방식의 거리가 따로 계산한 것과 같다', () => {
    for (const links of [firstLinks, ...seeds.map(seed => randomLinks(seeded(seed)))]) { sound(stateSteps(links), 'state'); sound(vectorSteps(links), 'vector'); const far = every(links); expect(distancesFrom(links, 'A')).toEqual(far.A); for (const to of nodes.slice(1)) { const list = offers(links, to), best = list.reduce((a, b) => b.sum < a.sum ? b : a); expect(best.sum, to).toBe(far.A[to]); expect(firstHop(links, to), to).toBe(best.name); } }
    expect(seeds.filter(seed => randomLinks(seeded(seed)) === firstLinks)).toEqual([]);
  });
  it('이름을 찾고 문서를 받는 차례가 걸음과 맞는다', () => {
    const codes = new Set<string>(); for (const site of [firstSite, ...seeds.map(seed => randomSite(seeded(seed)))]) for (const trip of ['first', 'again'] as const) { const { steps, talks } = visit(site, trip); sound(steps, trip); expect(talks.map(talk => talk.at)).toEqual(talks.map(talk => talk.at).sort((a, b) => a - b)); expect(talks.at(-1)!.at).toBe(steps.length); const last = steps.at(-1)!; expect(last.options[last.right].label).toBe(talks.at(-1)!.say); codes.add(talks.at(-1)!.say); } expect([...codes].sort()).toEqual(['200', '301', '304', '404', '500']);
  });
  it('고를 것에서 겹치는 수와 음수를 뺀다', () => { expect(numbered(5, [5, -1, 7, 7, 2, 9], '번')).toEqual({ options: [{ label: '2번' }, { label: '5번' }, { label: '7번' }, { label: '9번' }], right: 1 }); expect(listed('나', ['가', ['나', '둘']])).toEqual({ options: [{ label: '가' }, { label: '나', note: '둘' }], right: 1 }); });
  it('주소 답은 점까지 본다', () => { expect(gradeCs(find('NW-0205', 'fill'), ['255.255.255.240', '172.16.5.192', '172.16.52.07']).marks).toEqual([true, true, false]); });
});
