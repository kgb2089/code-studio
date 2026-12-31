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

const draw = () => host.querySelector('.cs-draw'), clean = () => expect(text(host)).not.toMatch(/undefined|NaN|null|\[object/);
const finish = async () => { for (let i = 0; i < 40 && button('답 보고 넘기기'); i++) { clean(); await click(button('답 보고 넘기기')); } clean(); expect(text(host)).toContain('모두 끝남'); };
const lab = async (title: string, mode?: string) => { await click(has(title)); await until(() => host.querySelector('.cs-terms')); await click(button('직접 해 보기')); await until(draw); if (mode) await click(button(mode)); };
const pick = (label: string) => click([...host.querySelectorAll<HTMLButtonElement>('.cs-picks button')].find(el => text(el.querySelector('b')) === label)!);
beforeEach(() => click(button('컴퓨터 구조')));
it.each(csSubjects.find(subject => subject.id === 'CA')!.topics.filter(topic => ['CA-07', 'CA-08', 'CA-09'].includes(topic.id)).map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 3; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('카르노 맵을 묶으면 식이 한 항씩 늘어난다', async () => {
  await lab('간소화와 조합 회로'); expect(host.querySelectorAll('.cs-map [data-one]')).toHaveLength(8); expect(host.querySelectorAll('.cs-map [data-target]')).toHaveLength(1); await pick('2칸'); expect(text(host)).toContain('맨 위와 맨 아래도 이웃입니다.'); await pick('4칸'); expect(host.querySelectorAll('.cs-map [data-group]')).toHaveLength(4); await pick("B'D'"); await pick('4칸'); await pick('BD'); expect(text(host)).toContain("F = B'D' + BD"); clean();
});
it('뒤집힌 비트를 찾아 고친다', async () => {
  await lab('이진 코드와 패리티', '2차원 패리티'); await pick('짝수'); await pick('짝수'); expect(text(host)).toContain('패리티 비트까지 함께 세세요.'); await pick('홀수'); for (let i = 0; i < 7; i++) await click(button('답 보고 넘기기')); await pick('2행 3열'); expect(host.querySelector('.cs-parity [data-fixed]')!.textContent).toBe('1'); expect(text(host)).toContain('2행 3열을 고쳤습니다');
});
it('카운터의 여기표를 채우면 식이 나온다', async () => {
  await lab('순차 회로와 카운터', '카운터 설계'); for (const label of ['0 ×', '1 ×', '1 ×', '× 1', '× 0', '1 ×', '× 1', '× 1']) await pick(label); expect(text(host)).toContain('JA = B, KA = B, JB = 1, KB = 1입니다.'); expect(text(host)).toContain('8번 가운데 8번을 한 번에 맞혔습니다.');
});
