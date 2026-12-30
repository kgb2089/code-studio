// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { csSims } from '../src/components/CsAi';

let root: Root, host: HTMLElement;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), get = (selector: string) => host.querySelector(selector), all = (selector: string) => [...host.querySelectorAll(selector)];
const button = (name: string) => [...host.querySelectorAll('button')].find(el => text(el) === name || el.querySelector('b') && text(el.querySelector('b')) === name)!, click = (el: HTMLElement) => act(async () => el.click()), said = () => text(get('[role=status]')), drawn = () => get('svg')!.getAttribute('aria-label')!;
const open = async (id: string, mode?: string) => { await act(async () => root.render(React.createElement(csSims[id]))); if (mode) await click(button(mode)); };
const skip = async (count = 99) => { for (let i = 0; i < count && button('답 보고 넘기기'); i++) await click(button('답 보고 넘기기')); }, rows = (table = '.cs-draw') => all(`${table} tbody tr`).map(row => [...row.children].map(text).join(' '));
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('일을 네 가지로 나누고 열의 구실을 정하면 표에 적힌다', async () => {
  await open('AI-08'); await click(button('회귀')); expect(said()).toContain('많고 적음'); await click(button('분류')); expect(all('.cs-log li').map(text)).toEqual(['받은 메일이 광고인지 아닌지 가린다 · 분류']);
  await click(button('특성과 레이블')); expect(all('.cs-draw th').map(text)).toEqual(['상자 번호?', '무게(g)', '당도', '등급']); await skip(4); expect(all('.cs-draw th').map(text)).toEqual(['상자 번호쓰지 않는다', '무게(g)특성', '당도특성', '등급레이블']); await click(button('분류')); expect(text(host)).toContain('특성은 무게(g), 당도이고 레이블은 등급입니다.');
});
it('고르기 전에는 고른 모델을 보여 주지 않는다', async () => { await open('AI-08', '과적합 찾기'); expect(rows()).toEqual(['학습 오차 34 21 12 8 4 1', '검증 오차 36 24 15 18 26 37']); await skip(2); expect(text(get('svg'))).not.toContain('고른 모델'); await click(button('복잡도 6')); expect(said()).toContain('새 자료에서 많이 틀립니다.'); await click(button('복잡도 3')); expect(text(get('svg'))).toContain('고른 모델'); });
it('이웃을 찾을 때마다 선을 긋고, 중심을 평균으로 옮긴다', async () => {
  await open('AI-09'); expect(all('.cs-draw [data-used]')).toHaveLength(0); await click(button('A')); expect(all('.cs-draw [data-used]')).toHaveLength(1); await click(button('세모')); await skip(2); expect(all('.cs-draw [data-used]')).toHaveLength(3); await click(button('세모')); expect(said()).toContain('더 많은 쪽'); await click(button('네모')); expect(text(host)).toContain('k가 1이면 세모, 3이면 네모입니다');
  await click(button('k-평균')); expect(drawn()).toContain('중심 P (5, 7), Q (2, 5)'); await skip(2); await click(button('(6, 4)')); expect(drawn()).toContain('중심 P (6, 4), Q (2, 5)'); await skip(1); expect(drawn()).toContain('중심 P (6, 4), Q (3, 5)'); await skip(); expect(drawn()).toContain('중심 P (6, 2), Q (3, 6)'); expect(all('.cs-rules b').map(text)).toEqual(['P (6, 2): E F', 'Q (3, 6): A B C D']);
});
it('혼동 행렬을 채운 뒤 비율을 구한다', async () => { await open('AI-09', '성적 매기기'); expect(rows('.cs-truth:not(.cs-photos)')).toEqual(['있음 ? ', '없음  ']); await skip(4); expect(rows('.cs-truth:not(.cs-photos)')).toEqual(['있음 4 1', '없음 2 3']); await skip(1); await click(button('4/5')); expect(said()).toContain('4 + 2장입니다.'); await click(button('4/6')); await click(button('4/5')); expect(all('.cs-log li').map(text)).toEqual(['정확도 7/10 = 70%', '정밀도 4/6 = 66.7%', '재현율 4/5 = 80%']); });
it('묻는 값은 가리고, 틀리면 가중치가 바뀐다', async () => {
  const values = () => all('.cs-neuron [data-here], .cs-neuron g').map(text).filter(each => each.includes('?')); await open('AI-10'); expect(values()).toContain('?z'); await click(button('1')); expect(text(get('.cs-neuron'))).toContain('1z'); expect(values()).toContain('?출력'); await skip(); expect(all('.cs-log li').map(text)).toEqual(['입력 (1, 2) · z 1 · 계단 1 · ReLU 1', '입력 (3, 1) · z 6 · 계단 1 · ReLU 6', '입력 (0, 4) · z -3 · 계단 0 · ReLU 0']);
  await click(button('틀리면 고치기')); expect(all('.cs-rules b').map(text)).toEqual(['w1 0', 'w2 2', 'b 0']); await skip(2); await click(button('(0, 3, 1)')); expect(said()).toContain('차이 -1을'); await click(button('(0, 1, -1)')); expect(all('.cs-rules b').map(text)).toEqual(['w1 0', 'w2 1', 'b -1']); await skip(); expect(rows()).toEqual(['0 0 0 0', '0 1 0 0', '1 0 0 0', '1 1 1 1']); expect(all('.cs-log li')).toHaveLength(3);
  await click(button('셋으로 만든 XOR')); expect(rows()[0]).toBe('0 0 ?  '); await skip(); expect(rows()).toEqual(['0 0 0 1 0', '0 1 1 1 1', '1 0 1 1 1', '1 1 1 0 0']); expect(text(host)).toContain('h1은 OR, h2는 NAND');
});
