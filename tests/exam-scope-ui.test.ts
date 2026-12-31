// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CsDialog, type CsMemory } from '../src/components/CsDialog';
import { ScopeNote } from '../src/components/ExamScope';
import { Sidebar } from '../src/components/Sidebar';

let root: Root, host: HTMLElement;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), buttons = () => [...host.querySelectorAll('button')];
const has = (part: string) => buttons().find(el => text(el).includes(part))!, click = (el: HTMLElement) => act(async () => el.click());
const show = (node: React.ReactNode) => act(async () => root.render(node));
const until = async (check: () => unknown) => { for (let i = 0; i < 300; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); } throw new Error('기다린 화면이 나오지 않음'); };
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('탐색기의 주제마다 표시가 붙고 기출만 남길 수 있다', async () => {
  const props = { tab: 'learning', projects: [], files: [], recentFileIds: [], openFileIds: [], study: { field: 'learning', progress: { version: 1, topics: {} }, current: { learning: 'ds-array' }, showTheory: true, open() {} } } as unknown as React.ComponentProps<typeof Sidebar>;
  await show(React.createElement(Sidebar, props));
  const list = () => [...host.querySelectorAll<HTMLElement>('[data-help=topic-list] button')].map(text);
  expect(list()).toHaveLength(34); expect(list().find(each => each.startsWith('덱'))).toContain('더 알아보기'); expect(list().find(each => each.startsWith('스택'))).toContain('범위'); expect(list().find(each => each.startsWith('재귀'))).toContain('기출 6');
  expect(host.querySelector('[aria-label="임용 기출 6문항, 중요도 높음"]')).toBeTruthy();
  await click(has('기출만'));
  expect(has('기출만').getAttribute('aria-pressed')).toBe('true'); expect(list()).toHaveLength(24); expect(list().every(each => each.includes('기출'))).toBe(true);
  await click(buttons().find(el => text(el) === '알고리즘')!); expect(list()).toHaveLength(13);
  await click(has('기출만')); expect(list()).toHaveLength(20);
});
it('주제의 맨 위에 평가 요소, 학년도와 나온 모양을 보인다', async () => {
  await show(React.createElement(ScopeNote, { topicId: 'algo-quick-sort' }));
  const note = host.querySelector('.scope-note')!;
  expect(text(note)).toContain('임용 기출2019, 2021, 2027'); expect(text(note)).toContain('평가 요소 · 정렬 알고리즘(퀵)'); expect(text(note.querySelector('summary'))).toBe('나온 모양 · 빈칸에 코드 쓰기, 실행 결과 쓰기, 값 구하기'); expect(note.querySelectorAll('li')).toHaveLength(3);
  await show(React.createElement(ScopeNote, { topicId: 'algo-bfs' })); expect(text(host)).toContain('임용 범위2018~2027학년도에는 나오지 않았습니다.'); expect(host.querySelector('details')).toBeNull();
  await show(React.createElement(ScopeNote, { topicId: 'ds-deque' })); expect(text(host)).toContain('임용 더 알아보기'); expect(text(host)).not.toContain('평가 요소 ·');
  await show(React.createElement(ScopeNote, { topicId: '없음' })); expect(text(host)).toBe('');
});
it('CS 이론에서도 기출만 남기고, 주제를 보고 돌아와도 그대로다', async () => {
  const memory: { current: CsMemory | undefined } = { current: undefined }, rows = () => host.querySelectorAll('.cs-topics li').length;
  await show(React.createElement(CsDialog, { close() {}, memory }));
  await click(has('네트워크')); expect(rows()).toBe(10); await click(has('임용 기출이 있는 주제만')); expect(rows()).toBe(9); expect(has('계층 모델')).toBeUndefined();
  await click(has('TCP 연결')); await until(() => host.querySelector('.scope-note')); expect(text(host.querySelector('[data-guide=cs-scope]'))).toContain('2022, 2023, 2025, 2026');
  await click(has('목록')); expect(rows()).toBe(9); await click(has('임용 기출이 있는 주제만')); expect(rows()).toBe(10);
});
