import { describe, expect, it } from 'vitest';
import { seeded } from '../src/learning/cs/random';
import type { WalkStep } from '../src/learning/cs/walk';
import { addressSteps, firstMemory, randomMemory, translate } from '../src/learning/cs/os/engine/address';
import { safeOrders } from '../src/learning/cs/os/engine/bank';
import { diskSteps, firstDisk, randomDisk, sweepDisk, type Sweep } from '../src/learning/cs/os/engine/disk';
import { firstRefs, pageSteps, randomRefs, replacePages, type Swap } from '../src/learning/cs/os/engine/pages';
import { firstJobs, randomJobs, schedule, scheduleSteps, type Job, type Rule } from '../src/learning/cs/os/engine/schedule';
import { canHappen, firstStory, moments, randomStory, stateOf, stateSteps } from '../src/learning/cs/os/engine/states';
import { ability, ending, setups, startThreads, stepThread, type Threads } from '../src/learning/cs/os/engine/threads';

const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
/** 물음마다 답이 하나 있고, 고를 것이 겹치지 않고, 틀렸을 때의 말이 비지 않는다. */
const sound = (steps: readonly WalkStep[], name: string) => {
  expect(steps.length, name).toBeGreaterThan(2);
  for (const step of steps) {
    expect(step.options[step.right], name).toBeDefined(); expect(step.options.length, name).toBeGreaterThan(0); expect(new Set(step.options.map(option => option.label)).size, name + step.ask).toBe(step.options.length);
    for (const text of [step.now, step.ask, step.told, ...step.options.map((option, i) => (option.note ?? '-') + step.why(i))]) { expect(text, name).toBeTruthy(); expect(text, name).not.toMatch(/undefined|NaN|Infinity|null/); }
  }
};

describe('CPU 스케줄링', () => {
  const run = (rule: Rule, jobs: readonly Job[] = firstJobs) => schedule(jobs, rule);
  it('시안과 같은 프로세스 넷의 평균이 맞다', () => {
    expect(run('fcfs').averages).toEqual({ wait: 4, turn: 6.75, reply: 4 }); expect(run('sjf').waits).toEqual([0, 7, 3, 3]); expect(run('rr').waits).toEqual([6, 6, 2, 4]); expect(run('rr').averages.reply).toBe(1.75); expect(run('fcfs').total).toBe(11);
    expect(run('srtf').slices.map(({ who, from, to }) => [who, from, to])).toEqual([[0, 0, 1], [1, 1, 2], [2, 2, 3], [1, 3, 5], [3, 5, 7], [0, 7, 11]]);
  });
  it('어떤 값에서도 겹치거나 빠지는 시간이 없고, SRTF보다 평균 대기가 짧은 규칙이 없다', () => {
    for (const seed of seeds) {
      const jobs = randomJobs(seeded(seed)); expect(jobs[0].come).toBe(0); expect(new Set(jobs.map(job => job.need)).size, String(seed)).toBe(4);
      for (const rule of ['fcfs', 'sjf', 'srtf', 'rr'] as const) {
        const plan = schedule(jobs, rule); sound(scheduleSteps(jobs, rule), `${rule} ${seed}`); let now = 0;
        for (const slice of plan.slices) { expect(slice.from).toBe(now); expect(slice.from).toBeGreaterThanOrEqual(jobs[slice.who].come); now = slice.to; }
        expect(now).toBe(jobs.reduce((sum, job) => sum + job.need, 0)); jobs.forEach((job, i) => { expect(plan.slices.filter(slice => slice.who === i).reduce((sum, slice) => sum + slice.to - slice.from, 0)).toBe(job.need); expect(plan.waits[i]).toBeGreaterThanOrEqual(plan.replies[i]); });
        expect(plan.averages.wait).toBeGreaterThanOrEqual(schedule(jobs, 'srtf').averages.wait - 1e-9);
      }
    }
  });
  it('쉬는 때가 있어도 계산한다', () => { const plan = run('rr', [{ name: 'A', come: 2, need: 1 }, { name: 'B', come: 9, need: 3 }]); expect(plan.slices.map(({ from, to }) => [from, to])).toEqual([[2, 3], [9, 11], [11, 12]]); expect(plan.waits).toEqual([0, 0]); });
});

describe('프로세스의 상태', () => {
  it('일어날 수 있는 사건만 나오고 CPU는 늘 하나만 쓴다', () => {
    for (const story of [firstStory, ...seeds.map(seed => randomStory(seeded(seed)))]) {
      const all = moments(story); sound(stateSteps(story), 'states');
      story.events.forEach((event, i) => { expect(canHappen(all[i], event)).toBe(true); const before = stateOf(all[i], event.who), after = stateOf(all[i + 1], event.who); if (event.cause === 'io') expect([before, after]).toEqual(['실행', '대기']); if (event.cause === 'ready') { expect(before).toBe('대기'); expect(after).toBe(all[i].running === undefined ? '실행' : '준비'); } });
      for (const now of all) { expect([...now.ready, ...now.waiting, ...now.ended, ...(now.running === undefined ? [] : [now.running])].sort()).toEqual([0, 1, 2]); if (now.running === undefined) expect(now.ready).toEqual([]); }
    }
  });
});

describe('스레드의 차례', () => {
  /** 두 스레드를 섞는 모든 방법을 따라가 끝난 모습을 모은다. */
  const endings = (id: string) => { const setup = setups.find(item => item.id === id)!, found = new Set<string>(), seen = new Set<string>(); const visit = (state: Threads) => { const key = JSON.stringify([state.at, state.own, state.count, state.holders]); if (seen.has(key)) return; seen.add(key); const end = ending(setup, state); if (end) { found.add(end); return; } for (const who of [0, 1] as const) if (ability(setup, state, who) === 'go') visit(stepThread(setup, state, who)); }; visit(startThreads()); return [...found].sort(); };
  it('설명한 일이 실제로 일어나고, 막는다고 한 일은 일어나지 않는다', () => { expect(endings('none')).toEqual(['lost', 'right']); expect(endings('lock')).toEqual(['right']); expect(endings('cross')).toEqual(['right', 'stuck']); expect(endings('same')).toEqual(['right']); });
  it('기다리는 스레드는 나아가지 않는다', () => { const lock = setups[1], one = stepThread(lock, startThreads(), 0); expect(ability(lock, one, 1)).toBe('blocked'); expect(stepThread(lock, one, 1)).toBe(one); expect(startThreads().count).toBe(0); });
});

describe('주소 바꾸기', () => {
  it('프레임이 겹치지 않고, 되짚어 계산하면 원래 주소가 나온다', () => {
    for (const memory of [firstMemory, ...seeds.map(seed => randomMemory(seeded(seed)))]) {
      sound(addressSteps(memory), 'address'); const used = memory.table.filter(frame => frame !== null); expect(new Set(used).size).toBe(used.length); expect(memory.table.filter(frame => frame === null)).toHaveLength(1);
      for (const logical of memory.asks) { const { page, offset, frame, address } = translate(memory, logical); expect(page * memory.size + offset).toBe(logical); expect(offset).toBeLessThan(memory.size); if (address === undefined) expect(frame).toBeNull(); else { expect(memory.table.indexOf(Math.floor(address / memory.size))).toBe(page); expect(address % memory.size).toBe(offset); } }
    }
    expect(addressSteps(firstMemory)[2]).toMatchObject({ right: expect.any(Number), told: '0번 프레임의 시작 0에 42를 더해 42입니다.' });
  });
});

describe('페이지 교체', () => {
  it('널리 알려진 예에서 벨라디의 모순이 나온다', () => { const refs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]; expect(replacePages(refs, 3, 'fifo').faults).toBe(9); expect(replacePages(refs, 4, 'fifo').faults).toBe(10); });
  it('OPT보다 부재가 적은 규칙이 없고, LRU는 칸을 늘려도 나빠지지 않는다', () => {
    for (const refs of [firstRefs, ...seeds.map(seed => randomRefs(seeded(seed)))]) {
      const best = replacePages(refs, 3, 'opt').faults;
      for (const rule of ['fifo', 'lru', 'opt'] as Swap[]) { const { turns, faults } = replacePages(refs, 3, rule); sound(pageSteps(refs, 3, rule), rule); expect(faults).toBeGreaterThanOrEqual(best); for (const turn of turns) { expect(turn.after[turn.slot]).toBe(turn.page); expect(turn.hit).toBe(turn.before.includes(turn.page)); if (turn.out !== undefined) { expect(turn.before).not.toContain(undefined); expect(turn.after).not.toContain(turn.out); } } }
      expect(replacePages(refs, 4, 'lru').faults).toBeLessThanOrEqual(replacePages(refs, 3, 'lru').faults);
    }
  });
});

describe('디스크', () => {
  it('모든 요청을 한 번씩 처리하고, 끝자리는 SCAN과 C-SCAN에서만 들른다', () => {
    for (const disk of [firstDisk, ...seeds.map(seed => randomDisk(seeded(seed)))]) for (const rule of ['fcfs', 'sstf', 'scan', 'cscan', 'look'] as Sweep[]) {
      const { order, moves, total } = sweepDisk(disk, rule); sound(diskSteps(disk, rule), rule); expect([...order].sort((a, b) => a - b)).toEqual([...disk.requests].sort((a, b) => a - b)); expect(moves.filter(move => move.stop).map(move => move.to)).toEqual(rule === 'scan' ? [199] : rule === 'cscan' ? [199, 0] : []);
      if (rule === 'look') { expect(total).toBeLessThanOrEqual(sweepDisk(disk, 'scan').total); expect(total).toBe(2 * Math.max(...disk.requests) - disk.head - Math.min(...disk.requests)); }
    }
  });
  it('반대쪽에 요청이 없으면 끝까지 가지 않는다', () => expect(sweepDisk({ last: 199, head: 10, requests: [50, 30] }, 'scan')).toMatchObject({ order: [30, 50], total: 40 }));
});
it('안전한 차례가 없으면 빈 목록이다', () => { expect(safeOrders([1], [[1], [1]], [[3], [4]])).toEqual([]); expect(safeOrders([3, 3], [[0, 1], [2, 0]], [[1, 1], [1, 1]])).toHaveLength(2); });
