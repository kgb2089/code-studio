import { describe, expect, it } from 'vitest';
import { runJavaScript } from '../src/engines/js/runner';
import { allLanguages } from '../src/engines/languages';
import { firstDifference } from '../src/grading/compare';
import { causeOrder, changedLines, fixesOfTopic, fixOf, wrongCode } from '../src/learning/fix/engine';
import { fixExercises, mistakes, type FixExercise } from '../src/learning/fix/exercises';
import { fixFileName, fixIdOf } from '../src/learning/fix/records';
import { hiddenTests } from '../src/learning/hiddenCases';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import { smallInput } from '../src/learning/problemInputs';
import { problemOfFile } from '../src/learning/problemSolve';
import { loadTopic, topicPacks } from '../src/learning/topicProblems';
import type { Language } from '../src/types/ide';
import { runInput, useInputEngines } from './fixtures/inputRunner';

useInputEngines();
const find = async (fix: FixExercise) => (problemBank.find(problem => problem.id === fix.id) ?? (await loadTopic(fix.topicId)).find(problem => problem.id === fix.id))!;
async function run(language: Language, code: string, stdin: string) {
  const result = language === 'javascript' ? await runJavaScript({ filename: 'main.js', files: { 'main.js': code }, stdin }) : await runInput(language, code, stdin);
  return { ok: result.ok, stdout: result.stdout, warned: result.stderr + ('compileOutput' in result ? result.compileOutput ?? '' : '') };
}
const same = (stdout: string, expected: string) => !firstDifference(stdout, expected);

describe('틀린 풀이 자료', () => {
  it('34개 주제에 둘씩 있고 문제은행의 이름, 난이도와 주제가 같다', async () => {
    expect(fixExercises).toHaveLength(68); expect(new Set(fixExercises.map(fix => fix.id)).size).toBe(68);
    for (const topicId of Object.keys(topicPacks)) expect(fixesOfTopic(topicId), topicId).toHaveLength(2);
    for (const fix of fixExercises) expect(await find(fix), fix.id).toMatchObject({ id: fix.id, title: fix.title, level: fix.level, topicId: fix.topicId });
    expect(new Set(fixExercises.map(fix => fix.mistake))).toEqual(new Set(mistakes)); expect(fixOf('CS-101')?.title).toBe('옥상 정원의 첫 서리'); expect(fixOf('CS-999')).toBeUndefined();
  });
  it('까닭 셋이 서로 다르고, 맞는 답의 자리가 고르게 섞인다', () => {
    const places = [0, 0, 0];
    for (const fix of fixExercises) {
      const order = causeOrder(fix); expect([...order].sort()).toEqual([...fix.causes].sort()); expect(new Set(order).size, fix.id).toBe(3); expect(causeOrder(fix)).toEqual(order); places[order.indexOf(fix.causes[0])]++;
      for (const cause of fix.causes) { expect(cause.length, fix.id).toBeLessThanOrEqual(40); expect(cause, fix.id).toMatch(/다$/); }
      expect(fix.look, fix.id).toMatch(/보세요\.$/); expect(fix.why, fix.id).toMatch(/다\.$/); expect(fix.why.length, fix.id).toBeLessThanOrEqual(180);
    }
    for (const count of places) expect(count).toBeGreaterThan(10);
  });
  it('예시 풀이의 한 곳만 바꾸고, 바꾼 자리를 말해 주는 글은 남기지 않는다', async () => {
    for (const fix of fixExercises) for (const language of allLanguages) {
      const model = modelAnswer(await find(fix), language), wrong = wrongCode(await find(fix), fix, language), name = `${fix.id} ${language}`;
      for (const [right] of fix.edits[language]) expect(model.split(right), name).toHaveLength(2);
      expect(wrong, name).not.toBe(model); expect(changedLines(wrong, model), name).toBeGreaterThan(0); expect(changedLines(wrong, model), name).toBeLessThanOrEqual(11); expect(wrong, name).not.toMatch(/틀린|버그|고치기/);
    }
  });
});

describe('실제로 실행한 틀린 풀이', () => {
  it.each(fixExercises.map(fix => [fix.id, fix.title, fix] as const))('%s %s', async (_, __, fix) => {
    const problem = await find(fix), hidden = hiddenTests(problem).map(test => test.make());
    for (const language of allLanguages) {
      const code = wrongCode(problem, fix, language), name = `${fix.id} ${language}`;
      for (const { input, output } of problem.samples) { const result = await run(language, code, input); expect(result.ok, name + result.warned).toBe(true); expect(result.warned, name).toBe(''); expect(same(result.stdout, output), name).toBe(true); }
      // 짧은 입력부터 본다. 오류나 시간 초과가 아니라 다른 답으로 틀려야 한다.
      let missed = false;
      for (const test of [...hidden].sort((a, b) => a.input.length - b.input.length)) { const result = await run(language, code, test.input); expect(result.ok, name + result.warned).toBe(true); if (!same(result.stdout, test.expectedOutput)) { missed = true; break; } }
      expect(missed, name).toBe(true);
    }
    // 앱의 '달라지는 입력 찾기'가 첫 묶음에서 찾는다.
    let found = 0;
    for (let seed = 1; seed <= 30 && !found; seed++) { const input = smallInput(problem, seed); if ((await run('javascript', wrongCode(problem, fix, 'javascript'), input)).stdout.trim() !== (await run('javascript', modelAnswer(problem, 'javascript'), input)).stdout.trim()) found = seed; }
    expect(found, fix.id).toBeGreaterThan(0);
  }, 60000);
});

describe('고치는 파일', () => {
  it('이름으로 문제와 이어지고, 보통 풀이 파일과 섞이지 않는다', () => {
    expect(fixFileName('CS-101', 'python')).toBe('CS-101_고치기.py'); expect(fixFileName('DS-0105', 'javascript')).toBe('DS-0105_고치기.js'); expect(problemOfFile('CS-101_고치기.c')).toMatchObject({ language: 'c', problem: { id: 'CS-101' } });
    expect(fixIdOf('CS-101_고치기.py')).toBe('CS-101'); expect(fixIdOf('AL-1507_고치기_다시.js')).toBe('AL-1507'); expect(fixIdOf('CS-101_고치기.py'.normalize('NFD'))).toBe('CS-101');
    for (const name of ['CS-101.py', 'CS-101_예시풀이.py', 'MY-0001_고치기.py', 'CS-101_고치기.txt', '고치기.py', 'CS-101_고치기본.py']) expect(fixIdOf(name), name).toBeUndefined();
  });
  it('바꾼 줄을 센다', () => {
    expect(changedLines('a\nb\nc\n', 'a\nb\nc')).toBe(0); expect(changedLines('a\nb\nc', 'a\nB\nc')).toBe(1); expect(changedLines('a\nb', 'a\nx\ny\nb')).toBe(2); expect(changedLines('a\nb\nc', 'c')).toBe(2);
  });
});
