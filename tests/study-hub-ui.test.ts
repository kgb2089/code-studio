// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { jumpPart, openField, openFromHub, openTopic } from './hub-tools';
import App from '../src/App';
import { hubIds, hubLists } from '../src/learning/hub';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { WorkspaceSession } from '../src/types/ide';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), get = (selector: string) => host.querySelector<HTMLElement>(selector)!;
const click = (el: HTMLElement) => act(async () => el.click()), button = (name: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => text(el) === name || el.getAttribute('aria-label') === name)!;
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-300)); };
const hub = (name: string) => click([...host.querySelectorAll<HTMLElement>('[data-help="learn-hub"] button')].find(el => text(el).startsWith(name))!), pressed = () => text(get('[data-help="learn-hub"] [aria-pressed="true"]'));
const topic = () => host.querySelector<HTMLSelectElement>('[data-help="learn-topic"]')!, step = () => host.querySelector<HTMLInputElement>('[aria-label="학습 단계 이동"]')!.value;
async function mount(session: Partial<WorkspaceSession> = {}) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...session }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => button('학습 모드')); await click(button('학습 모드'));
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('세 묶음에 모든 기능이 한 번씩만 있다', async () => {
  await mount(); expect(pressed()).toBe('배우기'); expect(new Set(hubIds).size).toBe(11);
  for (const [name, groups] of [['문제 풀기', hubLists.solve], ['기록', hubLists.record]] as const) { await hub(name); expect(pressed()).toBe(name); expect([...host.querySelectorAll('[aria-haspopup="dialog"][data-help^="learn-"]')].map(el => el.getAttribute('aria-label'))).toEqual(groups.flatMap(([, rows]) => rows.map(([, title]) => title))); }
  await click(button('내 파일')); for (const gone of ['내 교재', 'SQL 실습']) expect([...get('aside').querySelectorAll('button')].map(text)).not.toContain(gone);
  for (const kept of ['새 파일', '변경 이력', '코드에 필기']) expect(button(kept, get('aside'))).toBeTruthy();
});
it.each(hubIds)('%s 창을 열고 닫으면 고르던 묶음에 남는다', async id => {
  await mount(); await openFromHub(host, id); const before = pressed(); await until(() => host.querySelector('dialog')); expect(host.querySelectorAll('dialog')).toHaveLength(1); await until(() => [...host.querySelectorAll('dialog button')].some(el => el.getAttribute('aria-label')?.endsWith('닫기')));
  await click([...host.querySelectorAll<HTMLElement>('dialog button')].find(el => el.getAttribute('aria-label')?.endsWith('닫기'))!); expect(host.querySelector('dialog')).toBeNull(); expect(pressed()).toBe(before);
});
it('문제를 풀러 다녀와도 보던 단계와 적던 값이 그대로다', async () => {
  await mount(); await click(button('다음 단계')); await click(button('재생')); const at = step(), before = topic().value; await hub('문제 풀기'); expect(get('.learning-body').hidden).toBe(true); expect(get('[data-help="learn-jump"]').hidden).toBe(true);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 1200)); }); await hub('배우기'); expect(step()).toBe(at); expect(topic().value).toBe(before); expect(button('재생')).toBeTruthy(); expect(get('.learning-body').hidden).toBe(false);
});
it('문법을 배우다 기록을 보고 돌아오면 보던 문법이 나온다', async () => {
  await mount(); await openField(host, '문법'); expect(get('[data-help="grammar-list"]')).toBeTruthy(); await openTopic(host, '문법', '조건문'); expect(text(get('.learning-header h2'))).toBe('Python · 조건문');
  await openFromHub(host, 'notes'); await until(() => host.querySelector('dialog')); await click(button('오답 노트 닫기')); await hub('배우기'); expect(text(get('.learning-header h2'))).toBe('Python · 조건문');
});
it('대시보드에서 실습으로 가면 배우기로 돌아온다', async () => {
  await mount(); await openFromHub(host, 'dashboard'); await until(() => host.querySelector('dialog')); await click(button('재귀 · 단계 실습')); expect(pressed()).toBe('배우기'); expect(topic().value).toBe('algo-recursion'); expect(document.activeElement?.getAttribute('aria-label')).toBe('학습 단계 그림');
});
it('주제에 있는 구역만 차례대로 나오고 누른 곳을 표시한다', async () => {
  await mount(); const parts = () => [...host.querySelectorAll('[data-part]')].map(text); await openTopic(host, '자료구조·알고리즘', '배열'); expect(parts()).toEqual(['설명', '그림', '코드', '문제']); await openTopic(host, '자료구조·알고리즘', '버블 정렬'); expect(parts()).toEqual(['설명', '그림', '효율', '코드', '문제']); await openTopic(host, '자료구조·알고리즘', '해시 테이블'); expect(parts()).toEqual(['설명', '그림', '심화', '코드', '문제']);
  await jumpPart(host, 'code'); expect(document.activeElement?.getAttribute('aria-label')).toBe('예제 코드'); expect(get('[data-part="code"]').getAttribute('aria-current')).toBe('true'); await openTopic(host, '자료구조·알고리즘', '스택'); expect(get('[data-part="overview"]').getAttribute('aria-current')).toBe('true');
});
it('왼쪽 학습 목록이 없을 때만 여는 단추가 있다', async () => {
  await mount(); expect(host.querySelector('[data-help="learn-list"]')).toBeNull(); await click(button('내 파일')); await click(get('[data-help="learn-list"]')); expect(get('[data-help="topic-field"]')).toBeTruthy(); expect(host.querySelector('[data-help="learn-list"]')).toBeNull();
  await click(button('사이드바 열기/닫기')); expect(host.querySelector('aside')).toBeNull(); await click(get('[data-help="learn-list"]')); expect(get('[data-help="topic-list"]')).toBeTruthy();
});
it('오늘 복습할 문제와 해결하지 않은 오답의 수를 보인다', async () => {
  const wrong = { 'PY-0101': { tries: 1, wrong: 1, last: 'wrong' as const, at: 1 } }; await mount({ grammar: { version: 1, read: {}, answers: wrong } }); await until(() => button('기록, 오늘의 복습 1문제 남음')); expect(text(get('[data-help="learn-hub"]'))).toBe('배우기문제 풀기기록1'); await hub('기록'); expect(get('[data-help="learn-today"]').getAttribute('aria-label')).toBe('오늘의 복습 1문제 남음'); expect(get('[data-help="learn-notes"]').getAttribute('aria-label')).toBe('오답 노트');
});
