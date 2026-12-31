// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openField, openFromHub } from './hub-tools';
import App from '../src/App';
import { emptyGrammar, readGrammar, recordAnswer } from '../src/learning/grammar/records';
import { collectMisses, kinds, listItems, readToday } from '../src/learning/today';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { mergeWorkspace } from '../src/storage/merge/plan';
import type { AppSettings, WorkspaceSession } from '../src/types/ide';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
let root: Root, host: HTMLElement;
const text = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();
const button = (name: string, scope: ParentNode | null = host) => [...scope?.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)') ?? []].find(el => text(el) === name || el.getAttribute('aria-label') === name)!;
const has = (part: string, scope: ParentNode | null = host) => [...scope?.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)') ?? []].find(el => text(el).includes(part))!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const put = (el: HTMLInputElement, value: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const box = () => host.querySelector<HTMLDialogElement>('[data-guide-zone="cs"]')!, saved = () => db.loadWorkspaceSnapshotSync()!, inputs = () => [...box().querySelectorAll<HTMLInputElement>('.cs-question input')];

async function mount(session: Partial<WorkspaceSession> = {}, settings: Partial<AppSettings> = {}) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, { ...DEFAULT_SETTINGS, ...settings }, { ...data.session, ...session }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => button('학습 모드')); await click(button('학습 모드'));
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host); });
afterEach(async () => { if (root) await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const theoryBox = () => [...host.querySelectorAll('label')].find(el => text(el).startsWith('CS 이론 보이기'))!.querySelector('input')!;
const heading = () => text(box().querySelector('h2')!), home = async () => { if (button('모든 과목', box())) await click(button('모든 과목', box())); };
const open = async (topic?: string) => { await openField(host, 'CS 이론'); await until(box); await home(); await click(button('운영체제', box())); await until(() => button('쉬운 설명', box())); if (topic) { await click(has(topic, box().querySelector('nav'))); await until(() => heading() === topic && button('쉬운 설명', box())); } };
const question = async (topic: string, name: string) => { await open(topic); await click(has('문제 0/11', box())); await click(has(name, box())); await until(() => box().querySelector('.cs-question')); };

describe('CS 이론', () => {
  it('왼쪽 목록에서 고른 주제를 바로 연다', async () => {
    await mount(); const list = () => [...host.querySelectorAll<HTMLElement>('[data-help=topic-list] button')]; if (!list().length) await click([...host.querySelectorAll<HTMLElement>('aside button')].find(el => text(el) === '배우기')!);
    expect(box()).toBeNull(); await put(host.querySelector<HTMLInputElement>('[data-help=topic-search]')!, 'TCP'); await click(list().find(el => text(el).startsWith('TCP'))!); await until(() => box() && button('쉬운 설명', box()));
    expect(text(box())).toContain('TCP'); expect(button('쉬운 설명', box()).getAttribute('aria-pressed') ?? button('쉬운 설명', box()).getAttribute('aria-selected')).toBe('true');
  });
  it('설명을 읽고, 직접 해 보고, 문제를 풀면 기록이 남는다', async () => {
    await mount(); await openField(host, 'CS 이론'); await until(box); expect(saved().session!.theory).toBeUndefined(); await open('CPU 스케줄링'); expect(text(box())).toContain('맞힌 문제 0 / 109'); await until(() => text(box()).includes('창구는 하나인데 손님은 넷')); expect(text(box())).toContain('시험에 나오는 말'); expect(saved().session!.theory?.read ?? {}).toEqual({});
    await click(button('다 읽었습니다. 직접 해 보기', box())); await until(() => box().querySelector('.cs-gantt')); await until(() => saved().session!.theory?.read['OS-02']);
    await click(has('P3', box().querySelector('.cs-picks'))); expect(text(box())).toContain('P3은 아직 도착하지 않았습니다.'); for (const name of ['P1', 'P2', 'P3', 'P4']) await click(has(name, box().querySelector('.cs-picks'))); expect(text(box())).toContain('평균 4초를 기다렸습니다'); expect(text(box())).toContain('4번 가운데 3번을 한 번에 맞혔습니다.');
    await click(button('SJF', box())); expect(text(box())).toContain('이제 CPU를 쓸 프로세스는?'); for (let i = 0; i < 4; i++) await click(button('답 보고 넘기기', box())); expect(text(box())).toContain('평균 3.25초를 기다렸습니다'); expect(text(box())).toContain('0번을 한 번에'); await click(button('이전', box())); expect(button('답 보고 넘기기', box())).toBeTruthy(); await click(button('다른 값으로', box())); expect(text(box())).toContain('0초');
    await click(has('문제 0/11', box())); await click(has('짧은 것부터', box())); await put(inputs()[0], '5'); await click(button('확인하기', box())); expect(text(box())).toContain('아직 아닙니다.'); expect(text(box())).toContain('힌트'); await put(inputs()[0], '4.75초'); await click(button('확인하기', box())); expect(text(box())).toContain('맞았습니다.'); expect(text(box())).toContain('C → A → D → B');
    await until(() => saved().session!.theory?.answers['OS-0204']?.solvedAt); expect(saved().session!.theory!.answers['OS-0204']).toMatchObject({ tries: 2, wrong: 1, last: 'right' }); expect(saved().session!.review!.cards['cs:OS-0204']).toBeTruthy();
    // 코딩에 다녀와도 보던 자리에서 이어진다.
    await click(button('코딩')); expect(box()).toBeNull(); await openField(host, 'CS 이론'); await until(box); expect(text(box())).toContain('짧은 것부터'); await click(button('다음 문제', box())); expect(text(box())).toContain('도착한 때가 다르면'); await click(button('문제', box())); expect(text(box())).toContain('맞힌 문제 1 / 109');
  });
  it('고르기, 용어, 차례와 표 채우기를 푼다', async () => {
    await mount(); await question('프로세스와 스레드', '스레드가 함께 쓰는 것'); expect(button('확인하기', box()).disabled).toBe(true); for (const name of ['코드', '힙']) await click(has(name, box().querySelector('.cs-choices'))); await click(button('확인하기', box())); expect(text(box())).toContain('더 고를 것이 있습니다.'); await click(has('전역 변수', box().querySelector('.cs-choices'))); await click(button('확인하기', box())); expect(text(box())).toContain('맞았습니다.');
    await click(button('다음 문제', box())); await put(inputs()[0], ' pcb '); await click(button('확인하기', box())); expect(text(box())).toContain('프로세스 제어 블록 · PCB');
    await click(button('문제', box())); await click(has('문맥 교환의 차례', box())); await click(button('확인하기', box())); expect(text(box())).toMatch(/\d번째부터 다릅니다\./);
    const right = ['타이머 인터럽트로 P1이 멈춘다', 'P1의 레지스터 값을 P1의 PCB에 적는다', '스케줄러가 다음에 실행할 P2를 고른다', 'P2의 PCB에 적힌 레지스터 값을 되살린다', 'P2가 전에 멈춘 자리부터 이어서 실행한다'], now = () => [...box().querySelectorAll('.cs-order span')].map(text);
    for (let i = 0; i < right.length; i++) while (now()[i] !== right[i]) await click(button(right[i] + ' 위로', box())); await click(button('확인하기', box())); expect(text(box())).toContain('맞았습니다.');
    await click(button('문제', box())); await click(has('상태를 따라가기', box())); for (const [i, value] of ['P2', 'P1', 'P1', 'P2'].entries()) await put(inputs()[i], value); await click(button('확인하기', box())); expect(text(box())).toContain('빈칸 4개 가운데 1개가 다릅니다.'); expect(inputs().map(input => input.getAttribute('aria-invalid'))).toEqual(['false', 'true', 'false', 'false']);
    await click(button('정답과 해설 보기', box())); expect(text(box())).toContain('2번 빈칸: P3'); await until(() => saved().session!.theory?.answers['OS-0108']); expect(saved().session!.theory!.answers['OS-0108'].solvedAt).toBeUndefined(); await click(button('문제', box())); await home(); await click(has('다시 풀 문제 1개', box())); await click(button('프로세스와 스레드 8번', box())); await until(() => text(box()).includes('상태를 따라가기'));
  });
  it.each([['프로세스와 스레드', '.cs-states'], ['동기화와 교착 상태', '.cs-threads'], ['페이징', '.cs-maps'], ['페이지 교체', '.cs-pages'], ['디스크 스케줄링', '.cs-disk']])('%s의 실습을 끝까지 넘긴다', async (topic, picture) => {
    await mount(); await open(topic); await click(button('직접 해 보기', box())); await until(() => box().querySelector(picture)); const next = () => button('답 보고 넘기기', box());
    if (topic.startsWith('동기화')) { const step = (who: number) => click(has(`T${who} 한 줄`, box())); for (const who of [1, 2, 1, 1, 2, 2]) await step(who); expect(text(box())).toContain('갱신이 하나 사라졌습니다'); await click(button('엇갈린 잠금', box())); await step(1); await step(2); expect(text(box())).toContain('교착 상태입니다'); return; }
    for (let i = 0; i < 30 && next(); i++) await click(next()); expect(text(box())).toContain('모두 끝남'); expect(text(box())).not.toMatch(/undefined|NaN/); for (const mode of [...box().querySelectorAll<HTMLElement>('.cs-pick button')].slice(1)) { await click(mode); for (let i = 0; i < 30 && next(); i++) await click(next()); expect(text(box())).toContain('모두 끝남'); }
  });
  it('설정에서 숨기면 단추와 복습에서 사라지고, 다시 켜면 기록이 그대로다', async () => {
    const theory = recordAnswer(undefined, 'OS-0101', false, 5), review = { version: 1 as const, size: 5, cards: { 'cs:OS-0101': { step: 0, due: '2026-01-01', wrong: 1, at: 5 } } };
    await mount({ theory, review }); const tabs = () => text(host.querySelector('[data-help="learn-hub"]')!), fields = () => [...host.querySelectorAll('[data-help="space"] button')].map(text); expect(tabs()).toBe('배우기문제 풀기기록1'); expect(fields()).toContain('이론');
    const toggle = async () => { await click(host.querySelector<HTMLElement>('[aria-label="설정 및 엔진 관리"]')!); await click(theoryBox()); };
    await toggle(); expect(fields()).toEqual([]); expect(tabs()).toBe('배우기문제 풀기기록'); await until(() => saved().settings!.showTheory === false); expect(saved().session!.theory).toEqual(theory);
    await click(theoryBox()); expect(fields()).toContain('이론');
  });
  it('틀린 문제를 오늘의 복습에서 다시 푼다', async () => {
    await mount({ theory: recordAnswer(undefined, 'OS-0107', false, 5), review: { version: 1, size: 5, cards: { 'cs:OS-0107': { step: 0, due: '2026-01-01', wrong: 1, at: 5 } } } }); await openFromHub(host, 'today'); const today = () => host.querySelector<HTMLElement>('[data-guide-zone="today"]')!; await until(today); expect(text(today())).toContain('운영체제 · OS-0107'); await click(button('복습 시작', today())); await until(() => today().querySelector('.cs-question')); await put(today().querySelector('input')!, '8개'); await click(button('확인하기', today())); await until(() => text(today()).includes('맞혔습니다.')); await until(() => saved().session!.review!.cards['cs:OS-0107'].step === 1);
  });
});

describe('기록', () => {
  const data = createInitialData(), theory = recordAnswer({ ...emptyGrammar, read: { 'OS-01': 3 }, last: 'OS-01' }, 'OS-0101', true, 9), layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
  it('백업에 들어가고, 나중에 더할 과목의 기록도 버리지 않는다', () => {
    const pack = (more: object, settings = DEFAULT_SETTINGS) => parseWorkspace(serializeBackup(data.projects, data.files, { settings, session: { ...data.session, ...more }, layout })).extras!; expect(pack({ theory }).session.theory).toEqual(theory); expect('theory' in pack({}).session).toBe(false); expect(pack({}, { ...DEFAULT_SETTINGS, showTheory: false }).settings.showTheory).toBe(false);
    const later = recordAnswer(theory, 'NET-0301', false, 20); expect(readGrammar(JSON.parse(JSON.stringify(later)), true, 'cs')).toEqual(later); for (const id of ['OS-101', 'os-0101', 'OS-0001', 'OS-0100', 'TOOLONG-0101']) expect(() => readGrammar({ version: 1, read: {}, answers: { [id]: theory.answers['OS-0101'] } }, true, 'cs'), id).toThrow('CS 이론 기록'); expect(() => pack({}, { ...DEFAULT_SETTINGS, showTheory: 'no' as never })).toThrow('설정');
  });
  it('두 기기의 기록을 모으고 무엇이 늘었는지 알려 준다', () => {
    const side = { projects: data.projects, files: data.files, textbooks: [], databases: [] }, merged = mergeWorkspace({ ...side, session: { ...data.session, theory } }, { ...side, session: { theory: recordAnswer(undefined, 'OS-0201', true, 5) } }); expect(Object.keys(merged.session.theory!.answers).sort()).toEqual(['OS-0101', 'OS-0201']); expect(merged.records).toContainEqual({ name: 'CS 이론', text: '맞힌 문제가 1에서 2개로 늘어납니다.' });
  });
  it('틀린 문제가 복습에 모이고, 숨겼거나 없는 문제는 빠진다', () => {
    const wrong = recordAnswer(recordAnswer(theory, 'OS-0202', false, 5), 'NET-0301', false, 5); expect(kinds).toContain('cs'); expect([...collectMisses({ theory: wrong }).keys()]).toEqual(['cs:OS-0202', 'cs:NET-0301']); expect(listItems(undefined, { theory: wrong }).map(item => item.key)).toEqual(['cs:OS-0202']); expect(listItems({ version: 1, size: 5, cards: { 'cs:OS-0202': { step: 0, due: '2026-01-01', wrong: 1, at: 1 } } }, {})).toEqual([]);
    const cards = { 'cs:OS-0202': { step: 0, due: '2026-01-01', wrong: 1, at: 1 } }; expect(readToday({ version: 1, size: 5, cards }, true)!.cards).toEqual(cards);
  });
});
