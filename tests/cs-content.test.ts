import { describe, expect, it } from 'vitest';
import { answerText, blankAt, blankCount, gradeCs, mixOrder, readNumber, sameWord } from '../src/learning/cs/check';
import { josa } from '../src/learning/cs/josa';
import { safeOrders } from '../src/learning/cs/os/engine/bank';
import { sweepDisk, type Sweep } from '../src/learning/cs/os/engine/disk';
import { replacePages, type Swap } from '../src/learning/cs/os/engine/pages';
import { translate } from '../src/learning/cs/os/engine/address';
import { schedule, type Job, type Rule } from '../src/learning/cs/os/engine/schedule';
import { happen, type Moment } from '../src/learning/cs/os/engine/states';
import { csLoaders, csSubjects, csTopicOf, csTopics, loadCs, loadedCs, subjectOf } from '../src/learning/cs/subjects';
import { formNames, type CsQuestion, type Grid } from '../src/learning/cs/types';

const all = await Promise.all(csTopics.map(async topic => ({ topic, content: await loadCs(topic.id) }))), questions = all.flatMap(({ content }) => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const numbers = (question: CsQuestion) => question.code!.split(' ').map(Number), number = (id: string) => find(id, 'number').answer;
/** 문제의 표에서 프로세스를 읽는다. */
const jobs = (grid: Grid): Job[] => grid.rows.map(row => ({ name: row[0], come: row.length > 2 ? Number(row[1]) : 0, need: Number(row.at(-1)) }));

/** 처음 만든 뒤에 더한 문제의 수. 번호를 바꾸지 않으므로 맨 뒤에 있다. */
const more: Record<string, number> = { 'CA-05': 1, 'NW-02': 2, 'OS-07': 1, 'OS-10': 2, 'CA-06': 1, 'NW-04': 1, 'NW-07': 1, 'AI-06': 1, 'AI-07': 1, 'AI-09': 2 };
describe('과목과 주제', () => {
  it('번호가 겹치지 않고 다른 문제의 번호와도 섞이지 않는다', async () => {
    expect(Object.keys(csLoaders)).toEqual(csTopics.map(topic => topic.id)); expect(new Set(csSubjects.map(subject => subject.id)).size).toBe(csSubjects.length);
    for (const subject of csSubjects) { expect(subject.id).toMatch(/^[A-Z]{2,4}$/); expect(['CS', 'DS', 'AL', 'MY', 'PY', 'SQL']).not.toContain(subject.id); for (const topic of subject.topics) expect(topic.id).toMatch(new RegExp(`^${subject.id}-\\d{2}$`)); }
    expect(csTopicOf('OS-0204')?.id).toBe('OS-02'); expect(csTopicOf('OS-02')?.title).toBe('CPU 스케줄링'); for (const id of ['OS-9901', 'CS-101', 'OS', 'OS-020']) expect(csTopicOf(id), id).toBeUndefined(); expect(subjectOf('OS-0101')?.title).toBe('운영체제'); expect(subjectOf('ZZ-0101')).toBeUndefined();
    expect(loadedCs('OS-01')).toBe(await loadCs('OS-01'));
  });
  it('주제마다 10~12문제이고 난이도와 문제 종류가 섞여 있다', () => {
    for (const subject of csSubjects) expect([...subject.topics].sort((a, b) => a.id.localeCompare(b.id)).map(topic => topic.count - (more[topic.id] ?? 0)), subject.title).toEqual([...Array(['DB', 'AI', 'SE', 'DM', 'IE', 'PL', 'SP', 'ED'].includes(subject.id) ? 0 : 6).fill(11), ...Array({ OS: 4, CA: 6, NW: 4, DB: 8, AI: 10, SE: 8, DM: 8, IE: 7, PL: 7, SP: 6, ED: 10 }[subject.id]!).fill(10)]); expect(questions).toHaveLength(18 * 11 + 78 * 10 + 13);
    for (const { topic, content } of all) {
      expect(content.questions.map(question => question.id)).toEqual(Array.from({ length: topic.count }, (_, i) => topic.id + String(i + 1).padStart(2, '0')));
      const levels = content.questions.map(question => question.level); expect(levels, topic.id).toEqual([...levels].sort((a, b) => ['입문', '기초', '중급'].indexOf(a) - ['입문', '기초', '중급'].indexOf(b))); expect(levels.filter(level => level === '입문')).toHaveLength(3); expect(levels.filter(level => level === '중급').length).toBeGreaterThanOrEqual(3);
      expect(new Set(content.questions.map(question => question.form)).size, topic.id).toBeGreaterThanOrEqual(4); expect(content.parts.length).toBeGreaterThanOrEqual(4); expect(content.terms.length).toBeGreaterThanOrEqual(5); expect(content.mistakes).toHaveLength(3);
    }
  });
  it.each(questions.map(question => [question.id, question.title, question] as const))('%s %s: 적은 답이 맞고 힌트가 답을 말하지 않는다', (_, __, question) => {
    const right = question.form === 'choice' ? [question.right.join()] : question.form === 'number' ? [question.answer + question.unit] : question.form === 'word' ? [question.answers[0]] : question.form === 'order' ? [question.items.map((_, i) => i).join()] : question.form === 'essay' ? ['내 답', question.marks.map((_, i) => i).join()] : question.blanks.map(list => list[0]);
    expect(gradeCs(question, right)).toMatchObject({ right: true }); expect(gradeCs(question, right.map(() => '')).right).toBe(false); expect(answerText(question)).not.toMatch(/undefined|\[\[/); expect(question.explain.length).toBeGreaterThan(20); expect(question.hint).toMatch(/[.?]$/); expect(question.ask).toMatch(/[.?]$/);
    if (question.form === 'choice') { expect(question.options).toHaveLength(question.id === 'OS-0102' ? 5 : 4); expect(new Set(question.options).size).toBe(question.options.length); if (question.right.length > 1) expect(question.ask).toContain('**모두**'); }
    if (question.form === 'word') for (const answer of question.answers.slice(0, 2)) expect(question.hint + question.ask, question.id).not.toContain(answer);
    if (question.form === 'number' && question.answer > 9) expect(question.hint).not.toContain(String(question.answer));
    if (question.form === 'fill') { expect(blankCount(question.grid)).toBe(question.blanks.length); expect(question.grid.rows.flat().map(blankAt).filter(at => at !== undefined)).toEqual(question.blanks.map((_, i) => i)); for (const row of question.grid.rows) expect(row).toHaveLength(question.grid.head.length); }
    if (question.form === 'order') { const order = mixOrder(question.id, question.items.length); expect([...order].sort((a, b) => a - b)).toEqual(question.items.map((_, i) => i)); expect(order).not.toEqual(question.items.map((_, i) => i)); expect(mixOrder(question.id, question.items.length)).toEqual(order); }
  });
  it('고르기의 정답 자리가 한쪽에 몰리지 않는다', () => {
    const places = [0, 0, 0, 0]; for (const question of questions) if (question.form === 'choice' && question.right.length === 1) places[question.right[0]]++; for (const count of places) expect(count).toBeGreaterThanOrEqual(3); expect(Object.keys(formNames)).toHaveLength(6);
  });
});

describe('계산 문제의 답을 따로 만든 계산으로 확인한다', () => {
  const time = (id: string, rule: Rule, what: 'wait' | 'turn') => { const question = find(id, 'number'); expect(schedule(jobs(question.table!), rule).averages[what], id).toBe(question.answer); };
  it('CPU 스케줄링', () => {
    time('OS-0204', 'sjf', 'wait'); time('OS-0205', 'fcfs', 'wait'); time('OS-0207', 'rr', 'turn'); time('OS-0208', 'srtf', 'wait');
    const fill = find('OS-0206', 'fill'), plan = schedule([['A', 5], ['B', 3], ['C', 1]].map(([name, need]) => ({ name, come: 0, need }) as Job), 'rr'); expect(plan.slices.map(({ from, to }) => `${from}~${to}`)).toEqual(fill.grid.rows.map(row => row[0])); expect(plan.slices.slice(1).map(({ who }) => 'ABC'[who])).toEqual(fill.blanks.map(list => list[0]));
  });
  it('프로세스의 수, 상태와 문맥 교환', () => {
    expect(number('OS-0107')).toBe(2 ** find('OS-0107', 'number').code!.match(/fork/g)!.length); expect(number('OS-0110')).toBe(2 / (8 + 2) * 100);
    let now: Moment = { running: 0, ready: [1], waiting: [2], ended: [] }; now = happen(now, { cause: 'timeout', who: 0 }); expect(now).toMatchObject({ running: 1, ready: [0], waiting: [2] }); now = happen(now, { cause: 'ready', who: 2 }); expect(now).toMatchObject({ running: 1, ready: [0, 2], waiting: [] }); now = happen(now, { cause: 'io', who: 1 }); expect(now).toMatchObject({ running: 0, ready: [2], waiting: [1] });
    expect(find('OS-0108', 'fill').blanks.map(list => list[0])).toEqual(['P2', 'P3', 'P1', 'P2']);
  });
  it('더 필요한 양과 하나뿐인 안전한 차례', () => {
    const { grid, blanks } = find('OS-0308', 'fill'); for (const row of grid.rows) for (const kind of [0, 1]) { const at = blankAt(row[5 + kind]); expect(Number(at === undefined ? row[5 + kind] : blanks[at][0]), row[0]).toBe(Number(row[1 + kind]) - Number(row[3 + kind])); }
    const order = find('OS-0309', 'order'), rows = order.table!.rows; expect(safeOrders([3], rows.map(row => [Number(row[2])]), rows.map(row => [Number(row[1]) - Number(row[2])])).map(list => list.map(who => rows[who][0]))).toEqual([order.items]);
  });
  it('주소, 단편화와 평균 시간', () => {
    const { grid, blanks } = find('OS-0404', 'fill'); for (const [logical, ...cells] of grid.rows) { const { page, offset } = translate({ size: 1024, table: [] }, Number(logical)); expect(cells.map(cell => Number(blankAt(cell) === undefined ? cell : blanks[blankAt(cell)!][0]))).toEqual([page, offset]); }
    expect(translate({ size: 1024, table: find('OS-0405', 'number').table!.rows.map(row => Number(row[1])) }, 2100).address).toBe(number('OS-0405')); expect(Math.ceil(10000 / 4096) * 4096 - 10000).toBe(number('OS-0406')); expect(32 - Math.log2(4096)).toBe(number('OS-0408')); expect(0.9 * (10 + 100) + 0.1 * (10 + 200)).toBeCloseTo(number('OS-0409'), 9);
  });
  it('페이지 교체', () => {
    for (const [id, rule] of [['OS-0504', 'fifo'], ['OS-0505', 'lru'], ['OS-0508', 'opt']] as [string, Swap][]) { const question = find(id, 'number'); expect(replacePages(numbers(question), 3, rule).faults, id).toBe(question.answer); }
    const { grid, blanks } = find('OS-0506', 'fill'), { turns } = replacePages(grid.rows.map(row => Number(row[0])), 3, 'lru'); expect(turns.map(turn => turn.hit ? '적중' : '부재')).toEqual(grid.rows.map(row => row[1])); expect(turns.flatMap(turn => turn.out ?? [])).toEqual(blanks.map(list => Number(list[0])));
  });
  it('디스크', () => {
    const disk = { last: 199, head: 60, requests: numbers(find('OS-0604', 'number')) }; for (const [id, rule] of [['OS-0604', 'fcfs'], ['OS-0605', 'sstf'], ['OS-0607', 'look'], ['OS-0608', 'scan']] as [string, Sweep][]) { expect(numbers(find(id, 'number'))).toEqual(disk.requests); expect(sweepDisk(disk, rule).total, id).toBe(number(id)); }
    expect(sweepDisk(disk, 'scan').order).toEqual(find('OS-0606', 'fill').blanks.map(list => Number(list[0]))); expect(60000 / 6000 / 2).toBe(number('OS-0609'));
  });
});

describe('답 읽기', () => {
  it('단위, 쉼표, 전각 숫자와 분수를 읽고 다른 글은 읽지 않는다', () => {
    expect([['4.75', ''], [' 4.75 초', '초'], ['４．７５초', '초'], ['19/4', '초'], ['7,220', ''], ['20 %', '%'], ['120NS', 'ns'], ['-3', ''], ['12,288,000', '']].map(([text, unit]) => readNumber(text, unit))).toEqual([4.75, 4.75, 4.75, 4.75, 7220, 20, 120, -3, 12288000]);
    for (const text of ['', '약 5', '5개쯤', '1,2', '3/0', '1e3', 'Infinity', '4.75.1']) expect(readNumber(text), text).toBeUndefined();
  });
  it('용어는 띄어쓰기와 대소문자를 가리지 않는다', () => {
    expect(['프로세스제어블록', ' pcb ', 'P.C.B', 'Process Control-Block'].every(text => sameWord(text, ['프로세스 제어 블록', 'PCB', 'process control block']))).toBe(true); expect(['', '...', '프로세스', 'PCBs'].some(text => sameWord(text, ['PCB']))).toBe(false);
  });
  it('틀린 까닭을 문제 종류에 맞게 알려 준다', () => {
    const many = find('OS-0102', 'choice'); expect(gradeCs(many, ['1,3']).note).toBe('더 고를 것이 있습니다.'); expect(gradeCs(many, ['0,1,3,4']).note).toBe('맞지 않는 것이 섞여 있습니다.'); expect(gradeCs(find('OS-0107', 'number'), ['여덟']).note).toBe('숫자로 적으세요.'); expect(gradeCs(find('OS-0106', 'order'), ['0,1,3,2,4']).note).toBe('3번째부터 다릅니다.');
    expect(gradeCs(find('OS-0108', 'fill'), ['P2', 'p3', 'P3', 'P2'])).toEqual({ right: false, note: '빈칸 4개 가운데 1개가 다릅니다.', marks: [true, true, false, true] });
  });
  it('받침에 맞는 조사를 붙인다', () => { expect(['P1', 'P2', 'P3', '10', '프로세스', '스레드들', 'A'].map(word => josa(word, '이', '가'))).toEqual(['P1이', 'P2가', 'P3이', '10이', '프로세스가', '스레드들이', 'A가']); expect(['100', '128', '256', '512', '번', '길'].map(word => josa(word, '으로', '로'))).toEqual(['100으로', '128로', '256으로', '512로', '번으로', '길로']); });
});
