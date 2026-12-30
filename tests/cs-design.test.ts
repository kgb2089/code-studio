import { describe, expect, it } from 'vitest';
import { answerText, fullMarks } from '../src/learning/cs/check';
import { bonds, bondSteps, changes, convert, firstBonds, firstChanges, home, layerSteps, models, modelSteps, randomBonds, randomChanges, randomModel } from '../src/learning/cs/data/engine/design';
import { after, aimed, answer, askSteps, canEdit, firstAsk, firstRight, firstScores, firstViews, given, groups, holders, kept, mayPass, nullAnswers, nullAsks, nullSteps, people, randomAsk, randomRight, randomScores, randomViews, rightSteps, sqlOf, viewSteps, views, type Ask, type Score } from '../src/learning/cs/data/engine/query';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';
import { runSql, type RunSql } from '../src/sql/runner';
import { runSnippet, useSnippetEngines } from './fixtures/snippetRunner';

const contents = await Promise.all(['DB-07', 'DB-08'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
/** 걸음마다 답이 하나 있고, 틀린 것을 고르면 까닭이 나온다. */
const sound = (steps: readonly WalkStep[], fewest = 5) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(13);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels.length).toBeLessThan(5); expect(labels[step.right], step.now + step.ask).toBeTruthy(); const all = [step.now, step.ask, step.told, ...step.options.map(option => option.label + (option.note ?? '')), ...labels.map((_, i) => step.why(i))].join('\n'); expect(all.replaceAll('NULL', '')).not.toMatch(/undefined|NaN|null|\[object/); expect(step.told).toMatch(/다\.$/); for (let i = 0; i < labels.length; i++) if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); } };
const answers = (steps: readonly WalkStep[]) => steps.map(step => step.options[step.right].label);
const both = <T>(first: T, make: (random: () => number) => T, look: (value: T) => void) => { look(first); for (let seed = 1; seed <= 150; seed++) look(make(seeded(seed))); };

describe('ER 모델', () => {
  it('대응수는 두 문장에서 정해진다', () => { for (const { lines, ratio } of bonds) { const many = (line: string) => /여러/.test(line) ? 'N' : '1', [right, left] = lines.map(many); expect(`${left}:${right}`.replace('N:N', 'N:M')).toBe(ratio); } both(firstBonds, randomBonds, list => { expect(new Set(list.map(bond => bond.ratio)).size).toBe(4); expect(list.filter(bond => home(bond) === '새 표').map(bond => bond.ratio)).toEqual(['N:M']); sound(bondSteps(list), 8); }); });
  it('표로 바꾸면 기본키는 열 안에 있고 외래키는 다른 표의 기본키이다', () => {
    for (const model of models) { const sheets = convert(model); expect(sheets).toHaveLength(3 + 1 + 1 + Number(!!model.multi)); expect(new Set(sheets.map(sheet => sheet.name)).size).toBe(sheets.length); const keys = sheets.slice(0, 3).map(sheet => sheet.key[0]); for (const sheet of sheets) { expect(new Set(sheet.columns).size).toBe(sheet.columns.length); for (const key of [...sheet.key, ...sheet.outer]) expect(sheet.columns).toContain(key); for (const outer of sheet.outer) expect(keys).toContain(outer); } expect(sheets.flatMap(sheet => sheet.outer)).toHaveLength(1 + 2 + 1 + Number(!!model.multi)); sound(modelSteps(model), 6); }
    for (let seed = 1; seed <= 40; seed++) expect(models).toContain(randomModel(seeded(seed)));
  });
  it('데이터 독립성: 개념이 바뀌면 논리적, 내부가 바뀌면 물리적이다', () => { expect(['외부', '개념', '내부'].map(layer => changes.filter(change => change.layer === layer).length)).toEqual([2, 3, 3]); both(firstChanges, randomChanges, list => { expect(new Set(list.map(change => change.layer)).size).toBe(3); const said = answers(layerSteps(list)); expect(said.filter(each => each === '논리적 독립성')).toHaveLength(list.filter(change => change.layer === '개념').length); expect(said.filter(each => each === '물리적 독립성')).toHaveLength(list.filter(change => change.layer === '내부').length); sound(layerSteps(list), 7); }); });
});

describe('SQL의 계산', () => {
  useSnippetEngines();
  const run: RunSql = async (language, list) => { const results = []; for (const { code, stdin } of list) results.push(await runSnippet(language, code, stdin)); return results; };
  const rows = async (setup: string, ...asks: string[]) => { const report = (await runSql(run, [{ setup, then: asks.map(ask => [ask]) }]))![0]; expect(report.error).toBeUndefined(); return report.then.map(table => { if ('error' in table) throw new Error(table.error); return table.rows.map(row => row.map(cell => cell?.text ?? null)); }); };
  const sales = ({ rows: list }: Ask) => `CREATE TABLE 판매(번호 INTEGER, 지점 TEXT, 수량 INTEGER);INSERT INTO 판매 VALUES ${list.map(row => `(${row.no},'${row.shop}',${row.count})`).join(',')};`;
  const exam = (scores: readonly Score[]) => `CREATE TABLE 시험(이름 TEXT, 점수 INTEGER);INSERT INTO 시험 VALUES ${scores.map((score, i) => `('${people[i]}',${score ?? 'NULL'})`).join(',')};`;
  it('묶고 고르는 질의가 SQLite의 결과와 같다', async () => {
    both(firstAsk, randomAsk, ask => { sound(askSteps(ask), 6); expect(answer(ask).length).toBeLessThan(groups(ask).length); expect(kept(ask).length).toBeLessThan(8); });
    for (const ask of [firstAsk, ...[1, 2, 3, 4, 5, 6].map(seed => randomAsk(seeded(seed)))]) { const [got] = await rows(sales(ask), sqlOf(ask)); expect(got).toEqual(answer(ask).map(group => [group.shop, String(group.sum)])); }
  }, 60000);
  it('NULL을 세고 견준 결과가 SQLite와 같다', async () => {
    both(firstScores, randomScores, scores => sound(nullSteps(scores), 6));
    for (const scores of [firstScores, ...[1, 2, 3, 4].map(seed => randomScores(seeded(seed)))]) { const asks = nullAsks.map(text => (text.startsWith('WHERE') ? 'SELECT COUNT(*) FROM 시험 ' + text : text).replace('값', String(aimed(scores)))); expect((await rows(exam(scores), ...asks)).map(got => Number(got[0][0]))).toEqual(nullAnswers(scores)); }
  }, 60000);
  it('문제의 답도 실행해 본 것과 같다', async () => {
    const list = find('DB-0805', 'fill').ask.match(/차례로 (.+)입니다/)![1].split(', ').map(each => each === 'NULL' ? null : Number(each)), found = await rows(exam(list), 'SELECT COUNT(*) FROM 시험', 'SELECT COUNT(점수) FROM 시험', 'SELECT AVG(점수) FROM 시험', 'SELECT COUNT(*) FROM 시험 WHERE 점수 <> 80'); expect(found.map(got => String(Number(got[0][0])))).toEqual(blanks('DB-0805'));
    const loan = find('DB-0808', 'number'); expect(await rows(`CREATE TABLE 대여(번호 INTEGER, 회원 TEXT, 요금 INTEGER);INSERT INTO 대여 VALUES ${loan.table!.rows.map(([no, who, fee]) => `(${no},'${who}',${fee})`).join(',')};`, loan.code!.replace(';', ''))).toEqual([[['가', '4500'], ['다', '4500']]]); expect(loan.answer).toBe(2);
    const book = find('DB-0806', 'word'); expect(await rows("CREATE TABLE 책(책번호 INTEGER, 제목 TEXT);CREATE TABLE 대출(대출번호 INTEGER, 책번호 INTEGER);INSERT INTO 책 VALUES (1,'가'),(2,'나'),(3,'다');INSERT INTO 대출 VALUES (1,1),(2,3),(3,1);", book.code!.replace('____', book.answers[0]).replace(';', ''))).toEqual([[['나']]]);
    const base = (action: string) => `PRAGMA foreign_keys=ON;CREATE TABLE 부서(부서번호 INTEGER PRIMARY KEY);CREATE TABLE 직원(사번 INTEGER, 부서번호 INTEGER REFERENCES 부서(부서번호) ON DELETE ${action});INSERT INTO 부서 VALUES (10),(20),(30);INSERT INTO 직원 VALUES (1,10),(2,10),(3,20),(4,NULL);`, cut = 'DELETE FROM 부서 WHERE 부서번호 = 10;';
    const left = [(await rows(base('CASCADE') + cut, 'SELECT COUNT(*) FROM 직원'))[0][0][0], (await rows(base('SET NULL') + cut, 'SELECT COUNT(*) FROM 직원 WHERE 부서번호 IS NULL'))[0][0][0]], [stopped] = (await runSql(run, [{ setup: base('RESTRICT'), sql: cut }]))!; expect(stopped.error?.text).toMatch(/FOREIGN KEY|외래키/i); expect([...left, '3']).toEqual(blanks('DB-0809'));
  }, 60000);
  it('뷰: 고칠 수 없는 뷰에는 까닭이 하나씩 있다', () => { for (const view of views) { const odd = /AVG|COUNT|DISTINCT|JOIN| \+ /.test(view.sql); expect(canEdit(view), view.name).toBe(!odd); } both(firstViews, randomViews, list => { expect(list.filter(canEdit)).toHaveLength(2); sound(viewSteps(list), 6); }); });
  it('권한: 거두면 그 사람을 거쳐 온 것까지 사라지고, 다른 길로 받은 것은 남는다', () => {
    expect(given(firstRight).map(each => each.from + each.to)).toEqual(['AB', 'BC', 'AD']); expect([...holders(after(firstRight))]).toEqual(['D']);
    both(firstRight, randomRight, right => { const ok = given(right); for (const each of ok) expect(mayPass(ok, each.from)).toBe(true); for (const each of right.tries.filter(each => !ok.includes(each))) expect(each.from).not.toBe('A'); const left = after(right); expect(holders(left).has(right.cut)).toBe(left.some(each => each.to === right.cut)); for (const who of holders(left)) { const seen = new Set<string>(), back = (to: string): boolean => to === 'A' || !seen.has(to) && !!seen.add(to) && left.some(each => each.to === to && (each.from === 'A' || left.some(up => up.to === each.from && up.pass)) && back(each.from)); expect(back(who)).toBe(true); } sound(rightSteps(right), 7); });
  });
});

describe('문제의 답', () => {
  it('표의 수와 차수', () => { const { ask } = find('DB-0707', 'number'), [strong, weak, , many, multi] = [...ask.matchAll(/(\d)개/g)].map(found => Number(found[1])); expect(strong + weak + many + multi).toBe(find('DB-0707', 'number').answer); expect(['사번', '이름', '생일', '시', '구', '동', '부서번호', '관리자']).toHaveLength(find('DB-0708', 'number').answer); });
  it('서술형은 주제마다 마지막 하나이고 만점은 4점이다', () => { for (const content of contents) { const essays = content.questions.filter(question => question.form === 'essay'); expect(essays).toEqual([content.questions.at(-1)]); expect(fullMarks(essays[0])).toBe(4); expect(answerText(essays[0]).split('\n')).toHaveLength(3); } });
});
