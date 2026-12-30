import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 1의 보수로 더한다. 넘친 1은 맨 끝에 다시 더한다. */
export const width = 4, full = 2 ** width - 1;
export const four = (value: number) => value.toString(2).padStart(width, '0');
export const wrap = (a: number, b: number) => a + b > full ? a + b - full : a + b;
export const checksum = (words: readonly number[]) => full - words.reduce(wrap);
/** broken은 가는 길에 뒤집힌 비트의 자리다. 없으면 -1이다. */
export interface Message { words: number[]; broken: number }
export const firstMessage: Message = { words: [0b1100, 0b0111, 0b0101], broken: 6 };
export function randomMessage(random: Random): Message { for (;;) { const words = [0, 1, 2].map(() => between(random, 3, 14)), sum = wrap(words[0], words[1]); if (new Set(words).size === 3 && words[0] + words[1] > full !== sum + words[2] > full && checksum(words) > 0) return { words, broken: random() < 0.6 ? between(random, 0, 11) : -1 }; } }
export const received = ({ words, broken }: Message) => words.map((word, i) => Math.floor(broken / width) === i && broken >= 0 ? word ^ 1 << width - 1 - broken % width : word);
const codes = (right: number, others: readonly number[]) => { const list = [...new Set([right, ...others.map(value => value & full)])].slice(0, 4).sort((a, b) => a - b); return listed(four(right), list.map(four)); };
export function sumSteps(message: Message): WalkStep[] {
  const { words, broken } = message, [a, b, c] = words, ab = wrap(a, b), all = wrap(ab, c), check = checksum(words), got = received(message).reduce(wrap), end = wrap(got, check), add = (x: number, y: number): Pick<WalkStep, 'told' | 'why'> => ({ told: x + y > full ? `더하면 ${(x + y).toString(2)}로 다섯 자리입니다. 넘친 1을 끝에 더해 ${four(wrap(x, y))}입니다.` : `넘치지 않아 그대로 ${four(x + y)}입니다.`, why: () => x + y > full ? `더하면 ${(x + y).toString(2)}입니다. 넘친 맨 앞의 1을 버리지 말고 끝에 더하세요.` : '넘치지 않습니다. 아래 자리부터 차례로 더하세요.' });
  return [{ now: '보내는 쪽', ask: `${four(a)}과 ${josa(four(b), '을', '를')} 1의 보수로 더하면?`, ...codes(ab, [a + b, full - ab, ab + 2, ab ^ 4]), ...add(a, b) }, { now: '보내는 쪽', ask: `거기에 ${josa(four(c), '을', '를')} 더하면?`, ...codes(all, [ab + c, full - all, all + 2, all ^ 4]), ...add(ab, c) },
    { now: '보내는 쪽', ask: '붙여 보낼 검사합은?', ...codes(check, [all, check ^ 1, check ^ 8, check + 1]), told: '합의 0과 1을 모두 뒤집은 것입니다. 자료 뒤에 붙여 보냅니다.', why: () => '합을 그대로 보내지 않습니다. 모두 더했을 때 1만 남도록 뒤집어서 보냅니다.' },
    { now: '받는 쪽', ask: '받은 자료 셋과 검사합을 모두 더하면?', ...codes(end, [full, 0, got, end ^ 1, end ^ 6, end ^ 5]), told: `자료의 합 ${four(got)}과 검사합 ${josa(four(check), '을', '를')} 더해 ${four(end)}입니다.`, why: () => `받은 자료의 합은 ${four(got)}입니다. 여기에 검사합을 더하세요.` },
    { now: '받는 쪽', ask: '받은 자료를 어떻게 하나요?', ...listed(end === full ? '받는다' : '버린다', [['받는다', '오류가 없음'], ['버린다', '오류가 있음']]), told: end === full ? '모두 1이므로 오류가 없다고 봅니다.' : `모두 1이 아니므로 오류가 있습니다. ${broken + 1}번째 비트가 뒤집혔습니다.`, why: () => '모두 더한 값이 1111이면 받고, 0이 하나라도 있으면 버립니다.' }];
}

/** CRC. 생성 다항식은 네 비트, 자료는 다섯 비트다. */
export interface Frame { data: string; key: string }
export const polynomials: Readonly<Record<string, string>> = { '1011': 'x³ + x + 1', '1101': 'x³ + x² + 1', '1001': 'x³ + 1' };
export const xor = (a: string, b: string) => [...a].map((bit, i) => bit === b[i] ? '0' : '1').join('');
/** 자리마다 나눌 네 비트, 뺀 것과 남은 것 */
export function divide(bits: string, key: string): { at: number; from: string; take: string; left: string }[] {
  let rest = bits; return Array.from({ length: bits.length - key.length + 1 }, (_, at) => { const from = rest.slice(at, at + key.length), take = from[0] === '1' ? key : '0'.repeat(key.length), left = xor(from, take); rest = rest.slice(0, at) + left + rest.slice(at + key.length); return { at, from, take, left }; });
}
export const remainder = (bits: string, key: string) => divide(bits, key).at(-1)!.left.slice(1);
export const crc = ({ data, key }: Frame) => remainder(data + '000', key);
export const firstFrame: Frame = { data: '11010', key: '1011' };
export function randomFrame(random: Random): Frame { for (;;) { const data = '1' + Array.from({ length: 4 }, () => between(random, 0, 1)).join(''), key = shuffled(Object.keys(polynomials), random)[0], parts = divide(data + '000', key); if (parts.filter(part => part.from[0] === '1').length > 2 && crc({ data, key }) !== '000') return { data, key }; } }
export function crcSteps(frame: Frame): WalkStep[] {
  const { data, key } = frame, none = '0000', rest = crc(frame), others = [rest, xor(rest, '001'), xor(rest, '100'), xor(rest, '111')];
  return [{ now: '준비', ask: `생성 다항식은 ${polynomials[key]}입니다. 자료 뒤에 0을 몇 개 붙이나요?`, ...numbered(3, [2, 4, 5], '개'), told: '최고 차수만큼인 세 개를 붙입니다. 나머지가 들어갈 자리입니다.', why: () => '생성 다항식의 최고 차수와 같습니다. 비트 수보다 하나 적습니다.' },
    ...divide(data + '000', key).map(({ at, from, take, left }): WalkStep => { const list = [...new Set([left, xor(from, take === none ? key : none), xor(left, '0010'), xor(left, '0101')])].sort(); return { now: `${at + 1}번째 자리 · 지금 ${from}`, ask: 'XOR 하고 나면 남는 것은?', ...listed(left, list), told: take === none ? `맨 앞이 0이라 0000을 뺍니다. 그대로 ${left}입니다.` : `맨 앞이 1이라 ${josa(key, '을', '를')} 뺍니다. ${josa(left, '이', '가')} 남습니다.`, why: () => take === none ? '맨 앞이 0이면 생성 다항식을 빼지 않고 다음 자리로 갑니다.' : `맨 앞이 1이면 ${josa(key, '과', '와')} XOR 합니다. 같으면 0, 다르면 1입니다.` }; }),
    { now: '보낼 프레임', ask: '자료 뒤에 붙일 검사 비트는?', ...listed(rest, others.sort()), told: `마지막에 남은 세 비트입니다. ${josa(data + rest, '을', '를')} 보냅니다.`, why: () => '마지막 나머지의 아래 세 비트를 읽으세요.' },
    { now: '받는 쪽', ask: `오류가 없다면 ${josa(data + rest, '을', '를')} 같은 수로 나눈 나머지는?`, ...listed('000', [...new Set(['000', rest, '111', '001'])]), told: '나머지를 채워 넣었으므로 나누어떨어집니다. 000이 아니면 버립니다.', why: () => '모자라던 만큼을 채워서 보냈습니다. 나누어떨어지게 됩니다.' }];
}

/** 버스에 이은 네 단말. A가 0에 보내기 시작한다. */
export interface Bus { gaps: [number, number, number]; long: number; busy: { who: number; at: number }; early: { who: number; at: number } }
export const names = 'ABCD';
export const place = ({ gaps }: Pick<Bus, 'gaps'>, who: number) => gaps.slice(0, who).reduce((sum, gap) => sum + gap, 0);
/** A의 신호가 지나고 있는지 */
export const hears = (bus: Bus, who: number, at: number) => at >= place(bus, who) && at < place(bus, who) + bus.long;
export const firstBus: Bus = { gaps: [1, 2, 3], long: 14, busy: { who: 1, at: 3 }, early: { who: 3, at: 4 } };
export function randomBus(random: Random): Bus { for (;;) { const gaps = [0, 1, 2].map(() => between(random, 1, 3)) as Bus['gaps'], [busy, early] = shuffled([1, 2, 3], random), bus: Bus = { gaps, long: 2 * place({ gaps }, 3) + 2, busy: { who: busy, at: between(random, 1, 8) }, early: { who: early, at: between(random, 1, 5) } }; if (bus.busy.at !== bus.early.at && hears(bus, busy, bus.busy.at) && bus.early.at < place(bus, early) && bus.busy.at < bus.early.at + place(bus, early)) return bus; } }
/** A가 부딪힌 것을 아는 때 */
export const knows = (bus: Bus) => bus.early.at + place(bus, bus.early.who);
export function busSteps(bus: Bus): WalkStep[] {
  const far = place(bus, 3), tries = [{ ...bus.busy, sees: true }, { ...bus.early, sees: false }].sort((a, b) => a.at - b.at);
  return [...tries.flatMap(({ who, at, sees }): WalkStep[] => { const name = names[who], near = place(bus, who); return [{ now: `단말 ${name}`, ask: `A의 신호가 ${name}에 처음 닿는 때는?`, ...numbered(near, [bus.gaps[who - 1], near + 1, near + 3, near + 2, bus.long]), told: `A에서 ${name}까지 전파 지연을 모두 더해 ${near}입니다.`, why: () => 'A에서 그 단말까지 사이에 있는 전파 지연을 모두 더하세요.' },
    { now: `시각 ${at} · ${name}에 보낼 것이 생김`, ask: `비지속 CSMA입니다. ${name}는 어떻게 하나요?`, ...listed(sees ? '물러난다' : '바로 보낸다', ['바로 보낸다', ['지켜본다', '비면 곧바로'], ['물러난다', '나중에 다시']]), told: sees ? '신호가 지나고 있습니다. 비지속은 지켜보지 않고, 임의의 시간 뒤에 다시 살핍니다.' : `아직 신호가 닿지 않아 비었다고 여기고 보냅니다. 부딪힙니다.`, why: pick => pick === 1 ? '비기를 지켜보다 곧바로 보내는 것은 1-지속입니다.' : sees ? `A의 신호가 ${near}에 이미 닿았습니다. 채널이 쓰이고 있습니다.` : `A의 신호는 ${near}에야 닿습니다. 지금은 아무 신호도 들리지 않습니다.` }]; }),
    { now: '부딪힌 뒤', ask: `A가 부딪힌 것을 알게 되는 때는?`, ...numbered(knows(bus), [bus.early.at, place(bus, bus.early.who), knows(bus) + place(bus, bus.early.who), bus.long]), told: `${names[bus.early.who]}의 신호가 ${bus.early.at}에 떠나 A까지 ${place(bus, bus.early.who)}만큼 가므로 ${knows(bus)}입니다.`, why: () => `${names[bus.early.who]}의 신호도 A까지 오는 데 시간이 걸립니다.` },
    { now: '충돌 검출의 조건', ask: '어디서 부딪혀도 보내는 동안 알려면, 프레임 하나를 보내는 시간이 적어도 얼마여야 하나요?', ...numbered(far * 2, [far, far + 1, far * 3, far * 4]), told: `가장 먼 단말까지 갔다 오는 시간인 ${far * 2}입니다. 그래서 이더넷에는 가장 짧은 프레임의 크기가 정해져 있습니다.`, why: () => '신호가 가장 먼 끝에 닿기 직전에 부딪히면, 그 소식이 돌아오는 시간도 듭니다.' }];
}

/** 무선 LAN. RTS와 CTS를 쓰고, 두 단말이 저마다 고른 백오프를 센다. */
export interface Air { backoffs: [number, number] }
export const waits = { DIFS: 2, SIFS: 1, RTS: 1, CTS: 1, 데이터: 3, ACK: 1 } as const;
export const firstAir: Air = { backoffs: [2, 4] };
export function randomAir(random: Random): Air { const [a, b] = shuffled([1, 2, 3, 4, 5], random); return { backoffs: [a, b] }; }
export const winner = ({ backoffs: [a, b] }: Air) => a < b ? 0 : 1;
export interface Sent { who: number; name: 'RTS' | 'CTS' | '데이터' | 'ACK'; from: number; to: number }
/** who는 0이 A, 1이 B, 2가 AP이다. */
export function airtime(air: Air): Sent[] {
  let now = waits.DIFS + Math.min(...air.backoffs); return (['RTS', 'CTS', '데이터', 'ACK'] as const).map((name, i) => { const from = now, to = from + waits[name]; now = to + waits.SIFS; return { who: i % 2 ? 2 : winner(air), name, from, to }; });
}
export function airSteps(air: Air): WalkStep[] {
  const win = 'AB'[winner(air)], lose = 'AB'[1 - winner(air)], [low, high] = [...air.backoffs].sort((a, b) => a - b), kinds = ['RTS', 'CTS', '데이터', 'ACK'], gaps: [string, string][] = [['SIFS', '짧은 간격'], ['DIFS', '긴 간격'], ['새 백오프', '아무 때나']];
  return [{ now: 'A와 B 모두 보낼 것이 있음', ask: '채널이 비었습니다. 가장 먼저 하는 일은?', ...listed('DIFS 기다리기', ['RTS 보내기', '데이터 보내기', 'DIFS 기다리기', 'ACK 기다리기']), told: 'DIFS 동안 비어 있는지 지켜봅니다.', why: () => '비었다고 바로 보내면 함께 기다리던 단말과 부딪힙니다.' },
    { now: `백오프 A ${air.backoffs[0]} · B ${air.backoffs[1]}`, ask: '먼저 보내는 단말은?', ...listed(win, ['A', 'B']), told: `${win}의 백오프가 먼저 0이 됩니다.`, why: () => '둘 다 하나씩 줄입니다. 먼저 0이 되는 쪽이 보냅니다.' },
    { now: `${win}의 차례`, ask: `${win}가 먼저 보내는 것은?`, ...listed('RTS', kinds), told: '보내도 되는지 묻는 짧은 프레임입니다.', why: () => '큰 자료를 보내기 전에 길을 빌려야 합니다. 부딪혀도 짧은 것이 덜 아깝습니다.' },
    { now: `RTS를 들은 ${lose}`, ask: `${lose}는 어떻게 하나요?`, ...listed('멈춘다', [['멈춘다', '적힌 동안'], ['계속 센다', '백오프'], '바로 보낸다']), told: `적힌 시간만큼 채널을 쓴다고 보고 백오프를 멈춥니다. ${high - low}만큼 남았습니다.`, why: () => 'RTS에는 앞으로 채널을 쓸 시간이 적혀 있습니다. 쓰이는 동안에는 세지 않습니다.' },
    { now: 'AP의 차례', ask: 'AP가 답으로 보내는 것은?', ...listed('CTS', kinds), told: 'SIFS만 기다렸다가 보내도 된다고 알립니다. 멀리 있어 RTS를 못 들은 단말도 이것은 듣습니다.', why: () => '묻는 것에 보내도 된다고 답하는 프레임입니다.' },
    { now: `CTS를 받은 ${win}`, ask: '자료를 보내기 전에 얼마나 기다리나요?', ...listed('SIFS', gaps), told: 'DIFS보다 짧아서 다른 단말이 끼어들 수 없습니다.', why: () => '이미 허락을 받았습니다. 다른 단말이 끼어들지 못하게 짧게 기다립니다.' },
    { now: '자료를 다 받은 AP', ask: 'AP가 보내는 것은?', ...listed('ACK', kinds), told: '무선에서는 보낸 쪽이 충돌을 알 수 없어, 잘 받았다는 답이 꼭 있어야 합니다.', why: () => '보낸 쪽은 잘 갔는지 스스로 알 수 없습니다. 알려 주어야 합니다.' },
    { now: `ACK 뒤의 ${lose}`, ask: `DIFS를 기다린 뒤 ${lose}의 백오프는?`, ...numbered(high - low, [high, low, 0, high - low + 1]), told: `멈춘 자리부터 이어서 ${high - low}만 세면 됩니다.`, why: () => '처음부터 다시 세지 않습니다. 멈춘 곳에서 이어 셉니다.' }];
}
