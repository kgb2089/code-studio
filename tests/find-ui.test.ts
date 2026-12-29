// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import * as db from '../src/storage/db';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement, wide = 1200;
const finder = () => host.querySelector<HTMLElement>('dialog.find')!, guide = () => document.querySelector<HTMLElement>('dialog.help')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + document.body.textContent!.slice(-400)); };
const type = async (text: string) => { await act(async () => { const el = finder().querySelector('input')!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text); el.dispatchEvent(new Event('input', { bubbles: true })); }); await pause(); };
const names = () => [...finder().querySelectorAll('.find-row b')].map(el => el.textContent), row = (name: string) => [...finder().querySelectorAll<HTMLElement>('.find-row')].find(el => el.querySelector('b')!.textContent === name)!;
const open = async (query: string) => { await click(button('사용법')); await until(guide); await click(button('사용법 찾기', guide())); await until(finder); await type(query); };
const title = () => guide().querySelector('h2')!.textContent;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); vi.stubGlobal('innerWidth', wide); vi.stubGlobal('innerHeight', 800); localStorage.clear();
  vi.stubGlobal('DOMRect', class { left; top; right; bottom; x; y; constructor(x = 0, y = 0, public width = 0, public height = 0) { this.left = this.x = x; this.top = this.y = y; this.right = x + width; this.bottom = y + height; } });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(20, 60, 300, 60));
  host = document.createElement('div'); document.body.appendChild(host); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; });
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('자주 찾는 일을 먼저 보여 주고, 번호로 보는 설명과 오간다', async () => {
  await open(''); expect(guide()).toBeNull(); expect(names()).toHaveLength(8); expect(names()[0]).toBe('새 코드를 써서 실행하기'); await click(row('새 코드를 써서 실행하기')); expect(finder().querySelectorAll('ol li')).toHaveLength(3); await click(row('새 코드를 써서 실행하기')); expect(finder().querySelector('ol')).toBeNull();
  await click(button('번호로 보는 설명으로', finder())); await until(guide); expect(finder()).toBeNull(); await click(button('사용법 찾기', guide())); await until(finder); await act(async () => { finder().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }); expect(finder()).toBeNull(); expect(guide()).toBeNull();
});
it('첫 결과의 순서를 펼쳐 보이고, 없는 말이면 다시 적게 한다', async () => {
  await open('글자 크게'); expect(names()[0]).toBe('글자를 크게 하기'); expect(finder().querySelector('ol')!.textContent).toContain('글꼴 크기의 막대'); await type('쿠키레시피'); expect(names()).toEqual([]); expect(finder().querySelector('[role=status]')!.textContent).toContain('짧은 낱말로 적어 보세요');
});
it('창 안의 단추는 창을 연 뒤에 가리키고, 설명을 닫아도 창은 남는다', async () => {
  await open('글자 크게'); await click(button('글꼴 크기 보여 주기', finder())); await until(guide); expect(finder()).toBeNull(); expect(title()).toMatch(/^\d+글꼴 크기$/); expect(guide().querySelector('.help-need')).toBeNull();
  await click(button('사용법 닫기', guide())); expect(guide()).toBeNull(); expect(host.querySelector('[data-guide-zone="settings"]')).toBeTruthy(); await pause(120); expect(document.activeElement!.getAttribute('aria-label')).toBe('이 창의 사용법');
});
it('접어 둔 목록과 숨은 탭을 열고, 닫아도 그대로 둔다', async () => {
  if (host.querySelector('[data-help-zone="side"]')) await click(button('사이드바 열기/닫기')); await open('프로젝트 만들기'); await click(row('프로젝트 만들기')); await until(guide); expect(title()).toMatch(/프로젝트 만들기$/); await click(button('사용법 닫기', guide())); expect(host.querySelector('[data-help-zone="side"] [data-help="project-new"]')).toBeTruthy();
  await open('케이스 추가'); await click(row('케이스 추가')); await until(guide); await click(button('사용법 닫기', guide())); expect(host.querySelector('[data-help="case-add"]')).toBeTruthy();
});
it('학습 모드의 문제은행, 오답 노트와 대시보드도 연다', async () => {
  for (const [query, name, zone] of [['난이도', '난이도', 'bank'], ['최근 학습', '분야 고르기', 'dashboard'], ['노트 보기', '노트 보기', 'notes']]) {
    await open(zone === 'dashboard' ? '분야만 보고' : query); const target = [...finder().querySelectorAll<HTMLElement>('.find-row')].find(el => el.querySelector('b')!.textContent === name && el.textContent!.includes({ bank: '문제은행', dashboard: '대시보드', notes: '오답 노트' }[zone]!))!; await click(target); await until(guide); expect(title()).toContain(name); await click(button('사용법 닫기', guide()));
    const board = host.querySelector<HTMLElement>(`[data-guide-zone="${zone}"]`)!; expect(board).toBeTruthy(); await act(async () => { board.dispatchEvent(new Event('cancel', { cancelable: true })); });
  }
});
it('지금 없는 단추는 어떻게 하면 나오는지 알려 준다', async () => {
  await open('재생 단추'); await click(row('재생 단추')); await until(() => guide()?.querySelector('.help-need')); expect(title()).toBe('재생 단추'); expect(guide().querySelector('.help-need')!.textContent).toContain('실행 추적을 한 번 누르면 나옵니다.'); await click(button('다음', guide())); expect(guide().querySelector('.help-need')).toBeNull();
});
it('학습 주제와 문법 주제를 바로 열고, 찾은 말은 저장하지 않는다', async () => {
  await open('포인터'); await click(row('포인터 배우기')); await until(() => host.querySelector('.learning-header h2')?.textContent === 'C17 · 포인터'); await open('힙 정렬'); await click(row('힙 정렬 배우기')); await until(() => host.querySelector<HTMLSelectElement>('[data-help="learn-topic"]')?.value === 'algo-heap-sort'); await open('쿠키레시피'); await pause(400); expect(JSON.stringify({ ...localStorage })).not.toContain('쿠키레시피');
});
