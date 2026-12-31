import { describe, expect, it } from 'vitest';
import { blankAt } from '../src/learning/cs/check';
import { blockDays, canUse, endOf, ends, fairSteps, firstFair, firstForm, firstPlan, firstPlea, firstUses, formSteps, licenseName, licenses, notices, planSteps, pleaSteps, randomFair, randomForm, randomPlan, randomPlea, randomUses, reasons, sortings, uses, useSteps } from '../src/learning/cs/ethics/engine/cases';
import { seeded } from '../src/learning/cs/random';
import { firstCases, pickCases, sortSteps } from '../src/learning/cs/sorting';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const topics = csSubjects.find(subject => subject.id === 'IE')!.topics, contents = await Promise.all(topics.map(topic => loadCs(topic.id))), questions = contents.flatMap(content => content.questions), whole = JSON.stringify(contents);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, done = (id: string) => { const { grid, blanks } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => { const at = blankAt(cell); return at === undefined ? cell : cell.replace(/\[\[\d+\]\]/, blanks[at][0]); })); };
const picked = (step: WalkStep) => step.options[step.right].label, many = <T>(first: T, make: (random: () => number) => T, count = 80) => [first, ...Array.from({ length: count }, (_, seed) => make(seeded(seed + 1)))];
const sound = (steps: readonly WalkStep[], count: number) => { expect(steps).toHaveLength(count); for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length, step.ask + labels).toBeGreaterThan(1); expect(labels.length).toBeLessThan(6); expect(labels[step.right], step.ask).toBeTruthy(); expect(step.told).toMatch(/다\.$/); labels.forEach((_, i) => { if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); }); expect(JSON.stringify(step) + labels.map((_, i) => step.why(i)).join()).not.toMatch(/undefined|NaN|\[object/); } };

it('공식 범위의 네 영역을 일곱 주제로 다룬다', () => { expect(topics.map(topic => topic.id)).toEqual(['IE-01', 'IE-02', 'IE-03', 'IE-04', 'IE-05', 'IE-06', 'IE-07']); for (const word of ['정보 격차', '달라지는 직업', '오픈 소스', 'DRM', '워터마크', '개인정보 자기결정권', '2단계 인증', '방화벽', '네티켓', '과몰입', '잊힐 권리', '2차적 저작물', '저작자 표시', '비영리', '변경 금지', '동일 조건 변경 허락']) expect(whole.includes(word), word).toBe(true); });
it('바뀌는 법에는 확인한 달과 시행일을 적는다', () => {
  for (const [at, law, day] of [[1, '저작권법', '2026년 10월 29일 시행'], [3, '개인정보 보호법', '2026년 9월 11일 시행'], [5, '정보통신망법', '2026년 7월 7일 시행']] as const) { const caption = contents[at].parts.map(part => part.table?.caption ?? '').join(' '); expect(caption).toContain(law); expect(caption).toContain(day); expect(caption).toContain('2026년 12월'); }
});
describe('상황을 나누는 실습', () => {
  it.each(Object.entries(sortings))('%s: 종류마다 둘 이상이고 고른 여섯에 모든 종류가 있다', (_, sorting) => {
    expect(sorting.notes).toHaveLength(sorting.names.length); expect(new Set(sorting.cases.map(item => item.text)).size).toBe(sorting.cases.length); sorting.names.forEach((_, kind) => expect(sorting.cases.filter(item => item.kind === kind).length).toBeGreaterThanOrEqual(2));
    for (const note of sorting.notes) expect(note).toMatch(/다\.$/); for (const item of sorting.cases) { expect(item.why).toMatch(/다\.$/); expect(whole.includes(item.text), item.text).toBe(false); }
    for (const list of many(firstCases(sorting), random => pickCases(sorting, random), 30)) { expect(new Set(list.map(item => item.kind)).size).toBe(sorting.names.length); expect(new Set(list).size).toBe(list.length); const steps = sortSteps(sorting, list); sound(steps, 6); steps.forEach((step, i) => expect(picked(step)).toBe(sorting.names[list[i].kind])); }
  });
  it('이름이 설명의 표에 있다', () => { const names = (topic: number, part: number) => contents[topic].parts[part].table!.rows.map(row => row[0]); expect(names(0, 3)).toEqual([...sortings.views.names]); expect(names(4, 1)).toEqual(expect.arrayContaining([...sortings.codes.names])); expect(names(4, 0)).toEqual([...sortings.goals.names]); expect(names(5, 4)).toEqual([...sortings.signs.names]); expect(names(6, 2)).toEqual(expect.arrayContaining([...sortings.values.names])); expect(names(1, 1)).toEqual(sortings.rights.names.slice(0, 3)); });
});
describe('저작물을 쓰는 실습', () => {
  it('허락이 없어도 되는 까닭과 결론', () => {
    expect(new Set(uses.map(use => use.text)).size).toBe(uses.length); reasons.forEach((_, reason) => expect(uses.filter(use => use.reason === reason).length).toBeGreaterThanOrEqual(2)); expect(reasons.map((_, reason) => endOf(reason))).toEqual([0, 0, 1, 1, 0, 2]);
    for (const list of many(firstUses, randomUses)) { expect(list.some(use => use.reason === 5)).toBe(true); expect(new Set(list.map(use => use.reason)).size).toBe(3); const steps = useSteps(list); sound(steps, 6); list.forEach((use, i) => { expect(picked(steps[i * 2])).toBe(reasons[use.reason]); expect(picked(steps[i * 2 + 1])).toBe(ends[endOf(use.reason)]); }); }
    expect(2010 + 70).toBe(number('IE-0205')); for (const use of uses) { const years = /(\d+)년 전에 세상을/.exec(use.text); if (years) expect(Number(years[1]) > 70).toBe(use.reason === 1); }
  });
  it('CCL은 BY가 언제나 있고 ND와 SA가 함께 있지 않은 여섯 가지이다', () => {
    const all = [0, 1, 2, 3, 4, 5, 6, 7].map(bits => ['BY', ...['NC', 'ND', 'SA'].filter((_, i) => bits >> i & 1)]), odd = all.filter(marks => marks.includes('ND') && marks.includes('SA')); expect(odd).toHaveLength(number('IE-0306')); expect(licenses.map(licenseName).sort()).toEqual(all.filter(marks => !odd.includes(marks)).map(licenseName).sort());
    const rows = contents[2].parts[3].table!.rows; expect(rows.map(row => row[0])).toEqual(expect.arrayContaining(licenses.map(licenseName))); for (const [name, sell, change] of rows) { expect(sell.startsWith('된다')).toBe(!name.includes('NC')); expect(change.startsWith('된다')).toBe(!name.includes('ND')); expect(change.includes('같은 라이선스')).toBe(name.includes('SA')); }
    for (const [name, sell, change] of done('IE-0304')) { expect(sell === '예', name).toBe(!name.includes('NC')); expect(change === '예', name).toBe(!name.includes('ND')); }
    for (const plan of many(firstPlan, randomPlan, 150)) { const steps = planSteps(plan), has = (mark: string) => plan.marks.includes(mark); sound(steps, 5); expect(picked(steps[1])).toBe(has('NC') ? '안 된다' : '된다'); expect(picked(steps[2])).toBe(has('ND') ? '안 된다' : '된다'); expect(picked(steps[4]) === '괜찮다').toBe(canUse(plan)); expect(canUse(plan)).toBe((!plan.sell || !has('NC')) && (!plan.change || !has('ND'))); }
  });
});
describe('개인정보, 삭제 요청과 공정성', () => {
  it('동의서의 빠진 곳과 지울 항목', () => {
    for (const form of many(firstForm, randomForm)) { const steps = formSteps(form); sound(steps, 5); expect(form.need).toContain(form.tender); expect(form.need).not.toContain(form.extra); expect([picked(steps[0]), picked(steps[1]), picked(steps[2]), picked(steps[3])]).toEqual([notices[form.missing], form.extra, form.tender, form.age < 14 ? '법정대리인' : '학생 본인']); }
    const ages = find('IE-0407', 'number').ask.match(/만 (\d+)세/g)!.map(text => Number(text.replace(/\D/g, ''))); expect(ages.filter(age => age < 14)).toHaveLength(number('IE-0407')); expect(contents[3].parts[1].list!.join(' ')).toContain('만 14세 미만');
  });
  it('임시조치는 모두 합해 30일을 넘지 않는다', () => { expect(blockDays).toBe(number('IE-0607')); for (const plea of many(firstPlea, randomPlea)) { const steps = pleaSteps(plea); sound(steps, 5); expect(picked(steps[1])).toBe(plea.clear ? '바로 지운다' : '접근을 잠시 막는다'); expect(parseInt(picked(steps[3])) + plea.passed).toBe(blockDays); } });
  it('비율은 사람 수로 다시 구해도 같다', () => {
    const rate = (able: number, hit: number) => hit / able * 100; for (const it of many(firstFair, randomFair)) { const steps = fairSteps(it); sound(steps, 5); expect(steps.slice(0, 4).map(step => parseInt(picked(step)))).toEqual([rate(...it.a), rate(...it.b), rate(it.a[0] + it.b[0], it.a[1] + it.b[1]), Math.abs(rate(...it.a) - rate(...it.b))].map(Math.round)); }
    const rows = find('IE-0707', 'number').table!.rows.map(row => row.slice(1).map(Number)); expect(rate(rows[0][0] + rows[1][0], rows[0][1] + rows[1][1])).toBe(number('IE-0707')); const [a, b, gap] = done('IE-0708'); expect([rate(Number(a[1]), Number(a[2])), rate(Number(b[1]), Number(b[2]))].map(String)).toEqual([a[3], b[3]]); expect(Number(a[3]) - Number(b[3])).toBe(Number(gap[3])); expect(10 ** 6 / 10 ** 4).toBe(number('IE-0507'));
  });
});
