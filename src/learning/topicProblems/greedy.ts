import { raw, repeat, topicSet, type InputSpec, type List } from './spec';

/** 시작과 끝을 가진 줄 · 끝이 시작보다 뒤다. */
const spans = (what: string, last: string, high: number, same = false): InputSpec => ({
  head: [{ name: 'n', what: what + '의 수', low: 1, high: 100000 }],
  lists: [{ name: 'spans', count: 'n', what: '', cols: [{ what: '시작', low: 0, high, small: [0, 12] }, { what: '끝', low: 0, high, small: [0, 12] }] }],
  extra: { note: last, check: ({ lists }) => lists.spans.every(([start, end]) => same ? start <= end : start < end),
    fix: ({ lists }, { int }) => { lists.spans = lists.spans.map(([start]) => [start, start + int(same ? 0 : 1, 6)]); } },
});
const people = (what: string, low: number, high: number, small: readonly [number, number]): List[] => [{ name: 'a', count: 'n', what, low, high, small }];

export default topicSet('algo-greedy', '그리디 알고리즘', [
  {
    id: 'AL-1401', title: '저금통 속 동전으로 내기', level: '입문', tags: ['큰 것부터', '배수인 동전'],
    statement: '저금통에 든 동전으로 정확히 K원을 내려고 합니다. 동전의 종류마다 값과 들어 있는 개수가 있습니다. 어떤 동전의 값이든 그보다 작은 모든 동전의 값의 배수입니다. 동전을 적어도 몇 개 내야 하나요?',
    spec: { head: [{ name: 'n', what: '동전 종류의 수', low: 1, high: 10, small: [1, 4] }, { name: 'k', what: '낼 금액', low: 1, high: 1000000, small: [1, 40] }],
      lists: [{ name: 'coins', count: 'n', what: '', cols: [{ what: '동전의 값', low: 1, high: 100000 }, { what: '개수', low: 1, high: 1000, small: [1, 6] }] }],
      extra: { note: '동전은 값이 작은 것부터 주어집니다.', check: ({ lists }) => lists.coins.every(([value], i) => !i || value > lists.coins[i - 1][0] && value % lists.coins[i - 1][0] === 0),
        fix: ({ head, lists }, { int, chance }) => { lists.coins.forEach((coin, i) => { coin[0] = i ? lists.coins[i - 1][0] * int(2, 4) : int(1, 2); }); if (chance(0.7)) head.k = Math.max(1, lists.coins.reduce((sum, [value, count]) => sum + value * int(0, count), 0)); } } },
    shape: 'one', output: '동전의 가장 적은 수를 출력하세요. 정확히 낼 수 없으면 -1을 출력하세요.',
    samples: [['3 27\n1 9\n5 4\n10 3', '5'], ['1 5\n2 3', '-1']],
    hidden: [
      ['큰 동전이 모자라는 경우', '3 35\n1 5\n5 10\n10 2', '5'],
      ['작은 동전이 모자라는 경우', '2 13\n1 2\n5 9', '-1'],
      ['동전을 모두 내는 경우', '2 14\n2 2\n10 1', '3'],
      ['가장 큰 동전을 쓸 수 없는 경우', '3 9\n1 4\n5 1\n50 1', '5'],
      ['금액이 아주 큰 경우', '4 1000000\n1 1000\n10 1000\n100 1000\n1000 899', '1999'],
    ],
    guide: {
      hints: ['27원을 낼 때 10원짜리를 하나 덜 쓰면 그만큼을 무엇으로 채워야 하나요?', '값이 큰 동전부터 되도록 많이 쓰세요. 다만 들어 있는 개수를 넘을 수는 없습니다.', '뒤에서부터 종류마다 남은 금액에 들어가는 수와 들어 있는 개수 가운데 작은 쪽만큼 씁니다. 쓴 만큼 남은 금액을 줄입니다. 다 보고도 금액이 남으면 −1입니다.'],
      method: '작은 동전 여럿으로 큰 동전 하나의 값을 만들었다면 언제나 큰 동전 하나로 바꿀 수 있습니다. 값이 서로 배수라서 되는 일입니다.',
      walk: '10원 2개, 5원 1개, 1원 2개로 모두 5개입니다.',
      cost: '종류마다 나눗셈을 한 번 하므로 종류의 수만큼입니다.',
      python: '리스트를 reversed로 뒤집어 보면서 min으로 쓸 수를 정하세요.',
      c: '마지막 줄부터 첫 줄까지 거꾸로 돌면 됩니다.',
      traps: [[[1, 5], '들어 있는 개수보다 많이 쓰지 마세요.'], [[2], '큰 동전부터 써서 남으면 어떤 방법으로도 낼 수 없습니다.'], [[3], '모두 써야 할 수도 있습니다.'], [[4], '값이 금액보다 큰 동전은 0개를 씁니다.']],
    },
    python: raw`used = 0
for value, count in reversed(coins):  # 큰 동전부터
    take = min(k // value, count)
    used += take
    k -= take * value
print(used if k == 0 else -1)`,
    c: raw`int used = 0;
for (int i = n - 1; i >= 0; i--) {  // 큰 동전부터
    int take = k / coins[i][0];
    if (take > coins[i][1]) {
        take = coins[i][1];
    }
    used += take;
    k -= take * coins[i][0];
}
printf("%d\n", k == 0 ? used : -1);`,
    js: raw`let used = 0, left = k;
for (const [value, count] of coins.reverse()) { // 큰 동전부터
  const take = Math.min(Math.floor(left / value), count);
  used += take;
  left -= take * value;
}
console.log(left === 0 ? used : -1);`,
  },
  {
    id: 'AL-1402', title: '한 번에 가장 많이 옮기기', level: '입문', tags: ['가벼운 것부터', '정렬'],
    statement: '상자 N개마다 무게가 다릅니다. 손수레에는 무게의 합이 K 이하가 되도록 실을 수 있습니다. 어떤 상자를 골라도 좋을 때 한 번에 가장 많이 실으면 몇 개인가요?',
    spec: { head: [{ name: 'n', what: '상자 수', low: 1, high: 100000 }, { name: 'k', what: '손수레의 한도', low: 1, high: 1000000000, small: [1, 25] }], lists: people('무게', 1, 1000000, [1, 9]) }, shape: 'one', output: '실을 수 있는 상자의 가장 많은 수를 출력하세요.',
    samples: [['5 10\n2 3 4 6 5', '3'], ['1 3\n5', '0']],
    hidden: [
      ['무거운 상자가 앞에 있는 경우', '4 7\n7 1 2 3', '3'],
      ['한도에 딱 맞는 경우', '3 6\n3 2 1', '3'],
      ['하나도 실을 수 없는 경우', '2 1\n2 2', '0'],
      ['가벼운 상자가 흩어진 경우', '6 5\n4 1 9 1 8 1', '3'],
      ['상자가 아주 많은 경우', () => '100000 50000\n' + repeat(100000, i => i % 2 ? 1 : 1000), '50000'],
    ],
    guide: {
      hints: ['상자 하나를 더 실을 자리를 남기려면 어떤 상자를 먼저 싣는 것이 좋은가요?', '고른 상자 하나를 더 가벼운 상자로 바꾸어도 개수는 줄지 않습니다. 그러니 가벼운 것부터 실으면 됩니다.', '무게를 작은 것부터 늘어놓습니다. 차례로 더하다가 한도를 넘게 되면 멈춥니다. 그때까지 실은 수가 답입니다.'],
      method: '가장 좋은 방법이 무엇이든 그 상자들을 가벼운 상자로 하나씩 바꿀 수 있습니다. 바꾸어도 한도를 넘지 않으므로 가벼운 것부터 싣는 방법이 가장 좋습니다.',
      walk: '2와 3과 4를 실으면 9입니다. 다음 5는 실을 수 없으므로 3개입니다.',
      cost: '정렬이 가장 오래 걸려 N에 로그 N을 곱한 만큼입니다.',
      python: 'sorted로 늘어놓은 뒤 한도에서 하나씩 빼 나가면 됩니다.',
      c: '비교 함수를 만들어 qsort로 정렬하세요.',
      traps: [[[1, 4], '적힌 순서대로 싣지 말고 가벼운 상자를 먼저 찾으세요.'], [[2], '한도와 꼭 같으면 실을 수 있습니다.'], [[3], '가장 가벼운 상자도 무거우면 0입니다.'], [[5], '매번 가장 가벼운 상자를 훑어 찾으면 느립니다.']],
    },
    python: raw`count = 0
for weight in sorted(a):
    if weight > k:
        break
    k -= weight
    count += 1
print(count)`,
    c: { top: raw`int by_weight(const void *left, const void *right) {
    return *(const int *)left - *(const int *)right;
}`, body: raw`int count = 0;
qsort(a, n, sizeof a[0], by_weight);
while (count < n && a[count] <= k) {
    k -= a[count];
    count++;
}
printf("%d\n", count);` },
    js: raw`a.sort((x, y) => x - y);
let count = 0, left = k;
while (count < n && a[count] <= left) left -= a[count++];
console.log(count);`,
  },
  {
    id: 'AL-1403', title: '발에 맞는 장화 나눠 주기', level: '입문', tags: ['작은 것끼리 짝짓기', '두 줄'],
    statement: '아이 N명과 장화 M켤레가 있습니다. 장화의 크기가 발의 크기와 같거나 더 크면 신을 수 있습니다. 한 아이에게 한 켤레씩만 줄 때, 장화를 신을 수 있는 아이는 가장 많으면 몇 명인가요?',
    spec: { head: [{ name: 'n', what: '아이 수', low: 1, high: 100000 }, { name: 'm', what: '장화 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '발의 크기', low: 1, high: 1000000, small: [1, 9] }, { name: 'b', count: 'm', what: '장화의 크기', low: 1, high: 1000000, small: [1, 9] }] }, shape: 'one', output: '장화를 신는 아이의 가장 많은 수를 출력하세요.',
    samples: [['3 3\n4 2 6\n5 3 7', '3'], ['2 1\n3 4\n2', '0']],
    hidden: [
      ['작은 장화가 여럿인 경우', '3 5\n5 6 7\n1 2 5 6 9', '3'],
      ['발이 큰 아이가 있는 경우', '4 3\n9 2 8 3\n3 4 2', '2'],
      ['크기가 모두 같은 경우', '3 2\n4 4 4\n4 4', '2'],
      ['장화가 뒤섞인 경우', '4 4\n1 5 3 7\n6 1 2 4', '3'],
      ['아이와 장화가 아주 많은 경우', () => '100000 100000\n' + repeat(100000, i => 100000 - i) + '\n' + repeat(100000, i => i + 1), '100000'],
    ],
    guide: {
      hints: ['발이 가장 작은 아이에게 가장 큰 장화를 주면 누가 곤란해지나요?', '아이와 장화를 모두 작은 것부터 늘어놓고, 지금 아이에게 맞는 가장 작은 장화를 찾으세요.', '발이 작은 아이부터 봅니다. 장화도 작은 것부터 보며 지금 아이에게 작으면 버리고 다음 장화로 갑니다. 맞으면 주고 다음 아이로 갑니다. 어느 한쪽이 끝나면 멈춥니다.'],
      method: '발이 가장 작은 아이에게 작은 장화는 아무에게도 맞지 않으므로 버려도 됩니다. 맞는 장화는 가장 작은 것을 주어야 큰 장화가 남습니다.',
      walk: '발 2에 장화 3, 발 4에 장화 5, 발 6에 장화 7을 주어 3명입니다.',
      cost: '정렬한 뒤에는 두 줄을 한 번씩만 훑습니다.',
      python: '장화를 하나씩 보면서 지금 아이의 번호만 옮기면 반복문 하나로 됩니다.',
      c: '같은 비교 함수로 배열 두 개를 저마다 정렬하세요.',
      traps: [[[1], '같은 차례의 아이와 장화만 견주면 안 됩니다. 작은 장화는 건너뛰어야 합니다.'], [[2], '남은 장화가 없으면 거기서 멈추세요.'], [[3], '크기가 같으면 신을 수 있습니다.'], [[4], '적힌 순서가 아니라 크기 순서로 보아야 합니다.'], [[5], '아이마다 모든 장화를 훑으면 시간이 모자랍니다.']],
    },
    python: raw`a.sort()
served = 0
for boot in sorted(b):  # 작은 장화부터
    if served < n and boot >= a[served]:
        served += 1
print(served)`,
    c: { top: raw`int by_size(const void *left, const void *right) {
    return *(const int *)left - *(const int *)right;
}`, body: raw`int served = 0;
qsort(a, n, sizeof a[0], by_size);
qsort(b, m, sizeof b[0], by_size);
for (int i = 0; i < m && served < n; i++) {  // 작은 장화부터
    if (b[i] >= a[served]) {
        served++;
    }
}
printf("%d\n", served);` },
    js: raw`a.sort((x, y) => x - y);
b.sort((x, y) => x - y);
let served = 0;
for (const boot of b) { // 작은 장화부터
  if (served < n && boot >= a[served]) served++;
}
console.log(served);`,
  },
  {
    id: 'AL-1404', title: '강당에 공연 많이 올리기', level: '기초', tags: ['끝나는 순서', '구간 고르기'],
    statement: '강당 하나에 공연을 올리려고 합니다. 공연마다 시작하는 때와 끝나는 때가 정해져 있고, 한 번에 하나만 올릴 수 있습니다. 앞 공연이 끝나는 때에 바로 다음 공연을 시작해도 됩니다. 가장 많이 올리면 몇 개인가요?',
    spec: spans('공연', '끝은 언제나 시작보다 뒤입니다.', 1000000), shape: 'one', output: '올릴 수 있는 공연의 가장 많은 수를 출력하세요.',
    samples: [['4\n1 3\n2 5\n4 6\n6 8', '3'], ['1\n0 5', '1']],
    hidden: [
      ['가장 일찍 시작하는 공연이 긴 경우', '4\n0 10\n1 2\n3 4\n5 6', '3'],
      ['가장 짧은 공연이 가운데 걸친 경우', '3\n0 5\n4 7\n6 11', '2'],
      ['끝나자마자 시작하는 경우', '3\n4 6\n1 2\n2 4', '3'],
      ['모두 겹치는 경우', '4\n1 9\n2 8\n3 7\n4 6', '1'],
      ['공연이 아주 많은 경우', () => '100000\n' + repeat(100000, i => `${i} ${i + 2}`, '\n'), '50000'],
    ],
    guide: {
      hints: ['첫 공연을 무엇으로 고르면 뒤에 남는 시간이 가장 긴가요?', '가장 일찍 끝나는 공연을 고르면 손해를 볼 일이 없습니다. 그다음도 같은 방법으로 고르세요.', '끝나는 때가 이른 것부터 늘어놓습니다. 차례로 보며 마지막으로 고른 공연이 끝난 때와 같거나 그 뒤에 시작하면 고르고, 끝난 때를 고칩니다.'],
      method: '어떤 가장 좋은 답이 있어도 그 첫 공연을 가장 일찍 끝나는 공연으로 바꿀 수 있습니다. 더 일찍 끝나므로 나머지와 겹치지 않습니다.',
      walk: '3에 끝나는 공연, 4에 시작하는 공연, 6에 시작하는 공연으로 3개입니다.',
      cost: '정렬이 가장 오래 걸려 N에 로그 N을 곱한 만큼입니다.',
      python: 'sort의 key에 끝나는 때를 돌려주는 함수를 넣으세요.',
      c: '줄 하나가 int 두 개이므로 비교 함수에서 두 번째 값을 견주세요.',
      traps: [[[1], '일찍 시작하는 순서로 고르면 긴 공연 하나에 모두 막힙니다.'], [[2], '짧은 공연부터 고르는 방법도 맞지 않습니다.'], [[3], '끝나는 때와 시작하는 때가 같으면 이어서 올릴 수 있습니다.'], [[4], '적어도 하나는 올릴 수 있습니다.'], [[5], '고를 때마다 모든 공연을 다시 훑으면 느립니다.']],
    },
    python: raw`spans.sort(key=lambda span: span[1])  # 일찍 끝나는 순서
count = free = 0
for start, end in spans:
    if start >= free:
        count += 1
        free = end
print(count)`,
    c: { top: raw`int by_end(const void *left, const void *right) {
    return ((const int *)left)[1] - ((const int *)right)[1];
}`, body: raw`int count = 0, open = 0;
qsort(spans, n, sizeof spans[0], by_end);  // 일찍 끝나는 순서
for (int i = 0; i < n; i++) {
    if (spans[i][0] >= open) {
        count++;
        open = spans[i][1];
    }
}
printf("%d\n", count);` },
    js: raw`spans.sort((x, y) => x[1] - y[1]); // 일찍 끝나는 순서
let count = 0, free = 0;
for (const [start, end] of spans) {
  if (start >= free) {
    count++;
    free = end;
  }
}
console.log(count);`,
  },
  {
    id: 'AL-1405', title: '둘씩 곱해 점수 키우기', level: '기초', tags: ['부호 나누기', '정렬'],
    statement: '수가 적힌 카드 N장이 있습니다. 카드는 한 장씩 그대로 두거나 두 장씩 묶을 수 있습니다. 그대로 둔 카드는 적힌 수가, 묶은 카드는 두 수를 곱한 값이 점수입니다. 점수의 합을 가장 크게 만드세요.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 2000 }], lists: people('적힌 수', -1000, 1000, [-5, 5]) }, shape: 'one', output: '점수의 합 가운데 가장 큰 값을 출력하세요.',
    samples: [['5\n-1 2 3 -4 5', '21'], ['1\n-7', '-7']],
    hidden: [
      ['1이 있는 경우', '4\n1 1 3 4', '14'],
      ['0으로 음수를 없애는 경우', '3\n-5 0 2', '2'],
      ['음수가 홀수 장인 경우', '3\n-1 -2 -3', '5'],
      ['양수와 음수가 하나씩인 경우', '2\n-3 4', '1'],
      ['카드가 아주 많은 경우', () => '2000\n' + repeat(2000, i => i % 2 ? 1000 : -1000), '1000000000'],
    ],
    guide: {
      hints: ['5와 3과 2가 있으면 어느 둘을 묶는 것이 좋은가요? 1은 묶는 것이 좋은가요?', '양수는 큰 것끼리, 음수와 0은 작은 것끼리 묶습니다. 1은 묶지 말고 더하세요.', '2 이상인 수를 큰 것부터 둘씩 곱하고, 하나 남으면 더합니다. 0 이하인 수를 작은 것부터 둘씩 곱하고, 하나 남으면 더합니다. 1은 모두 그대로 더합니다.'],
      method: '큰 수는 큰 수와 곱해야 합이 커집니다. 음수끼리 곱하면 양수가 되므로 절댓값이 큰 것끼리 묶고, 0은 남은 음수를 없앱니다.',
      walk: '5와 3을 곱해 15, 2는 그대로, −4와 −1을 곱해 4입니다. 모두 21입니다.',
      cost: '정렬이 가장 오래 걸려 N에 로그 N을 곱한 만큼입니다.',
      python: '두 무리를 저마다 정렬한 뒤 번호를 두 칸씩 옮기며 묶으세요.',
      c: '한 번 정렬한 뒤 양 끝에서 안쪽으로 둘씩 묶어 가면 됩니다.',
      traps: [[[1], '1을 곱하면 더할 때보다 작아집니다.'], [[2], '0도 음수와 묶을 수 있습니다.'], [[3], '홀수 장이면 0에 가장 가까운 음수를 남기세요.'], [[4], '양수와 음수는 묶지 마세요.'], [[5], '합은 10억까지 되므로 자료형을 확인하세요.']],
    },
    python: raw`big = sorted((v for v in a if v > 1), reverse=True)
small = sorted(v for v in a if v < 1)
total = a.count(1)
for group in (big, small):
    for i in range(0, len(group), 2):
        pair = group[i:i + 2]
        total += pair[0] * pair[1] if len(pair) == 2 else pair[0]
print(total)`,
    c: { top: raw`int by_value(const void *left, const void *right) {
    return *(const int *)left - *(const int *)right;
}`, body: raw`int total = 0, low = 0, high = n - 1;
qsort(a, n, sizeof a[0], by_value);
while (low < n - 1 && a[low + 1] < 1) {  // 0 이하는 작은 것끼리
    total += a[low] * a[low + 1];
    low += 2;
}
while (high > low && a[high - 1] > 1) {  // 2 이상은 큰 것끼리
    total += a[high] * a[high - 1];
    high -= 2;
}
for (int i = low; i <= high; i++) {
    total += a[i];
}
printf("%d\n", total);` },
    js: raw`const big = a.filter(value => value > 1).sort((x, y) => y - x);
const small = a.filter(value => value < 1).sort((x, y) => x - y);
let total = a.filter(value => value === 1).length;
for (const group of [big, small]) {
  for (let i = 0; i < group.length; i += 2) {
    total += group[i] * (group[i + 1] ?? 1); // 짝이 없으면 그대로 더한다
  }
}
console.log(total);`,
  },
  {
    id: 'AL-1406', title: '싼 주유소에서 미리 채우기', level: '기초', tags: ['지금까지의 최솟값', '미리 사 두기'],
    statement: '자동차가 1번 주유소를 떠나 차례로 모든 주유소를 지나 목적지까지 갑니다. 1킬로미터를 가는 데 기름 1리터가 듭니다. 주유소마다 1리터의 값이 다르고, 기름통은 아무리 많이 넣어도 넘치지 않습니다. 처음에 기름통이 비어 있을 때 기름값으로 적어도 얼마가 드나요?',
    spec: { head: [{ name: 'n', what: '주유소 수', low: 1, high: 10000 }], lists: [{ name: 'stations', count: 'n', what: '', cols: [{ what: '1리터의 값', low: 1, high: 1000, small: [1, 9] }, { what: '다음 주유소까지의 거리', low: 1, high: 100, small: [1, 9] }] }], extra: { note: '마지막 주유소의 거리는 목적지까지의 거리입니다.' } }, shape: 'one', output: '드는 기름값의 합을 출력하세요.',
    samples: [['4\n5 2\n2 3\n4 1\n2 4', '26'], ['1\n3 7', '21']],
    hidden: [
      ['가장 싼 주유소가 끝에 있는 경우', '3\n9 1\n5 2\n1 10', '29'],
      ['갈수록 비싸지는 경우', '3\n2 4\n3 4\n5 4', '24'],
      ['싸졌다가 비싸지는 경우', '5\n6 1\n3 1\n8 5\n2 1\n7 2', '30'],
      ['값이 모두 같은 경우', '3\n4 1\n4 2\n4 3', '24'],
      ['주유소가 아주 많은 경우', () => '10000\n' + repeat(10000, () => '1000 100', '\n'), '1000000000'],
    ],
    guide: {
      hints: ['셋째 주유소에서 넷째까지 갈 기름을 꼭 셋째 주유소에서 사야 하나요?', '어떤 길에 쓸 기름은 그 앞에서 지나온 주유소 어디에서든 미리 사 둘 수 있습니다.', '지금까지 지나온 주유소의 가장 싼 값을 들고 갑니다. 주유소마다 그 값을 고치고, 다음까지의 거리에 곱해 더합니다.'],
      method: '길을 1킬로미터씩 나누어 보면 저마다 가장 싼 값에 사는 것이 좋습니다. 기름통에 한도가 없으므로 언제나 그렇게 할 수 있습니다.',
      walk: '처음 2킬로미터는 5원, 그 뒤 8킬로미터는 모두 2원입니다. 10과 16을 더해 26입니다.',
      cost: '주유소마다 한 번씩만 보므로 주유소의 수만큼입니다.',
      python: 'zip이 필요 없습니다. 줄마다 값과 거리를 나누어 받아 min으로 고치세요.',
      c: '합이 10억까지 되므로 int에 들어갑니다. 그래도 곱하는 순서를 확인하세요.',
      traps: [[[1], '모든 주유소 가운데 가장 싼 값을 쓰면 안 됩니다. 아직 지나지 않은 주유소일 수 있습니다.'], [[2, 3], '비싼 주유소에서는 사지 않고 앞에서 산 것을 씁니다.'], [[4], '값이 같으면 어디에서 사도 됩니다.'], [[5], '주유소마다 앞쪽을 모두 다시 훑으면 느립니다.']],
    },
    python: raw`cheapest, total = 1000, 0
for price, distance in stations:
    cheapest = min(cheapest, price)
    total += cheapest * distance
print(total)`,
    c: raw`int cheapest = 1000, total = 0;
for (int i = 0; i < n; i++) {
    if (stations[i][0] < cheapest) {
        cheapest = stations[i][0];
    }
    total += cheapest * stations[i][1];
}
printf("%d\n", total);`,
    js: raw`let cheapest = Infinity, total = 0;
for (const [price, distance] of stations) {
  cheapest = Math.min(cheapest, price);
  total += cheapest * distance;
}
console.log(total);`,
  },
  {
    id: 'AL-1407', title: '두 명까지 타는 나룻배', level: '기초', tags: ['양 끝에서 짝짓기', '정렬'],
    statement: 'N명이 강을 건너려고 합니다. 배 한 척에는 두 명까지 탈 수 있고, 탄 사람의 몸무게를 더한 값이 K를 넘으면 안 됩니다. 모두 한 번에 건너려면 배가 적어도 몇 척 필요한가요?',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 100000 }, { name: 'k', what: '배의 한도', low: 1, high: 1000000, small: [4, 12] }], lists: [{ name: 'a', count: 'n', what: '몸무게', low: 1, high: 'k' }] }, shape: 'one', output: '배의 가장 적은 수를 출력하세요.',
    samples: [['4 10\n7 3 5 4', '2'], ['1 5\n5', '1']],
    hidden: [
      ['가벼운 사람끼리 타면 손해인 경우', '4 10\n1 2 8 9', '2'],
      ['아무도 함께 탈 수 없는 경우', '3 5\n4 3 5', '3'],
      ['세 명이 타도 될 만큼 가벼운 경우', '5 9\n1 1 1 1 1', '3'],
      ['혼자 타야 하는 사람이 있는 경우', '5 8\n8 2 6 3 5', '3'],
      ['사람이 아주 많은 경우', () => '100000 100001\n' + repeat(100000, i => i + 1), '50000'],
    ],
    guide: {
      hints: ['가장 무거운 사람과 함께 탈 수 있는 사람이 있다면 누구인가요?', '가장 가벼운 사람과도 함께 탈 수 없으면 그 사람은 혼자 타야 합니다. 함께 탈 수 있으면 그 둘을 태우세요.', '몸무게를 정렬하고 양 끝에서 시작합니다. 가장 무거운 사람을 배에 태우고, 가장 가벼운 사람을 더해도 한도 안이면 함께 태웁니다. 남은 사람이 없을 때까지 되풀이합니다.'],
      method: '가장 가벼운 사람은 누구와도 가장 잘 맞습니다. 그래서 가장 무거운 사람과 짝지어도 다른 짝을 망치지 않습니다.',
      walk: '7과 3이 한 척, 5와 4가 한 척을 타서 2척입니다.',
      cost: '정렬한 뒤에는 양 끝에서 한 번만 훑습니다.',
      python: '가벼운 쪽과 무거운 쪽의 번호 두 개를 들고 가운데로 옮기세요.',
      c: '배를 하나 쓸 때마다 무거운 쪽은 언제나 줄고, 가벼운 쪽은 함께 탈 때만 늘어납니다.',
      traps: [[[1, 4], '정렬해서 이웃한 사람끼리 태우거나 온 순서대로 태우면 안 됩니다.'], [[2], '모두 혼자 타야 할 수도 있습니다.'], [[3], '아무리 가벼워도 두 명까지입니다.'], [[5], '무거운 사람마다 짝을 처음부터 찾으면 느립니다.']],
    },
    python: raw`a.sort()
light, heavy, boats = 0, n - 1, 0
while light <= heavy:
    if a[light] + a[heavy] <= k:
        light += 1  # 함께 탄다
    heavy -= 1
    boats += 1
print(boats)`,
    c: { top: raw`int by_weight(const void *left, const void *right) {
    return *(const int *)left - *(const int *)right;
}`, body: raw`int light = 0, heavy = n - 1, boats = 0;
qsort(a, n, sizeof a[0], by_weight);
while (light <= heavy) {
    if (a[light] + a[heavy] <= k) {
        light++;  // 함께 탄다
    }
    heavy--;
    boats++;
}
printf("%d\n", boats);` },
    js: raw`a.sort((x, y) => x - y);
let light = 0, boats = 0;
for (let heavy = n - 1; light <= heavy; heavy--) {
  if (a[light] + a[heavy] <= k) light++; // 함께 탄다
  boats++;
}
console.log(boats);`,
  },
  {
    id: 'AL-1408', title: '가장 적게 뛰어 끝까지', level: '중급', tags: ['닿는 범위', '한 겹씩 넓히기'],
    statement: '칸 N개가 한 줄로 있고 첫 칸에 서 있습니다. 칸마다 적힌 수는 그 칸에서 한 번에 앞으로 뛸 수 있는 가장 먼 거리입니다. 그보다 가깝게 뛰어도 됩니다. 마지막 칸까지 적어도 몇 번 뛰어야 하나요?',
    spec: { head: [{ name: 'n', what: '칸의 수', low: 1, high: 100000 }], lists: people('뛸 수 있는 거리', 0, 100000, [0, 4]) }, shape: 'one', output: '뛰는 횟수의 가장 적은 값을 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['6\n2 1 2 1 1 0', '3'], ['3\n1 0 2', '-1']],
    hidden: [
      ['가장 멀리 뛰면 손해인 경우', '6\n3 1 4 0 0 0', '2'],
      ['멀리 뛰면 막히는 경우', '5\n2 3 0 0 1', '2'],
      ['칸이 하나인 경우', '1\n0', '0'],
      ['한 번에 끝을 넘을 수 있는 경우', '4\n9 0 0 0', '1'],
      ['칸이 아주 많은 경우', () => '100000\n' + repeat(100000, () => 1), '99999'],
    ],
    guide: {
      hints: ['한 번 뛰어 닿을 수 있는 칸들은 어떤 모양인가요? 두 번이면 어디까지인가요?', '몇 번 만에 닿는 칸들은 언제나 이어진 구간입니다. 그 구간의 끝만 알면 됩니다.', '지금 횟수로 닿는 끝과 다음 횟수로 닿는 끝을 들고 갑니다. 칸을 차례로 보며 다음 끝을 더 멀리 고칩니다. 지금 끝에 이르면 횟수를 하나 늘리고 다음 끝을 지금 끝으로 바꿉니다. 끝이 늘어나지 않으면 갈 수 없습니다.'],
      method: '어느 칸으로 뛸지 미리 고르지 않습니다. 구간 안의 모든 칸을 본 뒤 가장 멀리 가는 칸을 골랐다고 여기면 됩니다.',
      walk: '한 번에 셋째 칸까지, 두 번에 다섯째 칸까지, 세 번에 여섯째 칸에 닿습니다. 답은 3입니다.',
      cost: '칸마다 한 번씩만 보므로 칸의 수만큼입니다.',
      python: 'enumerate로 번호와 거리를 함께 받고, 마지막 칸은 보지 않도록 자르세요.',
      c: '번호에 거리를 더한 값이 N을 넘어도 int에 들어가므로 그대로 견주면 됩니다.',
      traps: [[[1, 2], '언제나 가장 멀리 뛰는 것이 좋지는 않습니다. 다음에 멀리 갈 수 있는 칸을 골라야 합니다.'], [[3], '이미 끝에 있으면 뛰지 않습니다.'], [[4], '끝을 넘는 거리여도 짧게 뛰면 됩니다.'], [[5], '칸마다 닿는 모든 칸을 고치면 느릴 수 있습니다.']],
    },
    python: raw`jumps = now = after = 0  # now까지는 지금 횟수로 닿는다
for i, reach in enumerate(a[:-1]):
    after = max(after, i + reach)
    if i == now:
        if after == now:
            break  # 더 나아갈 수 없다
        jumps += 1
        now = after
print(jumps if now >= n - 1 else -1)`,
    c: raw`int jumps = 0, now = 0, after = 0;  // now까지는 지금 횟수로 닿는다
for (int i = 0; i < n - 1; i++) {
    if (i + a[i] > after) {
        after = i + a[i];
    }
    if (i == now) {
        if (after == now) {
            break;  // 더 나아갈 수 없다
        }
        jumps++;
        now = after;
    }
}
printf("%d\n", now >= n - 1 ? jumps : -1);`,
    js: raw`let jumps = 0, now = 0, after = 0; // now까지는 지금 횟수로 닿는다
for (let i = 0; i < n - 1; i++) {
  after = Math.max(after, i + a[i]);
  if (i === now) {
    if (after === now) break; // 더 나아갈 수 없다
    jumps++;
    now = after;
  }
}
console.log(now >= n - 1 ? jumps : -1);`,
  },
  {
    id: 'AL-1409', title: '핀 하나로 여러 리본 꽂기', level: '중급', tags: ['끝에 맞추기', '구간 꿰기'],
    statement: '게시판에 리본 N개를 가로로 겹쳐 놓았습니다. 리본마다 왼쪽 끝과 오른쪽 끝의 자리가 있습니다. 어떤 자리에 핀을 꽂으면 그 자리를 지나는 모든 리본이 고정됩니다. 리본의 끝에 꽂아도 됩니다. 모든 리본을 고정하려면 핀이 적어도 몇 개 필요한가요?',
    spec: spans('리본', '끝은 시작과 같거나 더 큽니다.', 1000000, true), shape: 'one', output: '핀의 가장 적은 수를 출력하세요.',
    samples: [['4\n1 4\n3 6\n4 8\n9 10', '2'], ['1\n5 5', '1']],
    hidden: [
      ['겹침이 사슬처럼 이어지는 경우', '3\n1 3\n2 6\n5 8', '2'],
      ['긴 리본이 모두를 덮는 경우', '4\n0 20\n1 2\n5 6\n9 10', '3'],
      ['끝끼리만 닿는 경우', '3\n1 5\n5 9\n5 5', '1'],
      ['하나도 겹치지 않는 경우', '3\n7 8\n1 2\n4 5', '3'],
      ['리본이 아주 많은 경우', () => '100000\n' + repeat(100000, i => `${i} ${i + 3}`, '\n'), '25000'],
    ],
    guide: {
      hints: ['오른쪽 끝이 가장 왼쪽에 있는 리본을 고정하려면 핀을 어디쯤 꽂아야 하나요?', '그 리본의 오른쪽 끝에 꽂으면 그 리본도 고정되고 다른 리본도 가장 많이 걸립니다.', '오른쪽 끝이 작은 것부터 늘어놓습니다. 마지막 핀의 자리가 리본의 시작보다 앞이면, 그 리본의 오른쪽 끝에 새 핀을 꽂습니다. 아니면 이미 고정된 것입니다.'],
      method: '첫 리본에는 핀이 꼭 하나 필요합니다. 그 핀을 오른쪽 끝까지 밀어도 다른 리본에서 빠지지 않으므로 끝에 꽂는 것이 가장 좋습니다.',
      walk: '4에 꽂으면 앞의 세 리본이 고정됩니다. 마지막 리본에 하나를 더해 2개입니다.',
      cost: '정렬이 가장 오래 걸려 N에 로그 N을 곱한 만큼입니다.',
      python: '마지막 핀의 자리를 −1로 두고 시작하면 첫 리본도 같은 조건으로 처리됩니다.',
      c: '줄 하나가 int 두 개이므로 비교 함수에서 두 번째 값을 견주세요.',
      traps: [[[1], '이어서 겹친다고 핀 하나로 모두 고정되지는 않습니다. 한 자리에서 만나야 합니다.'], [[2], '시작하는 순서로 보면 긴 리본에 속을 수 있습니다.'], [[3], '끝이 닿기만 해도 한 핀으로 고정됩니다.'], [[4], '겹치지 않으면 저마다 하나씩 필요합니다.'], [[5], '핀을 꽂을 때마다 모든 리본을 다시 보면 느립니다.']],
    },
    python: raw`spans.sort(key=lambda span: span[1])  # 오른쪽 끝이 작은 순서
pins, last = 0, -1
for start, end in spans:
    if start > last:  # 아직 고정되지 않았다
        pins += 1
        last = end
print(pins)`,
    c: { top: raw`int by_end(const void *left, const void *right) {
    return ((const int *)left)[1] - ((const int *)right)[1];
}`, body: raw`int pins = 0, last = -1;
qsort(spans, n, sizeof spans[0], by_end);  // 오른쪽 끝이 작은 순서
for (int i = 0; i < n; i++) {
    if (spans[i][0] > last) {  // 아직 고정되지 않았다
        pins++;
        last = spans[i][1];
    }
}
printf("%d\n", pins);` },
    js: raw`spans.sort((x, y) => x[1] - y[1]); // 오른쪽 끝이 작은 순서
let pins = 0, last = -1;
for (const [start, end] of spans) {
  if (start > last) { // 아직 고정되지 않았다
    pins++;
    last = end;
  }
}
console.log(pins);`,
  },
  {
    id: 'AL-1410', title: '옆 사람보다 잘하면 스티커 더', level: '중급', tags: ['양쪽에서 훑기', '두 조건'],
    statement: '학생 N명이 한 줄로 앉아 있습니다. 모두에게 스티커를 적어도 한 장씩 주는데, 바로 옆 사람보다 점수가 높은 학생은 그 옆 사람보다 스티커를 더 많이 받아야 합니다. 점수가 같은 이웃끼리는 상관없습니다. 스티커가 적어도 몇 장 필요한가요?',
    spec: { head: [{ name: 'n', what: '학생 수', low: 1, high: 40000 }], lists: people('점수', 0, 100000, [0, 5]) }, shape: 'one', output: '스티커의 가장 적은 수를 출력하세요.',
    samples: [['5\n1 3 4 4 2', '9'], ['1\n50', '1']],
    hidden: [
      ['점수가 계속 내려가는 경우', '4\n9 7 5 3', '10'],
      ['점수가 모두 같은 경우', '4\n6 6 6 6', '4'],
      ['오르다가 길게 내려가는 경우', '6\n1 5 4 3 2 1', '16'],
      ['길게 오르다가 한 번 내려가는 경우', '5\n1 2 3 4 3', '11'],
      ['골짜기가 있는 경우', '5\n5 3 1 2 4', '11'],
      ['학생이 아주 많은 경우', () => '40000\n' + repeat(40000, i => 40000 - i), '800020000'],
    ],
    guide: {
      hints: ['왼쪽 이웃만 생각한다면 왼쪽부터 어떻게 나누어 주면 되나요?', '왼쪽 이웃과의 약속과 오른쪽 이웃과의 약속을 따로 지킨 다음 합치세요.', '왼쪽부터 보며 앞사람보다 점수가 높으면 앞사람보다 한 장 더, 아니면 한 장을 적습니다. 오른쪽부터도 똑같이 합니다. 학생마다 두 수 가운데 큰 쪽을 주고 모두 더합니다.'],
      method: '두 수는 저마다 한쪽 약속을 지키는 가장 적은 수입니다. 큰 쪽을 주면 두 약속이 모두 지켜지고, 그보다 적게 줄 수는 없습니다.',
      walk: '차례로 1, 2, 3, 2, 1장을 주어 모두 9장입니다.',
      cost: '줄을 두 번 훑으므로 학생 수만큼입니다.',
      python: '오른쪽에서 볼 때는 뒤집은 리스트에 같은 함수를 쓰고 결과를 다시 뒤집어도 됩니다.',
      c: '두 번째로 훑을 때는 이미 적힌 수가 더 크면 그대로 두세요.',
      traps: [[[1], '왼쪽부터 한 번만 훑으면 내려가는 쪽을 지키지 못합니다.'], [[2], '점수가 같으면 더 줄 필요가 없습니다.'], [[3, 4], '꼭대기의 학생은 긴 쪽에 맞추어야 합니다. 앞에서 적은 수를 덮어쓰지 마세요.'], [[5], '가장 낮은 학생에게 한 장을 주고 양쪽으로 늘어납니다.'], [[6], '맞을 때까지 되풀이해 고치면 시간이 모자랍니다.']],
    },
    python: raw`gift = [1] * n
for i in range(1, n):  # 왼쪽 이웃과의 약속
    if a[i] > a[i - 1]:
        gift[i] = gift[i - 1] + 1
for i in range(n - 2, -1, -1):  # 오른쪽 이웃과의 약속
    if a[i] > a[i + 1]:
        gift[i] = max(gift[i], gift[i + 1] + 1)
print(sum(gift))`,
    c: raw`static int gift[40000];
int total = 0;
for (int i = 0; i < n; i++) {  // 왼쪽 이웃과의 약속
    gift[i] = i > 0 && a[i] > a[i - 1] ? gift[i - 1] + 1 : 1;
}
for (int i = n - 1; i >= 0; i--) {  // 오른쪽 이웃과의 약속
    if (i < n - 1 && a[i] > a[i + 1] && gift[i] <= gift[i + 1]) {
        gift[i] = gift[i + 1] + 1;
    }
    total += gift[i];
}
printf("%d\n", total);`,
    js: raw`const gift = Array(n).fill(1);
for (let i = 1; i < n; i++) { // 왼쪽 이웃과의 약속
  if (a[i] > a[i - 1]) gift[i] = gift[i - 1] + 1;
}
for (let i = n - 2; i >= 0; i--) { // 오른쪽 이웃과의 약속
  if (a[i] > a[i + 1]) gift[i] = Math.max(gift[i], gift[i + 1] + 1);
}
console.log(gift.reduce((sum, count) => sum + count, 0));`,
  },
]);
