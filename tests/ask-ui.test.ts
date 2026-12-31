// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { runJavaScript } from '../src/engines/js/runner';
import { RuntimeController } from '../src/engines/runtimeController';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { FileNode, WorkspaceSession } from '../src/types/ide';
import { jsLockers, reply } from './fixtures/aiAnswers';

// 화면에서 숨긴 JavaScript를 켜고 확인한다.
vi.mock('../src/engines/shown', () => ({ showJavaScript: true }));

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void }, root: Root, host: HTMLElement, clip = '';
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
const button = (text: string, scope: ParentNode | null = host) => [...scope?.querySelectorAll('button') ?? []].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const until = async (check: () => unknown) => { for (let i = 0; i < 200; i++) { if (check()) return; await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); }); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-500)); };
const put = (el: Element, value: string) => act(async () => {
  const kind = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const ask = () => host.querySelector<HTMLDialogElement>('[data-guide-zone="ask"]')!, own = () => host.querySelector<HTMLDialogElement>('[data-guide-zone="own"]')!, saved = () => db.loadWorkspaceSnapshotSync()!.session!;
const select = (name: string) => [...ask().querySelectorAll('.own-field')].find(el => el.querySelector('b')!.textContent === name)!.querySelector('select')!;
const paper = () => ask().querySelector<HTMLTextAreaElement>('[data-guide="ask-answer"] textarea')!;
const wrong = { ...jsLockers, title: '틀린 사물함', check: jsLockers.check.replace('at + 1', 'at') };

async function mount(session: Partial<WorkspaceSession> = {}) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, language: 'javascript', ...session }); const load = vi.spyOn(db, 'loadWorkspaceState'); root = createRoot(host); await act(async () => root.render(React.createElement(App))); await act(async () => { await load.mock.results.at(-1)!.value; }); await until(() => editor?.activeFile);
  await click(button('JavaScript')); await click(button('학습 모드'));
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인'))); localStorage.clear(); clip = ''; host = document.createElement('div'); document.body.append(host);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async (text: string) => { clip = text; }), readText: vi.fn(async () => clip) } });
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ language, code, filename, files, stdin }) => { const { error: _, ...result } = await runJavaScript({ filename, files: { ...files, [filename]: code }, stdin }); return { language, ...result, executionTimeMs: 1 }; });
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const open = async () => { await openFromHub(host, 'ask'); await until(ask); };

describe('AI에게 문제 받기', () => {
  it('요청문을 복사하고, 받은 답을 검사해 내 문제에 넣은 뒤 풀이를 채점한다', async () => {
    await mount(); await open(); expect(select('주제').value).toBe('mix'); await put(select('주제'), 'algo-binary-search'); await put(select('난이도'), '입문'); await put(select('문제 수'), '1'); await put(ask().querySelector('input[type=text]')!, '학교 이야기');
    await until(() => { button('요청문 보기', ask())?.click(); return ask().querySelector<HTMLTextAreaElement>('textarea[aria-label="요청문"]')?.value.includes('겹치지 않게'); });
    await click(button('요청문 복사', ask())); expect(ask().textContent).toContain('복사했습니다. AI의 대화창에'); for (const part of ['문제 1개', '이진 탐색', '입문', '풀이 언어: JavaScript', '학교 이야기']) expect(clip).toContain(part);
    await put(select('난이도'), '기초'); expect(ask().textContent).not.toContain('복사했습니다. AI의 대화창에');
    expect(button('문제 검사하기', ask()).disabled).toBe(true); clip = reply('javascript', jsLockers); await click(button('붙여넣기', ask())); expect(paper().value).toBe(clip); await click(button('문제 검사하기', ask())); await until(() => ask().textContent!.includes('1문제 가운데 1문제를 받을 수 있습니다.')); expect(ask().textContent).toContain('기초 · 이진 탐색 (Binary Search)'.slice(0, 7)); expect(ask().textContent).toContain('테스트 5개에서 모두 같음'); expect(ask().textContent).not.toContain('indexOf');
    await click(button('1문제 받기', ask())); await until(() => own()?.textContent!.includes('AI가 만든 문제입니다')); expect(ask()).toBeNull(); expect(saved().ownProblems!.problems).toHaveLength(1); expect(saved().ownProblems!.problems[0]).toMatchObject({ id: 'MY-0001', title: '사물함 열쇠', from: 'ai', topicId: 'algo-binary-search' });
    await click(button('JavaScript로 풀기', own())); await until(() => editor.activeFile.name === 'MY-0001.js'); await act(async () => editor.onChangeContent(editor.activeFile.id, jsLockers.check)); await until(() => button('숨겨진 테스트까지 채점')); await click(button('숨겨진 테스트까지 채점')); await until(() => host.textContent!.includes('예시와 숨겨진 테스트를 모두 통과했습니다'));
  });
  it('답이 다른 문제는 까닭을 보여 주고 고쳐 달라는 글을 만든다', async () => {
    await mount(); await open(); await put(paper(), reply('javascript', jsLockers, wrong)); await click(button('문제 검사하기', ask())); await until(() => ask().textContent!.includes('2문제 가운데 1문제를 받을 수 있습니다.')); expect(ask().textContent).toContain('받을 수 없습니다 · 두 풀이의 답이 예시 1에서 다릅니다.');
    const boxes = [...ask().querySelectorAll<HTMLInputElement>('[data-guide="ask-pick"] input')]; expect(boxes.map(box => [box.checked, box.disabled])).toEqual([[true, false], [false, true]]); expect([...ask().querySelectorAll('.ask-clue pre')].map(el => el.textContent)).toEqual(['5 7\n1 3 7 9 12', '3', '2']);
    await click(button('고쳐 달라는 글 복사', ask())); expect(clip).toContain('## 1. 틀린 사물함'); expect(ask().textContent).toContain('같은 대화에 붙여넣고'); expect(clip).not.toContain('## 2.');
    await click(boxes[0]); expect(button('0문제 받기', ask()).disabled).toBe(true); await click(boxes[0]); await click(button('1문제 받기', ask())); await until(own); await click(button('목록', own())); expect(own().textContent).toContain('AI가 만듦');
    // 같은 답을 다시 넣으면 처음에는 고르지 않는다.
    await click(button('AI에게 문제 받기', own())); await until(ask); expect(own()).toBeNull(); await put(paper(), reply('javascript', jsLockers)); await click(button('문제 검사하기', ask())); await until(() => ask().textContent!.includes('이미 있음 (MY-0001)')); expect(button('0문제 받기', ask()).disabled).toBe(true);
  });
  it('읽지 못한 글과 막힌 클립보드를 알려 준다', async () => {
    await mount(); await open(); await put(paper(), '문제를 만들 수 없습니다.'); await click(button('문제 검사하기', ask())); expect(ask().querySelector('[role=alert]')!.textContent).toContain('문제를 찾지 못했습니다'); await put(paper(), '가'); expect(ask().querySelector('[role=alert]')).toBeNull();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }); await click(button('붙여넣기', ask())); expect(ask().querySelector('[role=alert]')!.textContent).toContain('직접 붙여넣으세요'); await click(button('요청문 복사', ask())); expect(ask().textContent).toContain('직접 복사하세요'); expect(ask().querySelector<HTMLTextAreaElement>('textarea[aria-label="요청문"]')!.value).toContain('code-studio-ai-v1');
  });
  it('엔진이 답하지 않으면 다시 할 수 있다고 알려 준다', async () => {
    await mount(); await open(); vi.spyOn(RuntimeController.prototype, 'runCode').mockRejectedValue(new Error('엔진 없음')); await put(paper(), reply('c', jsLockers)); await click(button('문제 검사하기', ask())); await until(() => ask().querySelector('[role=alert]')); expect(ask().querySelector('[role=alert]')!.textContent).toBe('C17 풀이를 실행하지 못했습니다. 실행 엔진을 확인한 뒤 다시 누르세요.'); expect(button('문제 검사하기', ask()).disabled).toBe(false);
  });
  it('틀린 기록이 있으면 그 주제를, 주제에서 열면 그 주제를 먼저 고른다', async () => {
    await mount({ review: { version: 1, size: 5, cards: { 'bank:DS-0605': { step: 0, wrong: 2, due: '2026-12-30', at: 1 } } } }); await open(); expect(select('주제').value).toBe('weak'); expect(ask().textContent).toContain('이번 주제 · 큐'); await click(button('AI에게 문제 받기 닫기', ask()));
    await click(button('AI에게 새 문제 받기')); await until(ask); expect(select('주제').value).toBe('algo-bubble-sort');
  });
});
