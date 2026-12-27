// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { partsOf } from '../src/engines/packages/catalog';
import { readShelf } from '../src/engines/packages/store';
import * as backup from '../src/storage/backup';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult, FileNode } from '../src/types/ide';
import { fakeCaches, fakeContents, fakeSource, restoreContents } from './fixtures/packageShelf';

let editor: { activeFile: FileNode; onChangeContent(id: string, content: string): void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.package-board')!;
const button = (text: string, scope: ParentNode = host) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 150; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + host.textContent!.slice(-400)); };
const ran = (stdout: string, more: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 3, ...more });
const card = (name: string) => dialog().querySelector<HTMLElement>(`section[aria-label="${name}"]`)!;
const files = async () => [...(await readShelf(window.location.href)).files].sort();
const show = async () => { await click(host.querySelector<HTMLElement>('button[title*="설정"], button[aria-label*="설정"]')!); await click(button('패키지 관리')); await until(() => dialog()?.querySelector('.exam-row')); };
let source: ReturnType<typeof fakeSource>;

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const close = () => act(async () => root.unmount());
async function open() { const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session); await mount(); }

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  fakeContents(); fakeCaches(); source = fakeSource(); vi.stubGlobal('fetch', source);
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); restoreContents(); });

it('설정에서 열어 받고, 예제를 새 파일로 열고, 딸린 파일과 함께 지운다', async () => {
  const reset = vi.spyOn(RuntimeController.prototype, 'reset'); await open(); await show(); expect(host.querySelectorAll('dialog')).toHaveLength(1); expect(dialog().querySelectorAll('.package-card')).toHaveLength(11); expect(card('NumPy').textContent).toContain('BSD-3-Clause');
  await click(button('받기 · ' + card('pandas').querySelector('.package-state')!.textContent, card('pandas'))); await until(() => card('pandas').textContent!.includes('예제 파일 열기')); expect(await files()).toEqual(partsOf('pandas').sort()); expect(card('NumPy').querySelector('.package-state')!.textContent).toBe('받음'); expect(card('SciPy').textContent).toContain('이어서 받기');
  await click(button('지우기', card('NumPy'))); expect(card('NumPy').querySelector('[role=alertdialog]')!.textContent).toContain('pandas도 함께'); await click(button('그대로 두기', card('NumPy'))); expect(await files()).toHaveLength(5);
  await click(button('지우기', card('pandas'))); await click(button('지우기', card('pandas').querySelector('[role=alertdialog]')!)); await until(() => card('pandas').textContent!.includes('이어서 받기')); expect(await files()).toEqual(['numpy']); expect(reset).toHaveBeenCalledWith('python');
  await click(button('예제 파일 열기', card('NumPy'))); await until(() => !dialog() && editor.activeFile.name === 'numpy_예제.py'); expect(editor.activeFile.content).toContain('scores.mean(axis=0)');
});

it('받지 못한 까닭을 보이고, 멈추면 받은 만큼 남긴다', async () => {
  await open(); await show(); source.mockRejectedValueOnce(new TypeError('끊김')); await click([...card('SymPy').querySelectorAll('button')].find(el => el.textContent!.startsWith('받기'))!); await until(() => card('SymPy').querySelector('[role=alert]')); expect(card('SymPy').textContent).toContain('인터넷 연결');
  const usual = source.getMockImplementation()!; let stopped = false;
  source.mockImplementation((url, options) => url.includes('mpmath') ? usual(url, options) : new Promise((_, reject) => options!.signal!.addEventListener('abort', () => { stopped = true; reject(new DOMException('멈춤', 'AbortError')); })));
  await click([...card('SymPy').querySelectorAll('button')].find(el => el.textContent!.startsWith('받기'))!); await until(() => card('SymPy').querySelector('progress') && source.mock.calls.length === 3); expect([...card('NumPy').querySelectorAll('button')][0].disabled).toBe(true); expect(dialog().textContent).toContain('닫으면 받기를 멈춥니다');
  await click(button('멈추기', card('SymPy'))); await until(() => card('SymPy').textContent!.includes('이어서 받기')); expect(stopped).toBe(true); expect(card('SymPy').querySelector('[role=alert]')).toBeNull(); expect(await files()).toEqual(['mpmath']);
  await click(button('받은 패키지 모두 지우기', dialog())); await click(button('모두 지우기', dialog())); await until(() => card('SymPy').textContent!.includes('받기 ·') && !card('SymPy').textContent!.includes('이어서')); expect(await files()).toEqual([]);
});

it('받지 않은 모듈의 오류에서 바로 받는 화면을 연다', async () => {
  const message = "ModuleNotFoundError: No module named 'networkx'"; await open();
  vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(ran('', { ok: false, exitCode: 1, stderr: message, diagnostics: [{ file: 'main.py', line: 1, column: 1, severity: 'error', message }] })); await click(host.querySelector<HTMLElement>('button[aria-label="실행"]') ?? button('실행'));
  await until(() => button('NetworkX 패키지 받기')); expect(host.textContent).toContain('NetworkX 패키지를 받아야'); await click(button('NetworkX 패키지 받기')); await until(() => dialog()?.querySelector('[data-chosen]')); expect(dialog().querySelector('[data-chosen]')).toBe(card('NetworkX'));
  await act(async () => { dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }); await until(() => !dialog());
});

it('그림을 결과에 보여 주고 저장한다', async () => {
  const download = vi.spyOn(backup, 'triggerDownload').mockImplementation(() => {}); await open();
  vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValueOnce(ran('', { figures: ['data:image/png;base64,' + btoa('그림'.length + 'x'), 'data:image/png;base64,' + btoa('yy')], skippedFigures: 3 })); await click(host.querySelector<HTMLElement>('button[aria-label="실행"]') ?? button('실행')); await until(() => host.querySelector('section[aria-label="그림"]'));
  const panel = host.querySelector('section[aria-label="그림"]')!; expect([...panel.querySelectorAll('img')].map(img => img.alt)).toEqual(['실행해서 그린 그림 1', '실행해서 그린 그림 2']); expect(panel.textContent).toContain('3장은 생략'); expect(host.textContent).not.toContain('출력 내용 없이');
  await click(button('그림 2 저장', panel)); expect(download.mock.calls[0][1]).toBe('그림_2.png'); expect(download.mock.calls[0][0]).toMatchObject({ type: 'image/png', size: 2 });
});
