// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { csLoaders } from '../src/learning/cs/subjects';
import { recordAnswer, type GrammarBook } from '../src/learning/grammar/records';
import { grammarLoaders } from '../src/learning/grammar/topics';
import type { WeekLog } from '../src/learning/week/log';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { AppSettings, WorkspaceSession } from '../src/types/ide';
import { openField, openFromHub } from './hub-tools';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
// 2027-01-01은 금요일이고 그 주는 2026-12-28 월요일에 시작한다.
const now = new Date('2027-01-01T12:00:00'), at = (day: string) => new Date(day + 'T10:00:00').getTime();
let root: Root, host: HTMLElement;
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const box = () => host.querySelector<HTMLElement>('[data-guide-zone="week"]')!, part = (id: string) => host.querySelector<HTMLElement>(`[data-guide="week-${id}"]`);
const button = (name: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => text(el) === name || el.getAttribute('aria-label') === name)!, has = (name: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => text(el).includes(name))!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 300; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + document.body.textContent!.slice(-400)); };
const input = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => { Object.getOwnPropertyDescriptor(el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const session = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); await (await db.getDB()).get('meta', 'session'); }); return (await db.loadWorkspaceState()).session; };
async function mount(extra: Partial<WorkspaceSession> = {}, settings: Partial<AppSettings> = {}) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, { ...DEFAULT_SETTINGS, ...settings }, { ...data.session, ...extra });
  const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await session(); await click(button('학습 모드'));
}
const open = async () => { await openFromHub(host, 'week'); await until(box); };
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(now); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); vi.stubGlobal('innerWidth', 1200); localStorage.clear(); host = document.createElement('div'); document.body.appendChild(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const week: WeekLog = { version: 1, since: '2026-12-01', days: { '2026-12-22': { 'OS-01': [10, 9] }, '2026-12-27': { 'OS-01': [30, 30] }, '2026-12-28': { 'OS-04': [5, 1], 'PY-01': [4, 3] }, '2026-12-31': { 'SQL-03': [3, 2] } } };
const theory: GrammarBook = recordAnswer(undefined, 'OS-0401', false, at('2026-12-28'));

it('기록이 없으면 그렇다고 알리고, 열기만 해서는 저장 자료가 달라지지 않는다', async () => {
  await mount(); const before = await session(); await open(); expect(text(part('total'))).toContain('이번 주에는 공부한 기록이 없습니다.'); expect(part('days')).toBeNull(); expect(part('weak')).toBeNull(); expect(text(part('next'))).toContain('★★★'); expect(button('이전 주').disabled).toBe(true); expect(button('다음 주').disabled).toBe(true); expect(await session()).toEqual(before); expect(before.week).toBeUndefined();
});
it('한 주를 모아 보이고 지난주의 같은 요일까지와 견준다', async () => {
  await mount({ week, theory }); await open(); expect(text(part('move'))).toBe('이번 주12월 28일 ~ 1월 3일'); expect(text(part('total'))).toContain('이번 주에는 2일 공부하고 12번 풀어 50%를 맞혔습니다. 가장 많이 푼 것은 운영체제, 가장 많이 틀린 것은 페이징입니다.');
  expect([...part('total')!.querySelectorAll('dl > div')].map(text)).toEqual(['공부한 날2일지난주 이맘때 1일', '푼 횟수12번지난주 이맘때 10번', '맞힌 비율50%지난주 이맘때 90%', '새로 맞힌 문제0개지난주 이맘때 0개']);
  expect([...part('days')!.querySelectorAll('li')].map(el => el.getAttribute('aria-label'))).toEqual(['월요일 12월 28일, 9번 풀어 4번 맞힘', '화요일 12월 29일, 기록 없음', '수요일 12월 30일, 기록 없음', '목요일 12월 31일, 3번 풀어 2번 맞힘', '금요일 1월 1일, 기록 없음', '토요일 1월 2일, 아직 오지 않은 날', '일요일 1월 3일, 아직 오지 않은 날']);
  expect([...part('group')!.querySelectorAll('li')].map(text)).toEqual(['운영체제5번 · 20%', 'Python 문법4번 · 75%', 'SQL 실습3번 · 67%']); expect(text(part('weak'))).toContain('5번 가운데 4번 틀림 · 다시 풀 문제 1개'); expect(text(box())).not.toMatch(/undefined|NaN|어림한/);
});
it('지난주로 가서 그 전주와 견주고, 첫 주에서 멈춘다', async () => {
  await mount({ week, theory }); await open(); await click(button('이전 주')); expect(text(part('move'))).toBe('지난주12월 21일 ~ 12월 27일'); expect(text(part('total'))).toContain('지난주에는 2일 공부하고 40번 풀어 98%를 맞혔습니다.'); expect(text(part('total'))).toContain('그 전주 0번'); expect(part('next')).toBeNull(); expect(button('이전 주').disabled).toBe(true); await click(button('다음 주')); expect(text(part('move'))).toContain('이번 주'); expect(button('다음 주').disabled).toBe(true);
});
it('적기 전의 기록은 어림이라고 알린다', async () => { await mount({ theory }); await open(); expect(text(part('days'))).toContain('남은 기록으로 어림한 것'); expect(text(part('group'))).toContain('운영체제1번 · 0%'); });
it('이론의 틀린 주제를 누르면 그 주제의 문제가 열린다', async () => {
  await mount({ week, theory }); await open(); await click(has('페이징', part('weak')!)); await until(() => host.querySelector('[data-guide="cs-list"]')); expect(box()).toBeNull(); expect(text(host.querySelector('[data-guide-zone="cs"] h2'))).toContain('페이징');
  // 이론을 보던 채로 다른 주제를 골라도 바뀐다.
  await click(button('모든 과목')); await click(host.querySelector<HTMLElement>('[data-guide="cs-week"]')!); await until(box); const other = [...part('next')!.querySelectorAll<HTMLElement>('.week-line')].at(-1)!, name = text(other.querySelector('b')).replace(/ ★+$/, ''); expect(text(other)).toContain('운영체제'); await click(other); await until(() => text(host.querySelector('.cs-main h2')) === name); expect(box()).toBeNull();
});
it('문법과 SQL의 주제도 그 화면에서 열린다', async () => {
  const grammar = recordAnswer(undefined, 'PY-0101', false, at('2026-12-28')); await mount({ week, grammar }); await open(); await click(has('변수와 자료형', part('weak')!)); await until(() => host.querySelector('[data-help="grammar-row"]')); expect(text(host.querySelector('.learning-header h2'))).toContain('변수와 자료형'); expect(box()).toBeNull();
  await open(); const sql = [...part('weak')!.querySelectorAll<HTMLElement>('button')].find(el => text(el).includes('SQL 실습'))!; await click(sql); await until(() => host.querySelector('[data-guide-zone="sql"]')); expect(box()).toBeNull();
});
it('문제를 풀면 그날의 횟수가 쌓이고, 지난 주의 것은 그대로 남는다', async () => {
  const old = recordAnswer(undefined, 'PY-0101', false, at('2026-12-23')); await mount({ grammar: old }); await grammarLoaders['PY-01'](); await openField(host, '문법'); await click(has('변수와 자료형')); await until(() => [...host.querySelectorAll('button')].some(el => /^문제 \d/.test(text(el)))); await click([...host.querySelectorAll('button')].find(el => /^문제 \d/.test(text(el)))!); await click(host.querySelector<HTMLElement>('[data-help="grammar-row"] button')!);
  await input(host.querySelector('article textarea')!, '틀린 답'); await click(button('확인하기')); expect((await session()).week).toEqual({ version: 1, since: '2027-01-01', days: { '2026-12-23': { 'PY-01': [1, 0] }, '2027-01-01': { 'PY-01': [1, 0] } } });
  await open(); expect(text(part('total'))).toContain('1번 풀어 0%'); await click(button('이전 주')); expect(text(part('total'))).toContain('지난주에는 1일 공부하고 1번 풀어');
});
it('이론의 문제도 센다', async () => {
  await mount(); await csLoaders['DM-01'](); await openField(host, 'CS 이론'); await until(() => host.querySelector('.cs-card')); await click(button('이산구조')); await until(() => has('문제 0/10')); await click(has('문제 0/10')); await until(() => host.querySelector('[data-guide="cs-list"] button')); await click(host.querySelector<HTMLElement>('[data-guide="cs-list"] button')!); await until(() => host.querySelector('.cs-question'));
  const choice = host.querySelector<HTMLElement>('.cs-choices button'); if (choice) await click(choice); else for (const el of host.querySelectorAll<HTMLInputElement>('.cs-question input')) await input(el, '1'); await click(button('확인하기')); expect((await session()).week!.days['2027-01-01']['DM-01'][0]).toBe(1);
});
it('이론을 숨기면 보고서에도 이론이 나오지 않는다', async () => { await mount({ week, theory }, { showTheory: false }); await open(); expect(text(part('group'))).not.toContain('운영체제'); expect(text(part('weak'))).not.toContain('페이징'); expect(text(part('next'))).not.toMatch(/운영체제|네트워크/); });
it('오늘의 복습으로 이어지고, 닫으면 원래 화면이다', async () => { await mount({ week, theory }); await open(); await click(has('오늘의 복습 1문제', part('next')!)); await until(() => host.querySelector('[data-guide-zone="today"]')); expect(box()).toBeNull(); await click(button('오늘의 복습 닫기')); await open(); await click(button('주간 학습 보고서 닫기')); expect(host.querySelector('dialog')).toBeNull(); });
