import { cleanName, sqlLimits, type SqlBase } from './records';
import { samples, sampleOf } from './samples';

const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const sampleBase = (id: string): SqlBase => { const sample = sampleOf(id)!; return { id, title: sample.title, script: '', draft: sample.first, saved: [], updatedAt: 0 }; };
export const createBase = (title: string, script: string, now = Date.now()): SqlBase => ({ id: `${now.toString(36)}-${newId()}`, title: cleanName(title) || '이름 없는 데이터베이스', script, draft: '', saved: [], updatedAt: now });
/** 처음 상태를 만드는 SQL */
export const startOf = (base: SqlBase) => sampleOf(base.id)?.script ?? base.script;
/** 지금 상태를 만드는 SQL */
export const setupOf = (base: SqlBase) => base.now ?? startOf(base);
export const isSample = (id: string) => !!sampleOf(id);
/** 손대지 않은 앱의 데이터베이스는 저장할 것이 없다. */
export const isPlain = (base: SqlBase) => { const sample = sampleOf(base.id); return !!sample && base.now === undefined && !base.saved.length && base.draft === sample.first; };
export const baseSize = (base: SqlBase) => JSON.stringify(base).length;
/** 앱에 든 것을 앞에, 만든 것을 최근 순서로 뒤에 둔다. */
export const allBases = (stored: readonly SqlBase[]): SqlBase[] => [...samples.map(({ id }) => stored.find(base => base.id === id) ?? sampleBase(id)), ...stored.filter(base => !isSample(base.id)).sort((a, b) => b.updatedAt - a.updatedAt)];
/** 보관한 질의의 이름. 정하지 않으면 첫 줄을 쓴다. */
export const nameQuery = (sql: string) => cleanName(sql.replace(/--/g, ''), 40) || '질의';
export function keepQuery(base: SqlBase, sql: string, now = Date.now()): SqlBase | string {
  if (base.saved.some(item => item.sql === sql)) return '이미 보관한 질의입니다.';
  if (base.saved.length >= sqlLimits.saved) return `질의는 ${sqlLimits.saved}개까지 보관할 수 있습니다. 쓰지 않는 것을 지우세요.`;
  return { ...base, updatedAt: now, saved: [{ id: newId(), name: nameQuery(sql), sql: sql.slice(0, sqlLimits.draft) }, ...base.saved] };
}
