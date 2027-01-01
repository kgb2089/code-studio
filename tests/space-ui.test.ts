// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openField, openTopic } from './hub-tools';
import App from '../src/App';
import { ALGORITHM_TOPICS, DATA_STRUCTURE_TOPICS } from '../src/learning';
import { csStages, csSubjects, csTopics, nextCs } from '../src/learning/cs/subjects';
import { grammarTopics } from '../src/learning/grammar/topics';
import { recordAnswer } from '../src/learning/grammar/records';
import { nextLesson } from '../src/learning/next';
import { serializeBackup, parseWorkspace } from '../src/storage/backup';
import { portableSession } from '../src/storage/backupState';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { AppSettings, WorkspaceSession } from '../src/types/ide';

let editor: any;
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: any) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim(), get = (selector: string) => host.querySelector<HTMLElement>(selector)!, all = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)];
const button = (name: string, scope: ParentNode | null = host) => [...scope?.querySelectorAll('button') ?? []].find(el => text(el) === name || el.getAttribute('aria-label') === name)!;
const click = (el: HTMLElement) => act(async () => el.click()), box = () => get('[data-guide-zone="cs"]'), saved = () => db.loadWorkspaceSnapshotSync()!;
const until = async (check: () => unknown, times = 300) => { for (let i = 0; i < times; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-300)); };
const put = (el: HTMLInputElement, value: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
const press = async (init: KeyboardEventInit) => { const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }); await act(async () => { window.dispatchEvent(event); }); return event; };
const theory = async () => { await openField(host, 'CS 이론'); await until(box); }, resume = () => text(box().querySelector('[data-guide="cs-resume"]'));
async function mount(session: Partial<WorkspaceSession> = {}, settings: Partial<AppSettings> = {}) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, { ...DEFAULT_SETTINGS, ...settings }, { ...data.session, ...session }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => button('학습 모드')); return data;
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); host = document.createElement('div'); document.body.append(host); });
afterEach(async () => { if (root) await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('배우는 차례', () => {
  it('네 단계에 열한 과목이 한 번씩 있고 주제가 끝까지 이어진다', () => {
    expect(csStages.flatMap(stage => stage.subjects)).toEqual(csSubjects); expect(csStages.map(stage => stage.subjects.length)).toEqual([4, 3, 3, 1]);
    const seen = [csTopics[0]]; for (let next = nextCs(seen[0].id); next; next = nextCs(next.id)) seen.push(next); expect(seen).toEqual(csTopics); expect(nextCs('없음')).toBeUndefined();
  });
  it.each([['PY-01', 'python'], ['C-01', 'c']] as const)('%s부터 문법, 자료구조, 알고리즘이 차례로 이어진다', (first, language) => {
    const start = grammarTopics.filter(topic => topic.language === language), seen = [start[0].id], groups: string[] = []; expect(start[0].id).toBe(first);
    for (let next = nextLesson(first); next; next = nextLesson(next.id)) { seen.push(next.id); if (next.group) groups.push(`${next.group} ${next.no}`); expect(seen.length).toBeLessThan(100); }
    expect(seen).toEqual([...start, ...DATA_STRUCTURE_TOPICS, ...ALGORITHM_TOPICS].map(topic => topic.id)); expect(groups).toEqual(['자료구조 1', '알고리즘 1']);
  });
});

describe('코딩과 이론', () => {
  it('코딩에서 시작하고, 이론에 다녀와도 쓰던 코드가 그대로다', async () => {
    await mount(); expect(all('[data-help="space"] button').map(el => [text(el), el.getAttribute('aria-pressed')])).toEqual([['코딩', 'true'], ['이론', 'false']]); expect(box()).toBeNull();
    await act(async () => editor.onChangeContent(editor.activeFile.id, 'print(7)')); const file = editor.activeFile.id; await theory();
    // 편집기를 떼어 내지 않고 숨기기만 하며, 이론에서 쓸 일이 없는 단추는 뺀다.
    expect(editor.activeFile.id).toBe(file); for (const gone of ['실행', '실행 추적', '학습 모드', '사이드바 열기/닫기', 'C17']) expect(button(gone, get('.app-toolbar')), gone).toBeUndefined(); expect(button('설정 및 엔진 관리')).toBeTruthy();
    await click(button('코딩')); expect(box()).toBeNull(); expect(editor.activeFile.content).toBe('print(7)'); expect(button('실행')).toBeTruthy();
  });
  it('공간 단추의 앞에는 두 공간에서 늘 같은 것만 있어 자리가 움직이지 않는다', async () => {
    const before = () => { const bar = get('header.app-toolbar'), at = [...bar.children].indexOf(get('[data-help="space"]')); return [...bar.children].slice(0, at).map(el => el.outerHTML); };
    await mount(); const coding = before(); expect(coding).toHaveLength(1); expect(coding[0]).toContain('TraceLab'); expect(coding[0]).not.toContain('<button'); await theory(); expect(before()).toEqual(coding);
  });
  it('이론에도 사용법이 있고 이론 화면과 위쪽 막대를 설명한다', async () => {
    await mount(); await theory(); await click(button('사용법')); const guide = () => get('dialog.help'); await until(() => guide()?.querySelector('.help-zones')); expect([...guide().querySelectorAll('.help-zones > div button')].map(text)).toEqual(['이론 화면', '위쪽 막대']);
    await click(button('위쪽 막대', guide())); expect(button('위쪽 막대', guide()).getAttribute('aria-pressed')).toBe('true'); await click(button('사용법 찾기', guide())); await until(() => get('dialog.find')); await click(button('번호로 보는 설명으로')); await until(() => button('이론 화면', guide()));
    await click(button('사용법 닫기')); expect(guide()).toBeNull(); expect(box()).toBeTruthy(); await click(all('[data-help="space"] button')[0]); await click(button('사용법')); await until(() => guide()?.querySelector('.help-zones')); expect(button('코드 편집', guide())).toBeTruthy();
  });
  it('이론에서는 단축키로 보이지 않는 코드를 실행하지 않는다', async () => {
    await mount(); await theory(); const side = !!get('aside'); for (const init of [{ key: 'Enter', metaKey: true }, { key: 'b', metaKey: true }, { key: 'j', metaKey: true }]) expect((await press(init)).defaultPrevented).toBe(true); expect(text(host)).not.toContain('중단'); await click(button('코딩')); expect(!!get('aside')).toBe(side);
    await theory(); await click(button('설정 및 엔진 관리')); await press({ key: 'Escape' }); expect(get('[data-guide-zone="settings"]')).toBeNull(); expect(box()).toBeTruthy();
  });
  it('이론을 숨기면 공간 단추가 없고 SQL 실습은 문제 풀기에 나온다', async () => {
    await mount({}, { showTheory: false }); expect(get('[data-help="space"]')).toBeNull(); await click(button('학습 모드')); await click(all('[data-help="learn-hub"] button')[1]); expect(get('[data-help="learn-sql"]')).toBeTruthy();
  });
  it('이론이 보이면 SQL 실습은 이론의 첫 화면에서 연다', async () => {
    await mount(); await click(button('학습 모드')); await click(all('[data-help="learn-hub"] button')[1]); expect(get('[data-help="learn-bank"]')).toBeTruthy(); expect(get('[data-help="learn-sql"]')).toBeNull(); await theory(); await click(get('[data-guide="cs-sql"]')); await until(() => get('[data-guide-zone="sql"]')); expect(box()).toBeTruthy();
  });
});

describe('이론의 화면', () => {
  it('처음에는 첫 주제를 권하고, 풀던 곳과 다음에 배울 것으로 바뀐다', async () => {
    await mount(); await theory(); expect(resume()).toContain('처음부터 배우기 · 이산구조 1번째집합과 함수'); expect(box().querySelectorAll('.cs-card')).toHaveLength(11); expect(all('.cs-stages h3').map(text)).toEqual(['1단계 바탕 컴퓨터의 말과 구조', '2단계 시스템 함께 돌아가는 방법', '3단계 넓히기 만들고 활용하기', '4단계 교과교육 정보를 가르치는 방법']);
    await click(button('운영체제', box())); await until(() => get('[data-guide="cs-next"]')); expect(text(box().querySelector('h2'))).toBe('운영체제 개요와 프로세스 제어'); expect(text(get('[data-guide="cs-next"]'))).toBe('다음에 배울 것2. 프로세스와 스레드'); await click(get('[data-guide="cs-next"]')); await until(() => text(box().querySelector('h2')) === '프로세스와 스레드'); expect(text(box().querySelector('nav [aria-current]'))).toContain('2프로세스와 스레드');
    await click(button('모든 과목', box())); expect(resume()).toContain('이어서 배우기 · 운영체제 2번째프로세스와 스레드'); expect(button('운영체제', box()).dataset.state).toBe('now'); expect(button('네트워크', box()).dataset.state).toBe('new');
  });
  it('과목의 마지막 주제에서는 다음 과목으로 간다', async () => {
    await mount({ theory: { version: 1, read: {}, answers: {}, last: 'DM-08' } }); await theory(); await click(button('그래프 채색과 트리 열기', box())); await until(() => get('[data-guide="cs-next"]')); expect(text(get('[data-guide="cs-next"]'))).toBe('다음 과목컴퓨터 구조 · 1. 진법과 보수'); await click(get('[data-guide="cs-next"]')); await until(() => text(box().querySelector('h2')) === '진법과 보수'); expect(text(box().querySelector('nav h3'))).toBe('컴퓨터 구조 12주제');
  });
  it('다 푼 주제를 보고 있었으면 다음 주제를 권한다', async () => {
    let book; for (let i = 1; i <= 10; i++) book = recordAnswer(book, `DM-01${String(i).padStart(2, '0')}`, true, i); await mount({ theory: { ...book!, last: 'DM-01' } }); await theory(); expect(resume()).toContain('다음에 배울 것 · 이산구조 2번째논리적 동치와 증명');
    await click(button('이산구조', box())); await until(() => text(box().querySelector('h2')) === '논리적 동치와 증명'); expect(text(box().querySelector('nav'))).toContain('맞힌 문제 10 / 80');
  });
  it('중요도순은 모든 과목을 한 줄로 세우고, 주제와 용어를 함께 찾는다', async () => {
    await mount(); await theory(); await click(button('중요도순', box())); expect(all('.cs-topics li')).toHaveLength(csTopics.length); expect(get('.cs-topics').dataset.line).toBe('true'); expect(text(all('.cs-topics li')[0])).toContain('★★★'); await click(button('배울 차례', box()));
    const search = box().querySelector<HTMLInputElement>('input[type=search]')!; await put(search, '세마포어'); await until(() => get('[aria-label="찾은 용어"]'), 2000); expect(text(get('[aria-label="찾은 주제"]'))).toContain('동기화 문제'); await put(search, '없는말입니다'); await until(() => text(box()).includes('주제 0개, 용어 0개를 찾았습니다.'), 2000);
    await put(search, '세마포어'); await click(get('[aria-label="찾은 용어"] button')); await until(() => button('쉬운 설명', box())); expect(text(box())).toContain('세마포어');
  }, 60000);
  it('복습할 문제가 있으면 첫 화면에 알리고 틀린 문제를 모아 보여 준다', async () => {
    await mount({ theory: recordAnswer(undefined, 'OS-0101', false, 5), review: { version: 1, size: 5, cards: { 'cs:OS-0101': { step: 0, due: '2026-01-01', wrong: 1, at: 5 } } } }); await theory(); expect(resume()).toContain('이어서 배우기 · 운영체제 2번째프로세스와 스레드'); expect(button('오늘의 복습 1문제', box())).toBeTruthy(); await click(get('[data-guide="cs-again"]')); expect(text(box().querySelector('h2'))).toBe('다시 풀 문제'); expect(text(box())).toContain('운영체제'); await click(button('모든 과목', box())); await click(button('오늘의 복습 1문제', box())); await until(() => get('[data-guide-zone="today"]'));
  });
});

describe('다음에 배울 것', () => {
  it('자료구조와 알고리즘에서 다음 주제로 넘어간다', async () => {
    await mount(); await click(button('학습 모드')); await openTopic(host, '자료구조·알고리즘', '버블 정렬'); expect(text(get('[data-help="learn-next"]'))).toBe('다음에 배울 것4. 선택 정렬'); await click(get('[data-help="learn-next"]')); expect(host.querySelector<HTMLSelectElement>('[data-help="learn-topic"]')!.value).toBe('algo-selection-sort');
  });
  it('문법에서도 다음 주제로 이어진다', async () => {
    await mount(); await openTopic2('조건문'); await until(() => get('[data-help="learn-next"]')); const label = text(get('[data-help="learn-next"]')); await click(get('[data-help="learn-next"]')); await until(() => get('.learning-header h2') && !text(get('.learning-header h2')).includes('조건문')); expect(label).toContain(text(get('.learning-header h2')).split(' · ')[1]);
  });
  const openTopic2 = async (name: string) => { await click(button('학습 모드')); await openField(host, '문법'); await openTopic(host, '문법', name); };
});

describe('내 파일', () => {
  type Data = ReturnType<typeof createInitialData>; const mine = (data: Data) => data.projects.find(project => !project.isExample)!, example = (data: Data) => data.projects.find(project => project.isExample)!;
  const cards = () => all('[data-help="project-card"]').sort(el => text(el).startsWith('내 학습') ? -1 : 1), files = () => all('[data-help="file-row"]').map(text), open = () => cards().filter(el => el.getAttribute('aria-expanded') === 'true').map(text);
  it('모든 폴더가 보이고 하나만 펼치며, 열어 둔 파일은 바뀌지 않는다', async () => {
    const data = await mount(); if (!cards().length) await click(button('내 파일')); expect(cards()).toHaveLength(data.projects.length); expect(open()).toEqual([expect.stringContaining('내 학습 폴더')]); expect(files()).toEqual(['input.txt', 'main.c', 'main.py']); const file = editor.activeFile.id;
    await click(cards()[1]); expect(open()).toEqual([expect.stringContaining('예제 모음')]); expect(files()).not.toContain('main.py'); expect(editor.activeFile.id).toBe(file); await click(cards()[1]); expect(open()).toEqual([]); await click(cards()[1]); expect(open()).toHaveLength(1);
    // 펼친 폴더와 열어 둔 파일이 달라도 백업은 다시 읽힌다.
    await until(() => saved().session!.activeProjectId === example(data).id); const now = saved(); expect(now.session!.activeFileId).toBe(file); const session = portableSession(now.session as WorkspaceSession, now.projects!, now.files!); expect(parseWorkspace(serializeBackup(now.projects!, now.files!, { settings: DEFAULT_SETTINGS, session: session as WorkspaceSession, layout: { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false } })).extras!.session.activeProjectId).toBe(mine(data).id);
  });
  it('새 파일은 펼친 폴더에 들어가고, 폴더 관리로 이름을 바꾸고 지운다', async () => {
    const data = await mount(); if (!cards().length) await click(button('내 파일')); await click(cards()[1]); await click(button('새 파일')); await put(host.querySelector<HTMLInputElement>('input[placeholder^="예: solution"]')!, '새것.py'); await click(button('만들기')); await until(() => editor.activeFile?.name === '새것.py'); expect(editor.activeFile.projectId).toBe(example(data).id);
    await click(get('[data-help="project-manage"]')); expect(text(host)).toContain('같은 폴더에 두세요'); await click(button('이름 바꾸기')); const box = [...host.querySelectorAll<HTMLInputElement>('input')].find(el => el.value === example(data).name)!; await put(box, '예제'); await click(button('바꾸기')); await until(() => text(cards()[1]).startsWith('예제'));
    await click(button('지우기', get('aside'))); expect(text(host)).toContain('그 안의 모든 파일을 지우시겠습니까?'); await click([...host.querySelectorAll<HTMLElement>('button')].filter(el => text(el) === '지우기').at(-1)!); await until(() => cards().length === 1); expect(open()).toHaveLength(1); await click(get('[data-help="project-manage"]')); expect((button('지우기', get('aside')) as HTMLButtonElement).disabled).toBe(true);
  });
});
