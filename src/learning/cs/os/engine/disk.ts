import { josa } from '../../josa';
import { between, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export type Sweep = 'fcfs' | 'sstf' | 'scan' | 'cscan' | 'look';
export interface Disk { last: number; head: number; requests: number[] }
/** 처음에는 번호가 커지는 쪽으로 움직인다. stop은 요청 없이 들르는 끝자리다. */
export interface Move { to: number; stop: boolean }
export function sweepDisk({ last, head, requests }: Disk, rule: Sweep): { moves: Move[]; order: number[]; total: number } {
  const up = requests.filter(each => each >= head).sort((a, b) => a - b), down = requests.filter(each => each < head).sort((a, b) => b - a), go = (list: number[]): Move[] => list.map(to => ({ to, stop: false })), end = (to: number): Move => ({ to, stop: true });
  let moves: Move[];
  if (rule === 'fcfs') moves = go([...requests]);
  else if (rule === 'sstf') {
    const left = [...requests]; let now = head; moves = [];
    // 거리가 같으면 번호가 작은 쪽을 고른다.
    while (left.length) { const next = left.reduce((best, each) => Math.abs(each - now) < Math.abs(best - now) || Math.abs(each - now) === Math.abs(best - now) && each < best ? each : best); left.splice(left.indexOf(next), 1); moves.push({ to: next, stop: false }); now = next; }
  } else if (!down.length) moves = go(up);
  else if (rule === 'look') moves = go([...up, ...down]);
  else if (rule === 'scan') moves = [...go(up), end(last), ...go(down)];
  else moves = [...go(up), end(last), end(0), ...go([...down].reverse())];
  let now = head, total = 0; for (const { to } of moves) { total += Math.abs(to - now); now = to; }
  return { moves, order: moves.filter(move => !move.stop).map(move => move.to), total };
}
export const firstDisk: Disk = { last: 199, head: 70, requests: [120, 30, 150, 65, 180, 10] };
export function randomDisk(random: Random): Disk {
  const requests: number[] = [], head = between(random, 60, 130), far = (value: number) => [head, ...requests].every(each => Math.abs(each - value) >= 8) && value > 4 && value < 195;
  requests.push(between(random, 8, head - 20), between(random, head + 20, 190));
  while (requests.length < 6) { const next = between(random, 5, 194); if (far(next)) requests.push(next); }
  return { last: 199, head, requests: requests.sort((a, b) => (a * 7919) % 199 - (b * 7919) % 199) };
}
const reason: Record<Sweep, string> = {
  fcfs: '요청이 들어온 차례대로 갑니다. 거리는 보지 않습니다.', sstf: '지금 자리에서 가장 가까운 요청을 고르세요.', scan: '가던 방향에 요청이 남아 있으면 그쪽부터 갑니다. 끝까지 간 뒤에 돌아옵니다.',
  cscan: '늘 번호가 커지는 쪽으로만 처리합니다. 끝까지 가면 0으로 돌아와 다시 시작합니다.', look: '가던 방향에 요청이 남아 있으면 그쪽부터 갑니다. 더 없으면 바로 돌아섭니다.',
};
export function diskSteps(disk: Disk, rule: Sweep): WalkStep[] {
  const { moves } = sweepDisk(disk, rule), done = new Set<number>(); let now = disk.head, stops: number[] = [];
  const steps: WalkStep[] = [];
  for (const { to, stop } of moves) {
    if (stop) { stops.push(to); continue; }
    const from = now, by = [...stops, to], left = disk.requests.filter(each => !done.has(each)), distance = by.reduce((sum, each, i) => sum + Math.abs(each - (i ? by[i - 1] : from)), 0);
    steps.push({ now: `머리 위치 · ${from}`, ask: '다음에 처리할 요청은?', options: left.map(each => ({ label: String(each), note: `거리 ${Math.abs(each - from)}` })), right: left.indexOf(to),
      told: `${stops.length ? `${josa(stops.map(String).join(', '), '을', '를')} 거쳐 ` : ''}${josa(to + '번', '으로', '로')} 갑니다. ${distance}칸 움직였습니다.`, why: () => reason[rule] });
    done.add(to); now = to; stops = [];
  }
  return steps;
}
