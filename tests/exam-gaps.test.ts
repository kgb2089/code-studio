import { describe, expect, it } from 'vitest';
import { loadCs } from '../src/learning/cs/subjects';
import { blankAt } from '../src/learning/cs/check';
import type { CsQuestion, Grid } from '../src/learning/cs/types';

// 2027학년도 시험지에서 드러난 빈칸을 채운 설명과 문제. 적힌 값을 따로 만든 계산으로 다시 구한다.
const topic = async (id: string) => { const content = await loadCs(id), part = (word: string) => content.parts.find(each => each.title.includes(word))!; return { part, ask: (question: string) => content.questions.find(each => each.id === question)! }; };
const fill = (question: CsQuestion) => { if (question.form !== 'fill') throw new Error(question.id); return { ...question, blanks: question.blanks.map(list => list[0]) }; };
/** 빈칸을 답으로 채운 표 */
const done = (question: CsQuestion) => { const { grid, blanks } = fill(question); return grid.rows.map(row => row.map(cell => blankAt(cell) === undefined ? cell : blanks[blankAt(cell)!])); };
const num = (text: string) => Number(text.replace('−', '-').replace(',', ''));

describe('파일과 입출력', async () => {
  const { part, ask } = await topic('OS-10');
  /** 빈 블록 가운데 가장 작은 것을 파일의 끝에 잇는다. */
  const grow = (before: Map<number, number>, start: number) => { const after = new Map(before), free = Math.min(...[...before].filter(([, next]) => next === 0).map(([block]) => block)); let end = start; while (after.get(end)! > 0) end = after.get(end)!; return after.set(end, free).set(free, -1); };
  it('FAT에 블록을 더한다', () => {
    const [before, after] = part('FAT를').table!.rows.map(row => new Map(row.slice(1).map((cell, i) => [i + 1, num(cell)]))); expect([...grow(before, 2)]).toEqual([...after]);
    const rows = done(ask('OS-1011')).map(row => row.map(num)); expect([...grow(new Map(rows.map(([block, old]) => [block, old])), 1)]).toEqual(rows.map(([block, , now]) => [block, now])); expect(rows.filter(([, old, now]) => old !== now)).toHaveLength(2);
  });
  it('위치로 블록을 찾고 남는 자리를 구한다', () => {
    const question = fill(ask('OS-1012')), next = new Map(question.table!.rows.map(row => row.map(Number)) as [number, number][]); let block = 1; for (let i = 0; i < Math.floor(700 / 512); i++) block = next.get(block)!; expect(question.blanks).toEqual([block, 700 % 512, Math.ceil(1300 / 512) * 512 - 1300].map(String));
    expect([Math.floor(1500 / 1024), 1500 % 1024, 3 * 1024 - 2600]).toEqual([1, 476, 472]); expect(part('위치로').text[1]).toContain('476'); expect(part('위치로').list![0]).toContain('472바이트');
  });
});

describe('운영체제 개요', async () => {
  const { part, ask } = await topic('OS-07'); type Work = [number, number, number];
  /** 1초씩 흘려 보며 CPU를 쓴 때를 적는다. together가 거짓이면 앞 작업이 끝나야 다음 작업을 시작한다. */
  const run = (works: Work[], together: boolean) => {
    const left = works.map(work => [...work]), at = works.map(() => 0), used: number[][] = works.map(() => []); let holder = -1, now = 0;
    const cpu = (who: number) => at[who] === 0 || at[who] === 2;
    for (; at.some(step => step < 3); now++) {
      if (holder < 0 || !cpu(holder)) holder = works.findIndex((_, who) => cpu(who) && (together || at.slice(0, who).every(step => step === 3)));
      const moving = works.map((_, who) => who).filter(who => who === holder || at[who] === 1);
      if (holder >= 0) used[holder].push(now); for (const who of moving) if (--left[who][at[who]] === 0) at[who]++;
    }
    return { used, end: now, second: used.map((times, who) => times[works[who][0]]) };
  };
  const spans = (times: number[]) => { const out: string[] = []; for (let i = 0; i < times.length;) { let j = i; while (times[j + 1] === times[j] + 1) j++; out.push(`${times[i]}~${times[j] + 1}`); i = j + 1; } return out.join(', '); };
  it('설명의 시간표', () => { const works: Work[] = [[2, 5, 3], [4, 2, 1]]; for (const [i, row] of part('같은 두 일').table!.rows.entries()) { const { used, end } = run(works, i === 1); expect(row.slice(1)).toEqual([...used.map(spans), `${end}초`]); } });
  it('문제의 시간표', () => { const works: Work[] = [[3, 4, 2], [5, 1, 2]]; for (const [i, row] of done(ask('OS-0711')).entries()) { const { second, end } = run(works, i === 1); expect(row.slice(1).map(Number)).toEqual([...second, end]); } });
});

describe('네트워크', async () => {
  const flow = await topic('NW-04'), signal = await topic('NW-07');
  it('순서 번호: 옛것과 새것이 겹치지 않는 가장 큰 창', () => {
    const range = (from: number, count: number, size: number) => Array.from({ length: count }, (_, i) => (from + i) % size);
    /** 창을 모두 받고 확인이 사라졌을 때, 다시 온 옛 번호가 받는 쪽이 기다리는 번호와 겹치지 않아야 한다. */
    const safe = (size: number, window: number, wait: number) => !range(0, window, size).some(old => range(window, wait, size).includes(old)), biggest = (size: number, wide: boolean) => { let best = 0; for (let n = 1; n <= size; n++) if (safe(size, n, wide ? n : 1)) best = n; return best; }, least = (window: number, wide: boolean) => { let size = window; while (!safe(size, window, wide ? window : 1)) size++; return size; };
    expect(fill(flow.ask('NW-0412')).blanks.map(Number)).toEqual([biggest(8, false), biggest(8, true), least(5, false), least(5, true)]);
    for (const bits of [2, 3, 4]) expect([biggest(2 ** bits, false), biggest(2 ** bits, true)]).toEqual([2 ** bits - 1, 2 ** (bits - 1)]); expect(safe(4, 4, 1)).toBe(false); expect(safe(4, 3, 1)).toBe(true); expect(flow.part('순서 번호').table!.rows).toHaveLength(2);
  });
  it('차분 맨체스터: 규칙대로 그린 것과 적힌 방향이 같다', () => {
    const word = (up: boolean) => up ? '올라감' : '내려감', plain = (bits: string[]) => bits.map(bit => word(bit === '1')), differ = (bits: string[], last: number) => bits.map(bit => { const start = bit === '0' ? 1 - last : last; last = 1 - start; return word(start === 0); }), level = (bits: string[]) => { let now = 0; return bits.map(bit => { if (bit === '1') now = 1 - now; return now ? '높음' : '낮음'; }); };
    const { head, rows } = signal.part('차분 맨체스터').table!; expect(rows.map(row => row.slice(1))).toEqual([plain(head.slice(1)), differ(head.slice(1), 1)]);
    const question = signal.ask('NW-0711'), bits = (question as { grid: Grid }).grid.head.slice(1); expect(bits.join('')).toBe('10110'); expect(done(question).map(row => row.slice(1))).toEqual([level(bits), plain(bits), differ(bits, 0)]);
  });
});

it('캐시: 주소를 나누어 찾은 값', async () => {
  const { part, ask } = await topic('CA-06'), question = ask('CA-0612'), table = question.table!; expect(table).toMatchObject({ head: part('집합 연관').table!.head, rows: part('집합 연관').table!.rows });
  const find = (address: string) => { const value = parseInt(address, 16), tag = value >> 4, set = value >> 2 & 3, offset = value & 3, row = table.rows[set], at = [1, 3].find(i => row[i] && parseInt(row[i], 16) === tag); return [tag.toString(16).toUpperCase(), String(set), String(offset), at ? row[at + 1].split(' ')[offset] : '실패']; };
  expect(find('5A')).toEqual(['5', '2', '2', 'E6']); for (const [address, ...rest] of done(question)) expect(rest).toEqual(find(address));
});

describe('인공지능', async () => {
  const logic = await topic('AI-06'), predicate = await topic('AI-07'), group = await topic('AI-09');
  it('순방향 추론: 약속대로 쓴 규칙의 수', () => {
    const question = logic.ask('AI-0611'); if (question.form !== 'number') throw new Error(); const rules = [...question.code!.matchAll(/규칙 (\d): (.+) → (\w)/g)].map(([, no, need, get]) => ({ no, need: need.split(' ∧ '), get })), facts = new Set(['P']), used: string[] = [];
    for (;;) { const next = rules.find(({ no, need }) => !used.includes(no) && need.every(each => facts.has(each))); if (!next) break; used.push(next.no); facts.add(next.get); } expect(rules).toHaveLength(6); expect(used).toEqual(['5', '2', '1', '4']); expect(used).toHaveLength(question.answer);
    const text = JSON.stringify(logic.part('규칙 기반')); for (const word of ['순방향 추론', '역방향 추론']) expect(text).toContain(word);
  });
  it('정의역에 따라 달라지는 참과 거짓', () => {
    const p = (x: number) => x * x > 2 * x, range = (from: number) => Array.from({ length: 50 }, (_, i) => from + i), say = (yes: boolean) => yes ? '참' : '거짓'; expect(fill(predicate.ask('AI-0711')).blanks).toEqual([p(1), p(-1), range(3).every(p), range(1).every(p), range(1).some(p)].map(say));
    const q = (x: number) => x * x > x; expect(range(2).every(q)).toBe(true); expect(q(0)).toBe(false); expect(predicate.part('정의역').text[1]).toContain('반례');
  });
  it('집단마다 따로 구한 재현율', () => {
    const question = fill(group.ask('AI-0911')), rows = question.table!.rows.filter(row => row[1] === '양성').map(row => row.slice(2).map(Number)), rate = (list: number[][]) => list.reduce((sum, [hit]) => sum + hit, 0) / list.flat().reduce((sum, value) => sum + value, 0) * 100; expect(question.blanks.map(Number)).toEqual([...rows.map(row => rate([row])), rate(rows)]);
    const shown = group.part('집단마다').table!.rows.map(row => row.map(num)); for (const [, , all, hit] of shown) expect(shown.find(row => row[2] === all && row[3] === hit)).toBeDefined(); for (const row of group.part('집단마다').table!.rows) expect(`${num(row[3]) / num(row[2]) * 100}%`).toBe(row[4]); expect(shown[0][2] + shown[1][2]).toBe(shown[2][2]);
  });
});
