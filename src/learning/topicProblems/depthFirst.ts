import { graph } from '../jsParts';
import { raw, repeat, topicSet, type InputSpec, type Random, type Values } from './spec';
import { chain, graphSpec, reached } from './graphInput';

const ends = ['한쪽', '다른 쪽'] as const;
const grid = (what: string, high: number, head: InputSpec['head'] = [], fix?: (values: Values, random: Random) => void): InputSpec =>
  ({ head: [{ name: 'r', what: '줄 수', low: 1, high: 50, small: [1, 7] }, { name: 'c', what: '칸 수', low: 1, high: 50, small: [1, 7] }, ...head], lists: [{ name: 'land', count: 'r', width: 'c', what, low: high === 9 ? 1 : 0, high, small: [high === 9 ? 1 : 0, high === 9 ? 2 : high] }], extra: fix && { fix } });
const tree = (): InputSpec => {
  const spec = graphSpec({ node: '방의', edge: '길', n: 300, m: 299, ends, joined: true, head: [{ name: 'x', what: '떠나는 방', low: 1, high: 'n' }, { name: 'y', what: '도착하는 방', low: 1, high: 'n' }],
    fix: ({ head, lists }) => { const kept: number[][] = []; for (const pair of lists.edges) if (!reached(head.n, kept, pair[0]).has(pair[1])) kept.push(pair); lists.edges = kept; head.m = kept.length; } });
  return { ...spec, extra: { note: spec.extra!.note + ' M은 N보다 하나 작습니다.', check: values => values.head.m === values.head.n - 1 && spec.extra!.check!(values), fix: spec.extra!.fix } };
};
const pyNear = raw`near = [[] for _ in range(n + 1)]
for u, v in edges:
    near[u].append(v)
    near[v].append(u)
`;
const cNear = raw`for (int i = 0; i < m; i++) {
    near[edges[i][0]][edges[i][1]] = 1;
    near[edges[i][1]][edges[i][0]] = 1;
}
`;

export default topicSet('algo-dfs', 'DFS (깊이 우선 탐색)', [
  {
    id: 'AL-1001', title: '동굴을 끝까지 들어가 보기', level: '입문', tags: ['방문 순서', '재귀'],
    statement: '1번 방에서 동굴 탐험을 시작합니다. 방에 들어가면 번호를 적고, 이어진 방 가운데 아직 적지 않은 번호가 가장 작은 방으로 갑니다. 갈 곳이 없으면 왔던 방으로 돌아가 다시 찾습니다. 1번 방으로 돌아와 더 갈 곳이 없으면 끝납니다. 적은 번호를 순서대로 구하세요.',
    spec: graphSpec({ node: '방의', edge: '길', n: 300, m: 2000, ends }), shape: 'line', output: '방의 번호를 적은 순서대로 공백으로 구분해 출력하세요.',
    samples: [['5 4\n1 2\n1 3\n2 4\n3 5', '1 2 4 3 5'], ['1 0', '1']],
    hidden: [
      ['다른 길로 먼저 닿는 방이 있는 경우', '4 4\n1 2\n1 3\n2 3\n2 4', '1 2 3 4'],
      ['갈 수 없는 방이 있는 경우', '5 3\n1 4\n4 2\n3 5', '1 4 2'],
      ['길이 큰 번호부터 적힌 경우', '4 3\n1 4\n1 3\n1 2', '1 2 3 4'],
      ['둥글게 이어진 경우', '5 5\n1 5\n5 4\n4 3\n3 2\n2 1', '1 2 3 4 5'],
      ['한 줄로 깊이 들어가는 경우', () => '300 299\n' + chain(300), () => repeat(300, i => i + 1)],
    ],
    guide: {
      hints: ['2번 방에서 4번 방까지 간 다음에는 어디로 돌아가야 하나요?', '방 하나에서 하는 일은 어느 방에서나 똑같습니다. 번호를 적고 이어진 방을 차례로 들르는 함수를 만드세요.', '이웃을 작은 번호부터 정렬해 둡니다. 함수에서 방을 표시하고 적은 다음, 이웃을 차례로 보며 표시되지 않은 방이면 자기 자신을 부릅니다.'],
      method: '함수가 끝나면 부른 곳으로 저절로 돌아갑니다. 그래서 왔던 길을 따로 적지 않아도 됩니다. 이웃을 다 보기 전에 다른 길로 먼저 적힌 방이 생길 수 있으므로, 들어가기 바로 앞에서 확인해야 합니다.',
      walk: '1에서 2로, 다시 4로 들어갑니다. 4에서 막혀 1까지 돌아온 뒤 3과 5로 가서 1 2 4 3 5입니다.',
      cost: '방과 길을 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: '함수 밖의 리스트에 append로 적으면 함수가 끝나도 남아 있습니다.',
      c: '이어진 방을 표로 두면 번호 순서대로 훑는 것이 곧 작은 번호부터입니다.',
      traps: [[[1], '스택에 넣을 때 미리 표시하면 더 깊은 길로 닿아야 할 방의 순서가 달라집니다.'], [[2], '1번에서 갈 수 없는 방은 적지 않습니다.'], [[3], '길이 적힌 순서가 아니라 번호가 작은 방부터입니다.'], [[4, 5], '한 방향으로 깊이 들어가도 멈추지 않는지 보세요.']],
    },
    python: pyNear + raw`seen = [False] * (n + 1)
order = []


def visit(room):
    seen[room] = True
    order.append(room)
    for other in sorted(near[room]):
        if not seen[other]:
            visit(other)


visit(1)
print(*order)`,
    c: { top: raw`char near[301][301], seen[301];
int rooms;

void visit(int room) {
    seen[room] = 1;
    printf("%s%d", room == 1 ? "" : " ", room);
    for (int other = 1; other <= rooms; other++) {
        if (near[room][other] && !seen[other]) {
            visit(other);
        }
    }
}`, body: cNear + raw`rooms = n;
visit(1);
printf("\n");` },
    js: raw`${graph}
const seen = Array(n + 1).fill(false);
const order = [];

function visit(room) {
  seen[room] = true;
  order.push(room);
  for (const other of near[room].sort((a, b) => a - b)) {
    if (!seen[other]) visit(other);
  }
}

visit(1);
console.log(order.join(' '));`,
  },
  {
    id: 'AL-1002', title: '서로 오가는 마을 무리', level: '입문', tags: ['연결 요소', '무리의 크기'],
    statement: '마을과 마을을 잇는 길이 있습니다. 길을 따라 오갈 수 있는 마을끼리 한 무리입니다. 길이 하나도 없는 마을은 혼자서 한 무리입니다. 무리의 수와 가장 큰 무리에 있는 마을의 수를 구하세요.',
    spec: graphSpec({ node: '마을의', edge: '길', n: 300, m: 2000, ends }), shape: 'line', output: '무리의 수와 가장 큰 무리의 마을 수를 공백으로 구분해 출력하세요.',
    samples: [['5 3\n1 2\n3 4\n4 5', '2 3'], ['2 1\n1 2', '1 2']],
    hidden: [
      ['길이 없는 마을이 있는 경우', '4 1\n2 3', '3 2'],
      ['길이 하나도 없는 경우', '3 0', '3 1'],
      ['1번이 작은 무리에 있는 경우', '6 4\n1 2\n6 5\n5 4\n4 3', '2 4'],
      ['둥근 길이 있는 경우', '5 5\n1 2\n2 3\n3 1\n4 5\n1 4', '1 5'],
      ['마을이 많은 경우', () => '300 298\n' + repeat(298, i => `${i + 1} ${i + 3}`, '\n'), '2 150'],
    ],
    guide: {
      hints: ['1번에서 갈 수 있는 곳을 모두 표시한 뒤, 표시되지 않은 마을이 있다면 무엇을 뜻하나요?', '표시되지 않은 마을에서 탐색을 새로 시작할 때마다 새 무리를 하나 찾은 것입니다.', '1번부터 차례로 봅니다. 표시되지 않았으면 무리의 수를 늘리고, 거기서 갈 수 있는 마을을 모두 표시하며 셉니다. 센 수가 가장 큰지 견줍니다.'],
      method: '한 번 시작한 탐색은 자기 무리를 모두 표시하고 끝납니다. 그래서 같은 무리에서 두 번 시작하지 않습니다.',
      walk: '1, 2번이 한 무리, 3, 4, 5번이 한 무리입니다. 무리는 2개이고 큰 쪽은 3곳입니다.',
      cost: '마을과 길을 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: '함수가 센 마을의 수를 돌려주게 하면 더하기만으로 크기가 나옵니다.',
      c: '함수의 돌려주는 값을 자기 하나에 이웃들의 값을 더한 것으로 하세요.',
      traps: [[[1, 2], '길 목록에 나오지 않는 마을도 한 무리로 셉니다.'], [[3], '1번의 무리만 보고 답하지 마세요.'], [[4], '둥근 길에서 같은 마을을 두 번 세지 않았는지 보세요.'], [[5], '번호가 이어져 있다고 한 무리는 아닙니다.']],
    },
    python: pyNear + raw`seen = [False] * (n + 1)


def visit(town):  # 새로 표시한 마을의 수
    seen[town] = True
    return 1 + sum(visit(other) for other in near[town] if not seen[other])


sizes = [visit(town) for town in range(1, n + 1) if not seen[town]]
print(len(sizes), max(sizes))`,
    c: { top: raw`char near[301][301], seen[301];
int towns;

int visit(int town) {  // 새로 표시한 마을의 수
    int count = 1;
    seen[town] = 1;
    for (int other = 1; other <= towns; other++) {
        if (near[town][other] && !seen[other]) {
            count += visit(other);
        }
    }
    return count;
}`, body: cNear + raw`int groups = 0, largest = 0;
towns = n;
for (int i = 1; i <= n; i++) {
    if (!seen[i]) {
        int size = visit(i);
        groups++;
        if (size > largest) {
            largest = size;
        }
    }
}
printf("%d %d\n", groups, largest);` },
    js: raw`${graph}
const seen = Array(n + 1).fill(false);

function visit(town) { // 새로 표시한 마을의 수
  seen[town] = true;
  let size = 1;
  for (const other of near[town]) {
    if (!seen[other]) size += visit(other);
  }
  return size;
}

let groups = 0, largest = 0;
for (let town = 1; town <= n; town++) {
  if (seen[town]) continue;
  groups++;
  largest = Math.max(largest, visit(town));
}
console.log(groups, largest);`,
  },
  {
    id: 'AL-1003', title: '한 칸에 부은 물감', level: '입문', tags: ['격자 탐색', '같은 색'],
    statement: '칸마다 색 번호가 적힌 그림이 있습니다. X번째 줄 Y번째 칸에 물감을 부으면, 그 칸과 같은 색으로 위, 아래, 왼쪽, 오른쪽이 이어진 칸이 모두 함께 물듭니다. 물드는 칸은 모두 몇 개인가요?',
    spec: grid('색', 9, [{ name: 'x', what: '부은 줄', low: 1, high: 'r' }, { name: 'y', what: '부은 칸', low: 1, high: 'c' }]), shape: 'one', output: '물드는 칸의 수를 출력하세요. 부은 칸도 셉니다.',
    samples: [['3 4 2 2\n1 2 2 3\n1 2 1 3\n2 2 2 1', '6'], ['1 1 1 1\n5', '1']],
    hidden: [
      ['비스듬히만 닿은 칸이 있는 경우', '3 3 1 1\n4 1 4\n1 4 1\n4 1 4', '1'],
      ['그림 전체가 한 색인 경우', '2 5 2 5\n7 7 7 7 7\n7 7 7 7 7', '10'],
      ['돌아서 이어지는 경우', '4 4 1 1\n2 1 2 2\n2 1 2 1\n2 2 2 1\n1 1 1 1', '8'],
      ['다른 곳에도 같은 색이 있는 경우', '1 5 1 2\n3 3 1 3 3', '2'],
      ['그림이 아주 큰 경우', () => '50 50 25 25\n' + repeat(50, () => repeat(50, () => 1), '\n'), '2500'],
    ],
    guide: {
      hints: ['(2, 2) 칸에서 한 번에 갈 수 있는 같은 색 칸은 어디인가요?', '물든 칸마다 네 방향의 이웃을 보고, 같은 색이면서 아직 물들지 않은 칸으로 퍼집니다.', '부은 칸을 스택에 넣고 표시합니다. 하나를 꺼내 수를 늘리고, 네 방향의 이웃이 그림 안에 있고 같은 색이고 표시되지 않았으면 표시하고 넣습니다. 스택이 비면 끝납니다.'],
      method: '격자는 칸이 정점이고 이웃한 칸이 간선인 그래프입니다. 간선을 만들지 않고 네 방향을 바로 계산합니다. 칸이 많으면 재귀가 깊어지므로 스택을 직접 씁니다.',
      walk: '2번 색이 이어진 칸은 첫 줄에 2개, 둘째 줄에 1개, 셋째 줄에 3개로 모두 6개입니다.',
      cost: '칸마다 네 방향을 한 번씩 보므로 칸의 수만큼입니다.',
      python: '한 줄로 2,500칸을 지나는 재귀는 한도에 걸릴 수 있습니다. 리스트를 스택으로 쓰세요.',
      c: '그림 밖의 칸을 읽지 않도록 범위를 먼저 확인하세요.',
      traps: [[[1], '비스듬한 칸으로는 퍼지지 않습니다.'], [[2, 5], '이미 물든 칸을 다시 세지 않았는지, 큰 그림에서도 멈추지 않는지 보세요.'], [[3], '한 방향으로만 가지 말고 네 방향을 모두 보세요.'], [[4], '같은 색이라도 이어지지 않으면 물들지 않습니다.']],
    },
    python: raw`color = land[x - 1][y - 1]
stack = [(x - 1, y - 1)]
seen = {(x - 1, y - 1)}
while stack:
    row, col = stack.pop()
    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
        if 0 <= i < r and 0 <= j < c and land[i][j] == color and (i, j) not in seen:
            seen.add((i, j))
            stack.append((i, j))
print(len(seen))`,
    c: raw`static int stack[2500];
int color = land[x - 1][y - 1], top = 0, count = 0;
const int move[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
stack[top++] = (x - 1) * c + y - 1;
land[x - 1][y - 1] = 0;  // 물든 칸은 0으로 바꾼다
while (top > 0) {
    int row = stack[--top] / c, col = stack[top] % c;
    count++;
    for (int d = 0; d < 4; d++) {
        int i = row + move[d][0], j = col + move[d][1];
        if (i >= 0 && i < r && j >= 0 && j < c && land[i][j] == color) {
            land[i][j] = 0;
            stack[top++] = i * c + j;
        }
    }
}
printf("%d\n", count);`,
    js: raw`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const color = land[x - 1][y - 1];
const stack = [[x - 1, y - 1]];
land[x - 1][y - 1] = 0; // 물감이 닿은 칸은 없는 색으로 바꾼다
let count = 0;
while (stack.length > 0) {
  const [row, col] = stack.pop();
  count++;
  for (const [down, right] of around) {
    const i = row + down, j = col + right;
    if (land[i]?.[j] !== color) continue; // 판 밖이면 undefined다
    land[i][j] = 0;
    stack.push([i, j]);
  }
}
console.log(count);`,
  },
  {
    id: 'AL-1004', title: '비 온 뒤의 웅덩이', level: '기초', tags: ['무리 세기', '격자'],
    statement: '밭을 칸으로 나누어 물이 고인 칸은 1, 마른 칸은 0으로 적었습니다. 위, 아래, 왼쪽, 오른쪽으로 이어진 물은 한 웅덩이입니다. 웅덩이의 수와 가장 큰 웅덩이의 칸 수를 구하세요.',
    spec: grid('칸', 1), shape: 'line', output: '웅덩이의 수와 가장 큰 웅덩이의 칸 수를 공백으로 구분해 출력하세요. 웅덩이가 없으면 0 0을 출력하세요.',
    samples: [['3 4\n1 0 0 0\n1 1 0 1\n0 0 0 1', '2 3'], ['1 1\n0', '0 0']],
    hidden: [
      ['한 줄의 끝과 다음 줄의 처음에 물이 있는 경우', '2 3\n0 0 1\n1 0 0', '2 1'],
      ['비스듬히 놓인 경우', '3 3\n1 0 1\n0 1 0\n1 0 1', '5 1'],
      ['모두 물인 경우', '3 2\n1 1\n1 1\n1 1', '1 6'],
      ['가운데가 빈 웅덩이인 경우', '3 3\n1 1 1\n1 0 1\n1 1 1', '1 8'],
      ['밭이 아주 넓은 경우', () => '50 50\n' + repeat(50, i => repeat(50, () => i % 2), '\n'), '25 50'],
    ],
    guide: {
      hints: ['첫 칸에서 시작하면 어느 칸까지가 한 웅덩이인가요?', '아직 세지 않은 물을 만날 때마다 새 웅덩이입니다. 거기서 이어진 물을 모두 세고 지우세요.', '모든 칸을 차례로 봅니다. 물이면 웅덩이의 수를 늘리고, 스택으로 이어진 물을 모두 찾아 0으로 바꾸며 셉니다. 센 수가 가장 큰지 견줍니다.'],
      method: '지나간 칸을 마른 칸으로 바꾸면 방문했는지를 따로 적지 않아도 됩니다. 한 칸은 한 번만 물이므로 두 번 세지 않습니다.',
      walk: '왼쪽 위의 세 칸이 한 웅덩이, 오른쪽의 두 칸이 한 웅덩이입니다. 2개이고 큰 쪽은 3칸입니다.',
      cost: '칸마다 한 번씩 지우므로 칸의 수만큼입니다.',
      python: '줄과 칸의 번호를 묶어 스택에 넣고, 범위 안인지 먼저 확인하세요.',
      c: '줄과 칸을 수 하나로 합쳐 담았다면 이웃을 구할 때 다시 나누어야 합니다.',
      traps: [[[1], '한 줄의 마지막 칸과 다음 줄의 첫 칸은 이웃이 아닙니다.'], [[2], '비스듬히 닿은 물은 따로 셉니다.'], [[3, 4], '물의 모양과 관계없이 이어진 칸을 모두 세세요.'], [[5], '웅덩이마다 밭 전체를 다시 훑지 않게 하세요.']],
    },
    python: raw`count = largest = 0
for top in range(r):
    for left in range(c):
        if land[top][left] == 0:
            continue
        land[top][left] = 0
        stack, size = [(top, left)], 0
        while stack:
            row, col = stack.pop()
            size += 1
            for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
                if 0 <= i < r and 0 <= j < c and land[i][j] == 1:
                    land[i][j] = 0  # 센 물은 지운다
                    stack.append((i, j))
        count += 1
        largest = max(largest, size)
print(count, largest)`,
    c: { top: raw`int rows, cols, stack[2500];

int drain(int row, int col) {  // 이어진 물을 지우며 센다
    const int move[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    int top = 0, size = 0;
    land[row][col] = 0;
    stack[top++] = row * cols + col;
    while (top > 0) {
        int at = stack[--top];
        size++;
        for (int d = 0; d < 4; d++) {
            int i = at / cols + move[d][0], j = at % cols + move[d][1];
            if (i >= 0 && i < rows && j >= 0 && j < cols && land[i][j]) {
                land[i][j] = 0;
                stack[top++] = i * cols + j;
            }
        }
    }
    return size;
}`, body: raw`int count = 0, largest = 0;
rows = r;
cols = c;
for (int i = 0; i < r; i++) {
    for (int j = 0; j < c; j++) {
        if (land[i][j]) {
            int size = drain(i, j);
            count++;
            if (size > largest) {
                largest = size;
            }
        }
    }
}
printf("%d %d\n", count, largest);` },
    js: raw`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function drain(top, left) { // 웅덩이 하나의 넓이
  land[top][left] = 0;
  const stack = [[top, left]];
  let size = 0;
  while (stack.length > 0) {
    const [row, col] = stack.pop();
    size++;
    for (const [down, right] of around) {
      const i = row + down, j = col + right;
      if (land[i]?.[j] !== 1) continue; // 판 밖이면 undefined다
      land[i][j] = 0; // 센 물은 지운다
      stack.push([i, j]);
    }
  }
  return size;
}

let count = 0, largest = 0;
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) {
    if (land[i][j] === 0) continue;
    count++;
    largest = Math.max(largest, drain(i, j));
  }
}
console.log(count, largest);`,
  },
  {
    id: 'AL-1005', title: '한 바퀴 돌아오는 산책길', level: '기초', tags: ['순환 찾기', '무리마다'],
    statement: '공원마다 갈림길이 길로 이어져 있고, 길로 이어진 갈림길은 모두 같은 공원입니다. 어떤 갈림길에서 떠나 같은 길을 두 번 지나지 않고 제자리로 돌아올 수 있으면 산책하기 좋은 공원입니다. 그런 공원은 몇 곳인가요?',
    spec: graphSpec({ node: '갈림길의', edge: '길', n: 300, m: 2000, ends }), shape: 'one', output: '산책하기 좋은 공원의 수를 출력하세요.',
    samples: [['6 5\n1 2\n2 3\n3 1\n3 4\n5 6', '1'], ['2 1\n1 2', '0']],
    hidden: [
      ['한 공원에 돌아오는 길이 여럿인 경우', '4 5\n1 2\n2 3\n3 4\n4 1\n1 3', '1'],
      ['좋은 공원이 둘인 경우', '7 7\n1 2\n2 3\n1 3\n4 5\n5 6\n6 7\n7 4', '2'],
      ['길이 하나도 없는 경우', '3 0', '0'],
      ['갈라지기만 하는 경우', '6 5\n1 2\n1 3\n2 4\n2 5\n3 6', '0'],
      ['갈림길이 많은 경우', () => '300 300\n' + repeat(100, i => `${3 * i + 1} ${3 * i + 2}\n${3 * i + 2} ${3 * i + 3}\n${3 * i + 3} ${3 * i + 1}`, '\n'), '100'],
    ],
    guide: {
      hints: ['탐색하다가 이미 지나온 갈림길을 다시 만났다면 무엇을 뜻하나요?', '바로 앞에서 온 갈림길은 언제나 이웃이므로 빼야 합니다. 그 밖에 이미 표시된 이웃이 있으면 돌아오는 길이 있는 것입니다.', '갈림길과 바로 앞의 갈림길을 함께 넘깁니다. 이웃 가운데 바로 앞이 아닌데 표시된 것이 있으면 찾았다고 돌려줍니다. 무리마다 한 번씩만 세세요.'],
      method: '무리 안에서 갈림길이 L곳일 때 길이 L개 이상이면 돌아오는 길이 있습니다. 길과 갈림길의 수만 견주어도 같은 답이 나옵니다.',
      walk: '1, 2, 3번을 도는 길이 있는 공원이 1곳입니다. 5번과 6번뿐인 공원은 같은 길로만 돌아올 수 있습니다.',
      cost: '갈림길과 길을 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: '찾은 뒤에도 무리를 모두 표시해야 같은 공원을 다시 세지 않습니다.',
      c: '찾았는지를 함수 밖의 변수에 적으면 탐색을 끝까지 마치기 쉽습니다.',
      traps: [[[1], '돌아오는 길의 수가 아니라 공원의 수를 셉니다.'], [[2, 5], '모든 공원에서 탐색을 시작했는지 확인하세요.'], [[3, 4], '바로 앞의 갈림길을 다시 만난 것은 돌아온 것이 아닙니다.']],
    },
    python: pyNear + raw`seen = [False] * (n + 1)


def visit(spot, before):  # 돌아오는 길을 찾았는지
    seen[spot] = True
    found = False
    for other in near[spot]:
        if not seen[other]:
            found = visit(other, spot) or found
        elif other != before:
            found = True
    return found


print(sum(visit(spot, 0) for spot in range(1, n + 1) if not seen[spot]))`,
    c: { top: raw`char near[301][301], seen[301];
int spots, found;

void visit(int spot, int before) {
    seen[spot] = 1;
    for (int other = 1; other <= spots; other++) {
        if (!near[spot][other]) {
            continue;
        }
        if (!seen[other]) {
            visit(other, spot);
        } else if (other != before) {
            found = 1;  // 이미 지나온 곳을 다른 길로 만났다
        }
    }
}`, body: cNear + raw`int count = 0;
spots = n;
for (int i = 1; i <= n; i++) {
    if (!seen[i]) {
        found = 0;
        visit(i, 0);
        count += found;
    }
}
printf("%d\n", count);` },
    js: raw`${graph}
const seen = Array(n + 1).fill(false);

function visit(spot, before) { // 돌아오는 길을 찾았는지
  seen[spot] = true;
  let found = false;
  for (const other of near[spot]) {
    if (!seen[other]) found = visit(other, spot) || found;
    else if (other !== before) found = true;
  }
  return found;
}

let count = 0;
for (let spot = 1; spot <= n; spot++) {
  if (!seen[spot] && visit(spot, 0)) count++;
}
console.log(count);`,
  },
  {
    id: 'AL-1006', title: '하나뿐인 길 따라가기', level: '기초', tags: ['경로 기억', '되돌아가기'],
    statement: '방들이 길로 이어져 있고, 어느 두 방 사이에도 같은 방을 두 번 지나지 않는 길이 꼭 하나씩 있습니다. X번 방에서 Y번 방까지 가는 길에 지나는 방을 차례로 구하세요.',
    spec: tree(), shape: 'line', output: '떠나는 방부터 도착하는 방까지 번호를 공백으로 구분해 출력하세요.',
    samples: [['5 4 4 3\n1 2\n1 3\n2 4\n2 5', '4 2 1 3'], ['1 0 1 1', '1']],
    hidden: [
      ['막다른 곳이 있는 경우', '5 4 1 5\n1 2\n1 3\n2 4\n3 5', '1 3 5'],
      ['같은 방인 경우', '3 2 2 2\n1 2\n2 3', '2'],
      ['바로 옆방인 경우', '4 3 3 1\n1 2\n1 3\n1 4', '3 1'],
      ['번호가 뒤섞인 경우', '6 5 2 6\n5 2\n5 3\n3 1\n1 6\n3 4', '2 5 3 1 6'],
      ['길이 아주 긴 경우', () => '300 299 300 1\n' + chain(300), () => repeat(300, i => 300 - i)],
    ],
    guide: {
      hints: ['1번에서 2번으로 들어갔다가 막혔다면, 지금까지 적은 길에서 무엇을 지워야 하나요?', '들어갈 때 길에 적고, 도착하지 못한 채 돌아 나올 때 지우면 길에는 언제나 지금까지 온 방만 남습니다.', '방과 바로 앞의 방을 넘깁니다. 방을 길에 적고, 도착한 방이면 찾았다고 알립니다. 이웃에서 찾았다면 그대로 알리고, 모두 실패하면 방을 길에서 지웁니다.'],
      method: '길이 하나뿐이라 바로 앞의 방만 피하면 같은 방을 다시 만날 일이 없습니다. 찾은 순간의 길을 그대로 두고 빠져나오는 것이 핵심입니다.',
      walk: '4번에서 2번, 1번을 지나 3번으로 갑니다. 5번으로는 들어가더라도 막혀서 돌아 나옵니다. 답은 4 2 1 3입니다.',
      cost: '방마다 많아야 한 번 들르므로 방의 수만큼입니다.',
      python: 'append로 적고 pop으로 지우면 길이 스택처럼 움직입니다.',
      c: '길의 길이를 늘렸다 줄였다 하면 배열을 실제로 지울 필요가 없습니다.',
      traps: [[[1, 4], '들렀다가 돌아 나온 방은 답에 들어가지 않습니다.'], [[2], '떠나는 방과 도착하는 방이 같으면 그 방 하나입니다.'], [[3], '도착하면 더 들어가지 말고 멈추세요.'], [[5], '깊이 들어가도 길을 잃지 않는지 보세요.']],
    },
    python: pyNear + raw`path = []


def go(room, before):  # 도착했는지 알린다
    path.append(room)
    if room == y:
        return True
    for other in near[room]:
        if other != before and go(other, room):
            return True
    path.pop()  # 막다른 길에서 돌아 나온다
    return False


go(x, 0)
print(*path)`,
    c: { top: raw`char near[301][301];
int rooms, goal, path[300], length = 0;

int go(int room, int before) {  // 도착했는지 알린다
    path[length++] = room;
    if (room == goal) {
        return 1;
    }
    for (int other = 1; other <= rooms; other++) {
        if (near[room][other] && other != before && go(other, room)) {
            return 1;
        }
    }
    length--;  // 막다른 길에서 돌아 나온다
    return 0;
}`, body: cNear + raw`rooms = n;
goal = y;
go(x, 0);
for (int i = 0; i < length; i++) {
    printf("%s%d", i ? " " : "", path[i]);
}
printf("\n");` },
    js: raw`${graph}
const path = [];

function go(room, before) { // 도착했는지 알린다
  path.push(room);
  if (room === y) return true;
  for (const other of near[room]) {
    if (other !== before && go(other, room)) return true;
  }
  path.pop(); // 막다른 길에서 돌아 나온다
  return false;
}

go(x, 0);
console.log(path.join(' '));`,
  },
  {
    id: 'AL-1007', title: '울타리 안에 갇힌 풀밭', level: '기초', tags: ['바깥에서 시작', '격자 탐색'],
    statement: '들판을 칸으로 나누어 울타리는 1, 풀밭은 0으로 적었습니다. 양은 풀밭에서 위, 아래, 왼쪽, 오른쪽의 풀밭으로 갈 수 있고, 들판의 가장자리에 있는 풀밭에서는 밖으로 나갈 수 있습니다. 밖으로 나갈 수 없는 풀밭은 몇 칸인가요?',
    spec: grid('칸', 1, [], ({ head, lists }, { int, chance }) => {
      if (chance(0.4)) { // 곧게 보면 막혔지만 꺾어서 나가는 방
        const room = [[1, 1, 1, 1, 1], [1, 0, 0, 1, 1], [1, 1, 0, 1, 1], [1, 1, 0, 0, 1], [1, 1, 1, 0, int(0, 1)]]; if (chance(0.4)) room[int(2, 4)][3] = 1;
        head.r = head.c = 5; lists.land = chance(0.5) ? room : room.map((_, i) => room.map(row => row[i])); return;
      }
      lists.land = lists.land.map(row => row.map(() => chance(0.6) ? 1 : 0));
    }), shape: 'one', output: '밖으로 나갈 수 없는 풀밭의 칸 수를 출력하세요.',
    samples: [['4 5\n1 1 1 0 0\n1 0 1 1 0\n1 0 0 1 0\n1 1 1 1 1', '3'], ['1 1\n0', '0']],
    hidden: [
      ['꺾어서 나갈 수 있는 경우', '4 4\n1 1 1 1\n1 0 0 1\n1 1 0 1\n1 1 0 1', '0'],
      ['갇힌 곳이 둘인 경우', '3 5\n1 1 1 1 1\n1 0 1 0 1\n1 1 1 1 1', '2'],
      ['비스듬히만 트인 경우', '3 3\n1 1 0\n1 0 1\n0 1 1', '1'],
      ['울타리가 없는 경우', '3 3\n0 0 0\n0 0 0\n0 0 0', '0'],
      ['들판이 아주 넓은 경우', () => '50 50\n' + repeat(50, i => repeat(50, j => i % 49 && j % 49 ? 0 : 1), '\n'), '2304'],
    ],
    guide: {
      hints: ['풀밭 한 칸이 갇혔는지 알아보는 것보다, 밖에서 들어올 수 있는 곳을 모두 찾는 것이 쉽지 않을까요?', '가장자리의 풀밭에서 시작해 이어진 풀밭을 모두 표시하면, 표시되지 않은 풀밭이 갇힌 것입니다.', '가장자리의 풀밭을 모두 스택에 넣고 표시합니다. 꺼낸 칸의 네 방향으로 이어진 풀밭을 표시하며 넣습니다. 끝나면 남은 풀밭의 수를 셉니다.'],
      method: '칸마다 밖으로 나가는 길을 찾으면 같은 곳을 여러 번 돌아야 합니다. 거꾸로 밖에서 들어오면 한 번으로 모든 칸의 답이 나옵니다.',
      walk: '오른쪽 위의 풀밭은 가장자리와 이어져 있습니다. 가운데의 세 칸은 울타리에 둘러싸여 답은 3입니다.',
      cost: '칸마다 한 번씩만 표시하므로 칸의 수만큼입니다.',
      python: '가장자리인지는 줄이나 칸이 처음이나 마지막인지로 확인합니다.',
      c: '표시할 때 풀밭을 다른 수로 바꾸면 배열이 하나 더 필요하지 않습니다.',
      traps: [[[1], '네 방향에 울타리가 보인다고 갇힌 것은 아닙니다. 꺾어서 나갈 수 있습니다.'], [[2], '갇힌 곳이 여럿이면 모두 더합니다.'], [[3], '비스듬한 틈으로는 나갈 수 없습니다.'], [[4, 5], '가장자리의 네 변을 모두 살폈는지 확인하세요.']],
    },
    python: raw`stack = [(i, j) for i in range(r) for j in range(c)
         if land[i][j] == 0 and (i in (0, r - 1) or j in (0, c - 1))]
for i, j in stack:
    land[i][j] = 2  # 밖으로 나갈 수 있다
while stack:
    row, col = stack.pop()
    for i, j in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
        if 0 <= i < r and 0 <= j < c and land[i][j] == 0:
            land[i][j] = 2
            stack.append((i, j))
print(sum(row.count(0) for row in land))`,
    c: raw`static int stack[2500];
const int move[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
int top = 0, count = 0;
for (int i = 0; i < r; i++) {
    for (int j = 0; j < c; j++) {
        if (land[i][j] == 0 && (i == 0 || i == r - 1 || j == 0 || j == c - 1)) {
            land[i][j] = 2;  // 밖으로 나갈 수 있다
            stack[top++] = i * c + j;
        }
    }
}
while (top > 0) {
    int at = stack[--top];
    for (int d = 0; d < 4; d++) {
        int i = at / c + move[d][0], j = at % c + move[d][1];
        if (i >= 0 && i < r && j >= 0 && j < c && land[i][j] == 0) {
            land[i][j] = 2;
            stack[top++] = i * c + j;
        }
    }
}
for (int i = 0; i < r; i++) {
    for (int j = 0; j < c; j++) {
        count += land[i][j] == 0;
    }
}
printf("%d\n", count);`,
    js: raw`const around = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const stack = [];

function open(i, j) { // 밖으로 나갈 수 있는 풀밭
  if (land[i]?.[j] !== 0) return;
  land[i][j] = 2;
  stack.push([i, j]);
}

for (let i = 0; i < r; i++) {
  open(i, 0);
  open(i, c - 1);
}
for (let j = 0; j < c; j++) {
  open(0, j);
  open(r - 1, j);
}
while (stack.length > 0) {
  const [row, col] = stack.pop();
  for (const [down, right] of around) open(row + down, col + right);
}
let closed = 0;
for (const row of land) closed += row.filter(cell => cell === 0).length;
console.log(closed);`,
  },
  {
    id: 'AL-1008', title: '맞선 사람끼리 다른 팀', level: '중급', tags: ['이분 그래프', '두 색'],
    statement: '사이가 나쁜 두 사람이 적혀 있습니다. 사이가 나쁜 두 사람이 같은 팀이 되지 않게 모두를 1팀과 2팀으로 나누세요. 사이가 나쁜 관계로 이어진 사람들의 무리마다 번호가 가장 작은 사람은 1팀입니다. 나쁜 사이가 없는 사람도 1팀입니다.',
    spec: graphSpec({ node: '사람의', edge: '관계', n: 300, m: 2000, ends: ['한 사람', '다른 사람'], fix: ({ lists }, { chance, int }) => { if (chance(0.75)) { const side = int(1, 127); lists.edges = lists.edges.filter(([u, v]) => (side >> (u - 1) & 1) !== (side >> (v - 1) & 1)); } } }), shape: 'line', output: '1번 사람부터 팀의 번호를 공백으로 구분해 출력하세요. 나눌 수 없으면 0을 출력하세요.',
    samples: [['4 3\n1 2\n2 3\n3 4', '1 2 1 2'], ['3 3\n1 2\n2 3\n3 1', '0']],
    hidden: [
      ['뒤늦게 두 무리가 이어지는 경우', '4 3\n1 2\n3 4\n1 3', '1 2 2 1'],
      ['나쁜 사이가 없는 사람이 있는 경우', '5 2\n2 4\n5 4', '1 1 1 2 1'],
      ['홀수로 도는 관계가 있는 경우', '6 6\n1 2\n3 4\n4 5\n5 6\n6 2\n2 3', '0'],
      ['짝수로 도는 관계가 있는 경우', '4 4\n1 4\n4 2\n2 3\n3 1', '1 1 2 2'],
      ['관계가 하나도 없는 경우', '3 0', '1 1 1'],
      ['사람이 많은 경우', () => '300 299\n' + chain(300), () => repeat(300, i => i % 2 + 1)],
    ],
    guide: {
      hints: ['1번을 1팀으로 정하면 2번은 어느 팀이어야 하나요? 그다음은요?', '한 사람의 팀이 정해지면 이어진 사람의 팀은 모두 저절로 정해집니다. 무리에서 한 명만 정하고 따라가세요.', '팀이 없는 가장 작은 번호를 1팀으로 정하고 탐색합니다. 이웃에게 팀이 없으면 반대 팀을 주고 들어갑니다. 이미 있는데 같은 팀이면 나눌 수 없습니다.'],
      method: '팀을 고르는 자유는 무리마다 한 번뿐입니다. 모순은 홀수 명이 둥글게 이어질 때만 생깁니다.',
      walk: '1번이 1팀이면 2번은 2팀, 3번은 1팀, 4번은 2팀이라 1 2 1 2입니다.',
      cost: '사람과 관계를 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: '반대 팀은 3에서 지금 팀을 뺀 수로 구할 수 있습니다.',
      c: '팀이 0이면 아직 정하지 않은 것으로 보면 표시 배열이 따로 필요 없습니다.',
      traps: [[[1], '적힌 순서대로 한 번 훑으며 정하면 나중에 이어질 때 어긋납니다. 이어진 사람을 따라가세요.'], [[2, 5], '관계가 없는 사람도 답에 1팀으로 나와야 합니다.'], [[3], '무리의 한쪽이라도 모순이면 답은 0 하나입니다.'], [[4], '짝수로 도는 것은 문제가 없습니다.'], [[6], '깊이 이어져도 끝까지 따라가는지 보세요.']],
    },
    python: pyNear + raw`team = [0] * (n + 1)


def choose(person, side):  # 모순이 없는지 알린다
    team[person] = side
    for other in near[person]:
        if team[other] == side:
            return False
        if team[other] == 0 and not choose(other, 3 - side):
            return False
    return True


possible = all(choose(person, 1) for person in range(1, n + 1) if team[person] == 0)
print(*team[1:] if possible else [0])`,
    c: { top: raw`char near[301][301];
int people, team[301];

int choose(int person, int side) {  // 모순이 없는지 알린다
    team[person] = side;
    for (int other = 1; other <= people; other++) {
        if (!near[person][other]) {
            continue;
        }
        if (team[other] == side || (team[other] == 0 && !choose(other, 3 - side))) {
            return 0;
        }
    }
    return 1;
}`, body: cNear + raw`int possible = 1;
people = n;
for (int i = 1; i <= n && possible; i++) {
    if (team[i] == 0) {
        possible = choose(i, 1);
    }
}
if (!possible) {
    printf("0");
}
for (int i = 1; i <= n && possible; i++) {
    printf("%s%d", i > 1 ? " " : "", team[i]);
}
printf("\n");` },
    js: raw`${graph}
const team = Array(n + 1).fill(0);

function choose(person, side) { // 모순이 없는지 알린다
  team[person] = side;
  for (const other of near[person]) {
    if (team[other] === side) return false;
    if (team[other] === 0 && !choose(other, 3 - side)) return false;
  }
  return true;
}

let possible = true;
for (let person = 1; person <= n && possible; person++) {
  if (team[person] === 0) possible = choose(person, 1);
}
console.log(possible ? team.slice(1).join(' ') : 0);`,
  },
  {
    id: 'AL-1009', title: '끊기면 안 되는 길', level: '중급', tags: ['단절선', '되돌아가는 길'],
    statement: '마을과 마을을 잇는 길에 적힌 순서대로 1번부터 번호를 붙였습니다. 어떤 길 하나를 없앴을 때 그 양 끝의 마을이 다른 길로도 오갈 수 없게 되면, 그 길은 끊기면 안 되는 길입니다. 그런 길을 모두 찾으세요.',
    spec: graphSpec({ node: '마을의', edge: '길', n: 300, m: 2000, ends }), shape: 'line', output: '끊기면 안 되는 길의 번호를 작은 것부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['4 4\n1 2\n2 3\n3 1\n3 4', '4'], ['3 3\n1 2\n2 3\n3 1', '0']],
    hidden: [
      ['두 무리를 잇는 길인 경우', '6 7\n1 2\n2 3\n1 3\n3 4\n4 5\n5 6\n6 4', '4'],
      ['모든 길이 그런 경우', '4 3\n2 1\n3 2\n2 4', '1 2 3'],
      ['길이 하나도 없는 경우', '3 0', '0'],
      ['두 바퀴가 한 마을에서 만나는 경우', '5 6\n1 2\n2 3\n3 1\n3 4\n4 5\n5 3', '0'],
      ['무리가 나뉘어 있는 경우', '7 5\n1 2\n3 4\n4 5\n5 3\n6 7', '1 5'],
      ['긴 줄의 끝이 이어진 경우', () => '300 300\n' + chain(300) + '\n150 300', () => repeat(149, i => i + 1)],
    ],
    guide: {
      hints: ['1, 2, 3번을 잇는 길 하나를 없애도 서로 오갈 수 있습니다. 왜 그런가요?', '탐색으로 처음 내려간 길마다, 그 아래쪽에서 더 위의 마을로 되돌아가는 다른 길이 있는지 보면 됩니다.', '마을마다 처음 들른 순서를 적습니다. 함수는 자기와 아래쪽에서 바로 온 길 말고 닿을 수 있는 가장 이른 순서를 돌려줍니다. 아래 마을이 돌려준 순서가 자기 순서보다 늦으면 그 길이 답입니다.'],
      method: '길을 하나씩 없애며 매번 탐색해도 되지만, 되돌아갈 수 있는 가장 이른 순서를 함께 구하면 한 번의 탐색으로 끝납니다.',
      walk: '1, 2, 3번은 둥글게 이어져 하나를 없애도 됩니다. 4번 마을로 가는 길은 하나뿐이라 답은 4입니다.',
      cost: '마을과 길을 한 번씩 보므로 둘을 더한 만큼입니다.',
      python: '이웃과 함께 길의 번호를 담으면 바로 온 길을 번호로 가려낼 수 있습니다.',
      c: '마을 사이의 표에 길의 번호를 적어 두면 이어졌는지와 번호를 함께 알 수 있습니다.',
      traps: [[[1], '끝에 있는 마을의 길만 답인 것이 아닙니다. 두 무리를 잇는 길도 살피세요.'], [[2, 6], '탐색한 순서가 아니라 번호가 작은 것부터 출력하세요.'], [[3, 4], '하나도 없으면 0 하나만 출력하세요.'], [[5], '떨어진 무리마다 탐색을 시작해야 합니다.']],
    },
    python: raw`near = [[] for _ in range(n + 1)]
for i, (u, v) in enumerate(edges, 1):
    near[u].append((v, i))
    near[v].append((u, i))
order = [0] * (n + 1)  # 처음 들른 순서
answer = []


def visit(town, came):  # 다른 길로 닿는 가장 이른 순서
    order[town] = max(order) + 1
    early = order[town]
    for other, road in near[town]:
        if road == came:
            continue
        if order[other]:
            early = min(early, order[other])
            continue
        below = visit(other, road)
        if below > order[town]:  # 아래에서 위로 돌아올 다른 길이 없다
            answer.append(road)
        early = min(early, below)
    return early


for town in range(1, n + 1):
    if order[town] == 0:
        visit(town, 0)
print(*sorted(answer) if answer else [0])`,
    c: { top: raw`int road[301][301], order[301], towns, now = 0;  // 길의 번호, 처음 들른 순서
char needed[2001];

int visit(int town, int came) {  // 다른 길로 닿는 가장 이른 순서
    int early = order[town] = ++now;
    for (int other = 1; other <= towns; other++) {
        if (road[town][other] == 0 || road[town][other] == came) {
            continue;
        }
        int reach = order[other];
        if (reach == 0) {
            reach = visit(other, road[town][other]);
            if (reach > order[town]) {
                needed[road[town][other]] = 1;  // 위로 돌아올 다른 길이 없다
            }
        }
        if (reach < early) {
            early = reach;
        }
    }
    return early;
}`, body: raw`int count = 0;
towns = n;
for (int i = 0; i < m; i++) {
    road[edges[i][0]][edges[i][1]] = road[edges[i][1]][edges[i][0]] = i + 1;
}
for (int i = 1; i <= n; i++) {
    if (order[i] == 0) {
        visit(i, 0);
    }
}
for (int i = 1; i <= m; i++) {
    if (needed[i]) {
        printf("%s%d", count++ ? " " : "", i);
    }
}
printf("%s\n", count ? "" : "0");` },
    js: raw`const near = Array.from({ length: n + 1 }, () => []);
edges.forEach(([u, v], i) => {
  near[u].push([v, i + 1]);
  near[v].push([u, i + 1]);
});
const order = Array(n + 1).fill(0); // 처음 들른 순서
const answer = [];
let visited = 0;

function visit(town, came) { // 다른 길로 닿는 가장 이른 순서
  order[town] = ++visited;
  let early = order[town];
  for (const [other, road] of near[town]) {
    if (road === came) continue;
    if (order[other] > 0) {
      early = Math.min(early, order[other]);
      continue;
    }
    const below = visit(other, road);
    if (below > order[town]) answer.push(road); // 아래에서 위로 돌아올 다른 길이 없다
    early = Math.min(early, below);
  }
  return early;
}

for (let town = 1; town <= n; town++) {
  if (order[town] === 0) visit(town, 0);
}
console.log(answer.length > 0 ? answer.sort((a, b) => a - b).join(' ') : 0);`,
  },
  {
    id: 'AL-1010', title: '일방통행으로 서로 오가기', level: '중급', tags: ['강한 연결 요소', '방향 그래프'],
    statement: '길이 모두 일방통행인 도시가 있습니다. 두 광장이 서로 오갈 수 있으면, 곧 이쪽에서 저쪽으로도 저쪽에서 이쪽으로도 갈 수 있으면 같은 구역입니다. 다른 광장을 거쳐도 됩니다. 구역의 수와 가장 큰 구역의 광장 수를 구하세요.',
    spec: graphSpec({ node: '광장의', edge: '길', n: 300, m: 2000, ends: ['떠나는 광장', '도착하는 광장'], directed: true }), shape: 'line', output: '구역의 수와 가장 큰 구역의 광장 수를 공백으로 구분해 출력하세요.',
    samples: [['5 5\n1 2\n2 3\n3 1\n4 5\n5 4', '2 3'], ['1 0', '1 1']],
    hidden: [
      ['한쪽으로만 갈 수 있는 경우', '4 3\n1 2\n2 3\n3 4', '4 1'],
      ['두 구역 사이에 길이 하나 있는 경우', '6 7\n1 2\n2 3\n3 1\n3 4\n4 5\n5 6\n6 4', '2 3'],
      ['크게 돌아 이어지는 경우', '5 6\n1 2\n2 3\n3 4\n4 5\n5 1\n1 4', '1 5'],
      ['길이 없는 광장이 있는 경우', '4 2\n2 4\n4 2', '3 2'],
      ['광장이 많은 경우', () => '300 300\n' + chain(200) + '\n200 1\n' + repeat(100, i => `${200 + i} ${201 + i}`, '\n'), '101 200'],
    ],
    guide: {
      hints: ['1번에서 갈 수 있는 곳 가운데, 1번으로 돌아올 수 있는 곳은 어디인가요?', '어떤 광장에서 길을 따라가서 닿는 곳과, 길을 거꾸로 따라가서 닿는 곳에 모두 들어 있으면 같은 구역입니다.', '길을 따라 탐색하며 끝난 순서를 적습니다. 가장 늦게 끝난 광장부터, 길을 뒤집은 도시에서 탐색합니다. 한 번에 닿은 새 광장들이 한 구역입니다.'],
      method: '광장마다 두 방향으로 탐색해도 되지만 오래 걸립니다. 끝난 순서의 거꾸로 보면, 뒤집은 길에서 다른 구역으로 새어 나가지 않아 두 번의 탐색으로 끝납니다.',
      walk: '1, 2, 3번은 돌아서 서로 오가고, 4번과 5번도 서로 오갑니다. 구역은 2개이고 큰 쪽은 3곳입니다.',
      cost: '광장과 길을 두 번씩 보므로 둘을 더한 만큼입니다.',
      python: '길과 뒤집은 길의 목록을 따로 만들고 같은 함수에 넘기세요.',
      c: '표 하나로도 됩니다. 뒤집은 길은 줄과 칸을 바꾸어 읽으면 됩니다.',
      traps: [[[1], '갈 수만 있고 돌아올 수 없으면 같은 구역이 아닙니다.'], [[2], '두 구역 사이에 한쪽 길만 있으면 합쳐지지 않습니다.'], [[3], '여러 광장을 거쳐 돌아와도 오갈 수 있는 것입니다.'], [[4], '길이 없는 광장도 혼자서 한 구역입니다.'], [[5], '두 번째 탐색은 가장 늦게 끝난 광장부터 시작해야 합니다.']],
    },
    python: raw`ahead = [[] for _ in range(n + 1)]
back = [[] for _ in range(n + 1)]
for u, v in edges:
    ahead[u].append(v)
    back[v].append(u)


def visit(spot, near, seen, done):  # 끝난 순서대로 done에 적는다
    seen[spot] = True
    for other in near[spot]:
        if not seen[other]:
            visit(other, near, seen, done)
    done.append(spot)


seen, finished = [False] * (n + 1), []
for spot in range(1, n + 1):
    if not seen[spot]:
        visit(spot, ahead, seen, finished)
seen, sizes = [False] * (n + 1), []
for spot in reversed(finished):
    if not seen[spot]:
        area = []
        visit(spot, back, seen, area)  # 길을 거꾸로 따라간다
        sizes.append(len(area))
print(len(sizes), max(sizes))`,
    c: { top: raw`char near[301][301], seen[301];
int spots, finished[300], count = 0;

void visit(int spot) {
    seen[spot] = 1;
    for (int other = 1; other <= spots; other++) {
        if (near[spot][other] && !seen[other]) {
            visit(other);
        }
    }
    finished[count++] = spot;
}

int gather(int spot) {  // 길을 거꾸로 따라가며 표시를 지우고 센다
    int size = 1;
    seen[spot] = 0;
    for (int other = 1; other <= spots; other++) {
        if (near[other][spot] && seen[other]) {
            size += gather(other);
        }
    }
    return size;
}`, body: raw`int areas = 0, largest = 0;
spots = n;
for (int i = 0; i < m; i++) {
    near[edges[i][0]][edges[i][1]] = 1;
}
for (int i = 1; i <= n; i++) {
    if (!seen[i]) {
        visit(i);
    }
}
for (int i = n - 1; i >= 0; i--) {
    if (seen[finished[i]]) {
        int size = gather(finished[i]);
        areas++;
        if (size > largest) {
            largest = size;
        }
    }
}
printf("%d %d\n", areas, largest);` },
    js: raw`const ahead = Array.from({ length: n + 1 }, () => []);
const back = Array.from({ length: n + 1 }, () => []);
for (const [u, v] of edges) {
  ahead[u].push(v);
  back[v].push(u);
}

function visit(spot, near, seen, done) { // 끝난 순서대로 done에 적는다
  seen[spot] = true;
  for (const other of near[spot]) {
    if (!seen[other]) visit(other, near, seen, done);
  }
  done.push(spot);
}

let seen = Array(n + 1).fill(false);
const finished = [];
for (let spot = 1; spot <= n; spot++) {
  if (!seen[spot]) visit(spot, ahead, seen, finished);
}
seen = Array(n + 1).fill(false);
let groups = 0, largest = 0;
for (const spot of finished.reverse()) {
  if (seen[spot]) continue;
  const area = [];
  visit(spot, back, seen, area); // 길을 거꾸로 따라간다
  groups++;
  largest = Math.max(largest, area.length);
}
console.log(groups, largest);`,
  },
]);
