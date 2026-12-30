import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { judge, same, type Entry, type Sheet } from '../src/learning/hand/sheet';
import { isAlone, isTraced, markPeek, markTry, mergeHands, readHands, tracedAt } from '../src/learning/hand/records';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { mergeWorkspace } from '../src/storage/merge/plan';

const sheet: Sheet = { columns: [{ key: 'a', label: 'a' }, { key: 'n', label: 'n' }], rows: [{ line: 1, cells: { a: '[1, 2]' } }, { line: 2, cells: { n: '3' } }, { line: 3, cells: { a: '[3, 2]', n: '4' } }] };
const entry = (line: string, a = '', n = ''): Entry => ({ line, cells: { a, n } }), right = [entry('1', '1 2'), entry('2', '', '3'), entry('3', '[3,2]', '4')];

describe('답 견주기', () => {
  it.each([['5', '5', true], [' 05 ', '5', true], ['−3', '-3', true], ['5.0', '5', true], ['5', '6', false], ['0.333333', '0.3333333333', true], ['1.5', '1.6', false], ['banana', "'banana'", true], ['"banana"', '"banana"', true], ['Banana', "'banana'", false], ["''", "''", true], ['', "''", false],
    ['1,2,3', '[1, 2, 3]', true], ['1 2 3', '[1, 2, 3]', true], ['[1, 2]', '[1, 2, 3]', false], ['(1, 2)', '(1, 2)', true], ['[]', '[]', true], ['0', '[]', false], ["a, 'b'", "['a', 'b']", true], ['1 2 3 4', '[[1, 2], [3, 4]]', true], ['true', 'True', true], ['none', 'None', true], ['A', "'A' (65)", true], ["'A'", "'A' (65)", true], ['65', "'A' (65)", true], ['a', "'A' (65)", false], ['3  7', '3 7', true], ['37', '3 7', false], ['1000001', '1000000', false]])('%s 는 %s 와 %s', (mine, real, ok) => expect(same(mine, real)).toBe(ok));
  it('모두 맞으면 맞고, 바뀌지 않은 값을 그대로 적은 것도 봐준다', () => { expect(judge(sheet, right).right).toBe(true); expect(judge(sheet, [right[0], entry('2', '1 2', '3'), right[2]]).right).toBe(true); });
  it('처음 틀린 줄과 칸만 알려 주고 답은 말하지 않는다', () => {
    expect(judge(sheet, [right[0], entry('2', '', '9'), entry('3', '7')])).toEqual({ right: false, good: 1, column: 'n', text: '2번째 줄의 ‘n’ 칸을 다시 보세요.' }); expect(judge(sheet, [right[0], entry('2', '9 9', '3'), right[2]])).toMatchObject({ good: 1, column: 'a', text: expect.stringContaining('비워 두세요') });
    const missing = judge(sheet, [right[0], right[1], entry('3', '3 2')]); expect(missing).toMatchObject({ right: false, good: 2, text: expect.stringContaining('바뀌는 것이 더') }); expect(missing.column).toBeUndefined();
    expect(judge(sheet, [right[0], entry('2'), entry('3')])).toMatchObject({ good: 1, text: '1번째 줄까지 맞습니다. 2번째 줄부터 이어서 적어 보세요.' }); expect(judge(sheet, [entry('1'), entry('2'), entry('3')]).text).toBe('첫 줄부터 적어 보세요.');
  });
  it('줄 번호도 적을 때는 줄부터 보고, 모자라거나 남는 줄을 알려 준다', () => { expect(judge(sheet, right, true).right).toBe(true); expect(judge(sheet, [right[0], entry('3', '', '3')], true)).toMatchObject({ good: 1, column: 'line' }); expect(judge(sheet, right.slice(0, 2), true)).toMatchObject({ good: 2, text: expect.stringContaining('더 있습니다') }); expect(judge(sheet, [...right, entry('4', '', '1')], true)).toMatchObject({ right: false, good: 3, text: expect.stringContaining('지우세요') }); expect(judge(sheet, [...right, entry('')], true).right).toBe(true); });
});

describe('기록', () => {
  it('맞힐 때까지의 횟수와 언어마다 처음 맞힌 때를 남긴다', () => {
    let book = markTry(undefined, 'HT-01', 'python', false, false, 10); expect(book.items['HT-01']).toEqual({ tries: 1, solved: {} }); expect(isTraced(book.items['HT-01'])).toBe(false); book = markPeek(book, 'HT-01'); book = markTry(book, 'HT-01', 'python', true, false, 20); expect(book.items['HT-01']).toEqual({ tries: 2, shown: true, solved: { python: 20 } });
    expect(markTry(book, 'HT-01', 'python', true, false, 30)).toBe(book); expect(markTry(book, 'HT-01', 'python', false, false, 30)).toBe(book); expect(markPeek(book, 'HT-01')).toBe(book); book = markTry(book, 'HT-01', 'python', true, true, 40); book = markTry(book, 'HT-01', 'c', true, true, 5); expect(book.items['HT-01']).toEqual({ tries: 2, shown: true, solved: { python: 20, c: 5 }, alone: { python: 40, c: 5 } }); expect(isAlone(book.items['HT-01'])).toBe(true); expect(tracedAt(book)).toEqual([5]); expect(tracedAt(undefined)).toEqual([]);
  });
  it('손상된 기록은 살릴 것만 살리고, 복원에서는 멈춘다', () => {
    const good = { tries: 1, solved: { c: 9 } }, raw = { version: 1, items: { 'HT-01': good, 'HT-1': good, 'HT-02': { tries: -1, solved: {} }, 'HT-03': { tries: 0, solved: { c: 9 } }, 'HT-04': { tries: 1, solved: { javascript: 9 } }, 'HT-05': { tries: 1, solved: { c: 9 }, alone: { python: 9 } }, 'HT-06': { tries: 1, solved: {}, shown: 'yes' } } }; expect(readHands(raw)).toEqual({ version: 1, items: { 'HT-01': good } }); expect(() => readHands(raw, true)).toThrow('손으로 추적하기'); expect(readHands(undefined, true)).toBeUndefined(); expect(readHands({ version: 2 })).toBeUndefined(); expect(() => readHands([], true)).toThrow();
  });
  it('백업에 넣고 꺼내며, 이 기록이 없던 이전 백업도 연다', () => {
    const data = createInitialData(), hands = markTry(undefined, 'HT-01', 'c', true, true, 100), layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false }, pack = (session: typeof data.session) => parseWorkspace(serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session, layout }));
    expect(pack({ ...data.session, hands }).extras!.session.hands).toEqual(hands); expect('hands' in pack(data.session).extras!.session).toBe(false); expect(() => pack({ ...data.session, hands: { version: 1, items: { 'HT-01': { tries: -1, solved: {} } } } })).toThrow('손으로 추적하기');
  });
  it('두 기기의 기록을 합친다', () => {
    const mine = markTry(undefined, 'HT-01', 'python', true, false, 50), theirs = markTry(markTry(markTry(undefined, 'HT-01', 'python', false, false, 1), 'HT-01', 'python', true, true, 20), 'HT-02', 'c', true, false, 30); expect(mergeHands(mine, theirs)!.items).toEqual({ 'HT-01': { tries: 2, solved: { python: 20 }, alone: { python: 20 } }, 'HT-02': { tries: 1, solved: { c: 30 } } }); expect(mergeHands(undefined, mine)).toBe(mine); expect(mergeHands(mine, undefined)).toBe(mine);
    const data = createInitialData(), side = { projects: data.projects, files: data.files, textbooks: [], databases: [] }, merged = mergeWorkspace({ ...side, session: { ...data.session, hands: mine } }, { ...side, session: { hands: theirs } }); expect(Object.keys(merged.session.hands!.items)).toHaveLength(2); expect(merged.records).toContainEqual({ name: '손으로 추적하기', text: '맞힌 문제가 1에서 2개로 늘어납니다.' }); expect('hands' in mergeWorkspace({ ...side, session: data.session }, { ...side, session: {} }).session).toBe(false);
  });
});
