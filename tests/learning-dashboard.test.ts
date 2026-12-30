import { expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { learningSummary } from '../src/learning/dashboard';
import { activityIds, emptyProgress, recordProgress, resetProgress, type LearningProgress } from '../src/learning/progress';

function advance(state: LearningProgress, id: string, time: number, count: number) {
  const input = ALL_LEARNING_TOPICS.find(t => t.id === id)!.defaultInput;
  const position = { input, language: 'python' as const, step: 0 };
  let next = recordProgress(state, id, position, undefined, time);
  for (const [i, key] of activityIds.slice(0,count).entries()) {
    next = recordProgress(next, id, position, key, time + i);
  }
  return next;
}

it.each(ALL_LEARNING_TOPICS)('$id · 방문부터 세 항목 완료, 복습과 취소까지 집계한다', topic => {
  for (let n = 0; n <= 3; n++) {
    const state = advance(emptyProgress, topic.id, 100, n);
    const before = JSON.stringify(state);
    const summary = learningSummary(state);
    expect(summary.recent.map(row => row.id)).toEqual([topic.id]);
    expect(summary.remainingCount).toBe(102 - n);
    expect(summary.done).toBe(n);
    expect(summary.completed).toHaveLength(n === 3 ? 1 : 0);
    if (n < 3) {
      expect(summary.unfinished[0]).toMatchObject({id: topic.id, remaining: activityIds.slice(n)});
    } else {
      const reviewed = advance(state, topic.id, 500, 0);
      expect(learningSummary(reviewed).completed[0].completedAt).toBe(102);
      const undone = advance(reviewed, topic.id, 600, 1);
      expect(learningSummary(undone).completed).toHaveLength(0);
      expect(learningSummary(undone).unfinished[0].remaining).toEqual(['steps']);
    }
    expect(JSON.stringify(state)).toBe(before);
  }
});

it.each([['all', 34], ['data-structure', 14], ['algorithm', 20]] as const)(
  '%s · 미방문과 전부 완료, 초기화', (scope, count) => {
    const empty = learningSummary(emptyProgress, scope);
    expect(empty).toMatchObject({ topicCount: count, remainingCount: count * 3, total: count * 3, done: 0, recent: [], completed: [] });
    expect(empty.unfinished).toHaveLength(count);
    const state = ALL_LEARNING_TOPICS.reduce((p,t,i) => advance(p,t.id,100+i*5,3),emptyProgress);
    const full = learningSummary(state,scope);
    expect(full).toMatchObject({ done: count * 3, remainingCount: 0, unfinished: [] });
    expect(full.completed).toHaveLength(count);
    expect(full.recent).toHaveLength(3);
    expect(learningSummary(resetProgress(state),scope)).toEqual(empty);
  });

it('분야별 최근 3개, 주제 완료 날짜와 마지막 복습 순서를 구분한다', () => {
  let state = advance(emptyProgress,'ds-array',10,3);
  state = advance(state,'algo-recursion',20,3);
  state = advance(state,'ds-stack',30,2);
  state = advance(state,'algo-dp',40,1);
  state = advance(state,'ds-array',50,0);
  const summary = learningSummary(state);
  expect(summary.recent.map(r => r.id)).toEqual(['ds-array','algo-dp','ds-stack']);
  expect(summary.completed.map(r => r.id)).toEqual(['algo-recursion','ds-array']);
  expect(learningSummary(state,'algorithm').recent.map(r => r.id)).toEqual(['algo-dp','algo-recursion']);
  expect(learningSummary(state,'data-structure').remainingCount).toBe(37);
  expect(learningSummary(resetProgress(state,'ds-array')).remainingCount).toBe(96);
});

it('같은 시각에는 마지막 선택을 우선하고 같은 주제를 중복으로 세지 않는다', () => {
  const state = advance(advance(emptyProgress,'ds-array',100,0),'ds-stack',100,0);
  expect(learningSummary(state).recent.map(r=>r.id)).toEqual(['ds-stack','ds-array']);
  expect(learningSummary(advance(state,'ds-stack',101,0)).recent).toHaveLength(2);
});

it('기록에만 남은 주제는 합계와 최근 학습에서 제외한다', () => {
  const state = advance(emptyProgress,'ds-string',100,3);
  const stale = { ...state, topics: { 'removed': state.topics['ds-string'] } };
  expect(learningSummary(stale)).toEqual(learningSummary(emptyProgress));
});
