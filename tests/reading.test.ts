import { describe, expect, it, vi } from 'vitest';
import { grammarTopics } from '../src/learning/grammar/topics';
import { drawQuestions, gradeReading, questionsOf, readingQuestions, type ReadQuestion } from '../src/learning/reading/draw';
import { answerReading, dropReading, handReading, markReading, mergeReading, pauseReading, paused, portableReading, readForms, readReading, resumeReading, restoreReading, startReading, timeLeft, topicsFor, weakGrammar, type ReadingBook, type ReadingItem } from '../src/learning/reading/records';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { mergeWorkspace } from '../src/storage/merge/plan';
import type { ExecutionResult } from '../src/types/ide';

const minute = 60000, ids = ['PY-0101', 'C-0101'], begun = startReading(undefined, ids, 10, 1000);
const item = (id: string, right = true, answers = ['답']): ReadingItem => ({ id, right, answers, form: 'output' });
const finished = (items: ReadingItem[], startedAt = 1000, no = 1): ReadingBook => ({ version: 1, count: no, results: [{ no, startedAt, minutes: 10, usedMs: 5000, timeUp: false, pauses: 0, items }] });
const ran = (stdout: string, ok = true): ExecutionResult => ({ language: 'python', ok, stdout, stderr: '', diagnostics: [], exitCode: ok ? 0 : 1, executionTimeMs: 1 });
const all = questionsOf(grammarTopics.map(topic => topic.id));

describe('시험의 시간과 답', () => {
  it('멈춘 동안 시간이 서고, 다시 풀면 남은 만큼 흐른다', () => {
    const stopped = pauseReading(begun, 1, 1000 + 4 * minute)!; expect(paused(stopped.current!)).toBe(true); expect(timeLeft(stopped.current!, 99 * minute)).toBe(6 * minute); expect(stopped.current!.pauses).toBe(1);
    const again = resumeReading(stopped, 1, 50 * minute)!; expect(timeLeft(again.current!, 51 * minute)).toBe(5 * minute); expect(timeLeft(begun.current!, 0)).toBe(10 * minute);
  });
  it('답은 적는 대로 남고, 멈추었거나 시간이 끝난 뒤에는 받지 않는다', () => {
    const one = answerReading(begun, 1, 'PY-0101', ['3'], 2000)!; expect(one.current!.answers).toEqual({ 'PY-0101': ['3'] });
    expect(answerReading(one, 1, 'PY-0909', ['3'], 2000)).toBe(one); expect(answerReading(one, 2, 'PY-0101', ['4'], 2000)).toBe(one); expect(answerReading(one, 1, 'PY-0101', ['4'], 1000 + 10 * minute)).toBe(one);
    const stopped = pauseReading(one, 1, 3000)!; expect(answerReading(stopped, 1, 'PY-0101', ['4'], 3000)).toBe(stopped); expect(answerReading(begun, 1, 'C-0101', ['가'.repeat(3000)], 2000)!.current!.answers['C-0101'][0]).toHaveLength(2000);
  });
  it('제출한 뒤 채점을 마치면 문제 순서대로 결과가 된다', () => {
    const handed = handReading(begun, 1, 1000 + 3 * minute)!; expect(handed.current!.handed).toEqual({ usedMs: 3 * minute, timeUp: false }); expect(handReading(begun, 1, 99 * minute)!.current!.handed).toEqual({ usedMs: 10 * minute, timeUp: true });
    expect(markReading(begun, 1, item('PY-0101'))).toBe(begun); const half = markReading(handed, 1, item('C-0101', false))!; expect(markReading(half, 1, item('C-0101'))).toBe(half);
    const done = markReading(half, 1, item('PY-0101'))!; expect(done.current).toBeUndefined(); expect(done.results[0].items.map(each => [each.id, each.right])).toEqual([['PY-0101', true], ['C-0101', false]]); expect(startReading(done, ids, 5).current!.no).toBe(2);
    expect(dropReading(begun, 1)).toEqual({ version: 1, count: 1, results: [] });
  });
  it('약한 주제는 문제마다 나중 결과만 센다', () => {
    const book: ReadingBook = { version: 1, count: 2, results: [finished([item('PY-0101'), item('PY-0102', false)], 9000, 2).results[0], finished([item('PY-0101', false), item('C-0101')], 1000).results[0]] };
    expect(weakGrammar(book.results)).toEqual([{ id: 'PY-01', tried: 2, missed: 1 }]);
  });
});

describe('문제 고르기', () => {
  it('코드를 쓰는 문제는 빼고 185문제를 쓴다', async () => { const pool = await all; expect(pool).toHaveLength(185); expect(new Set(pool.map(question => question.form))).toEqual(new Set(readForms)); expect(topicsFor('both')).toHaveLength(26); expect(topicsFor('c').every(topic => topic.id.startsWith('C-'))).toBe(true); });
  it('주제, 유형과 언어를 고루 섞고 쉬운 문제부터 놓는다', async () => {
    const chosen = drawQuestions(await all, 24, readForms, new Set())!, levels = chosen.map(question => ['입문', '기초', '중급'].indexOf(question.level));
    expect(new Set(chosen.map(question => question.id.slice(0, -2))).size).toBe(24); for (const form of readForms) expect(chosen.filter(question => question.form === form).length).toBe(8); expect(levels).toEqual([...levels].sort());
  });
  it('처음 보는 문제를 먼저 쓰고, 고른 유형만 낸다', async () => {
    const pool = await questionsOf(['PY-01']), fresh = pool.filter(question => question.form === 'output').at(-1)!, seen = new Set(pool.filter(question => question !== fresh).map(question => question.id));
    expect(drawQuestions(pool, 1, readForms, seen)).toEqual([fresh]); expect(drawQuestions(pool, 2, ['bug'], seen)!.every(question => question.form === 'bug')).toBe(true); expect(drawQuestions(pool, 8, readForms, seen)).toBeUndefined(); expect(drawQuestions(pool, 3, ['bug'], seen)).toBeUndefined();
  });
  it('번호로 다시 찾고 없는 번호는 알린다', async () => { expect((await readingQuestions(['C-0101', 'PY-0101'])).map(question => question.id)).toEqual(['C-0101', 'PY-0101']); await expect(readingQuestions(['PY-0199'])).rejects.toThrow('PY-0199'); });
});

describe('채점', () => {
  it('적어 둔 정답은 184문제 모두 실행하지 않고 맞힌 것으로 본다', async () => {
    const run = vi.fn(), key = (question: ReadQuestion) => question.form === 'output' ? [question.output] : question.form === 'bug' ? [String(question.lines[0])] : question.answers.map(list => list[0]);
    for (const question of await all) expect((await gradeReading(question, key(question), run))!.right, question.id).toBe(true); expect(run).not.toHaveBeenCalled();
  });
  it('비운 답과 다 채우지 않은 빈칸은 실행하지 않고 틀린 것으로 본다', async () => {
    const pool = await all, run = vi.fn(), two = pool.find(question => question.form === 'blank' && question.answers.length > 1)!;
    expect(await gradeReading(pool[0], undefined, run)).toMatchObject({ right: false, answers: [''] }); expect(await gradeReading(two, ['x'], run)).toMatchObject({ right: false }); expect(run).not.toHaveBeenCalled();
  });
  it('적어 둔 답과 다른 빈칸은 실행한 결과로 정하고, 멈추면 채점하지 않는다', async () => {
    const question = (await all).find(each => each.form === 'blank' && each.answers.length === 1)!; if (question.form !== 'blank') throw new Error();
    const outputs = [question.output, ...question.variants.map(each => each.output)];
    expect(await gradeReading(question, ['다른답'], async (_, snippets) => snippets.map((_s, i) => ran(outputs[i])))).toMatchObject({ right: true, answers: ['다른답'] }); expect(await gradeReading(question, ['다른답'], async () => [ran('', false)])).toMatchObject({ right: false });
    expect(await gradeReading(question, ['다른답'], async () => undefined)).toBeUndefined(); expect(await gradeReading(question, ['다른답'], async () => [])).toBeUndefined(); expect(outputs.length > 1 ? await gradeReading(question, ['다른답'], async () => [ran(outputs[0])]) : undefined).toBeUndefined();
  });
});

describe('저장과 합치기', () => {
  it('치르는 중인 시험과 결과를 그대로 읽는다', () => {
    const book = { ...finished([item('PY-0101')]), count: 2, current: { ...answerReading(begun, 1, 'C-0101', ['x'], 2000)!.current!, no: 2 } }; expect(readReading(JSON.parse(JSON.stringify(book)), true)).toEqual(book);
    const handed = markReading(handReading(book, 2, 5000), 2, item('C-0101'))!; expect(readReading(handed, true)).toEqual(handed); expect(readReading(undefined, true)).toBeUndefined();
  });
  it('손상된 자료는 기기에서 버리고 전체 복원에서는 멈춘다', () => {
    const good = finished([item('PY-0101')]), cases = [{ ...good, results: [...good.results, { ...good.results[0], no: 9, items: [] }] }, { ...good, count: 0 }, { ...good, current: { ...begun.current!, left: 5 } }, { ...good, results: [...good.results, { ...good.results[0], no: 9, items: [item('PY-0101', true, [''])] }] }];
    for (const raw of cases) { expect(() => readReading(raw, true)).toThrow('코드 읽기 시험'); expect(readReading(raw)!.results).toEqual(good.results); expect(readReading(raw)!.current).toBeUndefined(); }
  });
  it('백업에는 끝난 시험만 넣고, 복원해도 치르던 시험을 끊지 않는다', () => {
    const now = { ...finished([item('PY-0101')], 5, 3), current: { ...begun.current!, no: 4 }, count: 4 }; expect(portableReading(now)).not.toHaveProperty('current'); expect(restoreReading(finished([item('C-0101')]), now)).toMatchObject({ count: 4, current: { no: 4 }, results: [{ no: 1 }] }); expect(restoreReading(undefined, now)).toBe(now);
  });
  it('시험을 시작한 시각으로 구분해 합치고, 두 번 합쳐도 같다', () => {
    const mine = finished([item('PY-0101')], 1000), theirs = finished([item('C-0101')], 2000), merged = mergeReading(mine, theirs)!; expect(merged.results.map(result => [result.no, result.startedAt])).toEqual([[2, 2000], [1, 1000]]); expect(mergeReading(merged, theirs)).toEqual(merged); expect(mergeReading(undefined, begun)).toEqual({ version: 1, count: 1, results: [] }); expect(readReading(merged, true)).toEqual(merged);
  });
  it('전체 백업에는 결과만 담고, 다른 기기와 합칠 때 늘어난 수를 알려 준다', () => {
    const { projects, files, session } = createInitialData(), book = { ...finished([item('PY-0101')]), count: 2, current: { ...begun.current!, no: 2 } }, layout = { sidebarWidth: 240, rightPanelWidth: 420, bottomHeight: 220, portraitVizHeight: 320, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
    const pack = (readings?: ReadingBook) => parseWorkspace(serializeBackup(projects, files, { settings: DEFAULT_SETTINGS, layout, session: { ...session, testCases: [], ...(readings ? { readings } : {}) } })).extras!.session; expect(pack(book).readings).toEqual({ ...finished([item('PY-0101')]), count: 2 }); expect(pack()).not.toHaveProperty('readings');
    const side = { projects, files, textbooks: [], databases: [] }, merged = mergeWorkspace({ ...side, session: { ...session, readings: book } }, { ...side, session: { ...session, readings: finished([item('C-0101')], 7000) } });
    expect(merged.session.readings!.current!.no).toBe(2); expect(merged.session.readings!.results.map(result => result.no)).toEqual([3, 1]); expect(merged.records).toEqual([{ name: '코드 읽기 시험', text: '결과가 1에서 2개로 늘어납니다.' }]);
  });
});
