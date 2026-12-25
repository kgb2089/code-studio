import { expect, it } from 'vitest';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
import { activityIds, emptyProgress, maxProgressInput, progressLabel, readProgress, recordProgress,
  resetProgress, type Position } from '../src/learning/progress';

const start: Position = { input: '3, 1, 2', step: 1, language: 'c' };
const id = 'algo-bubble-sort';
const first = recordProgress(emptyProgress, id, start, 'steps', 10);
const both = recordProgress(first, 'ds-string', { input: 'ABCDE', step: 2, language: 'python' }, 'practice', 20);

it.each(ALL_LEARNING_TOPICS)('$id 마지막 단계까지 이동해도 자동 완료하지 않고 세 실습을 직접 표시한다', topic => {
  const input = topic.defaultInput;
  const position = { ...start, input, step: generateLearningSteps(topic.id, input).length - 1 };
  let state = recordProgress(emptyProgress, topic.id, position);
  expect(progressLabel(state.topics[topic.id])).toBe('진행 중');
  for (const key of activityIds) state = recordProgress(state, topic.id, position, key, 15);
  expect(progressLabel(state.topics[topic.id])).toBe('완료');
  expect(readProgress(JSON.parse(JSON.stringify(state)), true)).toEqual(state);
  const undone = recordProgress(state, topic.id, { ...position, step: 0 }, 'code', 25);
  expect(progressLabel(undone.topics[topic.id])).toBe('2/3');
  expect(undone.topics[topic.id].completed).toEqual({ steps: 15, practice: 15 });
  expect(state.topics[topic.id].completed.code).toBe(15);
});

it('재방문과 초기화는 다른 주제의 시각과 실습을 건드리지 않는다', () => {
  const next = recordProgress(both, id, { ...start, step: 2 }, undefined, 30);
  expect(next.lastTopicId).toBe(id);
  expect(next.topics[id].completed.steps).toBe(10);
  expect(next.topics['ds-string']).toBe(both.topics['ds-string']);
  expect(resetProgress(next, id).lastTopicId).toBe('ds-string');
  expect(resetProgress(both, 'ds-string')).toEqual(first);
  expect(resetProgress(first, id)).toEqual(emptyProgress);
  expect(resetProgress(both)).toEqual(emptyProgress);
  expect(first.topics[id].step).toBe(1);
});

it('기기 사본은 손상된 항목을 제외하고 최근 정상 주제를 찾는다', () => {
  const damaged = { ...both, topics: { ...both.topics, 'ds-string': null } };
  expect(readProgress(damaged)).toEqual(first);
  expect(readProgress(undefined)).toEqual(emptyProgress);
  expect(readProgress({ version: 2 })).toEqual(emptyProgress);
});
it('단계 수가 줄면 마지막 단계로 한정하고 예측 답과 임의 속성은 복원하지 않는다', () => {
  const raw = { ...first, topics: { [id]: { ...first.topics[id], step: 999999, answer: '비밀' } } };
  const item = readProgress(raw, true).topics[id];
  expect(item.step).toBe(generateLearningSteps(id, start.input).length - 1);
  expect(item).not.toHaveProperty('answer');
});

it.each([
  ['누락된 버전', {}], ['미지원 버전', { ...both, version: 2 }], ['배열', { ...both, topics: [] }],
  ['최근 주제 불일치', { ...first, lastTopicId: 'ds-array' }],
  ['알 수 없는 주제', { ...first, topics: { constructor: first.topics[id] } }],
  ['특수 속성', JSON.parse('{"version":1,"topics":{"__proto__":{}}}')],
])('전체 복원은 손상된 구조를 거부한다 · %s', (_, raw) => {
  expect(() => readProgress(raw, true)).toThrow('학습 진도');
});

it.each([
  ['음수', { step: -1 }], ['소수', { step: 1.1 }], ['숫자 문자열', { step: '2' }],
  ['언어', { language: 'cpp' }], ['시각', { updatedAt: Infinity }], ['날짜 범위', { updatedAt: 9e15 }],
  ['답 저장', { completed: { answer: 1 } }], ['완료 시각', { completed: { code: false } }],
  ['배열', { completed: [] }], ['빈 입력', { input: '' }], ['줄바꿈', { input: '1\n2' }],
  ['길이 제한', { input: ' '.repeat(maxProgressInput) + '1' }], ['원래 순서', { original: 'x' }],
  ['그래프 외 목표', { goal: 3 }],
])('잘못된 위치와 완료 항목을 거부한다 · %s', (_, patch) => {
  const raw = { ...first, topics: { [id]: { ...first.topics[id], ...patch } } };
  expect(() => readProgress(raw, true)).toThrow('학습 진도');
  expect(readProgress(raw)).toEqual(emptyProgress);
});

it.each([
  ['algo-dfs', '0-1', { goal: 5 }], ['algo-bfs', '0-1', { descending: 1 }],
  ['algo-bfs', 'bad', {}], ['algo-dp', 'bad', {}], ['algo-recursion', 'fib 100', {}],
  ['algo-backtracking', '4.5', {}], ['ds-hash-table', 'size 5 | 1.5', {}],
] as const)('시뮬레이션에 적용할 수 없는 입력은 복원 전에 거부 · %s %s %j', (key, input, extra) => {
  const raw = recordProgress(emptyProgress, key, { ...start, input, ...extra } as Position);
  expect(() => readProgress(raw, true)).toThrow('학습 진도');
});
