import { explainSql } from './errors';
import { isOrdered } from './query';
import { runSql, type Cell, type Report, type RunSql, type Table } from './runner';
import { sampleOf } from './samples';
import { solved, type SqlQuestion } from './topics/types';

export interface SqlVerdict { right: boolean; note: string; mine?: Table; wanted?: Table; error?: string }

/** 3과 3.0은 같은 값으로 보고, 소수는 계산에서 생기는 작은 차이를 없앤다. */
const plain = (cell: Cell) => cell === null ? '\u0000' : cell.type === 'integer' || cell.type === 'real' ? 'n' + (Number.isSafeInteger(Number(cell.text)) || cell.type === 'real' ? Number(Number(cell.text).toPrecision(10)) : cell.text) : cell.type[0] + cell.text;
const line = (row: readonly Cell[]) => row.map(plain).join('\u0001');

/** 두 표가 같은지 본다. 다르면 무엇이 다른지 돌려준다. 열의 이름은 견주지 않는다. */
export function differ(mine: Table, wanted: Table, ordered: boolean): string | undefined {
  if (mine.columns.length !== wanted.columns.length) return `열의 개수가 다릅니다 · 내 결과 ${mine.columns.length}개, 바라는 결과 ${wanted.columns.length}개`;
  if (mine.rows.length !== wanted.rows.length || mine.more !== wanted.more) return `행의 개수가 다릅니다 · 내 결과 ${mine.rows.length}행${mine.more ? ' 이상' : ''}, 바라는 결과 ${wanted.rows.length}행`;
  const a = mine.rows.map(line), b = wanted.rows.map(line), same = (x: string[], y: string[]) => x.every((item, i) => item === y[i]);
  if (same(a, b)) return;
  if (same([...a].sort(), [...b].sort())) return ordered ? '행은 모두 맞지만 순서가 다릅니다. 정렬 기준을 확인하세요.' : undefined;
  const left = [...b], extra = a.findIndex(item => { const at = left.indexOf(item); if (at < 0) return true; left.splice(at, 1); return false; });
  return `${extra + 1}번째 행의 값이 바라는 결과에 없습니다.`;
}
/** 결과를 띄어쓰기와 쉼표에 상관없이 읽는다. */
const words = (text: string) => text.trim().split(/[\s,|]+/).filter(Boolean).map(word => word.replace(/^['"‘’“”]|['"‘’“”]$/g, '')).map(word => /^null$/i.test(word) ? 'NULL' : word !== '' && Number.isFinite(Number(word)) ? String(Number(word)) : word);
export const cellText = (cell: Cell) => cell === null ? 'NULL' : cell.text;
export function sameReading(answer: string, table: Table, ordered: boolean) {
  const rows = table.rows.map(row => words(row.map(cellText).join(' '))), mine = words(answer);
  if (mine.join(' ') === rows.flat().join(' ')) return true;
  if (ordered || !rows.length || rows.some(row => row.length !== rows[0].length) || mine.length !== rows.flat().length) return false;
  const size = rows[0].length, lines = Array.from({ length: rows.length }, (_, i) => mine.slice(i * size, i * size + size).join(' '));
  return lines.sort().join('\n') === rows.map(row => row.join(' ')).sort().join('\n');
}

const tableOf = (report: Report): Table | undefined => { const found = [...report.outcomes].reverse().find(item => 'table' in item); return found && 'table' in found ? found.table : undefined; };
const kindOf = (error: string) => error.split(':')[0];

/** 답을 두 가지 자료로 실행해 바라는 결과와 견준다. 중단하면 undefined다. */
export async function gradeSql(run: RunSql, question: SqlQuestion, answer: string): Promise<SqlVerdict | undefined> {
  const sample = sampleOf(question.db)!;
  if (question.form === 'read') {
    const reports = await runSql(run, [{ setup: sample.script, sql: question.sql }]);
    if (!reports) return;
    const wanted = tableOf(reports[0]);
    if (!wanted) throw new Error('읽을 질의를 실행하지 못했습니다.');
    const right = sameReading(answer, wanted, isOrdered(question.sql));
    return { right, note: right ? '맞았습니다.' : '실제 결과와 다릅니다. 한 절씩 다시 따라가 보세요.', wanted: right ? wanted : undefined };
  }
  const model = solved(question), then = question.checks?.map(sql => [sql]);
  const setups = [sample.script, `${sample.script}\n${sample.twist}`];
  const reports = await runSql(run, setups.flatMap(setup => [answer, model].map(sql => ({ setup, sql, then }))));
  if (!reports) return;
  const ordered = question.form !== 'blank' ? !!question.ordered : isOrdered(model);
  for (const at of [0, 1]) {
    const mine = reports[at * 2], wanted = reports[at * 2 + 1], where = at ? '보이는 자료에서는 맞지만 다른 자료를 넣으면 결과가 다릅니다. 값을 직접 적었거나 빠진 조건이 있는지 확인하세요. ' : '';
    if (wanted.error) throw new Error(wanted.error.text);
    if (mine.error) return { right: false, note: where + explainSql(mine.error.text, answer), error: mine.error.text };
    if (mine.open && !wanted.open) return { right: false, note: 'COMMIT하지 않고 끝나 바꾼 내용이 모두 취소되었습니다.' };
    if (question.checks) {
      for (const [i, goal] of wanted.then.entries()) {
        const got = mine.then[i], check = question.checks[i];
        if ('error' in goal) {
          if ('error' in got && kindOf(got.error) === kindOf(goal.error)) continue;
          return { right: false, note: `${where}막아야 할 문장을 막지 못했습니다 · ${check}`, ...('error' in got ? { error: got.error } : {}) };
        }
        if ('error' in got) return { right: false, note: `${where}실행한 뒤의 확인에서 오류가 났습니다. ${explainSql(got.error, check)}`, error: got.error };
        const why = differ(got, goal, isOrdered(check));
        if (why) return { right: false, note: `${where}실행한 뒤의 자료가 다릅니다. ${why}`, ...(at ? {} : { mine: got, wanted: goal }) };
      }
      continue;
    }
    const got = tableOf(mine), goal = tableOf(wanted)!;
    if (!got) return { right: false, note: '결과 표가 없습니다. SELECT로 답하세요.' };
    const why = differ(got, goal, ordered);
    if (why) return { right: false, note: where + why, ...(at ? {} : { mine: got, wanted: goal }) };
  }
  return { right: true, note: '맞았습니다. 다른 자료로도 결과가 같습니다.', ...(question.checks ? {} : { mine: tableOf(reports[0]) }) };
}
