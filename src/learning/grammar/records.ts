import { localDay } from '../daily';

export interface GrammarRecord {
  tries: number;
  wrong: number;
  /** 가장 최근 결과. 맞힌 적이 있어도 다시 틀리면 복습 목록에 넣는다. */
  last: 'right' | 'wrong';
  at: number;
  solvedAt?: number;
}
export interface GrammarBook {
  version: 1;
  /** 마지막으로 연 주제 */
  last?: string;
  /** 설명을 읽었다고 표시한 시각 */
  read: Record<string, number>;
  answers: Record<string, GrammarRecord>;
}
export const emptyGrammar: GrammarBook = { version: 1, read: {}, answers: {} };

export function recordAnswer(book: GrammarBook = emptyGrammar, id: string, right: boolean, now = Date.now()): GrammarBook {
  const old = book.answers[id];
  const next: GrammarRecord = {
    tries: Math.min(Number.MAX_SAFE_INTEGER, (old?.tries ?? 0) + 1), wrong: Math.min(Number.MAX_SAFE_INTEGER, (old?.wrong ?? 0) + Number(!right)),
    last: right ? 'right' : 'wrong', at: now, ...(old?.solvedAt ? { solvedAt: old.solvedAt } : right ? { solvedAt: now } : {}),
  };
  return { ...book, answers: { ...book.answers, [id]: next } };
}
export function markRead(book: GrammarBook = emptyGrammar, topicId: string, now = Date.now()): GrammarBook {
  return book.read[topicId] ? book : { ...book, read: { ...book.read, [topicId]: now } };
}
export function visitTopic(book: GrammarBook | undefined, topicId: string): GrammarBook | undefined {
  // 구경만 했을 때는 기록을 만들지 않는다.
  return book && book.last !== topicId ? { ...book, last: topicId } : book;
}
export const solvedIn = (book: GrammarBook | undefined, topicId: string) =>
  Object.entries(book?.answers ?? {}).filter(([id, record]) => record.solvedAt && id.startsWith(topicId)).length;
export const toReview = (book: GrammarBook | undefined, prefix = '') =>
  Object.entries(book?.answers ?? {}).filter(([id, record]) => record.last === 'wrong' && id.startsWith(prefix)).sort((a, b) => b[1].at - a[1].at).map(([id]) => id);

/** 날짜별로 처음 맞힌 문제 수. 따로 저장하지 않고 맞힌 시각으로 센다. */
export function solvedByDay(book: GrammarBook | undefined): Record<string, number> {
  const days: Record<string, number> = {};
  for (const { solvedAt } of Object.values(book?.answers ?? {})) {
    if (!solvedAt) continue;
    const day = localDay(new Date(solvedAt));
    days[day] = (days[day] ?? 0) + 1;
  }
  return days;
}

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const integer = (x: unknown, low: number, high = Number.MAX_SAFE_INTEGER): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
const time = (x: unknown): x is number => integer(x, 1, 8640000000000000);
/** 문법, SQL 실습과 CS 이론이 같은 모양의 기록을 쓴다. 번호의 앞 글자만 다르다. */
const kinds = {
  grammar: { topic: /^(?:PY|C)-(?!00)\d{2}$/, question: /^(?:PY|C)-(?!00)\d{2}(?!00)\d{2}$/, name: '문법 학습 기록' },
  sql: { topic: /^SQL-(?!00)\d{2}$/, question: /^SQL-(?!00)\d{2}(?!00)\d{2}$/, name: 'SQL 학습 기록' },
  // 과목은 나중에 늘어나므로 앞 글자를 정해 두지 않는다.
  cs: { topic: /^[A-Z]{2,4}-(?!00)\d{2}$/, question: /^[A-Z]{2,4}-(?!00)\d{2}(?!00)\d{2}$/, name: 'CS 이론 기록' },
};
const maxRecords = 5000;

function readRecord(raw: unknown): GrammarRecord | undefined {
  if (!object(raw)) return;
  const { tries, wrong, last, at, solvedAt } = raw;
  if (!integer(tries, 1) || !integer(wrong, 0, tries) || (last !== 'right' && last !== 'wrong') || !time(at)
    || (solvedAt !== undefined && !time(solvedAt))
    // 한 번이라도 맞혔는지와 틀린 횟수가 서로 맞아야 한다.
    || (last === 'right' && solvedAt === undefined) || (last === 'wrong' && wrong === 0) || (solvedAt !== undefined && wrong === tries)) return;
  return { tries, wrong, last, at, ...(solvedAt === undefined ? {} : { solvedAt }) };
}

/**
 * 번호의 모양만 확인한다. 문제가 더 많은 다음 버전의 백업을 이 버전에서 열어도 기록을 잃지 않게 하기 위해서다.
 * 기기 사본에서는 읽을 수 있는 기록을 살리고, 전체 복원에서는 손상된 자료로 교체하기 전에 중단한다.
 */
export function readGrammar(raw: unknown, strict = false, kind: keyof typeof kinds = 'grammar'): GrammarBook | undefined {
  if (raw === undefined) return;
  const { topic: topicPattern, question: questionPattern, name } = kinds[kind];
  const invalid = () => { if (strict) throw new Error(`백업의 ${name}을 확인하세요.`); };
  if (!object(raw) || raw.version !== 1 || !object(raw.read) || !object(raw.answers)) { invalid(); return; }
  const book: GrammarBook = { version: 1, read: {}, answers: {} };
  if (raw.last !== undefined) {
    if (typeof raw.last === 'string' && topicPattern.test(raw.last)) book.last = raw.last;
    else invalid();
  }
  for (const [id, at] of Object.entries(raw.read)) {
    if (topicPattern.test(id) && time(at)) book.read[id] = at;
    else invalid();
  }
  const answers = Object.entries(raw.answers);
  if (answers.length > maxRecords) invalid();
  for (const [id, value] of answers.slice(0, maxRecords)) {
    const record = questionPattern.test(id) ? readRecord(value) : undefined;
    if (record) book.answers[id] = record;
    else invalid();
  }
  return book;
}
