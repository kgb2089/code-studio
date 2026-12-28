import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyRound, Play } from 'lucide-react';
import { explainSql } from '../sql/errors';
import { tokenize } from '../sql/query';
import { runSql, type Cell, type Outcome, type Report, type RunSql, type Table, type TableInfo } from '../sql/runner';
import { buildSteps, planSql, type Mark, type Step } from '../sql/steps';

export const plain = 'exam-button', main = 'study-action px-4 font-semibold';
export const typing = { spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off' } as const;
export interface SqlTools { run: RunSql; busy: boolean; stop?(): void }
export const engineFailed = '실행하지 못했습니다. 설정에서 Python 엔진이 준비되었는지 확인하세요.';
export const engineBusy = '다른 실행이 끝난 뒤 다시 누르세요.';

const keywords = new Set('SELECT DISTINCT ALL FROM WHERE GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET AS AND OR NOT IN IS NULL LIKE BETWEEN EXISTS CASE WHEN THEN ELSE END JOIN LEFT RIGHT FULL OUTER INNER CROSS NATURAL ON USING UNION INTERSECT EXCEPT WITH RECURSIVE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE VIEW INDEX DROP ALTER ADD COLUMN PRIMARY KEY FOREIGN REFERENCES UNIQUE CHECK DEFAULT CASCADE BEGIN COMMIT ROLLBACK INTEGER TEXT REAL BLOB NULLS LAST FIRST IF OVER PARTITION'.split(' '));
/** 색을 입힌 SQL. 읽기만 한다. */
export function SqlText({ sql, label }: { sql: string; label?: string }) {
  return <pre className="sql-code selectable-text" tabIndex={0} aria-label={label}>{tokenize(sql).map(({ kind, text, at }) => {
    const look = kind === 'word' ? keywords.has(text.toUpperCase()) ? 'sql-word' : '' : kind === 'text' ? 'sql-text' : kind === 'number' ? 'sql-number' : kind === 'gap' && text.trim() ? 'sql-note' : '';
    return look ? <span key={at} className={look}>{text}</span> : text;
  })}</pre>;
}

const markName: Record<Mark, string> = { keep: '남음', drop: '빠짐', null: 'NULL이라 빠짐' };
const Value = ({ cell }: { cell: Cell }) => cell === null ? <i className="sql-null">NULL</i> : <>{cell.text}</>;
/** 결과 표. lit는 강조할 행, marks는 조건을 확인한 결과다. */
export function SqlTable({ table, label, marks, lit, limit = 200 }: { table: Pick<Table, 'columns' | 'rows'> & { more?: boolean }; label: string; marks?: readonly Mark[]; lit?: ReadonlySet<number>; limit?: number }) {
  const rows = table.rows.slice(0, limit), numeric = table.columns.map((_, i) => table.rows.some(row => row[i]) && table.rows.every(row => !row[i] || row[i]!.type === 'integer' || row[i]!.type === 'real'));
  const more = table.more || rows.length < table.rows.length;
  return <div className="sql-scroll" tabIndex={0} role="group" aria-label={label}>
    <table className="sql-table"><thead><tr>{marks && <th scope="col">판정</th>}{table.columns.map((name, i) => <th key={i} scope="col">{name}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i} data-mark={marks?.[i]} data-lit={lit?.has(i) || undefined}>
        {marks && <td className="sql-mark">{markName[marks[i]]}</td>}{row.map((cell, n) => <td key={n} className={numeric[n] ? 'sql-num' : undefined}><Value cell={cell} /></td>)}</tr>)}</tbody></table>
    {!table.rows.length && <p className="sql-none">행이 없습니다.</p>}
    {more && <p className="sql-none">앞의 {rows.length}행만 보여 줍니다.</p>}</div>;
}

const did: Record<string, string> = { INSERT: '행을 넣었습니다', REPLACE: '행을 넣거나 바꾸었습니다', UPDATE: '행을 고쳤습니다', DELETE: '행을 지웠습니다', WITH: '행을 바꾸었습니다',
  'CREATE TABLE': '표를 만들었습니다', 'CREATE VIEW': '뷰를 만들었습니다', 'CREATE INDEX': '색인을 만들었습니다', 'CREATE UNIQUE': '색인을 만들었습니다', 'CREATE TRIGGER': '트리거를 만들었습니다', 'DROP TABLE': '표를 지웠습니다', 'DROP VIEW': '뷰를 지웠습니다', 'DROP INDEX': '색인을 지웠습니다', 'ALTER TABLE': '표를 고쳤습니다',
  BEGIN: '트랜잭션을 시작했습니다', COMMIT: '트랜잭션을 확정했습니다', END: '트랜잭션을 확정했습니다', ROLLBACK: '변경을 취소했습니다' };
const said = (item: Extract<Outcome, { did: string }>) => (item.count === undefined ? '' : `${item.count}개 `) + (did[item.did] ?? `${item.did} 문장을 실행했습니다`) + '.';
export function SqlError({ text, sql, at }: { text: string; sql?: string; at?: number }) {
  return <div role="alert" className="exam-alert"><p>{at && at > 1 ? `${at}번째 문장 · ` : ''}{explainSql(text, sql)}</p>{!/^(?:timeout|too big)$/.test(text) && <small className="sql-raw">SQLite · {text.replace(/^setup: /, '')}</small>}</div>;
}
export function SqlOutcomes({ report, sql }: { report: Report; sql: string }) {
  const { outcomes, error, open } = report;
  return <div className="exam-stack" role="status">
    {outcomes.map((item, i) => 'table' in item ? <div key={i}><p className="exam-note">{outcomes.length > 1 ? `${i + 1}번째 문장 · ` : ''}결과 {item.table.rows.length}{item.table.more ? '행 이상' : '행'}</p><SqlTable table={item.table} label={`결과 ${i + 1}`} /></div>
      : <p key={i}>{outcomes.length > 1 ? `${i + 1}번째 문장 · ` : ''}{said(item)}</p>)}
    {!outcomes.length && !error && <p>실행할 문장이 없습니다.</p>}
    {error && <SqlError text={error.text} at={error.at} sql={sql} />}
    {open && <p className="exam-alert">COMMIT하지 않고 끝나 BEGIN 다음의 변경을 모두 취소했습니다.</p>}
  </div>;
}

/** 표의 구조와 앞부분. 이름을 누르면 질의에 넣는다. */
export function SqlTables({ tables, insert }: { tables: readonly TableInfo[]; insert?(text: string): void }) {
  if (!tables.length) return <p className="exam-note">아직 표가 없습니다. CREATE TABLE로 만드세요.</p>;
  return <div data-guide="sql-table" className="sql-tables">{tables.map(table => <details key={table.name}><summary><b>{table.name}</b><small>{table.view ? '뷰 · ' : ''}{table.count}행 · {table.columns.map(column => column.name).join(', ')}</small></summary>
    <ul className="sql-columns" aria-label={`${table.name}의 열`}>{table.columns.map(column => <li key={column.name}>
      {insert ? <button type="button" className={plain} aria-label={`${column.name} 넣기`} onClick={() => insert(column.name)}>{column.name}</button> : <b>{column.name}</b>}
      <small>{column.type || '자료형 없음'}{column.key && <><KeyRound size={12} aria-hidden /> 기본키</>}{column.required && !column.key && ' · 비울 수 없음'}{column.refers && ` · ${column.refers}를 가리킴`}</small></li>)}</ul>
    {insert && <button type="button" className={plain} onClick={() => insert(table.name)}>{table.name} 넣기</button>}
    <SqlTable table={{ columns: table.columns.map(column => column.name), rows: table.rows, more: table.count > table.rows.length }} label={`${table.name} 표`} /></details>)}</div>;
}

const kindName: Record<Step['kind'], string> = { table: '표 읽기', join: '표 잇기', where: '행 고르기', group: '묶기', having: '묶음 고르기', select: '열 고르기', distinct: '겹친 행 없애기', order: '정렬', limit: '개수 제한' };
function told(step: Step, index: number, steps: readonly Step[]) {
  const n = step.table.rows.length, kept = step.marks?.filter(mark => mark === 'keep').length, unknown = step.marks?.filter(mark => mark === 'null').length;
  const grouped = steps.slice(0, index).some(item => item.kind === 'group');
  switch (step.kind) {
    case 'table': return `표의 ${n}행에서 시작합니다.`;
    case 'join': return `짝을 지어 ${n}행이 되었습니다.`;
    case 'where': return `행마다 조건을 봅니다. ${step.before}행 가운데 ${kept}행이 남습니다.${unknown ? ` 조건이 NULL인 ${unknown}행은 참이 아니므로 빠집니다.` : ''}`;
    case 'group': return step.groups!.length === 1 && step.groups![0].label === '전체' ? '묶는 기준이 없으므로 모든 행이 한 묶음입니다.' : `기준 값이 같은 행끼리 모아 ${step.groups!.length}묶음이 되었습니다.`;
    case 'having': return `묶음마다 조건을 봅니다. ${step.before}묶음 가운데 ${kept}묶음이 남습니다.${unknown ? ` 조건이 NULL인 ${unknown}묶음은 빠집니다.` : ''}`;
    case 'select': return grouped ? `묶음마다 한 행을 만들고 집계 함수를 계산합니다. ${n}행입니다.` : `필요한 열을 고르고 계산합니다. ${n}행입니다.`;
    case 'distinct': return `값이 모두 같은 행을 하나만 남깁니다. ${step.before}행이 ${n}행이 되었습니다.`;
    case 'order': return '기준에 따라 순서를 바꿉니다. 행의 수는 그대로입니다.';
    case 'limit': return `정렬한 결과의 일부만 남깁니다. ${step.before}행이 ${n}행이 되었습니다.`;
  }
}
function JoinView({ step }: { step: Step }) {
  const { left, right, pairs, name } = step.join!, only = pairs.some(pair => pair.left === undefined), last = left.rows.length + (only ? 1 : 0);
  const [at, setAt] = useState(0);
  const all = at >= last, rest = !all && at === left.rows.length;
  const mine = (pair: typeof pairs[number]) => rest ? pair.left === undefined : pair.left === at;
  const now = all ? [] : pairs.filter(mine), matched = new Set(now.flatMap(pair => pair.right === undefined ? [] : [pair.right]));
  const count = all ? pairs.length : pairs.filter(pair => pair.left === undefined ? rest : pair.left <= at).length;
  const lit = new Set(all ? [] : pairs.flatMap((pair, i) => i < count && mine(pair) ? [i] : []));
  const text = all ? `왼쪽 ${left.rows.length}행을 모두 보았습니다.` : rest ? `짝이 없던 오른쪽 행을 NULL과 함께 남깁니다.` : matched.size ? `왼쪽 ${at + 1}번째 행은 오른쪽 ${matched.size}행과 짝이 됩니다.` : now.length ? `왼쪽 ${at + 1}번째 행은 짝이 없어 오른쪽을 NULL로 채워 남깁니다.` : `왼쪽 ${at + 1}번째 행은 짝이 없어 빠집니다.`;
  return <><div className="exam-row sql-walk"><button type="button" className={plain} disabled={at === 0} onClick={() => setAt(at - 1)}>이전 행</button>
    <button type="button" className={plain} disabled={all} onClick={() => setAt(at + 1)}>다음 행</button>
    <button type="button" className={plain} disabled={all} onClick={() => setAt(last)}>모두 잇기</button></div>
    <p role="status">{text}</p>
    <div className="sql-pair"><div><b>왼쪽</b><SqlTable table={left} label="조인의 왼쪽 표" lit={new Set(all || rest ? [] : [at])} /></div>
      <div><b>오른쪽 · {name}</b><SqlTable table={right} label="조인의 오른쪽 표" lit={matched} /></div></div>
    <b>지금까지 이은 결과 · {count}행</b><SqlTable table={{ columns: step.table.columns, rows: step.table.rows.slice(0, count) }} label="이은 결과" lit={lit} /></>;
}
export function SqlSteps({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(0), step = steps[Math.min(at, steps.length - 1)], index = steps.indexOf(step);
  return <div className="exam-stack sql-steps">
    <ol data-guide="sql-path" className="sql-path" aria-label="처리 순서">{steps.map((item, i) => <li key={i}><button type="button" className={plain} aria-current={i === index ? 'step' : undefined} aria-pressed={i === index} onClick={() => setAt(i)}>{i + 1}. {kindName[item.kind]}</button></li>)}</ol>
    <div className="exam-row"><button type="button" className={plain} disabled={index === 0} onClick={() => setAt(index - 1)}>이전 단계</button><button type="button" className={main} disabled={index === steps.length - 1} onClick={() => setAt(index + 1)}>다음 단계</button></div>
    <SqlText sql={step.clause} label="이 단계의 절" />
    <p role="status">{told(step, index, steps)}</p>
    {step.join ? <JoinView key={index} step={step} />
      : step.groups ? <div className="sql-groups">{step.groups.slice(0, 20).map((group, i) => <div key={i}><b>{group.label} · {group.rows.length}행</b><SqlTable table={{ columns: step.table.columns, rows: group.rows }} label={`묶음 ${group.label}`} limit={20} /></div>)}
        {step.groups.length > 20 && <p className="exam-note">앞의 20묶음만 보여 줍니다.</p>}{step.table.more && <p className="exam-note">행이 많아 앞부분만 묶어 보여 줍니다.</p>}</div>
        : <SqlTable key={index} table={step.table} marks={step.marks} label={kindName[step.kind]} />}
  </div>;
}

type Shown = { sql: string; report: Report } | { steps: Step[] } | { error: string; raw?: string };
/** 실행과 과정 보기를 함께 다룬다. 질의나 자료가 바뀌면 늦게 온 결과를 버린다. */
export function useSql({ run }: SqlTools) {
  const [shown, setShown] = useState<Shown>(), [working, setWorking] = useState(false), turn = useRef(0);
  useEffect(() => () => { turn.current = -1; }, []);
  const clear = useCallback(() => { if (turn.current >= 0) turn.current++; setShown(undefined); setWorking(false); }, []);
  async function start<T>(job: () => Promise<T | undefined>, finish: (value: T) => Shown) {
    const mine = ++turn.current;
    setWorking(true); setShown(undefined);
    try {
      const value = await job();
      if (turn.current !== mine) return;
      setShown(value === undefined ? undefined : finish(value));
      return value;
    } catch { if (turn.current === mine) setShown({ error: engineFailed }); } finally { if (turn.current === mine) setWorking(false); }
  }
  const execute = async (setup: string, sql: string, more: { dump?: boolean; tables?: boolean } = {}) => {
    const reports = await start(() => runSql(run, [{ setup, sql, ...more }]), ([report]) => ({ sql, report }));
    return reports?.[0];
  };
  const trace = async (setup: string, sql: string) => {
    const stages = planSql(sql);
    if (typeof stages === 'string') { clear(); setShown({ error: stages }); return; }
    await start(() => runSql(run, [{ setup, then: stages.map(stage => stage.sql) }]), ([report]) => {
      if (report.error) return { error: explainSql(report.error.text, sql), raw: report.error.text };
      const steps = buildSteps(stages, report.then);
      return typeof steps === 'string' ? { error: explainSql(steps, sql), raw: steps } : { steps };
    });
  };
  // 결과가 화면 아래에 가려지지 않게 한다.
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => { if (shown) place.current?.scrollIntoView?.({ block: 'nearest' }); }, [shown]);
  const inner = useMemo(() => !shown ? null : 'report' in shown ? <SqlOutcomes report={shown.report} sql={shown.sql} /> : 'steps' in shown ? <SqlSteps steps={shown.steps} />
    : <div role="alert" className="exam-alert"><p>{shown.error}</p>{shown.raw && <small className="sql-raw">SQLite · {shown.raw}</small>}</div>, [shown]);
  const view = inner && <div ref={place} className="sql-result">{inner}</div>;
  return { execute, trace, clear, working, view };
}
/** 정해진 질의 하나를 실행하고 과정을 보는 단추 */
export function SqlTry({ setup, sql, tools, children }: { setup: string; sql: string; tools: SqlTools; children?: React.ReactNode }) {
  const { execute, trace, clear, working, view } = useSql(tools), steps = typeof planSql(sql) !== 'string';
  return <><div data-guide="sql-try" className="exam-row"><button type="button" className={plain} disabled={tools.busy} onClick={() => void execute(setup, sql)}><Play size={14} aria-hidden className="inline" /> 실행</button>
    {steps && <button type="button" className={plain} disabled={tools.busy} onClick={() => void trace(setup, sql)}>과정 보기</button>}
    {working && tools.stop && <button type="button" className={plain} onClick={tools.stop}>멈추기</button>}
    {view && !working && <button type="button" className={plain} onClick={clear}>결과 닫기</button>}{children}</div>
    {working && <p role="status">실행하는 중…</p>}{view}</>;
}
