// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarLearning, type SidebarStudy } from '../src/components/SidebarLearning';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { csTopics } from '../src/learning/cs/subjects';
import { grammarTopics } from '../src/learning/grammar/topics';

let root: Root, host: HTMLElement, study: SidebarStudy; const open = vi.fn();
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), rows = () => [...host.querySelectorAll<HTMLElement>('[data-help=topic-list] button')], heads = () => [...host.querySelectorAll('[data-help=topic-list] h3')].map(text);
const button = (name: string) => [...host.querySelectorAll<HTMLElement>('button')].find(el => text(el) === name)!, click = (el: HTMLElement) => act(async () => el.click());
const show = (next: Partial<SidebarStudy> = {}) => act(async () => { study = { ...study, ...next }; root.render(React.createElement(SidebarLearning, { study })); });
const find = async (word: string) => { const box = host.querySelector<HTMLInputElement>('[data-help=topic-search]')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, word); box.dispatchEvent(new Event('input', { bubbles: true })); }); };
beforeEach(async () => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); open.mockReset(); host = document.createElement('div'); document.body.append(host); root = createRoot(host); study = { field: 'learning', language: 'python', current: { learning: 'ds-array' }, showTheory: true, open }; await show(); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('문법과 자료구조·알고리즘이 있고 모든 주제를 고를 수 있다. 이론은 다른 공간에 있다', async () => {
  expect([...host.querySelectorAll('[data-help=topic-field] button')].map(text)).toEqual(['문법', '자료구조·알고리즘']); expect(rows()).toHaveLength(ALL_LEARNING_TOPICS.length);
  await click(button('문법')); expect(heads()).toEqual(['Python 문법 (12)']); expect(host.querySelector('[data-help=topic-filter]')).toBeNull(); await show({ language: 'c' }); expect(heads()).toEqual(['C17 문법 (14)']); expect(12 + rows().length).toBe(grammarTopics.length); await click(button('중요도순')); expect(rows()).toHaveLength(14); expect(text(rows()[0])).toContain('★★★'); expect(text(rows()[13])).toContain('파일 입출력'); await click(button('배울 차례'));
  await click(button('자료구조·알고리즘')); await click(button('자료구조')); expect(heads()).toEqual(['자료구조 (14)']); await click(button('알고리즘')); expect(heads()).toEqual(['알고리즘 (20)']); await click(button('전체')); expect(heads()).toHaveLength(2);
  for (const topic of csTopics) { await find(topic.title); expect(rows().some(row => text(row).startsWith(topic.title))).toBe(true); }
});
it('고른 주제를 분야와 함께 알린다', async () => {
  await find('네트워크 보안'); await click(rows()[0]); await find(''); expect(open).toHaveBeenLastCalledWith('cs', 'NW-10'); await click(button('문법')); await click(rows()[0]); expect(open).toHaveBeenLastCalledWith('grammar', 'PY-01');
});
it('지금 주제와 맞힌 수를 표시하고, 중요도순으로도 늘어놓는다', async () => {
  const right = { tries: 1, wrong: 0, last: 'right' as const, at: 1, solvedAt: 1 }; await show({ field: 'grammar', current: { grammar: 'PY-02' }, grammar: { version: 1, read: { 'PY-03': 1 }, answers: { 'PY-0201': right } } });
  expect(rows().filter(row => row.getAttribute('aria-current'))).toEqual([rows()[1]]); expect(text(rows()[1])).toContain('1/'); expect(text(rows()[2])).toContain('0/'); expect(text(rows()[0])).not.toMatch(/\d\/\d/);
  await show({ theory: { version: 1, read: {}, answers: { 'DB-0701': right } } }); await find('ER 모델'); expect(text(rows()[0])).toMatch(/^ER 모델과 설계기출 4 ★★1\/10$/); await find(''); await click(button('자료구조·알고리즘')); await click(button('자료구조')); await click(button('중요도순')); expect(rows()).toHaveLength(14); expect(text(rows()[0])).toContain('★');
});
it('문법, 자료구조, 알고리즘과 이론에서 한 번에 찾고 없으면 알린다', async () => {
  await find('트리'); expect(heads().map(head => head.replace(/ \(.*/, ''))).toEqual(['자료구조', '이산구조', '프로그래밍 언어론', '데이터베이스']); expect(host.querySelector('[data-help=topic-field]')).toBeNull(); await find('배열'); expect(heads()).toEqual(expect.arrayContaining(['자료구조 (1)', 'C17 문법 (2)'])); await find('heap'); expect(rows().map(text).join()).toContain('힙 정렬'); await find('없는말'); expect(text(host)).toContain('찾는 주제가 없습니다.'); await find(''); expect(rows()).toHaveLength(34);
});
it('오른쪽에서 분야를 바꾸면 따라가고, 숨긴 CS 이론은 나오지 않는다', async () => {
  await show({ field: 'grammar' }); expect(button('문법').getAttribute('aria-pressed')).toBe('true'); await find('스케줄링'); expect(rows()).toHaveLength(2); await find('');
  await show({ showTheory: false }); await click(button('자료구조·알고리즘')); expect(rows()).toHaveLength(34); await find('스케줄링'); expect(rows()).toHaveLength(0);
});
