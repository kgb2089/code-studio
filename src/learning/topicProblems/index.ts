import type { CodingProblem } from '../problemBank';

interface TopicPack {
  /** DS-0101이나 AL-0101의 앞부분. 자료구조는 DS, 알고리즘은 AL이다. 한 번 정하면 바꾸지 않는다. */
  code: string;
  count: number;
  load(): Promise<{ default: CodingProblem[] }>;
}
/** 주제마다 10문제가 되도록 더한 문제. 대표 문제가 있는 주제는 그만큼 적다. 주제를 고르거나 풀이 파일을 열 때 불러온다. */
export const topicPacks: Record<string, TopicPack> = {
  'ds-array': { code: 'DS-01', count: 7, load: () => import('./array') },
  'ds-string': { code: 'DS-02', count: 7, load: () => import('./string') },
  'ds-linked-list': { code: 'DS-03', count: 10, load: () => import('./linkedList') },
  'ds-doubly-linked-list': { code: 'DS-04', count: 10, load: () => import('./doublyLinkedList') },
  'ds-list-application': { code: 'DS-14', count: 10, load: () => import('./listApplication') },
  'ds-stack': { code: 'DS-05', count: 7, load: () => import('./stack') },
  'ds-queue': { code: 'DS-06', count: 7, load: () => import('./queue') },
  'ds-circular-queue': { code: 'DS-07', count: 10, load: () => import('./circularQueue') },
  'ds-deque': { code: 'DS-08', count: 10, load: () => import('./deque') },
  'ds-hash-table': { code: 'DS-09', count: 10, load: () => import('./hashTable') },
  'ds-heap': { code: 'DS-10', count: 10, load: () => import('./heap') },
  'ds-binary-tree': { code: 'DS-11', count: 10, load: () => import('./binaryTree') },
  'ds-bst': { code: 'DS-12', count: 10, load: () => import('./searchTree') },
  'ds-graph': { code: 'DS-13', count: 9, load: () => import('./graph') },
  'algo-linear-search': { code: 'AL-01', count: 9, load: () => import('./linearSearch') },
  'algo-binary-search': { code: 'AL-02', count: 8, load: () => import('./binarySearch') },
  'algo-bubble-sort': { code: 'AL-03', count: 10, load: () => import('./bubbleSort') },
  'algo-selection-sort': { code: 'AL-04', count: 10, load: () => import('./selectionSort') },
  'algo-insertion-sort': { code: 'AL-05', count: 9, load: () => import('./insertionSort') },
  'algo-merge-sort': { code: 'AL-06', count: 8, load: () => import('./mergeSort') },
  'algo-quick-sort': { code: 'AL-07', count: 10, load: () => import('./quickSort') },
  'algo-heap-sort': { code: 'AL-08', count: 10, load: () => import('./heapSort') },
  'algo-shell-sort': { code: 'AL-16', count: 10, load: () => import('./shellSort') },
  'algo-radix-sort': { code: 'AL-17', count: 10, load: () => import('./radixSort') },
  'algo-recursion': { code: 'AL-09', count: 10, load: () => import('./recursion') },
  'algo-dfs': { code: 'AL-10', count: 10, load: () => import('./depthFirst') },
  'algo-bfs': { code: 'AL-11', count: 9, load: () => import('./breadthFirst') },
  'algo-dijkstra': { code: 'AL-12', count: 9, load: () => import('./dijkstra') },
  'algo-dp': { code: 'AL-13', count: 7, load: () => import('./dynamic') },
  'algo-floyd-warshall': { code: 'AL-18', count: 10, load: () => import('./allPairs') },
  'algo-greedy': { code: 'AL-14', count: 10, load: () => import('./greedy') },
  'algo-huffman': { code: 'AL-19', count: 10, load: () => import('./huffman') },
  'algo-backtracking': { code: 'AL-15', count: 10, load: () => import('./backtracking') },
  'algo-branch-and-bound': { code: 'AL-20', count: 10, load: () => import('./branchBound') },
};

const loaded = new Map<string, readonly CodingProblem[]>();
const loading = new Map<string, Promise<readonly CodingProblem[]>>();
export const loadedTopic = (topicId: string) => loaded.get(topicId);
export const loadedProblems = () => [...loaded.values()].flat();

export function loadTopic(topicId: string): Promise<readonly CodingProblem[]> {
  const ready = loaded.get(topicId) ?? loading.get(topicId);
  if (ready) return Promise.resolve(ready);
  const next = topicPacks[topicId].load().then(module => { loaded.set(topicId, module.default); return module.default; })
    .finally(() => loading.delete(topicId));
  loading.set(topicId, next);
  return next;
}
/** DS-0104.py나 DS-0104에서 주제를 찾는다. */
export const topicOfProblem = (name: string) => Object.keys(topicPacks).find(id => name.startsWith(topicPacks[id].code));
