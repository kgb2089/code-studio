import { raw, repeat, topicSet, type InputSpec } from './spec';

const list = (count: string, what: string, max: number, low: number, high: number, small: readonly [number, number]): InputSpec =>
  ({ head: [{ name: 'n', what: count, low: 1, high: max }], lists: [{ name: 'a', count: 'n', what, low, high, small }] });

export default topicSet('ds-array', '배열', [
  {
    id: 'DS-0101', title: '빈 화분 뒤로 미루기', level: '입문', tags: ['옮기기', '제자리', '순서 유지'],
    statement: '선반에 화분이 한 줄로 놓여 있고 0은 빈 화분입니다. 식물이 있는 화분은 지금 순서 그대로 앞으로 모으고, 빈 화분은 모두 뒤로 보내세요.',
    spec: list('화분 수', '화분 번호', 1000, 0, 10000, [0, 3]), shape: 'line',
    output: '정리한 뒤의 화분 번호를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5\n0 3 0 1 2', '3 1 2 0 0'], ['3\n4 4 0', '4 4 0']],
    hidden: [
      ['빈 화분만 있는 경우', '3\n0 0 0', '0 0 0'],
      ['빈 화분이 없는 경우', '4\n9 1 8 2', '9 1 8 2'],
      ['큰 번호가 작은 번호보다 앞에 있는 경우', '6\n10 0 9 0 0 100', '10 9 100 0 0 0'],
      ['화분이 하나인 경우', '1\n0', '0'],
      ['앞쪽 절반이 모두 빈 큰 입력', () => '1000\n' + repeat(1000, i => i < 500 ? 0 : i), () => repeat(1000, i => i < 500 ? i + 500 : 0)],
    ],
    guide: {
      hints: ['빈 화분이 아니라 식물이 있는 화분만 차례로 짚어 보세요.', '다음에 채울 자리를 하나 기억하면 식물이 있는 화분을 만날 때마다 그 자리에 놓을 수 있습니다.', '채울 자리를 0번으로 둡니다. 앞에서부터 보며 0이 아니면 채울 자리에 놓고 자리를 한 칸 옮깁니다. 끝까지 본 뒤 남은 자리를 0으로 채웁니다.'],
      method: '채울 자리는 지금 보는 자리보다 앞서가지 않습니다. 그래서 같은 배열에 덮어써도 아직 읽지 않은 값을 잃지 않습니다. 값을 정렬하는 것이 아니므로 원래 순서가 남습니다.',
      walk: '3을 0번에, 1을 1번에, 2를 2번에 놓습니다. 남은 두 자리를 채우면 3 1 2 0 0입니다.',
      cost: '한 번 훑고 뒤를 채우므로 개수에 비례합니다.',
      python: '0이 아닌 값만 모은 리스트 뒤에 0을 모자란 만큼 붙여도 됩니다.',
      c: '값을 옮긴 자리의 옛 값이 남습니다. 끝에 0을 채우는 반복을 잊지 마세요.',
      traps: [[[1, 4], '식물이 하나도 없어도 빈 화분의 수만큼 출력해야 합니다.'], [[2, 3], '번호의 크기로 순서를 바꾸면 안 됩니다. 처음 놓인 순서를 지키세요.'], [[5], '빈 화분을 만날 때마다 뒤를 모두 당기면 옮기는 횟수가 크게 늘어납니다. 채울 자리를 기억하세요.']],
    },
    python: raw`place = 0  # 다음에 채울 자리
for value in a:
    if value != 0:
        a[place] = value
        place += 1
for i in range(place, n):
    a[i] = 0
print(*a)`,
    c: raw`int place = 0;  // 다음에 채울 자리
for (int i = 0; i < n; i++) {
    if (a[i] != 0) {
        a[place] = a[i];
        place++;
    }
}
for (int i = place; i < n; i++) {
    a[i] = 0;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`let place = 0; // 다음에 채울 자리
for (const value of a) {
  if (value !== 0) a[place++] = value;
}
a.fill(0, place);
console.log(a.join(' '));`,
  },
  {
    id: 'DS-0102', title: '두 번째로 높은 탑', level: '입문', tags: ['최댓값', '한 번 훑기'],
    statement: '전망대에서 보이는 탑의 높이를 적었습니다. 가장 높은 높이를 뺀 나머지 가운데 가장 높은 높이를 구하세요. 가장 높은 탑이 여럿이면 모두 뺍니다.',
    spec: list('탑의 수', '탑의 높이', 1000, 1, 10000, [1, 12]), shape: 'one',
    output: '두 번째로 높은 높이를 출력하세요. 모든 탑의 높이가 같으면 −1을 출력하세요.',
    samples: [['5\n7 3 9 9 5', '7'], ['2\n4 4', '-1']],
    hidden: [
      ['탑이 하나인 경우', '1\n10000', '-1'],
      ['가장 높은 탑이 맨 앞에 있는 경우', '4\n9 2 5 3', '5'],
      ['가장 높은 탑이 맨 뒤에 있는 경우', '4\n1 2 3 10', '3'],
      ['두 번째 높이가 여러 번 나오는 경우', '5\n8 6 8 6 6', '6'],
      ['낮아지기만 하는 큰 입력', () => '1000\n' + repeat(1000, i => 1000 - i), '999'],
    ],
    guide: {
      hints: ['가장 높은 탑이 두 개 있을 때 답이 무엇인지 예시로 확인하세요.', '가장 높은 값과 그보다 작은 것 중 가장 높은 값, 두 개를 함께 기억합니다.', '새 높이가 1등보다 높으면 1등이 2등으로 내려갑니다. 1등보다 낮고 2등보다 높으면 2등만 바꿉니다. 1등과 같으면 아무것도 하지 않습니다.'],
      method: '두 값을 −1로 두고 시작하면 2등이 없을 때를 따로 처리하지 않아도 됩니다. 같은 높이를 만났을 때 2등으로 내리지 않는 것이 핵심입니다.',
      walk: '7이 1등, 3이 2등입니다. 9를 만나 7이 2등으로 내려가고, 다음 9는 1등과 같아 지나갑니다. 5는 7보다 낮으므로 답은 7입니다.',
      cost: '한 번 훑으므로 탑의 수에 비례합니다.',
      python: 'set으로 같은 높이를 하나로 만든 뒤 정렬해도 됩니다. 남은 것이 하나뿐인지 먼저 확인하세요.',
      c: '1등을 바꾸기 전에 옛 1등을 2등에 옮겨 적습니다. 순서가 바뀌면 같은 값이 됩니다.',
      traps: [[[1], '높이가 한 가지뿐이면 답이 없습니다.'], [[2, 5], '1등이 처음에 나와도 뒤에서 2등을 찾아야 합니다. 1등이 바뀔 때만 2등을 고치고 있지 않은지 보세요.'], [[3, 4], '1등이 바뀌면 옛 1등이 2등이 됩니다. 1등과 같은 값은 2등이 아닙니다.']],
    },
    python: raw`first, second = -1, -1
for height in a:
    if height > first:
        first, second = height, first  # 옛 1등이 2등이 된다
    elif second < height < first:
        second = height
print(second)`,
    c: raw`int first = -1, second = -1;
for (int i = 0; i < n; i++) {
    if (a[i] > first) {
        second = first;  // 옛 1등이 2등이 된다
        first = a[i];
    } else if (a[i] < first && a[i] > second) {
        second = a[i];
    }
}
printf("%d\n", second);`,
    js: raw`let first = -1, second = -1;
for (const height of a) {
  if (height > first) {
    [first, second] = [height, first]; // 옛 1등이 2등이 된다
  } else if (second < height && height < first) {
    second = height;
  }
}
console.log(second);`,
  },
  {
    id: 'DS-0103', title: '한 칸씩 도는 전시대', level: '기초', tags: ['회전', '나머지'],
    statement: '전시대의 작품이 1분마다 오른쪽으로 한 칸씩 옮겨 가고, 맨 오른쪽 작품은 맨 왼쪽으로 돌아옵니다. K분 뒤의 모습을 구하세요.',
    spec: { head: [{ name: 'n', what: '작품 수', low: 1, high: 1000 }, { name: 'k', what: '시간', low: 0, high: 1000000000, small: [0, 20] }], lists: [{ name: 'a', count: 'n', what: '작품 번호', low: 1, high: 10000 }] }, shape: 'line',
    output: 'K분 뒤의 작품 번호를 왼쪽부터 공백으로 구분해 출력하세요.',
    samples: [['5 2\n1 2 3 4 5', '4 5 1 2 3'], ['3 0\n7 8 9', '7 8 9']],
    hidden: [
      ['정확히 한 바퀴 돈 경우', '4 4\n5 6 7 8', '5 6 7 8'],
      ['한 바퀴를 넘은 경우', '3 5\n1 2 3', '2 3 1'],
      ['작품이 하나인 경우', '1 1000000000\n9', '9'],
      ['같은 번호가 섞인 경우', '4 1\n2 2 3 2', '2 2 2 3'],
      ['아주 오래 돌린 큰 입력', () => '1000 999999999\n' + repeat(1000, i => i + 1), () => repeat(1000, i => (i + 1) % 1000 + 1)],
    ],
    guide: {
      hints: ['작품 수만큼 시간이 지나면 어떤 모습이 되나요?', 'N분마다 처음으로 돌아오므로 K를 N으로 나눈 나머지만 옮기면 됩니다.', '나머지를 R이라 하면 뒤의 R개가 앞으로 오고 앞의 것이 뒤에 붙습니다. i번 작품은 (i + R)을 N으로 나눈 나머지 자리로 갑니다.'],
      method: '한 칸씩 K번 옮기면 K가 10억일 때 끝나지 않습니다. 결과가 되풀이된다는 것을 이용해 옮길 칸 수를 줄입니다. 어느 자리에서 온 값인지 거꾸로 계산해도 됩니다.',
      walk: '2칸 옮기므로 뒤의 두 개가 앞으로 옵니다. 4 5 뒤에 1 2 3이 붙어 4 5 1 2 3입니다.',
      cost: '나머지를 구한 뒤 한 번 훑으므로 작품 수에 비례합니다.',
      python: 'a[-r:] + a[:-r]은 r이 0일 때 원하는 결과가 아닙니다. a[n-r:] + a[:n-r]로 적으세요.',
      c: '왼쪽부터 출력할 때 i번 자리에는 (i − r + n) % n번 작품이 옵니다. n을 더해 음수를 피합니다.',
      traps: [[[1, 2], 'K가 작품 수보다 크거나 같을 수 있습니다. 먼저 나머지를 구하세요.'], [[3, 5], '한 칸씩 실제로 옮기면 시간이 모자랍니다.'], [[4], '번호가 같은 작품이 있어 번호로 자리를 찾을 수 없습니다. 자리 번호로 계산하세요.']],
    },
    python: raw`r = k % n
print(*(a[n - r:] + a[:n - r]))`,
    c: raw`int r = k % n;
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[(i - r + n) % n]);  // i번 자리로 온 작품
}
printf("\n");`,
    js: raw`const r = k % n;
console.log([...a.slice(n - r), ...a.slice(0, n - r)].join(' '));`,
  },
  {
    id: 'DS-0104', title: '여러 날의 걸음 수 합계', level: '기초', tags: ['누적 합', '구간 합'],
    statement: '날마다 걸은 걸음 수를 기록했습니다. "L일부터 R일까지 모두 몇 걸음인가?"라는 질문 Q개에 답하세요.',
    spec: { head: [{ name: 'n', what: '날 수', low: 1, high: 10000 }, { name: 'q', what: '질문 수', low: 1, high: 10000 }],
      lists: [{ name: 'a', count: 'n', what: '걸음 수', low: 0, high: 10000 }, { name: 'asks', count: 'q', what: '', cols: [{ what: '시작 날', low: 1, high: 'n' }, { what: '끝 날', low: 1, high: 'n' }] }],
      extra: { note: '시작 날은 끝 날보다 늦지 않습니다.', check: ({ lists }) => lists.asks.every(([l, r]) => l <= r), fix: ({ lists }) => { for (const row of lists.asks) row.sort((x, y) => x - y); } } }, shape: 'lines',
    output: '질문마다 합계를 한 줄에 하나씩 출력하세요.',
    samples: [['5 3\n3 1 4 1 5\n1 3\n2 2\n1 5', '8\n1\n14'], ['1 1\n0\n1 1', '0']],
    hidden: [
      ['마지막 날만 묻는 경우', '4 1\n9 9 9 2\n4 4', '2'],
      ['걷지 않은 날이 있는 경우', '4 2\n0 5 0 5\n1 1\n3 4', '0\n5'],
      ['같은 질문이 되풀이되는 경우', '3 3\n1 2 3\n2 3\n2 3\n2 3', '5\n5\n5'],
      ['전체를 묻는 질문이 아주 많은 경우', () => '10000 10000\n' + repeat(10000, () => 10000) + '\n' + repeat(10000, () => '1 10000', '\n'), () => repeat(10000, () => 100000000, '\n')],
    ],
    guide: {
      hints: ['질문마다 처음부터 더하면 같은 덧셈을 몇 번이나 하게 될까요?', '첫날부터 그날까지의 합을 미리 적어 두면 구간의 합은 뺄셈 한 번으로 나옵니다.', '0일째 합을 0으로 두고 하루씩 더해 적습니다. L일부터 R일까지의 합은 R일째 합에서 L−1일째 합을 뺀 값입니다.'],
      method: 'R일까지의 합에는 L일보다 앞선 날이 섞여 있습니다. 그것이 바로 L−1일까지의 합이므로 빼면 됩니다. 0일째를 만들어 두면 L이 1일 때도 같은 식을 씁니다.',
      walk: '날마다의 합은 0, 3, 4, 8, 9, 14입니다. 1일부터 3일은 8 − 0 = 8, 2일은 4 − 3 = 1, 전체는 14입니다.',
      cost: '합을 만드는 데 N번, 질문마다 뺄셈 한 번이므로 N + Q에 비례합니다.',
      python: '답이 많으면 리스트에 모았다가 줄바꿈으로 이어 한 번에 출력하는 편이 빠릅니다.',
      c: '0일째가 있으므로 합을 담는 배열은 N + 1칸입니다. 합은 1억까지라 int에 들어갑니다.',
      traps: [[[1], '하루만 묻는 질문에서는 바로 전날까지의 합을 빼야 합니다. 시작 날까지 빼면 0이 됩니다.'], [[2, 3], '질문은 순서대로 오지 않고 겹치기도 합니다. 답할 때 기록을 바꾸지 마세요.'], [[4], '질문마다 다시 더하면 덧셈이 1억 번입니다. 합을 미리 적어 두세요.']],
    },
    python: raw`total = [0]  # total[i]는 i일째까지의 합
for steps in a:
    total.append(total[-1] + steps)
print("\n".join(str(total[r] - total[l - 1]) for l, r in asks))`,
    c: { top: 'int total[10001];  // total[i]는 i일째까지의 합', body: raw`for (int i = 0; i < n; i++) {
    total[i + 1] = total[i] + a[i];
}
for (int i = 0; i < q; i++) {
    printf("%d\n", total[asks[i][1]] - total[asks[i][0] - 1]);
}` },
    js: raw`const total = [0]; // total[i]는 i일째까지의 합
for (const steps of a) total.push(total.at(-1) + steps);
console.log(asks.map(([l, r]) => total[r] - total[l - 1]).join('\n'));`,
  },
  {
    id: 'DS-0105', title: '한 번 사고 한 번 팔기', level: '기초', tags: ['최솟값', '한 번 훑기'],
    statement: '골동품의 날짜별 가격표가 있습니다. 어느 날 하나를 사서 그보다 뒤의 날에 팔려고 합니다. 얻을 수 있는 가장 큰 이익을 구하세요.',
    spec: list('날 수', '가격', 10000, 1, 1000000, [1, 12]), shape: 'one',
    output: '가장 큰 이익을 출력하세요. 이익을 낼 수 없으면 사지 않고 0을 출력하세요.',
    samples: [['6\n7 1 5 3 6 4', '5'], ['3\n9 6 2', '0']],
    hidden: [
      ['하루뿐인 경우', '1\n5', '0'],
      ['가장 싼 날이 가장 비싼 날보다 뒤인 경우', '5\n3 10 1 4 2', '7'],
      ['가격이 늘 같은 경우', '4\n6 6 6 6', '0'],
      ['마지막 날에 파는 경우', '4\n2 4 1 9', '8'],
      ['계속 오르는 가장 긴 입력', () => '10000\n' + repeat(10000, i => (i + 1) * 100), '999900'],
      ['계속 내리는 가장 긴 입력', () => '10000\n' + repeat(10000, i => 1000000 - i), '0'],
    ],
    guide: {
      hints: ['오늘 판다면 언제 샀어야 가장 좋을까요?', '오늘보다 앞선 날 가운데 가장 싼 날입니다. 앞에서부터 보며 그 값을 하나만 기억하면 됩니다.', '지금까지의 가장 싼 값을 기억합니다. 날마다 오늘 값에서 그것을 뺀 이익을 구해 가장 큰 것을 남기고, 오늘이 더 싸면 기억한 값을 바꿉니다.'],
      method: '사는 날과 파는 날의 모든 짝을 볼 필요가 없습니다. 파는 날을 정하면 가장 좋은 사는 날은 그 앞의 가장 싼 날로 정해집니다. 전체에서 가장 비싼 값과 싼 값의 차이는 순서를 지키지 않을 수 있습니다.',
      walk: '1을 가장 싼 값으로 기억합니다. 5에 팔면 4, 6에 팔면 5입니다. 7은 1보다 앞이라 팔 수 없으므로 답은 5입니다.',
      cost: '한 번 훑으므로 날 수에 비례합니다.',
      python: 'max(a) - min(a)는 사기 전에 파는 경우까지 셉니다. 순서를 지켜 한 번 훑으세요.',
      c: '이익의 처음 값을 0으로 두면 팔지 않는 경우도 함께 처리됩니다.',
      traps: [[[1, 3], '이익이 없으면 음수가 아니라 0입니다. 같은 날 사고팔 수는 없습니다.'], [[2, 4], '사는 날이 파는 날보다 앞서는지 확인하세요. 가장 싼 값이 바뀐 뒤에도 앞서 찾은 이익을 잃지 않아야 합니다.'], [[5, 6], '모든 짝을 비교하면 5천만 번입니다. 가장 싼 값 하나만 기억하면 한 번에 끝납니다.']],
    },
    python: raw`cheapest = a[0]
best = 0
for price in a:
    best = max(best, price - cheapest)
    cheapest = min(cheapest, price)
print(best)`,
    c: raw`int cheapest = a[0], best = 0;
for (int i = 1; i < n; i++) {
    if (a[i] - cheapest > best) {
        best = a[i] - cheapest;
    }
    if (a[i] < cheapest) {
        cheapest = a[i];
    }
}
printf("%d\n", best);`,
    js: raw`let cheapest = a[0], best = 0;
for (const price of a) {
  best = Math.max(best, price - cheapest);
  cheapest = Math.min(cheapest, price);
}
console.log(best);`,
  },
  {
    id: 'DS-0106', title: '구간마다 뿌린 씨앗', level: '중급', tags: ['차이 배열', '누적 합'],
    statement: '밭이 1번부터 N번 칸까지 한 줄로 있습니다. 로봇이 M번 지나가며 L번부터 R번 칸까지 칸마다 씨앗을 V개씩 더 뿌렸습니다. 모두 지나간 뒤 칸마다 있는 씨앗의 수를 구하세요. 처음에는 비어 있습니다.',
    spec: { head: [{ name: 'n', what: '칸 수', low: 1, high: 10000 }, { name: 'm', what: '지나간 횟수', low: 0, high: 10000 }],
      lists: [{ name: 'runs', count: 'm', what: '', cols: [{ what: '시작 칸', low: 1, high: 'n' }, { what: '끝 칸', low: 1, high: 'n' }, { what: '씨앗 수', low: 1, high: 1000 }] }],
      extra: { note: '시작 칸은 끝 칸보다 뒤에 있지 않습니다.', check: ({ lists }) => lists.runs.every(([l, r]) => l <= r), fix: ({ lists }) => { for (const row of lists.runs) if (row[0] > row[1]) [row[0], row[1]] = [row[1], row[0]]; } } }, shape: 'line',
    output: '1번 칸부터 씨앗의 수를 공백으로 구분해 한 줄에 출력하세요.',
    samples: [['5 2\n1 3 2\n2 5 1', '2 3 3 1 1'], ['3 0', '0 0 0']],
    hidden: [
      ['한 칸에만 뿌린 경우', '4 1\n3 3 7', '0 0 7 0'],
      ['끝 칸까지 뿌린 경우', '3 2\n1 3 5\n3 3 1', '5 5 6'],
      ['같은 구간을 되풀이한 경우', '2 3\n1 2 4\n1 2 4\n1 2 4', '12 12'],
      ['칸이 하나인 경우', '1 2\n1 1 1000\n1 1 1', '1001'],
      ['늘 전체에 뿌린 가장 큰 입력', () => '10000 10000\n' + repeat(10000, () => '1 10000 1000', '\n'), () => repeat(10000, () => 10000000)],
    ],
    guide: {
      hints: ['칸마다 더하지 말고, 씨앗 수가 달라지는 곳이 어디인지 생각해 보세요.', 'L번 칸에서 V만큼 늘고 R번을 지난 다음 칸에서 V만큼 줄어듭니다. 바뀌는 두 곳만 적으면 됩니다.', 'L번에 V를 더하고 R+1번에서 V를 뺍니다. 모두 적은 뒤 앞에서부터 더해 가면 그 칸의 씨앗 수가 됩니다.'],
      method: '바뀐 양을 적어 두고 마지막에 한 번만 누적하는 방법을 차이 배열이라고 합니다. 더한 결과를 앞에서부터 이어 가므로 구간의 길이는 상관이 없습니다. 끝 다음 칸을 적을 자리가 하나 더 필요합니다.',
      walk: '1번에 +2, 4번에 −2, 2번에 +1을 적습니다. 앞에서부터 더하면 2 3 3 1 1입니다. 6번의 −1은 밭 밖이라 보지 않습니다.',
      cost: '지나갈 때마다 두 곳만 적고 마지막에 한 번 훑으므로 N + M에 비례합니다.',
      python: 'diff = [0] * (n + 2)처럼 끝 다음 칸까지 만들어 두면 범위를 따로 확인하지 않아도 됩니다.',
      c: '배열을 10002칸으로 두어 R+1이 10001일 때도 안전하게 적습니다.',
      traps: [[[1, 3, 4], '시작과 끝이 같은 구간도 한 칸입니다. 줄이는 자리는 끝 칸이 아니라 그 다음 칸입니다.'], [[2], '끝 칸이 밭의 마지막이면 다음 칸이 밭 밖입니다. 배열이 모자라지 않은지 보세요.'], [[5], '칸마다 더하면 1억 번입니다. 바뀌는 두 곳만 적으세요.']],
    },
    python: raw`diff = [0] * (n + 2)
for left, right, seeds in runs:
    diff[left] += seeds
    diff[right + 1] -= seeds  # 끝 다음 칸부터는 뿌리지 않았다
now = 0
field = []
for i in range(1, n + 1):
    now += diff[i]
    field.append(now)
print(*field)`,
    c: { top: 'int diff[10002];', body: raw`for (int i = 0; i < m; i++) {
    diff[runs[i][0]] += runs[i][2];
    diff[runs[i][1] + 1] -= runs[i][2];  // 끝 다음 칸부터는 뿌리지 않았다
}
int now = 0;
for (int i = 1; i <= n; i++) {
    now += diff[i];
    printf("%s%d", i > 1 ? " " : "", now);
}
printf("\n");` },
    js: raw`const diff = Array(n + 2).fill(0);
for (const [left, right, seeds] of runs) {
  diff[left] += seeds;
  diff[right + 1] -= seeds; // 끝 다음 칸부터는 뿌리지 않았다
}
let now = 0;
const field = [];
for (let i = 1; i <= n; i++) {
  now += diff[i];
  field.push(now);
}
console.log(field.join(' '));`,
  },
  {
    id: 'DS-0107', title: '무게가 가장 비슷한 한 쌍', level: '중급', tags: ['투 포인터', '정렬된 배열'],
    statement: '무게가 작은 것부터 놓인 추에서 두 개를 골라 저울에 올립니다. 두 무게의 합이 목표 X와 가장 가까운 합을 구하세요. 똑같이 가까운 합이 둘이면 더 작은 합을 고릅니다.',
    spec: { head: [{ name: 'n', what: '추의 수', low: 2, high: 100000 }, { name: 'x', what: '목표', low: 0, high: 2000000, small: [0, 30] }], lists: [{ name: 'a', count: 'n', what: '무게', low: 1, high: 1000000, small: [1, 15], order: '작은 순서' }] }, shape: 'one',
    output: '고른 두 무게의 합을 출력하세요.',
    samples: [['5 10\n1 3 4 8 9', '10'], ['3 7\n1 5 7', '6']],
    hidden: [
      ['추가 두 개뿐인 경우', '2 0\n5 9', '14'],
      ['목표가 어떤 합보다 큰 경우', '4 100\n1 2 3 4', '7'],
      ['양쪽으로 똑같이 가까운 경우', '4 8\n1 2 5 8', '7'],
      ['같은 무게가 여럿인 경우', '5 12\n6 6 6 6 6', '12'],
      ['작은 추 둘이 답인 경우', '5 4\n1 2 50 60 70', '3'],
      ['가장 많은 추', () => '100000 1000001\n' + repeat(100000, i => (i + 1) * 10), '1000000'],
    ],
    guide: {
      hints: ['가장 가벼운 추와 가장 무거운 추를 먼저 올려 보세요. 합이 목표보다 크면 어느 쪽을 바꿔야 할까요?', '정렬돼 있으므로 합이 크면 무거운 쪽을 한 칸 줄이고, 작으면 가벼운 쪽을 한 칸 늘립니다. 다른 방향은 볼 필요가 없습니다.', '양 끝에서 시작해 두 자리가 만날 때까지 합을 구합니다. 가장 가까운 합을 기억하고, 합이 목표보다 크면 오른쪽을, 아니면 왼쪽을 한 칸 옮깁니다.'],
      method: '합이 목표보다 클 때 가벼운 쪽을 늘리면 더 멀어집니다. 그래서 지금의 무거운 추는 남은 어떤 추와도 더 좋은 답을 만들지 못하고 버릴 수 있습니다. 한 번에 하나씩 버리므로 모든 쌍을 보지 않아도 됩니다.',
      walk: '1 + 9 = 10이 목표와 같습니다. 더 가까울 수 없으므로 답은 10입니다.',
      cost: '한 번에 추 하나를 버리므로 추의 수에 비례합니다.',
      python: '(차이, 합)을 묶어 비교하면 차이가 같을 때 작은 합을 고르는 규칙까지 한 번에 처리됩니다.',
      c: '차이는 abs로 구합니다. 차이가 같을 때는 합을 한 번 더 비교해야 합니다.',
      traps: [[[1, 2, 5], '목표가 모든 합보다 작거나 클 수 있습니다. 목표와 같은 합이 없어도 가장 가까운 합을 내세요.'], [[3], '차이가 같으면 더 작은 합입니다. 나중에 찾은 것으로 바꾸고 있지 않은지 보세요.'], [[4], '무게가 같아도 서로 다른 추라면 함께 고를 수 있습니다. 같은 자리의 추를 두 번 쓰면 안 됩니다.'], [[6], '모든 쌍은 50억 개입니다. 양 끝에서 좁혀 오세요.']],
    },
    python: raw`left, right = 0, n - 1
best = a[0] + a[1]
while left < right:
    total = a[left] + a[right]
    # 차이를 먼저, 같으면 합을 비교한다
    if (abs(total - x), total) < (abs(best - x), best):
        best = total
    if total > x:
        right -= 1
    else:
        left += 1
print(best)`,
    c: raw`int left = 0, right = n - 1;
int best = a[0] + a[1];
while (left < right) {
    int total = a[left] + a[right];
    int gap = abs(total - x), least = abs(best - x);
    if (gap < least || (gap == least && total < best)) {
        best = total;
    }
    if (total > x) {
        right--;
    } else {
        left++;
    }
}
printf("%d\n", best);`,
    js: raw`let left = 0, right = n - 1;
let best = a[0] + a[1];
while (left < right) {
  const total = a[left] + a[right];
  const gap = Math.abs(total - x) - Math.abs(best - x);
  // 차이를 먼저, 같으면 합을 비교한다
  if (gap < 0 || (gap === 0 && total < best)) best = total;
  if (total > x) right--;
  else left++;
}
console.log(best);`,
  },
]);
