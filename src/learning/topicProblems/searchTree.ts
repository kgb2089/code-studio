import { bst } from '../jsParts';
import { raw, repeat, topicSet, type Head, type InputSpec, type List, type Values } from './spec';
import { childList, fullTree, growTree, isTree, treeNote } from './treeInput';

const keys: List = { name: 'a', count: 'n', what: '값', low: 1, high: 10000, small: [1, 20], order: '서로 다름' };
const inserted = (head: readonly Head[] = [], extra?: InputSpec['extra']): InputSpec => ({ head: [{ name: 'n', what: '값의 수', low: 1, high: 1000 }, ...head], lists: [keys], extra });
const present = (...names: string[]): InputSpec['extra'] => ({ note: `${names.map(name => name.toUpperCase()).join('와 ')}는 넣은 값 가운데 하나입니다.`,
  check: ({ head, lists }: Values) => names.every(name => lists.a[0].includes(head[name])), fix: ({ head, lists }, { int }) => { for (const name of names) head[name] = lists.a[0][int(0, head.n - 1)]; } });
const said = '빈 이진 탐색 트리에 값을 주어진 순서대로 넣습니다. 작은 값은 왼쪽, 큰 값은 오른쪽으로 내려가 처음 만난 빈자리에 놓습니다. ';

// 값이 놓인 자리의 번호로 자식을 잇는다. 한 줄로 길어져도 재귀가 깊어지지 않는다.
const pyBuild = raw`left, right = [-1] * n, [-1] * n  # 자식이 놓인 번호. 없으면 -1
for i in range(1, n):
    at = 0
    while True:
        side = left if a[i] < a[at] else right
        if side[at] < 0:
            side[at] = i
            break
        at = side[at]
`;
const cBuild = raw`static int child[1000][2];  // 왼쪽과 오른쪽 자식의 번호. 없으면 -1
for (int i = 0; i < n; i++) {
    child[i][0] = child[i][1] = -1;
}
for (int i = 1; i < n; i++) {
    int at = 0, side = a[i] > a[0];
    while (child[at][side] >= 0) {
        at = child[at][side];
        side = a[i] > a[at];
    }
    child[at][side] = i;
}
`;
// 가운데부터 넣어 고르게 자란 1,000개
const middle = (() => { const out: number[] = [], queue = [[1, 1000]]; for (const [low, high] of queue) { if (low > high) continue; const mid = (low + high) >> 1; out.push(mid); queue.push([low, mid - 1], [mid + 1, high]); } return out; });

export default topicSet('ds-bst', '이진 탐색 트리', [
  {
    id: 'DS-1201', title: '숫자 이정표 따라가기', level: '입문', tags: ['찾기', '왼쪽과 오른쪽'],
    statement: said + '모두 넣은 뒤 맨 위에서 X를 찾아 내려갈 때 만나는 값을 차례로 구하세요. X를 만나거나 더 내려갈 곳이 없으면 멈춥니다.',
    spec: inserted([{ name: 'x', what: '찾는 값', low: 1, high: 10000, small: [1, 20] }]), shape: 'line',
    output: '만나는 값을 차례로 공백으로 구분해 출력하세요.',
    samples: [['6 6\n8 3 6 10 1 14', '8 3 6'], ['2 4\n5 2', '5 2']],
    hidden: [
      ['없는 값을 찾는 경우', '6 7\n8 3 6 10 1 14', '8 3 6'],
      ['맨 위에서 바로 찾는 경우', '3 5\n5 2 9', '5'],
      ['왼쪽과 오른쪽을 오가며 내려가는 경우', '6 45\n10 90 20 80 40 50', '10 90 20 80 40 50'],
      ['다른 갈래의 값을 먼저 넣은 경우', '5 6\n8 3 12 9 5', '8 3 5'],
      ['한 줄로 길어진 경우', () => '1000 1000\n' + repeat(1000, i => i + 1), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['8과 6을 견주면 오른쪽 전체를 볼 필요가 없습니다. 왜 그런가요?', '지금 값보다 작으면 왼쪽, 크면 오른쪽으로만 갑니다. 한 번 고른 쪽의 반대편은 다시 보지 않습니다.', '값을 하나씩 넣어 트리를 만듭니다. 맨 위에서 시작해 값을 적고, 같으면 멈추고, 아니면 알맞은 쪽 자식으로 옮깁니다. 자식이 없으면 끝냅니다.'],
      method: '넣을 때와 찾을 때 같은 규칙으로 내려가므로, 넣은 값은 반드시 같은 길에서 만납니다. 끝까지 못 만나면 트리에 없는 값입니다.',
      walk: '6은 8보다 작아 왼쪽의 3으로, 3보다 커서 오른쪽의 6으로 갑니다. 만났으므로 멈춥니다.',
      cost: '트리의 높이만큼 걸립니다. 고르게 자라면 로그 N이지만 한 줄로 길어지면 N입니다.',
      python: '노드 대신 번호를 담은 리스트 두 개로 왼쪽과 오른쪽 자식을 적어도 됩니다.',
      c: '배열의 번호로 자식을 이으면 malloc과 free 없이도 트리를 만들 수 있습니다.',
      traps: [[[1, 2], '값을 만나면 바로 멈추고, 못 만나면 마지막으로 본 값까지 적습니다.'], [[3, 4], '바로 앞의 값하고만 견주어 다음 값을 고르면 안 됩니다. 실제로 이어진 자식을 따라가세요.'], [[5], '한 줄로 길어져도 재귀가 너무 깊어지지 않게 하세요.']],
    },
    python: pyBuild + raw`at = 0
road = []
while at >= 0:
    road.append(a[at])
    if a[at] == x:
        break
    at = left[at] if x < a[at] else right[at]
print(*road)`,
    c: cBuild + raw`int at = 0;
while (at >= 0) {
    printf("%s%d", at ? " " : "", a[at]);
    if (a[at] == x) {
        break;
    }
    at = child[at][x > a[at]];
}
printf("\n");`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);
const road = [];
let at = 0;
while (at >= 0) {
  road.push(a[at]);
  if (a[at] === x) break;
  at = x < a[at] ? left[at] : right[at];
}
console.log(road.join(' '));` },
  },
  {
    id: 'DS-1202', title: '몇 층에 자리 잡을까', level: '입문', tags: ['넣기', '깊이'],
    statement: said + '맨 위를 첫째 층으로 셀 때, 값마다 몇째 층에 놓이는지 구하세요.',
    spec: inserted(), shape: 'line', output: '넣은 순서대로 층의 번호를 공백으로 구분해 출력하세요.',
    samples: [['5\n5 8 9 2 1', '1 2 3 2 3'], ['1\n7', '1']],
    hidden: [
      ['두 값 사이로 들어가는 경우', '4\n5 9 7 6', '1 2 3 4'],
      ['고르게 자라는 경우', '7\n4 2 6 1 3 5 7', '1 2 2 3 3 3 3'],
      ['점점 작아지는 경우', '4\n9 7 5 3', '1 2 3 4'],
      ['번갈아 안쪽으로 들어가는 경우', '6\n1 6 2 5 3 4', '1 2 3 4 5 6'],
      ['한 줄로 길어진 경우', () => '1000\n' + repeat(1000, i => i + 1), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['값을 넣으려고 내려갈 때 몇 번 견주었나요?', '빈자리를 찾을 때까지 지나온 값의 수에 1을 더하면 그 값의 층입니다.', '첫 값은 1층입니다. 다음 값부터 맨 위에서 견주며 내려가고, 한 칸 내려갈 때마다 층을 하나 늘립니다. 빈자리에 놓고 층을 적습니다.'],
      method: '한 번 놓인 값은 움직이지 않으므로 넣을 때의 층이 끝까지 그대로입니다. 나중에 순회하지 않아도 됩니다.',
      walk: '5는 1층, 8은 2층, 9는 8의 아래라 3층입니다. 2는 2층, 1은 그 아래 3층입니다.',
      cost: '값마다 높이만큼 내려가므로 가장 나쁠 때 N의 제곱입니다.',
      python: '자식의 번호와 함께 층을 담는 리스트를 하나 더 두세요.',
      c: '내려갈 때마다 변수 하나를 늘리면 됩니다. 값마다 다시 1부터 세는 것을 잊지 마세요.',
      traps: [[[1, 4], '바로 작은 값의 아래에 붙는다는 보장이 없습니다. 맨 위에서부터 내려가 보세요.'], [[2], '넣은 순서와 층이 비례하지 않습니다.'], [[3, 5], '순서대로 넣으면 한 줄이 됩니다. 이것이 균형 트리가 필요한 까닭입니다.']],
    },
    python: raw`left, right = [-1] * n, [-1] * n  # 자식이 놓인 번호. 없으면 -1
floors = [1]
for i in range(1, n):
    at, floor = 0, 2
    while True:
        side = left if a[i] < a[at] else right
        if side[at] < 0:
            side[at] = i
            break
        at = side[at]
        floor += 1
    floors.append(floor)
print(*floors)`,
    c: raw`static int child[1000][2];  // 왼쪽과 오른쪽 자식의 번호. 없으면 -1
for (int i = 0; i < n; i++) {
    child[i][0] = child[i][1] = -1;
}
printf("1");
for (int i = 1; i < n; i++) {
    int at = 0, side = a[i] > a[0], level = 2;
    while (child[at][side] >= 0) {
        at = child[at][side];
        side = a[i] > a[at];
        level++;
    }
    child[at][side] = i;
    printf(" %d", level);
}
printf("\n");`,
    js: raw`const left = Array(n).fill(-1), right = Array(n).fill(-1); // 자식이 놓인 번호. 없으면 -1
const floors = [1];
for (let i = 1; i < n; i++) {
  let at = 0, floor = 2;
  while (true) {
    const side = a[i] < a[at] ? left : right;
    if (side[at] < 0) {
      side[at] = i;
      break;
    }
    at = side[at];
    floor++;
  }
  floors.push(floor);
}
console.log(floors.join(' '));`,
  },
  {
    id: 'DS-1203', title: '맨 왼쪽 끝과 맨 오른쪽 끝', level: '입문', tags: ['최솟값', '최댓값'],
    statement: said + '맨 위에서 왼쪽으로만 내려가면 가장 작은 값에, 오른쪽으로만 내려가면 가장 큰 값에 닿습니다. 두 값과 거기까지 지나는 노드의 수를 구하세요. 맨 위와 도착한 노드도 셉니다.',
    spec: inserted(), shape: 'line', output: '가장 작은 값, 거기까지의 노드 수, 가장 큰 값, 거기까지의 노드 수를 공백으로 구분해 출력하세요.',
    samples: [['5\n5 3 7 1 9', '1 3 9 3'], ['1\n4', '4 1 4 1']],
    hidden: [
      ['왼쪽 자식에 오른쪽 가지가 있는 경우', '6\n5 1 2 3 4 6', '1 2 6 2'],
      ['맨 위가 가장 작은 경우', '4\n1 5 3 8', '1 1 8 3'],
      ['맨 위가 가장 큰 경우', '3\n9 8 2', '2 3 9 1'],
      ['값의 수가 둘인 경우', '2\n3 10000', '3 1 10000 2'],
      ['고르게 자란 경우', () => '1000\n' + middle().join(' '), '1 9 1000 10'],
    ],
    guide: {
      hints: ['가장 작은 값의 노드에 왼쪽 자식이 있을 수 있나요?', '왼쪽 자식이 없는 노드를 만날 때까지 왼쪽으로만 가면 됩니다. 오른쪽도 똑같습니다.', '트리를 만들고 맨 위에서 시작해 왼쪽 자식이 있는 동안 내려가며 수를 셉니다. 같은 일을 오른쪽으로 한 번 더 합니다.'],
      method: '왼쪽 자식은 언제나 더 작으므로 더 갈 수 없는 곳이 가장 작은 값입니다. 값을 모두 견줄 필요가 없습니다.',
      walk: '왼쪽으로 5, 3, 1을 지나 1까지 3개입니다. 오른쪽으로 5, 7, 9를 지나 9까지 3개입니다.',
      cost: '트리를 만든 뒤에는 높이만큼만 내려갑니다.',
      python: 'min과 max로 값은 알 수 있지만 지나는 노드의 수는 트리를 따라가야 압니다.',
      c: '왼쪽과 오른쪽을 0과 1로 나타내면 같은 코드를 두 번 쓰지 않아도 됩니다.',
      traps: [[[1], '맨 위보다 작은 값의 수를 세는 것이 아닙니다. 왼쪽으로만 내려간 길을 세세요.'], [[2, 3], '한쪽 자식이 없으면 맨 위가 바로 끝 값이고 노드 수는 1입니다.'], [[4, 5], '두 방향의 길이는 서로 다를 수 있습니다.']],
    },
    python: pyBuild + raw`answer = []
for side in (left, right):
    at, count = 0, 1
    while side[at] >= 0:
        at = side[at]
        count += 1
    answer += [a[at], count]
print(*answer)`,
    c: cBuild + raw`for (int side = 0; side < 2; side++) {
    int at = 0, count = 1;
    while (child[at][side] >= 0) {
        at = child[at][side];
        count++;
    }
    printf("%d %d%s", a[at], count, side ? "\n" : " ");
}`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);
const answer = [];
for (const side of [left, right]) {
  let at = 0, count = 1;
  while (side[at] >= 0) {
    at = side[at];
    count++;
  }
  answer.push(a[at], count);
}
console.log(answer.join(' '));` },
  },
  {
    id: 'DS-1204', title: '아래쪽부터 거두는 순서', level: '기초', tags: ['후위 순회', '스택'],
    statement: said + '모두 넣은 뒤 후위 순서로 값을 거둡니다. 왼쪽을 모두 거두고, 오른쪽을 모두 거둔 다음 자기를 거둡니다.',
    spec: inserted(), shape: 'line', output: '거두는 순서대로 값을 공백으로 구분해 출력하세요.',
    samples: [['6\n5 2 1 3 8 9', '1 3 2 9 8 5'], ['1\n6', '6']],
    hidden: [
      ['양쪽을 번갈아 넣은 경우', '6\n5 8 2 9 1 3', '1 3 2 9 8 5'],
      ['점점 커지는 경우', '4\n1 2 3 4', '4 3 2 1'],
      ['안쪽으로 꺾이는 경우', '5\n1 9 3 7 5', '5 7 3 9 1'],
      ['고르게 자란 경우', '7\n4 6 2 7 5 3 1', '1 3 2 5 7 6 4'],
      ['한 줄로 길어진 경우', () => '1000\n' + repeat(1000, i => i + 1), () => repeat(1000, i => 1000 - i)],
    ],
    guide: {
      hints: ['맨 위의 값은 답에서 몇 번째로 나오나요?', '자기, 오른쪽, 왼쪽 순서로 적은 목록을 거꾸로 읽으면 후위 순서가 됩니다.', '맨 위를 스택에 넣습니다. 하나를 꺼내 적고 왼쪽 자식, 오른쪽 자식 순서로 넣는 일을 되풀이합니다. 스택이 비면 적은 것을 거꾸로 출력합니다.'],
      method: '재귀로도 풀 수 있지만, 한 줄로 길어지면 재귀가 1,000번 깊어집니다. 스택을 직접 쓰면 깊이를 걱정하지 않아도 됩니다.',
      walk: '5의 왼쪽에서 1 3 2, 오른쪽에서 9 8을 거두고 마지막에 5를 거둡니다.',
      cost: '트리를 만드는 데 가장 나쁠 때 N의 제곱, 거두는 데는 N만큼입니다.',
      python: 'Python의 재귀는 기본으로 1,000번 남짓에서 멈춥니다. 스택을 쓰면 안전합니다.',
      c: '스택은 번호를 담는 배열 하나와 개수면 됩니다. 넣을 때마다 자식이 있는지 확인하세요.',
      traps: [[[1, 3], '넣은 순서가 곧 전위 순서는 아닙니다. 트리를 만든 다음 순회하세요.'], [[2, 5], '한쪽 자식이 없어도 순서가 맞는지 확인하세요. 재귀라면 깊이도 조심하세요.'], [[4], '왼쪽을 모두 마치기 전에 오른쪽을 적지 않았는지 보세요.']],
    },
    python: pyBuild + raw`order, stack = [], [0]
while stack:
    at = stack.pop()
    order.append(a[at])  # 자기, 오른쪽, 왼쪽 순서로 적는다
    if left[at] >= 0:
        stack.append(left[at])
    if right[at] >= 0:
        stack.append(right[at])
print(*reversed(order))`,
    c: cBuild + raw`int order[1000], stack[1000], count = 0, top = 1;
stack[0] = 0;
while (top > 0) {
    int at = stack[--top];
    order[count++] = a[at];  // 자기, 오른쪽, 왼쪽 순서로 적는다
    for (int side = 0; side < 2; side++) {
        if (child[at][side] >= 0) {
            stack[top++] = child[at][side];
        }
    }
}
while (count > 0) {
    count--;
    printf("%d%s", order[count], count ? " " : "\n");
}`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);
const order = [], stack = [0];
while (stack.length > 0) {
  const at = stack.pop();
  order.push(a[at]); // 자기, 오른쪽, 왼쪽 순서로 적는다
  if (left[at] >= 0) stack.push(left[at]);
  if (right[at] >= 0) stack.push(right[at]);
}
console.log(order.reverse().join(' '));` },
  },
  {
    id: 'DS-1205', title: '딱 맞거나 가장 가까운 치수', level: '기초', tags: ['이하 최댓값', '이상 최솟값'],
    statement: '가게에 있는 옷의 치수가 모두 다르게 주어집니다. 손님이 치수 X를 물을 때마다, X 이하인 치수 가운데 가장 큰 것과 X 이상인 치수 가운데 가장 작은 것을 알려 주세요. X가 있으면 둘 다 X입니다.',
    spec: { head: [{ name: 'n', what: '치수의 수', low: 1, high: 1000 }, { name: 'q', what: '손님 수', low: 1, high: 1000 }], lists: [{ ...keys, what: '치수' }, { name: 'asks', count: 'q', what: '묻는 치수', low: 1, high: 10000, small: [1, 22] }] }, shape: 'lines',
    output: '손님마다 두 치수를 공백으로 구분해 한 줄에 출력하세요. 알맞은 치수가 없으면 0입니다.',
    samples: [['5 3\n50 30 70 20 40\n45 10 90', '40 50\n0 20\n70 0'], ['1 2\n6\n5 7', '0 6\n6 0']],
    hidden: [
      ['딱 맞는 치수가 있는 경우', '4 3\n8 3 10 1\n3 8 10', '3 3\n8 8\n10 10'],
      ['가까운 치수가 위쪽에 있는 경우', '5 2\n10 2 8 4 6\n9 7', '8 10\n6 8'],
      ['가장 작은 값과 가장 큰 값', '3 2\n5 1 10000\n1 10000', '1 1\n10000 10000'],
      ['순서대로 들어온 경우', '5 2\n10 20 30 40 50\n25 51', '20 30\n50 0'],
      ['손님이 많은 경우', () => '1000 1000\n' + repeat(1000, i => (i * 7 % 1000 + 1) * 10) + '\n' + repeat(1000, i => i * 10 + 5), () => repeat(1000, i => `${i * 10} ${i * 10 + 10}`, '\n')],
    ],
    guide: {
      hints: ['45를 찾아 내려가면 50과 30과 40을 지납니다. 답은 모두 이 길에 있나요?', '내려가면서 X보다 작은 값을 만나면 아래쪽 후보로, 큰 값을 만나면 위쪽 후보로 적어 두세요. 나중에 만난 것이 언제나 더 가깝습니다.', '두 후보를 0으로 두고 맨 위에서 시작합니다. 같으면 둘 다 그 값으로 정하고 멈춥니다. 값이 작으면 아래쪽 후보로 적고 오른쪽으로, 크면 위쪽 후보로 적고 왼쪽으로 갑니다.'],
      method: '오른쪽으로 간 뒤에 만나는 값은 모두 지금 값보다 크므로, 아래쪽 후보는 갈수록 X에 가까워집니다. 위쪽 후보도 마찬가지입니다.',
      walk: '45는 50보다 작고 30과 40보다 커서 40 50입니다. 10보다 작은 것은 없어 0 20, 90보다 큰 것은 없어 70 0입니다.',
      cost: '손님마다 트리의 높이만큼 내려갑니다.',
      python: '정렬한 리스트와 bisect로도 풀립니다. 치수가 계속 늘어난다면 트리가 더 알맞습니다.',
      c: '손님마다 후보를 0으로 되돌리고 시작하세요.',
      traps: [[[1, 3], '같은 값도 이하와 이상에 들어갑니다. 만나면 둘 다 그 값입니다.'], [[2], '가장 가까운 값이 바로 위 노드가 아닐 수 있습니다. 지나온 길의 후보를 기억하세요.'], [[4], '한쪽에 알맞은 치수가 없으면 0입니다.'], [[5], '앞 손님의 후보가 남아 있지 않은지 확인하세요.']],
    },
    python: pyBuild + raw`for x in asks:
    below = above = 0
    at = 0
    while at >= 0:
        if a[at] <= x:
            below = a[at]
        if a[at] >= x:
            above = a[at]
        if a[at] == x:
            break
        at = left[at] if x < a[at] else right[at]
    print(below, above)`,
    c: cBuild + raw`for (int i = 0; i < q; i++) {
    int x = asks[i], below = 0, above = 0, at = 0;
    while (at >= 0) {
        if (a[at] <= x) {
            below = a[at];
        }
        if (a[at] >= x) {
            above = a[at];
        }
        if (a[at] == x) {
            break;
        }
        at = child[at][x > a[at]];
    }
    printf("%d %d\n", below, above);
}`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);
const answers = asks.map(x => {
  let below = 0, above = 0;
  let at = 0;
  while (at >= 0) {
    if (a[at] <= x) below = a[at];
    if (a[at] >= x) above = a[at];
    if (a[at] === x) break;
    at = x < a[at] ? left[at] : right[at];
  }
  return below + ' ' + above;
});
console.log(answers.join('\n'));` },
  },
  {
    id: 'DS-1206', title: '필요한 가지만 둘러보기', level: '기초', tags: ['구간 찾기', '가지 자르기'],
    statement: said + '맨 위부터 둘러보며 L 이상 R 이하인 값을 모두 더합니다. 노드의 값이 L보다 작으면 오른쪽만, R보다 크면 왼쪽만, 아니면 양쪽을 둘러봅니다. 합과 둘러본 노드의 수를 구하세요.',
    spec: inserted([{ name: 'l', what: '시작', low: 1, high: 10000, small: [1, 12] }, { name: 'r', what: '끝', low: 1, high: 10000, small: [5, 20] }], { note: 'L은 R보다 크지 않습니다.', check: ({ head: { l, r } }) => l <= r, fix: ({ head }) => { if (head.l > head.r) [head.l, head.r] = [head.r, head.l]; } }), shape: 'line',
    output: '합과 둘러본 노드의 수를 공백으로 구분해 출력하세요. 둘러본 노드에는 값을 더하지 않은 노드도 들어갑니다.',
    samples: [['7 4 9\n8 3 10 1 6 14 5', '19 5'], ['3 1 2\n9 7 8', '0 2']],
    hidden: [
      ['끝값과 같은 노드가 있는 경우', '7 3 6\n5 3 6 2 4 7 1', '18 6'],
      ['모두 구간에 드는 경우', '5 1 10000\n5 2 8 1 9', '25 5'],
      ['구간이 값 사이에 있는 경우', '5 41 49\n50 40 60 45 30', '45 3'],
      ['한 값만 찾는 경우', '6 7 7\n4 9 2 7 8 6', '7 5'],
      ['많은 가지를 건너뛰는 경우', () => '1000 501 510\n' + middle().join(' '), '5055 17'],
    ],
    guide: {
      hints: ['값이 L보다 작은 노드의 왼쪽에는 답이 될 값이 있을 수 있나요?', '작은 노드의 왼쪽은 모두 더 작습니다. 그 가지는 한 번에 버릴 수 있습니다.', '스택에 맨 위를 넣고 시작합니다. 꺼낼 때마다 수를 세고 구간 안이면 더합니다. 값이 L보다 작지 않으면 왼쪽을, R보다 크지 않으면 오른쪽을 넣습니다.'],
      method: '정렬된 규칙 덕분에 노드 하나를 보고 가지 전체를 건너뜁니다. 구간에 드는 값과 그 둘레만 보게 됩니다.',
      walk: '8, 3, 10, 6, 5의 다섯 노드를 봅니다. 구간에 드는 것은 8, 6, 5이므로 합은 19입니다.',
      cost: '구간에 드는 값의 수에 트리의 높이를 더한 정도입니다.',
      python: '4 <= 값 <= 9처럼 두 비교를 이어 적을 수 있습니다.',
      c: 'C에서는 두 비교를 이어 쓸 수 없습니다. 두 조건을 &&로 묶으세요.',
      traps: [[[1, 4], '값이 L이나 R과 같을 때도 양쪽을 둘러보는 규칙입니다.'], [[2], '모두 구간에 들면 모든 노드를 봅니다.'], [[3], '더하지 않은 노드도 둘러본 수에는 넣으세요.'], [[5], '모든 노드를 둘러보면 노드의 수가 다르게 나옵니다.']],
    },
    python: pyBuild + raw`total = seen = 0
stack = [0]
while stack:
    at = stack.pop()
    if at < 0:
        continue
    seen += 1
    if l <= a[at] <= r:
        total += a[at]
    if a[at] >= l:
        stack.append(left[at])
    if a[at] <= r:
        stack.append(right[at])
print(total, seen)`,
    c: cBuild + raw`int stack[1001], top = 1, total = 0, seen = 0;
stack[0] = 0;
while (top > 0) {
    int at = stack[--top];
    if (at < 0) {
        continue;
    }
    seen++;
    if (a[at] >= l && a[at] <= r) {
        total += a[at];
    }
    if (a[at] >= l) {
        stack[top++] = child[at][0];
    }
    if (a[at] <= r) {
        stack[top++] = child[at][1];
    }
}
printf("%d %d\n", total, seen);`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);
let total = 0, seen = 0;
const stack = [0];
while (stack.length > 0) {
  const at = stack.pop();
  if (at < 0) continue;
  seen++;
  if (l <= a[at] && a[at] <= r) total += a[at];
  if (a[at] >= l) stack.push(left[at]);
  if (a[at] <= r) stack.push(right[at]);
}
console.log(total, seen);` },
  },
  {
    id: 'DS-1207', title: '두 표지판 사이의 길', level: '기초', tags: ['갈라지는 곳', '거리'],
    statement: said + '트리의 이어진 선을 길이라고 할 때, 값 X가 있는 노드에서 값 Y가 있는 노드까지 가는 데 길을 몇 개 지나는지 구하세요.',
    spec: inserted([{ name: 'x', what: '한 값', low: 1, high: 10000 }, { name: 'y', what: '다른 값', low: 1, high: 10000 }], present('x', 'y')), shape: 'one',
    output: '지나는 길의 수를 출력하세요.',
    samples: [['6 1 10\n8 3 10 1 6 14', '3'], ['1 5 5\n5', '0']],
    hidden: [
      ['한쪽 가지 안에서 가는 경우', '6 1 6\n8 3 10 1 6 14', '2'],
      ['한 값이 다른 값의 위에 있는 경우', '5 3 5\n9 3 1 6 5', '2'],
      ['같은 값인 경우', '4 7 7\n4 9 7 1', '0'],
      ['큰 값에서 작은 값으로 가는 경우', '7 70 55\n50 30 90 60 95 70 55', '2'],
      ['한 줄로 길어진 경우', () => '1000 1000 2\n' + repeat(1000, i => i + 1), '998'],
    ],
    guide: {
      hints: ['X와 Y가 모두 지금 값보다 작다면, 둘은 어느 쪽에 함께 있나요?', '두 값이 서로 다른 쪽으로 갈라지는 노드가 길의 가장 위입니다. 거기서부터 각각 내려간 길을 세세요.', '맨 위에서 시작해 두 값이 모두 작으면 왼쪽, 모두 크면 오른쪽으로 갑니다. 갈라지거나 한 값과 같으면 멈춥니다. 그 노드에서 두 값까지의 길을 각각 세어 더합니다.'],
      method: '이진 탐색 트리에서는 값만 견주어도 갈라지는 곳을 찾습니다. 부모를 따라 올라갈 필요가 없습니다.',
      walk: '8에서 1과 10이 갈라집니다. 왼쪽으로 두 번, 오른쪽으로 한 번이므로 3입니다.',
      cost: '맨 위에서 두 값까지 내려가는 만큼이므로 높이의 몇 배를 넘지 않습니다.',
      python: '한 노드에서 어떤 값까지 내려간 길을 세는 함수를 만들어 두 번 부르세요.',
      c: '갈라지는 노드의 번호를 찾은 뒤, 같은 반복을 X와 Y에 한 번씩 씁니다.',
      traps: [[[1], '언제나 맨 위를 지나는 것은 아닙니다. 갈라지는 곳까지만 올라가세요.'], [[2, 3], '한 값이 다른 값의 위에 있거나 같으면 그 노드가 갈라지는 곳입니다.'], [[4], 'X가 Y보다 클 수도 있습니다.'], [[5], '노드의 수가 아니라 길의 수입니다.']],
    },
    python: pyBuild + raw`def steps(at, value):
    count = 0
    while a[at] != value:
        at = left[at] if value < a[at] else right[at]
        count += 1
    return count


top = 0  # 두 값이 갈라지는 곳
while (x - a[top]) * (y - a[top]) > 0:
    top = left[top] if x < a[top] else right[top]
print(steps(top, x) + steps(top, y))`,
    c: cBuild + raw`int top = 0, count = 0;  // 두 값이 갈라지는 곳
while ((x < a[top] && y < a[top]) || (x > a[top] && y > a[top])) {
    top = child[top][x > a[top]];
}
for (int at = top; a[at] != x; count++) {
    at = child[at][x > a[at]];
}
for (int at = top; a[at] != y; count++) {
    at = child[at][y > a[at]];
}
printf("%d\n", count);`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);

function steps(from, value) {
  let at = from, count = 0;
  while (a[at] !== value) {
    at = value < a[at] ? left[at] : right[at];
    count++;
  }
  return count;
}

let top = 0; // 두 값이 갈라지는 곳
while ((x < a[top] && y < a[top]) || (x > a[top] && y > a[top])) {
  top = x < a[top] ? left[top] : right[top];
}
console.log(steps(top, x) + steps(top, y));` },
  },
  {
    id: 'DS-1208', title: '가운데 노드 하나 뽑아내기', level: '중급', tags: ['삭제', '바로 큰 값'],
    statement: said + '모두 넣은 뒤 값 X를 지웁니다. 자식이 없으면 그냥 없애고, 하나면 그 자식을 X의 자리로 올립니다. 둘이면 오른쪽에서 가장 작은 노드를 떼어 내 X의 자리에 놓습니다. 떼어 낸 노드에 오른쪽 자식이 있으면 그 노드의 자리로 올립니다. 남은 트리의 전위 순서를 구하세요.',
    spec: inserted([{ name: 'x', what: '지울 값', low: 1, high: 10000 }], { ...present('x'), fix: ({ head, lists }, { int, chance }) => {
      // 두 자식을 가진 값을 자주 지우게 한다.
      while (lists.a[0].length < 7) { const value = int(1, 20); if (!lists.a[0].includes(value)) lists.a[0].push(value); }
      head.n = lists.a[0].length; head.x = lists.a[0][chance(0.6) ? int(0, 1) : int(0, head.n - 1)];
    } }), shape: 'line',
    output: '남은 값을 전위 순서로 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['7 3\n8 3 10 1 6 14 4', '8 4 1 6 10 14'], ['3 5\n5 2 1', '2 1']],
    hidden: [
      ['올라가는 노드에 오른쪽 자식이 있는 경우', '7 5\n5 2 9 7 8 12 1', '7 2 1 9 8 12'],
      ['바로 오른쪽 자식이 올라가는 경우', '5 5\n5 3 8 9 10', '8 3 9 10'],
      ['잎을 지우는 경우', '4 1\n4 2 6 1', '4 2 6'],
      ['하나뿐인 값을 지우는 경우', '1 7\n7', '0'],
      ['오른쪽 자식만 있는 경우', '5 3\n9 3 7 5 8', '9 7 5 8'],
      ['한 줄로 길어진 경우', () => '1000 500\n' + repeat(1000, i => i + 1), () => repeat(999, i => i < 499 ? i + 1 : i + 2)],
    ],
    guide: {
      hints: ['X의 자리에 놓을 값은 왼쪽 전체보다 크고 오른쪽의 나머지보다 작아야 합니다. 어떤 값인가요?', '오른쪽에서 가장 작은 노드에는 왼쪽 자식이 없습니다. 그래서 떼어 내기가 쉽습니다.', 'X와 그 부모를 찾습니다. 자식이 둘이면 오른쪽으로 한 번 간 뒤 왼쪽으로 끝까지 가서 가장 작은 노드를 찾습니다. 그 값을 X의 자리에 적고, 그 노드의 오른쪽 자식을 그 노드가 있던 자리에 잇습니다.'],
      method: '값만 옮겨 적으면 지울 노드가 자식이 많아야 하나인 노드로 바뀝니다. 그래서 세 가지 경우가 결국 한 가지로 모입니다.',
      walk: '3의 오른쪽에서 가장 작은 4를 3의 자리에 놓습니다. 남은 트리의 전위 순서는 8 4 1 6 10 14입니다.',
      cost: '찾고 떼어 내는 데 트리의 높이만큼이고, 출력에 N만큼입니다.',
      python: '맨 위가 지워질 수 있으므로, 맨 위를 가리키는 변수를 따로 두세요.',
      c: '지울 노드를 가리키던 자리의 주소를 기억하면 부모가 있는 때와 없는 때를 나누지 않아도 됩니다.',
      traps: [[[1], '올라가는 노드의 오른쪽 자식을 잃어버리지 않았는지 확인하세요.'], [[2], '오른쪽 자식에 왼쪽이 없으면 그 자식이 바로 올라갑니다.'], [[3, 5], '자식이 없거나 하나면 그 자식을 그대로 올리면 됩니다.'], [[4], '남은 값이 없으면 0을 출력하세요.'], [[6], '한 줄로 길면 재귀가 깊어집니다. 스택으로 순회하는 것이 안전합니다.']],
    },
    python: pyBuild + raw`up, at = -1, 0  # 지울 노드와 그 부모
while a[at] != x:
    up, at = at, left[at] if x < a[at] else right[at]
if left[at] >= 0 and right[at] >= 0:
    keep = at
    up, at = at, right[at]
    while left[at] >= 0:
        up, at = at, left[at]
    a[keep] = a[at]  # 바로 큰 값을 옮겨 적고 그 노드를 대신 지운다
child = max(left[at], right[at])  # 많아야 하나만 있다
root = 0
if up < 0:
    root = child
elif left[up] == at:
    left[up] = child
else:
    right[up] = child
order, stack = [], [root]
while stack:
    at = stack.pop()
    if at >= 0:
        order.append(a[at])
        stack += [right[at], left[at]]
print(*order if order else [0])`,
    c: cBuild + raw`int root = 0, *link = &root;  // 지울 노드를 가리키는 자리
while (a[*link] != x) {
    link = &child[*link][x > a[*link]];
}
if (child[*link][0] >= 0 && child[*link][1] >= 0) {
    int keep = *link;
    link = &child[keep][1];
    while (child[*link][0] >= 0) {
        link = &child[*link][0];
    }
    a[keep] = a[*link];  // 바로 큰 값을 옮겨 적고 그 노드를 대신 지운다
}
*link = child[*link][child[*link][0] < 0];
int stack[1001], top = 0;
if (root < 0) {
    printf("0");
} else {
    stack[top++] = root;
}
while (top > 0) {
    int at = stack[--top];
    printf("%s%d", at == root ? "" : " ", a[at]);
    for (int side = 1; side >= 0; side--) {
        if (child[at][side] >= 0) {
            stack[top++] = child[at][side];
        }
    }
}
printf("\n");`,
    js: { top: bst, body: raw`const { left, right } = plantTree(a);
let up = -1, at = 0; // 지울 노드와 그 부모
while (a[at] !== x) {
  up = at;
  at = x < a[at] ? left[at] : right[at];
}
if (left[at] >= 0 && right[at] >= 0) {
  const keep = at;
  up = at;
  at = right[at];
  while (left[at] >= 0) {
    up = at;
    at = left[at];
  }
  a[keep] = a[at]; // 바로 큰 값을 옮겨 적고 그 노드를 대신 지운다
}
const child = Math.max(left[at], right[at]); // 많아야 하나만 있다
let root = 0;
if (up < 0) root = child;
else if (left[up] === at) left[up] = child;
else right[up] = child;

const order = [], stack = [root];
while (stack.length > 0) {
  const node = stack.pop();
  if (node < 0) continue;
  order.push(a[node]);
  stack.push(right[node], left[node]);
}
console.log(order.length > 0 ? order.join(' ') : 0);` },
  },
  {
    id: 'DS-1209', title: '키 작은 나무로 다시 심기', level: '중급', tags: ['균형', '가운데 고르기'],
    statement: '값이 순서 없이 주어집니다. 이 값으로 높이가 가장 낮은 이진 탐색 트리를 만듭니다. 언제나 남은 값의 한가운데를 맨 위에 두고, 한가운데가 둘이면 작은 쪽을 고릅니다. 왼쪽과 오른쪽도 같은 방법으로 만듭니다. 만든 트리의 전위 순서를 구하세요.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 1, high: 50000 }], lists: [{ ...keys, high: 1000000 }] }, shape: 'line',
    output: '전위 순서로 값을 공백으로 구분해 출력하세요.',
    samples: [['7\n5 1 7 3 2 6 4', '4 2 1 3 6 5 7'], ['3\n30 10 20', '20 10 30']],
    hidden: [
      ['값이 두 개인 경우', '2\n9 4', '4 9'],
      ['한가운데가 둘인 경우', '4\n1 2 3 4', '2 1 3 4'],
      ['값이 여섯 개인 경우', '6\n60 50 40 30 20 10', '30 10 20 50 40 60'],
      ['값이 하나인 경우', '1\n1000000', '1000000'],
      ['값이 아주 많은 경우', () => '32767\n' + repeat(32767, i => 32767 - i), () => { const out: number[] = []; const visit = (mid: number, step: number) => { out.push(mid); if (step) { visit(mid - step, step >> 1); visit(mid + step, step >> 1); } }; visit(16384, 8192); return out.join(' '); }],
    ],
    guide: {
      hints: ['맨 위에 가장 작은 값을 두면 나머지는 모두 어느 쪽으로 가나요?', '값을 크기순으로 늘어놓고 한가운데를 고르면 양쪽의 수가 거의 같아집니다.', '먼저 정렬합니다. 남은 구간의 한가운데를 적고, 그 왼쪽 구간과 오른쪽 구간을 차례로 같은 방법으로 풉니다. 구간이 비면 돌아갑니다.'],
      method: '한 번 고를 때마다 남은 수가 절반으로 줄어 높이가 로그 N이 됩니다. 이진 탐색이 보는 순서와 똑같은 모양입니다.',
      walk: '1부터 7까지의 한가운데는 4입니다. 왼쪽 1 2 3에서 2 1 3, 오른쪽에서 6 5 7을 적습니다.',
      cost: '정렬에 N에 로그 N을 곱한 만큼, 만드는 데 N만큼입니다.',
      python: '구간의 시작과 끝을 더해 2로 나눈 몫을 쓰면 한가운데가 둘일 때 작은 쪽이 됩니다.',
      c: 'qsort의 비교 함수는 두 값을 빼지 말고 크고 작음으로 견주면 넘칠 걱정이 없습니다.',
      traps: [[[1, 2, 3], '수가 짝수면 한가운데 둘 가운데 작은 쪽입니다. 구간의 끝을 어떻게 잡았는지 확인하세요.'], [[4], '구간의 크기가 1이면 바로 그 값입니다.'], [[5], '구간마다 리스트를 새로 정렬하지 마세요. 정렬은 한 번이면 됩니다.']],
    },
    python: raw`a.sort()
order = []


def plant(low, high):  # low번부터 high번까지
    if low > high:
        return
    middle = (low + high) // 2
    order.append(a[middle])
    plant(low, middle - 1)
    plant(middle + 1, high)


plant(0, n - 1)
print(*order)`,
    c: { top: raw`int by_size(const void *left, const void *right) {
    int one = *(const int *)left, other = *(const int *)right;
    return (one > other) - (one < other);
}

void plant(int low, int high, const char *gap) {  // low번부터 high번까지
    if (low > high) {
        return;
    }
    int middle = (low + high) / 2;
    printf("%s%d", gap, a[middle]);
    plant(low, middle - 1, " ");
    plant(middle + 1, high, " ");
}`, body: raw`qsort(a, n, sizeof a[0], by_size);
plant(0, n - 1, "");
printf("\n");` },
    js: raw`a.sort((x, y) => x - y);
const order = [];

function plant(low, high) { // low번부터 high번까지
  if (low > high) return;
  const middle = Math.floor((low + high) / 2);
  order.push(a[middle]);
  plant(low, middle - 1);
  plant(middle + 1, high);
}

plant(0, n - 1);
console.log(order.join(' '));`,
  },
  {
    id: 'DS-1210', title: '자리가 바뀐 두 푯말', level: '중급', tags: ['중위 순회', '어긋난 곳'],
    statement: '이진 탐색 트리의 노드마다 푯말이 하나씩 있었습니다. 누군가 두 노드의 푯말을 서로 바꾸어 놓아 규칙이 깨졌습니다. 바뀐 두 푯말의 값을 구하세요.',
    spec: { head: [{ name: 'n', what: '노드 수', low: 2, high: 10000 }], lists: [{ ...keys, what: '푯말', high: 1000000, small: [1, 40] }, childList],
      extra: { note: treeNote + ' 두 푯말을 되돌리면 올바른 이진 탐색 트리가 됩니다.', check: ({ lists }) => isTree(lists.kids) && swapped(lists.a[0], lists.kids),
        fix: ({ head, lists }, random) => { lists.kids = growTree(head.n, random); const order = inorder(lists.kids), sorted = [...lists.a[0]].sort((x, y) => x - y), a = [...sorted]; order.forEach((node, i) => { a[node - 1] = sorted[i]; }); const i = random.int(0, head.n - 1), j = (i + random.int(1, head.n - 1)) % head.n; [a[i], a[j]] = [a[j], a[i]]; lists.a = [a]; } } }, shape: 'line',
    output: '바뀐 두 값을 작은 것부터 공백으로 구분해 출력하세요.',
    samples: [['5\n40 20 60 30 10\n2 3\n4 5\n0 0\n0 0\n0 0', '10 30'], ['2\n1 2\n2 0\n0 0', '1 2']],
    hidden: [
      ['멀리 떨어진 두 값이 바뀐 경우', '5\n40 20 10 60 30\n2 3\n4 5\n0 0\n0 0\n0 0', '10 60'],
      ['맨 위의 값이 바뀐 경우', '3\n5 10 20\n2 3\n0 0\n0 0', '5 10'],
      ['위아래가 아닌 먼 가지끼리 바뀐 경우', '7\n40 20 60 10 70 50 30\n2 3\n4 5\n6 7\n0 0\n0 0\n0 0\n0 0', '30 70'],
      ['번호가 섞여 있는 경우', '4\n30 40 20 10\n3 2\n0 0\n0 4\n0 0', '10 20'],
      ['노드가 아주 많은 경우', () => { const a = Array<number>(8191); const visit = (node: number, mid: number, step: number) => { a[node - 1] = mid; if (step) { visit(node * 2, mid - step, step >> 1); visit(node * 2 + 1, mid + step, step >> 1); } }; visit(1, 4096, 2048); [a[1], a[8190]] = [a[8190], a[1]]; return `8191\n${a.join(' ')}\n${fullTree(8191)}`; }, '2048 8191'],
    ],
    guide: {
      hints: ['올바른 이진 탐색 트리를 중위 순서로 읽으면 값이 어떻게 늘어서나요?', '두 값이 바뀌면 커져야 할 곳에서 작아지는 곳이 한 번이나 두 번 생깁니다.', '중위 순서로 읽으며 앞의 값이 더 큰 곳을 찾습니다. 처음 찾은 곳의 앞 값이 하나이고, 마지막으로 찾은 곳의 뒤 값이 다른 하나입니다.'],
      method: '이웃한 두 값이 바뀌면 어긋난 곳이 하나, 떨어진 두 값이 바뀌면 둘입니다. 처음의 앞 값과 마지막의 뒤 값을 고르면 두 경우가 한 번에 풀립니다.',
      walk: '중위 순서로 읽으면 30 20 10 40 60입니다. 처음 어긋난 곳의 앞은 30, 마지막 어긋난 곳의 뒤는 10입니다.',
      cost: '중위 순서로 한 번 읽으므로 노드 수만큼입니다.',
      python: '중위 순서의 값을 리스트로 만든 다음 정렬한 것과 견주어도 됩니다.',
      c: '바로 앞에 읽은 값을 함수 밖의 변수에 기억하면 목록을 만들지 않아도 됩니다.',
      traps: [[[1, 3, 5], '어긋난 곳이 둘일 때 처음 것의 두 값만 답하면 틀립니다. 끝까지 읽으세요.'], [[2], '이웃한 값이 바뀌면 어긋난 곳이 하나뿐입니다.'], [[4], '노드의 번호 순서가 아니라 중위 순서로 읽으세요.']],
    },
    python: raw`order = []


def visit(node):
    if node == 0:
        return
    left, right = kids[node - 1]
    visit(left)
    order.append(a[node - 1])
    visit(right)


visit(1)
broken = [i for i in range(1, n) if order[i - 1] > order[i]]
print(order[broken[-1]], order[broken[0] - 1])`,
    c: { top: raw`int last = 0, large = 0, small = 0;  // 바로 앞의 값, 바뀐 두 값

void visit(int node) {
    if (node == 0) {
        return;
    }
    visit(kids[node - 1][0]);
    int value = a[node - 1];
    if (last > value) {
        if (large == 0) {
            large = last;  // 처음 어긋난 곳의 앞
        }
        small = value;  // 마지막 어긋난 곳의 뒤
    }
    last = value;
    visit(kids[node - 1][1]);
}`, body: raw`visit(1);
printf("%d %d\n", small, large);` },
    js: raw`const order = [];

function visit(node) {
  if (node === 0) return;
  const [left, right] = kids[node - 1];
  visit(left);
  order.push(a[node - 1]);
  visit(right);
}

visit(1);
const broken = [];
for (let i = 1; i < n; i++) {
  if (order[i - 1] > order[i]) broken.push(i);
}
console.log(order[broken.at(-1)], order[broken[0] - 1]);`,
  },
]);

function inorder(kids: readonly number[][]): number[] {
  const out: number[] = [], visit = (node: number) => { if (!node) return; visit(kids[node - 1][0]); out.push(node); visit(kids[node - 1][1]); };
  visit(1);
  return out;
}
/** 중위 순서로 읽은 값에서 꼭 두 곳만 정렬한 자리와 다른지 본다. */
function swapped(a: readonly number[], kids: readonly number[][]): boolean {
  const values = inorder(kids).map(node => a[node - 1]), sorted = [...values].sort((x, y) => x - y);
  return values.filter((value, i) => value !== sorted[i]).length === 2;
}
