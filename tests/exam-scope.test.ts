import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { csTopics } from '../src/learning/cs/subjects';
import { grammarTopics } from '../src/learning/grammar/topics';
import { askedFrom, askedTo, examScopes, isAsked, kindOf, oldYears, scopeOf, shapeNames, shapesOf, yearsOf } from '../src/learning/examScope';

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
    expect(ids.filter(id => kindOf(scopeOf(id)!) === 'listed')).toEqual(['ds-list-application', 'algo-linear-search', 'algo-insertion-sort', 'algo-bfs', 'algo-dijkstra', 'algo-floyd-warshall', 'algo-branch-and-bound', 'DM-01', 'DM-02', 'DM-03', 'DM-04', 'DM-05', 'DM-08', 'PL-01', 'PL-03', 'PL-04', 'SP-01', 'SP-02', 'NW-01', 'DB-06', 'SE-08', 'SE-03', 'SE-04', 'SE-05', 'SE-07', 'AI-01', 'AI-02', 'AI-05', 'IE-01', 'C-14']);
    expect(ids.filter(id => kindOf(scopeOf(id)!) === 'old')).toEqual(['ds-stack', 'algo-backtracking', 'DM-06', 'PL-02', 'PL-07', 'SP-04', 'SE-01', 'ED-10']);
    expect(ids.filter(isAsked)).toHaveLength(ids.length - 43);
  });
  it('옛 기출은 따로 적고 세 해의 48문항이 모두 있다', () => {
    const old = ids.flatMap(id => (scopeOf(id)!.old ?? []).map(each => ({ id, ...each })));
    for (const { id, year, what, shapes } of old) { expect(oldYears, id).toContain(year); expect(year).toBeLessThan(askedFrom); expect(what.length).toBeGreaterThan(5); expect(what.length).toBeLessThan(45); expect(what).not.toMatch(/[.㉠㉡<>]$/); expect(shapes.length).toBeGreaterThan(0); expect(scopeOf(id)!.element, id).toBeTruthy(); }
    expect(new Set(old.map(({ id, year, what }) => id + year + what)).size).toBe(old.length);
    // 2017학년도의 그래프와 2016학년도의 static 변수는 두 주제에서 배우므로 두 번 적었다.
    const count = (mine: (id: string) => boolean) => oldYears.map(year => old.filter(each => mine(each.id) && each.year === year).length); expect(count(id => !id.startsWith('ED-'))).toEqual([14, 18 + 1, 16 + 1]);
    // 교과교육 문항은 한 문항이 두세 주제에 걸려 있어 따로 센다.
    expect(count(id => id.startsWith('ED-'))).toEqual([6, 6, 7]);
    for (const id of ids) expect(yearsOf(scopeOf(id)!).every(year => year >= askedFrom), id).toBe(true);
  });
  it('학년도와 나온 모양은 겹치지 않게 모은다', () => {
    const array = scopeOf('ds-array')!;
    expect(yearsOf(array)).toEqual([2024, 2026]);
    expect(shapesOf(array).map(shape => shapeNames[shape])).toEqual(['빈칸에 코드 쓰기', '실행 결과 쓰기']);
    expect(scopeOf('없는 주제')).toBeUndefined(); expect(isAsked('없는 주제')).toBe(false);
  });
  it('처음 화면에 과목의 내용을 끌어오지 않는다', () => expect(readFileSync('src/learning/examScope.ts', 'utf8')).not.toMatch(/^import/m));
});
