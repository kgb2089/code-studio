import { raw, repeat, topicSet, type Head, type InputSpec, type List } from './spec';

const sorted = (name: string, count: string, what: string, max: number, small: readonly [number, number] = [1, 9]): List => ({ name, count, what, low: 1, high: max, small, order: '작은 순서' });
const plain = (max: number, more: readonly Head[] = [], high = 10000, small: readonly [number, number] = [1, 9], [count, what] = ['값의 수', '값']): InputSpec =>
  ({ head: [{ name: 'n', what: count, low: 1, high: max, small: more.length ? [1, 14] : undefined }, ...more], lists: [{ name: 'a', count: 'n', what, low: 1, high, small }] });
const bySize = raw`int by_size(const void *left, const void *right) {
    int one = *(const int *)left, other = *(const int *)right;
    return (one > other) - (one < other);
}`;
const cPrint = raw`for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`;

export default topicSet('algo-merge-sort', '병합 정렬', [
  {
    id: 'AL-0601', title: '두 줄을 합칠 때 견준 횟수', level: '입문', tags: ['합치기', '비교 횟수'],
    statement: '작은 것부터 늘어놓은 두 줄 A와 B가 있습니다. 두 줄의 맨 앞을 견주어 작은 것을 가져오고, 같으면 A에서 가져옵니다. 한 줄이 비면 남은 줄은 견주지 않고 그대로 가져옵니다. 두 값을 몇 번 견주는지 구하세요.',
    spec: { head: [{ name: 'n', what: 'A의 길이', low: 1, high: 50000 }, { name: 'm', what: 'B의 길이', low: 1, high: 50000 }], lists: [sorted('a', 'n', 'A의 값', 1000000), sorted('b', 'm', 'B의 값', 1000000)] }, shape: 'one', output: '견준 횟수를 출력하세요.',
    samples: [['3 3\n1 4 6\n2 3 7', '5'], ['1 1\n5\n5', '1']],
    hidden: [
      ['한 줄이 모두 작은 경우', '3 2\n1 2 3\n8 9', '3'],
      ['B가 먼저 비는 경우', '4 2\n5 6 7 8\n1 2', '2'],
      ['같은 값이 많은 경우', '3 3\n2 2 2\n2 2 2', '3'],
      ['한 값과 긴 줄을 합치는 경우', '1 5\n4\n1 2 3 5 6', '4'],
      ['두 줄이 아주 긴 경우', () => '50000 50000\n' + repeat(50000, i => 2 * i + 1) + '\n' + repeat(50000, i => 2 * i + 2), '99999'],
    ],
    guide: {
      hints: ['예시 1에서 7은 어떤 값과 견주었나요?', '견줄 때마다 값이 하나씩 빠집니다. 한 줄이 빌 때까지 빠진 값의 수가 답입니다.', '두 줄의 맨 앞자리를 기억합니다. 두 줄이 모두 남아 있는 동안 견주고 횟수를 늘린 뒤, 작은 쪽의 자리를 한 칸 옮깁니다.'],
      method: '두 줄이 정렬되어 있으므로 맨 앞끼리만 견주면 전체에서 가장 작은 값을 압니다. 병합 정렬은 이 일을 되풀이합니다.',
      walk: '1, 2, 3, 4, 6을 차례로 가져오며 견주고, A가 비어 7은 그대로 가져옵니다. 모두 5번입니다.',
      cost: '견주는 횟수는 두 길이를 더한 것보다 언제나 적습니다.',
      python: '앞을 pop으로 빼면 느리므로 자리 번호를 옮기세요.',
      c: '반복문의 조건에 두 줄이 모두 남아 있는지를 함께 적습니다.',
      traps: [[[1, 2], '한 줄이 비면 더 견주지 않습니다. 언제나 전체 수보다 하나 적은 것이 아닙니다.'], [[3], '같으면 A에서만 하나 가져옵니다. 두 줄에서 함께 빼지 마세요.'], [[4], '짧은 줄이 언제 비는지 따라가 보세요.'], [[5], '맨 앞을 지울 때마다 나머지를 당기면 느립니다.']],
    },
    python: raw`i = j = count = 0
while i < n and j < m:
    count += 1
    if a[i] <= b[j]:
        i += 1
    else:
        j += 1
print(count)`,
    c: raw`int i = 0, j = 0, count = 0;
while (i < n && j < m) {
    count++;
    if (a[i] <= b[j]) {
        i++;
    } else {
        j++;
    }
}
printf("%d\n", count);`,
    js: raw`let i = 0, j = 0, count = 0;
while (i < n && j < m) {
  count++;
  if (a[i] <= b[j]) i++;
  else j++;
}
console.log(count);`,
  },
  {
    id: 'AL-0602', title: '마지막 합치기 바로 앞', level: '입문', tags: ['반으로 나누기', '중간 과정'],
    statement: '병합 정렬은 줄을 반으로 나누어 각각 정렬한 뒤 합칩니다. 앞쪽은 N을 2로 나눈 몫만큼이고, 나머지가 뒤쪽입니다. 마지막으로 합치기 바로 앞의 모습, 곧 앞쪽과 뒤쪽이 저마다 작은 것부터 놓인 줄을 구하세요.',
    spec: plain(50000), shape: 'line', output: '모든 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6\n5 2 9 1 8 3', '2 5 9 1 3 8'], ['2\n7 4', '7 4']],
    hidden: [
      ['수가 홀수인 경우', '5\n5 4 3 2 1', '4 5 1 2 3'],
      ['값이 하나인 경우', '1\n6', '6'],
      ['수가 셋인 경우', '3\n3 2 1', '3 1 2'],
      ['같은 값이 있는 경우', '6\n2 1 2 1 2 1', '1 2 2 1 1 2'],
      ['값이 아주 많은 경우', () => '50000\n' + repeat(50000, i => 10000 - i % 10000), () => [0, 1].map(half => Array.from({ length: 25000 }, (_, i) => 10000 - (i + half * 25000) % 10000).sort((x, y) => x - y).join(' ')).join(' ')],
    ],
    guide: {
      hints: ['값이 5개면 앞쪽은 몇 개이고 뒤쪽은 몇 개인가요?', '앞쪽과 뒤쪽은 서로 섞이지 않습니다. 마지막에 합칠 때 처음으로 섞입니다.', 'N을 2로 나눈 몫을 경계로 정합니다. 경계 앞을 정렬하고, 경계부터 끝까지를 따로 정렬한 다음 이어서 출력합니다.'],
      method: '나누는 일은 자리만 정하는 것이고, 실제로 순서를 맞추는 일은 합칠 때 일어납니다. 그래서 마지막 합치기 전에는 반쪽끼리만 맞아 있습니다.',
      walk: '앞쪽 5 2 9는 2 5 9가 되고 뒤쪽 1 8 3은 1 3 8이 됩니다.',
      cost: '반쪽을 정렬하는 데 N에 로그 N을 곱한 만큼입니다.',
      python: '조각을 sorted로 정렬한 두 리스트를 더하면 이어집니다.',
      c: 'qsort에 시작 주소와 개수를 주면 배열의 일부만 정렬할 수 있습니다.',
      traps: [[[1, 3], '홀수면 앞쪽이 하나 적습니다. 경계를 올림하지 마세요.'], [[2], '값이 하나면 앞쪽은 비어 있습니다.'], [[4], '전체가 정렬된 것이 아닙니다. 두 반쪽의 경계에서 다시 작아질 수 있습니다.'], [[5], '느린 정렬을 쓰면 시간이 모자랄 수 있습니다.']],
    },
    python: raw`half = n // 2
print(*sorted(a[:half]), *sorted(a[half:]))`,
    c: { top: bySize, body: raw`int half = n / 2;
qsort(a, half, sizeof a[0], by_size);
qsort(a + half, n - half, sizeof a[0], by_size);
` + cPrint },
    js: raw`const half = Math.floor(n / 2);
const small = (x, y) => x - y;
console.log([...a.slice(0, half).sort(small), ...a.slice(half).sort(small)].join(' '));`,
  },
  {
    id: 'AL-0603', title: '몇 번 나누고 몇 번 합칠까', level: '입문', tags: ['나눈 층', '합친 횟수'],
    statement: '종이 N장이 한 묶음입니다. 두 장 이상인 묶음은 반으로 나눕니다. 홀수면 한쪽이 한 장 많습니다. 모두 한 장씩이 될 때까지 층마다 모든 묶음을 한꺼번에 나누고, 다시 두 묶음씩 합쳐 하나로 만듭니다. 합치는 횟수와 나누는 층의 수를 구하세요.',
    spec: { head: [{ name: 'n', what: '종이 수', low: 1, high: 1000000000, small: [1, 300] }] }, shape: 'line', output: '두 묶음을 합치는 횟수와 나누는 층의 수를 공백으로 구분해 출력하세요.',
    samples: [['8', '7 3'], ['1', '0 0']],
    hidden: [
      ['두 배에서 하나 많은 경우', '9', '8 4'],
      ['두 배에서 하나 적은 경우', '7', '6 3'],
      ['종이가 세 장인 경우', '3', '2 2'],
      ['종이가 두 장인 경우', '2', '1 1'],
      ['종이가 아주 많은 경우', '1000000000', '999999999 30'],
    ],
    guide: {
      hints: ['한 번 합칠 때마다 묶음의 수는 몇 개 줄어드나요?', '합치는 횟수는 묶음이 N개에서 1개로 줄어드는 만큼입니다. 층의 수는 가장 큰 묶음이 한 장이 될 때까지 나눈 횟수입니다.', '합치는 횟수는 N보다 하나 적은 수입니다. 층은 가장 큰 묶음을 반으로 나누되 올림하며, 1이 될 때까지 센 횟수입니다.'],
      method: '층마다 하는 일은 모두 더해 N쯤이고 층은 로그 N개입니다. 병합 정렬의 계산량이 N에 로그 N을 곱한 것이 되는 까닭입니다.',
      walk: '8장은 4, 2, 1장으로 나누어 층이 3개입니다. 한 장짜리 8묶음을 하나로 만들려면 7번 합칩니다.',
      cost: '반으로 줄여 가므로 로그 N만큼입니다. 십억 장도 30번이면 됩니다.',
      python: '올림한 반은 1을 더한 뒤 2로 나눈 몫입니다.',
      c: '1을 더해도 int를 넘지 않는 크기입니다.',
      traps: [[[1, 3], '한쪽이 한 장 많으면 그쪽을 더 나누어야 합니다. 버림이 아니라 올림으로 줄이세요.'], [[2, 4], '두 배씩 커지는 수의 앞뒤를 확인하세요.'], [[5], '실제로 나누어 보면 시간이 모자랍니다.']],
    },
    python: raw`floors, largest = 0, n
while largest > 1:
    largest = (largest + 1) // 2  # 많은 쪽을 따라간다
    floors += 1
print(n - 1, floors)`,
    c: raw`int floors = 0;
for (int largest = n; largest > 1; largest = (largest + 1) / 2) {
    floors++;  // 많은 쪽을 따라간다
}
printf("%d %d\n", n - 1, floors);`,
    js: raw`let floors = 0, largest = n;
while (largest > 1) {
  largest = Math.ceil(largest / 2); // 많은 쪽을 따라간다
  floors++;
}
console.log(n - 1, floors);`,
  },
  {
    id: 'AL-0604', title: '두 장씩, 네 장씩 합치기', level: '기초', tags: ['상향식', '묶음 크기'],
    statement: '처음에는 카드 한 장이 한 묶음입니다. 한 번 할 때마다 앞에서부터 이웃한 두 묶음을 합쳐 작은 것부터 놓습니다. 짝이 없는 마지막 묶음은 그대로 둡니다. K번 한 뒤의 줄을 구하세요.',
    spec: plain(50000, [{ name: 'k', what: '횟수', low: 1, high: 20, small: [1, 3] }], 10000, [1, 9], ['카드 수', '카드']), shape: 'line', output: '모든 카드를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['7 2\n6 5 8 1 4 3 2', '1 5 6 8 2 3 4'], ['3 1\n9 8 7', '8 9 7']],
    hidden: [
      ['세 번 합치는 경우', '9 3\n9 8 7 6 5 4 3 2 1', '2 3 4 5 6 7 8 9 1'],
      ['짝이 없는 묶음이 남는 경우', '5 1\n5 4 3 2 1', '4 5 2 3 1'],
      ['횟수가 넉넉한 경우', '4 20\n4 3 2 1', '1 2 3 4'],
      ['카드가 한 장인 경우', '1 3\n5', '5'],
      ['카드가 아주 많은 경우', () => '50000 5\n' + repeat(50000, i => 10000 - Math.floor(i / 5)), () => repeat(50000, i => { const from = i - i % 32, to = Math.min(50000, from + 32) - 1; return 10000 - Math.floor((from + to - i) / 5); })],
    ],
    guide: {
      hints: ['한 번 하면 두 장씩, 두 번 하면 몇 장씩 한 묶음이 되나요?', '묶음의 크기는 한 번 할 때마다 두 배가 됩니다. K번 뒤의 크기를 알면 과정을 건너뛸 수도 있습니다.', '묶음의 크기를 1로 두고 시작합니다. 크기의 두 배씩 건너뛰며 앞 묶음과 뒤 묶음을 합칩니다. 뒤 묶음이 없거나 짧아도 됩니다. 다 하면 크기를 두 배로 늘립니다.'],
      method: '위에서 나누지 않고 아래에서 합치기만 해도 병합 정렬이 됩니다. 재귀가 없어 깊이를 걱정하지 않아도 됩니다.',
      walk: '첫 번에 5 6, 1 8, 3 4, 2가 되고, 둘째 번에 1 5 6 8과 2 3 4가 됩니다.',
      cost: '한 번 할 때마다 N만큼이므로 K에 N을 곱한 만큼입니다.',
      python: '묶음의 크기가 2를 K번 곱한 수임을 쓰면 조각마다 정렬해 이어도 됩니다.',
      c: '합친 결과를 담을 배열을 하나 더 두고 번갈아 쓰거나 다시 옮기세요.',
      traps: [[[1, 5], '묶음의 크기는 2씩 커지는 것이 아니라 두 배씩 커집니다.'], [[2], '짝이 없는 묶음도 결과에 그대로 남아야 합니다.'], [[3, 4], '묶음이 하나가 된 뒤에는 더 해도 바뀌지 않습니다. 크기가 배열을 넘지 않게 하세요.']],
    },
    python: raw`size = 2 ** k  # 한 번 할 때마다 두 배가 된다
line = []
for start in range(0, n, size):
    line += sorted(a[start:start + size])
print(*line)`,
    c: raw`static int merged[50000];
for (int size = 1; k > 0 && size < n; k--, size *= 2) {
    for (int start = 0; start < n; start += 2 * size) {
        int middle = start + size < n ? start + size : n;
        int end = middle + size < n ? middle + size : n;
        int i = start, j = middle;
        for (int at = start; at < end; at++) {
            if (j >= end || (i < middle && a[i] <= a[j])) {
                merged[at] = a[i++];
            } else {
                merged[at] = a[j++];
            }
        }
    }
    for (int i = 0; i < n; i++) {
        a[i] = merged[i];
    }
}
` + cPrint,
    js: raw`const size = 2 ** k; // 한 번 할 때마다 두 배가 된다
const line = [];
for (let start = 0; start < n; start += size) {
  for (const card of a.slice(start, start + size).sort((x, y) => x - y)) line.push(card);
}
console.log(line.join(' '));`,
  },
  {
    id: 'AL-0605', title: '겹치는 번호는 한 번만', level: '기초', tags: ['합집합', '합치며 거르기'],
    statement: '두 모임의 회원 번호가 각각 작은 것부터 적혀 있습니다. 한 모임 안에서 같은 번호가 되풀이되기도 합니다. 두 명단을 합쳐 작은 번호부터 적되, 같은 번호는 한 번만 적으세요.',
    spec: { head: [{ name: 'n', what: '첫째 모임의 수', low: 1, high: 25000 }, { name: 'm', what: '둘째 모임의 수', low: 1, high: 25000 }], lists: [sorted('a', 'n', '첫째 명단', 1000000, [1, 7]), sorted('b', 'm', '둘째 명단', 1000000, [1, 7])] }, shape: 'line', output: '합친 명단을 공백으로 구분해 출력하세요.',
    samples: [['3 4\n1 4 9\n2 4 5 10', '1 2 4 5 9 10'], ['1 1\n3\n3', '3']],
    hidden: [
      ['한 명단 안에서 되풀이되는 경우', '4 2\n2 2 5 5\n7 7', '2 5 7'],
      ['두 명단에서 모두 되풀이되는 경우', '3 3\n1 1 6\n1 6 6', '1 6'],
      ['두 명단이 겹치지 않는 경우', '2 2\n8 9\n1 2', '1 2 8 9'],
      ['한 명단이 훨씬 긴 경우', '1 6\n4\n1 2 3 4 5 6', '1 2 3 4 5 6'],
      ['명단이 아주 긴 경우', () => '25000 25000\n' + repeat(25000, i => 3 * i + 3) + '\n' + repeat(25000, i => 2 * i + 2), () => { const all = new Set<number>(); for (let i = 0; i < 25000; i++) { all.add(3 * i + 3); all.add(2 * i + 2); } return [...all].sort((x, y) => x - y).join(' '); }],
    ],
    guide: {
      hints: ['합친 줄에서 같은 번호는 서로 어디에 놓이나요?', '작은 것부터 가져오면 같은 번호는 반드시 이어서 나옵니다. 마지막에 적은 번호와만 견주면 됩니다.', '두 명단의 맨 앞을 견주어 작은 것을 가져옵니다. 한쪽이 비면 다른 쪽을 가져옵니다. 가져온 번호가 마지막에 적은 번호와 다를 때만 적습니다.'],
      method: '합치는 과정이 순서를 지켜 주므로 지나온 번호를 모두 기억할 필요가 없습니다. 마지막 번호 하나면 됩니다.',
      walk: '1, 2를 적고 4는 두 명단에서 이어 나오므로 한 번만 적습니다. 이어서 5, 9, 10을 적습니다.',
      cost: '두 명단을 한 번씩 훑으므로 두 길이를 더한 만큼입니다.',
      python: 'heapq의 merge는 정렬된 두 줄을 차례로 내어 줍니다. 집합으로 합치고 정렬해도 답은 같습니다.',
      c: '마지막에 적은 번호를 0으로 두고 시작하면 첫 번호도 같은 방법으로 처리됩니다.',
      traps: [[[1, 2], '두 명단 사이에서만 겹치는 것이 아닙니다. 한 명단 안에서 되풀이된 번호도 거르세요.'], [[3, 4], '한 명단이 먼저 끝나도 남은 번호를 모두 적어야 합니다.'], [[5], '번호마다 적은 목록을 다시 훑으면 느립니다.']],
    },
    python: { top: 'from heapq import merge', body: raw`line = []
for number in merge(a, b):
    if not line or line[-1] != number:
        line.append(number)
print(*line)` },
    c: raw`int i = 0, j = 0, last = 0;
while (i < n || j < m) {
    int number;
    if (j >= m || (i < n && a[i] <= b[j])) {
        number = a[i++];
    } else {
        number = b[j++];
    }
    if (number != last) {
        printf("%s%d", last ? " " : "", number);
        last = number;
    }
}
printf("\n");`,
    js: raw`const line = [];
let i = 0, j = 0;
while (i < n || j < m) {
  // 한쪽이 끝났으면 다른 쪽을 고른다
  const number = j === m || (i < n && a[i] <= b[j]) ? a[i++] : b[j++];
  if (line.at(-1) !== number) line.push(number);
}
console.log(line.join(' '));`,
  },
  {
    id: 'AL-0606', title: '순서가 어긋난 쌍 세기', level: '기초', tags: ['역전 쌍', '합치며 세기'],
    statement: '줄에서 앞에 있는 값이 뒤에 있는 값보다 크면 그 두 값은 어긋난 쌍입니다. 어긋난 쌍은 모두 몇 개인가요? 이웃하지 않은 쌍도 셉니다.',
    spec: plain(100000, [], 1000000, [1, 6]), shape: 'one', output: '어긋난 쌍의 수를 출력하세요. 답은 아주 커질 수 있습니다.',
    samples: [['4\n3 1 4 2', '3'], ['2\n1 5', '0']],
    hidden: [
      ['같은 값이 있는 경우', '5\n2 2 1 2 1', '5'],
      ['모두 거꾸로인 경우', '5\n5 4 3 2 1', '10'],
      ['모두 같은 값인 경우', '4\n6 6 6 6', '0'],
      ['값이 하나인 경우', '1\n1', '0'],
      ['답이 int보다 큰 경우', () => '100000\n' + repeat(100000, i => 100000 - i), '4999950000'],
    ],
    guide: {
      hints: ['정렬된 두 반쪽을 합칠 때 뒤쪽의 값을 먼저 가져왔다면, 앞쪽에 남은 값들은 어떤 값인가요?', '뒤쪽의 값을 가져오는 순간, 앞쪽에 남아 있는 값은 모두 그보다 크고 앞에 있던 것입니다. 남은 수만큼 한꺼번에 셉니다.', '병합 정렬을 하면서 합칠 때마다 셉니다. 앞쪽 값이 작거나 같으면 앞쪽을 가져옵니다. 뒤쪽을 가져오면 앞쪽에 남은 수를 답에 더합니다.'],
      method: '반쪽 안의 어긋난 쌍은 그 반쪽을 정렬할 때 이미 셌습니다. 합칠 때는 앞쪽과 뒤쪽에 하나씩 있는 쌍만 세면 됩니다.',
      walk: '3과 1, 3과 2, 4와 2가 어긋나 있어 3개입니다.',
      cost: '병합 정렬과 같으므로 N에 로그 N을 곱한 만큼입니다.',
      python: '함수가 정렬된 줄과 센 수를 함께 돌려주게 하거나, 아래에서부터 합치며 세세요.',
      c: '답이 50억에 가까우므로 long long에 담아야 합니다.',
      traps: [[[1, 3], '같은 값은 어긋난 쌍이 아닙니다. 합칠 때 같으면 앞쪽을 먼저 가져오세요.'], [[2], '이웃한 쌍만 세지 않았는지 보세요.'], [[4], '값이 하나면 쌍이 없습니다.'], [[5], '모든 쌍을 하나씩 보면 시간이 모자라고, 답이 int를 넘습니다.']],
    },
    python: raw`count, size = 0, 1
while size < n:
    line = []
    for start in range(0, n, 2 * size):
        left, right = a[start:start + size], a[start + size:start + 2 * size]
        i = 0
        for value in right:
            while i < len(left) and left[i] <= value:
                line.append(left[i])
                i += 1
            count += len(left) - i  # 앞쪽에 남은 값은 모두 더 크다
            line.append(value)
        line += left[i:]
    a, size = line, size * 2
print(count)`,
    c: { top: raw`int merged[100000];

long long sort(int start, int end) {  // 정렬하며 어긋난 쌍을 센다
    if (end - start < 2) {
        return 0;
    }
    int middle = (start + end) / 2, i = start, j = middle;
    long long count = sort(start, middle) + sort(middle, end);
    for (int at = start; at < end; at++) {
        if (j >= end || (i < middle && a[i] <= a[j])) {
            merged[at] = a[i++];
        } else {
            count += middle - i;  // 앞쪽에 남은 값은 모두 더 크다
            merged[at] = a[j++];
        }
    }
    for (int at = start; at < end; at++) {
        a[at] = merged[at];
    }
    return count;
}`, body: raw`printf("%lld\n", sort(0, n));` },
    js: raw`let count = 0;

function sorted(values) {
  if (values.length < 2) return values;
  const half = Math.floor(values.length / 2);
  const left = sorted(values.slice(0, half)), right = sorted(values.slice(half));
  const line = [];
  let i = 0;
  for (const value of right) {
    while (i < left.length && left[i] <= value) line.push(left[i++]);
    count += left.length - i; // 앞쪽에 남은 값은 모두 더 크다
    line.push(value);
  }
  while (i < left.length) line.push(left[i++]);
  return line;
}

sorted(a);
console.log(count);`,
  },
  {
    id: 'AL-0607', title: '내 뒤에 선 작은 사람 수', level: '중급', tags: ['처음 자리 기억', '합치며 세기'],
    statement: '사람들이 한 줄로 서 있습니다. 사람마다 자기보다 뒤에 서 있으면서 키가 더 작은 사람이 몇 명인지 구하세요.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '키', low: 1, high: 1000000, small: [1, 6] }] }, shape: 'line', output: '앞사람부터 답을 공백으로 구분해 출력하세요.',
    samples: [['5\n5 2 6 1 3', '3 1 2 0 0'], ['1\n4', '0']],
    hidden: [
      ['키가 같은 사람이 있는 경우', '5\n3 1 3 1 2', '3 0 2 0 0'],
      ['모두 작아지는 경우', '4\n9 7 5 3', '3 2 1 0'],
      ['모두 커지는 경우', '4\n1 2 3 4', '0 0 0 0'],
      ['모두 같은 키인 경우', '3\n8 8 8', '0 0 0'],
      ['사람이 아주 많은 경우', () => '50000\n' + repeat(50000, i => 50000 - i), () => repeat(50000, i => 49999 - i)],
    ],
    guide: {
      hints: ['합칠 때 앞쪽의 한 사람을 가져오는 순간, 이미 가져온 뒤쪽 사람들은 그 사람보다 큰가요, 작은가요?', '사람을 옮기면 누구였는지 잊기 쉽습니다. 키 대신 처음 자리의 번호를 정렬하세요.', '번호를 키 순서로 병합 정렬합니다. 앞쪽의 사람을 가져올 때마다, 지금까지 뒤쪽에서 가져온 수를 그 사람의 답에 더합니다. 같은 키면 앞쪽을 먼저 가져옵니다.'],
      method: '뒤쪽에서 먼저 나온 사람은 모두 더 작고, 처음부터 뒤에 서 있던 사람입니다. 층마다 센 수를 더하면 뒤에 있는 모든 작은 사람이 됩니다.',
      walk: '5의 뒤에는 2, 1, 3이 있어 3, 2의 뒤에는 1이 있어 1, 6의 뒤에는 1과 3이 있어 2, 나머지는 0입니다.',
      cost: '병합 정렬과 같으므로 N에 로그 N을 곱한 만큼입니다.',
      python: '뒤에서부터 bisect로 끼우는 방법도 있습니다. 리스트에 끼우는 일은 큰 입력에서 느려질 수 있습니다.',
      c: '번호 배열과 답 배열을 따로 두고, 견줄 때만 번호로 키를 찾으세요.',
      traps: [[[1], '키를 열쇠로 답을 적으면 같은 키의 사람끼리 답이 섞입니다. 자리로 적으세요.'], [[2, 3], '뒤에 있는 사람만 셉니다. 앞에 있는 작은 사람은 세지 않습니다.'], [[4], '키가 같으면 더 작은 것이 아닙니다.'], [[5], '사람마다 뒤를 모두 훑으면 시간이 모자랍니다.']],
    },
    python: raw`answer = [0] * n
order, size = list(range(n)), 1  # 처음 자리의 번호를 정렬한다
while size < n:
    line = []
    for start in range(0, n, 2 * size):
        left, right = order[start:start + size], order[start + size:start + 2 * size]
        j = 0
        for person in left:
            while j < len(right) and a[right[j]] < a[person]:
                line.append(right[j])
                j += 1
            answer[person] += j  # 먼저 나온 뒤쪽 사람은 모두 더 작다
            line.append(person)
        line += right[j:]
    order, size = line, size * 2
print(*answer)`,
    c: { top: raw`int order[50000], merged[50000], answer[50000];

void sort(int start, int end) {  // 처음 자리의 번호를 키 순서로 정렬한다
    if (end - start < 2) {
        return;
    }
    int middle = (start + end) / 2, i = start, j = middle;
    sort(start, middle);
    sort(middle, end);
    for (int at = start; at < end; at++) {
        if (j >= end || (i < middle && a[order[i]] <= a[order[j]])) {
            answer[order[i]] += j - middle;  // 먼저 나온 뒤쪽 사람은 모두 더 작다
            merged[at] = order[i++];
        } else {
            merged[at] = order[j++];
        }
    }
    for (int at = start; at < end; at++) {
        order[at] = merged[at];
    }
}`, body: raw`for (int i = 0; i < n; i++) {
    order[i] = i;
}
sort(0, n);
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", answer[i]);
}
printf("\n");` },
    js: raw`const answer = Array(n).fill(0);

function sorted(people) { // 처음 자리의 번호를 정렬한다
  if (people.length < 2) return people;
  const half = Math.floor(people.length / 2);
  const left = sorted(people.slice(0, half)), right = sorted(people.slice(half));
  const line = [];
  let j = 0;
  for (const person of left) {
    while (j < right.length && a[right[j]] < a[person]) line.push(right[j++]);
    answer[person] += j; // 먼저 나온 뒤쪽 사람은 모두 더 작다
    line.push(person);
  }
  while (j < right.length) line.push(right[j++]);
  return line;
}

sorted(a.map((_, i) => i));
console.log(answer.join(' '));`,
  },
  {
    id: 'AL-0608', title: '두 배가 넘게 어긋난 쌍', level: '중급', tags: ['나누어 풀기', '투 포인터'],
    statement: '줄에서 앞에 있는 값이 뒤에 있는 값의 두 배보다 크면 크게 어긋난 쌍이라고 합니다. 크게 어긋난 쌍은 모두 몇 개인가요? 딱 두 배인 것은 세지 않습니다.',
    spec: plain(100000, [], 1000000000, [1, 9]), shape: 'one', output: '크게 어긋난 쌍의 수를 출력하세요. 답은 아주 커질 수 있습니다.',
    samples: [['5\n9 4 3 8 1', '6'], ['2\n5 5', '0']],
    hidden: [
      ['딱 두 배인 쌍이 있는 경우', '4\n6 3 4 2', '1'],
      ['작은 값이 뒤에 모인 경우', '6\n10 9 8 1 2 3', '9'],
      ['커지기만 하는 경우', '4\n1 3 7 15', '0'],
      ['값이 아주 큰 경우', '3\n1000000000 500000000 499999999', '1'],
      ['값이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 50000 ? 1000000000 : 1), '2500000000'],
    ],
    guide: {
      hints: ['정렬된 두 반쪽이 있을 때, 앞쪽의 값이 커지면 짝이 되는 뒤쪽 값은 늘어나나요, 줄어드나요?', '반쪽을 각각 정렬한 뒤, 합치기 전에 먼저 셉니다. 세는 기준과 합치는 기준이 다르기 때문입니다.', '앞쪽의 값을 작은 것부터 보며, 뒤쪽에서 두 배 해도 그 값보다 작은 것이 어디까지인지 자리를 앞으로만 옮깁니다. 그 자리까지의 수를 더합니다. 다 센 뒤에 두 반쪽을 합칩니다.'],
      method: '앞쪽과 뒤쪽의 값이 반쪽 안에서 어떻게 놓여 있든, 앞쪽의 값이 처음부터 앞에 있었다는 사실은 바뀌지 않습니다. 그래서 정렬한 뒤에 세어도 됩니다.',
      walk: '9와 4, 9와 3, 9와 1, 4와 1, 3과 1, 8과 1이 두 배를 넘어 6개입니다. 9는 8의 두 배보다 작아 세지 않습니다.',
      cost: '층마다 두 자리가 앞으로만 움직이므로 N에 로그 N을 곱한 만큼입니다.',
      python: '반쪽을 합친 줄을 sort로 정렬해도 됩니다. 이미 두 덩어리로 정렬되어 있어 빠르게 끝납니다.',
      c: '두 배를 하면 int를 넘을 수 있습니다. 견주기 전에 long long으로 바꾸세요.',
      traps: [[[1], '딱 두 배는 세지 않습니다. 견주는 기호를 확인하세요.'], [[2], '합치면서 함께 세면 기준이 달라 빠뜨리는 쌍이 생깁니다.'], [[3], '앞이 더 작으면 세지 않습니다.'], [[4], '두 배 한 값이 int를 넘지 않는지 보세요.'], [[5], '모든 쌍을 하나씩 보면 시간이 모자라고, 답이 int를 넘습니다.']],
    },
    python: raw`count, size = 0, 1
while size < n:
    line = []
    for start in range(0, n, 2 * size):
        left, right = a[start:start + size], a[start + size:start + 2 * size]
        j = 0
        for value in left:  # 합치기 전에 먼저 센다
            while j < len(right) and right[j] * 2 < value:
                j += 1
            count += j
        line += sorted(left + right)
    a, size = line, size * 2
print(count)`,
    c: { top: raw`int merged[100000];

long long sort(int start, int end) {  // 정렬하며 크게 어긋난 쌍을 센다
    if (end - start < 2) {
        return 0;
    }
    int middle = (start + end) / 2, i = start, j = middle;
    long long count = sort(start, middle) + sort(middle, end);
    for (int left = start, right = middle; left < middle; left++) {  // 합치기 전에 먼저 센다
        while (right < end && 2LL * a[right] < a[left]) {
            right++;
        }
        count += right - middle;
    }
    for (int at = start; at < end; at++) {
        if (j >= end || (i < middle && a[i] <= a[j])) {
            merged[at] = a[i++];
        } else {
            merged[at] = a[j++];
        }
    }
    for (int at = start; at < end; at++) {
        a[at] = merged[at];
    }
    return count;
}`, body: raw`printf("%lld\n", sort(0, n));` },
    js: raw`let count = 0;

function sorted(values) {
  if (values.length < 2) return values;
  const half = Math.floor(values.length / 2);
  const left = sorted(values.slice(0, half)), right = sorted(values.slice(half));
  let j = 0;
  for (const value of left) { // 합치기 전에 먼저 센다
    while (j < right.length && right[j] * 2 < value) j++;
    count += j;
  }
  return [...left, ...right].sort((x, y) => x - y);
}

sorted(a);
console.log(count);`,
  },
]);
