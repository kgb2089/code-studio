import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { csTopics } from '../src/learning/cs/subjects';
import { emptyDaily } from '../src/learning/daily';
import { scopeOf } from '../src/learning/examScope';
import { emptyGrammar, markRead, recordAnswer, type GrammarBook } from '../src/learning/grammar/records';
import { grammarTopics } from '../src/learning/grammar/topics';
import { markTry } from '../src/learning/hand/records';
import { ALL_LEARNING_TOPICS } from '../src/learning/index';
import { emptyWeek, logAnswer, mergeWeek, readWeek, seedWeek, topicKey, weekOf, type Records, type WeekLog } from '../src/learning/week/log';
import { firstWeek, placeOf, topicInfo, untouched, weekDays, weekReport, weekStart, wrongLeft } from '../src/learning/week/report';
import { sqlTopics } from '../src/sql/topics';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';
import { mergeWorkspace } from '../src/storage/merge/plan';

const at = (day: string, hour = 12) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime();
// 2026-12-28은 월요일이다.
const monday = '2026-12-28', log = (days: WeekLog['days'], since = '2026-12-01'): WeekLog => ({ version: 1, since, days });

describe('한 주', () => {
  it.each([['2026-12-28', monday], ['2027-01-01', monday], ['2027-01-03', monday], ['2027-01-04', '2027-01-04'], ['2024-02-29', '2024-02-26']])('%s이 든 주는 %s에 시작한다', (day, start) => { expect(weekStart(day)).toBe(start); });
  it('해가 바뀌어도 일곱 날이 이어진다', () => { expect(weekDays(monday)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']); });
});

describe('답 적기', () => {
  it.each([['grammar:PY-0101', 'PY-01'], ['grammar:C-0902', 'C-09'], ['sql:SQL-0301', 'SQL-03'], ['cs:ED-1010', 'ED-10'], ['note:python/factorial/4', 'note'], ['bank:MY-0001', 'own'], ['bank:DS-0101', 'ds-array']])('%s의 주제는 %s', (key, topic) => { expect(topicKey(key)).toBe(topic); });
  it('문제은행의 모든 주제를 찾는다', () => { for (const id of ['CS-101', 'CS-102', 'AL-0101']) expect(ALL_LEARNING_TOPICS.some(topic => topic.id === topicKey('bank:' + id))).toBe(true); });
  it('날마다 주제별로 푼 횟수와 맞힌 횟수를 센다', () => {
    let book = logAnswer(undefined, {}, 'cs:OS-0101', false, at('2027-01-01')); book = logAnswer(book, {}, 'cs:OS-0101', true, at('2027-01-01', 13)); book = logAnswer(book, {}, 'cs:OS-0201', true, at('2027-01-02'));
    expect(book).toEqual({ version: 1, since: '2027-01-01', days: { '2027-01-01': { 'OS-01': [2, 1] }, '2027-01-02': { 'OS-02': [1, 1] } } });
  });
  it('처음 적을 때 지난날을 되살려 두어, 다시 풀어도 지난주가 달라지지 않는다', () => {
    const before = recordAnswer(undefined, 'OS-0101', false, at('2026-12-22')), book = logAnswer(undefined, { theory: before }, 'cs:OS-0101', true, at('2027-01-01'));
    expect(book.days).toEqual({ '2026-12-22': { 'OS-01': [1, 0] }, '2027-01-01': { 'OS-01': [1, 1] } });
    const after = recordAnswer(before, 'OS-0101', true, at('2027-01-01')); expect(logAnswer(book, { theory: after }, 'cs:OS-0102', true, at('2027-01-02')).days['2026-12-22']).toEqual({ 'OS-01': [1, 0] });
  });
  it('원래 기록을 바꾸지 않는다', () => { const book = log({ '2027-01-01': { 'OS-01': [1, 1] } }), copy = structuredClone(book); logAnswer(book, {}, 'cs:OS-0101', false, at('2027-01-01')); expect(book).toEqual(copy); });
  it('오래된 날부터 지워 크기를 지킨다', () => {
    const days: WeekLog['days'] = {}; for (let i = 0; i < 900; i++) days[new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10)] = { 'OS-01': [1, 1] };
    const book = logAnswer(log(days), {}, 'cs:OS-0101', true, at('2027-01-01')); expect(Object.keys(book.days)).toHaveLength(800); expect(book.days['2027-01-01']).toBeTruthy(); expect(book.days['2024-01-01']).toBeUndefined();
  });
});

describe('지난날 되살리기', () => {
  it('처음 맞힌 때와 마지막에 푼 때를 쓴다', () => {
    let theory = recordAnswer(undefined, 'OS-0101', true, at('2026-12-28')); theory = recordAnswer(theory, 'OS-0101', false, at('2026-12-30')); theory = recordAnswer(theory, 'OS-0102', true, at('2026-12-28'));
    expect(seedWeek({ theory }, '2027-01-01')).toEqual({ version: 1, since: '2027-01-01', days: { '2026-12-28': { 'OS-01': [2, 2] }, '2026-12-30': { 'OS-01': [1, 0] } } });
  });
  it('시험과 예측 실습도 센다', () => {
    const exams = { version: 1 as const, count: 1, results: [{ no: 1, startedAt: at('2026-12-29'), minutes: 20, usedMs: 1000, timeUp: false, pauses: 0, language: 'python' as const, items: [{ id: 'DS-0101', passed: 2, total: 2 }, { id: 'DS-0102', passed: 1, total: 2 }] }] };
    const notebook = { version: 1 as const, entries: [{ problem: { lang: 'python' as const, kind: 'factorial' as const, n: 4 }, answers: [], missed: [], count: 1, wrongAt: at('2026-12-29') }] }, dailyLog = { ...emptyDaily, days: { '2026-12-29': { completed: [], predictions: { factorial: 3 } } } };
    expect(seedWeek({ exams, notebook, dailyLog }).days).toEqual({ '2026-12-29': { 'ds-array': [2, 1], note: [3, 2] } });
  });
  it('적어 둔 것이 없으면 남은 기록으로 보고, 비워 둔 사본은 없는 것으로 본다', () => { const theory = recordAnswer(undefined, 'OS-0101', true, at('2026-12-28')); expect(weekOf(undefined, { theory }).days['2026-12-28']).toBeTruthy(); expect(weekOf(emptyWeek, { theory }).days['2026-12-28']).toBeTruthy(); });
});

describe('보고서', () => {
  const book = log({ '2026-12-22': { 'OS-01': [4, 2] }, '2026-12-27': { 'OS-01': [6, 6] }, '2026-12-28': { 'OS-01': [5, 2], 'PY-01': [3, 3] }, '2026-12-30': { 'NW-02': [4, 1], 'DM-01': [2, 1] }, '2027-01-02': { note: [1, 0], own: [2, 2] } });
  let theory: GrammarBook = recordAnswer(undefined, 'OS-0101', false, at('2026-12-28')); theory = recordAnswer(theory, 'OS-0102', true, at('2026-12-28')); theory = markRead(theory, 'CA-01', at('2026-12-31'));
  const records: Records = { theory, hands: markTry(undefined, 'HT-01', 'c', true, false, at('2027-01-01')) };
  it('끝난 주는 그 전주 전체와 견준다', () => {
    const report = weekReport(book, records, monday, '2027-01-10'); expect(report.total).toEqual({ days: 5, tries: 17, right: 9, fresh: 1 }); expect(report.before).toEqual({ days: 2, tries: 10, right: 8, fresh: 0 }); expect(report.until).toBeUndefined(); expect(report.days.map(row => row.tries)).toEqual([8, 0, 6, 0, 0, 3, 0]); expect(report.days.map(row => row.studied)).toEqual([true, false, true, true, true, true, false]); expect(report.rough).toBe(false);
  });
  it('이번 주는 지난주의 같은 요일까지만 견준다', () => { const report = weekReport(book, records, monday, '2027-01-02'); expect(report.until).toBe('2027-01-02'); expect(report.before).toMatchObject({ days: 1, tries: 4, right: 2 }); });
  it('과목마다 모은 횟수의 합은 한 주의 합과 같다', () => { const { groups, total } = weekReport(book, records, monday, '2027-01-10'); expect(groups.map(group => group.name)).toEqual(['운영체제', '네트워크', 'Python 문법', '내 문제', '이산구조', '예측 실습']); expect(groups.reduce((sum, group) => sum + group.tries, 0)).toBe(total.tries); expect(groups.reduce((sum, group) => sum + group.right, 0)).toBe(total.right); });
  it('많이 틀린 주제부터, 같으면 중요한 주제부터 놓는다', () => {
    const { weak } = weekReport(book, records, monday, '2027-01-10'); expect(weak.map(({ topic, wrong }) => [topic, wrong])).toEqual(expect.arrayContaining([['OS-01', 3], ['NW-02', 3], ['DM-01', 1], ['note', 1]])); expect(weak).toHaveLength(4);
    for (let i = 1; i < weak.length; i++) expect(weak[i - 1].wrong > weak[i].wrong || weak[i - 1].wrong === weak[i].wrong && weak[i - 1].weight >= weak[i].weight).toBe(true);
    expect(weak.find(row => row.topic === 'OS-01')!.left).toBe(1); expect(wrongLeft(records, 'OS-01')).toEqual(['OS-0101']);
  });
  it('문제 없이 한 것은 따로 센다', () => { expect(weekReport(book, records, monday, '2027-01-10').others).toEqual([{ name: '설명을 다 읽은 주제', count: 1 }, { name: '손으로 추적한 문제', count: 1 }]); });
  it('이론을 숨기면 이론을 뺀다', () => { const report = weekReport(book, records, monday, '2027-01-10', { theory: false }); expect(report.total).toMatchObject({ tries: 6, right: 5, fresh: 0 }); expect(report.groups.map(group => group.name)).toEqual(['Python 문법', '내 문제', '예측 실습']); });
  it('모두 적기 전의 날이 들면 어림이라고 알린다', () => { expect(weekReport(log(book.days, '2026-12-30'), records, monday, '2027-01-10').rough).toBe(true); expect(weekReport(log(book.days, '2026-12-28'), records, monday, '2027-01-10').rough).toBe(false); expect(weekReport(undefined, records, monday, '2027-01-10').rough).toBe(true); });
  it('아무 기록이 없어도 열린다', () => { expect(weekReport(undefined, {}, monday, '2027-01-02')).toMatchObject({ total: { days: 0, tries: 0, right: 0, fresh: 0 }, groups: [], weak: [], others: [], rough: false }); expect(firstWeek(undefined, {}, '2027-01-02')).toBe(monday); });
  it('첫 주는 가장 이른 기록이 든 주다', () => { expect(firstWeek(book, records, '2027-01-02')).toBe('2026-12-21'); expect(firstWeek(undefined, records, '2027-01-02')).toBe(monday); });
  it('자주 나왔지만 맞힌 문제가 없는 주제를 권하고, 공부한 과목을 먼저 고른다', () => {
    const rows = untouched({}, ['데이터베이스']); expect(rows).toHaveLength(2); expect(rows[0].group).toBe('데이터베이스'); expect(untouched({}, ['운영체제']).map(row => row.group)).toEqual(['운영체제', '운영체제']); for (const { topic } of rows) expect(scopeOf(topic)!.asked.length).toBeGreaterThan(0);
    const done = recordAnswer(undefined, rows[0].topic + '01', true); expect(untouched({ theory: done }, ['데이터베이스']).map(row => row.topic)).not.toContain(rows[0].topic); expect(untouched({}, [], false).every(row => /^(?:PY|C)-/.test(row.topic))).toBe(true);
  });
  it('앱의 모든 주제에 이름과 여는 자리가 있다', () => {
    for (const [place, ids] of [['grammar', grammarTopics], ['sql', sqlTopics], ['cs', csTopics], ['learning', ALL_LEARNING_TOPICS]] as const) for (const { id, title } of ids) { expect(placeOf(id)).toBe(place); expect(topicInfo(id).title).toBe(title); expect(topicInfo(id).group).not.toBe('그 밖'); expect(readWeek(log({ [monday]: { [id]: [1, 1] } }), true)!.days[monday][id]).toEqual([1, 1]); }
    expect(placeOf('note')).toBe('note'); expect(placeOf('own')).toBe('own'); expect(placeOf('ZZ-01')).toBeUndefined(); expect(topicInfo('ZZ-01')).toEqual({ title: 'ZZ-01', group: '그 밖' });
  });
});

describe('저장과 백업', () => {
  const good = log({ [monday]: { 'OS-01': [3, 2], 'ds-array': [1, 0], note: [1, 1] } });
  it('바르게 적은 것은 그대로 읽고, 나중에 생길 과목도 지킨다', () => { expect(readWeek(good, true)).toEqual(good); expect(readWeek(undefined, true)).toBeUndefined(); expect(readWeek(emptyWeek, true)).toEqual(emptyWeek); expect(readWeek(log({ [monday]: { 'XX-12': [1, 1] } }), true)).toBeTruthy(); });
  it.each([['주제', { [monday]: { '<b>': [1, 1] } }], ['횟수', { [monday]: { 'OS-01': [1, 2] } }], ['음수', { [monday]: { 'OS-01': [-1, 0] } }], ['영', { [monday]: { 'OS-01': [0, 0] } }], ['모양', { [monday]: { 'OS-01': [1] } }], ['날짜', { '2026-02-30': { 'OS-01': [1, 1] } }], ['빈 날', { [monday]: {} }]])('손상된 %s은(는) 빼고 읽고, 복원에서는 멈춘다', (_, days) => {
    const raw = { ...good, days: { ...days, '2026-12-29': { 'OS-02': [1, 1] } } }; expect(readWeek(raw)!.days).toEqual({ '2026-12-29': { 'OS-02': [1, 1] } }); expect(() => readWeek(raw, true)).toThrow('주간 학습 기록');
  });
  it.each([null, 3, [], { version: 2 }, { version: 1, since: 'x', days: {} }])('모양이 다른 %j은 쓰지 않는다', raw => { expect(readWeek(raw)).toBeUndefined(); expect(() => readWeek(raw, true)).toThrow('주간 학습 기록'); });
  const layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
  it('백업에 넣고 꺼내며, 이 기록이 없던 이전 백업도 연다', () => {
    const data = createInitialData(), pack = (session: typeof data.session) => parseWorkspace(serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session, layout }));
    expect(pack({ ...data.session, week: good }).extras!.session.week).toEqual(good); expect('week' in pack(data.session).extras!.session).toBe(false);
  });
  it('같은 날 같은 주제는 많이 푼 쪽을 쓰고, 두 번 합쳐도 늘지 않는다', () => {
    const other = log({ [monday]: { 'OS-01': [5, 1], 'OS-02': [1, 1] }, '2026-12-30': { note: [2, 2] } }, '2026-12-28'), merged = mergeWeek(good, other)!;
    expect(merged).toEqual({ version: 1, since: '2026-12-28', days: { [monday]: { 'OS-01': [5, 1], 'ds-array': [1, 0], note: [1, 1], 'OS-02': [1, 1] }, '2026-12-30': { note: [2, 2] } } }); expect(mergeWeek(merged, other)).toEqual(merged); expect(mergeWeek(undefined, good)).toBe(good); expect(mergeWeek(good, undefined)).toBe(good);
  });
  it('합칠 때 한쪽에만 있으면 다른 쪽의 지난날을 되살려 모은다', () => {
    const data = createInitialData(), side = { projects: data.projects, files: data.files, textbooks: [], databases: [] }, theory = recordAnswer(emptyGrammar, 'NW-0101', true, at('2026-12-24'));
    const merged = mergeWorkspace({ ...side, session: { ...data.session, week: good } }, { ...side, session: { theory } }); expect(merged.session.week).toEqual({ ...good, days: { ...good.days, '2026-12-24': { 'NW-01': [1, 1] } } }); expect(merged.records).toContainEqual({ name: '주간 학습 기록', text: '기록한 날이 1에서 2일로 늘어납니다.' });
    const again = mergeWorkspace({ ...side, session: merged.session }, { ...side, session: { theory } }); expect(again.records.map(row => row.name)).not.toContain('주간 학습 기록'); expect('week' in mergeWorkspace({ ...side, session: data.session }, { ...side, session: { theory } }).session).toBe(false);
  });
});
