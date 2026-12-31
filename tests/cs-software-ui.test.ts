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
beforeEach(() => click(button('소프트웨어공학')));
it.each(csSubjects.find(subject => subject.id === 'SE')!.topics.map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 3; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('이른 시작과 늦은 시작을 채우고 임계 경로를 찾는다', async () => {
  await lab('일정 계획과 임계 경로'); const seen = () => host.querySelector('.cs-plan')!.getAttribute('aria-label')!; expect(seen()).toContain('A 3일, 이른 시작 0.'); expect(seen()).not.toContain('B 2일, 선행 A, 이른');
  await pick('4일'); expect(text(host)).toContain('A의 시작에 A의 기간을 더하세요.'); await pick('3일'); expect(seen()).toContain('B 2일, 선행 A, 이른 시작 3'); await finish(); expect(text(host)).toContain('전체는 13일입니다');
  await click(button('여유와 임계 경로')); for (let i = 0; i < 5; i++) await click(button('답 보고 넘기기')); expect(text(draw())).toContain('A 0일, B 0일, C 1일, D 0일, E 1일, F 0일'); await pick('A → C → E → F'); expect(text(host)).toContain('이 길은 12일입니다.'); await pick('A → B → D → F'); expect(host.querySelectorAll('.cs-plan [data-used]')).toHaveLength(3);
});
it('지나간 길을 굵게 하고 순환 복잡도를 센다', async () => {
  await lab('화이트박스 테스트'); await pick('1 → 2 → 3 → 4 → 5 → 6'); expect(host.querySelectorAll('.cs-flow [data-used]')).toHaveLength(5); await pick('3개'); expect(text(host)).toContain('여러 번 지나도 한 번으로 셉니다.'); await pick('2개'); expect(text(draw())).toContain('문장 6/6 · 분기 2/4 · 경로 1/4');
  await click(button('순환 복잡도')); await pick('3번 또는 6번'); expect(text(draw())).toContain('→ 3, 6'); await finish(); expect(text(host)).toContain('독립 경로가 3개 필요합니다');
});
it('경계값을 고르고 가짜 모듈을 센다', async () => {
  await lab('블랙박스와 통합 테스트'); await pick('4개'); await pick('10, 11'); await pick('0'); expect(host.querySelector('.cs-zones')!.getAttribute('aria-label')).toBe('경계에서 고른 값: 0, 1'); await finish();
  await click(button('이어 붙이기')); await pick('2개'); expect(text(draw())).toContain('앞에서 센 스텁 2개'); await finish(); await click(button('상향식')); await pick('1개'); expect(text(draw())).toContain('드라이버가 부르는 모듈 C'); await finish();
});
it('상황을 나누고, 관계의 그림과 상태를 따라간다', async () => {
  await lab('객체지향과 UML'); expect(host.querySelectorAll('.cs-ties [data-here]')).toHaveLength(0); await click(button('답 보고 넘기기')); expect(host.querySelectorAll('.cs-ties [data-here]')).toHaveLength(1); expect(host.querySelectorAll('.cs-grid [data-lit]')).toHaveLength(1); await finish();
  await click(button('상태 따라가기')); await pick('잠김'); expect(text(host)).toContain('없으면 그대로 있습니다.'); await pick('열림'); expect(text(draw())).toContain('지나온 상태 · 열림 → 열림'); await pick('닫힘'); expect(host.querySelector('.cs-plan')!.getAttribute('aria-label')).toContain('지금 상태 닫힘');
});
it('비용을 어림하고 팬인을 센다', async () => {
  await lab('비용과 위험, 조직'); await pick('9,000줄'); await pick('3인월'); expect(text(host)).toContain('아직 사람 수로 나누지 않습니다.'); await pick('15인월'); await pick('3달'); await pick('6,000만 원'); await pick('10개'); expect(text(host)).toContain('5명이 3달 동안 6,000만 원');
  await click(button('목록')); await lab('모듈 설계', '팬인과 팬아웃'); await pick('3'); expect(host.querySelectorAll('.cs-plan [data-used]').length).toBeGreaterThan(0); await finish();
});
