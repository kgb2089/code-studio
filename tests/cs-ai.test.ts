import { describe, expect, it } from 'vitest';
import { answerText, fullMarks } from '../src/learning/cs/check';
import { blindSteps, depthOf, firstTree, grow, madeBy, randomTree, visits, type Blind, type Tree } from '../src/learning/cs/ai/engine/blind';
import { alphaBeta, firstFlat, firstPlain, firstTall, goodFlat, goodTall, leavesOf, minimax, minimaxSteps, plant, pruneAsks, randomFlat, randomPlain, randomTall, type Play } from '../src/learning/cs/ai/engine/game';
import { boardSteps, end, firstBoard, firstRoads, goodRoads, guided, manhattan, outOfPlace, randomBoard, randomRoads, realFar, roadAsks, slidePath, slides, solvedBoard, type Board } from '../src/learning/cs/ai/engine/informed';
import { crews, cross, danger, firstJugs, firstRiver, firstSorting, jugSteps, machines, measure, peas, pour, randomJugs, randomRiver, randomSorting, riverLeft, riverPath, riverStates, riverSteps, sortSteps } from '../src/learning/cs/ai/engine/world';
import { seeded } from '../src/learning/cs/random';
import { loadCs } from '../src/learning/cs/subjects';
import type { CsQuestion } from '../src/learning/cs/types';
import type { WalkStep } from '../src/learning/cs/walk';

const contents = await Promise.all(['AI-01', 'AI-02', 'AI-03', 'AI-04'].map(loadCs)), questions = contents.flatMap(content => content.questions);
const find = <F extends CsQuestion['form']>(id: string, form: F) => { const found = questions.find(question => question.id === id)!; expect(found.form, id).toBe(form); return found as Extract<CsQuestion, { form: F }>; };
const number = (id: string) => find(id, 'number').answer, chosen = (id: string) => { const { options, right } = find(id, 'choice'); return right.map(i => options[i]); }, blanks = (id: string) => find(id, 'fill').blanks.map(list => list[0]);
/** 걸음마다 답이 하나 있고, 틀린 것을 고르면 까닭이 나온다. */
const sound = (steps: readonly WalkStep[], fewest = 5) => { expect(steps.length).toBeGreaterThanOrEqual(fewest); expect(steps.length).toBeLessThanOrEqual(13);
  for (const step of steps) { const labels = step.options.map(option => option.label); expect(new Set(labels).size, step.ask + labels).toBe(labels.length); expect(labels.length).toBeGreaterThan(1); expect(labels.length).toBeLessThan(5); expect(labels[step.right], step.now + step.ask).toBeTruthy(); const all = [step.now, step.ask, step.told, ...labels.flatMap((label, i) => i === step.right ? [label] : [label, step.why(i)])]; for (const text of all) { expect(text, step.ask).toBeTruthy(); expect(text).not.toMatch(/undefined|NaN|Infinity|MAX는은|MIN는/); } expect(step.told).toMatch(/\.$/); } };
const answers = (steps: readonly WalkStep[]) => steps.map(step => step.options[step.right].label);
const both = <T>(first: T, make: (random: () => number) => T, look: (value: T) => void) => { look(first); for (let seed = 1; seed <= 150; seed++) look(make(seeded(seed))); };

describe('상태 공간', () => {
  it('물통은 크기를 넘지 않고 옮겨 부어도 양이 그대로이며 가장 짧게 잰다', () => {
    both(firstJugs, randomJugs, jugs => { const path = measure(jugs); sound(jugSteps(jugs)); let now: readonly [number, number] = [0, 0]; for (const { act, to } of path) { expect(pour(jugs, now, act)).toEqual(to); expect(to[0]).toBeLessThanOrEqual(jugs.big); expect(to[1]).toBeLessThanOrEqual(jugs.small); if (act > 3) expect(to[0] + to[1]).toBe(now[0] + now[1]); now = to; } expect(now).toContain(jugs.goal);
      // 한 번에 닿는 상태를 층층이 모아도 같은 횟수가 나온다.
      let layer = new Set(['0,0']), count = 0; while (![...layer].some(each => each.split(',').map(Number).includes(jugs.goal))) { layer = new Set([...layer].flatMap(each => { const [a, b] = each.split(',').map(Number); return [0, 1, 2, 3, 4, 5].map(act => pour(jugs, [a, b], act).join()); })); count++; } expect(path).toHaveLength(count); });
    expect(measure({ big: 6, small: 4, goal: 3 })).toEqual([]);
  });
  it('강을 건너는 동안 아무도 먹히지 않고 일곱 번이 가장 짧다', () => {
    expect(riverStates).toHaveLength(10); expect(riverLeft.get(0)).toBe(7);
    for (const who of crews) for (const first of [0, 2] as const) { const river = { who, first }, path = riverPath(river), steps = riverSteps(river); sound(steps); expect(steps).toHaveLength(7); expect(path.map(each => each.load).slice(1)).toEqual([1, -1, first, 1, 2 - first, -1, 1]); for (const [i, { state, load }] of path.entries()) { expect(danger(state)).toBeUndefined(); if (i) expect(cross(path[i - 1].state, load)).toBe(state); } expect(steps.every(step => step.options.length > 1)).toBe(true); }
    expect(randomRiver(seeded(3)).who).toBeTruthy(); expect(firstRiver.who[0]).toBe('늑대');
  });
  it('에이전트의 네 가지가 골고루 나온다', () => { for (const { parts } of machines) { expect(parts).toHaveLength(peas.length); expect(new Set(parts.flat()).size).toBe(12); } both(firstSorting, randomSorting, sorting => { sound(sortSteps(sorting)); expect(new Set(sorting.items.map(item => item.kind)).size).toBe(4); expect(new Set(sorting.items.map(item => item.text)).size).toBe(6); }); });
  it('문제의 답', () => { expect(number('AI-0106')).toBe(2 ** 4); expect(find('AI-0106', 'number').explain).toContain(`${16 - riverStates.length}가지를 빼면`); expect(number('AI-0109')).toBe(measure({ big: 9, small: 4, goal: 3 }).length); expect(measure({ big: 5, small: 2, goal: 1 }).length).toBeGreaterThan(0); expect(measure(firstJugs)[1].to).toEqual([3, 4]); });
});

describe('맹목적 탐색', () => {
  const names = (tree: Tree, rule: Blind) => visits(tree, rule).map(({ node }) => tree.names[node]).join(' ');
  it('방문하는 차례가 다른 방법으로 구한 것과 같다', () => {
    both(firstTree, randomTree, tree => { const size = tree.kids.length, flat = Array.from({ length: size }, (_, node) => node).sort((a, b) => depthOf(tree, a) - depthOf(tree, b) || a - b), pre: number[] = [], walk = (node: number, limit = Infinity, list = pre) => { list.push(node); if (depthOf(tree, node) < limit) for (const kid of tree.kids[node]) walk(kid, limit, list); }; walk(0);
      const upTo = (list: number[]) => list.slice(0, list.indexOf(tree.goal) + 1), order = (rule: Blind) => visits(tree, rule).map(({ node }) => node); expect(order('bfs')).toEqual(upTo(flat)); expect(order('dfs')).toEqual(upTo(pre));
      const deep: number[] = []; for (let limit = 0; limit <= depthOf(tree, tree.goal); limit++) { const list: number[] = []; walk(0, limit, list); deep.push(...(list.includes(tree.goal) ? upTo(list) : list)); } expect(order('ids')).toEqual(deep);
      expect(new Set(tree.names).size).toBe(size); expect(tree.names[0]).toBe('A'); for (const rule of ['bfs', 'dfs', 'ids'] as const) { const steps = blindSteps(tree, rule); sound(steps, 4); expect(answers(steps).filter(label => label.length === 1)).toEqual(visits(tree, rule).slice(1).filter(({ node }) => node).map(({ node }) => tree.names[node])); } });
  });
  it('문제의 답', () => {
    expect(chosen('AI-0203')).toEqual([names(grow([2, 2, 2], 6), 'dfs')]); expect(contents[1].parts[1].code).toContain('너비 우선: ' + names(grow([2, 2, 2], 6), 'bfs')); expect(contents[1].parts[1].code).toContain('깊이 우선: ' + names(grow([2, 2, 2], 6), 'dfs'));
    const tree = grow([3, 2, 1, 2], 7); expect(find('AI-0205', 'number').code!.split('\n').map(line => line.split(': ')[1].split(' ').length)).toEqual([3, 2, 1, 2]); expect(tree.names[7]).toBe('H'); expect(number('AI-0205')).toBe(visits(tree, 'dfs').length); expect(find('AI-0205', 'number').explain).toContain(names(tree, 'dfs'));
    expect(number('AI-0208')).toBe(madeBy(3, 3, 'ids')); expect(madeBy(3, 3, 'bfs')).toBe(40); expect([madeBy(10, 5, 'bfs'), madeBy(10, 5, 'ids')]).toEqual([111111, 123456]); for (let b = 2; b < 5; b++) for (let d = 1; d < 4; d++) { let made = 0; const count = (deep: number, limit: number) => { made++; if (deep < limit) for (let i = 0; i < b; i++) count(deep + 1, limit); }; for (let limit = 0; limit <= d; limit++) count(0, limit); expect(madeBy(b, d, 'ids')).toBe(made); }
  });
});

/** 글로 적은 지도를 읽어 f가 가장 작은 것부터 꺼낸다. 실습의 계산과 따로 만든 것이다. */
function readMap(code: string, change: Record<string, number> = {}) {
  const roads = [...code.matchAll(/([^\s-])-([^\s-]) (\d+)/g)].map(([, a, b, cost]) => [a, b, Number(cost)] as const), far = { ...Object.fromEntries([...(code.split('어림값 h\n')[1] ?? '').matchAll(/(\S) (\d+)/g)].map(([, node, h]) => [node, Number(h)])), ...change } as Record<string, number>;
  const best: Record<string, number> = { S: 0 }, from: Record<string, string> = {}, open = new Set(['S']), taken: string[] = [];
  while (open.size) { const at = [...open].sort((a, b) => best[a] + (far[a] ?? 0) - best[b] - (far[b] ?? 0))[0]; open.delete(at); taken.push(at); if (at === 'G') break; for (const [a, b, cost] of roads) { const to = a === at ? b : b === at ? a : ''; if (to && !taken.includes(to) && best[at] + cost < (best[to] ?? Infinity)) { best[to] = best[at] + cost; from[to] = at; open.add(to); } } }
  const path = ['G']; while (from[path[0]]) path.unshift(from[path[0]]); return { taken, path: path.join('-'), cost: best.G, far, roads };
}
const readBoard = (code: string): Board => code.split('\n').slice(1, 4).flatMap(line => line.slice(0, 5).split(' ').map(tile => tile === '_' ? 0 : Number(tile)));

describe('휴리스틱 탐색', () => {
  it('어림값은 허용적이고 일관되며 A*는 언제나 가장 짧은 길을 찾는다', () => {
    both(firstRoads, randomRoads, map => { expect(goodRoads(map)).toBe(true); const real = realFar(map), star = guided(map, 'astar'), greedy = guided(map, 'greedy'); map.far.forEach((far, node) => expect(far).toBeLessThanOrEqual(real[node])); for (const [a, b, cost] of map.roads) expect(Math.abs(map.far[a] - map.far[b])).toBeLessThanOrEqual(cost); expect(star.cost).toBe(real[0]); expect(greedy.cost).toBeGreaterThan(star.cost); expect(guided(map, 'cost').cost).toBe(real[0]);
      for (const { path, cost } of [star, greedy]) { expect(path[0]).toBe(0); expect(path.at(-1)).toBe(end); expect(path.slice(1).reduce((sum, node, i) => sum + map.roads.find(([a, b]) => [a, b].includes(node) && [a, b].includes(path[i]))![2], 0)).toBe(cost); }
      for (const rule of ['astar', 'greedy'] as const) { const asks = roadAsks(map, rule); sound(asks.map(ask => ask.step), 4); expect(asks.map(ask => ask.turn)).toEqual([...asks.map(ask => ask.turn)].sort((a, b) => a - b)); for (const { hide, turn } of asks) if (hide !== undefined) expect(guided(map, rule).turns[turn].open.map(each => each.node)).toContain(hide); } });
  });
  it('퍼즐의 어림값은 실제로 미는 횟수보다 크지 않다', () => {
    both(firstBoard, randomBoard, board => { const path = slidePath(board)!; sound(boardSteps(board)); expect(path).toHaveLength(manhattan(board)); expect(path.at(-1)!.board).toEqual(solvedBoard); expect(outOfPlace(board)).toBeLessThan(manhattan(board)); });
    // 목표에서 거꾸로 여덟 번까지 민 모든 판
    const seen = new Map([[solvedBoard.join(), 0]]); let layer: Board[] = [solvedBoard]; for (let far = 1; far < 9; far++) { layer = layer.flatMap(board => slides(board).map(each => each.board)).filter(board => !seen.has(board.join()) && seen.set(board.join(), far)); for (const board of layer) { expect(manhattan(board)).toBeLessThanOrEqual(far); expect(outOfPlace(board)).toBeLessThanOrEqual(manhattan(board)); } } expect(seen.size).toBe(268);
  });
  it('문제의 답', () => {
    const fill = readBoard(find('AI-0304', 'fill').code!); expect(blanks('AI-0304').map(Number)).toEqual([outOfPlace(fill), manhattan(fill), 2 + manhattan(fill)]); const shown = readBoard(contents[2].parts[3].code!); expect([outOfPlace(shown), manhattan(shown)]).toEqual([3, 5]);
    const { table } = find('AI-0305', 'choice'), sums = table!.rows.map(([node, g, h]) => [node, Number(g) + Number(h)] as const); expect(chosen('AI-0305')).toEqual([[...sums].sort((a, b) => a[1] - b[1])[0][0]]); expect(new Set(sums.map(each => each[1])).size).toBe(4);
    const small = readMap(find('AI-0307', 'order').code!); expect(small.taken).toEqual(find('AI-0307', 'order').items); expect(small.cost).toBe(9); expect(contents[2].parts[2].code).toBe(find('AI-0307', 'order').code); expect(contents[2].parts[2].table!.rows.map(([node]) => node)).toEqual(small.taken);
    const wide = readMap(find('AI-0308', 'number').code!); expect(wide.cost).toBe(number('AI-0308')); expect(wide.path).toBe('S-A-B-G'); const off = readMap(find('AI-0309', 'choice').code!, { B: 20 }); expect(chosen('AI-0309')).toEqual([`${off.path}, 길이 ${off.cost}`]);
    // 문제의 지도도 어림값이 실제보다 크지 않다.
    for (const { far, roads } of [small, wide]) { const real: Record<string, number> = { G: 0 }; for (let i = 0; i < 6; i++) for (const [a, b, cost] of roads) { real[a] = Math.min(real[a] ?? Infinity, (real[b] ?? Infinity) + cost); real[b] = Math.min(real[b] ?? Infinity, real[a] + cost); } for (const node of Object.keys(far)) expect(far[node], node).toBeLessThanOrEqual(real[node]); }
    const even = find('AI-0207', 'order'); expect(readMap(even.code!).taken).toEqual(even.items);
  });
});

describe('게임 탐색', () => {
  const brute = (play: Play, max = true): number => play.value ?? play.kids.map(kid => brute(kid, !max)).sort((a, b) => max ? b - a : a - b)[0];
  it('가지를 잘라도 뿌리의 값은 미니맥스와 같다', () => {
    for (let seed = 1; seed <= 300; seed++) for (const root of [randomPlain(seeded(seed)), randomFlat(seeded(seed)), randomTall(seeded(seed))]) { const found = alphaBeta(root); expect(found.value).toBe(brute(root)); expect(minimax(root)).toBe(brute(root));
      // 자른 가지의 값을 무엇으로 바꾸어도 결과가 그대로이다.
      for (const value of [-99, 99]) { const change = (play: Play, gone = false): Play => { const off = gone || found.skipped.includes(play); return play.value === undefined ? { ...play, kids: play.kids.map(kid => change(kid, off)) } : off ? { ...play, value } : play; }; expect(brute(change(root))).toBe(found.value); } }
  });
  it('실습의 걸음', () => {
    both(firstPlain, randomPlain, root => { const steps = minimaxSteps(root); sound(steps); expect(answers(steps).at(-1)).toBe(String(brute(root))); expect(leavesOf(root)).toHaveLength(8); });
    both(firstFlat, randomFlat, root => { expect(goodFlat(root)).toBe(true); const asks = pruneAsks(root); sound(asks.map(ask => ask.step)); expect(answers(asks.map(ask => ask.step)).filter(label => label === '자른다')).toHaveLength(alphaBeta(root).looks.filter(look => look.cut).length); });
    both(firstTall, randomTall, root => { expect(goodTall(root)).toBe(true); const told = pruneAsks(root).map(ask => ask.step.told).join(' '); sound(pruneAsks(root).map(ask => ask.step)); expect(told).toContain('알파 가지치기입니다.'); expect(told).toContain('베타 가지치기입니다.'); });
  });
  it('문제의 답', () => {
    expect(number('AI-0403')).toBe(brute(plant([2, 2], [4, 9, 7, 5]))); const rows = find('AI-0404', 'fill').grid.rows.slice(0, 3).map(row => row[1].split(', ').map(Number)), mins = rows.map(row => Math.min(...row)); expect(blanks('AI-0404').map(Number)).toEqual([...mins, Math.max(...mins)]);
    const flat = plant([3, 3], find('AI-0405', 'number').table!.rows.flatMap(row => row[1].split(', ').map(Number))); expect(number('AI-0405')).toBe(alphaBeta(flat).skipped.length);
    const values = [...find('AI-0408', 'number').code!.matchAll(/[D-G]: (\d+), (\d+)/g)].flatMap(([, a, b]) => [Number(a), Number(b)]), tall = plant([2, 2, 2], values); expect(values).toHaveLength(8); expect(number('AI-0408')).toBe(brute(tall)); expect(chosen('AI-0409')).toEqual([alphaBeta(tall).skipped.flatMap(leavesOf).map(leaf => leaf.value).join(', ')]);
    expect([[3, 5, 8, 9], [8, 9, 3, 5]].map(list => alphaBeta(plant([2, 2], list)).skipped.length)).toEqual([0, 1]); expect(alphaBeta(plant([3, 3], [5, 9, 7, 3, 8, 6, 12, 4, 2]))).toMatchObject({ value: 5 });
  });
  it('서술형은 채점 기준의 점수를 더해 4점이다', () => { for (const question of questions) if (question.form === 'essay') { expect(fullMarks(question)).toBe(4); expect(answerText(question)).toBeTruthy(); } });
});
