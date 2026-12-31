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
beforeEach(async () => { await click(button('시스템 프로그래밍')); });
it.each(csSubjects.find(subject => subject.id === 'SP')!.topics.map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 4; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('구조체의 주소를 셈한다', async () => {
  await lab('변수와 상수의 기계어'); await pick('16'); await pick('2032'); await pick('4'); expect(text(draw())).toContain('score84'); await pick('2032'); expect(text(host)).toContain('멤버까지의 거리를 더하세요.'); await pick('2036'); expect(text(host)).toContain('2032 + 4 = 2036입니다.');
});
it('분기를 만나면 레지스터를 보고 정한다', async () => {
  await lab('제어구조의 기계어'); expect(text(host.querySelector('.cs-draw [aria-current]'))).toContain('JLE'); await pick('다음 줄로 간다'); expect(text(host)).toContain('작거나 같을 때 갑니다.'); await pick('건너뛴다'); expect(text(draw())).toContain('R3m?'); await pick('9'); await pick('조건이 거짓일 때'); expect(text(draw())).toContain('R3m9'); await click(button('분기 거리')); await pick('308'); await pick('+16'); await pick('−24'); await pick('그대로이다'); expect(text(draw())).toContain('JGE END의 거리 +16 · JMP TOP의 거리 −24');
});
it('스택이 쌓였다가 사라진다', async () => {
  const kinds = () => [...host.querySelectorAll('.cs-memory [data-kind]')].map(el => el.getAttribute('data-kind')).join(); await lab('함수 호출과 스택 프레임'); expect(kinds()).toBe(''); await pick('5'); expect(kinds()).toBe('arg,arg'); await pick('204'); await pick('1040'); await pick('984'); expect(text(draw())).toContain('FP = 984'); await pick('980'); expect(kinds()).toBe('arg,arg,back,frame,local'); await pick('[FP+12]'); await pick('8'); expect(kinds()).toBe(''); expect(text(draw())).toContain('SP = 1000, FP = 1040');
});
it('기호표와 링커', async () => {
  await lab('어셈블러와 링커, 로더'); await pick('아직 모른다'); await pick('108'); await pick('112'); await pick('128'); await pick('128'); expect(text(draw())).toContain('X108T112LAST128'); await click(button('주소 채우기')); await pick('240'); await pick('400'); await pick('280'); await pick('412'); await pick('200'); expect(text(draw())).toContain('main.o CALL 280'); await finish();
});
it('두 프로세스의 변수와 파일의 위치', async () => {
  await lab('프로세스를 다루는'); await pick('자식만'); await pick('15'); await pick('10'); await pick('3'); expect(text(draw())).toContain('종료 상태3exit(3)'); await pick('13'); expect(text(draw())).toContain('n1315');
  await click(button('목록')); await lab('파일을 다루는'); await pick('3'); await pick('4'); await pick('3'); await pick('5'); await pick('있다'); await click(button('위치 따라가기')); await pick('ABC'); await pick('5'); await pick('ABCDExyH'); await pick('3'); await pick('5'); expect(text(draw())).toContain('DExyH');
});
