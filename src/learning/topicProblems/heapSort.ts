import { heap, sift } from '../jsParts';
import { raw, repeat, topicSet, type Head, type InputSpec, type Values } from './spec';

const plain = (max: number, more: readonly Head[] = [], small: readonly [number, number] = [1, 9]): InputSpec =>
  ({ head: [{ name: 'n', what: '값의 수', low: 1, high: max }, ...more], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high: 10000, small }] });
const rule = '배열의 1번 칸이 맨 위이고, i번 칸의 아래는 2i번과 2i+1번 칸입니다. ';
const down = '내려 보내기는 두 아래 칸 가운데 더 큰 값이 자기보다 크면 그 값과 바꾸고 따라 내려가는 일을 되풀이하는 것입니다. 두 값이 같으면 왼쪽을 고릅니다. ';
const isHeap = (a: readonly number[], from = 1) => a.every((value, i) => ((i - 1) >> 1) < from || a[(i - 1) >> 1] >= value);
/** from번 칸부터 끝까지가 힙이 되게 바꾼다. */
function settle(a: number[], from = 0) {
  for (let top = (a.length >> 1) - 1; top >= from; top--) for (let at = top; ;) {
    let child = 2 * at + 1;
    if (child + 1 < a.length && a[child + 1] > a[child]) child++;
    if (child >= a.length || a[child] <= a[at]) break;
    [a[at], a[child]] = [a[child], a[at]]; at = child;
  }
}
const heapSpec = (what: string, from: number, more: readonly Head[] = []): InputSpec => ({ ...plain(10000, more), extra: { note: what, check: ({ lists }: Values) => isHeap(lists.a[0], from), fix: ({ lists }) => settle(lists.a[0], from) } });
const pyDown = raw`def sift(at, size):  # size칸 안에서 내려 보낸다
    while at * 2 <= size:
        child = at * 2
        if child < size and heap[child + 1] > heap[child]:
            child += 1
        if heap[child] <= heap[at]:
            break
        heap[at], heap[child] = heap[child], heap[at]
        at = child


heap = [0] + a  # 0번 칸은 비워 둔다
`;
const cDown = (max: number) => raw`int heap[${max + 1}];  // 0번 칸은 비워 둔다

void swap(int one, int other) {
    int value = heap[one];
    heap[one] = heap[other];
    heap[other] = value;
}

void sift(int at, int size) {  // size칸 안에서 내려 보낸다
    while (at * 2 <= size) {
        int child = at * 2;
        if (child < size && heap[child + 1] > heap[child]) {
            child++;
        }
        if (heap[child] <= heap[at]) {
            break;
        }
        swap(at, child);
        at = child;
    }
}`;
const cLoad = raw`for (int i = 0; i < n; i++) {
    heap[i + 1] = a[i];
}
`;
const cPrint = raw`for (int i = 1; i <= n; i++) {
    printf("%s%d", i > 1 ? " " : "", heap[i]);
}
printf("\n");`;

export default topicSet('algo-heap-sort', '힙 정렬', [
  {
    id: 'AL-0801', title: '아래가 있는 마지막 칸', level: '입문', tags: ['칸 번호', '힙의 높이'],
    statement: rule + 'N칸짜리 힙을 만들 때는 아래 칸이 있는 마지막 칸부터 거꾸로 올라가며 정리합니다. 그 칸의 번호와, 맨 위를 1층으로 셀 때 힙이 모두 몇 층인지 구하세요.',
    spec: { head: [{ name: 'n', what: '칸 수', low: 1, high: 1000000000, small: [1, 200] }] }, shape: 'line', output: '아래 칸이 있는 마지막 칸의 번호와 층의 수를 공백으로 구분해 출력하세요. 그런 칸이 없으면 번호는 0입니다.',
    samples: [['7', '3 3'], ['1', '0 1']],
    hidden: [
      ['마지막 층에 한 칸만 있는 경우', '8', '4 4'],
      ['왼쪽 아래 칸만 있는 경우', '6', '3 3'],
      ['칸이 두 개인 경우', '2', '1 2'],
      ['층이 꽉 찬 큰 힙', '1023', '511 10'],
      ['칸이 아주 많은 경우', '1000000000', '500000000 30'],
    ],
    guide: {
      hints: ['5번 칸의 아래는 10번과 11번입니다. N이 10이면 5번에는 아래 칸이 있나요?', '왼쪽 아래 칸의 번호가 N보다 크지 않으면 아래 칸이 있는 것입니다.', '마지막 칸 N의 바로 위 칸이 답입니다. 2로 나눈 몫을 구하세요. 층의 수는 N을 1이 될 때까지 2로 나눈 횟수에 1을 더한 것입니다.'],
      method: '뒤쪽 절반의 칸은 아래가 없어 이미 혼자서 힙입니다. 그래서 힙을 만드는 일은 앞쪽 절반만 하면 됩니다.',
      walk: '3번 칸의 아래는 6번과 7번입니다. 4번부터는 아래가 없으므로 답은 3이고, 1칸, 2칸, 4칸으로 3층입니다.',
      cost: '층의 수만큼 나누면 되므로 로그 N만큼입니다.',
      python: 'bit_length는 2로 몇 번 나누어야 0이 되는지 알려 주므로 층의 수와 같습니다.',
      c: 'N을 바꾸며 셀 것이면 첫 답을 먼저 구해 두세요.',
      traps: [[[1, 3], 'N이 짝수여도 왼쪽 아래 칸 하나가 있으면 아래가 있는 것입니다.'], [[2, 4], '0번부터 세는 배열의 식과 섞지 마세요. 여기서는 1번부터 셉니다.'], [[5], '칸을 하나씩 확인하면 시간이 모자랍니다.']],
    },
    python: 'print(n // 2, n.bit_length())',
    c: raw`int last = n / 2, floors = 0;
while (n > 0) {
    n /= 2;
    floors++;
}
printf("%d %d\n", last, floors);`,
    js: raw`console.log(Math.floor(n / 2), n.toString(2).length); // 이진수의 자릿수가 층수와 같다`,
  },
  {
    id: 'AL-0802', title: '맨 위 한 칸만 정리하기', level: '입문', tags: ['내려 보내기', '큰 자식'],
    statement: rule + '맨 위 한 칸만 빼면 어느 칸의 값도 바로 아래 칸의 값보다 작지 않은 배열이 있습니다. 맨 위의 값을 내려 보내세요. ' + down.trim(),
    spec: heapSpec('2번 칸부터는 위 칸의 값이 아래 칸의 값보다 작지 않습니다.', 1), shape: 'line', output: '끝난 뒤의 값을 1번 칸부터 공백으로 구분해 출력하세요.',
    samples: [['6\n5 9 7 4 3 6', '9 5 7 4 3 6'], ['1\n4', '4']],
    hidden: [
      ['끝까지 내려가는 경우', '7\n1 9 8 7 6 5 4', '9 7 8 1 6 5 4'],
      ['오른쪽으로 내려가는 경우', '6\n2 5 8 1 3 7', '8 5 7 1 3 2'],
      ['움직이지 않는 경우', '4\n9 9 5 2', '9 9 5 2'],
      ['두 아래 값이 같은 경우', '5\n1 6 6 2 4', '6 4 6 2 1'],
      ['아주 큰 배열', () => '10000\n1 ' + repeat(9999, i => 10000 - i), () => { const a = [1, ...Array.from({ length: 9999 }, (_, i) => 10000 - i)]; settle(a); return a.join(' '); }],
    ],
    guide: {
      hints: ['5와 바꿀 수 있는 값은 9와 7입니다. 7과 바꾸면 어떤 문제가 생기나요?', '더 큰 아래 값을 올려야 다른 쪽 아래 값보다도 작지 않게 됩니다.', '자리의 두 배가 칸 수를 넘지 않는 동안 되풀이합니다. 두 아래 칸 가운데 큰 쪽을 고르고, 자기보다 크면 바꾸고 그 자리로 갑니다. 크지 않으면 멈춥니다.'],
      method: '맨 위만 규칙을 어겼으므로 한 길로만 내려가면 됩니다. 지나지 않은 쪽은 처음부터 규칙을 지키고 있습니다.',
      walk: '9와 7 가운데 큰 9와 바꿉니다. 새 자리의 아래는 4와 3이라 멈추고 9 5 7 4 3 6이 됩니다.',
      cost: '한 층에 한 번씩 내려가므로 로그 N만큼입니다.',
      python: '앞에 0을 하나 붙여 1번부터 쓰면 아래 칸의 번호가 두 배로 떨어집니다.',
      c: '오른쪽 아래 칸이 있는지 먼저 확인한 다음 견주세요.',
      traps: [[[1, 5], '한 번 바꾸고 멈추지 마세요. 새 자리에서도 견주어야 합니다.'], [[2], '왼쪽만 보지 말고 더 큰 쪽을 고르세요.'], [[3], '아래 값과 같으면 바꾸지 않습니다.'], [[4], '두 아래 값이 같으면 왼쪽입니다.']],
    },
    python: pyDown + raw`sift(1, n)
print(*heap[1:])`,
    c: { top: cDown(10000), body: cLoad + raw`sift(1, n);
` + cPrint },
    js: { top: sift, body: raw`const heap = [0, ...a]; // 0번 칸은 비워 둔다
sift(heap, 1, n);
console.log(heap.slice(1).join(' '));` },
  },
  {
    id: 'AL-0803', title: '가장 큰 값을 맨 뒤로', level: '입문', tags: ['맨 위 꺼내기', '줄어드는 힙'],
    statement: rule + '어느 칸의 값도 바로 아래 칸의 값보다 작지 않은 배열이 있습니다. 1번 칸과 마지막 칸의 값을 바꾼 뒤, 마지막 칸은 정해진 것으로 보고 빼 놓습니다. 남은 칸 안에서만 1번 칸의 값을 내려 보내세요. ' + down.trim(),
    spec: heapSpec('주어지는 배열은 언제나 올바른 최대 힙입니다.', 0), shape: 'line', output: '빼 놓은 마지막 칸까지 모든 값을 1번 칸부터 공백으로 구분해 출력하세요.',
    samples: [['6\n9 8 7 3 5 2', '8 5 7 3 2 9'], ['1\n4', '4']],
    hidden: [
      ['마지막 칸의 위까지 내려가는 경우', '6\n9 5 8 4 3 1', '8 5 1 4 3 9'],
      ['왼쪽으로 끝까지 내려가는 경우', '7\n9 8 5 7 6 4 1', '8 7 5 1 6 4 9'],
      ['두 칸인 경우', '2\n3 1', '1 3'],
      ['모두 같은 값인 경우', '4\n6 6 6 6', '6 6 6 6'],
      ['아주 큰 힙', () => '10000\n' + repeat(10000, i => 10000 - i), () => { const a = Array.from({ length: 9999 }, (_, i) => i ? 10000 - i : 1); settle(a); return a.join(' ') + ' 10000'; }],
    ],
    guide: {
      hints: ['바꾼 다음 9는 어디에 있나요? 그 칸은 다시 움직여도 될까요?', '맨 뒤로 간 가장 큰 값은 이제 제자리입니다. 힙의 크기를 하나 줄이면 다시 건드리지 않습니다.', '첫 칸과 마지막 칸을 바꿉니다. 칸 수에서 하나를 뺀 크기 안에서만 첫 칸의 값을 내려 보냅니다. 모든 칸을 출력합니다.'],
      method: '앞쪽은 힙, 뒤쪽은 정렬된 값입니다. 이 일을 되풀이하면 새 배열 없이 전체가 정렬됩니다.',
      walk: '9와 2를 바꾸면 2 8 7 3 5 9입니다. 남은 다섯 칸에서 2를 8과, 이어서 5와 바꾸면 8 5 7 3 2 9가 됩니다.',
      cost: '한 번에 층의 수만큼 내려가므로 로그 N만큼입니다.',
      python: '내려 보내는 함수가 크기를 받도록 만들면 뒤쪽을 빼기 쉽습니다.',
      c: '배열의 크기는 그대로 두고, 힙의 크기를 나타내는 변수만 줄이세요.',
      traps: [[[1], '빼 놓은 칸을 아래 칸으로 보면 가장 큰 값이 다시 올라옵니다.'], [[2, 5], '남은 칸 안에서 끝까지 내려 보냈는지 확인하세요.'], [[3], '두 칸이면 남는 힙은 한 칸이라 내려 보낼 것이 없습니다.'], [[4], '모두 같으면 보이는 모습이 바뀌지 않습니다.']],
    },
    python: pyDown + raw`heap[1], heap[n] = heap[n], heap[1]
sift(1, n - 1)  # 마지막 칸은 빼 놓는다
print(*heap[1:])`,
    c: { top: cDown(10000), body: cLoad + raw`swap(1, n);
sift(1, n - 1);  // 마지막 칸은 빼 놓는다
` + cPrint },
    js: { top: sift, body: raw`const heap = [0, ...a]; // 0번 칸은 비워 둔다
[heap[1], heap[n]] = [heap[n], heap[1]];
sift(heap, 1, n - 1); // 마지막 칸은 빼 놓는다
console.log(heap.slice(1).join(' '));` },
  },
  {
    id: 'AL-0804', title: '아래에서부터 힙으로 만들기', level: '기초', tags: ['힙 만들기', '거꾸로 올라가기'],
    statement: rule + '아래 칸이 있는 마지막 칸부터 1번 칸까지 거꾸로 가며, 칸마다 값을 내려 보내 최대 힙을 만듭니다. ' + down + '끝난 뒤의 배열을 구하세요.',
    spec: plain(50000), shape: 'line', output: '만든 힙의 값을 1번 칸부터 공백으로 구분해 출력하세요.',
    samples: [['5\n3 1 5 4 2', '5 4 3 1 2'], ['2\n2 8', '8 2']],
    hidden: [
      ['하나씩 넣을 때와 다른 경우', '6\n1 2 3 4 5 6', '6 5 3 4 2 1'],
      ['이미 힙인 경우', '5\n9 7 8 1 2', '9 7 8 1 2'],
      ['같은 값이 있는 경우', '7\n1 3 3 2 3 1 3', '3 3 3 2 1 1 3'],
      ['값이 하나인 경우', '1\n5', '5'],
      ['값이 아주 많은 경우', () => '50000\n' + repeat(50000, i => Math.floor(i / 5) + 1), () => { const a = Array.from({ length: 50000 }, (_, i) => Math.floor(i / 5) + 1); settle(a); return a.join(' '); }],
    ],
    guide: {
      hints: ['다섯 칸이면 아래 칸이 있는 마지막 칸은 몇 번인가요?', '거꾸로 가면 어떤 칸을 정리할 때 그 아래쪽은 이미 힙입니다. 그래서 그 칸의 값만 내려 보내면 됩니다.', '칸 수를 2로 나눈 몫부터 1까지 거꾸로 갑니다. 칸마다 내려 보내기를 끝까지 합니다.'],
      method: '맨 아래층의 칸은 아무것도 하지 않고, 바로 위층은 한 번만 내려가면 됩니다. 멀리 내려가는 칸은 적어서 전체가 N에 비례합니다.',
      walk: '2번 칸의 1과 4를 바꾸어 3 4 5 1 2가 되고, 1번 칸의 3과 5를 바꾸어 5 4 3 1 2가 됩니다.',
      cost: '하나씩 넣으면 N에 로그 N을 곱한 만큼이지만, 이 방법은 N만큼입니다.',
      python: 'range를 거꾸로 돌릴 때 끝 값이 들어가지 않는 것에 주의하세요.',
      c: '반복문을 N을 2로 나눈 몫에서 시작해 1까지 줄이세요.',
      traps: [[[1], '하나씩 넣어 올려 보내면 다른 모양의 힙이 됩니다. 정해진 방법을 따르세요.'], [[2], '규칙을 지키고 있으면 바뀌지 않습니다.'], [[3], '두 아래 값이 같으면 왼쪽을 고르고, 자기와 같으면 멈춥니다.'], [[4], '아래 칸이 하나도 없으면 할 일이 없습니다.'], [[5], '칸마다 끝까지 내려 보내도 전체는 빠릅니다.']],
    },
    python: pyDown + raw`for at in range(n // 2, 0, -1):
    sift(at, n)
print(*heap[1:])`,
    c: { top: cDown(50000), body: cLoad + raw`for (int at = n / 2; at >= 1; at--) {
    sift(at, n);
}
` + cPrint },
    js: { top: sift, body: raw`const heap = [0, ...a]; // 0번 칸은 비워 둔다
for (let at = Math.floor(n / 2); at > 0; at--) sift(heap, at, n);
console.log(heap.slice(1).join(' '));` },
  },
  {
    id: 'AL-0805', title: 'K개를 뒤로 보낸 배열', level: '기초', tags: ['중간 과정', '힙 정렬'],
    statement: rule + '먼저 아래 칸이 있는 마지막 칸부터 1번 칸까지 거꾸로 가며 값을 내려 보내 최대 힙을 만듭니다. 그다음 1번 칸과 힙의 마지막 칸을 바꾸고, 힙의 크기를 하나 줄이고, 1번 칸의 값을 내려 보내는 일을 K번 합니다. ' + down + '끝난 뒤의 배열을 구하세요.',
    spec: plain(10000, [{ name: 'k', what: '되풀이할 횟수', low: 1, high: 'n', small: [1, 4] }], [1, 5]), shape: 'line', output: '모든 값을 1번 칸부터 공백으로 구분해 출력하세요.',
    samples: [['5 2\n3 1 5 4 2', '3 2 1 4 5'], ['1 1\n6', '6']],
    hidden: [
      ['두 아래 값이 같은 경우', '7 1\n5 4 4 1 2 3 1', '4 2 4 1 1 3 5'],
      ['끝까지 하는 경우', '6 6\n4 6 1 5 2 3', '1 2 3 4 5 6'],
      ['한 번만 하는 경우', '6 1\n1 2 3 4 5 6', '5 4 3 1 2 6'],
      ['모두 같은 값인 경우', '4 2\n7 7 7 7', '7 7 7 7'],
      ['값이 아주 많은 경우', () => '10000 5000\n' + repeat(10000, i => i + 1), () => { const a = Array.from({ length: 10000 }, (_, i) => i + 1), tail: number[] = []; settle(a); for (let i = 0; i < 5000; i++) { const last = a.pop()!; tail.unshift(a[0]); a[0] = last; for (let at = 0; ;) { let child = 2 * at + 1; if (child + 1 < a.length && a[child + 1] > a[child]) child++; if (child >= a.length || a[child] <= a[at]) break; [a[at], a[child]] = [a[child], a[at]]; at = child; } } return [...a, ...tail].join(' '); }],
    ],
    guide: {
      hints: ['처음에 만든 힙은 5 4 3 1 2입니다. 한 번 한 뒤에는 어떻게 되나요?', '앞쪽은 힙이고 뒤쪽은 정렬된 값입니다. 경계가 한 칸씩 앞으로 옵니다.', '힙을 만든 뒤 크기를 N으로 두고 K번 되풀이합니다. 첫 칸과 크기 번째 칸을 바꾸고 크기를 줄인 다음, 그 크기 안에서 첫 칸을 내려 보냅니다.'],
      method: '선택 정렬처럼 가장 큰 것을 골라 뒤로 보냅니다. 다만 고르는 일을 힙이 해 주므로 매번 모두 훑지 않습니다.',
      walk: '처음 만든 힙은 5 4 3 1 2입니다. 한 번 하면 4 2 3 1 5, 두 번 하면 3 2 1 4 5가 됩니다.',
      cost: '힙을 만드는 데 N만큼, 꺼낼 때마다 로그 N만큼입니다.',
      python: '크기를 나타내는 변수를 줄여 가며 같은 함수를 다시 부르세요.',
      c: '반복문의 변수를 힙의 크기로 쓰면 코드가 짧아집니다.',
      traps: [[[1], '두 아래 값이 같을 때 어느 쪽으로 가는지에 따라 중간 모습이 달라집니다.'], [[2], '끝까지 하면 전체가 정렬됩니다.'], [[3, 5], '바꾼 다음 크기를 먼저 줄이고 내려 보내야 합니다.'], [[4], '같은 값끼리 바꾸어도 보이는 모습은 그대로입니다.']],
    },
    python: pyDown + raw`for at in range(n // 2, 0, -1):
    sift(at, n)
for size in range(n, n - k, -1):
    heap[1], heap[size] = heap[size], heap[1]
    sift(1, size - 1)
print(*heap[1:])`,
    c: { top: cDown(10000), body: cLoad + raw`for (int at = n / 2; at >= 1; at--) {
    sift(at, n);
}
for (int size = n; size > n - k; size--) {
    swap(1, size);
    sift(1, size - 1);
}
` + cPrint },
    js: { top: sift, body: raw`const heap = [0, ...a]; // 0번 칸은 비워 둔다
for (let at = Math.floor(n / 2); at > 0; at--) sift(heap, at, n);
for (let size = n; size > n - k; size--) {
  [heap[1], heap[size]] = [heap[size], heap[1]];
  sift(heap, 1, size - 1);
}
console.log(heap.slice(1).join(' '));` },
  },
  {
    id: 'AL-0806', title: '힙 정렬이 바꾼 횟수', level: '기초', tags: ['교환 횟수', '두 단계'],
    statement: rule + '아래 칸이 있는 마지막 칸부터 거꾸로 가며 값을 내려 보내 최대 힙을 만들고, 1번 칸과 힙의 마지막 칸을 바꾼 뒤 크기를 줄이고 내려 보내는 일을 힙에 한 칸이 남을 때까지 합니다. ' + down + '두 칸의 값을 바꾼 일이 모두 몇 번인지 구하세요.',
    spec: plain(10000), shape: 'one', output: '바꾼 횟수를 출력하세요. 1번 칸과 마지막 칸을 바꾼 것도 셉니다. 같은 값끼리 바꾸어도 한 번입니다.',
    samples: [['3\n5 3 4', '2'], ['1\n2', '0']],
    hidden: [
      ['힙을 만들 때도 바꾸는 경우', '4\n1 2 3 4', '8'],
      ['모두 같은 값인 경우', '5\n3 3 3 3 3', '4'],
      ['값이 두 개인 경우', '2\n1 2', '2'],
      ['거꾸로 놓인 경우', '6\n6 5 4 3 2 1', '9'],
      ['값이 아주 많은 경우', () => '10000\n' + repeat(10000, i => i + 1), () => String(countSwaps(Array.from({ length: 10000 }, (_, i) => i + 1)))],
    ],
    guide: {
      hints: ['세 값 5 3 4는 이미 힙입니다. 첫 칸과 마지막 칸을 바꾼 뒤에는 무엇을 하나요?', '바꾸는 일은 두 곳에서 일어납니다. 내려 보낼 때와, 맨 위를 뒤로 보낼 때입니다.', '바꾸는 일을 하는 함수를 하나 만들고 그 안에서 횟수를 셉니다. 힙을 만드는 일과 꺼내는 일이 모두 그 함수를 쓰게 합니다.'],
      method: '힙 정렬은 어떤 입력에서도 N에 로그 N을 곱한 만큼만 움직입니다. 이미 정렬된 줄이라고 빨라지지는 않습니다.',
      walk: '이미 힙입니다. 5와 4를 바꾸면 4 3 5이고 내려 보낼 것은 없습니다. 이어서 4와 3을 바꾸어 모두 2번입니다.',
      cost: '한 칸마다 많아야 층의 수만큼 바꾸므로 N에 로그 N을 곱한 만큼입니다.',
      python: '함수 안에서 센 수를 돌려주게 하면 밖에서 더하기 쉽습니다.',
      c: '횟수를 함수 밖의 변수에 두면 어디서 바꾸어도 셀 수 있습니다.',
      traps: [[[1], '힙을 만드는 동안 바꾼 것도 세어야 합니다.'], [[2], '같은 값이면 내려 보낼 때는 바꾸지 않지만, 뒤로 보낼 때는 바꿉니다.'], [[3, 4], '힙에 한 칸이 남으면 멈춥니다. 자기 자신과 바꾸는 것은 세지 않습니다.'], [[5], '느린 방법으로 가장 큰 값을 찾으면 횟수도 달라집니다.']],
    },
    python: raw`def sift(at, size):  # 내려 보내며 바꾼 횟수
    count = 0
    while at * 2 <= size:
        child = at * 2
        if child < size and heap[child + 1] > heap[child]:
            child += 1
        if heap[child] <= heap[at]:
            break
        heap[at], heap[child] = heap[child], heap[at]
        at = child
        count += 1
    return count


heap = [0] + a  # 0번 칸은 비워 둔다
total = 0
for at in range(n // 2, 0, -1):
    total += sift(at, n)
for size in range(n, 1, -1):
    heap[1], heap[size] = heap[size], heap[1]
    total += 1 + sift(1, size - 1)
print(total)`,
    c: { top: cDown(10000).replace('void swap(int one, int other) {\n', 'int count = 0;\n\nvoid swap(int one, int other) {\n    count++;\n'), body: cLoad + raw`for (int at = n / 2; at >= 1; at--) {
    sift(at, n);
}
for (int size = n; size > 1; size--) {
    swap(1, size);
    sift(1, size - 1);
}
printf("%d\n", count);` },
    js: { top: sift, body: raw`const heap = [0, ...a]; // 0번 칸은 비워 둔다
let total = 0;
for (let at = Math.floor(n / 2); at > 0; at--) total += sift(heap, at, n);
for (let size = n; size > 1; size--) {
  [heap[1], heap[size]] = [heap[size], heap[1]];
  total += 1 + sift(heap, 1, size - 1);
}
console.log(total);` },
  },
  {
    id: 'AL-0807', title: '힙을 지나온 번호표', level: '기초', tags: ['안정 정렬', '함께 옮기기'],
    statement: rule + '카드마다 점수가 있고, 처음 순서대로 1번부터 번호를 붙였습니다. 점수로 힙 정렬을 합니다. 아래 칸이 있는 마지막 칸부터 거꾸로 가며 내려 보내 최대 힙을 만들고, 1번 칸과 힙의 마지막 칸을 바꾼 뒤 크기를 줄이고 내려 보내기를 되풀이합니다. ' + down + '번호는 점수와 함께 옮겨집니다. 끝난 뒤의 번호를 구하세요.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '점수', low: 1, high: 10000, small: [1, 4] }] }, shape: 'line', output: '1번 칸부터 카드의 번호를 공백으로 구분해 출력하세요.',
    samples: [['4\n30 10 20 40', '2 3 1 4'], ['1\n9', '1']],
    hidden: [
      ['점수가 모두 같은 경우', '3\n5 5 5', '2 3 1'],
      ['동점이 둘인 경우', '4\n2 1 2 1', '2 4 3 1'],
      ['점수가 모두 다른 경우', '5\n5 3 4 1 2', '4 5 2 3 1'],
      ['두 가지 점수뿐인 경우', '6\n1 2 1 2 1 2', '3 5 1 6 4 2'],
      ['카드가 많은 경우', () => '1000\n' + repeat(1000, () => 7), () => cardOrder(Array<number>(1000).fill(7)).join(' ')],
    ],
    guide: {
      hints: ['점수가 모두 5인 세 장을 직접 따라가 보세요. 1번 카드는 어디로 가나요?', '점수는 힙의 규칙에만 쓰고, 옮기는 것은 번호와 함께 하세요.', '점수와 번호를 묶어서 한 칸에 둡니다. 견줄 때는 점수만 봅니다. 바꿀 때는 묶음째 바꿉니다. 마지막에 번호를 차례로 출력합니다.'],
      method: '맨 위의 카드를 맨 뒤로 보내는 일이 동점자를 건너뛰게 합니다. 그래서 힙 정렬은 동점자의 순서를 지켜 주지 않습니다.',
      walk: '점수가 작은 것부터 10, 20, 30, 40이므로 번호는 2 3 1 4입니다.',
      cost: '힙 정렬과 같으므로 N에 로그 N을 곱한 만큼입니다.',
      python: 'sorted는 동점자의 순서를 지키므로 답이 다릅니다. 직접 힙을 다루세요.',
      c: '힙에는 번호만 담고, 견줄 때 번호로 점수를 찾아도 됩니다.',
      traps: [[[1, 5], '모두 동점이어도 뒤로 보내는 교환은 일어납니다.'], [[2, 4], '동점자의 처음 순서가 지켜진다고 보면 틀립니다.'], [[3], '점수가 모두 다르면 어떤 정렬을 해도 같습니다.']],
    },
    python: raw`heap = [None] + [(score, i) for i, score in enumerate(a, 1)]


def sift(at, size):  # 점수만 견주고 묶음째 바꾼다
    while at * 2 <= size:
        child = at * 2
        if child < size and heap[child + 1][0] > heap[child][0]:
            child += 1
        if heap[child][0] <= heap[at][0]:
            break
        heap[at], heap[child] = heap[child], heap[at]
        at = child


for at in range(n // 2, 0, -1):
    sift(at, n)
for size in range(n, 1, -1):
    heap[1], heap[size] = heap[size], heap[1]
    sift(1, size - 1)
print(*[card for _, card in heap[1:]])`,
    c: { top: cDown(1000).replace('int heap[1001];  // 0번 칸은 비워 둔다', 'int heap[1001];  // 카드의 번호를 담는다. 0번 칸은 비워 둔다\n\nint score(int at) {\n    return a[heap[at] - 1];\n}').replace('heap[child + 1] > heap[child]', 'score(child + 1) > score(child)').replace('heap[child] <= heap[at]', 'score(child) <= score(at)'), body: raw`for (int i = 1; i <= n; i++) {
    heap[i] = i;
}
for (int at = n / 2; at >= 1; at--) {
    sift(at, n);
}
for (int size = n; size > 1; size--) {
    swap(1, size);
    sift(1, size - 1);
}
` + cPrint },
    js: { top: raw`// 점수만 견주고 묶음째 바꾼다
function sift(heap, start, size) {
  let at = start;
  while (at * 2 <= size) {
    let child = at * 2;
    if (child < size && heap[child + 1].score > heap[child].score) child++;
    if (heap[child].score <= heap[at].score) break;
    [heap[at], heap[child]] = [heap[child], heap[at]];
    at = child;
  }
}`, body: raw`const heap = [null, ...a.map((score, i) => ({ score, card: i + 1 }))]; // 0번 칸은 비워 둔다
for (let at = Math.floor(n / 2); at > 0; at--) sift(heap, at, n);
for (let size = n; size > 1; size--) {
  [heap[1], heap[size]] = [heap[size], heap[1]];
  sift(heap, 1, size - 1);
}
console.log(heap.slice(1).map(entry => entry.card).join(' '));` },
  },
  {
    id: 'AL-0808', title: '깜빡이는 등대들', level: '중급', tags: ['여러 줄 합치기', '우선순위 큐'],
    statement: '등대마다 처음 깜빡이는 때와 깜빡이는 간격이 있습니다. 처음 깜빡인 뒤로 간격마다 한 번씩 끝없이 깜빡입니다. 모든 등대의 깜빡임을 이른 것부터 셀 때 K번째는 언제인가요? 같은 때에 여러 등대가 깜빡이면 따로 셉니다.',
    spec: { head: [{ name: 'n', what: '등대 수', low: 1, high: 1000 }, { name: 'k', what: '순서', low: 1, high: 50000, small: [1, 12] }], lists: [{ name: 'lights', count: 'n', what: '', cols: [{ what: '처음 때', low: 0, high: 10000, small: [0, 6] }, { what: '간격', low: 1, high: 10000, small: [1, 6] }] }] }, shape: 'one', output: 'K번째로 깜빡이는 때를 출력하세요.',
    samples: [['2 4\n1 5\n4 6', '10'], ['1 3\n2 7', '16']],
    hidden: [
      ['함께 깜빡이는 경우', '3 5\n0 2\n0 3\n0 6', '3'],
      ['첫 깜빡임인 경우', '3 1\n9 1\n4 8\n7 2', '4'],
      ['간격이 아주 다른 경우', '2 6\n0 1\n3 100', '4'],
      ['늦게 시작하는 등대가 있는 경우', '2 3\n0 10\n10000 1', '20'],
      ['등대가 아주 많은 경우', () => '1000 50000\n' + repeat(1000, i => `${i} 1000`, '\n'), '49999'],
    ],
    guide: {
      hints: ['등대마다 다음에 깜빡일 때 하나씩만 알면 가장 이른 것을 고를 수 있나요?', '등대마다의 때는 이미 이른 것부터 나옵니다. 정렬된 여러 줄을 합치는 문제와 같습니다.', '최소 힙에 등대마다 처음 때와 간격을 넣습니다. K보다 하나 적은 번만큼 맨 위를 꺼내, 간격을 더한 때로 바꾸어 다시 넣습니다. 그 뒤의 맨 위가 답입니다.'],
      method: '줄이 끝없이 길어도 줄마다 맨 앞의 하나만 힙에 있으면 됩니다. 꺼낸 줄에서만 다음 것을 넣으므로 힙의 크기는 늘 N입니다.',
      walk: '첫째 등대는 1, 6, 11이고 둘째 등대는 4, 10입니다. 이른 것부터 1, 4, 6, 10이므로 답은 10입니다.',
      cost: '한 번 꺼낼 때마다 로그 N이므로 K에 로그 N을 곱한 만큼입니다.',
      python: 'heapreplace로 맨 위를 꺼내면서 새 때를 넣을 수 있습니다.',
      c: '맨 위의 때를 늘린 다음 그 자리에서 내려 보내면 따로 넣지 않아도 됩니다.',
      traps: [[[1], '같은 때의 깜빡임을 한 번으로 세면 안 됩니다.'], [[2], '처음 때가 0이 아닐 수 있습니다. 첫 깜빡임부터 세세요.'], [[3, 4], '돌아가며 한 번씩 깜빡이는 것이 아닙니다. 늘 가장 이른 것을 고르세요.'], [[5], '모든 때를 만들어 정렬하면 언제까지 만들지 알기 어렵습니다.']],
    },
    python: { top: 'import heapq', body: raw`heap = [(start, gap) for start, gap in lights]
heapq.heapify(heap)
for _ in range(k - 1):
    time, gap = heap[0]
    heapq.heapreplace(heap, (time + gap, gap))
print(heap[0][0])` },
    c: { top: raw`void swap(int one, int other) {
    for (int j = 0; j < 2; j++) {
        int value = lights[one][j];
        lights[one][j] = lights[other][j];
        lights[other][j] = value;
    }
}

void sift(int at, int size) {  // 0번부터 센 최소 힙에서 내려 보낸다
    while (at * 2 + 1 < size) {
        int child = at * 2 + 1;
        if (child + 1 < size && lights[child + 1][0] < lights[child][0]) {
            child++;
        }
        if (lights[child][0] >= lights[at][0]) {
            break;
        }
        swap(at, child);
        at = child;
    }
}`, body: raw`for (int at = n / 2 - 1; at >= 0; at--) {
    sift(at, n);
}
for (int i = 1; i < k; i++) {
    lights[0][0] += lights[0][1];  // 맨 위 등대의 다음 때
    sift(0, n);
}
printf("%d\n", lights[0][0]);` },
    js: { top: heap, body: raw`const heap = new Heap((p, q) => p[0] < q[0]);
for (const light of lights) heap.push(light);
for (let i = 0; i < k - 1; i++) {
  const [time, gap] = heap.pop();
  heap.push([time + gap, gap]);
}
console.log(heap.top[0]);` },
  },
  {
    id: 'AL-0809', title: '두 줄에서 고른 작은 합', level: '중급', tags: ['후보 넓히기', '작은 합 K개'],
    statement: '작은 것부터 늘어놓은 두 줄 A와 B에서 값을 하나씩 골라 더합니다. 만들 수 있는 모든 짝의 합을 작은 것부터 늘어놓을 때 앞의 K개를 구하세요. 합이 같아도 짝이 다르면 따로 셉니다.',
    spec: { head: [{ name: 'n', what: 'A의 길이', low: 1, high: 10000 }, { name: 'm', what: 'B의 길이', low: 1, high: 10000 }, { name: 'k', what: '구할 개수', low: 1, high: 10000, small: [1, 8] }], lists: [{ name: 'a', count: 'n', what: 'A의 값', low: 1, high: 1000000, small: [1, 9], order: '작은 순서' }, { name: 'b', count: 'm', what: 'B의 값', low: 1, high: 1000000, small: [1, 9], order: '작은 순서' }],
      extra: { note: 'K는 두 길이의 곱보다 크지 않습니다.', check: ({ head: { n, m, k } }) => k <= n * m, fix: ({ head }) => { head.k = Math.min(head.k, head.n * head.m); } } }, shape: 'line', output: '작은 합부터 K개를 공백으로 구분해 출력하세요.',
    samples: [['3 3 3\n1 7 11\n2 4 6', '3 5 7'], ['1 1 1\n5\n5', '10']],
    hidden: [
      ['한 줄의 값을 여러 번 쓰는 경우', '3 3 6\n1 2 9\n1 3 4', '2 3 4 5 5 6'],
      ['합이 같은 짝이 많은 경우', '2 3 5\n1 1\n2 2 3', '3 3 3 3 4'],
      ['모든 짝을 쓰는 경우', '2 2 4\n1 5\n1 2', '2 3 6 7'],
      ['한 줄에 값이 하나인 경우', '1 4 3\n10\n1 2 3 4', '11 12 13'],
      ['두 줄이 아주 긴 경우', () => '10000 10000 10000\n' + repeat(10000, i => i + 1) + '\n' + repeat(10000, i => i + 1), () => { const out: number[] = []; for (let total = 2; out.length < 10000; total++) for (let i = 1; i < total && out.length < 10000; i++) out.push(total); return out.join(' '); }],
    ],
    guide: {
      hints: ['가장 작은 합은 두 줄의 첫 값끼리입니다. 두 번째로 작은 합이 될 수 있는 짝은 무엇무엇인가요?', 'A의 값 하나를 정하면 B를 차례로 옮긴 합은 작은 것부터 나옵니다. A의 값마다 한 줄씩 있는 셈입니다.', '힙에 A의 값마다 B의 첫 값과의 합을 넣습니다. 앞의 K개만 넣으면 충분합니다. 꺼낸 합을 적고, 같은 A의 값에서 B를 한 칸 옮긴 합을 넣습니다.'],
      method: '모든 짝을 만들지 않고 다음 후보만 힙에 둡니다. 꺼낸 짝의 바로 다음 것은 그보다 작을 수 없으므로 순서가 어긋나지 않습니다.',
      walk: '1에 2, 4, 6을 차례로 더한 3 5 7이 7에 2를 더한 9보다 작습니다.',
      cost: '힙에는 많아야 K개가 있으므로 K에 로그 K를 곱한 만큼입니다.',
      python: '합과 두 자리의 번호를 묶어 넣으면 꺼낸 뒤 다음 짝을 만들 수 있습니다.',
      c: 'A의 값마다 B에서 어디까지 썼는지를 배열에 적고, 힙에는 A의 번호만 담아도 됩니다.',
      traps: [[[1], '두 줄에서 번갈아 한 칸씩만 옮기면 빠지는 짝이 생깁니다.'], [[2], '합이 같은 짝도 모두 따로 셉니다.'], [[3, 4], '줄의 끝에 닿은 값은 더 넣지 마세요.'], [[5], '모든 짝을 만들면 1억 개입니다.']],
    },
    python: { top: 'import heapq', body: raw`heap = [(value + b[0], i, 0) for i, value in enumerate(a[:k])]
answer = []
while len(answer) < k:
    total, i, j = heapq.heappop(heap)
    answer.append(total)
    if j + 1 < m:
        heapq.heappush(heap, (a[i] + b[j + 1], i, j + 1))
print(*answer)` },
    c: { top: raw`int heap[10001], size, used[10000];  // A의 번호와, 번호마다 B에서 쓴 개수

int total(int at) {
    return a[heap[at]] + b[used[heap[at]]];
}

void sift(int at) {
    while (at * 2 <= size) {
        int child = at * 2;
        if (child < size && total(child + 1) < total(child)) {
            child++;
        }
        if (total(child) >= total(at)) {
            break;
        }
        int number = heap[at];
        heap[at] = heap[child];
        heap[child] = number;
        at = child;
    }
}`, body: raw`size = n < k ? n : k;
for (int i = 0; i < size; i++) {
    heap[i + 1] = i;  // A가 작은 순서라 이미 힙이다
}
for (int i = 0; i < k; i++) {
    printf("%s%d", i ? " " : "", total(1));
    if (++used[heap[1]] == m) {
        heap[1] = heap[size--];  // 이 줄은 다 썼다
    }
    sift(1);
}
printf("\n");` },
    js: { top: heap, body: raw`const heap = new Heap((p, q) => p.total < q.total);
for (let i = 0; i < Math.min(n, k); i++) heap.push({ total: a[i] + b[0], i, j: 0 });
const answer = [];
while (answer.length < k) {
  const { total, i, j } = heap.pop();
  answer.push(total);
  if (j + 1 < m) heap.push({ total: a[i] + b[j + 1], i, j: j + 1 });
}
console.log(answer.join(' '));` },
  },
  {
    id: 'AL-0810', title: '만들 수 있는 힙의 수', level: '중급', tags: ['왼쪽 크기', '경우의 수'],
    statement: rule + '서로 다른 값 N개를 배열에 담아 최대 힙을 만들려고 합니다. 어느 칸의 값도 바로 아래 칸의 값보다 작지 않으면 됩니다. 만들 수 있는 배열은 모두 몇 가지인가요? 답이 아주 크므로 1,000,000,007로 나눈 나머지를 구하세요.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 1, high: 500, small: [1, 60] }] }, shape: 'one', output: '가짓수를 1,000,000,007로 나눈 나머지를 출력하세요.',
    samples: [['4', '3'], ['1', '1']],
    hidden: [
      ['값이 다섯 개인 경우', '5', '8'],
      ['값이 여섯 개인 경우', '6', '20'],
      ['층이 꽉 찬 경우', '7', '80'],
      ['값이 두 개인 경우', '2', '1'],
      ['값이 스무 개인 경우', '20', '258365767'],
      ['값이 아주 많은 경우', '500', '974949275'],
    ],
    guide: {
      hints: ['맨 위에는 어떤 값이 와야 하나요? 나머지 값은 어떻게 나누나요?', '맨 위는 가장 큰 값으로 정해집니다. 남은 값에서 왼쪽에 갈 것을 고르고, 두 쪽에서 각각 힙을 만듭니다.', '크기가 1부터 N까지인 힙의 가짓수를 차례로 구합니다. 왼쪽 크기를 계산하고, 남은 값에서 왼쪽 크기만큼 고르는 수에 두 쪽의 가짓수를 곱합니다.'],
      method: '빈틈없이 채우는 모양이라 왼쪽과 오른쪽의 크기가 정해져 있습니다. 어느 값이 왼쪽으로 가는지만 고르면 두 쪽은 서로 영향을 주지 않습니다.',
      walk: '4칸이면 왼쪽에 2칸, 오른쪽에 1칸입니다. 남은 세 값에서 왼쪽에 갈 둘을 고르는 방법이 3가지이고, 두 쪽은 한 가지씩이라 답은 3입니다.',
      cost: '고르는 수의 표를 만드는 데 N의 제곱만큼 걸립니다.',
      python: 'math.comb로 고르는 수를 바로 구할 수 있습니다. 수가 커져도 정확합니다.',
      c: '곱할 때마다 나머지를 구하고, 곱은 long long으로 계산하세요.',
      traps: [[[1, 2], '왼쪽과 오른쪽을 언제나 반으로 나누면 안 됩니다. 마지막 층은 왼쪽부터 채웁니다.'], [[3, 4], '층이 꽉 찬 크기에서는 두 쪽이 같습니다.'], [[5, 6], '배열을 모두 만들어 보면 시간이 모자랍니다. 나머지를 구하는 것도 잊지 마세요.']],
    },
    python: { top: 'from math import comb', body: raw`MOD = 1000000007
ways = [1, 1]
for size in range(2, n + 1):
    full = 1 << (size.bit_length() - 1)  # 마지막 층의 첫 번호
    last = size - full + 1  # 마지막 층에 놓인 수
    left = full // 2 - 1 + min(last, full // 2)
    ways.append(comb(size - 1, left) * ways[left] * ways[size - 1 - left] % MOD)
print(ways[n])` },
    c: { top: '#define MOD 1000000007', body: raw`static long long choose[501][501], ways[501];
for (int i = 0; i <= n; i++) {
    choose[i][0] = 1;
    for (int j = 1; j <= i; j++) {
        choose[i][j] = (choose[i - 1][j - 1] + choose[i - 1][j]) % MOD;
    }
}
ways[0] = ways[1] = 1;
int full = 1;  // 마지막 층의 첫 번호
for (int size = 2; size <= n; size++) {
    if (size == full * 2) {
        full *= 2;
    }
    int last = size - full + 1;  // 마지막 층에 놓인 수
    int left = full / 2 - 1 + (last < full / 2 ? last : full / 2);
    ways[size] = choose[size - 1][left] * ways[left] % MOD * ways[size - 1 - left] % MOD;
}
printf("%lld\n", ways[n]);` },
    js: raw`const MOD = 1000000007;
const ways = [1, 1];
let choose = [1, 1]; // choose[r]는 size - 1개에서 r개를 고르는 방법
for (let size = 2; size <= n; size++) {
  if (size > 2) choose = [1, ...choose.slice(1).map((value, r) => (choose[r] + value) % MOD), 1];
  const full = 2 ** Math.floor(Math.log2(size)); // 마지막 층의 첫 번호
  const last = size - full + 1; // 마지막 층에 놓인 수
  const left = full / 2 - 1 + Math.min(last, full / 2);
  // 곱이 안전한 정수를 넘으므로 BigInt로 곱한다
  const product = BigInt(choose[left]) * BigInt(ways[left]) % BigInt(MOD) * BigInt(ways[size - 1 - left]);
  ways.push(Number(product % BigInt(MOD)));
}
console.log(ways[n]);`,
  },
]);

/** 힙 정렬을 끝까지 하며 바꾼 횟수와 옮겨진 번호 */
function heapSorted(a: number[]) {
  const cards = a.map((_, i) => i + 1); let count = 0;
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]]; [cards[i], cards[j]] = [cards[j], cards[i]]; count++; };
  const sift = (at: number, size: number) => { for (;;) { let child = 2 * at + 1; if (child + 1 < size && a[child + 1] > a[child]) child++; if (child >= size || a[child] <= a[at]) return; swap(at, child); at = child; } };
  for (let at = (a.length >> 1) - 1; at >= 0; at--) sift(at, a.length);
  for (let size = a.length - 1; size > 0; size--) { swap(0, size); sift(0, size); }
  return { cards, count };
}
function countSwaps(a: number[]) { return heapSorted(a).count; }
function cardOrder(a: number[]) { return heapSorted(a).cards; }
