import { describe, expect, it } from 'vitest';
import { blankAt } from '../src/learning/cs/check';
import { callSteps, canCall, depthOf, firstAlias, firstArray, firstCalls, firstHeap, firstScope, heapSteps, lineOf, lookup, nests, passSteps, randomAlias, randomArray, randomCalls, randomHeap, randomScope, runHeap, runPass, scopeCode, scopeSteps, troubles, type Pass, type Way } from '../src/learning/cs/lang/engine/memory';
import { bodySame, declareSame, derive, deriveSteps, firstGroup, firstGuard, firstKinds, firstPair, groupSteps, guardSteps, guardText, kindSteps, leftFirst, lineText, pairSteps, pairText, parse, phrases, randomGroup, randomGuard, randomKinds, randomPair, rightFirst, runGuard, sortings, usual } from '../src/learning/cs/lang/engine/trace';
import { seeded } from '../src/learning/cs/random';
import { firstCases, pickCases, sortSteps } from '../src/learning/cs/sorting';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const topics = csSubjects.find(subject => subject.id === 'PL')!.topics, contents = await Promise.all(topics.map(topic => loadCs(topic.id))), questions = contents.flatMap(content => content.questions), whole = JSON.stringify(contents);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, done = (id: string) => { const { grid, blanks } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => { const at = blankAt(cell); return at === undefined ? cell : cell.replace(/\[\[\d+\]\]/, blanks[at][0]); })); };
const picked = (step: WalkStep) => step.options[step.right].label, many = <T>(first: T, make: (random: () => number) => T, count = 80) => [first, ...Array.from({ length: count }, (_, seed) => make(seeded(seed + 1)))];
const sound = (steps: readonly WalkStep[], count: number) => { expect(steps).toHaveLength(count); for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length, step.ask + labels).toBeGreaterThan(1); expect(labels.length).toBeLessThan(6); expect(labels[step.right], step.ask).toBeTruthy(); expect(step.told).toMatch(/다\.$/); labels.forEach((_, i) => { if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); }); expect(JSON.stringify(step) + labels.map((_, i) => step.why(i)).join()).not.toMatch(/undefined|NaN|\[object/); } };
/** 식을 그대로 계산한다. */
const value = (text: string) => Number(new Function(`return ${text.replaceAll('−', '-').replaceAll('×', '*').replaceAll('^', '**')}`)());

it('공식 범위의 다섯 영역을 일곱 주제로 다룬다', () => { expect(topics.map(topic => topic.id)).toEqual(['PL-01', 'PL-02', 'PL-03', 'PL-04', 'PL-05', 'PL-06', 'PL-07']); for (const word of ['추상화', '직교성', 'BNF', '컴파일러', '인터프리터', '구조 동치', '이름 동치', '추상 자료형', '단락 평가', '배정문', '바인딩', '블록', '정적 영역', '동적 영역', '수명', '스택 동적', '값-결과', '이름 전달', '부작용', '이명', '중복 정의']) expect(whole.includes(word), word).toBe(true); });
describe('상황을 나누는 실습', () => {
  it.each(Object.entries(sortings))('%s: 종류마다 둘 이상이고 고른 여섯에 모든 종류가 있다', (_, sorting) => {
    expect(sorting.notes).toHaveLength(sorting.names.length); expect(new Set(sorting.cases.map(item => item.text)).size).toBe(sorting.cases.length); sorting.names.forEach((_, kind) => expect(sorting.cases.filter(item => item.kind === kind).length).toBeGreaterThanOrEqual(2));
    for (const note of sorting.notes) expect(note).toMatch(/다\.$/); for (const item of sorting.cases) { expect(item.why).toMatch(/다\.$/); expect(whole.includes(item.text), item.text).toBe(false); }
    for (const list of many(firstCases(sorting), random => pickCases(sorting, random), 30)) { expect(new Set(list.map(item => item.kind)).size).toBe(sorting.names.length); const steps = sortSteps(sorting, list); sound(steps, 6); steps.forEach((step, i) => expect(picked(step)).toBe(sorting.names[list[i].kind])); }
  });
});
describe('구문', () => {
  it('좌측 유도는 언제나 규칙 하나로 한 걸음씩 가고 문장에서 끝난다', () => {
    phrases.forEach((goal, which) => { const list = derive(parse(goal)), steps = deriveSteps(which); sound(steps, list.length - 1); expect(lineText(list.at(-1)!.line).replace(/\s/g, '')).toBe(goal.replace(/\s/g, ''));
      let now = 'E'; steps.forEach((step, i) => { const [head, body] = picked(step).split(' → '); expect(now.match(/[ETF]/)![0]).toBe(head); expect(['E + T', 'T', 'T * F', 'F', 'a', 'b', 'c', '(E)']).toContain(body); now = now.replace(/[ETF]/, body); expect(now.replace(/\s/g, '')).toBe(lineText(list[i + 1].line).replace(/\s/g, '')); }); });
    const rows = done('PL-0204'), list = derive(parse('a * b')); rows.forEach(([line, rule], i) => { expect(line).toBe(lineText(list[i].line)); if (i) expect(rule).toBe(list[i].rule); });
  });
  it('묶는 방법이 다르면 값도 다르고, 보통의 약속은 계산기와 같다', () => {
    for (const pair of many(firstPair, randomPair, 200)) { const steps = pairSteps(pair), { a, b, c, left, right } = pair; sound(steps, 4); expect(leftFirst(pair)).toBe(value(`(${a} ${left} ${b}) ${right} ${c}`)); expect(rightFirst(pair)).toBe(value(`${a} ${left} (${b} ${right} ${c})`)); expect(leftFirst(pair)).not.toBe(rightFirst(pair)); expect(usual(pair) === 'left' ? leftFirst(pair) : rightFirst(pair)).toBe(value(pairText(pair))); expect(steps[3].told).toContain(String(value(pairText(pair)))); }
    expect(value('10 - (4 - 3)')).toBe(number('PL-0205')); expect(done('PL-0208').map(row => Number(row[2]))).toEqual([value('(12-5)-2'), value('12-(5-2)'), value('2 ** (3 ** 2)')]);
    expect(find('PL-0207', 'choice').options[find('PL-0207', 'choice').right[0]]).toBe(String(value('(2+3)*4'))); expect(number('PL-0107')).toBe('count = count + 25;'.match(/\w+|[^\s\w]/g)!.length); const { ask } = find('PL-0109', 'number'); expect(ask).toContain('60초'); expect([1, 2, 3, 4, 5, 6].find(n => 60 + 2 * n < 17 * n)).toBe(number('PL-0109'));
    const made = new Set<string>(); let s = '01'; for (let i = 0; i < 4; i++) { made.add(s); s = `0${s}1`; } const choice = find('PL-0206', 'choice'); expect(choice.options.flatMap((option, i) => made.has(option) ? [i] : [])).toEqual(choice.right);
  });
});
describe('자료형과 식', () => {
  it('세 가지 동치', () => {
    for (const it of many(firstKinds, randomKinds)) { const steps = kindSteps(it), like = it.list[2].like!; sound(steps, 6); expect(new Set(it.list.map(kind => kind.name)).size).toBe(4); expect(it.list[2].body).toBe(it.list[like].body); const same = (yes: boolean) => yes ? '같다' : '다르다'; expect(steps.map(picked)).toEqual(['다르다', same(it.list[0].body === it.list[1].body), '다르다', '같다', '다르다', same(it.list[0].body === it.list[3].body)]); expect(declareSame(it, like, 2)).toBe(true); expect(bodySame(it, like, 2)).toBe(true); }
    expect(new Set(many(firstKinds, randomKinds).map(it => kindSteps(it).map(picked).join())).size).toBeGreaterThan(1);
    const [one, two, , four] = done('PL-0304').map(row => Number(row[1])); expect([one, two, four]).toEqual([Math.trunc(9 / 4), 9 / 4, 9 / 4.0]); expect(2000 + (3 * 6 + 2) * 4).toBe(number('PL-0306'));
  });
  it('단락 평가는 JavaScript가 부른 것과 같다', () => {
    for (const it of many(firstGuard, randomGuard, 150)) { const called: string[] = [], call = (at: number) => () => { called.push('fgh'[at]); return it.values[at]; }, real = new Function('f', 'g', 'h', `return ${guardText(it)}`)(call(0), call(1), call(2)), got = runGuard(it), steps = guardSteps(it); sound(steps, 5); expect(got.result).toBe(real); expect(got.called.map(at => 'fgh'[at])).toEqual(called); expect(picked(steps[3])).toBe(called.join(' ')); expect(picked(steps[4])).toBe(real ? '참' : '거짓'); expect(called.length).toBeLessThan(3); }
    const said = (text: string) => { let out = ''; new Function('yes', 'no', `return ${text}`)(() => { out += 'Y'; return true; }, () => { out += 'N'; return false; }); return out; }; for (const [text, out] of done('PL-0404')) expect(said(text), text).toBe(out);
    let calls = 0; const small = (k: number) => { calls++; return k < 3; }; for (let i = 1; i <= 4; i++) if (small(i) && small(i + 1)) continue; expect(calls).toBe(number('PL-0408')); expect(value('50 - 20 - 8 + 3')).toBe(number('PL-0403'));
    let a = 1, b = 2, c = 3; a = b += c = 5; expect(done('PL-0406').map(row => Number(row[1]))).toEqual([a, b, c]);
  });
  it('묶는 방향', () => { for (const it of many(firstGroup, randomGroup)) { const steps = groupSteps(it), [a, b, c] = it.less, [p, q, r] = it.power; sound(steps, 5); expect(Number(picked(steps[0]))).toBe(value(`${a} - ${b} - ${c}`)); expect(Number(picked(steps[1]))).toBe(value(`${a} - (${b} - ${c})`)); expect(Number(picked(steps[4]))).toBe(value(`${p} ** ${q} ** ${r}`)); expect((p ** q) ** r).not.toBe(p ** q ** r); } });
});
describe('기억 장소와 참조 영역', () => {
  it('힙의 자리는 가리키는 것이 있을 때만 쓰는 중이다', () => {
    for (const lines of many(firstHeap, randomHeap, 150)) { const { states, found } = runHeap(lines), steps = heapSteps(lines); expect(lines).toHaveLength(6); sound(steps, 6); expect(found).toEqual(expect.arrayContaining([1, 2])); steps.slice(0, 5).forEach((step, i) => expect(picked(step)).toBe(troubles[found[i + 1]]));
      states.forEach(({ points, blocks }) => blocks.forEach((state, at) => { const held = Object.values(points).includes(at); if (state === 'live') expect(held).toBe(true); if (state === 'lost') expect(held).toBe(false); })); for (const [i, line] of lines.entries()) if (line[0] === 'free' || line[0] === 'copy') expect(states[i].blocks[states[i].points[line[0] === 'free' ? line[1] : line[2]]!]).toBe('live');
      expect(parseInt(picked(steps[5]))).toBe(lines.filter(line => line[0] === 'new').length - states.at(-1)!.blocks.filter(state => state !== 'lost').length); }
    let kept = 5, last = 0; for (let i = 0; i < 4; i++) { kept += 2; last = kept + 7; } expect(last).toBe(number('PL-0506'));
    let depth = 0, most = 0; const f = (n: number): number => { most = Math.max(most, ++depth); const a = n > 0 ? f(n - 1) + f(n - 2) : 0; depth--; return a + 1; }; f(4); expect(most * 8).toBe(number('PL-0508'));
  });
  it('정적 영역은 감싼 쪽, 동적 영역은 부른 쪽', () => {
    for (const it of many(firstScope, randomScope, 150)) { const steps = scopeSteps(it), { main, Q, R } = it.vars; sound(steps, 6); const lex = (name: 'x' | 'y') => it.nested ? Q[name] ?? main[name] : main[name], dyn = (name: 'x' | 'y') => R[name] ?? Q[name] ?? main[name]; expect(steps.map(picked)).toEqual([it.nested ? 'Q' : 'main', `${lex('x')}`, `${lex('y')}`, 'R', `${dyn('x')}`, `${dyn('y')}`]); expect([lookup(it, '정적', 'x').value, lookup(it, '동적', 'y').value]).toEqual([lex('x'), dyn('y')]); expect(steps.map(picked).slice(1, 3).join()).not.toBe(steps.map(picked).slice(4).join());
      const code = scopeCode(it).map(line => line.text); expect(code.filter(line => line.includes('출력 x, y'))).toHaveLength(1); expect(code.find(line => line.includes('함수 P'))!.startsWith('    ')).toBe(it.nested); }
    const run = (dynamic: boolean) => { let n = 10; { let own = 100; if (dynamic) own += 5; else n += 5; expect(own).toBeGreaterThan(99); } n += 5; return n; }; expect(run(true)).toBe(number('PL-0605')); expect(run(false)).toBe(20); expect(find('PL-0605', 'number').explain).toContain('20입니다');
    expect(done('PL-0604').map(row => row.slice(1).map(Number))).toEqual([[2, 7], [5, 1]]);
  });
  it('링크: 부를 수 있는 것만 부르고, 정적 링크는 감싼 함수를 가리킨다', () => {
    for (const it of many(firstCalls, randomCalls)) { const nest = nests[it.nest], steps = callSteps(it), { chain } = it; sound(steps, 5); expect(new Set(chain).size).toBe(5); chain.slice(1).forEach((name, i) => { expect(canCall(nest, chain[i], name)).toBe(true); expect(chain.slice(0, i + 1)).toContain(nest[name]); }); expect(picked(steps[0])).toBe(chain[3]); chain.slice(2).forEach((name, i) => expect(picked(steps[i + 1])).toBe(nest[name])); const deep = Math.max(...chain.map(name => depthOf(nest, name))); expect(parseInt(picked(steps[4]))).toBe(deep); }
    expect(depthOf({ A: 'main', B: 'A', C: 'B' }, 'C') - depthOf({ A: 'main', B: 'A', C: 'B' }, 'A')).toBe(number('PL-0609')); expect(canCall(nests[0], 'main', 'B')).toBe(false);
  });
});
/** 바꿔 넣은 글을 JavaScript로 그대로 실행해 견준다. */
function real(it: Pass, way: Way) {
  const alias = it.kind === 'alias', js = (line: string) => line.replaceAll('×', '*'), lines = it.body.map(lineOf).map(js), text = (x: string, y: string) => lines.map(line => line.replace(/x/g, x).replace(/y/g, y)).join('\n'), out = alias ? 'return a;' : 'return v.join();', head = alias ? 'let a = start;' : 'let i = start;';
  const body = way === '이름' ? alias ? text('a', 'a') : text('i', 'v[i]') : way === '참조' ? alias ? text('a', 'a') : `const at = i;\n${text('i', 'v[at]')}` : `const at = ${alias ? 0 : 'i'}; let x = ${alias ? 'a' : 'i'}, y = ${alias ? 'a' : 'v[i]'};\n${lines.join('\n')}\n${way === '값' ? '' : alias ? 'a = x; a = y;' : 'i = x; v[at] = y;'}`;
  return new Function('start', 'v', `${head}\n${body}\n${out}`)(it.start, [...it.list]);
}
describe('매개변수 전달', () => {
  it('네 방법의 결과는 글을 바꿔 넣어 실행한 것과 같다', () => {
    const ways: Way[] = ['값', '참조', '값-결과', '이름'];
    for (const it of many(firstAlias, randomAlias, 200)) { for (const way of ways) expect(runPass(it, way).head, way + JSON.stringify(it)).toBe(real(it, way)); const steps = passSteps(it); sound(steps, 4); expect(new Set(steps.slice(0, 3).map(picked)).size).toBe(3); expect(steps.slice(0, 3).map(picked)).toEqual(ways.slice(0, 3).map(way => String(real(it, way)))); }
    for (const it of many(firstArray, randomArray, 200)) { for (const way of ways) expect(runPass(it, way).v.join(), way + JSON.stringify(it)).toBe(real(it, way)); const steps = passSteps(it); sound(steps, 5); expect(new Set([0, 2, 4].map(at => picked(steps[at]))).size).toBe(3); expect(picked(steps[4])).toBe(`[${real(it, '이름').replaceAll(',', ', ')}]`); expect([picked(steps[1]), picked(steps[3])]).toEqual([`v[${it.start}]`, `v[${it.start + 1}]`]); }
  });
  it('설명의 보기와 문제의 답', () => {
    const show: Pass = { kind: 'alias', start: 5, list: [], body: [['x', '+', 1], ['y', '+', 10]] }, code = contents[6].parts[2].code!; for (const [way, name] of [['값', '값: '], ['참조', '참조: '], ['값-결과', '값-결과: ']] as const) expect(code).toMatch(new RegExp(`${name}\\s+a = ${real(show, way)} `)); 
    const arr: Pass = { kind: 'array', start: 0, list: [10, 20], body: [['x', '+', 1], ['y', '+', 0]] }; expect(runPass(arr, '이름').head).toBe(1); expect(contents[6].parts[3].code).toContain('v = [10, 99]');
    const calc: Pass = { kind: 'array', start: 1, list: [4, 6, 9], body: [['x', '+', 1], ['y', '*', 2]] }; expect(done('PL-0708').map(row => row[1].replaceAll(' ', ''))).toEqual((['값', '참조', '이름'] as const).map(way => real(calc, way)));
    let a = 6; a *= 2; a -= 3; a += a; expect(a).toBe(number('PL-0709')); let x = 6, y = 6; x *= 2; y -= 3; x += y; expect(find('PL-0709', 'number').explain).toContain(`= ${x}입니다`); let g = 10; const copy = g + 5; g *= 2; expect(g).toBe(20); g = copy; expect(g).toBe(number('PL-0705'));
  });
});
