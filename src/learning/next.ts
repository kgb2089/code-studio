import { ALGORITHM_TOPICS, DATA_STRUCTURE_TOPICS } from './index';
import { grammarTopics, languageOf } from './grammar/topics';

export interface NextLesson { field: 'learning' | 'grammar'; id: string; no: number; title: string; /** 묶음이 바뀔 때만 있는 새 묶음의 이름 */ group?: string }
/** 지금 주제를 마치고 배울 주제. 문법, 자료구조, 알고리즘의 차례로 이어진다. */
export function nextLesson(id: string): NextLesson | undefined {
  const grammar = grammarTopics.some(topic => topic.id === id) ? grammarTopics.filter(topic => topic.language === languageOf(id)) : [];
  const groups = [{ field: 'grammar', name: '문법', topics: grammar }, { field: 'learning', name: '자료구조', topics: DATA_STRUCTURE_TOPICS }, { field: 'learning', name: '알고리즘', topics: ALGORITHM_TOPICS }] as const;
  const at = groups.findIndex(group => group.topics.some(topic => topic.id === id));
  if (at < 0) return;
  const { field, topics } = groups[at], no = topics.findIndex(topic => topic.id === id) + 1;
  if (no < topics.length) return { field, id: topics[no].id, no: no + 1, title: topics[no].title };
  const next = groups[at + 1];
  return next && { field: next.field, id: next.topics[0].id, no: 1, title: next.topics[0].title, group: next.name };
}
