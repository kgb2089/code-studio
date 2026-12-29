import { raw, repeat, topicSet, type InputSpec, type List, type Values } from './spec';
import { childList, fullTree, growTree, isTree, treeNote } from './treeInput';

const tree = (max: number, before: readonly List[] = []): InputSpec => ({ head: [{ name: 'n', what: '노드 수', low: 1, high: max }], lists: [...before, childList],
  extra: { note: treeNote, check: ({ lists }: Values) => isTree(lists.kids), fix: (values, random) => { values.lists.kids = growTree(values.head.n, random); } } });
const values = (what: string): List => ({ name: 'a', count: 'n', what, low: 1, high: 1000, small: [1, 9] });
// 왼쪽으로만 100칸 내려가는 트리
const vine = repeat(101, i => `${i < 100 ? i + 2 : 0} 0`, '\n');

export default topicSet('ds-binary-tree', '이진 트리', [
  {
    id: 'DS-1101', title: '열매가 달리는 가지 끝', level: '입문', tags: ['잎', '자식 수'],
    statement: '이진 트리 모양의 나무가 있습니다. 자식이 하나도 없는 노드를 잎이라고 합니다. 잎의 수와 자식이 한쪽에만 있는 노드의 수를 구하세요.',
    spec: tree(10000), shape: 'line', output: '잎의 수와 자식이 하나뿐인 노드의 수를 공백으로 구분해 출력하세요.',
    samples: [['5\n2 3\n4 0\n5 0\n0 0\n0 0', '2 2'], ['1\n0 0', '1 0']],
    hidden: [
      ['오른쪽 자식만 있는 경우', '3\n0 2\n0 3\n0 0', '1 2'],
      ['모두 두 자식을 가진 경우', '3\n3 2\n0 0\n0 0', '2 0'],
      ['왼쪽과 오른쪽이 섞인 경우', '6\n4 2\n0 3\n0 0\n5 6\n0 0\n0 0', '3 1'],
      ['한 줄로 길게 내려가는 경우', '101\n' + vine, '1 100'],
      ['노드가 아주 많은 경우', () => '10000\n' + fullTree(10000), '5000 1'],
    ],
    guide: {
      hints: ['0이 두 개 적힌 줄은 무엇을 뜻하나요?', '트리를 위에서부터 따라갈 필요가 없습니다. 노드마다 자기 줄만 보면 자식의 수를 알 수 있습니다.', '줄마다 0이 아닌 수를 셉니다. 0개면 잎을, 1개면 외자식 노드를 하나 늘립니다.'],
      method: '무엇을 구하느냐에 따라 순회가 필요 없을 때도 있습니다. 노드 하나만 보고 알 수 있는 것은 어떤 순서로 보아도 답이 같습니다.',
      walk: '4번과 5번이 잎이므로 2개입니다. 2번과 3번은 왼쪽 자식만 있으므로 역시 2개입니다.',
      cost: '노드마다 한 번만 보므로 노드 수만큼입니다.',
      python: '비교의 참과 거짓은 더할 때 1과 0으로 셉니다.',
      c: '비교한 결과는 1이나 0이므로 두 결과를 더하면 자식의 수가 됩니다.',
      traps: [[[1, 3], '왼쪽이 비었다고 잎인 것은 아닙니다. 오른쪽도 확인하세요.'], [[2], '자식이 하나뿐인 노드가 없으면 0입니다.'], [[4, 5], '모든 노드를 한 번씩 보았는지 확인하세요.']],
    },
    python: raw`leaves = single = 0
for left, right in kids:
    count = (left > 0) + (right > 0)
    if count == 0:
        leaves += 1
    elif count == 1:
        single += 1
print(leaves, single)`,
    c: raw`int leaves = 0, single = 0;
for (int i = 0; i < n; i++) {
    int count = (kids[i][0] > 0) + (kids[i][1] > 0);
    if (count == 0) {
        leaves++;
    } else if (count == 1) {
        single++;
    }
}
printf("%d %d\n", leaves, single);`,
    js: raw`let leaves = 0, single = 0;
for (const pair of kids) {
  const count = pair.filter(child => child > 0).length;
  if (count === 0) leaves++;
  else if (count === 1) single++;
}
console.log(leaves, single);`,
  },
  {
    id: 'DS-1102', title: '가장 깊은 동굴 방', level: '입문', tags: ['높이', '재귀'],
    statement: '입구인 1번 방에서 시작해 방마다 왼쪽과 오른쪽으로 내려가는 길이 하나씩 있거나 없는 동굴이 있습니다. 1번 방을 첫째 층으로 셀 때 가장 깊은 방은 몇째 층에 있나요?',
    spec: tree(10000), shape: 'one', output: '가장 깊은 층의 번호를 출력하세요.',
    samples: [['5\n2 3\n4 0\n0 0\n0 5\n0 0', '4'], ['1\n0 0', '1']],
    hidden: [
      ['오른쪽이 더 깊은 경우', '5\n2 3\n0 0\n0 4\n5 0\n0 0', '4'],
      ['두 쪽의 깊이가 같은 경우', '3\n3 2\n0 0\n0 0', '2'],
      ['번호가 섞여 있는 경우', '4\n4 0\n0 0\n0 0\n2 3', '3'],
      ['왼쪽은 짧고 오른쪽은 갈라지는 경우', '6\n2 3\n0 0\n4 5\n0 0\n0 6\n0 0', '4'],
      ['아주 깊은 경우', '101\n' + vine, '101'],
      ['방이 아주 많은 경우', () => '10000\n' + fullTree(10000), '14'],
    ],
    guide: {
      hints: ['3번 방에서 가장 깊은 곳까지는 몇 층인가요? 같은 질문을 자식에게 해 보세요.', '어떤 방에서의 깊이는 두 자식에서의 깊이 가운데 큰 것보다 하나 큽니다.', '없는 방의 깊이는 0으로 정합니다. 방의 깊이는 왼쪽과 오른쪽을 각각 구해 큰 쪽에 1을 더한 값입니다. 1번 방에서 시작합니다.'],
      method: '큰 트리의 답을 작은 두 트리의 답으로 만듭니다. 없는 방에 0을 주면 잎을 따로 다루지 않아도 됩니다.',
      walk: '1, 2, 4, 5번으로 내려가는 길이 가장 길어 4층입니다. 3번은 2층에서 끝납니다.',
      cost: '방마다 한 번씩만 들르므로 방의 수만큼입니다.',
      python: '깊이가 100을 넘지 않으므로 재귀로 풀어도 안전합니다.',
      c: '함수가 자기 자신을 부릅니다. 없는 방인지부터 확인해야 배열 밖을 읽지 않습니다.',
      traps: [[[1, 4], '왼쪽만 따라가거나 자식이 있는 쪽 하나만 보면 안 됩니다. 둘 다 구해 큰 것을 고르세요.'], [[2], '층은 방의 수로 셉니다. 길의 수로 세면 하나 작게 나옵니다.'], [[3, 5, 6], '번호가 크다고 깊은 것이 아닙니다. 자식을 따라가 세세요.']],
    },
    python: raw`def depth(node):
    if node == 0:
        return 0
    left, right = kids[node - 1]
    return 1 + max(depth(left), depth(right))


print(depth(1))`,
    c: { top: raw`int depth(int node) {
    if (node == 0) {
        return 0;
    }
    int left = depth(kids[node - 1][0]), right = depth(kids[node - 1][1]);
    return 1 + (left > right ? left : right);
}`, body: raw`printf("%d\n", depth(1));` },
    js: raw`function depth(node) {
  if (node === 0) return 0;
  const [left, right] = kids[node - 1];
  return 1 + Math.max(depth(left), depth(right));
}

console.log(depth(1));`,
  },
  {
    id: 'DS-1103', title: '세 가지 산책 순서', level: '입문', tags: ['전위', '중위', '후위'],
    statement: '나무 위의 집을 세 가지 순서로 둘러봅니다. 전위는 자기, 왼쪽, 오른쪽 순서이고, 중위는 왼쪽, 자기, 오른쪽 순서이고, 후위는 왼쪽, 오른쪽, 자기 순서입니다. 1번 집에서 시작한 세 순서를 구하세요.',
    spec: tree(1000), shape: 'lines', output: '첫 줄에 전위, 둘째 줄에 중위, 셋째 줄에 후위 순서를 각각 공백으로 구분해 출력하세요.',
    samples: [['4\n2 3\n4 0\n0 0\n0 0', '1 2 4 3\n4 2 1 3\n4 2 3 1'], ['1\n0 0', '1\n1\n1']],
    hidden: [
      ['오른쪽 자식만 있는 경우', '3\n0 2\n0 3\n0 0', '1 2 3\n1 2 3\n3 2 1'],
      ['두 층이 꽉 찬 경우', '7\n2 3\n4 5\n6 7\n0 0\n0 0\n0 0\n0 0', '1 2 4 5 3 6 7\n4 2 5 1 6 3 7\n4 5 2 6 7 3 1'],
      ['번호가 섞여 있는 경우', '5\n3 0\n0 0\n5 2\n0 0\n0 4', '1 3 5 4 2\n5 4 3 2 1\n4 5 2 3 1'],
      ['왼쪽으로만 내려가는 경우', '101\n' + vine, () => repeat(101, i => i + 1) + '\n' + repeat(101, i => 101 - i) + '\n' + repeat(101, i => 101 - i)],
    ],
    guide: {
      hints: ['세 순서에서 왼쪽은 언제나 오른쪽보다 먼저입니다. 달라지는 것은 무엇인가요?', '한 번의 산책에서 자기를 적는 때만 세 가지로 다릅니다. 처음 왔을 때, 왼쪽에서 돌아왔을 때, 오른쪽에서 돌아왔을 때입니다.', '없는 집이면 돌아갑니다. 자기를 전위 목록에 적고 왼쪽을 다녀옵니다. 중위 목록에 적고 오른쪽을 다녀옵니다. 마지막으로 후위 목록에 적습니다.'],
      method: '세 순회는 서로 다른 길이 아니라 같은 길에서 적는 때만 다릅니다. 한 번만 돌아도 세 목록을 모두 만들 수 있습니다.',
      walk: '1에서 2, 4로 내려가고 돌아와 3에 갑니다. 처음 온 때를 적으면 1 2 4 3, 가운데에 적으면 4 2 1 3, 떠날 때 적으면 4 2 3 1입니다.',
      cost: '집마다 한 번씩 들르고 세 번 적으므로 집의 수만큼입니다.',
      python: '목록 세 개를 함수 밖에 만들어 두고 함수 안에서 append하면 됩니다.',
      c: '출력 순서가 섞이지 않도록 세 배열에 담아 두었다가 차례로 출력하세요.',
      traps: [[[1], '왼쪽이 없어도 오른쪽을 들러야 합니다.'], [[2], '중위에서 자기를 적는 때는 왼쪽을 모두 마친 다음입니다.'], [[3], '번호 순서가 아니라 자식을 따라가는 순서입니다.'], [[4], '왼쪽으로만 내려가면 중위와 후위가 같아집니다.']],
    },
    python: raw`pre, mid, post = [], [], []


def visit(node):
    if node == 0:
        return
    left, right = kids[node - 1]
    pre.append(node)
    visit(left)
    mid.append(node)
    visit(right)
    post.append(node)


visit(1)
print(*pre)
print(*mid)
print(*post)`,
    c: { top: raw`int order[3][1000], count[3];  // 전위, 중위, 후위

void visit(int node) {
    if (node == 0) {
        return;
    }
    order[0][count[0]++] = node;
    visit(kids[node - 1][0]);
    order[1][count[1]++] = node;
    visit(kids[node - 1][1]);
    order[2][count[2]++] = node;
}`, body: raw`visit(1);
for (int i = 0; i < 3; i++) {
    for (int j = 0; j < n; j++) {
        printf("%s%d", j ? " " : "", order[i][j]);
    }
    printf("\n");
}` },
    js: raw`const pre = [], mid = [], post = [];

function visit(node) {
  if (node === 0) return;
  const [left, right] = kids[node - 1];
  pre.push(node);
  visit(left);
  mid.push(node);
  visit(right);
  post.push(node);
}

visit(1);
console.log(pre.join(' '));
console.log(mid.join(' '));
console.log(post.join(' '));`,
  },
  {
    id: 'DS-1104', title: '층마다 모은 도토리', level: '기초', tags: ['층 순회', '큐'],
    statement: '이진 트리의 노드마다 도토리가 있습니다. 뿌리를 첫째 층으로 하여 층마다 도토리를 모두 더하면 몇 개인지 구하세요.',
    spec: tree(10000, [values('도토리')]), shape: 'line', output: '첫째 층부터 도토리의 합을 공백으로 구분해 출력하세요.',
    samples: [['5\n3 1 4 1 5\n2 3\n4 5\n0 0\n0 0\n0 0', '3 5 6'], ['1\n8\n0 0', '8']],
    hidden: [
      ['층에 빈자리가 있는 경우', '5\n1 2 3 4 5\n2 0\n0 3\n4 5\n0 0\n0 0', '1 2 3 9'],
      ['번호가 층의 순서와 다른 경우', '4\n1 10 100 1000\n4 3\n0 0\n2 0\n0 0', '1 1100 10'],
      ['오른쪽으로만 내려가는 경우', '3\n7 8 9\n0 3\n0 0\n0 2', '7 9 8'],
      ['아주 깊은 경우', '101\n' + repeat(101, i => i + 1) + '\n' + vine, () => repeat(101, i => i + 1)],
      ['노드가 아주 많은 경우', () => '10000\n' + repeat(10000, () => 1000) + '\n' + fullTree(10000), () => repeat(13, i => 1000 * 2 ** i) + ' 1809000'],
    ],
    guide: {
      hints: ['번호만 보고 그 노드가 몇째 층인지 알 수 있나요?', '한 층의 노드를 모두 알면 그 자식들이 다음 층입니다. 층을 하나씩 만들어 보세요.', '첫 층은 뿌리 하나입니다. 층의 도토리를 더해 적고, 그 층의 노드마다 있는 자식만 모아 다음 층을 만듭니다. 다음 층이 비면 멈춥니다.'],
      method: '큐를 쓰면 먼저 들어간 위층이 모두 나온 다음에 아래층이 나옵니다. 층의 크기를 미리 세어 두면 어디까지가 한 층인지 알 수 있습니다.',
      walk: '첫 층은 3입니다. 둘째 층은 1과 4를 더해 5, 셋째 층은 1과 5를 더해 6입니다.',
      cost: '노드마다 큐에 한 번 들어가고 나오므로 노드 수만큼입니다.',
      python: '층마다 새 리스트를 만들면 큐 없이도 됩니다.',
      c: '번호를 담는 배열 하나에서 앞과 뒤의 자리만 옮기면 큐가 됩니다.',
      traps: [[[1], '층의 자리가 다 차 있지 않습니다. 두 배씩 잘라서 나누면 안 됩니다.'], [[2, 3], '번호가 층의 순서대로라는 보장이 없습니다. 자식을 따라가세요.'], [[4, 5], '마지막 층까지 적었는지, 층마다 전체를 다시 훑지 않는지 보세요.']],
    },
    python: raw`level = [1]
sums = []
while level:
    sums.append(sum(a[node - 1] for node in level))
    level = [child for node in level for child in kids[node - 1] if child]
print(*sums)`,
    c: raw`static int queue[10000];
int front = 0, back = 1;
queue[0] = 1;
while (front < back) {
    int end = back, sum = 0;  // 지금 층은 end 앞까지다
    const char *gap = front ? " " : "";
    while (front < end) {
        int node = queue[front++] - 1;
        sum += a[node];
        for (int side = 0; side < 2; side++) {
            if (kids[node][side]) {
                queue[back++] = kids[node][side];
            }
        }
    }
    printf("%s%d", gap, sum);
}
printf("\n");`,
    js: raw`let level = [1];
const sums = [];
while (level.length > 0) {
  sums.push(level.reduce((sum, node) => sum + a[node - 1], 0));
  level = level.flatMap(node => kids[node - 1].filter(child => child > 0));
}
console.log(sums.join(' '));`,
  },
  {
    id: 'DS-1105', title: '거울에 비친 나무', level: '기초', tags: ['좌우 바꾸기', '층 순회'],
    statement: '이진 트리를 거울에 비추면 모든 노드의 왼쪽 자식과 오른쪽 자식이 서로 바뀝니다. 거울에 비친 나무를 위층부터, 한 층에서는 왼쪽부터 읽은 노드의 번호를 구하세요.',
    spec: tree(10000), shape: 'line', output: '읽는 순서대로 노드의 번호를 공백으로 구분해 출력하세요.',
    samples: [['4\n2 3\n4 0\n0 0\n0 0', '1 3 2 4'], ['1\n0 0', '1']],
    hidden: [
      ['모든 층이 꽉 찬 경우', '7\n2 3\n4 5\n6 7\n0 0\n0 0\n0 0\n0 0', '1 3 2 7 6 5 4'],
      ['한쪽으로만 내려가는 경우', '3\n0 3\n0 0\n2 0', '1 3 2'],
      ['번호가 섞여 있는 경우', '5\n4 2\n3 5\n0 0\n0 0\n0 0', '1 2 4 5 3'],
      ['손자까지 바꾸어야 하는 경우', '5\n2 0\n3 4\n0 5\n0 0\n0 0', '1 2 4 3 5'],
      ['노드가 아주 많은 경우', () => '8191\n' + fullTree(8191), () => repeat(13, d => repeat(2 ** d, i => 2 ** (d + 1) - 1 - i))],
    ],
    guide: {
      hints: ['뿌리의 두 자식만 바꾸면 그 아래의 노드들도 거울처럼 되나요?', '나무를 정말로 바꾸지 않아도 됩니다. 층마다 읽는 방향을 바꾸는 것과 같습니다.', '뿌리를 큐에 넣습니다. 큐에서 하나를 꺼내 적고, 오른쪽 자식을 먼저, 왼쪽 자식을 나중에 넣는 일을 큐가 빌 때까지 되풀이합니다.'],
      method: '모든 노드에서 좌우를 바꾼 뒤 왼쪽부터 읽는 것은, 그대로 두고 오른쪽부터 읽는 것과 같습니다. 바꾸는 일과 읽는 일을 한 번에 합니다.',
      walk: '1을 적고 3, 2 순서로 넣습니다. 3은 자식이 없고 2의 자식 4가 마지막이므로 1 3 2 4입니다.',
      cost: '노드마다 큐에 한 번 들어가고 나오므로 노드 수만큼입니다.',
      python: '리스트를 앞에서부터 읽는 동안 뒤에 덧붙이면 그대로 큐가 됩니다.',
      c: '큐 배열은 노드 수만큼이면 됩니다. 넣은 순서가 그대로 답입니다.',
      traps: [[[1, 4], '뿌리만이 아니라 모든 노드에서 좌우가 바뀝니다.'], [[2], '자식이 하나뿐이어도 0은 적지 않습니다.'], [[3], '번호의 크기로 순서를 정하면 안 됩니다.'], [[5], '맨 앞을 지우며 당기면 느릴 수 있습니다.']],
    },
    python: raw`order = [1]
for node in order:  # 읽는 동안 뒤에 덧붙인다
    left, right = kids[node - 1]
    if right:
        order.append(right)
    if left:
        order.append(left)
print(*order)`,
    c: raw`static int order[10000];
int count = 1;
order[0] = 1;
for (int i = 0; i < count; i++) {
    int left = kids[order[i] - 1][0], right = kids[order[i] - 1][1];
    if (right) {
        order[count++] = right;
    }
    if (left) {
        order[count++] = left;
    }
    printf("%s%d", i ? " " : "", order[i]);
}
printf("\n");`,
    js: raw`const order = [1];
for (const node of order) { // 읽는 동안 뒤에 덧붙인다
  const [left, right] = kids[node - 1];
  if (right > 0) order.push(right);
  if (left > 0) order.push(left);
}
console.log(order.join(' '));`,
  },
  {
    id: 'DS-1106', title: '가지마다 매달린 무게', level: '기초', tags: ['서브트리', '후위 계산'],
    statement: '모빌의 장식이 이진 트리 모양으로 매달려 있습니다. 어떤 장식을 잡고 들어 올리면 그 장식과 아래에 매달린 모든 장식이 함께 들립니다. 장식마다 들리는 무게를 구하세요.',
    spec: tree(10000, [values('무게')]), shape: 'line', output: '1번 장식부터 들리는 무게를 공백으로 구분해 출력하세요.',
    samples: [['5\n2 7 1 4 3\n2 3\n4 5\n0 0\n0 0\n0 0', '17 14 1 4 3'], ['1\n6\n0 0', '6']],
    hidden: [
      ['번호가 큰 장식이 위에 있는 경우', '4\n1 2 3 4\n4 0\n0 0\n2 0\n3 0', '10 2 5 9'],
      ['한쪽으로만 매달린 경우', '3\n5 5 5\n0 2\n0 3\n0 0', '15 10 5'],
      ['양쪽이 고른 경우', '3\n1 1 1\n3 2\n0 0\n0 0', '3 1 1'],
      ['아주 길게 매달린 경우', '101\n' + repeat(101, () => 1000) + '\n' + vine, () => repeat(101, i => (101 - i) * 1000)],
      ['장식이 아주 많은 경우', () => '8191\n' + repeat(8191, () => 1) + '\n' + fullTree(8191), () => repeat(8191, i => 2 ** (13 - Math.floor(Math.log2(i + 1))) - 1)],
    ],
    guide: {
      hints: ['2번을 들면 어떤 장식들이 따라 올라오나요?', '두 자식에서 들리는 무게를 이미 안다면, 자기 무게만 더하면 됩니다.', '아래쪽부터 구해야 합니다. 왼쪽의 합과 오른쪽의 합을 먼저 구하고 자기 무게를 더해 적은 뒤, 그 값을 위로 돌려줍니다.'],
      method: '자식의 답이 먼저 있어야 하므로 후위 순서로 계산합니다. 위에서부터 장식마다 따로 더하면 아래쪽을 여러 번 다시 더하게 됩니다.',
      walk: '4번과 5번은 4와 3, 2번은 7에 둘을 더해 14, 3번은 1, 1번은 모두 더해 17입니다.',
      cost: '장식마다 한 번씩만 계산하므로 장식 수만큼입니다.',
      python: '함수가 합을 돌려주면서 목록에도 적게 하면 한 번에 끝납니다.',
      c: '합을 담을 배열을 함수 밖에 두면 재귀 함수에서 바로 적을 수 있습니다.',
      traps: [[[1], '번호가 큰 것부터 계산하면 자식이 먼저라는 보장이 없습니다. 자식을 따라가세요.'], [[2, 3], '손자까지 모두 더해야 합니다. 잎에서는 자기 무게만 답합니다.'], [[4, 5], '장식마다 아래를 새로 모두 더하면 같은 계산을 되풀이합니다.']],
    },
    python: raw`total = [0] * n


def lift(node):
    if node == 0:
        return 0
    left, right = kids[node - 1]
    total[node - 1] = a[node - 1] + lift(left) + lift(right)
    return total[node - 1]


lift(1)
print(*total)`,
    c: { top: raw`int total[10000];

int lift(int node) {
    if (node == 0) {
        return 0;
    }
    total[node - 1] = a[node - 1] + lift(kids[node - 1][0]) + lift(kids[node - 1][1]);
    return total[node - 1];
}`, body: raw`lift(1);
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", total[i]);
}
printf("\n");` },
    js: raw`const total = Array(n).fill(0);

function lift(node) {
  if (node === 0) return 0;
  const [left, right] = kids[node - 1];
  total[node - 1] = a[node - 1] + lift(left) + lift(right);
  return total[node - 1];
}

lift(1);
console.log(total.join(' '));`,
  },
  {
    id: 'DS-1107', title: '두 갈래가 만나는 곳', level: '기초', tags: ['공통 조상', '부모 따라가기'],
    statement: '강물이 이진 트리 모양으로 갈라져 흐릅니다. 두 지점에서 각각 물길을 거슬러 1번 샘까지 올라갈 때, 두 길이 처음으로 만나는 지점을 구하세요. 한 지점이 다른 지점의 길 위에 있으면 그 지점이 만나는 곳입니다.',
    spec: { head: [{ name: 'n', what: '지점 수', low: 1, high: 5000 }, { name: 'q', what: '질문 수', low: 1, high: 5000 }], lists: [childList, { name: 'asks', count: 'q', what: '', cols: [{ what: '한 지점', low: 1, high: 'n' }, { what: '다른 지점', low: 1, high: 'n' }] }],
      extra: { note: '앞의 N줄에서 ' + treeNote, check: ({ lists }) => isTree(lists.kids), fix: (all, random) => { all.lists.kids = growTree(all.head.n, random); } } }, shape: 'lines',
    output: '질문마다 만나는 지점의 번호를 한 줄에 하나씩 출력하세요.',
    samples: [['5 2\n2 3\n4 5\n0 0\n0 0\n0 0\n4 5\n4 3', '2\n1'], ['3 1\n2 3\n0 0\n0 0\n3 2', '1']],
    hidden: [
      ['한 지점이 다른 지점의 위에 있는 경우', '4 2\n2 0\n3 4\n0 0\n0 0\n3 2\n2 4', '2\n2'],
      ['같은 지점을 묻는 경우', '2 2\n0 2\n0 0\n2 2\n1 1', '2\n1'],
      ['깊이가 많이 다른 경우', '6 2\n2 6\n3 0\n4 0\n5 0\n0 0\n0 0\n5 6\n5 3', '1\n3'],
      ['번호가 섞여 있는 경우', '5 1\n4 0\n0 0\n0 0\n5 2\n3 0\n3 2', '4'],
      ['질문이 아주 많은 경우', () => '4095 5000\n' + fullTree(4095) + '\n' + repeat(5000, i => `${2048 + i % 2047} ${2049 + i % 2047}`, '\n'), () => repeat(5000, i => { let one = 2048 + i % 2047, other = one + 1; while (one !== other) { one >>= 1; other >>= 1; } return one; }, '\n')],
    ],
    guide: {
      hints: ['자식의 번호만 적혀 있습니다. 위로 올라가려면 무엇을 먼저 만들어야 할까요?', '한 지점에서 샘까지의 길에 표시해 두고, 다른 지점에서 올라가다가 처음 만난 표시가 답입니다.', '지점마다 부모를 적습니다. 첫 지점부터 부모를 따라가며 자기까지 모두 표시합니다. 둘째 지점에서 시작해 표시된 곳을 만날 때까지 부모로 올라갑니다.'],
      method: '두 지점의 깊이가 달라도 한쪽 길을 모두 적어 두면 맞추지 않아도 됩니다. 자기 자신도 길에 들어간다는 것만 잊지 마세요.',
      walk: '4번과 5번은 바로 위의 2번에서 만납니다. 4번은 2번과 1번을 지나고 3번은 1번으로 가므로 1번에서 만납니다.',
      cost: '질문마다 많아야 두 지점의 깊이만큼 올라갑니다. 깊이는 100을 넘지 않습니다.',
      python: '길을 집합에 담으면 있는지를 바로 확인할 수 있습니다.',
      c: '질문마다 표시를 모두 지우지 말고, 표시에 질문의 번호를 적으면 지울 필요가 없습니다.',
      traps: [[[1, 2], '자기 자신도 길 위에 있습니다. 부모부터 표시하지 마세요.'], [[3], '두 지점을 한 칸씩 같이 올리면 깊이가 다를 때 엇갈립니다.'], [[4], '번호가 작은 쪽이 위라고 짐작하면 안 됩니다.'], [[5], '질문마다 트리 전체를 뒤지면 시간이 모자랍니다.']],
    },
    python: raw`parent = [0] * (n + 1)
for i, pair in enumerate(kids, 1):
    for child in pair:
        parent[child] = i
for one, other in asks:
    road = set()
    while one:
        road.add(one)
        one = parent[one]
    while other not in road:
        other = parent[other]
    print(other)`,
    c: raw`static int parent[5001], road[5001];
for (int i = 0; i < n; i++) {
    parent[kids[i][0]] = i + 1;
    parent[kids[i][1]] = i + 1;
}
parent[1] = 0;
for (int i = 0; i < q; i++) {
    int one = asks[i][0], other = asks[i][1];
    while (one) {
        road[one] = i + 1;  // 몇 번째 질문의 길인지 적는다
        one = parent[one];
    }
    while (road[other] != i + 1) {
        other = parent[other];
    }
    printf("%d\n", other);
}`,
    js: raw`const parent = Array(n + 1).fill(0);
kids.forEach((pair, i) => {
  for (const child of pair) parent[child] = i + 1;
});
const answers = asks.map(([one, other]) => {
  const road = new Set();
  for (let node = one; node !== 0; node = parent[node]) road.add(node);
  let node = other;
  while (!road.has(node)) node = parent[node];
  return node;
});
console.log(answers.join('\n'));`,
  },
  {
    id: 'DS-1108', title: '가장 먼 두 전망대', level: '중급', tags: ['지름', '깊이 돌려주기'],
    statement: '전망대들이 이진 트리 모양의 길로 이어져 있습니다. 두 전망대를 잇는 길은 하나뿐입니다. 가장 멀리 떨어진 두 전망대 사이에는 길이 몇 개 있나요?',
    spec: tree(10000), shape: 'one', output: '가장 먼 두 전망대 사이에 있는 길의 수를 출력하세요.',
    samples: [['5\n2 3\n4 5\n0 0\n0 0\n0 0', '3'], ['1\n0 0', '0']],
    hidden: [
      ['뿌리를 지나지 않는 경우', '7\n2 0\n3 5\n4 0\n0 0\n6 0\n7 0\n0 0', '5'],
      ['한 줄로만 이어진 경우', '3\n0 2\n3 0\n0 0', '2'],
      ['뿌리의 두 쪽이 모두 긴 경우', '5\n2 3\n4 0\n0 5\n0 0\n0 0', '4'],
      ['깊은 곳에서 갈라지는 경우', '8\n0 2\n0 3\n4 5\n6 0\n7 0\n0 0\n8 0\n0 0', '5'],
      ['전망대가 아주 많은 경우', () => '8191\n' + fullTree(8191), '24'],
    ],
    guide: {
      hints: ['가장 긴 길에서 가장 위에 있는 전망대는 꼭 1번일까요?', '어떤 전망대를 가장 위로 하는 긴 길은 왼쪽으로 가장 깊이 내려간 것과 오른쪽으로 가장 깊이 내려간 것을 이은 것입니다.', '노드마다 두 쪽의 깊이를 구합니다. 둘을 더한 값이 지금까지의 답보다 크면 바꿉니다. 위로는 둘 가운데 큰 것에 1을 더해 돌려줍니다.'],
      method: '위로 돌려주는 값과 답으로 견주는 값이 다릅니다. 위로는 한쪽 길만 이어질 수 있고, 답은 두 쪽을 이은 길입니다.',
      walk: '4번에서 2번과 1번을 지나 3번까지 길이 3개입니다. 2번을 가장 위로 하면 2개뿐입니다.',
      cost: '노드마다 한 번만 들르므로 노드 수만큼입니다.',
      python: '함수 안에서 바깥의 답을 고치려면 리스트에 담거나 nonlocal과 global을 알아야 합니다. 노드마다의 값을 모아 두고 max를 구해도 됩니다.',
      c: '답을 함수 밖의 변수에 두고, 함수는 깊이만 돌려주게 하세요.',
      traps: [[[1, 4], '가장 긴 길이 뿌리를 지나지 않을 수 있습니다. 모든 노드에서 견주세요.'], [[2], '한쪽이 비어 있으면 그쪽의 깊이는 0입니다.'], [[3], '길의 수를 묻습니다. 전망대의 수로 세면 하나 많습니다.'], [[5], '두 곳씩 모두 짝지어 보면 시간이 모자랍니다.']],
    },
    python: raw`longest = [0]  # 함수 안에서 고칠 수 있도록 리스트에 담는다


def depth(node):
    if node == 0:
        return 0
    left, right = map(depth, kids[node - 1])
    longest[0] = max(longest[0], left + right)
    return 1 + max(left, right)


depth(1)
print(longest[0])`,
    c: { top: raw`int longest = 0;

int depth(int node) {
    if (node == 0) {
        return 0;
    }
    int left = depth(kids[node - 1][0]), right = depth(kids[node - 1][1]);
    if (left + right > longest) {
        longest = left + right;
    }
    return 1 + (left > right ? left : right);
}`, body: raw`depth(1);
printf("%d\n", longest);` },
    js: raw`let longest = 0;

function depth(node) {
  if (node === 0) return 0;
  const [left, right] = kids[node - 1].map(depth);
  longest = Math.max(longest, left + right);
  return 1 + Math.max(left, right);
}

depth(1);
console.log(longest);`,
  },
  {
    id: 'DS-1109', title: '두 장의 쪽지로 되살린 나무', level: '중급', tags: ['전위와 중위', '되살리기'],
    statement: '이진 트리의 그림은 사라지고 전위 순서와 중위 순서를 적은 쪽지 두 장만 남았습니다. 노드에는 1번부터 N번까지의 번호가 하나씩 있습니다. 원래 나무를 되살려 후위 순서를 구하세요.',
    spec: { head: [{ name: 'n', what: '노드 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '전위', low: 1, high: 'n', order: '서로 다름' }, { name: 'b', count: 'n', what: '중위', low: 1, high: 'n', order: '서로 다름' }],
      extra: { note: '두 순서는 같은 나무에서 나온 것이고, 뿌리에서 가장 깊은 노드까지는 100칸을 넘지 않습니다.', check: ({ lists }) => rebuilt(lists.a[0], lists.b[0]) !== undefined,
        fix: ({ head, lists }, random) => { const kids = growTree(head.n, random), pre: number[] = [], mid: number[] = []; const names = [...lists.a[0]]; const visit = (node: number) => { if (!node) return; pre.push(names[node - 1]); visit(kids[node - 1][0]); mid.push(names[node - 1]); visit(kids[node - 1][1]); }; visit(1); lists.a = [pre]; lists.b = [mid]; } } }, shape: 'line',
    output: '후위 순서를 공백으로 구분해 출력하세요.',
    samples: [['5\n1 2 4 5 3\n4 2 5 1 3', '4 5 2 3 1'], ['1\n1\n1', '1']],
    hidden: [
      ['오른쪽이 큰 경우', '5\n1 2 3 4 5\n2 1 4 3 5', '2 4 5 3 1'],
      ['왼쪽으로만 이어진 경우', '4\n1 2 3 4\n4 3 2 1', '4 3 2 1'],
      ['오른쪽으로만 이어진 경우', '4\n1 2 3 4\n1 2 3 4', '4 3 2 1'],
      ['뿌리가 1번이 아닌 경우', '6\n4 2 6 1 5 3\n6 2 4 5 1 3', '6 2 5 3 1 4'],
      ['노드가 많은 경우', () => { const order = (kind: number) => { const out: number[] = []; const visit = (node: number) => { if (node > 1000) return; if (!kind) out.push(node); visit(node * 2); if (kind === 1) out.push(node); visit(node * 2 + 1); }; visit(1); return out.join(' '); }; return `1000\n${order(0)}\n${order(1)}`; }, () => { const out: number[] = []; const visit = (node: number) => { if (node > 1000) return; visit(node * 2); visit(node * 2 + 1); out.push(node); }; visit(1); return out.join(' '); }],
    ],
    guide: {
      hints: ['전위 순서의 첫 번호는 언제나 무엇인가요?', '그 번호를 중위 순서에서 찾으면, 왼쪽에 있는 것들이 왼쪽 트리이고 오른쪽에 있는 것들이 오른쪽 트리입니다.', '전위의 첫 번호를 뿌리로 정하고 중위에서 자리를 찾습니다. 왼쪽 트리의 크기만큼 전위를 나눕니다. 왼쪽과 오른쪽을 같은 방법으로 풀고 마지막에 뿌리를 적습니다.'],
      method: '전위는 누가 뿌리인지를, 중위는 무엇이 왼쪽인지를 알려 줍니다. 둘이 합쳐져야 모양이 하나로 정해집니다.',
      walk: '뿌리는 1이고 왼쪽은 4 2 5, 오른쪽은 3입니다. 왼쪽을 풀면 4 5 2, 이어서 3과 1을 적습니다.',
      cost: '중위의 자리를 미리 적어 두면 노드마다 한 번에 찾으므로 노드 수만큼입니다.',
      python: '리스트를 잘라 가며 재귀하면 짧습니다. 자르는 데도 시간이 드니 큰 입력에서는 자리 번호만 넘기는 것이 좋습니다.',
      c: '전위의 시작 자리, 중위의 시작 자리, 크기 세 가지를 함수에 넘깁니다.',
      traps: [[[1, 4], '왼쪽 트리의 크기는 중위에서 이 부분이 시작된 자리부터 세어야 합니다.'], [[2, 3], '한쪽이 비어 있으면 크기가 0입니다. 그때 멈추는지 확인하세요.'], [[5], '자리를 매번 처음부터 찾으면 느려집니다.']],
    },
    python: raw`place = {node: i for i, node in enumerate(b)}  # 중위에서의 자리
post = []


def build(pre, mid, size):
    if size == 0:
        return
    root = a[pre]
    left = place[root] - mid  # 왼쪽 트리의 크기
    build(pre + 1, mid, left)
    build(pre + 1 + left, mid + left + 1, size - left - 1)
    post.append(root)


build(0, 0, n)
print(*post)`,
    c: { top: raw`int place[1001];  // 중위에서의 자리

void build(int pre, int mid, int size) {
    if (size == 0) {
        return;
    }
    int root = a[pre], left = place[root] - mid;  // 왼쪽 트리의 크기
    build(pre + 1, mid, left);
    build(pre + 1 + left, mid + left + 1, size - left - 1);
    printf("%d%s", root, root == a[0] ? "\n" : " ");
}`, body: raw`for (int i = 0; i < n; i++) {
    place[b[i]] = i;
}
build(0, 0, n);` },
    js: raw`const place = new Map(b.map((node, i) => [node, i])); // 중위에서의 자리
const post = [];

function build(pre, mid, size) {
  if (size === 0) return;
  const root = a[pre];
  const left = place.get(root) - mid; // 왼쪽 트리의 크기
  build(pre + 1, mid, left);
  build(pre + 1 + left, mid + left + 1, size - left - 1);
  post.push(root);
}

build(0, 0, n);
console.log(post.join(' '));`,
  },
  {
    id: 'DS-1110', title: '나란히 켤 수 없는 등불', level: '중급', tags: ['트리 DP', '고르기'],
    statement: '이진 트리 모양의 장식에 등불이 달려 있고 등불마다 밝기가 있습니다. 바로 이어진 위아래의 두 등불은 함께 켤 수 없습니다. 켠 등불의 밝기를 모두 더한 값이 가장 크게 하세요.',
    spec: tree(10000, [values('밝기')]), shape: 'one', output: '밝기의 합 가운데 가장 큰 값을 출력하세요.',
    samples: [['5\n3 4 5 1 3\n2 3\n4 5\n0 0\n0 0\n0 0', '9'], ['1\n7\n0 0', '7']],
    hidden: [
      ['두 층을 건너뛰는 것이 나은 경우', '4\n9 1 1 9\n2 0\n3 0\n4 0\n0 0', '18'],
      ['가지마다 다르게 고르는 경우', '5\n1 9 2 3 8\n2 3\n4 0\n0 5\n0 0\n0 0', '17'],
      ['뿌리를 켜는 것이 나은 경우', '3\n10 4 5\n2 3\n0 0\n0 0', '10'],
      ['번호가 섞여 있는 경우', '4\n5 6 7 8\n4 0\n0 0\n0 0\n3 2', '18'],
      ['등불이 아주 많은 경우', () => '8191\n' + repeat(8191, () => 1) + '\n' + fullTree(8191), '5461'],
    ],
    guide: {
      hints: ['뿌리를 켜면 두 자식은 켤 수 없습니다. 끄면 두 자식은 어떻게 해도 되나요?', '노드마다 답을 두 개씩 구하세요. 자기를 켰을 때의 가장 큰 합과 껐을 때의 가장 큰 합입니다.', '켰을 때는 자기 밝기에 두 자식을 껐을 때의 값을 더합니다. 껐을 때는 자식마다 켰을 때와 껐을 때 가운데 큰 것을 더합니다. 뿌리의 두 값 가운데 큰 것이 답입니다.'],
      method: '위로 알려 줄 것은 자기를 켰는지에 따른 두 값뿐입니다. 아래쪽에서 어떤 등불을 골랐는지는 몰라도 됩니다.',
      walk: '4와 5를 켜면 9입니다. 3과 1, 3을 켜면 7이므로 9가 가장 큽니다.',
      cost: '노드마다 한 번씩 두 값을 구하므로 노드 수만큼입니다.',
      python: '함수가 두 값을 묶어서 돌려주게 하면 됩니다.',
      c: '두 값을 노드 번호로 찾는 배열 두 개에 적어 두면 돌려줄 필요가 없습니다.',
      traps: [[[1, 2], '한 층씩 번갈아 고르는 것이 언제나 가장 크지는 않습니다.'], [[3], '뿌리를 켠 때와 끈 때를 모두 견주세요.'], [[4], '번호가 아니라 이어진 모양을 따라가세요.'], [[5], '손자까지 다시 내려가 계산하면 같은 노드를 여러 번 풀게 됩니다.']],
    },
    python: raw`def best(node):  # 켰을 때, 껐을 때
    if node == 0:
        return 0, 0
    left, right = map(best, kids[node - 1])
    return a[node - 1] + left[1] + right[1], max(left) + max(right)


print(max(best(1)))`,
    c: { top: raw`int on[10001], off[10001];  // 켰을 때, 껐을 때. 0번은 없는 등불

int larger(int one, int other) {
    return one > other ? one : other;
}

void solve(int node) {
    if (node == 0) {
        return;
    }
    int left = kids[node - 1][0], right = kids[node - 1][1];
    solve(left);
    solve(right);
    on[node] = a[node - 1] + off[left] + off[right];
    off[node] = larger(on[left], off[left]) + larger(on[right], off[right]);
}`, body: raw`solve(1);
printf("%d\n", larger(on[1], off[1]));` },
    js: raw`function best(node) { // 켰을 때와 껐을 때
  if (node === 0) return [0, 0];
  const [left, right] = kids[node - 1].map(best);
  return [a[node - 1] + left[1] + right[1], Math.max(...left) + Math.max(...right)];
}

console.log(Math.max(...best(1)));`,
  },
]);

/** 전위와 중위가 같은 나무에서 나왔고 너무 깊지 않으면 후위 순서다. */
function rebuilt(pre: readonly number[], mid: readonly number[]): number[] | undefined {
  const place = new Map(mid.map((node, i) => [node, i])), post: number[] = [];
  const build = (from: number, start: number, size: number, depth: number): boolean => {
    if (!size) return true;
    const left = place.get(pre[from])! - start;
    if (depth > 100 || left < 0 || left >= size) return false;
    if (!build(from + 1, start, left, depth + 1) || !build(from + 1 + left, start + left + 1, size - left - 1, depth + 1)) return false;
    return post.push(pre[from]) > 0;
  };
  return build(0, 0, pre.length, 0) ? post : undefined;
}
