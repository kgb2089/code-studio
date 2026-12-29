import { heap } from '../jsParts';
import { raw, repeat, topicSet, type Values, type InputSpec } from './spec';

// 1번부터 세는 배열에 담은 최소 힙. 큰 값이 먼저 필요하면 부호를 바꾸어 넣는다.
const cHeap = (max: number, extra = '') => raw`int heap[${max + 1}], size = 0;  // 1번부터 쓰는 최소 힙
${extra}
void push(int value) {
    int at = ++size;
    while (at > 1 && heap[at / 2] > value) {
        heap[at] = heap[at / 2];
        at /= 2;
    }
    heap[at] = value;
}

int pop(void) {
    int top = heap[1], last = heap[size--], at = 1;
    while (at * 2 <= size) {
        int child = at * 2;
        if (child < size && heap[child + 1] < heap[child]) {
            child++;
        }
        if (heap[child] >= last) {
            break;
        }
        heap[at] = heap[child];
        at = child;
    }
    heap[at] = last;
    return top;
}`;
const isHeap = (a: readonly number[]) => a.every((value, i) => i === 0 || a[(i - 1) >> 1] <= value);
const heapInput = (extraHead: NonNullable<InputSpec['head']>): InputSpec => ({ head: [{ name: 'n', what: '칸 수', low: 1, high: 10000 }, ...extraHead], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high: 10000 }],
  extra: { note: '주어지는 배열은 언제나 올바른 최소 힙입니다.', check: ({ lists }: Values) => isHeap(lists.a[0]), fix: ({ lists }) => heapify(lists.a[0]) } });
function heapify(a: number[]) {
  for (let i = 1; i < a.length; i++) for (let at = i; at > 0 && a[at] < a[(at - 1) >> 1]; at = (at - 1) >> 1) [a[at], a[(at - 1) >> 1]] = [a[(at - 1) >> 1], a[at]];
}

export default topicSet('ds-heap', '힙', [
  {
    id: 'DS-1001', title: '비상 연락망의 위와 아래', level: '입문', tags: ['번호 계산', '완전 이진 트리'],
    statement: '비상 연락망은 1번부터 N번까지를 위에서 아래로, 왼쪽에서 오른쪽으로 빈틈없이 채운 이진 트리입니다. 1번이 맨 위입니다. X번에게 연락하는 사람과, X번이 연락할 왼쪽과 오른쪽 사람의 번호를 구하세요.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 1000000000, small: [1, 20] }, { name: 'x', what: '번호', low: 1, high: 'n', small: [1, 20] }] }, shape: 'line',
    output: 'X번의 위, 왼쪽 아래, 오른쪽 아래 번호를 공백으로 구분해 출력하세요. 없는 사람은 0으로 출력하세요.',
    samples: [['10 5', '2 10 0'], ['7 3', '1 6 7']],
    hidden: [
      ['아래에 아무도 없는 경우', '10 6', '3 0 0'],
      ['혼자뿐인 경우', '1 1', '0 0 0'],
      ['맨 위의 사람', '2 1', '0 2 0'],
      ['맨 마지막 사람', '9 9', '4 0 0'],
      ['사람이 아주 많은 경우', '1000000000 500000000', '250000000 1000000000 0'],
    ],
    guide: {
      hints: ['1번부터 차례로 그림을 그려 보세요. 2번의 아래는 4번과 5번입니다.', '아래쪽 번호는 두 배와 두 배보다 하나 큰 수입니다. 위쪽은 반대로 계산합니다.', '위는 X를 2로 나눈 몫입니다. 아래의 두 번호가 N보다 크면 없는 사람이므로 0으로 바꿉니다.'],
      method: '빈틈없이 채운 트리는 번호만으로 위아래를 찾을 수 있습니다. 그래서 힙은 화살표 없이 배열 하나에 담습니다.',
      walk: '5번의 위는 2번입니다. 아래는 10번과 11번인데 11번은 없으므로 2 10 0입니다.',
      cost: '곱하기와 나누기 몇 번이면 끝나므로 사람 수와 관계없이 일정합니다.',
      python: '몫은 //로 구합니다. /를 쓰면 소수점이 붙습니다.',
      c: '정수끼리의 나누기는 몫만 남습니다. 두 배를 해도 int를 넘지 않는 크기입니다.',
      traps: [[[1, 4], '왼쪽도 없을 수 있습니다. 두 번호를 각각 N과 견주세요.'], [[2, 3], '맨 위의 사람은 위가 없습니다. 1을 2로 나눈 몫이 0이라 따로 나누지 않아도 됩니다.'], [[5], '트리를 실제로 만들지 말고 번호만 계산하세요.']],
    },
    python: raw`left, right = 2 * x, 2 * x + 1
print(x // 2, left if left <= n else 0, right if right <= n else 0)`,
    c: raw`int left = 2 * x, right = 2 * x + 1;
printf("%d %d %d\n", x / 2, left <= n ? left : 0, right <= n ? right : 0);`,
    js: raw`const left = 2 * x, right = 2 * x + 1;
console.log(Math.floor(x / 2), left <= n ? left : 0, right <= n ? right : 0);`,
  },
  {
    id: 'DS-1002', title: '가벼운 짐부터 내리기', level: '입문', tags: ['최소 힙', '넣고 꺼내기'],
    statement: '수레에 짐을 싣고 내린 기록입니다. 양수는 그 무게의 짐을 실었다는 뜻이고, 0은 지금 수레에 있는 짐 가운데 가장 가벼운 것을 내렸다는 뜻입니다. 수레가 비어 있을 때의 0은 무시합니다.',
    spec: { head: [{ name: 'n', what: '기록 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '기록', low: 0, high: 10000, small: [0, 9] }],
      extra: { fix: ({ lists }) => { lists.a[0] = lists.a[0].map((v, i) => i % 3 === 2 ? 0 : v); } } }, shape: 'line',
    output: '내린 짐의 무게를 모두 더한 값과 수레에 남은 짐의 수를 공백으로 구분해 출력하세요.',
    samples: [['7\n5 3 8 0 2 0 4', '5 3'], ['3\n0 6 0', '6 0']],
    hidden: [
      ['내린 뒤 더 가벼운 짐을 싣는 경우', '4\n9 0 1 2', '9 2'],
      ['한 번도 내리지 않은 경우', '3\n4 4 4', '0 3'],
      ['빈 수레에서 여러 번 내리려 한 경우', '5\n0 0 7 0 0', '7 0'],
      ['무게가 같은 짐이 있는 경우', '5\n2 2 5 0 0', '4 1'],
      ['싣고 내리기가 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 50000 ? 10000 - i % 10000 : 0), '250025000 0'],
    ],
    guide: {
      hints: ['예시 1에서 두 번 내린 짐의 무게는 각각 얼마인가요?', '언제나 가장 작은 값만 꺼내면 됩니다. 나머지의 순서는 알 필요가 없습니다.', '최소 힙을 비워 두고 시작합니다. 양수면 넣고, 0이면 비어 있지 않을 때 하나를 꺼내 합에 더합니다. 마지막에 힙의 크기를 셉니다.'],
      method: '힙은 가장 작은 값 하나만 빨리 알려 주는 자료구조입니다. 전체를 정렬해 두는 것보다 할 일이 적습니다.',
      walk: '5, 3, 8에서 3을 내리고, 5, 8, 2에서 2를 내려 합은 5입니다. 5, 8, 4가 남아 3개입니다.',
      cost: '기록마다 힙의 높이만큼만 움직이므로 N에 로그 N을 곱한 만큼입니다.',
      python: 'heapq의 heappush와 heappop을 씁니다. 빈 리스트에서 꺼내면 오류가 나므로 먼저 확인하세요.',
      c: '힙은 직접 만듭니다. 넣는 함수와 꺼내는 함수를 나누어 두면 다른 문제에도 쓸 수 있습니다.',
      traps: [[[1], '모두 실은 뒤에 한꺼번에 내리는 것이 아닙니다. 그때 수레에 있는 짐만 봅니다.'], [[2, 3], '내린 짐이 없으면 합은 0입니다. 빈 수레의 0은 무시하세요.'], [[4], '무게가 같아도 서로 다른 짐입니다.'], [[5], '내릴 때마다 모든 짐을 훑으면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`cart = []
total = 0
for weight in a:
    if weight > 0:
        heapq.heappush(cart, weight)
    elif cart:
        total += heapq.heappop(cart)
print(total, len(cart))` },
    c: { top: cHeap(100000), body: raw`int total = 0;
for (int i = 0; i < n; i++) {
    if (a[i] > 0) {
        push(a[i]);
    } else if (size > 0) {
        total += pop();
    }
}
printf("%d %d\n", total, size);` },
    js: { top: heap, body: raw`const cart = new Heap((a, b) => a < b);
let total = 0;
for (const weight of a) {
  if (weight > 0) cart.push(weight);
  else if (cart.size > 0) total += cart.pop();
}
console.log(total, cart.size);` },
  },
  {
    id: 'DS-1003', title: '규칙이 깨진 첫 칸', level: '입문', tags: ['힙 조건', '부모와 비교'],
    statement: '배열의 1번 칸을 맨 위로 하는 완전 이진 트리가 있습니다. 최소 힙이라면 어느 칸의 값도 바로 위 칸의 값보다 작지 않습니다. 이 규칙을 어긴 칸 가운데 번호가 가장 작은 것을 구하세요.',
    spec: { head: [{ name: 'n', what: '칸 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high: 10000, small: [1, 9] }],
      extra: { fix: ({ lists }, { chance, int }) => { const a = lists.a[0]; if (chance(0.8)) { for (let i = 1; i < a.length; i++) a[i] = Math.max(a[i], a[(i - 1) >> 1]); if (chance(0.6)) a[a.length - 1] = int(1, 9); } } } }, shape: 'one',
    output: '바로 위 칸보다 값이 작은 칸의 번호를 출력하세요. 모두 규칙을 지키면 0을 출력하세요.',
    samples: [['6\n2 3 4 9 1 7', '5'], ['4\n1 1 2 5', '0']],
    hidden: [
      ['앞 칸보다 작지만 규칙은 지키는 경우', '5\n1 5 2 6 7', '0'],
      ['두 번째 칸부터 어긴 경우', '3\n4 3 5', '2'],
      ['한 칸뿐인 경우', '1\n8', '0'],
      ['어긴 칸이 여럿인 경우', '7\n3 5 6 4 8 2 1', '4'],
      ['마지막 칸만 어긴 경우', () => '100000\n' + repeat(100000, i => i < 99999 ? Math.floor(i / 10) + 1 : 1), '100000'],
    ],
    guide: {
      hints: ['5번 칸의 바로 위는 몇 번 칸인가요?', '모든 칸이 바로 위 칸만 확인하면 트리 전체의 규칙을 확인한 것입니다.', '2번 칸부터 차례로, 번호를 2로 나눈 몫의 칸과 견줍니다. 더 작은 칸을 처음 만나면 그 번호가 답입니다.'],
      method: '힙은 왼쪽과 오른쪽의 순서를 정하지 않습니다. 위와 아래의 규칙만 지키면 되므로 배열이 정렬되어 있지 않아도 됩니다.',
      walk: '2번과 3번은 2보다 크고 4번은 3보다 큽니다. 5번의 1은 2번 칸의 3보다 작으므로 답은 5입니다.',
      cost: '칸마다 한 번만 견주므로 칸의 수만큼입니다.',
      python: '리스트는 0번부터 셉니다. 0번부터 셀 때 위쪽 칸은 번호에서 1을 뺀 뒤 2로 나눈 몫입니다.',
      c: '배열을 0번부터 채웠다면 번호를 1씩 옮겨 계산하는 것을 잊지 마세요.',
      traps: [[[1], '바로 앞 칸이 아니라 바로 위 칸과 견주세요.'], [[2, 4], '번호가 가장 작은 것을 찾으면 바로 멈춥니다.'], [[3], '맨 위 칸은 견줄 칸이 없습니다.'], [[5], '마지막 칸까지 확인했는지 보세요.']],
    },
    python: raw`answer = 0
for i in range(2, n + 1):
    if a[i - 1] < a[i // 2 - 1]:  # 배열은 0번부터 센다
        answer = i
        break
print(answer)`,
    c: raw`int answer = 0;
for (int i = 2; i <= n && answer == 0; i++) {
    if (a[i - 1] < a[i / 2 - 1]) {  // 배열은 0번부터 센다
        answer = i;
    }
}
printf("%d\n", answer);`,
    js: raw`let answer = 0;
for (let i = 2; i <= n; i++) {
  if (a[i - 1] < a[Math.floor(i / 2) - 1]) { // 배열은 0번부터 센다
    answer = i;
    break;
  }
}
console.log(answer);`,
  },
  {
    id: 'DS-1004', title: '힙의 맨 끝에 끼어들기', level: '기초', tags: ['올려 보내기', '교환'],
    statement: '배열에 담은 최소 힙이 있습니다. 새 값 X를 맨 끝 칸에 넣은 뒤, 바로 위 칸의 값이 더 크면 서로 바꾸는 일을 되풀이합니다. 위 칸의 값이 크지 않거나 맨 위에 닿으면 멈춥니다. 끝난 뒤의 배열을 구하세요.',
    spec: heapInput([{ name: 'x', what: '새 값', low: 1, high: 10000 }]), shape: 'line',
    output: 'N+1칸의 값을 1번 칸부터 공백으로 구분해 출력하세요.',
    samples: [['5 3\n1 5 4 9 6', '1 5 3 9 6 4'], ['1 7\n7', '7 7']],
    hidden: [
      ['맨 위까지 올라가는 경우', '6 1\n2 3 4 5 6 7', '1 3 2 5 6 7 4'],
      ['움직이지 않는 경우', '3 9\n1 2 3', '1 2 3 9'],
      ['위 칸과 값이 같은 경우', '3 2\n1 2 5', '1 2 5 2'],
      ['왼쪽 자식으로 들어가는 경우', '3 1\n2 4 3', '1 2 3 4'],
      ['아주 큰 힙의 맨 위까지 가는 경우', () => '9999 1\n' + repeat(9999, i => i + 2), () => repeat(10000, i => i === 0 ? 1 : [10000, 5000, 2500, 1250, 625, 312, 156, 78, 39, 19, 9, 4, 2].includes(i + 1) ? ((i + 1) >> 1) + 1 : i + 2)],
    ],
    guide: {
      hints: ['새 값은 처음에 몇 번 칸에 놓이나요? 그 위 칸은 몇 번인가요?', '새 값이 지나가는 길은 끝 칸에서 맨 위까지 한 줄뿐입니다. 다른 칸은 볼 필요가 없습니다.', '새 값의 자리가 1보다 크고 위 칸의 값이 더 큰 동안 둘을 바꾸고, 자리를 2로 나눈 몫으로 옮깁니다.'],
      method: '맨 끝에 넣으면 빈틈없는 모양이 지켜지고, 올려 보내면 크기의 규칙이 지켜집니다. 바뀐 칸 말고는 원래 규칙을 지키고 있었으므로 그대로 두어도 됩니다.',
      walk: '3을 6번 칸에 넣습니다. 3번 칸의 4가 더 커서 바꾸고, 1번 칸의 1은 작으므로 멈춥니다. 1 5 3 9 6 4가 됩니다.',
      cost: '한 번에 한 층씩 올라가므로 많아야 트리의 높이만큼입니다.',
      python: 'heapq의 heappush도 똑같이 움직입니다. 여기서는 직접 바꾸며 과정을 익혀 보세요.',
      c: '칸이 하나 늘어나므로 배열을 새로 만들거나 넉넉하게 잡아야 합니다.',
      traps: [[[1, 5], '한 번만 바꾸고 멈추면 안 됩니다. 위 칸이 더 큰 동안 계속 올라갑니다.'], [[2], '위 칸이 더 작으면 제자리입니다.'], [[3], '값이 같으면 바꾸지 않습니다.'], [[4], '바꿀 때 형제 칸은 건드리지 않습니다.']],
    },
    python: raw`heap = [0] + a + [x]  # 0번 칸은 비워 둔다
at = n + 1
while at > 1 and heap[at // 2] > heap[at]:
    heap[at // 2], heap[at] = heap[at], heap[at // 2]
    at //= 2
print(*heap[1:])`,
    c: raw`static int heap[10002];  // 0번 칸은 비워 둔다
for (int i = 0; i < n; i++) {
    heap[i + 1] = a[i];
}
int at = n + 1;
heap[at] = x;
while (at > 1 && heap[at / 2] > heap[at]) {
    int up = heap[at / 2];
    heap[at / 2] = heap[at];
    heap[at] = up;
    at /= 2;
}
for (int i = 1; i <= n + 1; i++) {
    printf("%s%d", i > 1 ? " " : "", heap[i]);
}
printf("\n");`,
    js: raw`const heap = [0, ...a, x]; // 0번 칸은 비워 둔다
let at = n + 1;
while (at > 1) {
  const parent = Math.floor(at / 2);
  if (heap[parent] <= heap[at]) break;
  [heap[parent], heap[at]] = [heap[at], heap[parent]];
  at = parent;
}
console.log(heap.slice(1).join(' '));`,
  },
  {
    id: 'DS-1005', title: '맨 위를 K번 꺼낸 힙', level: '기초', tags: ['내려 보내기', '작은 자식'],
    statement: '배열에 담은 최소 힙에서 맨 위를 K번 꺼냅니다. 한 번 꺼낼 때마다 맨 끝 칸의 값을 맨 위로 옮기고 끝 칸을 없앱니다. 그런 다음 두 자식 가운데 더 작은 값이 자기보다 작으면 서로 바꾸는 일을 되풀이합니다. 두 자식의 값이 같으면 왼쪽을 고릅니다. 끝난 뒤의 배열을 구하세요.',
    spec: heapInput([{ name: 'k', what: '꺼내는 횟수', low: 1, high: 'n', small: [1, 3] }]), shape: 'line',
    output: '남은 칸의 값을 1번 칸부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['6 1\n1 2 3 7 4 5', '2 4 3 7 5'], ['2 2\n4 9', '0']],
    hidden: [
      ['오른쪽 자식이 더 작은 경우', '5 1\n1 5 2 6 7', '2 5 7 6'],
      ['두 자식의 값이 같은 경우', '5 1\n1 2 2 3 4', '2 3 2 4'],
      ['왼쪽 자식만 있는 경우', '3 1\n1 2 5', '2 5'],
      ['여러 번 꺼내는 경우', '7 3\n1 2 3 4 5 6 7', '4 5 6 7'],
      ['한 칸에서 꺼내는 경우', '1 1\n3', '0'],
      ['아주 큰 힙', () => '10000 9998\n' + repeat(10000, i => i + 1), '9999 10000'],
    ],
    guide: {
      hints: ['맨 위에 올라온 값은 어느 자식과 바꾸어야 규칙이 지켜질까요?', '더 큰 자식을 올리면 그 값이 작은 자식의 위에 놓여 규칙이 깨집니다.', '자리의 두 배가 칸 수보다 크지 않은 동안 되풀이합니다. 오른쪽 자식이 있고 더 작으면 오른쪽을, 아니면 왼쪽을 고릅니다. 고른 값이 자기보다 작을 때만 바꾸고 내려갑니다.'],
      method: '끝 칸을 옮기면 모양은 바로 맞고, 맨 위 한 칸만 규칙을 어깁니다. 그 값을 한 길로만 내려 보내면 다시 힙이 됩니다.',
      walk: '1을 꺼내고 5를 맨 위로 옮깁니다. 2와 바꾸고, 다시 7과 4 가운데 4와 바꾸어 2 4 3 7 5가 됩니다.',
      cost: '한 번 꺼낼 때마다 트리의 높이만큼이므로 K에 로그 N을 곱한 만큼입니다.',
      python: 'pop으로 끝 칸을 떼어 낸 뒤 남은 칸이 있을 때만 맨 위에 놓으세요.',
      c: '칸 수를 하나 줄이는 것만으로 끝 칸이 없어집니다. 남은 칸 수로 자식이 있는지 확인하세요.',
      traps: [[[1], '왼쪽 자식이 자기보다 작더라도 오른쪽이 더 작으면 오른쪽과 바꿉니다.'], [[2], '같은 값이면 왼쪽입니다. 견주는 기호를 확인하세요.'], [[3], '오른쪽 자식이 없을 때 배열 밖을 읽지 마세요.'], [[4, 6], '한 번 꺼낼 때마다 끝까지 내려 보낸 다음에 또 꺼냅니다.'], [[5], '남은 칸이 없으면 0을 출력하세요.']],
    },
    python: raw`heap = [0] + a  # 0번 칸은 비워 둔다
for _ in range(k):
    last = heap.pop()
    if len(heap) == 1:
        break
    heap[1] = last
    at, size = 1, len(heap) - 1
    while at * 2 <= size:
        child = at * 2
        if child < size and heap[child + 1] < heap[child]:
            child += 1  # 오른쪽이 더 작다
        if heap[child] >= heap[at]:
            break
        heap[at], heap[child] = heap[child], heap[at]
        at = child
print(*heap[1:] if len(heap) > 1 else [0])`,
    c: raw`static int heap[10001];  // 0번 칸은 비워 둔다
int size = n;
for (int i = 0; i < n; i++) {
    heap[i + 1] = a[i];
}
for (int i = 0; i < k; i++) {
    int at = 1;
    heap[1] = heap[size--];
    while (at * 2 <= size) {
        int child = at * 2;
        if (child < size && heap[child + 1] < heap[child]) {
            child++;  // 오른쪽이 더 작다
        }
        if (heap[child] >= heap[at]) {
            break;
        }
        int up = heap[child];
        heap[child] = heap[at];
        heap[at] = up;
        at = child;
    }
}
if (size == 0) {
    printf("0");
}
for (int i = 1; i <= size; i++) {
    printf("%s%d", i > 1 ? " " : "", heap[i]);
}
printf("\n");`,
    js: raw`const heap = [0, ...a]; // 0번 칸은 비워 둔다
for (let turn = 0; turn < k; turn++) {
  const last = heap.pop();
  if (heap.length === 1) break;
  heap[1] = last;
  const size = heap.length - 1;
  let at = 1;
  while (at * 2 <= size) {
    let child = at * 2;
    if (child < size && heap[child + 1] < heap[child]) child++; // 오른쪽이 더 작다
    if (heap[child] >= heap[at]) break;
    [heap[at], heap[child]] = [heap[child], heap[at]];
    at = child;
  }
}
console.log(heap.length > 1 ? heap.slice(1).join(' ') : 0);`,
  },
  {
    id: 'DS-1006', title: '지금까지의 K등 점수', level: '기초', tags: ['크기 K인 힙', '흐르는 자료'],
    statement: '대회 점수가 한 명씩 발표됩니다. 발표될 때마다 지금까지 나온 점수를 큰 것부터 세어 K번째 점수를 전광판에 보여 줍니다. 같은 점수가 여럿이면 각각 따로 셉니다. 아직 K명이 되지 않았으면 0을 보여 줍니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 50000 }, { name: 'k', what: '보여 줄 순위', low: 1, high: 50000, small: [1, 4] }], lists: [{ name: 'a', count: 'n', what: '점수', low: 1, high: 10000, small: [1, 6] }] }, shape: 'line',
    output: '발표될 때마다 보여 주는 점수를 공백으로 구분해 출력하세요.',
    samples: [['6 3\n5 2 8 1 9 6', '0 0 2 2 5 6'], ['1 1\n4', '4']],
    hidden: [
      ['같은 점수가 있는 경우', '5 2\n7 7 3 7 9', '0 7 7 7 7'],
      ['끝까지 K명이 되지 않는 경우', '3 5\n1 2 3', '0 0 0'],
      ['가장 높은 점수만 보는 경우', '4 1\n3 1 5 4', '3 3 5 5'],
      ['점수가 점점 낮아지는 경우', '4 2\n9 8 7 6', '0 8 8 8'],
      ['사람이 아주 많은 경우', () => '50000 25000\n' + repeat(50000, i => Math.floor(i / 5) + 1), () => repeat(50000, i => i < 24999 ? 0 : Math.floor((i - 24999) / 5) + 1)],
    ],
    guide: {
      hints: ['K등보다 낮은 점수는 나중에라도 K등이 될 수 있을까요?', '지금까지의 상위 K개만 남기면 됩니다. 그 가운데 가장 낮은 점수가 답입니다.', '최소 힙에 점수를 넣고, 개수가 K를 넘으면 가장 작은 것을 꺼냅니다. 개수가 K이면 맨 위가 답이고, 모자라면 0입니다.'],
      method: '큰 것을 찾는데 최소 힙을 쓰는 까닭은, 남긴 것 가운데 언제나 가장 작은 것을 버려야 하기 때문입니다.',
      walk: '5, 2, 8이 모이면 2가 셋째입니다. 1은 버려져 그대로 2, 9가 오면 5, 6이 오면 6입니다. 처음 두 번은 0입니다.',
      cost: '힙에 K개까지만 있으므로 사람마다 로그 K만큼입니다.',
      python: '힙의 맨 위는 0번 칸입니다. 꺼내지 않고 볼 수 있습니다.',
      c: '넣은 다음에 꺼내므로 힙의 자리는 K보다 하나 더 필요합니다.',
      traps: [[[1], '같은 점수도 한 명씩 셉니다. 하나로 합치지 마세요.'], [[2], 'K명이 모이지 않으면 끝까지 0입니다.'], [[3, 4], 'K가 1일 때와 점수가 계속 낮아질 때 답이 어떻게 바뀌는지 확인하세요.'], [[5], '발표될 때마다 정렬하면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`best = []  # 지금까지의 상위 K개
answer = []
for score in a:
    heapq.heappush(best, score)
    if len(best) > k:
        heapq.heappop(best)
    answer.append(best[0] if len(best) == k else 0)
print(*answer)` },
    c: { top: cHeap(50001), body: raw`for (int i = 0; i < n; i++) {
    push(a[i]);
    if (size > k) {
        pop();
    }
    printf("%s%d", i ? " " : "", size == k ? heap[1] : 0);
}
printf("\n");` },
    js: { top: heap, body: raw`const best = new Heap((a, b) => a < b); // 지금까지의 상위 K개
const answer = [];
for (const score of a) {
  best.push(score);
  if (best.size > k) best.pop();
  answer.push(best.size === k ? best.top : 0);
}
console.log(answer.join(' '));` },
  },
  {
    id: 'DS-1007', title: '밧줄을 하나로 잇기', level: '기초', tags: ['작은 것 두 개', '다시 넣기'],
    statement: '밧줄 N개를 모두 이어 하나로 만듭니다. 한 번에 두 개를 이을 수 있고, 이을 때마다 두 길이를 더한 만큼 힘이 듭니다. 이은 밧줄은 다시 다른 밧줄과 이을 수 있습니다. 드는 힘의 합을 가장 작게 하세요.',
    spec: { head: [{ name: 'n', what: '밧줄 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '길이', low: 1, high: 1000, small: [1, 6] }] }, shape: 'one',
    output: '드는 힘의 합을 출력하세요.',
    samples: [['4\n4 3 2 6', '29'], ['1\n5', '0']],
    hidden: [
      ['길이가 모두 같은 경우', '4\n1 1 1 1', '8'],
      ['밧줄이 두 개인 경우', '2\n7 9', '16'],
      ['이은 밧줄이 더 길어지는 경우', '5\n5 5 6 6 7', '68'],
      ['하나만 아주 긴 경우', '4\n1 2 3 1000', '1015'],
      ['밧줄이 아주 많은 경우', () => '65536\n' + repeat(65536, () => 1000), '1048576000'],
    ],
    guide: {
      hints: ['먼저 이은 밧줄의 길이는 뒤에서 여러 번 더해집니다. 어떤 밧줄을 먼저 이어야 할까요?', '언제나 지금 있는 것 가운데 가장 짧은 두 개를 잇습니다. 이은 것도 후보에 들어갑니다.', '모든 길이를 최소 힙에 넣습니다. 하나가 남을 때까지 둘을 꺼내 더하고, 그 합을 답에 더한 뒤 다시 힙에 넣습니다.'],
      method: '밧줄의 길이는 이어지는 횟수만큼 답에 들어갑니다. 짧은 것이 많이 들어가고 긴 것이 적게 들어가야 합이 작아집니다.',
      walk: '2와 3을 이어 5, 4와 5를 이어 9, 6과 9를 이어 15입니다. 모두 더하면 29입니다.',
      cost: '이을 때마다 힙을 세 번 쓰므로 N에 로그 N을 곱한 만큼입니다.',
      python: 'heapify로 리스트를 한 번에 힙으로 바꾸면 하나씩 넣는 것보다 빠릅니다.',
      c: '합은 int에 들어가지만 조금만 커져도 넘칠 수 있으므로 long long을 쓰면 안전합니다.',
      traps: [[[1, 3], '정렬한 순서대로 차례로 이으면 안 됩니다. 이은 밧줄이 남은 것보다 길면 뒤로 밀려야 합니다.'], [[2, 4], '마지막에 하나가 될 때까지의 힘을 모두 더했는지 보세요.'], [[5], '이을 때마다 새로 정렬하면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`heapq.heapify(a)
total = 0
while len(a) > 1:
    joined = heapq.heappop(a) + heapq.heappop(a)
    total += joined
    heapq.heappush(a, joined)  # 이은 밧줄도 다시 후보가 된다
print(total)` },
    c: { top: cHeap(100000), body: raw`long long total = 0;
for (int i = 0; i < n; i++) {
    push(a[i]);
}
while (size > 1) {
    int first = pop(), second = pop();
    total += first + second;
    push(first + second);  // 이은 밧줄도 다시 후보가 된다
}
printf("%lld\n", total);` },
    js: { top: heap, body: raw`const ropes = new Heap((a, b) => a < b);
for (const rope of a) ropes.push(rope);
let total = 0;
while (ropes.size > 1) {
  const joined = ropes.pop() + ropes.pop();
  total += joined;
  ropes.push(joined); // 이은 밧줄도 다시 후보가 된다
}
console.log(total);` },
  },
  {
    id: 'DS-1008', title: '한 명 올 때마다 가운데 키', level: '중급', tags: ['힙 두 개', '중앙값'],
    statement: '사람이 한 명씩 들어올 때마다, 지금까지 온 사람을 키 순서로 세웠을 때 가운데 선 사람의 키를 알립니다. 사람 수가 짝수면 가운데 두 명 가운데 작은 쪽을 알립니다. 키가 같은 사람도 각각 셉니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '키', low: 1, high: 10000, small: [1, 6] }] }, shape: 'line',
    output: '사람이 올 때마다 알리는 키를 공백으로 구분해 출력하세요.',
    samples: [['5\n5 1 8 3 9', '5 1 5 3 5'], ['2\n7 7', '7 7']],
    hidden: [
      ['같은 키가 많은 경우', '5\n1 9 9 9 1', '1 1 9 9 9'],
      ['점점 커지는 경우', '6\n1 2 3 4 5 6', '1 1 2 2 3 3'],
      ['점점 작아지는 경우', '5\n5 4 3 2 1', '5 4 4 3 3'],
      ['한 명뿐인 경우', '1\n10000', '10000'],
      ['큰 키와 작은 키가 번갈아 오는 경우', '6\n9 1 8 2 7 3', '9 1 8 2 7 3'],
      ['사람이 아주 많은 경우', () => '50000\n' + repeat(50000, i => i < 10000 ? i + 1 : 10000), () => repeat(50000, i => Math.min(10000, Math.floor(i / 2) + 1))],
    ],
    guide: {
      hints: ['가운데를 알기 위해 모든 사람을 순서대로 세울 필요가 있을까요?', '작은 쪽 절반과 큰 쪽 절반으로 나누면, 작은 쪽의 가장 큰 사람이 답입니다. 두 절반에서 필요한 것은 경계에 선 사람뿐입니다.', '작은 쪽은 최대 힙, 큰 쪽은 최소 힙에 담습니다. 새 사람을 작은 쪽에 넣고 그 가장 큰 사람을 큰 쪽으로 보냅니다. 큰 쪽이 더 많아지면 가장 작은 사람을 작은 쪽으로 돌려보냅니다.'],
      method: '한쪽을 거쳐 보내면 두 절반의 순서가 언제나 맞습니다. 작은 쪽의 수를 큰 쪽과 같거나 하나 많게 지키면 맨 위가 곧 답입니다.',
      walk: '5, 1과 5에서 1, 1 5 8에서 5, 1 3 5 8에서 3, 마지막은 1 3 5 8 9에서 5입니다.',
      cost: '사람마다 힙에 몇 번 넣고 빼므로 N에 로그 N을 곱한 만큼입니다.',
      python: 'heapq에는 최소 힙만 있습니다. 부호를 바꾸어 넣으면 최대 힙처럼 쓸 수 있습니다.',
      c: '힙이 두 개이므로 배열과 크기를 묶은 구조체를 만들어 함수에 넘기면 코드를 한 번만 적어도 됩니다.',
      traps: [[[1, 4], '같은 키를 한 번만 넣지 않았는지, 한 명일 때도 답을 내는지 확인하세요.'], [[2, 3], '한쪽으로만 몰려도 두 절반의 크기를 맞추어야 합니다.'], [[5], '새 사람을 넣은 뒤 두 절반의 순서가 뒤섞이지 않았는지 보세요.'], [[6], '사람이 올 때마다 정렬하면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`small, large = [], []  # 작은 쪽은 부호를 바꾸어 담는다
answer = []
for height in a:
    heapq.heappush(small, -height)
    heapq.heappush(large, -heapq.heappop(small))
    if len(large) > len(small):
        heapq.heappush(small, -heapq.heappop(large))
    answer.append(-small[0])
print(*answer)` },
    c: { top: raw`struct Heap {
    int items[25003], size;  // 1번부터 쓰는 최소 힙
};
struct Heap small, large;  // 작은 쪽은 부호를 바꾸어 담는다

void push(struct Heap *heap, int value) {
    int at = ++heap->size;
    while (at > 1 && heap->items[at / 2] > value) {
        heap->items[at] = heap->items[at / 2];
        at /= 2;
    }
    heap->items[at] = value;
}

int pop(struct Heap *heap) {
    int top = heap->items[1], last = heap->items[heap->size--], at = 1;
    while (at * 2 <= heap->size) {
        int child = at * 2;
        if (child < heap->size && heap->items[child + 1] < heap->items[child]) {
            child++;
        }
        if (heap->items[child] >= last) {
            break;
        }
        heap->items[at] = heap->items[child];
        at = child;
    }
    heap->items[at] = last;
    return top;
}`, body: raw`for (int i = 0; i < n; i++) {
    push(&small, -a[i]);
    push(&large, -pop(&small));
    if (large.size > small.size) {
        push(&small, -pop(&large));
    }
    printf("%s%d", i ? " " : "", -small.items[1]);
}
printf("\n");` },
    js: { top: heap, body: raw`const small = new Heap((a, b) => a > b); // 작은 쪽 절반. 맨 위가 가장 크다
const large = new Heap((a, b) => a < b); // 큰 쪽 절반. 맨 위가 가장 작다
const answer = [];
for (const height of a) {
  small.push(height);
  large.push(small.pop());
  if (large.size > small.size) small.push(large.pop());
  answer.push(small.top);
}
console.log(answer.join(' '));` },
  },
  {
    id: 'DS-1009', title: '책상을 몇 개 놓을까', level: '중급', tags: ['끝나는 때', '겹치는 시간'],
    statement: '공부방을 쓰려는 사람마다 들어오는 때와 나가는 때가 있습니다. 책상 하나는 한 번에 한 명만 쓰고, 나가는 때와 들어오는 때가 같으면 이어서 쓸 수 있습니다. 모두가 앉으려면 책상이 적어도 몇 개 필요한가요?',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 50000 }], lists: [{ name: 'uses', count: 'n', what: '', cols: [{ what: '들어오는 때', low: 0, high: 100000, small: [0, 8] }, { what: '나가는 때', low: 1, high: 100000, small: [1, 9] }] }],
      extra: { note: '나가는 때는 들어오는 때보다 늦습니다.', check: ({ lists }) => lists.uses.every(([from, to]) => from < to), fix: ({ lists }) => { for (const row of lists.uses) if (row[1] <= row[0]) row[1] = row[0] + 1; } } }, shape: 'one',
    output: '필요한 책상의 수를 출력하세요.',
    samples: [['4\n1 4\n2 5\n4 6\n5 7', '2'], ['1\n3 9', '1']],
    hidden: [
      ['늦게 온 사람이 먼저 나가는 경우', '3\n1 9\n2 3\n3 5', '2'],
      ['모두 겹치는 경우', '3\n1 5\n1 5\n1 5', '3'],
      ['차례로 이어 쓰는 경우', '4\n6 8\n0 2\n4 6\n2 4', '1'],
      ['온 순서대로 적히지 않은 경우', '4\n7 9\n1 3\n2 8\n1 2', '2'],
      ['사람이 아주 많은 경우', () => '50000\n' + repeat(50000, i => `${i} ${i + 25000}`, '\n'), '25000'],
    ],
    guide: {
      hints: ['새 사람이 왔을 때, 앉아 있는 사람 가운데 누구의 책상이 가장 먼저 비나요?', '들어오는 순서로 보며, 지금 쓰는 책상들의 나가는 때 가운데 가장 이른 것만 확인하면 됩니다.', '들어오는 때로 정렬합니다. 최소 힙의 맨 위가 새 사람의 들어오는 때보다 늦지 않으면 꺼냅니다. 그다음 새 사람의 나가는 때를 넣습니다. 마지막 힙의 크기가 답입니다.'],
      method: '가장 먼저 비는 책상도 아직 쓰고 있다면 다른 책상도 모두 쓰고 있습니다. 그래서 가장 이른 것 하나만 보면 됩니다. 한 명마다 많아야 하나만 꺼내므로 힙에는 놓인 책상이 모두 남습니다.',
      walk: '4에 온 사람은 4에 나간 책상을, 5에 온 사람은 5에 나간 책상을 이어 씁니다. 책상은 2개면 됩니다.',
      cost: '정렬과 힙이 모두 N에 로그 N을 곱한 만큼입니다.',
      python: 'heapreplace는 꺼내기와 넣기를 한 번에 합니다.',
      c: 'qsort로 들어오는 때를 기준으로 정렬합니다. 한 사람이 정수 두 개짜리 배열입니다.',
      traps: [[[1], '먼저 온 사람이 먼저 나간다는 보장이 없습니다. 나가는 때를 힙에 담으세요.'], [[2], '같은 때에 온 사람은 책상을 나누어 쓸 수 없습니다.'], [[3], '나가는 때와 들어오는 때가 같으면 이어서 씁니다.'], [[4], '입력은 온 순서가 아닐 수 있습니다. 먼저 정렬하세요.'], [[5], '새 사람마다 모든 책상을 훑으면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`uses.sort()
desks = []  # 책상마다 비는 때
for start, end in uses:
    if desks and desks[0] <= start:
        heapq.heapreplace(desks, end)  # 가장 먼저 빈 책상을 이어 쓴다
    else:
        heapq.heappush(desks, end)
print(len(desks))` },
    c: { top: cHeap(50000) + raw`

int by_start(const void *left, const void *right) {
    const int *one = left, *other = right;
    return (one[0] > other[0]) - (one[0] < other[0]);
}`, body: raw`qsort(uses, n, sizeof uses[0], by_start);
for (int i = 0; i < n; i++) {
    if (size > 0 && heap[1] <= uses[i][0]) {
        pop();  // 가장 먼저 빈 책상을 이어 쓴다
    }
    push(uses[i][1]);
}
printf("%d\n", size);` },
    js: { top: heap, body: raw`uses.sort((a, b) => a[0] - b[0]);
const desks = new Heap((a, b) => a < b); // 책상마다 비는 때
for (const [start, end] of uses) {
  if (desks.size > 0 && desks.top <= start) desks.pop(); // 가장 먼저 빈 책상을 이어 쓴다
  desks.push(end);
}
console.log(desks.size);` },
  },
  {
    id: 'DS-1010', title: '하루에 하나씩 하는 심부름', level: '중급', tags: ['마감', '바꾸어 넣기'],
    statement: '심부름마다 마감 날과 용돈이 있습니다. 첫날부터 하루에 하나씩만 할 수 있고, 마감 날까지는 마쳐야 용돈을 받습니다. 마감 날에 해도 됩니다. 하지 않는 심부름이 있어도 됩니다. 받을 수 있는 가장 큰 용돈을 구하세요.',
    spec: { head: [{ name: 'n', what: '심부름 수', low: 1, high: 50000 }], lists: [{ name: 'jobs', count: 'n', what: '', cols: [{ what: '마감 날', low: 1, high: 50000, small: [1, 5] }, { what: '용돈', low: 1, high: 10000, small: [1, 9] }] }] }, shape: 'one',
    output: '받을 수 있는 가장 큰 용돈을 출력하세요.',
    samples: [['4\n2 50\n1 10\n3 20\n2 30', '100'], ['2\n1 7\n1 9', '9']],
    hidden: [
      ['급한 것을 먼저 해야 하는 경우', '3\n2 50\n1 40\n2 30', '90'],
      ['마감이 넉넉한 경우', '3\n9 5\n9 6\n9 7', '18'],
      ['늦은 마감의 심부름이 더 좋은 경우', '4\n1 5\n2 6\n3 90\n3 80', '176'],
      ['먼저 고른 것을 버려야 하는 경우', '4\n1 10\n2 20\n2 30\n2 40', '70'],
      ['심부름이 아주 많은 경우', () => '50000\n' + repeat(50000, i => `${Math.floor(i / 2) + 1} ${i % 2 ? 10000 : 1}`, '\n'), '250000000'],
    ],
    guide: {
      hints: ['마감이 이틀째까지인 심부름은 많아야 몇 개나 할 수 있나요?', '마감이 이른 것부터 보면서 일단 고릅니다. 고른 수가 마감 날보다 많아지면 하나를 버려야 합니다. 무엇을 버리는 것이 좋을까요?', '마감 순서로 정렬하고 용돈을 최소 힙에 넣습니다. 힙의 크기가 지금 심부름의 마감 날보다 커지면 가장 적은 용돈을 꺼내 버립니다. 남은 것을 모두 더합니다.'],
      method: '마감 순서로 보면 언제나 앞의 날들이 이미 정해진 수만큼 차 있습니다. 넘칠 때 가장 적은 것을 버리면 같은 개수로 가장 많이 받습니다.',
      walk: '마감 1인 10을 넣고, 마감 2인 50과 30을 넣으면 셋이라 10을 버립니다. 마감 3인 20을 넣어 100입니다.',
      cost: '정렬과 힙이 모두 N에 로그 N을 곱한 만큼입니다.',
      python: '묶음의 정렬은 첫 값부터 견주므로 그대로 sort를 쓰면 마감 순서가 됩니다.',
      c: '용돈의 합은 5억이므로 int로 충분합니다.',
      traps: [[[1], '첫날에 가장 큰 용돈을 고르면 마감이 급한 것을 놓칠 수 있습니다.'], [[2], '마감이 넉넉하면 모두 할 수 있습니다.'], [[3, 4], '이미 고른 것보다 더 좋은 것이 나오면 바꿀 수 있어야 합니다.'], [[5], '날마다 남은 것을 모두 훑으면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`jobs.sort()
chosen = []  # 하기로 한 심부름의 용돈
for day, money in jobs:
    heapq.heappush(chosen, money)
    if len(chosen) > day:
        heapq.heappop(chosen)  # 날이 모자라면 가장 적은 것을 버린다
print(sum(chosen))` },
    c: { top: cHeap(50000) + raw`

int by_day(const void *left, const void *right) {
    const int *one = left, *other = right;
    return (one[0] > other[0]) - (one[0] < other[0]);
}`, body: raw`qsort(jobs, n, sizeof jobs[0], by_day);
for (int i = 0; i < n; i++) {
    push(jobs[i][1]);
    if (size > jobs[i][0]) {
        pop();  // 날이 모자라면 가장 적은 것을 버린다
    }
}
int total = 0;
while (size > 0) {
    total += pop();
}
printf("%d\n", total);` },
    js: { top: heap, body: raw`jobs.sort((a, b) => a[0] - b[0]);
const chosen = new Heap((a, b) => a < b); // 하기로 한 심부름의 용돈
let total = 0;
for (const [day, money] of jobs) {
  chosen.push(money);
  total += money;
  if (chosen.size > day) total -= chosen.pop(); // 날이 모자라면 가장 적은 것을 버린다
}
console.log(total);` },
  },
]);
