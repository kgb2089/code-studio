import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 이어지는 if 두 개. 1 읽기, 2 첫째 if, 3 그 안, 4 둘째 if, 5 그 안, 6 출력 */
export interface Branchy { over: number; add: number; limit: number; tests: readonly (readonly [number, number])[] }
export const codeOf = ({ over, add, limit }: Branchy) => ['x, y를 읽는다', `if x > ${over}`, `    y = y + ${add}`, `if y > ${limit}`, '    y = 0', 'y를 출력한다'];
export function walkOf({ over, add, limit }: Branchy, [x, y]: readonly [number, number]): number[] {
  const first = x > over, now = first ? y + add : y;
  return [1, 2, ...(first ? [3] : []), 4, ...(now > limit ? [5] : []), 6];
}
export const routes = [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 6], [1, 2, 4, 5, 6], [1, 2, 4, 6]] as const;
/** 갈림길에서 나가는 네 갈래 */
export const forks = [[2, 3], [2, 4], [4, 5], [4, 6]] as const;
const uses = (route: readonly number[], [from, to]: readonly [number, number]) => route.some((at, i) => at === from && route[i + 1] === to);
export const covered = (seen: readonly (readonly number[])[]) => ({ lines: new Set(seen.flat()).size, forks: forks.filter(fork => seen.some(route => uses(route, fork))).length, routes: new Set(seen.map(String)).size });
export const firstBranchy: Branchy = { over: 4, add: 5, limit: 9, tests: [[6, 7], [2, 3], [1, 12]] };
export function randomBranchy(random: Random): Branchy {
  for (;;) {
    const it: Branchy = { over: between(random, 1, 8), add: between(random, 2, 6), limit: between(random, 8, 14), tests: Array.from({ length: 3 }, () => [between(random, 0, 12), between(random, 0, 18)] as const) };
    const seen = it.tests.map(test => walkOf(it, test)); if (covered(seen).routes === 3 && it.tests.some(([x, y]) => x > it.over && y <= it.limit && y + it.add > it.limit)) return it;
  }
}
const say = (route: readonly number[]) => route.join(' → ');
export function coverSteps(it: Branchy): WalkStep[] {
  const seen = it.tests.map(test => walkOf(it, test)), missing = routes.find(route => !seen.some(each => String(each) === String(route)))!;
  return [...it.tests.flatMap(([x, y], i): WalkStep[] => { const route = seen[i], { forks: count, lines } = covered(seen.slice(0, i + 1)), first = x > it.over; return [
    { now: `시험 ${i + 1} · x = ${x}, y = ${y}`, ask: '어느 줄을 지나갈까요?', ...listed(say(route), routes.map(say)), told: `${x} > ${josa(String(it.over), '은', '는')} ${first ? '참' : '거짓'}이고, 그때 y는 ${first ? y + it.add : y}이므로 둘째 조건은 ${route.includes(5) ? '참' : '거짓'}입니다.`, why: () => '첫 조건의 참과 거짓을 정하고, 3번을 지나면 y가 바뀐다는 것까지 셈한 뒤 둘째 조건을 보세요.' },
    { now: `시험 ${i + 1}까지`, ask: '갈림길에서 나가는 네 갈래 가운데 지금까지 몇 개를 지났을까요?', ...numbered(count, [1, 2, 3, 4], '개'), told: `분기 커버리지는 ${count}/4입니다. 문장은 여섯 줄 가운데 ${lines}줄을 지났습니다.`, why: () => '2번과 4번에서 참과 거짓으로 나가는 갈래를 하나씩 세세요. 여러 번 지나도 한 번으로 셉니다.' }]; }),
    { now: '시험 셋을 마친 뒤', ask: '아직 지나지 않은 경로는?', ...listed(say(missing), routes.map(say)), told: `${say(missing)}입니다. 이 길을 지나는 입력까지 넣어야 경로 커버리지를 채웁니다.`, why: () => '이 길은 이미 지났습니다. 첫 조건과 둘째 조건의 참과 거짓을 짝지어 보세요.' }];
}

/** 줄마다 다음에 갈 수 있는 줄. 줄 번호는 1부터다. */
export interface Flow { code: readonly string[]; to: readonly (readonly number[])[] }
export const flows: readonly Flow[] = [
  { code: ['i = 0, s = 0', 'while i < n', '    if v[i] > 0', '        s = s + v[i]', '    i = i + 1', 's를 출력한다'], to: [[2], [3, 6], [4, 5], [5], [2], []] },
  { code: ['a, b를 읽는다', 'if a < b', '    a = b', 'if a > 100', '    a = 100', 'if a < 0', '    a = 0', 'a를 출력한다'], to: [[2], [3, 4], [4], [5, 6], [6], [7, 8], [8], []] },
  { code: ['n을 읽는다', 'if n > 0', '    if n > 10', '        n = 10', 'n을 출력한다'], to: [[2], [3, 5], [4, 5], [5], []] },
  { code: ['i = 1', 'while i <= n', '    j = 1', '    while j <= i', '        *을 찍는다', '        j = j + 1', '    줄을 바꾼다', '    i = i + 1', '끝낸다'], to: [[2], [3, 9], [4], [5, 7], [6], [4], [8], [2], []] },
  { code: ['k = 0', 'while k < 3', '    답을 읽는다', '    if 답이 맞다', '        return 성공', '    k = k + 1', 'return 실패'], to: [[2], [3, 7], [4], [5, 6], [], [2], []] },
];
export const edgesOf = ({ to }: Flow) => to.reduce((sum, list) => sum + list.length, 0);
/** 끝이 여럿이면 하나의 끝으로 모은다고 보고 센다. */
export const endsOf = ({ to }: Flow) => to.filter(list => !list.length).length;
export const forksOf = ({ to }: Flow) => to.flatMap((list, i) => list.length > 1 ? [i + 1] : []);
export const complexity = (flow: Flow) => forksOf(flow).length + 1;
export const firstFlow = flows[0];
export const randomFlow = (random: Random) => shuffled(flows.slice(0, 4), random)[0];
export function flowSteps(flow: Flow): WalkStep[] {
  const edges = edgesOf(flow), nodes = flow.code.length, all = forksOf(flow), pair = (list: readonly number[]) => list.map(line => `${line}번`).join(' 또는 ');
  return [...all.map((line): WalkStep => { const right = flow.to[line - 1], others = [[line + 1, line + 2], [line - 1, line + 1], [right[1], Math.min(nodes, right[1] + 1)], [line + 2, nodes]].filter(([a, b], i, list) => a > 0 && a !== b && b <= nodes && pair([a, b]) !== pair(right) && list.findIndex(each => pair(each) === pair([a, b])) === i).slice(0, 2);
    return { now: `${line}번 줄 · ${flow.code[line - 1].trim()}`, ask: '조건이 참일 때와 거짓일 때, 다음에 가는 줄은?', ...listed(pair(right), [right, ...others].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(pair)), told: `참이면 ${right[0]}번, 거짓이면 ${right[1]}번으로 갑니다.`, why: () => '참이면 안으로 들여 쓴 첫 줄로, 거짓이면 안쪽을 모두 건너뛴 줄로 갑니다.' }; }),
    { now: '화살표 세기', ask: `조건이 있는 줄에서는 둘씩, 마지막 줄을 뺀 나머지에서는 하나씩 나갑니다. 화살표는 모두 몇 개일까요?`, ...numbered(edges, [nodes, nodes - 1, edges + 1, edges - 1], '개'), told: `조건 ${all.length}줄에서 ${all.length * 2}개, 나머지 ${nodes - 1 - all.length}줄에서 ${nodes - 1 - all.length}개입니다.`, why: () => '마지막 줄에서는 나가는 화살표가 없습니다.' },
    { now: `노드 ${nodes}개, 화살표 ${edges}개`, ask: '순환 복잡도는?', ...numbered(complexity(flow), [all.length, edges - nodes, complexity(flow) + 1], ''), told: `${edges} − ${nodes} + 2 = ${complexity(flow)}입니다. 조건의 수 ${all.length}에 1을 더해도 같습니다.`, why: () => '화살표의 수에서 노드의 수를 빼고 2를 더하세요.' }];
}
