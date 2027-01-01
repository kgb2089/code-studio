// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CsDialog, type CsMemory } from '../src/components/CsDialog';
import { csSubjects } from '../src/learning/cs/subjects';
import type { GrammarBook } from '../src/learning/grammar/records';

let root: Root, host: HTMLElement, memory: { current: CsMemory | undefined }, book: GrammarBook | undefined;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), buttons = () => [...host.querySelectorAll('button')];
const button = (name: string) => buttons().find(el => text(el) === name || el.getAttribute('aria-label') === name)!, has = (part: string) => buttons().find(el => text(el).includes(part))!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 300; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-300)); };
const render = () => act(async () => root.render(React.createElement(CsDialog, { memory, book, setBook: change => { book = change(book); void render(); } })));
beforeEach(async () => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); memory = { current: undefined }; book = undefined; await render(); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('과목을 바꾸면 그 과목의 주제와 점수가 나오고, 주제에서 돌아와도 그 과목이 그대로다', async () => {
  for (const subject of csSubjects) { if (button('모든 과목')) await click(button('모든 과목')); await click(button(subject.title)); expect(text(host.querySelector('h2'))).toBe(subject.title); expect(text(host)).toContain(`맞힌 문제 0 / ${subject.topics.reduce((sum, topic) => sum + topic.count, 0)}`); for (const topic of subject.topics) expect(has(topic.title)).toBeTruthy(); }
  const last = csSubjects.at(-1)!; await click(has(last.topics[0].title)); await until(() => button('쉬운 설명')); await click(button('목록')); expect(text(host.querySelector('h2'))).toBe(last.title);
});
const topics = csSubjects.filter(subject => !['OS', 'ED'].includes(subject.id)).flatMap(subject => subject.topics.map(topic => [topic.title, topic.id, subject.title] as const));
it.each(topics)('%s: 설명과 실습을 끝까지 넘기고 모든 문제를 연다', async (title, id, subject) => {
  await click(button(subject)); await click(has(title)); await until(() => button('쉬운 설명') && host.querySelector('.cs-terms')); await click(button('직접 해 보기')); await until(() => host.querySelector('.cs-draw')); const clean = () => expect(text(host), id).not.toMatch(id === 'CA-02' ? /undefined|\[object/ : /undefined|NaN|\[object/);
  const play = async () => { for (let i = 0; i < 60 && button('답 보고 넘기기'); i++) { clean(); await click(button('답 보고 넘기기')); } clean(); };
  await play(); if (host.querySelector('.cs-walk progress')) { expect(text(host), id).toContain('모두 끝남'); for (const mode of [...host.querySelectorAll<HTMLElement>('.cs-pick button')].slice(1)) { await click(mode); await play(); expect(text(host)).toContain('모두 끝남'); } await click(button('다른 값으로')); await play(); expect(text(host)).toContain('모두 끝남'); }
  const count = csSubjects.find(item => item.title === subject)!.topics.find(topic => topic.id === id)!.count; await click(has(`문제 0/${count}`)); await click(host.querySelector<HTMLElement>('.sql-line')!); for (let i = 1; i <= count; i++) { expect(text(host.querySelector('header'))).toContain(`${i} / ${count}`); clean(); expect(host.querySelector('.cs-question')).toBeTruthy(); await click(button('문제')); if (i < count) await click(host.querySelectorAll<HTMLElement>('.sql-line')[i]); }
}, 30000);
it('비트를 눌러 −45를 만들면 다음 수로 간다', async () => {
  await click(button('컴퓨터 구조')); await click(has('진법과 보수')); await until(() => button('직접 해 보기')); await click(button('직접 해 보기')); await until(() => host.querySelector('.cs-bits')); expect(text(host)).toContain('32 + 8 + 4 + 1 = 45'); expect(text(host)).toContain('90만큼 작아져야 합니다.');
  await click(button('모든 비트 뒤집기')); await click(button('1 더하기')); expect(text(host)).toContain('만들었습니다.'); expect(text(host)).toContain('−128 + 64 + 16 + 2 + 1 = −45'); expect(text(host)).toContain('D3'); await click(button('다음 수')); expect(text(host)).toContain('만들기 2 / 4'); await click(button('−128 자리, 지금 1')); expect(button('−128 자리, 지금 0')).toBeTruthy();
});
