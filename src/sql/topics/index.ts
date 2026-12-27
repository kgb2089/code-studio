import { changes, design, joins, nested, outer } from './advanced';
import { groups, nulls, order, select, where } from './basics';
import type { SqlTopic } from './types';

export const sqlTopics: readonly SqlTopic[] = [select, where, order, nulls, groups, joins, outer, nested, changes, design];
export const sqlTopicOf = (id: string) => sqlTopics.find(item => id.startsWith(item.id));
