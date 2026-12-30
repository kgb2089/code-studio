// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { csSims } from '../src/components/CsAi';

let root: Root, host: HTMLElement;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), get = (selector: string) => host.querySelector(selector), all = (selector: string) => [...host.querySelectorAll(selector)];
const button = (name: string) => [...host.querySelectorAll('button')].find(el => text(el) === name || el.querySelector('b') && text(el.querySelector('b')) === name)!, click = (el: HTMLElement) => act(async () => el.click()), said = () => text(get('[role=status]'));
const open = async (id: string, mode?: string) => { await act(async () => root.render(React.createElement(csSims[id]))); if (mode) await click(button(mode)); };
const skip = async (count = 99) => { for (let i = 0; i < count && button('답 보고 넘기기'); i++) await click(button('답 보고 넘기기')); }, rows = () => all('.cs-draw tbody tr').map(row => [...row.children].map(text).join(' '));
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('차례로 칠하다 막히면 되돌아가고, 급한 곳부터 칠하면 묻는 칸을 가린다', async () => {
  await open('AI-05'); await click(button('파랑')); await click(button('파랑')); expect(said()).toBe('이웃한 A가 이미 파랑입니다.'); await skip(3); expect(get('svg')!.getAttribute('aria-label')).toBe('A 파랑, B 주황, C 초록, D 파랑, E 비어 있음, F 비어 있음'); await click(button('칠할 색이 없다')); expect(text(get('.cs-trail'))).toBe('되돌아간 횟수: 1번'); expect(get('svg')!.getAttribute('aria-label')).toContain('D 비어 있음'); await click(button('파랑')); expect(said()).toBe('되돌아오기 전에 이미 넣어 본 색입니다.'); await skip(); expect(text(host)).toContain('1번 되돌아가 모두 칠했습니다'); expect(get('svg')!.getAttribute('aria-label')).not.toContain('비어');
  await click(button('급한 곳부터 칠하기')); expect(all('.cs-draw [data-lit]')).toHaveLength(1); expect(text(get('.cs-draw [data-lit]'))).toMatch(/\?$/); await skip(); expect(text(host)).toContain('한 번도 되돌아가지 않았습니다'); expect(rows().every(row => row.endsWith('으로 칠함'))).toBe(true);
});
it('영역에서 지운 값에는 줄을 긋는다', async () => { await open('AI-05', '영역 줄이기'); expect(all('.cs-draw s')).toHaveLength(0); await click(button('1, 2, 3')); expect(all('.cs-draw s').map(text)).toEqual(['4']); await skip(); expect(all('.cs-draw s')).toHaveLength(6); expect(text(host)).toContain('답은 4가지'); });
it('진리표는 풀 칸만 묻고, 논법은 전제를 보여 준다', async () => {
  await open('AI-06'); expect(rows()).toEqual(['참 참 ? ', '참 거짓  ', '거짓 참  ', '거짓 거짓  ']); await skip(8); expect(rows()).toEqual(['참 참 참 거짓', '참 거짓 거짓 거짓', '거짓 참 참 거짓', '거짓 거짓 참 참']); await click(button('항진식')); expect(said()).toContain('1줄입니다.'); await click(button('둘 다 아님'));
  await click(button('세 가지 논법')); expect(text(get('.cs-premises'))).toBe('규칙비가 오면 운동장이 젖는다사실비가 온다'); await skip(2); await click(button('비가 온다')); expect(said()).toContain('다른 까닭으로'); await click(button('알 수 없다')); expect(all('.cs-log li').map(text).at(-1)).toContain('후건 긍정의 오류');
});
it('규칙을 앞으로 쓰면 사실이 늘고, 거꾸로 따지면 보일 것이 줄어든다', async () => {
  await open('AI-06', '규칙 이어 가기'); expect(all('.cs-waits b').map(text)).toEqual(['털이 있다', '이빨이 날카롭다', '줄무늬가 있다']); await click(button('규칙 1')); expect(said()).toBe('‘포유류이다’가 아직 사실에 없습니다.'); await skip(); expect(all('[data-new]').map(text)).toEqual(['포유류이다', '고기를 먹는다', '육식 동물이다', '호랑이이다']); expect(all('[data-used]')).toHaveLength(4);
  await click(button('거꾸로 따지기')); expect(all('.cs-waits')[1].textContent).toBe('보일 것호랑이이다'); await click(button('규칙 1')); expect(said()).toContain('육식 동물이다'); await click(button('규칙 7')); expect(all('.cs-waits')[1].textContent).toBe('보일 것육식 동물이다줄무늬가 있다'); await skip(); expect(all('.cs-waits')[1].textContent).toBe('보일 것모두 보임');
});
it('작은 세계, 문장 옮기기와 단일화', async () => {
  await open('AI-07'); expect(get('svg')!.getAttribute('aria-label')).toBe('a 큰 파랑 세모, b 작은 파랑 세모, c 큰 주황 네모, d 큰 파랑 동그라미'); await skip(2); await click(button('c')); expect(said()).toBe('c는 파랑이 아닙니다. 앞이 거짓이면 식을 어기지 않습니다.'); await click(button('d')); expect(said()).toContain('d는 파랑이지만 세모가 아닙니다.'); await skip(); expect(all('.cs-log li')).toHaveLength(6);
  await click(button('문장을 식으로')); await click(button('∀x (학생(x) ∧ 제출(x))')); expect(said()).toContain('세상의 모든 것'); await skip(1); expect(text(get('.cs-log'))).toBe('모든 학생은 숙제를 냈다 · ∀x (학생(x) → 제출(x))');
  await click(button('변수에 값 넣기')); expect(rows()).toEqual(['부모 x 민수', '부모 영희 민수']); await click(button('{x/민수}')); expect(said()).toContain('부모(민수, 민수)와 부모(영희, 민수)가'); await skip(); expect(text(host)).toContain('여섯 짝 가운데 4짝을 맞추었습니다');
});
