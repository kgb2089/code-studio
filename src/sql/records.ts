/** 실습용 데이터베이스 하나. 자료는 SQL 글로 담고, 실행할 때마다 메모리에 다시 만든다. */
export interface SqlBase {
  id: string;
  title: string;
  /** 처음 상태를 만드는 SQL. 앱에 든 데이터베이스는 비워 두고 앱의 것을 쓴다. */
  script: string;
  /** 바꾼 뒤의 상태. 바꾸지 않았으면 없다. */
  now?: string;
  /** 쓰던 질의 */
  draft: string;
  saved: { id: string; name: string; sql: string }[];
  updatedAt: number;
}
export const sqlLimits = { bases: 20, title: 60, script: 300_000, draft: 20_000, saved: 50, name: 60, total: 3_000_000 };
export const sqlKey = (id: string) => 'sql:' + id;
export const cleanName = (text: string, limit = sqlLimits.title) => text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit);

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, limit: number): value is string => typeof value === 'string' && value.length <= limit;
/** 저장소에서 읽은 데이터베이스. strict이면 손상된 곳이 하나라도 있을 때 버리고, 아니면 읽을 수 있는 질의만 살린다. */
export function readBase(raw: unknown, strict = false): SqlBase | undefined {
  if (!isRaw(raw) || !text(raw.id, 60) || !/^[\w-]+$/.test(raw.id) || !text(raw.title, sqlLimits.title) || !cleanName(raw.title) || !text(raw.script, sqlLimits.script) || (raw.now !== undefined && !text(raw.now, sqlLimits.script))
    || !text(raw.draft, sqlLimits.draft) || !Array.isArray(raw.saved) || !Number.isSafeInteger(raw.updatedAt) || (raw.updatedAt as number) < 0) return;
  const seen = new Set<string>();
  const saved = raw.saved.filter((item): item is SqlBase['saved'][number] => isRaw(item) && text(item.id, 40) && !!item.id && text(item.name, sqlLimits.name) && text(item.sql, sqlLimits.draft) && !seen.has(item.id) && !!seen.add(item.id))
    .slice(0, sqlLimits.saved).map(({ id, name, sql }) => ({ id, name, sql }));
  if (strict && saved.length !== raw.saved.length) return;
  return { id: raw.id, title: cleanName(raw.title), script: raw.script, ...(raw.now === undefined ? {} : { now: raw.now as string }), draft: raw.draft, saved, updatedAt: raw.updatedAt as number };
}
/** 백업의 데이터베이스. 하나라도 틀리면 복원을 멈춘다. */
export function readBases(raw: unknown): SqlBase[] {
  const bases = Array.isArray(raw) ? raw.map(item => readBase(item, true)) : [undefined];
  if (bases.some(base => !base) || new Set(bases.map(base => base!.id)).size !== bases.length) throw new Error('백업의 SQL 실습 자료를 확인하세요.');
  return bases as SqlBase[];
}
