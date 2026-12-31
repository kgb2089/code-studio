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
beforeEach(() => click(button('네트워크')));
it.each(csSubjects.find(subject => subject.id === 'NW')!.topics.filter(topic => ['NW-07', 'NW-08', 'NW-09', 'NW-10'].includes(topic.id)).map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 3; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('NRZ-I와 맨체스터의 전압을 따라간다', async () => {
  await lab('신호와 전송'); const seen = () => host.querySelector('.cs-wave')!.getAttribute('aria-label'); expect(seen()).toContain('NRZ-I 아직 없음'); await pick('낮음'); expect(text(host)).toContain('1은 뒤집으라는 뜻입니다.'); for (const label of ['높음', '높음', '높음', '낮음']) await pick(label); expect(seen()).toContain('NRZ-I 높음, 높음, 높음, 낮음'); await pick('올라간다'); await pick('내려간다'); expect(seen()).toContain('맨체스터 올라감, 내려감'); for (const label of ['내려간다', '올라간다']) await pick(label); expect(seen()).toContain('차분 맨체스터 아직 없음'); await pick('내려간다'); expect(text(host)).toContain('비트의 시작에서 바뀌지 않는다는 뜻입니다.'); for (const label of ['올라간다', '올라간다', '올라간다', '내려간다']) await pick(label); expect(seen()).toContain('차분 맨체스터 올라감, 올라감, 올라감, 내려감');
});
it('CRC 나눗셈을 한 줄씩 하고 나머지를 붙인다', async () => {
  await lab('데이터 링크와 다중접근', 'CRC'); await pick('4개'); expect(text(host)).toContain('비트 수보다 하나 적습니다.'); await pick('3개'); expect(host.querySelectorAll('.cs-digits')).toHaveLength(1); await pick('0110'); expect([...host.querySelectorAll('.cs-digits')].map(row => row.getAttribute('aria-label'))).toEqual(['나눌 것 11010000', '뺄 것 1011', '남은 것 01100']); await finish(); expect(text(draw())).toContain('보낼 프레임: 11010 010');
});
it('검사합을 맞추어 보고 망가진 자료를 버린다', async () => {
  await lab('데이터 링크와 다중접근'); for (const label of ['0100', '1001', '0110']) await pick(label); await click(button('답 보고 넘기기')); await pick('받는다'); expect(text(host)).toContain('0이 하나라도 있으면 버립니다.'); await pick('버린다'); expect(text(host)).toContain('오류를 찾아냈습니다');
});
it('조각의 머리말을 채우고 레이블을 따라간다', async () => {
  await lab('IP 심화와 주소 관리'); for (const label of ['1380', '480', '3개', '1', '60', '120', '440', '0']) await pick(label); expect([...draw()!.querySelectorAll('tbody tr')].map(text)).toEqual(['150010', '2500160', '34400120']); expect(text(host)).toContain('8번 가운데 8번을 한 번에 맞혔습니다.'); await click(button('레이블 교환')); await pick('포트 2, 레이블 20'); await pick('R2'); expect(text(draw())).toContain('R2의 표');
});
it('서명은 보내는 사람의 개인키로 만든다', async () => {
  await lab('네트워크 보안', '디지털 서명'); await pick('민지의 개인키'); expect(text(host)).toContain('공개키로 누구나 풀 수 있습니다.'); for (const label of ['준호의 공개키', '준호의 개인키', '해시 함수', '민지의 개인키', '민지의 공개키', '바뀌지 않았다', '인증서']) await pick(label); expect(text(host)).toContain('감추기와 보증하기는 다릅니다');
});
