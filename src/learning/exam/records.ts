import { extensionOf, isLanguage } from '../../engines/languages';
import type { Language } from '../../types/ide';
import { getLearningTopicById } from '../index';
import { problemBank, type CodingProblem } from '../problemBank';
import { topicOfProblem } from '../topicProblems';

/** 치르는 중인 시험. 문제의 내용은 넣지 않고 번호만 기억한다. */
export interface ExamSheet {
  no: number;
  startedAt: number;
  minutes: number;
  language: Language;
  problems: string[];
  /** 멈추지 않았을 때 끝나는 시각 */
  endsAt?: number;
  /** 멈춘 동안 남은 시간 */
  left?: number;
  pauses: number;
  /** 제출했거나 시간이 끝난 뒤의 코드. 채점은 이 코드로만 한다. */
  handed?: { at: number; usedMs: number; timeUp: boolean; codes: Record<string, string> };
  /** 채점을 마친 문제. 앱을 닫아도 남은 문제부터 이어서 채점한다. */
  graded: ExamItem[];
}
/** 처음으로 통과하지 못한 까닭 */
export type ExamTrouble = 'compile' | 'runtime' | 'timeout' | 'output';
export interface ExamItem { id: string; passed: number; total: number; trouble?: ExamTrouble; empty?: true; /** 내 문제는 지우거나 번호가 바뀔 수 있어 이름을 함께 남긴다. */ own?: OwnMark }
/** at은 문제를 만든 시각이다. 번호가 같아도 만든 시각이 다르면 다른 문제다. */
export interface OwnMark { title: string; at: number; topicId?: string }
/** 결과에 적힌 문제와 지금 있는 문제가 같은가 */
export const isSameProblem = (item: ExamItem, problem: CodingProblem | undefined): problem is CodingProblem => !!problem && !problem.gone && (item.own ? problem.own?.createdAt === item.own.at : !problem.own);
/** 주제를 정하지 않은 내 문제는 주제가 없다. */
export const itemTopic = (item: ExamItem) => item.own ? item.own.topicId : topicOf(item.id);
export interface ExamResult {
  no: number;
  startedAt: number;
  minutes: number;
  usedMs: number;
  timeUp: boolean;
  pauses: number;
  language: Language;
  items: ExamItem[];
}
export interface ExamBook { version: 1; count: number; current?: ExamSheet; results: ExamResult[] }

export const emptyExams: ExamBook = { version: 1, count: 0, results: [] };
export const maxResults = 50;
export const maxProblems = 8;
export const examMinutes = [20, 30, 40, 60, 90, 120, 150, 180] as const;

export const examFileName = (id: string, no: number, lang: Language) => `${id}_exam${no}${extensionOf(lang)}`;
export const topicOf = (id: string) => topicOfProblem(id) ?? problemBank.find(problem => problem.id === id)?.topicId;
export const solved = (item: ExamItem) => !item.empty && item.passed === item.total;

export function startExam(book: ExamBook = emptyExams, problems: string[], minutes: number, language: Language, now = Date.now()): ExamBook {
  const no = book.count + 1;
  return { ...book, count: no, current: { no, startedAt: now, minutes, language, problems, endsAt: now + minutes * 60000, pauses: 0, graded: [] } };
}
/** 시간을 재는 데 필요한 것. 코드 읽기 시험도 같은 시계를 쓴다. */
export type Clocked = Pick<ExamSheet, 'minutes' | 'endsAt' | 'left'> & { handed?: unknown };
/** 남은 시간. 기기의 시계를 되돌려도 처음 정한 시간을 넘지 않는다. */
export const remaining = (sheet: Clocked, now = Date.now()) =>
  sheet.handed ? 0 : Math.max(0, Math.min(sheet.minutes * 60000, sheet.left ?? sheet.endsAt! - now));
export const isPaused = (sheet: Clocked) => !sheet.handed && sheet.left !== undefined;

const change = (book: ExamBook | undefined, no: number, next: (sheet: ExamSheet) => ExamSheet) =>
  book?.current?.no === no ? { ...book, current: next(book.current) } : book;

export const pauseExam = (book: ExamBook | undefined, no: number, now = Date.now()) => change(book, no, sheet => {
  const left = remaining(sheet, now);
  if (sheet.handed || isPaused(sheet) || !left) return sheet;
  const { endsAt: _, ...rest } = sheet;
  return { ...rest, left, pauses: sheet.pauses + 1 };
});
export const resumeExam = (book: ExamBook | undefined, no: number, now = Date.now()) => change(book, no, sheet => {
  if (!isPaused(sheet)) return sheet;
  const { left, ...rest } = sheet;
  return { ...rest, endsAt: now + left! };
});
export const handIn = (book: ExamBook | undefined, no: number, codes: Record<string, string>, now = Date.now()) => change(book, no, sheet => {
  if (sheet.handed) return sheet;
  const left = remaining(sheet, now), { left: _, endsAt, ...rest } = sheet;
  return { ...rest, handed: { at: left ? now : Math.min(now, endsAt ?? now), usedMs: sheet.minutes * 60000 - left, timeUp: !left, codes } };
});
/** 마지막 문제까지 채점하면 결과로 옮기고 치르는 중인 시험을 비운다. */
export const gradeItem = (book: ExamBook | undefined, no: number, item: ExamItem): ExamBook | undefined => {
  const sheet = book?.current;
  if (!book || sheet?.no !== no || !sheet.handed || sheet.graded.some(old => old.id === item.id)) return book;
  const graded = [...sheet.graded, item];
  if (graded.length < sheet.problems.length) return { ...book, current: { ...sheet, graded } };
  const { startedAt, minutes, pauses, language, problems, handed: { usedMs, timeUp } } = sheet;
  const items = problems.map(id => graded.find(old => old.id === id)!), { current: _, ...rest } = book;
  return { ...rest, results: [{ no, startedAt, minutes, usedMs, timeUp, pauses, language, items }, ...book.results].slice(0, maxResults) };
};
export const dropExam = (book: ExamBook | undefined, no: number): ExamBook | undefined => {
  if (book?.current?.no !== no) return book;
  const { current: _, ...rest } = book;
  return rest;
};

export interface TopicScore { topicId: string; tried: number; missed: number }
/** 시험에서 틀린 주제. 같은 문제를 뒤에 맞혔으면 뒤의 결과만 센다. */
export function topicScores(results: readonly ExamResult[]): TopicScore[] {
  const latest = new Map<string, ExamItem>();
  for (const result of results) for (const item of result.items) { const key = item.own ? `${item.id}/${item.own.at}` : item.id; if (!latest.has(key)) latest.set(key, item); }
  const scores = new Map<string, TopicScore>();
  for (const item of latest.values()) {
    const topicId = itemTopic(item);
    if (!topicId) continue;
    const score = scores.get(topicId) ?? { topicId, tried: 0, missed: 0 };
    scores.set(topicId, { topicId, tried: score.tried + 1, missed: score.missed + Number(!solved(item)) });
  }
  return [...scores.values()].sort((a, b) => b.missed / b.tried - a.missed / a.tried || b.missed - a.missed);
}
export const weakTopics = (results: readonly ExamResult[]) => topicScores(results).filter(score => score.missed);

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const integer = (x: unknown, low: number, high = Number.MAX_SAFE_INTEGER): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
const time = (x: unknown): x is number => integer(x, 1, 8640000000000000);
const idPattern = /^(?:CS-\d{3}|[A-Z]{2}-\d{4})$/;
const troubles: readonly unknown[] = ['compile', 'runtime', 'timeout', 'output'];

function readMark(raw: unknown): OwnMark | undefined {
  if (!object(raw) || typeof raw.title !== 'string' || !raw.title || raw.title.length > 60 || !time(raw.at) || (raw.topicId !== undefined && typeof raw.topicId !== 'string')) return;
  return { title: raw.title, at: raw.at, ...(raw.topicId && getLearningTopicById(raw.topicId as string) ? { topicId: raw.topicId as string } : {}) };
}
function readItem(raw: unknown): ExamItem | undefined {
  if (!object(raw)) return;
  const { id, passed, total, trouble, empty } = raw, own = raw.own === undefined ? undefined : readMark(raw.own);
  if (typeof id !== 'string' || !idPattern.test(id) || !integer(total, 1, 1000) || !integer(passed, 0, total)
    || (trouble !== undefined && !troubles.includes(trouble)) || (empty !== undefined && (empty !== true || passed > 0))
    || (passed === total && trouble !== undefined) || (raw.own !== undefined && (!own || !id.startsWith('MY-')))) return;
  return { id, passed, total, ...(trouble ? { trouble: trouble as ExamTrouble } : {}), ...(empty ? { empty } : {}), ...(own ? { own } : {}) };
}
const readItems = (raw: unknown) => {
  if (!Array.isArray(raw)) return;
  const items = raw.map(readItem);
  return items.every(item => item !== undefined) && new Set(items.map(item => item.id)).size === items.length ? items : undefined;
};
function readBase(raw: Record<string, unknown>) {
  const { no, startedAt, minutes, pauses, language } = raw;
  return integer(no, 1) && time(startedAt) && integer(minutes, 1, 600) && integer(pauses, 0) && isLanguage(language)
    ? { no, startedAt, minutes, pauses, language: language as Language } : undefined;
}
function readResult(raw: unknown): ExamResult | undefined {
  if (!object(raw)) return;
  const base = readBase(raw), items = readItems(raw.items), { usedMs, timeUp } = raw;
  if (!base || !items?.length || items.length > maxProblems || !integer(usedMs, 0, base.minutes * 60000) || typeof timeUp !== 'boolean') return;
  return { ...base, usedMs, timeUp, items };
}
function readSheet(raw: unknown): ExamSheet | undefined {
  if (!object(raw)) return;
  const base = readBase(raw), graded = readItems(raw.graded), { problems, endsAt, left, handed } = raw;
  if (!base || !graded || !Array.isArray(problems) || !problems.length || problems.length > maxProblems || new Set(problems).size !== problems.length
    || !problems.every(id => typeof id === 'string' && idPattern.test(id)) || !graded.every(item => problems.includes(item.id))) return;
  const sheet = { ...base, problems: problems as string[], graded };
  if (handed !== undefined) {
    if (!object(handed) || !time(handed.at) || !integer(handed.usedMs, 0, base.minutes * 60000) || typeof handed.timeUp !== 'boolean' || !object(handed.codes)
      || !Object.entries(handed.codes).every(([id, code]) => problems.includes(id) && typeof code === 'string')) return;
    return { ...sheet, handed: { at: handed.at, usedMs: handed.usedMs, timeUp: handed.timeUp, codes: handed.codes as Record<string, string> } };
  }
  if (graded.length || (endsAt === undefined) === (left === undefined)) return;
  if (left !== undefined) return integer(left, 1, base.minutes * 60000) ? { ...sheet, left } : undefined;
  return time(endsAt) ? { ...sheet, endsAt } : undefined;
}
/** 기기 사본에서는 읽을 수 있는 결과를 살리고, 전체 복원에서는 손상된 자료로 교체하기 전에 중단한다. */
export function readExams(raw: unknown, strict = false): ExamBook | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 모의시험 기록을 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !Array.isArray(raw.results)) { invalid(); return; }
  const results = raw.results.map(readResult), kept = results.filter(result => result !== undefined);
  if (kept.length !== results.length || new Set(kept.map(result => result.no)).size !== kept.length || kept.length > maxResults) invalid();
  const current = raw.current === undefined ? undefined : readSheet(raw.current);
  if (raw.current !== undefined && !current) invalid();
  const highest = Math.max(0, ...kept.map(result => result.no), current?.no ?? 0);
  if (!integer(raw.count, highest)) invalid();
  return { version: 1, count: integer(raw.count, highest) ? raw.count : highest, ...(current ? { current } : {}), results: kept.slice(0, maxResults) };
}
/** 백업에는 끝난 시험만 넣는다. 며칠 뒤에 복원하면 치르던 시험의 시간은 이미 끝났기 때문이다. */
export function portableExams(book: ExamBook | undefined): ExamBook | undefined {
  if (!book) return;
  const { current: _, ...rest } = book;
  return rest;
}
/** 복원해도 지금 치르는 시험은 끊지 않는다. 번호는 겹치지 않게 큰 쪽을 따른다. */
export function restoreExams(imported: ExamBook | undefined, now: ExamBook | undefined): ExamBook | undefined {
  if (!imported) return now;
  return { ...portableExams(imported)!, count: Math.max(imported.count, now?.count ?? 0), ...(now?.current ? { current: now.current } : {}) };
}
