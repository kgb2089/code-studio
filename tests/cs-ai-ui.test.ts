// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { csSims } from '../src/components/CsAi';

let root: Root, host: HTMLElement;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), get = (selector: string) => host.querySelector(selector), all = (selector: string) => [...host.querySelectorAll(selector)];
const button = (name: string) => [...host.querySelectorAll('button')].find(el => text(el) === name || el.querySelector('b') && text(el.querySelector('b')) === name)!, click = (el: HTMLElement) => act(async () => el.click());
const open = async (id: string, mode?: string) => { await act(async () => root.render(React.createElement(csSims[id]))); if (mode) await click(button(mode)); };
const skip = async (count = 99) => { for (let i = 0; i < count && button('답 보고 넘기기'); i++) await click(button('답 보고 넘기기')); }, rows = () => all('.cs-draw tbody tr').map(row => [...row.children].map(text).join(' '));
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('모든 주제의 실습을 새 값으로 되풀이해도 끝까지 간다', async () => {
  for (const id of Object.keys(csSims)) { await open(id); for (const name of all('.cs-pick button').map(text)) { await click(button(name)); for (let i = 0; i < 6; i++) { await skip(); expect(text(host), id + name).toContain('모두 끝남'); expect(text(host)).not.toMatch(/undefined|NaN|Infinity|\[object/); await click(button('다른 값으로')); } } }
}, 60000);
it('강을 건널 때 먹히는 것을 남기면 까닭을 알려 주고 그 자리에 머문다', async () => {
  await open('AI-01', '강 건너기'); await click(button('늑대를 태운다')); expect(text(get('[role=status]'))).toBe('남은 양이 배추를 먹습니다.'); expect(text(get('[aria-label="처음 쪽"]'))).toBe('처음 쪽늑대양배추농부'); await click(button('양을 태운다')); expect(text(get('[aria-label="건너편"]'))).toBe('건너편양농부'); await skip(); expect(text(get('[aria-label="건너편"]'))).toBe('건너편늑대양배추농부'); expect(text(get('[aria-label="처음 쪽"]'))).toContain('아무도 없음');
});
it('같은 트리를 세 방법으로 방문하면 차례가 다르다', async () => {
  const order = async (mode: string) => { await click(button(mode)); await skip(); return text(all('.cs-trail').at(-1)!); }; await open('AI-02'); expect(await order('너비 우선')).toBe('방문한 차례: A F C H B E G'); expect(await order('깊이 우선')).toBe('방문한 차례: A F H B C E G'); expect(await order('반복 깊이 심화')).toBe('방문한 차례: A F H B C E G'); expect(text(host)).toContain('되풀이까지 세어 11번');
  await click(button('처음부터')); expect(text(get('.cs-waits'))).toBe('열린 목록비어 있음'); await click(button('보던 곳에서 아래로 이어서')); expect(text(get('[role=status]'))).toContain('기억하지 않으므로'); await click(button('한계를 늘려 A부터 다시')); expect(text(get('.cs-rules'))).toBe('깊이 한계 1'); expect(all('[data-off]')).toHaveLength(5);
});
it('A*는 f를 묻는 동안 답을 가리고, 어림값만 보면 더 먼 길을 찾는다', async () => {
  await open('AI-03'); expect(rows()).toEqual(['A 7 6 13', 'B ? 5 ?']); await click(button('5')); expect(text(get('[role=status]'))).toContain('g에 어림값 h를 더하세요.'); await click(button('6')); expect(rows()).toEqual(['A 7 6 13', 'B 1 5 6']); await click(button('A')); expect(text(get('[role=status]'))).toBe('f(A)는 13입니다. 더 작은 것이 있습니다.'); await skip(); expect(text(host)).toContain('길이 9인 길을 찾았습니다'); expect(all('[data-used]')).toHaveLength(4);
  await click(button('어림값만 보기')); await skip(); expect(text(host)).toContain('길이 11인 길을 찾았습니다'); expect(text(host)).toContain('가장 짧은 길은 9입니다.'); await click(button('퍼즐의 어림값')); await skip(2); expect(text(get('.cs-rules'))).toBe('g 0h 5f 5'); await skip(); expect(all('.cs-tiles')[0].querySelectorAll('[data-right]')).toHaveLength(8); expect(text(host)).toContain('5번 만에 맞추었습니다');
});
it('값을 물을 때는 가리고, 자른 가지는 다음 걸음에 표시한다', async () => {
  await open('AI-04', '알파와 베타'); expect(get('svg')!.getAttribute('aria-label')).toBe('D ?'); await click(button('8')); expect(text(get('.cs-rules'))).toBe('알파 없음베타 8'); expect(all('.cs-snip')).toHaveLength(0); await click(button('본다')); expect(text(get('[role=status]'))).toContain('9 이상입니다.'); await click(button('자른다')); expect(text(get('[role=status]'))).toContain('베타 가지치기입니다.'); expect(all('.cs-snip')).toHaveLength(1);
  await skip(); expect(all('.cs-snip')).toHaveLength(2); expect(text(host)).toContain('단말 8개 가운데 3개를 건너뛰었습니다'); expect(get('svg')!.getAttribute('aria-label')).toContain('A 8');
});
