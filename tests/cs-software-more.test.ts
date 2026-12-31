import { describe, expect, it } from 'vitest';
import { blankAt } from '../src/learning/cs/check';
import { seeded } from '../src/learning/cs/random';
import { costOf, costSteps, exposure, fanIn, fanOut, fanSteps, firstCases, firstChart, firstGuess, firstRisks, firstStory, machines, nextState, pickCases, randomChart, randomGuess, randomRisks, randomStory, riskSteps, runStory, sortings, sortSteps, storySteps, worst } from '../src/learning/cs/se/engine/people';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const [model, cost, need, design, object] = await Promise.all(['SE-01', 'SE-08', 'SE-03', 'SE-04', 'SE-05'].map(loadCs)), questions = [model, cost, need, design, object].flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, essay = (id: string) => find(id, 'essay').lines.join(' '), blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
const done = (id: string) => { const { grid, blanks: list } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => blankAt(cell) === undefined ? cell : list[blankAt(cell)!][0])); };
const sound = (steps: readonly WalkStep[], count: number) => { expect(steps).toHaveLength(count); for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels.length).toBeLessThan(6); expect(labels[step.right], step.ask).toBeTruthy(); expect(step.told).toMatch(/다\.$/); labels.forEach((_, i) => { if (i !== step.right) expect(step.why(i)).toMatch(/[.?]$/); }); expect(JSON.stringify(step) + labels.map((_, i) => step.why(i)).join()).not.toMatch(/undefined|NaN|\[object/); } };
const picked = (step: WalkStep) => step.options[step.right].label;

it('소프트웨어공학은 여덟 주제이고 배우는 차례로 놓인다', () => expect(csSubjects.find(subject => subject.id === 'SE')!.topics.map(topic => topic.id)).toEqual(['SE-01', 'SE-02', 'SE-08', 'SE-03', 'SE-04', 'SE-05', 'SE-06', 'SE-07']));
describe('상황을 나누는 실습', () => {
  it.each(Object.entries(sortings))('%s: 종류마다 두 가지 이상이고 고른 것에 모든 종류가 있다', (_, sorting) => {
    expect(sorting.names).toHaveLength(sorting.notes.length); expect(new Set(sorting.cases.map(item => item.text)).size).toBe(sorting.cases.length); sorting.names.forEach((_, kind) => expect(sorting.cases.filter(item => item.kind === kind).length).toBeGreaterThanOrEqual(2));
    for (const list of [firstCases(sorting), ...Array.from({ length: 40 }, (_, seed) => pickCases(sorting, seeded(seed + 1)))]) { expect(new Set(list.map(item => item.kind)).size).toBe(sorting.names.length); expect(new Set(list).size).toBe(list.length); const steps = sortSteps(sorting, list); sound(steps, 6); steps.forEach((step, i) => expect(picked(step)).toBe(sorting.names[list[i].kind])); }
  });
  it('실습의 이름이 설명의 표와 같다', () => {
    const column = (table: { rows: string[][] }) => table.rows.map(row => row[0]); expect(column(model.parts[4].table!).map(name => name.replace(/\(.*/, ''))).toEqual(sortings.repairs.names); expect(column(design.parts[1].table!)).toEqual(expect.arrayContaining([...sortings.bonds.names])); expect(column(design.parts[2].table!)).toEqual(expect.arrayContaining([...sortings.glues.names])); expect(column(object.parts[2].table!)).toEqual(expect.arrayContaining([...sortings.ties.names]));
    // 두 실습 모두 설명의 표와 같은 차례(좋은 것부터)로 놓는다.
    for (const [part, sorting] of [[1, sortings.bonds], [2, sortings.glues]] as const) { const places = sorting.names.map(name => column(design.parts[part].table!).indexOf(name)); expect(places).toEqual([...places].sort((a, b) => a - b)); }
  });
});
describe('비용과 위험', () => {
  it('줄 수, 노력, 기간과 비용', () => {
    expect(costOf(firstGuess)).toEqual({ lines: 9000, effort: 15, months: 3, money: 6000 }); const random = seeded(6); for (const guess of [firstGuess, ...Array.from({ length: 80 }, () => randomGuess(random))]) { const { lines, effort, months, money } = costOf(guess); for (const value of [lines, effort, months, money]) expect(Number.isInteger(value)).toBe(true); expect(guess.low).toBeLessThan(guess.mid); expect(guess.mid).toBeLessThan(guess.high); const steps = costSteps(guess); sound(steps, 5); expect(steps.map(picked).map(label => parseInt(label.replace(/,/g, ''), 10))).toEqual([lines, effort, months, money, guess.people * (guess.people - 1) / 2]); }
    expect(cost.parts[0].code).toContain('노력 15인월 → 기간 3달 → 비용 6,000만 원'); expect(cost.parts[3].text[0]).toContain('4명이면 6개, 10명이면 45개');
    expect((2000 + 4 * 3000 + 5200) / 6).toBe(number('SE-0802')); expect(12000 / 500 / 4).toBe(number('SE-0804')); let paths = 0; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) paths++; expect(paths).toBe(number('SE-0805'));
    const points = done('SE-0806'), each = points.slice(0, -1).map(([, count, weight, point]) => { expect(Number(count) * Number(weight)).toBe(Number(point)); return Number(point); }); expect(String(each.reduce((sum, value) => sum + value, 0))).toBe(points.at(-1)!.at(-1));
  });
  it('위험 노출도와 막을 만한지', () => {
    const random = seeded(9); for (const risks of [firstRisks, ...Array.from({ length: 80 }, () => randomRisks(random))]) { const top = worst(risks); expect(risks.list.every(risk => exposure(risk) <= exposure(top))).toBe(true); const steps = riskSteps(risks); sound(steps, 5); const saved = (top.odds - risks.to) / 100 * top.loss; expect(picked(steps[3])).toBe(top.name); expect(picked(steps[4])).toBe(saved > risks.cost ? '할 만하다' : '할 만하지 않다'); }
    const rows = find('SE-0810', 'essay').table!.rows.map(([name, odds, loss]) => [name, Math.round(Number(odds) * Number(loss.replace(/[^\d]/g, '')))]); expect(rows).toEqual([['A', 100], ['B', 300], ['C', 150]]); expect(300 - .04 * 3000).toBe(180); for (const part of ['A 100만 원, B 300만 원, C 150만 원', '120만 원', '180만 원']) expect(essay('SE-0810')).toContain(part); expect(.2 * 1000).toBe(200);
  });
});
describe('요구, 설계와 객체', () => {
  it('자료 사전에 맞는 주문만 고른다', () => { const { options, right } = find('SE-0305', 'choice'), counts: Record<string, number> = { 한: 1, 두: 2, 네: 4 }; expect(options.flatMap((option, i) => { const found = /상품 (.) ?개/.exec(option), many = found ? counts[found[1]] : 0; return option.startsWith('번호') && many >= 1 && many <= 3 ? [i] : []; })).toEqual(right); expect(number('SE-0309')).toBe(2 + 3); });
  it('팬인과 팬아웃', () => {
    const random = seeded(7); for (const chart of [firstChart, ...Array.from({ length: 60 }, () => randomChart(random))]) { const lines = chart.calls.flatMap((list, from) => list.map(to => [from, to])); chart.calls.forEach((_, at) => { expect(fanIn(chart, at)).toBe(lines.filter(([, to]) => to === at).length); expect(fanOut(chart, at)).toBe(lines.filter(([from]) => from === at).length); }); sound(fanSteps(chart), 6); }
    const calls = Object.fromEntries(find('SE-0406', 'fill').table!.rows.map(([name, list]) => [name, list === '없음' ? [] : list.split(', ')])); for (const [name, enter, leave] of done('SE-0406')) expect([Object.values(calls).filter(list => list.includes(name)).length, calls[name].length].map(String)).toEqual([enter, leave]);
  });
  it('상태는 적힌 화살표로만 바뀐다', () => {
    for (const { states, events, moves } of machines) { expect(new Set(moves.map(([from, event]) => `${from}${event}`)).size).toBe(moves.length); for (const [from, event, to] of moves) { expect(states[from] && states[to] && events[event]).toBeTruthy(); expect(from).not.toBe(to); } }
    const random = seeded(3); for (const story of [firstStory, ...Array.from({ length: 80 }, () => randomStory(random))]) { const steps = storySteps(story), machine = machines[story.machine]; sound(steps, 6); let state = 0; story.events.forEach((event, i) => { state = nextState(machine, state, event); expect(picked(steps[i])).toBe(machine.states[state]); }); expect(runStory(story).at(-1)!.to).toBe(state); }
    const rows = find('SE-0507', 'fill').table!.rows; expect(rows).toEqual(object.parts[4].table!.rows); let now = '열림'; for (const [event, after] of done('SE-0507')) { now = rows.find(([from, cause]) => from === now && cause === event)?.[2] ?? now; expect(after).toBe(now); }
    expect(machines[0].moves.map(([from, event, to]) => [machines[0].states[from], machines[0].events[event], machines[0].states[to]])).toEqual(rows);
  });
  it('실제 객체의 메서드가 실행된다', () => {
    class Notice { send() { return '띵'; } } class Text extends Notice { send() { return '문자'; } } class Mail extends Notice {} class Urgent extends Text { send() { return '급함'; } }
    const list: Notice[] = [new Urgent(), new Mail(), new Text()], { options, right } = find('SE-0508', 'choice'); expect(options[right[0]]).toBe(list.map(each => each.send()).join(', ')); expect(number('SE-0506')).toBe(5 * 40);
  });
  it('개발 모형의 셈', () => { let left = 95, turns = 0; while (left > 0) { left -= 20; turns++; } expect(turns).toBe(number('SE-0107')); expect(3 ** 3).toBe(number('SE-0109')); expect(blanks('SE-0105')).toEqual(['폭포수', '프로토타입', '나선형']); });
});
