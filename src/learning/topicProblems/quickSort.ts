import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const plain = (max: number, more: readonly Head[] = [], small: readonly [number, number] = [1, 7], high = 10000): InputSpec =>
  ({ head: [{ name: 'n', what: '값의 수', low: 1, high: max }, ...more], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high, small }] });
const cPrint = raw`for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`;
const cSwap = raw`void swap(int one, int other) {
    int value = a[one];
    a[one] = a[other];
    a[other] = value;
}`;

export default topicSet('algo-quick-sort', '퀵 정렬', [
  {
    id: 'AL-0701', title: '기준 앞과 뒤로 줄 나누기', level: '입문', tags: ['기준 고르기', '세 무리'],
    statement: '맨 앞의 값을 기준으로 정합니다. 기준보다 작은 값, 기준과 같은 값, 기준보다 큰 값의 순서로 줄을 다시 놓습니다. 같은 무리 안에서는 처음 줄의 순서를 지킵니다.',
    spec: plain(50000), shape: 'line', output: '다시 놓은 줄을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6\n5 8 2 9 1 7', '2 1 5 8 9 7'], ['2\n3 1', '1 3']],
    hidden: [
      ['기준과 같은 값이 더 있는 경우', '6\n4 9 4 1 4 7', '1 4 4 4 9 7'],
      ['기준이 가장 작은 경우', '4\n1 3 2 5', '1 3 2 5'],
      ['기준이 가장 큰 경우', '4\n9 3 8 5', '3 8 5 9'],
      ['값이 하나인 경우', '1\n6', '6'],
      ['값이 아주 많은 경우', () => '50000\n' + repeat(50000, i => i % 2 ? 1 : 2), () => repeat(50000, i => i < 25000 ? 1 : 2)],
    ],
    guide: {
      hints: ['예시 1에서 5보다 작은 값은 무엇인가요? 처음 줄에서 어떤 순서로 나오나요?', '값마다 기준과 한 번만 견주면 어느 무리인지 정해집니다.', '세 목록을 비워 두고 값을 차례로 봅니다. 기준보다 작으면 첫째, 같으면 둘째, 크면 셋째 목록에 넣습니다. 마지막에 세 목록을 이어서 출력합니다.'],
      method: '한 번 나누고 나면 기준과 같은 값들은 마지막 자리에 놓입니다. 남은 두 무리를 같은 방법으로 풀면 전체가 정렬됩니다.',
      walk: '기준은 5입니다. 작은 값은 2 1, 큰 값은 8 9 7이므로 2 1 5 8 9 7이 됩니다.',
      cost: '값마다 많아야 두 번 견주므로 값의 수만큼입니다.',
      python: '조건을 넣은 리스트 만들기 세 번이면 됩니다. 조건마다 처음 순서가 지켜집니다.',
      c: '줄을 세 번 훑으며 무리마다 출력하면 배열을 더 만들지 않아도 됩니다.',
      traps: [[[1], '기준과 같은 값을 큰 무리에 섞으면 안 됩니다. 가운데에 모으세요.'], [[2, 3], '한쪽 무리가 비어 있어도 됩니다.'], [[4], '값이 하나면 기준만 그대로 출력합니다.'], [[5], '값을 하나 옮길 때마다 나머지를 밀면 느립니다.']],
    },
    python: raw`pivot = a[0]
small = [value for value in a if value < pivot]
same = [value for value in a if value == pivot]
large = [value for value in a if value > pivot]
print(*small, *same, *large)`,
    c: raw`int pivot = a[0], count = 0;
for (int group = -1; group <= 1; group++) {  // 작은 값, 같은 값, 큰 값
    for (int i = 0; i < n; i++) {
        if ((a[i] > pivot) - (a[i] < pivot) == group) {
            printf("%s%d", count++ ? " " : "", a[i]);
        }
    }
}
printf("\n");`,
    js: raw`const [pivot] = a;
const small = a.filter(value => value < pivot);
const same = a.filter(value => value === pivot);
const large = a.filter(value => value > pivot);
console.log([...small, ...same, ...large].join(' '));`,
  },
  {
    id: 'AL-0702', title: '정렬하지 않고 아는 자리', level: '입문', tags: ['기준의 자리', '세기'],
    statement: '작은 것부터 늘어놓는다면 값 X는 몇 번째부터 몇 번째까지 놓이나요? 줄을 정렬하지 말고 한 번만 훑어 구하세요. X는 줄에 적어도 하나 있습니다.',
    spec: { ...plain(100000, [{ name: 'x', what: '찾는 값', low: 1, high: 10000 }]), extra: { note: 'X는 주어지는 값 가운데 하나입니다.', check: ({ head, lists }) => lists.a[0].includes(head.x), fix: ({ head, lists }, { int }) => { head.x = lists.a[0][int(0, head.n - 1)]; } } }, shape: 'line',
    output: '처음 자리와 마지막 자리를 공백으로 구분해 출력하세요. 자리는 1부터 셉니다.',
    samples: [['5 6\n9 6 2 7 4', '3 3'], ['1 5\n5', '1 1']],
    hidden: [
      ['같은 값이 여럿인 경우', '6 4\n4 1 4 9 4 2', '3 5'],
      ['가장 작은 값인 경우', '4 1\n3 1 2 1', '1 2'],
      ['가장 큰 값인 경우', '4 8\n8 5 8 6', '3 4'],
      ['모두 같은 값인 경우', '3 7\n7 7 7', '1 3'],
      ['값이 아주 많은 경우', () => '100000 5000\n' + repeat(100000, i => i % 10000 + 1), '49991 50000'],
    ],
    guide: {
      hints: ['6보다 작은 값이 두 개라면 6은 몇 번째에 놓이나요?', '작은 값의 순서는 몰라도 됩니다. 몇 개인지만 알면 자리가 정해집니다.', 'X보다 작은 값의 수와 X와 같은 값의 수를 셉니다. 처음 자리는 작은 값의 수에 1을 더한 것이고, 마지막 자리는 두 수를 더한 것입니다.'],
      method: '퀵 정렬에서 기준이 한 번에 제자리를 찾는 까닭입니다. 작은 값이 모두 앞에 오기만 하면 기준의 자리는 더 바뀌지 않습니다.',
      walk: '6보다 작은 값은 2와 4입니다. 6은 하나뿐이므로 처음과 마지막 자리가 모두 3입니다.',
      cost: '한 번만 훑으므로 값의 수만큼입니다.',
      python: 'count로 같은 값의 수를 셀 수 있습니다. 작은 값은 조건을 넣은 합으로 셉니다.',
      c: '비교한 결과가 1이나 0이므로 그대로 더하면 수가 됩니다.',
      traps: [[[1, 4], '같은 값이 여럿이면 마지막 자리가 처음 자리와 다릅니다.'], [[2], '작은 값이 없으면 처음 자리는 1입니다.'], [[3], '큰 값의 수는 자리에 영향을 주지 않습니다.'], [[5], '느린 정렬을 하면 시간이 모자랄 수 있습니다.']],
    },
    python: raw`small = sum(value < x for value in a)
print(small + 1, small + a.count(x))`,
    c: raw`int small = 0, same = 0;
for (int i = 0; i < n; i++) {
    small += a[i] < x;
    same += a[i] == x;
}
printf("%d %d\n", small + 1, small + same);`,
    js: raw`let small = 0, same = 0;
for (const value of a) {
  if (value < x) small++;
  else if (value === x) same++;
}
console.log(small + 1, small + same);`,
  },
  {
    id: 'AL-0703', title: '맨 뒤를 기준으로 한 번 나누기', level: '입문', tags: ['제자리 분할', '경계'],
    statement: '맨 뒤의 값을 기준으로 정합니다. 경계를 첫 자리에 두고 앞에서부터 마지막 바로 앞까지 차례로 봅니다. 기준보다 작은 값을 만나면 경계 자리의 값과 바꾸고 경계를 한 칸 뒤로 옮깁니다. 다 보면 기준을 경계 자리의 값과 바꿉니다. 끝난 뒤의 줄을 구하세요.',
    spec: plain(50000), shape: 'line', output: '끝난 뒤의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5\n2 1 7 3 4', '2 1 3 4 7'], ['2\n1 2', '1 2']],
    hidden: [
      ['큰 값의 순서가 바뀌는 경우', '6\n9 8 1 2 7 5', '1 2 5 8 7 9'],
      ['기준이 가장 작은 경우', '4\n4 3 2 1', '1 3 2 4'],
      ['기준과 같은 값이 있는 경우', '5\n3 5 3 1 3', '1 3 3 3 5'],
      ['값이 하나인 경우', '1\n9', '9'],
      ['값이 아주 많은 경우', () => '50000\n' + repeat(50000, i => i < 49999 ? 10000 - i % 2 : 10000), () => repeat(50000, i => i < 24999 ? 9999 : 10000)],
    ],
    guide: {
      hints: ['예시 1에서 3을 만났을 때 경계는 몇 번째 자리에 있나요?', '경계 앞에는 언제나 기준보다 작은 값만 있습니다. 경계는 작은 값이 들어올 다음 자리입니다.', '경계를 0번으로 두고 마지막 바로 앞까지 봅니다. 작은 값이면 경계의 값과 바꾸고 경계를 늘립니다. 끝나면 마지막 값과 경계의 값을 바꿉니다.'],
      method: '새 배열을 만들지 않고 교환만으로 줄을 둘로 나눕니다. 대신 큰 값들끼리의 처음 순서는 지켜지지 않습니다.',
      walk: '기준은 4입니다. 2와 1은 제자리, 3은 7과 바꾸어 2 1 3 7 4가 됩니다. 기준을 7과 바꾸면 2 1 3 4 7입니다.',
      cost: '한 번 훑으므로 값의 수만큼이고, 자리를 더 쓰지 않습니다.',
      python: '두 자리의 값을 한 줄에서 바꿀 수 있습니다.',
      c: '바꾸는 일이 두 번 나오므로 함수로 만들면 편합니다.',
      traps: [[[1], '큰 무리의 순서를 처음대로 두면 답과 다릅니다. 정해진 대로 바꾸세요.'], [[2], '작은 값이 하나도 없으면 기준이 맨 앞으로 갑니다.'], [[3], '기준과 같은 값은 작은 값이 아닙니다.'], [[4], '값이 하나면 자기 자신과 바꾸는 셈입니다.'], [[5], '훑는 범위에 기준 자신이 들어가지 않게 하세요.']],
    },
    python: raw`pivot = a[-1]
edge = 0  # 작은 값이 들어올 자리
for i in range(n - 1):
    if a[i] < pivot:
        a[edge], a[i] = a[i], a[edge]
        edge += 1
a[edge], a[n - 1] = a[n - 1], a[edge]
print(*a)`,
    c: { top: cSwap, body: raw`int pivot = a[n - 1], edge = 0;  // 작은 값이 들어올 자리
for (int i = 0; i < n - 1; i++) {
    if (a[i] < pivot) {
        swap(edge++, i);
    }
}
swap(edge, n - 1);
` + cPrint },
    js: raw`const pivot = a[n - 1];
let edge = 0; // 작은 값이 들어올 자리
for (let i = 0; i < n - 1; i++) {
  if (a[i] < pivot) {
    [a[edge], a[i]] = [a[i], a[edge]];
    edge++;
  }
}
[a[edge], a[n - 1]] = [a[n - 1], a[edge]];
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0704', title: '양쪽에서 다가오며 나누기', level: '기초', tags: ['두 포인터', '호어 분할'],
    statement: '맨 앞의 값을 기준으로 정합니다. 왼손은 둘째 자리, 오른손은 마지막 자리에서 시작합니다. 왼손은 기준보다 작은 값을 지나 뒤로, 오른손은 기준보다 큰 값을 지나 앞으로 갑니다. 둘이 멈췄을 때 왼손이 오른손보다 뒤에 있으면 끝냅니다. 아니면 두 값을 바꾸고 두 손을 한 칸씩 안쪽으로 옮긴 뒤 되풀이합니다. 끝나면 기준을 오른손 자리의 값과 바꿉니다.',
    spec: plain(50000), shape: 'line', output: '끝난 뒤의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6\n5 8 2 9 1 7', '2 1 5 9 8 7'], ['2\n1 2', '1 2']],
    hidden: [
      ['기준과 같은 값에서 멈추는 경우', '6\n4 4 1 9 4 2', '4 2 1 4 9 4'],
      ['왼손이 끝까지 가는 경우', '4\n9 1 2 3', '3 1 2 9'],
      ['모두 같은 값인 경우', '5\n6 6 6 6 6', '6 6 6 6 6'],
      ['값이 하나인 경우', '1\n2', '2'],
      ['여러 번 바꾸는 경우', '7\n5 9 8 7 1 2 3', '1 3 2 5 7 8 9'],
      ['값이 아주 많은 경우', () => '50000\n5000 ' + repeat(49999, i => i < 25000 ? 5001 : 4999), () => '4999 ' + repeat(24998, () => 4999) + ' 5000 ' + repeat(25000, () => 5001)],
    ],
    guide: {
      hints: ['예시 1에서 두 손이 처음 멈추는 값은 무엇과 무엇인가요?', '왼손이 멈춘 값은 뒤로 가야 하고, 오른손이 멈춘 값은 앞으로 와야 합니다. 둘을 바꾸면 한 번에 둘 다 해결됩니다.', '왼손은 줄의 끝을 넘지 않는 동안 작은 값을 지납니다. 오른손은 큰 값을 지납니다. 엇갈렸는지 확인하고, 아니면 바꾼 뒤 두 손을 모두 옮깁니다. 마지막에 기준을 오른손 자리로 보냅니다.'],
      method: '두 값을 한 번에 제 쪽으로 보내므로 바꾸는 횟수가 적습니다. 같은 값에서도 멈추기 때문에 같은 값이 많아도 두 쪽이 고르게 나누어집니다.',
      walk: '8과 1을 바꾸어 5 1 2 9 8 7이 됩니다. 다음에는 왼손이 9, 오른손이 2에서 엇갈립니다. 5와 2를 바꾸면 2 1 5 9 8 7입니다.',
      cost: '두 손이 지나는 칸을 더하면 값의 수만큼입니다.',
      python: '왼손이 리스트의 끝을 넘지 않는지 먼저 확인하는 조건을 앞에 두세요.',
      c: '오른손은 맨 앞의 기준에서 반드시 멈추므로 따로 확인하지 않아도 됩니다.',
      traps: [[[1, 3], '기준과 같은 값에서도 멈춥니다. 지나쳐 버리면 답이 달라집니다.'], [[2], '왼손이 줄 밖의 값을 읽지 않게 하세요.'], [[4], '값이 하나면 바로 끝납니다.'], [[5], '한 번 바꾼 뒤 두 손을 모두 안쪽으로 옮겼는지 보세요.'], [[6], '바꿀 때마다 처음부터 다시 훑으면 느립니다.']],
    },
    python: raw`pivot = a[0]
left, right = 1, n - 1
while True:
    while left < n and a[left] < pivot:
        left += 1
    while a[right] > pivot:
        right -= 1
    if left > right:
        break
    a[left], a[right] = a[right], a[left]
    left += 1
    right -= 1
a[0], a[right] = a[right], a[0]
print(*a)`,
    c: { top: cSwap, body: raw`int pivot = a[0], left = 1, right = n - 1;
while (1) {
    while (left < n && a[left] < pivot) {
        left++;
    }
    while (a[right] > pivot) {
        right--;
    }
    if (left > right) {
        break;
    }
    swap(left++, right--);
}
swap(0, right);
` + cPrint },
    js: raw`const [pivot] = a;
let left = 1, right = n - 1;
while (true) {
  while (left < n && a[left] < pivot) left++;
  while (a[right] > pivot) right--;
  if (left > right) break;
  [a[left], a[right]] = [a[right], a[left]];
  left++;
  right--;
}
[a[0], a[right]] = [a[right], a[0]];
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0705', title: '견준 횟수와 나눈 깊이', level: '기초', tags: ['비교 횟수', '나쁜 기준'],
    statement: '줄의 맨 앞을 기준으로 정하고 나머지 값을 모두 기준과 한 번씩 견줍니다. 기준보다 작은 값은 앞쪽 줄, 나머지는 뒤쪽 줄로 처음 순서를 지켜 나눕니다. 두 줄도 같은 방법으로 나눕니다. 값이 하나 이하인 줄은 나누지 않습니다. 견준 횟수의 합과, 처음 줄을 1층으로 셀 때 나눈 줄 가운데 가장 깊은 층을 구하세요.',
    spec: plain(1000), shape: 'line', output: '견준 횟수와 가장 깊은 층을 공백으로 구분해 출력하세요. 한 번도 나누지 않았으면 층은 0입니다.',
    samples: [['7\n4 2 6 1 3 5 7', '10 2'], ['1\n8', '0 0']],
    hidden: [
      ['이미 정렬된 경우', '5\n1 2 3 4 5', '10 4'],
      ['같은 값이 많은 경우', '5\n3 3 3 3 3', '10 4'],
      ['같은 값과 작은 값이 섞인 경우', '6\n4 4 1 4 2 5', '9 3'],
      ['값이 두 개인 경우', '2\n2 1', '1 1'],
      ['정렬된 값이 많은 경우', () => '1000\n' + repeat(1000, i => i + 1), '499500 999'],
    ],
    guide: {
      hints: ['값이 일곱 개인 줄을 한 번 나눌 때는 몇 번 견주나요?', '줄의 길이보다 하나 적은 수를 더하고, 나누어진 두 줄에서 같은 일을 합니다.', '나눌 줄과 층을 목록에 담아 둡니다. 하나를 꺼내 길이가 2 이상이면 횟수를 더하고 층을 견줍니다. 앞쪽 줄과 뒤쪽 줄을 한 층 깊게 다시 담습니다.'],
      method: '기준이 가운데 값이면 반씩 나뉘어 층이 적습니다. 가장 작은 값이면 하나씩만 줄어 층이 N에 가까워집니다. 퀵 정렬이 느려지는 때가 바로 이때입니다.',
      walk: '1층에서 6번, 2층의 두 줄에서 2번씩 견주어 모두 10번입니다. 남은 줄은 값이 하나씩이라 2층에서 끝납니다.',
      cost: '고르게 나뉘면 N에 로그 N을 곱한 만큼, 한쪽으로 쏠리면 N의 제곱을 반으로 나눈 만큼입니다.',
      python: '정렬된 줄에서는 재귀가 1,000번 가까이 깊어집니다. 목록에 담아 두고 꺼내는 방법이 안전합니다.',
      c: '새 배열에 앞쪽과 뒤쪽을 차례로 옮긴 뒤 다시 복사하면 순서가 지켜집니다.',
      traps: [[[1, 5], '정렬된 줄이 가장 느립니다. 깊이를 감당하는지 보세요.'], [[2, 3], '기준과 같은 값은 뒤쪽 줄로 갑니다.'], [[4], '값이 두 개면 한 번만 견줍니다.']],
    },
    python: raw`count = deepest = 0
todo = [(a, 1)]  # 나눌 줄과 그 층
while todo:
    line, floor = todo.pop()
    if len(line) < 2:
        continue
    count += len(line) - 1
    deepest = max(deepest, floor)
    pivot, rest = line[0], line[1:]
    todo.append(([value for value in rest if value < pivot], floor + 1))
    todo.append(([value for value in rest if value >= pivot], floor + 1))
print(count, deepest)`,
    c: { top: raw`int count = 0, deepest = 0, moved[1000];

void divide(int start, int end, int level) {
    if (end - start < 2) {
        return;
    }
    count += end - start - 1;
    if (level > deepest) {
        deepest = level;
    }
    int pivot = a[start], at = start;
    for (int i = start + 1; i < end; i++) {
        if (a[i] < pivot) {
            moved[at++] = a[i];
        }
    }
    int middle = at;
    moved[at++] = pivot;
    for (int i = start + 1; i < end; i++) {
        if (a[i] >= pivot) {
            moved[at++] = a[i];
        }
    }
    for (int i = start; i < end; i++) {
        a[i] = moved[i];
    }
    divide(start, middle, level + 1);
    divide(middle + 1, end, level + 1);
}`, body: raw`divide(0, n, 1);
printf("%d %d\n", count, deepest);` },
    js: raw`let count = 0, deepest = 0;
const todo = [[a, 1]]; // 나눌 줄과 그 층
while (todo.length > 0) {
  const [line, floor] = todo.pop();
  if (line.length < 2) continue;
  count += line.length - 1;
  deepest = Math.max(deepest, floor);
  const [pivot, ...rest] = line;
  todo.push([rest.filter(value => value < pivot), floor + 1]);
  todo.push([rest.filter(value => value >= pivot), floor + 1]);
}
console.log(count, deepest);`,
  },
  {
    id: 'AL-0706', title: '필요한 쪽만 나누어 찾기', level: '기초', tags: ['퀵 선택', 'K번째 값'],
    statement: '작은 것부터 세어 K번째인 값을 찾습니다. 남은 줄의 맨 앞을 기준으로 정하고, 작은 값, 같은 값, 큰 값의 세 무리로 처음 순서를 지켜 나눕니다. K번째가 같은 값의 무리에 있으면 멈추고, 아니면 K번째가 있는 무리만 남겨 되풀이합니다. 찾은 값과 나눈 횟수를 구하세요.',
    spec: plain(50000, [{ name: 'k', what: '찾는 순서', low: 1, high: 'n' }]), shape: 'line', output: '찾은 값과 나눈 횟수를 공백으로 구분해 출력하세요.',
    samples: [['6 1\n5 8 2 9 1 7', '1 3'], ['1 1\n4', '4 1']],
    hidden: [
      ['첫 기준이 답인 경우', '5 3\n6 9 1 8 2', '6 1'],
      ['같은 값의 무리에 있는 경우', '6 4\n3 7 3 1 3 9', '3 1'],
      ['가장 큰 값을 찾는 경우', '5 5\n2 4 3 5 1', '5 3'],
      ['정렬된 줄에서 찾는 경우', '6 6\n1 2 3 4 5 6', '6 6'],
      ['값이 아주 많은 경우', () => '50000 10000\n' + repeat(50000, i => i * 7919 % 10007 % 10000 + 1), () => { const all = Array.from({ length: 50000 }, (_, i) => i * 7919 % 10007 % 10000 + 1); let line = all, k = 10000, rounds = 0; for (;;) { rounds++; const pivot = line[0], small = line.filter(v => v < pivot), same = line.filter(v => v === pivot).length; if (k <= small.length) line = small; else if (k <= small.length + same) return `${pivot} ${rounds}`; else { k -= small.length + same; line = line.filter(v => v > pivot); } } }],
    ],
    guide: {
      hints: ['작은 값이 두 개일 때 2번째 값은 어느 무리에 있나요?', '세 무리의 크기만 알면 K번째가 어디에 있는지 바로 알 수 있습니다. 나머지 무리는 버려도 됩니다.', '무리를 나눌 때마다 횟수를 늘립니다. K가 작은 무리의 크기 이하면 작은 무리를 남깁니다. 같은 값까지 더한 크기 이하면 기준이 답입니다. 아니면 K에서 그만큼 빼고 큰 무리를 남깁니다.'],
      method: '퀵 정렬은 두 쪽을 모두 풀지만 여기서는 한 쪽만 풉니다. 고르게 나뉘면 남는 줄이 절반씩 줄어 전체가 N의 두 배쯤이면 끝납니다.',
      walk: '기준 5로 나누어 2 1을 남기고, 기준 2로 나누어 1을 남깁니다. 1을 기준으로 나누면 답이 나오므로 3번 나누었습니다.',
      cost: '고르게 나뉘면 N에 비례하고, 쏠리면 N의 제곱까지 늘어납니다.',
      python: '줄을 새로 만들어 가면 자리 번호를 다루지 않아도 됩니다.',
      c: '작은 값이나 큰 값만 남길 때는 같은 배열의 앞에서부터 다시 채우면 됩니다.',
      traps: [[[1, 2], 'K번째가 기준과 같은 무리에 있으면 바로 멈춥니다. 하나가 남을 때까지 나누지 마세요.'], [[3, 4], '큰 무리를 남길 때 K를 줄이는 것을 잊지 마세요.'], [[5], '남은 무리만 훑고 있는지 확인하세요.']],
    },
    python: raw`rounds = 0
while True:
    rounds += 1
    pivot = a[0]
    small = [value for value in a if value < pivot]
    same = a.count(pivot)
    if k <= len(small):
        a = small
    elif k <= len(small) + same:
        break
    else:
        k -= len(small) + same
        a = [value for value in a if value > pivot]
print(pivot, rounds)`,
    c: raw`int rounds = 0, pivot;
while (1) {
    int small = 0, same = 0, left = 0;
    rounds++;
    pivot = a[0];
    for (int i = 0; i < n; i++) {
        small += a[i] < pivot;
        same += a[i] == pivot;
    }
    if (k > small && k <= small + same) {
        break;
    }
    int keepSmall = k <= small;
    if (!keepSmall) {
        k -= small + same;
    }
    for (int i = 0; i < n; i++) {
        if (keepSmall ? a[i] < pivot : a[i] > pivot) {
            a[left++] = a[i];  // 필요한 무리만 남긴다
        }
    }
    n = left;
}
printf("%d %d\n", pivot, rounds);`,
    js: raw`let line = a, want = k;
let rounds = 0;
while (true) {
  rounds++;
  const [pivot] = line;
  const small = line.filter(value => value < pivot);
  const same = line.filter(value => value === pivot).length;
  if (want <= small.length) {
    line = small;
  } else if (want <= small.length + same) {
    console.log(pivot, rounds);
    break;
  } else {
    want -= small.length + same;
    line = line.filter(value => value > pivot);
  }
}`,
  },
  {
    id: 'AL-0707', title: '세 가지 색 공 정리', level: '기초', tags: ['세 갈래 나누기', '가장 적은 교환'],
    statement: '1번, 2번, 3번 색의 공이 한 줄로 놓여 있습니다. 한 번에 아무 두 공의 자리를 서로 바꿀 수 있습니다. 1번 색, 2번 색, 3번 색의 순서로 모이게 하려면 적어도 몇 번 바꾸어야 하나요?',
    spec: { head: [{ name: 'n', what: '공의 수', low: 1, high: 100000, small: [2, 9] }], lists: [{ name: 'a', count: 'n', what: '색', low: 1, high: 3 }] }, shape: 'one', output: '바꾸는 가장 적은 횟수를 출력하세요.',
    samples: [['5\n2 1 3 2 3', '2'], ['3\n1 2 3', '0']],
    hidden: [
      ['세 색이 돌아가며 놓인 경우', '3\n2 3 1', '2'],
      ['두 색만 서로 바뀐 경우', '4\n3 3 1 1', '2'],
      ['두 가지가 섞인 경우', '6\n3 1 2 3 2 1', '2'],
      ['한 색뿐인 경우', '4\n2 2 2 2', '0'],
      ['공이 아주 많은 경우', () => '99999\n' + repeat(99999, i => (Math.floor(i / 33333) + 1) % 3 + 1), '66666'],
    ],
    guide: {
      hints: ['1번 색이 세 개라면 앞의 세 자리에는 어떤 색이 있어야 하나요?', '색마다 자리의 구역이 정해집니다. 1번 구역에 있는 2번 공과 2번 구역에 있는 1번 공은 한 번에 함께 해결됩니다.', '구역마다 어떤 색이 몇 개 있는지 셉니다. 두 구역이 서로 맞바꿀 수 있는 만큼 먼저 바꿉니다. 남은 어긋난 공은 세 개씩 물려 있으므로 세 개마다 두 번 바꿉니다.'],
      method: '한 번 바꾸어 두 공이 함께 제자리에 가는 것이 가장 좋습니다. 그런 짝이 없어지면 남은 공은 세 구역을 도는 모양뿐입니다.',
      walk: '앞의 1칸이 1번 구역, 다음 2칸이 2번 구역입니다. 2번 공과 1번 공을 바꾸면 1 2 3 2 3이고, 3번 공과 2번 공을 바꾸어 모두 2번입니다.',
      cost: '한 번 훑어 세면 되므로 공의 수만큼입니다.',
      python: '구역의 경계는 색마다의 개수로 정합니다. 두 겹의 표에 세면 편합니다.',
      c: '3칸씩 두 겹의 배열에 구역과 색별로 셉니다.',
      traps: [[[1, 3], '제자리가 아닌 공의 수를 반으로 나누면 안 됩니다. 셋이 물려 있으면 두 번 바꾸어야 합니다.'], [[2], '서로 맞바꿀 수 있으면 두 공에 한 번이면 됩니다.'], [[4], '한 색뿐이면 다른 색의 구역은 비어 있습니다.'], [[5], '공을 실제로 옮겨 보지 않아도 세기만으로 답이 나옵니다.']],
    },
    python: raw`goal = sorted(a)
wrong = [[0] * 4 for _ in range(4)]  # wrong[구역][색]
for zone, color in zip(goal, a):
    if zone != color:
        wrong[zone][color] += 1
swaps = left = 0
for one, other in ((1, 2), (1, 3), (2, 3)):
    both = min(wrong[one][other], wrong[other][one])
    swaps += both
    left += wrong[one][other] + wrong[other][one] - 2 * both
print(swaps + left // 3 * 2)`,
    c: raw`int size[4] = {0}, wrong[4][4] = {{0}};  // wrong[구역][색]
for (int i = 0; i < n; i++) {
    size[a[i]]++;
}
for (int i = 0; i < n; i++) {
    int zone = i < size[1] ? 1 : i < size[1] + size[2] ? 2 : 3;
    if (zone != a[i]) {
        wrong[zone][a[i]]++;
    }
}
int swaps = 0, left = 0;
for (int one = 1; one <= 3; one++) {
    for (int other = one + 1; other <= 3; other++) {
        int here = wrong[one][other], there = wrong[other][one];
        int both = here < there ? here : there;
        swaps += both;
        left += here + there - 2 * both;
    }
}
printf("%d\n", swaps + left / 3 * 2);`,
    js: raw`const goal = [...a].sort((x, y) => x - y);
const wrong = Array.from({ length: 4 }, () => Array(4).fill(0)); // wrong[구역][색]
for (let i = 0; i < n; i++) {
  if (goal[i] !== a[i]) wrong[goal[i]][a[i]]++;
}
let swaps = 0, left = 0;
for (const [one, other] of [[1, 2], [1, 3], [2, 3]]) {
  const both = Math.min(wrong[one][other], wrong[other][one]);
  swaps += both; // 한 번에 둘 다 제자리로 간다
  left += wrong[one][other] + wrong[other][one] - 2 * both;
}
console.log(swaps + (left / 3) * 2); // 남은 것은 셋씩 돌아가며 어긋나 있다`,
  },
  {
    id: 'AL-0708', title: '가벼운 가방을 한곳에', level: '중급', tags: ['무리 짓기', '고정 길이 구간'],
    statement: '가방 N개가 한 줄로 놓여 있습니다. 무게가 X 이하인 가방이 모두 이어진 자리에 오게 하려고 합니다. 한 번에 아무 두 가방의 자리를 서로 바꿀 수 있습니다. 모이는 곳은 줄의 어디라도 됩니다. 적어도 몇 번 바꾸어야 하나요?',
    spec: { head: [{ name: 'n', what: '가방 수', low: 1, high: 100000, small: [3, 9] }, { name: 'x', what: '기준 무게', low: 1, high: 10000, small: [3, 6] }], lists: [{ name: 'a', count: 'n', what: '무게', low: 1, high: 10000, small: [1, 9] }] }, shape: 'one', output: '바꾸는 가장 적은 횟수를 출력하세요. X 이하인 가방이 없으면 0입니다.',
    samples: [['6 5\n3 9 4 2 8 7', '1'], ['3 4\n5 6 7', '0']],
    hidden: [
      ['뒤쪽에 모으는 것이 나은 경우', '6 3\n9 1 8 2 3 1', '1'],
      ['가운데에 모으는 것이 나은 경우', '7 5\n5 9 1 2 9 3 9', '1'],
      ['모두 가벼운 경우', '4 10\n1 2 3 4', '0'],
      ['가벼운 가방이 하나인 경우', '5 1\n4 3 1 5 6', '0'],
      ['가방이 아주 많은 경우', () => '100000 1\n' + repeat(100000, i => i % 2 ? 1 : 2), '25000'],
    ],
    guide: {
      hints: ['X 이하인 가방이 세 개라면 모인 뒤 몇 칸을 차지하나요?', '모일 곳을 정하면, 그 안에 있는 무거운 가방의 수만큼 바꾸면 됩니다.', 'X 이하인 가방의 수를 구간의 길이로 정합니다. 그 길이의 구간을 한 칸씩 옮기며 안에 있는 무거운 가방의 수를 셉니다. 가장 적은 수가 답입니다.'],
      method: '한 번 바꾸면 구간 안의 무거운 가방 하나와 밖의 가벼운 가방 하나가 함께 제자리를 찾습니다. 두 수는 언제나 같습니다.',
      walk: '5 이하인 가방은 3개입니다. 앞의 세 칸에 무거운 것은 9 하나뿐이므로 1번이면 됩니다.',
      cost: '구간을 옮길 때 들어온 것과 나간 것만 고치므로 가방 수만큼입니다.',
      python: '처음 구간의 합을 구한 뒤 한 칸씩 옮기며 더하고 뺍니다.',
      c: '무거우면 1, 아니면 0으로 보고 구간의 합을 구하는 것과 같습니다.',
      traps: [[[1, 2], '언제나 맨 앞에 모으는 것이 아닙니다. 모든 자리를 견주세요.'], [[3, 4], '구간의 길이가 전체이거나 1일 때도 맞는지 보세요.'], [[5], '구간마다 새로 세면 시간이 모자랍니다.']],
    },
    python: raw`size = sum(weight <= x for weight in a)
heavy = sum(weight > x for weight in a[:size])
best = heavy
for i in range(size, n):
    heavy += (a[i] > x) - (a[i - size] > x)
    best = min(best, heavy)
print(best)`,
    c: raw`int size = 0, heavy = 0;
for (int i = 0; i < n; i++) {
    size += a[i] <= x;
}
for (int i = 0; i < size; i++) {
    heavy += a[i] > x;
}
int best = heavy;
for (int i = size; i < n; i++) {
    heavy += (a[i] > x) - (a[i - size] > x);
    if (heavy < best) {
        best = heavy;
    }
}
printf("%d\n", best);`,
    js: raw`const size = a.filter(weight => weight <= x).length;
let heavy = 0;
for (let i = 0; i < size; i++) {
  if (a[i] > x) heavy++;
}
let best = heavy;
for (let i = size; i < n; i++) {
  if (a[i] > x) heavy++;
  if (a[i - size] > x) heavy--;
  best = Math.min(best, heavy);
}
console.log(best);`,
  },
  {
    id: 'AL-0709', title: '모두가 덜 걷는 모임 장소', level: '중급', tags: ['가중 중앙값', '분할 선택'],
    statement: '곧은 길가에 마을이 N곳 있고, 마을마다 자리와 사람 수가 있습니다. 마을 한 곳을 골라 모두 모입니다. 모든 사람이 걷는 거리의 합이 가장 작은 마을을 고르고, 그 합도 구하세요.',
    spec: { head: [{ name: 'n', what: '마을 수', low: 1, high: 50000 }], lists: [{ name: 'towns', count: 'n', what: '', cols: [{ what: '자리', low: 0, high: 100000, small: [0, 9] }, { what: '사람 수', low: 1, high: 1000, small: [1, 6] }] }] }, shape: 'line',
    output: '고른 마을의 자리와 거리의 합을 공백으로 구분해 출력하세요. 합이 같은 곳이 여럿이면 자리가 가장 작은 곳을 고르세요. 합은 아주 커질 수 있습니다.',
    samples: [['3\n2 1\n9 1\n4 1', '4 7'], ['1\n5 3', '5 0']],
    hidden: [
      ['한 마을에 사람이 몰린 경우', '3\n1 1\n2 1\n8 9', '8 13'],
      ['합이 같은 곳이 둘인 경우', '2\n7 2\n3 2', '3 8'],
      ['같은 자리의 마을이 있는 경우', '4\n5 1\n5 1\n0 1\n9 2', '5 13'],
      ['평균과 다른 경우', '4\n0 3\n1 1\n2 1\n100 1', '0 103'],
      ['합이 int보다 큰 경우', () => '50000\n' + repeat(50000, i => `${i * 2} 1000`, '\n'), '49998 1250000000000'],
    ],
    guide: {
      hints: ['모임 장소를 오른쪽으로 한 칸 옮기면 누구의 거리가 늘고 누구의 거리가 줄어드나요?', '왼쪽의 사람이 전체의 절반보다 적은 동안은 오른쪽으로 옮기는 것이 이득입니다.', '자리 순서로 정렬합니다. 앞에서부터 사람 수를 더해 가다가 두 배가 전체 이상이 되는 첫 마을을 고릅니다. 그 자리까지의 거리에 사람 수를 곱해 모두 더합니다.'],
      method: '거리의 합은 평균이 아니라 한가운데 사람의 자리에서 가장 작습니다. 사람 수가 다르면 사람을 한 줄로 세웠을 때의 가운데입니다.',
      walk: '세 명의 한가운데는 자리 4입니다. 2까지 2, 9까지 5이므로 합은 7입니다.',
      cost: '정렬에 N에 로그 N을 곱한 만큼 걸립니다. 퀵 선택을 쓰면 더 줄일 수 있습니다.',
      python: '묶음을 정렬하면 자리 순서가 됩니다.',
      c: '합이 1조를 넘을 수 있으므로 long long에 담으세요.',
      traps: [[[1], '사람 수를 무시하고 마을의 한가운데를 고르면 안 됩니다.'], [[2], '합이 같으면 자리가 작은 곳입니다.'], [[3], '자리가 같은 마을은 사람 수를 이어서 더하면 됩니다.'], [[4], '평균에 가까운 곳이 답이라는 보장은 없습니다.'], [[5], '합이 int를 넘고, 모든 마을에서 따로 계산하면 시간이 모자랍니다.']],
    },
    python: raw`towns.sort()
people = sum(count for _, count in towns)
passed = 0
for meet, count in towns:
    passed += count
    if passed * 2 >= people:  # 한가운데 사람의 자리
        break
print(meet, sum(abs(place - meet) * count for place, count in towns))`,
    c: { top: raw`int by_place(const void *left, const void *right) {
    const int *one = left, *other = right;
    return (one[0] > other[0]) - (one[0] < other[0]);
}`, body: raw`qsort(towns, n, sizeof towns[0], by_place);
int people = 0, passed = 0, at = -1;
for (int i = 0; i < n; i++) {
    people += towns[i][1];
}
while (passed * 2 < people) {
    passed += towns[++at][1];  // 한가운데 사람을 찾는다
}
long long total = 0;
for (int i = 0; i < n; i++) {
    total += (long long)abs(towns[i][0] - towns[at][0]) * towns[i][1];
}
printf("%d %lld\n", towns[at][0], total);` },
    js: raw`towns.sort((p, q) => p[0] - q[0]);
let people = 0;
for (const [, count] of towns) people += count;
let passed = 0, meet = 0;
for (const [place, count] of towns) {
  passed += count;
  if (passed * 2 >= people) { // 한가운데 사람의 자리
    meet = place;
    break;
  }
}
let steps = 0;
for (const [place, count] of towns) steps += Math.abs(place - meet) * count;
console.log(meet, steps);`,
  },
  {
    id: 'AL-0710', title: '나누어 보지 않고 세는 비교', level: '중급', tags: ['기준의 순서', '스택'],
    statement: '번호가 모두 다른 줄이 있습니다. 줄의 맨 앞을 기준으로 정하고 나머지를 모두 기준과 한 번씩 견준 뒤, 작은 것과 큰 것을 처음 순서를 지켜 두 줄로 나눕니다. 두 줄도 같은 방법으로 나누어 모든 줄이 하나 이하가 될 때까지 합니다. 견준 횟수를 구하세요. 이미 정렬된 아주 긴 줄도 있습니다.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high: 'n', order: '서로 다름' }] }, shape: 'one', output: '견준 횟수를 출력하세요.',
    samples: [['7\n4 2 6 1 3 5 7', '10'], ['1\n1', '0']],
    hidden: [
      ['거꾸로 놓인 경우', '5\n5 4 3 2 1', '10'],
      ['한쪽으로 쏠린 경우', '6\n1 6 2 5 3 4', '15'],
      ['조금만 쏠린 경우', '6\n3 1 2 5 6 4', '8'],
      ['값이 두 개인 경우', '2\n2 1', '1'],
      ['정렬된 아주 긴 줄', () => '50000\n' + repeat(50000, i => i + 1), '1249975000'],
      ['뒤섞인 아주 긴 줄', () => '40000\n' + repeat(40000, i => i * 7919 % 40000 + 1), () => { const n = 40000, first = Array<number>(n); for (let i = 0; i < n; i++) first[i * 7919 % n] = i; const stack: number[] = []; let total = 0; const left = Array<number>(n), right = Array<number>(n).fill(n); for (let v = 0; v < n; v++) { while (stack.length && first[stack.at(-1)!] > first[v]) right[stack.pop()!] = v; left[v] = stack.length ? stack.at(-1)! + 1 : 0; stack.push(v); } for (let v = 0; v < n; v++) total += right[v] - left[v] - 1; return String(total); }],
    ],
    guide: {
      hints: ['값 v가 기준이 될 때, 그 줄에는 어떤 값들이 남아 있나요?', 'v가 기준일 때의 줄에는 이어진 크기의 값들만 있습니다. 양쪽으로 가다가 v보다 먼저 나온 값을 만나면 거기서 끊깁니다.', '값마다 처음 줄에서의 자리를 적습니다. 값 1부터 N까지 늘어놓고, 값마다 왼쪽과 오른쪽에서 자리가 더 앞인 첫 값을 스택으로 찾습니다. 그 사이에 있는 값의 수에서 1을 뺀 만큼 더합니다.'],
      method: '먼저 나온 값이 먼저 기준이 됩니다. 그래서 어떤 값까지가 한 줄에 남는지는 더 먼저 나온 값의 위치만으로 정해집니다. 나누는 일을 따라가지 않아도 됩니다.',
      walk: '4가 기준일 때 6번, 2와 6이 기준일 때 2번씩 견줍니다. 나머지는 혼자이므로 모두 10번입니다.',
      cost: '값마다 스택에 한 번 들어가고 나오므로 N만큼입니다. 따라가며 나누면 정렬된 줄에서 N의 제곱이 됩니다.',
      python: '정렬된 줄에서 재귀로 나누면 깊이도 시간도 모자랍니다.',
      c: '답은 많아야 12억쯤이므로 int에 들어가지만, 더하는 도중을 생각해 long long을 쓰면 안전합니다.',
      traps: [[[1, 2], '언제나 반씩 나뉜다고 보고 층마다 더하면 틀립니다.'], [[3], '양쪽에서 끊기는 곳을 따로 찾았는지 보세요.'], [[4], '값이 두 개면 한 번입니다.'], [[5, 6], '실제로 나누면 시간이 모자랍니다. 재귀의 깊이도 조심하세요.']],
    },
    python: raw`first = [0] * (n + 1)  # 값마다 처음 줄에서의 자리
for i, value in enumerate(a):
    first[value] = i
total = 0
stack = [(0, -1)]  # 아직 오른쪽이 막히지 않은 값과 자리
for value in range(1, n + 2):
    place = first[value] if value <= n else -1
    while len(stack) > 1 and stack[-1][1] > place:
        stack.pop()
        total += value - stack[-1][0] - 2  # 두 벽 사이의 값에서 자기를 뺀다
    stack.append((value, place))
print(total)`,
    c: raw`static int first[50002], stack[50002];
long long total = 0;
int top = 0;  // stack[0]은 왼쪽 벽
for (int i = 0; i < n; i++) {
    first[a[i]] = i;
}
first[n + 1] = -1;
for (int value = 1; value <= n + 1; value++) {
    while (top > 0 && first[stack[top]] > first[value]) {
        top--;
        total += value - stack[top] - 2;  // 두 벽 사이의 값에서 자기를 뺀다
    }
    stack[++top] = value;
}
printf("%lld\n", total);`,
    js: raw`const first = Array(n + 2).fill(-1); // 값마다 처음 줄에서의 자리
a.forEach((value, i) => { first[value] = i; });
let total = 0;
const stack = [[0, -1]]; // 아직 오른쪽이 막히지 않은 값과 자리
for (let value = 1; value <= n + 1; value++) {
  const place = first[value];
  while (stack.length > 1 && stack.at(-1)[1] > place) {
    stack.pop();
    total += value - stack.at(-1)[0] - 2; // 두 벽 사이의 값에서 자기를 뺀다
  }
  stack.push([value, place]);
}
console.log(total);`,
  },
]);
