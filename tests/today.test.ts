import { describe, expect, it } from 'vitest';
import { localDay, shiftDay } from '../src/learning/daily';
import { emptyGrammar, recordAnswer } from '../src/learning/grammar/records';
import type { ExamBook } from '../src/learning/exam/records';
import { problemId, type Notebook, type Problem } from '../src/learning/review';
import { addMore, collectMisses, emptyToday, gaps, listItems, mergeToday, planDay, readToday, retire, setSize, settle, todayOf, upcoming, type Item, type Kind, type Sources, type TodayBook } from '../src/learning/today';
import { isReviewName, reviewName } from '../src/learning/todayFiles';
import { problemOfFile } from '../src/learning/problemSolve';

const at = (day: string, hour = 12) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime(), d0 = '2026-03-01';
const grammar = (...rows: [id: string, right: boolean, day: string][]) => rows.reduce((book, [id, right, day]) => recordAnswer(book, id, right, at(day)), emptyGrammar);
const factorial: Problem = { kind: 'factorial', lang: 'python', n: 3 };
const notebook = (solvedAt?: number): Notebook => ({ version: 1, entries: [{ problem: factorial, answers: ['3', '6', '2', '2', '1', '1'], missed: [true, false, false, false, false, false], count: 2, wrongAt: at(d0), ...(solvedAt ? { solvedAt } : {}) }] });
const exams = (...rows: [day: string, items: [string, number, number][]][]): ExamBook => ({ version: 1, count: rows.length, results: rows.map(([day, items], i) => ({ no: i + 1, startedAt: at(day), minutes: 60, usedMs: 1000, timeUp: false, pauses: 0, language: 'python', items: items.map(([id, passed, total]) => ({ id, passed, total })) })) });
const item = (key: string, over: Partial<Item> = {}): Item => ({ key, kind: key.split(':')[0] as Kind, id: key.split(':')[1], step: 0, due: d0, wrong: 1, at: 1, ...over });
const card = (book: TodayBook | undefined, key: string) => book?.cards[key];

describe('틀린 문제 모으기', () => {
  it('네 갈래에서 아직 틀린 채인 문제만 찾는다', () => {
    const sources: Sources = { grammar: grammar(['PY-0101', false, d0], ['PY-0102', false, d0], ['PY-0102', true, d0]), sql: grammar(['SQL-0203', false, d0]), notebook: notebook(), exams: exams([d0, [['CS-101', 1, 3], ['CS-102', 3, 3]]]) };
    expect([...collectMisses(sources).keys()].sort()).toEqual(['bank:CS-101', 'grammar:PY-0101', 'note:' + problemId(factorial), 'sql:SQL-0203']);
    expect(collectMisses({ notebook: notebook(at(d0) + 1) }).size).toBe(0);
  });
  it('여러 시험에 나온 문제는 나중 시험의 결과를 따른다', () => {
    expect(collectMisses({ exams: exams(['2026-03-05', [['CS-101', 3, 3]]], [d0, [['CS-101', 0, 3]]]) }).size).toBe(0);
    expect(collectMisses({ exams: exams(['2026-03-05', [['CS-101', 0, 3]]], [d0, [['CS-101', 0, 3]]]) }).get('bank:CS-101')).toEqual({ at: at('2026-03-05') + 1000, wrong: 2 });
  });
  it('기록을 지웠거나 없어진 문제는 내지 않는다', () => {
    const cards = Object.fromEntries(['grammar:PY-0101', 'grammar:PY-0199', 'sql:SQL-0101', 'note:' + problemId(factorial), 'bank:MY-0001', 'bank:DS-0101'].map(key => [key, { step: 0, due: d0, wrong: 1, at: 1 }])), book = { ...emptyToday, cards };
    expect(listItems(book, {}).map(each => each.key)).toEqual(['bank:DS-0101']);
    expect(listItems(book, { grammar: grammar(['PY-0101', true, d0], ['PY-0199', true, d0]), sql: grammar(['SQL-0101', true, d0]), notebook: notebook(1), own: ['MY-0001'] })).toHaveLength(5);
  });
  it('이전 버전에서 틀린 문제는 틀린 날부터 센다', () => {
    const items = listItems(undefined, { grammar: grammar(['PY-0101', false, d0]), exams: exams([d0, [['CS-101', 0, 3]]]) });
    expect(items.map(({ key, due }) => [key, due])).toEqual([['grammar:PY-0101', '2026-03-02'], ['bank:CS-101', '2026-03-04']]);
  });
});

describe('다시 낼 날', () => {
  const key = 'grammar:PY-0101';
  it('맞힐 때마다 쉬는 날을 늘리고 세 번 이어서 맞히면 끝낸다', () => {
    let source = grammar(['PY-0101', false, d0]), book = settle(undefined, [], key, false, at(d0)), day = d0;
    expect(card(book, key)).toEqual({ step: 0, due: '2026-03-02', wrong: 1, at: at(d0) });
    for (const [step, gap] of [[1, 3], [2, 7], [3, 0]]) {
      day = card(book, key)!.due!; source = recordAnswer(source, 'PY-0101', true, at(day));
      book = settle(book, listItems(book, { grammar: source }), key, true, at(day)); expect(card(book, key)).toMatchObject({ step, ...(gap ? { due: shiftDay(day, gap) } : {}) });
    }
    expect(card(book, key)!.due).toBeUndefined(); expect(listItems(book, { grammar: source })).toEqual([]);
  });
  it('쉬는 날에 맞힌 것은 세지 않고, 틀리면 처음부터 센다', () => {
    const book = settle(undefined, [], key, false, at(d0)), source = { grammar: grammar(['PY-0101', false, d0]) };
    expect(settle(book, listItems(book, source), key, true, at(d0, 13))).toBe(book); expect(settle(undefined, [], key, true, at(d0))).toBeUndefined();
    const later: TodayBook = { ...emptyToday, cards: { [key]: { step: 2, due: '2026-03-10', wrong: 1, at: at('2026-03-03') } } }, again = settle(later, listItems(later, source), key, false, at('2026-03-05'));
    expect(card(again, key)).toMatchObject({ step: 0, due: '2026-03-06', wrong: 2 });
  });
  it('코드 문제는 더 오래 쉰다', () => {
    const bank = 'bank:CS-101'; let book = settle(undefined, [], bank, false, at(d0)); expect(card(book, bank)!.due).toBe('2026-03-04');
    book = settle(book, listItems(book, {}), bank, true, at('2026-03-04')); expect(card(book, bank)).toMatchObject({ step: 1, due: '2026-03-18' });
    book = settle(book, listItems(book, {}), bank, true, at('2026-03-20')); expect(card(book, bank)).toEqual({ step: gaps.bank.length, wrong: 1, at: at('2026-03-20') });
  });
  it('다 외운 문제도 나중에 틀리면 다시 나온다', () => {
    const book: TodayBook = { ...emptyToday, cards: { [key]: { step: 3, wrong: 1, at: at(d0) } } };
    expect(listItems(book, { grammar: grammar(['PY-0101', false, '2026-04-01']) })[0]).toMatchObject({ key, step: 0, due: '2026-04-02' });
  });
});

describe('하루 몫', () => {
  const many = [...['PY-0101', 'PY-0102', 'PY-0103', 'PY-0104'].map((id, i) => item('grammar:' + id, { wrong: i + 1 })), item('sql:SQL-0101'), item('sql:SQL-0102'), item('bank:CS-101'), item('bank:CS-102'), item('note:python/factorial/3', { due: '2026-03-09' })];
  it('갈래를 섞고 코드 문제는 하나만 넣는다', () => {
    expect(planDay(many, d0, 5)).toEqual(['grammar:PY-0104', 'sql:SQL-0101', 'bank:CS-101', 'grammar:PY-0103', 'sql:SQL-0102']);
    expect(planDay(many, d0, 20)).toHaveLength(7); expect(planDay(many, '2026-02-28', 5)).toEqual([]);
  });
  it('외우는 중인 것을 자주 틀린 것보다 먼저 낸다', () => {
    expect(planDay([item('grammar:PY-0101', { wrong: 9 }), item('grammar:PY-0102', { step: 1 }), item('grammar:PY-0103', { step: 2, due: '2026-02-20' })], d0, 2)).toEqual(['grammar:PY-0103', 'grammar:PY-0102']);
  });
  it('한 문제를 풀면 오늘 몫이 정해지고 하루 동안 바뀌지 않는다', () => {
    const start = { ...emptyToday, size: 3 }, plan = planDay(many, d0, 3); let book = settle(start, many, plan[0], true, at(d0))!;
    expect(book.today).toEqual({ day: d0, keys: plan, done: [plan[0]] });
    const rest = many.filter(each => each.key !== plan[0]); expect(todayOf(book, rest, d0)).toMatchObject({ keys: plan, left: plan.slice(1), more: 5 });
    book = setSize(book, 10); expect(todayOf(book, rest, d0).keys).toEqual(plan); expect(todayOf(book, rest, '2026-03-02').keys).toHaveLength(6);
    book = settle(book, rest, plan[1], false, at(d0))!; expect(book.today!.done).toEqual(plan.slice(0, 2)); expect(book.cards[plan[1]].due).toBe('2026-03-02');
  });
  it('오늘 몫에 없던 문제를 다른 화면에서 맞혀도 오늘 몫은 그대로다', () => {
    const book = settle({ ...emptyToday, size: 3 }, many, 'grammar:PY-0101', true, at(d0))!; expect(book.today).toBeUndefined(); expect(book.cards['grammar:PY-0101'].step).toBe(1);
  });
  it('더 풀기는 남은 것에서 하루 몫만큼 더한다', () => {
    const book = addMore({ ...emptyToday, size: 3 }, many, d0), { keys, more } = todayOf(book, many, d0);
    expect(keys).toHaveLength(6); expect(new Set(keys).size).toBe(6); expect(keys.filter(key => key.startsWith('bank'))).toHaveLength(2); expect(more).toBe(2);
  });
  it('그만 묻기는 오늘 몫과 앞으로의 날짜에서 뺀다', () => {
    const source = { grammar: grammar(['PY-0101', false, d0], ['PY-0102', false, d0]) }, items = listItems(undefined, source), book = retire(undefined, items, 'grammar:PY-0101', at('2026-03-02')), left = listItems(book, source);
    expect(left.map(each => each.id)).toEqual(['PY-0102']); expect(todayOf(book, left, '2026-03-02').keys).toEqual(['grammar:PY-0102']);
  });
  it('앞으로 나올 날을 가까운 순서로 센다', () => { expect(upcoming([item('sql:SQL-0101', { due: '2026-03-05' }), item('sql:SQL-0102', { due: '2026-03-02' }), item('sql:SQL-0103', { due: '2026-03-05' }), item('sql:SQL-0104')], d0)).toEqual([{ day: '2026-03-02', count: 1 }, { day: '2026-03-05', count: 2 }]); });
});

describe('저장과 합치기', () => {
  const book: TodayBook = { version: 1, size: 10, cards: { 'grammar:PY-0101': { step: 1, due: '2026-03-05', wrong: 2, at: 50 }, 'note:python/bag/cap 5 | 1:2, 3:4/7': { step: 3, wrong: 1, at: 60 } }, today: { day: d0, keys: ['grammar:PY-0101', 'sql:SQL-0101'], done: ['grammar:PY-0101'] } };
  it('저장한 모양을 그대로 읽는다', () => { expect(readToday(JSON.parse(JSON.stringify(book)), true)).toEqual(book); expect(readToday(undefined, true)).toBeUndefined(); expect(readToday(emptyToday, true)).toEqual(emptyToday); });
  it('기기에서는 읽을 수 있는 것을 살리고 백업에서는 멈춘다', () => {
    const cases = [{ ...book, size: 0 }, { ...book, cards: { ...book.cards, 'grammar:../x': { step: 0, wrong: 1, at: 1 } } }, { ...book, cards: { ...book.cards, 'sql:SQL-0101': { step: 0, due: '2026-02-30', wrong: 1, at: 1 } } }, { ...book, today: { ...book.today!, done: ['sql:SQL-0909'] } }];
    for (const raw of cases) { expect(() => readToday(raw, true)).toThrow('오늘의 복습'); expect(Object.keys(readToday(raw)!.cards)).toHaveLength(2); }
    expect(() => readToday({ version: 2 }, true)).toThrow(); expect(readToday({ version: 2 })).toBeUndefined();
  });
  it('문제마다 나중에 푼 쪽을 쓰고, 두 번 합쳐도 같다', () => {
    const theirs: TodayBook = { version: 1, size: 3, cards: { 'grammar:PY-0101': { step: 0, due: '2026-03-08', wrong: 1, at: 90 }, 'sql:SQL-0101': { step: 1, due: '2026-03-04', wrong: 1, at: 10 } }, today: { day: d0, keys: ['sql:SQL-0101'], done: ['sql:SQL-0101'] } }, merged = mergeToday(book, theirs)!;
    expect(merged.size).toBe(10); expect(merged.cards['grammar:PY-0101']).toEqual({ step: 0, due: '2026-03-08', wrong: 2, at: 90 }); expect(Object.keys(merged.cards)).toHaveLength(3); expect(merged.today).toEqual({ day: d0, keys: book.today!.keys, done: ['grammar:PY-0101', 'sql:SQL-0101'] });
    expect(mergeToday(merged, theirs)).toEqual(merged); expect(mergeToday(undefined, theirs)).toBe(theirs); expect(mergeToday(book, undefined)).toBe(book);
    expect(readToday(merged, true)).toEqual(merged);
  });
});

it('복습 파일은 지난 풀이와 겹치지 않고 같은 문제로 채점된다', () => {
  const name = reviewName('CS-101', d0) + '.py'; expect(name).toBe('CS-101_review260301.py'); expect(problemOfFile(name)?.problem.id).toBe('CS-101'); expect(isReviewName(name)).toBe(true); expect(isReviewName(reviewName('C-1207', d0))).toBe(true);
  for (const other of ['CS-101.py', 'CS-101_exam3.py', 'my_review260301.py', 'CS-101_review.py']) expect(isReviewName(other)).toBe(false);
  expect(localDay(new Date(at(d0)))).toBe(d0);
});
