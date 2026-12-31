import { describe, expect, it } from 'vitest';
import { blankAt } from '../src/learning/cs/check';
import { seeded } from '../src/learning/cs/random';
import { edgesAt, edgeSteps, fakes, firstLimits, firstModules, joinOrder, joinSteps, randomLimits, randomModules, wrongZone, zoneOf } from '../src/learning/cs/se/engine/black';
import { criticalOf, earlySteps, firstPlan, lateSteps, lengthOf, pathsOf, planOf, randomPlan, type Task } from '../src/learning/cs/se/engine/plan';
import { complexity, coverSteps, covered, edgesOf, endsOf, firstBranchy, firstFlow, flows, flowSteps, forksOf, randomBranchy, randomFlow, routes, walkOf } from '../src/learning/cs/se/engine/white';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion, Grid } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['SE-02', 'SE-06', 'SE-07'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, essay = (id: string) => find(id, 'essay').lines.join(' ');
const done = (id: string) => { const { grid, blanks } = find(id, 'fill'); return grid.rows.map(row => row.map(cell => blankAt(cell) === undefined ? cell : blanks[blankAt(cell)!][0])); };
const sound = (steps: readonly WalkStep[], fewest: number) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(13);
  for (const step of steps) { expect(step.options.length, step.ask).toBeGreaterThanOrEqual(2); expect(new Set(step.options.map(option => option.label)).size).toBe(step.options.length); expect(step.right).toBeGreaterThanOrEqual(0); step.options.forEach((_, i) => { if (i !== step.right) expect(step.why(i).length).toBeGreaterThan(8); }); expect(JSON.stringify(step) + step.options.map((_, i) => i === step.right ? '' : step.why(i)).join()).not.toMatch(/undefined|NaN/); } };
const tasksOf = ({ rows }: Grid): Task[] => rows.map(row => ({ name: row[0], long: parseInt(row.at(-2)!, 10), after: row.at(-1) === '없음' ? [] : row.at(-1)!.split(', ') }));
/** 하루씩 흘려 보며 시작할 수 있는 작업을 시작한다. 엔진과 따로 만든 계산이다. */
function live(tasks: readonly Task[], held: Record<string, number> = {}) {
  const start: Record<string, number> = {}, end: Record<string, number> = {};
  for (let day = 0; Object.keys(end).length < tasks.length; day++) for (const { name, long, after } of tasks) if (!(name in start) && after.every(each => end[each] <= day) && day >= (held[name] ?? 0)) { start[name] = day; end[name] = day + long; }
  return { start, end, total: Math.max(...Object.values(end)) };
}
/** 전체가 늦어지지 않는 데까지 하루씩 미루어 본 가장 늦은 시작 */
const latest = (tasks: readonly Task[], name: string) => { const { start, total } = live(tasks); let day = start[name]; while (live(tasks, { [name]: day + 1 }).total === total) day++; return day; };

describe('일정 계획', () => {
  const agree = (tasks: readonly Task[]) => { const { spans, total } = planOf(tasks), flow = live(tasks); expect(total).toBe(flow.total); for (const { name } of tasks) { const { early, late, spare } = spans.get(name)!; expect([early, late]).toEqual([flow.start[name], latest(tasks, name)]); expect(spare).toBe(late - early); } expect(Math.max(...pathsOf(tasks).map(path => lengthOf(tasks, path)))).toBe(total); for (const path of criticalOf(tasks)) for (const name of path) expect(spans.get(name)!.spare).toBe(0); };
  it('하루씩 흘려 본 결과와 같다', () => { agree(firstPlan); const random = seeded(5); for (let i = 0; i < 60; i++) { const tasks = randomPlan(random); agree(tasks); expect(criticalOf(tasks)).toHaveLength(1); sound(earlySteps(tasks), 6); sound(lateSteps(tasks), 6); } });
  it('설명의 표와 길', () => {
    const [first, , , later] = contents[0].parts, tasks = tasksOf(first.table!); expect(tasks).toEqual(firstPlan); const { spans, total } = planOf(tasks);
    expect(later.table!.rows).toEqual(tasks.map(({ name }) => { const { early, late, spare } = spans.get(name)!; return [name, early, late, spare].map(String); })); expect([total, tasks.reduce((sum, { long }) => sum + long, 0)]).toEqual([13, 19]); expect(pathsOf(tasks).map(path => lengthOf(tasks, path))).toEqual([13, 12]);
    expect(criticalOf(tasks.map(task => task.name === 'D' ? { ...task, long: 3 } : task))).toEqual([['A', 'C', 'E', 'F']]); expect((2 + 4 * 5 + 14) / 6).toBe(6);
  });
  it('문제의 답', () => {
    expect(live([{ name: 'A', long: 4, after: [] }, { name: 'B', long: 3, after: ['A'] }, { name: 'C', long: 6, after: ['A'] }, { name: 'D', long: 2, after: ['B', 'C'] }]).total).toBe(number('SE-0203'));
    const early = tasksOf(find('SE-0204', 'fill').table!), flow = live(early); expect(done('SE-0204')).toEqual(early.map(({ name }) => [name, String(flow.start[name]), String(flow.end[name])])); expect(live(tasksOf(find('SE-0205', 'number').table!)).total).toBe(number('SE-0205')); expect((4 + 4 * 7 + 16) / 6).toBe(number('SE-0207'));
    const spare = tasksOf(find('SE-0208', 'fill').table!), run = live(spare); expect(run.total).toBe(16); expect(done('SE-0208')).toEqual(spare.map(({ name }) => { const late = latest(spare, name); return [name, String(run.start[name]), String(late), String(late - run.start[name])]; }));
    const short = find('SE-0209', 'choice'), all = tasksOf(short.table!), cut = (name: string, days: number) => live(all.map(task => task.name === name ? { ...task, long: task.long - days } : task)).total; expect(short.options.flatMap((name, i) => cut(name, 1) < live(all).total ? [i] : [])).toEqual(short.right); expect(cut('C', 2)).toBe(15);
    const late = tasksOf(find('SE-0210', 'essay').table!), slow = late.map(task => task.name === 'E' ? { ...task, long: task.long + 3 } : task); expect([live(late).total, live(slow).total, latest(late, 'E') - live(late).start.E]).toEqual([16, 17, 2]); expect(criticalOf(late)).toEqual([['A', 'B', 'D', 'F']]); expect(essay('SE-0210')).toContain('A → B → D → F'); expect(essay('SE-0210')).toContain('16일');
  });
});

describe('화이트박스 테스트', () => {
  it('지나간 줄과 갈래를 센다', () => {
    expect(walkOf({ over: 4, add: 5, limit: 9, tests: [] }, [6, 7])).toEqual([1, 2, 3, 4, 5, 6]); expect(covered([[1, 2, 3, 4, 5, 6]])).toEqual({ lines: 6, forks: 2, routes: 1 }); expect(covered(routes)).toEqual({ lines: 6, forks: 4, routes: 4 }); expect(covered([routes[0], routes[3]]).forks).toBe(4);
    const random = seeded(8); for (const it of [firstBranchy, ...Array.from({ length: 60 }, () => randomBranchy(random))]) { expect(covered(it.tests.map(test => walkOf(it, test))).routes).toBe(3); const steps = coverSteps(it); sound(steps, 7); it.tests.forEach(([x, y], i) => { let now = y; const path = [1, 2]; if (x > it.over) { path.push(3); now += it.add; } path.push(4); if (now > it.limit) path.push(5); path.push(6); expect(steps[i * 2].options[steps[i * 2].right].label).toBe(path.join(' → ')); }); }
  });
  it('순환 복잡도의 두 계산이 같다', () => {
    for (const flow of flows) { expect(flow.to).toHaveLength(flow.code.length); expect(edgesOf(flow) + endsOf(flow) - 1 - flow.code.length + 2, flow.code[0]).toBe(complexity(flow)); for (const line of forksOf(flow)) expect(flow.code[line - 1]).toMatch(/if |while /); expect(flow.code.filter(line => /if |while /.test(line))).toHaveLength(forksOf(flow).length); }
    const random = seeded(2); for (let i = 0; i < 20; i++) { const flow = randomFlow(random); expect(endsOf(flow)).toBe(1); sound(flowSteps(flow), 4); } sound(flowSteps(firstFlow), 4);
  });
  it('설명의 입력이 기준을 채운다', () => {
    const walk = ([x, y]: number[]) => { const path = [1, 2]; if (x > 0) { path.push(3); y += x; } path.push(4); if (y > 10) path.push(5); return [...path, 6]; }, rows = contents[1].parts[2].table!.rows.map(row => [...row[2].matchAll(/\((\d+), (\d+)\)/g)].map(([, x, y]) => walk([Number(x), Number(y)])));
    expect(rows.map(list => list.length)).toEqual([1, 2, 4]); expect(covered(rows[0]).lines).toBe(6); expect(covered(rows[0]).forks).toBeLessThan(4); expect(covered(rows[1]).forks).toBe(4); expect(covered(rows[2]).routes).toBe(4);
    for (const [input, a, b, whole] of contents[1].parts[3].table!.rows) { const [x, y] = input.replace('−', '-').match(/-?\d+/g)!.map(Number); expect([x > 0, y > 0, x > 0 && y > 0].map(yes => yes ? '참' : '거짓')).toEqual([a, b, whole]); }
  });
  it('문제의 답', () => {
    const tell = (yes: boolean) => yes ? '참' : '거짓', run = (a: number, b: number) => { const first = a > 5; if (first) a -= 5; return [first, a === b]; }, pair = (text: string) => text.match(/\d+/g)!.map(Number) as [number, number];
    const choice = find('SE-0604', 'choice'); expect(choice.options.flatMap((option, i) => run(...pair(option)).every(Boolean) ? [i] : [])).toEqual(choice.right); for (const [input, ...said] of done('SE-0605')) expect(run(...pair(input)).map(tell)).toEqual(said); expect(new Set(done('SE-0605').map(row => row.slice(1).join())).size).toBe(4);
    expect(number('SE-0603')).toBe(12 - 9 + 2); expect(number('SE-0606')).toBe(2 ** 3);
    const cases = find('SE-0608', 'fill').table!.rows.map(row => row.slice(1).map(cell => Number(cell.replace('−', '-')) > 0)), both = (list: boolean[]) => new Set(list).size === 2; for (const [names, condition, branch] of done('SE-0608')) { const used = names.split(', ').map(name => cases[Number(name) - 1]); expect([both(used.map(([x]) => x)) && both(used.map(([, y]) => y)), both(used.map(([x, y]) => x && y))].map(yes => yes ? '예' : '아니요')).toEqual([condition, branch]); }
    const lines = find('SE-0609', 'number').code!.split('\n'); expect(lines.filter(line => /if |while /.test(line)).length + 1).toBe(number('SE-0609')); const arrows = [...find('SE-0609', 'number').explain.matchAll(/\d→\d/g)]; expect(arrows).toHaveLength(10); expect(arrows.length - lines.length + 2).toBe(number('SE-0609'));
    const divide = (x: number, y: number) => y > 0 ? 100 / (x > 0 ? 4 : 0) : 0; expect([divide(1, 1), divide(0, 0)].every(Number.isFinite)).toBe(true); expect(Number.isFinite(divide(0, 1))).toBe(false); expect(essay('SE-0610')).toContain('(0, 1)');
  });
});

describe('블랙박스와 통합 테스트', () => {
  it('경계의 여섯 값만 묶음이 갈리는 자리에 있고, 잘못 적은 부등호는 경계에서만 드러난다', () => {
    const random = seeded(3); for (const limits of [firstLimits, ...Array.from({ length: 40 }, () => randomLimits(random))]) { const all = Array.from({ length: limits.high + 5 }, (_, i) => i - 1), turns = all.filter(value => zoneOf(limits, value) !== zoneOf(limits, value - 1)); expect(edgesAt(limits)).toEqual(turns.flatMap(value => [value - 1, value])); expect(all.filter(value => wrongZone(limits, value) !== zoneOf(limits, value))).toEqual([limits.pass]); const steps = edgeSteps(limits); sound(steps, 6); expect(steps[5].options[steps[5].right].label).toBe(String(limits.pass)); const [one, two] = steps[1].options[steps[1].right].label.split(', ').map(Number); expect(zoneOf(limits, one)).toBe(zoneOf(limits, two)); for (const [i, option] of steps[1].options.entries()) if (i !== steps[1].right) { const [a, b] = option.label.split(', ').map(Number); expect(zoneOf(limits, a)).not.toBe(zoneOf(limits, b)); } }
  });
  it('스텁과 드라이버의 수', () => {
    expect(joinOrder(firstModules, 'top')).toEqual([0, 1, 2, 3, 4, 5]); expect(joinOrder(firstModules, 'bottom')).toEqual([3, 4, 1, 5, 2, 0]); const random = seeded(4);
    for (let i = 0; i < 20; i++) { const modules = randomModules(random); for (const way of ['top', 'bottom'] as const) { const order = joinOrder(modules, way); expect([...order].sort()).toEqual(modules.kids.map((_, node) => node)); expect(fakes(modules, order, way)).toBe(0); sound(joinSteps(modules, way), 6);
      const up = (node: number) => modules.kids.findIndex(list => list.includes(node)); order.forEach((node, at) => { const joined = new Set(order.slice(0, at + 1)); expect(way === 'top' ? node === 0 || joined.has(up(node)) : modules.kids[node].every(kid => joined.has(kid))).toBe(true); const missing = modules.kids.flatMap((_, other) => way === 'top' ? !joined.has(other) && joined.has(up(other)) ? [other] : [] : other > 0 && joined.has(other) && !joined.has(up(other)) ? [other] : []); expect(fakes(modules, [...joined], way)).toBe(missing.length); }); } }
  });
  it('문제의 답', () => {
    const zone = (age: number) => age < 0 ? 0 : age <= 6 ? 1 : age <= 18 ? 2 : age <= 64 ? 3 : age <= 120 ? 4 : 5; expect(new Set(Array.from({ length: 200 }, (_, i) => zone(i - 20))).size).toBe(number('SE-0704')); expect(done('SE-0705')).toEqual([['아래쪽', '4', '5', '6'], ['위쪽', '21', '20', '19']]); expect(number('SE-0709')).toBe(2 * 2 * 3);
    const calls: Record<string, string[]> = { M: ['A', 'B', 'C'], A: ['D', 'E'], B: ['F'], C: [] }; for (const [names, count] of done('SE-0708')) { const joined = names.split(', '); expect(joined.flatMap(name => calls[name]).filter(name => !joined.includes(name))).toHaveLength(Number(count)); }
    const spec = (w: number) => w >= 20, code = (w: number) => w > 20; expect(Array.from({ length: 30 }, (_, i) => i + 1).filter(w => spec(w) !== code(w))).toEqual([20]); expect(essay('SE-0710')).toContain('20을 넣으면'); expect(essay('SE-0710')).toContain('경계값 분석');
    for (const [name, range, sample] of contents[2].parts[1].table!.rows) { const value = Number(sample.replace('−', '-')); expect(value < 0 ? '너무 작음' : value < 60 ? '불합격' : value <= 100 ? '합격' : '너무 큼', range).toBe(name); }
  });
});
