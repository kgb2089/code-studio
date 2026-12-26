import { describe, expect, it } from 'vitest';
import { hiddenTests } from '../src/learning/hiddenCases';
import { problemBank } from '../src/learning/problemBank';
import { guideOf, trapsFor } from '../src/learning/problemHints';

const code = /print\(.*\)|printf\(|scanf\(|input\(|for \w+ in|for ?\(|while ?\(|;|==|\bdef\b/;
const numbers = (text: string) => text.replace(/−/g, '-').match(/[A-Z]\d[A-Z\d]*|-?\d+|[a-z]{4,}/g) ?? [];

describe.each(problemBank.map(p => [p.id, p] as const))('%s', (_, problem) => {
  const guide = guideOf(problem);
  const tips = guide.traps.map(([, tip]) => tip);
  it('힌트와 해설을 빠짐없이 갖추고 정답 코드를 넣지 않는다', () => {
    const texts = [...guide.hints, guide.method, guide.walk, guide.cost, guide.python, guide.c, ...tips];
    expect(guide.hints).toHaveLength(3);
    expect(new Set(texts).size).toBe(texts.length);
    for (const text of texts) expect(text.trim().length).toBeGreaterThan(14);
    for (const text of [...guide.hints, guide.method, guide.walk, guide.cost, ...tips]) expect(text).not.toMatch(code);
  });
  it('예시를 따라간 과정에 첫 예시의 답이 그대로 나온다', () => {
    const found = numbers(guide.walk);
    for (const token of problem.samples[0].output.split(/\s+/)) expect(found, token).toContain(token);
  });
  it('모든 숨겨진 조건에 도움말이 하나씩 있고 입력을 알려 주지 않는다', () => {
    const tests = hiddenTests(problem);
    expect(guide.traps.flatMap(([ids]) => ids).sort((a, b) => a - b)).toEqual(tests.map((_, i) => i + 1));
    const traps = trapsFor(problem, tests.map(t => t.id));
    expect(traps.map(t => t.label)).toEqual(tests.map(t => t.label));
    for (const test of tests) {
      const body = test.make().input.split('\n').slice(1).join('\n');
      if (body.length > 3) for (const tip of tips) expect(tip).not.toContain(body);
    }
  });
});
it('통과한 조건과 예시, 다른 문제의 번호에는 도움말을 내지 않는다', () => {
  const [first, second] = problemBank;
  const [test] = hiddenTests(first);
  expect(trapsFor(first, [])).toEqual([]);
  expect(trapsFor(first, [first.id + '-1', hiddenTests(second)[0].id])).toEqual([]);
  expect(trapsFor(first, [test.id])).toEqual([{ id: test.id, label: test.label, tip: guideOf(first).traps[0][1] }]);
});
it('도움말이 모두 127개의 숨겨진 조건에 연결된다', () => {
  expect(problemBank.flatMap(p => guideOf(p).traps.flatMap(([ids]) => ids))).toHaveLength(127);
});
