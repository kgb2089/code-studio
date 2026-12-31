import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 라인 코딩. 높은 전압이 1, 낮은 전압이 0이다. NRZ-I는 낮은 전압에서 시작한다. */
export const levels = (bits: string) => [...bits].reduce<number[]>((all, bit) => [...all, bit === '1' ? 1 - (all.at(-1) ?? 0) : all.at(-1) ?? 0], []);
/** 맨체스터(IEEE 802.3). 1이면 가운데에서 올라가고 0이면 내려간다. */
export const halves = (bits: string) => [...bits].flatMap(bit => bit === '1' ? [0, 1] : [1, 0]);
/** 차분 맨체스터. 낮은 전압에서 시작한다. 0이면 비트의 시작에서도 바뀌고, 가운데에서는 늘 바뀐다. */
export const turns = (bits: string) => [...bits].reduce<number[]>((all, bit) => { const last = all.at(-1) ?? 0, start = bit === '0' ? 1 - last : last; return [...all, start, 1 - start]; }, []);
export const firstBits = '1001';
export function randomBits(random: Random): string { for (;;) { const bits = Array.from({ length: 4 }, () => between(random, 0, 1)).join(''), ones = [...bits].filter(bit => bit === '1').length; if (ones > 1 && ones < 4 && /00|11/.test(bits)) return bits; } }
export function lineSteps(bits: string): WalkStep[] {
  const all = levels(bits), both = turns(bits);
  return [...[...bits].map((bit, i): WalkStep => ({ now: `NRZ-I · ${i + 1}번째 비트 ${bit}`, ask: '이 비트의 전압은?', ...listed(all[i] ? '높음' : '낮음', ['높음', '낮음']), told: bit === '1' ? `1이므로 앞의 전압을 뒤집습니다. ${all[i] ? '높아집니다' : '낮아집니다'}.` : `0이므로 앞의 전압을 그대로 둡니다.`, why: () => `${josa(bit, '은', '는')} ${bit === '1' ? '뒤집으라는' : '그대로 두라는'} 뜻입니다. 앞의 전압은 ${(i ? all[i - 1] : 0) ? '높았습니다' : '낮았습니다'}.` })),
    ...[...bits].map((bit, i): WalkStep => ({ now: `맨체스터 · ${i + 1}번째 비트 ${bit}`, ask: '비트의 가운데에서 전압은?', ...listed(bit === '1' ? '올라간다' : '내려간다', ['올라간다', '내려간다']), told: `${josa(bit, '은', '는')} 가운데에서 ${bit === '1' ? '올라갑니다' : '내려갑니다'}.`, why: () => '여기서는 1이면 올라가고 0이면 내려갑니다. 앞 비트는 보지 않습니다.' })),
    ...[...bits].map((bit, i): WalkStep => { const last = i ? both[i * 2 - 1] : 0, up = both[i * 2] === 0; return { now: `차분 맨체스터 · ${i + 1}번째 비트 ${bit}`, ask: `앞 비트는 ${last ? '높은' : '낮은'} 전압으로 끝났습니다. 이 비트의 가운데에서 전압은?`, ...listed(up ? '올라간다' : '내려간다', ['올라간다', '내려간다']), told: bit === '0' ? `0이므로 시작에서 ${last ? '낮아졌다가' : '높아졌다가'} 가운데에서 ${up ? '올라갑니다' : '내려갑니다'}.` : `1이므로 시작에서는 그대로이고 가운데에서 ${up ? '올라갑니다' : '내려갑니다'}.`, why: () => `${josa(bit, '은', '는')} 비트의 시작에서 ${bit === '0' ? '바뀐다는' : '바뀌지 않는다는'} 뜻입니다. 시작한 뒤의 전압을 먼저 정하고 가운데에서 뒤집으세요.` }; })];
}

/** 소리를 디지털로. 표본은 0부터 7까지의 눈금 위에 놓인다. */
export interface Sound { high: number; samples: number[] }
export const depth = 3;
export const nearest = (value: number) => Math.round(value);
export const three = (value: number) => value.toString(2).padStart(depth, '0');
export const firstSound: Sound = { high: 4, samples: [2.2, 5.7, 6.8, 1.1] };
export function randomSound(random: Random): Sound { for (;;) { const samples = Array.from({ length: 4 }, () => between(random, 0, 6) + [0.1, 0.2, 0.3, 0.7, 0.8, 0.9][between(random, 0, 5)]).map(value => Math.round(value * 10) / 10); if (new Set(samples.map(nearest)).size === 4) return { high: between(random, 3, 8), samples }; } }
export function soundSteps({ high, samples }: Sound): WalkStep[] {
  const rate = high * 2; return [{ now: '표본화', ask: `가장 높은 소리가 ${high}kHz입니다. 1초에 적어도 몇 번 재야 하나요?`, ...numbered(rate * 1000, [high * 1000, high * 500, rate * 2000], '번'), told: `가장 높은 주파수의 두 배인 ${(rate * 1000).toLocaleString('en')}번입니다.`, why: pick => pick > 1 ? '그보다 적게 재도 원래 소리를 되살릴 수 있습니다. 두 배면 됩니다.' : '한 번 떨 때마다 올라간 곳과 내려간 곳을 모두 재야 합니다.' },
    { now: '양자화', ask: `표본 하나를 ${depth}비트로 적습니다. 눈금은 몇 단계인가요?`, ...numbered(2 ** depth, [depth, depth * 2, 2 ** (depth + 1)], '단계'), told: '2의 3제곱이라 0부터 7까지 여덟 단계입니다.', why: () => '세 비트로 나타낼 수 있는 가짓수입니다.' },
    ...samples.map((value, i): WalkStep => { const right = nearest(value), near = [right, Math.floor(value) === right ? right + 1 : right - 1, right > 3 ? right - 3 : right + 3, 7 - right, (right + 2) % 8].filter(each => each >= 0 && each < 8), list = [...new Set(near)].slice(0, 4).sort((a, b) => a - b); return { now: `부호화 · ${i + 1}번째 표본 ${value}`, ask: '가장 가까운 눈금을 적으면?', ...listed(three(right), list.map(three)), told: `${value}에 가장 가까운 눈금은 ${right}이고 2진수로 ${three(right)}입니다.`, why: () => `${josa(String(value), '은', '는')} ${josa(String(Math.floor(value)), '과', '와')} ${Math.floor(value) + 1} 사이에 있습니다. 가까운 쪽을 2진수로 적으세요.` }; }),
    { now: '전송률', ask: '이 소리를 바로 보내려면 1초에 몇 비트를 보내야 하나요?', ...numbered(rate * depth, [rate, high * depth, rate * 8], 'kbps'), told: `1초에 ${(rate * 1000).toLocaleString('en')}번, 한 번에 ${depth}비트이므로 ${rate * depth}kbps입니다.`, why: () => '1초에 재는 횟수에 표본 하나의 비트 수를 곱하세요.' }];
}

/** 저장 후 전달. 시간은 모두 ms이다. 비트 수는 1,000비트를 단위로 적는다. */
export interface Trip { size: number; rate: number; far: number; links: number }
/** 1ms에 200km를 간다. 빛이 광섬유를 지나는 빠르기와 비슷하다. */
export const speed = 200;
export const sending = ({ size, rate }: Trip) => size / rate, going = ({ far }: Trip) => far / speed;
export const arrives = (trip: Trip, packet: number) => trip.links * (sending(trip) + going(trip)) + packet * sending(trip);
export const firstTrip: Trip = { size: 8, rate: 4, far: 200, links: 3 };
export function randomTrip(random: Random): Trip { for (;;) { const time = between(random, 2, 3), rate = [2, 4, 5, 10][between(random, 0, 3)], trip = { size: time * rate, rate, far: between(random, 1, 2) * speed, links: between(random, 2, 3) }; if (arrives(trip, 1) <= 14) return trip; } }
export function delaySteps(trip: Trip): WalkStep[] {
  const { size, rate, far, links } = trip, send = sending(trip), go = going(trip), each = send + go; return [
    { now: '패킷을 밀어 넣기', ask: '패킷 하나의 전송 지연은?', ...numbered(send, [go, each, send * 2, send + 3], 'ms'), told: `${(size * 1000).toLocaleString('en')}비트를 1ms에 ${(rate * 1000).toLocaleString('en')}비트씩 넣으므로 ${send}ms입니다.`, why: () => `${rate}Mbps는 1ms에 ${(rate * 1000).toLocaleString('en')}비트입니다. 거리는 상관없습니다.` },
    { now: '선을 따라가기', ask: '링크 하나의 전파 지연은?', ...numbered(go, [send, each, go * 2, go + 3], 'ms'), told: `${far}km를 1ms에 ${speed}km씩 가므로 ${go}ms입니다.`, why: () => '거리를 빠르기로 나누세요. 패킷의 크기는 상관없습니다.' },
    { now: '첫 링크', ask: '첫 패킷의 마지막 비트가 R1에 닿는 때는?', ...numbered(each, [send, send + go * 2, each + send], 'ms'), told: `${send}ms에 마지막 비트를 넣고 그 비트가 ${go}ms를 갑니다.`, why: () => '마지막 비트를 넣은 때부터 다시 그 비트가 선을 지나는 시간이 듭니다.' },
    { now: `링크 ${links}개`, ask: '첫 패킷이 B에 다 닿는 때는?', ...numbered(links * each, [each, links * go + send, links * send + go, links * each + send], 'ms'), told: `라우터는 다 받은 뒤에 넘깁니다. 한 링크에 ${each}ms씩 ${links}번이라 ${links * each}ms입니다.`, why: () => '라우터마다 패킷을 끝까지 받고 나서 처음부터 다시 보냅니다. 링크마다 두 지연이 모두 듭니다.' },
    { now: '이어서 보내기', ask: '바로 뒤에 보낸 둘째 패킷이 B에 다 닿는 때는?', ...numbered(arrives(trip, 1), [links * each * 2, links * each, links * each + go, links * each + each], 'ms'), told: `첫 패킷의 바로 뒤를 따라가므로 전송 지연 ${send}ms만 늦습니다.`, why: () => '첫 패킷이 도착하기를 기다리지 않습니다. 앞 패킷을 다 넣자마자 넣기 시작합니다.' }];
}
