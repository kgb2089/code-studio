// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { grammarLoaders } from '../src/learning/grammar/topics';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import * as db from '../src/storage/db';
import { openField } from './hub-tools';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement;
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim(), click = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
const until = async (check: () => unknown) => { for (let i = 0; i < 300; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + text(host).slice(-300)); };
const top = (at: 0 | 1) => click(host.querySelectorAll('[data-help=language] button')[at]), side = (part: string, name: string) => [...host.querySelectorAll<HTMLElement>(`[data-help=${part}] button`)].find(el => text(el).startsWith(name));
const heads = () => [...host.querySelectorAll('[data-help=topic-list] h3')].map(text), title = () => text(host.querySelector('.learning-panel h2')), code = () => text(host.querySelector('[data-help=learn-code] [aria-pressed=true]')), topics = () => db.loadWorkspaceSnapshotSync()!.session!.learningProgress?.topics ?? {};
const session = async () => { await act(async () => { await (await db.getDB()).get('meta', 'session'); }); return (await db.loadWorkspaceState()).session; };
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host);
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; });
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('문법 목록은 위쪽에서 고른 언어를 따르고 따로 고르는 단추가 없다', async () => {
  await openField(host, '문법'); await until(() => host.querySelector('[data-help=grammar-list]')); expect(title()).toBe('Python 문법'); expect(heads()).toEqual(['Python 문법 (12)']); expect(host.querySelector('[aria-label="문법 언어"]')).toBeNull();
  await top(1); expect(title()).toBe('C17 문법'); expect(heads()).toEqual(['C17 문법 (14)']); expect(host.querySelectorAll('[data-help=grammar-list] li')).toHaveLength(14); await top(0); expect(title()).toBe('Python 문법');
});
it('열어 둔 문법은 짝이 있으면 짝으로, 없으면 목록으로 바뀐다', async () => {
  await Promise.all(['PY-05', 'C-05', 'PY-10'].map(id => grammarLoaders[id]())); await openField(host, '문법'); await click(side('topic-list', '반복문')); await until(() => title() === 'Python · 반복문');
  await top(1); expect(title()).toBe('C17 · 반복문'); expect(text(host.querySelector('[data-help=topic-list] [aria-current]'))).toContain('반복문'); await top(0); expect(title()).toBe('Python · 반복문');
  await click(side('topic-list', '컴프리헨션')); expect(title()).toBe('Python · 컴프리헨션'); await top(0); expect(title()).toBe('Python · 컴프리헨션'); await top(1); expect(title()).toBe('C17 문법');
});
it('자료구조와 알고리즘의 예제 코드도 따라간다. 언어만 바꾼 것은 공부한 것으로 적지 않는다', async () => {
  await click(host.querySelector('[data-help=learn]')); await until(() => host.querySelector('[data-help=learn-code]')); expect(code()).toBe('Python 예제'); await top(1); expect(code()).toBe('C17 예제'); await session(); expect(topics()).toEqual({});
  // 이 화면에서 잠깐 다른 언어를 보아도 다음 주제는 위쪽을 따른다.
  await click([...host.querySelectorAll('[data-help=learn-code] button')].find(el => text(el) === 'Python 예제')); expect(code()).toBe('Python 예제'); await click(side('topic-list', '스택')); await until(() => code() === 'C17 예제'); await top(0); expect(code()).toBe('Python 예제');
});
