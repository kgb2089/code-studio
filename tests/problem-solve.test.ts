import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { gradeCases } from '../src/grading/grading';
import { problemBank } from '../src/learning/problemBank';
import {
  findSolution, ioRules, problemOfFile, sampleCases, solutionName, solveHere, starterCode,
} from '../src/learning/problemSolve';
import type { ExecutionResult, FileNode, Language, TestCaseRunResult } from '../src/types/ide';
import { solutions } from './fixtures/solutions';

// 앱과 같은 두 워커로 시작 코드와 검산용 답안을 실제로 컴파일하고 실행한다.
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
  expect(reply.type, reply.error).toBe(type + '-result');
  return reply.result;
}
const languages = ['python', 'c'] as const;
const byId = (id: string) => problemBank.find(p => p.id === id)!;
function solved(id: string, lang: Language) {
  const lines = starterCode(byId(id), lang).split('\n');
  const at = lines.findIndex(line => line.includes(solveHere));
  lines.splice(at, 1, ...solutions[id][lang].split('\n'));
  return lines.join('\n');
}

describe.each(languages)('%s 시작 코드', lang => {
  it.each(problemBank.map(p => [p.id, p] as const))('%s · 두 예시를 경고 없이 읽고 답은 출력하지 않는다', async (id, problem) => {
    const code = starterCode(problem, lang);
    expect(code.split(solveHere)).toHaveLength(2);
    expect(code.split('\n')[0]).toContain(`${id} · ${problem.title}`);
    for (const sample of problem.samples) {
      const result = await run(lang, solutionName(id, lang), code, sample.input);
      expect(result, result.stderr + result.compileOutput).toMatchObject({ ok: true, stdout: '', stderr: '', diagnostics: [] });
    }
    const traced = await run(lang, solutionName(id, lang), code, problem.samples[0].input, 'trace') as ExecutionResult & { steps: unknown[] };
    expect(traced, traced.stderr).toMatchObject({ ok: true, stdout: '' });
    expect(traced.steps.length).toBeGreaterThan(0);
  });
  it.each(problemBank.map(p => [p.id, p] as const))('%s · 풀이 자리에 답을 쓰면 두 예시가 통과한다', async (id, problem) => {
    let results: TestCaseRunResult[] = [];
    const message = await gradeCases(sampleCases(problem), input => run(lang, solutionName(id, lang), solved(id, lang), input),
      () => true, next => { results = next; });
    expect(results.map(r => [r.status, r.actualOutput.trimEnd()])).toEqual(problem.samples.map(s => ['pass', s.output]));
    expect(message).toContain('통과 2건');
  });
});

// 시작 코드의 배열이 제약 조건의 최댓값까지 읽는지 확인한다.
const repeat = (n: number, value: (i: number) => string | number, gap = ' ') => Array.from({ length: n }, (_, i) => value(i)).join(gap);
const allEdges = repeat(100, u => repeat(99 - u, i => `${u + 1} ${u + i + 2}`, '\n'), '\n').trim();
it.each([
  ['CS-102', repeat(1000, i => 'RG'[i % 2], ''), '999'],
  ['CS-107', '100 4950\n' + allEdges, '0'],
  ['CS-206', '10000 10000\n' + repeat(10000, i => i) + '\n' + repeat(10000, () => '0 1000000', '\n'), repeat(10000, () => 10000, '\n')],
  ['CS-301', '100000\n' + repeat(100000, i => i % 2 ? -1 : 1), '100000'],
  ['CS-302', repeat(10000, () => 'a', ''), 'a 10000'],
  ['CS-303', '100000\n' + repeat(100000, () => 5), repeat(100000, () => 0)],
  ['CS-304', '10000 1\n' + repeat(10000, i => `${i * 100} 100`, '\n'), '0 1000000'],
  ['CS-308', '100 100\n' + repeat(100, () => repeat(100, () => 1000), '\n'), '199000'],
])('%s · 두 언어가 제약 조건의 가장 큰 입력을 끝까지 읽는다', async (id, input, output) => {
  for (const lang of languages) {
    const result = await run(lang, solutionName(id, lang), solved(id, lang), input);
    expect(result, result.stderr).toMatchObject({ ok: true });
    expect(result.stdout.trimEnd() === output, lang).toBe(true);
  }
}, 30000);

it.each(languages)('%s · 간선이 없는 그래프에서 줄을 더 읽지 않는다', async lang => {
  for (const [id, input, output] of [['CS-207', '3 0', '0'], ['CS-307', '1 0', '0']]) {
    const result = await run(lang, solutionName(id, lang), solved(id, lang), input);
    expect(result, result.stderr).toMatchObject({ ok: true, stdout: output + '\n' });
  }
});
it.each(languages)('%s · 시작 코드가 읽은 값을 실행 추적으로 확인할 수 있다', async lang => {
  const problem = byId('CS-205');
  const result = await run(lang, solutionName(problem.id, lang), solved(problem.id, lang), problem.samples[0].input, 'trace') as
    ExecutionResult & { steps: unknown[] };
  expect(result, result.stderr).toMatchObject({ ok: true, stdout: '3 4 2 1\n' });
  expect(JSON.stringify(result.steps)).toContain('photos');
});

it('두 언어의 규칙은 문제의 입력과 출력 모양을 따른다', () => {
  for (const problem of problemBank) {
    const [py, c] = languages.map(lang => ioRules(problem, lang));
    for (const rules of [py, c]) {
      expect(new Set([...rules.input, ...rules.output]).size).toBe(rules.input.length + rules.output.length);
      expect(rules.input.length).toBeGreaterThan(0);
      expect(rules.output.at(-1)).toContain('무시합니다');
      expect(rules.output.some(r => r.includes('빼기 기호'))).toBe(problem.output.includes('−1'));
    }
    expect(py.input.join()).toContain('input()');
    expect(py.input.join()).not.toContain('scanf');
    expect(c.input.join()).not.toContain('input()');
  }
  expect(ioRules(byId('CS-206'), 'c').output[0]).toContain('줄을 나눕니다');
  expect(ioRules(byId('CS-302'), 'c').input[0]).toContain('10,000');
  expect(ioRules(byId('CS-103'), 'python').output[0]).toContain('print(*');
});

it('풀이 파일 이름에서 문제와 언어를 찾고 다른 파일은 제외한다', () => {
  expect(problemOfFile('CS-203.c')).toMatchObject({ problem: { id: 'CS-203' }, language: 'c' });
  expect(problemOfFile('CS-101_복구.py')).toMatchObject({ problem: { id: 'CS-101' }, language: 'python' });
  for (const name of ['main.py', 'CS-999.py', 'CS-101.h', 'CS-101.txt', 'CS-1011.py', 'myCS-101.py', '']) {
    expect(problemOfFile(name), name).toBeUndefined();
  }
});
it('이어서 풀 파일은 현재 프로젝트와 최근 수정 순으로 고른다', () => {
  const node = (id: string, projectId: string, updatedAt: number, extra: Partial<FileNode> = {}): FileNode => ({
    id, projectId, updatedAt, name: 'CS-101.py', type: 'file', parentId: null, content: '', createdAt: 0, ...extra,
  });
  const files = [node('a', 'p1', 5), node('b', 'p2', 9), node('c', 'p1', 7, { parentId: 'dir' }),
    node('d', 'p1', 99, { type: 'folder' }), node('e', 'p1', 99, { name: 'CS-101_다른풀이.py' })];
  const before = JSON.stringify(files);
  expect(findSolution(files, 'p1', 'CS-101', 'python')?.id).toBe('c');
  expect(findSolution(files, 'p2', 'CS-101', 'python')?.id).toBe('b');
  expect(findSolution(files, '없음', 'CS-101', 'python')?.id).toBe('b');
  expect(findSolution(files, 'p1', 'CS-101', 'c')).toBeUndefined();
  expect(JSON.stringify(files)).toBe(before);
});
it('예시 사례는 문제 자료를 바꾸지 않고 번호가 겹치지 않는다', () => {
  const cases = problemBank.flatMap(sampleCases);
  expect(cases).toHaveLength(48);
  expect(new Set(cases.map(c => c.id)).size).toBe(48);
  expect(cases[0]).toEqual({ id: 'CS-101-1', name: '예시 1', input: '6\n4 0 2 -1 -3 1', expectedOutput: '4' });
});
