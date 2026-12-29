import { raw, repeat, topicSet, type List } from './spec';

const sorted = (what: string, high: number, small?: readonly [number, number], count = 'n', name = 'a'): List => ({ name, count, what, low: 1, high, small, order: '작은 순서' });

export default topicSet('algo-binary-search', '이진 탐색', [
  {
    id: 'AL-0201', title: '몇 번 펼쳐서 찾을까', level: '입문', tags: ['가운데 고르기', '횟수 세기'],
    statement: '번호가 작은 것부터 적힌 카드 N장이 있습니다. 남은 범위의 처음과 끝 자리를 더해 2로 나눈 몫의 카드를 펼칩니다. X와 같으면 멈추고, X보다 작으면 뒤쪽만, 크면 앞쪽만 남깁니다. 남은 카드가 없을 때까지 되풀이합니다.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 100000 }, { name: 'x', what: '찾는 번호', low: 1, high: 1000000, small: [1, 12] }], lists: [sorted('카드 번호', 1000000, [1, 12])] }, shape: 'line',
    output: '카드를 펼친 횟수와 찾은 자리를 공백으로 구분해 출력하세요. 자리는 1부터 세고, 찾지 못했으면 자리에 0을 출력하세요.',
    samples: [['7 9\n1 2 4 6 8 9 11', '2 6'], ['4 5\n1 3 7 9', '2 0']],
    hidden: [
      ['한 번에 찾는 경우', '5 6\n1 4 6 8 9', '1 3'],
      ['가운데가 둘인 경우', '4 7\n1 3 7 9', '2 3'],
      ['맨 앞에 있는 경우', '8 2\n2 3 4 5 6 7 8 9', '3 1'],
      ['가장 큰 번호보다 큰 것을 찾는 경우', '3 50\n10 20 30', '2 0'],
      ['카드가 아주 많은 경우', () => '100000 199999\n' + repeat(100000, i => 2 * i + 2), '17 0'],
    ],
    guide: {
      hints: ['카드 7장에서 처음 펼치는 것은 몇 번째 카드인가요?', '한 번 펼칠 때마다 남은 카드가 절반쯤 줄어듭니다. 남은 범위의 처음과 끝 자리만 기억하세요.', '처음을 1, 끝을 N으로 둡니다. 처음이 끝보다 크지 않은 동안 가운데를 펼치고 횟수를 늘립니다. 작으면 처음을 가운데의 다음으로, 크면 끝을 가운데의 앞으로 옮깁니다.'],
      method: '정렬되어 있으므로 가운데 하나만 보고 절반을 버릴 수 있습니다. 가운데 자신은 이미 보았으니 다음 범위에서 빼야 끝이 납니다.',
      walk: '4번째 카드 6은 9보다 작아 뒤쪽만 남깁니다. 6번째 카드가 9이므로 2번 만에 6번 자리에서 찾습니다.',
      cost: '펼칠 때마다 절반이 되므로 로그 N만큼입니다. 십만 장도 17번이면 됩니다.',
      python: '몫은 //로 구합니다. bisect는 횟수를 알려 주지 않으므로 직접 만드세요.',
      c: '처음과 끝을 더한 값이 int를 넘지 않는 크기인지 생각해 보세요. 여기서는 괜찮습니다.',
      traps: [[[1], '찾으면 바로 멈추세요. 끝까지 좁히면 횟수가 늘어납니다.'], [[2], '가운데가 둘이면 앞의 것을 펼칩니다. 올림하면 횟수가 달라집니다.'], [[3, 4], '양쪽 끝까지 좁혀질 때 범위가 바르게 줄어드는지 보세요.'], [[5], '차례로 모두 펼치면 횟수가 다르게 나옵니다.']],
    },
    python: raw`low, high = 1, n
count = place = 0
while low <= high:
    middle = (low + high) // 2
    count += 1
    if a[middle - 1] == x:
        place = middle
        break
    if a[middle - 1] < x:
        low = middle + 1
    else:
        high = middle - 1
print(count, place)`,
    c: raw`int low = 1, high = n, count = 0, place = 0;
while (low <= high && place == 0) {
    int middle = (low + high) / 2;
    count++;
    if (a[middle - 1] == x) {
        place = middle;
    } else if (a[middle - 1] < x) {
        low = middle + 1;
    } else {
        high = middle - 1;
    }
}
printf("%d %d\n", count, place);`,
    js: raw`let low = 1, high = n;
let count = 0, place = 0;
while (low <= high) {
  const middle = Math.floor((low + high) / 2);
  count++;
  if (a[middle - 1] === x) {
    place = middle;
    break;
  }
  if (a[middle - 1] < x) low = middle + 1;
  else high = middle - 1;
}
console.log(count, place);`,
  },
  {
    id: 'AL-0202', title: '처음으로 넉넉한 상자', level: '입문', tags: ['하한', '첫 자리'],
    statement: '상자가 작은 것부터 한 줄로 놓여 있습니다. 물건의 크기가 주어질 때마다 그 물건이 들어가는 첫 상자의 번호를 구하세요. 상자의 크기가 물건보다 크거나 같으면 들어갑니다.',
    spec: { head: [{ name: 'n', what: '상자 수', low: 1, high: 50000 }, { name: 'q', what: '물건 수', low: 1, high: 50000 }], lists: [sorted('상자 크기', 1000000, [1, 9]), { name: 'asks', count: 'q', what: '물건 크기', low: 1, high: 1000000, small: [1, 10] }] }, shape: 'line',
    output: '물건마다 상자의 번호를 공백으로 구분해 출력하세요. 들어가는 상자가 없으면 0입니다.',
    samples: [['5 3\n2 4 4 7 9\n3 1 10', '2 1 0'], ['1 2\n5\n4 6', '1 0']],
    hidden: [
      ['크기가 같은 상자가 여럿인 경우', '6 2\n1 3 3 3 5 5\n3 5', '2 5'],
      ['가장 큰 상자에 딱 맞는 경우', '4 1\n1 2 3 4\n4', '4'],
      ['모든 상자가 같은 경우', '3 3\n6 6 6\n6 5 7', '1 1 0'],
      ['상자가 하나인 경우', '1 1\n1000000\n1000000', '1'],
      ['물건이 아주 많은 경우', () => '50000 50000\n' + repeat(50000, i => 2 * i + 2) + '\n' + repeat(50000, i => 2 * i + 1), () => repeat(50000, i => i + 1)],
    ],
    guide: {
      hints: ['4인 물건에 맞는 상자는 2번과 3번입니다. 답은 어느 것인가요?', '들어가지 않는 상자가 앞쪽에, 들어가는 상자가 뒤쪽에 모여 있습니다. 두 무리의 경계를 찾는 문제입니다.', '처음을 1, 끝을 N+1로 둡니다. 가운데 상자에 들어가면 끝을 가운데로, 아니면 처음을 가운데의 다음으로 옮깁니다. 둘이 만난 곳이 답이고, N+1이면 없는 것입니다.'],
      method: '같은 크기를 만났다고 멈추면 안 됩니다. 들어가는 상자를 찾아도 더 앞에 있을 수 있으므로 앞쪽으로 계속 좁힙니다.',
      walk: '3은 크기 4인 2번 상자에, 1은 1번 상자에 들어갑니다. 10은 들어갈 상자가 없어 0입니다.',
      cost: '물건마다 로그 N이므로 물건 수에 로그 N을 곱한 만큼입니다.',
      python: 'bisect_left가 이 일을 합니다. 0부터 세는 자리를 돌려준다는 것을 기억하세요.',
      c: '끝을 N이 아니라 N+1로 두면 들어갈 상자가 없는 경우도 같은 방법으로 처리됩니다.',
      traps: [[[1, 3], '같은 크기가 여럿이면 가장 앞의 상자입니다.'], [[2, 4], '크기가 딱 같아도 들어갑니다.'], [[5], '물건마다 앞에서부터 찾으면 시간이 모자랍니다.']],
    },
    python: { top: 'from bisect import bisect_left', body: raw`answer = []
for size in asks:
    at = bisect_left(a, size)  # size 이상인 첫 자리
    answer.append(at + 1 if at < n else 0)
print(*answer)` },
    c: raw`for (int i = 0; i < q; i++) {
    int low = 0, high = n;  // 답은 low부터 high 사이에 있다
    while (low < high) {
        int middle = (low + high) / 2;
        if (a[middle] >= asks[i]) {
            high = middle;
        } else {
            low = middle + 1;
        }
    }
    printf("%s%d", i ? " " : "", low < n ? low + 1 : 0);
}
printf("\n");`,
    js: raw`const answer = asks.map(size => {
  let low = 0, high = n; // size 이상인 첫 자리
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (a[middle] >= size) high = middle;
    else low = middle + 1;
  }
  return low < n ? low + 1 : 0;
});
console.log(answer.join(' '));`,
  },
  {
    id: 'AL-0203', title: '타일로 만드는 큰 정사각형', level: '입문', tags: ['제곱근', '답을 찾기'],
    statement: '크기가 같은 정사각형 타일 N장이 있습니다. 빈틈없이 놓아 만들 수 있는 가장 큰 정사각형의 한 변에는 타일이 몇 장 놓이고, 타일은 몇 장 남나요?',
    spec: { head: [{ name: 'n', what: '타일 수', low: 1, high: 2000000000, small: [1, 150] }] }, shape: 'line',
    output: '한 변의 타일 수와 남는 타일 수를 공백으로 구분해 출력하세요.',
    samples: [['10', '3 1'], ['16', '4 0']],
    hidden: [
      ['한 장만 모자란 경우', '24', '4 8'],
      ['타일이 한 장인 경우', '1', '1 0'],
      ['타일이 세 장인 경우', '3', '1 2'],
      ['아주 큰 제곱수', '1999967841', '44721 0'],
      ['타일이 아주 많은 경우', '2000000000', '44721 32159'],
    ],
    guide: {
      hints: ['한 변이 3일 때 필요한 타일은 9장입니다. 한 변이 4라면 몇 장인가요?', '한 변을 늘리면 필요한 타일도 늘어납니다. 되는 길이와 안 되는 길이의 경계를 찾으세요.', '되는 길이를 1, 안 되는 길이를 50,000쯤으로 둡니다. 가운데 길이로 만들 수 있으면 되는 쪽을, 아니면 안 되는 쪽을 가운데로 옮깁니다. 둘이 이웃하면 되는 쪽이 답입니다.'],
      method: '배열이 없어도 이진 탐색을 할 수 있습니다. 답이 될 수 있는 수를 늘어놓았을 때 되는 것과 안 되는 것이 한 번만 바뀌면 됩니다.',
      walk: '한 변이 3이면 9장, 4면 16장입니다. 10장으로는 3까지 되고 1장이 남습니다.',
      cost: '한 번에 절반씩 줄이므로 열여섯 번쯤이면 끝납니다.',
      python: 'math.isqrt가 정확한 답을 줍니다. 소수점이 있는 제곱근은 아주 큰 수에서 어긋날 수 있습니다.',
      c: '50,000을 두 번 곱하면 int를 넘습니다. 곱하기 전에 long long으로 바꾸세요.',
      traps: [[[1, 3], '가장 가까운 수가 아니라 넘지 않는 가장 큰 수입니다. 반올림하지 마세요.'], [[2], '한 장이면 한 변이 1이고 남는 것이 없습니다.'], [[4, 5], '곱한 값이 넘치지 않는지, 큰 수에서도 정확한지 확인하세요.']],
    },
    python: raw`fits, over = 1, 50000  # 되는 길이와 안 되는 길이
while over - fits > 1:
    middle = (fits + over) // 2
    if middle * middle <= n:
        fits = middle
    else:
        over = middle
print(fits, n - fits * fits)`,
    c: raw`int fits = 1, over = 50000;  // 되는 길이와 안 되는 길이
while (over - fits > 1) {
    int middle = (fits + over) / 2;
    if ((long long)middle * middle <= n) {
        fits = middle;
    } else {
        over = middle;
    }
}
printf("%d %d\n", fits, n - fits * fits);`,
    js: raw`let fits = 1, over = 50000; // 되는 길이와 안 되는 길이
while (over - fits > 1) {
  const middle = Math.floor((fits + over) / 2);
  if (middle * middle <= n) fits = middle;
  else over = middle;
}
console.log(fits, n - fits * fits);`,
  },
  {
    id: 'AL-0204', title: '중간부터 꽂힌 백과사전', level: '기초', tags: ['회전한 배열', '정렬된 절반'],
    statement: '번호가 작은 것부터 꽂혀 있던 백과사전의 앞쪽 몇 권을 통째로 뽑아 맨 뒤에 옮겨 꽂았습니다. 옮기지 않았을 수도 있습니다. 번호는 모두 다릅니다. 물어본 번호의 책이 몇 번째에 있는지 구하세요.',
    spec: { head: [{ name: 'n', what: '책의 수', low: 1, high: 50000 }, { name: 'q', what: '질문 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '책 번호', low: 1, high: 1000000, small: [1, 12], order: '서로 다름' }, { name: 'asks', count: 'q', what: '묻는 번호', low: 1, high: 1000000, small: [1, 12] }],
      extra: { note: '책은 작은 것부터 놓인 줄을 한 번 돌려 놓은 순서입니다.', check: ({ lists: { a: [a] } }) => a.filter((v, i) => v > a[(i + 1) % a.length]).length <= 1, fix: ({ lists }, { int, chance }) => {
        const s = lists.a[0].sort((x, y) => x - y), k = int(0, s.length - 1);
        lists.a = [[...s.slice(k), ...s.slice(0, k)]]; lists.asks = [lists.asks[0].map(x => chance(0.7) ? s[int(0, s.length - 1)] : x)];
      } } }, shape: 'line',
    output: '질문마다 책의 자리를 공백으로 구분해 출력하세요. 자리는 1부터 세고, 없으면 0입니다.',
    samples: [['7 3\n9 11 15 2 4 6 8\n4 11 5', '5 2 0'], ['1 1\n3\n3', '1']],
    hidden: [
      ['책이 두 권이고 뒤집힌 경우', '2 2\n5 1\n1 5', '2 1'],
      ['옮기지 않은 경우', '5 3\n1 3 5 7 9\n1 9 4', '1 5 0'],
      ['한 권만 옮긴 경우', '5 3\n2 3 4 5 1\n1 2 5', '5 1 4'],
      ['마지막 책이 앞에 온 경우', '4 4\n8 1 3 6\n8 1 3 6', '1 2 3 4'],
      ['책과 질문이 아주 많은 경우', () => '50000 50000\n' + repeat(50000, i => (i + 20000) % 50000 + 1) + '\n' + repeat(50000, i => i + 1), () => repeat(50000, i => (i + 30000) % 50000 + 1)],
    ],
    guide: {
      hints: ['가운데에서 반으로 나누면 두 쪽 가운데 하나는 반드시 어떤 상태인가요?', '한쪽 절반은 언제나 작은 것부터 놓여 있습니다. 그쪽에 X가 있을 수 있는지는 양 끝만 보면 압니다.', '가운데가 X면 멈춥니다. 맨 앞이 가운데보다 크지 않으면 앞쪽이 정렬된 것입니다. X가 그 양 끝 사이에 들면 앞쪽을, 아니면 뒤쪽을 남깁니다. 반대쪽이 정렬되어 있을 때도 똑같이 합니다.'],
      method: '전체가 정렬되어 있지 않아도, 절반을 버려도 된다는 확신만 있으면 이진 탐색을 할 수 있습니다.',
      walk: '4는 5번째, 11은 2번째에 있습니다. 5는 없어 0입니다.',
      cost: '질문마다 로그 N만큼입니다.',
      python: '가장 작은 책의 자리를 먼저 찾아 두 부분으로 나눈 뒤 bisect를 써도 됩니다.',
      c: '맨 앞과 가운데가 같은 자리일 수 있습니다. 견주는 기호에 같음을 넣으세요.',
      traps: [[[1], '남은 책이 두 권이면 맨 앞과 가운데가 같은 책입니다. 앞쪽이 정렬된 것으로 보아야 합니다.'], [[2, 3], '옮기지 않았거나 한 권만 옮겼을 때도 맞는지 보세요.'], [[4], 'X가 끝의 책과 같을 때 범위에 넣었는지 확인하세요.'], [[5], '질문마다 앞에서부터 찾으면 시간이 모자랍니다.']],
    },
    python: raw`answer = []
for x in asks:
    low, high, place = 0, n - 1, 0
    while low <= high:
        middle = (low + high) // 2
        if a[middle] == x:
            place = middle + 1
            break
        if a[low] <= a[middle]:  # 앞쪽이 정렬되어 있다
            if a[low] <= x < a[middle]:
                high = middle - 1
            else:
                low = middle + 1
        elif a[middle] < x <= a[high]:
            low = middle + 1
        else:
            high = middle - 1
    answer.append(place)
print(*answer)`,
    c: raw`for (int i = 0; i < q; i++) {
    int x = asks[i], low = 0, high = n - 1, place = 0;
    while (low <= high && place == 0) {
        int middle = (low + high) / 2;
        if (a[middle] == x) {
            place = middle + 1;
        } else if (a[low] <= a[middle]) {  // 앞쪽이 정렬되어 있다
            if (a[low] <= x && x < a[middle]) {
                high = middle - 1;
            } else {
                low = middle + 1;
            }
        } else if (a[middle] < x && x <= a[high]) {
            low = middle + 1;
        } else {
            high = middle - 1;
        }
    }
    printf("%s%d", i ? " " : "", place);
}
printf("\n");`,
    js: raw`const answer = asks.map(x => {
  let low = 0, high = n - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (a[middle] === x) return middle + 1;
    if (a[low] <= a[middle]) { // 앞쪽이 정렬되어 있다
      if (a[low] <= x && x < a[middle]) high = middle - 1;
      else low = middle + 1;
    } else if (a[middle] < x && x <= a[high]) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return 0;
});
console.log(answer.join(' '));`,
  },
  {
    id: 'AL-0205', title: '같은 길이로 자르는 리본', level: '기초', tags: ['매개 변수 탐색', '최댓값'],
    statement: '길이가 다른 리본 N개를 잘라 길이가 같은 조각을 K개 이상 만들려고 합니다. 조각의 길이는 자연수이고, 자르고 남은 자투리는 이어 붙일 수 없습니다. 조각 하나의 길이를 가장 길게 하세요.',
    spec: { head: [{ name: 'n', what: '리본 수', low: 1, high: 10000 }, { name: 'k', what: '필요한 조각 수', low: 1, high: 1000000, small: [1, 9] }], lists: [{ name: 'a', count: 'n', what: '리본 길이', low: 1, high: 1000000, small: [1, 20] }] }, shape: 'one',
    output: '조각의 가장 긴 길이를 출력하세요. 길이 1로도 K개를 만들 수 없으면 0을 출력하세요.',
    samples: [['3 5\n8 4 8', '4'], ['2 9\n3 5', '0']],
    hidden: [
      ['자투리가 많이 남는 경우', '3 4\n9 9 9', '4'],
      ['리본이 하나인 경우', '1 3\n10', '3'],
      ['가장 짧은 리본을 버리는 경우', '3 2\n100 1 90', '90'],
      ['길이 1까지 잘라야 하는 경우', '3 6\n2 2 2', '1'],
      ['리본이 아주 많은 경우', () => '10000 1000000\n' + repeat(10000, () => 1000000), '10000'],
    ],
    guide: {
      hints: ['길이를 4로 정하면 리본마다 몇 조각이 나오나요?', '길이를 정하면 조각 수를 세는 것은 쉽습니다. 길이를 늘릴수록 조각 수는 줄어들기만 합니다.', '되는 길이를 0, 안 되는 길이를 가장 긴 리본보다 하나 긴 것으로 둡니다. 가운데 길이로 K조각이 나오면 되는 쪽을, 아니면 안 되는 쪽을 옮깁니다. 둘이 이웃하면 되는 쪽이 답입니다.'],
      method: '답을 바로 계산하기 어려울 때, 답을 정해 놓고 되는지 확인하는 문제로 바꿉니다. 되는 길이와 안 되는 길이의 경계가 답입니다.',
      walk: '길이 4로 자르면 2, 1, 2조각으로 5개입니다. 5로 자르면 2조각뿐이므로 답은 4입니다.',
      cost: '스무 번쯤 길이를 정하고 그때마다 리본을 한 번 훑습니다.',
      python: 'sum과 //로 조각 수를 한 줄에 셀 수 있습니다.',
      c: '조각 수의 합은 100억까지 커집니다. long long으로 세세요.',
      traps: [[[1, 2], '길이를 모두 더해 나누면 안 됩니다. 자투리는 버려집니다.'], [[3], '모든 리본에서 조각이 나올 필요는 없습니다.'], [[4], '길이가 1인 답과 만들 수 없는 0을 구별하세요.'], [[5], '길이를 1씩 줄여 가며 세면 시간이 모자랍니다. 조각 수가 int를 넘지 않는지도 보세요.']],
    },
    python: raw`fits, over = 0, max(a) + 1  # 되는 길이와 안 되는 길이
while over - fits > 1:
    size = (fits + over) // 2
    if sum(length // size for length in a) >= k:
        fits = size
    else:
        over = size
print(fits)`,
    c: raw`int fits = 0, over = 1000001;  // 되는 길이와 안 되는 길이
while (over - fits > 1) {
    int size = (fits + over) / 2;
    long long pieces = 0;
    for (int i = 0; i < n; i++) {
        pieces += a[i] / size;
    }
    if (pieces >= k) {
        fits = size;
    } else {
        over = size;
    }
}
printf("%d\n", fits);`,
    js: raw`let fits = 0, over = 1; // 되는 길이와 안 되는 길이
for (const length of a) over = Math.max(over, length + 1);
while (over - fits > 1) {
  const size = Math.floor((fits + over) / 2);
  let pieces = 0;
  for (const length of a) pieces += Math.floor(length / size);
  if (pieces >= k) fits = size;
  else over = size;
}
console.log(fits);`,
  },
  {
    id: 'AL-0206', title: '붕어빵이 모두 나오는 때', level: '기초', tags: ['매개 변수 탐색', '최솟값'],
    statement: '붕어빵 틀 N개가 있고, i번째 틀은 i번째 시간마다 하나씩 구워 냅니다. 모든 틀이 함께 시작해 쉬지 않고 굽습니다. 붕어빵이 모두 K개 이상 나오는 가장 이른 때를 구하세요.',
    spec: { head: [{ name: 'n', what: '틀의 수', low: 1, high: 10000 }, { name: 'k', what: '필요한 붕어빵 수', low: 1, high: 1000000, small: [1, 12] }], lists: [{ name: 'a', count: 'n', what: '걸리는 시간', low: 1, high: 1000, small: [1, 9] }] }, shape: 'one',
    output: '시작한 뒤 몇 분이 지났을 때인지 출력하세요. 걸리는 시간의 단위는 분입니다.',
    samples: [['2 3\n1 2', '2'], ['1 4\n5', '20']],
    hidden: [
      ['굽다 만 것은 세지 않는 경우', '2 6\n7 10', '28'],
      ['한꺼번에 많이 나오는 경우', '4 3\n5 5 5 5', '5'],
      ['느린 틀은 쓰이지 않는 경우', '3 2\n1000 1 900', '2'],
      ['하나만 필요한 경우', '3 1\n9 4 6', '4'],
      ['아주 오래 구워야 하는 경우', '1 1000000\n1000', '1000000000'],
      ['틀이 아주 많은 경우', () => '10000 1000000\n' + repeat(10000, i => i % 2 ? 1000 : 500), '67000'],
    ],
    guide: {
      hints: ['2분이 지났을 때 두 틀에서 각각 몇 개가 나왔나요?', '때를 정하면 나온 수를 세는 것은 쉽습니다. 시간이 지날수록 나온 수는 줄어들지 않습니다.', '모자라는 때를 0, 넉넉한 때를 아주 큰 값으로 둡니다. 가운데 때까지 나온 수가 K개 이상이면 넉넉한 쪽을, 아니면 모자라는 쪽을 옮깁니다. 둘이 이웃하면 넉넉한 쪽이 답입니다.'],
      method: '가장 큰 값을 찾는 문제와 방향만 반대입니다. 되는 것과 안 되는 것 가운데 어느 쪽 경계가 답인지 먼저 정하면 헷갈리지 않습니다.',
      walk: '2분이 지나면 첫 틀에서 2개, 둘째 틀에서 1개가 나와 3개입니다. 1분에는 1개뿐이므로 답은 2입니다.',
      cost: '때를 서른 번쯤 정하고 그때마다 틀을 한 번 훑습니다.',
      python: '넉넉한 때는 가장 빠른 틀 하나로 K개를 굽는 시간으로 정하면 확실합니다.',
      c: '나온 수를 더하다 보면 int를 넘을 수 있습니다. long long을 쓰세요.',
      traps: [[[1], '걸리는 시간의 비율로 나누어 계산하면 굽다 만 것까지 세게 됩니다.'], [[2, 4], '여러 개가 한꺼번에 나와 K개를 넘어도 됩니다.'], [[3], '느린 틀에서 하나도 나오지 않을 수 있습니다.'], [[5, 6], '1분씩 늘려 가며 세면 시간이 모자랍니다.']],
    },
    python: raw`short, enough = 0, min(a) * k  # 모자라는 때와 넉넉한 때
while enough - short > 1:
    time = (short + enough) // 2
    if sum(time // each for each in a) >= k:
        enough = time
    else:
        short = time
print(enough)`,
    c: raw`int less = 0, enough = 1000000000;  // 모자라는 때와 넉넉한 때
while (enough - less > 1) {
    int time = less + (enough - less) / 2;
    long long made = 0;
    for (int i = 0; i < n; i++) {
        made += time / a[i];
    }
    if (made >= k) {
        enough = time;
    } else {
        less = time;
    }
}
printf("%d\n", enough);`,
    js: raw`let short = 0, enough = a[0] * k; // 모자라는 때와 넉넉한 때
while (enough - short > 1) {
  const time = Math.floor((short + enough) / 2);
  let made = 0;
  for (const each of a) made += Math.floor(time / each);
  if (made >= k) enough = time;
  else short = time;
}
console.log(enough);`,
  },
  {
    id: 'AL-0207', title: '가장 넓게 띄워 앉기', level: '중급', tags: ['최소 거리의 최댓값', '정렬'],
    statement: '강가에 앉을 수 있는 자리가 N곳 있고, 자리마다 강의 시작에서 떨어진 거리가 있습니다. K명이 서로 다른 자리에 앉을 때, 가장 가까운 두 사람 사이의 거리를 되도록 크게 하세요.',
    spec: { head: [{ name: 'n', what: '자리 수', low: 2, high: 50000 }, { name: 'k', what: '사람 수', low: 2, high: 'n' }], lists: [{ name: 'a', count: 'n', what: '거리', low: 0, high: 1000000, small: [0, 30], order: '서로 다름' }] }, shape: 'one',
    output: '가장 가까운 두 사람 사이의 거리로 가능한 가장 큰 값을 출력하세요.',
    samples: [['5 3\n1 2 4 8 9', '3'], ['2 2\n0 7', '7']],
    hidden: [
      ['순서 없이 주어진 경우', '5 3\n9 1 8 2 4', '3'],
      ['모든 자리에 앉는 경우', '4 4\n10 1 6 3', '2'],
      ['두 명만 앉는 경우', '5 2\n5 20 11 3 8', '17'],
      ['자리가 한쪽에 몰린 경우', '6 3\n1 2 3 4 5 100', '4'],
      ['자리가 아주 많은 경우', () => '50000 5000\n' + repeat(50000, i => (i * 7919 % 50000) * 20), '200'],
    ],
    guide: {
      hints: ['적어도 3씩 띄우기로 정하면 몇 명까지 앉을 수 있나요?', '띄울 거리를 정하면 맨 앞자리부터 앉을 수 있는 곳마다 앉히는 것이 가장 많이 앉는 방법입니다. 거리를 늘리면 앉는 수는 줄어듭니다.', '자리를 정렬합니다. 띄울 거리를 이진 탐색으로 정하고, 마지막으로 앉은 자리에서 그 거리 이상 떨어진 자리에 차례로 앉힙니다. K명 이상 앉으면 거리를 늘려 봅니다.'],
      method: '가장 작은 값을 되도록 크게 하는 문제는, 그 값을 정해 놓고 되는지 확인하는 문제로 바꾸면 풀립니다. 앞에서부터 앉히면 뒤에 자리가 가장 많이 남습니다.',
      walk: '3씩 띄우면 1, 4, 8에 세 명이 앉습니다. 4씩 띄우면 1과 8에 두 명뿐이므로 답은 3입니다.',
      cost: '정렬한 다음, 거리를 스무 번쯤 정하며 자리를 한 번씩 훑습니다.',
      python: 'sort를 먼저 하세요. 정렬하지 않으면 앞에서부터 앉히는 방법이 맞지 않습니다.',
      c: 'qsort로 정렬하고, 몇 명이 앉는지 세는 부분을 함수로 나누면 읽기 쉽습니다.',
      traps: [[[1], '자리가 순서대로 주어지지 않습니다. 먼저 정렬하세요.'], [[2, 3], 'K가 가장 클 때와 2일 때를 모두 확인하세요.'], [[4], '전체 길이를 나누어 구하면 자리가 없는 곳에 앉게 됩니다.'], [[5], '거리를 1씩 늘려 가며 확인하면 시간이 모자랍니다.']],
    },
    python: raw`a.sort()


def seated(gap):  # gap 이상 띄울 때 앉는 수
    count, last = 1, a[0]
    for place in a:
        if place - last >= gap:
            count += 1
            last = place
    return count


fits, over = 1, a[-1] - a[0] + 1  # 되는 거리와 안 되는 거리
while over - fits > 1:
    gap = (fits + over) // 2
    if seated(gap) >= k:
        fits = gap
    else:
        over = gap
print(fits)`,
    c: { top: raw`int by_size(const void *left, const void *right) {
    int one = *(const int *)left, other = *(const int *)right;
    return (one > other) - (one < other);
}

int seated(int n, int gap) {  // gap 이상 띄울 때 앉는 수
    int count = 1, last = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] - last >= gap) {
            count++;
            last = a[i];
        }
    }
    return count;
}`, body: raw`qsort(a, n, sizeof a[0], by_size);
int fits = 1, over = a[n - 1] - a[0] + 1;  // 되는 거리와 안 되는 거리
while (over - fits > 1) {
    int gap = (fits + over) / 2;
    if (seated(n, gap) >= k) {
        fits = gap;
    } else {
        over = gap;
    }
}
printf("%d\n", fits);` },
    js: raw`a.sort((x, y) => x - y);

function seated(gap) { // gap 이상 띄울 때 앉는 수
  let count = 1, last = a[0];
  for (const place of a) {
    if (place - last >= gap) {
      count++;
      last = place;
    }
  }
  return count;
}

let fits = 1, over = a[n - 1] - a[0] + 1; // 되는 거리와 안 되는 거리
while (over - fits > 1) {
  const gap = Math.floor((fits + over) / 2);
  if (seated(gap) >= k) fits = gap;
  else over = gap;
}
console.log(fits);`,
  },
  {
    id: 'AL-0208', title: '곱셈표의 K번째 수', level: '중급', tags: ['개수로 찾기', '값의 이진 탐색'],
    statement: '가로와 세로에 1부터 N까지 적은 곱셈표가 있습니다. 표에 적힌 N의 제곱 개의 수를 작은 것부터 모두 늘어놓았을 때 K번째 수를 구하세요. 같은 수도 나온 만큼 따로 셉니다.',
    spec: { head: [{ name: 'n', what: '표의 크기', low: 1, high: 30000, small: [1, 7] }, { name: 'k', what: '순서', low: 1, high: 900000000, small: [1, 49] }], extra: { note: 'K는 N의 제곱보다 크지 않습니다.', check: ({ head: { n, k } }) => k <= n * n, fix: ({ head }) => { head.k = (head.k - 1) % (head.n * head.n) + 1; } } }, shape: 'one',
    output: 'K번째 수를 출력하세요.',
    samples: [['2 4', '4'], ['3 2', '2']],
    hidden: [
      ['같은 수가 여러 번 나오는 경우', '3 5', '3'],
      ['표가 한 칸인 경우', '1 1', '1'],
      ['가장 마지막 수', '5 25', '25'],
      ['가운데쯤의 수', '10 50', '24'],
      ['표가 아주 큰 경우', '30000 900000000', '900000000'],
      ['큰 표의 앞쪽', '30000 30000', '3597'],
    ],
    guide: {
      hints: ['3단에서 10 이하인 수는 몇 개인가요? 표를 만들지 않고 구해 보세요.', '어떤 수 이하가 모두 몇 개인지는 단마다 나눗셈 한 번으로 셀 수 있습니다. 수를 키우면 개수는 줄어들지 않습니다.', '모자라는 수를 0, 넉넉한 수를 N의 제곱으로 둡니다. 가운데 수 이하의 개수를 단마다 세어 더합니다. K개 이상이면 넉넉한 쪽을, 아니면 모자라는 쪽을 옮깁니다. 마지막의 넉넉한 쪽이 답입니다.'],
      method: '자리를 찾는 대신 값을 찾습니다. K개 이상이 되는 가장 작은 수는 반드시 표에 있는 수입니다. 표에 없는 수까지는 개수가 늘지 않기 때문입니다.',
      walk: '크기가 2인 표에는 1, 2, 2, 4가 있습니다. 4번째 수는 4입니다.',
      cost: '수를 서른 번쯤 정하고 그때마다 단의 수만큼 셉니다. 표를 만들면 9억 칸이 필요합니다.',
      python: '단마다 min으로 N을 넘지 않게 해야 합니다. 큰 수에서는 앞쪽 단이 모두 N개입니다.',
      c: '개수의 합은 9억까지이므로 int에 들어갑니다. 가운데를 구할 때의 더하기도 int 안입니다.',
      traps: [[[1, 4], '같은 수도 나온 만큼 셉니다. 줄마다 차례로 읽은 순서와도 다릅니다.'], [[2, 3], '가장 작은 표와 가장 큰 순서에서도 맞는지 보세요.'], [[5, 6], '표를 실제로 만들면 자리와 시간이 모두 모자랍니다.']],
    },
    python: raw`less, enough = 0, n * n  # K개가 안 되는 수와 되는 수
while enough - less > 1:
    middle = (less + enough) // 2
    if sum(min(middle // row, n) for row in range(1, n + 1)) >= k:
        enough = middle
    else:
        less = middle
print(enough)`,
    c: raw`int less = 0, enough = n * n;  // K개가 안 되는 수와 되는 수
while (enough - less > 1) {
    int middle = less + (enough - less) / 2, count = 0;
    for (int row = 1; row <= n; row++) {
        count += middle / row < n ? middle / row : n;
    }
    if (count >= k) {
        enough = middle;
    } else {
        less = middle;
    }
}
printf("%d\n", enough);`,
    js: raw`let less = 0, enough = n * n; // K개가 안 되는 수와 되는 수
while (enough - less > 1) {
  const middle = Math.floor((less + enough) / 2);
  let count = 0;
  for (let row = 1; row <= n; row++) count += Math.min(Math.floor(middle / row), n);
  if (count >= k) enough = middle;
  else less = middle;
}
console.log(enough);`,
  },
]);
