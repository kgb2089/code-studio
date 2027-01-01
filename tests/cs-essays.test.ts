import { describe, expect, it } from 'vitest';
import { addBytes, bitsOf } from '../src/learning/cs/arch/engine/number';
import { pipeline, readCode } from '../src/learning/cs/arch/engine/pipe';
import { answerText, fullMarks, gradeCs } from '../src/learning/cs/check';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import { subnet, sameNet } from '../src/learning/cs/net/engine/subnetting';

const topics = csSubjects.filter(subject => !['DB', 'AI', 'SE', 'DM', 'IE', 'PL', 'SP', 'ED'].includes(subject.id)).flatMap(subject => subject.topics.filter(topic => Number(topic.id.slice(-2)) <= 6)), contents = await Promise.all(topics.map(topic => loadCs(topic.id)));
const essays = contents.map(content => { const found = content.questions[10]; if (found.form !== 'essay') throw new Error(found.id); return found; });
const find = (id: string) => essays.find(essay => essay.id === id)!, plain = (text: string) => text.replace(/[`*]/g, '');

describe('세 과목의 서술형', () => {
  it('열여덟 주제마다 마지막에 하나씩 있고 앞의 열 문제는 서술형이 아니다', () => { expect(essays).toHaveLength(18); for (const [i, content] of contents.entries()) { expect(topics[i].count).toBeGreaterThanOrEqual(11); expect(essays[i].id).toBe(`${topics[i].id}11`); expect(content.questions.slice(0, 10).some(question => question.form === 'essay')).toBe(false); } expect(new Set(essays.map(essay => essay.title)).size).toBe(18); });
  it.each(essays.map(essay => [essay.id, essay.title, essay] as const))('%s %s: 만점은 4점이고 기준과 모범 답안이 갖추어져 있다', (_, __, essay) => {
    expect(essay.level).toBe('중급'); expect(fullMarks(essay)).toBe(4); expect(essay.marks.length).toBe(3); expect(essay.lines.length).toBeGreaterThanOrEqual(3); expect(answerText(essay)).toBe(essay.lines.join('\n'));
    // 까닭을 묻는 기준이 있고, 기준은 채점하는 사람이 고를 수 있게 "…썼다"나 "…설명했다"로 끝난다.
    expect(Math.max(...essay.marks.map(([, points]) => points))).toBe(2); for (const [text] of essay.marks) expect(text).toMatch(/[썼했]다$/); expect(essay.ask).toMatch(/까닭|방법|차례/); expect(essay.ask).toMatch(/[.?]$/);
    for (const line of essay.lines) { expect(line).toMatch(/다\.$/); expect(plain(essay.hint)).not.toContain(plain(line)); }
    expect(gradeCs(essay, ['답', '0,1,2'])).toEqual({ right: true, note: '4점 만점입니다.' }); expect(gradeCs(essay, ['답', '']).right).toBe(false);
  });
});

describe('모범 답안의 값은 앱의 계산기와 같다', () => {
  const says = (id: string, ...parts: string[]) => { const text = answerText(find(id)); for (const part of parts) expect(text, id).toContain(part); };
  it('공유 변수: 읽기와 쓰기를 섞은 모든 차례의 결과가 4, 5, 6이다', () => {
    const results = new Set<number>(), run = (order: string) => { let count = 5; const saw: Record<string, number> = {}, did: Record<string, number> = { A: 0, B: 0 }; for (const who of order) { if (did[who]++ === 0) saw[who] = count; else count = saw[who] + (who === 'A' ? 1 : -1); } return count; };
    for (const order of ['AABB', 'ABAB', 'ABBA', 'BAAB', 'BABA', 'BBAA']) results.add(run(order)); expect([...results].sort()).toEqual([4, 5, 6]); expect(run('ABAB')).toBe(4); expect(run('ABBA')).toBe(6); says('OS-0311', '4, 5, 6', '마지막 값은 4');
  });
  it('TLB와 주소 지정', () => { says('OS-0411', `${5 + 80}ns`, `${5 + 80 * 2}ns`); says('CA-0411', `${2 ** 8}칸`, `${(2 ** 16).toLocaleString('en')}칸`); });
  it('4비트 덧셈', () => { const sum = 5 + 6; expect(bitsOf(sum, 4)).toBe('1011'); expect(sum - 16).toBe(-5); expect(sum).toBeGreaterThan(7); says('CA-0111', '1011', '−5'); expect(addBytes(100, 50).overflow).toBe(true); });
  it('단정도와 배정도', () => { expect(Math.fround(2 ** 24 + 1)).toBe(2 ** 24); expect(2 ** 24 + 1).toBe(16777217); expect((2 ** 24 + 1).toString(2)).toHaveLength(25); });
  it('명령어 재배치: 답의 차례는 멈추지 않고, 다른 차례도 해설과 같다', () => {
    const lines = find('CA-0511').code!.split('\n').map(line => line.slice(2)), total = (order: number[]) => pipeline(readCode(order.map(i => lines[i - 1]).join('\n')), true).total;
    expect(total([1, 2, 3, 4])).toBe(10); expect(total([1, 3, 2, 4])).toBe(8); expect(total([3, 1, 4, 2])).toBe(8); expect(total([1, 3, 4, 2])).toBe(9); says('CA-0511', '10클록', '8클록', '2클록');
  });
  it('서브넷', () => { expect(subnet('192.168.20.30', 27).network).toBe('192.168.20.0'); expect(subnet('192.168.20.40', 27).network).toBe('192.168.20.32'); expect(sameNet('192.168.20.30', '192.168.20.40', 26)).toBe(true); says('NW-0211', '192.168.20.0', '192.168.20.32'); });
  it('윈도와 거리 벡터', () => { says('NW-0411', '3,000', `${Math.min(4000, 3000) - 2500}바이트`); says('NW-0511', `B는 ${1 + 2}으로`); });
});

describe('보강한 설명', () => {
  it('TCP 플래그 여섯 개와 파이프라인의 빈틈 채우기가 있다', async () => {
    const tcp = await loadCs('NW-03'), flags = tcp.parts.find(part => part.title.includes('깃발'))!; expect(flags.table!.rows.map(row => row[0])).toEqual(['SYN', 'ACK', 'FIN', 'RST', 'PSH', 'URG']); expect(tcp.terms.map(([word]) => word)).toEqual(expect.arrayContaining(['PSH', 'URG']));
    const pipe = await loadCs('CA-05'), text = JSON.stringify(pipe.parts); for (const word of ['지연된 적재', '무연산(NOP)', '명령어 재배치']) expect(text).toContain(word);
    const codes = pipe.parts.find(part => part.title.includes('빈틈을'))!.table!.rows; expect(codes).toHaveLength(3); const total = (cell: string) => pipeline(readCode(cell.split(' → ').map(line => line === 'LW R1' ? 'LW R1, 0(R2)' : line).join('\n')), true).total; expect(total(codes[0][1]) - total(codes[2][1])).toBe(1);
  });
});
