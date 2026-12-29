import { josa } from '../../josa';
import { between, type Random } from '../../random';
import { numbered, type WalkStep } from '../../walk';

export type Tcp = 'tahoe' | 'reno';
export type Trouble = 'none' | 'timeout' | 'triple';
export interface Round { cwnd: number; limit: number; trouble: Trouble }
export interface Plan { limit: number; troubles: readonly Trouble[] }
export const troubleNames: Record<Trouble, string> = { none: '잃은 것 없음', timeout: '타임아웃', triple: '중복 ACK 3개' };
/** 왕복 한 번 뒤의 값. 빠른 회복은 끝난 뒤의 값으로 센다. */
export function nextRound({ cwnd, limit, trouble }: Round, kind: Tcp): { cwnd: number; limit: number } {
  if (trouble === 'none') return { cwnd: cwnd < limit ? Math.min(cwnd * 2, limit) : cwnd + 1, limit };
  const half = Math.max(2, Math.floor(cwnd / 2));
  return { cwnd: trouble === 'triple' && kind === 'reno' ? half : 1, limit: half };
}
export function runWindow({ limit, troubles }: Plan, kind: Tcp): Round[] {
  const rounds: Round[] = [{ cwnd: 1, limit, trouble: troubles[0] }];
  for (const trouble of troubles.slice(1)) rounds.push({ ...nextRound(rounds.at(-1)!, kind), trouble });
  return rounds;
}
const plan = (limit: number, triple: number, timeout: number): Plan => ({ limit, troubles: Array.from({ length: 13 }, (_, i) => i === triple ? 'triple' : i === timeout ? 'timeout' : 'none') });
export const firstPlan: Plan = plan(8, 6, 9);
export const randomPlan = (random: Random): Plan => { const triple = between(random, 5, 7); return plan([8, 12, 16][between(random, 0, 2)], triple, triple + between(random, 2, 3)); };
export function windowSteps(input: Plan, kind: Tcp): WalkStep[] {
  const rounds = runWindow(input, kind);
  return rounds.slice(0, -1).map((round, i): WalkStep => {
    const { cwnd, limit, trouble } = round, next = rounds[i + 1], half = Math.floor(cwnd / 2);
    return { now: `왕복 ${i + 1} · ${troubleNames[trouble]}`, ask: `cwnd ${cwnd}, 문턱값 ${limit}입니다. 다음 cwnd는?`, ...numbered(next.cwnd, [cwnd * 2, cwnd + 1, 1, half, cwnd]),
      told: trouble === 'none' ? cwnd < limit ? cwnd * 2 > limit ? `두 배로 늘리지만 문턱값 ${limit}에서 멈춥니다.` : `문턱값보다 작아 두 배인 ${josa(String(next.cwnd), '이', '가')} 됩니다.` : `문턱값에 닿았으므로 1만 늘려 ${josa(String(next.cwnd), '이', '가')} 됩니다.` : `문턱값은 ${cwnd}의 절반인 ${next.limit}, cwnd는 ${josa(String(next.cwnd), '이', '가')} 됩니다.`,
      why: () => trouble === 'none' ? cwnd < limit ? '아직 문턱값보다 작으므로 느린 시작입니다. 두 배로 늘리되 문턱값을 넘지 않습니다.' : '문턱값에 닿았으므로 혼잡 회피입니다. 조금씩만 늘립니다.' : trouble === 'timeout' ? '타임아웃은 길이 아주 막혔다는 뜻입니다. 처음부터 다시 시작합니다.' : kind === 'reno' ? '뒤의 자료는 도착하고 있습니다. Reno는 절반만 줄입니다.' : 'Tahoe는 까닭을 가리지 않고 처음부터 다시 시작합니다.' };
  });
}
