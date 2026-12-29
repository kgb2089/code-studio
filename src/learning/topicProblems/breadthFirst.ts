import { graph } from '../jsParts';
import { raw, repeat, topicSet, type InputSpec, type Random, type Values } from './spec';
import { chain, graphSpec } from './graphInput';

const ends = ['한쪽', '다른 쪽'] as const;
const grid = (low: number, high: number, note: string, check: (values: Values) => boolean, fix: (values: Values, random: Random) => void): InputSpec =>
  ({ head: [{ name: 'r', what: '줄 수', low: 1, high: 100, small: [2, 6] }, { name: 'c', what: '칸 수', low: 1, high: 100, small: [2, 6] }], lists: [{ name: 'land', count: 'r', width: 'c', what: '칸', low, high }], extra: { note, check, fix } });
const openEnds = '첫 줄 첫 칸과 마지막 줄 마지막 칸은 언제나 0입니다.';
const isOpen = ({ head: { r, c }, lists: { land } }: Values) => land[0][0] === 0 && land[r - 1][c - 1] === 0;
/** 지나가려면 되돌아가야 하는 길을 자주 만든다. */
const maze = (wall: number) => ({ head, lists }: Values, { int, chance }: Random) => {
  if (chance(0.4)) { head.r = 5; head.c = int(3, 6); lists.land = Array.from({ length: 5 }, (_, i) => Array.from({ length: head.c }, (_, j) => i === 1 ? (j === head.c - 1 ? 0 : 1) : i === 3 ? (j ? 1 : 0) : chance(0.1) ? 1 : 0)); }
  else lists.land = lists.land.map(row => row.map(() => chance(wall) ? 1 : 0));
  lists.land[0][0] = lists.land[head.r - 1][head.c - 1] = 0;
};
const pyNear = raw`near = [[] for _ in range(n + 1)]
for u, v in edges:
    near[u].append(v)
    near[v].append(u)
`;
// 같은 정점에서 나가는 간선을 줄로 잇는다. 간선 i의 두 방향은 2i와 2i+1이다.
const cNear = (n: number, m: number) => raw`static int first[${n + 1}], next[${2 * m}], queue[${n}], day[${n + 1}];
for (int i = 1; i <= n; i++) {
    first[i] = day[i] = -1;
}
for (int i = 0; i < 2 * m; i++) {  // 길마다 두 방향을 잇는다
    int from = edges[i / 2][i % 2];
    next[i] = first[from];
    first[from] = i;
}
`;

export default topicSet('algo-bfs', 'BFS (너비 우선 탐색)', [
  {
    id: 'AL-1101', title: '소문이 닿는 날', level: '입문', tags: ['거리', '큐'],
    statement: '1번 마을에서 0일에 소문이 시작됩니다. 소문을 들은 마을은 다음 날 길로 이어진 모든 이웃 마을에 전합니다. 마을마다 소문을 처음 듣는 날을 구하세요.',
    spec: graphSpec({ node: '마을의', edge: '길', n: 10000, m: 50000, ends }), shape: 'line', output: '1번 마을부터 소문을 처음 듣는 날을 공백으로 구분해 출력하세요. 끝내 듣지 못하는 마을은 -1입니다.',
    samples: [['5 3\n1 2\n1 3\n3 4', '0 1 1 2 -1'], ['1 0', '0']],
    hidden: [
      ['돌아가는 길과 바로 가는 길이 있는 경우', '4 4\n1 2\n2 3\n3 4\n1 4', '0 1 2 1'],
      ['둥글게 이어진 경우', '5 5\n1 2\n2 3\n3 4\n4 5\n5 1', '0 1 2 2 1'],
      ['1번이 홀로 떨어진 경우', '3 1\n2 3', '0 -1 -1'],
      ['모두 바로 이어진 경우', '4 3\n1 4\n1 3\n2 1', '0 1 1 1'],
      ['한 줄로 길게 이어진 경우', () => '10000 9999\n' + chain(10000), () => repeat(10000, i => i)],
    ],
    guide: {
      hints: ['4번 마을은 누구에게서 듣나요? 그 마을은 며칠에 들었나요?', '먼저 들은 마을부터 차례로 이웃에 전하면, 처음 닿은 날이 곧 가장 이른 날입니다.', '날을 모두 −1로 두고 1번만 0으로 정해 큐에 넣습니다. 앞에서 하나를 꺼내, 아직 −1인 이웃에게 자기 날보다 하나 큰 날을 적고 큐에 넣습니다.'],
      method: '큐에서는 가까운 마을이 모두 나온 다음에 먼 마을이 나옵니다. 그래서 한 번 적은 날은 나중에 더 작아지지 않습니다.',
      walk: '1번은 0, 2번과 3번은 1, 4번은 2일에 듣습니다. 5번은 이어진 길이 없어 −1입니다.',
      cost: '마을과 길을 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: 'collections의 deque에서 popleft로 꺼냅니다. 리스트의 pop(0)은 느립니다.',
      c: '마을마다 한 번씩만 들어가므로 큐 배열은 마을 수만큼이면 됩니다.',
      traps: [[[1, 2], '깊이 들어가며 적으면 돌아간 길의 날이 적힙니다. 가까운 곳부터 퍼지게 하세요.'], [[3], '갈 수 없는 마을은 −1로 남아야 합니다.'], [[4], '한 마을의 이웃은 모두 같은 날 듣습니다.'], [[5], '맨 앞을 뺄 때 나머지를 당기면 느립니다.']],
    },
    python: { top: 'from collections import deque', body: pyNear + raw`day = [-1] * (n + 1)
day[1] = 0
queue = deque([1])
while queue:
    town = queue.popleft()
    for other in near[town]:
        if day[other] == -1:
            day[other] = day[town] + 1
            queue.append(other)
print(*day[1:])` },
    c: cNear(10000, 50000) + raw`int front = 0, back = 0;
queue[back++] = 1;
day[1] = 0;
while (front < back) {
    int town = queue[front++];
    for (int i = first[town]; i >= 0; i = next[i]) {
        int other = edges[i / 2][1 - i % 2];
        if (day[other] == -1) {
            day[other] = day[town] + 1;
            queue[back++] = other;
        }
    }
}
for (int i = 1; i <= n; i++) {
    printf("%s%d", i > 1 ? " " : "", day[i]);
}
printf("\n");`,
    js: raw`${graph}
const day = Array(n + 1).fill(-1);
day[1] = 0;
const queue = [1];
for (const town of queue) { // 읽는 동안 뒤에 덧붙인다
  for (const other of near[town]) {
    if (day[other] !== -1) continue;
    day[other] = day[town] + 1;
    queue.push(other);
  }
}
console.log(day.slice(1).join(' '));`,
  },
  {
    id: 'AL-1102', title: '가까운 방부터 불 켜기', level: '입문', tags: ['방문 순서', '큐의 순서'],
    statement: 'X번 방에서 시작해 방의 불을 켭니다. 불을 켠 방은 켠 순서대로 줄을 섭니다. 줄의 맨 앞 방에서 바로 이어진 방 가운데 아직 불이 꺼진 방을 번호가 작은 것부터 모두 켜고, 그 방들은 줄의 뒤에 섭니다. 줄이 빌 때까지 되풀이합니다. 불을 켠 순서를 구하세요.',
    spec: graphSpec({ node: '방의', edge: '길', n: 1000, m: 5000, ends, head: [{ name: 'x', what: '시작하는 방', low: 1, high: 'n' }],
      fix: ({ head, lists }, { int, chance }) => { // 번호를 섞은 나무
        if (!chance(0.7)) return;
        const names = Array.from({ length: head.n }, (_, i) => i + 1);
        for (let i = head.n - 1; i > 0; i--) { const j = int(0, i); [names[i], names[j]] = [names[j], names[i]]; }
        lists.edges = names.slice(1).map((name, i) => [name, names[Math.max(0, i - int(0, 2))]]);
      } }), shape: 'line', output: '불을 켠 순서대로 방의 번호를 공백으로 구분해 출력하세요.',
    samples: [['5 4 1\n1 2\n1 3\n2 4\n3 5', '1 2 3 4 5'], ['2 0 2', '2']],
    hidden: [
      ['뒤에 켠 방의 번호가 더 작은 경우', '5 4 1\n1 2\n1 3\n2 5\n3 4', '1 2 3 5 4'],
      ['길이 큰 번호부터 적힌 경우', '4 3 2\n2 4\n2 3\n2 1', '2 1 3 4'],
      ['두 방에서 함께 닿는 경우', '4 4 4\n4 3\n4 2\n3 1\n2 1', '4 2 3 1'],
      ['닿지 않는 방이 있는 경우', '5 3 3\n1 2\n3 4\n4 5', '3 4 5'],
      ['방이 많은 경우', () => '1000 999 1000\n' + chain(1000), () => repeat(1000, i => 1000 - i)],
    ],
    guide: {
      hints: ['2번과 3번의 불을 켠 다음, 어느 방의 이웃을 먼저 보나요?', '먼저 켠 방의 이웃을 먼저 봅니다. 큐에 넣은 순서가 그대로 답의 순서입니다.', '이웃을 작은 번호부터 정렬해 둡니다. 시작한 방을 큐에 넣고 표시합니다. 앞에서 하나를 꺼내, 표시되지 않은 이웃을 차례로 표시하며 넣습니다. 넣은 순서대로 적습니다.'],
      method: '같은 거리의 방이라도 번호 순서가 아니라, 누구 덕분에 켜졌는지의 순서를 따릅니다. 큐를 쓰면 이 순서가 저절로 지켜집니다.',
      walk: '1번에서 2번과 3번을 켭니다. 2번에서 4번, 3번에서 5번을 켜서 1 2 3 4 5입니다.',
      cost: '방과 길을 한 번씩 보고, 이웃을 정렬하는 시간이 조금 더 듭니다.',
      python: '리스트를 앞에서부터 읽으며 뒤에 덧붙이면 큐이자 답이 됩니다.',
      c: '이어진 방을 표로 두면 번호 순서대로 훑을 수 있습니다.',
      traps: [[[1], '거리가 같은 방을 번호 순서로 다시 정렬하면 안 됩니다.'], [[2], '한 방에서는 번호가 작은 이웃부터 켭니다.'], [[3], '한 방을 두 번 켜지 않도록 큐에 넣을 때 표시하세요.'], [[4], '닿지 않는 방은 답에 없습니다.'], [[5], '시작하는 방이 1번이 아닐 수 있습니다.']],
    },
    python: pyNear + raw`order, seen = [x], {x}
for room in order:  # 읽는 동안 뒤에 덧붙인다
    for other in sorted(near[room]):
        if other not in seen:
            seen.add(other)
            order.append(other)
print(*order)`,
    c: raw`static char near[1001][1001], seen[1001];
int order[1000], count = 0;
for (int i = 0; i < m; i++) {
    near[edges[i][0]][edges[i][1]] = 1;
    near[edges[i][1]][edges[i][0]] = 1;
}
order[count++] = x;
seen[x] = 1;
for (int i = 0; i < count; i++) {
    printf("%s%d", i ? " " : "", order[i]);
    for (int other = 1; other <= n; other++) {
        if (near[order[i]][other] && !seen[other]) {
            seen[other] = 1;
            order[count++] = other;
        }
    }
}
printf("\n");`,
    js: raw`${graph}
const order = [x], seen = new Set([x]);
for (const room of order) { // 읽는 동안 뒤에 덧붙인다
  for (const other of near[room].sort((a, b) => a - b)) {
    if (seen.has(other)) continue;
    seen.add(other);
    order.push(other);
  }
}
console.log(order.join(' '));`,
  },
  {
    id: 'AL-1103', title: '단추 세 개로 숫자 맞추기', level: '입문', tags: ['상태 탐색', '가장 적은 횟수'],
    statement: '화면에 수 A가 있습니다. 단추가 세 개 있어서 누르면 화면의 수가 1 커지거나, 1 작아지거나, 두 배가 됩니다. 화면의 수는 0보다 작아지거나 100,000보다 커질 수 없습니다. 화면의 수를 B로 만들려면 단추를 적어도 몇 번 눌러야 하나요?',
    spec: { head: [{ name: 'a', what: '처음 수', low: 0, high: 100000, small: [0, 12] }, { name: 'b', what: '만들 수', low: 0, high: 100000, small: [0, 40] }] }, shape: 'one', output: '단추를 누르는 가장 적은 횟수를 출력하세요.',
    samples: [['3 14', '3'], ['9 4', '5']],
    hidden: [
      ['넘겼다가 하나 줄이는 것이 나은 경우', '3 11', '3'],
      ['줄인 다음 두 배 하는 것이 나은 경우', '5 8', '2'],
      ['0에서 시작하는 경우', '0 6', '4'],
      ['이미 같은 경우', '7 7', '0'],
      ['화면의 끝까지 가는 경우', '1 100000', '21'],
      ['아주 멀리 줄여야 하는 경우', '100000 0', '100000'],
    ],
    guide: {
      hints: ['3에서 한 번 눌러 만들 수 있는 수는 무엇무엇인가요?', '한 번에 만들 수 있는 수를 모두 적고, 거기서 다시 한 번에 만들 수 있는 새 수를 적어 가면 됩니다. 처음 나온 순간이 가장 적은 횟수입니다.', 'A를 큐에 넣고 횟수를 0으로 적습니다. 꺼낸 수에서 세 단추로 만든 수가 범위 안이고 처음이면 횟수를 하나 늘려 적고 넣습니다. B의 횟수가 답입니다.'],
      method: '그래프가 주어지지 않아도 수 하나하나를 정점으로, 단추를 간선으로 보면 가장 짧은 길을 찾는 문제가 됩니다.',
      walk: '3을 두 배 하면 6, 하나 키우면 7, 다시 두 배 하면 14입니다. 3번이면 됩니다.',
      cost: '수마다 한 번씩만 보므로 많아야 십만 개입니다.',
      python: '횟수를 담은 리스트를 −1로 채워 두면 처음인지 바로 알 수 있습니다.',
      c: '범위를 먼저 확인한 다음 배열을 읽으세요.',
      traps: [[[1, 2], '큰 쪽에서 거꾸로 반으로만 줄이면 더 좋은 방법을 놓칩니다. 모든 수를 차례로 보세요.'], [[3], '0은 두 배 해도 0입니다.'], [[4], '이미 같으면 아무것도 누르지 않아 0번입니다.'], [[5, 6], '100,000을 넘는 수는 만들 수 없고, 줄이는 단추는 하나씩입니다.']],
    },
    python: { top: 'from collections import deque', body: raw`presses = [-1] * 100001
presses[a] = 0
queue = deque([a])
while presses[b] == -1:
    now = queue.popleft()
    for after in (now + 1, now - 1, now * 2):
        if 0 <= after <= 100000 and presses[after] == -1:
            presses[after] = presses[now] + 1
            queue.append(after)
print(presses[b])` },
    c: raw`static int presses[100001], queue[100001];
int front = 0, back = 0;
for (int i = 0; i <= 100000; i++) {
    presses[i] = -1;
}
presses[a] = 0;
queue[back++] = a;
while (presses[b] == -1) {
    int now = queue[front++];
    const int after[3] = {now + 1, now - 1, now * 2};
    for (int i = 0; i < 3; i++) {
        if (after[i] >= 0 && after[i] <= 100000 && presses[after[i]] == -1) {
            presses[after[i]] = presses[now] + 1;
            queue[back++] = after[i];
        }
    }
}
printf("%d\n", presses[b]);`,
    js: raw`const presses = Array(100001).fill(-1);
presses[a] = 0;
const queue = [a];
for (const now of queue) { // 읽는 동안 뒤에 덧붙인다
  if (now === b) break;
  for (const after of [now + 1, now - 1, now * 2]) {
    if (presses[after] !== -1) continue; // 범위 밖이면 undefined라서 함께 걸러진다
    presses[after] = presses[now] + 1;
    queue.push(after);
  }
}
console.log(presses[b]);`,
  },
  {
    id: 'AL-1104', title: '돌담 사이로 가장 빨리', level: '기초', tags: ['격자 최단 거리', '네 방향'],
    statement: '정원을 칸으로 나누어 지나갈 수 있는 칸은 0, 돌담은 1로 적었습니다. 첫 줄 첫 칸에서 떠나 위, 아래, 왼쪽, 오른쪽으로 한 칸씩 움직여 마지막 줄 마지막 칸까지 갑니다. 적어도 몇 번 움직여야 하나요?',
    spec: grid(0, 1, openEnds, isOpen, maze(0.3)), shape: 'one', output: '움직이는 가장 적은 횟수를 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['3 4\n0 0 1 0\n1 0 0 0\n1 1 1 0', '5'], ['2 2\n0 1\n1 0', '-1']],
    hidden: [
      ['왼쪽으로 되돌아가야 하는 경우', '5 3\n0 0 0\n1 1 0\n0 0 0\n0 1 1\n0 0 0', '10'],
      ['위로 올라가야 하는 경우', '3 5\n0 1 0 0 0\n0 1 0 1 0\n0 0 0 1 0', '10'],
      ['한 칸뿐인 경우', '1 1\n0', '0'],
      ['돌담이 없는 경우', '3 3\n0 0 0\n0 0 0\n0 0 0', '4'],
      ['정원이 아주 넓은 경우', () => '99 100\n' + repeat(99, i => repeat(100, j => i % 2 && j !== (i % 4 === 1 ? 99 : 0) ? 1 : 0), '\n'), '4949'],
    ],
    guide: {
      hints: ['첫 칸에서 한 번 움직여 갈 수 있는 칸을 모두 표시해 보세요. 두 번이면 어디까지인가요?', '칸을 정점으로 보면 가장 짧은 길을 찾는 문제입니다. 가까운 칸부터 차례로 퍼지게 하세요.', '칸마다 횟수를 −1로 두고 첫 칸만 0으로 정해 큐에 넣습니다. 꺼낸 칸의 네 방향이 정원 안이고 돌담이 아니고 처음이면, 하나 큰 횟수를 적고 넣습니다.'],
      method: '깊이 들어가는 탐색은 길을 찾아도 가장 짧은지 알 수 없습니다. 큐를 쓰면 처음 닿은 때가 가장 짧은 때입니다.',
      walk: '오른쪽, 아래, 오른쪽, 오른쪽, 아래로 5번 움직입니다.',
      cost: '칸마다 네 방향을 한 번씩 보므로 칸의 수만큼입니다.',
      python: '줄과 칸을 묶어 큐에 넣습니다. 음수 번호는 뒤에서 세는 뜻이 되므로 범위를 꼭 확인하세요.',
      c: '줄과 칸을 수 하나로 합치면 큐를 배열 하나로 만들 수 있습니다.',
      traps: [[[1, 2], '오른쪽과 아래로만 가면 안 됩니다. 되돌아가야 하는 길도 있습니다.'], [[3], '떠나는 칸이 곧 도착하는 칸이면 0번입니다.'], [[4], '칸의 수가 아니라 움직인 횟수를 답하세요.'], [[5], '같은 칸을 여러 번 큐에 넣지 않게 하세요.']],
    },
    python: { top: 'from collections import deque', body: raw`moves = [[-1] * c for _ in range(r)]
moves[0][0] = 0
queue = deque([(0, 0)])
while queue:
    row, col = queue.popleft()
    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
        if 0 <= i < r and 0 <= j < c and land[i][j] == 0 and moves[i][j] == -1:
            moves[i][j] = moves[row][col] + 1
            queue.append((i, j))
print(moves[r - 1][c - 1])` },
    c: raw`static int moves[10000], queue[10000];
const int step[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
int front = 0, back = 0;
for (int i = 0; i < r * c; i++) {
    moves[i] = -1;
}
moves[0] = 0;
queue[back++] = 0;
while (front < back) {
    int at = queue[front++];
    for (int d = 0; d < 4; d++) {
        int i = at / c + step[d][0], j = at % c + step[d][1];
        if (i >= 0 && i < r && j >= 0 && j < c && land[i][j] == 0 && moves[i * c + j] == -1) {
            moves[i * c + j] = moves[at] + 1;
            queue[back++] = i * c + j;
        }
    }
}
printf("%d\n", moves[r * c - 1]);`,
    js: raw`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const moves = land.map(row => row.map(() => -1));
moves[0][0] = 0;
const queue = [[0, 0]];
for (const [row, col] of queue) { // 읽는 동안 뒤에 덧붙인다
  for (const [down, right] of around) {
    const i = row + down, j = col + right;
    if (land[i]?.[j] !== 0 || moves[i][j] !== -1) continue; // 판 밖이면 undefined다
    moves[i][j] = moves[row][col] + 1;
    queue.push([i, j]);
  }
}
console.log(moves[r - 1][c - 1]);`,
  },
  {
    id: 'AL-1105', title: '여러 곳에서 번지는 이끼', level: '기초', tags: ['여러 시작점', '모두 덮는 때'],
    statement: '담벼락을 칸으로 나누어 빈칸은 0, 이끼가 난 칸은 1, 이끼가 자랄 수 없는 쇠판은 −1로 적었습니다. 하루가 지날 때마다 이끼는 위, 아래, 왼쪽, 오른쪽의 빈칸으로 번집니다. 모든 빈칸에 이끼가 나려면 며칠이 걸리나요?',
    spec: grid(-1, 1, '이끼가 난 칸은 적어도 하나 있습니다.', ({ lists }) => lists.land.flat().includes(1), ({ head, lists }, { int, chance }) => { lists.land = lists.land.map(row => row.map(() => chance(0.12) ? 1 : chance(0.12) ? -1 : 0)); lists.land[int(0, head.r - 1)][int(0, head.c - 1)] = 1; }), shape: 'one', output: '걸리는 날의 수를 출력하세요. 처음부터 빈칸이 없으면 0, 끝내 이끼가 나지 않는 빈칸이 있으면 -1입니다.',
    samples: [['2 3\n1 0 0\n0 -1 0', '3'], ['1 3\n1 -1 0', '-1']],
    hidden: [
      ['이끼가 두 곳에 있는 경우', '1 7\n1 0 0 0 0 0 1', '3'],
      ['처음부터 빈칸이 없는 경우', '2 2\n1 -1\n-1 1', '0'],
      ['첫 이끼에서는 닿지 않는 곳이 있는 경우', '3 3\n1 -1 0\n-1 -1 0\n0 1 0', '3'],
      ['돌아서 번지는 경우', '3 3\n1 -1 0\n0 -1 0\n0 0 0', '6'],
      ['담벼락이 아주 넓은 경우', () => '100 100\n' + repeat(100, i => repeat(100, j => i + j === 0 || i + j === 198 ? 1 : 0), '\n'), '99'],
    ],
    guide: {
      hints: ['이끼가 두 곳에 있으면 첫날에는 어느 칸들에 번지나요?', '처음부터 이끼가 난 칸을 모두 0일로 정해 큐에 함께 넣고 시작하면 됩니다.', '이끼가 난 칸을 모두 큐에 넣습니다. 꺼낸 칸의 이웃이 빈칸이면 하루 뒤로 적고 넣습니다. 끝난 뒤 빈칸이 남았는지 보고, 없으면 마지막에 적은 날이 답입니다.'],
      method: '시작점이 여럿이어도 한 번의 탐색으로 끝납니다. 모든 시작점이 같은 거리에 있는 가상의 한 점에서 떠난다고 생각하면 됩니다.',
      walk: '첫날에 두 칸, 둘째 날에 한 칸, 셋째 날에 마지막 칸까지 번져 3일입니다.',
      cost: '칸마다 한 번씩만 큐에 들어가므로 칸의 수만큼입니다.',
      python: '큐에 넣을 때 번진 날을 함께 묶으면 마지막에 꺼낸 날이 답이 됩니다.',
      c: '번진 날을 칸에 바로 적으면 빈칸인지와 며칠인지를 함께 알 수 있습니다.',
      traps: [[[1, 5], '한 곳씩 따로 번지게 하지 말고 모두 함께 시작하세요.'], [[2], '빈칸이 없으면 하루도 걸리지 않습니다.'], [[3], '어느 이끼에서든 닿기만 하면 됩니다.'], [[4], '쇠판을 돌아가야 하는 칸이 가장 늦습니다.']],
    },
    python: { top: 'from collections import deque', body: raw`queue = deque((i, j, 0) for i in range(r) for j in range(c) if land[i][j] == 1)
day = 0
while queue:
    row, col, day = queue.popleft()
    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
        if 0 <= i < r and 0 <= j < c and land[i][j] == 0:
            land[i][j] = 1
            queue.append((i, j, day + 1))
print(-1 if any(0 in row for row in land) else day)` },
    c: raw`static int queue[10000];
const int step[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
int front = 0, back = 0, empty = 0, last = 1;
for (int i = 0; i < r * c; i++) {
    if (land[i / c][i % c] == 1) {
        queue[back++] = i;
    }
    empty += land[i / c][i % c] == 0;
}
while (front < back) {
    int at = queue[front++];
    last = land[at / c][at % c];  // 칸에는 번진 날보다 하나 큰 수를 적는다
    for (int d = 0; d < 4; d++) {
        int i = at / c + step[d][0], j = at % c + step[d][1];
        if (i >= 0 && i < r && j >= 0 && j < c && land[i][j] == 0) {
            land[i][j] = last + 1;
            empty--;
            queue[back++] = i * c + j;
        }
    }
}
printf("%d\n", empty ? -1 : last - 1);`,
    js: raw`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const queue = []; // 줄, 칸, 이끼가 닿은 날
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) {
    if (land[i][j] === 1) queue.push([i, j, 0]);
  }
}
let last = 0;
for (const [row, col, day] of queue) { // 읽는 동안 뒤에 덧붙인다
  last = day;
  for (const [down, right] of around) {
    const i = row + down, j = col + right;
    if (land[i]?.[j] !== 0) continue; // 판 밖이면 undefined다
    land[i][j] = 1;
    queue.push([i, j, day + 1]);
  }
}
console.log(land.some(row => row.includes(0)) ? -1 : last);`,
  },
  {
    id: 'AL-1106', title: '체스 말의 가장 빠른 길', level: '기초', tags: ['여덟 방향', '상태 탐색'],
    statement: '가로세로 N칸인 판의 X줄 Y칸에 말이 있습니다. 말은 한 번에 한 방향으로 두 칸, 그 옆 방향으로 한 칸을 뜁니다. 갈 수 있는 곳은 많아야 여덟 곳이고, 판 밖으로는 나갈 수 없습니다. U줄 V칸까지 적어도 몇 번 뛰어야 하나요?',
    spec: { head: [{ name: 'n', what: '판의 크기', low: 1, high: 200, small: [3, 7] }, { name: 'x', what: '떠나는 줄', low: 1, high: 'n', small: [1, 7] }, { name: 'y', what: '떠나는 칸', low: 1, high: 'n', small: [1, 7] }, { name: 'u', what: '도착하는 줄', low: 1, high: 'n', small: [1, 7] }, { name: 'v', what: '도착하는 칸', low: 1, high: 'n', small: [1, 7] }] }, shape: 'one', output: '뛰는 가장 적은 횟수를 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['5 1 1 5 5', '4'], ['3 2 2 1 1', '-1']],
    hidden: [
      ['위로 뛰어야 하는 경우', '8 8 8 6 7', '1'],
      ['바로 옆 칸으로 가는 경우', '8 4 4 4 5', '3'],
      ['구석의 비스듬한 옆 칸으로 가는 경우', '8 1 1 2 2', '4'],
      ['제자리인 경우', '4 3 2 3 2', '0'],
      ['판이 너무 작은 경우', '2 1 1 2 2', '-1'],
      ['판이 아주 큰 경우', '200 1 1 200 200', '134'],
    ],
    guide: {
      hints: ['(1, 1)에서 한 번에 갈 수 있는 곳은 어디인가요? 판 밖을 빼면 몇 곳 남나요?', '칸마다 여덟 곳으로 이어진 그래프로 보고, 가까운 칸부터 차례로 퍼지게 하세요.', '두 칸과 한 칸을 짝지은 여덟 가지 움직임을 표로 적습니다. 떠나는 칸을 큐에 넣고, 꺼낸 칸에서 여덟 곳을 확인해 처음인 곳에 횟수를 적습니다.'],
      method: '움직임이 특이해도 방법은 같습니다. 이웃을 구하는 표만 바꾸면 어떤 말의 문제든 풀 수 있습니다.',
      walk: '(1, 1)에서 4번 만에 (5, 5)에 닿습니다. 3번까지로는 닿을 수 없습니다.',
      cost: '칸마다 여덟 곳을 보므로 칸의 수의 여덟 배입니다.',
      python: '움직임을 여덟 개의 묶음으로 적어 두고 반복하세요.',
      c: '부호와 크기를 직접 적은 8줄짜리 표가 가장 실수가 적습니다.',
      traps: [[[1, 2, 3], '아래쪽으로만 뛰지 말고 여덟 방향을 모두 보세요. 가까운 칸이 오히려 오래 걸립니다.'], [[4], '떠나는 곳이 도착하는 곳이면 0입니다.'], [[5], '판이 작으면 갈 수 없는 칸이 있습니다.'], [[6], '칸을 두 번 넣으면 큰 판에서 느립니다.']],
    },
    python: { top: 'from collections import deque', body: raw`jumps = [[-1] * (n + 1) for _ in range(n + 1)]
jumps[x][y] = 0
queue = deque([(x, y)])
while queue:
    row, col = queue.popleft()
    for i, j in ((1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1)):
        i, j = row + i, col + j
        if 1 <= i <= n and 1 <= j <= n and jumps[i][j] == -1:
            jumps[i][j] = jumps[row][col] + 1
            queue.append((i, j))
print(jumps[u][v])` },
    c: raw`static int jumps[201][201], queue[40000][2];
const int step[8][2] = {{1, 2}, {2, 1}, {-1, 2}, {-2, 1}, {1, -2}, {2, -1}, {-1, -2}, {-2, -1}};
int front = 0, back = 1;
queue[0][0] = x;
queue[0][1] = y;
jumps[x][y] = 1;  // 뛴 횟수보다 하나 큰 수를 적는다. 0이면 아직 모른다
while (front < back) {
    int row = queue[front][0], col = queue[front][1];
    front++;
    for (int d = 0; d < 8; d++) {
        int i = row + step[d][0], j = col + step[d][1];
        if (i >= 1 && i <= n && j >= 1 && j <= n && jumps[i][j] == 0) {
            jumps[i][j] = jumps[row][col] + 1;
            queue[back][0] = i;
            queue[back][1] = j;
            back++;
        }
    }
}
printf("%d\n", jumps[u][v] - 1);`,
    js: raw`const leaps = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const jumps = Array.from({ length: n + 1 }, () => Array(n + 1).fill(-1));
jumps[x][y] = 0;
const queue = [[x, y]];
for (const [row, col] of queue) { // 읽는 동안 뒤에 덧붙인다
  for (const [down, right] of leaps) {
    const i = row + down, j = col + right;
    if (i < 1 || i > n || j < 1 || j > n || jumps[i][j] !== -1) continue;
    jumps[i][j] = jumps[row][col] + 1;
    queue.push([i, j]);
  }
}
console.log(jumps[u][v]);`,
  },
  {
    id: 'AL-1107', title: '벽 하나는 뚫을 수 있다', level: '중급', tags: ['상태 늘리기', '격자 최단 거리'],
    statement: '지하실을 칸으로 나누어 지나갈 수 있는 칸은 0, 벽은 1로 적었습니다. 첫 줄 첫 칸에서 떠나 위, 아래, 왼쪽, 오른쪽으로 한 칸씩 움직여 마지막 줄 마지막 칸까지 갑니다. 가는 동안 벽을 많아야 한 칸 뚫고 지나갈 수 있습니다. 적어도 몇 번 움직여야 하나요?',
    spec: grid(0, 1, openEnds, isOpen, (values, random) => {
      if (random.chance(0.35)) { const { head, lists } = values, tail = random.int(4, 6); head.r = 2; head.c = tail; lists.land = [[0, 0, 1, 1, ...Array<number>(tail - 4).fill(0)], [1, 0, 1, 0, ...Array<number>(tail - 4).fill(0)]].map((row, i) => row.map((v, j) => j > 3 && i === 0 ? random.int(0, 1) : v)); return; }
      maze(0.5)(values, random);
    }), shape: 'one', output: '움직이는 가장 적은 횟수를 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['3 3\n0 1 0\n0 1 0\n0 1 0', '4'], ['2 3\n0 1 1\n1 1 0', '-1']],
    hidden: [
      ['먼저 닿은 쪽이 이미 벽을 뚫은 경우', '2 4\n0 0 1 1\n1 0 1 0', '4'],
      ['뚫지 않고 돌아가는 길밖에 없는 경우', '3 3\n0 0 0\n1 1 0\n1 1 0', '4'],
      ['뚫으면 훨씬 빨라지는 경우', '3 5\n0 1 0 0 0\n0 1 0 1 0\n0 0 0 1 0', '6'],
      ['한 칸뿐인 경우', '1 1\n0', '0'],
      ['두꺼운 벽에 막힌 경우', '1 5\n0 0 1 1 0', '-1'],
      ['지하실이 아주 넓은 경우', () => '100 100\n' + repeat(100, i => repeat(100, () => i === 50 ? 1 : 0), '\n'), '198'],
    ],
    guide: {
      hints: ['같은 칸에 닿았더라도 벽을 이미 뚫은 때와 아직 뚫지 않은 때는 무엇이 다른가요?', '칸과 함께 벽을 뚫었는지도 기억해야 합니다. 칸마다 두 가지 상태가 있는 셈입니다.', '줄, 칸, 뚫은 수를 묶어 하나의 상태로 봅니다. 이웃이 벽이면 뚫은 수를 하나 늘린 상태로, 아니면 그대로인 상태로 갑니다. 뚫은 수가 1을 넘거나 이미 본 상태면 가지 않습니다.'],
      method: '늦게 왔어도 벽을 아직 뚫지 않았다면 앞으로 더 좋은 길이 있을 수 있습니다. 앞날에 영향을 주는 것은 모두 상태에 넣어야 합니다.',
      walk: '가운데 벽을 한 칸 뚫고 오른쪽으로 두 번, 아래로 두 번 움직여 4번입니다.',
      cost: '상태가 칸의 수의 두 배이므로 칸의 수에 비례합니다.',
      python: '방문 표시를 세 겹의 리스트나 묶음을 담은 집합으로 만드세요.',
      c: '거리 배열의 마지막 차원을 2로 두면 됩니다.',
      traps: [[[1], '칸만 보고 방문했다고 하면 벽을 아끼고 온 길이 막힙니다.'], [[2, 3], '벽을 뚫는 길과 돌아가는 길을 모두 견주세요.'], [[4], '떠나는 칸이 도착하는 칸이면 0입니다.'], [[5], '두 칸을 이어서 뚫을 수는 없습니다.'], [[6], '벽마다 하나씩 없애며 다시 탐색하면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`queue = deque([(0, 0, 0, 0)])  # 줄, 칸, 뚫은 수, 움직인 횟수
seen = {(0, 0, 0)}
answer = -1
while queue:
    row, col, broken, moves = queue.popleft()
    if row == r - 1 and col == c - 1:
        answer = moves
        break
    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
        if not (0 <= i < r and 0 <= j < c):
            continue
        after = broken + land[i][j]
        if after <= 1 and (i, j, after) not in seen:
            seen.add((i, j, after))
            queue.append((i, j, after, moves + 1))
print(answer)` },
    c: raw`static int moves[100][100][2], queue[20000][3];
const int step[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
int front = 0, back = 1;  // 첫 상태는 모두 0이다
moves[0][0][0] = 1;  // 움직인 횟수보다 하나 큰 수를 적는다
while (front < back) {
    int row = queue[front][0], col = queue[front][1], broken = queue[front][2];
    front++;
    for (int d = 0; d < 4; d++) {
        int i = row + step[d][0], j = col + step[d][1];
        if (i < 0 || i >= r || j < 0 || j >= c) {
            continue;
        }
        int after = broken + land[i][j];
        if (after <= 1 && moves[i][j][after] == 0) {
            moves[i][j][after] = moves[row][col][broken] + 1;
            queue[back][0] = i;
            queue[back][1] = j;
            queue[back][2] = after;
            back++;
        }
    }
}
int kept = moves[r - 1][c - 1][0], used = moves[r - 1][c - 1][1];
if (kept == 0 || (used > 0 && used < kept)) {
    kept = used;
}
printf("%d\n", kept - 1);`,
    js: raw`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];
// moves[뚫은 수][줄][칸]은 움직인 횟수
const moves = [0, 1].map(() => land.map(row => row.map(() => -1)));
moves[0][0][0] = 0;
const queue = [[0, 0, 0]]; // 줄, 칸, 뚫은 수
let answer = -1;
for (const [row, col, broken] of queue) { // 읽는 동안 뒤에 덧붙인다
  if (row === r - 1 && col === c - 1) {
    answer = moves[broken][row][col];
    break;
  }
  for (const [down, right] of around) {
    const i = row + down, j = col + right;
    if (i < 0 || i >= r || j < 0 || j >= c) continue;
    const after = broken + land[i][j];
    if (after > 1 || moves[after][i][j] !== -1) continue;
    moves[after][i][j] = moves[broken][row][col] + 1;
    queue.push([i, j, after]);
  }
}
console.log(answer);`,
  },
  {
    id: 'AL-1108', title: '가장 빠른 길은 몇 가지', level: '중급', tags: ['경로의 수', '거리와 함께 세기'],
    statement: '1번 역에서 N번 역까지 길의 수가 가장 적은 방법으로 가려고 합니다. 지나는 길의 수와, 그렇게 가는 서로 다른 방법의 수를 구하세요. 방법의 수는 아주 클 수 있으므로 1,000,007로 나눈 나머지를 구하세요.',
    spec: graphSpec({ node: '역의', edge: '길', n: 10000, m: 50000, ends }), shape: 'line', output: '지나는 길의 수와 방법의 수를 공백으로 구분해 출력하세요. 갈 수 없으면 -1 0을 출력하세요.',
    samples: [['4 4\n1 2\n2 4\n1 3\n2 3', '2 1'], ['2 0', '-1 0']],
    hidden: [
      ['가장 빠른 방법이 둘인 경우', '4 4\n1 2\n1 3\n2 4\n3 4', '2 2'],
      ['더 긴 길이 섞인 경우', '5 6\n1 2\n1 3\n2 5\n3 5\n3 4\n4 5', '2 2'],
      ['길이 갈라졌다가 여러 번 만나는 경우', '7 8\n1 2\n1 3\n2 4\n3 4\n4 5\n4 6\n5 7\n6 7', '4 4'],
      ['역이 하나인 경우', '1 0', '0 1'],
      ['바로 이어진 경우', '3 3\n1 3\n1 2\n2 3', '1 1'],
      ['역이 아주 많은 경우', () => '202 1920\n' + repeat(10, i => `1 ${i + 2}`, '\n') + '\n' + repeat(1900, i => `${Math.floor(i / 100) * 10 + 2 + Math.floor(i % 100 / 10)} ${Math.floor(i / 100) * 10 + 12 + i % 10}`, '\n') + '\n' + repeat(10, i => `${192 + i} 202`, '\n'), `21 ${String(10n ** 20n % 1000007n)}`],
    ],
    guide: {
      hints: ['4번 역에 가장 빨리 닿는 방법은 바로 앞의 역마다 몇 가지씩 있나요?', '어떤 역까지의 방법의 수는, 바로 앞 역 가운데 한 걸음 가까운 역들의 방법의 수를 모두 더한 것입니다.', '거리와 방법의 수를 함께 둡니다. 꺼낸 역의 이웃이 처음이면 거리를 적고 큐에 넣습니다. 이웃의 거리가 자기보다 꼭 하나 크면, 처음이든 아니든 자기 방법의 수를 더합니다.'],
      method: '큐에서 꺼낼 때는 그 역의 방법의 수가 이미 다 더해져 있습니다. 더 가까운 역이 모두 먼저 나왔기 때문입니다.',
      walk: '1번에서 2번을 지나 4번으로 가면 길이 2개입니다. 3번을 지나면 더 멀어지므로 방법은 1가지입니다.',
      cost: '역과 길을 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: '더할 때마다 나머지를 구하면 수가 커지지 않습니다.',
      c: '나머지끼리의 합은 int에 들어갑니다. 더할 때마다 나머지를 구하세요.',
      traps: [[[1, 3], '이미 거리가 적힌 역도 방법의 수는 더해야 합니다.'], [[2], '더 늦게 닿는 길은 더하면 안 됩니다.'], [[4], '떠나는 역이 도착하는 역이면 가만히 있는 1가지입니다.'], [[5], '바로 가는 길이 있으면 돌아가는 길은 세지 않습니다.'], [[6], '방법을 하나씩 따라가면 시간이 모자랍니다. 나머지도 잊지 마세요.']],
    },
    python: { top: 'from collections import deque', body: pyNear + raw`far = [-1] * (n + 1)
ways = [0] * (n + 1)
far[1], ways[1] = 0, 1
queue = deque([1])
while queue:
    station = queue.popleft()
    for other in near[station]:
        if far[other] == -1:
            far[other] = far[station] + 1
            queue.append(other)
        if far[other] == far[station] + 1:
            ways[other] = (ways[other] + ways[station]) % 1000007
print(far[n], ways[n])` },
    c: cNear(10000, 50000) + raw`static int ways[10001];
int front = 0, back = 0;
queue[back++] = 1;
day[1] = 0;  // 1번에서의 거리
ways[1] = 1;
while (front < back) {
    int station = queue[front++];
    for (int i = first[station]; i >= 0; i = next[i]) {
        int other = edges[i / 2][1 - i % 2];
        if (day[other] == -1) {
            day[other] = day[station] + 1;
            queue[back++] = other;
        }
        if (day[other] == day[station] + 1) {
            ways[other] = (ways[other] + ways[station]) % 1000007;
        }
    }
}
printf("%d %d\n", day[n], ways[n]);`,
    js: raw`${graph}
const far = Array(n + 1).fill(-1), ways = Array(n + 1).fill(0);
far[1] = 0;
ways[1] = 1;
const queue = [1];
for (const station of queue) { // 읽는 동안 뒤에 덧붙인다
  for (const other of near[station]) {
    if (far[other] === -1) {
      far[other] = far[station] + 1;
      queue.push(other);
    }
    if (far[other] === far[station] + 1) ways[other] = (ways[other] + ways[station]) % 1000007;
  }
}
console.log(far[n], ways[n]);`,
  },
  {
    id: 'AL-1109', title: '두 물통으로 물 재기', level: '중급', tags: ['상태 공간', '여섯 가지 움직임'],
    statement: '물이 A만큼, B만큼 들어가는 빈 물통이 하나씩 있습니다. 한 번에 할 수 있는 일은 한 물통을 가득 채우기, 한 물통을 비우기, 한 물통의 물을 다른 물통에 붓기입니다. 부을 때는 받는 물통이 가득 차거나 붓는 물통이 빌 때까지 붓습니다. 어느 한 물통에 물이 정확히 K만큼 있게 하려면 적어도 몇 번 해야 하나요?',
    spec: { head: [{ name: 'a', what: '첫째 물통', low: 1, high: 200, small: [1, 9] }, { name: 'b', what: '둘째 물통', low: 1, high: 200, small: [1, 9] }, { name: 'k', what: '재려는 양', low: 0, high: 200, small: [0, 8] }] }, shape: 'one', output: '가장 적은 횟수를 출력하세요. 만들 수 없으면 -1을 출력하세요.',
    samples: [['5 3 4', '6'], ['2 4 3', '-1']],
    hidden: [
      ['둘째 물통에서 부어야 하는 경우', '3 5 4', '6'],
      ['한 물통의 크기와 같은 경우', '3 8 8', '1'],
      ['아무것도 하지 않아도 되는 경우', '6 9 0', '0'],
      ['한 번만 붓는 경우', '3 7 4', '2'],
      ['두 물통보다 큰 양인 경우', '4 5 9', '-1'],
      ['물통이 아주 큰 경우', '199 200 100', '396'],
    ],
    guide: {
      hints: ['5짜리를 채워 3짜리에 부으면 두 물통에는 얼마가 남나요?', '두 물통에 든 물의 양을 하나의 상태로 보세요. 한 상태에서 갈 수 있는 상태는 많아야 여섯 가지입니다.', '(0, 0)을 큐에 넣고 시작합니다. 꺼낸 상태에서 어느 한쪽이 K면 끝입니다. 채우기 둘, 비우기 둘, 붓기 둘을 해 본 상태가 처음이면 횟수를 늘려 넣습니다.'],
      method: '무엇을 먼저 해야 할지 몰라도 됩니다. 할 수 있는 일을 모두 해 보되, 이미 본 상태로는 돌아가지 않으면 반드시 끝납니다.',
      walk: '5를 채워 붓고, 3을 비우고, 남은 2를 옮깁니다. 다시 5를 채워 1만 부으면 4가 남습니다. 모두 6번입니다.',
      cost: '상태의 수는 많아야 두 크기에 1씩 더해 곱한 만큼입니다. 실제로는 한쪽이 비거나 가득 찬 상태만 나와 훨씬 적습니다.',
      python: 'min으로 부을 양을 먼저 구하면 두 경우를 나누지 않아도 됩니다.',
      c: '여섯 가지 다음 상태를 배열에 적고 한 번에 확인하면 코드가 짧아집니다.',
      traps: [[[1], '한 방향으로만 부으면 더 많이 걸리거나 못 만드는 양이 있습니다.'], [[2, 4], '어느 물통이든 정확히 K면 바로 끝납니다.'], [[3], '빈 물통에는 이미 0이 있습니다.'], [[5], '두 물통의 물을 더한 양은 인정하지 않습니다.'], [[6], '이미 본 상태를 다시 넣으면 끝나지 않습니다.']],
    },
    python: { top: 'from collections import deque', body: raw`queue = deque([(0, 0, 0)])  # 첫째 물, 둘째 물, 횟수
seen = {(0, 0)}
answer = -1
while queue:
    p, q, steps = queue.popleft()
    if k in (p, q):
        answer = steps
        break
    over, back = min(p, b - q), min(q, a - p)  # 서로 부을 양
    for after in ((a, q), (p, b), (0, q), (p, 0), (p - over, q + over), (p + back, q - back)):
        if after not in seen:
            seen.add(after)
            queue.append((*after, steps + 1))
print(answer)` },
    c: raw`static int steps[201][201], queue[40401][2];
int front = 0, back = 1, answer = -1;  // 첫 상태는 두 물통이 모두 빈 것이다
steps[0][0] = 1;  // 횟수보다 하나 큰 수를 적는다
while (front < back && answer < 0) {
    int p = queue[front][0], q = queue[front][1];
    front++;
    if (p == k || q == k) {
        answer = steps[p][q] - 1;
    }
    int over = p < b - q ? p : b - q, under = q < a - p ? q : a - p;  // 서로 부을 양
    const int after[6][2] = {{a, q}, {p, b}, {0, q}, {p, 0}, {p - over, q + over}, {p + under, q - under}};
    for (int i = 0; i < 6; i++) {
        if (steps[after[i][0]][after[i][1]] == 0) {
            steps[after[i][0]][after[i][1]] = steps[p][q] + 1;
            queue[back][0] = after[i][0];
            queue[back][1] = after[i][1];
            back++;
        }
    }
}
printf("%d\n", answer);`,
    js: raw`const queue = [[0, 0, 0]]; // 첫째 물, 둘째 물, 횟수
const seen = new Set(['0 0']); // 배열은 같은 내용이어도 다른 값이라 글자로 바꾸어 담는다
let answer = -1;
for (const [p, q, steps] of queue) { // 읽는 동안 뒤에 덧붙인다
  if (p === k || q === k) {
    answer = steps;
    break;
  }
  const over = Math.min(p, b - q), back = Math.min(q, a - p); // 서로 부을 양
  for (const after of [[a, q], [p, b], [0, q], [p, 0], [p - over, q + over], [p + back, q - back]]) {
    const key = after.join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push([...after, steps + 1]);
  }
}
console.log(answer);`,
  },
]);
