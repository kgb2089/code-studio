import type { Sample } from '../samples';

export type SqlForm = 'read' | 'blank' | 'fix' | 'write';
export type SqlLevel = '입문' | '기초' | '중급';
export const sqlForms: Record<SqlForm, string> = { read: '결과 맞히기', blank: '빈칸 채우기', fix: '틀린 질의 고치기', write: '질의 작성' };
interface Base {
  /** SQL-0104처럼 주제 두 자리와 문제 두 자리로 적는다. 한 번 정한 번호는 바꾸지 않는다. */
  id: string;
  level: SqlLevel;
  title: string;
  ask: string;
  db: Sample['id'];
  hint: string;
  explain: string;
}
interface Checks {
  /** 자료를 바꾸는 문제에서 실행한 뒤에 확인할 문장. 막혀야 하는 문장은 오류의 종류를 견준다. */
  checks?: string[];
}
export interface ReadSql extends Base { form: 'read'; sql: string }
export interface BlankSql extends Base, Checks {
  form: 'blank';
  /** 빈칸은 [[답]]으로 적는다. 화면에는 번호만 보인다. */
  sql: string;
}
export interface WriteSql extends Base, Checks {
  form: 'fix' | 'write';
  /** 고칠 질의나 시작할 글 */
  starter?: string;
  sql: string;
  /** 줄의 순서까지 맞아야 한다. */
  ordered?: boolean;
}
export type SqlQuestion = ReadSql | BlankSql | WriteSql;
export interface SqlPart { title: string; text: string[]; db?: Sample['id']; sql?: string }
export interface SqlTopic { id: string; title: string; summary: string; parts: SqlPart[]; mistakes: { wrong: string; why: string }[]; questions: SqlQuestion[] }

const holes = /\[\[([\s\S]*?)\]\]/g;
export const solved = (question: SqlQuestion) => question.form === 'blank' ? question.sql.replace(holes, '$1') : question.sql;
export const blanksOf = (sql: string) => [...sql.matchAll(holes)].map(found => found[1]);
/** 빈칸 앞뒤의 글. 빈칸은 두 글 사이에 하나씩 있다. */
export const aroundBlanks = (sql: string) => sql.split(/\[\[[\s\S]*?\]\]/);
export const fillSql = (sql: string, values: readonly string[]) => aroundBlanks(sql).reduce((text, part, i) => text + (i ? values[i - 1] ?? '' : '') + part, '');
