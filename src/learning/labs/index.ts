import { avlLab } from './avl';
import { fibSearchLab } from './fibSearch';
import { hashLab } from './hash';
import { heapLab } from './heap';
import { lcsLab } from './lcs';
import { lisLab } from './lis';
import { matrixLab } from './matrix';
import { mstLab } from './mst';
import type { DeepLab } from './types';

/** 관련 주제의 화면에 붙이는 심화 실습. 주제 목록과 진도 기록에는 더하지 않는다. */
const labs: Record<string, DeepLab[]> = {
  'ds-hash-table': [hashLab],
  'ds-heap': [heapLab],
  'ds-bst': [avlLab],
  'ds-graph': [mstLab],
  'algo-binary-search': [fibSearchLab],
  'algo-greedy': [mstLab],
  'algo-dp': [matrixLab, lisLab, lcsLab],
};

export const labsOf = (topicId: string): DeepLab[] => labs[topicId] ?? [];
export const allLabs = [...new Set(Object.values(labs).flat())];
