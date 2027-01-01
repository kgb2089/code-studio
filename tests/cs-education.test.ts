import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blankAt, gradeCs } from '../src/learning/cs/check';
import { csSubjects, csTopics, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import { oldYears, scopeOf, yearsOf } from '../src/learning/examScope';
import { recordAnswer, solvedIn } from '../src/learning/grammar/records';
import { parseWorkspace, serializeBackup } from '../src/storage/backup';
import { createInitialData, DEFAULT_SETTINGS } from '../src/storage/defaults';

const topics = csSubjects.find(subject => subject.id === 'ED')!.topics, contents = await Promise.all(topics.map(topic => loadCs(topic.id))), questions = contents.flatMap(content => content.questions), whole = JSON.stringify(contents);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
/** 빈칸에 답을 넣은 표 */
const done = (id: string) => { const { grid, blanks } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => { const at = blankAt(cell); return at === undefined ? cell : cell.replace(/\[\[\d+\]\]/, blanks[at][0]); })); };

describe('설계표대로 만든 과목', () => {
  it('열 주제와 문제 종류의 수', () => {
    expect(topics.map(topic => topic.id)).toEqual(Array.from({ length: 10 }, (_, i) => `ED-${String(i + 1).padStart(2, '0')}`)); expect(csTopics.at(-1)!.id).toBe('ED-10'); expect(questions).toHaveLength(100);
    const count = contents.map(content => (['word', 'fill', 'choice', 'order', 'essay'] as const).map(form => content.questions.filter(question => question.form === form).length));
    expect(count).toEqual([[4, 3, 2, 0, 1], [4, 3, 2, 0, 1], [3, 1, 3, 2, 1], [3, 2, 1, 3, 1], [3, 2, 3, 0, 2], [4, 2, 3, 0, 1], [3, 3, 0, 3, 1], [1, 2, 3, 0, 4], [2, 2, 4, 1, 1], [3, 2, 4, 0, 1]]);
    for (const content of contents) { const last = content.questions.at(-1)!; expect(last.form).toBe('essay'); if (last.form === 'essay') expect(last.marks.reduce((sum, [, points]) => sum + points, 0)).toBeGreaterThanOrEqual(4); }
  });
  it('해설마다 근거의 자리나 고시문이 아닌 자료임을 적는다', () => {
    for (const { id, explain } of questions) { expect(explain, id).toMatch(/근거: (2022|2015) |고시문이 아닌 자료: /); for (const [, rest] of explain.matchAll(/근거: ([^.]+)/g)) expect(rest, id).toMatch(/정보|총론|인공지능 기초|소프트웨어와 생활/); }
    // 고시문에 이름이 없는 이론은 모두 밝혀 적는다.
    for (const { id, title, ask, explain } of questions) if (/가네|ARCS|ASSURE|타일러|페퍼트|STAD|JIGSAW|언플러그드|국정도서|검정도서|인정도서/.test(title + ask)) expect(explain, id).toMatch(/고시문이 아닌 자료/);
  });
  it('따온 말은 고시문과 글자까지 대조한 것뿐이다', () => {
    // 고시문 파일은 저장소에 없다. 대조를 마친 말의 목록과 견주므로, 따온 말을 고치면 다시 대조해야 한다.
    const checked = new Set<string>(JSON.parse(readFileSync('tests/ed-quotes.json', 'utf8'))), used = new Set([...whole.matchAll(/‘([^’]+)’/g)].map(([, quote]) => quote).filter(quote => quote.trim())); expect([...used].filter(quote => !checked.has(quote))).toEqual([]); expect([...checked].filter(quote => !used.has(quote))).toEqual([]); expect(used.size).toBeGreaterThan(60);
  });
  it('정보윤리와 저작권은 다시 만들지 않고 정보통신윤리로 보낸다', () => { expect(whole).toContain('**정보통신윤리** 과목에서 배'); for (const topic of ['저작인접권', 'CCL', '잊힐 권리', '개인정보 자기결정권']) expect(whole).not.toContain(topic); });
});
describe('임용 표시', () => {
  it('주제마다 나온 문항 수와 학년도', () => {
    expect(topics.map(({ id }) => scopeOf(id)!.asked.length)).toEqual([12, 24, 15, 9, 14, 9, 6, 7, 6, 0]); expect(topics.map(({ id }) => scopeOf(id)!.old?.length ?? 0)).toEqual([2, 5, 3, 4, 2, 0, 0, 1, 1, 1]);
    expect(yearsOf(scopeOf('ED-06')!)).toEqual([2022, 2023, 2024, 2026, 2027]); expect(yearsOf(scopeOf('ED-07')!)).toEqual([2018, 2021, 2022, 2024, 2025]); expect(scopeOf('ED-10')!.old!.map(({ year }) => year)).toEqual([oldYears[2]]); for (const { id } of topics) expect(scopeOf(id)!.element).toBeTruthy();
  });
});
describe('답을 다른 방법으로 확인한다', () => {
  const grade = (id: string, ...answers: string[]) => gradeCs(questions.find(question => question.id === id)!, answers).right;
  it('띄어쓰기와 가운뎃점을 달리 적어도 맞고 다른 낱말은 틀린다', () => {
    expect(grade('ED-0101', '디지털문화 소양')).toBe(true); expect(grade('ED-0101', '정보문화소양')).toBe(false); expect(grade('ED-0204', '지식이해', '과정 기능', '가치·태도', '과정기능')).toBe(true); expect(grade('ED-0204', '지식·이해', '과정·기능', '가치·태도', '지식·이해')).toBe(false); expect(grade('ED-0608', '운영 관리자')).toBe(true); expect(grade('ED-0601', '지도학습')).toBe(false); expect(grade('ED-0705', '68시간'.replace('시간', ''), '680', '4', '1')).toBe(true);
  });
  it('내용 요소의 학교급과 범주가 설명의 표와 같다', () => {
    const level = contents[1].parts[2].table!.rows, [middle, high] = [1, 2].map(at => level.map(row => row[at]).join(' ')); for (const [element, school] of done('ED-0205')) { const word = element.replace(/[‘’]/g, '').split(/ 및 |와 |과 /)[0].replace('데이터 구조화', '구조화'); expect((school === '중학교' ? middle : high).includes(word), element).toBe(true); expect((school === '중학교' ? high : middle).includes(word), element).toBe(false); }
    const kinds = contents[1].parts[1].table!.rows.map(row => row[0]); for (const [element, kind] of done('ED-0204')) { expect(kinds).toContain(kind); expect(/하기’$/.test(element)).toBe(kind === '과정·기능'); }
  });
  it('과목의 구분과 영역이 설명의 표와 같다', () => {
    const kinds = contents[6].parts[1].table!.rows; for (const [subject, kind] of done('ED-0703')) expect(kinds.find(row => row[0] === kind)![1].split(', ')).toContain(subject); expect(done('ED-0708').map(row => row[1]).sort()).toEqual(['데이터 과학', '소프트웨어와 생활', '인공지능 기초', '정보']);
    expect(done('ED-0607').map(row => row[1])).toEqual(contents[5].parts[0].table!.rows.map(row => row[0])); const asked = find('ED-0602', 'choice'); expect(asked.options.filter(option => !contents[5].parts[0].table!.rows.some(row => row[0] === option))).toEqual([asked.options[asked.right[0]]]);
    expect(done('ED-0105').map(row => [row[0], new Set([...row[1].split(', '), row[2]])])).toEqual(contents[0].parts[3].table!.rows.map(row => [row[0], new Set(row[1].split(', '))]));
  });
  it('가네의 사태와 ASSURE의 차례가 설명과 같다', () => {
    const events = contents[3].parts[0].table!.rows.map(row => row[1]); expect(events).toHaveLength(9); expect(done('ED-0405').map(row => row[1])).toEqual(events.slice(5, 8)); expect(find('ED-0401', 'word').answers[0]).toBe(events[8]); expect(find('ED-0404', 'order').items).toHaveLength(5); expect(contents[3].parts[2].list!.map(line => line[2]).join('')).toBe('ASSURE'); expect(find('ED-0406', 'order').items).toHaveLength(6);
  });
  it('시간 셈', () => { expect(68 - 51).toBe(17); expect(find('ED-0710', 'essay').lines.join(' ')).toContain('17시간'); expect(34 / 2).toBe(17); expect(done('ED-0705').map(row => row[1])).toEqual(['68시간', '680시간', '4학점', '1학점']); });
});
describe('학생 코드가 일으키는 일', () => {
  const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
  it('설명의 표와 따라가기 문제', () => {
    let total = 1, goal = 0; const rows = [['시작', '1', '0']]; for (const i of range(1, 4)) { total += i; goal += i; rows.push([String(i), String(total), String(goal)]); } expect(contents[7].parts[2].table!.rows).toEqual(rows);
    let sum = 0; expect(done('ED-0803')).toEqual(range(1, 4).map(i => { sum += i; return [i, i, sum].map(String); }));
  });
  it('순서도, 경계값과 가장 큰 수', () => {
    const add = (limit: (i: number) => boolean, step: number) => { let sum = 0, i = 1, turns = 0; while (limit(i) && turns < 1000) { sum += i; i += step; turns++; } return turns === 1000 ? '끝나지 않음' : sum; };
    expect(add(i => i < 10, 0)).toBe('끝나지 않음'); expect(add(i => i < 10, 1)).toBe(45); expect(add(i => i <= 10, 0)).toBe('끝나지 않음'); expect(add(i => i <= 10, 1)).toBe(55); expect(find('ED-0806', 'essay').explain).toContain('55');
    const edge = find('ED-0807', 'choice'); expect(edge.options.filter(score => (Number(score) > 60) !== (Number(score) >= 60))).toEqual([edge.options[edge.right[0]]]);
    const biggest = (numbers: number[], first: number) => numbers.reduce((best, n) => n > best ? n : best, first); expect(biggest([-3, -7, -1], 0)).toBe(0); expect(biggest([-3, -7, -1], -3)).toBe(-1); expect(find('ED-0808', 'essay').explain).toContain('-1');
  });
  it('구구단의 점수', () => { const { table, lines } = find('ED-0809', 'essay'), points = table!.rows.map(row => parseInt(row[1])); expect(range(1, 9)).not.toContain(9); expect(lines[0]).toContain(`모두 ${points[0] + points[1]}점`); });
  it('도움말의 번호가 코드와 회로의 것과 같다', () => { const { code, table, lines } = find('ED-0910', 'essay'); expect(code).toContain('10번 핀'); expect(table!.rows[1][1]).toBe('9번 핀'); expect(lines[1]).toContain('코드는 10번, 회로는 9번'); });
});
describe('기록과 백업', () => {
  it('앞선 과목의 기록에 새 과목의 기록이 더해지고 백업을 오가도 그대로다', () => {
    const data = createInitialData(), layout = { sidebarWidth: 240, rightPanelWidth: 400, bottomHeight: 200, portraitVizHeight: 300, sidebarOpen: true, rightPanelOpen: true, bottomCollapsed: false };
    let book = recordAnswer(undefined, 'OS-0101', true, 1); book = recordAnswer(book, 'IE-0203', false, 2); const before = structuredClone(book); book = recordAnswer(book, 'ED-0101', true, 3); book = recordAnswer(book, 'ED-1010', true, 4);
    for (const id of Object.keys(before.answers)) expect(book.answers[id]).toEqual(before.answers[id]); expect(solvedIn(book, 'ED-01')).toBe(1); expect(solvedIn(book, 'OS-01')).toBe(1);
    const turn = (theory: typeof book) => parseWorkspace(serializeBackup(data.projects, data.files, { settings: DEFAULT_SETTINGS, session: { ...data.session, theory }, layout })).extras!.session.theory; expect(turn(before)).toEqual(before); expect(turn(book)).toEqual(book);
  });
});
