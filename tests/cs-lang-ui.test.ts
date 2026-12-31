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
beforeEach(async () => { await click(button('프로그래밍 언어론')); });
it.each(csSubjects.find(subject => subject.id === 'PL')!.topics.map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 4; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('좌측 유도를 하면 나무가 자란다', async () => {
  await lab('구문과 파스 트리'); expect(draw()!.querySelectorAll('.cs-parse g')).toHaveLength(1); await pick('E → T'); expect(text(host)).toContain('+가 괄호 밖에 남았는지 보세요.'); await pick('E → E + T'); expect(draw()!.querySelectorAll('.cs-parse g')).toHaveLength(4); expect(text(draw())).toContain('E ⇒ E + T'); await finish(); expect(text(draw())).toContain('a + b * c');
});
it('두 나무와 자료형 동치', async () => {
  await lab('구문과 파스 트리', '두 나무의 값'); await pick('21'); expect(text(draw())).toContain('나무 1 = 21'); await pick('3'); await pick('모호한 문법'); await pick('나무 2'); expect(text(host)).toContain('곱하기가 먼저이므로 3입니다.');
  await click(button('목록')); await lab('자료형과 형 변환'); await pick('다르다'); await pick('같다'); await pick('다르다'); await pick('같다'); expect(text(host)).toContain('별명을 거슬러 올라가면 처음 선언이 같습니다.'); await finish();
});
it('단락 평가에서 불리지 않은 함수', async () => {
  await lab('식과 제어문'); await pick('(f() && g()) || h()'); await pick('불린다'); expect(text(host)).toContain('왼쪽의 값부터 구하세요.'); await pick('불리지 않는다'); await pick('불린다'); await pick('f h'); await pick('참'); expect(text(draw())).toContain('g()참불리지 않는다');
});
it('포인터를 따라가면 자리의 모습이 바뀐다', async () => {
  await lab('바인딩과 기억 장소'); await pick('문제없다'); expect(draw()!.querySelectorAll('[data-state=live]')).toHaveLength(1); await pick('문제없다'); expect(text(host)).toContain('다른 포인터가 남았는지 그림에서 찾으세요.'); await pick('허상 포인터가 생긴다'); await pick('문제없다'); await pick('누수가 생긴다'); await pick('문제없다'); await pick('1개'); expect(draw()!.querySelectorAll('[data-state=lost]')).toHaveLength(1); expect(text(host)).toContain('여섯 줄을 따라갔습니다');
});
it('두 영역의 출력과 정적 링크', async () => {
  await lab('참조 영역과 활성 레코드'); await pick('R'); expect(text(host)).toContain('P를 감싼 것을 찾으세요.'); await pick('main'); await pick('1'); await pick('2'); expect(text(draw())).toContain('정적 영역의 출력 · 1, 2'); await pick('R'); await pick('30'); await pick('40'); expect(text(draw())).toContain('동적 영역의 출력 · 30, 40');
  await click(button('두 개의 링크')); await pick('C'); await pick('A'); await pick('B'); expect(draw()!.querySelectorAll('[data-static]')).toHaveLength(3); await pick('main'); await pick('3번'); expect(draw()!.querySelectorAll('[data-static]')).toHaveLength(4); expect(text(host)).toContain('두 링크를 모두 이었습니다');
});
it('같은 변수를 두 번 넘기면 방법마다 답이 다르다', async () => {
  await lab('매개변수 전달과 부프로그램'); await pick('4'); await pick('14'); await pick('8'); expect(text(draw())).toContain('값-결과 전달a = 8'); await pick('이명'); await click(button('배열의 칸 넘기기')); await pick('[5, 7, 9]'); await pick('v[0]'); await pick('[15, 7, 9]'); await pick('v[1]'); await pick('[5, 17, 9]'); expect(text(host)).toContain('묶이는 때가 달랐습니다');
});
