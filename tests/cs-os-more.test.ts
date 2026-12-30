import { describe, expect, it } from 'vitest';
import { answerText, fullMarks } from '../src/learning/cs/check';
import { deadlineSteps, earliest, firstTasks, randomTasks, span } from '../src/learning/cs/os/engine/deadline';
import { act, can, families, familySteps, firstDeeds, kids, randomDeeds, startFamily } from '../src/learning/cs/os/engine/family';
import { feedback, feedbackSteps, firstCrowd, randomCrowd } from '../src/learning/cs/os/engine/feedback';
import { firstVisits, randomVisits, resident, residentSteps, wide } from '../src/learning/cs/os/engine/resident';
import { firstRoom, place, randomRoom, segmentSteps } from '../src/learning/cs/os/engine/segments';
import { ability, endOf, plans, startBusy, stepBusy, type Busy, type Plan } from '../src/learning/cs/os/engine/semaphore';
import { bitmaps, bitmapSteps, chainSteps, firstBitmap, firstChain, firstFit, firstRaid, follow, fourBits, parityAt, raidSteps, randomBitmap, randomChain, randomRaid, restore } from '../src/learning/cs/os/engine/storage';
import { firstTables, randomTables, tableSteps, walkTables } from '../src/learning/cs/os/engine/twolevel';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['OS-07', 'OS-08', 'OS-09', 'OS-10'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
/** 걸음마다 답이 하나 있고, 틀린 것을 고르면 까닭이 나온다. */
const sound = (steps: readonly WalkStep[], fewest = 4) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(18);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels[step.right], step.now + step.ask).toBeTruthy(); const all = [step.now, step.ask, step.told, ...step.options.map(option => option.label + (option.note ?? '')), ...labels.map((_, i) => step.why(i))].join('\n'); expect(all).not.toMatch(/undefined|NaN|null|\[object/); expect(step.told).toMatch(/다\.$/); for (let i = 0; i < labels.length; i++) if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); } };
const many = <T>(make: (random: () => number) => T, look: (value: T) => void) => { for (let seed = 1; seed <= 150; seed++) look(make(seeded(seed))); };

describe('fork와 wait', () => {
  it('끝난 자식은 부모가 거둘 때까지 좀비이고, 부모가 먼저 끝나면 고아가 된다', () => {
    const all = families(firstDeeds); expect(all.map(each => kids.map(kid => each.fates[kid]).join())).toEqual(['alive,alive,alive', 'zombie,alive,alive', 'gone,alive,alive', 'gone,alive,alive', 'gone,gone,alive', 'gone,gone,orphan', 'gone,gone,gone']);
    expect(all.map(each => each.parent)).toEqual(['run', 'run', 'run', 'blocked', 'run', 'ended', 'ended']); sound(familySteps(firstDeeds));
    // 좀비가 둘이면 먼저 끝난 것부터 거두고, 부모가 끝나면 남은 좀비도 사라진다.
    const two = act(act(startFamily(), 'B'), 'A'); expect(act(two, 'wait').fates).toMatchObject({ B: 'gone', A: 'zombie' }); expect(act(two, 'end').fates).toEqual({ A: 'gone', B: 'gone', C: 'orphan' }); expect(can(act(startFamily(), 'wait'), 'end')).toBe(false);
  });
  it('새로 만든 이야기는 늘 끝까지 가고 좀비와 고아가 모두 나온다', () => many(randomDeeds, deeds => { const all = families(deeds), fates = all.flatMap(each => Object.values(each.fates)); expect(fates).toContain('zombie'); expect(fates).toContain('orphan'); expect(Object.values(all.at(-1)!.fates)).toEqual(['gone', 'gone', 'gone']); deeds.forEach((deed, i) => expect(can(all[i], deed)).toBe(true)); sound(familySteps(deeds), 5); }));
});

describe('다단계 피드백 큐와 EDF', () => {
  it('할당 시간을 다 쓰면 한 줄 아래로 가고 위의 줄이 먼저다', () => {
    const brief = feedback(firstCrowd).map(({ who, level, from, to, next }) => [firstCrowd[who].name, level, from, to, next]);
    expect(brief).toEqual([['P1', 0, 0, 2, 1], ['P2', 0, 2, 4, undefined], ['P3', 0, 4, 6, 1], ['P1', 1, 6, 10, 2], ['P4', 0, 10, 11, undefined], ['P3', 1, 11, 14, undefined], ['P1', 2, 14, 17, undefined]]); sound(feedbackSteps(firstCrowd));
    many(randomCrowd, jobs => { const turns = feedback(jobs); expect(turns.reduce((sum, turn) => sum + turn.to - turn.from, 0)).toBe(jobs.reduce((sum, job) => sum + job.need, 0)); for (const turn of turns) expect(turn.queues.slice(0, turn.level).every(queue => !queue.length)).toBe(true); sound(feedbackSteps(jobs), 10); });
  });
  it('마감이 빠른 것을 고르면 이용률이 1 이하일 때 마감을 모두 지킨다', () => {
    const { stretches, missed } = earliest(firstTasks, span); expect(missed).toBe(false); expect(stretches.map(({ who, from, to }) => [who, from, to])).toEqual([[0, 0, 1], [1, 1, 3], [2, 3, 4], [0, 4, 5], [2, 5, 6], [2, 6, 8], [0, 8, 9], [1, 9, 11], [undefined, 11, 12]]); sound(deadlineSteps(firstTasks));
    many(randomTasks, tasks => { expect(tasks.reduce((sum, task) => sum + task.need / task.period, 0)).toBeLessThanOrEqual(1); expect(earliest(tasks, span).missed).toBe(false); sound(deadlineSteps(tasks)); }); expect(earliest([{ name: 'A', period: 4, need: 3 }, { name: 'B', period: 6, need: 3 }], 24).missed).toBe(true);
  });
});

describe('세마포어', () => {
  const plan = (id: string) => plans.find(each => each.id === id)!;
  /** 실행할 수 있는 모든 차례를 따라간다. */
  const explore = (one: Plan, look: (now: Busy) => void) => { const seen = new Set<string>(), ends = new Set<string>(), queue = [startBusy(one)]; while (queue.length) { const now = queue.pop()!, key = JSON.stringify(one.id === 'order' ? now : { ...now, log: [] }); if (seen.has(key)) continue; seen.add(key); look(now); const end = endOf(one, now); if (end) ends.add(end); one.actors.forEach((_, who) => { if (ability(one, now, who) === 'go') queue.push(stepBusy(one, now, who)); }); } return [...ends]; };
  it('순서 맞추기: 어떤 차례로 해도 A가 B보다 먼저다', () => { const logs = new Set<string>(); expect(explore(plan('order'), now => { if (endOf(plan('order'), now)) logs.add(now.log.join()); })).toEqual(['done']); expect([...logs]).toEqual(['T1: A 하기,T2: B 하기']); });
  it('생산자와 소비자: 넘치거나 모자라지 않고 멈추지도 않는다', () => expect(explore(plan('box'), now => { expect(now.items).toBeGreaterThanOrEqual(0); expect(now.items).toBeLessThanOrEqual(2); expect(now.sems.mutex).toBeLessThanOrEqual(1); })).toEqual(['done']));
  it('wait의 차례를 바꾸면 상자가 찼을 때만 멈춘다', () => { let stuck = 0; expect(explore(plan('swap'), now => { if (endOf(plan('swap'), now) === 'stuck') { stuck++; expect(now.sems).toMatchObject({ mutex: 0, empty: 0 }); expect(now.items).toBe(2); } }).sort()).toEqual(['done', 'stuck']); expect(stuck).toBeGreaterThan(0); });
  it('읽기와 쓰기: 읽기는 겹치고, 쓰는 동안에는 아무도 읽지 않는다', () => {
    const one = plan('readers'), at = (now: Busy, who: number) => now.round[who] ? '' : one.actors[who].lines[now.at[who]].do; let both = false;
    expect(explore(one, now => { const reading = [0, 1].filter(who => at(now, who) === 'read').length; if (reading === 2) both = true; if (at(now, 2) === 'write') expect(reading).toBe(0); expect(now.readers).toBeGreaterThanOrEqual(0); })).toEqual(['done']); expect(both).toBe(true);
  });
});

describe('메모리', () => {
  it('세그먼트: 한계와 같은 변위부터 막는다', () => { expect(place({ name: '', base: 100, limit: 30 }, 29)).toBe(129); expect(place({ name: '', base: 100, limit: 30 }, 30)).toBeUndefined(); expect(firstRoom.asks.map(([i, offset]) => place(firstRoom.table[i], offset))).toEqual([2120, undefined, 2845, 4120]); sound(segmentSteps(firstRoom));
    many(randomRoom, room => { expect(room.asks.filter(([i, offset]) => place(room.table[i], offset) === undefined)).toHaveLength(1); const sorted = [...room.table].sort((a, b) => a.base - b.base); sorted.slice(1).forEach((each, i) => expect(each.base).toBeGreaterThanOrEqual(sorted[i].base + sorted[i].limit)); sound(segmentSteps(room)); }); });
  it('2단계 테이블: 없는 테이블과 없는 페이지를 가른다', () => { expect(firstTables.asks.map(ask => { const { address, frame, looks } = walkTables(firstTables, ask); return [address, frame, looks]; })).toEqual([[536, 5, 3], [2047, 20, 3], [undefined, undefined, 1], [undefined, null, 2]]); sound(tableSteps(firstTables));
    many(randomTables, tables => { const found = tables.asks.map(ask => walkTables(tables, ask).frame); expect(found.filter(frame => frame === undefined)).toHaveLength(1); expect(found.filter(frame => frame === null)).toHaveLength(1); const frames = tables.outer.flatMap(table => table?.filter(frame => frame !== null) ?? []); expect(new Set(frames).size).toBe(frames.length); sound(tableSteps(tables)); }); });
  it('적재 집합: 부재 사이가 길 때만 쓰지 않은 페이지를 거둔다', () => {
    const all = resident(firstVisits, wide); expect(all.filter(visit => visit.tidy).map(visit => [visit.time, visit.out])).toEqual([[7, []], [11, [2, 3]]]); sound(residentSteps(firstVisits));
    many(randomVisits, refs => { for (const visit of resident(refs, wide)) { expect(visit.after.some(([page, used]) => page === visit.page && used === 1)).toBe(true); if (!visit.tidy) expect(visit.out).toEqual([]); else expect(visit.gap).toBeGreaterThanOrEqual(wide); } sound(residentSteps(refs)); });
  });
});

describe('파일과 입출력', () => {
  it('FAT를 끝까지 따라간다', () => { expect(firstChain.files.map(file => follow(firstChain.fat, file.start))).toEqual([[4, 9, 2, 7], [10, 3, 5]]); sound(chainSteps(firstChain)); many(randomChain, chain => { const blocks = chain.files.flatMap(file => follow(chain.fat, file.start)); expect(new Set(blocks).size).toBe(blocks.length); expect(chain.fat.filter(next => next !== null)).toHaveLength(blocks.length); sound(chainSteps(chain)); }); });
  it('비트맵: 빈 블록이 넉넉해도 이어진 자리가 없는 때가 있다', () => { expect(firstFit([1, 0, 0, 1, 0, 0, 0], 3)).toBe(4); expect(firstFit([0, 0], 3)).toBe(-1); const check = (map: typeof firstBitmap) => { const all = bitmaps(map), blocked = map.wishes.filter((wish, i) => wish.do === 'save' && firstFit(all[i], wish.size) < 0 && all[i].filter(bit => !bit).length >= wish.size); expect(blocked).toHaveLength(1); sound(bitmapSteps(map)); expect(bitmapSteps(map)).toHaveLength(4); }; check(firstBitmap); many(randomBitmap, check); });
  it('RAID 5: 어느 디스크가 사라져도 되살린다', () => { const check = ({ rows, dead }: typeof firstRaid) => { for (const [i, row] of rows.entries()) { expect(row.reduce((a, b) => a ^ b)).toBe(0); expect(row[parityAt(i)]).toBe(restore(row, parityAt(i))); for (let disk = 0; disk < 4; disk++) expect(restore(row, disk)).toBe(row[disk]); } sound(raidSteps({ rows, dead }), 3); }; check(firstRaid); many(randomRaid, check); });
});

describe('문제의 답은 계산기와 같다', () => {
  it('운영체제 개요와 프로세스 제어', () => {
    const lines = (code: string) => { let count = 1, out = 0; for (const line of code.split('\n')) if (line.includes('fork')) count *= 2; else if (line.includes('puts')) out += count; return out; }; expect(lines(find('OS-0705', 'number').code!)).toBe(number('OS-0705'));
    const turns = feedback([['A', 9], ['B', 3], ['C', 5]].map(([name, need]) => ({ name: String(name), come: 0, need: Number(need) }))), grid = find('OS-0707', 'fill').grid; let at = 0; const filled = grid.rows.map(row => row.map(cell => cell.startsWith('[[') ? blanks('OS-0707')[at++] : cell)); expect(filled).toEqual(turns.map(({ who, from, to, next }) => [`${from}~${to}`, 'ABC'[who], next === undefined ? '끝남' : `${next}번 줄`]));
    const tasks = find('OS-0708', 'number').table!.rows.map(([name, period, need]) => ({ name, period: Number(period), need: Number(need) })); expect(earliest(tasks, 100).ends[1][0]).toBe(number('OS-0708'));
  });
  it('동기화 문제', () => { expect(blanks('OS-0808')).toEqual([(1 + 4) * 3, (1 + 4) * 3, 1 * 3 + 4].map(String)); let lock = 0; expect([1, 2, 3, 4].filter(() => { const old = lock; lock = 1; return !old; })).toHaveLength(number('OS-0806')); });
  it('메모리 관리 심화', () => {
    expect(number('OS-0904')).toBe(place({ name: '', base: 5000, limit: 3000 }, 1240)); const table = [[2000, 700], [5200, 300], [900, 1000]].map(([base, limit]) => ({ name: '', base, limit })); expect(find('OS-0905', 'fill').grid.rows.map(([i, offset]) => String(place(table[Number(i)], Number(offset)) ?? '오류'))).toEqual(blanks('OS-0905')); for (const { base, limit } of table) expect(find('OS-0905', 'fill').ask).toContain(`기준 ${base}, 한계 ${limit}`);
    expect(2 ** 32 / (8 * 1024) * 4 / 1024 ** 2).toBe(number('OS-0906')); expect(Math.ceil(50 / (4096 / 4 * 4 / 1024))).toBe(number('OS-0908')); const holes = find('OS-0907', 'choice').options.map(option => parseInt(option)); expect(find('OS-0907', 'choice').right).toEqual([holes.indexOf(Math.min(...holes.filter(hole => hole >= 210)))]);
    const { grid } = find('OS-0909', 'fill'), visits = resident([1, ...grid.rows.map(row => Number(row[1]))], 3).slice(1); let at = 0; for (const [i, row] of grid.rows.entries()) { const cells = row.map(cell => cell.startsWith('[[') ? blanks('OS-0909')[at++] : cell); expect(cells).toEqual([String(visits[i].time), String(visits[i].page), visits[i].hit ? '적중' : '부재', visits[i].after.map(([page]) => page).sort().join(', ')]); }
  });
  it('파일과 입출력', () => {
    const order = find('OS-1004', 'order'), fat = Object.fromEntries(order.table!.rows); let now = '6'; const path = [now]; while (fat[now] !== '끝') path.push(now = fat[now]); expect(order.items).toEqual(path.map(block => `${block}번 블록`)); expect(2 ** 30 / 4096 / 8 / 1024).toBe(number('OS-1005')); expect(512 - 1).toBe(number('OS-1006')); expect(Math.ceil(1024 / (1024 / 4 - 1))).toBe(number('OS-1008'));
    find('OS-1007', 'fill').grid.rows.forEach((row, i) => { const bits = row.slice(1).filter(cell => !cell.startsWith('[[')).map(cell => parseInt(cell, 2)); expect(bits).toHaveLength(3); expect(fourBits(bits[0] ^ bits[1] ^ bits[2])).toBe(blanks('OS-1007')[i]); });
  });
  it('서술형은 주제마다 마지막 하나이고 만점은 4점이다', () => { for (const content of contents) { const essays = content.questions.filter(question => question.form === 'essay'); expect(essays).toEqual([content.questions.at(-1)]); expect(fullMarks(essays[0])).toBe(4); expect(answerText(essays[0]).split('\n')).toHaveLength(3); } });
});
