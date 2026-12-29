import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import * as db from '../src/storage/db';
import { mergeWorkspace } from '../src/storage/merge/plan';
import type { TodayBook } from '../src/learning/today';
import type { WorkspaceSession } from '../src/types/ide';

const layout = { sidebarWidth: 240, rightPanelWidth: 420, bottomHeight: 220, portraitVizHeight: 320, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
const review: TodayBook = { version: 1, size: 10, cards: { 'grammar:PY-0101': { step: 1, due: '2026-03-05', wrong: 2, at: 50 } }, today: { day: '2026-03-02', keys: ['grammar:PY-0101'], done: ['grammar:PY-0101'] } };
const read = (session: Partial<WorkspaceSession>) => { const { projects, files, session: base } = createInitialData(); return parseWorkspace(serializeBackup(projects, files, { settings: DEFAULT_SETTINGS, layout, session: { ...base, testCases: [], ...session } })); };

it('백업에 담고 그대로 되살린다', () => { expect(read({ review }).extras!.session.review).toEqual(review); });
it('복습 기록이 없는 이전 백업은 없는 그대로 읽는다', () => { expect(read({}).extras!.session).not.toHaveProperty('review'); });
it('손상된 복습 기록이 든 백업은 바꾸기 전에 멈춘다', () => { expect(() => read({ review: { ...review, size: -1 } })).toThrow('오늘의 복습'); });
it('저장한 뒤 다시 열어도 남는다', async () => { const { projects, files, session } = createInitialData(); await db.replaceWorkspaceInDB(projects, files, DEFAULT_SETTINGS, { ...session, review }); expect((await db.loadWorkspaceState()).session.review).toEqual(review); });
it('합치면 나중에 푼 쪽을 쓰고 무엇이 늘었는지 알려 준다', () => {
  const { projects, files, session } = createInitialData(), side = { projects, files, textbooks: [], databases: [] }, theirs: TodayBook = { version: 1, size: 3, cards: { ...review.cards, 'sql:SQL-0101': { step: 0, due: '2026-03-03', wrong: 1, at: 60 } } };
  const merged = mergeWorkspace({ ...side, session: { ...session, review } }, { ...side, session: { ...session, review: theirs } });
  expect(merged.session.review).toEqual({ ...review, cards: theirs.cards }); expect(merged.records).toEqual([{ name: '오늘의 복습', text: '기록한 문제가 1에서 2개로 늘어납니다.' }]); expect(mergeWorkspace({ ...side, session: { ...session, review: merged.session.review } }, { ...side, session: { ...session, review: theirs } }).nothing).toBe(true);
  expect(mergeWorkspace({ ...side, session: { ...session, review } }, { ...side, session }).session.review).toEqual(review);
});
