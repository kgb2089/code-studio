import { describe, expect, it, vi } from 'vitest';
import { drawProblems, examProblems } from '../src/learning/exam/draw';
import { gradeExamProblem, isBlank } from '../src/learning/exam/grade';
import { isSameProblem, itemTopic, readExams, topicScores, type ExamBook, type ExamItem } from '../src/learning/exam/records';
import { addOwn, blankFields, toProblem, type OwnBook } from '../src/learning/own/records';
import type { TodayBook } from '../src/learning/today';
import { createInitialData } from '../src/storage/defaults';
import { mergeWorkspace } from '../src/storage/merge/plan';
import type { ExecutionResult } from '../src/types/ide';

const fields = (title: string, topicId?: string) => ({ ...blankFields(), title, statement: '설명', samples: [{ input: '3', output: '6' }], hidden: [{ label: '0', input: '0', output: '0' }], ...(topicId ? { topicId } : {}) });
const make = (now: number, ...titles: string[]): OwnBook => addOwn(undefined, titles.map(title => fields(title)), now).book!;
const own = make(1000, '두 배', '세 배').problems.map(toProblem), sorted = toProblem(addOwn(undefined, [fields('정렬', 'algo-bubble-sort')], 1000).book!.problems[0]);
const ran = (stdout: string): ExecutionResult => ({ language: 'python', ok: true, stdout, stderr: '', diagnostics: [], exitCode: 0, executionTimeMs: 1 });
const item = (id: string, passed: number, mark?: ExamItem['own']): ExamItem => ({ id, passed, total: 2, ...(mark ? { own: mark } : {}) });
const exams = (startedAt: number, ...items: ExamItem[]): ExamBook => ({ version: 1, count: 1, results: [{ no: 1, startedAt, minutes: 40, usedMs: 5, timeUp: false, pauses: 0, language: 'python', items }] });

describe('내 문제로 시험 보기', () => {
  it('문제은행 문제와 함께 번호로 찾고, 없어진 문제는 자리만 채운다', async () => {
    const list = await examProblems(['MY-0001', 'CS-101', 'MY-0009'], own); expect(list.map(problem => [problem.id, !!problem.gone])).toEqual([['MY-0001', false], ['CS-101', false], ['MY-0009', true]]);
    expect(isBlank(list[2], 'print(1)', 'python')).toBe(true); const run = vi.fn(); expect(await gradeExamProblem(list[2], 'print(1)', 'python', run)).toEqual({ id: 'MY-0009', passed: 0, total: 1, empty: true }); expect(run).not.toHaveBeenCalled();
  });
  it('문제은행 문제와 섞어 뽑을 수 있다', () => { expect(drawProblems(own, { 입문: 2, 기초: 0, 중급: 0 }, new Set())!.map(problem => problem.id).sort()).toEqual(['MY-0001', 'MY-0002']); });
  it('숨겨진 테스트까지 채점하고 이름과 만든 시각을 결과에 남긴다', async () => {
    expect(await gradeExamProblem(own[0], 'x', 'python', async () => [ran('6'), ran('0')])).toEqual({ id: 'MY-0001', passed: 2, total: 2, own: { title: '두 배', at: 1000 } });
    expect(await gradeExamProblem(sorted, 'x', 'python', async () => [ran('6'), ran('1')])).toEqual({ id: 'MY-0001', passed: 1, total: 2, trouble: 'output', own: { title: '정렬', at: 1000, topicId: 'algo-bubble-sort' } });
    expect((await gradeExamProblem(own[0], '', 'python', vi.fn()))!).toMatchObject({ empty: true, total: 2, own: { title: '두 배' } });
  });
  it('번호가 같아도 만든 시각이 다르면 다른 문제로 본다', () => {
    const mark = { title: '두 배', at: 1000 }; expect(isSameProblem(item('MY-0001', 1, mark), own[0])).toBe(true); expect(isSameProblem(item('MY-0001', 1, { ...mark, at: 5 }), own[0])).toBe(false); expect(isSameProblem(item('MY-0001', 1, mark), undefined)).toBe(false);
  });
  it('주제를 정한 내 문제만 약한 분야에 센다', () => {
    const book = exams(1, item('CS-101', 2), item('MY-0001', 0, { title: '정렬', at: 1, topicId: 'algo-bubble-sort' }), item('MY-0002', 0, { title: '주제 없음', at: 1 }));
    expect(book.results[0].items.map(itemTopic)).toEqual(['ds-array', 'algo-bubble-sort', undefined]); expect(topicScores(book.results).map(score => [score.topicId, score.missed])).toEqual([['algo-bubble-sort', 1], ['ds-array', 0]]);
  });
});
describe('저장과 합치기', () => {
  it('이름을 남긴 결과를 그대로 읽고, 손상된 것은 멈춘다', () => {
    const good = exams(1, item('MY-0001', 0, { title: '정렬', at: 1, topicId: 'algo-bubble-sort' })); expect(readExams(JSON.parse(JSON.stringify(good)), true)).toEqual(good);
    for (const bad of [item('CS-101', 0, { title: '정렬', at: 1 }), item('MY-0001', 0, { title: '', at: 1 }), item('MY-0001', 0, { title: '가', at: 0 })]) expect(() => readExams(exams(1, bad), true)).toThrow('모의시험');
  });
  it('합치면서 문제 번호가 바뀌면 시험 결과와 복습 기록도 새 번호를 쓴다', () => {
    const { projects, files, session } = createInitialData(), side = { projects, files, textbooks: [], databases: [] }, mine = make(1000, '이 기기 문제'), theirs = make(2000, '저 기기 문제');
    const review: TodayBook = { version: 1, size: 5, cards: { 'bank:MY-0001': { step: 0, due: '2026-03-02', wrong: 1, at: 9 }, 'bank:CS-101': { step: 0, due: '2026-03-02', wrong: 1, at: 9 } }, today: { day: '2026-03-02', keys: ['bank:MY-0001'], done: [] } };
    const from = { ...side, session: { ...session, ownProblems: theirs, exams: exams(7000, item('MY-0001', 0, { title: '저 기기 문제', at: 2000 })), review } }, merged = mergeWorkspace({ ...side, session: { ...session, ownProblems: mine } }, from).session;
    expect(merged.ownProblems!.problems.map(problem => [problem.id, problem.title])).toEqual([['MY-0001', '이 기기 문제'], ['MY-0002', '저 기기 문제']]); expect(merged.exams!.results[0].items[0].id).toBe('MY-0002'); expect(Object.keys(merged.review!.cards).sort()).toEqual(['bank:CS-101', 'bank:MY-0002']); expect(merged.review!.today!.keys).toEqual(['bank:MY-0002']);
    expect(mergeWorkspace({ ...side, session: merged }, from).session.exams).toEqual(merged.exams);
  });
});
