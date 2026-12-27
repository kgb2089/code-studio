import { describe, expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { efficiencies, efficiencyOf, rivalsOf } from '../src/learning/efficiency';
import { expectedLines, growths } from '../src/learning/efficiency/types';
import { compareSorts } from '../src/learning/sortComparison';
import { sortInputOf } from '../src/learning/efficiency/sorts';
import { runCode, useLabEngines } from './fixtures/labRunner';

useLabEngines();
const entries = efficiencies.map(item => [item.title, item] as const);

it('알고리즘 15개 주제가 하나씩 갖춰져 있다', () => {
  expect(efficiencies.map(item => item.topicId).sort()).toEqual(ALL_LEARNING_TOPICS.filter(topic => topic.category === 'algorithm').map(topic => topic.id).sort());
  expect(efficiencyOf('ds-array')).toBeUndefined();
});

describe.each(entries)('%s', (_, item) => {
  it('설명과 크기, 이론이 빠짐없다', () => {
    expect(item.sizes.length).toBeGreaterThanOrEqual(5); expect([...item.sizes].sort((a, b) => a - b)).toEqual(item.sizes);
    expect(item.variants.length).toBeGreaterThan(1); expect(item.variants.length).toBeLessThanOrEqual(4);
    expect(new Set(item.variants.map(v => v.label)).size).toBe(item.variants.length);
    for (const variant of item.variants) { expect(variant.growth).toHaveLength(item.metrics.length); expect(variant.note.length).toBeGreaterThan(10); }
    for (const metric of item.metrics) expect(metric.what.length).toBeGreaterThan(10);
    expect(item.lesson.length).toBeGreaterThan(1);
  });
  it('커질수록 횟수가 이론과 같은 모양으로 늘어난다', () => {
    for (const variant of item.variants) item.metrics.forEach((metric, k) => {
      const counts = item.sizes.map(n => item.count(variant.id, n)[k]), name = `${variant.label} ${metric.label} ${counts}`;
      expect(counts.every(value => Number.isInteger(value) && value >= 0), name).toBe(true);
      counts.slice(1).forEach((value, i) => expect(value, name).toBeGreaterThanOrEqual(counts[i]));
      const growth = variant.growth[k]; if (!growth) return;
      // 처음과 마지막 크기 사이에서 늘어난 배수를 견준다. 다른 이론보다 고른 이론에 더 가까워야 한다.
      const middle = Math.floor(item.sizes.length / 2) - 1, last = item.sizes.length - 1;
      const seen = Math.log(Math.max(1, counts[last]) / Math.max(1, counts[middle]));
      const gap = (id: keyof typeof growths) => Math.abs(seen - Math.log(growths[id].of(item.sizes[last]) / growths[id].of(item.sizes[middle])));
      expect(gap(growth), name).toBeLessThan(0.45);
      for (const other of ['one', 'line', 'square'] as const) if (other !== growth) expect(gap(growth), `${name} ${other}`).toBeLessThan(gap(other));
    });
  });
  it.each(['python', 'c'] as const)('%s 프로그램이 같은 횟수를 경고 없이 출력한다', async lang => {
    const result = await runCode(lang, item.code(lang));
    expect(result.ok, result.stderr).toBe(true); expect(result.compileOutput ?? '').toBe(''); expect(result.stderr).toBe('');
    expect(result.stdout.trimEnd().split('\n')).toEqual(expectedLines(item));
    expect(result.executionTimeMs).toBeLessThan(5000);
  }, 60000);
});

it('정렬의 비교 횟수가 앞서 만든 정렬 비교 실습과 같다', () => {
  for (const kind of ['shuffled', 'sorted', 'reversed']) for (const n of [8, 12]) {
    const input = sortInputOf(kind, n), rows = compareSorts(input);
    for (const row of rows) expect(efficiencyOf(row.id)!.count(kind, n)[0], row.title + kind).toBe(row.comparisons);
  }
});
it('같은 입력을 쓰는 주제끼리만 견준다', () => {
  expect(rivalsOf(efficiencyOf('algo-merge-sort')!)).toHaveLength(5);
  expect(rivalsOf(efficiencyOf('algo-linear-search')!).map(item => item.title)).toEqual(['이진 탐색']);
  expect(rivalsOf(efficiencyOf('algo-dfs')!).map(item => item.title)).toEqual(['BFS']);
  expect(rivalsOf(efficiencyOf('algo-dp')!)).toEqual([]);
  for (const item of efficiencies) for (const other of rivalsOf(item)) { expect(other.sizes).toEqual(item.sizes); expect(other.variants.map(v => v.id)).toEqual(item.variants.map(v => v.id)); expect(other.metrics.map(m => m.id)).toEqual(item.metrics.map(m => m.id)); }
});
