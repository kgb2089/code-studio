import { describe, expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS, generateLearningSteps, getLearningTopicById } from '../src/learning';
import { guideLoaders } from '../src/learning/guides';
import { stepState } from './fixtures/stepState';

// 주제를 더하면 이 파일이 저절로 함께 검사한다. 설명에 적은 상태는 단계 그림의 자료와 같아야 한다.
const ids = Object.keys(guideLoaders);
const load = async (id: string) => (await guideLoaders[id]()).default;

it('자료구조 14개 주제에 모두 있고, 앱에 있는 주제만 적는다', () => {
  expect(ids).toEqual(ALL_LEARNING_TOPICS.map(topic => topic.id).slice(0, ids.length)); expect(ids.length).toBeGreaterThanOrEqual(14);
});

describe.each(ids)('%s', id => {
  it('설명, 용어, 비교, 실수와 확인 문제가 빠짐없이 있다', async () => {
    const { easy, walk, terms, compare, mistakes, checks } = await load(id);
    expect(easy.text).toHaveLength(2); for (const text of [...easy.text, walk.intro, walk.result]) expect(text.length, text).toBeGreaterThan(30);
    expect(walk.rows.length).toBeGreaterThan(2); expect(terms.length).toBeGreaterThan(3); expect(compare.length).toBeGreaterThan(1); expect(mistakes).toHaveLength(3); expect(checks).toHaveLength(3);
    for (const list of [terms.map(item => item.word), compare.map(item => item.other), mistakes.map(item => item.wrong), checks.map(item => item.ask)]) expect(new Set(list).size).toBe(list.length);
    for (const { topic } of compare) if (topic) { expect(getLearningTopicById(topic), topic).toBeDefined(); expect(topic).not.toBe(id); }
    expect(compare.some(item => item.topic)).toBe(true);
    // 정답이 늘 같은 자리에 있지 않다.
    for (const { choices, answer, why } of checks) { expect(choices).toHaveLength(3); expect(new Set(choices).size).toBe(3); expect([0, 1, 2]).toContain(answer); expect(why.length).toBeGreaterThan(15); }
    expect(new Set(checks.map(check => check.answer)).size).toBeGreaterThan(1);
  });
  it('따라가기와 확인 문제에 적은 상태가 단계 그림과 같다', async () => {
    const { walk, checks } = await load(id), steps = walk.rows.map(([step]) => step);
    expect(steps).toEqual([...new Set(steps)].sort((a, b) => a - b));
    expect(steps.at(-1)! + 2, '끝까지 따라간다').toBeGreaterThanOrEqual(generateLearningSteps(id, walk.input).length);
    for (const [step, , state] of walk.rows) expect(stepState(id, walk.input, step), `${walk.input} ${step}단계`).toBe(state);
    const shown = checks.flatMap(check => check.show ?? []); expect(shown.length).toBeGreaterThan(0);
    for (const { input, step, state } of shown) expect(stepState(id, input, step), input).toBe(state);
  });
});
