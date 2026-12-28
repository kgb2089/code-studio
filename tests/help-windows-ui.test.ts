// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { itemElements, measure } from '../src/help/measure';
import type { HelpItem } from '../src/help/topics';
import { helpWindow } from '../src/help/windows';
import * as db from '../src/storage/db';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement;
const guide = () => document.querySelector<HTMLElement>('dialog.help')!, box = (id: string) => host.querySelector<HTMLElement>(`[data-guide-zone="${id}"]`)!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + document.body.textContent!.slice(-400)); };
const title = () => guide().querySelector('h2')!.textContent, names = () => [...guide().querySelectorAll('.help-mark')].map(el => el.getAttribute('aria-label')!.replace(/^\d+번 /, ''));
const ask = async (id: string) => { await click(button('이 창의 사용법', box(id))); await until(() => guide()?.querySelector('h2 span')); };
const press = (key: string) => act(async () => { guide().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
const jump = async (value: string) => { const select = host.querySelector<HTMLSelectElement>('[data-help="learn-jump"]')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value); select.dispatchEvent(new Event('change', { bubbles: true })); }); };

// jsdom은 자리를 재지 않는다. 표시를 단 것을 창 안에 위에서부터 놓는다.
function layout(this: Element) {
  if (this.closest('[hidden]')) return new DOMRect();
  const area = this.closest('[data-guide-zone]');
  if (this === area) return new DOMRect(200, 20, 800, 760);
  if (area && this.hasAttribute('data-guide')) return new DOMRect(220, 30 + [...area.querySelectorAll('[data-guide]')].indexOf(this) % 18 * 38, 200, 30);
  return new DOMRect(0, 0, innerWidth, innerHeight);
}
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('innerHeight', 900); localStorage.clear();
  vi.stubGlobal('DOMRect', class { left; top; right; bottom; x; y; constructor(x = 0, y = 0, public width = 0, public height = 0) { this.left = this.x = x; this.top = this.y = y; this.right = x + width; this.bottom = y + height; } });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(layout as never);
  host = document.createElement('div'); document.body.appendChild(host); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host);
  await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; });
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('설정 창에서 누르면 그 창의 것만 설명하고, 마지막 다음에는 처음으로 돌아온다', async () => {
  await click(button('설정 및 엔진 관리')); await ask('settings'); expect(names()).toEqual(helpWindow('settings').items.map(item => item.name)); expect(title()).toBe('1실행 엔진'); expect(guide().querySelectorAll('nav button')).toHaveLength(1); expect(guide().querySelector('nav p')!.textContent).toContain('설정');
  await click(button('이전', guide())); expect(title()).toBe('12최신 버전'); await click(button('다음', guide())); expect(title()).toBe('1실행 엔진'); await press('ArrowRight'); expect(title()).toBe('2패키지 관리');
});

it('설명을 닫아도 창은 그대로 있고, 설명하는 동안 창의 단추는 눌리지 않는다', async () => {
  await click(button('설정 및 엔진 관리')); await ask('settings'); expect(box('settings').contains(guide())).toBe(false);
  const at = box('settings').querySelector('[data-guide="set-package"]')!.getBoundingClientRect(); await act(async () => { guide().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: at.left + 5, clientY: at.top + 5 })); }); expect(title()).toBe('2패키지 관리'); expect(box('package')).toBeNull();
  await press('Escape'); expect(guide()).toBeNull(); expect(box('settings')).toBeTruthy(); expect(document.activeElement).toBe(button('이 창의 사용법', box('settings')));
  await ask('settings'); await act(async () => { guide().dispatchEvent(new Event('cancel', { cancelable: true })); }); expect(guide()).toBeNull(); expect(box('settings')).toBeTruthy();
});

it('문제은행은 목록과 문제 화면을 따로 설명한다', async () => {
  await click(button('학습 모드')); await until(() => host.querySelector('[data-help="learn-jump"]')); await jump('bank'); await until(() => box('bank')); await ask('bank'); expect(names()).toEqual(['모의시험', '문제 묶음', '난이도', '개념과 검색', '조건 초기화', '문제 목록']);
  await click(button('사용법 닫기', guide())); await click(box('bank').querySelector<HTMLElement>('.bank-row')!); await ask('bank'); expect(names()).toEqual(['문제 설명', '입출력 예시', '풀이 언어', '입출력 규칙', '풀이 시작', '힌트', '이전과 다음']);
  await press('Escape'); expect(box('bank').querySelector('[data-guide="work-text"]')).toBeTruthy();
});

it('모의시험, 내 문제와 대시보드에서도 지금 화면에 있는 것만 설명한다', async () => {
  await click(button('학습 모드')); await until(() => host.querySelector('[data-help="learn-jump"]'));
  await jump('exam'); await until(() => box('exam')); await ask('exam'); expect(names()).toEqual(['시험 길이', '문제 수와 시간', '시험 범위', '시험 언어', '시험 규칙', '시험 시작']); await press('Escape'); await click(button('모의시험 닫기'));
  await jump('own'); await until(() => box('own')); await ask('own'); expect(names()).toEqual(['새 문제 만들기', '파일에서 받기']); await press('Escape'); await click(button('새 문제 만들기', box('own'))); await ask('own'); expect(names()).toEqual(['문제 내용', '예시', '숨겨진 테스트', '정답 코드의 언어', '풀이로 확인', '빈 출력 채우기', '문제 저장']); await press('Escape'); await click(button('내 문제 닫기'));
  await jump('dashboard'); await until(() => box('dashboard')); await ask('dashboard'); expect(names()).toContain('목표와 기록'); expect(names()).not.toContain('하루 목표'); await press('Escape'); await click(button('학습 목표와 일별 기록')); await ask('dashboard'); expect(names()).toEqual(['오늘의 학습', '하루 목표', '최근 7일', '날짜 고르기']);
});

it('같은 단추가 여럿이면 처음 보이는 하나만 가리키고, 접어 둔 안쪽은 뺀다', () => {
  vi.mocked(Element.prototype.getBoundingClientRect).mockRestore();
  const item: HelpItem = { id: 'a', name: '가', what: '', when: '' }, zone = { id: 'z', name: '창', items: [item], guide: true as const }, area = document.createElement('div'); area.innerHTML = '<div data-guide-zone="z"><b data-guide="a"></b><b data-guide="a"></b><i data-help="a"></i></div>';
  const put = (el: Element, y: number, seen = true) => { el.getBoundingClientRect = () => ({ left: 10, top: y, width: 50, height: 20 }) as DOMRect; (el as HTMLElement).checkVisibility = () => seen; }; const [one, two] = area.querySelectorAll('b'), win = area.firstElementChild!; win.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 200 }) as DOMRect;
  put(one, 10); put(two, 60); const view = { x: 0, y: 0, w: 300, h: 200 }; expect(measure(zone, view, area).spots[0].rect).toEqual({ x: 10, y: 10, w: 50, h: 20 }); put(one, 10, false); expect(measure(zone, view, area).spots[0].rect!.y).toBe(60); expect(itemElements(item, zone, win)).toEqual([two]);
  put(two, 60, false); expect(measure(zone, view, area).spots).toEqual([]); put(two, 400); expect(measure(zone, view, area).spots).toEqual([{ item }]);
});
