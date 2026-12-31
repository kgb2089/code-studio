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
const trail = () => text(draw());
beforeEach(async () => { await click(button('이산구조')); });
it.each(csSubjects.find(subject => subject.id === 'DM')!.topics.map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 4; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('겹친 곳을 밝히고 화살표를 가린다', async () => {
  await lab('집합과 함수'); await pick('{1, 4}'); expect(text(host)).toContain('A와 B에 모두 들어 있는 것만 고르세요.'); await pick('{2, 6}'); expect(host.querySelectorAll('.cs-venn [data-lit]')).toHaveLength(2); await pick('7개'); expect(host.querySelectorAll('.cs-venn [data-lit]')).toHaveLength(7); await finish();
  await click(button('함수 가리기')); await pick('단사이기만 하다'); expect(trail()).toContain('2번째 그림 / 5'); await pick('함수가 아니다'); expect(text(host)).toContain('2에서 화살표가 둘 나가므로');
});
it('귀납법의 걸음과 재귀식의 표가 하나씩 채워진다', async () => {
  await lab('귀납법과 재귀식'); expect(trail()).not.toContain('양쪽이 모두 1'); await pick('1'); expect(trail()).toContain('양쪽이 모두 1'); await pick('모든 n에 대한 식'); expect(text(host)).toContain('증명할 것이 남지 않습니다.'); await pick('n = k일 때의 식'); await pick('k + 1'); await pick('(k + 1)(k + 2) ÷ 2'); await finish();
  await click(button('재귀식 풀기')); await pick('5'); await pick('17'); await pick('53'); await pick('2'); expect(text(host)).toContain('2를 더하면 3, 7, 19입니다.'); await pick('1'); await pick('n − 1번'); expect(trail()).toContain('a(n) = 2 × 3ⁿ⁻¹ − 1'); await pick('161'); expect(text(host)).toContain('앞에서부터 구한 값과 같습니다.');
});
it('관계의 성질을 가리고 추이 폐쇄를 채운다', async () => {
  await lab('관계와 폐쇄'); await pick('아니다'); expect(text(host)).toContain('대각선을 위에서부터 보세요.'); await pick('그렇다'); await pick('아니다'); await pick('그렇다'); expect(trail()).toContain('반사 ○ · 대칭 × · 반대칭 ○'); await finish();
  await click(button('추이 폐쇄 구하기')); await pick('1개'); expect(host.querySelectorAll('.cs-matrix [data-new]')).toHaveLength(1); expect(host.querySelectorAll('.cs-matrix [data-look]')).toHaveLength(7); await finish(); expect(text(host)).toContain('추이 폐쇄는 순서쌍 12개입니다');
});
it('묶음을 나누고 하세 도표를 읽는다', async () => {
  await lab('동치 관계와 부분 순서'); await pick('{2, 5, 8, 11}'); expect(trail()).toContain('아직 묶지 않은 수 · 3, 6, 9, 13'); await finish(); expect(text(host)).toContain('3개의 묶음으로 나누었습니다');
  await click(button('하세 도표 읽기')); await pick('8, 12'); expect(host.querySelectorAll('.cs-plan [data-lit]')).toHaveLength(2); await pick('2, 3'); await pick('없다'); await pick('12'); await pick('2'); expect(text(host)).toContain('최대 원소가 없는 순서입니다');
});
it('한붓그리기, 짝 맞추기와 평면 그래프', async () => {
  await lab('오일러와 해밀턴 그래프'); await pick('14'); await pick('2개'); expect(host.querySelectorAll('.cs-graph [data-lit]')).toHaveLength(2); await pick('오일러 경로만 있다'); await finish(); expect(host.querySelectorAll('.cs-graph [data-used]')).toHaveLength(7);
  await click(button('목록')); await lab('동형과 평면 그래프'); expect(host.querySelectorAll('.cs-graph')).toHaveLength(2); await finish(); expect(trail()).toContain('a → 3'); await click(button('평면에 그리기')); await pick('9개'); await pick('없다'); await pick('8개'); await pick('이것만으로는 알 수 없다'); expect(text(host)).toContain('한도를 넘으면 반드시 아니지만'); await pick('평면 그래프가 아니다'); await pick('K₃,₃'); expect(text(host)).toContain('평면 그래프가 아닙니다');
});
it('차례대로 칠하고 트리의 수를 센다', async () => {
  await lab('그래프 채색과 트리'); expect(host.querySelectorAll('.cs-graph [data-paint]')).toHaveLength(1); await pick('1번'); expect(host.querySelectorAll('.cs-graph [data-paint]')).toHaveLength(2); await finish(); expect(host.querySelectorAll('.cs-graph [data-paint]')).toHaveLength(6);
  await click(button('트리 세기')); await pick('11개'); await pick('10개'); await pick('6개'); expect(trail()).toContain('내부 정점 5 · 정점 11개 · 간선 10개 · 잎 6개');
});
