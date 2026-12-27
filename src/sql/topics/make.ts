import type { Sample } from '../samples';
import type { SqlLevel, SqlPart, SqlQuestion, SqlTopic } from './types';

type Common = [level: SqlLevel, title: string, ask: string, sql: string, hint: string, explain: string];
type Draft = SqlQuestion extends infer Q ? Q extends SqlQuestion ? Omit<Q, 'id' | 'db'> & { db?: Sample['id'] } : never : never;
export const read = (...[level, title, ask, sql, hint, explain]: Common): Draft => ({ form: 'read', level, title, ask, sql, hint, explain });
export const blank = (...[level, title, ask, sql, hint, explain, checks]: [...Common, string[]?]): Draft => ({ form: 'blank', level, title, ask, sql, hint, explain, ...(checks ? { checks } : {}) });
type More = { ordered?: boolean; checks?: string[]; starter?: string };
export const fix = (level: SqlLevel, title: string, ask: string, starter: string, sql: string, hint: string, explain: string, more: More = {}): Draft => ({ form: 'fix', level, title, ask, starter, sql, hint, explain, ...more });
export const write = (level: SqlLevel, title: string, ask: string, sql: string, hint: string, explain: string, more: More = {}): Draft => ({ form: 'write', level, title, ask, sql, hint, explain, ...more });
export const on = (db: Sample['id'], draft: Draft): Draft => ({ ...draft, db });

/** 문제 번호는 적은 차례로 붙는다. 기록이 번호로 남으므로 사이에 끼우지 말고 뒤에만 더한다. */
export const topic = (id: string, db: Sample['id'], title: string, summary: string, parts: SqlPart[], mistakes: SqlTopic['mistakes'], questions: Draft[]): SqlTopic => ({
  id, title, summary, mistakes, parts: parts.map(part => part.sql ? { db, ...part } : part),
  questions: questions.map((item, i) => ({ db, ...item, id: id + String(i + 1).padStart(2, '0') }) as SqlQuestion),
});
