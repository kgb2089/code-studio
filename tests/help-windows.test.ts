import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { helpZones } from '../src/help/topics';
import { helpWindow, helpWindows } from '../src/help/windows';

const source = new Map(readdirSync('src/components').filter(name => name.endsWith('.tsx')).map(name => [name.replace('.tsx', ''), readFileSync('src/components/' + name, 'utf8')]));
const tags = (text: string, name: string) => [...new Set([...text.matchAll(new RegExp(`${name}="([\\w-]+)"`, 'g'))].map(found => found[1]))].sort();
const all = [...source.values()].join('\n');
/** 창 하나를 이루는 파일. 문제 화면은 세 창이 함께 쓴다. */
const parts: Record<string, string[]> = {
  settings: ['SettingsModal'], package: ['PackageDialog'], save: ['SavePanel'], restore: ['RestoreDialog'], merge: ['MergeDialog'], dashboard: ['LearningDashboard', 'DailyStudy'],
  today: ['TodayDialog'], week: ['WeekDialog'],
  bank: ['ProblemBank', 'ProblemSolve', 'ProblemHints'], notes: ['ReviewNotebook', 'ReviewPlan'], exam: ['ExamDialog'], reading: ['ReadingDialog'], fix: ['FixDialog'], hand: ['HandDialog', 'HandTable'], ask: ['AskDialog'], cs: ['CsDialog', 'CsQuestion', 'CsWalk', 'CsSims'], own: ['OwnDialog', 'OwnEditor', 'ProblemSolve', 'ProblemHints'],
  history: ['HistoryDialog'], book: ['BookDialog', 'InkBoard'], sql: ['SqlDialog', 'SqlStudy', 'SqlViews'],
};

describe('창의 설명', () => {
  it('화면의 표시와 설명이 빠짐없이 짝을 이룬다', () => {
    expect(tags(all, 'data-guide')).toEqual([...new Set(helpWindows.flatMap(win => win.items.map(item => item.id)))].sort());
    expect(tags(all, 'data-guide-zone')).toEqual(helpWindows.map(win => win.id).sort()); expect(Object.keys(parts).sort()).toEqual(helpWindows.map(win => win.id).sort());
  });
  it.each(helpWindows.map(win => [win.name, win] as const))('%s 창에는 단추가 하나 있고 그 창의 것만 모두 설명한다', (_, win) => {
    const own = parts[win.id].map(name => source.get(name)!), text = own.join('\n'), ids = win.items.map(item => item.id);
    expect(own[0].match(new RegExp(`<HelpButton window="${win.id}" />`, 'g'))).toHaveLength(1); expect(tags(own[0], 'data-guide-zone')).toEqual([win.id]); expect(new Set(ids).size).toBe(ids.length); expect(new Set(win.items.map(item => item.name)).size).toBe(ids.length);
    // 문제 설명과 예시는 문제은행 파일에 있다.
    const shared = win.id === 'exam' || win.id === 'own' ? ['work-text', 'work-sample'] : []; expect([...tags(text, 'data-guide'), ...shared].sort()).toEqual([...ids].sort());
  });
  it('짧고 읽기 쉽다', () => {
    for (const win of helpWindows) { expect(win.guide).toBe(true); for (const { id, name, what, when } of win.items) { expect(name.length, id).toBeLessThanOrEqual(12); expect(what.length, id).toBeLessThanOrEqual(90); expect(what, id).toMatch(/[.]$/); expect(when.length, id).toBeLessThanOrEqual(32); expect(when, id).toMatch(/(때|전에)$/); } }
  });
  it('본 화면의 구역에는 창을 섞지 않는다', () => {
    expect(helpZones.some(zone => zone.guide)).toBe(false); expect(helpZones).toHaveLength(6); expect(helpWindow('sql').name).toBe('SQL 실습');
    const main = new Set(helpZones.flatMap(zone => zone.items.map(item => item.id))); expect(helpWindows.flatMap(win => win.items).filter(item => main.has(item.id))).toEqual([]);
  });
});
