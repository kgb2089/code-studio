import { describe, expect, it } from 'vitest';
import { answerText, blankAt, fullMarks, gradeCs, isReady } from '../src/learning/cs/check';
import { candidates, closure, closureSteps, firstScheme, kindOf, randomScheme, type Rule } from '../src/learning/cs/data/engine/closure';
import { deadlocked, edgesBy, firstActions, firstAsks, grant, graphSteps, lockSteps, randomActions, randomAsks, readActions, serialOrder, type Action } from '../src/learning/cs/data/engine/concurrent';
import { firstKeys, insertAll, leaves, levels, maxKeys, randomKeys, treeSteps, type Node } from '../src/learning/cs/data/engine/btree';
import { firstPair, join, operations, project, randomPair, type Table } from '../src/learning/cs/data/engine/operate';
import { actionOf, firstRuns, randomRuns, recoverSteps } from '../src/learning/cs/data/engine/recover';
import { cases, cut, decides, fixes, judge } from '../src/learning/cs/data/engine/split';
import { seeded } from '../src/learning/cs/random';
import { csSubjects, loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import { seeds, sound } from './fixtures/walk';

const topics = csSubjects.find(subject => subject.id === 'DB')!.topics, contents = await Promise.all(topics.map(topic => loadCs(topic.id))), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
/** 문제에 나란히 적은 두 표를 읽는다. */
const pairOf = (id: string, form: 'number' | 'choice'): [Table, Table] => {
  const [head, ...lines] = find(id, form).code!.split('\n'), heads = [...head.matchAll(/(\S+)\(([^)]*)\)/g)].map(([, name, list]) => ({ name, head: list.split(', ') })), at = head.indexOf(heads[1].name + '(');
  return heads.map((item, i) => ({ ...item, rows: lines.map(line => (i ? line.slice(at) : line.slice(0, at)).trim().split(/\s+/)).filter(row => row[0]) })) as [Table, Table];
};

describe('문제의 답을 따로 계산해 확인한다', () => {
  it('차수, 슈퍼키의 수, 폐포와 후보키', () => {
    const table = find('DB-0101', 'fill').table!; expect([table.head.length, table.rows.length].map(String)).toEqual(blanks('DB-0101')); const one = { all: 'ABCD', rules: [['A', 'BCD']] as Rule[] }, sets = Array.from({ length: 15 }, (_, n) => [...'ABCD'].filter((_, i) => n + 1 >> i & 1).join('')); expect(candidates(one)).toEqual(['A']); expect(sets.filter(set => kindOf(one, set) !== '키가 아님')).toHaveLength(number('DB-0106'));
    const rules: Rule[] = [['A', 'B'], ['B', 'C'], ['CD', 'E']]; expect(['A', 'CD', 'AD'].map(set => closure(rules, set).reach)).toEqual(blanks('DB-0108')); const many = find('DB-0109', 'choice'); expect(many.right.map(at => many.options[at])).toEqual(candidates({ all: 'ABCD', rules: [['AB', 'C'], ['C', 'D'], ['D', 'A']] }));
    expect(candidates({ all: 'GNPS', rules: [['S', 'N'], ['PS', 'G']] })).toEqual(['PS']);
  });
  it('관계 대수의 결과', () => {
    expect(4 * 3).toBe(number('DB-0203')); const { table } = find('DB-0205', 'number'); expect(project({ name: '학생', ...table! }, ['학과', '학년']).rows).toHaveLength(number('DB-0205'));
    const [r, s] = pairOf('DB-0206', 'number'); expect([r.rows.length, s.rows.length]).toEqual([3, 3]); expect(join(r, s).rows).toHaveLength(number('DB-0206')); const [a, b] = pairOf('DB-0209', 'number'); expect(a.rows).toHaveLength(4); expect(join(a, b, true).rows).toHaveLength(number('DB-0209'));
    const [took, need] = pairOf('DB-0208', 'choice'), all = [...new Set(took.rows.map(row => row[0]))].filter(who => need.rows.every(([subject]) => took.rows.some(row => row[0] === who && row[1] === subject))), { options, right } = find('DB-0208', 'choice'); expect(options[right[0]]).toBe(all.join(', '));
  });
  it('정규화', () => {
    const { rows } = find('DB-0306', 'number').table!; expect(rows.filter(row => row[1] === 'P1')).toHaveLength(number('DB-0306')); const teach = { all: 'CPS', rules: [['CS', 'P'], ['P', 'C']] as Rule[] }; expect(candidates(teach)).toEqual(['CS', 'PS']); expect(kindOf(teach, 'P')).toBe('키가 아님'); expect(candidates({ all: 'ABCD', rules: [['A', 'C'], ['AB', 'D']] })).toEqual(['AB']);
  });
  it('회복한 뒤의 값', () => {
    /** 로그를 앞에서부터 다시 하고, 확정하지 못한 것을 뒤에서부터 되돌린다. */
    const recover = (code: string, start: Record<string, number>) => { const lines = code.split('\n').map(line => /<([^>]*)>/.exec(line)?.[1].split(', ') ?? []), done = new Set(lines.filter(line => line[1] === 'commit').map(line => line[0])), writes = lines.filter(line => line.length === 4), now = { ...start }; for (const [, item, , next] of writes) now[item] = Number(next); for (const [who, item, old] of [...writes].reverse()) if (!done.has(who)) now[item] = Number(old); return now; };
    expect(recover(find('DB-0406', 'number').code!, { A: 100 }).A).toBe(number('DB-0406')); const all = recover(find('DB-0409', 'number').code!, { A: 100, B: 200, C: 300 }); expect(all).toEqual({ A: 50, B: 200, C: 310 }); expect(all.A + all.B + all.C).toBe(number('DB-0409'));
    expect([{ from: 1, commit: 20 }, { from: 1, commit: 60 }, { from: 1 }, { from: 50, commit: 60 }].map(run => actionOf({ name: 'T', ...run }, 'now').replace('할 일 없음', '없음'))).toEqual(blanks('DB-0408'));
  });
  it('충돌, 갱신 손실과 직렬 차례', () => {
    const { options, right } = find('DB-0504', 'choice'); expect(options.flatMap((option, i) => edgesBy(readActions(option)).flat().length ? [i] : [])).toEqual(right); expect(100 + 50).toBe(number('DB-0505')); expect(serialOrder(readActions(find('DB-0508', 'choice').code!))).toBeUndefined(); const order = find('DB-0509', 'order'); expect(serialOrder(readActions(order.code!))!.map(who => 'T' + who)).toEqual(order.items);
    const phases = find('DB-0506', 'choice'); expect(phases.options.flatMap((option, i) => /U.*L/.test(option) ? [] : [i])).toEqual(phases.right);
  });
  it('B-트리', () => {
    const keys = (id: string) => find(id, 'number').code!.split(', ').map(Number); expect(insertAll(keys('DB-0607')).root.keys).toEqual([number('DB-0607')]); expect(levels(insertAll(keys('DB-0608')).root)).toHaveLength(number('DB-0608')); expect(blanks('DB-0604').map(Number)).toEqual([7 - 1, Math.ceil(7 / 2), Math.ceil(7 / 2) - 1]); expect(5 - 1).toBe(number('DB-0603')); let reach = 100, reads = 1; while (reach < 1e6) { reach *= 100; reads++; } expect(reads).toBe(number('DB-0609'));
  });
});

describe('서술형', () => {
  it('주제마다 하나씩 있고, 만점은 4점이며 기준마다 점수가 있다', () => { for (const content of contents) { const essays = content.questions.filter(question => question.form === 'essay'); expect(essays).toHaveLength(1); const [essay] = essays; if (essay.form !== 'essay') continue; expect(essay.level).toBe('중급'); expect(fullMarks(essay)).toBe(4); expect(essay.lines.length).toBeGreaterThan(1); expect(essay.marks.length).toBeGreaterThan(1); expect(answerText(essay)).toBe(essay.lines.join('\n')); expect(new Set(essay.marks.map(([text]) => text)).size).toBe(essay.marks.length); } });
  it('고른 기준의 점수를 더하고, 만점일 때만 맞힌 것으로 센다', () => { const essay = find('DB-0310', 'essay'); expect(gradeCs(essay, ['답', '0,1,2'])).toEqual({ right: true, note: '4점 만점입니다.' }); expect(gradeCs(essay, ['답', '0,2'])).toEqual({ right: false, note: '4점 가운데 3점입니다.' }); expect(gradeCs(essay, ['답', ''])).toEqual({ right: false, note: '4점 가운데 0점입니다.' }); expect(isReady(essay, ['  ', ''])).toBe(false); expect(isReady(essay, ['답', ''])).toBe(true); });
});

describe('직접 해 보기의 계산', () => {
  it('폐포와 키의 종류가 모두 나온다', () => { for (const scheme of [firstScheme, ...seeds.map(seed => randomScheme(seeded(seed)))]) { sound(closureSteps(scheme), 'closure'); expect(scheme.sets).toHaveLength(4); expect(new Set(scheme.sets).size).toBe(4); const kinds = scheme.sets.map(set => kindOf(scheme, set)); expect(new Set(kinds).size).toBe(3); for (const set of scheme.sets) { const { reach } = closure(scheme.rules, set); expect(scheme.rules.every(([from, to]) => ![...from].every(letter => reach.includes(letter)) || [...to].every(letter => reach.includes(letter)))).toBe(true); if (kindOf(scheme, set) === '후보키') expect(candidates(scheme)).toContain(set); } } });
  it('관계 대수의 결과가 한 줄씩 센 것과 같다', () => { for (const pair of [firstPair, ...seeds.map(seed => randomPair(seeded(seed)))]) { const list = operations(pair); list.forEach(({ step, result }) => { sound([step, step], step.now); expect(step.options[step.right].label).toBe(result.rows.length + '줄'); for (const row of result.rows) expect(row).toHaveLength(result.head.length); }); const major = new Map(pair.left.rows.map(row => [row[0], row[2]])), taken = pair.right.rows; expect(list[3].result.rows).toHaveLength(taken.length); expect(list[4].result.rows).toHaveLength(taken.length + pair.left.rows.filter(row => !taken.some(item => item[0] === row[0])).length); expect(list[5].result.rows).toHaveLength(new Set(taken.filter(row => major.get(row[0]) === pair.major).map(row => row[1])).size); expect(list[0].result.rows.length).toBeGreaterThan(0); } });
  it('나눌 열은 정말로 정해지고, 나누면 고칠 칸이 하나로 준다', () => {
    for (const item of cases) { for (const stage of item.stages) { const sheet = item.sheets[stage.table], choices = sheet.head.filter(name => !sheet.keys.includes(name) && name !== stage.by); expect(choices.filter(name => decides(item, stage.by, name)), item.title + stage.by).toEqual(stage.want); expect(judge(item, stage, stage.want).right).toBe(true); expect(judge(item, stage, []).text).toBe('열을 먼저 고르세요.'); if (stage.want.length > 1) expect(judge(item, stage, stage.want.slice(1)).text).toContain('아직 더 있습니다'); const other = choices.find(name => !stage.want.includes(name)); if (other) expect(judge(item, stage, [...stage.want, other]).right).toBe(false); expect(stage.kind).toBe(sheet.keys.includes(stage.by) ? '부분' : '이행'); }
      const shown = [...item.stages.map(stage => stage.show), item.last], counts = shown.map(list => fixes(item, list)); expect(counts[0]).toBeGreaterThan(2); expect(counts.at(-1)).toBe(1); for (const list of shown) { expect([...new Set(list.flatMap(id => item.sheets[id].head))].sort()).toEqual([...item.head].sort()); for (const id of list) { const { head, keys } = item.sheets[id], rows = cut(item, id); expect(new Set(rows.map(row => keys.map(key => row[head.indexOf(key)]).join())).size, item.title + id).toBe(rows.length); } }
      const whole = item.last.map(id => ({ name: id, head: item.sheets[id].head, rows: cut(item, id) }) as Table), linked = whole.at(-1)!, rest = whole.slice(0, -1); let joined = linked; while (rest.length) { const at = rest.findIndex(table => table.head.some(name => joined.head.includes(name))); joined = join(joined, rest.splice(at, 1)[0]); } expect(project(joined, item.head).rows.map(row => row.join()).sort()).toEqual(item.rows.map(row => row.join()).sort()); }
  });
  it('회복에서 할 일이 고루 나오고 지연 갱신에는 UNDO가 없다', () => { for (const runs of [firstRuns, ...seeds.map(seed => randomRuns(seeded(seed)))]) { for (const mode of ['now', 'later'] as const) sound(recoverSteps(runs, mode), mode); expect(runs.map(run => actionOf(run, 'now')).sort()).toEqual(['REDO', 'REDO', 'UNDO', 'UNDO', '할 일 없음'].sort()); expect(runs.map(run => actionOf(run, 'later'))).not.toContain('UNDO'); } });
  it('선행 그래프의 판정이 모든 차례를 해 본 것과 같다', () => {
    /** 화살표를 모두 지키는 차례가 있는지 여섯 가지를 다 해 본다. */
    const works = (actions: readonly Action[]) => { const edges = edgesBy(actions).flat(); return [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]].some(order => edges.every(([a, b]) => order.indexOf(a) < order.indexOf(b))); }; const kinds = new Set<boolean>();
    for (const actions of [firstActions, ...seeds.map(seed => randomActions(seeded(seed)))]) { sound(graphSteps(actions), 'graph'); const order = serialOrder(actions); expect(!!order).toBe(works(actions)); kinds.add(!!order); if (order) expect(edgesBy(actions).flat().every(([a, b]) => order.indexOf(a) < order.indexOf(b))).toBe(true); } expect(kinds.size).toBe(2);
  });
  it('배타 잠금은 혼자만 가지고, 기다리는 쪽은 더 요청하지 않는다', () => { const kinds = new Set<boolean>(); expect(deadlocked(firstAsks)).toBe(true); for (const asks of [firstAsks, ...seeds.map(seed => randomAsks(seeded(seed)))]) { sound(lockSteps(asks), 'lock'); const stopped = new Set<number>(); for (const lock of grant(asks)) { expect(stopped.has(lock.who)).toBe(false); if (!lock.granted) stopped.add(lock.who); for (const held of lock.held) if (held.mode === 'X') expect(lock.held.filter(other => other.what === held.what)).toHaveLength(1); } kinds.add(deadlocked(asks)); } expect(kinds.size).toBe(2); });
  it('B-트리는 늘 정렬되어 있고 잎의 깊이가 같다', () => {
    const walk = (node: Node): number[] => node.kids.length ? node.kids.flatMap((kid, i) => [...walk(kid), ...node.keys.slice(i, i + 1)]) : node.keys, deep = (node: Node): number[] => node.kids.length ? node.kids.flatMap(kid => deep(kid).map(depth => depth + 1)) : [1];
    for (const keys of [firstKeys, ...seeds.map(seed => randomKeys(seeded(seed)))]) { const { steps, scenes, root } = treeSteps(keys); sound(steps, 'tree'); expect(steps).toHaveLength(scenes.length); expect(walk(root)).toEqual([...keys].sort((a, b) => a - b)); for (const tree of [root, ...scenes.map(scene => scene.root)]) { expect(new Set(deep(tree)).size).toBe(1); expect(leaves(tree).length).toBeLessThanOrEqual(7); for (const node of levels(tree).flat()) { if (node.kids.length) expect(node.kids).toHaveLength(node.keys.length + 1); expect(node.keys.length).toBeLessThanOrEqual(maxKeys + 1); } } for (const node of levels(root).flat()) expect(node.keys.length).toBeLessThanOrEqual(maxKeys); for (const scene of scenes) if (scene.kind === 'up') expect(levels(scene.root).flat()).toContain(scene.full); }
  });
  it('문제의 표에서 빈칸이 아닌 칸은 그대로 둔다', () => { for (const question of questions) if (question.form === 'fill') expect(question.grid.rows.flat().filter(cell => blankAt(cell) !== undefined)).toHaveLength(question.blanks.length); });
});
