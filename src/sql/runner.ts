import type { ExecutionResult, Language } from '../types/ide';
import { straighten } from './query';

/** 한 칸의 값. NULL은 null이고 나머지는 SQLite의 자료형과 글자를 함께 둔다. */
export type Cell = null | { type: 'integer' | 'real' | 'text' | 'blob'; text: string };
export interface Table { columns: string[]; rows: Cell[][]; /** 보여 주지 못한 행이 더 있다. */ more: boolean }
/** 문장 하나의 결과. 표가 없으면 무엇을 했는지 적는다. */
export type Outcome = { table: Table } | { did: string; count?: number };
export interface TableInfo {
  name: string; view: boolean;
  columns: { name: string; type: string; key: boolean; required: boolean; refers?: string }[];
  rows: Cell[][]; count: number;
}
export interface Job {
  /** 데이터베이스를 만드는 SQL. 실행할 때마다 새로 만든다. */
  setup: string;
  /** 사용자가 적은 문장들. 하나라도 틀리면 모두 되돌린다. */
  sql?: string;
  /** 이어서 하나씩 실행할 질의. 묶음은 먼저 되는 것을 쓰고, 틀려도 다음으로 넘어간다. */
  then?: string[][];
  /** 데이터베이스가 바뀌었으면 바뀐 상태를 SQL로 돌려받는다. */
  dump?: boolean;
  /** 표의 구조와 앞부분을 돌려받는다. */
  tables?: boolean;
}
export interface Report {
  outcomes: Outcome[];
  error?: { text: string; at?: number };
  /** COMMIT하지 않고 끝나 되돌렸다. */
  open?: boolean;
  then: (Table | { error: string })[];
  dump?: string;
  tables?: TableInfo[];
}
export type RunSql = (language: Language, snippets: readonly { code: string; stdin: string }[]) => Promise<ExecutionResult[] | undefined>;

export const maxRows = 200;
/** 저장할 수 있는 데이터베이스의 크기. 실행 결과로 돌려받을 수 있는 512 KB 안에 표와 함께 들어가야 한다. */
export const maxDump = 300_000;

/** Python 엔진에 들어 있는 SQLite를 쓴다. 데이터베이스는 메모리에만 만들고, 자료는 표준 입력으로 받는다. */
export const runnerCode = `import json, sqlite3, sys
LIMIT, CUT, MAX_DUMP = ${maxRows}, 400, ${maxDump}
budget = [0]
def cell(value):
    if value is None:
        budget[0] -= 5
        return None
    if isinstance(value, bytes): text = 'b' + value[:40].hex()
    elif isinstance(value, int): text = 'i%d' % value
    elif isinstance(value, float): text = 'f' + repr(value)
    else: text = 't' + (value if len(value) <= CUT else value[:CUT] + '…')
    budget[0] -= len(text.encode('utf-8', 'replace')) + 4
    return text
def table(cursor):
    rows, more = [], False
    for row in cursor:
        if len(rows) == LIMIT or budget[0] < 0:
            more = True
            break
        rows.append([cell(value) for value in row])
    columns = [item[0] for item in cursor.description]
    cursor.close()
    return {'columns': columns, 'rows': rows, 'more': more}
def statements(sql):
    start = 0
    for at, mark in enumerate(sql):
        if mark == ';' and sqlite3.complete_statement(sql[start:at + 1]):
            yield sql[start:at + 1]
            start = at + 1
    if sql[start:].strip(): yield sql[start:]
def bare(sql):
    while True:
        sql = sql.strip()
        if sql.startswith('--'): sql = sql.partition('\\n')[2]
        elif sql.startswith('/*'): sql = sql.partition('*/')[2]
        else: return sql
def quoted(name): return '"' + name.replace('"', '""') + '"'
def dumped(db): return '\\n'.join(db.iterdump())
def describe(db):
    found = []
    for name, kind in db.execute("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite~_%' ESCAPE '~' ORDER BY type, rowid").fetchall():
        try:
            refers = {row[3]: row[2] + (('.' + row[4]) if row[4] else '') for row in db.execute('PRAGMA foreign_key_list(' + quoted(name) + ')')}
            columns = [{'name': row[1], 'type': row[2], 'key': bool(row[5]), 'required': bool(row[3]), **({'refers': refers[row[1]]} if row[1] in refers else {})} for row in db.execute('PRAGMA table_info(' + quoted(name) + ')')]
            rows = []
            for row in db.execute('SELECT * FROM ' + quoted(name) + ' LIMIT 50'):
                if budget[0] < 0: break
                rows.append([cell(value) for value in row])
            count = db.execute('SELECT COUNT(*) FROM ' + quoted(name)).fetchone()[0]
        except sqlite3.Error: continue
        found.append({'name': name, 'view': kind == 'view', 'columns': columns, 'rows': rows, 'count': count})
    return found
def work(job, share):
    budget[0] = share
    report = {'outcomes': [], 'then': []}
    db = sqlite3.connect(':memory:', isolation_level=None)
    try:
        try:
            db.executescript(job['setup'])
            if db.in_transaction: db.execute('COMMIT')
            db.execute('PRAGMA foreign_keys = ON')
            first = dumped(db) if job.get('dump') else ''
        except (sqlite3.Error, sqlite3.Warning) as error:
            report['error'] = {'text': 'setup: ' + str(error)}
            return report
        for number, statement in enumerate((part for part in statements(job.get('sql') or '') if bare(part).strip('; \\n')), 1):
            words = bare(statement).rstrip('; \\n').split()
            verb = words[0].upper()
            try:
                if verb in ('ATTACH', 'DETACH', 'VACUUM'): raise sqlite3.OperationalError('not allowed: ' + verb)
                before = db.total_changes
                cursor = db.execute(statement)
                if cursor.description:
                    result = {'table': table(cursor)}
                    if db.in_transaction is False and db.total_changes != before: result['count'] = db.total_changes - before
                else:
                    result = {'did': ' '.join(words[:2]).upper() if verb in ('CREATE', 'DROP', 'ALTER') else verb}
                    if verb in ('INSERT', 'UPDATE', 'DELETE', 'REPLACE', 'WITH'): result['count'] = max(cursor.rowcount, 0)
                if len(report['outcomes']) < 30: report['outcomes'].append(result)
            except (sqlite3.Error, sqlite3.Warning, OverflowError) as error:
                report['error'] = {'text': str(error), 'at': number}
                return report
        if db.in_transaction:
            db.execute('ROLLBACK')
            report['open'] = True
        for choices in job.get('then') or []:
            last = None
            for sql in choices:
                try:
                    cursor = db.execute(sql)
                    last = table(cursor) if cursor.description else {'columns': [], 'rows': [], 'more': False}
                    break
                except (sqlite3.Error, sqlite3.Warning, OverflowError) as error:
                    last = {'error': str(error)}
            report['then'].append(last)
        if job.get('dump'):
            text = dumped(db)
            if text != first:
                if len(json.dumps(text, ensure_ascii=False).encode('utf-8', 'replace')) > MAX_DUMP: report['error'] = {'text': 'too big'}
                else: report['dump'] = text
        if job.get('tables'):
            budget[0] = 60000
            report['tables'] = describe(db)
        return report
    finally:
        db.close()
jobs = json.loads(sys.stdin.read())
print(json.dumps([work(job, 100000 // len(jobs)) for job in jobs], ensure_ascii=False, separators=(',', ':')))
`;

const types = { i: 'integer', f: 'real', t: 'text', b: 'blob' } as const;
const readCell = (raw: string | null): Cell => raw === null ? null : { type: types[raw[0] as keyof typeof types], text: raw[0] === 'b' ? `x'${raw.slice(1)}'` : raw.slice(1) };
type RawTable = { columns: string[]; rows: (string | null)[][]; more: boolean };
const readTable = ({ columns, rows, more }: RawTable): Table => ({ columns, rows: rows.map(row => row.map(readCell)), more });

/** SQL을 실행한다. 다른 실행이 있거나 중단했으면 undefined다. 엔진을 쓰지 못하면 오류를 던진다. */
export async function runSql(run: RunSql, jobs: readonly Job[]): Promise<Report[] | undefined> {
  const stdin = JSON.stringify(jobs.map(job => job.sql === undefined ? job : { ...job, sql: straighten(job.sql) }));
  const [result] = await run('python', [{ code: runnerCode, stdin }]) ?? [];
  if (!result) return;
  if (result.terminatedReason === 'timeout') return jobs.map(() => ({ outcomes: [], then: [], error: { text: 'timeout' } }));
  if (!result.ok || result.stdoutTruncated) throw new Error(result.stderr.trim().split('\n').pop() || 'SQLite를 실행하지 못했습니다.');
  const raw = JSON.parse(result.stdout) as (Omit<Report, 'outcomes' | 'then' | 'tables'> & { outcomes: ({ table: RawTable } | { did: string; count?: number })[]; then: (RawTable | { error: string })[]; tables?: (Omit<TableInfo, 'rows'> & { rows: (string | null)[][] })[] })[];
  return raw.map(({ outcomes, then, tables, ...rest }) => ({ ...rest,
    outcomes: outcomes.map(item => 'table' in item ? { ...item, table: readTable(item.table) } : item),
    then: then.map(item => 'error' in item ? item : readTable(item)),
    ...(tables ? { tables: tables.map(item => ({ ...item, rows: item.rows.map(row => row.map(readCell)) })) } : {}) }));
}
