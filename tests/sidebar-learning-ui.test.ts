// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarLearning, type SidebarStudy } from '../src/components/SidebarLearning';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { csSubjects, csTopics } from '../src/learning/cs/subjects';
import { grammarTopics } from '../src/learning/grammar/topics';

let root: Root, host: HTMLElement, study: SidebarStudy; const open = vi.fn();
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), rows = () => [...host.querySelectorAll<HTMLElement>('[data-help=topic-list] button')], heads = () => [...host.querySelectorAll('[data-help=topic-list] h3')].map(text);
const button = (name: string) => [...host.querySelectorAll<HTMLElement>('button')].find(el => text(el) === name)!, click = (el: HTMLElement) => act(async () => el.click());
const show = (next: Partial<SidebarStudy> = {}) => act(async () => { study = { ...study, ...next }; root.render(React.createElement(SidebarLearning, { study })); });
const find = async (word: string) => { const box = host.querySelector<HTMLInputElement>('[data-help=topic-search]')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, word); box.dispatchEvent(new Event('input', { bubbles: true })); }); };
beforeEach(async () => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); open.mockReset(); host = document.createElement('div'); document.body.append(host); root = createRoot(host); study = { field: 'learning', current: { learning: 'ds-array' }, showTheory: true, open }; await show(); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('오른쪽 학습 화면과 같은 세 분야가 있고 모든 주제를 고를 수 있다', async () => {
  expect([...host.querySelectorAll('[data-help=topic-field] button')].map(text)).toEqual(['자료구조·알고리즘', '문법', 'CS 이론']); expect(rows()).toHaveLength(ALL_LEARNING_TOPICS.length);
  await click(button('문법')); expect(heads()).toEqual(['Python 문법 (12)', 'C17 문법 (14)']); expect(rows()).toHaveLength(grammarTopics.length); await click(button('C17')); expect(rows()).toHaveLength(14); await click(button('기출만')); expect(rows()).toHaveLength(13); expect(text(rows()[0])).toContain('★★★'); await click(button('기출만'));
  await click(button('CS 이론')); let count = 0; for (const subject of csSubjects) { await click(button(subject.title)); expect(heads()).toEqual([`${subject.title} (${subject.topics.length})`]); count += rows().length; } expect(count).toBe(csTopics.length);
});
it('고른 주제를 분야와 함께 알린다', async () => {
  await click(button('CS 이론')); await click(button('네트워크')); await click(rows()[9]); expect(open).toHaveBeenLastCalledWith('cs', 'NW-10'); await click(button('문법')); await click(rows()[0]); expect(open).toHaveBeenLastCalledWith('grammar', 'PY-01');
});
it('보던 과목에서 시작하고 지금 주제와 맞힌 수를 표시한다', async () => {
  await show({ field: 'cs', current: { cs: 'DB-07' }, theory: { version: 1, read: { 'DB-08': 1 }, answers: { 'DB-0701': { tries: 1, wrong: 0, last: 'right', at: 1, solvedAt: 1 } } } }); expect(heads()).toEqual(['데이터베이스 (8)']); expect(rows().filter(row => row.getAttribute('aria-current')).map(text)).toEqual(['ER 모델과 설계기출 4 ★★1/10']); expect(text(rows()[7])).toContain('0/10'); expect(text(rows()[0])).not.toContain('/10');
  await click(button('기출만')); expect(rows()).toHaveLength(7); await click(button('컴퓨터 구조')); expect(rows()).toHaveLength(12);
});
it('한 번에 세 분야에서 찾고 없으면 알린다', async () => {
  await find('트리'); expect(heads().map(head => head.replace(/ \(.*/, ''))).toEqual(['자료구조', '데이터베이스', '이산구조', '프로그래밍 언어론']); expect(host.querySelector('[data-help=topic-field]')).toBeNull(); await find('배열'); expect(heads()).toEqual(expect.arrayContaining(['자료구조 (1)', 'C17 문법 (2)'])); await find('heap'); expect(rows().map(text).join()).toContain('힙 정렬'); await find('없는말'); expect(text(host)).toContain('찾는 주제가 없습니다.'); await find(''); expect(rows()).toHaveLength(34);
});
it('오른쪽에서 분야를 바꾸면 따라가고, 숨긴 CS 이론은 나오지 않는다', async () => {
  await show({ field: 'grammar' }); expect(button('문법').getAttribute('aria-pressed')).toBe('true'); await show({ field: 'cs' }); expect(button('CS 이론').getAttribute('aria-pressed')).toBe('true');
  await show({ showTheory: false }); expect(button('CS 이론')).toBeUndefined(); expect(rows()).toHaveLength(34); await find('스케줄링'); expect(rows()).toHaveLength(0);
});
