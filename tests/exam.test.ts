import { describe, expect, it } from 'vitest';
import { drawProblems, examPresets, examProblems, problemsOf, topicsIn, totalOf } from '../src/learning/exam/draw';
import { gradeExamProblem, isBlank, testCount, type RunSnippets } from '../src/learning/exam/grade';
import { dropExam, emptyExams, examFileName, gradeItem, handIn, isPaused, maxResults, pauseExam, portableExams, readExams, remaining, restoreExams, resumeExam, solved, startExam, topicOf, topicScores, weakTopics, type ExamBook, type ExamItem } from '../src/learning/exam/records';
import { modelAnswer } from '../src/learning/modelAnswers';
import { levels } from '../src/learning/problemBank';
import { problemOfFile, starterCode } from '../src/learning/problemSolve';
import { topicPacks } from '../src/learning/topicProblems';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import type { ExecutionResult } from '../src/types/ide';
import { runInput, useInputEngines } from './fixtures/inputRunner';
import { random } from './fixtures/labRunner';

useInputEngines();
const minute = 60000, begin = 1_800_000_000_000;
const item = (id: string, passed = 7, total = 7, more: Partial<ExamItem> = {}): ExamItem => ({ id, passed, total, ...more });
const started = (ids = ['DS-0101', 'AL-1201']) => startExam(undefined, ids, 40, 'python', begin);
const finish = (book: ExamBook | undefined, items: ExamItem[], at = begin + 10 * minute) => items.reduce((now, value) => gradeItem(now, now!.count, value), handIn(book, book!.count, {}, at));

describe('시험의 시간', () => {
  it('앱을 닫아도 흐르고, 멈추면 남은 시간을 지킨다', () => {
    const book = started(), sheet = book.current!;
    expect(remaining(sheet, begin)).toBe(40 * minute); expect(remaining(sheet, begin + 15 * minute)).toBe(25 * minute); expect(remaining(sheet, begin + 99 * minute)).toBe(0);
    expect(remaining(sheet, begin - 99 * minute)).toBe(40 * minute);
    const paused = pauseExam(book, 1, begin + 10 * minute)!;
    expect(isPaused(paused.current!)).toBe(true); expect(remaining(paused.current!, begin + 999 * minute)).toBe(30 * minute);
    expect(pauseExam(paused, 1, begin + 20 * minute)).toEqual(paused);
    const again = resumeExam(paused, 1, begin + 100 * minute)!;
    expect(remaining(again.current!, begin + 105 * minute)).toBe(25 * minute); expect(again.current!.pauses).toBe(1); expect(resumeExam(again, 1)).toEqual(again);
    expect(pauseExam(book, 1, begin + 50 * minute)!.current!.pauses).toBe(0); expect(pauseExam(book, 2)).toBe(book); expect(pauseExam(undefined, 1)).toBeUndefined();
  });
  it('제출한 때와 시간이 끝난 때를 구분하고 코드를 한 번만 거둔다', () => {
    const early = handIn(started(), 1, { 'DS-0101': 'a' }, begin + 12 * minute)!.current!;
    expect(early.handed).toEqual({ at: begin + 12 * minute, usedMs: 12 * minute, timeUp: false, codes: { 'DS-0101': 'a' } }); expect(early.endsAt).toBeUndefined(); expect(remaining(early)).toBe(0);
    const late = handIn(started(), 1, {}, begin + 500 * minute)!;
    expect(late.current!.handed).toMatchObject({ at: begin + 40 * minute, usedMs: 40 * minute, timeUp: true });
    expect(handIn(late, 1, { 'DS-0101': 'b' })).toEqual(late); expect(pauseExam(late, 1)).toEqual(late);
    const paused = handIn(pauseExam(started(), 1, begin + 5 * minute), 1, {}, begin + 90 * minute)!;
    expect(paused.current!.handed).toMatchObject({ usedMs: 5 * minute, timeUp: false });
  });
});

describe('결과와 약한 분야', () => {
  it('마지막 문제까지 채점하면 결과가 되고, 번호는 다시 쓰지 않는다', () => {
    let book: ExamBook | undefined = started();
    expect(gradeItem(book, 1, item('DS-0101'))).toBe(book);
    book = handIn(book, 1, {}, begin + minute);
    book = gradeItem(book, 1, item('DS-0101')); expect(book!.current!.graded).toHaveLength(1); expect(gradeItem(book, 1, item('DS-0101', 0))).toBe(book);
    book = gradeItem(book, 1, item('AL-1201', 3, 7, { trouble: 'output' }));
    expect(book).toMatchObject({ count: 1, results: [{ no: 1, usedMs: minute, items: [{ id: 'DS-0101' }, { id: 'AL-1201' }] }] }); expect(book!.current).toBeUndefined();
    const next = startExam(book, ['CS-101'], 20, 'c'); expect(next.current!.no).toBe(2); expect(dropExam(next, 2)).toEqual({ ...book, count: 2 }); expect(dropExam(next, 1)).toBe(next);
    let many: ExamBook | undefined = emptyExams; for (let i = 0; i < maxResults + 3; i++) many = finish(startExam(many, ['CS-101'], 20, 'c', begin), [item('CS-101')]);
    expect(many!.results).toHaveLength(maxResults); expect(many!.results[0].no).toBe(maxResults + 3);
  });
  it('같은 문제는 나중 결과만 세고 많이 틀린 주제부터 놓는다', () => {
    let book: ExamBook | undefined = finish(started(['DS-0101', 'AL-1201', 'AL-1202', 'CS-101']), [item('DS-0101', 2), item('AL-1201', 0, 7, { empty: true }), item('AL-1202'), item('CS-101')]);
    expect(topicOf('CS-101')).toBe('ds-array'); expect(weakTopics(book!.results)).toEqual([{ topicId: 'ds-array', tried: 2, missed: 1 }, { topicId: 'algo-dijkstra', tried: 2, missed: 1 }]);
    book = finish(startExam(book, ['DS-0101'], 20, 'python', begin), [item('DS-0101')]);
    expect(weakTopics(book!.results).map(score => score.topicId)).toEqual(['algo-dijkstra']); expect(topicScores(book!.results)).toHaveLength(2);
    expect([solved(item('a')), solved(item('a', 6)), solved(item('a', 0, 7, { empty: true }))]).toEqual([true, false, false]);
  });
});

describe('문제 고르기', () => {
  it('난이도별 수를 지키고 주제가 겹치지 않으며 처음 보는 문제를 먼저 쓴다', async () => {
    const pool = await problemsOf(topicsIn('all', [], [])); expect(pool).toHaveLength(340);
    for (let seed = 1; seed <= 60; seed++) for (const { mix } of examPresets) {
      const next = random(seed), chosen = drawProblems(pool, mix, new Set(), () => next(1000) / 1000)!;
      expect(levels.map(level => chosen.filter(problem => problem.level === level).length)).toEqual(levels.map(level => mix[level]));
      expect(new Set(chosen.map(problem => problem.topicId)).size).toBe(totalOf(mix)); expect(chosen.map(problem => levels.indexOf(problem.level))).toEqual([...chosen.map(problem => levels.indexOf(problem.level))].sort());
    }
    const easy = pool.filter(problem => problem.level === '입문'), left = easy[40];
    expect(drawProblems(pool, { 입문: 1, 기초: 0, 중급: 0 }, new Set(easy.filter(problem => problem !== left).map(problem => problem.id)))).toEqual([left]);
    const one = await problemsOf(['algo-dfs']); expect(drawProblems(one, { 입문: 3, 기초: 4, 중급: 1 }, new Set())).toHaveLength(8);
    expect(drawProblems(one, { 입문: 4, 기초: 0, 중급: 0 }, new Set())).toBeUndefined(); expect(drawProblems(one, { 입문: 0, 기초: 0, 중급: 0 }, new Set())).toBeUndefined(); expect(drawProblems(pool, { 입문: 3, 기초: 3, 중급: 3 }, new Set())).toBeUndefined();
  });
  it('범위를 나누고 번호로 문제를 다시 찾는다', async () => {
    expect([topicsIn('all', [], []), topicsIn('data-structure', [], []), topicsIn('algorithm', [], [])].map(list => list.length)).toEqual([34, 14, 20]);
    expect(topicsIn('weak', ['algo-dp', 'x'], [])).toEqual(['algo-dp']); expect(topicsIn('pick', [], ['ds-heap', 'ds-stack'])).toEqual(['ds-stack', 'ds-heap']);
    expect((await examProblems(['AL-1201', 'CS-101', 'DS-0101'])).map(problem => problem.id)).toEqual(['AL-1201', 'CS-101', 'DS-0101']); await expect(examProblems(['AL-1299'])).rejects.toThrow('AL-1299');
    for (const id of Object.keys(topicPacks)) expect(topicOf(topicPacks[id].code + '01')).toBe(id);
    expect(problemOfFile(examFileName('AL-1201', 12, 'python'))).toMatchObject({ problem: { id: 'AL-1201' }, language: 'python' }); expect(examFileName('CS-101', 3, 'c')).toBe('CS-101_exam3.c');
  });
});

describe('실제 엔진으로 채점', () => {
  const run: RunSnippets = async (language, snippets, until) => {
    const results: ExecutionResult[] = [];
    for (const [i, { code, stdin }] of snippets.entries()) { const result = await runInput(language, code, stdin); results.push(result); if (until?.(result, i)) break; }
    return results;
  };
  it.each(['python', 'c'] as const)('%s · 맞은 풀이, 예시만 맞은 풀이, 오류와 빈 답을 구분한다', async language => {
    const [problem] = await examProblems(['AL-1302']), total = testCount(problem), right = modelAnswer(problem, language);
    expect(await gradeExamProblem(problem, right, language, run)).toEqual({ id: 'AL-1302', passed: total, total });
    expect(isBlank(problem, starterCode(problem, language) + '\n\n', language)).toBe(true); expect(await gradeExamProblem(problem, starterCode(problem, language), language, run)).toEqual({ id: 'AL-1302', passed: 0, total, empty: true });
    const fake = language === 'python' ? 'n, k = map(int, input().split())\nprint(2 if k == 11 else -1)' : '#include <stdio.h>\nint main(void) { int n, k; scanf("%d %d", &n, &k); printf("%d", k == 11 ? 2 : -1); }';
    const half = (await gradeExamProblem(problem, fake, language, run))!; expect(half.trouble).toBe('output'); expect(half.passed).toBeGreaterThanOrEqual(2); expect(half.passed).toBeLessThan(total);
    expect(await gradeExamProblem(problem, language === 'python' ? 'print(1 / 0)' : 'int main(void) { return x; }', language, run)).toEqual({ id: 'AL-1302', passed: 0, total, trouble: language === 'python' ? 'runtime' : 'compile' });
  }, 60000);
  it('시간이 넘으면 남은 테스트를 기다리지 않고, 중단하면 결과를 만들지 않는다', async () => {
    const [problem] = await examProblems(['CS-101']), result = (more: Partial<ExecutionResult>): ExecutionResult => ({ language: 'python', ok: false, stdout: '', stderr: '', diagnostics: [], exitCode: null, executionTimeMs: 1, ...more });
    const slow: RunSnippets = async (_, snippets, until) => { const list: ExecutionResult[] = []; for (const [i] of snippets.entries()) { const one = i < 2 ? result({ ok: true, stdout: problem.samples[i].output }) : result({ terminatedReason: 'timeout' }); list.push(one); if (until?.(one, i)) break; } return list; };
    expect(await gradeExamProblem(problem, 'x', 'python', slow)).toMatchObject({ passed: 2, trouble: 'timeout' });
    expect(await gradeExamProblem(problem, 'x', 'python', async () => undefined)).toBeUndefined(); expect(await gradeExamProblem(problem, 'x', 'python', async () => [result({ ok: true, stdout: problem.samples[0].output })])).toBeUndefined();
  });
});

describe('저장과 백업', () => {
  const book = finish(started(), [item('DS-0101'), item('AL-1201', 0, 7, { empty: true })])!;
  const save = (exams?: ExamBook) => { const data = createInitialData(); return serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session: { ...data.session, ...(exams ? { exams } : {}) }, layout: { sidebarWidth: 240, rightPanelWidth: 380, bottomHeight: 220, portraitVizHeight: 280, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false } } as never); };
  it('치르는 중인 시험과 결과를 그대로 읽는다', () => {
    for (const value of [book, started(), pauseExam(started(), 1, begin + 5), handIn(started(), 1, { 'DS-0101': 'x' }, begin + 9), gradeItem(handIn(started(), 1, {}, begin + 9), 1, item('DS-0101')), startExam(book, ['CS-101'], 30, 'c')]) expect(readExams(JSON.parse(JSON.stringify(value)), true)).toEqual(value);
    expect(readExams(undefined, true)).toBeUndefined();
  });
  it('손상된 자료는 기기에서 버리고 전체 복원에서는 멈춘다', () => {
    const raw = () => JSON.parse(JSON.stringify(startExam(book, ['CS-101'], 30, 'c')));
    const broken: [string, (data: any) => void][] = [['버전', d => { d.version = 2; }], ['결과 수', d => { d.results[0].items[0].passed = 9; }], ['언어', d => { d.results[0].language = 'js'; }], ['번호', d => { d.results[0].items[0].id = '<b>'; }], ['중복', d => { d.results.push(d.results[0]); }], ['횟수', d => { d.count = 0; }], ['시간', d => { delete d.current.endsAt; }], ['문제', d => { d.current.problems = []; }], ['코드', d => { delete d.current.endsAt; d.current.handed = { at: 1, usedMs: 1, timeUp: false, codes: { 'DS-0101': 'x' } }; }]];
    for (const [name, damage] of broken) { const data = raw(); damage(data); expect(() => readExams(data, true), name).toThrow('모의시험 기록'); expect(() => readExams(data), name).not.toThrow(); }
    const data = raw(); data.current.problems = 3; expect(readExams(data)).toEqual({ ...book, count: 2 }); for (const value of [null, 3, [], { version: 1 }]) expect(readExams(value)).toBeUndefined();
  });
  it('백업에는 끝난 시험만 넣고, 복원해도 치르던 시험을 끊지 않는다', () => {
    const now = startExam(book, ['CS-101'], 30, 'c');
    expect(parseWorkspace(save(now)).extras!.session.exams).toEqual({ ...book, count: 2 }); expect(parseWorkspace(save()).extras!.session.exams).toBeUndefined(); expect(portableExams(undefined)).toBeUndefined();
    expect(restoreExams(undefined, now)).toBe(now); expect(restoreExams(book, now)).toEqual(now); expect(restoreExams(book, undefined)).toEqual(book); expect(restoreExams({ ...book, count: 9 }, now)).toMatchObject({ count: 9, current: { no: 2 } });
    const data = JSON.parse(save(book)); data.session.exams.results[0].usedMs = -1; expect(() => parseWorkspace(JSON.stringify(data))).toThrow('모의시험 기록');
  });
});
