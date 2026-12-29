import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { emptyFixes, isFixed, markFixed, markShown, mergeFixes, pickCause, readFixes, type FixBook } from '../src/learning/fix/records';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { mergeWorkspace } from '../src/storage/merge/plan';

const layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
const again = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

describe('고치기 기록', () => {
  it('까닭은 찾을 때까지만 세고, 언어마다 처음 고친 때를 남긴다', () => {
    let book = pickCause(undefined, 'CS-101', false, 10); expect(book.items['CS-101']).toEqual({ picks: 1, solved: {} }); expect(isFixed(book.items['CS-101'])).toBe(false);
    book = pickCause(book, 'CS-101', true, 20); expect(book.items['CS-101']).toEqual({ picks: 2, foundAt: 20, solved: {} }); expect(pickCause(book, 'CS-101', false, 30)).toBe(book);
    book = markFixed(book, 'CS-101', 'c', 40); expect(markFixed(book, 'CS-101', 'c', 50)).toBe(book); book = markFixed(book, 'CS-101', 'python', 60); expect(book.items['CS-101'].solved).toEqual({ c: 40, python: 60 }); expect(isFixed(book.items['CS-101'])).toBe(true);
    // 고친 뒤에 본 것은 도움을 받은 것이 아니다.
    expect(markShown(book, 'CS-101')).toBe(book); const seen = markShown(undefined, 'DS-0105'); expect(seen.items['DS-0105']).toEqual({ picks: 0, solved: {}, shown: true }); expect(markShown(seen, 'DS-0105')).toBe(seen); expect(emptyFixes.items).toEqual({});
  });
  it('저장한 기록을 그대로 읽고, 손상된 것은 기기에서만 건너뛴다', () => {
    const book = markFixed(pickCause(markShown(undefined, 'AL-0202'), 'CS-101', true, 10), 'CS-101', 'javascript', 20); expect(readFixes(again(book), true)).toEqual(book); expect(readFixes(undefined, true)).toBeUndefined();
    const bad: unknown[] = [{ picks: -1, solved: {} }, { picks: 1.5, solved: {} }, { picks: 0, foundAt: 3, solved: {} }, { picks: 1, solved: { ruby: 3 } }, { picks: 1, solved: { python: 0 } }, { picks: 1, solved: [] }, { picks: 1, solved: {}, shown: false }, null, 3];
    for (const mark of bad) { const raw = { version: 1, items: { ...book.items, 'DS-0101': mark } }; expect(() => readFixes(raw, true), JSON.stringify(mark)).toThrow('틀린 풀이 고치기'); expect(readFixes(raw)).toEqual(book); }
    for (const id of ['MY-0001', '__proto__x', 'CS-1']) expect(() => readFixes({ version: 1, items: { [id]: { picks: 0, solved: {} } } }, true)).toThrow();
    for (const raw of [null, [], { version: 2, items: {} }, { version: 1 }]) { expect(readFixes(raw)).toBeUndefined(); expect(() => readFixes(raw, true)).toThrow(); }
  });
  it('두 기기의 기록을 모으고, 어느 쪽에 합쳐도 같다', () => {
    const mine: FixBook = { version: 1, items: { 'CS-101': { picks: 3, foundAt: 30, solved: { python: 40 } }, 'DS-0105': { picks: 0, solved: {}, shown: true } } }, theirs: FixBook = { version: 1, items: { 'CS-101': { picks: 1, foundAt: 20, solved: { python: 50, c: 60 }, shown: true }, 'AL-0202': { picks: 1, solved: {} } } };
    const both = mergeFixes(mine, theirs)!; expect(both.items['CS-101']).toEqual({ picks: 3, foundAt: 20, solved: { python: 40, c: 60 }, shown: true }); expect(Object.keys(both.items).sort()).toEqual(['AL-0202', 'CS-101', 'DS-0105']);
    expect(mergeFixes(theirs, mine)).toEqual(both); expect(mergeFixes(both, theirs)).toEqual(both); expect(mergeFixes(undefined, mine)).toBe(mine); expect(mergeFixes(mine, undefined)).toBe(mine); expect(readFixes(again(both), true)).toEqual(both);
  });
});

describe('백업', () => {
  const data = createInitialData(), fixes = markFixed(undefined, 'CS-101', 'python', 100);
  const pack = (session: typeof data.session) => parseWorkspace(serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session, layout }));
  it('백업에 넣고 꺼내며, 이 기록이 없던 이전 백업도 연다', () => {
    expect(pack({ ...data.session, fixes }).extras!.session.fixes).toEqual(fixes); expect('fixes' in pack(data.session).extras!.session).toBe(false);
    expect(() => pack({ ...data.session, fixes: { version: 1, items: { 'CS-101': { picks: -1, solved: {} } } } })).toThrow('틀린 풀이 고치기');
  });
  it('합칠 때 묻지 않고 모으고, 무엇이 늘었는지 알려 준다', () => {
    const side = { projects: data.projects, files: data.files, textbooks: [], databases: [] }, merged = mergeWorkspace({ ...side, session: { ...data.session, fixes } }, { ...side, session: { fixes: markFixed(undefined, 'DS-0105', 'c', 50) } });
    expect(Object.keys(merged.session.fixes!.items).sort()).toEqual(['CS-101', 'DS-0105']); expect(merged.differences).toEqual([]); expect(merged.records).toContainEqual({ name: '틀린 풀이 고치기', text: '고친 풀이가 1에서 2개로 늘어납니다.' });
    expect(mergeWorkspace({ ...side, session: { ...data.session, fixes } }, { ...side, session: {} }).records).toEqual([]);
  });
});
