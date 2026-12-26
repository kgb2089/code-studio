import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { gradeCases, gradeOutput } from '../src/grading/grading';
import { hiddenTests } from '../src/learning/hiddenCases';
import { problemBank } from '../src/learning/problemBank';
import { sampleCases, solutionName, solveHere, starterCode } from '../src/learning/problemSolve';
import type { ExecutionResult, Language, TestCaseRunResult } from '../src/types/ide';
import { solutions } from './fixtures/solutions';
import { wrongSolutions } from './fixtures/wrongSolutions';

const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult; error?: string };
let serial = 0;
beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
    python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
  } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) {
    if (!['status', 'prepared'].includes(msg.type)) reply = msg;
  } });
  await import('../src/workers/python.worker');
  handlers.set('python', self.onmessage as never);
  await import('../src/workers/c.worker');
  handlers.set('c', self.onmessage as never);
});
afterAll(() => vi.unstubAllGlobals());

async function run(language: Language, filename: string, code: string, stdin: string) {
  const id = String(++serial);
  await handlers.get(language)!({ data: {
    type: 'run', id, baseUrl: path.resolve('node_modules'), filename, code, stdin, files: { [filename]: code },
  } });
  expect(reply?.id).toBe(id);
  return reply.result;
}
function write(id: string, lang: Language, answer: string) {
  const lines = starterCode(problemBank.find(p => p.id === id)!, lang).split('\n');
  lines.splice(lines.findIndex(line => line.includes(solveHere)), 1, ...answer.split('\n'));
  return lines.join('\n');
}
const entries = problemBank.map(p => [p.id, p] as const);

// 앱의 기대 출력은 손으로 적었다. 서로 다르게 작성한 두 언어의 답안과 모두 같은지 대조한다.
describe.each(['python', 'c'] as const)('%s 답안', lang => {
  it.each(entries)('%s · 숨겨진 테스트를 모두 통과하고 가장 짧은 제한 시간 안에 끝난다', async (id, problem) => {
    for (const test of hiddenTests(problem)) {
      const tc = test.make();
      const result = await run(lang, solutionName(id, lang), write(id, lang, solutions[id][lang]), tc.input);
      const { status } = gradeOutput(tc, result);
      expect(status, test.label + ' · ' + result.stdout.slice(0, 80) + result.stderr.slice(0, 200)).toBe('pass');
      expect(result.executionTimeMs, test.label).toBeLessThan(5000);
    }
  }, 60000);
});

it.each(entries)('%s · 예시만 맞춘 풀이를 숨겨진 테스트가 찾아낸다', async (id, problem) => {
  const code = write(id, 'python', wrongSolutions[id].python);
  const grade = async (cases: ReturnType<typeof sampleCases>) => {
    let results: TestCaseRunResult[] = [];
    await gradeCases(cases, input => run('python', solutionName(id, 'python'), code, input), () => true, r => { results = r; });
    return results.map(r => r.status);
  };
  expect(await grade(sampleCases(problem)), wrongSolutions[id].mistake).toEqual(['pass', 'pass']);
  expect((await grade(hiddenTests(problem).map(t => t.make()))).filter(s => s !== 'pass').length, wrongSolutions[id].mistake).toBeGreaterThan(0);
}, 60000);

// 숨겨진 입력이 지문의 제약을 어기면 맞는 풀이도 틀린다. 문제마다 형식과 범위를 다시 읽는다.
const all = (values: number[], low: number, high: number) => values.every(v => Number.isInteger(v) && v >= low && v <= high);
function valid(id: string, input: string): boolean {
  const rows = input.split('\n').map(row => row.split(' ').map(Number));
  const [[n, k], ...rest] = rows;
  const [a = []] = rest;
  const list = (max: number, low: number, high: number) =>
    rows.length === 2 && all([n], 1, max) && a.length === n && all(a, low, high);
  const pairs = (count: number, width: number) => rest.length === count && rest.every(r => r.length === width);
  const simple = () => {
    const keys = rest.map(([u, v]) => [Math.min(u, v), Math.max(u, v)].join());
    return all([n], 1, 100) && all([k], 0, n * (n - 1) / 2) && pairs(k, 2) && all(rest.flat(), 1, n)
      && rest.every(([u, v]) => u !== v) && new Set(keys).size === k;
  };
  switch (id) {
    case 'CS-101': case 'CS-103': return list(1000, -10000, 10000);
    case 'CS-102': return /^[RGB]{1,1000}$/.test(input);
    case 'CS-104': return list(1000, 1, 10000) && all([k], 1, 1000);
    case 'CS-105': return list(1000, -10000, 10000) && n % 2 === 1;
    case 'CS-106': return list(1000, -10000, 10000) && all([k], -10000, 10000);
    case 'CS-107': case 'CS-207': return simple();
    case 'CS-108': return rows.length === 1 && rows[0].length === 3 && all([n, k], 0, 10) && all([rows[0][2]], 1, 35);
    case 'CS-201': return list(10000, -1000, 1000) && all([k], 1, n);
    case 'CS-202': return /^[A-Z]{1,1000}$/.test(input);
    case 'CS-203': case 'CS-208': return list(10000, 0, 10000);
    case 'CS-204': return list(100, 1, 100);
    case 'CS-205': return all([n], 1, 1000) && pairs(n, 2) && all(rest.flat(), 0, 10000);
    case 'CS-206': return all([n, k], 1, 10000) && a.length === n && rest.length === k + 1 && all(rest.flat(), 0, 1000000)
      && a.every((v, i) => !i || a[i - 1] <= v) && rest.slice(1).every(r => r.length === 2 && r[0] <= r[1]);
    case 'CS-301': return list(100000, -1, 1) && !a.includes(0);
    case 'CS-302': return /^[a-z]{1,10000}$/.test(input);
    case 'CS-303': return list(100000, 0, 1000000);
    case 'CS-304': return all([n], 1, 10000) && all([k], 1, n) && pairs(n, 2) && all(rest.map(r => r[0]), 0, 1000000)
      && all(rest.map(r => r[1]), 1, 1000) && rest.every((r, i) => !i || rest[i - 1][0] <= r[0]);
    case 'CS-305': return all([n], 1, 10000) && pairs(n, 2) && all(rest.flat(), 0, 1000000) && rest.every(([s, e]) => s < e);
    case 'CS-306': return list(10000, 1, 1000) && all([k], 1, n);
    case 'CS-307': return all([n], 1, 100) && all([k], 0, 1000) && pairs(k, 3)
      && rest.every(([u, v, w]) => all([u, v], 1, n) && all([w], 1, 1000));
    case 'CS-308': return all([n, k], 1, 100) && pairs(n, k) && all(rest.flat(), -1, 1000) && rest[0][0] >= 0 && rest[n - 1][k - 1] >= 0;
    default: throw Error('제약 확인 누락 ' + id);
  }
}
it.each(entries)('%s · 모든 입력이 지문의 형식과 제약을 지키고 예시와 겹치지 않는다', (id, problem) => {
  for (const sample of problem.samples) expect(valid(id, sample.input)).toBe(true);
  const tests = hiddenTests(problem);
  expect(tests.length).toBeGreaterThanOrEqual(4);
  const cases = tests.map(t => t.make());
  for (const [i, tc] of cases.entries()) {
    expect(valid(id, tc.input), tests[i].label).toBe(true);
    expect(tc.expectedOutput).not.toBe('');
    expect(problem.samples.some(s => s.input === tc.input)).toBe(false);
  }
  expect(new Set(cases.map(c => c.input)).size).toBe(tests.length);
  expect(new Set(tests.map(t => t.label)).size).toBe(tests.length);
});
it('제약 확인 함수는 범위를 벗어난 입력을 거부한다', () => {
  for (const [id, input] of [['CS-101', '2\n1'], ['CS-101', '1\n10001'], ['CS-105', '2\n1 2'], ['CS-107', '2 2\n1 2\n2 1'],
    ['CS-206', '2 1\n3 1\n0 5'], ['CS-304', '2 1\n5 1\n4 1'], ['CS-308', '1 1\n-1']]) expect(valid(id, input), id).toBe(false);
});
it('예시와 숨겨진 테스트의 번호가 겹치지 않고 자료를 다시 만들어도 같다', () => {
  const ids = problemBank.flatMap(p => [...sampleCases(p), ...hiddenTests(p)].map(t => t.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(problemBank.flatMap(hiddenTests)).toHaveLength(ids.length - 48);
  const [first] = hiddenTests(problemBank[0]);
  expect(first.make()).toEqual(first.make());
  expect(first.make().skipOutputCheck).toBeUndefined();
});
it('중단 조건을 넣은 채점은 남은 사례를 실행하지 않고 넣지 않으면 기존처럼 계속한다', async () => {
  const cases = sampleCases(problemBank[0]);
  const slow: ExecutionResult = { language: 'python', ok: false, stdout: '', stderr: '', diagnostics: [], exitCode: null,
    executionTimeMs: 5000, terminatedReason: 'timeout' };
  const execute = vi.fn().mockResolvedValue(slow);
  expect(await gradeCases(cases, execute, () => true, () => {}, r => r.terminatedReason === 'timeout')).toContain('미실행 1건');
  expect(execute).toHaveBeenCalledTimes(1);
  await gradeCases(cases, execute, () => true, () => {});
  expect(execute).toHaveBeenCalledTimes(3);
});
