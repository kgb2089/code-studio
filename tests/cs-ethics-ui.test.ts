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
beforeEach(async () => { await click(button('정보통신윤리')); });
it.each(csSubjects.find(subject => subject.id === 'IE')!.topics.map(topic => [topic.title] as const))('%s: 모든 방법을 끝까지 하고 새 값으로도 한다', async title => {
  await lab(title); for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); for (let i = 0; i < 4; i++) { await click(button('다른 값으로')); await finish(); } }
}, 30000);
it('허락이 필요한지 까닭과 결론을 채운다', async () => {
  await lab('저작권', '허락이 필요할까'); await pick('해당하는 것이 없다'); expect(text(host)).toContain('누구에게 얼마나 쓰는지 차례로 보세요.'); await pick('정당한 인용이다'); await pick('출처를 밝히고 허락 없이 쓸 수 있다'); expect(text(draw())).toContain('정당한 인용이다출처를 밝히고 허락 없이 쓸 수 있다'); await finish();
});
it('CCL의 기호를 읽고 계획을 살핀다', async () => {
  await lab('라이선스와 공유'); expect(host.querySelectorAll('.cs-marks [data-on]')).toHaveLength(3); await pick('비영리'); expect(text(host)).toContain('여기에 들어 있습니다.'); await pick('변경 금지'); await pick('안 된다'); await pick('된다'); await pick('같은 라이선스를 붙인다'); await pick('괜찮다'); expect(text(host)).toContain('CC BY-NC-SA의 조건을 읽었습니다');
});
it('동의서를 고치면 지운 항목과 따로 받을 것이 보인다', async () => {
  await lab('개인정보 보호', '동의서 고치기'); expect(text(draw())).toContain('적혀 있지 않음'); await pick('가지고 있는 기간'); expect(text(draw())).toContain('행사가 끝난 뒤 한 달까지'); await pick('부모의 직업'); expect(text(draw())).not.toContain('부모의 직업'); await pick('음식 알레르기'); expect(text(draw())).toContain('음식 알레르기(따로 동의)'); await pick('학생 본인'); expect(text(host)).toContain('14세는 미만에 들지 않습니다.'); await pick('법정대리인'); await finish();
});
it('삭제를 요청하는 차례와 집단마다의 비율', async () => {
  await lab('사이버 윤리와 과의존'); await pick('서비스 제공자'); await pick('바로 지운다'); expect(text(host)).toContain('표현의 자유를 해칩니다.'); await pick('접근을 잠시 막는다'); await pick('신청한 사람과 글쓴이'); await pick('18일'); await finish();
  await click(button('목록')); await lab('인공지능 윤리', '집단마다 재기'); await pick('90%'); await pick('50%'); await pick('70%'); expect(text(host)).toContain('그냥 평균 내면 안 됩니다.'); await pick('82%'); await pick('40%포인트'); await finish(); expect(text(host)).toContain('합치면 보이지 않던 차이를 찾았습니다');
});
