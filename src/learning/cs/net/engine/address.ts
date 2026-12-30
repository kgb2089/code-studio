import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** IPv4 단편화. 머리말은 늘 20바이트로 본다. */
export const head = 20;
export interface Gram { total: number; mtu: number }
export interface Piece { total: number; offset: number; more: boolean }
export const room = (mtu: number) => Math.floor((mtu - head) / 8) * 8;
export function pieces({ total, mtu }: Gram): Piece[] {
  if (total <= mtu) return [{ total, offset: 0, more: false }];
  const load = total - head, per = room(mtu), count = Math.ceil(load / per);
  return Array.from({ length: count }, (_, i) => { const size = Math.min(per, load - i * per); return { total: size + head, offset: i * per / 8, more: i < count - 1 }; });
}
export const firstGram: Gram = { total: 1400, mtu: 500 };
export function randomGram(random: Random): Gram { const mtu = [260, 420, 500, 576, 820][between(random, 0, 4)], per = room(mtu); return { mtu, total: head + per * 2 + Math.round(between(random, 2, 8) / 10 * per / 10) * 10 }; }
export function gramSteps(gram: Gram): WalkStep[] {
  const { total, mtu } = gram, load = total - head, per = room(mtu), all = pieces(gram), last = all.at(-1)!, flag = (right: string, now: string, told: string): WalkStep => ({ now, ask: 'MF에 적는 값은?', ...listed(right, [['0', '더 없음'], ['1', '더 있음']]), told, why: () => 'MF는 뒤에 조각이 더 있으면 1입니다.' });
  return [{ now: '나누기 전', ask: '패킷에 든 자료는 몇 바이트인가요?', ...numbered(load, [total, load - head, total + head]), told: `머리말 ${josa(String(head), '을', '를')} 빼고 ${load}바이트입니다.`, why: () => '전체 길이에는 머리말도 들어 있습니다.' },
    { now: `MTU ${mtu}`, ask: '한 조각에 담을 수 있는 자료는?', ...numbered(per, [mtu, per - 8, mtu + head, mtu - 8]), told: `머리말을 빼면 ${mtu - head}이고${(mtu - head) % 8 ? `, 8의 배수여야 하므로 ${per}입니다.` : ' 8로 나누어떨어집니다.'}`, why: () => '조각마다 머리말 20바이트가 붙습니다. 오프셋을 8바이트 단위로 적으므로 자료는 8의 배수여야 합니다.' },
    { now: '나누기', ask: '모두 몇 조각이 되나요?', ...numbered(all.length, [all.length - 1, all.length + 1, all.length + 2], '개'), told: `${load} = ${per} × ${all.length - 1} + ${last.total - head}이므로 ${all.length}개입니다.`, why: () => '자료를 한 조각의 크기로 나누고, 남는 것도 한 조각으로 세세요.' },
    flag('1', '첫째 조각', '뒤에 조각이 더 있으므로 1입니다.'),
    { now: '둘째 조각', ask: '오프셋에 적는 값은?', ...numbered(per / 8, [per, mtu, Math.floor(mtu / 8) + 1]), told: `앞의 자료 ${josa(String(per), '을', '를')} 8로 나누어 ${per / 8}입니다.`, why: () => '앞 조각까지 담은 자료의 바이트 수를 8로 나누어 적습니다.' },
    { now: '셋째 조각', ask: '오프셋에 적는 값은?', ...numbered(per / 4, [per / 8, per * 2, per / 4 + 1]), told: `앞의 자료 ${josa(String(per * 2), '을', '를')} 8로 나누어 ${per / 4}입니다.`, why: () => '앞의 두 조각이 담은 자료를 모두 세세요.' },
    { now: '셋째 조각', ask: '전체 길이에 적는 값은?', ...numbered(last.total, [last.total - head, mtu, last.total + head]), told: `남은 자료 ${last.total - head}에 머리말 ${josa(String(head), '을', '를')} 더합니다.`, why: () => '남은 자료만큼만 담습니다. 이 조각에도 머리말이 붙습니다.' }, flag('0', '셋째 조각', '마지막 조각이므로 0입니다.')];
}

/** 포트까지 바꾸는 NAT. 주소는 문서에 쓰라고 정해 둔 것이다. */
export interface Home { hosts: [number, number]; port: number; outs: [number, number]; asked: 0 | 1 }
export const outside = '203.0.113.5', inside = '192.168.0.1', server = '198.51.100.7:80', local = (last: number) => `192.168.0.${last}`;
export const firstHome: Home = { hosts: [11, 12], port: 5000, outs: [40001, 40002], asked: 1 };
export function randomHome(random: Random): Home { const [a, b] = shuffled([11, 12, 13, 14, 15, 21, 22, 23], random), out = 40000 + between(random, 1, 90) * 10; return { hosts: [a, b], port: between(random, 50, 59) * 100, outs: [out + 1, out + 2], asked: between(random, 0, 1) as 0 | 1 }; }
export function homeSteps({ hosts, port, outs, asked }: Home): WalkStep[] {
  const mine = hosts.map(host => `${local(host)}:${port}`), open = outs.map(out => `${outside}:${out}`), back = mine[asked];
  return [{ now: `${josa(local(hosts[0]), '이', '가')} 서버로 보냄`, ask: '라우터를 지난 뒤 출발지는?', ...listed(open[0], [mine[0], `${inside}:${port}`, open[0]]), told: '사설 주소를 공인 주소로 바꾸고, 표에 짝을 적어 둡니다.', why: pick => pick === 0 ? '사설 주소로는 인터넷에서 답을 받을 수 없습니다.' : '라우터의 안쪽 주소도 사설 주소입니다. 바깥쪽 주소를 씁니다.' },
    { now: '같은 패킷', ask: '목적지는 어떻게 되나요?', ...listed(server, [server, open[0], mine[0]]), told: '서버의 주소는 그대로 둡니다. 나갈 때는 출발지만 바꿉니다.', why: () => '바꾸면 서버에 갈 수 없습니다.' },
    { now: `${local(hosts[1])}도 같은 포트 ${port}번으로 보냄`, ask: '이번에는 출발지가 무엇이 되나요?', ...listed(open[1], [mine[1], open[0], open[1]]), told: '공인 주소는 하나뿐이라 포트 번호를 다르게 해서 가립니다.', why: pick => pick === 0 ? '사설 주소를 그대로 내보내지 않습니다.' : '앞의 컴퓨터와 같은 값을 쓰면 답이 왔을 때 누구의 것인지 알 수 없습니다.' },
    { now: `${josa(open[asked], '으로', '로')} 답이 옴`, ask: '라우터는 목적지를 무엇으로 바꾸나요?', ...listed(back, [mine[0], mine[1], server]), told: `표에서 ${outs[asked]}번을 찾아 ${local(hosts[asked])}에 넘깁니다.`, why: () => '표에서 포트 번호가 같은 줄을 찾으세요.' },
    { now: `밖에서 ${josa(`${outside}:${outs[1] + 1}`, '으로', '로')} 처음 온 패킷`, ask: '라우터는 어떻게 하나요?', ...listed('버린다', [[mine[0].split(':')[0], '첫 컴퓨터로'], ['모두에게', '안쪽 전체로'], ['버린다', '넘기지 않음']]), told: '표에 없는 번호라 누구에게 줄지 알 수 없습니다. 밖에서 먼저 말을 걸 수 없는 까닭입니다.', why: () => '표에 그 번호가 있나요? 짝이 없으면 넘길 곳도 없습니다.' }];
}

/** 레이블 교환. 들어온 포트와 레이블만 보고 넘긴다. */
export interface Row { port: number; label: number; out: number; next: number }
export interface Wire { from: string; out: number; to: string; in: number; far: number }
export interface Circuit { wires: Wire[]; tables: Record<string, Row[]>; start: number }
export const lookup = (rows: readonly Row[], port: number, label: number) => rows.find(row => row.port === port && row.label === label);
/** A에서 B까지 지나는 라우터와 쓴 줄 */
export function follow({ wires, tables, start }: Circuit): { router: string; port: number; label: number; row: Row; wire?: Wire }[] {
  const steps: ReturnType<typeof follow> = []; let router = 'R1', port = 1, label = start;
  while (tables[router] && steps.length < 5) { const row = lookup(tables[router], port, label)!, wire = wires.find(each => each.from === router && each.out === row.out); steps.push({ router, port, label, row, wire }); if (!wire) break; router = wire.to; port = wire.in; label = row.next; }
  return steps;
}
const roads = (far: readonly number[]): Wire[] => [{ from: 'R1', out: 2, to: 'R2', in: 1, far: far[0] }, { from: 'R1', out: 3, to: 'R3', in: 1, far: far[1] }, { from: 'R2', out: 2, to: 'R4', in: 1, far: far[2] }, { from: 'R3', out: 2, to: 'R4', in: 2, far: far[3] }];
export function circuit(labels: readonly number[], far: readonly number[], top: boolean): Circuit {
  const [a, b, c, d, e] = labels; return { start: a, wires: roads(far), tables: {
    R1: [{ port: 1, label: a, out: top ? 2 : 3, next: b }, { port: 1, label: b, out: top ? 3 : 2, next: d }],
    R2: [{ port: 1, label: top ? b : d, out: 2, next: top ? c : e }], R3: [{ port: 1, label: top ? d : b, out: 2, next: top ? e : c }],
    R4: [{ port: 1, label: top ? c : e, out: 3, next: top ? d : a }, { port: 2, label: top ? e : c, out: 3, next: top ? a : d }] } };
}
export const firstCircuit = circuit([10, 20, 30, 40, 50], [200, 400, 600, 400], true);
export function randomCircuit(random: Random): Circuit { const labels = shuffled([10, 20, 30, 40, 50, 60], random), far = [0, 1, 2, 3].map(() => between(random, 1, 4) * 200); return circuit(labels, far, random() < 0.5); }
export const totalFar = (net: Circuit) => follow(net).reduce((sum, { wire }) => sum + (wire?.far ?? 0), 0);
export function circuitSteps(net: Circuit): WalkStep[] {
  const path = follow(net), text = (out: number, label: number) => `포트 ${out}, 레이블 ${label}`, far = totalFar(net);
  return [...path.flatMap(({ router, port, label, row, wire }): WalkStep[] => { const wrong = [text(row.out, label), text(row.out === 3 ? 2 : 3, row.next), ...net.tables[router].filter(each => each !== row).map(each => text(each.out, each.next))], all = [...new Set([text(row.out, row.next), ...wrong])].sort(); return [{ now: `${router} · 포트 ${port}, 레이블 ${josa(String(label), '으로', '로')} 들어옴`, ask: '어디로, 어떤 레이블로 나가나요?', ...listed(text(row.out, row.next), all), told: `표에서 짝이 맞는 줄을 찾아 레이블을 ${josa(String(row.next), '으로', '로')} 바꿉니다.`, why: () => '들어온 포트와 레이블이 모두 같은 줄을 찾고, 그 줄의 나가는 쪽을 읽으세요.' },
    ...(router === 'R1' && wire ? [{ now: `R1의 포트 ${wire.out}`, ask: '다음에 지나는 라우터는?', ...listed(wire.to, ['R2', 'R3', 'R4']), told: `그림에서 포트 ${wire.out}에 이어진 것은 ${wire.to}입니다. 포트 ${josa(String(wire.in), '으로', '로')} 들어갑니다.`, why: () => 'R1에서 나간 포트의 번호를 그림에서 따라가 보세요.' } satisfies WalkStep] : [])]; }),
    { now: '전파 지연', ask: '1초에 20만 km를 갑니다. 라우터 사이에서 걸린 시간은?', ...numbered(far / 200, [far / 100, far / 200 + 1, far / 200 + 2, far / 200 - 1], 'ms'), told: `지나온 링크의 거리 ${path.flatMap(({ wire }) => wire ? [wire.far] : []).join(' + ')} = ${far.toLocaleString('en')}km를 1ms에 200km씩 갑니다.`, why: () => '지나온 링크의 거리만 더하세요. 1ms에 200km를 갑니다.' }];
}
