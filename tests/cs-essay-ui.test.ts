// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CsQuestionView, type CsDraft } from '../src/components/CsQuestion';
import { toReview, type GrammarBook } from '../src/learning/grammar/records';
import { loadCs } from '../src/learning/cs/subjects';

const question = (await loadCs('DB-03')).questions[9];
let root: Root, host: HTMLElement, book: GrammarBook | undefined, drafts: Map<string, CsDraft>, next: ReturnType<typeof vi.fn<() => void>>;
const text = () => host.textContent!.replace(/\s+/g, ' '), buttons = () => [...host.querySelectorAll('button')], button = (name: string) => buttons().find(el => el.textContent!.trim() === name)!, click = (el: HTMLElement) => act(async () => el.click());
const area = () => host.querySelector('textarea')!, marks = () => [...host.querySelectorAll<HTMLButtonElement>('[role=checkbox]')];
const write = (value: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(area(), value); area().dispatchEvent(new Event('input', { bubbles: true })); });
const render = () => act(async () => root.render(React.createElement(CsQuestionView, { question, book, drafts, next, setBook: change => { book = change(book); void render(); } })));
beforeEach(async () => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.createElement('div'); document.body.append(host); root = createRoot(host); book = undefined; drafts = new Map(); next = vi.fn<() => void>(); await render(); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('답을 쓰기 전에는 모범 답안을 열 수 없고, 힌트만 먼저 볼 수 있다', async () => {
  expect(button('모범 답안과 견주기').disabled).toBe(true); expect(text()).not.toContain('부분 함수 종속이 있어'); expect(marks()).toHaveLength(0);
  await click(button('힌트')); expect(text()).toContain('까닭에는 어느 열이'); expect(button('힌트')).toBeUndefined(); await write('상품명이 상품번호에만 종속된다.'); expect(button('모범 답안과 견주기').disabled).toBe(false); expect(book).toBeUndefined();
});
it('기준을 골라 채점하고, 모자라면 고쳐 쓴 글을 이어서 쓴다', async () => {
  await write('첫 답'); await click(button('모범 답안과 견주기')); expect(area().readOnly).toBe(true); expect(text()).toContain('부분 함수 종속이 있어 제2정규형이 아니다.'); expect(marks()).toHaveLength(3); expect(marks().map(el => el.textContent)).toEqual([expect.stringContaining('2점'), expect.stringContaining('1점'), expect.stringContaining('1점')]);
  await click(marks()[0]); await click(marks()[1]); await click(marks()[1]); expect(marks().map(el => el.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']); await click(button('채점 마치기'));
  expect(host.querySelector('[role=status]')!.textContent).toBe('4점 가운데 2점입니다.'); expect(text()).toContain('해설'); expect(book!.answers['DB-0310']).toMatchObject({ tries: 1, wrong: 1, last: 'wrong' }); expect(toReview(book)).toEqual(['DB-0310']); expect(marks().every(el => el.disabled)).toBe(true);
  await click(button('고쳐 쓰기')); expect(area().value).toBe('첫 답'); expect(area().readOnly).toBe(false); expect(text()).not.toContain('부분 함수 종속이 있어 제2정규형이 아니다.');
  await click(button('모범 답안과 견주기')); for (const mark of marks()) await click(mark); await click(button('채점 마치기')); expect(host.querySelector('[role=status]')!.textContent).toBe('4점 만점입니다.'); expect(book!.answers['DB-0310']).toMatchObject({ tries: 2, wrong: 1, last: 'right', solvedAt: expect.any(Number) }); expect(toReview(book)).toEqual([]);
  await click(button('다음 문제')); expect(next).toHaveBeenCalledTimes(1);
});
it('화면을 옮겼다 돌아와도 쓰던 글이 남고, 기록에는 글을 넣지 않는다', async () => { await write('쓰던 글'); await act(async () => root.unmount()); root = createRoot(host); await render(); expect(area().value).toBe('쓰던 글'); await click(button('모범 답안과 견주기')); await click(button('채점 마치기')); expect(JSON.stringify(book)).not.toContain('쓰던 글'); });
