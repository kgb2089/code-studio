import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const line = (max = 1000, more: readonly Head[] = [], small: readonly [number, number] = [1, 9]): InputSpec =>
  ({ head: [{ name: 'n', what: '값의 수', low: 1, high: max }, ...more], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high: 10000, small }] });
const step = '앞자리부터 차례로 자리를 정합니다. 그 자리부터 끝까지에서 가장 작은 값을 찾아 그 자리의 값과 서로 바꿉니다. 가장 작은 값이 여럿이면 가장 앞의 것을 고릅니다. ';
const cPrint = raw`for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`;

export default topicSet('algo-selection-sort', '선택 정렬', [
  {
    id: 'AL-0401', title: '앞의 K자리만 정하기', level: '입문', tags: ['최솟값 고르기', '교환'],
    statement: step + '앞의 K자리를 정한 뒤의 줄을 구하세요.',
    spec: line(1000, [{ name: 'k', what: '정할 자리 수', low: 1, high: 'n', small: [1, 3] }]), shape: 'line', output: '모든 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5 2\n2 1 5 4 3', '1 2 5 4 3'], ['2 2\n8 6', '6 8']],
    hidden: [
      ['멀리 있는 값과 바꾸는 경우', '5 1\n4 2 5 1 3', '1 2 5 4 3'],
      ['이미 제자리인 값이 있는 경우', '4 2\n1 4 3 2', '1 2 3 4'],
      ['같은 값이 있는 경우', '5 2\n3 1 2 1 3', '1 1 2 3 3'],
      ['모든 자리를 정하는 경우', '5 5\n5 4 3 2 1', '1 2 3 4 5'],
      ['값이 많은 경우', () => '1000 500\n' + repeat(1000, i => 1000 - i), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['첫 자리에 올 값은 어디까지 보아야 알 수 있나요?', '가장 작은 값의 크기가 아니라 자리를 기억해야 바꿀 수 있습니다.', '자리마다 그 자리를 가장 작은 값의 자리로 두고 시작합니다. 뒤를 훑으며 더 작은 값이 나오면 자리를 고칩니다. 다 훑은 뒤 한 번만 바꿉니다.'],
      method: '한 번 정한 자리는 다시 바뀌지 않습니다. 버블 정렬과 달리 한 자리를 정하는 데 많아야 한 번만 바꿉니다.',
      walk: '첫 자리에서 1을 찾아 2와 바꿉니다. 둘째 자리의 2는 이미 가장 작습니다. 줄은 1 2 5 4 3입니다.',
      cost: '자리마다 뒤를 모두 훑으므로 K에 N을 곱한 만큼입니다.',
      python: 'min에 자리의 범위와 기준을 주면 가장 작은 값의 자리를 바로 얻습니다.',
      c: '훑는 도중에 바꾸지 말고 자리만 기억했다가 마지막에 바꾸세요.',
      traps: [[[1], '가장 작은 값을 끼워 넣고 나머지를 미는 것이 아니라, 두 값의 자리를 서로 바꿉니다.'], [[2], '이미 제자리면 줄이 그대로입니다.'], [[3], '더 작을 때만 자리를 고쳐야 가장 앞의 것이 남습니다.'], [[4, 5], 'K자리를 정한 뒤에는 멈추세요.']],
    },
    python: raw`for i in range(k):
    small = i
    for j in range(i + 1, n):
        if a[j] < a[small]:
            small = j
    a[i], a[small] = a[small], a[i]
print(*a)`,
    c: raw`for (int i = 0; i < k; i++) {
    int small = i;
    for (int j = i + 1; j < n; j++) {
        if (a[j] < a[small]) {
            small = j;
        }
    }
    int value = a[i];
    a[i] = a[small];
    a[small] = value;
}
` + cPrint,
    js: raw`for (let i = 0; i < k; i++) {
  let small = i;
  for (let j = i + 1; j < n; j++) {
    if (a[j] < a[small]) small = j;
  }
  [a[i], a[small]] = [a[small], a[i]];
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0402', title: '정말로 바꾼 것은 몇 번일까', level: '입문', tags: ['교환 횟수', '제자리'],
    statement: step + '고른 값이 이미 그 자리에 있으면 바꾸지 않습니다. 모든 자리를 정할 때까지 실제로 바꾼 횟수를 구하세요.',
    spec: line(), shape: 'one', output: '바꾼 횟수를 출력하세요.',
    samples: [['3\n3 1 2', '2'], ['1\n5', '0']],
    hidden: [
      ['이미 정렬된 경우', '4\n1 2 3 4', '0'],
      ['모두 거꾸로인 경우', '4\n4 3 2 1', '2'],
      ['같은 값이 있는 경우', '5\n2 1 2 1 2', '2'],
      ['하나만 멀리 있는 경우', '5\n5 2 3 4 1', '1'],
      ['값이 많은 경우', () => '1000\n' + repeat(1000, i => i === 999 ? 1 : i + 2), '999'],
    ],
    guide: {
      hints: ['모두 거꾸로 놓인 네 값은 몇 번 만에 정렬되나요? 직접 바꾸어 보세요.', '가장 작은 값의 자리가 지금 자리와 다를 때만 바꾸고 셉니다.', '자리마다 가장 작은 값의 자리를 찾습니다. 지금 자리와 다르면 두 값을 바꾸고 횟수를 하나 늘립니다. 마지막까지 되풀이합니다.'],
      method: '선택 정렬은 견주는 횟수가 언제나 같지만 바꾸는 횟수는 아주 적습니다. 옮기는 일이 힘든 물건을 정리할 때 알맞습니다.',
      walk: '1과 3을 바꾸면 1 3 2, 2와 3을 바꾸면 1 2 3입니다. 모두 2번입니다.',
      cost: '견주는 일은 N의 제곱을 반으로 나눈 만큼이고, 바꾸는 일은 N보다 적습니다.',
      python: '바꾸기 전에 두 자리가 다른지 확인하세요.',
      c: '조건문 하나로 바꾸는 일과 세는 일을 함께 묶으면 됩니다.',
      traps: [[[1, 2], '자리마다 한 번씩 바꾼다고 보면 안 됩니다. 제자리인 때는 세지 않습니다.'], [[3], '값이 같으면 더 작은 것이 아니므로 자리를 고치지 않습니다.'], [[4, 5], '한 번 바꾸면 밀려난 값의 자리도 달라집니다. 줄을 실제로 바꾸며 세세요.']],
    },
    python: raw`count = 0
for i in range(n):
    small = min(range(i, n), key=lambda j: a[j])
    if small != i:
        a[i], a[small] = a[small], a[i]
        count += 1
print(count)`,
    c: raw`int count = 0;
for (int i = 0; i < n; i++) {
    int small = i;
    for (int j = i + 1; j < n; j++) {
        if (a[j] < a[small]) {
            small = j;
        }
    }
    if (small != i) {
        int value = a[i];
        a[i] = a[small];
        a[small] = value;
        count++;
    }
}
printf("%d\n", count);`,
    js: raw`let count = 0;
for (let i = 0; i < n; i++) {
  let small = i;
  for (let j = i + 1; j < n; j++) {
    if (a[j] < a[small]) small = j;
  }
  if (small !== i) {
    [a[i], a[small]] = [a[small], a[i]];
    count++;
  }
}
console.log(count);`,
  },
  {
    id: 'AL-0403', title: '자리마다 고른 곳 적어 두기', level: '입문', tags: ['고른 자리', '같은 값'],
    statement: step + '자리를 정할 때마다 고른 값이 그때 줄의 몇 번째에 있었는지 적습니다. 마지막 자리까지 모두 적으세요. 자리는 1부터 셉니다.',
    spec: line(), shape: 'line', output: '첫 자리부터 고른 자리의 번호를 공백으로 구분해 출력하세요.',
    samples: [['5\n4 2 5 1 3', '4 2 5 4 5'], ['2\n1 2', '1 2']],
    hidden: [
      ['같은 값이 있는 경우', '5\n3 1 2 1 3', '2 4 3 4 5'],
      ['모두 같은 값인 경우', '4\n5 5 5 5', '1 2 3 4'],
      ['모두 거꾸로인 경우', '5\n5 4 3 2 1', '5 4 3 4 5'],
      ['값이 하나인 경우', '1\n3', '1'],
      ['값이 많은 경우', () => '1000\n' + repeat(1000, i => i === 999 ? 1 : i + 2), () => repeat(1000, () => 1000)],
    ],
    guide: {
      hints: ['첫 자리를 정한 뒤 4는 어디로 갔나요?', '고른 자리는 처음 줄이 아니라 앞에서 바꾼 뒤의 줄에서 셉니다.', '자리마다 가장 작은 값의 자리를 찾아 적은 다음, 두 값을 바꿉니다. 마지막 자리에서는 자기 자신을 적습니다.'],
      method: '고른 자리의 기록만 있으면 같은 일을 다른 줄에도 되풀이하거나 거꾸로 되돌릴 수 있습니다.',
      walk: '1은 4번 자리에 있습니다. 바꾸면 1 2 5 4 3이고 2는 2번, 3은 5번, 4는 4번, 5는 5번 자리입니다.',
      cost: '자리마다 뒤를 훑으므로 N의 제곱을 반으로 나눈 만큼입니다.',
      python: 'index로 값을 찾으면 이미 정한 앞쪽의 같은 값을 찾을 수 있으니 찾는 범위를 정하세요.',
      c: '0부터 센 자리에 1을 더해 출력하는 것을 잊지 마세요.',
      traps: [[[1, 2], '같은 값이면 가장 앞의 것을 고릅니다. 견주는 기호에 같음을 넣지 마세요.'], [[3, 5], '바꾼 뒤의 줄에서 자리를 세어야 합니다.'], [[4], '값이 하나여도 자기 자리를 적습니다.']],
    },
    python: raw`places = []
for i in range(n):
    small = i
    for j in range(i + 1, n):
        if a[j] < a[small]:
            small = j
    places.append(small + 1)
    a[i], a[small] = a[small], a[i]
print(*places)`,
    c: raw`for (int i = 0; i < n; i++) {
    int small = i;
    for (int j = i + 1; j < n; j++) {
        if (a[j] < a[small]) {
            small = j;
        }
    }
    printf("%s%d", i ? " " : "", small + 1);
    int value = a[i];
    a[i] = a[small];
    a[small] = value;
}
printf("\n");`,
    js: raw`const places = [];
for (let i = 0; i < n; i++) {
  let small = i;
  for (let j = i + 1; j < n; j++) {
    if (a[j] < a[small]) small = j;
  }
  places.push(small + 1);
  [a[i], a[small]] = [a[small], a[i]];
}
console.log(places.join(' '));`,
  },
  {
    id: 'AL-0404', title: '더 손대지 않아도 되는 앞쪽', level: '기초', tags: ['정해진 자리', '뒤쪽 최솟값'],
    statement: '값을 작은 것부터 늘어놓으려고 합니다. 맨 앞부터 이어서, 이미 마지막 모습과 똑같은 자리는 모두 몇 개인지 구하세요. 어긋난 자리를 처음 만나면 그 뒤는 세지 않습니다.',
    spec: { ...line(100000), extra: { fix: ({ lists }, { chance }) => { const a = lists.a[0]; if (chance(0.7)) { const half = a.length >> 1; a.sort((x, y) => x - y); if (a.length > 2 && chance(0.7)) [a[half], a[a.length - 1]] = [a[a.length - 1], a[half]]; } } } }, shape: 'one',
    output: '맨 앞부터 이어서 자리가 맞는 값의 수를 출력하세요.',
    samples: [['5\n1 2 6 4 5', '2'], ['3\n2 2 3', '3']],
    hidden: [
      ['커지기만 하지만 뒤에 더 작은 값이 있는 경우', '5\n1 3 4 5 2', '1'],
      ['첫 자리부터 틀린 경우', '4\n2 3 4 1', '0'],
      ['값이 하나인 경우', '1\n9', '1'],
      ['같은 값이 뒤에 또 있는 경우', '5\n1 2 5 2 3', '2'],
      ['값이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 99999 ? Math.floor(i / 10) + 1 : 5000), '50000'],
    ],
    guide: {
      hints: ['둘째 자리의 값이 맞는지 알려면 뒤쪽에서 무엇을 알아야 하나요?', '어떤 자리의 값이 맞으려면 그 뒤의 모든 값보다 크지 않아야 합니다. 뒤쪽의 최솟값을 미리 알면 바로 확인할 수 있습니다.', '정렬한 줄을 하나 더 만들어 맨 앞부터 차례로 견줍니다. 처음 다른 자리를 만나면 멈추고 지나온 수를 답합니다.'],
      method: '선택 정렬이 바꿀 일이 없는 앞부분을 찾는 문제입니다. 뒤쪽의 최솟값을 뒤에서부터 구해 두면 정렬하지 않고도 풀립니다.',
      walk: '작은 것부터 놓으면 1 2 4 5 6입니다. 셋째 자리의 6이 달라 앞의 2개만 맞습니다.',
      cost: '정렬하면 N에 로그 N을 곱한 만큼, 뒤쪽 최솟값을 쓰면 N만큼입니다.',
      python: 'sorted로 만든 줄과 zip으로 묶어 견주면 짧습니다.',
      c: '뒤에서부터 최솟값을 채운 배열을 만들면 qsort 없이도 됩니다.',
      traps: [[[1], '앞에서부터 커지기만 하면 맞는 것이 아닙니다. 뒤에 더 작은 값이 숨어 있을 수 있습니다.'], [[2, 3], '하나도 맞지 않거나 모두 맞을 때를 확인하세요.'], [[4], '같은 값은 어느 것이 앞이어도 마지막 모습이 같습니다.'], [[5], '자리마다 뒤를 새로 훑으면 시간이 모자랍니다.']],
    },
    python: raw`count = 0
for now, done in zip(a, sorted(a)):
    if now != done:
        break
    count += 1
print(count)`,
    c: raw`static int least[100001];  // i번부터 끝까지의 최솟값
least[n] = 1000000;
for (int i = n - 1; i >= 0; i--) {
    least[i] = a[i] < least[i + 1] ? a[i] : least[i + 1];
}
int count = 0;
while (count < n && a[count] == least[count]) {
    count++;
}
printf("%d\n", count);`,
    js: raw`const done = [...a].sort((x, y) => x - y);
let count = 0;
while (count < n && a[count] === done[count]) count++;
console.log(count);`,
  },
  {
    id: 'AL-0405', title: '양 끝을 함께 정하기', level: '기초', tags: ['최소와 최대', '교환 순서'],
    statement: '아직 정하지 않은 구간에서 가장 작은 값을 찾아 구간의 첫 자리와 바꿉니다. 그런 다음 구간의 나머지에서 가장 큰 값을 찾아 구간의 마지막 자리와 바꿉니다. 이것이 한 번입니다. 같은 값이 여럿이면 가장 앞의 것을 고릅니다. 이 일을 K번 하면 양 끝이 K자리씩 정해집니다. 구간이 비면 멈춥니다.',
    spec: line(1000, [{ name: 'k', what: '횟수', low: 1, high: 1000, small: [1, 2] }]), shape: 'line', output: 'K번 뒤의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6 1\n3 1 6 2 5 4', '1 3 4 2 5 6'], ['2 5\n1 2', '1 2']],
    hidden: [
      ['가장 큰 값이 맨 앞에 있는 경우', '5 1\n9 2 1 4 3', '1 2 3 4 9'],
      ['가장 큰 값과 가장 작은 값이 서로 바뀐 경우', '4 1\n8 3 2 1', '1 3 2 8'],
      ['두 번 하는 경우', '6 2\n6 5 4 3 2 1', '1 2 4 3 5 6'],
      ['값의 수가 홀수인 경우', '5 3\n5 4 3 2 1', '1 2 3 4 5'],
      ['값이 많은 경우', () => '1000 1000\n' + repeat(1000, i => i % 2 ? i : 1000 - i), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['가장 큰 값이 구간의 첫 자리에 있었다면, 첫 번째로 바꾼 뒤 그 값은 어디에 있나요?', '두 자리를 미리 찾아 놓고 한꺼번에 바꾸면, 첫 번째로 바꾸면서 두 번째 자리가 틀려질 수 있습니다.', '가장 작은 값을 찾아 바꾸는 일을 먼저 끝냅니다. 그다음 남은 구간을 다시 훑어 가장 큰 값을 찾고 바꿉니다. 구간의 양 끝을 한 칸씩 줄입니다.'],
      method: '한 번에 두 자리를 정하므로 되풀이하는 횟수가 절반이 됩니다. 대신 두 번의 교환이 서로 영향을 주는지 살펴야 합니다.',
      walk: '1을 첫 자리의 3과 바꾸면 1 3 6 2 5 4입니다. 6을 마지막의 4와 바꾸어 1 3 4 2 5 6입니다.',
      cost: '한 번에 구간을 두 번 훑으므로 K에 N을 곱한 만큼입니다.',
      python: 'min과 max에 자리의 범위와 기준을 주면 같은 값에서는 앞의 것이 나옵니다.',
      c: '바꾸는 일이 두 번 나오므로 함수로 만들어 두면 실수가 줄어듭니다.',
      traps: [[[1, 2], '첫 번째로 바꾼 뒤 가장 큰 값의 자리가 달라질 수 있습니다. 바꾼 다음에 찾으세요.'], [[3], '두 번째에는 양 끝을 한 칸씩 뺀 구간만 봅니다.'], [[4, 5], '구간에 하나만 남거나 비었을 때 배열 밖을 보지 마세요.']],
    },
    python: raw`left, right = 0, n - 1
for _ in range(k):
    if left > right:
        break
    small = min(range(left, right + 1), key=lambda i: a[i])
    a[left], a[small] = a[small], a[left]
    left += 1
    if left > right:
        break
    large = max(range(left, right + 1), key=lambda i: a[i])
    a[right], a[large] = a[large], a[right]
    right -= 1
print(*a)`,
    c: { top: raw`void swap(int one, int other) {
    int value = a[one];
    a[one] = a[other];
    a[other] = value;
}`, body: raw`int left = 0, right = n - 1;
for (int turn = 0; turn < k && left <= right; turn++) {
    int small = left;
    for (int i = left; i <= right; i++) {
        if (a[i] < a[small]) {
            small = i;
        }
    }
    swap(left++, small);
    if (left > right) {
        break;
    }
    int large = left;  // 바꾼 다음에 다시 찾는다
    for (int i = left; i <= right; i++) {
        if (a[i] > a[large]) {
            large = i;
        }
    }
    swap(right--, large);
}
` + cPrint },
    js: raw`let left = 0, right = n - 1;
for (let turn = 0; turn < k && left < right; turn++) {
  let small = left;
  for (let i = left; i <= right; i++) {
    if (a[i] < a[small]) small = i;
  }
  [a[left], a[small]] = [a[small], a[left]];
  left++;
  let large = left;
  for (let i = left; i <= right; i++) {
    if (a[i] > a[large]) large = i;
  }
  [a[right], a[large]] = [a[large], a[right]];
  right--;
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0406', title: '동점자의 순서가 지켜질까', level: '기초', tags: ['안정 정렬', '함께 옮기기'],
    statement: '카드마다 점수가 있고, 처음 줄의 순서대로 1번부터 번호를 붙였습니다. ' + step + '카드는 점수와 번호가 함께 옮겨집니다. 모든 자리를 정한 뒤 카드의 번호를 구하세요.',
    spec: { ...line(1000, [], [1, 4]), lists: [{ name: 'a', count: 'n', what: '점수', low: 1, high: 10000, small: [1, 4] }], head: [{ name: 'n', what: '카드 수', low: 1, high: 1000 }] }, shape: 'line', output: '앞에서부터 카드의 번호를 공백으로 구분해 출력하세요.',
    samples: [['4\n30 10 20 10', '2 4 3 1'], ['1\n5', '1']],
    hidden: [
      ['동점자의 순서가 뒤집히는 경우', '3\n2 2 1', '3 2 1'],
      ['모두 동점인 경우', '4\n7 7 7 7', '1 2 3 4'],
      ['동점 무리가 둘인 경우', '6\n3 2 3 1 2 1', '4 6 5 2 3 1'],
      ['점수가 모두 다른 경우', '4\n4 1 3 2', '2 4 3 1'],
      ['카드가 많은 경우', () => '1000\n' + repeat(1000, i => i < 999 ? 2 : 1), () => '1000 ' + repeat(998, i => i + 2) + ' 1'],
    ],
    guide: {
      hints: ['점수가 2, 2, 1인 세 장을 직접 정렬해 보세요. 첫째 카드는 어디로 가나요?', '점수만 정렬하면 어느 카드였는지 알 수 없습니다. 바꿀 때마다 번호도 함께 바꾸세요.', '번호를 담은 줄을 하나 더 만듭니다. 자리마다 가장 작은 점수의 자리를 찾고, 점수와 번호를 똑같이 바꿉니다. 마지막에 번호를 출력합니다.'],
      method: '멀리 있는 값과 바로 바꾸면서 앞의 카드가 동점자를 건너뛰어 뒤로 갑니다. 그래서 선택 정렬은 동점자의 순서를 지켜 주지 않습니다.',
      walk: '2번이 첫째, 4번이 둘째, 3번이 셋째가 되고 1번이 마지막입니다.',
      cost: '선택 정렬을 그대로 하므로 N의 제곱을 반으로 나눈 만큼입니다.',
      python: 'sorted는 동점자의 순서를 지키므로 이 문제의 답과 다를 수 있습니다. 직접 바꾸세요.',
      c: '번호 배열만 바꾸고 점수는 번호로 찾아 읽어도 됩니다.',
      traps: [[[1, 3, 5], '동점자의 처음 순서가 지켜진다고 보면 틀립니다. 정해진 규칙대로 바꾸어 보세요.'], [[2], '더 작은 점수가 없으면 바꾸지 않습니다.'], [[4], '점수가 모두 다르면 어떤 정렬을 해도 답이 같습니다.']],
    },
    python: raw`cards = list(range(1, n + 1))
for i in range(n):
    small = min(range(i, n), key=lambda j: a[j])
    a[i], a[small] = a[small], a[i]
    cards[i], cards[small] = cards[small], cards[i]
print(*cards)`,
    c: raw`int cards[1000];  // 자리마다 놓인 카드의 번호
for (int i = 0; i < n; i++) {
    cards[i] = i + 1;
}
for (int i = 0; i < n; i++) {
    int small = i;
    for (int j = i + 1; j < n; j++) {
        if (a[cards[j] - 1] < a[cards[small] - 1]) {
            small = j;
        }
    }
    int card = cards[i];
    cards[i] = cards[small];
    cards[small] = card;
    printf("%s%d", i ? " " : "", cards[i]);
}
printf("\n");`,
    js: raw`const cards = a.map((_, i) => i + 1);
for (let i = 0; i < n; i++) {
  let small = i;
  for (let j = i + 1; j < n; j++) {
    if (a[j] < a[small]) small = j;
  }
  [a[i], a[small]] = [a[small], a[i]];
  [cards[i], cards[small]] = [cards[small], cards[i]];
}
console.log(cards.join(' '));`,
  },
  {
    id: 'AL-0407', title: '화분을 옮긴 거리', level: '기초', tags: ['옮긴 거리', '시뮬레이션'],
    statement: '화분을 키가 작은 것부터 놓으려고 합니다. ' + step + '두 화분을 서로 바꾸는 데는 두 자리가 떨어진 칸 수만큼 힘이 듭니다. 이미 제자리면 힘이 들지 않습니다. 모든 자리를 정할 때까지 드는 힘의 합을 구하세요.',
    spec: { head: [{ name: 'n', what: '화분 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '화분의 키', low: 1, high: 10000, small: [1, 9] }] }, shape: 'one', output: '드는 힘의 합을 출력하세요.',
    samples: [['3\n3 2 1', '2'], ['4\n1 2 3 4', '0']],
    hidden: [
      ['밀려난 화분을 다시 옮기는 경우', '3\n2 3 1', '3'],
      ['같은 값이 있는 경우', '5\n2 2 1 2 1', '5'],
      ['여러 번 멀리 옮기는 경우', '5\n5 1 4 2 3', '6'],
      ['화분이 하나인 경우', '1\n8', '0'],
      ['화분이 많은 경우', () => '1000\n' + repeat(1000, i => 1000 - i), '250000'],
    ],
    guide: {
      hints: ['2 3 1을 정렬할 때 3은 몇 번 옮겨지나요?', '힘은 고른 자리와 정할 자리의 차이입니다. 차이가 0이면 저절로 더할 것이 없습니다.', '자리마다 가장 작은 값의 자리를 찾고, 그 자리에서 정할 자리를 뺀 만큼 더합니다. 두 값을 바꾸고 다음 자리로 갑니다.'],
      method: '밀려난 화분은 엉뚱한 곳에 놓여 다시 옮겨질 수 있습니다. 처음과 마지막 자리만 보아서는 힘을 알 수 없으므로 과정을 따라가야 합니다.',
      walk: '1과 3을 바꾸는 데 두 칸이 떨어져 있어 2만큼 듭니다. 나머지는 제자리입니다.',
      cost: '선택 정렬을 그대로 하므로 N의 제곱을 반으로 나눈 만큼입니다.',
      python: '가장 작은 값의 자리만 알면 바꾸기 전에 거리를 바로 더할 수 있습니다.',
      c: '합은 많아야 50만쯤이므로 int로 충분합니다.',
      traps: [[[1, 3], '화분마다 처음과 마지막 자리의 거리를 더해 반으로 나누면 틀립니다.'], [[2], '같은 값이면 가장 앞의 것을 골라야 거리가 맞습니다.'], [[4, 5], '화분이 하나일 때와 많을 때를 확인하세요.']],
    },
    python: raw`total = 0
for i in range(n):
    small = i
    for j in range(i + 1, n):
        if a[j] < a[small]:
            small = j
    total += small - i
    a[i], a[small] = a[small], a[i]
print(total)`,
    c: raw`int total = 0;
for (int i = 0; i < n; i++) {
    int small = i;
    for (int j = i + 1; j < n; j++) {
        if (a[j] < a[small]) {
            small = j;
        }
    }
    total += small - i;
    int value = a[i];
    a[i] = a[small];
    a[small] = value;
}
printf("%d\n", total);`,
    js: raw`let total = 0;
for (let i = 0; i < n; i++) {
  let small = i;
  for (let j = i + 1; j < n; j++) {
    if (a[j] < a[small]) small = j;
  }
  total += small - i;
  [a[i], a[small]] = [a[small], a[i]];
}
console.log(total);`,
  },
  {
    id: 'AL-0408', title: '가장 적은 맞바꾸기', level: '중급', tags: ['순환', '교환 최소'],
    statement: '번호가 모두 다른 상자가 한 줄로 놓여 있습니다. 한 번에 아무 두 상자나 자리를 서로 바꿀 수 있습니다. 번호가 작은 것부터 놓이게 하려면 적어도 몇 번 바꾸어야 하나요?',
    spec: { head: [{ name: 'n', what: '상자 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '번호', low: 1, high: 1000000, small: [1, 12], order: '서로 다름' }] }, shape: 'one', output: '바꾸는 가장 적은 횟수를 출력하세요.',
    samples: [['4\n2 1 9 4', '2'], ['3\n10 20 30', '0']],
    hidden: [
      ['세 상자가 서로 물린 경우', '3\n3 1 2', '2'],
      ['모두 한 바퀴로 이어진 경우', '5\n2 3 4 5 1', '4'],
      ['두 상자씩 짝지어 바뀐 경우', '6\n2 1 4 3 6 5', '3'],
      ['상자가 하나인 경우', '1\n7', '0'],
      ['상자가 아주 많은 경우', () => '100000\n' + repeat(100000, i => i === 99999 ? 1 : i + 2), '99999'],
    ],
    guide: {
      hints: ['상자 하나를 제자리에 놓으면, 그 자리에 있던 상자는 어디로 가야 하나요?', '어떤 자리에서 시작해 그 상자가 가야 할 자리를 따라가면 언젠가 처음으로 돌아옵니다. 이렇게 이어진 무리마다 따로 풀 수 있습니다.', '번호마다 마지막 자리를 구합니다. 아직 보지 않은 자리에서 시작해 가야 할 자리를 따라가며 표시합니다. 무리의 크기보다 하나 적은 수를 모두 더합니다.'],
      method: '한 번 바꾸면 많아야 한 상자가 새로 제자리에 놓이고, 무리의 마지막에는 두 상자가 함께 맞습니다. 그래서 크기가 L인 무리는 L보다 하나 적게 바꾸면 됩니다.',
      walk: '작은 것부터 놓으면 1 2 4 9입니다. 앞의 두 상자를 바꾸고 뒤의 두 상자를 바꾸면 되므로 2번입니다.',
      cost: '정렬 한 번에 N에 로그 N을 곱한 만큼, 따라가는 데 N만큼입니다.',
      python: '자리의 번호를 값으로 정렬하면 가야 할 자리를 바로 알 수 있습니다.',
      c: '번호와 처음 자리를 묶어 정렬한 뒤, 표시 배열을 두고 따라가세요.',
      traps: [[[1, 2], '자리가 틀린 상자의 수를 반으로 나누면 안 됩니다. 셋 이상이 물려 있을 수 있습니다.'], [[3], '두 상자씩 바뀐 무리는 한 번씩이면 됩니다.'], [[4], '상자가 하나면 바꿀 일이 없습니다.'], [[5], '선택 정렬을 그대로 하면 답은 맞지만 시간이 모자랍니다.']],
    },
    python: raw`goal = sorted(range(n), key=lambda i: a[i])  # 자리마다 올 상자의 처음 자리
seen = [False] * n
count = 0
for i in range(n):
    at = i
    while not seen[at]:
        seen[at] = True
        at = goal[at]
        if at != i:
            count += 1
print(count)`,
    c: { top: raw`struct Box {
    int number, start;
};
struct Box boxes[100000];
char seen[100000];

int by_number(const void *left, const void *right) {
    const struct Box *one = left, *other = right;
    return (one->number > other->number) - (one->number < other->number);
}`, body: raw`for (int i = 0; i < n; i++) {
    boxes[i].number = a[i];
    boxes[i].start = i;
}
qsort(boxes, n, sizeof boxes[0], by_number);
int count = 0;
for (int i = 0; i < n; i++) {
    int at = i;
    while (!seen[at]) {
        seen[at] = 1;
        at = boxes[at].start;
        if (at != i) {
            count++;
        }
    }
}
printf("%d\n", count);` },
    js: raw`const goal = a.map((_, i) => i).sort((x, y) => a[x] - a[y]); // 자리마다 올 상자의 처음 자리
const seen = Array(n).fill(false);
let count = 0;
for (let i = 0; i < n; i++) {
  let at = i;
  while (!seen[at]) {
    seen[at] = true;
    at = goal[at];
    if (at !== i) count++;
  }
}
console.log(count);`,
  },
  {
    id: 'AL-0409', title: '팬케이크 뒤집기', level: '중급', tags: ['앞부분 뒤집기', '최댓값 고르기'],
    statement: '크기가 다른 팬케이크가 쌓여 있고 위에서부터 크기를 적었습니다. 뒤집개를 넣으면 맨 위부터 넣은 곳까지가 통째로 뒤집힙니다. 가장 큰 것부터 맨 아래로 보냅니다. 이미 갈 자리에 있으면 그대로 둡니다. 아니면 그것이 맨 위로 오게 뒤집고, 다시 갈 자리까지 뒤집습니다. 처음부터 맨 위에 있었으면 앞의 뒤집기는 하지 않습니다. 그다음 큰 것도 똑같이 합니다. 모두 몇 번 뒤집나요?',
    spec: { head: [{ name: 'n', what: '팬케이크 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '크기', low: 1, high: 10000, small: [1, 12], order: '서로 다름' }] }, shape: 'one', output: '뒤집은 횟수를 출력하세요.',
    samples: [['4\n1 4 3 2', '4'], ['2\n4 9', '0']],
    hidden: [
      ['가장 큰 것이 맨 위에 있는 경우', '3\n9 1 5', '2'],
      ['모두 거꾸로 쌓인 경우', '4\n4 3 2 1', '1'],
      ['여러 번 뒤집는 경우', '5\n3 5 1 4 2', '6'],
      ['한 장뿐인 경우', '1\n1', '0'],
      ['팬케이크가 많은 경우', () => '1000\n' + repeat(1000, i => i * 7919 % 1000 + 1), '1922'],
    ],
    guide: {
      hints: ['가운데에 있는 가장 큰 팬케이크를 맨 아래로 보내려면 먼저 어디로 와야 하나요?', '한 장마다 많아야 두 번 뒤집습니다. 제자리일 때 0번, 맨 위일 때 1번, 그 밖에는 2번입니다.', '남은 장수를 하나씩 줄여 가며 남은 것 가운데 가장 큰 것의 자리를 찾습니다. 맨 아래면 넘어갑니다. 맨 위가 아니면 거기까지 뒤집고 세고, 남은 전체를 뒤집고 셉니다.'],
      method: '선택 정렬에서 바꾸는 일을 뒤집기로 대신한 것입니다. 할 수 있는 일이 달라져도 가장 큰 것을 골라 자리를 정하는 생각은 그대로입니다.',
      walk: '4까지 뒤집으면 4 1 3 2, 모두 뒤집으면 2 3 1 4입니다. 3도 두 번 뒤집어 1 2 3 4가 되므로 모두 4번입니다.',
      cost: '한 장마다 자리를 찾고 뒤집는 데 N만큼 걸려 N의 제곱입니다.',
      python: '리스트의 앞부분을 뒤집은 조각으로 바꾸어 넣으면 뒤집기가 한 줄로 됩니다.',
      c: '양 끝에서 안쪽으로 두 값을 바꾸어 가며 뒤집는 함수를 만들어 두세요.',
      traps: [[[1], '이미 맨 위에 있으면 앞의 뒤집기를 세지 않습니다.'], [[2], '한 번 뒤집어 나머지가 모두 맞을 수도 있습니다.'], [[3, 5], '뒤집을 때마다 다른 팬케이크의 자리도 바뀝니다. 실제로 뒤집으며 세세요.'], [[4], '한 장이면 뒤집을 일이 없습니다.']],
    },
    python: raw`count = 0
for size in range(n, 1, -1):
    at = a.index(max(a[:size]))
    if at == size - 1:
        continue
    if at > 0:
        a[:at + 1] = reversed(a[:at + 1])
        count += 1
    a[:size] = reversed(a[:size])
    count += 1
print(count)`,
    c: { top: raw`void flip(int size) {  // 위에서부터 size장을 뒤집는다
    for (int i = 0, j = size - 1; i < j; i++, j--) {
        int value = a[i];
        a[i] = a[j];
        a[j] = value;
    }
}`, body: raw`int count = 0;
for (int size = n; size > 1; size--) {
    int at = 0;
    for (int i = 1; i < size; i++) {
        if (a[i] > a[at]) {
            at = i;
        }
    }
    if (at == size - 1) {
        continue;
    }
    if (at > 0) {
        flip(at + 1);
        count++;
    }
    flip(size);
    count++;
}
printf("%d\n", count);` },
    js: raw`// 앞의 size장을 뒤집는다
function flip(size) {
  for (let i = 0, j = size - 1; i < j; i++, j--) [a[i], a[j]] = [a[j], a[i]];
}

let count = 0;
for (let size = n; size > 1; size--) {
  let at = 0;
  for (let i = 1; i < size; i++) {
    if (a[i] > a[at]) at = i;
  }
  if (at === size - 1) continue;
  if (at > 0) {
    flip(at + 1);
    count++;
  }
  flip(size);
  count++;
}
console.log(count);`,
  },
  {
    id: 'AL-0410', title: 'K번 맞바꾸어 앞을 작게', level: '중급', tags: ['탐욕', '자리표'],
    statement: '1번부터 N번까지의 번호표가 한 줄로 섞여 있습니다. 한 번에 아무 두 번호표나 자리를 바꿀 수 있고, 많아야 K번 바꿉니다. 첫 번호가 되도록 작고, 첫 번호가 같으면 둘째가 되도록 작은 식으로, 앞에서부터 견주어 가장 작은 줄을 만드세요.',
    spec: { head: [{ name: 'n', what: '번호표 수', low: 1, high: 50000 }, { name: 'k', what: '바꿀 수 있는 횟수', low: 0, high: 50000, small: [0, 4] }], lists: [{ name: 'a', count: 'n', what: '번호', low: 1, high: 'n', order: '서로 다름' }] }, shape: 'line',
    output: '만든 줄을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5 1\n4 2 3 1 5', '1 2 3 4 5'], ['3 0\n3 1 2', '3 1 2']],
    hidden: [
      ['밀려난 번호를 다시 옮기는 경우', '4 2\n2 3 1 4', '1 2 3 4'],
      ['제자리인 번호를 건너뛰는 경우', '5 2\n1 5 3 2 4', '1 2 3 4 5'],
      ['횟수가 모자라는 경우', '5 1\n5 4 3 2 1', '1 4 3 2 5'],
      ['횟수가 남는 경우', '2 50000\n2 1', '1 2'],
      ['번호표가 아주 많은 경우', () => '50000 10000\n' + repeat(50000, i => 50000 - i), () => repeat(50000, i => i < 10000 || i >= 40000 ? i + 1 : 50000 - i)],
    ],
    guide: {
      hints: ['첫 자리에 1이 이미 있으면 바꾸는 횟수를 써야 하나요?', '앞자리부터 그 자리에 올 수 있는 가장 작은 번호를 놓습니다. 번호가 1부터 N까지이므로 i번째 자리에는 i가 오는 것이 가장 좋습니다.', '번호마다 지금 어느 자리에 있는지 표를 만듭니다. 자리의 번호가 이미 맞으면 넘어갑니다. 아니면 표에서 자리를 찾아 바꾸고, 표의 두 번호도 함께 고칩니다. 횟수가 다하면 멈춥니다.'],
      method: '선택 정렬에서 가장 작은 값을 찾는 일을 자리표가 대신합니다. 그래서 한 자리를 정하는 일이 한 번에 끝납니다.',
      walk: '1이 네 번째에 있어 첫 자리의 4와 바꿉니다. 줄은 1 2 3 4 5가 됩니다.',
      cost: '자리마다 표를 한 번 보고 한 번 고치므로 번호표 수만큼입니다.',
      python: 'index로 매번 찾으면 느립니다. 자리표 리스트를 만들어 두세요.',
      c: '번호를 바꿀 때마다 자리표도 두 곳을 고쳐야 합니다.',
      traps: [[[1], '바꾼 뒤 밀려난 번호의 자리표를 고치지 않으면 다음에 엉뚱한 곳을 봅니다.'], [[2], '이미 맞는 자리에는 횟수를 쓰지 않습니다.'], [[3], '횟수가 다하면 나머지는 그대로 둡니다.'], [[4], '모두 맞으면 횟수가 남아도 멈춥니다.'], [[5], '자리마다 뒤를 훑어 찾으면 시간이 모자랍니다.']],
    },
    python: raw`place = [0] * (n + 1)  # 번호마다 지금 자리
for i, number in enumerate(a):
    place[number] = i
for i in range(n):
    if k == 0:
        break
    want = i + 1
    if a[i] != want:
        at, pushed = place[want], a[i]
        a[i], a[at] = want, pushed
        place[want], place[pushed] = i, at
        k -= 1
print(*a)`,
    c: raw`static int place[50001];  // 번호마다 지금 자리
for (int i = 0; i < n; i++) {
    place[a[i]] = i;
}
for (int i = 0; i < n && k > 0; i++) {
    int want = i + 1;
    if (a[i] != want) {
        int at = place[want], pushed = a[i];
        a[i] = want;
        a[at] = pushed;
        place[want] = i;
        place[pushed] = at;
        k--;
    }
}
` + cPrint,
    js: raw`const place = []; // 번호마다 지금 자리
a.forEach((number, i) => { place[number] = i; });
let left = k;
for (let i = 0; i < n && left > 0; i++) {
  const want = i + 1;
  if (a[i] === want) continue;
  const at = place[want], pushed = a[i];
  a[i] = want;
  a[at] = pushed;
  place[want] = i;
  place[pushed] = at;
  left--;
}
console.log(a.join(' '));`,
  },
]);
