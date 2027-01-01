// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openField } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement, hidden: string[] = [];
const dialog = () => host.querySelector<HTMLElement>('dialog.help')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const title = () => dialog().querySelector('h2')!.textContent, where = () => dialog().querySelector('.help-move small')!.textContent;
const marks = () => [...dialog().querySelectorAll('.help-mark')].map(el => el.getAttribute('aria-label'));
const zone = async (name: string) => { await click(button(name, dialog().querySelector('nav')!)); await pause(); };

// jsdom은 자리를 재지 않는다. 표시를 단 것에만 겹치지 않는 자리를 준다.
const places: Record<string, [number, number, number, number]> = { top: [0, 0, 1200, 44], side: [0, 45, 245, 650], edit: [250, 45, 350, 480], result: [250, 530, 350, 170], right: [610, 45, 590, 650], state: [0, 760, 1200, 38] };
function layout(this: Element) {
  const id = this.getAttribute('data-help'), area = this.closest('[data-help-zone]'), box = places[area?.getAttribute('data-help-zone') ?? ''];
  if (id && hidden.includes(id)) return new DOMRect();
  if (this === area && box) return new DOMRect(...box);
  if (id && box) { const all = [...area!.querySelectorAll('[data-help]')], at = all.indexOf(this); return box[3] < 60 ? new DOMRect(box[0] + 20 + at * 60, box[1] + 8, 36, 26) : new DOMRect(box[0] + 8, box[1] + 10 + at * 36, box[2] - 16, 28); }
  return new DOMRect(0, 0, innerWidth, innerHeight);
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('innerHeight', 800); localStorage.clear(); hidden = [];
  vi.stubGlobal('DOMRect', class { left; top; right; bottom; x; y; constructor(x = 0, y = 0, public width = 0, public height = 0) { this.left = this.x = x; this.top = this.y = y; this.right = x + width; this.bottom = y + height; } });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(layout as never);
  host = document.createElement('div'); document.body.appendChild(host); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await click(button('사용법')); await until(() => dialog()?.querySelector('h2 span'));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('위쪽 막대부터 번호를 붙이고, 번호를 누르면 설명이 바뀐다', async () => {
  expect(where()).toMatch(/^위쪽 막대 1 \/ \d+$/); expect(title()).toBe('1코딩과 이론'); const names = marks(); expect(names).toEqual(expect.arrayContaining(['2번 왼쪽 목록 여닫기', '4번 실행', '5번 실행 추적', '6번 학습 모드'])); expect(names.at(-1)).toContain('설정');
  await click(button('4번 실행', dialog())); expect(title()).toBe('4실행'); expect(dialog().textContent).toContain('Cmd+Enter'); expect(button('4번 실행', dialog()).getAttribute('aria-pressed')).toBe('true'); expect(dialog().querySelector('.help-now')).toBeTruthy();
});

it('끝까지 넘기면 다음 구역으로 가고, 뒤로 가면 앞 구역의 마지막으로 간다', async () => {
  const count = marks().length; for (let i = 0; i < count; i++) await click(button('다음', dialog())); await until(() => where()!.startsWith('왼쪽 목록 1')); await click(button('이전', dialog())); await until(() => where() === `위쪽 막대 ${count} / ${count}`);
  const key = (name: string) => act(async () => { dialog().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); }); await key('ArrowLeft'); expect(where()).toBe(`위쪽 막대 ${count - 1} / ${count}`); await key('ArrowRight'); await key('Escape'); expect(dialog()).toBeNull();
});

it('접어 둔 목록과 패널은 설명하는 동안만 편다', async () => {
  await click(button('사용법 닫기')); await click(button('사이드바 열기/닫기')); await click(button('시각화 패널 열기/닫기')); const shown = () => ['side', 'right'].map(id => !!host.querySelector(`[data-help-zone="${id}"]`)); const before = shown();
  await click(button('사용법')); await until(() => dialog()?.querySelector('h2 span')); await zone('왼쪽 목록'); expect(shown()[0]).toBe(true); expect(marks()).toContain('1번 목록 바꾸기'); await zone('실행 추적'); expect(shown()).toEqual([before[0], true]); expect(marks()).toContain('1번 시뮬레이션 시작'); await click(button('사용법 닫기')); expect(shown()).toEqual(before);
});

it('학습 모드와 문법을 열어 두면 그 화면을 설명한다', async () => {
  await click(button('사용법 닫기')); await click(button('학습 모드')); await until(() => host.querySelector('[data-help="learn-topic"]')); await click(button('사용법')); await until(() => dialog()); await zone('학습 모드'); expect(marks()).toEqual(expect.arrayContaining(['1번 할 일 고르기', '2번 주제 고르기', '3번 주제 안에서 이동'])); await zone('왼쪽 목록'); expect(marks()).toEqual(expect.arrayContaining(['2번 주제 찾기', '3번 학습할 분야']));
  await click(button('사용법 닫기')); await openField(host, '문법'); await until(() => host.querySelector('[data-help="grammar-list"]')); await click(button('사용법')); await zone('문법'); expect(marks()).toEqual(['1번 할 일 고르기', '2번 문법 진도', '3번 문법 주제']);
});

it('화면에서 숨긴 단추는 빼고 번호를 매기고, 단추를 바로 눌러도 설명한다', async () => {
  const count = marks().length; await click(button('사용법 닫기')); hidden = ['engine']; await click(button('사용법')); await until(() => dialog()?.querySelector('h2 span')); expect(marks()).toHaveLength(count - 1); expect(marks().join()).not.toContain('실행 준비 상태');
  const target = host.querySelector('[data-help="trace"]')!.getBoundingClientRect(), touch = (x: number, y: number) => act(async () => { dialog().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y })); }); await touch(target.x + 5, target.y + 5); expect(title()).toContain('실행 추적');
  const tabs = host.querySelector('[data-help="side-tabs"]')!.getBoundingClientRect(); await touch(tabs.x + 5, tabs.y + 5); await until(() => title() === '1목록 바꾸기'); await touch(1195, 740); expect(title()).toBe('1목록 바꾸기');
});

it('앱의 단추를 대신 누르거나 파일을 바꾸지 않는다', async () => {
  const save = vi.spyOn(db, 'saveFileNode'); for (const name of ['왼쪽 목록', '코드 편집', '실행 결과', '실행 추적', '아래쪽 줄', '위쪽 막대']) await zone(name); await click(button('5번 실행 추적', dialog())); await pause(50); expect(save).not.toHaveBeenCalled(); expect(host.textContent).not.toContain('실행 추적 중'); expect(Object.keys(localStorage).filter(key => /help|guide/i.test(key))).toEqual([]);
});
