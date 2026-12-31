import { ALGORITHM_TOPICS as algorithms } from './algorithms';
import { DATA_STRUCTURE_TOPICS as structures } from './dataStructures';
import type { LearningTopic } from '../types/learning';

export { generateLearningSteps } from './generators';

/**
 * 배우는 차례. 앞의 것을 알아야 뒤의 것을 읽을 수 있게 놓는다. 번호와 기록은 차례와 상관없다.
 * 힙은 이진 트리 뒤에, 재귀는 병합 정렬과 퀵 정렬 앞에 둔다.
 */
const structureOrder = ['array', 'string', 'linked-list', 'doubly-linked-list', 'list-application', 'stack', 'queue', 'circular-queue', 'deque', 'hash-table', 'binary-tree', 'bst', 'heap', 'graph'];
const algorithmOrder = ['linear-search', 'binary-search', 'bubble-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'recursion', 'merge-sort', 'quick-sort', 'heap-sort', 'radix-sort', 'dfs', 'bfs', 'backtracking', 'greedy', 'huffman', 'dijkstra', 'dp', 'floyd-warshall', 'branch-and-bound'];
const inOrder = (topics: LearningTopic[], prefix: string, order: string[]) => order.map(name => topics.find(topic => topic.id === prefix + name)!);
export const DATA_STRUCTURE_TOPICS = inOrder(structures, 'ds-', structureOrder);
export const ALGORITHM_TOPICS = inOrder(algorithms, 'algo-', algorithmOrder);

export const ALL_LEARNING_TOPICS: LearningTopic[] = [
  ...DATA_STRUCTURE_TOPICS,
  ...ALGORITHM_TOPICS,
];

export function getLearningTopicById(id: string): LearningTopic | undefined {
  return ALL_LEARNING_TOPICS.find((t) => t.id === id);
}
