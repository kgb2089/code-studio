import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { firstDifference } from '../src/grading/compare';
import { gradeOutput } from '../src/grading/grading';
import { getLearningTopicById } from '../src/learning';
import { hiddenTests } from '../src/learning/hiddenCases';
import { modelAnswer, modelAnswerName } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import { guideOf } from '../src/learning/problemHints';
import { readInput, smallInput } from '../src/learning/problemInputs';
import { ioRules, problemOfFile, sampleCases, solutionName, solveHere, starterCode } from '../src/learning/problemSolve';
import { loadTopic, topicPacks } from '../src/learning/topicProblems';
import { parseInput } from '../src/learning/topicProblems/spec';
import type { ExecutionResult, Language } from '../src/types/ide';
import { answerOf } from './fixtures/topicProblems/reference';
import { references } from './fixtures/topicProblems';

// 주제를 더하면 이 파일이 저절로 함께 검사한다. 두 언어의 예시 풀이는 지문을 그대로 옮긴 느린 계산과 견준다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult & { steps?: unknown[] }; error?: string };
let serial = 0;
beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: { python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' } } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) { if (!['status', 'prepared'].includes(msg.type)) reply = msg; } });
  await import('../src/workers/python.worker'); handlers.set('python', self.onmessage as never);
  await import('../src/workers/c.worker'); handlers.set('c', self.onmessage as never);
});
afterAll(() => vi.unstubAllGlobals());
async function run(language: Language, filename: string, code: string, stdin: string, type = 'run') {
  const id = String(++serial);
  await handlers.get(language)!({ data: { type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin, maxSteps: 400, files: { [filename]: code } } });
  expect(reply?.id).toBe(id);
  return reply.result;
}
const topics = Object.keys(topicPacks), problems = (await Promise.all(topics.map(loadTopic))).flat();
const entries = problems.map(problem => [problem.id, problem] as const);
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const write = (problem: typeof problems[number], answer: string) => starterCode(problem, 'python').split('\n').flatMap(line => line.includes(solveHere) ? answer.split('\n') : [line]).join('\n');
const code = /print\(.*\)|printf\(|scanf\(|input\(|for \w+ in|for ?\(|while ?\(|;|==|\bdef\b/;

describe.each(topics)('%s', id => {
  it('대표 문제와 합쳐 10문제이고 번호, 제목과 난이도가 고르다', async () => {
    const list = await loadTopic(id), core = problemBank.filter(problem => problem.topicId === id), { code: prefix, count } = topicPacks[id];
    expect(list).toHaveLength(count); expect(count + core.length).toBe(10); expect(list.map(problem => problem.id)).toEqual(seeds(count).map(n => prefix + String(n).padStart(2, '0')));
    const levels = [...core, ...list].map(problem => problem.level); expect(['입문', '기초', '중급'].map(level => levels.filter(each => each === level).length)).toEqual([3, 4, 3]);
    for (const problem of list) expect(problem).toMatchObject({ topicId: id, concept: getLearningTopicById(id)!.title });
  });
});
it('번호와 제목이 대표 문제와도 겹치지 않는다', () => {
  for (const key of ['id', 'title'] as const) expect(new Set([...problemBank, ...problems].map(problem => problem[key])).size).toBe(24 + problems.length);
  expect(Object.keys(references).sort()).toEqual(problems.map(problem => problem.id).sort());
});

describe.each(entries)('%s', (id, problem) => {
  const guide = guideOf(problem), reference = references[id], spec = problem.pack!.spec, shape = problem.pack!.shape.output;
  const tests = hiddenTests(problem), cases = [...sampleCases(problem), ...tests.map(test => test.make())];
  it('지문, 힌트와 해설, 조건별 도움말이 빠짐없고 답이나 코드를 미리 알려 주지 않는다', () => {
    const tips = guide.traps.map(([, tip]) => tip), prose = [...guide.hints, guide.method, guide.walk, guide.cost, ...tips], texts = [...prose, guide.python, guide.c];
    expect(problem.samples).toHaveLength(2); for (const text of [problem.title, problem.statement, problem.input, problem.output, ...problem.tags]) expect(text.trim()).toBe(text);
    expect(new Set(texts).size).toBe(texts.length); for (const text of texts) expect(text.length, text).toBeGreaterThan(14); for (const text of prose) expect(text).not.toMatch(code);
    for (const token of problem.samples[0].output.split(/\s+/)) expect(guide.walk.replace(/−/g, '-')).toContain(token);
    expect(guide.traps.flatMap(([ids]) => ids).sort((a, b) => a - b)).toEqual(seeds(tests.length)); expect(tests.length).toBeGreaterThanOrEqual(4);
    expect(new Set(tests.map(test => test.label)).size).toBe(tests.length); expect(new Set(cases.map(item => item.input)).size).toBe(cases.length);
    for (const lang of ['python', 'c'] as const) { const rules = ioRules(problem, lang); expect(new Set([...rules.input, ...rules.output]).size).toBe(rules.input.length + rules.output.length); }
  });
  it('모든 입력이 형식을 지키고, 작은 입력을 늘 똑같이 만들며, 어긋난 입력을 거부한다', () => {
    for (const { input } of cases) { expect(readInput(problem, input), input.slice(0, 80)).toBe(input); if (input.length < 200) expect(readInput(problem, '\n ' + input.replace(/\n/g, '  \r\n') + ' \n\n')).toBe(input); }
    const small = seeds(60).map(seed => smallInput(problem, seed)); expect(small).toEqual(seeds(60).map(seed => smallInput(problem, seed))); expect(new Set(small).size).toBeGreaterThan(20);
    for (const input of small) expect(readInput(problem, input), input).toBe(input);
    for (const input of ['', '1.5', '안녕', problem.samples[0].input + '\n1', '-1\n1', problem.samples[0].input.slice(0, -1) + 'X']) expect(readInput(problem, input), input).toBeUndefined();
  });
  it.each(['python', 'c'] as const)('%s 예시 풀이가 모든 테스트를 경고 없이 통과하고 추적된다', async lang => {
    const answer = modelAnswer(problem, lang), name = solutionName(id, lang);
    expect(answer).not.toContain(solveHere); expect(problemOfFile(modelAnswerName(id, lang))).toEqual({ problem, language: lang });
    for (const tc of cases) {
      const result = await run(lang, name, answer, tc.input);
      expect(gradeOutput(tc, result).status, tc.name + ' ' + result.stdout.slice(0, 80) + result.stderr.slice(0, 400)).toBe('pass'); expect(result.diagnostics).toEqual([]); expect(result.executionTimeMs).toBeLessThan(5000);
    }
    const traced = await run(lang, name, answer, cases[0].input, 'trace'); expect(traced, traced.stderr.slice(0, 400)).toMatchObject({ ok: true }); expect(traced.stdout.trimEnd()).toBe(problem.samples[0].output); expect(traced.steps!.length).toBeGreaterThan(0);
    const starter = await run(lang, name, starterCode(problem, lang), cases[0].input); expect(starter, starter.stderr).toMatchObject({ ok: true, stdout: '', diagnostics: [] });
  }, 90000);
  it('작은 입력 60개에서 느린 계산과 같고, 예시만 맞춘 풀이를 걸러 낸다', async () => {
    const small = [...new Set(seeds(60).map(seed => smallInput(problem, seed)))], python = modelAnswer(problem, 'python'), wrong = write(problem, reference.wrong);
    const expected = (input: string) => answerOf(reference, parseInput(spec, input)!, shape);
    for (const { input, output } of problem.samples) { expect(expected(input)).toBe(output); expect((await run('python', 'w.py', wrong, input)).stdout.trimEnd(), reference.mistake).toBe(output); }
    let found = -1;
    for (const [i, input] of small.entries()) {
      const result = await run('python', 'm.py', python, input); expect(result.stdout.trimEnd(), input + result.stderr).toBe(expected(input));
      if (i % 20 === 19) { const inC = await run('c', 'm.c', modelAnswer(problem, 'c'), input); expect(inC.stdout.trimEnd(), input + inC.stderr).toBe(expected(input)); }
      if (found < 0 && i < 30) { const mine = await run('python', 'w.py', wrong, input); if (!mine.ok || firstDifference(mine.stdout, result.stdout)) found = i; }
    }
    expect(found, reference.mistake).toBeGreaterThanOrEqual(0);
    let missed = false; for (const tc of cases.slice(2)) if (tc.input.length < 5000 && gradeOutput(tc, await run('python', 'w.py', wrong, tc.input)).status !== 'pass') { missed = true; break; }
    expect(missed, reference.mistake).toBe(true);
  }, 90000);
});
