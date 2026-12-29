import { localDay, shiftDay, validDay } from './daily';
import { solved, topicOf as bankTopicOf, type ExamBook } from './exam/records';
import { csTopicOf } from './cs/subjects';
import type { GrammarBook } from './grammar/records';
import { topicOf as grammarTopicOf } from './grammar/topics';
import { problemId, type Notebook } from './review';

/*
 * 오늘의 복습. 문법, SQL, CS 이론, 예측 실습, 코드 문제에서 틀린 것을 하루 몫만큼 다시 낸다.
 * 틀린 기록은 저마다 이미 있으므로 여기에는 언제 다시 낼지만 적는다.
 */
export const kinds = ['grammar', 'sql', 'cs', 'note', 'bank'] as const;
export type Kind = typeof kinds[number];
/** 틀린 뒤, 그리고 맞힐 때마다 다음 복습까지 쉬는 날. 코드 문제는 오래 걸리므로 드물게 낸다. */
export const gaps: Record<Kind, readonly number[]> = { grammar: [1, 3, 7], sql: [1, 3, 7], cs: [1, 3, 7], note: [1, 3, 7], bank: [3, 14] };
export const sizes = [3, 5, 10, 20] as const;

export interface Card {
  /** 틀린 뒤로 이어서 맞힌 횟수 */
  step: number;
  /** 다시 낼 날. 다 외웠으면 없다. */
  due?: string;
  wrong: number;
  at: number;
}
export interface TodayBook {
  version: 1;
  size: number;
  cards: Record<string, Card>;
  /** 오늘 몫. 처음 답할 때 정하고 하루 동안 바꾸지 않는다. */
  today?: { day: string; keys: string[]; done: string[] };
}
export const emptyToday: TodayBook = { version: 1, size: 5, cards: {} };

export const kindOf = (key: string) => key.slice(0, key.indexOf(':')) as Kind;
export const idOf = (key: string) => key.slice(key.indexOf(':') + 1);

/** 다른 기록에 남은 오답. 이 기능이 생기기 전에 틀린 문제도 찾아낸다. */
export interface Miss { at: number; wrong: number }
export interface Sources { grammar?: GrammarBook; sql?: GrammarBook; /** CS 이론. 숨겼으면 넘기지 않는다. */ theory?: GrammarBook; notebook?: Notebook; exams?: ExamBook; /** 지금 있는 내 문제의 번호 */ own?: readonly string[] }
export function collectMisses({ grammar, sql, theory, notebook, exams }: Sources): Map<string, Miss> {
  const found = new Map<string, Miss>();
  for (const [kind, book] of [['grammar', grammar], ['sql', sql], ['cs', theory]] as const)
    for (const [id, { last, at, wrong }] of Object.entries(book?.answers ?? {})) if (last === 'wrong') found.set(`${kind}:${id}`, { at, wrong });
  for (const { problem, solvedAt, wrongAt, count } of notebook?.entries ?? []) if (!solvedAt) found.set('note:' + problemId(problem), { at: wrongAt, wrong: count });
  // 같은 문제가 여러 시험에 나왔으면 나중 시험의 결과를 따른다.
  const latest = new Map<string, { at: number; right: boolean; wrong: number }>();
  for (const result of exams?.results ?? []) for (const item of result.items) {
    const at = result.startedAt + result.usedMs, old = latest.get(item.id), right = solved(item), wrong = (old?.wrong ?? 0) + Number(!right);
    latest.set(item.id, old && old.at >= at ? { ...old, wrong } : { at, right, wrong });
  }
  for (const [id, { at, right, wrong }] of latest) if (!right) found.set('bank:' + id, { at, wrong });
  return found;
}

const fresh = (key: string, { at, wrong }: Miss): Card => ({ step: 0, due: shiftDay(localDay(new Date(at)), gaps[kindOf(key)][0]), wrong, at });
/** 카드보다 나중에 틀린 기록이 있으면 그것부터 다시 센다. */
const cardOf = (card: Card | undefined, key: string, miss?: Miss) => miss && (!card || miss.at > card.at) ? fresh(key, miss) : card;

export interface Item { key: string; kind: Kind; id: string; step: number; due: string; wrong: number; at: number }
/** 다시 낼 문제 전체. 기록을 지웠거나 없어진 문제는 뺀다. */
export function listItems(book: TodayBook | undefined, sources: Sources, misses = collectMisses(sources)): Item[] {
  const notes = new Set(sources.notebook?.entries.map(entry => problemId(entry.problem)));
  const exists = (kind: Kind, id: string) => {
    if (kind === 'grammar') return !!sources.grammar?.answers[id] && Number(id.slice(-2)) <= (grammarTopicOf(id)?.count ?? 0);
    if (kind === 'sql') return !!sources.sql?.answers[id];
    if (kind === 'cs') return !!sources.theory?.answers[id] && Number(id.slice(-2)) <= (csTopicOf(id)?.count ?? 0);
    if (kind === 'note') return notes.has(id);
    return id.startsWith('MY-') ? !!sources.own?.includes(id) : !!bankTopicOf(id);
  };
  const items: Item[] = [];
  for (const key of new Set([...Object.keys(book?.cards ?? {}), ...misses.keys()])) {
    const card = cardOf(book?.cards[key], key, misses.get(key)), kind = kindOf(key), id = idOf(key);
    if (card?.due && exists(kind, id)) items.push({ key, kind, id, step: card.step, due: card.due, wrong: card.wrong, at: card.at });
  }
  return items;
}

/** 하루 몫. 갈래를 돌아가며 고르고, 시간이 많이 드는 코드 문제는 한 번에 하나만 넣는다. */
export function planDay(items: readonly Item[], day: string, size: number, skip: ReadonlySet<string> = new Set()): string[] {
  const queues = kinds.map(kind => items.filter(item => item.kind === kind && item.due <= day && !skip.has(item.key))
    // 외우는 중인 것은 때를 놓치면 안 되므로 먼저 낸다. 나머지는 자주 틀린 것부터다.
    .sort((a, b) => Number(b.step > 0) - Number(a.step > 0) || (a.step > 0 ? a.due.localeCompare(b.due) : 0) || b.wrong - a.wrong || b.at - a.at || a.key.localeCompare(b.key))
    .slice(0, kind === 'bank' ? 1 : undefined));
  const picked: string[] = [];
  while (picked.length < size && queues.some(queue => queue.length)) for (const queue of queues) {
    const next = queue.shift();
    if (next && picked.length < size) picked.push(next.key);
  }
  return picked;
}

export interface Today { day: string; /** 오늘 몫 전체 */ keys: string[]; done: string[]; left: string[]; /** 오늘 몫에 들지 못한 때가 된 문제 */ more: number }
export function todayOf(book: TodayBook | undefined, items: readonly Item[], day: string): Today {
  const due = new Set(items.filter(item => item.due <= day).map(item => item.key)), kept = book?.today?.day === day ? book.today : undefined;
  const done = kept?.done ?? [], keys = kept ? kept.keys.filter(key => done.includes(key) || due.has(key)) : planDay(items, day, book?.size ?? emptyToday.size);
  const left = keys.filter(key => !done.includes(key));
  return { day, keys, done, left, more: [...due].filter(key => !keys.includes(key)).length };
}
/** 오늘 몫을 다 풀고 더 풀 때 */
export function addMore(book: TodayBook = emptyToday, items: readonly Item[], day: string): TodayBook {
  const now = todayOf(book, items, day);
  return { ...book, today: { day, keys: [...now.keys, ...planDay(items, day, book.size, new Set(now.keys))], done: now.done } };
}
/** 문제 수를 바꾼다. 이미 시작한 날에는 오늘 몫을 그대로 둔다. */
export const setSize = (book: TodayBook = emptyToday, size: number): TodayBook => ({ ...book, size });

/**
 * 답한 결과를 적는다. 어느 화면에서 풀었든 같다.
 * 쉬는 날에 맞힌 것은 세지 않는다. 방금 본 답을 외워 맞힌 것과 가리기 위해서다.
 */
export function settle(book: TodayBook | undefined, items: readonly Item[], key: string, right: boolean, now = Date.now()): TodayBook | undefined {
  const day = localDay(new Date(now)), item = items.find(each => each.key === key), old = book?.cards[key], gap = gaps[kindOf(key)];
  const due = !!item && item.due <= day;
  if (right && !due) return book;
  const base = book ?? emptyToday, step = right ? item!.step + 1 : 0;
  const card: Card = { step, ...(step < gap.length ? { due: shiftDay(day, gap[step]) } : {}), wrong: Math.max(item?.wrong ?? 0, old?.wrong ?? 0) + Number(!right), at: now };
  const plan = due ? todayOf(base, items, day) : undefined, mine = plan?.keys.includes(key);
  const today = mine ? { day, keys: plan!.keys, done: plan!.done.includes(key) ? plan!.done : [...plan!.done, key] } : base.today;
  return { ...base, cards: { ...base.cards, [key]: card }, ...(today ? { today } : {}) };
}
/** 더 묻지 않는다. 다른 화면에서 다시 틀리면 그때부터 새로 센다. */
export function retire(book: TodayBook | undefined, items: readonly Item[], key: string, now = Date.now()): TodayBook {
  const base = book ?? emptyToday, day = localDay(new Date(now)), item = items.find(each => each.key === key), plan = todayOf(base, items, day);
  const cards = { ...base.cards, [key]: { step: gaps[kindOf(key)].length, wrong: item?.wrong ?? 0, at: now } };
  return { ...base, cards, today: { day, keys: plan.keys.filter(each => each !== key), done: plan.done.filter(each => each !== key) } };
}
/** 앞으로 다시 나올 날과 문제 수 */
export function upcoming(items: readonly Item[], day: string): { day: string; count: number }[] {
  const days = new Map<string, number>();
  for (const { due } of items) if (due > day) days.set(due, (days.get(due) ?? 0) + 1);
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([each, count]) => ({ day: each, count }));
}

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const integer = (x: unknown, low: number, high: number): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
const keyPattern = /^(?:grammar:(?:PY|C)-\d{4}|sql:SQL-\d{4}|cs:[A-Z]{2,4}-\d{4}|bank:(?:CS-\d{3}|(?:DS|AL|MY)-\d{4})|note:(?:python|c)\/.{1,240})$/;
const maxCards = 5000, maxToday = 1000;
function readCard(raw: unknown): Card | undefined {
  if (!object(raw)) return;
  const { step, due, wrong, at } = raw;
  if (!integer(step, 0, 20) || !integer(wrong, 0, Number.MAX_SAFE_INTEGER) || !integer(at, 1, 8640000000000000) || (due !== undefined && (typeof due !== 'string' || !validDay(due)))) return;
  return { step, ...(due === undefined ? {} : { due }), wrong, at };
}
/** 기기 사본에서는 읽을 수 있는 것을 살리고, 전체 복원에서는 손상된 자료로 교체하기 전에 중단한다. */
export function readToday(raw: unknown, strict = false): TodayBook | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 오늘의 복습 기록을 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !object(raw.cards)) { invalid(); return; }
  if (!integer(raw.size, 1, 100)) invalid();
  const book: TodayBook = { version: 1, size: integer(raw.size, 1, 100) ? raw.size : emptyToday.size, cards: {} }, cards = Object.entries(raw.cards);
  if (cards.length > maxCards) invalid();
  for (const [key, value] of cards.slice(0, maxCards)) {
    const card = keyPattern.test(key) ? readCard(value) : undefined;
    if (card) book.cards[key] = card; else invalid();
  }
  if (raw.today !== undefined) {
    const { day, keys, done } = object(raw.today) ? raw.today : {} as Record<string, unknown>;
    const list = (value: unknown): value is string[] => Array.isArray(value) && value.length <= maxToday && new Set(value).size === value.length && value.every(key => typeof key === 'string' && keyPattern.test(key));
    if (typeof day === 'string' && validDay(day) && list(keys) && list(done) && done.every(key => keys.includes(key))) book.today = { day, keys: [...keys], done: [...done] };
    else invalid();
  }
  return book;
}
/** 문제마다 나중에 푼 쪽을 쓴다. 같은 백업을 두 번 합쳐도 달라지지 않는다. */
export function mergeToday(mine: TodayBook | undefined, theirs: TodayBook | undefined): TodayBook | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const cards = { ...theirs.cards, ...mine.cards };
  for (const [key, card] of Object.entries(theirs.cards)) {
    const old = mine.cards[key];
    if (old) cards[key] = { ...(card.at > old.at ? card : old), wrong: Math.max(card.wrong, old.wrong) };
  }
  const a = mine.today, b = theirs.today;
  const today = a && b && a.day === b.day ? { day: a.day, keys: a.keys, done: [...a.done, ...b.done.filter(key => a.keys.includes(key) && !a.done.includes(key))] } : a && b ? (b.day > a.day ? b : a) : a ?? b;
  return { version: 1, size: mine.size, cards, ...(today ? { today } : {}) };
}
