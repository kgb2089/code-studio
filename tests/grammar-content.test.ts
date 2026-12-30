import { describe, expect, it } from 'vitest';
import { blankCount, blankRuns, fillBlanks, sameOutput, writeRuns } from '../src/learning/grammar/check';
import { fileOf, grammarLoaders, grammarTopics, languageOf, topicOf } from '../src/learning/grammar/topics';
import type { GrammarContent } from '../src/learning/grammar/types';
import { runSnippet, useSnippetEngines } from './fixtures/snippetRunner';

// 문제를 더하면 이 파일이 저절로 함께 검사한다. 적힌 출력과 답은 모두 실제 엔진의 결과와 같아야 한다.
useSnippetEngines();
const ready = grammarTopics.filter(topic => topic.count > 0);
const load = async (id: string): Promise<GrammarContent> => (await grammarLoaders[id]()).default;
const clean = (result: Awaited<ReturnType<typeof runSnippet>>, label: string) => {
  expect(result.ok, `${label}\n${result.stderr}`).toBe(true);
  expect(result.compileOutput ?? '', label).toBe('');
};

it('Python 12개, C17 14개 주제가 있고, 준비된 주제만 내용을 불러올 수 있다', () => {
  expect(grammarTopics.map(topic => topic.id)).toEqual([['PY', 12], ['C', 14]].flatMap(([prefix, count]) => Array.from({ length: Number(count) }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`)));
  expect(Object.keys(grammarLoaders).sort()).toEqual(ready.map(topic => topic.id).sort());
  for (const topic of grammarTopics) { expect(topicOf(topic.id)).toBe(topic); expect(languageOf(topic.id)).toBe(topic.language); expect(topic.summary.length).toBeGreaterThan(5); }
  expect([topicOf('PY-0104')!.id, topicOf('C-1210')!.id, fileOf('PY-0104'), fileOf('C-0108')]).toEqual(['PY-01', 'C-12', 'PY-0104.py', 'C-0108.c']);
});

describe.each(ready)('$id $title', ({ id, language, count }) => {
  it('번호와 글이 빠짐없이 있다', async () => {
    const { parts, mistakes, questions } = await load(id);
    expect(questions).toHaveLength(count); expect(parts.length).toBeGreaterThan(2); expect(mistakes.length).toBeGreaterThan(1);
    const ids = questions.map(question => question.id);
    expect(ids).toEqual([...new Set(ids)].sort());
    for (const question of questions) {
      expect(question.id).toMatch(new RegExp(`^${id}(?!00)\\d\\d$`));
      for (const text of [question.title, question.ask, question.hint, question.explain]) expect(text.trim().length, question.id).toBeGreaterThan(3);
      expect(question.explain.length, question.id).toBeGreaterThan(40);
    }
    for (const part of parts) expect(part.code === undefined, part.title).toBe(part.output === undefined);
  });
  it('설명의 예제가 적힌 대로 출력한다', async () => {
    for (const part of (await load(id)).parts) {
      if (!part.code) continue;
      const result = await runSnippet(language, part.code, part.input);
      clean(result, part.title); expect(sameOutput(result.stdout, part.output!), `${part.title}\n${result.stdout}`).toBe(true);
    }
  }, 60000);
  it('문제의 정답, 고칠 줄과 예시 풀이가 실제 실행과 맞는다', async () => {
    for (const question of (await load(id)).questions) {
      if (question.form === 'output') {
        const result = await runSnippet(language, question.code, question.input);
        clean(result, question.id); expect(sameOutput(result.stdout, question.output), `${question.id}\n${result.stdout}`).toBe(true);
      } else if (question.form === 'blank') {
        expect(question.answers).toHaveLength(blankCount(question.code)); expect(question.variants.length, question.id).toBeGreaterThan(0);
        for (const other of question.variants) if ('from' in other) expect(question.code.split(other.from), question.id).toHaveLength(2); else expect(other.input, question.id).not.toBe(question.input);
        // 적어 둔 답은 하나씩 모두 실행해 본다.
        for (const answers of question.answers.flatMap((list, at) => list.map(answer => question.answers.map((other, i) => i === at ? answer : other[0])))) for (const run of blankRuns(question, answers)) {
          const result = await runSnippet(language, run.code, run.stdin);
          clean(result, question.id); expect(sameOutput(result.stdout, run.output), `${question.id} ${answers}\n${result.stdout}`).toBe(true);
        }
      } else if (question.form === 'bug') {
        const before = await runSnippet(language, question.code, question.input), after = await runSnippet(language, question.fixed, question.input);
        if ('output' in question.actual) { expect(before.ok, question.id).toBe(true); expect(sameOutput(before.stdout, question.actual.output), `${question.id}\n${before.stdout}`).toBe(true); expect(sameOutput(before.stdout, question.output)).toBe(false); }
        else { expect(before.ok, question.id).toBe(false); expect(before.stderr + before.compileOutput, question.id).toContain(question.actual.error); }
        clean(after, question.id); expect(sameOutput(after.stdout, question.output), `${question.id}\n${after.stdout}`).toBe(true);
        const [old, now] = [question.code.split('\n'), question.fixed.split('\n')];
        for (const line of question.lines) expect(old[line - 1]?.trim(), question.id).toBeTruthy();
        expect(now).toHaveLength(old.length);
        const changed = now.flatMap((line, i) => line === old[i] ? [] : [i + 1]);
        expect(changed.length, question.id).toBeGreaterThan(0); for (const line of changed) expect(question.lines, question.id).toContain(line);
      } else {
        expect(question.tests.length, question.id).toBeGreaterThan(3);
        let untouched = 0;
        for (const run of writeRuns(question, question.solution)) {
          const result = await runSnippet(language, run.code, run.stdin);
          clean(result, question.id); expect(sameOutput(result.stdout, run.output), `${question.id} ${run.stdin}\n${result.stdout}`).toBe(true);
          const start = await runSnippet(language, question.starter, run.stdin);
          untouched += Number(start.ok && sameOutput(start.stdout, run.output));
        }
        expect(untouched, question.id + ' 시작 코드만으로 모두 통과하면 안 된다').toBeLessThan(question.tests.length);
      }
    }
  }, 120000);
});

it('빈칸에 결과를 외워 적은 답은 값을 바꾼 실행에서 걸러진다', async () => {
  const blank = (await load('PY-01')).questions.find(question => question.form === 'blank')!;
  if (blank.form !== 'blank') throw new Error();
  const cheat = { ...blank, code: 'count = "12"\ntotal = [[1]]\nprint(total)' };
  const outputs = await Promise.resolve(blankRuns(cheat, ['15'])).then(async runs => { const list = []; for (const run of runs) list.push(sameOutput((await runSnippet('python', run.code)).stdout, run.output)); return list; });
  expect(outputs).toEqual([true, false]);
  expect(fillBlanks('[[1]] + [[2]] + [[1]]', ['a', 'b'])).toBe('a + b + a');
});
