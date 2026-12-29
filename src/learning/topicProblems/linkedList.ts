import { list } from '../jsParts';
import { raw, repeat, topicSet, type InputSpec } from './spec';

const chain = (max: number, count = '칸 수', what = '값', small: readonly [number, number] = [-3, 12]): InputSpec =>
  ({ head: [{ name: 'n', what: count, low: 1, high: max }], lists: [{ name: 'a', count: 'n', what, low: -10000, high: 10000, small }] });
const withK = (max: number, order: string, count?: string, what?: string, least = 1): InputSpec => {
  const { head, lists } = chain(max, count, what);
  return { head: [{ ...head![0], low: least }, { name: 'k', what: order, low: 1, high: 'n' }], lists };
};
const pyNode = raw`class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next`;
const cNode = raw`struct Node {
    int value;
    struct Node *next;
};

struct Node *make(int value, struct Node *next) {
    struct Node *node = malloc(sizeof *node);
    if (node == NULL) {
        exit(1);
    }
    node->value = value;
    node->next = next;
    return node;
}

// 앞에서부터 출력하며 빌린 자리를 돌려준다
void show(struct Node *node) {
    const char *gap = "";
    while (node != NULL) {
        struct Node *next = node->next;
        printf("%s%d", gap, node->value);
        gap = " ";
        free(node);
        node = next;
    }
    printf("\n");
}`;
const pyBuild = raw`head = None
for value in reversed(a):
    head = Node(value, head)
`;
const cBuild = raw`struct Node *head = NULL;
for (int i = n - 1; i >= 0; i--) {
    head = make(a[i], head);
}
`;
const pyShow = raw`
values = []
node = head
while node:
    values.append(node.value)
    node = node.next
print(*values)`;
const py = (body: string) => ({ top: pyNode, body: pyBuild + body + pyShow });
const c = (body: string) => ({ top: cNode, body: cBuild + body + '\nshow(head);' });

export default topicSet('ds-linked-list', '연결 리스트', [
  {
    id: 'DS-0301', title: '기차 칸 하나 떼어 내기', level: '입문', tags: ['삭제', 'next 바꾸기'],
    statement: '칸마다 번호가 적힌 기차가 있습니다. 앞에서 K번째 칸을 떼어 내고 앞뒤 칸을 다시 이으세요.',
    spec: withK(1000, '떼어 낼 순서', '칸 수', '칸의 번호', 2), shape: 'line',
    output: '남은 칸의 번호를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5 3\n10 20 30 40 50', '10 20 40 50'], ['2 2\n7 8', '7']],
    hidden: [
      ['맨 앞 칸을 떼는 경우', '4 1\n5 6 7 8', '6 7 8'],
      ['맨 뒤 칸을 떼는 경우', '4 4\n5 6 7 8', '5 6 7'],
      ['번호가 같은 칸이 있는 경우', '4 2\n9 9 1 9', '9 1 9'],
      ['음수가 있는 경우', '3 2\n-1 -2 -3', '-1 -3'],
      ['가장 긴 기차', () => '1000 1000\n' + repeat(1000, i => i + 1), () => repeat(999, i => i + 1)],
    ],
    guide: {
      hints: ['떼어 낼 칸이 아니라 그 바로 앞 칸을 손에 쥐어 보세요.', '앞 칸의 next를 떼어 낼 칸의 다음으로 바꾸면 됩니다. 맨 앞 칸에는 앞이 없으므로 head를 옮깁니다.', 'K가 1이면 head를 다음 칸으로 옮깁니다. 아니면 head에서 K−2번 이동해 바로 앞 칸을 찾고, 그 next를 한 칸 건너뛰게 합니다.'],
      method: '배열이라면 뒤의 값을 모두 당겨야 하지만 연결 리스트에서는 화살표 하나만 바꿉니다. 맨 앞을 떼는 경우만 따로 생각하면 나머지는 모두 같습니다.',
      walk: 'K가 3이므로 한 번 이동해 두 번째 칸 20을 찾습니다. 20의 다음을 40으로 바꾸면 10 20 40 50이 남습니다.',
      cost: '앞 칸을 찾아가는 데 K번쯤 이동하고, 떼는 일은 한 번입니다.',
      python: '연결을 끊은 노드는 아무도 가리키지 않으면 저절로 정리됩니다.',
      c: '떼어 낸 노드를 변수에 옮겨 둔 뒤 연결을 바꾸고 free로 돌려줍니다.',
      traps: [[[1], '맨 앞 칸을 떼면 head가 바뀝니다. 앞 칸을 찾으려 하면 없는 칸을 보게 됩니다.'], [[2, 5], '맨 뒤를 떼면 앞 칸의 다음이 비어야 합니다.'], [[3, 4], '번호가 아니라 순서로 떼어 냅니다. 같은 번호를 모두 지우지 마세요.']],
    },
    python: py(raw`if k == 1:
    head = head.next
else:
    before = head
    for _ in range(k - 2):
        before = before.next
    before.next = before.next.next  # 한 칸을 건너뛴다`),
    c: c(raw`struct Node *gone;
if (k == 1) {
    gone = head;
    head = head->next;
} else {
    struct Node *before = head;
    for (int i = 0; i < k - 2; i++) {
        before = before->next;
    }
    gone = before->next;
    before->next = gone->next;  // 한 칸을 건너뛴다
}
free(gone);`),
    js: { top: list, body: raw`let head = build(a);
if (k === 1) {
  head = head.next;
} else {
  let before = head;
  for (let i = 0; i < k - 2; i++) before = before.next;
  before.next = before.next.next; // 한 칸을 건너뛴다
}
console.log(toArray(head).join(' '));` },
  },
  {
    id: 'DS-0302', title: '구슬 사이에 끼워 넣기', level: '입문', tags: ['삽입', 'next 바꾸기'],
    statement: '구슬이 한 줄로 꿰여 있습니다. 앞에서 K번째 구슬 바로 뒤에 값이 X인 구슬을 끼우세요. K가 0이면 맨 앞에 끼웁니다.',
    spec: { head: [{ name: 'n', what: '구슬 수', low: 1, high: 1000 }, { name: 'k', what: '위치', low: 0, high: 'n' }, { name: 'x', what: '새 구슬', low: 1, high: 10000, small: [90, 99] }], lists: [{ name: 'a', count: 'n', what: '구슬의 값', low: 1, high: 10000 }] }, shape: 'line',
    output: '끼운 뒤의 구슬을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['4 2 99\n1 2 3 4', '1 2 99 3 4'], ['3 3 5\n7 7 7', '7 7 7 5']],
    hidden: [
      ['맨 앞에 끼우는 경우', '3 0 9\n1 2 3', '9 1 2 3'],
      ['구슬이 하나인 줄의 앞에 끼우는 경우', '1 0 4\n8', '4 8'],
      ['구슬이 하나인 줄의 뒤에 끼우는 경우', '1 1 4\n8', '8 4'],
      ['새 구슬과 같은 값이 있는 경우', '4 1 2\n2 2 5 2', '2 2 2 5 2'],
      ['가장 긴 줄의 끝에 끼우는 경우', () => '1000 1000 10000\n' + repeat(1000, i => i + 1), () => repeat(1001, i => i < 1000 ? i + 1 : 10000)],
    ],
    guide: {
      hints: ['새 구슬은 누구를 가리켜야 하고, 누가 새 구슬을 가리켜야 하나요?', '새 구슬이 먼저 뒤쪽을 붙잡은 다음 앞 구슬이 새 구슬을 가리켜야 합니다. 순서가 바뀌면 뒤쪽을 잃어버립니다.', 'K가 0이면 새 구슬의 다음을 head로 하고 head를 새 구슬로 바꿉니다. 아니면 K−1번 이동해 K번째 구슬을 찾고, 새 구슬의 다음에 그 다음을 적은 뒤 연결합니다.'],
      method: '바꾸는 화살표는 두 개뿐이고 다른 구슬은 움직이지 않습니다. 맨 뒤에 끼울 때도 같은 방법이 통합니다. 새 구슬이 빈 곳을 물려받기 때문입니다.',
      walk: '두 번째 구슬 2를 찾습니다. 99가 3을 붙잡고 2가 99를 가리키면 1 2 99 3 4입니다.',
      cost: 'K번째를 찾아가는 만큼 걸리고, 끼우는 일은 한 번입니다.',
      python: 'Node(x, before.next)처럼 만들면서 뒤쪽을 붙잡으면 순서를 틀리기 어렵습니다.',
      c: '새 노드를 만든 뒤 next를 정하지 않으면 엉뚱한 곳을 가리킵니다.',
      traps: [[[1, 2], '맨 앞에 끼우면 head가 바뀝니다.'], [[3, 5], '맨 뒤에 끼울 때도 마지막 구슬을 지나쳐 가지 않는지 보세요.'], [[4], '값이 아니라 순서로 자리를 찾습니다.']],
    },
    python: py(raw`if k == 0:
    head = Node(x, head)
else:
    before = head
    for _ in range(k - 1):
        before = before.next
    before.next = Node(x, before.next)  # 뒤쪽을 붙잡은 새 구슬을 잇는다`),
    c: c(raw`if (k == 0) {
    head = make(x, head);
} else {
    struct Node *before = head;
    for (int i = 0; i < k - 1; i++) {
        before = before->next;
    }
    before->next = make(x, before->next);  // 뒤쪽을 붙잡은 새 구슬을 잇는다
}`),
    js: { top: list, body: raw`let head = build(a);
if (k === 0) {
  head = new Node(x, head);
} else {
  let before = head;
  for (let i = 0; i < k - 1; i++) before = before.next;
  before.next = new Node(x, before.next); // 뒤쪽을 붙잡은 새 구슬을 잇는다
}
console.log(toArray(head).join(' '));` },
  },
  {
    id: 'DS-0303', title: '뒤에서 세는 발자국', level: '입문', tags: ['두 포인터', '한 번 훑기'],
    statement: '발자국마다 수가 적혀 있고, 발자국은 앞에서부터만 따라갈 수 있습니다. 맨 뒤에서 K번째 발자국에 적힌 수를 알아내세요. 맨 뒤가 1번째입니다.',
    spec: withK(1000, '뒤에서 센 순서', '발자국 수', '적힌 수'), shape: 'one', output: '뒤에서 K번째 발자국에 적힌 수를 출력하세요.',
    samples: [['5 2\n21 23 25 27 29', '27'], ['3 3\n8 9 10', '8']],
    hidden: [
      ['발자국이 하나인 경우', '1 1\n-4', '-4'],
      ['맨 뒤를 묻는 경우', '4 1\n1 2 3 4', '4'],
      ['같은 수가 적힌 발자국이 있는 경우', '5 4\n3 5 3 3 3', '5'],
      ['맨 앞이 답인 가장 긴 줄', () => '1000 1000\n' + repeat(1000, i => i - 500), '-500'],
      ['가운데가 답인 가장 긴 줄', () => '1000 500\n' + repeat(1000, i => i - 500), '0'],
    ],
    guide: {
      hints: ['두 사람이 K걸음 떨어져 함께 걷는다고 생각해 보세요.', '앞사람이 K걸음 먼저 출발하면, 앞사람이 끝을 지날 때 뒷사람은 뒤에서 K번째에 있습니다.', '두 자리를 모두 맨 앞에 두고 하나만 K번 먼저 옮깁니다. 그다음 함께 한 칸씩 옮기다 앞선 쪽이 끝나면 뒤의 자리가 답입니다.'],
      method: '길이를 먼저 센 뒤 앞에서 몇 번째인지 계산해도 됩니다. 두 자리를 쓰면 한 번만 지나가도 되므로, 되돌아갈 수 없는 자료에서도 쓸 수 있습니다.',
      walk: '앞선 자리가 두 칸 먼저 가 25에 섭니다. 함께 세 번 옮기면 앞선 쪽이 끝을 지나고 뒤쪽은 27에 있습니다.',
      cost: '끝까지 한 번 지나가므로 길이에 비례합니다.',
      python: '앞선 자리가 None이 될 때까지 함께 옮깁니다.',
      c: '앞선 포인터가 NULL이 되는 순간에 멈춰야 합니다. 그 next를 보면 안 됩니다.',
      traps: [[[1, 2], 'K가 1이면 맨 뒤입니다. 한 칸 어긋나지 않았는지 보세요.'], [[3], '수의 크기로 정렬하는 것이 아니라 놓인 순서로 셉니다.'], [[4, 5], 'K가 길이와 같으면 맨 앞이 답입니다. 먼저 간 쪽이 이미 끝을 지났어도 괜찮아야 합니다.']],
    },
    python: { top: pyNode, body: pyBuild + raw`ahead = head
for _ in range(k):
    ahead = ahead.next  # K칸 먼저 간다
behind = head
while ahead:
    ahead = ahead.next
    behind = behind.next
print(behind.value)` },
    c: { top: cNode.slice(0, cNode.indexOf('// 앞에서부터')).trimEnd(), body: cBuild + raw`struct Node *ahead = head, *behind = head;
for (int i = 0; i < k; i++) {
    ahead = ahead->next;  // K칸 먼저 간다
}
while (ahead != NULL) {
    ahead = ahead->next;
    behind = behind->next;
}
printf("%d\n", behind->value);` },
    js: { top: list, body: raw`const head = build(a);
let ahead = head;
for (let i = 0; i < k; i++) ahead = ahead.next; // K칸 먼저 간다
let behind = head;
while (ahead) {
  ahead = ahead.next;
  behind = behind.next;
}
console.log(behind.value);` },
  },
  {
    id: 'DS-0304', title: '홀수 자리와 짝수 자리', level: '기초', tags: ['나누기', '다시 잇기'],
    statement: '한 줄로 이어진 카드에서 1, 3, 5번째 카드를 먼저 잇고 그 뒤에 2, 4, 6번째 카드를 잇습니다. 각 무리 안에서는 원래 순서를 지킵니다.',
    spec: chain(1000, '카드 수', '카드의 값'), shape: 'line', output: '다시 이은 카드의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5\n1 2 3 4 5', '1 3 5 2 4'], ['2\n8 6', '8 6']],
    hidden: [
      ['카드가 하나인 경우', '1\n3', '3'],
      ['카드 수가 짝수인 경우', '6\n10 20 30 40 50 60', '10 30 50 20 40 60'],
      ['값이 짝수뿐인 경우', '4\n2 4 6 8', '2 6 4 8'],
      ['값이 섞인 경우', '4\n2 1 4 3', '2 4 1 3'],
      ['가장 긴 줄', () => '1000\n' + repeat(1000, i => i), () => repeat(1000, i => i < 500 ? i * 2 : (i - 500) * 2 + 1)],
    ],
    guide: {
      hints: ['카드를 번갈아 두 줄로 나누어 놓는다고 생각해 보세요.', '홀수 자리의 마지막 카드와 짝수 자리의 마지막 카드를 각각 기억하면 다음 카드를 바로 이을 수 있습니다.', '두 줄을 따로 만들며 한 장씩 번갈아 붙입니다. 다 나눈 뒤 홀수 줄의 끝에 짝수 줄의 처음을 잇고, 짝수 줄의 끝은 비웁니다.'],
      method: '값이 홀수인지가 아니라 자리가 홀수인지를 봅니다. 짝수 줄의 처음을 따로 기억해 두지 않으면 마지막에 이을 곳을 잃어버립니다.',
      walk: '홀수 자리는 1, 3, 5이고 짝수 자리는 2, 4입니다. 이으면 1 3 5 2 4입니다.',
      cost: '카드마다 한 번씩 옮겨 이으므로 카드 수에 비례합니다.',
      python: '두 줄의 앞에 빈 노드를 하나 두면 첫 카드를 붙일 때도 같은 코드를 쓸 수 있습니다.',
      c: '짝수 줄의 마지막 카드가 옛 next를 그대로 가리키면 끝없이 돌 수 있습니다. NULL로 끊으세요.',
      traps: [[[1, 2], '카드 수가 홀수일 때와 짝수일 때 모두 끝이 잘 맺어지는지 보세요.'], [[3, 4], '값의 홀짝이 아니라 자리의 홀짝입니다.'], [[5], '카드를 옮길 때마다 처음부터 끝을 찾아가면 느립니다. 두 줄의 마지막을 기억하세요.']],
    },
    python: py(raw`odd = odd_end = Node(0)   # 앞에 빈 노드를 두어 첫 카드도 똑같이 잇는다
even = even_end = Node(0)
node, place = head, 1
while node:
    if place % 2 == 1:
        odd_end.next = node
        odd_end = node
    else:
        even_end.next = node
        even_end = node
    node = node.next
    place += 1
odd_end.next = even.next
even_end.next = None  # 옛 연결을 끊는다
head = odd.next`),
    c: c(raw`struct Node odd = {0, NULL}, even = {0, NULL};  // 앞에 빈 노드를 둔다
struct Node *oddEnd = &odd, *evenEnd = &even;
int place = 1;
for (struct Node *node = head; node != NULL; node = node->next) {
    if (place % 2 == 1) {
        oddEnd->next = node;
        oddEnd = node;
    } else {
        evenEnd->next = node;
        evenEnd = node;
    }
    place++;
}
evenEnd->next = NULL;  // 옛 연결을 끊는다
oddEnd->next = even.next;
head = odd.next;`),
    js: { top: list, body: raw`const odd = new Node(0), even = new Node(0); // 앞에 빈 노드를 두어 첫 카드도 똑같이 잇는다
let oddEnd = odd, evenEnd = even;
let place = 1;
for (let node = build(a); node; node = node.next) {
  if (place % 2 === 1) {
    oddEnd.next = node;
    oddEnd = node;
  } else {
    evenEnd.next = node;
    evenEnd = node;
  }
  place++;
}
oddEnd.next = even.next;
evenEnd.next = null; // 옛 연결을 끊는다
console.log(toArray(odd.next).join(' '));` },
  },
  {
    id: 'DS-0305', title: '두 줄 서기를 한 줄로', level: '기초', tags: ['병합', '정렬된 리스트'],
    statement: '번호가 작은 사람부터 선 앞줄과 뒷줄이 있습니다. 두 줄을 합쳐 번호가 작은 사람부터 선 한 줄을 만드세요. 번호가 같은 사람도 모두 남깁니다.',
    spec: { head: [{ name: 'n', what: '앞줄의 사람 수', low: 1, high: 500 }, { name: 'm', what: '뒷줄의 사람 수', low: 1, high: 500 }],
      lists: [{ name: 'a', count: 'n', what: '앞줄의 번호', low: 1, high: 100000, order: '작은 순서' }, { name: 'b', count: 'm', what: '뒷줄의 번호', low: 1, high: 100000, order: '작은 순서' }] }, shape: 'line',
    output: '합친 줄의 번호를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['3 4\n1 5 9\n2 5 6 7', '1 2 5 5 6 7 9'], ['1 1\n3\n2', '2 3']],
    hidden: [
      ['한 줄이 먼저 끝나는 경우', '2 4\n1 2\n3 4 5 6', '1 2 3 4 5 6'],
      ['뒷줄이 모두 앞서는 경우', '3 2\n7 8 9\n1 2', '1 2 7 8 9'],
      ['모두 같은 번호인 경우', '2 3\n4 4\n4 4 4', '4 4 4 4 4'],
      ['자릿수가 다른 경우', '2 2\n9 100\n10 99', '9 10 99 100'],
      ['번갈아 서는 가장 긴 두 줄', () => '500 500\n' + repeat(500, i => i * 2 + 1) + '\n' + repeat(500, i => i * 2 + 2), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['합친 줄의 맨 앞에는 누가 설 수 있나요?', '두 줄의 맨 앞 사람 가운데 번호가 작은 사람뿐입니다. 그 사람을 옮기면 같은 질문을 되풀이할 수 있습니다.', '두 줄이 모두 남아 있는 동안 맨 앞끼리 견줘 작은 쪽을 새 줄 끝에 잇습니다. 한 줄이 끝나면 남은 줄을 통째로 잇습니다.'],
      method: '두 줄이 이미 정리돼 있으므로 뒤쪽은 볼 필요가 없습니다. 남은 줄은 한 사람씩 옮기지 않고 화살표 하나로 이을 수 있습니다. 병합 정렬의 합치기와 같은 방법입니다.',
      walk: '1, 2를 옮기고 5와 5 가운데 하나를, 이어서 남은 5와 6, 7을 옮깁니다. 뒷줄이 끝나 9를 이으면 1 2 5 5 6 7 9입니다.',
      cost: '사람마다 한 번씩 옮기므로 두 줄의 길이를 더한 만큼입니다.',
      python: '새 줄 앞에 빈 노드를 하나 두면 첫 사람을 따로 다루지 않아도 됩니다.',
      c: '새 노드를 만들지 않고 있던 노드를 옮겨 이으면 자리를 더 쓰지 않습니다.',
      traps: [[[1, 2], '한 줄이 먼저 끝났을 때 남은 줄을 잊지 않았는지 보세요.'], [[3], '번호가 같아도 사람은 다릅니다. 하나로 줄이지 마세요.'], [[4], '번호를 글자가 아니라 수로 견줘야 합니다.'], [[5], '한 사람을 이을 때마다 새 줄의 끝을 찾아가면 느립니다. 끝을 기억하세요.']],
    },
    python: { top: pyNode, body: raw`def build(values):
    head = None
    for value in reversed(values):
        head = Node(value, head)
    return head

first, second = build(a), build(b)
start = end = Node(0)
while first and second:
    if first.value <= second.value:
        end.next = first
        first = first.next
    else:
        end.next = second
        second = second.next
    end = end.next
end.next = first or second  # 남은 줄을 통째로 잇는다
head = start.next` + pyShow },
    c: { top: cNode + '\n\n' + raw`struct Node *build(const int *values, int count) {
    struct Node *head = NULL;
    for (int i = count - 1; i >= 0; i--) {
        head = make(values[i], head);
    }
    return head;
}`, body: raw`struct Node *first = build(a, n), *second = build(b, m);
struct Node start = {0, NULL};
struct Node *end = &start;
while (first != NULL && second != NULL) {
    if (first->value <= second->value) {
        end->next = first;
        first = first->next;
    } else {
        end->next = second;
        second = second->next;
    }
    end = end->next;
}
end->next = first != NULL ? first : second;  // 남은 줄을 통째로 잇는다
show(start.next);` },
    js: { top: list, body: raw`let first = build(a), second = build(b);
const start = new Node(0);
let end = start;
while (first && second) {
  if (first.value <= second.value) {
    end.next = first;
    first = first.next;
  } else {
    end.next = second;
    second = second.next;
  }
  end = end.next;
}
end.next = first ?? second; // 남은 줄을 통째로 잇는다
console.log(toArray(start.next).join(' '));` },
  },
  {
    id: 'DS-0306', title: '메아리 지우기', level: '기초', tags: ['중복 제거', '이웃 비교'],
    statement: '골짜기에서 같은 소리가 연달아 들리면 뒤의 것은 메아리입니다. 연달아 나온 같은 값은 하나만 남기세요. 떨어져서 다시 나온 값은 메아리가 아닙니다.',
    spec: chain(1000, '소리의 수', '소리', [0, 2]), shape: 'line',
    output: '남은 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['7\n3 3 1 1 1 3 2', '3 1 3 2'], ['1\n5', '5']],
    hidden: [
      ['모두 같은 값인 경우', '4\n7 7 7 7', '7'],
      ['메아리가 없는 경우', '4\n1 2 1 2', '1 2 1 2'],
      ['메아리가 맨 뒤에 있는 경우', '5\n1 2 3 3 3', '1 2 3'],
      ['0이 이어지는 경우', '5\n0 0 -1 -1 0', '0 -1 0'],
      ['같은 값만 있는 가장 긴 입력', () => '1000\n' + repeat(1000, () => -10000), '-10000'],
    ],
    guide: {
      hints: ['지금 칸과 바로 다음 칸만 견줘 보세요.', '다음 칸의 값이 같으면 다음 칸을 건너뛰게 잇습니다. 이때 지금 칸은 그대로 있어야 합니다.', '맨 앞에서 시작합니다. 다음 칸의 값이 같으면 다음을 한 칸 건너뛰게 하고, 다르면 한 칸 옮겨 갑니다. 다음 칸이 없으면 끝냅니다.'],
      method: '지운 뒤 바로 옮겨 가면 세 번 이상 이어진 값이 남습니다. 지웠을 때는 제자리에 머물러 새로 다음이 된 칸을 다시 견줘야 합니다.',
      walk: '3 다음의 3을 건너뛰고, 1 뒤의 1을 두 번 건너뜁니다. 뒤의 3은 떨어져 있어 남으므로 3 1 3 2입니다.',
      cost: '칸마다 한 번 견주므로 길이에 비례합니다.',
      python: 'set으로 중복을 없애면 떨어져 있던 값까지 사라지고 순서도 보장되지 않습니다.',
      c: '건너뛴 노드는 연결을 바꾸기 전에 따로 가리켜 두었다가 free로 돌려줍니다.',
      traps: [[[1, 5], '세 번 넘게 이어져도 하나만 남아야 합니다. 지운 뒤 바로 옮겨 가고 있지 않은지 보세요.'], [[2], '떨어진 같은 값은 지우지 않습니다.'], [[3], '맨 뒤의 메아리도 지우는지 확인하세요.'], [[4], '값이 0인 칸을 빈 칸으로 여기지 마세요.']],
    },
    python: py(raw`node = head
while node.next:
    if node.next.value == node.value:
        node.next = node.next.next  # 메아리를 건너뛰고 제자리에 머문다
    else:
        node = node.next`),
    c: c(raw`struct Node *node = head;
while (node->next != NULL) {
    if (node->next->value == node->value) {
        struct Node *echo = node->next;
        node->next = echo->next;  // 메아리를 건너뛰고 제자리에 머문다
        free(echo);
    } else {
        node = node->next;
    }
}`),
    js: { top: list, body: raw`const head = build(a);
let node = head;
while (node.next) {
  if (node.next.value === node.value) node.next = node.next.next; // 메아리를 건너뛰고 제자리에 머문다
  else node = node.next;
}
console.log(toArray(head).join(' '));` },
  },
  {
    id: 'DS-0307', title: '키 작은 사람 먼저', level: '기초', tags: ['나누기', '순서 유지'],
    statement: '사진을 찍으려고 키가 X보다 작은 사람을 모두 앞쪽으로 보냅니다. 앞으로 간 사람들끼리, 그리고 남은 사람들끼리는 서 있던 순서를 바꾸지 않습니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 1000 }, { name: 'x', what: '기준 키', low: 1, high: 300, small: [3, 7] }], lists: [{ name: 'a', count: 'n', what: '키', low: 1, high: 300 }] }, shape: 'line',
    output: '바꾼 뒤의 키를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6 160\n170 150 160 140 180 155', '150 140 155 170 160 180'], ['2 100\n120 110', '120 110']],
    hidden: [
      ['모두 기준보다 작은 경우', '3 200\n150 120 180', '150 120 180'],
      ['기준과 같은 사람이 있는 경우', '3 5\n6 5 4', '4 6 5'],
      ['작은 사람이 맨 뒤에만 있는 경우', '4 100\n130 120 110 90', '90 130 120 110'],
      ['한 사람뿐인 경우', '1 1\n300', '300'],
      ['번갈아 서 있는 가장 긴 줄', () => '1000 150\n' + repeat(1000, i => i % 2 ? 100 : 200), () => repeat(1000, i => i < 500 ? 100 : 200)],
    ],
    guide: {
      hints: ['한 번에 한 줄을 고치려 하지 말고 두 줄로 나누어 보세요.', '작은 사람의 줄과 나머지 줄을 따로 만들고 각각 끝에 붙이면 순서가 저절로 지켜집니다.', '앞에서부터 한 사람씩 기준과 견줘 알맞은 줄의 끝에 잇습니다. 다 나눈 뒤 작은 줄의 끝에 나머지 줄의 처음을 잇습니다.'],
      method: '키 순서로 정렬하는 것이 아닙니다. 기준과 같은 사람은 남는 쪽입니다. 작은 사람이 한 명도 없을 수 있으므로 첫 사람을 특별하게 다루지 않도록 앞에 빈 노드를 둡니다.',
      walk: '160보다 작은 사람은 차례로 150, 140, 155이고 나머지는 170, 160, 180입니다. 이으면 150 140 155 170 160 180입니다.',
      cost: '한 사람씩 한 번만 옮기므로 사람 수에 비례합니다.',
      python: '두 줄의 시작마다 빈 노드를 두고, 마지막에 그 다음부터 쓰면 됩니다.',
      c: '남은 줄의 마지막 next를 NULL로 끊지 않으면 앞으로 간 사람을 다시 가리킬 수 있습니다.',
      traps: [[[1, 4], '한쪽 줄이 비어 있어도 잘 이어지는지 확인하세요.'], [[2], '기준과 같은 사람은 앞으로 보내지 않습니다.'], [[3, 5], '맨 앞에 끼워 넣으면 작은 사람들의 순서가 거꾸로 됩니다.']],
    },
    python: py(raw`small = small_end = Node(0)
rest = rest_end = Node(0)
node = head
while node:
    if node.value < x:
        small_end.next = node
        small_end = node
    else:
        rest_end.next = node
        rest_end = node
    node = node.next
rest_end.next = None  # 옛 연결을 끊는다
small_end.next = rest.next
head = small.next`),
    c: c(raw`struct Node small = {0, NULL}, rest = {0, NULL};
struct Node *smallEnd = &small, *restEnd = &rest;
for (struct Node *node = head; node != NULL; node = node->next) {
    if (node->value < x) {
        smallEnd->next = node;
        smallEnd = node;
    } else {
        restEnd->next = node;
        restEnd = node;
    }
}
restEnd->next = NULL;  // 옛 연결을 끊는다
smallEnd->next = rest.next;
head = small.next;`),
    js: { top: list, body: raw`const small = new Node(0), rest = new Node(0);
let smallEnd = small, restEnd = rest;
for (let node = build(a); node; node = node.next) {
  if (node.value < x) {
    smallEnd.next = node;
    smallEnd = node;
  } else {
    restEnd.next = node;
    restEnd = node;
  }
}
restEnd.next = null; // 옛 연결을 끊는다
smallEnd.next = rest.next;
console.log(toArray(small.next).join(' '));` },
  },
  {
    id: 'DS-0308', title: 'K칸씩 거꾸로 잇기', level: '중급', tags: ['뒤집기', '묶음 처리'],
    statement: '이어진 객차를 앞에서부터 K칸씩 묶어 묶음마다 순서를 거꾸로 합니다. 마지막에 K칸이 안 되게 남은 객차는 그대로 둡니다.',
    spec: withK(1000, '묶음의 크기', '객차 수', '객차의 값'), shape: 'line', output: '바꾼 뒤의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['7 3\n1 2 3 4 5 6 7', '3 2 1 6 5 4 7'], ['4 2\n9 8 7 6', '8 9 6 7']],
    hidden: [
      ['묶음의 크기가 1인 경우', '4 1\n1 2 3 4', '1 2 3 4'],
      ['전체가 한 묶음인 경우', '4 4\n1 2 3 4', '4 3 2 1'],
      ['남은 객차가 묶음보다 하나 적은 경우', '5 3\n1 2 3 4 5', '3 2 1 4 5'],
      ['객차가 하나인 경우', '1 1\n-9', '-9'],
      ['두 칸씩 바꾸는 가장 긴 기차', () => '1000 2\n' + repeat(1000, i => i), () => repeat(1000, i => i % 2 ? i - 1 : i + 1)],
      ['조금 남는 가장 긴 기차', () => '1000 999\n' + repeat(1000, i => i), () => repeat(1000, i => i < 999 ? 998 - i : 999)],
    ],
    guide: {
      hints: ['뒤집기 전에 K칸이 정말 남아 있는지 먼저 확인해야 합니다.', '한 묶음을 뒤집으면 맨 앞이던 칸이 그 묶음의 끝이 됩니다. 다음 묶음은 거기에 이어야 합니다.', '묶음 앞의 칸을 기억하고 K칸 뒤가 있는지 셉니다. 있으면 묶음 안의 화살표를 하나씩 뒤로 돌리고, 앞의 칸과 새 처음을, 새 끝과 다음 묶음을 잇습니다. 이제 새 끝이 묶음 앞의 칸이 됩니다.'],
      method: '화살표를 돌리는 동안 다음 칸의 주소를 먼저 옮겨 두어야 뒤쪽을 잃지 않습니다. 묶음의 경계마다 앞과 뒤를 다시 잇는 두 줄이 이 문제의 핵심입니다. 앞에 빈 노드를 두면 첫 묶음도 똑같이 처리됩니다.',
      walk: '1, 2, 3을 뒤집어 3 2 1, 4, 5, 6을 뒤집어 6 5 4입니다. 7은 혼자 남아 그대로이므로 3 2 1 6 5 4 7입니다.',
      cost: '칸마다 세는 데 한 번, 돌리는 데 한 번이므로 길이에 비례합니다.',
      python: '재귀로 묶음마다 부르면 묶음이 많을 때 깊이 제한에 걸립니다. 반복문을 쓰세요.',
      c: '포인터 변수의 이름을 before, first, next처럼 역할로 지으면 덜 헷갈립니다.',
      traps: [[[1, 4], '한 칸씩 묶으면 아무것도 바뀌지 않아야 합니다.'], [[2], '묶음이 하나뿐일 때 head가 새 처음으로 바뀌는지 보세요.'], [[3, 6], '남은 칸이 모자라면 뒤집지 않습니다. 세기 전에 뒤집기 시작하면 안 됩니다.'], [[5], '묶음 사이를 이을 때 앞 묶음의 끝을 처음부터 찾아가면 느립니다.']],
    },
    python: py(raw`start = Node(0, head)
before = start  # 뒤집을 묶음의 바로 앞 칸
while True:
    last = before
    for _ in range(k):
        last = last.next
        if last is None:
            break
    if last is None:
        break  # K칸이 남지 않았다
    first, after = before.next, last.next
    done, node = after, first
    while node is not after:
        node.next, done, node = done, node, node.next
    before.next = last
    before = first  # 뒤집힌 묶음의 끝
head = start.next`),
    c: c(raw`struct Node start = {0, head};
struct Node *before = &start;  // 뒤집을 묶음의 바로 앞 칸
while (1) {
    struct Node *last = before;
    for (int i = 0; i < k && last != NULL; i++) {
        last = last->next;
    }
    if (last == NULL) {
        break;  // K칸이 남지 않았다
    }
    struct Node *first = before->next, *after = last->next;
    struct Node *done = after, *node = first;
    while (node != after) {
        struct Node *next = node->next;
        node->next = done;
        done = node;
        node = next;
    }
    before->next = last;
    before = first;  // 뒤집힌 묶음의 끝
}
head = start.next;`),
    js: { top: list, body: raw`const start = new Node(0, build(a));
let before = start; // 뒤집을 묶음의 바로 앞 칸
while (true) {
  let last = before;
  for (let i = 0; i < k && last; i++) last = last.next;
  if (!last) break; // K칸이 남지 않았다
  const first = before.next, after = last.next;
  let done = after, node = first;
  while (node !== after) {
    const next = node.next;
    node.next = done;
    done = node;
    node = next;
  }
  before.next = last;
  before = first; // 뒤집힌 묶음의 끝
}
console.log(toArray(start.next).join(' '));` },
  },
  {
    id: 'DS-0309', title: '돌고 도는 안내판', level: '중급', tags: ['고리 찾기', '토끼와 거북이'],
    statement: '안내판 1번부터 N번까지 있고, 안내판마다 다음에 볼 안내판의 번호가 적혀 있습니다. 0이면 끝입니다. 1번에서 시작해 따라가면 같은 안내판을 다시 만나 빙빙 돌 수도 있습니다. 처음으로 두 번째 보게 되는 안내판을 찾으세요.',
    spec: { head: [{ name: 'n', what: '안내판 수', low: 1, high: 100000 }], lists: [{ name: 'next', count: 'n', what: '다음 번호', low: 0, high: 'n' }] }, shape: 'one',
    output: '처음으로 다시 만나는 안내판의 번호를 출력하세요. 끝에 닿으면 0을 출력하세요.',
    samples: [['5\n2 3 4 5 3', '3'], ['3\n2 3 0', '0']],
    hidden: [
      ['자기 자신을 가리키는 경우', '1\n1', '1'],
      ['1번으로 돌아오는 경우', '4\n3 1 2 0', '1'],
      ['돌지만 1번에서는 갈 수 없는 경우', '4\n0 3 4 2', '0'],
      ['번호가 커졌다 작아지는 경우', '6\n5 1 6 3 4 4', '4'],
      ['모두 지나 끝나는 가장 긴 길', () => '100000\n' + repeat(100000, i => i < 99999 ? i + 2 : 0), '0'],
      ['끝에서 가운데로 돌아오는 가장 긴 길', () => '100000\n' + repeat(100000, i => i < 99999 ? i + 2 : 50000), '50000'],
    ],
    guide: {
      hints: ['지나온 안내판을 어떻게 기억하면 다시 만났는지 바로 알 수 있을까요?', '번호마다 봤다는 표시를 남기면 됩니다. 표시된 번호를 만나는 순간이 답입니다.', '1번에서 시작합니다. 지금 번호가 0이면 0을 답하고, 이미 표시됐으면 그 번호를 답합니다. 아니면 표시하고 적힌 번호로 옮깁니다.'],
      method: '표시를 쓰면 자리가 N만큼 필요합니다. 한 번에 한 칸 가는 자리와 두 칸 가는 자리를 함께 움직이면 표시 없이도 찾을 수 있습니다. 둘이 만난 뒤 하나를 1번으로 되돌려 함께 한 칸씩 가면 고리의 시작에서 다시 만납니다.',
      walk: '1, 2, 3, 4, 5를 지나 5번이 3을 가리킵니다. 3은 이미 봤으므로 답은 3입니다.',
      cost: '안내판마다 많아야 한 번 표시하므로 N에 비례합니다.',
      python: '번호가 1부터이므로 표시할 리스트를 N + 1칸으로 만들고, 다음 번호는 next[번호 − 1]에서 읽습니다.',
      c: '표시할 배열은 main 밖에 두면 저절로 0으로 시작합니다.',
      traps: [[[1, 2], '1번 자신이 답일 수 있습니다. 시작하기 전에 1번을 표시했는지에 따라 달라집니다.'], [[3], '갈 수 없는 고리는 상관없습니다. 1번에서 따라간 길만 보세요.'], [[4], '가장 작은 번호나 가장 큰 번호가 아니라 처음 다시 만나는 번호입니다.'], [[5, 6], '새 안내판마다 지나온 목록을 모두 뒤지면 시간이 모자랍니다.']],
    },
    python: raw`seen = [False] * (n + 1)
sign = 1
while sign != 0 and not seen[sign]:
    seen[sign] = True
    sign = next[sign - 1]
print(sign)`,
    c: { top: 'int seen[100001];', body: raw`int sign = 1;
while (sign != 0 && !seen[sign]) {
    seen[sign] = 1;
    sign = next[sign - 1];
}
printf("%d\n", sign);` },
    js: raw`const seen = Array(n + 1).fill(false);
let sign = 1;
while (sign !== 0 && !seen[sign]) {
  seen[sign] = true;
  sign = next[sign - 1];
}
console.log(sign);`,
  },
  {
    id: 'DS-0310', title: '양 끝에서 번갈아 잇기', level: '중급', tags: ['가운데 찾기', '뒤집기', '합치기'],
    statement: '이어진 카드를 맨 앞, 맨 뒤, 앞에서 둘째, 뒤에서 둘째 순서로 번갈아 다시 잇습니다.',
    spec: chain(1000, '카드 수', '카드의 값'), shape: 'line', output: '다시 이은 카드의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5\n1 2 3 4 5', '1 5 2 4 3'], ['4\n10 20 30 40', '10 40 20 30']],
    hidden: [
      ['카드가 하나인 경우', '1\n6', '6'],
      ['카드가 두 장인 경우', '2\n5 6', '5 6'],
      ['카드가 세 장인 경우', '3\n1 2 3', '1 3 2'],
      ['같은 값이 섞인 경우', '6\n4 4 1 1 4 2', '4 2 4 4 1 1'],
      ['가장 긴 줄', () => '1000\n' + repeat(1000, i => i), () => repeat(1000, i => i % 2 ? 999 - (i - 1) / 2 : i / 2)],
    ],
    guide: {
      hints: ['뒤쪽 절반이 거꾸로 이어져 있다면 얼마나 쉬울까요?', '가운데에서 줄을 끊고 뒤쪽을 뒤집으면, 두 줄에서 한 장씩 번갈아 가져오는 문제가 됩니다.', '한 칸씩 가는 자리와 두 칸씩 가는 자리로 가운데를 찾습니다. 뒤쪽을 끊어 뒤집은 다음, 앞줄에서 하나, 뒷줄에서 하나씩 번갈아 잇습니다.'],
      method: '가운데 찾기, 뒤집기, 합치기라는 세 가지를 차례로 합니다. 맨 뒤를 매번 처음부터 찾아가면 길이의 제곱만큼 걸립니다. 장수가 홀수면 앞줄이 한 장 더 길고 마지막에 그 한 장이 남습니다.',
      walk: '앞줄은 1, 2, 3이고 뒷줄 4, 5를 뒤집어 5, 4입니다. 번갈아 이으면 1 5 2 4 3입니다.',
      cost: '세 번 훑으므로 길이에 비례합니다.',
      python: '두 줄을 번갈아 이을 때는 두 줄의 다음 카드를 먼저 옮겨 적은 뒤 화살표를 바꾸세요.',
      c: '앞줄의 끝을 NULL로 끊지 않으면 뒤집은 줄과 얽혀 끝없이 돕니다.',
      traps: [[[1, 2, 3], '짧은 줄에서 가운데를 찾을 때 없는 칸을 보지 않는지 확인하세요.'], [[4], '값이 같은 카드가 있어 값으로 자리를 찾으면 안 됩니다.'], [[5], '한 장마다 맨 뒤를 새로 찾으면 길이가 두 배일 때 네 배로 느려집니다.']],
    },
    python: py(raw`slow, fast = head, head
while fast.next and fast.next.next:
    slow = slow.next
    fast = fast.next.next
back, slow.next = slow.next, None  # 가운데에서 끊는다
turned = None
while back:
    back.next, turned, back = turned, back, back.next
front = head
while turned:
    front_next, turned_next = front.next, turned.next
    front.next = turned
    turned.next = front_next
    front, turned = front_next, turned_next`),
    c: c(raw`struct Node *slow = head, *fast = head;
while (fast->next != NULL && fast->next->next != NULL) {
    slow = slow->next;
    fast = fast->next->next;
}
struct Node *back = slow->next, *turned = NULL;
slow->next = NULL;  // 가운데에서 끊는다
while (back != NULL) {
    struct Node *next = back->next;
    back->next = turned;
    turned = back;
    back = next;
}
struct Node *front = head;
while (turned != NULL) {
    struct Node *frontNext = front->next, *turnedNext = turned->next;
    front->next = turned;
    turned->next = frontNext;
    front = frontNext;
    turned = turnedNext;
}`),
    js: { top: list, body: raw`const head = build(a);
let slow = head, fast = head;
while (fast.next && fast.next.next) {
  slow = slow.next;
  fast = fast.next.next;
}
let back = slow.next;
slow.next = null; // 가운데에서 끊는다
let turned = null;
while (back) {
  const next = back.next;
  back.next = turned;
  turned = back;
  back = next;
}
let front = head;
while (turned) {
  const frontNext = front.next, turnedNext = turned.next;
  front.next = turned;
  turned.next = frontNext;
  front = frontNext;
  turned = turnedNext;
}
console.log(toArray(head).join(' '));` },
  },
]);
