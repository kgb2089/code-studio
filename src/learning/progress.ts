import { inputRules } from './moreDesigns';
import type { StudyLanguage as Language } from '../types/ide';
import { getLearningTopicById, generateLearningSteps } from './index';
import { graphInput, isTraversal } from './graphComparison';
import { parseBag } from './knapsack';
import { recursionInput } from './recursion';
import { sortInput } from './sortComparison';

export const activities = { steps: '단계 실습', code: '예제 코드', practice: '연습 문제' } as const;
export type Activity = keyof typeof activities;
export const activityIds = Object.keys(activities) as Activity[];
export const maxProgressInput = 1024;

export interface Position {
  input: string;
  step: number;
  language: Language;
  original?: string;
  descending?: boolean;
  goal?: number;
}
export interface TopicProgress extends Position {
  updatedAt: number;
  completed: Partial<Record<Activity, number>>;
}
export interface LearningProgress {
  version: 1;
  lastTopicId?: string;
  topics: Record<string, TopicProgress>;
}

export const emptyProgress: LearningProgress = { version: 1, topics: {} };

export function progressLabel(item?: TopicProgress) {
  if (!item) return '';
  const count = Object.keys(item.completed).length;
  return count === activityIds.length ? '완료' : count ? count + '/' + activityIds.length : '진행 중';
}

export function recordProgress(previous: LearningProgress, id: string, position: Position,
  toggle?: Activity, now = Date.now()): LearningProgress {
  const old = previous.topics[id];
  const completed = { ...old?.completed };
  if (toggle) {
    if (completed[toggle]) delete completed[toggle];
    else completed[toggle] = now;
  }
  const item = { ...position, updatedAt: now, completed };
  return { version: 1, lastTopicId: id, topics: { ...previous.topics, [id]: item } };
}

export function resetProgress(previous: LearningProgress, id?: string): LearningProgress {
  if (!id) return emptyProgress;
  const topics = { ...previous.topics };
  delete topics[id];
  const [lastTopicId] = Object.keys(topics).sort((a, b) => topics[b].updatedAt - topics[a].updatedAt);
  return lastTopicId ? { version: 1, topics, lastTopicId } : emptyProgress;
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function time(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000;
}

// 백업의 임의 필드를 세션에 전파하지 않는다. 단계 수는 입력으로 다시 계산한다.
function readTopic(id: string, value: unknown): TopicProgress | undefined {
  const topic = getLearningTopicById(id);
  if (!topic || !object(value)) return;
  const { input, step, language, original, descending, goal, updatedAt, completed } = value;
  if (typeof input !== 'string' || input.length > maxProgressInput || /[\r\n]/.test(input)
    || typeof step !== 'number' || !Number.isSafeInteger(step) || step < 0
    || (language !== 'python' && language !== 'c') || !time(updatedAt) || !object(completed)) return;
  const item: TopicProgress = { input, step, language, updatedAt, completed: {} };
  for (const [key, date] of Object.entries(completed)) {
    if (!activityIds.includes(key as Activity) || !time(date)) return;
    item.completed[key as Activity] = date;
  }
  if (topic.visualKind === 'bars' && !sortInput(input)) return;
  if (original !== undefined) {
    if (topic.visualKind !== 'bars' || typeof original !== 'string'
      || original.length > maxProgressInput || !sortInput(original)) return;
    item.original = original;
  }
  if (isTraversal(id)) {
    const graph = graphInput(input);
    if (!graph || (descending !== undefined && typeof descending !== 'boolean')) return;
    if (descending !== undefined) item.descending = descending;
    if (goal !== undefined) {
      if (typeof goal !== 'number' || !graph.neighbors.has(goal)) return;
      item.goal = goal;
    }
  } else if (goal !== undefined || descending !== undefined) return;
  const rule = inputRules[topic.visualKind];
  if (rule && !rule.read(input)) return;
  if (topic.visualKind === 'recursion' && !recursionInput(input)) return;
  if (topic.visualKind === 'dp-table' && !parseBag(input)) return;
  try {
    item.step = Math.min(step, generateLearningSteps(id, input).length - 1);
  } catch {
    return;
  }
  return item;
}

// 기기 사본에서는 정상 주제를 살리고, 전체 복원에서는 손상된 자료로 교체하기 전에 중단한다.
export function readProgress(raw: unknown, strict = false): LearningProgress {
  if (raw === undefined) return emptyProgress;
  function invalid() {
    if (strict) throw new Error('백업의 학습 진도와 완료 기록을 확인하세요.');
  }
  if (!object(raw) || raw.version !== 1 || !object(raw.topics)) {
    invalid();
    return emptyProgress;
  }
  const topics: LearningProgress['topics'] = {};
  for (const [id, value] of Object.entries(raw.topics)) {
    const item = readTopic(id, value);
    if (item) topics[id] = item;
    else invalid();
  }
  const ids = Object.keys(topics);
  if (!ids.length && raw.lastTopicId === undefined) return emptyProgress;
  const lastTopicId = raw.lastTopicId;
  if (typeof lastTopicId !== 'string' || !ids.includes(lastTopicId)) {
    invalid();
    if (!ids.length) return emptyProgress;
    return { version: 1, topics, lastTopicId: ids.sort((a, b) => topics[b].updatedAt - topics[a].updatedAt)[0] };
  }
  return { version: 1, topics, lastTopicId };
}
