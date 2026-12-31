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
it.each(csSubjects.find(subject => subject.id === 'CA')!.topics.filter(topic => ['CA-10', 'CA-11', 'CA-12'].includes(topic.id)).map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 3; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('스택으로 계산한다', async () => {
  await lab('명령어 형식과 주소 지정'); for (const label of ['4', '3', '7', '6', '2']) await pick(label); expect(host.querySelector('.cs-stackbox [role=img], .cs-stackbox')!.getAttribute('aria-label')).toBe('스택. 위에서부터 2, 6, 7'); await pick('8'); expect(text(host)).toContain('아래 있던 것에서 맨 위의 것을 뺍니다.'); await pick('4'); await pick('28'); expect(text(host)).toContain('(4 + 3) × (6 − 2) = 28');
});
it('서브루틴을 부르고 돌아오는 동안 스택이 쌓였다 줄어든다', async () => {
  await lab('명령어 형식과 주소 지정', '서브루틴 호출'); const stack = () => host.querySelector('.cs-stackbox')!.getAttribute('aria-label'); await pick('104'); expect(text(host)).toContain('그다음 명령어의 주소여야 합니다.'); await pick('105'); expect(stack()).toContain('위에서부터 105'); await pick('300'); await pick('303'); await pick('400'); expect(stack()).toContain('위에서부터 303, 105'); await pick('303'); expect(stack()).toContain('위에서부터 105'); await pick('105'); expect(stack()).toContain('비었음'); expect(text(host)).toContain('105번지로 돌아왔습니다');
});
it('마이크로 연산마다 레지스터가 바뀐다', async () => {
  await lab('마이크로 연산과 제어 장치'); await pick('IR ← M[AR], PC ← PC + 1'); expect(text(host)).toContain('먼저 주소를 AR에 넣어야 합니다.'); await pick('AR ← PC'); await pick('IR ← M[AR], PC ← PC + 1'); expect(text(draw())).toContain('PC101'); expect(text(draw())).toContain('IRLOAD 20'); await pick('AR ← IR(주소)'); await pick('DR ← M[AR]'); await pick('AC ← DR'); expect(text(draw())).toContain('AC15');
});
it('겹친 인터럽트를 급한 것부터 처리한다', async () => {
  await lab('입출력과 기억장치 연결', '겹친 인터럽트'); for (const label of ['주 프로그램', '프린터', '디스크', '타이머', '디스크', '프린터', '주 프로그램']) await pick(label); expect(text(host)).toContain('7번 가운데 7번을 한 번에 맞혔습니다.'); expect(text(draw())).toContain('시간(ms)');
});
