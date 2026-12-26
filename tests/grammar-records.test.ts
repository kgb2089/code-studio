import { describe, expect, it } from 'vitest';
import { daySummary, emptyDaily, changeGoal, localDay } from '../src/learning/daily';
import { knownBlanks, plainText, proofRuns, sameOutput, wrongLine } from '../src/learning/grammar/check';
import { emptyGrammar, markRead, readGrammar, recordAnswer, solvedByDay, solvedIn, toReview, visitTopic, type GrammarBook } from '../src/learning/grammar/records';
import type { BlankQuestion } from '../src/learning/grammar/types';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';

const base = { id: 'PY-0199', level: '기초' as const, title: '', ask: '', hint: '', explain: '' };
const blank = (answers: string[][]): BlankQuestion => ({ ...base, form: 'blank', code: '', answers, output: '', variants: [] });

describe('답 비교', () => {
  it('줄 끝 공백과 앞뒤 빈 줄은 무시하고 iPad가 바꾼 따옴표를 되돌린다', () => {
    expect(sameOutput('5 3 \n\n', '5 3')).toBe(true); expect(sameOutput('5  3', '5 3')).toBe(false);
    expect(sameOutput('[‘a’, “b”]', '[\'a\', "b"]')).toBe(true); expect(plainText('i—\u00a01')).toBe('i-- 1');
  });
  it('틀린 답에는 정답 대신 줄 수와 처음 다른 줄만 알려 준다', () => {
    expect(wrongLine('1\n2', '1\n2\n3')).toBe('출력은 모두 3줄입니다. 지금은 2줄을 적었습니다.');
    expect(wrongLine('1\n9\n3', '1\n2\n3')).toBe('2번째 줄이 다릅니다.'); expect(wrongLine('1  2', '1 2')).toBe('1번째 줄의 띄어쓰기가 다릅니다.');
    expect(wrongLine('비밀', '정답')).not.toContain('정답');
  });
  it('빈칸은 띄어쓰기만 다르면 같은 답으로 보고 따옴표 안은 그대로 견준다', () => {
    expect(knownBlanks(blank([['a+b', 'b+a'], ['"x y"']]), [' b  + a ', '“x y”'])).toEqual([true, true]);
    expect(knownBlanks(blank([['not x'], ['"x y"']]), ['notx', '"xy"'])).toEqual([false, false]);
    expect(knownBlanks(blank([['int']]), ['float'])).toEqual([false]);
  });
  it('코드 작성 문제에는 미리 확인할 코드를 두지 않는다', () => {
    expect(proofRuns({ ...base, form: 'write', starter: '', solution: '', tests: [] })).toEqual([]);
    expect(proofRuns({ ...base, form: 'bug', code: 'a', lines: [1], output: '1', actual: { error: 'NameError' }, fixed: 'b' }).map(run => run.output)).toEqual(['NameError', '1']);
  });
});

describe('기록', () => {
  it('맞힌 시각은 처음 것을 남기고, 다시 틀리면 복습 목록에 넣는다', () => {
    let book = recordAnswer(undefined, 'PY-0101', false, 10); expect(book.answers['PY-0101']).toEqual({ tries: 1, wrong: 1, last: 'wrong', at: 10 });
    book = recordAnswer(book, 'PY-0101', true, 20); expect(toReview(book)).toEqual([]); expect(solvedIn(book, 'PY-01')).toBe(1); expect(solvedIn(book, 'PY-02')).toBe(0);
    book = recordAnswer(book, 'PY-0101', false, 30); expect(book.answers['PY-0101']).toEqual({ tries: 3, wrong: 2, last: 'wrong', at: 30, solvedAt: 20 });
    book = recordAnswer(book, 'C-0101', false, 40); expect(toReview(book)).toEqual(['C-0101', 'PY-0101']); expect(toReview(book, 'PY-')).toEqual(['PY-0101']);
    expect(readGrammar(JSON.parse(JSON.stringify(book)), true)).toEqual(book); expect(emptyGrammar.answers).toEqual({});
  });
  it('구경만 하면 기록을 만들지 않고, 읽음 표시는 처음 시각을 남긴다', () => {
    expect(visitTopic(undefined, 'PY-01')).toBeUndefined();
    const read = markRead(undefined, 'PY-01', 5); expect(markRead(read, 'PY-01', 9)).toBe(read); expect(visitTopic(read, 'PY-01')).toEqual({ ...read, last: 'PY-01' });
  });
  it('처음 맞힌 날에 한 번만 세어 하루 목표에 더한다', () => {
    const day = (n: number) => new Date(2026, 11, n, 23, 30).getTime(), key = localDay(new Date(day(3)));
    let book = recordAnswer(undefined, 'PY-0101', true, day(3)); book = recordAnswer(book, 'PY-0101', true, day(4)); book = recordAnswer(book, 'C-0101', true, day(3)); book = recordAnswer(book, 'C-0104', false, day(3));
    expect(solvedByDay(book)).toEqual({ [key]: 2 }); expect(solvedByDay(undefined)).toEqual({});
    const log = changeGoal(emptyDaily, key, 2);
    expect(daySummary(log, key)).toMatchObject({ total: 0, reached: false }); expect(daySummary(log, key, 2)).toMatchObject({ grammar: 2, total: 2, reached: true });
  });
  it.each([null, [], { version: 2, read: {}, answers: {} }, { version: 1, read: [], answers: {} }, { version: 1, answers: {} }, { version: 1, read: {}, answers: {}, last: 'JS-01' },
    { version: 1, read: { 'PY-1': 3 }, answers: {} }, { version: 1, read: { 'PY-01': 0 }, answers: {} }, ...[
      { tries: 0, wrong: 0, last: 'right', at: 1, solvedAt: 1 }, { tries: 1, wrong: 2, last: 'wrong', at: 1 }, { tries: 2, wrong: 1, last: 'right', at: 1 }, { tries: 1, wrong: 0, last: 'wrong', at: 1 },
      { tries: 1, wrong: 1, last: 'wrong', at: 1, solvedAt: 1 }, { tries: 1, wrong: 0, last: '맞음', at: 1, solvedAt: 1 }, { tries: 1.5, wrong: 0, last: 'right', at: 1, solvedAt: 1 }, 'x'].map(value => ({ version: 1, read: {}, answers: { 'PY-0101': value } })),
    ...['PY-0100', 'PY-0001', 'PY-101', 'py-0101', 'CS-101', '__proto__x'].map(id => ({ version: 1, read: {}, answers: { [id]: { tries: 1, wrong: 0, last: 'right', at: 1, solvedAt: 1 } } }))])('손상된 기록 %#은 전체 복원에서 거부한다', raw => {
    expect(() => readGrammar(raw, true)).toThrow('문법 학습 기록'); expect(() => readGrammar(raw)).not.toThrow();
  });
  it('기기 사본에서는 손상된 항목만 빼고 살린다', () => {
    const good = { tries: 1, wrong: 0, last: 'right', at: 1, solvedAt: 1 };
    expect(readGrammar({ version: 1, last: '?', read: { 'PY-01': 3, x: 1 }, answers: { 'PY-0101': good, 'PY-0102': { ...good, tries: -1 } }, extra: 1 })).toEqual({ version: 1, read: { 'PY-01': 3 }, answers: { 'PY-0101': good } });
  });
});

describe('백업', () => {
  const { projects, files, session } = createInitialData();
  const layout = { sidebarWidth: 245, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
  const save = (grammar?: GrammarBook) => serializeBackup(projects, files, { settings: DEFAULT_SETTINGS, layout, session: { ...session, testCases: [], ...(grammar ? { grammar } : {}) } });
  const book = recordAnswer(markRead(undefined, 'C-01', 2), 'C-0101', true, 3);
  it('v2 형식 그대로 문법 기록을 담고 되돌린다', () => {
    const raw = save(book); expect(JSON.parse(raw).format).toBe('code-studio-all-v2'); expect(parseWorkspace(raw).extras!.session.grammar).toEqual(book);
  });
  it('문법 기록이 없는 이전 백업은 필드 없이 열린다', () => {
    const raw = save(); expect('grammar' in JSON.parse(raw).session).toBe(false); expect('grammar' in parseWorkspace(raw).extras!.session).toBe(false);
  });
  it('아직 없는 주제와 문제의 기록도 잃지 않는다', () => {
    const later = recordAnswer(markRead(book, 'PY-12', 4), 'PY-1210', false, 5);
    expect(parseWorkspace(save(later)).extras!.session.grammar).toEqual(later);
    expect(parseWorkspace(save({ ...later, last: 'PY-13' })).extras!.session.grammar!.last).toBe('PY-13');
  });
  it('손상된 기록이 든 백업은 교체하기 전에 거부한다', () => {
    const data = JSON.parse(save(book)); data.session.grammar.answers['C-0101'].tries = 0; expect(() => parseWorkspace(JSON.stringify(data))).toThrow('문법 학습 기록');
  });
});
