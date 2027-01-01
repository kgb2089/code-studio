// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CsDialog, type CsMemory } from '../src/components/CsDialog';
import { csSubjects } from '../src/learning/cs/subjects';
import type { GrammarBook } from '../src/learning/grammar/records';

let root: Root, host: HTMLElement, memory: { current: CsMemory | undefined }, book: GrammarBook | undefined, wide: boolean;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), buttons = () => [...host.querySelectorAll('button')];
const button = (name: string) => buttons().find(el => text(el) === name || el.getAttribute('aria-label') === name)!, has = (part: string) => buttons().find(el => text(el).includes(part))!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 300; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-300)); };
const render = () => act(async () => root.render(React.createElement(CsDialog, { memory, book, wide, setBook: change => { book = change(book); void render(); } })));
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); memory = { current: undefined }; book = undefined; wide = false; });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
const topics = csSubjects.find(subject => subject.id === 'ED')!.topics, tabs = () => [...host.querySelectorAll('[data-guide="cs-view"] button')].map(text);

it.each(topics.map(topic => [topic.title, topic.id] as const))('%s: 설명을 읽고 바로 문제로 가서 열 문제를 연다', async (title, id) => {
  await render(); await click(button('정보교과교육론')); await click(has(title)); await until(() => host.querySelector('.cs-terms')); expect(tabs()).toEqual(['쉬운 설명', '문제 0/10']); expect(text(host)).not.toContain('직접 해 보기'); expect(text(host.querySelector('.scope-note summary'))).toContain('용어 쓰기'); expect(text(host.querySelector('.scope-note'))).not.toContain('값 구하기');
  await click(button('다 읽었습니다. 문제 풀기')); expect(book!.read[id]).toBeTruthy(); await until(() => host.querySelectorAll('[data-guide="cs-list"] li').length === 10);
  for (let i = 0; i < 10; i++) { await click(host.querySelectorAll<HTMLElement>('[data-guide="cs-list"] button')[i]); expect(text(host.querySelector('header'))).toContain(`${i + 1} / 10`); expect(text(host)).not.toMatch(/undefined|NaN|\[object|\[\[/); await click(button('문제')); }
}, 30000);
it('정보윤리와 저작권은 정보통신윤리 과목으로 이어진다', async () => {
  await render(); await click(button('정보교과교육론')); await click(host.querySelector<HTMLElement>('[data-guide="cs-ethics"]')!); expect(text(host.querySelector('h2'))).toBe('정보통신윤리'); expect(host.querySelector('[data-guide="cs-ethics"]')).toBeNull(); await click(has('저작권')); await until(() => host.querySelector('.cs-terms')); expect(tabs()[1]).toBe('직접 해 보기');
});
it('넓은 화면에서는 왼쪽 목록 아래에서 이어진다', async () => {
  wide = true; await render(); await click(button('정보교과교육론')); await until(() => host.querySelector('nav [data-guide="cs-ethics"]')); await click(host.querySelector<HTMLElement>('nav [data-guide="cs-ethics"]')!); await until(() => text(host.querySelector('nav h3')) === '정보통신윤리 7주제');
});
it('맞힌 문제는 이 과목의 점수에 쌓인다', async () => {
  await render(); await click(button('정보교과교육론')); await click(has('교과 역량과 목표')); await until(() => host.querySelector('.cs-terms')); await click(has('문제 0/10')); await click(host.querySelector<HTMLElement>('[data-guide="cs-list"] button')!);
  const input = host.querySelector<HTMLInputElement>('.cs-question input')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '디지털 문화소양'); input.dispatchEvent(new Event('input', { bubbles: true })); }); await click(button('확인하기')); expect(text(host)).toContain('맞았습니다.'); expect(text(host.querySelector('[aria-label="해설"]'))).toContain('근거: 2022 정보과');
  await click(button('문제')); await click(button('목록')); expect(text(host)).toContain('맞힌 문제 1 / 100'); expect(book!.answers['ED-0101'].solvedAt).toBeTruthy();
});
it('빈칸의 뒤에 오는 글도 보인다', async () => {
  await render(); await click(button('정보교과교육론')); await click(has('내용 체계와 성취기준')); await until(() => host.querySelector('.cs-terms')); await click(has('문제 0/10')); await click(host.querySelectorAll<HTMLElement>('[data-guide="cs-list"] button')[7]);
  const row = host.querySelector('.cs-question tbody tr')!; expect(text(row)).toContain('하드웨어와'); expect(text(row)).toContain('의 유기적 연결을 통해 동작하는 컴퓨팅 시스템은'); expect(row.querySelectorAll('input')).toHaveLength(1);
});
