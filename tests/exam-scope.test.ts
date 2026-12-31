import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { csTopics } from '../src/learning/cs/subjects';
import { grammarTopics } from '../src/learning/grammar/topics';
import { askedFrom, askedTo, examScopes, isAsked, kindOf, scopeOf, shapeNames, shapesOf, yearsOf } from '../src/learning/examScope';

const ids = [...ALL_LEARNING_TOPICS, ...csTopics, ...grammarTopics].map(({ id }) => id);
describe('임용 표시의 자료', () => {
  it('모든 주제에 하나씩 있고 없는 주제는 적지 않는다', () => expect(Object.keys(examScopes).sort()).toEqual([...ids].sort()));
  it.each(ids)('%s의 표시가 온전하다', id => {
    const scope = scopeOf(id)!, years = scope.asked.map(({ year }) => year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    for (const { year, what, shapes } of scope.asked) {
      expect(year).toBeGreaterThanOrEqual(askedFrom); expect(year).toBeLessThanOrEqual(askedTo);
      expect(what.length).toBeGreaterThan(5); expect(what.length).toBeLessThan(45); expect(what).not.toMatch(/[.㉠㉡<>]$/);
      expect(shapes.length).toBeGreaterThan(0); expect(new Set(shapes).size).toBe(shapes.length);
    }
    expect(new Set(scope.asked.map(({ year, what }) => year + what)).size).toBe(years.length);
    // 시험에 나왔다면 평가 요소도 적는다. Python은 평가 요소에 없다.
    if (years.length && !id.startsWith('PY-')) expect(scope.element).toBeTruthy();
    if (scope.note) expect(scope.note).toMatch(/니다\.$/);
  });
  it('평가 요소와 기출에 모두 없는 주제와 바탕이 되는 주제', () => expect(ids.filter(id => kindOf(scopeOf(id)!) === 'extra').concat(ids.filter(id => kindOf(scopeOf(id)!) === 'base'))).toEqual(['ds-deque', 'PY-10', 'PY-11', 'PY-01', 'PY-02']));
  it('평가 요소에는 있지만 나오지 않은 주제를 가른다', () => {
    expect(ids.filter(id => kindOf(scopeOf(id)!) === 'listed')).toEqual(['ds-list-application', 'ds-stack', 'algo-linear-search', 'algo-insertion-sort', 'algo-bfs', 'algo-dijkstra', 'algo-floyd-warshall', 'algo-backtracking', 'algo-branch-and-bound', 'NW-01', 'DB-06', 'AI-01', 'AI-02', 'AI-05', 'SE-01', 'SE-08', 'SE-03', 'SE-04', 'SE-05', 'SE-07', 'DM-01', 'DM-02', 'DM-03', 'DM-04', 'DM-05', 'DM-06', 'DM-08', 'IE-01', 'PL-01', 'PL-02', 'PL-03', 'PL-04', 'PL-07', 'SP-01', 'SP-02', 'SP-04', 'C-14']);
    expect(ids.filter(isAsked)).toHaveLength(ids.length - 42);
  });
  it('학년도와 나온 모양은 겹치지 않게 모은다', () => {
    const array = scopeOf('ds-array')!;
    expect(yearsOf(array)).toEqual([2024, 2026]);
    expect(shapesOf(array).map(shape => shapeNames[shape])).toEqual(['빈칸에 코드 쓰기', '실행 결과 쓰기']);
    expect(scopeOf('없는 주제')).toBeUndefined(); expect(isAsked('없는 주제')).toBe(false);
  });
  it('처음 화면에 과목의 내용을 끌어오지 않는다', () => expect(readFileSync('src/learning/examScope.ts', 'utf8')).not.toMatch(/^import/m));
});
