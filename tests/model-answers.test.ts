import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { firstDifference } from '../src/grading/compare';
import { gradeOutput } from '../src/grading/grading';
import { hiddenTests } from '../src/learning/hiddenCases';
import { modelAnswer, modelAnswerName } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import { readInput, smallInput } from '../src/learning/problemInputs';
import { problemOfFile, sampleCases, solutionName, solveHere, starterCode } from '../src/learning/problemSolve';
import type { ExecutionResult, Language } from '../src/types/ide';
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

async function run(language: Language, filename: string, code: string, stdin: string, type = 'run') {
  const id = String(++serial);
  await handlers.get(language)!({ data: {
    type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin, maxSteps: 400, files: { [filename]: code },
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
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe.each(['python', 'c'] as const)('%s 예시 풀이', lang => {
  it.each(entries)('%s · 예시와 숨겨진 테스트를 경고 없이 모두 통과하고 추적할 수 있다', async (id, problem) => {
    const code = modelAnswer(problem, lang);
    expect(code).not.toContain(solveHere);
    expect(problemOfFile(modelAnswerName(id, lang))).toMatchObject({ problem: { id }, language: lang });
    for (const tc of [...sampleCases(problem), ...hiddenTests(problem).map(t => t.make())]) {
      const result = await run(lang, solutionName(id, lang), code, tc.input);
      expect(gradeOutput(tc, result).status, tc.name + result.stdout.slice(0, 60) + result.stderr.slice(0, 300)).toBe('pass');
      expect(result.diagnostics).toEqual([]);
      expect(result.executionTimeMs).toBeLessThan(5000);
    }
    const traced = await run(lang, solutionName(id, lang), code, problem.samples[0].input, 'trace');
    expect(traced, traced.stderr.slice(0, 600)).toMatchObject({ ok: true });
    expect(traced.stdout.trimEnd()).toBe(problem.samples[0].output);
  }, 60000);
});

it.each(entries)('%s · 만든 작은 입력은 지문을 지키고 네 풀이의 결과가 같다', async (id, problem) => {
  const inputs = seeds(60).map(seed => smallInput(problem, seed));
  expect(inputs).toEqual(seeds(60).map(seed => smallInput(problem, seed)));
  expect(new Set(inputs).size).toBeGreaterThan(20);
  for (const input of inputs) expect(readInput(problem, input), input).toBe(input);
  const outputs = async (lang: Language, code: string, list: string[]) => {
    const found: string[] = [];
    for (const input of list) {
      const result = await run(lang, solutionName(id, lang), code, input);
      expect(result, input + result.stderr).toMatchObject({ ok: true });
      found.push(result.stdout.trimEnd());
    }
    return found;
  };
  const expected = await outputs('python', modelAnswer(problem, 'python'), inputs);
  expect(await outputs('python', write(id, 'python', solutions[id].python), inputs)).toEqual(expected);
  const few = inputs.filter((_, i) => i % 10 === 9);
  expect(await outputs('c', modelAnswer(problem, 'c'), few)).toEqual(expected.filter((_, i) => i % 10 === 9));
  expect(await outputs('c', write(id, 'c', solutions[id].c), few)).toEqual(expected.filter((_, i) => i % 10 === 9));
}, 60000);

it.each(entries)('%s · 예시만 맞춘 풀이와 달라지는 작은 입력을 30번 안에 찾는다', async (id, problem) => {
  const wrong = write(id, 'python', wrongSolutions[id].python);
  const model = modelAnswer(problem, 'python');
  for (const seed of seeds(30)) {
    const input = smallInput(problem, seed);
    const mine = await run('python', solutionName(id, 'python'), wrong, input);
    const right = await run('python', solutionName(id, 'python'), model, input);
    if (!mine.ok || firstDifference(mine.stdout, right.stdout)) return;
  }
  throw Error('찾지 못함 ' + wrongSolutions[id].mistake);
}, 60000);

it.each(entries)('%s · 예시와 숨겨진 입력을 받아들이고 형식이 어긋난 입력을 거부한다', (_, problem) => {
  for (const { input } of [...sampleCases(problem), ...hiddenTests(problem).map(t => t.make())]) {
    expect(readInput(problem, input)).toBe(input);
    if (input.length < 200) expect(readInput(problem, '\n ' + input.replace(/\n/g, '  \r\n') + ' \n\n')).toBe(input);
  }
  for (const input of ['', '0', '1.5', '안녕', '1 2 3 4 5 6 7', problem.samples[0].input + '\n1', '-1\n1']) {
    expect(readInput(problem, input), input).toBeUndefined();
  }
});
it.each([
  ['CS-101', '2\n1'], ['CS-101', '1\n10001'], ['CS-105', '2\n1 2'], ['CS-107', '2 2\n1 2\n2 1'], ['CS-107', '2 1\n1 1'],
  ['CS-108', '1 1 36'], ['CS-201', '2 3\n1 1'], ['CS-206', '2 1\n3 1\n0 5'], ['CS-206', '1 1\n3\n5 0'], ['CS-301', '1\n0'],
  ['CS-304', '2 1\n5 1\n4 1'], ['CS-305', '1\n3 3'], ['CS-307', '2 1\n1 3 1'], ['CS-308', '1 1\n-1'], ['CS-102', 'RGX'], ['CS-302', 'ab c'],
])('%s · 제약을 벗어난 입력을 거부한다', (id, input) => {
  expect(readInput(problemBank.find(p => p.id === id)!, input)).toBeUndefined();
});

describe('처음 달라지는 위치', () => {
  it.each([
    ['1 2 3', '1 2 3\n'], ['1 \n2', '1\n2'], ['', '\n'],
  ])('채점에서 같다고 보는 출력은 차이로 보지 않는다', (mine, model) => {
    expect(firstDifference(mine, model)).toBeUndefined();
    expect(gradeOutput({ id: '', name: '', input: '', expectedOutput: model }, { language: 'c', ok: true, stdout: mine, stderr: '',
      diagnostics: [], exitCode: 0, executionTimeMs: 0 }).status).toBe('pass');
  });
  it('줄과 값의 순번, 양쪽의 값을 알려 준다', () => {
    expect(firstDifference('1 2\n3 9 5', '1 2\n3 4 5')).toEqual({ line: 2, token: 2, mine: '3 [9] 5', model: '3 [4] 5' });
    expect(firstDifference('1', '1\n2')).toEqual({ line: 2, token: 1, mine: '(없음)', model: '[2]' });
    expect(firstDifference('1 2', '1')).toEqual({ line: 1, token: 2, mine: '1 [2]', model: '1 (없음)' });
    expect(firstDifference('1  2', '1 2')).toEqual({ line: 1, token: 0, mine: '1␣␣2', model: '1␣2' });
  });
  it('긴 줄은 달라진 곳의 앞뒤만 남긴다', () => {
    const values = Array.from({ length: 5000 }, (_, i) => String(i));
    const changed = values.map(v => v === '3000' ? 'x' : v);
    const found = firstDifference(changed.join(' '), values.join(' '))!;
    expect(found).toMatchObject({ line: 1, token: 3001 });
    expect(found.mine).toBe('… 2996 2997 2998 2999 [x] 3001 3002 3003 3004 …');
    const long = firstDifference('a'.repeat(500) + 'b', 'a'.repeat(501))!;
    expect(long.mine.length).toBeLessThan(120);
    expect(long.mine).toContain('b');
    expect(long.mine).not.toBe(long.model);
  });
});
