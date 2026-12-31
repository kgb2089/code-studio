import { describe, expect, it } from 'vitest';
import { labsOf } from '../src/learning/labs';
import { fibSearchLab as lab, firstMove, runSearch } from '../src/learning/labs/fibSearch';
import { checkCode, checkSteps, random, read, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const modes = ['fib', 'half'] as const;
const make = (seed: number) => { const next = random(seed), values: number[] = []; let last = next(40) - 60; for (let n = 1 + next(20); n > 0; n--) { last += 1 + next(9); values.push(last); } return { values, target: next(4) ? values[next(values.length)] : next(200) - 80 }; };
const write = ({ values, target }: { values: number[]; target: number }) => `${values.join(', ')} | ${target}`;

it('입력을 읽고 잘못된 입력을 알려 준다', () => {
  expect(lab.parse(' 3, 8 ,15 | 8 ')).toEqual({ values: [3, 8, 15], target: 8 });
  for (const [raw, message] of [['3, 8', '| 하나로'], ['3 | 4 | 5', '| 하나로'], ['3,,8 | 3', '빈 항목'], ['3, 2.5 | 3', '2.5'], ['8, 3 | 3', '앞의 것보다 큰'], ['3, 3 | 3', '앞의 것보다 큰'], ['3, 8 | x', '찾을 값'], [`${Array.from({ length: 21 }, (_, i) => i)} | 3`, '20개']]) expect(lab.parse(raw), raw).toContain(message);
  expect(labsOf('algo-binary-search')).toEqual([lab]);
});
it('처음 볼 자리와 두 걸음은 이어진 피보나치 수이고 칸의 수는 그다음 수보다 1 작다', () => {
  const fib = [1, 1]; while (fib.length < 12) fib.push(fib.at(-1)! + fib.at(-2)!);
  for (let n = 1; n <= 60; n++) { const { room, i, p, q } = firstMove(n), at = fib.lastIndexOf(i); expect(p + q).toBe(i); expect(fib[at + 1] - 1).toBe(room); expect(room).toBeGreaterThanOrEqual(n); if (at > 1) expect(fib[at] - 1).toBeLessThan(n); }
});
describe('두 방법', () => {
  it('임의의 배열 400개에서 있는 값의 자리를 찾고 없는 값은 없다고 한다', () => {
    for (let seed = 1; seed <= 400; seed++) { const input = make(seed); for (const mode of modes) {
      const { found, compares, probes, output } = runSearch(input, mode); expect(found, write(input)).toBe(input.values.indexOf(input.target) + 1); expect(new Set(probes).size).toBe(probes.length); expect(compares).toBe(probes.filter(at => at <= input.values.length).length); expect(output).toHaveLength(probes.length + 1);
    } }
  });
  it('피보나치 탐색은 피보나치 수만큼만 옮긴다', () => {
    for (let seed = 1; seed <= 200; seed++) { const { probes } = runSearch(make(seed), 'fib'); probes.slice(1).forEach((at, i) => expect([1, 2, 3, 5, 8]).toContain(Math.abs(at - probes[i]))); }
    const twelve = Array.from({ length: 12 }, (_, i) => (i + 1) * 10); expect(runSearch({ values: twelve, target: 100 }, 'fib').probes).toEqual([8, 11, 10]); expect(runSearch({ values: twelve, target: 45 }, 'fib').probes).toEqual([8, 5, 3, 4]);
    expect(runSearch(read(lab, lab.examples[2].value), 'fib').output).toEqual(['check 8 value 52', 'check 11 empty', 'check 10 empty', 'check 9 value 60', 'found 9 compares 2']);
  });
  it('예측의 답은 다음에 실제로 본 자리다', () => {
    for (let seed = 1; seed <= 120; seed++) for (const mode of modes) { const input = make(seed), steps = checkSteps(lab, write(input), mode), asked = steps.flatMap(step => step.ask ? [step.ask.options[step.ask.answer]] : []), { probes } = runSearch(input, mode); expect(asked).toEqual((mode === 'fib' ? probes.slice(1) : probes).map(at => `${at}번`)); }
  });
  it('견주는 표는 지금 본 횟수와 가장 많은 횟수를 적는다', () => expect(lab.compare!(read(lab, lab.examples[0].value)).rows.map(row => row.values)).toEqual([['3번', '5번', '더하기와 빼기'], ['4번', '4번', '더하고 2로 나누기']]));
  it.each([...lab.examples.map(each => each.value), '5 | 5', '5 | 1', '5, 9 | 7', ...[3, 8, 21, 34].map(seed => write(make(seed)))])('%s · 두 언어의 실제 출력이 같다', async raw => { for (const mode of modes) await checkCode(lab, raw, mode); }, 60000);
});
