import type { StudyLanguage as Language } from '../../types/ide';
import { grammarTopics, languageOf, topicOf } from '../grammar/topics';
import { isPaused as paused, remaining as timeLeft } from '../exam/records';
import type { Form } from '../grammar/types';

/** 코드를 쓰지 않는 문제만 낸다. */
export type ReadForm = Exclude<Form, 'write'>;
export const readForms: readonly ReadForm[] = ['output', 'blank', 'bug'];
/** 치르는 중인 코드 읽기 시험. 문제는 번호만, 답은 쓰는 대로 담는다. */
export interface ReadingSheet {
  no: number;
  startedAt: number;
  minutes: number;
  questions: string[];
  answers: Record<string, string[]>;
  /** 멈추지 않았을 때 끝나는 시각 */
  endsAt?: number;
  /** 멈춘 동안 남은 시간 */
  left?: number;
  pauses: number;
  handed?: { usedMs: number; timeUp: boolean };
  /** 채점을 마친 문제. 실행이 필요한 빈칸 문제 때문에 나누어 적는다. */
  graded: ReadingItem[];
}
export interface ReadingItem { id: string; right: boolean; answers: string[]; form: ReadForm }
export interface ReadingResult { no: number; startedAt: number; minutes: number; usedMs: number; timeUp: boolean; pauses: number; items: ReadingItem[] }
export interface ReadingBook { version: 1; count: number; current?: ReadingSheet; results: ReadingResult[] }

export const emptyReading: ReadingBook = { version: 1, count: 0, results: [] };
export const maxReadings = 50, maxQuestions = 30;
export const readingPresets = [{ id: 'short', label: '짧게', count: 10, minutes: 10 }, { id: 'usual', label: '보통', count: 20, minutes: 25 }, { id: 'long', label: '길게', count: 30, minutes: 40 }] as const;
export const readingMinutes = [5, 10, 15, 20, 25, 30, 40, 50, 60] as const, readingCounts = [5, 10, 15, 20, 25, 30] as const;
export const isEmpty = (answers: readonly string[] | undefined) => !answers?.some(answer => answer.trim());

export function startReading(book: ReadingBook = emptyReading, questions: string[], minutes: number, now = Date.now()): ReadingBook {
  const no = book.count + 1;
  return { ...book, count: no, current: { no, startedAt: now, minutes, questions, answers: {}, endsAt: now + minutes * 60000, pauses: 0, graded: [] } };
}
export { remaining as timeLeft, isPaused as paused } from '../exam/records';
const change = (book: ReadingBook | undefined, no: number, next: (sheet: ReadingSheet) => ReadingSheet) => {
  if (book?.current?.no !== no) return book;
  const current = next(book.current); return current === book.current ? book : { ...book, current };
};
export const pauseReading = (book: ReadingBook | undefined, no: number, now = Date.now()) => change(book, no, sheet => {
  const left = timeLeft(sheet, now);
  if (sheet.handed || paused(sheet) || !left) return sheet;
  const { endsAt: _, ...rest } = sheet; return { ...rest, left, pauses: sheet.pauses + 1 };
});
export const resumeReading = (book: ReadingBook | undefined, no: number, now = Date.now()) => change(book, no, sheet => {
  if (!paused(sheet)) return sheet;
  const { left, ...rest } = sheet; return { ...rest, endsAt: now + left! };
});
/** 시간이 끝난 뒤에 도착한 답은 받지 않는다. */
export const answerReading = (book: ReadingBook | undefined, no: number, id: string, answers: string[], now = Date.now()) => change(book, no, sheet =>
  sheet.handed || paused(sheet) || !timeLeft(sheet, now) || !sheet.questions.includes(id) ? sheet : { ...sheet, answers: { ...sheet.answers, [id]: answers.map(answer => answer.slice(0, maxAnswer)) } });
export const handReading = (book: ReadingBook | undefined, no: number, now = Date.now()) => change(book, no, sheet => {
  if (sheet.handed) return sheet;
  const left = timeLeft(sheet, now), { left: _, endsAt: _e, ...rest } = sheet;
  return { ...rest, handed: { usedMs: sheet.minutes * 60000 - left, timeUp: !left } };
});
/** 마지막 문제까지 채점하면 결과로 옮긴다. */
export const markReading = (book: ReadingBook | undefined, no: number, item: ReadingItem): ReadingBook | undefined => {
  const sheet = book?.current;
  if (!book || sheet?.no !== no || !sheet.handed || !sheet.questions.includes(item.id) || sheet.graded.some(old => old.id === item.id)) return book;
  const graded = [...sheet.graded, item];
  if (graded.length < sheet.questions.length) return { ...book, current: { ...sheet, graded } };
  const { startedAt, minutes, pauses, questions, handed: { usedMs, timeUp } } = sheet, { current: _, ...rest } = book;
  return { ...rest, results: [{ no, startedAt, minutes, usedMs, timeUp, pauses, items: questions.map(id => graded.find(old => old.id === id)!) }, ...book.results].slice(0, maxReadings) };
};
export const dropReading = (book: ReadingBook | undefined, no: number): ReadingBook | undefined => {
  if (book?.current?.no !== no) return book;
  const { current: _, ...rest } = book; return rest;
};

export interface ReadScore { id: string; tried: number; missed: number }
/** 같은 문제가 여러 번 나왔으면 나중 시험의 결과만 센다. */
export function readingScores(results: readonly ReadingResult[], by: (item: ReadingItem) => string | undefined): ReadScore[] {
  const latest = new Map<string, { at: number; item: ReadingItem }>(), scores = new Map<string, ReadScore>();
  for (const { startedAt, items } of results) for (const item of items) if (!latest.has(item.id) || latest.get(item.id)!.at < startedAt) latest.set(item.id, { at: startedAt, item });
  for (const { item } of latest.values()) {
    const id = by(item); if (!id) continue;
    const old = scores.get(id) ?? { id, tried: 0, missed: 0 }; scores.set(id, { id, tried: old.tried + 1, missed: old.missed + Number(!item.right) });
  }
  return [...scores.values()].sort((a, b) => b.missed / b.tried - a.missed / a.tried || b.missed - a.missed || a.id.localeCompare(b.id));
}
export const weakGrammar = (results: readonly ReadingResult[]) => readingScores(results, item => topicOf(item.id)?.id).filter(score => score.missed);

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const integer = (x: unknown, low: number, high = Number.MAX_SAFE_INTEGER): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
const time = (x: unknown): x is number => integer(x, 1, 8640000000000000);
const idPattern = /^(?:PY|C)-\d{4}$/, maxAnswer = 2000;
const readAnswers = (raw: unknown): string[] | undefined => Array.isArray(raw) && raw.length <= 20 && raw.every(answer => typeof answer === 'string' && answer.length <= maxAnswer) ? [...raw] : undefined;
const isId = (raw: unknown): raw is string => typeof raw === 'string' && idPattern.test(raw);
function readItem(raw: unknown): ReadingItem | undefined {
  if (!object(raw)) return;
  const answers = readAnswers(raw.answers), { id, right, form } = raw;
  return isId(id) && typeof right === 'boolean' && answers && readForms.includes(form as ReadForm) && !(right && isEmpty(answers)) ? { id, right, answers, form: form as ReadForm } : undefined;
}
function readItems(raw: unknown): ReadingItem[] | undefined {
  if (!Array.isArray(raw) || raw.length > maxQuestions) return;
  const items = raw.map(readItem); return items.every(item => item !== undefined) && new Set(items.map(item => item.id)).size === items.length ? items : undefined;
}
function readBase({ no, startedAt, minutes, pauses }: Record<string, unknown>) { return integer(no, 1) && time(startedAt) && integer(minutes, 1, 600) && integer(pauses, 0) ? { no, startedAt, minutes, pauses } : undefined; }
function readResult(raw: unknown): ReadingResult | undefined {
  if (!object(raw)) return;
  const base = readBase(raw), items = readItems(raw.items), { usedMs, timeUp } = raw;
  return base && items?.length && integer(usedMs, 0, base.minutes * 60000) && typeof timeUp === 'boolean' ? { ...base, usedMs, timeUp, items } : undefined;
}
function readSheet(raw: unknown): ReadingSheet | undefined {
  if (!object(raw)) return;
  const base = readBase(raw), graded = readItems(raw.graded), { questions, answers, endsAt, left, handed } = raw;
  if (!base || !graded || !Array.isArray(questions) || !questions.length || questions.length > maxQuestions || !questions.every(isId) || new Set(questions).size !== questions.length || !object(answers) || !graded.every(item => questions.includes(item.id))) return;
  const kept: Record<string, string[]> = {};
  for (const [id, value] of Object.entries(answers)) { const list = readAnswers(value); if (!list || !questions.includes(id)) return; kept[id] = list; }
  const sheet = { ...base, questions: [...questions] as string[], answers: kept, graded };
  if (handed !== undefined) return object(handed) && integer(handed.usedMs, 0, base.minutes * 60000) && typeof handed.timeUp === 'boolean' ? { ...sheet, handed: { usedMs: handed.usedMs, timeUp: handed.timeUp } } : undefined;
  if (graded.length || (endsAt === undefined) === (left === undefined)) return;
  if (left !== undefined) return integer(left, 1, base.minutes * 60000) ? { ...sheet, left } : undefined;
  return time(endsAt) ? { ...sheet, endsAt } : undefined;
}
/** 기기 사본에서는 읽을 수 있는 결과를 살리고, 전체 복원에서는 손상된 자료로 교체하기 전에 중단한다. */
export function readReading(raw: unknown, strict = false): ReadingBook | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 코드 읽기 시험 기록을 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !Array.isArray(raw.results)) { invalid(); return; }
  const results = raw.results.map(readResult), kept = results.filter(result => result !== undefined), current = raw.current === undefined ? undefined : readSheet(raw.current);
  if (kept.length !== results.length || new Set(kept.map(result => result.no)).size !== kept.length || kept.length > maxReadings || (raw.current !== undefined && !current)) invalid();
  const highest = Math.max(0, ...kept.map(result => result.no), current?.no ?? 0);
  if (!integer(raw.count, highest)) invalid();
  return { version: 1, count: integer(raw.count, highest) ? raw.count : highest, ...(current ? { current } : {}), results: kept.slice(0, maxReadings) };
}
/** 백업에는 끝난 시험만 넣는다. */
export const portableReading = (book: ReadingBook | undefined): ReadingBook | undefined => { if (!book) return; const { current: _, ...rest } = book; return rest; };
/** 복원해도 지금 치르는 시험은 끊지 않는다. */
export const restoreReading = (imported: ReadingBook | undefined, now: ReadingBook | undefined): ReadingBook | undefined => !imported ? now
  : { ...portableReading(imported)!, count: Math.max(imported.count, now?.count ?? 0), ...(now?.current ? { current: now.current } : {}) };
/** 시험은 시작한 시각으로 구분한다. 번호가 겹치면 백업의 시험에 새 번호를 붙인다. */
export function mergeReading(mine: ReadingBook | undefined, theirs: ReadingBook | undefined): ReadingBook | undefined {
  if (!mine || !theirs) return mine ?? portableReading(theirs);
  const known = new Set(mine.results.map(result => result.startedAt));
  const kept = [...mine.results, ...theirs.results.filter(result => !known.has(result.startedAt))].sort((a, b) => b.startedAt - a.startedAt).slice(0, maxReadings), fresh = kept.filter(result => !known.has(result.startedAt)).reverse();
  const numbers = new Set([...mine.results.map(result => result.no), ...(mine.current ? [mine.current.no] : [])]); let count = Math.max(mine.count, theirs.count);
  const placed = new Map(fresh.map(result => { const no = numbers.has(result.no) ? ++count : result.no; numbers.add(no); return [result, { ...result, no }]; }));
  return { ...mine, count, results: kept.map(result => placed.get(result) ?? result) };
}
export type ReadLanguage = Language | 'both';
export const topicsFor = (language: ReadLanguage) => grammarTopics.filter(topic => topic.count > 0 && (language === 'both' || topic.language === language));
export const readLanguages = (ids: readonly string[]) => [...new Set(ids.map(languageOf))];
