// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { decodeStroke, encodeStroke } from '../src/textbook/ink';
import { addBlocks, createBook, type Textbook } from '../src/textbook/records';
import type { FileNode } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
// jsdom은 그림을 그리지 못하므로 PNG로 바꾸는 곳만 대신한다.
vi.mock('../src/textbook/lesson', async original => ({ ...await original<object>(), stepBlocks: vi.fn(async (topic: { title: string }) => [{ type: 'figure', image: 'data:image/png;base64,AAAA', caption: topic.title + ' 그림' }]) }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.book-board')!;
const button = (text: string, scope: ParentNode = dialog()) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 150; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const saved = async (check: (books: Textbook[]) => unknown) => { for (let i = 0; i < 150; i++) { const books = await db.loadBooks(); if (check(books)) return books; await pause(); } throw new Error('저장되지 않았습니다: ' + JSON.stringify(await db.loadBooks()).slice(0, 400)); };
const sheet = (at = 0) => dialog().querySelectorAll<HTMLElement>('[data-ink]')[at];
const drawn = (at = 0) => sheet(at).querySelectorAll('.bk-sheet .bk-ink path').length;
type Spot = [number, number];
/** jsdom에서는 종이가 화면의 왼쪽 위에 있고 배율이 1이다. */
const fire = (type: string, [clientX, clientY]: Spot, more: { pointerType?: string; pointerId?: number; buttons?: number; button?: number } = {}, el: Element = sheet().querySelector('.bk-sheet')!) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, button: more.button ?? 0, buttons: more.buttons ?? 1 });
  Object.assign(event, { pointerType: more.pointerType ?? 'pen', pointerId: more.pointerId ?? 1 }); el.dispatchEvent(event); return event;
};
const stroke = (spots: Spot[], more: Parameters<typeof fire>[2] = {}, el?: Element) => act(async () => { fire('pointerdown', spots[0], more, el); for (const spot of spots.slice(1)) fire('pointermove', spot, more, el); fire('pointerup', spots.at(-1)!, more, el); });
const touch = (type: string, touchType?: string) => { const event = new Event(type, { bubbles: true, cancelable: true }); Object.assign(event, { changedTouches: [{ touchType }] }); sheet().dispatchEvent(event); return event.defaultPrevented; };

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
const sample = () => addBlocks(createBook('정리'), [{ type: 'code', language: 'python', name: 'sum.py', code: 'print(1 + 2)\n', output: '3' }, { type: 'text', text: '설명' }]) as Textbook;
const write = async () => { await openFromHub(host, 'book'); await until(() => dialog()?.querySelector('.book-line')); await click(dialog().querySelector<HTMLElement>('.book-line')!); await click(button('필기하기')); await until(() => sheet()); };

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('펜으로 쓰고 지우고 되돌린 필기가 저장되어, 다시 열어도 같은 자리에 있다', async () => {
  await open(sample()); await write(); const undo = (shiftKey = false) => act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, shiftKey, bubbles: true })); }); await stroke([[1, 1], [9, 9]]); await undo(); expect(drawn()).toBe(0); await undo(true); expect(drawn()).toBe(1); await undo();
  await click(button('빨강')); await click(button('굵게')); await stroke([[10, 20], [30, 40], [60, 20]]); expect(drawn()).toBe(1); expect(sheet().querySelector('[data-live]')!.getAttribute('d')).toBeNull();
  await stroke([[200, 200]]); await stroke([[300, 100], [300, 180]]); expect(drawn()).toBe(3); expect(drawn(1)).toBe(0); await click(button('되돌리기')); expect(drawn()).toBe(2); await click(button('다시 하기')); expect(drawn()).toBe(3);
  await click(button('지우개')); await stroke([[280, 140], [320, 140]]); expect(drawn()).toBe(2); await stroke([[500, 500], [510, 510]]); expect(drawn()).toBe(2); await click(button('되돌리기')); expect(drawn()).toBe(3); await click(button('지우개'));
  const [book] = await saved(([item]) => item?.blocks[0].ink?.length === 3); expect(decodeStroke(book.blocks[0].ink![0])).toEqual({ color: 1, size: 2, points: [{ x: 10, y: 20 }, { x: 30, y: 40 }, { x: 60, y: 20 }] }); expect(book.blocks[1].ink).toBeUndefined();
  await click(button('완료')); expect(dialog().querySelectorAll('.bk-ink path')).toHaveLength(3); expect(dialog().querySelector('[data-ink]')).toBeNull(); await close(); await mount(); await openFromHub(host, 'book'); await until(() => dialog()?.querySelector('.book-line')); expect(dialog().querySelector('.book-line')!.textContent).toContain('필기 있음');
  await click(dialog().querySelector<HTMLElement>('.book-line')!); await click(button('고치기')); await click(button('필기 지우기')); expect(dialog().querySelector('.bk-ink')).toBeNull(); expect(dialog().textContent).toContain('필기를 지웠습니다'); await click(button('되돌리기')); expect(dialog().querySelectorAll('.bk-ink path')).toHaveLength(3);
});
it('손가락은 화면을 넘기고, 켜면 한 손가락으로 쓰고, 펜이 닿으면 다시 넘기기로 돌아간다', async () => {
  await open(sample()); await write(); const finger = { pointerType: 'touch', pointerId: 7 }; await stroke([[10, 10], [50, 50]], finger); expect(drawn()).toBe(0); expect(dialog().querySelector('.ink-message')!.textContent).toContain('손가락은 화면을 넘깁니다'); expect(touch('touchstart')).toBe(false); expect(touch('touchstart', 'stylus')).toBe(true); expect(touch('touchmove', 'stylus')).toBe(true);
  await act(async () => { fire('pointerdown', [10, 10]); expect(touch('touchstart')).toBe(true); fire('pointerdown', [90, 90], finger); fire('pointermove', [40, 40]); fire('pointermove', [190, 90], finger); fire('pointerup', [40, 40]); fire('pointerup', [190, 90], finger); }); expect(drawn()).toBe(1);
  await click(button('손가락')); expect(touch('touchstart')).toBe(true); await stroke([[10, 10], [50, 50]], finger); expect(drawn()).toBe(2); const body = dialog().querySelector<HTMLElement>('.study-body')!; body.scrollTop = 0;
  await act(async () => { fire('pointerdown', [100, 300], finger); fire('pointermove', [100, 290], finger); fire('pointerdown', [200, 300], { pointerType: 'touch', pointerId: 8 }); fire('pointermove', [100, 250], finger); fire('pointermove', [200, 260], { pointerType: 'touch', pointerId: 8 }); fire('pointerup', [100, 250], finger); fire('pointerup', [200, 260], { pointerType: 'touch', pointerId: 8 }); }); expect(drawn()).toBe(2); expect(body.scrollTop).toBe(40);
  await act(async () => { fire('pointerdown', [10, 10], finger); fire('pointercancel', [20, 20], finger); }); expect(drawn()).toBe(2); await stroke([[5, 5], [9, 9]]); expect(drawn()).toBe(3); expect(button('손가락').getAttribute('aria-pressed')).toBe('false');
  await act(async () => { fire('pointerdown', [10, 10]); fire('pointermove', [60, 60]); fire('pointercancel', [60, 60]); }); expect(drawn()).toBe(4); await stroke([[1, 1], [9, 9]], { pointerType: 'mouse', button: 2 }); expect(drawn()).toBe(4); await stroke([[10, 10], [60, 60]], { buttons: 32 }); expect(drawn()).toBeLessThan(4);
});
it('편집기의 코드를 담아 바로 필기하고, 원래 파일은 그대로 둔다', async () => {
  await open(); const { name, content } = editor.activeFile; await click(button('코드에 필기', host)); await until(() => dialog()?.querySelector('.exam-stack')); const check = dialog().querySelector<HTMLInputElement>('input[type=checkbox]')!; expect(check.checked).toBe(true); await click([...dialog().querySelectorAll('button')].find(el => el.textContent!.startsWith('새 교재'))!); await until(() => sheet());
  expect(sheet().textContent).toContain(name); await stroke([[20, 20], [90, 30]]); const [book] = await saved(([item]) => item?.blocks[0].ink); expect(book.blocks[0]).toMatchObject({ type: 'code', name, code: content }); expect(editor.activeFile.content).toBe(content);
  await click(button('빈 필기장 더하기')); await until(() => sheet(1)); await stroke([[20, 20], [90, 30]], {}, sheet(1).querySelector('.bk-sheet')!); await saved(([item]) => item.blocks[1]?.type === 'sheet' && item.blocks[1].ink?.length === 1); await click(button('읽기')); await click(button('고치기')); const cards = dialog().querySelectorAll('article'); await click(button('고치기', cards[1])); expect(cards[1].textContent).toContain('필기의 자리가 어긋날 수 있습니다');
  await click(button('내 교재 닫기')); await act(async () => editor.onChangeContent(editor.activeFile.id, '  ')); await pause(); await click(button('코드에 필기', host)); await until(() => host.textContent!.includes('파일이 비어 있습니다')); expect(dialog()).toBeNull();
});
it('학습 화면의 그림과 설명을 담아 필기하고, 바로 필기하기를 끄면 담기만 한다', async () => {
  await open(sample()); await click(button('학습 모드', host)); await until(() => button('이 그림에 필기', host)); await click(button('이 그림에 필기', host)); await until(() => dialog()?.querySelector('input[type=checkbox]')); await click(button('정리')); await until(() => sheet(2)); expect(sheet(2).querySelector('img')).toBeTruthy(); await click(button('내 교재 닫기'));
  await click(button('이 설명에 필기', host)); await until(() => dialog()?.querySelector('input[type=checkbox]')); await click(dialog().querySelector<HTMLElement>('input[type=checkbox]')!); await click(button('정리')); await until(() => !dialog()); const [book] = await saved(([item]) => item.blocks.length === 5); expect(book.blocks.map(block => block.type)).toEqual(['code', 'text', 'figure', 'text', 'code']);
});
it('필기를 더 넣을 수 없으면 까닭을 알리고, 쓴 것을 잃지 않는다', async () => {
  const book = sample(), long = encodeStroke(0, 1, [{ x: 1, y: 1 }]); book.blocks[0].ink = Array(3000).fill(long); await open(book); await write(); expect(drawn()).toBe(3000); await stroke([[10, 10], [50, 50]]); expect(drawn()).toBe(3000); expect(dialog().querySelector('.ink-message')!.textContent).toContain('더 넣을 수 없습니다'); expect(button('되돌리기').disabled).toBe(true);
});
