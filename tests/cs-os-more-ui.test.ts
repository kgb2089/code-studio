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
beforeEach(() => click(button('운영체제')));
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

const draw = () => host.querySelector('.cs-draw'), clean = () => expect(text(host)).not.toMatch(/undefined|NaN|null|\[object/);
const finish = async () => { for (let i = 0; i < 40 && button('답 보고 넘기기'); i++) { clean(); await click(button('답 보고 넘기기')); } clean(); expect(text(host)).toContain('모두 끝남'); };
const topics = csSubjects.find(subject => subject.id === 'OS')!.topics.filter(topic => ['OS-07', 'OS-08', 'OS-09', 'OS-10'].includes(topic.id));
it.each(topics.map(topic => [topic.title, topic] as const))('%s: 설명, 실습의 모든 방법과 모든 문제를 연다', async (title, topic) => {
  await click(has(title)); await until(() => button('쉬운 설명') && host.querySelector('.cs-terms')); expect(host.querySelector('.scope-note')!.textContent).toContain('임용 기출'); clean(); await click(button('직접 해 보기')); await until(draw);
  if (topic.id !== 'OS-08') for (const name of [...host.querySelectorAll('.cs-pick button')].map(text)) { await click(button(name)); await until(() => button('답 보고 넘기기')); await finish(); await click(button('다른 값으로')); await finish(); }
  await click(has(`문제 0/${topic.count}`)); await click(host.querySelector<HTMLElement>('.sql-line')!); for (let i = 1; i <= topic.count; i++) { expect(text(host.querySelector('header'))).toContain(`${i} / ${topic.count}`); clean(); expect(host.querySelector('.cs-question')).toBeTruthy(); await click(button('문제')); if (i < topic.count) await click(host.querySelectorAll<HTMLElement>('.sql-line')[i]); }
}, 30000);
const lab = async (title: string, mode?: string) => { await click(has(title)); await until(() => host.querySelector('.cs-terms')); await click(button('직접 해 보기')); await until(draw); if (mode) await click(button(mode)); };
const pick = (label: string) => click([...host.querySelectorAll<HTMLButtonElement>('.cs-picks button')].find(el => text(el.querySelector('b')) === label)!);
it('자식이 먼저 끝나면 좀비, 부모가 먼저 끝나면 고아가 된다', async () => {
  await lab('운영체제 개요와 프로세스 제어'); await pick('사라짐'); expect(text(host)).toContain('아직 이 자식의 종료를 확인하지 않았습니다.'); await pick('좀비'); expect(text(draw())).toContain('자식 A좀비'); await pick('바로 이어서 실행'); expect(text(draw())).toContain('자식 A표에서 지워짐'); await pick('대기'); expect(text(draw())).toContain('wait에서 대기'); await pick('사라짐'); await pick('고아'); expect(text(draw())).toContain('고아 (실행 중)init'); await pick('사라짐'); expect(text(host)).toContain('6번 가운데 5번을 한 번에 맞혔습니다.');
});
it('세마포어를 한 줄씩 실행해 멈추게 하고, 되돌린다', async () => {
  const step = async (name: string, times = 1) => { for (let i = 0; i < times; i++) await click([...host.querySelectorAll<HTMLButtonElement>('.cs-picks button')].find(el => text(el).startsWith(name))!); }, locked = (name: string) => [...host.querySelectorAll<HTMLButtonElement>('.cs-picks button')].find(el => text(el).startsWith(name))!.disabled;
  await lab('동기화 문제'); expect(locked('T2')).toBe(true); expect(text(host)).toContain('T2 (s)'); await step('T1', 2); await step('T2', 2); expect(text(host)).toContain('A가 먼저였습니다.');
  await click(button('생산자와 소비자')); await step('생산자', 10); expect(locked('생산자')).toBe(true); expect(host.querySelector('.cs-room')!.getAttribute('aria-label')).toBe('상자에 2개'); expect(locked('소비자')).toBe(false);
  await click(button('차례를 바꾼 wait')); await step('생산자', 11); await step('소비자', 1); expect(text(host)).toContain('교착 상태입니다.'); await click(button('이전')); expect(text(host)).not.toContain('교착 상태입니다.'); await click(button('처음부터')); expect(text(host)).toContain('0줄 실행함');
  await click(button('읽기와 쓰기')); await step('읽기 1', 4); await step('읽기 2', 4); expect(text(draw())).toContain('수 = 2'); expect(locked('쓰기')).toBe(true); await step('읽기 1', 5); expect(locked('쓰기')).toBe(true); await step('읽기 2', 5); expect(locked('쓰기')).toBe(false); await step('쓰기', 3); expect(text(host)).toContain('모두 끝났습니다.'); clean();
});
it('틀리면 무엇을 보아야 하는지 알려 준다', async () => {
  await lab('메모리 관리 심화'); await pick('안쪽'); await pick('2120'); await pick('안쪽'); expect(text(host)).toContain('같으면 벗어납니다.'); await pick('벗어남'); expect(text(draw())).toContain('(1, 300) → 한계를 벗어남'); await click(button('적재 집합')); await pick('적중'); expect(text(host)).toContain('1번이 없습니다.');
  await click(button('목록')); await lab('파일과 입출력', 'RAID 5'); await pick('1100'); expect(text(host)).toContain('세로로 보세요.'); await pick('1101'); expect(text(host)).toContain('1010 ⊕ 0110 ⊕ 0001 = 1101입니다.');
});
