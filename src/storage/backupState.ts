import { isLanguage } from '../engines/languages';
import { readDaily } from '../learning/daily';
import { portableExams, readExams } from '../learning/exam/records';
import { readGrammar } from '../learning/grammar/records';
import { portableOwn, readOwn } from '../learning/own/records';
import { portableReading, readReading } from '../learning/reading/records';
import { readFixes } from '../learning/fix/records';
import { readHands } from '../learning/hand/records';
import { readWeek } from '../learning/week/log';
import { readToday } from '../learning/today';
import { readNotebook } from '../learning/review';
import { readProgress } from '../learning/progress';
import { readBases, type SqlBase } from '../sql/records';
import { readBooks, type Textbook } from '../textbook/records';
import type { AppSettings, FileNode, LayoutState, Project, TestCase, WorkspaceSession } from '../types/ide';

export interface BackupExtras {
  settings: AppSettings;
  session: WorkspaceSession & { testCases: TestCase[] };
  layout: LayoutState;
  /** 교재는 세션과 따로 저장한다. 없으면 교재가 없는 백업이다. */
  textbooks?: Textbook[];
  /** SQL 실습의 데이터베이스도 따로 저장한다. */
  databases?: SqlBase[];
}

type RecordValue = Record<string, unknown>;
function record(value: unknown): value is RecordValue {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function within(value: unknown, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}
function validSettings(s: unknown): s is AppSettings {
  return record(s) && (s.theme === 'dark' || s.theme === 'light')
    && Number.isInteger(s.fontSize) && within(s.fontSize, 12, 24)
    && Number.isInteger(s.tabSize) && within(s.tabSize, 1, 8)
    && [5, 10, 20, 30].some(n => n === s.timeoutSec)
    && [200, 400, 800].some(n => n === s.maxTraceSteps)
    && ['auto', 'always', 'never'].some(mode => mode === s.showAccessoryBar)
    && typeof s.wordWrap === 'boolean' && typeof s.autoSave === 'boolean'
    && (s.showTheory === undefined || typeof s.showTheory === 'boolean');
}
function validLayout(l: unknown): l is LayoutState {
  return record(l) && within(l.sidebarWidth, 170, 420)
    && within(l.rightPanelWidth, 240, 16384) && within(l.bottomHeight, 96, 16384)
    && within(l.portraitVizHeight, 160, 16384)
    && typeof l.sidebarOpen === 'boolean' && typeof l.rightPanelOpen === 'boolean'
    && typeof l.bottomCollapsed === 'boolean';
}
function validCases(value: unknown): value is TestCase[] {
  if (!Array.isArray(value)) return false;
  const seen = new Set<string>();
  for (const tc of value) {
    if (!record(tc) || typeof tc.id !== 'string' || !tc.id.trim() || seen.has(tc.id)
      || typeof tc.name !== 'string' || typeof tc.input !== 'string' || typeof tc.expectedOutput !== 'string'
      || (tc.skipOutputCheck !== undefined && typeof tc.skipOutputCheck !== 'boolean')) return false;
    seen.add(tc.id);
  }
  return true;
}

export function readExtras(data: RecordValue, projects: Set<string>, files: Map<string, FileNode>): BackupExtras {
  const { settings, session, layout } = data;
  if (!validSettings(settings)) throw new Error('백업의 편집기 또는 실행 설정이 올바르지 않습니다.');
  if (!validLayout(layout)) throw new Error('백업의 화면 배치가 올바르지 않습니다.');
  if (!record(session) || !validCases(session.testCases)) throw new Error('백업의 테스트 케이스를 확인하세요.');
  const validIds = (ids: unknown): ids is string[] => Array.isArray(ids) && new Set(ids).size === ids.length
    && ids.every(id => typeof id === 'string' && files.get(id)?.type === 'file');
  const { activeProjectId, activeFileId, openFileIds, recentFileIds, language, stdin, testCases } = session;
  if (typeof activeProjectId !== 'string' || !projects.has(activeProjectId)
    || !validIds(openFileIds) || !validIds(recentFileIds)
    || (activeFileId !== null && (typeof activeFileId !== 'string' || !openFileIds.includes(activeFileId)
      || files.get(activeFileId)?.projectId !== activeProjectId))
    || !isLanguage(language) || typeof stdin !== 'string') {
    throw new Error('백업의 열린 파일, 폴더 또는 입력 정보가 올바르지 않습니다.');
  }
  // 이전 v2의 필드 누락과 사용자가 명시적으로 비운 진도를 구분한다.
  const progress = session.learningProgress === undefined ? {} : { learningProgress: readProgress(session.learningProgress, true) };
  const daily = session.dailyLog === undefined ? {} : { dailyLog: readDaily(session.dailyLog, true) };
  const notes = session.notebook === undefined ? {} : { notebook: readNotebook(session.notebook, true) };
  const grammar = session.grammar === undefined ? {} : { grammar: readGrammar(session.grammar, true) };
  const sql = session.sql === undefined ? {} : { sql: readGrammar(session.sql, true, 'sql') };
  const theory = session.theory === undefined ? {} : { theory: readGrammar(session.theory, true, 'cs') };
  const exams = session.exams === undefined ? {} : { exams: readExams(session.exams, true) };
  const own = session.ownProblems === undefined ? {} : { ownProblems: readOwn(session.ownProblems, true) };
  const review = session.review === undefined ? {} : { review: readToday(session.review, true) };
  const readings = session.readings === undefined ? {} : { readings: readReading(session.readings, true) };
  const fixes = session.fixes === undefined ? {} : { fixes: readFixes(session.fixes, true) };
  const hands = session.hands === undefined ? {} : { hands: readHands(session.hands, true) };
  const week = session.week === undefined ? {} : { week: readWeek(session.week, true) };
  const books = data.textbooks === undefined ? {} : { textbooks: readBooks(data.textbooks) };
  const bases = data.databases === undefined ? {} : { databases: readBases(data.databases) };
  return { settings, layout, ...books, ...bases, session: { ...daily, ...notes, ...grammar, ...sql, ...theory, ...exams, ...own, ...review, ...readings, ...fixes, ...hands, ...week, activeProjectId, activeFileId, openFileIds, recentFileIds, language, stdin, testCases, ...progress } };
}

// 기존 세션에는 삭제한 파일이 최근 목록에 남을 수 있다. 내보낼 사본에서만 정리한다.
export function portableSession(session: WorkspaceSession, projects: Project[], files: FileNode[]) {
  const byId = new Map(files.filter(f => f.type === 'file').map(f => [f.id, f]));
  const clean = (ids: string[]) => [...new Set(ids.filter(id => byId.has(id)))];
  const active = session.activeFileId ? byId.get(session.activeFileId) : undefined;
  const openFileIds = clean(session.openFileIds);
  if (active && !openFileIds.includes(active.id)) openFileIds.push(active.id);
  return {
    activeProjectId: active?.projectId ?? projects.find(p => p.id === session.activeProjectId)?.id ?? projects[0]?.id,
    activeFileId: active?.id ?? null, openFileIds, recentFileIds: clean(session.recentFileIds),
    ...(session.dailyLog === undefined ? {} : { dailyLog: session.dailyLog }),
    ...(session.notebook === undefined ? {} : { notebook: session.notebook }),
    ...(session.grammar === undefined ? {} : { grammar: session.grammar }),
    ...(session.sql === undefined ? {} : { sql: session.sql }),
    ...(session.theory === undefined ? {} : { theory: session.theory }),
    ...(session.exams === undefined ? {} : { exams: portableExams(session.exams) }),
    ...(session.ownProblems === undefined ? {} : { ownProblems: portableOwn(session.ownProblems) }),
    ...(session.readings === undefined ? {} : { readings: portableReading(session.readings) }),
    ...(session.review === undefined ? {} : { review: session.review }),
    ...(session.fixes === undefined ? {} : { fixes: session.fixes }),
    ...(session.hands === undefined ? {} : { hands: session.hands }),
    ...(session.week === undefined ? {} : { week: session.week }),
    ...(session.learningProgress === undefined ? {} : { learningProgress: session.learningProgress }),
    language: session.language, stdin: session.stdin, testCases: session.testCases ?? [],
  };
}

// 다른 크기의 화면에서 편집 공간이 사라지지 않게 현재 창의 크기로 제한한다.
export function fitLayout(layout: LayoutState, width: number, height: number): LayoutState {
  const side = layout.sidebarOpen && width >= 960 ? layout.sidebarWidth : 0;
  return {
    ...layout,
    rightPanelWidth: Math.min(layout.rightPanelWidth, Math.max(300, width - side - 220)),
    bottomHeight: Math.min(layout.bottomHeight, Math.max(180, Math.round(height * 0.6))),
    portraitVizHeight: Math.min(layout.portraitVizHeight, Math.max(220, Math.round(height * 0.72))),
  };
}
