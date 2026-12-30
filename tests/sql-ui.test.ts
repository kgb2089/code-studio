// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openFromHub } from './hub-tools';
import App from '../src/App';
import { RuntimeController } from '../src/engines/runtimeController';
import { createBase } from '../src/sql/bases';
import type { SqlBase } from '../src/sql/records';
import * as backup from '../src/storage/backup';
import * as db from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { runSnippet, useSnippetEngines } from './fixtures/snippetRunner';

vi.mock('../src/components/EditorPane', () => ({ EditorPane: () => null }));
useSnippetEngines();
let root: Root, host: HTMLElement;
const dialog = () => host.querySelector<HTMLElement>('dialog.sql-board')!;
const button = (text: string, scope: ParentNode = dialog()) => [...scope.querySelectorAll('button')].find(el => el.textContent?.replace(/\s+/g, ' ').trim() === text || el.getAttribute('aria-label') === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const pause = (ms = 20) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const until = async (check: () => unknown) => { for (let i = 0; i < 400; i++) { if (check()) return; await pause(); } throw new Error('기다린 화면이 나오지 않았습니다: ' + dialog()?.textContent!.slice(-500)); };
const put = (el: HTMLElement, value: string) => act(async () => {
  const kind = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
});
const query = () => dialog().querySelector<HTMLTextAreaElement>('textarea.sql-input')!;
const cells = (label: string) => [...dialog().querySelectorAll(`[aria-label="${label}"] tbody tr`)].map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent));
const saved = async (check: (bases: SqlBase[]) => unknown) => { for (let i = 0; i < 150; i++) { const bases = await db.loadBases(); if (check(bases)) return bases; await pause(); } throw new Error('저장되지 않았습니다: ' + JSON.stringify(await db.loadBases()).slice(0, 300)); };
const idle = () => until(() => dialog().querySelector('.sql-tables') && !button('실행').disabled);

async function mount() {
  const load = vi.spyOn(db, 'loadWorkspaceState');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(App)));
  await act(async () => { await load.mock.results.at(-1)!.value; });
  await act(async () => { await (await db.getDB()).get('meta', 'session'); });
}
const close = () => act(async () => root.unmount());
async function open(...bases: SqlBase[]) {
  const data = createInitialData(); await db.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session, undefined, undefined, undefined, bases); await mount();
}
const show = async () => { await openFromHub(host, 'sql'); await until(() => dialog()?.querySelector('.sql-tables')); };

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('오프라인')));
  // 앱과 같은 Python 워커에서 실제로 실행한다.
  vi.spyOn(RuntimeController.prototype, 'runCode').mockImplementation(({ language, code, stdin }) => runSnippet(language, code, stdin));
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(async () => { await close(); host.remove(); vi.restoreAllMocks(); });

it('질의를 실행하고, 바꾼 자료를 저장하고, 한 번 전과 처음 상태로 되돌린다', async () => {
  await open(); await show(); expect([...dialog().querySelectorAll('.sql-tables summary b')].map(el => el.textContent)).toEqual(['members', 'books', 'loans']);
  await click(button('실행')); await until(() => cells('결과 1').length); expect(cells('결과 1')).toEqual([['파이썬 첫걸음', '22000'], ['자료구조 산책', '28000'], ['데이터베이스 노트', '25000']]); expect(await db.loadBases()).toEqual([]);
  await put(query(), 'DELETE FROM loans; DELETE FROM members WHERE id > 1;'); await click(button('실행')); await until(() => dialog().textContent!.includes('5개 행을 지웠습니다')); expect(dialog().textContent).toContain('처음 상태에서 바뀌었습니다');
  await saved(([base]) => base?.id === 'library' && base.now && !base.now.includes('이도윤')); await put(query(), 'SELECT COUNT(*) FROM member'); await click(button('실행')); await until(() => dialog().querySelector('[role=alert]')); expect(dialog().querySelector('[role=alert]')!.textContent).toContain("'member' 표가 없습니다");
  await click(button('질의 보관')); expect(dialog().querySelector('[aria-label="보관한 질의"]')!.textContent).toContain('SELECT COUNT(*) FROM member'); await pause(800); await close(); await mount(); await show(); expect(query().value).toBe('SELECT COUNT(*) FROM member'); expect(dialog().querySelector('.sql-tables')!.textContent).toContain('members1행');
  await click(button('처음 상태로')); await click(button('처음 상태로 돌리기')); await until(() => dialog().querySelector('.sql-tables')?.textContent!.includes('members6행')); await click(button('방금 바꾼 것 되돌리기')); await until(() => dialog().querySelector('.sql-tables')?.textContent!.includes('members1행'));
});
it('과정 보기에서 조인의 짝을 하나씩 따라가고, 나눌 수 없는 질의에는 까닭을 알린다', async () => {
  await open(); await show(); await put(query(), 'SELECT m.name, COUNT(l.id) AS n FROM members m LEFT JOIN loans l ON l.member_id = m.id WHERE m.city IS NOT NULL GROUP BY m.id'); await click(button('과정 보기')); await until(() => dialog().querySelector('.sql-steps'));
  expect([...dialog().querySelectorAll('.sql-path button')].map(el => el.textContent)).toEqual(['1. 표 읽기', '2. 표 잇기', '3. 행 고르기', '4. 묶기', '5. 열 고르기']); await click(button('다음 단계')); expect(cells('이은 결과')).toHaveLength(3); expect(dialog().querySelectorAll('[aria-label="조인의 오른쪽 표"] [data-lit]')).toHaveLength(3);
  await click(button('다음 행')); expect(cells('이은 결과')).toHaveLength(5); expect(dialog().querySelectorAll('[aria-label="이은 결과"] [data-lit]')).toHaveLength(2); await click(button('모두 잇기')); expect(cells('이은 결과')).toHaveLength(12); expect(button('다음 행').disabled).toBe(true);
  await click(button('3. 행 고르기')); expect(cells('행 고르기').filter(row => row[0] === '빠짐')).toHaveLength(1); await click(button('4. 묶기')); expect(dialog().querySelectorAll('.sql-groups > div')).toHaveLength(5); await click(button('5. 열 고르기')); expect(cells('열 고르기')[0]).toEqual(['김하늘', '3']); expect(button('다음 단계').disabled).toBe(true);
  await put(query(), 'DROP TABLE books'); await click(button('과정 보기')); expect(dialog().querySelector('.sql-result')!.textContent).toContain('SELECT로 시작'); expect(await db.loadBases().then(list => list[0]?.now)).toBeUndefined();
});
it('배우고 풀면 기록이 남고, 다른 자료로도 확인하고, 답을 본 뒤에는 세지 않는다', async () => {
  await open(); await show(); await click(button('배우고 풀기')); const topic = (text: string) => [...dialog().querySelectorAll<HTMLElement>('.sql-line')].find(el => el.textContent!.includes(text))!;
  await click(topic('조건으로 행 고르기')); expect(dialog().textContent).toContain('자주 하는 실수'); await click(button('다 읽었습니다. 문제 풀기')); await click(topic('컴퓨터 책')); const area = () => dialog().querySelector('textarea')!; await until(() => !button('확인하기') || dialog().querySelector('.sql-peek .sql-tables'));
  await put(area(), "SELECT title FROM books WHERE id IN (2, 4, 7)"); await until(() => !button('확인하기').disabled); await click(button('확인하기')); await until(() => dialog().querySelector('.sql-verdict')); expect(dialog().querySelector('.sql-verdict')!.textContent).toContain('다른 자료를 넣으면'); expect(dialog().querySelector('.sql-verdict')!.textContent).toContain('힌트');
  await put(area(), "SELECT title FROM books WHERE category = '컴퓨터'"); await until(() => !button('확인하기').disabled); await click(button('확인하기')); await until(() => dialog().querySelector('[aria-label="해설"]')); await click(button('문제')); expect(button('문제 1/10')).toBeTruthy();
  await click(topic('비싼 책')); await put(dialog().querySelector('[aria-label="빈칸 1"]')!, 'having'); await put(dialog().querySelector('[aria-label="빈칸 2"]')!, '>'); await click(button('확인하기')); await until(() => dialog().querySelector('.sql-verdict')); await click(button('정답과 해설 보기')); expect(button('확인하기')).toBeUndefined(); await click(button('실습에서 열기')); expect(query().value).toContain('price >= 20000;');
  for (let i = 0; i < 100; i++) { const session = await (await db.getDB()).get('meta', 'session') as { sql?: { answers: Record<string, { tries: number; last: string }> } }; if (Object.keys(session.sql?.answers ?? {}).length === 2) { expect(session.sql!.answers['SQL-0201']).toMatchObject({ tries: 2, last: 'right' }); expect(session.sql!.answers['SQL-0202'].last).toBe('wrong'); return; } await pause(); } throw new Error('기록이 저장되지 않았습니다.');
});
it('내 데이터베이스를 만들고, SQL 파일을 받고, 이름을 바꾸고 지운다', async () => {
  await open(createBase('지난 자료', 'CREATE TABLE old (a);')); await show(); expect([...dialog().querySelectorAll('select option')].map(el => el.textContent)).toContain('지난 자료'); await click(button('새로 만들기')); await until(() => dialog().textContent!.includes('아직 표가 없습니다')); await until(() => !button('실행').disabled); await click(button('실행')); await until(() => dialog().querySelector('.sql-tables')?.textContent!.includes('friends'));
  await click(button('이름 바꾸기')); await put(dialog().querySelector('input[type=text]')!, '내 친구'); await click(button('바꾸기')); await saved(list => list.some(base => base.title === '내 친구' && base.now?.includes('friends')));
  const input = dialog().querySelector<HTMLInputElement>('input[type=file]')!; const give = async (name: string, text: string) => { Object.defineProperty(input, 'files', { configurable: true, value: [{ name, size: text.length, text: async () => text }] }); await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); };
  await give('나쁜 파일.sql', 'SELEC 1;'); await until(() => dialog().querySelector('[role=alert]')?.textContent!.includes('나쁜 파일.sql')); await give('빈 파일.sql', 'SELECT 1;'); await until(() => dialog().querySelector('[role=alert]')?.textContent!.includes('표를 만드는 문장이 없습니다')); await idle();
  await give('영화.sql', "CREATE TABLE movies (id INTEGER PRIMARY KEY, title TEXT);\nINSERT INTO movies VALUES (1, '첫 영화');"); await until(() => dialog().querySelector('.sql-tables')?.textContent!.includes('movies1행')); expect(dialog().querySelector('select')!.selectedOptions[0].textContent).toBe('영화'); await click(button('title 넣기')); expect(query().value).toBe('title');
  await click(button('지우기')); await click(button('지우기', dialog().querySelector('[role=alertdialog]')!)); await saved(list => list.length === 2 && !list.some(base => base.title === '영화')); await until(() => dialog().querySelector('select')!.value === 'library');
});
it('전체 백업에 실습 자료를 넣고, 읽지 못하면 빼고 알린다', async () => {
  const zips: { extras?: { databases?: SqlBase[] } }[] = []; URL.revokeObjectURL = () => {}; URL.createObjectURL = blob => { void backup.importBackupZip(new File([blob as Blob], 'a.zip')).then(got => { zips.push(got as never); }); return 'blob:x'; };
  await open(createBase('내 자료', 'CREATE TABLE a (b);')); const backUp = async () => { await click(host.querySelector<HTMLElement>('button[title*="설정"], button[aria-label*="설정"]')!); await click(button('전체 백업 (ZIP)', host)); };
  await backUp(); await until(() => zips[0]?.extras); expect(zips[0].extras!.databases!.map(base => base.title)).toEqual(['내 자료']); vi.spyOn(db, 'loadBases').mockRejectedValue(new Error('읽기 실패')); await backUp(); await until(() => zips[1]?.extras); expect(zips[1].extras!.databases).toBeUndefined(); await until(() => host.textContent!.includes('SQL 실습 자료를 읽지 못해'));
  await click(button('설정 닫기', host)); await openFromHub(host, 'sql'); await until(() => dialog()?.textContent!.includes('저장한 자료를 읽지 못했습니다')); await until(() => dialog().querySelector('.sql-tables'));
});
