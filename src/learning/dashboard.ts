import type { LearningCategory } from '../types/learning';
import { ALL_LEARNING_TOPICS } from './index';
import { activityIds, type LearningProgress } from './progress';

export type Scope = 'all' | LearningCategory;

// 기록이 없는 주제에도 남은 실습이 있다. 수치와 목록은 같은 주제 집합으로 계산한다.
export function learningSummary(progress: LearningProgress, scope: Scope = 'all') {
  const rows = ALL_LEARNING_TOPICS
    .filter(topic => scope === 'all' || scope === topic.category)
    .map(({ id, title, category }) => {
      const item = progress.topics[id];
      const remaining = activityIds.filter(key => !item?.completed[key]);
      // 이후 복습을 해도 세 항목을 마지막으로 마친 날짜는 바뀌지 않는다.
      const completedAt = remaining.length ? undefined : Math.max(...activityIds.map(key => item.completed[key]!));
      return { id, title, category, item, remaining, completedAt };
    });
  const recentFirst = (a: typeof rows[number], b: typeof rows[number]) =>
    (b.item?.updatedAt ?? 0) - (a.item?.updatedAt ?? 0)
    || Number(!!b.item && b.id === progress.lastTopicId) - Number(!!a.item && a.id === progress.lastTopicId);
  const recent = rows.filter(row => row.item).sort(recentFirst).slice(0, 3);
  const completed = rows.filter(row => row.completedAt !== undefined)
    .sort((a, b) => b.completedAt! - a.completedAt!);
  const unfinished = rows.filter(row => row.remaining.length).sort(recentFirst);
  const remainingCount = unfinished.reduce((n, row) => n + row.remaining.length, 0);
  const total = rows.length * activityIds.length;
  return { recent, completed, unfinished, topicCount: rows.length, total, remainingCount, done: total - remainingCount };
}
