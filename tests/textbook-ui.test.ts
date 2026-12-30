// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import * as backup from '../src/storage/backup';
import { bookFile } from '../src/textbook/exchange';
import { addBlocks, createBook, type Textbook } from '../src/textbook/records';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, FileNode } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.book-board')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 150; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const put = (el: HTMLElement, value: string) => act(async () => {
  const kind = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const article = (name: string) => dialog().querySelector<HTMLElement>(`article[aria-label="${name}"]`)!;
const field = (name: string) => [...dialog().querySelectorAll('.own-field')].find(el => el.querySelector('b')!.textContent === name)!.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea, select')!;
const ran = (stdout: string, more: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...more });
const show = async () => { await openFromHub(host, 'book'); await until(() => dialog()?.querySelector('.exam-stack')); };
const saved = async (check: (books: Textbook[]) => unknown) => { for (let i = 0; i < 150; i++) { const books = await db.loadBooks(); if (check(books)) return books; await pause(); } throw new Error('저장되지 않았습니다: ' + JSON.stringify(await db.loadBooks()).slice(0, 400)); };
const kinds = () => [...dialog().querySelectorAll('article')].map(el => el.getAttribute('aria-label')!.replace(/^\d+번째 /, ''));

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const close = () => act(async () => root.unmount());
async function open(...books: Textbook[]) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, undefined, undefined, books); await mount();
}
const sample = (title = '정리') => addBlocks(createBook(title), [{ type: 'text', text: '# 첫 제목' }, { type: 'code', language: 'python', name: 'sum.py', code: 'print(1 + 2)\n', output: '3' }]) as Textbook;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('교재를 만들어 글과 코드를 쓰고, 실행한 출력을 넣고, 다시 열어도 남는다', async () => {
  await open(); await show(); expect(dialog().textContent).toContain('나만의 교재'); await click(button('새 교재 만들기', dialog())); await until(() => dialog().querySelector('.own-field')); await put(field('교재 이름'), '정렬 정리');
  await click(button('글', dialog())); await put(field('글'), '# 버블 정렬\n- 이웃한 **두 값**을 견준다'); await click(button('다 썼습니다', dialog())); expect(article('1번째 글').querySelector('h2')!.textContent).toBe('버블 정렬'); expect(article('1번째 글').querySelector('strong')!.textContent).toBe('두 값');
  const { name, content } = editor.activeFile; await click(button(`편집기의 ${name}`, dialog())); expect((field('코드')).value).toBe(content); await put(field('코드'), 'print(int(input()) + 1)'); await put(field('입력'), '4');
  const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(ran('5\n')); await click(button('실행해서 출력 넣기', dialog())); await until(() => field('출력').value === '5\n'); expect(run.mock.calls[0][0]).toMatchObject({ code: 'print(int(input()) + 1)', stdin: '4' });
  run.mockResolvedValueOnce(ran('', { ok: false, stderr: 'ValueError: 오류' })); await click(button('실행해서 출력 넣기', dialog())); await until(() => dialog().querySelector('[role=alert]')); expect(field('출력').value).toBe('ValueError: 오류');
  await click(button('다 썼습니다', dialog())); await click(button('글', dialog())); await click(button('다 썼습니다', dialog())); expect(kinds()).toEqual(['글', '코드']); await click(button('내 교재 닫기')); await until(() => !dialog());
  const [book] = await saved(books => books[0]?.blocks.length === 2 && books[0].title === '정렬 정리'); expect(book.blocks[1]).toMatchObject({ type: 'code', input: '4', output: 'ValueError: 오류' }); await close(); await mount(); await show(); await until(() => dialog().querySelector('.book-line')); expect(dialog().querySelector('.book-line')!.textContent).toContain('정렬 정리글 1 · 코드 1'); await click(dialog().querySelector<HTMLElement>('.book-line')!); expect(kinds()).toEqual(['글', '코드']); expect(dialog().querySelector('.book-tools')).toBeNull();
});

it('순서를 바꾸고, 지운 것을 되돌리고, 교재를 지울 때는 확인한다', async () => {
  await open(sample()); await show(); await until(() => dialog().querySelector('.book-line')); await click(dialog().querySelector<HTMLElement>('.book-line')!); await click(button('고치기', dialog())); expect(button('위로 옮기기', article('1번째 글')).disabled).toBe(true);
  await click(button('아래로 옮기기', article('1번째 글'))); expect(kinds()).toEqual(['코드', '글']); await click(button('앞에 글 넣기', article('2번째 글'))); await put(field('글'), '끼운 글'); await click(button('지우기', article('1번째 코드'))); expect(kinds()).toEqual(['글', '글']); await click(button('되돌리기', dialog())); expect(kinds()).toEqual(['코드', '글', '글']);
  const [book] = await saved(books => books[0].blocks.length === 3 && books[0].blocks[1].type === 'text' && books[0].blocks[1].text === '끼운 글'); expect(book.blocks[0]).toMatchObject({ name: 'sum.py' });
  await click(button('교재 지우기', dialog())); await click(button('그대로 두기', dialog())); expect(await db.loadBooks()).toHaveLength(1); await click(button('교재 지우기', dialog())); await click(button('지우기', dialog().querySelector('[role=alertdialog]')!)); await saved(books => !books.length); await until(() => dialog().textContent!.includes('새 교재 만들기'));
});

it('HTML로 내보내고, 받은 파일을 새 교재로 연다', async () => {
  const book = sample(), download = vi.spyOn(backup, 'triggerDownload').mockImplementation(() => {}); await open(book); await show(); await until(() => dialog().querySelector('.book-line')); await click(dialog().querySelector<HTMLElement>('.book-line')!); await click(button('HTML로 내보내기', dialog())); expect(download.mock.calls[0][1]).toBe('교재_정리.html'); expect(download.mock.calls[0][0].type).toContain('text/html'); await click(button('목록', dialog()));
  const receive = async (name: string, text: string) => { const input = dialog().querySelector<HTMLInputElement>('input[type=file]')!, file = new File([text], name); Object.defineProperty(file, 'text', { value: async () => text }); Object.defineProperty(input, 'files', { configurable: true, value: [file] }); await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); };
  await receive('글.html', '<p>글</p>'); await until(() => dialog().querySelector('[role=alert]')); expect(dialog().querySelector('[role=alert]')!.textContent).toContain('글.html · Code Studio에서 내보낸 교재 파일이 아닙니다'); await receive('친구.html', bookFile({ ...book, title: '친구 교재' }).text); await until(() => dialog().querySelector('h2')!.textContent === '친구 교재'); expect(kinds()).toEqual(['글', '코드']); expect(await db.loadBooks()).toHaveLength(2);
  const before = editor.activeFile.id; await click(button('편집기에서 열기', dialog())); await until(() => !dialog() && editor.activeFile.name === 'sum_교재.py'); expect(editor.activeFile.content).toBe('print(1 + 2)\n'); expect(editor.activeFile.id).not.toBe(before);
});

it('실행한 코드와 그림을 고른 교재에 담는다', async () => {
  await open({ ...sample('오래된 것'), updatedAt: 5 }, sample('요즘 것')); const image = 'data:image/png;base64,aGVsbG8=', code = editor.activeFile.content; vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(ran('결과\n', { figures: [image] })); await click(host.querySelector<HTMLElement>('button[aria-label="실행"]') ?? button('실행')); await until(() => button('코드와 결과를 교재에 담기 →'));
  await act(async () => editor.onChangeContent(editor.activeFile.id, '고친 코드')); await click(button('코드와 결과를 교재에 담기 →')); await until(() => dialog()?.querySelector('.book-preview')); expect([...dialog().querySelectorAll('.exam-stack button')].map(el => el.textContent)).toEqual(['요즘 것', '오래된 것', "새 교재 '내 학습 프로젝트 정리'에 담기"]); expect(dialog().querySelector('img')!.getAttribute('src')).toBe(image);
  await click(button('오래된 것', dialog())); await until(() => !dialog()); const [book] = await saved(books => books[0].title === '오래된 것'); expect(book.blocks.slice(2)).toMatchObject([{ type: 'code', code, output: '결과' }, { type: 'figure', image }]);
});

it('추적하는 장면을 담고, 전체 백업에 교재를 넣는다', async () => {
  await open(); const step = (index: number, line: number, x: string) => ({ index, line, event: 'line' as const, functionName: '<전역>', description: '', frames: [], globals: [{ name: 'x', value: { kind: 'primitive' as const, type: 'int', display: x, raw: Number(x) }, ...(index ? { changed: true, previousDisplay: '1' } : {}) }], heap: [], stdout: '' });
  await act(async () => editor.onChangeContent(editor.activeFile.id, 'x = 1\nx = 2\nprint(x)\n')); const result: TraceResult = { language: 'python', ok: true, isRealExecution: true, steps: [step(0, 2, '1'), step(1, 3, '2')], stdout: '2\n', stderr: '', executionTimeMs: 1, warnings: [] }; vi.spyOn(RuntimeController.prototype, 'traceCode').mockResolvedValue(result);
  await click(host.querySelector<HTMLElement>('button[aria-label="실행 추적"]')!); await until(() => button('이 장면 교재에 담기')); await click(host.querySelector<HTMLElement>('button[title="마지막 단계로"]')!); await click(button('이 장면 교재에 담기')); await until(() => dialog()?.querySelector('.bk-now')); expect(dialog().querySelector('.bk-now')!.textContent).toBe('3print(x)'); expect(dialog().querySelector('.bk-item.bk-mark')!.textContent).toBe('x2');
  await click(button("새 교재 '내 학습 프로젝트 정리'에 담기", dialog())); await until(() => !dialog()); const books = await saved(list => list.length === 1); expect(books[0].blocks).toMatchObject([{ type: 'scene', scene: { file: 'main.py', step: 2, total: 2, items: [{ name: 'x', text: '2', changed: true }] } }]);
  const zips: { extras?: { textbooks?: Textbook[] } }[] = []; URL.revokeObjectURL = () => {}; URL.createObjectURL = blob => { void backup.importBackupZip(new File([blob as Blob], 'a.zip')).then(got => { zips.push(got as never); }); return 'blob:x'; };
  const backUp = async () => { await click(host.querySelector<HTMLElement>('button[title*="설정"], button[aria-label*="설정"]')!); await click(button('전체 백업 (ZIP)')); }; await backUp(); await until(() => zips[0]?.extras); expect(zips[0].extras!.textbooks).toEqual(books); await until(() => host.textContent!.includes('다운로드를 요청했습니다')); await click(button('설정 닫기'));
  vi.spyOn(db, 'loadBooks').mockRejectedValue(new Error('읽기 실패')); await backUp(); await until(() => zips[1]?.extras); expect(zips[1].extras!.textbooks).toBeUndefined(); await until(() => host.textContent!.includes('교재를 읽지 못해 빼고 백업했습니다'));
});
