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
beforeEach(() => click(button('데이터베이스')));
it.each(csSubjects.find(subject => subject.id === 'DB')!.topics.filter(topic => ['DB-07', 'DB-08'].includes(topic.id)).map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 3; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('ER 그림을 표로 바꾸면 밑줄과 별표가 붙는다', async () => {
  await lab('ER 모델과 설계', '표로 바꾸기'); await pick('부서'); expect(text(host)).toContain('한 칸에 다 적을 수 없습니다.'); await pick('직원'); const tables = () => [...host.querySelectorAll('.cs-relation')].map(text); expect(tables()).toEqual(['부서(부서번호, 부서이름, 위치)', '직원(사번, 이름, 입사일, 부서번호*)', '프로젝트(과제번호, 과제이름)']); for (const label of ['(사번, 과제번호)', '참여', '(사번, 가족이름)', '새 표로 뗀다', '6개', '4']) await pick(label); expect(tables().slice(3)).toEqual(['참여(사번*, 과제번호*, 참여시간)', '부양가족(사번*, 가족이름, 생일)', '직원_자격증(사번*, 자격증)']); expect(text(host)).toContain('7번 가운데 6번을 한 번에 맞혔습니다.');
});
it('절을 하나씩 실행해 결과까지 간다', async () => {
  await lab('SQL 언어와 뷰'); await pick('SELECT'); expect(text(host)).toContain('아직 표를 가져오지 않았습니다.'); for (const label of ['FROM', '6줄', '4묶음', '14', '2묶음', '강남']) await pick(label); expect([...host.querySelectorAll('.cs-maps table')].at(-1)!.textContent).toBe('결과지점합강남14종로12');
});
it('권한을 거두면 거쳐 받은 사람도 잃는다', async () => {
  await lab('SQL 언어와 뷰', '권한 주기'); for (const label of ['된다', '된다', '안 된다', '된다', '볼 수 없다', '볼 수 없다', '볼 수 있다']) await pick(label); expect(text(host)).toContain('7번 가운데 7번을 한 번에 맞혔습니다.'); expect(host.querySelectorAll('.cs-rights [data-gone]')).toHaveLength(2);
});
