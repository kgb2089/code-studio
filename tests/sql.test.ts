import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { recordAnswer, readGrammar, solvedByDay } from '../src/learning/grammar/records';
import { differ, gradeSql, sameReading } from '../src/sql/check';
import { explainSql } from '../src/sql/errors';
import { hasAggregate, isOrdered, parseSelect, planStages, straighten, tokenize } from '../src/sql/query';
import { allBases, createBase, isPlain, keepQuery, sampleBase, setupOf } from '../src/sql/bases';
import { readBase, readBases, sqlLimits, type SqlBase } from '../src/sql/records';
import { maxRows, runSql, type Report, type RunSql, type Table } from '../src/sql/runner';
import { sampleOf, samples } from '../src/sql/samples';
import { buildSteps, planSql } from '../src/sql/steps';
import { sqlTopics } from '../src/sql/topics';
import { blanksOf, fillSql, solved } from '../src/sql/topics/types';
import * as backup from '../src/storage/backup';
import * as api from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { runSnippet, useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
const run: RunSql = async (language, list) => { const results = []; for (const { code, stdin } of list) results.push(await runSnippet(language, code, stdin)); return results; };
const library = samples[0].script, school = samples[1].script, shop = samples[2].script;
const one = async (setup: string, sql: string, more = {}): Promise<Report> => (await runSql(run, [{ setup, sql, ...more }]))![0];
const lastTable = (report: Report) => { const found = [...report.outcomes].reverse().find(item => 'table' in item); return (found as { table: Table }).table; };
const grid = (table: Table) => table.rows.map(row => row.map(cell => cell?.text ?? null));
const steps = async (setup: string, sql: string) => {
  const stages = planSql(sql); if (typeof stages === 'string') throw new Error(stages);
  const built = buildSteps(stages, (await runSql(run, [{ setup, then: stages.map(stage => stage.sql) }]))![0].then);
  if (typeof built === 'string') throw new Error(built); return built;
};
const questions = sqlTopics.flatMap(topic => topic.questions);

describe('질의를 나누기', () => {
  it('글자, 주석과 둥근 따옴표를 구분하고 원래 글을 지킨다', () => {
    const sql = "SELECT 'a;b -- c', \"열 이름\", [x y], 1.5e3 -- 끝; \n/* ; */ FROM t WHERE a<>'it''s';";
    expect(tokenize(sql).map(token => token.text).join('')).toBe(sql); expect(straighten(sql)).toBe(sql);
    expect(straighten('WHERE city = ‘서울’ AND a = “b”')).toBe("WHERE city = '서울' AND a = \"b\""); expect(straighten("x = '‘그대로’'")).toBe("x = '‘그대로’'");
    expect(tokenize("'닫지 않음").map(token => token.kind)).toEqual(['text']); expect(straighten('city=‘서울’')).toBe("city='서울'");
  });
  it('절, 조인과 별칭을 읽고, 나눌 수 없는 질의에는 까닭을 말한다', () => {
    const parts = parseSelect("WITH a AS (SELECT 1 FROM b) SELECT DISTINCT m.name AS 이름, COUNT(*) n, 3 FROM members m LEFT OUTER JOIN loans AS l ON l.member_id = m.id, (SELECT 1) z NATURAL JOIN q WHERE m.a IS NOT DISTINCT FROM 1 GROUP BY 1 HAVING n > 1 ORDER BY 2 LIMIT 3 OFFSET 1;");
    if (typeof parts === 'string') throw new Error(parts);
    expect(parts.with).toBe('WITH a AS (SELECT 1 FROM b) '); expect(parts.distinct).toBe(true); expect(parts.items.map(item => item.alias)).toEqual(['이름', 'n', undefined]);
    expect(parts.from.map(item => [item.join, item.name, item.on])).toEqual([['', 'm', ''], ['LEFT OUTER JOIN', 'l', 'ON l.member_id = m.id'], [',', 'z', ''], ['NATURAL JOIN', 'q', '']]);
    expect(planStages(parts).map(stage => stage.kind)).toEqual(['table', 'table', 'join', 'table', 'join', 'table', 'join', 'where', 'group', 'having', 'select', 'distinct', 'order', 'limit']);
    expect(planStages(parts).find(stage => stage.kind === 'join')!.clause).toBe('LEFT OUTER JOIN loans AS l ON l.member_id = m.id');
    for (const [sql, word] of [['SELECT 1; SELECT 2', '하나씩'], ['SELECT 1 UNION SELECT 2', 'UNION'], ['UPDATE t SET a = 1', 'SELECT로 시작'], ['WITH a AS (SELECT 1) DELETE FROM t', 'SELECT로 시작'], ['SELECT', '열을 적으세요'], ['', 'SELECT로 시작']]) expect(parseSelect(sql), sql).toContain(word);
    const aggregate = (sql: string) => hasAggregate(tokenize(sql));
    expect(['COUNT(*)', 'a + sum(b)', '(MAX(a))', 'COUNT(*) FILTER (WHERE a)', 'round(avg(x), 1)'].map(aggregate)).toEqual([true, true, true, true, true]);
    expect(['MAX(a, b)', 'SUM(a) OVER ()', '(SELECT COUNT(*) FROM t)', 'count', "'COUNT(*)'"].map(aggregate)).toEqual([false, false, false, false, false]);
    expect(isOrdered('SELECT 1 ORDER BY 1')).toBe(true); expect(isOrdered('SELECT * FROM (SELECT 1 ORDER BY 1)')).toBe(false);
  });
});

describe('SQLite 실행', () => {
  it('값의 자료형을 지키고, 바뀐 때만 상태를 돌려주고, 틀리면 모두 되돌린다', async () => {
    const values = lastTable(await one('', "SELECT 9007199254740993, 2.0, NULL, '한글', x'0aff'")); expect(values.rows[0]).toEqual([{ type: 'integer', text: '9007199254740993' }, { type: 'real', text: '2.0' }, null, { type: 'text', text: '한글' }, { type: 'blob', text: "x'0aff'" }]);
    const read = await one(library, 'SELECT * FROM books;', { dump: true, tables: true }); expect(read.dump).toBeUndefined(); expect(read.tables!.map(table => [table.name, table.count])).toEqual([['members', 6], ['books', 8], ['loans', 10]]);
    expect(read.tables![2].columns.slice(0, 2)).toEqual([{ name: 'id', type: 'INTEGER', key: true, required: false }, { name: 'member_id', type: 'INTEGER', key: false, required: true, refers: 'members.id' }]);
    const changed = await one(library, "UPDATE books SET price = 1 WHERE id < 3; CREATE VIEW cheap AS SELECT title FROM books WHERE price = 1; -- 끝", { dump: true });
    expect(changed.outcomes).toEqual([{ did: 'UPDATE', count: 2 }, { did: 'CREATE VIEW' }]); expect(grid(lastTable(await one(changed.dump!, 'SELECT * FROM cheap')))).toEqual([['바다 지도'], ['파이썬 첫걸음']]);
    const wrong = await one(library, 'DELETE FROM loans; SELECT nope FROM books;', { dump: true }); expect(wrong.error).toEqual({ text: 'no such column: nope', at: 2 }); expect(wrong.dump).toBeUndefined();
    const open = await one(library, 'BEGIN; DELETE FROM loans;', { dump: true }); expect(open.open).toBe(true); expect(open.dump).toBeUndefined();
    const trigger = await one(library, "CREATE TRIGGER t AFTER INSERT ON members BEGIN UPDATE books SET price = 5; DELETE FROM loans; END; INSERT INTO members VALUES (9, '새', NULL, '2025');", { dump: true }); expect(trigger.outcomes.length).toBe(2); expect(grid(lastTable(await one(trigger.dump!, 'SELECT COUNT(*) FROM loans')))).toEqual([['0']]);
  });
  it('많은 행은 잘라서 받고, 너무 큰 자료와 막은 문장은 반영하지 않는다', async () => {
    const many = lastTable(await one('', 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n')); expect(many.rows.length).toBe(maxRows); expect(many.more).toBe(true);
    const big = await one('', "CREATE TABLE t (a); INSERT INTO t WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 4000) SELECT printf('%0100d', x) FROM n;", { dump: true, tables: true }); expect(big.error!.text).toBe('too big'); expect(big.dump).toBeUndefined();
    expect((await one('', "ATTACH 'a.db' AS a")).error!.text).toBe('not allowed: ATTACH'); expect((await one('SELECT nope', 'SELECT 1')).error!.text).toContain('setup: ');
    expect(await runSql(async () => undefined, [{ setup: '' }])).toBeUndefined();
    expect((await runSql(async () => [{ language: 'python', ok: false, stdout: '', stderr: '', diagnostics: [], exitCode: null, executionTimeMs: 1, terminatedReason: 'timeout' }], [{ setup: '' }]))![0].error!.text).toBe('timeout');
    await expect(runSql(async () => [{ language: 'python', ok: false, stdout: '', stderr: 'MemoryError\n', diagnostics: [], exitCode: 1, executionTimeMs: 1 }], [{ setup: '' }])).rejects.toThrow('MemoryError');
  });
  it('자주 나오는 오류를 우리말로 설명한다', async () => {
    const cases: [string, string][] = [['SELECT titel FROM books', "'titel' 열이 없습니다"], ['SELECT * FROM book', "'book' 표가 없습니다"], ['SELECT id FROM members m JOIN loans l ON l.member_id = m.id', '여러 표에'], ['SELECT title, FROM books', '쉼표가 남아'], ["SELECT 'a", '따옴표'], ['SELECT (1', '끝나지 않았습니다'],
      ['SELECT title FROM books WHERE COUNT(*) > 1', 'HAVING'], ['INSERT INTO members VALUES (1, 2)', '4개'], ["INSERT INTO members (id, name, joined) VALUES (1, 'a', 'b')", '이미 있습니다'], ['INSERT INTO members (id) VALUES (50)', 'NULL을 넣을 수 없습니다'], ["INSERT INTO loans VALUES (50, 99, 1, 'x', NULL)", '외래키'], ['UPDATE books SET price = -1', 'CHECK 조건'],
      ['SELECT foo(1)', '함수가 없습니다'], ["INSERT INTO members (id, name, joined) VALUES ('x', 'a', 'b')", '자료형'], ['CREATE TABLE books (a)', '이미 있습니다'], ['SELECT 1 UNION SELECT 1, 2', '개수가 같아야'], ['COMMIT', 'BEGIN을 먼저'], ['SELECT * FROM books WHERE id IN (SELECT 1, 2)', '하나만'], ['CREATE TABLE z (a INTEGER PRIMARY KEY, b INTEGER PRIMARY KEY)', '표마다 하나']];
    const reports = (await runSql(run, cases.map(([sql]) => ({ setup: library, sql }))))!;
    cases.forEach(([sql, word], i) => expect(explainSql(reports[i].error!.text, sql), sql).toContain(word));
  });
});

describe('과정 보기', () => {
  it('조인의 짝, 고른 행, 묶음과 순서를 단계마다 보여 준다', async () => {
    const built = await steps(library, "SELECT m.name, COUNT(l.id) AS n FROM members m LEFT JOIN loans l ON l.member_id = m.id WHERE m.city <> '대전' GROUP BY m.id HAVING n < 3 ORDER BY n DESC, m.id LIMIT 1");
    expect(built.map(step => step.kind)).toEqual(['table', 'join', 'where', 'group', 'having', 'select', 'order', 'limit']); const [table, join, where, group, having] = built;
    expect(table.table.columns[0]).toBe('m.id'); expect(join.table.columns.slice(3, 6)).toEqual(['m.joined', 'l.id', 'l.member_id']); expect(join.join!.pairs.filter(pair => pair.left === 0).map(pair => pair.right)).toEqual([0, 1, 6]); expect(join.join!.pairs.at(-1)).toEqual({ left: 5 });
    expect(where.marks!.filter(mark => mark === 'null').length).toBe(1); expect(where.marks!.filter(mark => mark === 'drop').length).toBe(2); expect(group.groups!.map(item => [item.label, item.rows.length])).toEqual([['m.id = 1', 3], ['m.id = 2', 2], ['m.id = 3', 3], ['m.id = 6', 1]]); expect(having.marks).toEqual(['drop', 'keep', 'drop', 'keep']); expect(grid(built.at(-1)!.table)).toEqual([['이도윤', '2']]);
  });
  it('자기 조인, 오른쪽만 남는 조인, 별칭 조건, 순번 묶기와 서브쿼리도 따라간다', async () => {
    const full = await steps(school, 'SELECT * FROM students s FULL JOIN classes c ON c.id = s.class_id'); expect(full[1].join!.pairs.filter(pair => pair.left === undefined)).toEqual([{ right: 2 }]); expect(full[1].join!.pairs.filter(pair => pair.right === undefined)).toEqual([{ left: 5 }]);
    expect((await steps(shop, 'SELECT e.name FROM employees e JOIN employees m ON m.id = e.manager_id'))[1].join!.pairs.length).toBe(5);
    const alias = await steps(shop, 'SELECT name, price * stock AS total FROM products WHERE total > 300000'); expect(alias[1].marks!.filter(mark => mark === 'keep').length).toBe(2);
    expect((await steps(library, 'SELECT category, COUNT(*) FROM books GROUP BY 1'))[1].groups!.map(item => item.rows.length).sort()).toEqual([1, 2, 2, 3]);
    expect((await steps(library, 'SELECT SUM(price) FROM books WHERE id > 99'))[2].groups).toEqual([{ label: '전체', rows: [] }]); expect((await steps(library, 'SELECT a.n FROM (SELECT COUNT(*) AS n FROM books) AS a'))[0].table.columns).toEqual(['n']);
    expect((await steps(library, 'SELECT * FROM (SELECT 1 AS x), (SELECT 2 AS y)'))[1].join!.pairs).toEqual([{ left: 0, right: 0 }]); expect(planSql('SELECT 1 + 1')).toHaveLength(1);
    const bad = planSql('SELECT nope FROM books'); if (typeof bad === 'string') throw new Error(bad); expect(buildSteps(bad, (await runSql(run, [{ setup: library, then: bad.map(stage => stage.sql) }]))![0].then)).toContain('nope');
  });
  it('모든 문제와 예제에서 마지막 단계가 실제 결과와 같다', async () => {
    let seen = 0;
    for (const { setup, sql, id } of [...questions.filter(item => !('checks' in item && item.checks)).map(item => ({ setup: sampleOf(item.db)!.script, sql: solved(item), id: item.id })), ...sqlTopics.flatMap(topic => topic.parts.filter(part => part.sql).map(part => ({ setup: sampleOf(part.db!)!.script, sql: part.sql!, id: topic.id + part.title })))]) {
      if (typeof planSql(sql) === 'string') continue;
      const built = await steps(setup, sql); expect(differ(built.at(-1)!.table, lastTable(await one(setup, sql)), true), id).toBeUndefined(); seen++;
    }
    expect(seen).toBeGreaterThan(85);
  }, 120_000);
});

describe('학습 내용과 채점', () => {
  it('열 주제에 열 문제씩 있고, 번호와 글이 빠짐없다', () => {
    expect(sqlTopics.map(topic => topic.id)).toEqual(Array.from({ length: 10 }, (_, i) => 'SQL-' + String(i + 1).padStart(2, '0'))); expect(new Set(questions.map(item => item.id)).size).toBe(100); expect(new Set(questions.map(item => item.title)).size).toBe(100);
    for (const topic of sqlTopics) { expect(topic.questions).toHaveLength(10); expect(topic.parts).toHaveLength(3); expect(topic.mistakes.length).toBeGreaterThan(1); expect(new Set(topic.questions.map(item => item.form)).size).toBe(4); }
    for (const item of questions) { for (const text of [item.title, item.ask, item.hint, item.explain]) expect(text.trim().length, item.id).toBeGreaterThan(1); if (item.form === 'blank') { expect(blanksOf(item.sql).length, item.id).toBeGreaterThan(0); expect(fillSql(item.sql, blanksOf(item.sql))).toBe(solved(item)); } }
  });
  it('모범 답은 모두 맞고, 고칠 질의와 빈 답은 틀린다', async () => {
    for (const item of questions) {
      if (item.form === 'read') { const table = lastTable(await one(sampleOf(item.db)!.script, item.sql)); const text = grid(table).map(row => row.map(cell => cell ?? 'null').join(', ')).join('\n'); expect((await gradeSql(run, item, text))!.right, item.id).toBe(true); expect((await gradeSql(run, item, '없는 값'))!.right).toBe(false); continue; }
      const right = await gradeSql(run, item, solved(item)); expect(right!.right, `${item.id} ${right!.note}`).toBe(true);
      if (item.form === 'fix') expect((await gradeSql(run, item, item.starter!))!.right, item.id).toBe(false);
      expect((await gradeSql(run, item, 'SELECT 1'))!.right, item.id).toBe(false);
    }
  }, 180_000);
  it('보이는 값을 외워 적은 답을 다른 자료로 가려낸다', async () => {
    let checked = 0;
    for (const item of questions) {
      if (item.form === 'read' || item.checks) continue;
      const table = lastTable(await one(sampleOf(item.db)!.script, solved(item)));
      const copied = `SELECT * FROM (VALUES ${table.rows.map(row => `(${row.map(cell => cell === null ? 'NULL' : cell.type === 'text' ? `'${cell.text}'` : cell.text).join(', ')})`).join(', ')})`;
      const verdict = await gradeSql(run, item, copied); expect(verdict!.right, item.id).toBe(false); expect(verdict!.note, item.id).toContain('다른 자료'); expect(verdict!.mine).toBeUndefined(); checked++;
    }
    expect(checked).toBeGreaterThan(55);
  }, 120_000);
  it('다르게 적은 맞는 답을 받고, 순서와 값의 차이를 말해 준다', async () => {
    const find = (id: string) => questions.find(item => item.id === id)!; const judge = async (id: string, sql: string) => (await gradeSql(run, find(id), sql))!;
    expect((await judge('SQL-0204', "select name, city from members where city = ‘부산’ or city = '서울'")).right).toBe(true); expect((await judge('SQL-0807', '')).right).toBe(false); expect((await judge('SQL-0809', "SELECT student_id FROM scores s WHERE subject = '수학' AND score IS NOT NULL AND NOT EXISTS (SELECT 1 FROM scores e WHERE e.student_id = s.student_id AND e.subject = '영어' AND e.score IS NOT NULL)")).right).toBe(true);
    const order = await judge('SQL-0301', 'SELECT title, price FROM books'); expect(order.note).toContain('순서'); expect(order.wanted!.rows.length).toBe(8); expect((await judge('SQL-0101', 'SELECT title FROM books')).note).toContain('열의 개수'); expect((await judge('SQL-0101', 'SELEC title')).error).toContain('syntax');
    expect((await judge('SQL-0908', 'BEGIN; UPDATE products SET stock = stock - 10 WHERE id = 1; INSERT INTO order_items VALUES (2, 1, 10);')).note).toContain('COMMIT'); expect((await judge('SQL-1004', 'CREATE TABLE reviews (id INTEGER PRIMARY KEY, stars INTEGER NOT NULL)')).note).toContain('막지 못했습니다');
    const table = lastTable(await one(library, "SELECT id, title FROM books WHERE id < 3")); expect(sameReading('2 파이썬 첫걸음\n1, 바다 지도', table, false)).toBe(true); expect(sameReading('2 파이썬 첫걸음\n1, 바다 지도', table, true)).toBe(false); expect(sameReading('1 바다 지도 2 ‘파이썬 첫걸음’', table, true)).toBe(true);
    const numbers = lastTable(await one('', 'SELECT 1 AS a UNION SELECT 2')); expect(sameReading('2, 1.0', numbers, false)).toBe(true); expect(sameReading('2, 1', numbers, true)).toBe(false); expect(differ(lastTable(await one('', 'SELECT 0.1 + 0.2')), lastTable(await one('', 'SELECT 0.3')), true)).toBeUndefined();
  });
});

describe('기록과 저장', () => {
  it('데이터베이스와 보관한 질의를 다루고, 손상된 것을 걸러 낸다', () => {
    const base = sampleBase('library'); expect(isPlain(base)).toBe(true); expect(setupOf(base)).toBe(library); expect(allBases([]).map(item => item.id)).toEqual(['library', 'school', 'shop']);
    const kept = keepQuery(base, '-- 비싼 책\nSELECT 1;', 5) as SqlBase; expect(kept.saved[0].name).toBe('비싼 책 SELECT 1;'); expect(keepQuery(kept, '-- 비싼 책\nSELECT 1;')).toContain('이미'); expect(isPlain(kept)).toBe(false); expect(keepQuery({ ...base, saved: Array.from({ length: sqlLimits.saved }, (_, i) => ({ id: 'q' + i, name: 'a', sql: String(i) })) }, 'x')).toContain('50개');
    const mine = createBase('  내\n자료 ', 'CREATE TABLE a (b);', 9); expect(mine.title).toBe('내 자료'); expect(readBase(JSON.parse(JSON.stringify(mine)), true)).toEqual(mine); expect(allBases([mine, kept]).map(item => item.id)).toEqual(['library', 'school', 'shop', mine.id]);
    const broken = { ...kept, saved: [...kept.saved, { id: 1 }] }; expect(readBase(broken)!.saved).toHaveLength(1); expect(readBase(broken, true)).toBeUndefined(); for (const bad of [null, [], { ...mine, id: '../a' }, { ...mine, now: 3 }, { ...mine, script: 'x'.repeat(sqlLimits.script + 1) }, { ...mine, updatedAt: -1 }]) expect(readBase(bad)).toBeUndefined();
    expect(() => readBases([mine, mine])).toThrow('SQL 실습'); expect(() => readBases({})).toThrow('SQL 실습'); expect(readBases([])).toEqual([]);
  });
  it('문제 기록은 문법 기록과 섞이지 않는다', () => {
    const book = recordAnswer(undefined, 'SQL-0101', true, 5); expect(readGrammar(book, true, 'sql')).toEqual(book); expect(() => readGrammar(book, true)).toThrow('문법 학습 기록'); expect(() => readGrammar(recordAnswer(undefined, 'PY-0101', true, 5), true, 'sql')).toThrow('SQL 학습 기록'); expect(Object.values(solvedByDay(book))).toEqual([1]);
  });
  describe('백업과 복원', () => {
    const data = createInitialData(), layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
    const extras = (databases?: SqlBase[]) => ({ settings: DEFAULT_SETTINGS, session: { ...data.session, testCases: [], sql: recordAnswer(undefined, 'SQL-0203', false, 7) }, layout, databases });
    const mine = createBase('내 자료', 'CREATE TABLE a (b);', 9), theirs = createBase('백업', '', 3);
    beforeAll(async () => { await api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, layout, undefined, undefined, [mine]); });
    it('v2 백업에 넣고, 없는 백업은 지금 자료를 지키고, 바꾸기 전 자료를 사본에 남긴다', async () => {
      const raw = backup.serializeBackup(data.projects, data.files, extras([mine])), read = backup.parseWorkspace(raw).extras!; expect(read.databases).toEqual([mine]); expect(read.session.sql!.answers['SQL-0203'].last).toBe('wrong'); expect(JSON.parse(backup.serializeBackup(data.projects, data.files, extras([]))).databases).toBeUndefined();
      const broken = JSON.parse(raw); broken.databases[0].draft = 1; expect(() => backup.parseWorkspace(JSON.stringify(broken))).toThrow('SQL 실습');
      expect((await api.loadBases()).map(item => item.title)).toEqual(['내 자료']); await api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, layout); expect(await api.loadBases()).toHaveLength(1);
      await api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, layout, raw, undefined, [theirs]); expect((await api.loadBases()).map(item => item.title)).toEqual(['백업']); expect(backup.parseWorkspace((await api.readBeforeRestore())!).extras!.databases!.map(item => item.title)).toEqual(['내 자료']);
      expect(await api.changeBase(theirs.id, old => ({ ...old!, draft: 'x' }))).toBe(true); expect((await api.loadBases())[0].draft).toBe('x'); expect(await api.changeBase(theirs.id, () => null)).toBe(true); expect(await api.loadBases()).toEqual([]);
    });
  });
});
