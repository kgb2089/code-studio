import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 데이지 체인. 앞의 장치일수록 CPU에 가깝다. */
export type Wants = readonly boolean[];
export const taker = (wants: Wants) => wants.indexOf(true);
export const firstRounds: readonly Wants[] = [[false, true, true], [true, false, true], [false, false, true]];
export function randomRounds(random: Random): Wants[] { for (;;) { const rounds = [0, 1, 2].map(() => [0, 1, 2].map(() => random() < 0.5)); if (rounds.every(wants => wants.some(Boolean)) && new Set(rounds.map(taker)).size > 1 && rounds.some(wants => wants.filter(Boolean).length > 1) && rounds.reduce((sum, wants) => sum + taker(wants) + 1, 0) > 4) return rounds; } }
export function chainSteps(rounds: readonly Wants[]): WalkStep[] {
  return rounds.flatMap((wants, i) => wants.slice(0, taker(wants) + 1).map((want, k): WalkStep => ({ now: `${i + 1}번째 인터럽트 · 장치 ${k + 1}`, ask: `확인 신호가 장치 ${k + 1}에 왔습니다. 어떻게 하나요?`, ...listed(want ? '벡터를 싣는다' : '넘긴다', [['벡터를 싣는다', '막음'], ['넘긴다', '다음 장치로']]), told: want ? `장치 ${k + 1}도 요청했으므로 신호를 막고 벡터 주소를 버스에 싣습니다.${wants.slice(k + 1).some(Boolean) ? ' 뒤의 장치는 다음 차례를 기다립니다.' : ''}` : `요청하지 않았으므로 장치 ${k + 2}에 신호를 넘깁니다.`, why: () => want ? '이 장치도 요청했습니다. 신호를 먼저 받은 쪽이 우선입니다.' : '이 장치는 요청하지 않았습니다. 신호를 막으면 뒤의 장치가 받지 못합니다.' })));
}

/** 우선순위가 있는 인터럽트가 겹칠 때. 번호가 클수록 급하다. */
export interface Ring { name: string; level: number; at: number; need: number }
export interface Slice { who: number; from: number; to: number }
/** who가 -1이면 주 프로그램이다. */
export function nest(rings: readonly Ring[], until: number): Slice[] {
  const rest = rings.map(ring => ring.need), slices: Slice[] = []; let now = 0;
  while (now < until) { const ready = rings.map((_, i) => i).filter(i => rings[i].at <= now && rest[i]), who = ready.reduce((best, i) => best < 0 || rings[i].level > rings[best].level ? i : best, -1), next = Math.min(until, ...rings.filter(ring => ring.at > now).map(ring => ring.at)), to = who < 0 ? next : Math.min(next, now + rest[who]); if (who >= 0) rest[who] -= to - now; slices.push({ who, from: now, to }); now = to; }
  return slices;
}
export const span = 14;
export const firstRings: readonly Ring[] = [{ name: '프린터', level: 1, at: 2, need: 4 }, { name: '디스크', level: 2, at: 4, need: 3 }, { name: '타이머', level: 3, at: 5, need: 1 }];
export function randomRings(random: Random): Ring[] { for (;;) { const names = ['프린터', '디스크', '타이머'], ats = shuffled([1, 2, 3, 4, 5, 6, 7], random).slice(0, 3), rings = names.map((name, i) => ({ name, level: i + 1, at: ats[i], need: i === 2 ? between(random, 1, 2) : between(random, 2, 4) })), slices = nest(rings, span); if (slices.length >= 6 && slices.length <= 8 && slices.at(-1)!.who < 0 && slices.filter(slice => slice.who === 0).length + slices.filter(slice => slice.who === 1).length > 2) return rings; } }
export function nestSteps(rings: readonly Ring[]): WalkStep[] {
  return nest(rings, span).map(({ who, from, to }) => { const came = rings.filter(ring => ring.at === from), waiting = (i: number) => rings[i].at <= from, main = '주 프로그램', done = (i: number) => nest(rings, span).filter(slice => slice.who === i && slice.from < from).reduce((sum, slice) => sum + slice.to - slice.from, 0) >= rings[i].need; return { now: `${from}ms${came.length ? ` · ${came.map(ring => ring.name).join(', ')} 요청` : ''}`, ask: '이제 실행하는 것은?', right: who + 1, options: [{ label: main, note: '평소' }, ...rings.map((ring, i) => ({ label: ring.name, note: !waiting(i) ? '아직 안 옴' : done(i) ? '처리 끝남' : `우선순위 ${ring.level}` }))], told: who < 0 ? `처리할 인터럽트가 없어 ${josa(main, '을', '를')} 이어서 실행합니다.` : `남은 요청 가운데 가장 급한 ${josa(rings[who].name, '을', '를')} ${to}ms까지 처리합니다.`, why: pick => pick === 0 ? '아직 처리하지 않은 요청이 있습니다.' : !waiting(pick - 1) ? `${josa(rings[pick - 1].name, '은', '는')} 아직 요청하지 않았습니다.` : done(pick - 1) ? `${josa(rings[pick - 1].name, '은', '는')} 이미 처리를 마쳤습니다.` : '더 급한 요청이 기다리고 있습니다. 급한 것은 처리하던 것도 멈추게 합니다.' }; });
}

/** 같은 칩 네 개를 이어 큰 기억장치를 만든다. */
export interface Bank { size: number; asks: number[] }
export const chips = 4;
export const locate = ({ size }: Pick<Bank, 'size'>, address: number) => ({ chip: Math.floor(address / size), inner: address % size });
export const firstBank: Bank = { size: 256, asks: [300, 70, 1000] };
export function randomBank(random: Random): Bank { const size = [128, 256, 512][between(random, 0, 2)]; return { size, asks: shuffled([0, 1, 2, 3], random).slice(0, 3).map(chip => chip * size + between(random, 5, size - 5)) }; }
export function bankSteps(bank: Bank): WalkStep[] {
  const { size, asks } = bank, low = Math.log2(size); return [{ now: '선 나누기', ask: `${size}칸짜리 칩에 바로 잇는 주소선은?`, ...numbered(low, [low + 2, low - 1, low + 1], '개'), told: `2의 ${low}제곱이 ${size}이므로 아래 ${low}개를 모든 칩에 똑같이 잇습니다.`, why: () => `2를 몇 번 곱하면 ${josa(String(size), '이', '가')} 되는지 세어 보세요.` }, { now: '선 나누기', ask: '칩 네 개 가운데 하나를 고르는 데 쓰는 선은?', ...numbered(2, [1, 3, 4], '개'), told: '위의 두 개를 2×4 디코더에 넣어 칩 하나만 켭니다.', why: () => '두 비트로 나타낼 수 있는 가짓수를 생각해 보세요.' },
    ...asks.flatMap((address, i): WalkStep[] => { const { chip, inner } = locate(bank, address), now = `${i + 1}번째 주소 ${address}`; return [{ now, ask: '어느 칩에 있나요?', ...listed(`칩 ${chip}`, ['칩 0', '칩 1', '칩 2', '칩 3']), told: `위 두 비트가 ${chip.toString(2).padStart(2, '0')}이므로 칩 ${chip}입니다.`, why: () => `칩 하나가 ${size}칸씩 맡습니다. 칩 1은 ${size}번지부터입니다.` }, { now, ask: '그 칩 안에서는 몇 번째 칸인가요?', ...numbered(inner, [address, Math.abs(inner - 1), size - inner, inner + 1]), told: chip ? `${address} − ${chip * size} = ${inner}입니다. 아래 비트를 그대로 읽은 값입니다.` : `칩 0이라 주소와 같은 ${inner}입니다.`, why: () => `칩 ${josa(String(chip), '은', '는')} ${chip * size}번지부터 시작합니다.` }]; })];
}
