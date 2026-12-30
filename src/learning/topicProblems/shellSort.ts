import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const line = (max: number, more: readonly Head[] = [], small: readonly [number, number] = [1, 9], what = '값', low = 1): InputSpec =>
  ({ head: [{ name: 'n', what: what === '카드' ? '카드 수' : '값의 수', low, high: max }, ...more], lists: [{ name: 'a', count: 'n', what, low: 1, high: 10000, small }] });
const gapped = '간격이 K인 삽입 정렬은 앞에서부터 값을 하나씩 집어, K칸 왼쪽의 값이 더 크면 그 값을 K칸 뒤로 미는 일을 되풀이하고 빈자리에 끼우는 것입니다. ';
const cPrint = raw`for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`;
/** 간격 하나로 삽입 정렬을 하고 민 횟수를 돌려준다. */
const pyPass = raw`def one_pass(line, gap):
    moved = 0
    for i in range(gap, len(line)):
        value, at = line[i], i
        while at >= gap and line[at - gap] > value:
            line[at] = line[at - gap]
            at -= gap
            moved += 1
        line[at] = value
    return moved`;
const cPass = raw`int one_pass(int line[], int n, int gap) {
    int moved = 0;
    for (int i = gap; i < n; i++) {
        int value = line[i], at = i;
        while (at >= gap && line[at - gap] > value) {
            line[at] = line[at - gap];
            at -= gap;
            moved++;
        }
        line[at] = value;
    }
    return moved;
}`;
const jsPass = raw`function onePass(line, gap) {
  let moved = 0;
  for (let i = gap; i < line.length; i++) {
    const value = line[i];
    let at = i;
    while (at >= gap && line[at - gap] > value) {
      line[at] = line[at - gap];
      at -= gap;
      moved++;
    }
    line[at] = value;
  }
  return moved;
}`;

export default topicSet('algo-shell-sort', '셸 정렬', [
  {
    id: 'AL-1601', title: '반씩 줄어드는 간격', level: '입문', tags: ['간격 수열', '몫'],
    statement: '셸 정렬에서 처음 간격은 값의 수 N을 2로 나눈 몫입니다. 다음 간격은 앞의 간격을 2로 나눈 몫이고, 간격 1까지 합니다. 쓰는 간격을 차례대로 구하세요.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 2, high: 1000000000, small: [2, 200] }] }, shape: 'line', output: '간격을 큰 것부터 공백으로 구분해 출력하세요.',
    samples: [['8', '4 2 1'], ['5', '2 1']],
    hidden: [
      ['홀수 간격이 나오는 경우', '14', '7 3 1'],
      ['값이 두 개인 경우', '2', '1'],
      ['값이 세 개인 경우', '3', '1'],
      ['두 배에서 하나 적은 경우', '63', '31 15 7 3 1'],
      ['값이 아주 많은 경우', '1000000000', () => { const gaps: number[] = []; for (let gap = 5e8; gap > 0; gap = Math.floor(gap / 2)) gaps.push(gap); return gaps.join(' '); }],
    ],
    guide: {
      hints: ['예시 2에서 5를 반으로 나누면 얼마이고, 소수점 아래는 어떻게 하나요?', '앞의 간격만 알면 다음 간격을 구할 수 있습니다. 몫이 0이 되면 더 쓸 간격이 없습니다.', '간격을 N의 절반에서 시작합니다. 간격이 0보다 큰 동안 적어 두고 다시 절반으로 줄입니다.'],
      method: '간격은 언제나 1로 끝납니다. 어떤 수든 반으로 줄여 가면 0이 되기 바로 앞이 1이기 때문입니다.',
      walk: '8의 절반은 4, 4의 절반은 2, 2의 절반은 1입니다. 1의 절반은 0이므로 멈춥니다.',
      cost: '반씩 줄이므로 간격은 로그 N개쯤입니다. 십억이어도 29개입니다.',
      python: '나머지를 버리는 나눗셈은 빗금을 두 번 적습니다.',
      c: '정수끼리 나누면 소수점 아래가 저절로 버려집니다.',
      traps: [[[1, 4], '간격이 언제나 2, 4, 8 같은 수는 아닙니다. 앞의 간격을 그대로 반으로 나누세요.'], [[2, 3], '처음 간격이 1이면 1 하나만 적습니다.'], [[5], '간격마다 한 번씩만 적으면 되므로 아주 큰 수여도 금방 끝납니다.']],
    },
    python: raw`gaps = []
gap = n // 2
while gap > 0:
    gaps.append(gap)
    gap //= 2
print(*gaps)`,
    c: raw`for (int gap = n / 2; gap > 0; gap /= 2) {
    printf("%d%s", gap, gap > 1 ? " " : "\n");
}`,
    js: raw`const gaps = [];
for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) gaps.push(gap);
console.log(gaps.join(' '));`,
  },
  {
    id: 'AL-1602', title: '나와 한 무리인 자리', level: '입문', tags: ['무리', '나머지'],
    statement: '값 N개가 1번부터 N번 자리에 놓여 있습니다. 간격이 K이면 K칸씩 떨어진 자리끼리 한 무리입니다. P번 자리와 한 무리인 자리를 P까지 넣어 모두 구하세요.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 1, high: 100000, small: [1, 20] }, { name: 'k', what: '간격', low: 1, high: 'n', small: [1, 6] }, { name: 'p', what: '자리', low: 1, high: 'n', small: [1, 20] }] }, shape: 'line', output: '한 무리인 자리를 작은 것부터 공백으로 구분해 출력하세요.',
    samples: [['10 3 5', '2 5 8'], ['4 4 2', '2']],
    hidden: [
      ['간격으로 나누어떨어지는 자리인 경우', '9 3 6', '3 6 9'],
      ['간격이 1인 경우', '5 1 3', '1 2 3 4 5'],
      ['맨 끝자리인 경우', '7 4 7', '3 7'],
      ['무리에 하나뿐인 경우', '5 5 5', '5'],
      ['값이 아주 많은 경우', '100000 2 99999', () => repeat(50000, i => 2 * i + 1)],
    ],
    guide: {
      hints: ['5번에서 왼쪽으로 3칸, 오른쪽으로 3칸 가면 몇 번인가요?', '한 무리의 자리는 간격으로 나눈 나머지가 모두 같습니다. 가장 앞자리를 찾으면 나머지는 간격만큼 더해 가면 됩니다.', '가장 앞자리는 P에서 1을 뺀 수를 K로 나눈 나머지에 1을 더한 것입니다. 거기서 시작해 N을 넘지 않는 동안 K씩 더합니다.'],
      method: '자리를 1번부터 세므로 0번부터 센 것으로 바꾸어 나머지를 구한 뒤 다시 1을 더합니다. 이렇게 하면 나누어떨어지는 자리도 따로 다룰 필요가 없습니다.',
      walk: '5에서 1을 뺀 4를 3으로 나눈 나머지는 1이므로 가장 앞자리는 2입니다. 3씩 더해 2, 5, 8이고 다음은 11이라 넘칩니다.',
      cost: '무리의 크기만큼이므로 많아야 N번입니다.',
      python: 'range의 셋째 값에 간격을 적으면 건너뛰며 셉니다.',
      c: '반복문에서 1씩 더하는 대신 간격만큼 더합니다.',
      traps: [[[1, 4], '나누어떨어지는 자리에서 0번이 나오지 않는지 보세요. 자리는 1번부터입니다.'], [[2], '간격이 1이면 모두 한 무리입니다.'], [[3], 'P의 오른쪽만 보지 말고 왼쪽도 찾으세요.'], [[5], '모든 자리를 하나씩 확인해도 되지만 K씩 건너뛰면 더 빠릅니다.']],
    },
    python: raw`first = (p - 1) % k + 1  # 무리의 맨 앞자리
print(*range(first, n + 1, k))`,
    c: raw`int first = (p - 1) % k + 1;  // 무리의 맨 앞자리
for (int at = first; at <= n; at += k) {
    printf("%s%d", at == first ? "" : " ", at);
}
printf("\n");`,
    js: raw`const first = (p - 1) % k + 1; // 무리의 맨 앞자리
const seats = [];
for (let at = first; at <= n; at += k) seats.push(at);
console.log(seats.join(' '));`,
  },
  {
    id: 'AL-1603', title: '어긋난 짝의 수', level: '입문', tags: ['간격 비교', '견주기'],
    statement: '줄에서 K칸 떨어진 두 값을 한 짝으로 봅니다. 왼쪽 값이 오른쪽 값보다 크면 어긋난 짝입니다. 줄을 바꾸지 않고, 어긋난 짝이 모두 몇 쌍인지 구하세요.',
    spec: line(100000, [{ name: 'k', what: '간격', low: 1, high: 'n', small: [1, 4] }]), shape: 'one', output: '어긋난 짝의 수를 출력하세요. 없으면 0입니다.',
    samples: [['6 3\n5 2 9 1 8 3', '2'], ['3 1\n1 2 3', '0']],
    hidden: [
      ['바로 옆끼리 견주는 경우', '5 1\n5 4 3 2 1', '4'],
      ['같은 값이 짝인 경우', '4 2\n7 7 7 7', '0'],
      ['짝이 하나도 없는 경우', '3 3\n3 2 1', '0'],
      ['한 값이 두 짝에 드는 경우', '5 2\n9 1 5 1 2', '2'],
      ['값이 아주 많은 경우', () => '100000 50000\n' + repeat(100000, i => i < 50000 ? 2 : 1), '50000'],
    ],
    guide: {
      hints: ['첫째 값의 짝은 몇째 값인가요? 마지막 짝의 왼쪽은 몇째 값인가요?', '짝은 모두 N에서 K를 뺀 만큼 있습니다. 줄을 바꾸지 않으므로 하나씩 견주기만 하면 됩니다.', '왼쪽 자리를 처음부터 하나씩 옮기며 K칸 오른쪽의 값과 견줍니다. 왼쪽이 더 크면 하나 셉니다.'],
      method: '어긋난 짝이 하나도 없으면 그 간격으로는 이미 정렬된 줄입니다. 셸 정렬의 한 바퀴는 어긋난 짝을 모두 없애는 일입니다.',
      walk: '짝은 5와 1, 2와 8, 9와 3입니다. 5와 1, 9와 3이 어긋나 2쌍입니다.',
      cost: '짝마다 한 번 견주므로 값의 수만큼이면 됩니다.',
      python: 'zip으로 줄과 K칸 뒤에서 시작하는 줄을 나란히 볼 수 있습니다.',
      c: '오른쪽 자리가 배열을 넘지 않도록 반복의 끝을 정하세요.',
      traps: [[[1], '간격이 1이면 이웃한 값끼리 견줍니다.'], [[2], '값이 같으면 어긋난 짝이 아닙니다.'], [[3], '짝을 이룰 값이 없으면 답은 0입니다.'], [[4], '가운데 값은 왼쪽 짝과 오른쪽 짝에 모두 들어갑니다. 한 번 쓴 값을 빼지 마세요.'], [[5], '짝마다 줄 전체를 훑으면 느립니다.']],
    },
    python: raw`print(sum(a[i] > a[i + k] for i in range(n - k)))`,
    c: raw`int count = 0;
for (int i = 0; i + k < n; i++) {
    if (a[i] > a[i + k]) {
        count++;
    }
}
printf("%d\n", count);`,
    js: raw`let count = 0;
for (let i = 0; i + k < n; i++) {
  if (a[i] > a[i + k]) count++;
}
console.log(count);`,
  },
  {
    id: 'AL-1604', title: 'M번째 간격을 마친 줄', level: '기초', tags: ['중간 과정', '간격 줄이기'],
    statement: gapped + '간격은 N을 2로 나눈 몫에서 시작해 반씩 줄이며 1까지 씁니다. M번째 간격을 마친 뒤의 줄을 구하세요. 간격이 M개보다 적으면 끝까지 한 줄입니다.',
    spec: line(1000, [{ name: 'm', what: '마친 간격의 수', low: 1, high: 10, small: [1, 3] }], [1, 9], '값', 2), shape: 'line', output: '모든 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['6 1\n6 5 4 3 2 1', '3 2 1 6 5 4'], ['3 2\n3 1 2', '1 2 3']],
    hidden: [
      ['두 번째 간격까지 하는 경우', '8 2\n8 7 6 5 4 3 2 1', '2 1 4 3 6 5 8 7'],
      ['무리에 값이 셋인 경우', '7 1\n7 6 5 4 3 2 1', '1 3 2 4 6 5 7'],
      ['간격을 모두 쓴 경우', '6 10\n4 9 1 1 9 4', '1 1 4 4 9 9'],
      ['값이 두 개인 경우', '2 1\n2 1', '1 2'],
      ['값이 많은 경우', () => '1000 1\n' + repeat(1000, i => 1000 - i), () => repeat(1000, i => i < 500 ? 500 - i : 1500 - i)],
    ],
    guide: {
      hints: ['값이 6개면 첫 간격은 얼마이고, 어떤 자리끼리 견주나요?', '간격 하나를 마칠 때마다 간격을 반으로 줄이고, 마친 수를 셉니다.', '간격을 N의 절반으로 두고 시작합니다. 간격이 0보다 크고 아직 M번을 채우지 않은 동안, 그 간격으로 삽입 정렬을 하고 간격을 반으로 줄입니다.'],
      method: '첫 간격을 마치면 앞 절반에 작은 값이, 뒤 절반에 큰 값이 많아집니다. 간격이 줄수록 값이 제자리에 가까워집니다.',
      walk: '간격은 3입니다. 6과 3, 5와 2, 4와 1이 자리를 바꾸어 3 2 1 6 5 4가 됩니다.',
      cost: '값이 1,000개면 간격은 9개이고, 간격마다 천 번쯤에서 많아야 수만 번 밉니다.',
      python: '함수가 리스트를 직접 고치므로 돌려받지 않아도 줄이 바뀝니다.',
      c: '배열을 함수에 넘기면 함수 안에서 고친 것이 그대로 남습니다.',
      traps: [[[1], '간격을 1씩 줄이는 것이 아니라 반으로 줄입니다.'], [[2], '한 무리에 값이 셋이면 K칸씩 두 번 거슬러 갈 수 있습니다.'], [[3], 'M이 간격의 수보다 크면 정렬이 끝난 줄입니다. 간격이 0이 된 뒤에도 돌지 않게 하세요.'], [[4, 5], '첫 간격이 1인 경우와 큰 간격에서 한 번만 하는 경우를 확인하세요.']],
    },
    python: { top: pyPass, body: raw`gap = n // 2
while gap > 0 and m > 0:
    one_pass(a, gap)
    gap //= 2
    m -= 1
print(*a)` },
    c: { top: cPass, body: raw`for (int gap = n / 2; gap > 0 && m > 0; gap /= 2, m--) {
    one_pass(a, n, gap);
}
` + cPrint },
    js: { top: jsPass, body: raw`let gap = Math.floor(n / 2);
for (let round = 0; round < m && gap > 0; round++) {
  onePass(a, gap);
  gap = Math.floor(gap / 2);
}
console.log(a.join(' '));` },
  },
  {
    id: 'AL-1605', title: '간격마다 민 횟수', level: '기초', tags: ['이동 횟수', '간격 비교'],
    statement: gapped + '간격을 N의 절반에서 시작해 반씩 줄이며 1까지 셸 정렬을 합니다. 간격마다 값을 민 횟수를 차례대로 구하세요. 집은 값을 빈자리에 놓는 것은 세지 않습니다.',
    spec: line(2000, [], [1, 9], '값', 2), shape: 'line', output: '간격이 큰 것부터 민 횟수를 공백으로 구분해 출력하세요.',
    samples: [['4\n4 3 2 1', '2 2'], ['2\n5 9', '0']],
    hidden: [
      ['한 값이 여러 칸을 지나는 경우', '5\n5 4 3 2 1', '4 0'],
      ['이미 정렬된 경우', '6\n1 2 3 4 5 6', '0 0'],
      ['같은 값이 있는 경우', '6\n3 1 3 1 3 1', '2 0'],
      ['간격 1에서만 미는 경우', '4\n2 1 4 3', '0 2'],
      ['값이 많은 경우', () => '2000\n' + repeat(2000, i => 2000 - i), () => { const a = Array.from({ length: 2000 }, (_, i) => 2000 - i), out: number[] = []; for (let gap = 1000; gap > 0; gap = Math.floor(gap / 2)) { let moved = 0; for (let i = gap; i < a.length; i++) { const v = a[i]; let j = i; while (j >= gap && a[j - gap] > v) { a[j] = a[j - gap]; j -= gap; moved++; } a[j] = v; } out.push(moved); } return out.join(' '); }],
    ],
    guide: {
      hints: ['예시 1에서 간격 2일 때 자리를 옮긴 값은 무엇무엇인가요?', '값 하나가 뒤로 밀릴 때마다 한 번입니다. 집은 값이 두 번 거슬러 가면 두 번 센 것입니다.', '간격마다 횟수를 0으로 두고 시작합니다. K칸 왼쪽의 값을 뒤로 옮길 때마다 하나 늘리고, 간격을 마치면 적어 둡니다.'],
      method: '큰 간격에서 한 번 밀면 여러 칸을 뛰므로, 간격 1에서 밀어야 할 횟수가 크게 줄어듭니다. 삽입 정렬만 했다면 예시 1은 6번입니다.',
      walk: '간격 2에서 4와 3을 한 번씩 밀어 2번이고 줄은 2 1 4 3입니다. 간격 1에서 2와 4를 밀어 다시 2번입니다.',
      cost: '반씩 줄이는 간격은 아주 나쁜 입력에서 N의 제곱까지 늘 수 있지만 보통은 훨씬 적습니다.',
      python: '함수가 민 횟수를 돌려주게 하면 간격마다 바로 모을 수 있습니다.',
      c: '간격이 바뀔 때마다 세는 변수를 0으로 되돌려야 합니다.',
      traps: [[[1], '집은 값의 수가 아니라 민 횟수입니다. 한 값이 두 번 거슬러 가면 두 번입니다.'], [[2, 4], '밀지 않은 간격도 0으로 적어야 합니다. 빠뜨리면 개수가 맞지 않습니다.'], [[3], '값이 같을 때는 밀지 않으므로 세지 않습니다.'], [[5], '간격마다 따로 센 것인지, 앞의 횟수에 더해지지 않았는지 보세요.']],
    },
    python: { top: pyPass, body: raw`counts = []
gap = n // 2
while gap > 0:
    counts.append(one_pass(a, gap))
    gap //= 2
print(*counts)` },
    c: { top: cPass, body: raw`for (int gap = n / 2; gap > 0; gap /= 2) {
    printf("%d%s", one_pass(a, n, gap), gap > 1 ? " " : "\n");
}` },
    js: { top: jsPass, body: raw`const counts = [];
for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) counts.push(onePass(a, gap));
console.log(counts.join(' '));` },
  },
  {
    id: 'AL-1606', title: '이미 맞는 간격', level: '기초', tags: ['간격 정렬', '모든 간격'],
    statement: '줄에서 K칸 떨어진 두 값을 모두 보았을 때 왼쪽이 오른쪽보다 큰 짝이 하나도 없으면, 이 줄은 간격 K로 정렬된 줄입니다. 1부터 N-1까지의 간격 가운데 이 줄이 이미 정렬된 간격을 모두 구하세요.',
    spec: line(1500, [], [1, 6], '값', 2), shape: 'line', output: '간격을 작은 것부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['5\n2 1 4 3 5', '2 3 4'], ['3\n3 2 1', '0']],
    hidden: [
      ['모든 간격이 맞는 경우', '4\n1 1 2 2', '1 2 3'],
      ['가운데 간격만 어긋나는 경우', '5\n3 1 2 4 5', '3 4'],
      ['간격 2는 맞지만 3은 아닌 경우', '6\n1 5 2 6 3 7', '2 4 5'],
      ['값이 두 개인 경우', '2\n9 4', '0'],
      ['값이 많은 경우', () => '1500\n' + repeat(1500, i => i % 2 ? i : i + 2), () => repeat(1498, i => i + 2)],
    ],
    guide: {
      hints: ['예시 1에서 간격 1로는 어떤 짝이 어긋나나요?', '간격마다 따로 확인하면 됩니다. 어긋난 짝을 하나라도 만나면 그 간격은 더 볼 필요가 없습니다.', '간격을 1부터 N-1까지 바꾸어 가며, 왼쪽 자리를 처음부터 옮겨 K칸 오른쪽과 견줍니다. 끝까지 어긋난 짝이 없으면 답에 넣습니다.'],
      method: '간격 K로 정렬된 줄은 2K, 3K로도 정렬되어 있습니다. K칸씩 이어지는 값들이 차례로 커지기 때문입니다. 하지만 K+1로는 아닐 수 있습니다.',
      walk: '간격 1은 2와 1에서 어긋납니다. 간격 2는 2와 4, 1과 3, 4와 5가 모두 맞고, 3과 4도 맞습니다.',
      cost: '간격마다 많아야 N번 견주므로 N의 제곱의 절반쯤입니다. 1,500개면 백만 번 남짓입니다.',
      python: 'all에 조건을 차례로 넣으면 어긋난 짝에서 바로 멈춥니다.',
      c: '간격마다 어긋난 짝이 있었는지를 적는 변수를 새로 두세요.',
      traps: [[[1], '값이 같은 짝은 어긋난 것이 아닙니다.'], [[2, 3], '작은 간격이 맞지 않아도 큰 간격은 맞을 수 있고, 그 반대도 있습니다. 간격마다 따로 보세요.'], [[4], '맞는 간격이 없으면 빈 줄이 아니라 0입니다.'], [[5], '간격마다 실제로 정렬해 보면 느립니다. 견주기만 하면 됩니다.']],
    },
    python: raw`fits = [k for k in range(1, n) if all(a[i] <= a[i + k] for i in range(n - k))]
print(*(fits or [0]))`,
    c: raw`int found = 0;
for (int k = 1; k < n; k++) {
    int fits = 1;
    for (int i = 0; fits && i + k < n; i++) {
        if (a[i] > a[i + k]) {
            fits = 0;
        }
    }
    if (fits) {
        printf("%s%d", found ? " " : "", k);
        found = 1;
    }
}
printf("%s\n", found ? "" : "0");`,
    js: raw`const fits = [];
for (let k = 1; k < n; k++) {
  let i = 0;
  while (i + k < n && a[i] <= a[i + k]) i++;
  if (i + k === n) fits.push(k);
}
console.log(fits.join(' ') || '0');`,
  },
  {
    id: 'AL-1607', title: '세 배씩 커지는 간격', level: '기초', tags: ['간격 수열', '비교 횟수'],
    statement: gapped + '간격으로 1, 4, 13, 40처럼 앞의 간격에 3을 곱하고 1을 더한 수를 씁니다. N보다 작은 간격만 골라 큰 것부터 차례로 하고 1에서 끝냅니다. 두 값을 견준 횟수가 모두 몇 번인지 구하세요.',
    spec: line(2000, [], [1, 9], '값', 2), shape: 'one', output: '견준 횟수를 출력하세요.',
    samples: [['3\n3 2 1', '3'], ['2\n2 1', '1']],
    hidden: [
      ['이미 정렬된 경우', '5\n1 2 3 4 5', '5'],
      ['간격이 둘인 경우', '6\n6 5 4 3 2 1', '9'],
      ['값의 수가 간격과 같은 경우', '4\n4 1 3 2', '6'],
      ['같은 값뿐인 경우', '5\n2 2 2 2 2', '5'],
      ['값이 많은 경우', () => '2000\n' + repeat(2000, i => i + 1), () => String([1093, 364, 121, 40, 13, 4, 1].reduce((sum, gap) => sum + 2000 - gap, 0))],
    ],
    guide: {
      hints: ['값을 하나 집었을 때, 밀지 않고 멈추어도 몇 번 견준 것인가요?', '왼쪽에 견줄 값이 있으면 반드시 한 번 견줍니다. 더 크면 밀고 다시 견주고, 크지 않으면 그 비교를 끝으로 멈춥니다.', '먼저 N보다 작은 가장 큰 간격을 구합니다. 간격마다 삽입 정렬을 하면서 두 값을 견줄 때마다 셉니다. 다음 간격은 1을 빼고 3으로 나눈 몫입니다.'],
      method: '밀 때의 비교와 멈출 때의 비교를 모두 세어야 합니다. 왼쪽 끝에 닿아 멈춘 때는 견줄 값이 없으므로 세지 않습니다.',
      walk: '값이 3개라 간격은 1뿐입니다. 2를 집어 한 번, 1을 집어 두 번 견주어 모두 3번입니다.',
      cost: '이 간격을 쓰면 가장 나쁜 때에도 N의 제곱보다 훨씬 적게 걸린다고 알려져 있습니다.',
      python: '반복문의 조건에서 견주지 말고, 안에서 세고 견준 뒤 멈추면 헷갈리지 않습니다.',
      c: '세는 줄이 견주는 줄보다 앞에 있는지 확인하세요.',
      traps: [[[1, 4], '밀지 않고 멈춘 비교도 한 번입니다. 민 횟수와 다릅니다.'], [[2], '간격 4로 먼저 한 뒤 간격 1로 합니다. 두 간격의 비교를 모두 더합니다.'], [[3], 'N이 4이면 간격 4는 쓰지 않습니다. N보다 작은 간격만 씁니다.'], [[5], '간격을 큰 것부터 쓰는지, 1에서 끝나는지 보세요.']],
    },
    python: raw`gap = 1
while gap * 3 + 1 < n:
    gap = gap * 3 + 1
count = 0
while gap > 0:
    for i in range(gap, n):
        value, at = a[i], i
        while at >= gap:
            count += 1  # 견줄 때마다 센다
            if a[at - gap] <= value:
                break
            a[at] = a[at - gap]
            at -= gap
        a[at] = value
    gap //= 3  # 40, 13, 4, 1로 돌아간다
print(count)`,
    c: raw`int gap = 1, count = 0;
while (gap * 3 + 1 < n) {
    gap = gap * 3 + 1;
}
for (; gap > 0; gap /= 3) {  // 40, 13, 4, 1로 돌아간다
    for (int i = gap; i < n; i++) {
        int value = a[i], at = i;
        while (at >= gap) {
            count++;  // 견줄 때마다 센다
            if (a[at - gap] <= value) {
                break;
            }
            a[at] = a[at - gap];
            at -= gap;
        }
        a[at] = value;
    }
}
printf("%d\n", count);`,
    js: raw`let gap = 1, count = 0;
while (gap * 3 + 1 < n) gap = gap * 3 + 1;
for (; gap > 0; gap = Math.floor(gap / 3)) { // 40, 13, 4, 1로 돌아간다
  for (let i = gap; i < n; i++) {
    const value = a[i];
    let at = i;
    while (at >= gap) {
      count++; // 견줄 때마다 센다
      if (a[at - gap] <= value) break;
      a[at] = a[at - gap];
      at -= gap;
    }
    a[at] = value;
  }
}
console.log(count);`,
  },
  {
    id: 'AL-1608', title: '팔 길이가 정해진 로봇', level: '중급', tags: ['무리 정렬', '가장 큰 간격'],
    statement: '로봇은 꼭 K칸 떨어진 두 상자만 서로 바꿀 수 있고, 몇 번이든 바꿀 수 있습니다. 한 줄로 놓인 상자를 가벼운 것부터 늘어놓을 수 있는 K 가운데 가장 큰 것을 구하세요. K는 1 이상 N 이하이고, K가 N이면 아무것도 바꿀 수 없습니다.',
    spec: { head: [{ name: 'n', what: '상자 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '무게', low: 1, high: 10000, small: [1, 9] }], extra: { fix: ({ lists }, { int, chance }) => { if (!chance(0.8)) return; const [row] = lists.a; row.sort((x, y) => x - y); const i = int(0, row.length - 1), j = int(0, row.length - 1); [row[i], row[j]] = [row[j], row[i]]; } } }, shape: 'one', output: '가장 큰 K를 출력하세요.',
    samples: [['4\n2 1 4 3', '1'], ['3\n1 2 2', '3']],
    hidden: [
      ['작은 K는 안 되고 큰 K가 되는 경우', '4\n4 2 3 1', '3'],
      ['두 무리로 나누어 되는 경우', '6\n5 2 3 4 1 6', '4'],
      ['같은 무게가 있는 경우', '5\n2 2 1 2 2', '2'],
      ['상자가 하나인 경우', '1\n8', '1'],
      ['상자가 많은 경우', () => '1000\n' + repeat(1000, i => i < 500 ? i + 501 : i - 499), '500'],
    ],
    guide: {
      hints: ['K칸 떨어진 상자끼리만 바꾸면, 한 상자가 갈 수 있는 자리는 어디어디인가요?', '한 무리 안에서는 어떤 순서로든 놓을 수 있습니다. 무리마다 가벼운 것부터 놓은 모습이 전체로도 정렬되었는지 보면 됩니다.', 'K를 N부터 하나씩 줄입니다. K칸씩 떨어진 상자들을 모아 정렬해 제자리에 넣고, 정렬된 줄과 같으면 그 K가 답입니다.'],
      method: '간격 K로 정렬한 결과는 무리마다 하나로 정해집니다. 간격 1은 언제나 되므로 답은 반드시 있습니다.',
      walk: 'K가 4면 아무것도 바꾸지 못합니다. K가 3이면 2와 3이 이미 맞는 순서이고, K가 2면 2와 4, 1과 3도 이미 맞아 줄이 그대로입니다. 모두 안 되므로 답은 1입니다.',
      cost: 'K마다 모든 상자를 정렬하므로 N의 제곱에 로그 N을 곱한 만큼입니다. 1,000개면 천만 번쯤입니다.',
      python: '시작과 간격을 적은 조각에 정렬한 조각을 그대로 넣을 수 있습니다.',
      c: '무리를 따로 모으지 않고 간격 K의 삽입 정렬을 해도 됩니다. 큰 K에서는 무리가 작아 금방 끝납니다.',
      traps: [[[1], '작은 K가 안 된다고 큰 K도 안 되는 것은 아닙니다. 모두 확인하세요.'], [[2, 5], '무리가 정렬되었는지가 아니라 전체가 정렬되었는지 봅니다.'], [[3], '무게가 같은 상자는 어느 것이 앞이어도 됩니다. 값으로 견주세요.'], [[4], '이미 정렬된 줄이면 답은 N입니다.']],
    },
    python: raw`goal = sorted(a)
for k in range(n, 0, -1):
    line = a[:]
    for start in range(min(k, n - k)):
        line[start::k] = sorted(line[start::k])
    if line == goal:
        print(k)
        break`,
    c: { top: cPass, body: raw`int k = n;
for (; k > 1; k--) {
    int line[1000], fits = 1;
    for (int i = 0; i < n; i++) {
        line[i] = a[i];
    }
    one_pass(line, n, k);
    for (int i = 1; i < n; i++) {
        if (line[i - 1] > line[i]) {
            fits = 0;
        }
    }
    if (fits) {
        break;
    }
}
printf("%d\n", k);` },
    js: { top: jsPass, body: raw`let k = n;
for (; k > 1; k--) {
  const line = [...a];
  onePass(line, k);
  if (line.every((value, i) => i === 0 || line[i - 1] <= value)) break;
}
console.log(k);` },
  },
  {
    id: 'AL-1609', title: '첫 간격을 잘 고르면', level: '중급', tags: ['이동 횟수', '가장 좋은 간격'],
    statement: gapped + '두 번만 합니다. 먼저 간격 G로 한 번 하고, 이어서 간격 1로 한 번 합니다. 값을 민 횟수를 두 번 모두 더해 가장 적게 되는 G와 그때의 횟수를 구하세요. G는 1 이상 N-1 이하이고, 여러 개면 가장 작은 G입니다.',
    spec: line(200, [], [1, 9], '값', 2), shape: 'line', output: 'G와 민 횟수를 공백으로 구분해 출력하세요.',
    samples: [['4\n4 2 3 1', '3 1'], ['2\n5 1', '1 1']],
    hidden: [
      ['가운데쯤이 가장 좋은 경우', '6\n4 5 6 1 2 3', '3 3'],
      ['간격 1이 가장 좋은 경우', '4\n2 1 4 3', '1 2'],
      ['같은 값이 있는 경우', '5\n3 3 1 3 1', '4 2'],
      ['이미 정렬된 경우', '3\n1 2 3', '1 0'],
      ['값이 많은 경우', () => '200\n' + repeat(200, i => i < 100 ? i + 101 : i - 99), '100 100'],
    ],
    guide: {
      hints: ['예시 1에서 간격 3으로 한 번 하면 어떤 값끼리 바뀌고, 그 뒤에 할 일이 남나요?', '값의 수가 적으므로 G를 모두 해 볼 수 있습니다. G마다 처음 줄에서 새로 시작해야 합니다.', 'G를 1부터 바꾸어 가며 줄을 복사합니다. 간격 G로 민 횟수에 간격 1로 민 횟수를 더하고, 지금까지보다 적을 때만 답을 바꿉니다.'],
      method: '크게 뛰면 한 번에 여러 칸을 줄이지만, 잘못 뛰면 간격 1에서 다시 밀어야 합니다. 그래서 간격을 어떻게 고르는지가 셸 정렬의 빠르기를 정합니다.',
      walk: '간격 3에서 4와 1을 한 번에 바꾸면 1 2 3 4가 되어 더 밀 것이 없습니다. 그래서 간격 3에 1번입니다.',
      cost: 'G마다 많아야 N의 제곱의 절반쯤 밉니다. 200개면 모두 몇백만 번 안에 끝납니다.',
      python: '대괄호와 쌍점으로 복사해 두어야 처음 줄이 바뀌지 않습니다.',
      c: 'G마다 다른 배열에 옮겨 담은 뒤 그 배열만 고치세요.',
      traps: [[[1, 5], '언제나 절반이 가장 좋은 것은 아니지만, 앞뒤 절반이 바뀐 줄에서는 꼭 맞습니다.'], [[2, 4], 'G가 1이면 첫 번째에서 이미 끝나고 두 번째에는 밀 것이 없습니다.'], [[3], '횟수가 같으면 작은 G를 골라야 합니다. 적을 때만 바꾸세요.']],
    },
    python: { top: pyPass, body: raw`best = None
for g in range(1, n):
    line = a[:]  # G마다 처음 줄에서 시작한다
    total = one_pass(line, g) + one_pass(line, 1)
    if best is None or total < best[1]:
        best = (g, total)
print(*best)` },
    c: { top: cPass, body: raw`int gap = 0, least = 0;
for (int g = 1; g < n; g++) {
    int line[200];
    for (int i = 0; i < n; i++) {
        line[i] = a[i];  // G마다 처음 줄에서 시작한다
    }
    int total = one_pass(line, n, g);
    total += one_pass(line, n, 1);
    if (gap == 0 || total < least) {
        gap = g;
        least = total;
    }
}
printf("%d %d\n", gap, least);` },
    js: { top: jsPass, body: raw`let gap = 0, least = Infinity;
for (let g = 1; g < n; g++) {
  const line = [...a]; // G마다 처음 줄에서 시작한다
  const total = onePass(line, g) + onePass(line, 1);
  if (total < least) [gap, least] = [g, total];
}
console.log(gap, least);` },
  },
  {
    id: 'AL-1610', title: '뒤바뀐 동점자', level: '중급', tags: ['안정 정렬', '번호 함께 옮기기'],
    statement: '선수 N명이 1번부터 차례로 서 있고 저마다 기록이 있습니다. 기록만 보고 셸 정렬을 합니다. ' + gapped + '간격은 N의 절반에서 시작해 반씩 줄이며 1까지 씁니다. 끝난 뒤 앞에서부터 선수의 번호를 구하세요. 기록이 같은 선수의 순서는 정렬한 결과 그대로입니다.',
    spec: { head: [{ name: 'n', what: '선수 수', low: 1, high: 2000 }], lists: [{ name: 'a', count: 'n', what: '기록', low: 1, high: 10000, small: [1, 4] }] }, shape: 'line', output: '선수의 번호를 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['4\n30 20 10 25', '3 2 4 1'], ['3\n5 6 7', '1 2 3']],
    hidden: [
      ['동점자의 순서가 뒤바뀌는 경우', '4\n2 2 1 3', '3 2 1 4'],
      ['모두 같은 기록인 경우', '5\n7 7 7 7 7', '1 2 3 4 5'],
      ['동점자가 여러 무리인 경우', '6\n3 1 3 1 3 1', '4 2 6 1 5 3'],
      ['선수가 한 명인 경우', '1\n9', '1'],
      ['선수가 많은 경우', () => '2000\n' + repeat(2000, i => 2000 - i), () => repeat(2000, i => 2000 - i)],
    ],
    guide: {
      hints: ['기록만 옮기면 누구의 기록인지 알 수 없습니다. 무엇을 함께 옮겨야 할까요?', '기록을 옮길 때마다 번호도 똑같이 옮깁니다. 견줄 때는 기록만 봅니다.', '번호만 담은 줄을 1부터 N까지 만들고, 번호가 가리키는 기록끼리 견주며 번호를 옮깁니다. 간격을 반씩 줄여 1까지 되풀이합니다.'],
      method: '멀리 뛰는 동안 사이에 있는 같은 기록의 선수를 지나쳐 버립니다. 그래서 셸 정렬은 처음 순서를 지켜 주지 않습니다. 안정 정렬이 아니라는 뜻입니다.',
      walk: '간격 2에서 30과 10이 바뀌어 3번, 2번, 1번, 4번이 됩니다. 간격 1에서 4번의 25가 30보다 작아 앞으로 와 3 2 4 1입니다.',
      cost: '번호를 함께 옮겨도 하는 일의 수는 기록만 정렬할 때와 같습니다.',
      python: '기본으로 있는 정렬은 처음 순서를 지키므로 이 문제의 답과 다를 수 있습니다.',
      c: '번호 배열을 하나 더 두고 기록 배열은 그대로 두면 옮길 것이 하나뿐입니다.',
      traps: [[[1, 3], '기록이 같은 선수의 번호가 거꾸로 될 수 있습니다. 번호로 다시 정렬하지 마세요.'], [[2], '기록이 같으면 밀지 않으므로 처음 순서가 그대로입니다.'], [[4, 5], '한 명일 때와 모두 거꾸로일 때를 확인하세요.']],
    },
    python: raw`order = list(range(n))
gap = n // 2
while gap > 0:
    for i in range(gap, n):
        who, at = order[i], i
        while at >= gap and a[order[at - gap]] > a[who]:  # 기록만 견준다
            order[at] = order[at - gap]
            at -= gap
        order[at] = who
    gap //= 2
print(*[who + 1 for who in order])`,
    c: raw`int order[2000];
for (int i = 0; i < n; i++) {
    order[i] = i;
}
for (int gap = n / 2; gap > 0; gap /= 2) {
    for (int i = gap; i < n; i++) {
        int who = order[i], at = i;
        while (at >= gap && a[order[at - gap]] > a[who]) {  // 기록만 견준다
            order[at] = order[at - gap];
            at -= gap;
        }
        order[at] = who;
    }
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", order[i] + 1);
}
printf("\n");`,
    js: raw`const order = a.map((_, i) => i);
for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
  for (let i = gap; i < n; i++) {
    const who = order[i];
    let at = i;
    while (at >= gap && a[order[at - gap]] > a[who]) { // 기록만 견준다
      order[at] = order[at - gap];
      at -= gap;
    }
    order[at] = who;
  }
}
console.log(order.map(who => who + 1).join(' '));`,
  },
]);
