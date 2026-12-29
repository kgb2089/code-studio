import { describe, expect, it, vi } from 'vitest';
import { runJavaScript } from '../src/engines/js/runner';
import { allLanguages, languageName } from '../src/engines/languages';
import { checkAsked, languageFrom, repairText } from '../src/learning/ask/check';
import { maxAnswer, readAnswer } from '../src/learning/ask/read';
import { askFormat, mixTopics, noteLimit, requestText, weakTopicIds, type Ask } from '../src/learning/ask/request';
import type { ExamBook } from '../src/learning/exam/records';
import type { RunSnippets } from '../src/learning/exam/grade';
import { getLearningTopicById } from '../src/learning';
import { problemFile, readProblemFile } from '../src/learning/own/exchange';
import { addOwn, blankFields, issuesOf, portableOwn, readOwn, toProblem } from '../src/learning/own/records';
import type { ExecutionResult, Language } from '../src/types/ide';
import { cLockers, jsLockers, lockers, reply, shelves } from './fixtures/aiAnswers';
import { runInput, useInputEngines } from './fixtures/inputRunner';

useInputEngines();
/** 앱의 runSnippets와 같은 차례로 실제 엔진을 쓴다. */
const run: RunSnippets = async (language, snippets, until) => {
  const results: ExecutionResult[] = [];
  for (const [i, { code, stdin }] of snippets.entries()) {
    const result = language === 'javascript' ? { language, executionTimeMs: 1, ...await runJavaScript({ filename: 'main.js', files: { 'main.js': code }, stdin }) } as ExecutionResult : await runInput(language, code, stdin);
    results.push(result); if (until?.(result, i)) break;
  }
  return results;
};
const ask = (more: Partial<Ask> = {}): Ask => ({ topicIds: ['ds-array'], level: '기초', count: 2, language: 'python', note: '', ...more });
const check = (raw: object, language: Language = 'python', topicIds = ['ds-array'], mine = []) => checkAsked(raw as Record<string, unknown>, language, topicIds, '중급', mine, run);

describe('요청문', () => {
  it('고른 것과 지킬 것, 답의 형식을 담는다', () => {
    const text = requestText(ask({ note: '  축구\n이야기로 ' }), ['옥상 정원의 첫 서리']);
    for (const part of ['코딩 연습 문제 2개', '주제: 배열 (Array)', '난이도: 기초.', '풀이 언어: Python', '더 바라는 것: 축구 이야기로', '겹치지 않게 해 주세요: 옥상 정원의 첫 서리', askFormat, '**서로 다른 방법**', '"language": "python"']) expect(text).toContain(part);
    expect(requestText(ask())).not.toMatch(/더 바라는 것|겹치지 않게|undefined/); expect(requestText(ask({ note: '가'.repeat(900) })).match(/가+/g)!.some(part => part.length > noteLimit)).toBe(false);
    for (const language of allLanguages) { const each = requestText(ask({ language })); expect(each).toContain(`${languageName(language)} 코드`); expect(each.length).toBeLessThan(2600); }
    expect(requestText(ask({ topicIds: ['ds-stack', 'ds-queue'] }))).toContain('스택 (Stack), 큐 (Queue). 문제마다 하나씩');
  });
  it('요청문을 그대로 붙여넣어도 본보기를 문제로 읽지 않는다', () => {
    expect(() => readAnswer(requestText(ask()))).toThrow('문제를 찾지 못했습니다'); expect(readAnswer(requestText(ask()) + reply('python', shelves)).problems).toHaveLength(1);
  });
  it('시험과 복습에서 틀린 채로 남은 주제를 많이 틀린 것부터 찾는다', () => {
    const exams = { version: 1, count: 1, results: [{ no: 1, startedAt: 1, minutes: 20, usedMs: 1, timeUp: false, pauses: 0, language: 'python', items: [{ id: 'CS-101', passed: 1, total: 3 }, { id: 'DS-0501', passed: 3, total: 3 }] }] } as unknown as ExamBook;
    const cards = { 'bank:DS-0605': { step: 0, wrong: 1, at: 1 }, 'bank:DS-0604': { step: 1, wrong: 2, at: 1 }, 'bank:AL-0101': { step: 2, wrong: 1, at: 1 }, 'grammar:PY-0101': { step: 0, wrong: 4, at: 1 }, 'bank:MY-0001': { step: 0, wrong: 1, at: 1 } }, own = addOwn(undefined, [{ ...blankFields(), title: '내 것', topicId: 'algo-dp' }]).book!.problems;
    expect(weakTopicIds(exams, { version: 1, size: 5, cards }, own)).toEqual(['ds-queue', 'ds-array', 'algo-dp']); expect(weakTopicIds()).toEqual([]);
  });
  it('섞을 때는 서로 다른 주제를 고른다', () => { for (const random of [() => 0, () => 0.999, Math.random]) { const ids = mixTopics(5, random); expect(new Set(ids).size).toBe(5); expect(ids.every(getLearningTopicById)).toBe(true); } });
});

describe('AI의 답 읽기', () => {
  const one = JSON.stringify(shelves);
  it('앞뒤의 말, 코드 블록과 여러 모양을 읽는다', () => {
    expect(readAnswer(reply('python', shelves, lockers))).toEqual({ problems: [shelves, lockers], language: 'python', cut: false });
    expect(readAnswer(`\ufeff${one}`).problems).toEqual([shelves]); expect(readAnswer(`[${one},${one}]`).problems).toHaveLength(2); expect(readAnswer('첫째\n```json\n' + one + '\n```\n둘째\n```\n' + JSON.stringify(lockers) + '\n```').problems).toEqual([shelves, lockers]);
  });
  it('흔한 흠은 고쳐 읽는다', () => {
    const tidy = { title: '제목', statement: '한 줄\n두 줄', answer: "print('a\\d')", hint: '"따옴표"' };
    expect(readAnswer(`{"title":"제목","statement":"한 줄\n두 줄","answer":"print(\\'a\\d\\')","hint":"\\"따옴표\\"",}`).problems).toEqual([tidy]); expect(readAnswer('{“title”:“제목”,“statement”:“지문 "하나"”,“tests”:[{“input”:“1”,},],}').problems).toEqual([{ title: '제목', statement: '지문 "하나"', tests: [{ input: '1' }] }]);
  });
  it('끊긴 답에서는 온전한 문제만 꺼낸다', () => {
    const whole = reply('c', cLockers, shelves), at = whole.indexOf('빈 화분 사이') + 200; expect(readAnswer(whole.slice(0, at))).toMatchObject({ problems: [cLockers], language: 'c', cut: true });
    expect(() => readAnswer(whole.slice(0, 300))).toThrow('중간에서 끊겼습니다');
  });
  it('문제가 없으면 무엇을 할지 알려 준다', () => {
    expect(() => readAnswer(' \n')).toThrow('붙여넣으세요'); expect(() => readAnswer('죄송하지만 [어렵습니다] {그렇죠}')).toThrow('문제를 찾지 못했습니다'); expect(() => readAnswer('{"format":"code-studio-ai-v1","problems":[{"title":"가" "statement":"나"}]}')).toThrow('형식이 깨져'); expect(() => readAnswer('가'.repeat(maxAnswer + 1))).toThrow('너무 깁니다');
    expect(() => readAnswer(problemFile(addOwn(undefined, [{ ...blankFields(), title: '두 배', statement: '두 배', samples: [{ input: '1', output: '2' }] }]).book!.problems, false).text)).toThrow('파일에서 받기');
    const start = performance.now(); expect(() => readAnswer('{"'.repeat(3000))).toThrow(); expect(performance.now() - start).toBeLessThan(3000);
  });
});

describe('풀이 두 개로 검사', () => {
  it.each([['python', shelves, 'ds-array'], ['c', cLockers, 'algo-binary-search'], ['javascript', jsLockers, 'algo-binary-search']] as const)('%s 문제를 실제로 실행해 출력을 채운다', async (language, raw, topicId) => {
    const result = (await check(raw, language, ['ds-stack', 'ds-queue']))!; expect(result.reason).toBeUndefined(); const { fields } = result; expect(issuesOf(fields!)).toEqual([]);
    expect(fields).toMatchObject({ title: raw.title, level: '기초', topicId, from: 'ai', samples: raw.samples, answers: { [language]: raw.answer } }); expect(Object.keys(fields!.answers)).toEqual([language]);
    if (raw === shelves) expect(fields!.hidden.map(test => test.output)).toEqual(['1', '0', '5', '3', '4', '1', '2']); // 예시와 같은 입력은 뺀다.
    else expect(fields!.hidden.map(test => test.output)).toEqual(['-1', '1', '1', '4']);
  });
  const bad: [string, object, string][] = [
    ['답이 다름', { ...shelves, check: shelves.check.replace('range(i, n)', 'range(i, n - 1)') }, '두 풀이의 답이 예시 1에서 다릅니다.'],
    ['예시가 틀림', { ...shelves, samples: [{ input: '3\n0 0 1', output: '1' }] }, '예시 1에 적힌 답이 실행한 결과와 다릅니다.'],
    ['같은 코드', { ...shelves, check: '# 다른 풀이\n' + shelves.answer.replace('  # 꽃을 만나면 처음부터 센다', '') }, '두 풀이가 같은 코드입니다.'],
    ['풀이 하나', { ...shelves, check: undefined }, '풀이가 두 개 있어야 합니다.'],
    ['실행 오류', { ...shelves, answer: shelves.answer.replace('input().split()', 'inputs().split()') }, '첫 번째 풀이가 예시 1에서 실행하다가 오류가 났습니다.'],
    ['테스트 부족', { ...shelves, tests: shelves.tests.slice(0, 1).concat(shelves.tests[0], shelves.tests[7]) }, '숨겨진 테스트가 1개입니다.'],
    ['답이 하나뿐', { ...shelves, samples: [{ input: '1\n0' }], tests: ['2\n0 1', '3\n1 0 1', '4\n0 1 1 1'].map(input => ({ label: '', input })) }, '모든 테스트의 답이 같습니다.'],
    ['출력 없음', { ...shelves, answer: 'n = input()\n' }, '첫 번째 풀이가 예시 1에서 아무것도 출력하지 않았습니다.'],
    ['지문 없음', { ...shelves, statement: ' ' }, '지문이 없습니다.'], ['예시 없음', { ...shelves, samples: [] }, '예시가 없습니다.'], ['빈 문제', {}, '지문이 없습니다.'], ['긴 지문', { ...shelves, statement: '가'.repeat(5001) }, '지문은 5,000자까지'],
  ];
  it.each(bad)('받지 않는다 · %s', async (_, raw, reason) => { const result = (await check(raw))!; expect(result.fields).toBeUndefined(); expect(result.reason).toContain(reason); });
  it('문제 풀이에 필요 없는 것을 쓰는 Python 코드는 실행하지 않는다', async () => {
    const never = vi.fn(run);
    for (const [line, name] of [['import js', 'js'], ['from js import fetch', 'js'], ['import sys, os', 'os'], ['x = 1; import pyodide.http as h', 'pyodide'], ['if 1: import socket', 'socket'], ['open("a").read()', 'open'], ['eval("1")', 'eval'], ['m = __import__("js")', '__import__'], ['sys.modules["js"]', 'sys.modules']]) {
      const result = await checkAsked({ ...shelves, answer: line + '\n' + shelves.answer }, 'python', [], '입문', [], never); expect(result!.reason, line).toBe(`풀이에 쓸 수 없는 것이 있습니다 (${name}).`);
    }
    expect(never).not.toHaveBeenCalled();
    const fine = await check({ ...shelves, answer: 'import sys\nfrom collections import deque, Counter\nimport heapq as h, math\nimportant = 1  # import os\nopened = []\n' + shelves.answer }); expect(fine!.reason).toBeUndefined();
  });
  it('멈추면 끝나지 않은 것으로 돌려준다', async () => {
    expect(await checkAsked(shelves, 'python', [], '입문', [], async () => undefined)).toBeUndefined(); expect(await checkAsked(shelves, 'python', [], '입문', [], async (language, snippets) => (await run(language, snippets.slice(0, 2)))!)).toBeUndefined();
  });
  it('줄의 목록으로 온 글과 빠진 항목을 채우고, 있던 문제를 알아본다', async () => {
    const { topic: _, level: _l, ...rest } = shelves, result = (await check({ ...rest, answer: shelves.answer.split('\n'), samples: [{ input: [7, '1 0 0 1 0 0 0'], output: 3 }] }))!; expect(result.fields).toMatchObject({ level: '중급', topicId: 'ds-array' });
    const book = addOwn(undefined, [result.fields!]).book!; expect((await checkAsked({ ...rest, answer: shelves.answer, samples: [shelves.samples[0]] }, 'python', ['ds-array'], '중급', book.problems, run))!.same).toBe('MY-0001');
  });
  it('주제의 이름이 겹치면 긴 것을, 모르는 이름이면 요청한 것을 쓴다', async () => {
    const topic = async (name: unknown, ids: string[]) => (await check({ ...shelves, topic: name }, 'python', ids))!.fields!.topicId;
    expect(await topic('원형 큐', ['ds-array'])).toBe('ds-circular-queue'); expect(await topic('algo-bfs', [])).toBe('algo-bfs'); expect(await topic('구현', ['ds-array'])).toBe('ds-array'); expect(await topic('구현', ['ds-array', 'ds-queue'])).toBeUndefined();
  });
  it('언어의 다른 이름을 읽는다', () => { expect(['Python', 'py', 'C17', 'JS', 'java', 'constructor', 3].map(name => languageFrom(name, 'c'))).toEqual(['python', 'python', 'c', 'javascript', 'c', 'c', 'c']); });
  it('고쳐 달라는 글에 까닭과 입력, 두 답을 적는다', async () => {
    const text = repairText([(await check(bad[0][1]))!, (await check(bad[1][1]))!], 'python'); for (const part of ['## 1. 빈 화분 사이', '두 풀이의 답이 예시 1에서 다릅니다.', '7\n1 0 0 1 0 0 0', '첫 번째 풀이의 답:\n```\n3', '두 번째 풀이의 답:\n```\n2', '## 2.', '예시에 적힌 답:\n```\n1', '실행한 결과:\n```\n2']) expect(text).toContain(part);
  });
});

describe('저장', () => {
  it('AI가 만든 문제라는 표시를 저장, 백업과 문제 파일에 남긴다', async () => {
    const { fields } = (await check(shelves))!, book = addOwn(undefined, [fields!], 5).book!; expect(readOwn(JSON.parse(JSON.stringify(portableOwn(book))), true)).toEqual(book); expect(toProblem(book.problems[0]).own!.from).toBe('ai');
    expect(readProblemFile(problemFile(book.problems, true).text, [])[0].fields).toEqual(fields); expect(readOwn({ ...book, problems: [{ ...book.problems[0], from: '다른 것' }] })!.problems[0]).not.toHaveProperty('from');
  });
});
