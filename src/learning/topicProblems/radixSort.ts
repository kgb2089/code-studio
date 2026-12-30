import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const line = (more: readonly Head[], value: { low: number; high: number | string; small: readonly [number, number] }, what = '값', max = 100000, low = 1): InputSpec =>
  ({ head: [{ name: 'n', what: '값의 수', low, high: max }, ...more], lists: [{ name: 'a', count: 'n', what, ...value }] });
const cPrint = raw`for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`;
/** 자리 하나를 계수 정렬로 맞춘다. 같은 숫자끼리는 온 차례를 지킨다. */
const cRound = raw`int temp[100000];

void one_round(int line[], int n, int place) {
    int start[11] = {0};
    for (int i = 0; i < n; i++) {
        start[line[i] / place % 10 + 1]++;
    }
    for (int digit = 1; digit < 10; digit++) {
        start[digit] += start[digit - 1];
    }
    for (int i = 0; i < n; i++) {
        temp[start[line[i] / place % 10]++] = line[i];
    }
    for (int i = 0; i < n; i++) {
        line[i] = temp[i];
    }
}`;
const pyRound = raw`def one_round(line, place):
    buckets = [[] for _ in range(10)]
    for value in line:
        buckets[value // place % 10].append(value)
    return [value for bucket in buckets for value in bucket]`;
const jsRound = raw`function oneRound(line, place) {
  const buckets = Array.from({ length: 10 }, () => []);
  for (const value of line) buckets[Math.floor(value / place) % 10].push(value);
  return buckets.flat();
}`;

export default topicSet('algo-radix-sort', '기수 정렬', [
  {
    id: 'AL-1701', title: 'K번째 자리의 숫자', level: '입문', tags: ['자릿수', '몫과 나머지'],
    statement: '일의 자리를 첫째 자리, 십의 자리를 둘째 자리로 셉니다. 값마다 K번째 자리의 숫자를 구하세요. 그 자리가 없는 짧은 값은 앞에 0이 있는 것으로 봅니다.',
    spec: line([{ name: 'k', what: '자리', low: 1, high: 9, small: [1, 4] }], { low: 0, high: 999999999, small: [0, 1200] }), shape: 'line', output: '주어진 순서대로 숫자를 공백으로 구분해 출력하세요.',
    samples: [['3 2\n358 720 41', '5 2 4'], ['2 1\n6 90', '6 0']],
    hidden: [
      ['그 자리가 없는 값이 있는 경우', '4 3\n5 42 100 999', '0 0 1 9'],
      ['값이 0인 경우', '2 1\n0 10', '0 0'],
      ['가장 높은 자리까지 있는 경우', '2 9\n987654321 98765432', '9 0'],
      ['가운데 숫자가 0인 경우', '3 2\n101 1001 2010', '0 0 1'],
      ['값이 아주 많은 경우', () => '100000 4\n' + repeat(100000, i => i * 7), () => repeat(100000, i => Math.floor(i * 7 / 1000) % 10)],
    ],
    guide: {
      hints: ['358을 10으로 나눈 몫과 나머지는 각각 얼마인가요?', '오른쪽 자리들을 버린 뒤 마지막 숫자만 보면 됩니다. 버리는 것은 나눗셈의 몫, 보는 것은 나머지입니다.', '10을 K-1번 곱한 수로 값을 나누어 몫을 구합니다. 그 몫을 10으로 나눈 나머지가 답입니다.'],
      method: '기수 정렬은 바퀴마다 이 계산으로 넣을 통을 정합니다. 짧은 값은 몫이 0이 되므로 따로 확인하지 않아도 0번 통으로 갑니다.',
      walk: '358을 10으로 나눈 몫은 35이고 끝 숫자는 5입니다. 720은 72에서 2, 41은 4입니다.',
      cost: '값마다 나눗셈 두 번이면 됩니다.',
      python: '거듭제곱은 별표 두 개로 적습니다.',
      c: '10을 되풀이해 곱해 나눌 수를 먼저 만들어 두세요. pow 함수는 소수를 돌려줍니다.',
      traps: [[[1], '짧은 값은 가장 앞 숫자가 아니라 0입니다. 글자로 바꾸어 뒤에서 세면 이곳에서 틀리기 쉽습니다.'], [[2, 4], '숫자 0도 답입니다. 빼지 말고 적으세요.'], [[3], '아홉째 자리까지 나눌 수가 맞게 커지는지 보세요.'], [[5], '나눌 수는 한 번만 만들면 됩니다.']],
    },
    python: raw`place = 10 ** (k - 1)
print(*[value // place % 10 for value in a])`,
    c: raw`int place = 1;
for (int i = 1; i < k; i++) {
    place *= 10;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i] / place % 10);
}
printf("\n");`,
    js: raw`const place = 10 ** (k - 1);
console.log(a.map(value => Math.floor(value / place) % 10).join(' '));`,
  },
  {
    id: 'AL-1702', title: '끝자리만 보고 모으기', level: '입문', tags: ['통', '들어온 차례'],
    statement: '0번부터 9번까지 통이 열 개 있습니다. 값을 앞에서부터 하나씩 집어 일의 자리 숫자와 번호가 같은 통에 넣습니다. 모두 넣은 뒤 0번 통부터 차례로, 통마다 먼저 넣은 값부터 꺼내 한 줄로 놓습니다. 그 줄을 구하세요.',
    spec: line([], { low: 0, high: 1000000, small: [0, 35] }, '값', 50000), shape: 'line', output: '모은 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5\n42 47 31 7 12', '31 42 12 47 7'], ['3\n19 28 30', '30 28 19']],
    hidden: [
      ['한 통에만 들어가는 경우', '4\n25 5 15 35', '25 5 15 35'],
      ['같은 값이 있는 경우', '5\n3 13 3 0 10', '0 10 3 13 3'],
      ['값이 하나인 경우', '1\n8', '8'],
      ['끝자리가 거꾸로 놓인 경우', '4\n9 18 27 36', '36 27 18 9'],
      ['값이 아주 많은 경우', () => '50000\n' + repeat(50000, i => i), () => repeat(50000, i => (i % 5000) * 10 + Math.floor(i / 5000))],
    ],
    guide: {
      hints: ['42와 12는 같은 통에 들어갑니다. 어느 것이 먼저 나와야 하나요?', '통은 먼저 넣은 것이 먼저 나오는 줄입니다. 통마다 목록을 하나씩 두고 뒤에 붙이면 됩니다.', '빈 목록 열 개를 만들고, 값을 10으로 나눈 나머지 번째 목록의 뒤에 붙입니다. 0번 목록부터 차례로 이어 적습니다.'],
      method: '한 번 모으면 끝자리 순서가 되고, 끝자리가 같은 값끼리는 처음 순서가 남습니다. 이 성질 덕분에 다음 자리를 맞추어도 이번 순서가 깨지지 않습니다.',
      walk: '1번 통에 31, 2번 통에 42와 12, 7번 통에 47과 7이 들어갑니다. 이어 놓으면 31 42 12 47 7입니다.',
      cost: '값을 한 번 넣고 한 번 꺼내므로 값의 수만큼이면 됩니다.',
      python: '목록 열 개는 대괄호 안에서 되풀이해 만듭니다. 곱셈으로 만들면 같은 목록 하나를 함께 쓰게 됩니다.',
      c: '통을 배열로 만들기 어려우면 숫자 0부터 9까지 바꾸며 줄을 열 번 훑어도 됩니다.',
      traps: [[[1, 2], '한 통 안에서 크기 순서로 바꾸지 마세요. 넣은 차례 그대로 꺼냅니다.'], [[3], '값이 들어가지 않은 통은 그냥 지나갑니다.'], [[4], '통은 0번부터 9번까지 작은 번호부터 꺼냅니다.'], [[5], '맨 앞에 끼워 넣거나 맨 앞을 빼는 일을 되풀이하면 느려집니다.']],
    },
    python: raw`buckets = [[] for _ in range(10)]
for value in a:
    buckets[value % 10].append(value)
print(*[value for bucket in buckets for value in bucket])`,
    c: raw`int printed = 0;
for (int digit = 0; digit < 10; digit++) {  // 0번 통부터 꺼낸다
    for (int i = 0; i < n; i++) {
        if (a[i] % 10 == digit) {
            printf("%s%d", printed++ ? " " : "", a[i]);
        }
    }
}
printf("\n");`,
    js: raw`const buckets = Array.from({ length: 10 }, () => []);
for (const value of a) buckets[value % 10].push(value);
console.log(buckets.flat().join(' '));`,
  },
  {
    id: 'AL-1703', title: '값마다 몇 개일까', level: '입문', tags: ['개수표', '계수 정렬'],
    statement: '0부터 M까지의 값이 N개 있습니다. 0부터 M까지 값마다 몇 개씩 있는지 구하세요. 하나도 없는 값은 0입니다.',
    spec: line([{ name: 'm', what: '가장 큰 값', low: 0, high: 1000, small: [0, 6] }], { low: 0, high: 'm', small: [0, 6] }), shape: 'line', output: '0의 개수부터 M의 개수까지 공백으로 구분해 출력하세요.',
    samples: [['6 4\n3 0 4 3 1 3', '1 1 0 3 1'], ['2 1\n1 1', '0 2']],
    hidden: [
      ['가장 큰 값이 줄에 없는 경우', '3 5\n1 2 1', '0 2 1 0 0 0'],
      ['값이 0뿐인 경우', '3 0\n0 0 0', '3'],
      ['값이 하나인 경우', '1 3\n2', '0 0 1 0'],
      ['모두 다른 값인 경우', '4 3\n3 1 0 2', '1 1 1 1'],
      ['값이 아주 많은 경우', () => '100000 1000\n' + repeat(100000, i => i % 1000), () => repeat(1000, () => 100) + ' 0'],
    ],
    guide: {
      hints: ['0부터 4까지 셀 때 칸은 몇 개가 필요한가요?', '값을 그대로 칸 번호로 쓰면 어느 칸을 늘릴지 찾을 필요가 없습니다.', '0으로 채운 칸을 M보다 하나 많게 만듭니다. 값을 하나씩 보며 그 번호의 칸을 하나 늘리고, 모든 칸을 차례로 적습니다.'],
      method: '이 표만 있으면 값끼리 견주지 않고 정렬할 수 있습니다. 0을 그 개수만큼, 1을 그 개수만큼 차례로 적으면 됩니다. 이것이 계수 정렬입니다.',
      walk: '0과 1이 한 개씩, 2는 없고, 3이 세 개, 4가 한 개라서 1 1 0 3 1입니다.',
      cost: '값을 한 번 훑고 칸을 한 번 훑으므로 N과 M을 더한 만큼입니다.',
      python: '리스트에 수를 곱하면 0이 여러 개인 목록을 만들 수 있습니다.',
      c: '배열을 만들며 중괄호에 0을 적으면 모든 칸이 0으로 시작합니다.',
      traps: [[[1], '줄에 있는 가장 큰 값까지가 아니라 M까지 모두 적습니다.'], [[2], '칸은 0번부터 M번까지이므로 M보다 하나 많습니다.'], [[3, 4], '없는 값의 0도, 처음과 끝의 칸도 빠뜨리지 마세요.'], [[5], '값마다 줄을 다시 훑으면 느립니다.']],
    },
    python: raw`count = [0] * (m + 1)
for value in a:
    count[value] += 1
print(*count)`,
    c: raw`int count[1001] = {0};
for (int i = 0; i < n; i++) {
    count[a[i]]++;
}
for (int value = 0; value <= m; value++) {
    printf("%s%d", value ? " " : "", count[value]);
}
printf("\n");`,
    js: raw`const count = Array(m + 1).fill(0);
for (const value of a) count[value]++;
console.log(count.join(' '));`,
  },
  {
    id: 'AL-1704', title: '저마다 갈 자리', level: '기초', tags: ['누적 개수', '안정 정렬'],
    statement: '값을 작은 것부터 한 줄로 정렬합니다. 값이 같으면 먼저 주어진 것이 앞에 섭니다. 주어진 순서대로, 값마다 정렬한 줄의 몇 번째에 서는지 구하세요. 자리는 1번부터 셉니다.',
    spec: line([], { low: 0, high: 1000, small: [0, 5] }, '값', 50000), shape: 'line', output: '값마다 갈 자리를 주어진 순서대로 공백으로 구분해 출력하세요.',
    samples: [['4\n3 0 2 1', '4 1 3 2'], ['3\n10 20 30', '1 2 3']],
    hidden: [
      ['같은 값이 있는 경우', '6\n2 5 2 0 5 2', '2 5 3 1 6 4'],
      ['모두 같은 경우', '4\n7 7 7 7', '1 2 3 4'],
      ['값이 하나인 경우', '1\n1000', '1'],
      ['가장 큰 값과 0이 있는 경우', '3\n1000 0 1000', '2 1 3'],
      ['값이 아주 많은 경우', () => '50000\n' + repeat(50000, i => i % 2), () => repeat(50000, i => i % 2 ? 25000 + (i + 1) / 2 : i / 2 + 1)],
    ],
    guide: {
      hints: ['어떤 값보다 작은 값이 몇 개인지 알면 그 값이 설 첫 자리를 알 수 있나요?', '값마다 개수를 센 다음 앞에서부터 더해 두면, 자기보다 작은 값의 수를 바로 알 수 있습니다.', '개수표를 만들고, 값마다 자기보다 작은 값의 수를 적은 시작표로 바꿉니다. 주어진 순서대로 시작표에 1을 더하며 그 수를 자리로 적습니다.'],
      method: '시작표의 칸을 하나 쓸 때마다 늘려 두면 같은 값이 온 차례대로 다음 자리를 받습니다. 그래서 안정 정렬이 됩니다.',
      walk: '3보다 작은 값이 세 개이므로 3은 4번째입니다. 0은 1번째, 2는 3번째, 1은 2번째입니다.',
      cost: '값을 두 번, 표를 한 번 훑으므로 값의 수에 비례합니다.',
      python: '시작표를 만들 때 지금까지 더한 수를 변수 하나에 담아 두면 됩니다.',
      c: '개수를 한 칸 뒤에 적어 두고 앞에서부터 더하면 시작표가 바로 됩니다.',
      traps: [[[1, 2, 4], '값이 같으면 먼저 온 것이 앞자리입니다. 끝자리부터 나누어 주면 거꾸로 됩니다.'], [[3], '표의 칸이 1,000번까지 있는지 확인하세요.'], [[5], '값마다 자기보다 작은 것을 다시 세면 느립니다.']],
    },
    python: raw`count = [0] * 1001
for value in a:
    count[value] += 1
start, before = [], 0
for amount in count:  # 자기보다 작은 값의 수
    start.append(before)
    before += amount
seats = []
for value in a:
    start[value] += 1
    seats.append(start[value])
print(*seats)`,
    c: raw`int start[1002] = {0};
for (int i = 0; i < n; i++) {
    start[a[i] + 1]++;
}
for (int value = 1; value <= 1000; value++) {
    start[value] += start[value - 1];  // 자기보다 작은 값의 수
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", ++start[a[i]]);
}
printf("\n");`,
    js: raw`const start = Array(1002).fill(0);
for (const value of a) start[value + 1]++;
for (let value = 1; value <= 1000; value++) start[value] += start[value - 1]; // 자기보다 작은 값의 수
console.log(a.map(value => ++start[value]).join(' '));`,
  },
  {
    id: 'AL-1705', title: 'D번째 자리까지 맞춘 줄', level: '기초', tags: ['중간 과정', '자리마다 모으기'],
    statement: '기수 정렬을 일의 자리부터 시작해 D번째 자리까지만 합니다. 한 자리를 맞출 때는 값을 그 자리의 숫자와 번호가 같은 통에 앞에서부터 넣고, 0번 통부터 먼저 넣은 값부터 꺼내 다시 한 줄로 놓습니다. 그 자리가 없는 값은 0번 통입니다. 마지막 줄을 구하세요.',
    spec: line([{ name: 'd', what: '맞출 자릿수', low: 1, high: 7, small: [1, 3] }], { low: 0, high: 9999999, small: [0, 400] }, '값', 50000), shape: 'line', output: '모든 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['4 1\n170 45 92 63', '170 92 63 45'], ['3 2\n12 3 21', '3 12 21']],
    hidden: [
      ['십의 자리가 같은 값이 있는 경우', '5 2\n329 457 355 436 720', '720 329 436 355 457'],
      ['짧은 값이 섞인 경우', '4 3\n802 2 24 66', '2 24 66 802'],
      ['자릿수보다 많이 하는 경우', '3 7\n30 10 20', '10 20 30'],
      ['높은 자리를 아직 보지 않은 경우', '3 2\n901 102 3', '901 102 3'],
      ['값이 아주 많은 경우', () => '50000 5\n' + repeat(50000, i => 49999 - i), () => repeat(50000, i => i)],
    ],
    guide: {
      hints: ['일의 자리로 모은 줄에서 다시 시작하나요, 처음 줄에서 시작하나요?', '앞 바퀴에서 나온 줄이 다음 바퀴의 입력입니다. 바퀴마다 보는 자리만 한 자리씩 올라갑니다.', '자리 값을 1로 두고 D번 되풀이합니다. 통에 넣고 모아 줄을 새로 만든 뒤 자리 값에 10을 곱합니다.'],
      method: 'D번을 마치면 끝 D자리만 떼어 보았을 때 작은 것부터 놓여 있습니다. 그보다 높은 자리는 아직 뒤섞여 있습니다.',
      walk: '일의 자리가 0인 170, 2인 92, 3인 63, 5인 45 차례입니다. 한 자리만 하므로 170 92 63 45입니다.',
      cost: '바퀴마다 값을 한 번 넣고 꺼내므로 D에 N을 곱한 만큼입니다.',
      python: '한 바퀴를 함수로 만들면 자리 값만 바꾸어 부를 수 있습니다.',
      c: '통 대신 숫자마다 개수를 세어 시작 자리를 구하면 배열 하나만 더 있으면 됩니다.',
      traps: [[[1], '마지막 자리만 보지 말고 앞에서 맞춘 순서도 남겨야 합니다.'], [[2], '자리가 없는 값은 0으로 봅니다.'], [[3], '모든 자리를 마친 뒤에는 더 해도 줄이 그대로입니다.'], [[4], 'D자리까지만 한 줄이므로 전체가 정렬되지 않아도 맞습니다.'], [[5], '통에서 앞의 값을 하나씩 빼내며 당기면 느려집니다.']],
    },
    python: { top: pyRound, body: raw`place = 1
for _ in range(d):
    a = one_round(a, place)
    place *= 10
print(*a)` },
    c: { top: cRound, body: raw`int place = 1;
for (int i = 0; i < d; i++) {
    one_round(a, n, place);
    place *= 10;
}
` + cPrint },
    js: { top: jsRound, body: raw`let sorted = a, place = 1;
for (let i = 0; i < d; i++) {
  sorted = oneRound(sorted, place);
  place *= 10;
}
console.log(sorted.join(' '));` },
  },
  {
    id: 'AL-1706', title: '몇 자리째에 정렬될까', level: '기초', tags: ['바퀴 수', '정렬 확인'],
    statement: '기수 정렬은 일의 자리부터 한 자리씩 맞춥니다. 한 자리를 맞출 때는 그 자리의 숫자가 작은 값부터 놓고, 숫자가 같으면 앞에 있던 값을 앞에 놓습니다. 줄이 처음으로 작은 것부터 놓인 모습이 되는 것은 몇 자리를 맞춘 뒤인지 구하세요. 처음부터 그런 모습이면 0입니다.',
    spec: line([], { low: 0, high: 9999999, small: [0, 130] }), shape: 'one', output: '맞춘 자리의 수를 출력하세요.',
    samples: [['3\n21 13 2', '2'], ['4\n1 5 5 12', '0']],
    hidden: [
      ['가장 큰 수의 자릿수보다 일찍 되는 경우', '3\n102 101 100', '1'],
      ['처음에는 정렬되어 있는 경우', '2\n9 10', '0'],
      ['높은 자리까지 가야 하는 경우', '3\n9000000 1 2', '7'],
      ['값이 하나인 경우', '1\n77', '0'],
      ['값이 아주 많은 경우', () => '100000\n' + repeat(100000, i => 199999 - i), '5'],
    ],
    guide: {
      hints: ['예시 1에서 일의 자리만 맞추면 어떤 줄이 되나요?', '한 자리를 맞출 때마다 이웃한 값끼리 견주어 줄이 정렬되었는지 확인합니다.', '맞춘 자리의 수를 0으로 두고, 줄이 정렬되지 않은 동안 다음 자리로 한 바퀴 돌고 하나 늘립니다.'],
      method: '모든 자리를 맞추면 반드시 정렬되므로 언젠가는 끝납니다. 가장 큰 수의 자릿수를 넘지 않습니다.',
      walk: '일의 자리로 모으면 21 2 13이라 아직입니다. 십의 자리로 모으면 2 13 21이 되어 답은 2입니다.',
      cost: '많아야 일곱 바퀴이고, 바퀴마다 줄을 두어 번 훑습니다.',
      python: '정렬한 줄을 한 번만 만들어 두고 같은지 견주어도 됩니다.',
      c: '확인하는 함수를 따로 두면 되풀이하는 조건이 짧아집니다.',
      traps: [[[1], '자릿수를 세는 것만으로는 알 수 없습니다. 바퀴마다 실제로 확인하세요.'], [[2, 4], '한 바퀴도 돌기 전에 먼저 확인해야 합니다. 9와 10은 이미 정렬되어 있습니다.'], [[3], '가운데 자리의 숫자가 모두 0이어도 바퀴로 셉니다.'], [[5], '높은 자리의 숫자가 모두 같으면 그 자리를 맞추기 전에 끝납니다.']],
    },
    python: { top: pyRound, body: raw`goal = sorted(a)
rounds = 0
while a != goal:
    a = one_round(a, 10 ** rounds)
    rounds += 1
print(rounds)` },
    c: { top: cRound + raw`

int is_sorted(int line[], int n) {
    for (int i = 1; i < n; i++) {
        if (line[i - 1] > line[i]) {
            return 0;
        }
    }
    return 1;
}`, body: raw`int rounds = 0;
for (int place = 1; !is_sorted(a, n); place *= 10) {
    one_round(a, n, place);
    rounds++;
}
printf("%d\n", rounds);` },
    js: { top: jsRound, body: raw`let sorted = a, rounds = 0;
while (sorted.some((value, i) => i > 0 && sorted[i - 1] > value)) {
  sorted = oneRound(sorted, 10 ** rounds);
  rounds++;
}
console.log(rounds);` },
  },
  {
    id: 'AL-1707', title: '점수대마다 몇 명', level: '기초', tags: ['누적 개수', '구간 세기'],
    statement: 'N명의 점수와 질문 Q개가 있습니다. 질문마다 점수가 L점 이상 R점 이하인 사람이 몇 명인지 구하세요.',
    spec: {
      head: [{ name: 'n', what: '사람 수', low: 1, high: 100000 }, { name: 'q', what: '질문 수', low: 1, high: 20000, small: [1, 4] }],
      lists: [{ name: 'a', count: 'n', what: '점수', low: 0, high: 1000, small: [0, 9] }, { name: 'asks', count: 'q', what: '질문', cols: [{ what: '낮은 점수 L', low: 0, high: 1000, small: [0, 9] }, { what: '높은 점수 R', low: 0, high: 1000, small: [0, 9] }] }],
      extra: { note: 'L은 R보다 크지 않습니다.', check: ({ lists: { asks } }) => asks.every(([low, high]) => low <= high), fix: ({ lists }) => { for (const row of lists.asks) row.sort((x, y) => x - y); } },
    }, shape: 'lines', output: '질문마다 사람 수를 한 줄에 하나씩 출력하세요.',
    samples: [['5 2\n70 85 90 55 85\n80 90\n0 60', '3\n1'], ['2 1\n10 20\n11 19', '0']],
    hidden: [
      ['낮은 쪽 경계에 사람이 있는 경우', '4 1\n50 50 60 70\n50 60', '3'],
      ['0점과 1000점이 있는 경우', '3 3\n0 1000 500\n0 0\n1000 1000\n0 1000', '1\n1\n3'],
      ['L과 R이 같은 경우', '4 2\n3 3 4 5\n3 3\n6 6', '2\n0'],
      ['사람이 한 명인 경우', '1 2\n42\n0 41\n42 1000', '0\n1'],
      ['사람과 질문이 아주 많은 경우', () => '100000 20000\n' + repeat(100000, i => i % 1000) + '\n' + repeat(20000, i => `${i % 1000} 1000`, '\n'), () => repeat(20000, i => (1000 - i % 1000) * 100, '\n')],
    ],
    guide: {
      hints: ['90점 이하인 사람의 수에서 무엇을 빼면 80점부터 90점까지가 되나요?', '점수마다 개수를 세고, 0점부터 그 점수까지의 사람 수를 미리 더해 두면 질문 하나에 뺄셈 한 번이면 됩니다.', '어떤 점수보다 낮은 사람의 수를 적은 표를 만듭니다. 답은 R보다 하나 높은 점수의 칸에서 L의 칸을 뺀 값입니다.'],
      method: '계수 정렬에서 자리를 정하던 누적 개수표를 그대로 쓰는 문제입니다. 정렬하지 않고도 순서에 대한 질문에 답할 수 있습니다.',
      walk: '80점부터 90점까지는 85, 90, 85로 3명이고, 60점 이하는 55 하나라 1명입니다.',
      cost: '표를 만드는 데 사람 수와 점수의 가짓수만큼, 질문마다 한 번입니다.',
      python: '칸을 점수의 가짓수보다 하나 많게 두면 0점을 따로 다루지 않아도 됩니다.',
      c: '질문마다 답을 바로 출력하면 답을 담을 배열이 필요 없습니다.',
      traps: [[[1, 3], 'L점인 사람도 셉니다. L까지의 수를 빼면 그 사람들이 빠집니다.'], [[2, 4], '0점과 1000점에서 표의 바깥을 보지 않는지 확인하세요.'], [[5], '질문마다 모든 점수를 훑으면 시간이 너무 오래 걸립니다.']],
    },
    python: raw`below = [0] * 1002  # below[s]는 s점보다 낮은 사람의 수
for score in a:
    below[score + 1] += 1
for score in range(1, 1002):
    below[score] += below[score - 1]
for low, high in asks:
    print(below[high + 1] - below[low])`,
    c: raw`int below[1002] = {0};  // below[s]는 s점보다 낮은 사람의 수
for (int i = 0; i < n; i++) {
    below[a[i] + 1]++;
}
for (int score = 1; score <= 1001; score++) {
    below[score] += below[score - 1];
}
for (int i = 0; i < q; i++) {
    printf("%d\n", below[asks[i][1] + 1] - below[asks[i][0]]);
}`,
    js: raw`const below = Array(1002).fill(0); // below[s]는 s점보다 낮은 사람의 수
for (const score of a) below[score + 1]++;
for (let score = 1; score <= 1001; score++) below[score] += below[score - 1];
console.log(asks.map(([low, high]) => below[high + 1] - below[low]).join('\n'));`,
  },
  {
    id: 'AL-1708', title: '오래된 사진부터', level: '중급', tags: ['여러 기준', '안정 정렬'],
    statement: '사진 N장이 1번부터 차례로 있고 저마다 찍은 연도, 월, 일이 적혀 있습니다. 오래된 사진부터 번호를 적으세요. 같은 날 찍은 사진은 번호가 작은 것부터입니다.',
    spec: { head: [{ name: 'n', what: '사진 수', low: 1, high: 50000 }], lists: [{ name: 'days', count: 'n', what: '날짜', cols: [{ what: '연도', low: 1900, high: 2100, small: [2020, 2022] }, { what: '월', low: 1, high: 12, small: [1, 4] }, { what: '일', low: 1, high: 31, small: [1, 5] }] }] }, shape: 'line', output: '사진의 번호를 오래된 것부터 공백으로 구분해 출력하세요.',
    samples: [['4\n2024 5 10\n2023 12 25\n2024 5 3\n2023 1 1', '4 2 3 1'], ['2\n2020 2 2\n2020 2 2', '1 2']],
    hidden: [
      ['연도가 늦고 월이 이른 경우', '3\n2025 1 9\n2024 11 2\n2024 2 20', '3 2 1'],
      ['월은 늦고 일은 이른 경우', '3\n2021 3 1\n2021 2 28\n2021 1 31', '3 2 1'],
      ['같은 날이 떨어져 있는 경우', '4\n2022 7 7\n2021 7 7\n2022 7 7\n2021 7 7', '2 4 1 3'],
      ['사진이 한 장인 경우', '1\n1999 12 31', '1'],
      ['사진이 아주 많은 경우', () => '50000\n' + repeat(50000, i => `${2100 - i % 200} ${i % 12 + 1} ${i % 31 + 1}`, '\n'), () => Array.from({ length: 50000 }, (_, i) => i).sort((x, y) => (2100 - x % 200) - (2100 - y % 200) || x % 12 - y % 12 || x % 31 - y % 31 || x - y).map(i => i + 1).join(' ')],
    ],
    guide: {
      hints: ['연도, 월, 일 가운데 마지막에 맞추어야 하는 것은 무엇인가요?', '수의 자리처럼 생각합니다. 덜 중요한 것부터 맞추고, 같은 것끼리는 앞의 순서를 지키며 다음 기준으로 넘어갑니다.', '번호를 한 줄로 두고 일, 월, 연도 차례로 세 번 안정 정렬합니다. 마지막 줄이 답입니다.'],
      method: '기수 정렬은 자리마다 통의 수가 달라도 됩니다. 일은 31개, 월은 12개, 연도는 201개의 통을 쓴다고 보면 됩니다.',
      walk: '일로 맞추면 4 3 1 2, 월로 맞추면 4 3 1 2, 연도로 맞추면 4 2 3 1이 됩니다.',
      cost: '세 바퀴만 돌면 되므로 사진 수에 비례합니다.',
      python: '기본 정렬은 안정 정렬이라 기준을 바꾸어 세 번 불러도 됩니다. 통으로 직접 해도 결과가 같습니다.',
      c: '번호만 옮기고 날짜 배열은 그대로 두면 옮길 것이 줄어듭니다.',
      traps: [[[1], '연도를 가장 나중에 맞추어야 연도가 가장 중요한 기준이 됩니다.'], [[2], '일을 월보다 먼저 맞추어야 합니다. 순서가 바뀌면 월보다 일이 앞서게 됩니다.'], [[3], '같은 날은 번호 순서로 남아야 합니다. 통에서 먼저 넣은 것부터 꺼내세요.'], [[4, 5], '두 장씩 견주어 바꾸는 느린 정렬은 사진이 많으면 끝나지 않습니다.']],
    },
    python: raw`order = list(range(n))
for part in (2, 1, 0):  # 일, 월, 연도 차례
    buckets = [[] for _ in range(2101)]
    for who in order:
        buckets[days[who][part]].append(who)
    order = [who for bucket in buckets for who in bucket]
print(*[who + 1 for who in order])`,
    c: { top: raw`int order[50000], next[50000];`, body: raw`for (int i = 0; i < n; i++) {
    order[i] = i;
}
for (int part = 2; part >= 0; part--) {  // 일, 월, 연도 차례
    int start[2102] = {0};
    for (int i = 0; i < n; i++) {
        start[days[i][part] + 1]++;
    }
    for (int value = 1; value <= 2100; value++) {
        start[value] += start[value - 1];
    }
    for (int i = 0; i < n; i++) {
        next[start[days[order[i]][part]]++] = order[i];
    }
    for (int i = 0; i < n; i++) {
        order[i] = next[i];
    }
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", order[i] + 1);
}
printf("\n");` },
    js: raw`let order = days.map((_, i) => i);
for (const part of [2, 1, 0]) { // 일, 월, 연도 차례
  const buckets = Array.from({ length: 2101 }, () => []);
  for (const who of order) buckets[days[who][part]].push(who);
  order = buckets.flat();
}
console.log(order.map(who => who + 1).join(' '));`,
  },
  {
    id: 'AL-1709', title: '가장 넓은 빈칸', level: '중급', tags: ['이웃한 값', '큰 수 정렬'],
    statement: '수직선 위에 점이 N개 있습니다. 점을 작은 것부터 놓았을 때 이웃한 두 점의 차이 가운데 가장 큰 것과, 그때 왼쪽에 있는 점을 구하세요. 차이가 같은 곳이 여럿이면 가장 왼쪽입니다. 같은 자리에 점이 여러 개 있을 수 있습니다.',
    spec: line([], { low: 0, high: 1000000000, small: [0, 15] }, '점', 100000, 2), shape: 'line', output: '가장 큰 차이와 왼쪽 점을 공백으로 구분해 출력하세요.',
    samples: [['4\n9 1 4 2', '5 4'], ['2\n8 3', '5 3']],
    hidden: [
      ['같은 차이가 여럿인 경우', '4\n10 4 7 1', '3 1'],
      ['모두 같은 자리인 경우', '3\n6 6 6', '0 6'],
      ['맨 앞이 가장 넓은 경우', '4\n100 0 101 103', '100 0'],
      ['끝에서 끝까지 넓은 경우', '3\n1000000000 0 0', '1000000000 0'],
      ['점이 아주 많은 경우', () => '100000\n' + repeat(100000, i => (100000 - i) * 7 + (i < 40000 ? 50 : 0)), '57 420000'],
    ],
    guide: {
      hints: ['주어진 순서에서 이웃한 점이 정렬한 뒤에도 이웃인가요?', '정렬하고 나면 한 번 훑어서 답을 찾을 수 있습니다. 문제는 점이 많을 때 얼마나 빨리 정렬하느냐입니다.', '자리마다 통에 넣고 모아 정렬한 다음, 왼쪽부터 이웃한 차이를 구합니다. 지금까지의 가장 큰 차이보다 클 때만 답을 바꿉니다.'],
      method: '십억까지의 수는 많아야 열 자리입니다. 점이 십만 개여도 열 바퀴면 정렬되고, 견주어 정렬하는 방법과 시간이 비슷하거나 더 빠릅니다.',
      walk: '정렬하면 1 2 4 9이고 차이는 1, 2, 5입니다. 가장 큰 5의 왼쪽은 4입니다.',
      cost: '자릿수에 점의 수를 곱한 만큼 정렬하고 한 번 더 훑습니다.',
      python: '아무 차이도 찾지 못한 상태를 -1로 두면 차이가 0인 곳도 답이 될 수 있습니다.',
      c: '자리 값을 열 번째 자리까지 곱하면 int에 담긴 수의 끝에 가깝습니다. 십억까지는 담을 수 있으니 그다음 곱셈만 하지 않으면 됩니다.',
      traps: [[[1], '차이가 같으면 먼저 찾은 왼쪽 점을 그대로 둡니다.'], [[2], '차이가 0뿐이면 0과 가장 왼쪽 점을 적습니다.'], [[3, 4], '맨 앞의 두 점 사이도 빠뜨리지 마세요.'], [[5], '점마다 다음 점을 찾으려고 전체를 훑으면 느립니다.']],
    },
    python: raw`a.sort()
best, left = -1, 0
for x, y in zip(a, a[1:]):
    if y - x > best:
        best, left = y - x, x
print(best, left)`,
    c: { top: cRound, body: raw`int place = 1, best = -1, left = 0;
for (int round = 0; round < 10; round++) {
    one_round(a, n, place);
    if (round < 9) {
        place *= 10;  // 십억까지만 곱한다
    }
}
for (int i = 1; i < n; i++) {
    if (a[i] - a[i - 1] > best) {
        best = a[i] - a[i - 1];
        left = a[i - 1];
    }
}
printf("%d %d\n", best, left);` },
    js: { top: jsRound, body: raw`let sorted = a, best = -1, left = 0;
for (let round = 0; round < 10; round++) sorted = oneRound(sorted, 10 ** round);
for (let i = 1; i < n; i++) {
  if (sorted[i] - sorted[i - 1] > best) {
    best = sorted[i] - sorted[i - 1];
    left = sorted[i - 1];
  }
}
console.log(best, left);` },
  },
  {
    id: 'AL-1710', title: '통은 몇 개가 좋을까', level: '중급', tags: ['진법', '가장 적은 일'],
    statement: '수를 꼭 십진수로 나눌 필요는 없습니다. 통을 B개 쓰면 값을 B진수로 적어 한 자리씩 맞춥니다. 한 바퀴에 값 N개를 넣고 통 B개를 살피므로 N+B만큼 일합니다. 바퀴 수는 가장 큰 값 M을 B진수로 적었을 때의 자릿수입니다. B를 2부터 1000까지 고를 수 있을 때 일이 가장 적은 B와 그때의 일을 구하세요. 여러 개면 가장 작은 B입니다.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 1, high: 1000000, small: [1, 60] }, { name: 'm', what: '가장 큰 값', low: 1, high: 1000000000, small: [1, 400] }] }, shape: 'line', output: 'B와 일의 양을 공백으로 구분해 출력하세요.',
    samples: [['1000 9', '10 1010'], ['500 99', '100 600']],
    hidden: [
      ['통이 십의 거듭제곱이 아닌 경우', '1000 255', '256 1256'],
      ['값이 적은 경우', '3 100', '5 24'],
      ['가장 큰 값이 1인 경우', '10 1', '2 12'],
      ['통을 끝까지 늘리지 못하는 경우', '1000000 1000000', '101 3000303'],
      ['값이 아주 많고 큰 경우', '1000000 1000000000', () => { let best = Infinity, base = 0; for (let b = 2; b <= 1000; b++) { let digits = 0; for (let v = 1e9; v > 0; v = Math.floor(v / b)) digits++; const work = digits * (1e6 + b); if (work < best) [best, base] = [work, b]; } return `${base} ${best}`; }],
    ],
    guide: {
      hints: ['통이 10개일 때 99는 몇 바퀴인가요? 100개일 때는요?', '통이 많으면 바퀴는 줄지만 바퀴마다 살필 통이 늘어납니다. B는 천 가지가 안 되므로 모두 해 볼 수 있습니다.', 'B를 2부터 늘려 가며, M을 B로 나눈 몫이 0이 될 때까지 나눈 횟수를 셉니다. 거기에 N과 B를 더한 수를 곱해, 지금까지보다 적을 때만 답을 바꿉니다.'],
      method: '값이 많을수록 통을 늘려 바퀴를 줄이는 쪽이 좋고, 값이 적으면 통을 살피는 일이 아까워집니다.',
      walk: 'M이 9이면 B가 10일 때 한 바퀴로 끝납니다. 일은 1,000과 10을 더한 1010이고, B가 9이면 두 바퀴라 거의 두 배입니다.',
      cost: 'B마다 많아야 서른 번쯤 나누므로 금방 끝납니다.',
      python: '횟수와 B를 묶어 가장 작은 것을 고르면 같은 일일 때 작은 B가 남습니다.',
      c: '나눌 때마다 M이 바뀌므로 다른 변수에 옮겨 담아 나누세요.',
      traps: [[[1, 2], '10, 100, 1000만 해 보지 말고 2부터 1000까지 모두 해 보세요.'], [[3], 'M이 1이어도 한 자리입니다.'], [[4, 5], 'M이 B와 같으면 두 자리입니다. 한 자리로 세지 않는지 보세요.']],
    },
    python: raw`def digits(value, base):
    count = 0
    while value > 0:
        value //= base
        count += 1
    return count
work, base = min((digits(m, b) * (n + b), b) for b in range(2, 1001))
print(base, work)`,
    c: raw`int base = 0, least = 0;
for (int b = 2; b <= 1000; b++) {
    int rounds = 0;
    for (int value = m; value > 0; value /= b) {
        rounds++;
    }
    int work = rounds * (n + b);
    if (base == 0 || work < least) {
        base = b;
        least = work;
    }
}
printf("%d %d\n", base, least);`,
    js: raw`let base = 0, least = Infinity;
for (let b = 2; b <= 1000; b++) {
  let rounds = 0;
  for (let value = m; value > 0; value = Math.floor(value / b)) rounds++;
  const work = rounds * (n + b);
  if (work < least) [base, least] = [b, work];
}
console.log(base, least);`,
  },
]);
