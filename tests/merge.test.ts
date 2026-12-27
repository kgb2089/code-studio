import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DailyLog } from '../src/learning/daily';
import type { ExamBook, ExamResult } from '../src/learning/exam/records';
import type { GrammarBook } from '../src/learning/grammar/records';
import type { OwnProblem } from '../src/learning/own/records';
import type { Notebook } from '../src/learning/review';
import { problemOfFile } from '../src/learning/problemSolve';
import { createBase } from '../src/sql/bases';
import { importBackupZip, parseWorkspace, serializeBackup, type FullBackup } from '../src/storage/backup';
import * as api from '../src/storage/db';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { Choice } from '../src/storage/merge/files';
import { mergeWorkspace, type MergeSide } from '../src/storage/merge/plan';
import { mergeAnswers, mergeCases, mergeDaily, mergeExams, mergeNotebook, mergeOwn, mergeProgress } from '../src/storage/merge/records';
import { getRelativePath } from '../src/storage/projectPaths';
import { createBook } from '../src/textbook/records';
import type { FileNode, Project, WorkspaceSession } from '../src/types/ide';

const layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
type Mine = MergeSide & { session: WorkspaceSession };
const project = (id: string, name = id): Project => ({ id, name, isExample: false, createdAt: 1, updatedAt: 1 });
const session = (more: Partial<WorkspaceSession> = {}): WorkspaceSession => ({ activeProjectId: 'p', activeFileId: null, openFileIds: [], recentFileIds: [], language: 'python', stdin: '', testCases: [], ...more } as WorkspaceSession);
/** 경로와 내용으로 작업 공간을 만든다. 폴더는 경로에서 만든다. */
function side(prefix: string, entries: Record<string, string | [text: string, updatedAt: number, id?: string]>, more: Partial<MergeSide> = {}): Mine {
  const files: FileNode[] = [];
  for (const [path, value] of Object.entries(entries)) {
    const [text, at, id] = typeof value === 'string' ? [value, 10] as const : value, parts = path.split('/'); let parentId: string | null = null;
    parts.forEach((name, i) => {
      const last = i === parts.length - 1, folder: boolean = !last || path.endsWith('/'); if (!name) return;
      let node = files.find(file => file.parentId === parentId && file.name === name);
      if (!node) { node = { id: last && id ? id : `${prefix}-${files.length}`, projectId: 'p', parentId, name, type: folder ? 'folder' : 'file', content: last ? text : '', createdAt: 1, updatedAt: at }; files.push(node); }
      parentId = node.id;
    });
  }
  return { projects: [project('p', '연습')], files, session: session(), textbooks: [], databases: [], ...more } as Mine;
}
const shown = ({ projects, files }: { projects: Project[]; files: FileNode[] }) => Object.fromEntries(files.map(file => [`${projects.find(item => item.id === file.projectId)!.name}:${getRelativePath(file.id, files)}${file.type === 'folder' ? '/' : ''}`, file.type === 'folder' ? '' : file.content]).sort());
const again = (mine: Mine, merged: ReturnType<typeof mergeWorkspace>): Mine => ({ projects: merged.projects, files: merged.files, session: merged.session, textbooks: merged.textbooks ?? mine.textbooks, databases: merged.databases ?? mine.databases });
const only = (merged: ReturnType<typeof mergeWorkspace>, choice: Choice) => Object.fromEntries(merged.differences.map(item => [item.key, choice]));

describe('파일 합치기', () => {
  it('한쪽에만 있는 것은 더하고, 같은 것은 그대로 두고, 다른 것은 나중에 고친 쪽을 제안한다', () => {
    const mine = side('m', { 'a.py': 'same', '정렬/b.py': ['old', 10], 'c.py': ['new', 30], 'only.py': 'mine' }), theirs = side('t', { 'a.py': 'same', '정렬/b.py': ['newer', 20], 'c.py': ['older', 20], '정렬/힙/d.c': 'add', '빈 폴더/': '' });
    const merged = mergeWorkspace(mine, theirs, {}, 100);
    expect(shown(merged)).toEqual({ '연습:a.py': 'same', '연습:only.py': 'mine', '연습:c.py': 'new', '연습:정렬/': '', '연습:정렬/b.py': 'newer', '연습:정렬/힙/': '', '연습:정렬/힙/d.c': 'add', '연습:빈 폴더/': '' });
    expect(merged.differences.map(item => [item.title, item.suggest])).toEqual([['정렬/b.py', 'theirs'], ['c.py', 'mine']]); expect(merged.added.map(item => item.title)).toEqual(['정렬/힙/d.c']);
    // 고친 파일의 번호는 이 기기의 것이다. 열어 둔 탭이 그대로 이어진다.
    expect(merged.files.find(file => file.name === 'b.py')!.id).toBe(mine.files.find(file => file.name === 'b.py')!.id); expect(new Set(merged.files.map(file => file.id)).size).toBe(merged.files.length);
    expect([...merged.touched]).toEqual(['p']); expect(merged.dropped.get('p')).toEqual([{ id: mine.files.find(file => file.name === 'c.py')!.id, path: 'c.py', content: 'older' }]);
  });
  it('고른 대로 쓰고, 둘 다 두면 이름을 바꾸고, 빼기로 한 것은 넣지 않는다', () => {
    const mine = side('m', { 'a.py': ['mine', 10], 'b.py': ['mine', 10] }), theirs = side('t', { 'a.py': ['theirs', 20], 'b.py': ['theirs', 20], 'gone.py': 'x' }), plan = mergeWorkspace(mine, theirs), [a, b] = plan.differences;
    const merged = mergeWorkspace(mine, theirs, { [a.key]: 'mine', [b.key]: 'both', [plan.added[0].key]: 'skip' }); expect(shown(merged)).toEqual({ '연습:a.py': 'mine', '연습:b (백업).py': 'theirs', '연습:b.py': 'mine' });
    // 둘 다 두기로 한 파일을 다시 합쳐도 사본이 늘지 않는다. 이름이 겹치면 번호를 붙인다.
    const twice = mergeWorkspace(again(mine, merged), theirs, { [b.key]: 'both', [plan.added[0].key]: 'skip' }); expect(shown(twice)).toEqual(shown(merged));
    const third = mergeWorkspace(again(mine, merged), side('u', { 'b.py': ['third', 5] }), { 'file:p/u-0': 'both' }); expect(shown(third)).toMatchObject({ '연습:b (백업 2).py': 'third' });
  });
  it('새로 설치한 기기의 고치지 않은 기본 파일은 고친 파일을 이기지 않는다', () => {
    const fresh = createInitialData(), used = createInitialData(), at = Date.now();
    fresh.files = fresh.files.map(file => ({ ...file, createdAt: at + 9000, updatedAt: at + 9000 })); used.files = used.files.map(file => file.id === 'file-user-main-py' ? { ...file, content: 'print("내 코드")', updatedAt: at + 50 } : file);
    const apart = { textbooks: [], databases: [] }, forward = mergeWorkspace({ ...fresh, ...apart }, { ...used, ...apart }), back = mergeWorkspace({ ...used, ...apart }, { ...fresh, ...apart });
    for (const merged of [forward, back]) { expect(merged.differences).toHaveLength(1); expect(merged.files.find(file => file.id === 'file-user-main-py')!.content).toBe('print("내 코드")'); expect(merged.files).toHaveLength(used.files.length); expect(merged.projects).toHaveLength(2); }
  });
  it('이름이나 자리를 바꾼 파일은 하나로 보고, 파일과 폴더의 이름이 겹쳐도 잃지 않는다', () => {
    const mine = side('m', { 'old.py': ['code', 10, 'same'], 'x.py': 'file', '자료': 'text' }), theirs = side('t', { '정리/new.py': ['code', 20, 'same'], 'x.py/in.py': 'inside', '자료/a.py': 'a' });
    const merged = mergeWorkspace(mine, theirs); expect(shown(merged)).toEqual({ '연습:정리/': '', '연습:정리/new.py': 'code', '연습:x.py': 'file', '연습:x.py (백업)/': '', '연습:x.py (백업)/in.py': 'inside', '연습:자료': 'text', '연습:자료 (백업)/': '', '연습:자료 (백업)/a.py': 'a' });
    expect(merged.differences).toMatchObject([{ title: 'old.py', mine: 'old.py', theirs: '정리/new.py', both: false }]); expect(shown(mergeWorkspace(mine, theirs, only(merged, 'mine')))).toHaveProperty('연습:old.py');
    // 자모가 풀린 이름도 같은 파일이다.
    expect(mergeWorkspace(side('m', { '합계.py': 'x' }), side('t', { ['합계.py'.normalize('NFD')]: 'x' })).nothing).toBe(true);
    // 백업에 이 기기의 경로도 따로 있으면 다른 파일이다.
    const split = mergeWorkspace(side('m', { 'a.py': ['1', 10, 'same'] }), side('t', { 'b.py': ['2', 20, 'same'], 'a.py': ['1', 10, 'other'] })); expect(shown(split)).toEqual({ '연습:a.py': '1', '연습:b.py': '2' }); expect(new Set(split.files.map(file => file.id)).size).toBe(2);
  });
  it('프로젝트는 번호나 하나뿐인 이름으로 찾고, 없으면 통째로 더한다', () => {
    const mine = side('m', { 'a.py': 'a' }), theirs = side('t', { 'b.py': 'b' }); theirs.projects = [project('q', '연습'), project('r', '새 과제')]; theirs.files = [...theirs.files.map(file => ({ ...file, projectId: 'q' })), { ...theirs.files[0], id: 'm-0', projectId: 'r', name: 'c.py' }];
    const merged = mergeWorkspace(mine, theirs); expect(shown(merged)).toEqual({ '연습:a.py': 'a', '연습:b.py': 'b', '새 과제:c.py': 'b' }); expect(new Set(merged.files.map(file => file.id)).size).toBe(3); expect(merged.added.map(item => item.title)).toEqual(['b.py', '새 과제 · 파일 1개']);
    expect(shown(mergeWorkspace(mine, theirs, { 'project:r': 'skip' }))).toEqual({ '연습:a.py': 'a', '연습:b.py': 'b' });
    const named = side('t', {}); named.projects = [{ ...project('p', '바꾼 이름'), updatedAt: 9 }]; const renamed = mergeWorkspace(mine, named); expect(renamed.projects[0].name).toBe('바꾼 이름'); expect(mergeWorkspace(mine, named, only(renamed, 'mine')).projects[0].name).toBe('연습');
    // 같은 이름이 둘이면 짐작하지 않는다.
    const twin = side('m', {}); twin.projects = [project('a', '연습'), project('b', '연습')]; expect(mergeWorkspace(twin, theirs).projects).toHaveLength(4);
  });
});

const record = (tries: number, wrong: number, last: 'right' | 'wrong', at: number, solvedAt?: number) => ({ tries, wrong, last, at, ...(solvedAt ? { solvedAt } : {}) }) as GrammarBook['answers'][string];
const result = (no: number, startedAt: number): ExamResult => ({ no, startedAt, minutes: 30, usedMs: 1000, timeUp: false, pauses: 0, language: 'python', items: [{ id: 'CS-101', passed: 1, total: 1 }] });
const own = (id: string, createdAt: number, title: string, statement = '합을 구하세요.', updatedAt = createdAt): OwnProblem => ({ id, createdAt, updatedAt, title, level: '기초', statement, input: '', output: '', samples: [{ label: '', input: '1', output: '1' }], hidden: [], hint: '', answers: {} } as unknown as OwnProblem);

describe('학습 기록 합치기', () => {
  it('진도와 일별 기록은 완료를 모으고, 이 기기의 목표를 지킨다', () => {
    const topic = (step: number, updatedAt: number, completed: object) => ({ input: '1,2', step, language: 'python', updatedAt, completed }), progress = mergeProgress({ version: 1, lastTopicId: 'a', topics: { a: topic(1, 10, { steps: 5 }) } } as never, { version: 1, lastTopicId: 'b', topics: { a: topic(7, 20, { steps: 3, code: 9 }), b: topic(0, 1, {}) } } as never)!;
    expect(progress).toEqual({ version: 1, lastTopicId: 'a', topics: { a: topic(7, 20, { steps: 3, code: 9 }), b: topic(0, 1, {}) } });
    const day = (completed: string[], memory: number) => ({ completed, predictions: { memory } }), mine: DailyLog = { version: 1, goals: { '2026-12-01': 5 }, days: { '2026-12-01': day(['x'], 3) } }, theirs: DailyLog = { version: 1, goals: { '2026-12-10': 2 }, days: { '2026-12-01': day(['x', 'y'], 2), '2026-12-02': day([], 1) } };
    expect(mergeDaily(mine, theirs)).toEqual({ version: 1, goals: { '2026-12-01': 5 }, days: { '2026-12-01': day(['x', 'y'], 3), '2026-12-02': day([], 1) } }); expect(mergeDaily({ ...mine, goals: {} }, theirs)!.goals).toEqual(theirs.goals); expect(mergeDaily(undefined, theirs)).toBe(theirs);
  });
  it('문제 기록은 나중 결과를 쓰고 횟수를 더하지 않는다', () => {
    const book = (answers: GrammarBook['answers'], read = {}): GrammarBook => ({ version: 1, read, answers });
    const merged = mergeAnswers(book({ a: record(3, 3, 'wrong', 30), b: record(1, 0, 'right', 5, 5) }, { t: 9 }), book({ a: record(2, 1, 'right', 20, 20), b: record(4, 2, 'wrong', 9, 7), c: record(1, 1, 'wrong', 1) }, { t: 4, u: 2 }))!;
    expect(merged).toEqual({ version: 1, read: { t: 4, u: 2 }, answers: { a: record(4, 3, 'wrong', 30, 20), b: record(4, 2, 'wrong', 9, 5), c: record(1, 1, 'wrong', 1) } });
    const problem = ([n]: number[]) => ({ lang: 'python', kind: 'factorial', n }), entry = (values: number[], count: number, wrongAt: number, solvedAt?: number) => ({ problem: problem(values), answers: ['1'], missed: [true], count, wrongAt, ...(solvedAt ? { solvedAt } : {}) }), notes = (entries: unknown[]) => ({ version: 1, entries }) as unknown as Notebook;
    const mine = notes([entry([1], 5, 10)]), both = mergeNotebook(mine, notes([entry([1], 2, 8, 20), entry([2], 1, 30)]))!; expect(both.entries.map(item => [item.count, item.wrongAt, item.solvedAt])).toEqual(expect.arrayContaining([[5, 8, 20]])); expect(mergeNotebook(mine, mine)).toBe(mine);
  });
  it('시험은 시작한 때로 구분하고, 겹친 번호를 바꾸고, 치르는 중인 시험을 지킨다', () => {
    const current = { no: 3 } as ExamBook['current'], mine: ExamBook = { version: 1, count: 3, current, results: [result(2, 20), result(1, 10)] }, theirs: ExamBook = { version: 1, count: 2, results: [result(2, 25), result(1, 10)] };
    const merged = mergeExams(mine, theirs)!; expect(merged.results.map(item => [item.no, item.startedAt])).toEqual([[4, 25], [2, 20], [1, 10]]); expect(merged).toMatchObject({ count: 4, current }); expect(mergeExams(merged, theirs)).toEqual(merged);
    const many = (from: number): ExamBook => ({ version: 1, count: 50, results: Array.from({ length: 50 }, (_, i) => result(50 - i, from + 1000 - i * 2)) }), full = mergeExams(many(0), many(1))!; expect(full.results).toHaveLength(50); expect(new Set(full.results.map(item => item.no)).size).toBe(50); expect(mergeExams(full, many(1))).toEqual(full);
  });
  it('따로 만든 내 문제에는 새 번호를 붙이고 풀이 파일도 따라간다', () => {
    const mine = side('m', { 'MY-0001.py': 'mine', 'a.py': 'a' }), theirs = side('t', { 'MY-0001.py': 'theirs', 'MY-0001_다른풀이.py': 'second', 'MY-0002.c': 'two' });
    mine.session.ownProblems = { version: 1, count: 1, problems: [own('MY-0001', 5, '내 것')] }; theirs.session.ownProblems = { version: 1, count: 2, problems: [own('MY-0001', 6, '저쪽 것'), own('MY-0002', 7, '둘째')] };
    const merged = mergeWorkspace(mine, theirs), book = merged.session.ownProblems!; expect(book.problems.map(item => [item.id, item.title])).toEqual([['MY-0001', '내 것'], ['MY-0003', '저쪽 것'], ['MY-0002', '둘째']]); expect(book.count).toBe(3); expect(merged.differences).toEqual([]);
    expect(shown(merged)).toEqual({ '연습:MY-0001.py': 'mine', '연습:MY-0002.c': 'two', '연습:MY-0003.py': 'theirs', '연습:MY-0003_다른풀이.py': 'second', '연습:a.py': 'a' }); expect(problemOfFile('MY-0003.py', book.problems)!.problem.title).toBe('저쪽 것');
    expect(mergeWorkspace(again(mine, merged), theirs).nothing).toBe(true);
    // 반대편에서 다시 합쳐도 문제와 풀이가 어긋나지 않는다.
    const home = mergeWorkspace(theirs, again(mine, merged)); for (const [title, text] of [['내 것', 'mine'], ['저쪽 것', 'theirs'], ['둘째', 'two']]) { const id = home.session.ownProblems!.problems.find(item => item.title === title)!.id; expect(home.files.find(file => file.name.startsWith(id + '.'))!.content).toBe(text); } expect(home.session.ownProblems!.problems).toHaveLength(3);
    const edited = mergeOwn({ version: 1, count: 1, problems: [own('MY-0001', 5, '문제')] }, { version: 1, count: 1, problems: [own('MY-0001', 5, '문제', '곱을 구하세요.', 9)] }, (_, other) => other, 50); expect(edited.differences).toMatchObject([{ suggest: 'theirs' }]); expect(edited.book!.problems[0].statement).toBe('곱을 구하세요.');
    const full = mergeOwn({ version: 1, count: 100, problems: Array.from({ length: 100 }, (_, i) => own(`MY-${String(i + 1).padStart(4, '0')}`, 100 + i, '문제 ' + i)) }, { version: 1, count: 1, problems: [own('MY-0001', 5, '넘침')] }, (_, other) => other, 50); expect(full.book!.problems).toHaveLength(100); expect(full.notes[0]).toContain('넘침'); expect(full.renamed.size).toBe(0);
  });
  it('테스트 케이스와 SQL의 보관한 질의는 같은 것을 한 번만 둔다', () => {
    const test = (id: string, input: string) => ({ id, name: '예시', input, expectedOutput: '1' }); expect(mergeCases([test('1', 'a')], [test('1', 'b'), test('2', 'a')], () => 'new').map(item => [item.id, item.input])).toEqual([['1', 'a'], ['new', 'b']]);
    const base = { ...createBase('가게', 'CREATE TABLE a(x);', 5), saved: [{ id: 's', name: '하나', sql: 'SELECT 1' }] }, other = { ...base, saved: [{ id: 's', name: '둘', sql: 'SELECT 2' }, { id: 'r', name: '하나', sql: 'SELECT 1' }] }, merged = mergeWorkspace(side('m', {}, { databases: [base] as never }), side('t', {}, { databases: [other] as never }));
    expect(merged.databases![0].saved.map(item => item.sql)).toEqual(['SELECT 1', 'SELECT 2']); expect(new Set(merged.databases![0].saved.map(item => item.id)).size).toBe(2); expect(merged.nothing).toBe(false);
  });
  it('교재와 데이터베이스가 다르면 고르고, 둘 다 두면 새 이름을 붙인다', () => {
    const book = { ...createBook('정리', 5), blocks: [{ id: 'b', type: 'text' as const, text: '이 기기' }] }, theirBook = { ...book, updatedAt: 9, blocks: [{ id: 'b', type: 'text' as const, text: '백업' }] }, base = createBase('가게', 'CREATE TABLE a(x);', 5), theirBase = { ...base, script: 'CREATE TABLE b(y);', updatedAt: 9 };
    const mine = side('m', {}, { textbooks: [book], databases: [base] }), theirs = side('t', {}, { textbooks: [theirBook, createBook('새 교재', 6)], databases: [theirBase] }), merged = mergeWorkspace(mine, theirs, {}, 50);
    expect(merged.textbooks!.map(item => item.title)).toEqual(['정리', '새 교재']); expect(merged.textbooks![0]).toEqual(theirBook); expect(merged.databases![0].script).toBe(theirBase.script); expect(merged.differences[0]).toMatchObject({ mine: '정리\n\n이 기기', theirs: '정리\n\n백업' });
    const both = mergeWorkspace(mine, theirs, only(merged, 'both'), 50); expect(both.textbooks!.map(item => item.title)).toEqual(['정리', '정리 (백업)', '새 교재']); expect(both.textbooks![0].blocks).toEqual(book.blocks); expect(both.databases!.map(item => item.title)).toEqual(['가게', '가게 (백업)']); expect(new Set(both.textbooks!.map(item => item.id)).size).toBe(3);
    const twice = mergeWorkspace(again(mine, both), theirs, only(merged, 'both'), 60); expect(twice.textbooks?.length ?? 3).toBe(3); expect(twice.databases?.length ?? 2).toBe(2);
  });
});

it('두 기기를 차례로 합치면 고른 것이 뒤집히지 않고 같아진다', () => {
  const pad = side('i', { 'a.py': ['iPad', 90], 'b.py': ['iPad', 10], 'pad.py': 'pad' }), mac = side('m', { 'a.py': ['Mac', 20], 'b.py': ['Mac', 10], 'mac.py': 'mac' });
  // Mac에서 더 오래된 Mac 쪽 파일을 일부러 골랐다.
  const onMac = mergeWorkspace(mac, pad, { 'file:p/i-0': 'mine', 'file:p/i-1': 'both' }, 200), onPad = mergeWorkspace(pad, again(mac, onMac), {}, 300);
  expect(shown(onMac)).toEqual({ '연습:a.py': 'Mac', '연습:b.py': 'Mac', '연습:b (백업).py': 'iPad', '연습:mac.py': 'mac', '연습:pad.py': 'pad' }); expect(shown(onPad)).toEqual(shown(onMac)); expect(mergeWorkspace(again(mac, onMac), again(pad, onPad)).nothing).toBe(true);
});

const names = ['first', 'stage43', 'stage60', 'stage81', 'stage84', 'stage87'];
const load = async (name: string) => await importBackupZip(new File([readFileSync(new URL(`./fixtures/backups/${name}.zip`, import.meta.url))], name + '.zip')) as FullBackup;
const from = ({ projects, files, extras }: FullBackup): MergeSide => ({ projects, files, session: extras?.session, textbooks: extras?.textbooks ?? [], databases: extras?.databases ?? [] });
describe('배포했던 앱의 백업과 합치기', () => {
  it.each(names)('%s를 다른 모든 백업에 합쳐도 잃는 것이 없고, 다시 백업해 읽을 수 있다', async name => {
    const theirs = from(await load(name));
    for (const other of names) {
      const full = await load(other), mine: Mine = { ...from(full), session: full.extras?.session ?? createInitialData().session }, merged = mergeWorkspace(mine, theirs), texts = new Set(merged.files.map(file => file.content)), lost = [...merged.dropped.values()].flat().map(file => file.content);
      // 합친 결과, 고르지 않은 백업 내용, 바뀌기 전의 이 기기 내용을 더하면 양쪽 파일이 모두 있다.
      for (const file of theirs.files) expect(texts.has(file.content) || lost.includes(file.content), other + file.name).toBe(true);
      const changed = new Set(merged.differences.map(item => item.mine)); for (const file of mine.files) expect(texts.has(file.content) || changed.has(file.content), other + file.name).toBe(true);
      // 저장하기 전에 거치는 엄격한 검사를 통과한다.
      const extras = { settings: DEFAULT_SETTINGS, layout, session: { ...merged.session, learningProgress: merged.session.learningProgress ?? { version: 1 as const, topics: {} }, testCases: merged.session.testCases ?? [] }, textbooks: merged.textbooks ?? mine.textbooks, databases: merged.databases ?? mine.databases }, back = parseWorkspace(serializeBackup(merged.projects, merged.files, extras as never));
      expect(back.files).toEqual(merged.files); expect(back.extras!.session.grammar).toEqual(merged.session.grammar); expect(back.extras!.session.sql).toEqual(merged.session.sql); expect(back.extras!.session.notebook ?? undefined).toEqual(merged.session.notebook); expect(back.extras!.session.ownProblems?.problems).toEqual(merged.session.ownProblems?.problems);
      const twice = mergeWorkspace(again(mine, merged), theirs); expect(twice.added, other).toEqual([]); expect(twice.records, other).toEqual([]); expect(shown(twice)).toEqual(shown(merged)); if (name === other) expect(merged.nothing).toBe(true);
    }
  });
});

it('합치기 전 사본에는 비어 있던 교재와 SQL 자료도 비어 있었다고 남는다', async () => {
  const { projects, files, session: start } = createInitialData(), extras = { settings: DEFAULT_SETTINGS, layout, session: { ...start, learningProgress: { version: 1, topics: {} }, testCases: [] } } as never, raw = serializeBackup(projects, files, extras);
  await api.replaceWorkspaceInDB(projects, files, DEFAULT_SETTINGS, start, layout, raw, [createBook('들어온 교재', 5)], [createBase('들어온 자료', '', 5)]); const before = parseWorkspace((await api.readBeforeRestore())!).extras!; expect(before.textbooks).toEqual([]); expect(before.databases).toEqual([]);
  await api.replaceWorkspaceInDB(projects, files, DEFAULT_SETTINGS, start, layout, raw, before.textbooks, before.databases); expect(await api.loadBooks()).toEqual([]); expect(await api.loadBases()).toEqual([]);
});
