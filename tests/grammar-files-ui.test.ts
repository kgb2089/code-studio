// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openField } from './hub-tools';
import App from '../src/App';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { RuntimeController } from '../src/engines/runtimeController';
import { grammarLoaders } from '../src/learning/grammar/topics';
import type { ExecutionResult, FileNode, WorkspaceSession } from '../src/types/ide';

let editor: { activeFile: FileNode; onChangeContent: (id: string, code: string) => void };
vi.mock('../src/components/EditorPane', () => ({ EditorPane: (props: typeof editor) => { editor = props; return null; } }));

let root: Root | undefined;
let host: HTMLElement;
const all = (text: string) => [...host.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)')].filter(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text);
const button = (text: string) => all(text)[0];
const like = (pattern: RegExp) => [...host.querySelectorAll<HTMLButtonElement>('button:not([data-help^=topic-] *)')].find(el => pattern.test(el.textContent ?? ''))!;
const click = (el: HTMLElement) => act(async () => el.click());
const press = (text: string) => { const el = button(text); if (!el) throw new Error(`${text} 없음 · ${host.textContent?.slice(-600)}`); return click(el); };
const input = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const settle = () => act(async () => { await (await db.getDB()).get('meta', 'session'); });
const session = async () => { await settle(); return (await db.loadWorkspaceState()).session; };
const answers = async () => (await session()).grammar?.answers ?? {};
const status = () => [...host.querySelectorAll('article [role=status]')].map(el => el.textContent).join(' ');
const ok = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({ language: 'c', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1, ...extra });

async function mount(extra: Partial<WorkspaceSession> = {}) {
  const data = createInitialData();
  await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, { ...data.session, ...extra });
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root!.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await settle();
  await press('학습 모드'); await openField(host, '문법');
}
const open = async (tab: '설명' | '문제', title = '') => {
  await click([...host.querySelectorAll<HTMLButtonElement>('[aria-label="문법 언어"] button')][1]); await click(like(/헤더와 파일 나누기/)); await act(async () => { await grammarLoaders['C-12'](); });
  if (tab === '문제') { await click(like(/^문제 \d/)); await click(like(new RegExp(title))); }
};
/** 저장소에 남은 폴더와 안의 파일 */
const folder = async (name: string) => {
  await settle(); const { files } = await db.loadWorkspaceState(), node = files.filter(file => file.type === 'folder' && file.name === name);
  return { count: node.length, files: Object.fromEntries(files.filter(file => file.parentId === node[0]?.id).map(file => [file.name, file.content])) };
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('여러 파일로 된 문법 문제', () => {
  it('파일마다 나누어 보여 주고 모든 파일을 넘겨 실행한다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockResolvedValue(ok('10\n22\n'));
    await mount(); await open('문제', '파일을 오가며 읽기');
    expect([...host.querySelectorAll('[aria-label="읽을 코드"] pre')].map(el => el.getAttribute('aria-label'))).toEqual(['main.c', 'calc.h', 'calc.c']); expect(host.textContent).not.toContain('// ──');
    await input(host.querySelector('article textarea')!, '10\n22'); await press('확인하기'); await press('실제로 실행해 보기');
    const sent = run.mock.calls[0][0]; expect(sent.filename).toBe('main.c'); expect(Object.keys(sent.files!)).toEqual(['main.c', 'calc.h', 'calc.c']); expect(sent.files!['calc.c']).toContain('int twice(int n)'); expect(sent.code).toBe(sent.files!['main.c']);
  });
  it('틀린 곳은 파일 이름과 그 파일의 줄 번호로 말한다', async () => {
    await mount(); await open('문제', '두 번 생긴 함수'); const line = (label: string) => host.querySelector<HTMLElement>(`[role=radio][aria-label^="${label} "]`)!;
    expect(line('calc.c 1').textContent).toBe('1#include "calc.h"'); await click(line('calc.c 4')); await press('확인하기'); expect(status()).toContain('calc.c의 4번째 줄은 그대로 두어도 됩니다.');
    await click(line('calc.h 3')); await press('확인하기'); expect(status()).toContain('맞았습니다.'); expect(host.textContent).toContain('calc.h의 3번째 줄을 고칩니다.');
  });
  it('빈칸은 파일을 넘나들며 채운다', async () => {
    await mount(); await open('문제', '헤더 만들고 가져오기'); await input(host.querySelector('input[aria-label="빈칸 1"]')!, '\u201ccalc.h\u201d'); await input(host.querySelector('[aria-label="calc.h"] input[aria-label="빈칸 2"]')!, ';');
    await press('확인하기'); expect(status()).toContain('맞았습니다.');
  });
  it('풀이 폴더를 만들어 작성할 파일을 열고, 폴더의 모든 파일로 채점한다', async () => {
    const run = vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(async ({ files, stdin }) => { const [a, b] = stdin.trim().split(' ').map(Number); return files!['compare.c'].includes('return')
      ? ok(`${Math.max(a, b)} ${Math.min(a, b)}\n`) : ok('', { ok: false, compiled: false, terminatedReason: 'compile_error', diagnostics: [{ file: 'main.c', line: 7, column: 1, severity: 'error', message: 'undefined symbol: bigger', raw: '' }] }); });
    await mount(); await open('문제', '함수의 내용 채우기'); await press('채점하기'); expect(host.textContent).toContain('먼저 풀이 파일을 열어'); expect(run).not.toHaveBeenCalled();
    await click(like(/C-1208 폴더 새로 열기/)); expect(editor.activeFile.name).toBe('compare.c'); const made = await folder('C-1208'); expect(made.count).toBe(1); expect(Object.keys(made.files).sort()).toEqual(['compare.c', 'compare.h', 'main.c']);
    await press('채점하기'); expect(run).toHaveBeenCalledOnce(); expect(status()).toContain('main.c의 7번째 줄 · undefined symbol: bigger');
    await act(async () => editor.onChangeContent(editor.activeFile.id, 'int bigger(int a, int b) { return a > b ? a : b; }')); await press('채점하기'); expect(status()).toContain('테스트 4개를 모두 통과했습니다.');
    expect(Object.keys(run.mock.calls.at(-1)![0].files!).sort()).toEqual(['compare.c', 'compare.h', 'main.c']); expect((await answers())['C-1208']).toMatchObject({ tries: 2, last: 'right' });
    // 다시 열어도 쓰던 코드를 덮어쓰지 않는다.
    await click(like(/C-1208 폴더 이어서 쓰기/)); expect(editor.activeFile.content).toContain('return a > b'); await act(async () => { await new Promise(resolve => setTimeout(resolve, 900)); }); expect((await folder('C-1208')).files['compare.c']).toContain('return a > b');
  });
  it('예제는 폴더로 복사하고, 다시 복사하면 같은 폴더를 새로 채운다', async () => {
    await mount(); await open('설명'); await press('편집기로 복사'); expect(editor.activeFile.name).toBe('main.c'); const id = editor.activeFile.id;
    expect(Object.keys((await folder('C-12-예제1')).files).sort()).toEqual(['area.c', 'area.h', 'main.c']); await act(async () => editor.onChangeContent(id, '바꾼 코드'));
    await press('편집기로 복사'); expect(editor.activeFile).toMatchObject({ id, name: 'main.c' }); expect(editor.activeFile.content).toContain('area(3, 4)');
    const again = await folder('C-12-예제1'); expect(again.count).toBe(1); expect(Object.keys(again.files)).toHaveLength(3); expect(again.files['main.c']).toContain('area(3, 4)');
  });
});
