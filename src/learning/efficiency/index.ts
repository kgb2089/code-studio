import { backtracking, dynamic, greedy, recursion } from './designs';
import { breadthFirst, depthFirst, dijkstra } from './graphs';
import { binary, linear } from './searches';
import { bubble, heap, insertion, merge, quick, selection } from './sorts';
import type { Efficiency } from './types';

export const efficiencies: readonly Efficiency[] = [linear, binary, bubble, selection, insertion, merge, quick, heap, recursion, depthFirst, breadthFirst, dijkstra, dynamic, greedy, backtracking];
export const efficiencyOf = (topicId: string) => efficiencies.find(item => item.topicId === topicId);
/** 같은 입력으로 견줄 수 있는 다른 주제 */
export const rivalsOf = (item: Efficiency) => item.group ? efficiencies.filter(other => other !== item && other.group === item.group) : [];
