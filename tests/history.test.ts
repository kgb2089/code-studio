import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { countRows, diffLines, foldRows } from '../src/storage/history/lineDiff';
import { compareStates, day, historyKey, limits, nameVersion, readHistory, removeVersion, sizeOf, stateOf, takeVersion, thin, versionState, type FileState, type History, type VersionKind } from '../src/storage/history/records';
import { recoveryKey } from '../src/storage/recovery';
import type { FileNode } from '../src/types/ide';

const project = { id: 'p', createdAt: 1 }, start = new Date(2027, 0, 10, 12).getTime();
const file = (content: string, path = 'main.py', id = path): FileState => ({ id, path, content });
const take = (old: History | undefined, files: FileState[], at = start, kind: VersionKind = 'auto', note?: string) => { const next = takeVersion(old, project, files, kind, at, note); if ('reason' in next) throw new Error(next.reason); return next.history; };
const contents = (history: History) => history.versions.map(version => versionState(history, version).map(item => item.content).join('|'));

describe('버전 남기기', () => {
  it('바뀌지 않은 파일은 한 번만 저장하고 폴더까지 경로로 적는다', () => {
    const one = take(undefined, [file('가'), file('나', 'util.py')]), two = take(one, [file('다'), file('나', 'util.py')], start + 1); expect(two.texts).toEqual(['가', '나', '다']); expect(contents(two)).toEqual(['가|나', '다|나']); expect(two.count).toBe(2); expect(one.versions).toHaveLength(1);
    const node = (id: string, name: string, parentId: string | null, type: FileNode['type'] = 'file', projectId = 'p'): FileNode => ({ id, name, parentId, type, projectId, content: id, createdAt: 1, updatedAt: 1 });
    expect(stateOf('p', [node('b', 'z.py', null), node('f', 'src', null, 'folder'), node('a', 'a.py', 'f'), node('x', 'x.py', null, 'file', '다른')])).toEqual([{ id: 'a', path: 'src/a.py', content: 'a' }, { id: 'b', path: 'z.py', content: 'b' }]); expect(stateOf('p', [node('a', 'a.py', '없음')])[0].path).toBe('a.py');
  });
  it('마지막 버전과 같으면 남기지 않고, 직접 남길 때는 그 버전에 이름을 붙인다', () => {
    const one = take(undefined, [file('가')]); expect(takeVersion(one, project, [file('가')], 'auto', start)).toEqual({ reason: 'same' }); expect(takeVersion(undefined, project, [], 'manual', start)).toEqual({ reason: 'empty' });
    const named = take(one, [file('가')], start + 9, 'manual', ' 완성  본 '); expect(named.versions).toEqual([{ ...one.versions[0], kind: 'manual', note: '완성 본' }]); expect(takeVersion(named, project, [file('가')], 'manual', start, '완성 본')).toEqual({ reason: 'same' }); expect(takeVersion(named, project, [file('가')], 'manual', start)).toEqual({ reason: 'same' });
    expect(take(named, [file('가', 'other.py', 'main.py')]).versions).toHaveLength(2); expect(take(named, [file('나')], start - 999).versions[1].at).toBe(start);
  });
  it('하루가 지난 자동 버전은 날마다 하나만, 한 달이 지나면 지우고 직접 남긴 버전은 지킨다', () => {
    let history: History | undefined; const at = (days: number, hour: number) => new Date(2027, 0, 10 - days, hour).getTime();
    const add = (days: number, hour: number, kind: VersionKind = 'auto') => { history = take(history, [file(`${days}일 ${hour}시`)], at(days, hour), kind); };
    history = { version: 1, projectId: 'p', createdAt: 1, count: 0, versions: [], texts: [] }; add(40, 9, 'manual'); add(40, 10); add(31, 9); add(5, 9); add(5, 10, 'delete'); add(5, 11); add(5, 12); add(1, 13); add(0, 9); add(0, 10); add(0, 12);
    expect(contents(history!)).toEqual(['40일 9시', '5일 10시', '5일 12시', '1일 13시', '0일 9시', '0일 10시', '0일 12시']); expect(history!.texts).toHaveLength(7); expect(history!.count).toBe(11);
    expect(contents(thin(history!, start + 60 * day))).toEqual(['40일 9시', '0일 12시']);
  });
  it('개수와 용량을 넘으면 오래된 자동 버전부터 지운다', () => {
    let history: History | undefined; for (let i = 0; i < limits.auto + 5; i++) history = take(history, [file(`${i}`)], start + i); expect(history!.versions).toHaveLength(limits.auto); expect(contents(history!)[0]).toBe('5');
    const big = (letter: string) => [file(letter.repeat(700_000))]; let large = take(undefined, big('a'), start, 'manual'); large = take(large, big('b'), start + 1); large = take(large, big('c'), start + 2); expect(contents(large).map(text => text[0])).toEqual(['a', 'c']); expect(sizeOf(large)).toBeLessThan(limits.characters);
    large = take(large, big('d'), start + 3, 'manual'); expect(contents(large).map(text => text[0])).toEqual(['a', 'd']); expect(takeVersion(large, project, big('e'), 'auto', start + 4)).toEqual({ reason: 'large' }); expect(takeVersion(undefined, project, [file('x'.repeat(limits.characters))], 'manual', start)).toEqual({ reason: 'large' });
    let many: History | undefined; for (let i = 0; i < limits.manual; i++) many = take(many, [file(`${i}`)], start + i, 'manual'); expect(takeVersion(many, project, [file('더')], 'manual', start)).toEqual({ reason: 'full' }); expect(take(many, [file('더')], start + 99).versions).toHaveLength(limits.manual + 1);
  });
  it('이름을 붙이고 지우며, 번호를 다시 쓰지 않는다', () => {
    const two = take(take(undefined, [file('가')]), [file('나')], start + 1), named = nameVersion(two, 1, '처음'); expect(named).toMatchObject({ no: 1, history: { versions: [{ kind: 'manual', note: '처음' }, { kind: 'auto' }] } }); expect(nameVersion(two, 9, '')).toEqual({ reason: 'empty' });
    const removed = removeVersion(two, 2); expect(removed.texts).toEqual(['가']); expect(take(removed, [file('다')], start + 2).versions.map(version => version.no)).toEqual([1, 3]);
  });
  it('읽을 수 없는 버전만 빼고, 다른 프로젝트의 이력은 쓰지 않는다', () => {
    const good = take(take(undefined, [file('가')]), [file('나')], start + 1), copy = () => JSON.parse(JSON.stringify(good)); expect(readHistory(copy(), project)).toEqual(good); expect(readHistory(good, { id: 'p', createdAt: 2 })).toBeUndefined(); expect(readHistory(null, project)).toBeUndefined(); expect(readHistory({ ...good, texts: [1] }, project)).toBeUndefined();
    for (const damage of [(data: any) => { data.versions[0].files[0].text = 9; }, (data: any) => { data.versions[0].kind = '?'; }, (data: any) => { data.versions[0] = null; }, (data: any) => { data.versions[0].files = []; }]) { const data = copy(); damage(data); expect(readHistory(data, project)!.versions.map(version => version.no)).toEqual([2]); }
    expect(readHistory({ ...copy(), count: 0 }, project)!.count).toBe(2);
  });
});

describe('견주기', () => {
  it('고친 파일, 새 파일, 지운 파일과 옮긴 파일을 구분한다', () => {
    const before = [file('1', 'a.py', 'A'), file('2', 'b.py', 'B'), file('3', 'c.py', 'C'), file('4', 'd.py', 'D'), file('5', 'e.py', 'E')], after = [file('1', 'a.py', 'A'), file('9', 'b.py', 'B'), file('3', 'src/c.py', 'C'), file('4*', 'd.py', 'D2'), file('6', 'f.py', 'F')];
    expect(compareStates(before, after).map(({ kind, path, from, before, after }) => [kind, path, from, before, after])).toEqual([['changed', 'b.py', undefined, '2', '9'], ['changed', 'd.py', undefined, '4', '4*'], ['deleted', 'e.py', undefined, '5', ''], ['added', 'f.py', undefined, '', '6'], ['moved', 'src/c.py', 'c.py', '3', '3']]); expect(compareStates(before, before)).toEqual([]);
  });
  it('달라진 줄을 순서대로 놓고, 합치면 앞뒤 글이 그대로 나온다', () => {
    const show = (a: string, b: string) => diffLines(a, b).map(row => ({ same: ' ', removed: '-', added: '+' })[row.kind] + row.text).join('\n'); expect(show('a\nb\nc\n', 'a\nx\nc\nd')).toBe(' a\n-b\n+x\n c\n+d'); expect(show('if x:\n  y', 'if x:\n    y')).toBe(' if x:\n-  y\n+    y'); expect(diffLines('', '')).toEqual([]); expect(show('', 'a')).toBe('+a'); expect(show('a\r\nb', 'a\nb\n')).toBe(' a\n b');
    let seed = 7; const random = (n: number) => (seed = seed * 48271 % 2147483647) % n;
    for (let round = 0; round < 200; round++) { const make = () => Array.from({ length: random(12) }, () => 'abc'[random(3)]).join('\n'), a = make(), b = make(), rows = diffLines(a, b);
      expect(rows.filter(row => row.kind !== 'added').map(row => row.text).join('\n')).toBe(a); expect(rows.filter(row => row.kind !== 'removed').map(row => row.text).join('\n')).toBe(b); expect(rows.filter(row => row.before).map(row => row.before)).toEqual(a ? a.split('\n').map((_, i) => i + 1) : []); }
    const long = (letter: string) => Array.from({ length: 3000 }, (_, i) => letter + i).join('\n'); expect(countRows(diffLines(long('a'), long('b')))).toEqual({ added: 3000, removed: 3000 });
  });
  it('달라진 곳의 앞뒤만 보이고 건너뛴 줄의 수를 센다', () => {
    const lines = Array.from({ length: 30 }, (_, i) => `${i}`), { blocks, tail } = foldRows(diffLines(lines.join('\n'), lines.map((line, i) => i === 5 || i === 20 ? line + '*' : line).join('\n')));
    expect(blocks.map(block => [block.skipped, block.rows.length])).toEqual([[2, 8], [8, 8]]); expect(tail).toBe(6); expect(foldRows(diffLines('a', 'a'))).toEqual({ blocks: [], tail: 1 });
  });
});

describe('저장소', () => {
  let api: typeof import('../src/storage/db'), data: ReturnType<typeof createInitialData>;
  beforeEach(async () => {
    vi.resetModules(); vi.stubGlobal('indexedDB', new IDBFactory()); vi.spyOn(console, 'warn').mockImplementation(() => {}); const local = new Map<string, string>();
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => { local.set(key, value); }, removeItem: (key: string) => { local.delete(key); } } });
    api = await import('../src/storage/db'); data = createInitialData(); await api.replaceWorkspaceInDB(data.projects, data.files, DEFAULT_SETTINGS, data.session); await api.loadWorkspaceState();
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const add = (content: string, index = 0) => { const target = data.projects[index]; return api.changeHistory(target, old => { const next = takeVersion(old, target, [file(content)], 'auto', Date.now()); return 'history' in next ? next.history : undefined; }); };
  it('본문의 저장 시각과 복구 지점을 바꾸지 않고, 겹친 쓰기도 모두 남긴다', async () => {
    const db = await api.getDB(), saved = await db.get('meta', 'savedAt'), target = data.files.find(item => item.type === 'file')!; await api.saveRecoveryPoint(target, 'manual'); const point = await db.get('meta', recoveryKey(target.id));
    expect(await api.loadHistory(data.projects[0])).toBeUndefined(); expect(await Promise.all([add('가'), add('나'), add('다')])).toEqual([true, true, true]); expect(contents((await api.loadHistory(data.projects[0]))!)).toEqual(['가', '나', '다']); expect(await db.get('meta', 'savedAt')).toBe(saved); expect(await db.get('meta', recoveryKey(target.id))).toEqual(point);
  });
  it('쓰기가 실패하면 앞의 이력을 지키고, 없는 프로젝트에는 쓰지 않는다', async () => {
    await add('가'); vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new DOMException('한도 초과', 'QuotaExceededError'); }); expect(await add('나')).toBe(false); expect(contents((await api.loadHistory(data.projects[0]))!)).toEqual(['가']);
    expect(await api.changeHistory({ ...data.projects[0], id: '없음' }, () => { throw new Error('부르지 않는다'); })).toBe(false); expect(await api.changeHistory({ ...data.projects[0], createdAt: 5 }, () => { throw new Error('부르지 않는다'); })).toBe(false);
  });
  it('프로젝트를 지우면 함께 지우고, 전체 복원 뒤에는 남은 프로젝트의 이력만 지킨다', async () => {
    const db = await api.getDB(); await add('가'); await add('나', 1); await api.deleteProjectFromDB(data.projects[1].id); expect(await db.get('meta', historyKey(data.projects[1].id))).toBeUndefined(); expect(await db.get('meta', historyKey(data.projects[0].id))).toBeDefined();
    await api.replaceWorkspaceInDB(data.projects.slice(0, 1), data.files, DEFAULT_SETTINGS, data.session); expect(contents((await api.loadHistory(data.projects[0]))!)).toEqual(['가']); await api.replaceWorkspaceInDB([{ ...data.projects[0], id: '새것' }], [], DEFAULT_SETTINGS, data.session); expect((await db.getAllKeys('meta')).filter(key => key.startsWith('history:'))).toEqual([]);
  });
});
