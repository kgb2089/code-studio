import { describe, expect, it, vi } from 'vitest';
import { runJavaScript } from '../src/engines/js/runner';
import { isBlank } from '../src/learning/exam/grade';
import { examFileName, readExams, startExam } from '../src/learning/exam/records';
import { hiddenTests } from '../src/learning/hiddenCases';
import { jsCautions, modelAnswer, modelAnswerName } from '../src/learning/modelAnswers';
import { addOwn, cleanFields, blankFields, issuesOf, readOwn, toProblem } from '../src/learning/own/records';
import { tryAnswer } from '../src/learning/own/check';
import { problemBank, type CodingProblem } from '../src/learning/problemBank';
import { smallInput } from '../src/learning/problemInputs';
import { ioRules, otherLanguages, problemOfFile, solutionName, solveHere, starterCode } from '../src/learning/problemSolve';
import { isReviewName } from '../src/learning/todayFiles';
import { loadTopic, topicPacks } from '../src/learning/topicProblems';
import type { ExecutionResult } from '../src/types/ide';

// 화면에서 숨긴 JavaScript를 켜고 확인한다.
vi.mock('../src/engines/shown', () => ({ showJavaScript: true }));

const run = (code: string, stdin: string) => runJavaScript({ filename: 'main.js', files: { 'main.js': code }, stdin });
const settle = (text: string) => text.trim().split('\n').map(line => line.trimEnd()).join('\n');
const groups: [string, () => Promise<readonly CodingProblem[]>][] = [['문제은행 24문제', async () => problemBank], ...Object.keys(topicPacks).map((id): [string, () => Promise<readonly CodingProblem[]>] => [id, () => loadTopic(id)])];

describe('JavaScript 예시 풀이와 시작 코드', () => {
  it.each(groups)('%s', async (_, load) => {
    for (const problem of await load()) {
      const code = modelAnswer(problem, 'javascript'), start = starterCode(problem, 'javascript');
      expect(start.split(solveHere)).toHaveLength(2); expect(code).not.toContain(solveHere); expect(code).not.toContain('undefined라고'); expect(jsCautions(problem)).toMatch(/\.$/);
      // 두 언어의 시작 코드와 같은 이름을 쓴다.
      const names = (text: string) => [...text.matchAll(/^(?:const )?\[?([\w, ]+?)\]? = /gm)].flatMap(match => match[1].split(', ')).filter(name => name !== 'lines');
      expect(names(start), problem.id).toEqual(names(starterCode(problem, 'python')));
      for (const { input, output } of [...problem.samples, ...hiddenTests(problem).map(test => { const { input, expectedOutput } = test.make(); return { input, output: expectedOutput }; })]) {
        const result = await run(code, input); expect(result.ok, problem.id + ' ' + result.stderr).toBe(true); expect(settle(result.stdout), problem.id).toBe(settle(output));
      }
      // 아무것도 쓰지 않은 시작 코드도 가장 작은 입력까지 오류 없이 읽는다.
      for (const input of [problem.samples[0].input, smallInput(problem, 3)]) expect(await run(start, input), problem.id).toMatchObject({ ok: true, stdout: '', stderr: '' });
      expect(isBlank(problem, start, 'javascript')).toBe(true); expect(isBlank(problem, code, 'javascript')).toBe(false);
    }
  }, 60000);
  it('자료가 두 가지면 앞의 줄 수만큼 건너뛰고 읽는다', async () => {
    const queries = starterCode(problemBank.find(problem => problem.id === 'CS-206')!, 'javascript'); expect(queries).toContain('const queries = lines.slice(2, 2 + q)');
    const trees = (await loadTopic('ds-binary-tree')).find(problem => problem.id === 'DS-1107')!, start = starterCode(trees, 'javascript'); expect(start).toContain('const kids = lines.slice(1, 1 + n)'); expect(start).toContain('const asks = lines.slice(1 + n, 1 + n + q)');
  });
  it('입력과 출력 규칙을 JavaScript에 맞게 설명한다', () => {
    const rules = (id: string) => { const { input, output } = ioRules(problemBank.find(problem => problem.id === id)!, 'javascript'); return [...input, ...output].join('\n'); };
    expect(rules('CS-101')).toContain('map(Number)'); expect(rules('CS-102')).toContain('trim()'); expect(rules('CS-103')).toContain("join(' ')"); expect(rules('CS-107')).toContain('slice'); expect(rules('CS-206')).toContain("join('\\n')"); expect(rules('CS-307')).toContain('-1이라고'); expect(rules('CS-101')).not.toMatch(/scanf|input\(\)/);
  });
});

describe('파일과 기록', () => {
  it('.js 풀이 파일을 문제와 잇는다', () => {
    expect(solutionName('CS-101', 'javascript')).toBe('CS-101.js'); expect(modelAnswerName('CS-101', 'javascript')).toBe('CS-101_예시풀이.js'); expect(problemOfFile('CS-101_다시.js')).toMatchObject({ language: 'javascript', problem: { id: 'CS-101' } }); expect(problemOfFile('CS-101.c')?.language).toBe('c'); expect(problemOfFile('CS-101.jsx')).toBeUndefined();
    expect(otherLanguages('python')).toEqual(['c', 'javascript']); expect(examFileName('CS-101', 2, 'javascript')).toBe('CS-101_exam2.js'); expect(isReviewName('CS-101_review261229.js')).toBe(true);
  });
  it('JavaScript 시험을 저장하고 다시 읽는다', () => {
    const book = startExam(undefined, ['CS-101'], 20, 'javascript', 1000); expect(readExams(JSON.parse(JSON.stringify(book)), true)?.current?.language).toBe('javascript'); expect(() => readExams({ ...book, current: { ...book.current, language: 'ruby' } }, true)).toThrow();
  });
  it('내 문제에 JavaScript 풀이를 적고 그 풀이로 테스트를 확인한다', async () => {
    const fields = { ...blankFields(), title: '두 배', statement: '두 배를 출력하세요.', samples: [{ input: '3', output: '6' }], hidden: [{ label: '0', input: '0', output: '' }], answers: { javascript: "console.log(Number(require('fs').readFileSync(0, 'utf8')) * 2);" } };
    const tried = await tryAnswer(fields, 'javascript', async (language, snippets) => { expect(language).toBe('javascript'); return Promise.all(snippets.map(async ({ code, stdin }): Promise<ExecutionResult> => { const { error: _, ...result } = await run(code, stdin); return { language, ...result, executionTimeMs: 1 }; })); }, true);
    expect(tried!.checked.map(item => item.state)).toEqual(['pass', 'filled']); expect(tried!.fields.hidden[0].output).toBe('0');
    const { book } = addOwn(undefined, [tried!.fields], 1000); expect(readOwn(JSON.parse(JSON.stringify(book)), true)).toEqual(book); const problem = toProblem(book!.problems[0]);
    expect(modelAnswer(problem, 'javascript')).toContain('* 2'); expect(modelAnswer(problem, 'python')).toBe(''); expect(starterCode(problem, 'javascript')).toContain("split('\\n')"); expect(ioRules(problem, 'javascript').input.join()).toContain('Number(lines[0])');
    expect(issuesOf({ ...fields, answers: { javascript: 'a'.repeat(20001) } }).map(issue => issue.at)).toContain('answer-javascript'); expect(cleanFields({ ...fields, answers: { javascript: '  ' } }).answers).toEqual({}); expect(readOwn({ ...book, problems: [{ ...book!.problems[0], answers: { javascript: 3 } }] })?.problems).toEqual([]);
  });
});
