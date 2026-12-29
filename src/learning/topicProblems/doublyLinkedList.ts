import { dlist } from '../jsParts';
import { raw, repeat, topicSet, type InputSpec } from './spec';

const pyNode = raw`class Node:
    def __init__(self, value):
        self.value = value
        self.prev = self.next = None


def link(left, right):  # 양쪽 화살표를 함께 잇는다
    left.next = right
    right.prev = left`;
const cNode = raw`struct Node {
    int value;
    struct Node *prev, *next;
};

struct Node *make(int value) {
    struct Node *node = calloc(1, sizeof *node);
    if (node == NULL) {
        exit(1);
    }
    node->value = value;
    return node;
}

// 양쪽 화살표를 함께 잇는다
void join(struct Node *left, struct Node *right) {
    left->next = right;
    right->prev = left;
}`;
// 양 끝에 빈 노드를 두면 첫 칸과 마지막 칸을 따로 다루지 않아도 된다.
const pyBuild = raw`head, tail = Node(0), Node(0)  # 양 끝의 빈 노드
link(head, tail)
for value in a:
    node = Node(value)
    link(tail.prev, node)
    link(node, tail)
`;
const cBuild = raw`struct Node head = {0, NULL, NULL}, tail = {0, NULL, NULL};  // 양 끝의 빈 노드
join(&head, &tail);
for (int i = 0; i < n; i++) {
    struct Node *node = make(a[i]);
    join(tail.prev, node);
    join(node, &tail);
}
`;
const cFree = raw`
while (head.next != &tail) {
    struct Node *node = head.next;
    join(&head, node->next);
    free(node);
}`;
const list = (count: string, what: string, max = 1000, small?: readonly [number, number]): InputSpec =>
  ({ head: [{ name: 'n', what: count, low: 1, high: max }], lists: [{ name: 'a', count: 'n', what, low: 1, high: 10000, small }] });
const moves = (max: number): InputSpec => ({ head: [{ name: 'm', what: '명령 수', low: 1, high: max }],
  lists: [{ name: 'orders', count: 'm', what: '', cols: [{ what: '종류', low: 1, high: 3 }, { what: '값', low: 1, high: 1000, small: [1, 3] }] }],
  // 새로 간 뒤 되짚는 경우가 자주 나오게 한다.
  extra: { fix: ({ lists }, { chance }) => { lists.orders.forEach((row, i) => { if (chance(0.7)) row[0] = [1, 1, 2, 1, 3][i % 5]; }); } } });

export default topicSet('ds-doubly-linked-list', '이중 연결 리스트', [
  {
    id: 'DS-0401', title: '양 끝에서 악수하기', level: '입문', tags: ['양방향', '두 자리'],
    statement: '한 줄로 선 사람들이 맨 앞과 맨 뒤, 그 안쪽 두 사람, 또 그 안쪽 순서로 짝을 지어 악수합니다. 짝마다 두 사람 번호의 합을 구하세요. 가운데에 한 사람이 남으면 그 사람의 번호를 그대로 적습니다.',
    spec: list('사람 수', '번호'), shape: 'line', output: '바깥쪽 짝부터 합을 공백으로 구분해 출력하세요.',
    samples: [['5\n1 2 3 4 5', '6 6 3'], ['2\n7 3', '10']],
    hidden: [
      ['한 사람뿐인 경우', '1\n9', '9'],
      ['사람 수가 짝수인 경우', '6\n1 10 100 1000 20 3', '4 30 1100'],
      ['세 사람인 경우', '3\n5 5 5', '10 5'],
      ['가장 긴 줄', () => '1000\n' + repeat(1000, i => i + 1), () => repeat(500, () => 1001)],
    ],
    guide: {
      hints: ['맨 앞과 맨 뒤에 손가락을 하나씩 올려 보세요.', '앞의 손가락은 next로, 뒤의 손가락은 prev로 한 칸씩 안쪽으로 옵니다. 두 방향으로 갈 수 있어 가능한 일입니다.', '두 손가락이 다른 칸에 있는 동안 합을 적고 함께 옮깁니다. 같은 칸에서 만나면 그 번호만 적고, 엇갈리면 끝냅니다.'],
      method: '한 방향 연결 리스트라면 맨 뒤에서 앞으로 올 수 없어 줄을 뒤집거나 따로 담아야 합니다. 끝나는 경우가 두 가지라는 점이 중요합니다. 홀수면 한 칸에서 만나고 짝수면 서로 지나칩니다.',
      walk: '1과 5가 만나 6, 2와 4가 만나 6입니다. 가운데 3은 혼자 남아 3입니다.',
      cost: '손가락 두 개가 줄을 절반씩 지나가므로 길이에 비례합니다.',
      python: '두 자리가 같은 노드인지는 is로 확인합니다. 값이 같은 다른 노드와 헷갈리지 않습니다.',
      c: '포인터끼리 ==로 견주면 같은 노드인지 알 수 있습니다. 값을 견주면 안 됩니다.',
      traps: [[[1, 3], '가운데 한 사람의 번호를 두 번 더하지 않는지 확인하세요.'], [[2, 4], '짝수일 때 두 자리가 엇갈린 뒤에도 계속 가면 같은 짝을 다시 셉니다.']],
    },
    python: { top: pyNode, body: pyBuild + raw`left, right = head.next, tail.prev
sums = []
while True:
    if left is right:
        sums.append(left.value)  # 가운데에 한 사람이 남았다
        break
    sums.append(left.value + right.value)
    if left.next is right:
        break
    left, right = left.next, right.prev
print(*sums)` },
    c: { top: cNode, body: cBuild + raw`struct Node *left = head.next, *right = tail.prev;
while (left != right) {
    printf("%d", left->value + right->value);
    if (left->next == right) {
        printf("\n");
        break;
    }
    printf(" ");
    left = left->next;
    right = right->prev;
}
if (left == right) {
    printf("%d\n", left->value);  // 가운데에 한 사람이 남았다
}` + cFree },
    js: { top: dlist, body: raw`const { head, tail } = build(a);
let left = head.next, right = tail.prev;
const sums = [];
while (true) {
  if (left === right) {
    sums.push(left.value); // 가운데에 한 사람이 남았다
    break;
  }
  sums.push(left.value + right.value);
  if (left.next === right) break;
  left = left.next;
  right = right.prev;
}
console.log(sums.join(' '));` },
  },
  {
    id: 'DS-0402', title: '책장 앞의 사다리', level: '입문', tags: ['앞뒤 이동', '경계'],
    statement: '책이 한 줄로 꽂힌 책장에서 사다리가 첫 번째 책 앞에 있습니다. 양수 D는 오른쪽으로 D권, 음수는 왼쪽으로 그만큼 옮기라는 뜻입니다. 끝에 닿으면 더 가지 않고 멈춥니다. 모두 옮긴 뒤 앞에 있는 책은 무엇인가요?',
    spec: { head: [{ name: 'n', what: '책 수', low: 1, high: 1000 }, { name: 'm', what: '이동 횟수', low: 1, high: 1000 }],
      lists: [{ name: 'a', count: 'n', what: '책 번호', low: 1, high: 10000 }, { name: 'moves', count: 'm', what: '이동', low: -1000, high: 1000, small: [-4, 5] }] }, shape: 'one',
    output: '마지막에 앞에 있는 책의 번호를 출력하세요.',
    samples: [['5 3\n11 22 33 44 55\n3 -1 1', '44'], ['3 2\n7 8 9\n-2 1', '8']],
    hidden: [
      ['오른쪽 끝을 넘으려는 경우', '3 2\n1 2 3\n10 -1', '2'],
      ['왼쪽 끝을 넘으려는 경우', '4 3\n5 6 7 8\n2 -9 1', '6'],
      ['움직이지 않는 이동이 있는 경우', '3 3\n4 5 6\n0 2 0', '6'],
      ['책이 한 권인 경우', '1 2\n9\n5 -5', '9'],
      ['끝에서 끝으로 되풀이하는 큰 입력', () => '1000 1000\n' + repeat(1000, i => i + 1) + '\n' + repeat(1000, i => i % 2 ? -1000 : 1000), '1'],
    ],
    guide: {
      hints: ['한 권씩 옮기면서 다음 책이 있는지 먼저 확인해 보세요.', '끝에 닿았을 때 멈추는 것이 핵심입니다. 이동을 모두 더한 뒤 한 번에 계산하면 중간에 멈춘 일을 놓칩니다.', '이동마다 방향을 정하고 그만큼 한 권씩 옮깁니다. 다음 책이 없으면 그 이동은 거기서 끝냅니다. 모두 마친 자리의 번호가 답입니다.'],
      method: '이동 하나를 마칠 때마다 자리가 끝 안쪽에 있어야 합니다. 번호로 계산한다면 이동할 때마다 0과 N−1 사이로 맞춥니다. 양방향 연결을 쓰면 prev가 없거나 next가 없는 곳이 바로 끝입니다.',
      walk: '3권 가서 44, 한 권 돌아와 33, 다시 한 권 가서 44입니다.',
      cost: '한 번에 많아야 책장 길이만큼 움직이므로 N × M보다 많지 않습니다.',
      python: 'min과 max로 자리를 끝 안쪽에 맞추면 한 번에 옮길 수도 있습니다.',
      c: '한 권씩 옮길 때 다음 노드가 끝의 빈 노드인지 확인하면 멈출 곳을 알 수 있습니다.',
      traps: [[[1, 2, 5], '이동을 모두 더해 한꺼번에 계산하면 끝에서 멈춘 만큼 어긋납니다.'], [[3], '0이면 제자리에 그대로 있습니다.'], [[4], '한 권뿐이면 어느 쪽으로도 움직이지 못합니다.']],
    },
    python: { top: pyNode, body: pyBuild + raw`now = head.next
for move in moves:
    for _ in range(abs(move)):
        beside = now.next if move > 0 else now.prev
        if beside is head or beside is tail:
            break  # 끝에 닿았다
        now = beside
print(now.value)` },
    c: { top: cNode, body: cBuild + raw`struct Node *now = head.next;
for (int i = 0; i < m; i++) {
    for (int step = 0; step < abs(moves[i]); step++) {
        struct Node *beside = moves[i] > 0 ? now->next : now->prev;
        if (beside == &head || beside == &tail) {
            break;  // 끝에 닿았다
        }
        now = beside;
    }
}
printf("%d\n", now->value);` + cFree },
    js: { top: dlist, body: raw`const { head, tail } = build(a);
let now = head.next;
for (const move of moves) {
  for (let i = 0; i < Math.abs(move); i++) {
    const beside = move > 0 ? now.next : now.prev;
    if (beside === head || beside === tail) break; // 끝에 닿았다
    now = beside;
  }
}
console.log(now.value);` },
  },
  {
    id: 'DS-0403', title: '상한 귤 골라내고 되돌아오기', level: '입문', tags: ['삭제', '거꾸로 순회'],
    statement: '귤이 한 줄로 놓여 있습니다. 번호가 X인 귤은 상했으므로 모두 골라냅니다. 끝까지 간 다음 남은 귤을 뒤에서부터 앞으로 오며 확인합니다.',
    spec: { head: [{ name: 'n', what: '귤의 수', low: 1, high: 1000 }, { name: 'x', what: '상한 번호', low: 1, high: 100, small: [1, 3] }], lists: [{ name: 'a', count: 'n', what: '귤의 번호', low: 1, high: 100, small: [1, 4] }] }, shape: 'line',
    output: '남은 귤의 번호를 맨 뒤부터 공백으로 구분해 출력하세요. 남은 것이 없으면 0을 출력하세요.',
    samples: [['6 3\n3 1 3 4 5 3', '5 4 1'], ['2 9\n1 2', '2 1']],
    hidden: [
      ['모두 상한 경우', '3 2\n2 2 2', '0'],
      ['상한 귤이 이어진 경우', '5 7\n1 7 7 7 2', '2 1'],
      ['맨 앞과 맨 뒤가 상한 경우', '4 5\n5 1 2 5', '2 1'],
      ['귤이 하나인 경우', '1 1\n1', '0'],
      ['하나 걸러 상한 긴 줄', () => '1000 1\n' + repeat(1000, i => i % 2 ? 1 : 2), () => repeat(500, () => 2)],
    ],
    guide: {
      hints: ['귤 하나를 빼면 화살표 두 개를 고쳐야 합니다. 어느 둘일까요?', '앞 귤의 next와 뒤 귤의 prev입니다. 빼낼 귤이 양옆을 알고 있으므로 처음부터 찾을 필요가 없습니다.', '앞에서부터 보며 번호가 X이면 양옆을 서로 잇습니다. 끝까지 간 뒤 맨 뒤에서 prev를 따라 출력합니다.'],
      method: 'next만 고치면 앞으로 갈 때는 맞아 보이지만 뒤로 올 때 빼낸 귤이 다시 나타납니다. 거꾸로 출력해 보면 두 화살표를 모두 고쳤는지 알 수 있습니다. 양 끝에 빈 노드를 두면 맨 앞과 맨 뒤도 같은 방법으로 뺍니다.',
      walk: '3을 세 번 빼면 1, 4, 5가 남습니다. 뒤에서부터 오면 5 4 1입니다.',
      cost: '앞으로 한 번, 뒤로 한 번 지나가므로 귤의 수에 비례합니다.',
      python: '빼낸 뒤에도 그 노드의 next는 남아 있어 이어서 다음으로 갈 수 있습니다.',
      c: 'free하기 전에 다음 노드를 옮겨 두지 않으면 돌려준 자리를 읽게 됩니다.',
      traps: [[[1, 4], '모두 빼면 0을 출력합니다. 빈 줄을 그대로 두지 마세요.'], [[2], '이어진 귤을 하나 뺀 뒤 다음 것을 건너뛰지 않는지 보세요.'], [[3], '맨 앞이나 맨 뒤를 뺄 때도 양쪽 연결이 맞는지 확인하세요.'], [[5], '번호가 X인 것은 하나가 아니라 모두 뺍니다.']],
    },
    python: { top: pyNode, body: pyBuild + raw`node = head.next
while node is not tail:
    if node.value == x:
        link(node.prev, node.next)  # 양옆을 서로 잇는다
    node = node.next
left = []
node = tail.prev
while node is not head:
    left.append(node.value)
    node = node.prev
print(*left if left else [0])` },
    c: { top: cNode, body: cBuild + raw`struct Node *node = head.next;
while (node != &tail) {
    struct Node *next = node->next;
    if (node->value == x) {
        join(node->prev, next);  // 양옆을 서로 잇는다
        free(node);
    }
    node = next;
}
if (tail.prev == &head) {
    printf("0");
}
for (node = tail.prev; node != &head; node = node->prev) {
    printf("%s%d", node == tail.prev ? "" : " ", node->value);
}
printf("\n");` + cFree },
    js: { top: dlist, body: raw`const { head, tail } = build(a);
for (let node = head.next; node !== tail; node = node.next) {
  if (node.value === x) link(node.prev, node.next); // 양옆을 서로 잇는다
}
const left = [];
for (let node = tail.prev; node !== head; node = node.prev) left.push(node.value);
console.log(left.length > 0 ? left.join(' ') : 0);` },
  },
  {
    id: 'DS-0404', title: '되짚어 가는 산책로', level: '기초', tags: ['방문 기록', '뒤로와 앞으로'],
    statement: '산책을 0번 정자에서 시작합니다. 종류 1은 값에 적힌 정자로 새로 갑니다. 이때 앞으로 가기 기록은 사라집니다. 종류 2는 값만큼 뒤로, 종류 3은 값만큼 앞으로 되짚어 갑니다. 갈 수 있는 만큼만 갑니다.',
    spec: moves(1000), shape: 'lines', output: '명령을 하나 마칠 때마다 지금 있는 정자의 번호를 한 줄에 하나씩 출력하세요.',
    samples: [['6\n1 5\n1 8\n2 1\n3 1\n2 9\n1 7', '5\n8\n5\n8\n0\n7'], ['1\n2 3', '0']],
    hidden: [
      ['새로 간 뒤 앞으로 가려는 경우', '5\n1 1\n1 2\n2 1\n1 3\n3 1', '1\n2\n1\n3\n3'],
      ['처음부터 앞으로 가려는 경우', '2\n3 5\n1 4', '0\n4'],
      ['여러 칸을 되짚는 경우', '6\n1 1\n1 2\n1 3\n1 4\n2 3\n3 2', '1\n2\n3\n4\n1\n3'],
      ['같은 정자에 다시 가는 경우', '5\n1 6\n1 6\n2 1\n2 1\n3 2', '6\n6\n6\n0\n6'],
      ['끝까지 되짚는 긴 기록', () => '1000\n' + repeat(1000, i => i < 998 ? `1 ${i + 1}` : i === 998 ? '2 1000' : '3 500', '\n'), () => repeat(998, i => i + 1, '\n') + '\n0\n500'],
    ],
    guide: {
      hints: ['뒤로 간 다음 새 정자로 가면 앞쪽 기록은 어떻게 되나요?', '지금 자리의 next를 새 정자로 바꾸면 앞쪽 기록은 저절로 떨어져 나갑니다.', '종류 1이면 새 노드를 지금 자리 뒤에 잇고 옮겨 갑니다. 2와 3이면 prev나 next가 있는 동안 값만큼 한 칸씩 옮깁니다. 명령마다 지금 번호를 적습니다.'],
      method: '인터넷 브라우저의 뒤로와 앞으로가 이렇게 움직입니다. 지운다는 것은 노드를 하나씩 없애는 것이 아니라 가리키지 않게 되는 것입니다. 배열로 풀면 지금 자리 뒤를 잘라 내면 됩니다.',
      walk: '5, 8로 갔다가 뒤로 한 번 가면 5, 앞으로 한 번 가면 8입니다. 9번 뒤로는 갈 수 있는 만큼만 가서 0, 새로 7에 갑니다.',
      cost: '새로 간 횟수가 명령 수보다 많지 않으므로, 되짚는 일도 명령마다 그 길이를 넘지 않습니다.',
      python: '배열로 푼다면 del history[now + 1:]로 앞쪽 기록을 지웁니다.',
      c: '배열로 푼다면 마지막 자리를 지금 자리로 되돌리는 것만으로 앞쪽 기록이 사라집니다.',
      traps: [[[1], '새로 간 뒤에는 예전의 앞쪽 기록으로 갈 수 없습니다.'], [[2, 5], '갈 곳이 없으면 그 자리에 머뭅니다. 0번보다 앞으로 가지 마세요.'], [[3], '값만큼 여러 칸을 옮겨야 합니다.'], [[4], '번호가 같아도 따로 간 기록입니다. 번호로 자리를 찾으면 안 됩니다.']],
    },
    python: { top: pyNode, body: raw`now = Node(0)
for kind, value in orders:
    if kind == 1:
        link(now, Node(value))  # 앞쪽 기록은 떨어져 나간다
        now = now.next
    else:
        for _ in range(value):
            beside = now.prev if kind == 2 else now.next
            if beside is None:
                break
            now = beside
    print(now.value)` },
    c: raw`int history[1001] = {0};
int now = 0, last = 0;  // 지금 자리와 기록의 끝
for (int i = 0; i < m; i++) {
    int kind = orders[i][0], value = orders[i][1];
    if (kind == 1) {
        now++;
        history[now] = value;
        last = now;  // 앞쪽 기록은 버린다
    } else if (kind == 2) {
        now = value > now ? 0 : now - value;
    } else {
        now = value > last - now ? last : now + value;
    }
    printf("%d\n", history[now]);
}`,
    js: { top: raw`class Node {
  constructor(value) {
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}`, body: raw`let now = new Node(0);
const pages = [];
for (const [kind, value] of orders) {
  if (kind === 1) {
    const page = new Node(value);
    now.next = page; // 앞쪽 기록은 떨어져 나간다
    page.prev = now;
    now = page;
  } else {
    for (let i = 0; i < value; i++) {
      const beside = kind === 2 ? now.prev : now.next;
      if (!beside) break;
      now = beside;
    }
  }
  pages.push(now.value);
}
console.log(pages.join('\n'));` },
  },
  {
    id: 'DS-0405', title: '원탁에서 일어나는 순서', level: '기초', tags: ['원형 연결', '순서대로 빼기'],
    statement: '1번부터 N번까지 원탁에 차례로 둘러앉아 있습니다. 1번부터 세어 K번째 사람이 일어나고, 그 다음 사람부터 다시 세어 K번째 사람이 일어납니다. 모두 일어날 때까지 되풀이합니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 1000 }, { name: 'k', what: '세는 수', low: 1, high: 1000, small: [1, 9] }] }, shape: 'line',
    output: '일어나는 순서대로 번호를 공백으로 구분해 출력하세요.',
    samples: [['5 2', '2 4 1 5 3'], ['4 1', '1 2 3 4']],
    hidden: [
      ['한 사람뿐인 경우', '1 7', '1'],
      ['세는 수가 사람 수보다 큰 경우', '3 5', '2 3 1'],
      ['세는 수와 사람 수가 같은 경우', '4 4', '4 1 3 2'],
      ['차례로 일어나는 가장 큰 원탁', '1000 1', () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['맨 끝 사람의 다음은 누구인가요? 연결로 어떻게 나타낼까요?', '마지막 사람의 next를 첫 사람에게 이으면 끝이 없는 원이 됩니다. 일어난 사람은 양옆을 서로 이으면 빠집니다.', '지금 사람에서 K−1번 옮긴 사람이 일어납니다. 번호를 적고 양옆을 잇고, 다음 사람에서 다시 시작합니다. N번 되풀이합니다.'],
      method: '일어난 사람이 자기 양옆을 알고 있어 바로 뺄 수 있습니다. 세는 수가 남은 사람보다 많으면 원을 여러 바퀴 돌게 되는데, 남은 사람 수로 나눈 나머지만 옮겨도 결과가 같습니다.',
      walk: '1에서 세어 2가 일어나고, 3에서 세어 4, 5에서 세어 1이 일어납니다. 남은 3과 5에서 3부터 세면 5, 마지막은 3이므로 2 4 1 5 3입니다.',
      cost: '한 사람마다 많아야 K번 옮기므로 N × K, 100만 번쯤입니다.',
      python: '리스트에서 자리를 나머지로 계산해 pop해도 됩니다. 사람이 많아지면 당기는 시간이 듭니다.',
      c: '번호마다 다음과 이전 번호를 적는 배열 두 개로 원을 만들면 노드를 따로 빌리지 않아도 됩니다.',
      traps: [[[1, 2], '사람 수보다 많이 세면 원을 계속 돌아야 합니다. 끝에서 멈추지 마세요.'], [[3], '일어난 사람의 다음 사람부터 1로 셉니다. 일어난 사람을 다시 세지 마세요.'], [[4], '모두 일어날 때까지 빠짐없이 출력하는지 보세요.']],
    },
    python: raw`right = [0] + [i % n + 1 for i in range(1, n + 1)]  # right[i]는 i번의 다음 사람
left = [0, n] + list(range(1, n))
now = 1
order = []
for _ in range(n):
    for _ in range(k - 1):
        now = right[now]
    order.append(now)
    right[left[now]] = right[now]  # 양옆을 서로 잇는다
    left[right[now]] = left[now]
    now = right[now]
print(*order)`,
    c: { top: 'int left[1001], right[1001];  // 번호마다 양옆의 번호', body: raw`for (int i = 1; i <= n; i++) {
    right[i] = i % n + 1;
    left[i % n + 1] = i;
}
int now = 1;
for (int count = 0; count < n; count++) {
    for (int step = 1; step < k; step++) {
        now = right[now];
    }
    printf("%s%d", count ? " " : "", now);
    right[left[now]] = right[now];  // 양옆을 서로 잇는다
    left[right[now]] = left[now];
    now = right[now];
}
printf("\n");` },
    js: raw`const left = [0], right = [0]; // right[i]는 i번의 다음 사람
for (let i = 1; i <= n; i++) {
  left.push(i > 1 ? i - 1 : n);
  right.push(i < n ? i + 1 : 1);
}
let now = 1;
const order = [];
for (let turn = 0; turn < n; turn++) {
  for (let i = 0; i < k - 1; i++) now = right[now];
  order.push(now);
  right[left[now]] = right[now]; // 양옆을 서로 잇는다
  left[right[now]] = left[now];
  now = right[now];
}
console.log(order.join(' '));`,
  },
  {
    id: 'DS-0406', title: '옆자리가 비면 누가 이웃일까', level: '기초', tags: ['삭제', '배열로 만든 연결'],
    statement: '1번부터 N번까지 한 줄로 앉아 있습니다. M명이 차례로 자리를 뜹니다. 한 사람이 떠날 때마다 그 순간 바로 왼쪽과 오른쪽에 남아 있던 사람의 번호를 알려 주세요. 없으면 0입니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 20000 }, { name: 'm', what: '떠난 사람 수', low: 1, high: 'n' }], lists: [{ name: 'leave', count: 'm', what: '떠난 번호', low: 1, high: 'n', order: '서로 다름' }] }, shape: 'lines',
    output: '떠난 순서대로 왼쪽과 오른쪽 번호를 공백으로 구분해 한 줄에 하나씩 출력하세요.',
    samples: [['5 3\n3 2 4', '2 4\n1 4\n1 5'], ['2 2\n1 2', '0 2\n0 0']],
    hidden: [
      ['한 사람뿐인 경우', '1 1\n1', '0 0'],
      ['오른쪽 끝부터 떠나는 경우', '4 3\n4 3 2', '3 0\n2 0\n1 0'],
      ['떠난 사람이 넓게 이어진 경우', '7 5\n3 4 5 2 6', '2 4\n2 5\n2 6\n1 6\n1 7'],
      ['앞에서부터 모두 떠나는 가장 큰 입력', () => '20000 20000\n' + repeat(20000, i => i + 1), () => repeat(20000, i => `0 ${i < 19999 ? i + 2 : 0}`, '\n')],
    ],
    guide: {
      hints: ['떠난 사람 옆이 이미 비어 있으면 몇 칸이나 건너봐야 할까요?', '사람마다 지금의 왼쪽과 오른쪽 이웃을 적어 두면 건너볼 필요가 없습니다. 떠날 때 양옆의 기록만 고치면 됩니다.', '왼쪽 이웃은 번호 − 1, 오른쪽 이웃은 번호 + 1로 시작합니다. 떠난 사람의 두 이웃을 출력하고, 왼쪽 이웃의 오른쪽과 오른쪽 이웃의 왼쪽을 서로로 바꿉니다.'],
      method: '노드를 만들지 않고 배열 두 개에 이웃의 번호를 적어도 이중 연결 리스트입니다. 0번과 N+1번을 빈 노드로 두면 끝에 있는 사람도 똑같이 다룹니다. 출력할 때만 N+1을 0으로 바꿉니다.',
      walk: '3이 떠나며 2 4, 2가 떠나며 1 4, 4가 떠나며 1 5를 남깁니다.',
      cost: '한 사람마다 네 번만 읽고 쓰므로 N + M에 비례합니다.',
      python: '답이 많으므로 리스트에 모아 한 번에 출력하세요.',
      c: '배열은 0번과 N+1번까지 써야 하므로 20,002칸을 둡니다.',
      traps: [[[1, 2], '없는 이웃은 0입니다. N+1을 그대로 출력하지 않는지 보세요.'], [[3], '이미 떠난 사람을 이웃으로 알려 주면 안 됩니다.'], [[4], '빈자리를 한 칸씩 건너보면 시간이 모자랍니다. 이웃을 고쳐 적으세요.']],
    },
    python: raw`left = list(range(-1, n + 1))   # left[i]는 i번의 왼쪽 이웃
right = list(range(1, n + 3))
rows = []
for person in leave:
    l, r = left[person], right[person]
    rows.append(f"{l} {r if r <= n else 0}")
    right[l] = r  # 양옆을 서로 잇는다
    left[r] = l
print("\n".join(rows))`,
    c: { top: 'int left[20002], right[20002];  // 번호마다 양옆의 번호', body: raw`for (int i = 1; i <= n; i++) {
    left[i] = i - 1;
    right[i] = i + 1;
}
for (int i = 0; i < m; i++) {
    int l = left[leave[i]], r = right[leave[i]];
    printf("%d %d\n", l, r <= n ? r : 0);
    right[l] = r;  // 양옆을 서로 잇는다
    left[r] = l;
}` },
    js: raw`const left = [], right = []; // left[i]는 i번의 왼쪽 이웃
for (let i = 0; i <= n + 1; i++) {
  left.push(i - 1);
  right.push(i + 1);
}
const rows = [];
for (const person of leave) {
  const l = left[person], r = right[person];
  rows.push(l + ' ' + (r <= n ? r : 0));
  right[l] = r; // 양옆을 서로 잇는다
  left[r] = l;
}
console.log(rows.join('\n'));`,
  },
  {
    id: 'DS-0407', title: '맨 앞으로 맨 뒤로', level: '기초', tags: ['옮기기', '떼고 붙이기'],
    statement: '번호표가 1번부터 N번까지 순서대로 걸려 있습니다. 명령이 양수 X이면 X번 표를 떼어 맨 앞에 걸고, 음수 −X이면 X번 표를 떼어 맨 뒤에 겁니다. 모두 마친 뒤의 순서를 구하세요.',
    spec: { head: [{ name: 'n', what: '번호표 수', low: 1, high: 10000 }, { name: 'm', what: '명령 수', low: 1, high: 10000 }], lists: [{ name: 'orders', count: 'm', what: '명령', low: -10000, high: 10000, small: [-6, 6] }],
      extra: { note: '명령은 0이 아니고, 부호를 뺀 값은 N보다 크지 않습니다.', check: ({ head, lists }) => lists.orders[0].every(v => v !== 0 && Math.abs(v) <= head.n), fix: ({ head, lists }) => { lists.orders[0] = lists.orders[0].map(v => (v < 0 ? -1 : 1) * ((Math.abs(v) % head.n) + 1)); } } }, shape: 'line',
    output: '앞에서부터 번호를 공백으로 구분해 출력하세요.',
    samples: [['5 3\n4 -2 1', '1 4 3 5 2'], ['3 1\n1', '1 2 3']],
    hidden: [
      ['번호표가 하나인 경우', '1 2\n1 -1', '1'],
      ['맨 뒤 표를 다시 뒤로 보내는 경우', '3 1\n-3', '1 2 3'],
      ['같은 표를 여러 번 옮기는 경우', '4 4\n3 -3 3 -3', '1 2 4 3'],
      ['맨 앞 표를 뒤로 보내는 경우', '4 2\n-1 -2', '3 4 1 2'],
      ['모두 앞으로 보내는 가장 큰 입력', () => '10000 10000\n' + repeat(10000, i => i + 1), () => repeat(10000, i => 10000 - i)],
    ],
    guide: {
      hints: ['번호를 알면 그 표가 걸린 자리를 바로 찾을 수 있나요?', '번호마다 양옆의 번호를 적어 두면 찾을 필요 없이 바로 떼고 붙일 수 있습니다.', '떼기는 양옆을 서로 잇는 것이고, 맨 앞에 걸기는 앞의 빈 노드와 첫 표 사이에 넣는 것입니다. 맨 뒤도 마지막 표와 뒤의 빈 노드 사이에 넣습니다.'],
      method: '배열에서 옮기면 표를 찾고 당기는 데 매번 N만큼 걸립니다. 양옆을 적어 두면 한 번에 여섯 곳만 고칩니다. 같은 자리에 다시 걸어도 떼고 붙이기를 차례로 하면 따로 처리할 것이 없습니다.',
      walk: '4를 앞으로 보내 4 1 2 3 5, 2를 뒤로 보내 4 1 3 5 2, 1을 앞으로 보내면 1 4 3 5 2입니다.',
      cost: '명령마다 몇 곳만 고치므로 N + M에 비례합니다.',
      python: 'collections.OrderedDict의 move_to_end가 바로 이 일을 합니다. 속에 이중 연결 리스트가 들어 있습니다.',
      c: '0번을 양 끝을 잇는 빈 노드로 쓰면 앞의 끝과 뒤의 끝을 하나로 다룰 수 있습니다.',
      traps: [[[1, 2], '이미 끝에 있는 표를 같은 쪽으로 보내도 순서가 무너지지 않아야 합니다.'], [[3, 4], '떼어 낸 뒤 옛 이웃끼리 잘 이어졌는지 확인하세요.'], [[5], '표를 처음부터 찾으면 시간이 모자랄 수 있습니다.']],
    },
    python: raw`left = [n] + list(range(n))       # 0번은 양 끝을 잇는 빈 노드
right = list(range(1, n + 1)) + [0]
for order in orders:
    ticket = abs(order)
    l, r = left[ticket], right[ticket]
    right[l], left[r] = r, l  # 떼어 낸다
    if order > 0:
        l, r = 0, right[0]    # 맨 앞
    else:
        l, r = left[0], 0     # 맨 뒤
    right[l] = left[r] = ticket
    left[ticket], right[ticket] = l, r
line = []
now = right[0]
while now:
    line.append(now)
    now = right[now]
print(*line)`,
    c: { top: 'int left[10001], right[10001];  // 0번은 양 끝을 잇는 빈 노드', body: raw`for (int i = 0; i <= n; i++) {
    left[i] = i > 0 ? i - 1 : n;
    right[i] = i < n ? i + 1 : 0;
}
for (int i = 0; i < m; i++) {
    int ticket = abs(orders[i]);
    right[left[ticket]] = right[ticket];  // 떼어 낸다
    left[right[ticket]] = left[ticket];
    int l = orders[i] > 0 ? 0 : left[0];   // 맨 앞이면 0번의 뒤, 맨 뒤면 0번의 앞
    int r = orders[i] > 0 ? right[0] : 0;
    right[l] = ticket;
    left[r] = ticket;
    left[ticket] = l;
    right[ticket] = r;
}
for (int now = right[0]; now != 0; now = right[now]) {
    printf("%s%d", now == right[0] ? "" : " ", now);
}
printf("\n");` },
    js: raw`const left = [], right = []; // 0번은 양 끝을 잇는 빈 노드
for (let i = 0; i <= n; i++) {
  left.push(i > 0 ? i - 1 : n);
  right.push(i < n ? i + 1 : 0);
}
for (const order of orders) {
  const ticket = Math.abs(order);
  right[left[ticket]] = right[ticket]; // 떼어 낸다
  left[right[ticket]] = left[ticket];
  const l = order > 0 ? 0 : left[0]; // 맨 앞이면 0번의 뒤, 맨 뒤면 마지막 사람의 뒤
  const r = right[l];
  right[l] = ticket;
  left[r] = ticket;
  left[ticket] = l;
  right[ticket] = r;
}
const line = [];
for (let now = right[0]; now !== 0; now = right[now]) line.push(now);
console.log(line.join(' '));`,
  },
  {
    id: 'DS-0408', title: '떼었다 다시 붙이는 스티커', level: '중급', tags: ['되돌리기', '스택과 함께'],
    statement: '스티커가 1번부터 N번까지 한 줄로 붙어 있습니다. 명령이 양수 X이면 X번 스티커를 뗍니다. 0이면 가장 최근에 뗀 스티커를 원래 자리에 다시 붙입니다. 붙일 것이 없으면 0을 무시합니다. 모두 마친 뒤 남은 스티커를 구하세요.',
    spec: { head: [{ name: 'n', what: '스티커 수', low: 1, high: 100000 }, { name: 'm', what: '명령 수', low: 1, high: 100000 }], lists: [{ name: 'orders', count: 'm', what: '명령', low: 0, high: 'n', small: [0, 8] }],
      extra: { note: '이미 떼어 낸 스티커를 다시 떼라는 명령은 없습니다.', check: ({ lists }) => { const gone: number[] = [], away = new Set<number>(); return lists.orders[0].every(v => { if (!v) { if (gone.length) away.delete(gone.pop()!); return true; } if (away.has(v)) return false; gone.push(v); away.add(v); return true; }); },
        fix: ({ head, lists }, { chance }) => { const gone: number[] = []; lists.orders[0] = lists.orders[0].map(v => { if (gone.includes(v) || gone.length === head.n || chance(0.3)) v = 0; if (v) gone.push(v); else gone.pop(); return v; }); } } }, shape: 'line',
    output: '남은 스티커의 번호를 앞에서부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['5 5\n2 3 0 4 1', '3 5'], ['2 2\n0 1', '2']],
    hidden: [
      ['모두 떼는 경우', '3 3\n2 1 3', '0'],
      ['모두 떼었다가 모두 붙이는 경우', '3 6\n1 2 3 0 0 0', '1 2 3'],
      ['이웃한 것을 떼고 거꾸로 붙이는 경우', '6 5\n3 4 5 0 0', '1 2 4 5 6'],
      ['붙일 것보다 0이 많은 경우', '3 5\n2 0 0 0 1', '2 3'],
      ['끝까지 떼었다 붙이는 가장 큰 입력', () => '50000 100000\n' + repeat(100000, i => i < 50000 ? i + 1 : 0), () => repeat(50000, i => i + 1)],
    ],
    guide: {
      hints: ['떼어 낸 스티커는 자기 양옆이 누구였는지 잊어버렸나요?', '떼어 낼 때 양옆의 기록만 바꾸고 자기 기록은 그대로 두면, 다시 붙일 자리를 스스로 알고 있습니다.', '뗄 때는 양옆을 서로 잇고 번호를 스택에 쌓습니다. 0이면 스택에서 꺼낸 스티커를 그 양옆 사이로 되돌립니다. 마지막에 앞에서부터 따라가며 출력합니다.'],
      method: '가장 최근 것부터 붙이므로, 붙일 때의 양옆은 뗄 때의 양옆과 똑같습니다. 순서가 거꾸로 지켜지지 않으면 이 방법은 틀립니다. 떼고 붙이는 데 드는 일은 스티커의 수와 상관이 없습니다.',
      walk: '2와 3을 떼고 0으로 3을 붙입니다. 4와 1을 떼면 3 5가 남습니다.',
      cost: '명령마다 두 곳만 고치므로 N + M에 비례합니다.',
      python: '떼어 냈는지 표시하는 리스트로도 답은 구할 수 있습니다. 여기서는 양옆을 되돌리는 방법을 연습해 보세요.',
      c: '떼어 낸 번호의 left와 right를 지우지 마세요. 그 기록이 돌아갈 자리입니다.',
      traps: [[[1], '남은 것이 없으면 0을 출력합니다.'], [[2, 3], '붙이는 순서는 뗀 순서의 거꾸로입니다. 양옆이 엇갈리지 않는지 보세요.'], [[4], '붙일 것이 없을 때의 0은 무시합니다.'], [[5], '붙일 자리를 처음부터 찾으면 시간이 모자랍니다.']],
    },
    python: raw`left = list(range(-1, n + 1))
right = list(range(1, n + 3))
gone = []
for order in orders:
    if order > 0:
        right[left[order]] = right[order]
        left[right[order]] = left[order]
        gone.append(order)  # 자기 양옆의 기록은 남겨 둔다
    elif gone:
        back = gone.pop()
        right[left[back]] = back
        left[right[back]] = back
line = []
now = right[0]
while now <= n:
    line.append(now)
    now = right[now]
print(*line if line else [0])`,
    c: { top: 'int left[100002], right[100002], gone[100000];', body: raw`for (int i = 0; i <= n + 1; i++) {
    left[i] = i - 1;
    right[i] = i + 1;
}
int count = 0;
for (int i = 0; i < m; i++) {
    int sticker = orders[i];
    if (sticker > 0) {
        right[left[sticker]] = right[sticker];
        left[right[sticker]] = left[sticker];
        gone[count++] = sticker;  // 자기 양옆의 기록은 남겨 둔다
    } else if (count > 0) {
        sticker = gone[--count];
        right[left[sticker]] = sticker;
        left[right[sticker]] = sticker;
    }
}
if (right[0] > n) {
    printf("0");
}
for (int now = right[0]; now <= n; now = right[now]) {
    printf("%s%d", now == right[0] ? "" : " ", now);
}
printf("\n");` },
    js: raw`const left = [], right = [];
for (let i = 0; i <= n + 1; i++) {
  left.push(i - 1);
  right.push(i + 1);
}
const gone = [];
for (const order of orders) {
  if (order > 0) {
    right[left[order]] = right[order];
    left[right[order]] = left[order];
    gone.push(order); // 자기 양옆의 기록은 남겨 둔다
  } else if (gone.length > 0) {
    const back = gone.pop();
    right[left[back]] = back;
    left[right[back]] = back;
  }
}
const line = [];
for (let now = right[0]; now <= n; now = right[now]) line.push(now);
console.log(line.length > 0 ? line.join(' ') : 0);`,
  },
  {
    id: 'DS-0409', title: '책상 위의 책 K권', level: '중급', tags: ['LRU', '맨 앞으로 옮기기'],
    statement: '책상에는 책을 K권까지 둘 수 있습니다. 읽을 책이 책상에 있으면 바로 읽고, 없으면 서가에서 가져옵니다. 자리가 없으면 읽은 지 가장 오래된 책을 돌려놓습니다. 처음에는 책상이 비어 있습니다. 서가에 몇 번 다녀왔고 마지막에 책상에 무엇이 있는지 구하세요.',
    spec: { head: [{ name: 'n', what: '읽은 횟수', low: 1, high: 10000 }, { name: 'k', what: '자리 수', low: 1, high: 100, small: [1, 4] }], lists: [{ name: 'a', count: 'n', what: '책 번호', low: 1, high: 1000, small: [1, 5] }] }, shape: 'lines',
    output: '첫 줄에 서가에 다녀온 횟수를, 둘째 줄에 책상에 있는 책을 가장 최근에 읽은 것부터 공백으로 구분해 출력하세요.',
    samples: [['7 3\n1 2 3 1 4 5 1', '5\n1 5 4'], ['3 2\n8 8 8', '1\n8']],
    hidden: [
      ['자리가 하나인 경우', '4 1\n1 2 2 1', '3\n1'],
      ['자리가 남는 경우', '3 100\n5 6 5', '2\n5 6'],
      ['다시 읽어 돌려놓지 않게 되는 경우', '6 2\n1 2 1 3 1 2', '4\n2 1'],
      ['돌려놓은 책을 바로 다시 찾는 경우', '8 3\n1 2 3 4 1 2 3 4', '8\n4 3 2'],
      ['책상의 책만 되풀이하는 긴 기록', () => '10000 100\n' + repeat(10000, i => i % 100 + 1), () => '100\n' + repeat(100, i => 100 - i)],
    ],
    guide: {
      hints: ['책상의 책을 최근에 읽은 순서로 늘어놓아 보세요. 다시 읽은 책은 어디로 가나요?', '읽을 때마다 그 책이 맨 앞으로 갑니다. 자리가 모자랄 때 돌려놓을 책은 언제나 맨 뒤에 있습니다.', '읽을 책이 책상에 있으면 떼어 맨 앞에 붙입니다. 없으면 횟수를 세고, 가득 찼으면 맨 뒤를 뺀 다음 맨 앞에 붙입니다.'],
      method: '가운데에서 떼어 맨 앞에 붙이는 일이 잦아 이중 연결 리스트가 어울립니다. 책 번호로 노드를 바로 찾는 표를 함께 두면 책상의 자리가 아무리 많아도 한 번에 끝납니다. 이것을 LRU 캐시라고 합니다.',
      walk: '1, 2, 3을 가져오고 1은 책상에 있습니다. 4를 가져오며 2를, 5를 가져오며 3을 돌려놓습니다. 다시 읽은 1은 남아 있어 다녀온 횟수는 5, 책상은 1 5 4입니다.',
      cost: '표를 쓰면 한 번에 몇 곳만 고치고, 책상을 훑어 찾으면 읽을 때마다 K번 봅니다.',
      python: 'collections.OrderedDict를 쓰면 move_to_end와 popitem으로 같은 일을 할 수 있습니다.',
      c: '책 번호가 1,000까지이므로 번호마다 양옆을 적는 배열과 책상에 있는지 적는 배열을 쓰면 됩니다.',
      traps: [[[1], '자리가 하나면 다른 책을 읽을 때마다 바꿔야 합니다.'], [[2], '가득 차기 전에는 돌려놓지 않습니다. 있는 책만 출력하세요.'], [[3, 4], '가져온 순서가 아니라 읽은 순서로 오래된 책을 고릅니다. 다시 읽으면 순서가 새로워집니다.'], [[5], '책상에 있는 책을 읽을 때는 횟수를 세지 않습니다.']],
    },
    python: raw`left, right = {0: 0}, {0: 0}  # 0번은 양 끝을 잇는 빈 노드
trips = 0
for book in a:
    if book in left:
        old = book            # 책상에 있던 책을 떼어 낸다
    else:
        trips += 1
        old = left[0] if len(left) > k else None  # 가득 찼으면 맨 뒤의 책
    if old is not None:
        l, r = left.pop(old), right.pop(old)
        right[l], left[r] = r, l
    first = right[0]          # 맨 앞에 놓는다
    left[book], right[book] = 0, first
    right[0] = left[first] = book
print(trips)
desk = []
now = right[0]
while now:
    desk.append(now)
    now = right[now]
print(*desk)`,
    c: { top: raw`int left[1001], right[1001], here[1001];  // 0번은 양 끝을 잇는 빈 노드

void take(int book) {
    right[left[book]] = right[book];
    left[right[book]] = left[book];
    here[book] = 0;
}

void put(int book) {  // 맨 앞에 놓는다
    left[book] = 0;
    right[book] = right[0];
    left[right[0]] = book;
    right[0] = book;
    here[book] = 1;
}`, body: raw`int trips = 0, count = 0;
for (int i = 0; i < n; i++) {
    if (here[a[i]]) {
        take(a[i]);
    } else {
        trips++;
        if (count == k) {
            take(left[0]);  // 가장 오래된 책은 맨 뒤에 있다
        } else {
            count++;
        }
    }
    put(a[i]);
}
printf("%d\n", trips);
for (int now = right[0]; now != 0; now = right[now]) {
    printf("%s%d", now == right[0] ? "" : " ", now);
}
printf("\n");` },
    js: raw`const left = new Map([[0, 0]]), right = new Map([[0, 0]]); // 0번은 양 끝을 잇는 빈 노드
let trips = 0;

// 책상에서 책을 떼어 낸다
function remove(book) {
  const l = left.get(book), r = right.get(book);
  left.delete(book);
  right.delete(book);
  right.set(l, r);
  left.set(r, l);
}

for (const book of a) {
  if (left.has(book)) {
    remove(book);
  } else {
    trips++;
    if (left.size > k) remove(left.get(0)); // 가득 찼으면 맨 뒤의 책
  }
  const first = right.get(0); // 맨 앞에 놓는다
  left.set(book, 0);
  right.set(book, first);
  right.set(0, book);
  left.set(first, book);
}
console.log(trips);
const desk = [];
for (let now = right.get(0); now !== 0; now = right.get(now)) desk.push(now);
console.log(desk.join(' '));`,
  },
  {
    id: 'DS-0410', title: '한 줄 편집기', level: '중급', tags: ['커서', '삽입과 삭제'],
    statement: '숫자를 적는 한 줄 편집기가 있고 커서는 숫자와 숫자 사이에 있습니다. 명령이 양수 X이면 커서 바로 왼쪽에 X를 적고 커서는 X의 오른쪽에 놓입니다. −1은 커서를 왼쪽으로, −2는 오른쪽으로 한 칸 옮깁니다. 0은 커서 바로 왼쪽의 숫자를 지웁니다. 할 수 없는 명령은 무시합니다. 처음에는 비어 있습니다.',
    spec: { head: [{ name: 'm', what: '명령 수', low: 1, high: 100000 }], lists: [{ name: 'orders', count: 'm', what: '명령', low: -2, high: 1000, small: [-2, 5] }],
      extra: { fix: ({ lists }, { chance }) => { lists.orders[0] = lists.orders[0].map(v => chance(0.3) ? -1 : v); } } }, shape: 'line',
    output: '마지막에 적혀 있는 숫자를 왼쪽부터 공백으로 구분해 출력하세요. 비어 있으면 0을 출력하세요.',
    samples: [['7\n1 2 3 -1 -1 9 0', '1 2 3'], ['4\n5 -1 6 7', '6 7 5']],
    hidden: [
      ['지우기만 하는 경우', '3\n0 0 0', '0'],
      ['맨 왼쪽에서 더 가거나 지우려는 경우', '6\n4 -1 -1 0 8 -2', '8 4'],
      ['맨 오른쪽에서 더 가려는 경우', '5\n1 -2 -2 2 3', '1 2 3'],
      ['가운데를 지우고 새로 적는 경우', '8\n1 2 3 4 -1 0 0 7', '1 7 4'],
      ['모두 지우는 경우', '4\n9 8 0 0', '0'],
      ['맨 앞에만 적는 가장 긴 입력', () => '100000\n' + repeat(100000, i => i % 2 ? -1 : 7), () => repeat(50000, () => 7)],
    ],
    guide: {
      hints: ['커서의 왼쪽과 오른쪽을 따로 떼어 놓고 생각해 보세요.', '모든 일이 커서 바로 옆에서만 일어납니다. 커서가 어디인지만 알면 다른 숫자는 건드리지 않아도 됩니다.', '커서 바로 왼쪽의 노드를 기억합니다. 적을 때는 그 뒤에 넣고 새 노드로 옮기고, 지울 때는 그 노드를 떼고 앞 노드로 옮깁니다. 왼쪽과 오른쪽은 있을 때만 옮깁니다.'],
      method: '배열에 끼워 넣으면 뒤의 숫자를 모두 밀어야 합니다. 양옆을 적어 두면 커서 옆에서 몇 곳만 고칩니다. 커서 왼쪽과 오른쪽을 스택 두 개로 나누어도 똑같이 빠릅니다.',
      walk: '1, 2, 3을 적고 왼쪽으로 두 번 가면 커서는 1과 2 사이입니다. 9를 적었다가 바로 지우므로 1 2 3이 남습니다.',
      cost: '명령마다 몇 곳만 고치므로 명령 수에 비례합니다.',
      python: '리스트의 insert를 쓰면 맨 앞에 계속 적을 때 매우 느려집니다.',
      c: '명령의 순서를 노드의 번호로 쓰면 노드를 배열로 만들 수 있습니다.',
      traps: [[[1, 5], '비어 있으면 0을 출력합니다.'], [[2, 3], '끝에서 더 가거나 지우려는 명령은 무시합니다.'], [[4], '지운 뒤 커서의 왼쪽은 그 앞의 숫자입니다. 오른쪽 숫자가 사라지지 않는지 보세요.'], [[6], '숫자를 적을 때마다 뒤를 밀면 시간이 모자랍니다.']],
    },
    python: raw`before = []  # 커서의 왼쪽, 맨 뒤가 커서 바로 옆이다
after = []   # 커서의 오른쪽, 맨 뒤가 커서 바로 옆이다
for order in orders:
    if order > 0:
        before.append(order)
    elif order == 0 and before:
        before.pop()
    elif order == -1 and before:
        after.append(before.pop())
    elif order == -2 and after:
        before.append(after.pop())
line = before + after[::-1]
print(*line if line else [0])`,
    c: { top: 'int left[100001], right[100001], value[100001];  // 0번은 양 끝을 잇는 빈 노드', body: raw`int now = 0;  // 커서 바로 왼쪽의 노드
for (int i = 1; i <= m; i++) {
    int order = orders[i - 1];
    if (order > 0) {
        value[i] = order;  // i번 노드를 now의 뒤에 넣는다
        left[i] = now;
        right[i] = right[now];
        left[right[now]] = i;
        right[now] = i;
        now = i;
    } else if (order == 0 && now != 0) {
        right[left[now]] = right[now];
        left[right[now]] = left[now];
        now = left[now];
    } else if (order == -1 && now != 0) {
        now = left[now];
    } else if (order == -2 && right[now] != 0) {
        now = right[now];
    }
}
if (right[0] == 0) {
    printf("0");
}
for (int i = right[0]; i != 0; i = right[i]) {
    printf("%s%d", i == right[0] ? "" : " ", value[i]);
}
printf("\n");` },
    js: raw`const before = []; // 커서의 왼쪽, 맨 뒤가 커서 바로 옆이다
const after = []; // 커서의 오른쪽, 맨 뒤가 커서 바로 옆이다
for (const order of orders) {
  if (order > 0) before.push(order);
  else if (order === 0) before.pop();
  else if (order === -1 && before.length > 0) after.push(before.pop());
  else if (order === -2 && after.length > 0) before.push(after.pop());
}
const line = [...before, ...after.reverse()];
console.log(line.length > 0 ? line.join(' ') : 0);`,
  },
]);
