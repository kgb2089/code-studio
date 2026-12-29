import { lower } from '../jsParts';
import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const cards = (max = 1000, more: readonly Head[] = [], small: readonly [number, number] = [1, 9]): InputSpec =>
  ({ head: [{ name: 'n', what: '카드 수', low: 1, high: max }, ...more], lists: [{ name: 'a', count: 'n', what: '카드', low: 1, high: 10000, small }] });
const rule = '카드를 앞에서부터 한 장씩 집어, 왼쪽의 카드가 더 크면 그 카드를 한 칸 뒤로 미는 일을 되풀이하고 빈자리에 끼웁니다. ';

export default topicSet('algo-insertion-sort', '삽입 정렬', [
  {
    id: 'AL-0501', title: '손에 든 카드에 한 장 끼우기', level: '입문', tags: ['끼울 자리', '밀기'],
    statement: '작은 것부터 늘어놓은 카드 N장을 들고 있습니다. 새 카드 X를 맨 뒤에서부터 견주며, 왼쪽의 카드가 X보다 크면 한 칸씩 뒤로 밀고 끼웁니다. X가 놓이는 자리와 밀린 카드의 수를 구하세요.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 10000 }, { name: 'x', what: '새 카드', low: 1, high: 10000, small: [1, 7] }], lists: [{ name: 'a', count: 'n', what: '카드', low: 1, high: 10000, small: [1, 6], order: '작은 순서' }] }, shape: 'line',
    output: '새 카드의 자리와 밀린 카드의 수를 공백으로 구분해 출력하세요. 자리는 1부터 셉니다.',
    samples: [['5 6\n2 4 5 8 9', '4 2'], ['1 3\n7', '1 1']],
    hidden: [
      ['같은 카드가 있는 경우', '5 4\n1 4 4 4 9', '5 1'],
      ['맨 뒤에 놓이는 경우', '3 10\n1 5 10', '4 0'],
      ['맨 앞에 놓이는 경우', '4 1\n2 3 4 5', '1 4'],
      ['모두 같은 카드인 경우', '3 6\n6 6 6', '4 0'],
      ['카드가 많은 경우', () => '10000 5000\n' + repeat(10000, i => i + 1), '5001 5000'],
    ],
    guide: {
      hints: ['6보다 큰 카드는 몇 장인가요?', '뒤에서부터 보다가 X보다 크지 않은 카드를 만나면 그 바로 뒤가 끼울 자리입니다.', '자리를 맨 뒤의 다음으로 두고 시작합니다. 왼쪽 카드가 X보다 큰 동안 자리를 하나씩 줄이며 밀린 수를 늘립니다.'],
      method: '이미 정렬된 곳에 끼우므로 큰 카드들만 한 칸씩 물러나면 됩니다. 앞쪽의 작은 카드는 건드리지 않습니다.',
      walk: '9와 8이 6보다 커서 뒤로 밀립니다. 5는 크지 않으므로 그 뒤인 4번 자리에 놓고, 밀린 카드는 2장입니다.',
      cost: '밀린 카드의 수만큼 걸립니다. 맨 뒤에 놓이면 한 번만 견줍니다.',
      python: 'bisect_right로 자리를 바로 찾을 수도 있습니다. 같은 카드의 뒤에 끼우는 규칙과 맞습니다.',
      c: '자리가 0보다 큰지를 먼저 확인해야 배열의 앞을 벗어나지 않습니다.',
      traps: [[[1, 4], '같은 카드는 밀지 않습니다. 새 카드는 같은 카드들의 뒤에 놓입니다.'], [[2], '밀 카드가 없으면 맨 뒤에 놓이고 밀린 수는 0입니다.'], [[3], '모두 밀면 첫 자리입니다. 배열 앞을 벗어나지 마세요.'], [[5], '자리와 밀린 수를 더하면 언제나 N+1입니다.']],
    },
    python: raw`place = n + 1
while place > 1 and a[place - 2] > x:
    place -= 1
print(place, n + 1 - place)`,
    c: raw`int place = n;  // 0번부터 센 자리
while (place > 0 && a[place - 1] > x) {
    place--;
}
printf("%d %d\n", place + 1, n - place);`,
    js: raw`let place = n + 1;
while (place > 1 && a[place - 2] > x) place--;
console.log(place, n + 1 - place);`,
  },
  {
    id: 'AL-0502', title: 'K장까지 정리한 모습', level: '입문', tags: ['정렬된 앞부분', '중간 과정'],
    statement: rule + '첫 장부터 K번째 장까지 끼운 뒤의 줄을 구하세요. 나머지 카드는 처음 자리에 그대로 있습니다.',
    spec: cards(1000, [{ name: 'k', what: '끼운 장수', low: 1, high: 'n' }]), shape: 'line', output: '모든 카드를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5 3\n3 1 2 5 4', '1 2 3 5 4'], ['2 1\n9 4', '9 4']],
    hidden: [
      ['뒤에 더 작은 카드가 남은 경우', '5 3\n5 4 3 2 1', '3 4 5 2 1'],
      ['모두 끼운 경우', '4 4\n2 1 2 1', '1 1 2 2'],
      ['앞부분이 이미 정렬된 경우', '5 3\n1 2 3 1 9', '1 2 3 1 9'],
      ['한 장만 끼운 경우', '3 1\n3 2 1', '3 2 1'],
      ['카드가 많은 경우', () => '1000 500\n' + repeat(1000, i => 1000 - i), () => repeat(1000, i => i < 500 ? 501 + i : 1000 - i)],
    ],
    guide: {
      hints: ['셋째 장까지 끼웠을 때 넷째 장과 다섯째 장은 움직였나요?', '삽입 정렬의 앞부분은 처음 K장끼리만 정렬된 것입니다. 전체에서 가장 작은 K장이 아닙니다.', '둘째 장부터 K번째 장까지 차례로 집습니다. 왼쪽이 더 큰 동안 한 칸씩 밀고 끼웁니다. K번째 장을 끼우면 멈추고 모두 출력합니다.'],
      method: '중간에 멈추면 앞은 정렬된 부분, 뒤는 손대지 않은 부분입니다. 뒤에 작은 카드가 있으면 앞부분은 다시 바뀔 수 있습니다.',
      walk: '3, 1, 2를 끼우면 1 2 3이 되고 5 4는 그대로입니다.',
      cost: '한 장마다 많아야 앞의 장수만큼 밀므로 K의 제곱을 반으로 나눈 만큼입니다.',
      python: '앞의 K장만 잘라 sorted로 정렬하고 나머지를 이어도 답은 같습니다. 과정을 직접 만들어 보는 것이 좋습니다.',
      c: '집은 카드를 변수에 담아 두고 큰 카드를 뒤로 복사하면 바꾸는 일이 줄어듭니다.',
      traps: [[[1], '전체에서 작은 카드를 고르는 것이 아닙니다. 앞의 K장만 정렬하세요.'], [[2], '모두 끼우면 전체가 정렬됩니다.'], [[3, 5], 'K번째 다음 카드는 아직 움직이지 않습니다.'], [[4], '한 장이면 바뀌는 것이 없습니다.']],
    },
    python: raw`for i in range(1, k):
    card, at = a[i], i
    while at > 0 and a[at - 1] > card:
        a[at] = a[at - 1]
        at -= 1
    a[at] = card
print(*a)`,
    c: raw`for (int i = 1; i < k; i++) {
    int card = a[i], at = i;
    while (at > 0 && a[at - 1] > card) {
        a[at] = a[at - 1];
        at--;
    }
    a[at] = card;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`for (let i = 1; i < k; i++) {
  const card = a[i];
  let at = i;
  while (at > 0 && a[at - 1] > card) {
    a[at] = a[at - 1];
    at--;
  }
  a[at] = card;
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0503', title: '카드를 모두 몇 번 견줄까', level: '기초', tags: ['비교 횟수', '멈추는 때'],
    statement: rule + '왼쪽의 카드가 크지 않거나 더 왼쪽에 카드가 없으면 멈춥니다. 정렬이 끝날 때까지 두 카드를 견준 횟수를 구하세요. 밀지 않게 된 마지막 비교도 셉니다.',
    spec: cards(), shape: 'one', output: '견준 횟수를 출력하세요.',
    samples: [['4\n1 3 2 4', '4'], ['1\n7', '0']],
    hidden: [
      ['맨 앞까지 가는 카드가 있는 경우', '3\n2 3 1', '3'],
      ['모두 거꾸로인 경우', '4\n4 3 2 1', '6'],
      ['이미 정렬된 경우', '5\n1 2 3 4 5', '4'],
      ['같은 카드가 있는 경우', '5\n2 2 1 2 1', '8'],
      ['카드가 많은 경우', () => '1000\n' + repeat(1000, i => 1000 - i), '499500'],
    ],
    guide: {
      hints: ['둘째 장을 끼울 때 가장 적으면 몇 번, 가장 많으면 몇 번 견주나요?', '한 장마다 민 횟수에, 크지 않은 카드를 만나 멈춘 비교 한 번을 더합니다. 맨 앞까지 갔다면 멈춘 비교는 없습니다.', '카드를 집을 때마다 왼쪽에 카드가 있는 동안 횟수를 늘리고 견줍니다. 크지 않으면 바로 멈춥니다. 크면 밀고 한 칸 왼쪽으로 갑니다.'],
      method: '거의 정렬된 줄에서는 한 장마다 한 번만 견주므로 아주 빠릅니다. 입력에 따라 빠르기가 크게 달라지는 정렬입니다.',
      walk: '3은 1번, 2는 3과 1을 보아 2번, 4는 1번 견줍니다. 모두 4번입니다.',
      cost: '정렬되어 있으면 N보다 하나 적고, 거꾸로면 N의 제곱을 반으로 나눈 만큼입니다.',
      python: 'while의 조건 안에서 견주면 세기가 어렵습니다. 안쪽에서 견주고 break로 나오세요.',
      c: '횟수를 늘리는 줄은 견주는 줄의 바로 앞에 두세요.',
      traps: [[[1, 2], '맨 앞까지 간 카드는 멈추는 비교가 없습니다. 한 장마다 무조건 하나를 더하지 마세요.'], [[3], '밀지 않아도 한 번은 견줍니다.'], [[4], '같은 카드를 만나면 밀지 않고 멈춥니다. 그 비교도 셉니다.'], [[5], '횟수를 처음 카드부터 끝까지 이어서 더하세요.']],
    },
    python: raw`count = 0
for i in range(1, n):
    card, at = a[i], i
    while at > 0:
        count += 1
        if a[at - 1] <= card:
            break
        a[at] = a[at - 1]
        at -= 1
    a[at] = card
print(count)`,
    c: raw`int count = 0;
for (int i = 1; i < n; i++) {
    int card = a[i], at = i;
    while (at > 0) {
        count++;
        if (a[at - 1] <= card) {
            break;
        }
        a[at] = a[at - 1];
        at--;
    }
    a[at] = card;
}
printf("%d\n", count);`,
    js: raw`let count = 0;
for (let i = 1; i < n; i++) {
  const card = a[i];
  let at = i;
  while (at > 0) {
    count++;
    if (a[at - 1] <= card) break;
    a[at] = a[at - 1];
    at--;
  }
  a[at] = card;
}
console.log(count);`,
  },
  {
    id: 'AL-0504', title: '들어온 순간의 등수', level: '기초', tags: ['정렬 유지', '동점'],
    statement: '달리기 선수의 기록이 들어온 순서대로 주어집니다. 기록이 작을수록 등수가 높습니다. 기록이 들어올 때마다, 지금까지 들어온 선수들 가운데 그 선수의 등수를 알려 주세요. 등수는 자기보다 기록이 작은 선수의 수에 1을 더한 것입니다.',
    spec: { head: [{ name: 'n', what: '선수 수', low: 1, high: 2000 }], lists: [{ name: 'a', count: 'n', what: '기록', low: 1, high: 10000, small: [1, 6] }] }, shape: 'line', output: '들어온 순서대로 그 순간의 등수를 공백으로 구분해 출력하세요.',
    samples: [['5\n30 20 50 10 40', '1 1 3 1 4'], ['1\n9', '1']],
    hidden: [
      ['기록이 같은 선수가 있는 경우', '5\n5 5 3 5 4', '1 1 1 2 2'],
      ['점점 느려지는 경우', '4\n1 2 3 4', '1 2 3 4'],
      ['점점 빨라지는 경우', '4\n9 7 5 3', '1 1 1 1'],
      ['모두 같은 기록인 경우', '3\n8 8 8', '1 1 1'],
      ['선수가 많은 경우', () => '2000\n' + repeat(2000, i => i % 2 ? 1 : 10), () => repeat(2000, i => i % 2 ? 1 : i / 2 + 1)],
    ],
    guide: {
      hints: ['50이 들어왔을 때 앞에 있는 선수는 누구인가요?', '지금까지의 기록을 작은 것부터 늘어놓아 두면, 새 기록을 끼우는 자리가 곧 등수입니다.', '정렬된 줄에 새 기록을 끼웁니다. 기록이 같은 선수가 있으면 그 무리의 맨 앞자리가 등수입니다. 끼운 다음 자리를 답에 적습니다.'],
      method: '자료가 하나씩 들어올 때마다 전체를 다시 정렬하지 않고 한 장만 끼우는 것이 삽입 정렬의 장점입니다.',
      walk: '30은 1등, 20은 더 빨라 1등, 50은 3등, 10은 1등입니다. 40은 10, 20, 30의 다음이라 4등입니다.',
      cost: '선수마다 많아야 앞의 수만큼 밀므로 N의 제곱을 반으로 나눈 만큼입니다.',
      python: 'bisect_left는 같은 값의 맨 앞자리를 줍니다. insort로 끼우면 줄이 정렬된 채로 남습니다.',
      c: '끼운 자리와 등수는 다를 수 있습니다. 같은 기록을 지나 맨 앞을 찾으세요.',
      traps: [[[1, 4], '기록이 같으면 등수도 같습니다. 뒤에 끼운 자리를 그대로 답하지 마세요.'], [[2, 3], '나중에 들어온 선수는 세지 않습니다. 그 순간까지만 보세요.'], [[5], '같은 기록이 아주 많을 때도 맞는지 확인하세요.']],
    },
    python: { top: 'from bisect import bisect_left', body: raw`line, ranks = [], []
for record in a:
    at = bisect_left(line, record)  # 같은 기록의 맨 앞자리
    ranks.append(at + 1)
    line.insert(at, record)
print(*ranks)` },
    c: raw`int line[2000];
for (int i = 0; i < n; i++) {
    int at = i;
    while (at > 0 && line[at - 1] >= a[i]) {  // 같은 기록의 맨 앞에 끼운다
        line[at] = line[at - 1];
        at--;
    }
    line[at] = a[i];
    printf("%s%d", i ? " " : "", at + 1);
}
printf("\n");`,
    js: { top: lower, body: raw`const line = [], ranks = [];
for (const record of a) {
  const at = lowerBound(line, record); // 같은 기록의 맨 앞자리
  ranks.push(at + 1);
  line.splice(at, 0, record);
}
console.log(ranks.join(' '));` },
  },
  {
    id: 'AL-0505', title: '띄엄띄엄 끼우기', level: '기초', tags: ['셸 정렬', '간격'],
    statement: '간격이 K인 삽입 정렬을 한 번 합니다. 카드를 앞에서부터 한 장씩 집어, K칸 왼쪽의 카드가 더 크면 그 카드를 K칸 뒤로 미는 일을 되풀이하고 빈자리에 끼웁니다. K칸 왼쪽에 카드가 없거나 크지 않으면 멈춥니다. 끝난 뒤의 줄을 구하세요.',
    spec: cards(10000, [{ name: 'k', what: '간격', low: 1, high: 10000, small: [1, 3] }]), shape: 'line', output: '모든 카드를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6 3\n5 2 9 1 8 3', '1 2 3 5 8 9'], ['2 5\n4 1', '4 1']],
    hidden: [
      ['여러 칸을 거슬러 가는 경우', '6 2\n6 5 4 3 2 1', '2 1 4 3 6 5'],
      ['간격이 1인 경우', '5 1\n3 5 1 4 2', '1 2 3 4 5'],
      ['무리의 크기가 다른 경우', '7 3\n7 6 5 4 3 2 1', '1 3 2 4 6 5 7'],
      ['간격이 카드 수보다 큰 경우', '3 9\n3 2 1', '3 2 1'],
      ['카드가 아주 많은 경우', () => '10000 100\n' + repeat(10000, i => 10000 - i), () => repeat(10000, i => Math.floor(i / 100) * 100 + 100 - i % 100)],
    ],
    guide: {
      hints: ['간격이 3이면 첫째 카드는 어떤 카드들과 견주게 되나요?', '간격만큼 떨어진 카드끼리 한 무리입니다. 무리마다 따로 삽입 정렬을 하는 것과 같습니다.', '삽입 정렬에서 한 칸 왼쪽을 보던 곳을 모두 K칸 왼쪽으로 바꿉니다. 집은 카드를 K칸씩 거슬러 가며 끼웁니다.'],
      method: '큰 간격으로 먼저 정리하면 멀리 있는 작은 카드가 한 번에 앞으로 옵니다. 간격을 줄여 가며 마지막에 1로 하면 셸 정렬이 됩니다.',
      walk: '5와 1, 2와 8, 9와 3이 한 무리입니다. 1과 5, 3과 9의 자리가 바뀌어 1 2 3 5 8 9가 됩니다.',
      cost: '무리의 크기가 작아 한 장을 끼울 때 많아야 N을 K로 나눈 만큼 거슬러 갑니다.',
      python: 'a[i::K]처럼 자른 조각을 정렬해 다시 넣어도 결과가 같습니다.',
      c: '왼쪽을 보기 전에 자리가 K보다 작지 않은지 확인하세요.',
      traps: [[[1], '한 번만 견주고 멈추면 안 됩니다. K칸씩 계속 거슬러 가세요.'], [[2], '간격이 1이면 보통의 삽입 정렬입니다.'], [[3], '카드 수가 간격으로 나누어떨어지지 않아도 됩니다.'], [[4], '견줄 카드가 없으면 그대로입니다.'], [[5], '무리마다 정렬한 뒤 제자리에 놓았는지 보세요.']],
    },
    python: raw`for i in range(k, n):
    card, at = a[i], i
    while at >= k and a[at - k] > card:
        a[at] = a[at - k]
        at -= k
    a[at] = card
print(*a)`,
    c: raw`for (int i = k; i < n; i++) {
    int card = a[i], at = i;
    while (at >= k && a[at - k] > card) {
        a[at] = a[at - k];
        at -= k;
    }
    a[at] = card;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`for (let i = k; i < n; i++) {
  const card = a[i];
  let at = i;
  while (at >= k && a[at - k] > card) {
    a[at] = a[at - k];
    at -= k;
  }
  a[at] = card;
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0506', title: '연습실 예약 받기', level: '기초', tags: ['정렬 유지', '앞뒤 확인'],
    statement: '연습실 예약 신청이 들어온 순서대로 처리됩니다. 이미 받은 예약과 시간이 겹치지 않으면 받고, 겹치면 거절합니다. 앞 예약이 끝나는 때에 바로 시작하는 것은 겹치지 않습니다. 받은 예약의 수와 받은 시간의 합을 구하세요.',
    spec: { head: [{ name: 'n', what: '신청 수', low: 1, high: 2000 }], lists: [{ name: 'asks', count: 'n', what: '', cols: [{ what: '시작', low: 0, high: 100000, small: [0, 12] }, { what: '끝', low: 1, high: 100000, small: [1, 14] }] }],
      extra: { note: '끝은 시작보다 늦습니다.', check: ({ lists }) => lists.asks.every(([from, to]) => from < to), fix: ({ lists }, { int }) => { for (const row of lists.asks) if (row[1] <= row[0]) row[1] = row[0] + int(1, 3); } } }, shape: 'line',
    output: '받은 예약의 수와 받은 시간의 합을 공백으로 구분해 출력하세요.',
    samples: [['4\n3 6\n1 3\n5 8\n6 7', '3 6'], ['1\n0 5', '1 5']],
    hidden: [
      ['뒤의 예약과 겹치는 경우', '3\n5 9\n1 3\n4 6', '2 6'],
      ['다른 예약을 통째로 덮는 경우', '3\n4 5\n1 9\n7 8', '2 2'],
      ['같은 시간을 다시 신청한 경우', '3\n2 4\n2 4\n4 6', '2 4'],
      ['모두 받는 경우', '4\n9 10\n6 9\n3 6\n0 3', '4 10'],
      ['신청이 많은 경우', () => '2000\n' + repeat(2000, i => `${(i * 7 % 2000) * 2} ${(i * 7 % 2000) * 2 + 2}`, '\n'), '2000 4000'],
    ],
    guide: {
      hints: ['받은 예약을 시작하는 순서로 늘어놓으면, 새 신청은 어떤 예약들과 겹칠 수 있나요?', '받은 예약끼리는 겹치지 않으므로, 끼울 자리의 바로 앞과 바로 뒤만 확인하면 됩니다.', '시작이 새 신청보다 늦지 않은 예약들의 다음을 끼울 자리로 정합니다. 앞 예약의 끝이 새 시작보다 늦거나, 새 끝이 뒤 예약의 시작보다 늦으면 거절합니다. 아니면 그 자리에 끼웁니다.'],
      method: '정렬된 줄을 지키면서 하나씩 끼우면 모든 예약을 견줄 필요가 없습니다. 이웃한 둘이 괜찮으면 나머지도 괜찮습니다.',
      walk: '3부터 6, 1부터 3을 받습니다. 5부터 8은 겹쳐 거절하고 6부터 7은 받습니다. 3건이고 시간은 3과 2와 1을 더해 6입니다.',
      cost: '자리를 찾아 끼우는 데 많아야 받은 수만큼이므로 N의 제곱입니다.',
      python: 'bisect로 끼울 자리를 찾고, 양쪽에 예약이 있는지 먼저 확인하세요.',
      c: '뒤에서부터 견주며 자리를 찾은 다음, 받기로 정해진 뒤에 미는 것이 안전합니다.',
      traps: [[[1], '앞의 예약만 보면 안 됩니다. 새 신청이 끝나기 전에 뒤의 예약이 시작될 수 있습니다.'], [[2], '새 신청이 받은 예약을 통째로 덮어도 겹치는 것입니다.'], [[3, 4], '끝나는 때와 시작하는 때가 같으면 겹치지 않습니다.'], [[5], '거절한 신청은 줄에 넣지 마세요.']],
    },
    python: { top: 'from bisect import bisect', body: raw`taken = []  # 시작하는 순서로 늘어놓은 예약
for start, end in asks:
    at = bisect(taken, (start, end))
    if at > 0 and taken[at - 1][1] > start:
        continue
    if at < len(taken) and taken[at][0] < end:
        continue
    taken.insert(at, (start, end))
print(len(taken), sum(end - start for start, end in taken))` },
    c: raw`static int taken[2000][2];  // 시작하는 순서로 늘어놓은 예약
int count = 0, total = 0;
for (int i = 0; i < n; i++) {
    int start = asks[i][0], end = asks[i][1], at = count;
    while (at > 0 && taken[at - 1][0] > start) {
        at--;
    }
    if ((at > 0 && taken[at - 1][1] > start) || (at < count && taken[at][0] < end)) {
        continue;
    }
    for (int j = count; j > at; j--) {
        taken[j][0] = taken[j - 1][0];
        taken[j][1] = taken[j - 1][1];
    }
    taken[at][0] = start;
    taken[at][1] = end;
    count++;
    total += end - start;
}
printf("%d %d\n", count, total);`,
    js: raw`const taken = []; // 시작하는 순서로 늘어놓은 예약
let hours = 0;
for (const [start, end] of asks) {
  let at = taken.length;
  while (at > 0 && taken[at - 1][0] > start) at--;
  if (at > 0 && taken[at - 1][1] > start) continue;
  if (at < taken.length && taken[at][0] < end) continue;
  taken.splice(at, 0, [start, end]);
  hours += end - start;
}
console.log(taken.length, hours);`,
  },
  {
    id: 'AL-0507', title: '가장 적게 뽑아 다시 끼우기', level: '중급', tags: ['남길 카드', '이진 탐색'],
    statement: '번호가 모두 다른 카드가 한 줄로 놓여 있습니다. 카드 한 장을 뽑아 아무 데나 다시 끼우는 일을 한 번으로 셉니다. 번호가 작은 것부터 놓이게 하려면 적어도 몇 번 해야 하나요?',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '번호', low: 1, high: 1000000, small: [1, 12], order: '서로 다름' }] }, shape: 'one', output: '가장 적은 횟수를 출력하세요.',
    samples: [['5\n2 3 1 4 5', '1'], ['3\n1 5 9', '0']],
    hidden: [
      ['큰 카드 하나만 앞에 있는 경우', '4\n9 1 2 3', '1'],
      ['모두 거꾸로인 경우', '4\n8 6 4 2', '3'],
      ['남길 카드가 띄엄띄엄 있는 경우', '7\n3 1 4 10 5 9 2', '3'],
      ['카드가 한 장인 경우', '1\n5', '0'],
      ['카드가 아주 많은 경우', () => '50000\n' + repeat(50000, i => i < 25000 ? 25001 + i : i - 24999), '25000'],
    ],
    guide: {
      hints: ['뽑지 않고 그대로 둔 카드들은 서로 어떤 순서로 놓여 있어야 하나요?', '그대로 둘 카드를 되도록 많이 고르면 됩니다. 그 카드들은 앞에서 뒤로 갈수록 커야 합니다. 이어져 있지 않아도 됩니다.', '길이마다 그 길이로 고른 카드의 마지막 번호를 되도록 작게 적어 둡니다. 새 카드보다 크거나 같은 첫 번호를 찾아 바꾸고, 없으면 뒤에 붙입니다. 카드 수에서 마지막 길이를 뺀 것이 답입니다.'],
      method: '마지막 번호가 작을수록 뒤에 더 많은 카드를 이을 수 있습니다. 적어 둔 번호는 언제나 작은 것부터 놓이므로 이진 탐색으로 자리를 찾습니다.',
      walk: '2, 3, 4, 5를 그대로 두고 1만 뽑아 맨 앞에 끼웁니다. 그래서 1번입니다.',
      cost: '카드마다 이진 탐색을 한 번 하므로 N에 로그 N을 곱한 만큼입니다.',
      python: 'bisect_left로 바꿀 자리를 찾습니다. 적어 둔 목록은 실제로 고른 카드가 아니라 길이를 알기 위한 것입니다.',
      c: '목록의 길이를 따로 세고, 이진 탐색의 끝을 그 길이로 두세요.',
      traps: [[[1], '앞에 더 큰 카드가 있는 것을 모두 뽑으면 안 됩니다. 큰 카드 하나만 옮기면 될 때가 있습니다.'], [[2, 4], '모두 거꾸로면 한 장만 남기고 옮깁니다.'], [[3], '그대로 둘 카드가 이어져 있을 필요는 없습니다.'], [[5], '카드마다 앞을 모두 훑으면 시간이 모자랍니다.']],
    },
    python: { top: 'from bisect import bisect_left', body: raw`ends = []  # 길이마다 가장 작은 마지막 번호
for card in a:
    at = bisect_left(ends, card)
    if at == len(ends):
        ends.append(card)
    else:
        ends[at] = card
print(n - len(ends))` },
    c: raw`static int ends[50000];  // 길이마다 가장 작은 마지막 번호
int length = 0;
for (int i = 0; i < n; i++) {
    int low = 0, high = length;
    while (low < high) {
        int middle = (low + high) / 2;
        if (ends[middle] >= a[i]) {
            high = middle;
        } else {
            low = middle + 1;
        }
    }
    ends[low] = a[i];
    if (low == length) {
        length++;
    }
}
printf("%d\n", n - length);`,
    js: { top: lower, body: raw`const ends = []; // 길이마다 가장 작은 마지막 번호
for (const card of a) ends[lowerBound(ends, card)] = card;
console.log(n - ends.length);` },
  },
  {
    id: 'AL-0508', title: '밀린 횟수로 되살린 순서', level: '중급', tags: ['거꾸로 풀기', '남은 번호'],
    statement: '1번부터 N번까지의 카드가 섞여 있던 줄을 삽입 정렬로 정리했습니다. 카드마다 끼울 때 왼쪽 카드를 몇 장 밀었는지만 처음 줄의 순서대로 적어 두었습니다. 처음 줄을 되살리세요.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '민 장수', low: 0, high: 1000, small: [0, 6] }],
      extra: { note: 'i번째 카드가 민 장수는 i보다 작습니다.', check: ({ lists }) => lists.a[0].every((v, i) => v <= i), fix: ({ lists }) => { lists.a[0] = lists.a[0].map((v, i) => v % (i + 1)); } } }, shape: 'line', output: '처음 줄의 카드 번호를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['3\n0 1 0', '2 1 3'], ['1\n0', '1']],
    hidden: [
      ['한 카드가 여러 장을 지나는 경우', '4\n0 0 2 1', '2 4 1 3'],
      ['한 장도 밀지 않은 경우', '4\n0 0 0 0', '1 2 3 4'],
      ['모두 밀어 맨 앞에 놓인 경우', '4\n0 1 2 3', '4 3 2 1'],
      ['마지막 카드가 맨 앞으로 간 경우', '5\n0 0 0 0 4', '2 3 4 5 1'],
      ['카드가 많은 경우', () => '1000\n' + repeat(1000, i => i % 2), () => repeat(1000, i => i % 2 ? i : i + 2)],
    ],
    guide: {
      hints: ['마지막 카드가 한 장도 밀지 않았다면 그 카드는 몇 번인가요?', '마지막 카드는 모든 카드가 모인 뒤에 끼웁니다. 민 장수를 알면 전체에서 몇 번째로 큰지 바로 알 수 있습니다.', '1부터 N까지의 번호를 목록에 담습니다. 마지막 카드부터 거꾸로 보며, 남은 번호를 큰 것부터 민 장수만큼 건너뛴 번호를 고릅니다. 고른 번호는 목록에서 뺍니다.'],
      method: '앞의 카드는 뒤에 무엇이 올지 몰라 번호를 정할 수 없습니다. 마지막 카드는 모두를 견준 것이므로 번호가 정해집니다. 하나를 빼면 같은 문제가 한 장 작아집니다.',
      walk: '마지막은 민 것이 없어 가장 큰 3입니다. 둘째는 남은 1과 2에서 하나를 밀었으므로 1, 첫째는 2입니다.',
      cost: '번호를 고르고 빼는 데 N만큼 걸려 N의 제곱입니다.',
      python: 'pop에 자리를 주면 고르기와 빼기를 한 번에 합니다.',
      c: '번호를 뺀 뒤 뒤쪽의 번호를 한 칸씩 당기세요.',
      traps: [[[1, 4], '정렬된 자리마다 몇 번째 카드인지를 답하는 것이 아닙니다. 처음 줄의 자리마다 번호를 적으세요.'], [[2, 3], '한 장도 밀지 않았을 때와 모두 밀었을 때를 확인하세요.'], [[5], '앞에서부터 번호를 정하면 뒤의 카드와 맞지 않습니다.']],
    },
    python: raw`left = list(range(1, n + 1))
line = [0] * n
for i in range(n - 1, -1, -1):
    line[i] = left.pop(len(left) - 1 - a[i])
print(*line)`,
    c: raw`int left[1000], line[1000];
for (int i = 0; i < n; i++) {
    left[i] = i + 1;
}
for (int i = n - 1; i >= 0; i--) {
    int at = i - a[i];  // 남은 번호는 i+1개다
    line[i] = left[at];
    for (int j = at; j < i; j++) {
        left[j] = left[j + 1];
    }
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", line[i]);
}
printf("\n");`,
    js: raw`const left = Array.from({ length: n }, (_, i) => i + 1);
const line = Array(n).fill(0);
for (let i = n - 1; i >= 0; i--) {
  [line[i]] = left.splice(left.length - 1 - a[i], 1);
}
console.log(line.join(' '));`,
  },
  {
    id: 'AL-0509', title: '맨 앞으로만 옮기는 정리', level: '중급', tags: ['거꾸로 보기', '탐욕'],
    statement: '1번부터 N번까지의 책이 한 줄로 섞여 꽂혀 있습니다. 책 한 권을 뽑아 맨 앞에 꽂는 일만 할 수 있습니다. 번호 순서대로 꽂히게 하려면 적어도 몇 번 해야 하나요?',
    spec: { head: [{ name: 'n', what: '책의 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '책 번호', low: 1, high: 'n', order: '서로 다름' }] }, shape: 'one', output: '가장 적은 횟수를 출력하세요.',
    samples: [['5\n2 1 3 4 5', '1'], ['3\n1 2 3', '0']],
    hidden: [
      ['큰 번호가 앞에 있는 경우', '4\n4 1 2 3', '3'],
      ['그대로 둘 책이 떨어져 있는 경우', '6\n4 2 5 1 6 3', '3'],
      ['모두 거꾸로인 경우', '5\n5 4 3 2 1', '4'],
      ['한 권뿐인 경우', '1\n1', '0'],
      ['책이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i % 2 ? 50000 + (i + 1) / 2 : 50000 - i / 2), '49999'],
    ],
    guide: {
      hints: ['가장 큰 번호의 책을 맨 앞으로 옮기면 어떤 책들을 또 옮겨야 하나요?', '한 책을 옮기면 그보다 작은 번호의 책도 모두 옮겨야 합니다. 그래서 큰 번호부터 이어진 몇 권은 그대로 두는 것이 좋습니다.', '찾는 번호를 N으로 두고 맨 뒤에서부터 봅니다. 찾는 번호를 만나면 그 책은 두고 찾는 번호를 하나 줄입니다. 끝까지 보고 남은 찾는 번호가 답입니다.'],
      method: '그대로 둔 책은 큰 번호부터 빠짐없이 이어지고, 순서도 맞아야 합니다. 나머지는 큰 것부터 차례로 맨 앞에 꽂으면 한 번씩이면 됩니다.',
      walk: '뒤에서부터 5, 4, 3을 차례로 만나고, 1을 지나 2를 만납니다. 1만 남으므로 1번입니다.',
      cost: '한 번 훑으면 되므로 책의 수만큼입니다.',
      python: 'reversed로 거꾸로 보면 자리 번호가 필요 없습니다.',
      c: '반복문을 마지막 자리부터 0까지 거꾸로 돌리세요.',
      traps: [[[1, 2], '아무 데나 끼울 수 있을 때와 다릅니다. 그대로 두는 책은 가장 큰 번호부터 이어져야 합니다.'], [[3, 4], '모두 거꾸로거나 한 권일 때를 확인하세요.'], [[5], '옮기는 일을 실제로 하면 시간이 모자랍니다.']],
    },
    python: raw`want = n
for book in reversed(a):
    if book == want:  # 이 책은 그대로 둔다
        want -= 1
print(want)`,
    c: raw`int want = n;
for (int i = n - 1; i >= 0; i--) {
    if (a[i] == want) {
        want--;  // 이 책은 그대로 둔다
    }
}
printf("%d\n", want);`,
    js: raw`let want = n;
for (let i = n - 1; i >= 0; i--) {
  if (a[i] === want) want--; // 이 책은 그대로 둔다
}
console.log(want);`,
  },
]);
