import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const line = (what: string, max = 1000, more: readonly Head[] = [], small: readonly [number, number] = [1, 9]): InputSpec =>
  ({ head: [{ name: 'n', what: what === '값' ? '값의 수' : '사람 수', low: 1, high: max }, ...more], lists: [{ name: 'a', count: 'n', what, low: 1, high: 10000, small }] });
const pass = '한 바퀴는 맨 앞의 두 값부터 이웃한 두 값을 차례로 견주어, 앞의 값이 더 크면 서로 바꾸는 일을 끝까지 한 번 하는 것입니다. ';

export default topicSet('algo-bubble-sort', '버블 정렬', [
  {
    id: 'AL-0301', title: '한 바퀴 돌고 난 줄', level: '입문', tags: ['이웃 비교', '교환'],
    statement: pass + '한 바퀴만 돌고 난 뒤의 줄을 구하세요.',
    spec: line('값', 10000), shape: 'line', output: '한 바퀴 뒤의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5\n9 1 4 2 8', '1 4 2 8 9'], ['2\n1 2', '1 2']],
    hidden: [
      ['들고 가는 값이 바뀌는 경우', '5\n3 1 5 2 4', '1 3 2 4 5'],
      ['점점 작아지는 경우', '4\n4 3 2 1', '3 2 1 4'],
      ['같은 값이 있는 경우', '5\n2 2 1 2 1', '2 1 2 1 2'],
      ['값이 하나인 경우', '1\n7', '7'],
      ['값이 아주 많은 경우', () => '10000\n' + repeat(10000, i => i % 2 ? i : i + 2), () => repeat(10000, i => i + 1)],
    ],
    guide: {
      hints: ['예시 1에서 9가 어떻게 옮겨 가는지 한 번씩 적어 보세요.', '바꾼 다음에는 바뀐 줄에서 다음 두 값을 견줍니다. 큰 값을 손에 들고 뒤로 가는 것과 같습니다.', '첫째와 둘째부터 시작해 마지막 두 값까지 갑니다. 앞이 더 크면 바꾸고, 아니면 그대로 둔 채 한 칸 옮깁니다.'],
      method: '한 바퀴가 끝나면 가장 큰 값이 반드시 맨 뒤에 있습니다. 가는 동안 더 큰 값을 만나면 들고 있던 값은 그 자리에 내려놓습니다.',
      walk: '9가 1, 4, 2, 8과 차례로 자리를 바꾸어 맨 뒤로 갑니다. 줄은 1 4 2 8 9가 됩니다.',
      cost: '이웃한 쌍이 N보다 하나 적으므로 값의 수만큼입니다.',
      python: '두 값을 한 줄에서 서로 바꿀 수 있어 임시 변수가 필요 없습니다.',
      c: '바꿀 때는 한 값을 임시 변수에 담아 두어야 잃어버리지 않습니다.',
      traps: [[[1], '가장 큰 값만 뒤로 보내는 것이 아닙니다. 가는 길의 작은 교환도 모두 일어납니다.'], [[2], '바뀐 줄에서 계속 견주어야 합니다. 처음 줄의 값으로 견주지 마세요.'], [[3], '값이 같으면 바꾸지 않습니다.'], [[4, 5], '마지막 쌍까지 보되 배열 밖을 읽지 마세요.']],
    },
    python: raw`for i in range(n - 1):
    if a[i] > a[i + 1]:
        a[i], a[i + 1] = a[i + 1], a[i]
print(*a)`,
    c: raw`for (int i = 0; i + 1 < n; i++) {
    if (a[i] > a[i + 1]) {
        int larger = a[i];
        a[i] = a[i + 1];
        a[i + 1] = larger;
    }
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`for (let i = 0; i < n - 1; i++) {
  if (a[i] > a[i + 1]) [a[i], a[i + 1]] = [a[i + 1], a[i]];
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0302', title: '자리를 모두 몇 번 바꿀까', level: '입문', tags: ['교환 횟수', '반복 정렬'],
    statement: pass + '작은 것부터 모두 늘어설 때까지 바퀴를 되풀이합니다. 두 값을 서로 바꾼 일이 모두 몇 번인지 구하세요.',
    spec: line('값'), shape: 'one', output: '바꾼 횟수를 출력하세요.',
    samples: [['4\n4 1 2 3', '3'], ['3\n1 2 2', '0']],
    hidden: [
      ['여러 바퀴를 도는 경우', '4\n4 3 2 1', '6'],
      ['같은 값이 섞인 경우', '5\n3 1 3 1 2', '5'],
      ['마지막 값이 가장 작은 경우', '5\n2 3 4 5 1', '4'],
      ['값이 하나인 경우', '1\n5', '0'],
      ['값이 많은 경우', () => '1000\n' + repeat(1000, i => 1000 - i), '499500'],
    ],
    guide: {
      hints: ['한 바퀴를 돈 뒤에도 순서가 맞지 않는 줄을 하나 만들어 보세요.', '정렬을 그대로 하면서, 바꿀 때마다 수를 하나씩 늘리면 됩니다.', '바퀴를 N보다 하나 적은 번까지 되풀이합니다. 바퀴마다 뒤쪽에 자리를 잡은 값은 빼고 견줍니다. 바꿀 때마다 횟수를 늘립니다.'],
      method: '이웃을 한 번 바꿀 때마다 순서가 어긋난 쌍이 꼭 하나씩 줄어듭니다. 그래서 바꾼 횟수는 처음에 어긋나 있던 쌍의 수와 같습니다.',
      walk: '4가 1, 2, 3과 차례로 바뀌어 3번입니다. 그다음에는 바꿀 것이 없습니다.',
      cost: '가장 나쁠 때 N의 제곱을 반으로 나눈 만큼 견줍니다.',
      python: '두 번 겹친 반복문이면 됩니다. 안쪽의 범위가 바퀴마다 하나씩 줄어듭니다.',
      c: 'N이 1,000이면 횟수는 많아야 499,500이므로 int로 충분합니다.',
      traps: [[[1], '한 바퀴로 끝나지 않을 수 있습니다. 정렬이 끝날 때까지 세세요.'], [[2], '같은 값은 바꾸지 않으므로 세지 않습니다.'], [[3], '작은 값이 맨 뒤에 있으면 한 바퀴에 한 칸씩만 앞으로 옵니다.'], [[4, 5], '값이 하나일 때와 모두 거꾸로일 때를 확인하세요.']],
    },
    python: raw`count = 0
for end in range(n - 1, 0, -1):
    for i in range(end):
        if a[i] > a[i + 1]:
            a[i], a[i + 1] = a[i + 1], a[i]
            count += 1
print(count)`,
    c: raw`int count = 0;
for (int end = n - 1; end > 0; end--) {
    for (int i = 0; i < end; i++) {
        if (a[i] > a[i + 1]) {
            int larger = a[i];
            a[i] = a[i + 1];
            a[i + 1] = larger;
            count++;
        }
    }
}
printf("%d\n", count);`,
    js: raw`let count = 0;
for (let end = n - 1; end > 0; end--) {
  for (let i = 0; i < end; i++) {
    if (a[i] > a[i + 1]) {
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      count++;
    }
  }
}
console.log(count);`,
  },
  {
    id: 'AL-0303', title: '몇 바퀴 만에 멈출까', level: '입문', tags: ['멈추는 조건', '바퀴 수'],
    statement: pass + '한 번도 바꾸지 않은 바퀴가 나오면 정렬이 끝난 것이므로 멈춥니다. 바꾸지 않은 마지막 바퀴까지 넣어 모두 몇 바퀴를 도는지 구하세요.',
    spec: line('값'), shape: 'one', output: '바퀴의 수를 출력하세요.',
    samples: [['5\n2 1 3 4 5', '2'], ['3\n1 1 2', '1']],
    hidden: [
      ['작은 값이 맨 뒤에 있는 경우', '4\n2 3 4 1', '4'],
      ['큰 값이 맨 앞에 있는 경우', '5\n5 1 2 3 4', '2'],
      ['모두 거꾸로인 경우', '5\n5 4 3 2 1', '5'],
      ['값이 하나인 경우', '1\n9', '1'],
      ['값이 많고 하나만 어긋난 경우', () => '1000\n' + repeat(1000, i => i === 999 ? 1 : i + 2), '1000'],
    ],
    guide: {
      hints: ['정렬이 끝났다는 것을 어떻게 알 수 있을까요?', '바퀴마다 바꾼 일이 있었는지를 표시해 두고, 없었으면 멈춥니다.', '바퀴 수를 0으로 두고 되풀이합니다. 바퀴를 시작할 때 수를 늘리고 표시를 지웁니다. 바꾸면 표시합니다. 끝났을 때 표시가 없으면 멈춥니다.'],
      method: '일찍 멈추면 이미 거의 정렬된 줄에서 빨라집니다. 그래도 작은 값 하나가 맨 뒤에 있으면 바퀴 수는 줄지 않습니다.',
      walk: '첫 바퀴에서 2와 1을 바꿉니다. 둘째 바퀴에서는 바꾸지 않아 멈추므로 2바퀴입니다.',
      cost: '바퀴마다 N만큼 견주므로 가장 나쁠 때 N의 제곱입니다.',
      python: 'while True로 시작하고 바꾸지 않았을 때 break로 나오면 됩니다.',
      c: 'do while을 쓰면 적어도 한 바퀴를 도는 뜻이 그대로 드러납니다.',
      traps: [[[1, 5], '어긋난 곳이 하나뿐이어도 작은 값은 한 바퀴에 한 칸씩만 앞으로 옵니다.'], [[2], '큰 값은 한 바퀴에 끝까지 갑니다.'], [[3], '마지막에 확인만 하는 바퀴도 셉니다.'], [[4], '처음부터 정렬되어 있어도 한 바퀴는 돕니다.']],
    },
    python: raw`rounds = 0
while True:
    rounds += 1
    changed = False
    for i in range(n - 1):
        if a[i] > a[i + 1]:
            a[i], a[i + 1] = a[i + 1], a[i]
            changed = True
    if not changed:
        break
print(rounds)`,
    c: raw`int rounds = 0, changed;
do {
    rounds++;
    changed = 0;
    for (int i = 0; i + 1 < n; i++) {
        if (a[i] > a[i + 1]) {
            int larger = a[i];
            a[i] = a[i + 1];
            a[i + 1] = larger;
            changed = 1;
        }
    }
} while (changed);
printf("%d\n", rounds);`,
    js: raw`let rounds = 0, changed = true;
while (changed) {
  rounds++;
  changed = false;
  for (let i = 0; i < n - 1; i++) {
    if (a[i] > a[i + 1]) {
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      changed = true;
    }
  }
}
console.log(rounds);`,
  },
  {
    id: 'AL-0304', title: '앞뒤로 오가며 정렬하기', level: '기초', tags: ['칵테일 정렬', '방향 바꾸기'],
    statement: '이웃한 두 값을 견주어 앞의 값이 더 크면 바꾸는 일을, 홀수 번째 바퀴에서는 맨 앞의 두 값부터 뒤로 가며 하고, 짝수 번째 바퀴에서는 맨 뒤의 두 값부터 앞으로 오며 합니다. K바퀴를 돈 뒤의 줄을 구하세요.',
    spec: line('값', 1000, [{ name: 'k', what: '바퀴 수', low: 1, high: 1000, small: [2, 4] }]), shape: 'line', output: 'K바퀴 뒤의 값을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['5 2\n2 5 1 3 4', '1 2 3 4 5'], ['3 1\n3 1 2', '1 2 3']],
    hidden: [
      ['작은 값이 맨 뒤에 있는 경우', '6 2\n3 4 5 6 2 1', '1 3 4 5 2 6'],
      ['한 바퀴만 도는 경우', '4 1\n4 3 2 1', '3 2 1 4'],
      ['세 바퀴를 도는 경우', '6 3\n6 5 4 3 2 1', '1 4 3 2 5 6'],
      ['이미 정렬된 경우', '4 5\n1 2 2 3', '1 2 2 3'],
      ['값이 많은 경우', () => '1000 1000\n' + repeat(1000, i => 1000 - i), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['뒤로 가는 바퀴에서는 큰 값이 멀리 갑니다. 앞으로 오는 바퀴에서는 어떤 값이 멀리 가나요?', '견주고 바꾸는 규칙은 두 방향이 똑같습니다. 쌍을 보는 순서만 반대입니다.', '바퀴의 번호가 홀수면 첫 쌍부터 마지막 쌍까지, 짝수면 마지막 쌍부터 첫 쌍까지 봅니다. 어느 쪽이든 앞의 값이 더 크면 바꿉니다.'],
      method: '한 방향으로만 돌면 작은 값이 한 바퀴에 한 칸씩만 앞으로 옵니다. 방향을 바꾸면 작은 값도 한 번에 끝까지 옵니다.',
      walk: '첫 바퀴에서 5가 뒤로 가 2 1 3 4 5가 됩니다. 둘째 바퀴에서 1이 앞으로 와 1 2 3 4 5입니다.',
      cost: '바퀴마다 N만큼 견주므로 K에 N을 곱한 만큼입니다.',
      python: 'range에 reversed를 씌우면 쌍의 번호를 거꾸로 볼 수 있습니다.',
      c: '시작, 끝, 걸음을 바퀴마다 정하면 반복문을 하나로 쓸 수 있습니다.',
      traps: [[[1, 3], '짝수 번째 바퀴는 뒤에서 앞으로 옵니다. 모두 같은 방향으로 돌지 않았는지 보세요.'], [[2], '한 바퀴면 앞에서 뒤로 한 번만 갑니다.'], [[4], '바꿀 것이 없어도 남은 바퀴에서 줄이 바뀌지 않아야 합니다.'], [[5], '정렬이 끝난 뒤에도 K바퀴를 다 돌면 느릴 수 있습니다. 바꾸지 않았으면 멈춰도 됩니다.']],
    },
    python: raw`for turn in range(k):
    order = range(n - 1)
    if turn % 2 == 1:
        order = reversed(order)
    changed = False
    for i in order:
        if a[i] > a[i + 1]:
            a[i], a[i + 1] = a[i + 1], a[i]
            changed = True
    if not changed:
        break
print(*a)`,
    c: raw`for (int turn = 0; turn < k; turn++) {
    int step = turn % 2 ? -1 : 1;
    for (int i = turn % 2 ? n - 2 : 0; i >= 0 && i + 1 < n; i += step) {
        if (a[i] > a[i + 1]) {
            int larger = a[i];
            a[i] = a[i + 1];
            a[i + 1] = larger;
        }
    }
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`for (let turn = 0; turn < k; turn++) {
  let changed = false;
  for (let step = 0; step < n - 1; step++) {
    const i = turn % 2 === 0 ? step : n - 2 - step; // 홀수 번째는 뒤에서 앞으로
    if (a[i] > a[i + 1]) {
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      changed = true;
    }
  }
  if (!changed) break;
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0305', title: '견줄 필요가 없는 뒤쪽', level: '기초', tags: ['마지막 교환', '비교 횟수'],
    statement: '첫 바퀴는 맨 앞의 두 값부터 이웃한 모든 쌍을 견주어, 앞의 값이 더 크면 바꿉니다. 다음 바퀴부터는 바로 앞 바퀴에서 마지막으로 바꾼 쌍의 앞 쌍까지만 견줍니다. 바꾸지 않았거나 견줄 쌍이 없으면 멈춥니다. 모두 몇 번 견주는지 구하세요.',
    // 뒤쪽이 이미 정렬된 줄이 자주 나오게 한다.
    spec: { ...line('값'), extra: { fix: ({ lists }, { chance }) => { const a = lists.a[0]; if (chance(0.6)) { a.sort((x, y) => x - y); a.unshift(...a.splice(0, 3).reverse()); } } } }, shape: 'one', output: '두 값을 견준 횟수를 출력하세요.',
    samples: [['4\n4 3 2 1', '6'], ['3\n1 2 3', '2']],
    hidden: [
      ['뒤쪽이 이미 정렬된 경우', '6\n2 1 3 4 5 6', '5'],
      ['뒤쪽을 한꺼번에 건너뛰는 경우', '6\n3 2 1 4 5 6', '6'],
      ['앞쪽만 정렬된 경우', '5\n1 2 3 5 4', '7'],
      ['값이 하나인 경우', '1\n4', '0'],
      ['값이 많고 앞의 셋만 어긋난 경우', () => '1000\n3 2 1 ' + repeat(997, i => i + 4), '1000'],
    ],
    guide: {
      hints: ['마지막으로 바꾼 곳보다 뒤쪽은 어떤 상태인가요?', '한 바퀴를 도는 동안 바꾸지 않고 지나간 뒤쪽은 이미 작은 것부터 놓여 있고, 앞쪽보다 모두 큽니다.', '견줄 쌍의 수를 N보다 하나 적게 두고 시작합니다. 바퀴마다 그만큼 견주면서 횟수를 더하고, 마지막으로 바꾼 쌍의 번호를 기억합니다. 0번부터 센 그 번호가 다음에 견줄 쌍의 수입니다.'],
      method: '바퀴마다 하나씩만 줄이지 않고, 확실히 끝난 부분을 모두 줄입니다. 바꾼 곳이 없으면 견줄 쌍의 수가 0이 되어 저절로 멈춥니다.',
      walk: '모두 거꾸로라 마지막 쌍까지 바꿉니다. 3번, 2번, 1번을 견주어 모두 6번입니다.',
      cost: '가장 나쁠 때는 그대로 N의 제곱이지만, 거의 정렬된 줄에서는 N에 가깝습니다.',
      python: '바퀴를 시작할 때 마지막으로 바꾼 쌍을 0으로 두면 멈추는 조건을 따로 만들지 않아도 됩니다.',
      c: '견줄 쌍의 수를 바퀴 도중에 바꾸지 말고, 다른 변수에 적었다가 끝난 뒤 옮기세요.',
      traps: [[[1, 2, 5], '바퀴마다 한 칸씩만 줄이면 더 많이 견주게 됩니다.'], [[3], '바꾼 바로 그 쌍은 다음 바퀴에서 견주지 않습니다. 하나 앞까지만 봅니다.'], [[4], '쌍이 없으면 한 번도 견주지 않습니다.']],
    },
    python: raw`count, pairs = 0, n - 1
while pairs > 0:
    last = 0
    for i in range(pairs):
        count += 1
        if a[i] > a[i + 1]:
            a[i], a[i + 1] = a[i + 1], a[i]
            last = i  # 마지막으로 바꾼 쌍
    pairs = last
print(count)`,
    c: raw`int count = 0, pairs = n - 1;
while (pairs > 0) {
    int last = 0;
    for (int i = 0; i < pairs; i++) {
        count++;
        if (a[i] > a[i + 1]) {
            int larger = a[i];
            a[i] = a[i + 1];
            a[i + 1] = larger;
            last = i;  // 마지막으로 바꾼 쌍
        }
    }
    pairs = last;
}
printf("%d\n", count);`,
    js: raw`let count = 0, pairs = n - 1;
while (pairs > 0) {
  let last = 0;
  for (let i = 0; i < pairs; i++) {
    count++;
    if (a[i] > a[i + 1]) {
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      last = i; // 마지막으로 바꾼 쌍
    }
  }
  pairs = last;
}
console.log(count);`,
  },
  {
    id: 'AL-0306', title: '키 순서로 서며 비켜 준 횟수', level: '기초', tags: ['어긋난 쌍', '사람마다 세기'],
    statement: '사람들이 한 줄로 서 있습니다. 바로 앞사람이 자기보다 크면 앞사람과 자리를 바꾸는 일을 되풀이해, 작은 사람부터 서게 합니다. 처음 줄의 순서대로, 사람마다 자기보다 큰 앞사람과 모두 몇 번 자리를 바꾸는지 구하세요.',
    spec: line('키'), shape: 'line', output: '처음 줄의 순서대로 횟수를 공백으로 구분해 출력하세요.',
    samples: [['4\n4 1 2 3', '0 1 1 1'], ['2\n5 5', '0 0']],
    hidden: [
      ['앞뒤로 모두 바꾸는 사람이 있는 경우', '3\n3 2 1', '0 1 2'],
      ['키가 같은 사람이 있는 경우', '5\n3 3 1 3 1', '0 0 2 0 3'],
      ['맨 뒷사람만 작은 경우', '4\n2 3 4 1', '0 0 0 3'],
      ['이미 순서대로인 경우', '3\n1 2 3', '0 0 0'],
      ['사람이 많은 경우', () => '1000\n' + repeat(1000, i => 1000 - i), () => repeat(1000, i => i)],
    ],
    guide: {
      hints: ['어떤 두 사람은 끝날 때까지 자리를 몇 번 바꾸나요?', '앞에 자기보다 큰 사람이 있으면 그 사람과는 꼭 한 번 자리를 바꿉니다. 크지 않은 사람과는 바꾸지 않습니다.', '사람마다 처음 줄에서 자기 앞에 선 사람을 모두 보며, 자기보다 큰 사람의 수를 셉니다.'],
      method: '이웃만 바꾸는 정렬에서는 어긋난 두 사람이 정확히 한 번 만나 자리를 바꿉니다. 그래서 정렬을 하지 않고도 횟수를 알 수 있습니다.',
      walk: '1, 2, 3은 저마다 앞의 4와 한 번씩 바꿉니다. 4의 앞에는 아무도 없어 0입니다.',
      cost: '사람마다 앞을 훑으므로 N의 제곱을 반으로 나눈 만큼입니다.',
      python: 'sum에 조건을 넣으면 앞쪽에서 큰 사람의 수를 한 줄에 셀 수 있습니다.',
      c: '사람마다 횟수를 0에서 새로 시작하는 것을 잊지 마세요.',
      traps: [[[1], '처음 자리와 마지막 자리의 차이가 아닙니다. 앞으로 간 뒤 다시 뒤로 밀리기도 합니다.'], [[2], '키가 같으면 바꾸지 않습니다.'], [[3, 5], '맨 뒷사람은 앞의 모든 사람과 바꿀 수 있습니다.'], [[4], '바꿀 일이 없으면 모두 0입니다.']],
    },
    python: 'print(*[sum(1 for front in a[:i] if front > a[i]) for i in range(n)])',
    c: raw`for (int i = 0; i < n; i++) {
    int count = 0;
    for (int j = 0; j < i; j++) {
        count += a[j] > a[i];
    }
    printf("%s%d", i ? " " : "", count);
}
printf("\n");`,
    js: raw`const answer = a.map((mine, i) => {
  let count = 0;
  for (let j = 0; j < i; j++) {
    if (a[j] > mine) count++;
  }
  return count;
});
console.log(answer.join(' '));`,
  },
  {
    id: 'AL-0307', title: '짝수 번호를 앞으로 모으기', level: '기초', tags: ['이웃 교환', '한 번에 세기'],
    statement: '번호표를 든 사람들이 한 줄로 서 있습니다. 이웃한 두 사람만 자리를 바꿀 수 있을 때, 짝수 번호가 모두 홀수 번호보다 앞에 오게 하려면 적어도 몇 번 바꾸어야 하나요? 짝수끼리, 홀수끼리의 순서는 상관없습니다.',
    spec: line('번호', 100000), shape: 'one', output: '바꾸는 가장 적은 횟수를 출력하세요. 답은 아주 커질 수 있습니다.',
    samples: [['5\n1 2 4 6 8', '4'], ['3\n2 4 1', '0']],
    hidden: [
      ['홀수가 여러 명 앞에 있는 경우', '4\n1 3 5 2', '3'],
      ['짝수와 홀수가 번갈아 선 경우', '6\n1 2 3 4 5 6', '6'],
      ['모두 홀수인 경우', '3\n7 9 1', '0'],
      ['한 명뿐인 경우', '1\n3', '0'],
      ['답이 int보다 큰 경우', () => '100000\n' + repeat(100000, i => i < 50000 ? 1 : 2), '2500000000'],
    ],
    guide: {
      hints: ['짝수 한 명이 앞으로 가려면 누구를 지나야 하나요?', '짝수는 앞에 있는 홀수를 모두 한 번씩 지나야 합니다. 짝수끼리는 지날 필요가 없습니다.', '앞에서부터 보며 홀수의 수를 셉니다. 짝수를 만날 때마다 지금까지 센 홀수의 수를 답에 더합니다.'],
      method: '짝수를 0, 홀수를 1로 보면 버블 정렬이 바꾸는 횟수와 같습니다. 값이 두 가지뿐이라 한 번 훑는 것으로 셀 수 있습니다.',
      walk: '짝수 네 명의 앞에 홀수가 한 명씩 있으므로 4번입니다.',
      cost: '한 번만 훑으므로 사람 수만큼입니다. 실제로 바꾸면 N의 제곱이 걸립니다.',
      python: '정수가 커져도 자릿수가 저절로 늘어나므로 그대로 더하면 됩니다.',
      c: '답이 25억까지 커집니다. long long에 담고 %lld로 출력하세요.',
      traps: [[[1, 2], '앞에 홀수가 있는지만 보지 말고 몇 명인지 더해야 합니다.'], [[3, 4], '한쪽 번호만 있으면 바꿀 필요가 없습니다.'], [[5], '실제로 바꾸면 시간이 모자라고, 답이 int를 넘습니다.']],
    },
    python: raw`odd = total = 0
for number in a:
    if number % 2 == 1:
        odd += 1
    else:
        total += odd  # 앞의 홀수를 모두 지난다
print(total)`,
    c: raw`int odd = 0;
long long total = 0;
for (int i = 0; i < n; i++) {
    if (a[i] % 2 == 1) {
        odd++;
    } else {
        total += odd;  // 앞의 홀수를 모두 지난다
    }
}
printf("%lld\n", total);`,
    js: raw`let odd = 0, total = 0;
for (const number of a) {
  if (number % 2 === 1) odd++;
  else total += odd; // 앞의 홀수를 모두 지난다
}
console.log(total);`,
  },
  {
    id: 'AL-0308', title: '이웃만 K번 바꾸어 앞을 작게', level: '중급', tags: ['탐욕', '이웃 교환'],
    statement: '이웃한 두 값을 바꾸는 일을 많아야 K번 할 수 있습니다. 첫째 값이 되도록 작고, 첫째가 같으면 둘째가 되도록 작은 식으로, 앞에서부터 견주어 가장 작은 줄을 만드세요.',
    spec: line('값', 1000, [{ name: 'k', what: '바꿀 수 있는 횟수', low: 0, high: 1000000, small: [0, 6] }]), shape: 'line', output: '만든 줄을 앞에서부터 공백으로 구분해 출력하세요.',
    samples: [['4 2\n3 1 2 4', '1 2 3 4'], ['3 0\n3 2 1', '3 2 1']],
    hidden: [
      ['멀리 있는 작은 값을 데려오는 경우', '5 3\n5 4 3 1 2', '1 5 4 3 2'],
      ['가장 작은 값까지 닿지 못하는 경우', '5 2\n4 5 2 3 1', '2 4 5 3 1'],
      ['남은 횟수로 다음 자리를 고치는 경우', '5 4\n3 2 1 5 4', '1 2 3 4 5'],
      ['같은 값이 있는 경우', '5 2\n2 3 1 1 2', '1 2 3 1 2'],
      ['횟수가 넉넉한 경우', () => '1000 1000000\n' + repeat(1000, i => 1000 - i), () => repeat(1000, i => i + 1)],
    ],
    guide: {
      hints: ['K가 3일 때 맨 앞에 올 수 있는 값은 몇 번째 자리까지의 값인가요?', '맨 앞자리가 가장 중요합니다. 닿을 수 있는 범위에서 가장 작은 값을 데려오고, 남은 횟수로 다음 자리를 정합니다.', '자리마다 지금 자리부터 남은 횟수만큼 뒤까지에서 가장 작은 값을 찾습니다. 여럿이면 가장 앞의 것을 고릅니다. 그 값을 앞으로 옮기며 지나온 칸 수만큼 횟수를 뺍니다.'],
      method: '앞자리를 작게 하는 것이 뒤의 어떤 이득보다 큽니다. 그래서 앞에서부터 하나씩 가장 좋은 것을 고르면 전체도 가장 좋습니다.',
      walk: '첫째 자리에 1을 데려오며 한 번, 둘째 자리에 2를 데려오며 한 번 써서 1 2 3 4가 됩니다.',
      cost: '자리마다 뒤를 훑고 밀어야 하므로 N의 제곱입니다.',
      python: 'pop으로 뽑아 insert로 넣으면 사이의 값이 저절로 한 칸씩 밀립니다.',
      c: '데려온 값과 자리를 바로 바꾸면 안 됩니다. 사이의 값을 한 칸씩 뒤로 미세요.',
      traps: [[[1, 2], '앞에서부터 이웃을 차례로 바꾸는 것이 아닙니다. 닿는 범위에서 가장 작은 값을 고르세요.'], [[3], '한 자리를 정한 뒤 남은 횟수를 계속 씁니다.'], [[4], '같은 값이면 앞의 것이 횟수를 덜 씁니다.'], [[5], '범위가 줄의 끝을 넘지 않게 하세요.']],
    },
    python: raw`left = k
for i in range(n):
    reach = a[i:i + left + 1]
    at = reach.index(min(reach))  # 닿는 범위에서 가장 작은 값
    a.insert(i, a.pop(i + at))
    left -= at
print(*a)`,
    c: raw`int left = k;
for (int i = 0; i < n; i++) {
    int at = i;
    for (int j = i + 1; j < n && j - i <= left; j++) {
        if (a[j] < a[at]) {
            at = j;  // 닿는 범위에서 가장 작은 값
        }
    }
    left -= at - i;
    int smallest = a[at];
    for (int j = at; j > i; j--) {
        a[j] = a[j - 1];
    }
    a[i] = smallest;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`let left = k;
for (let i = 0; i < n; i++) {
  let at = i; // 닿는 범위에서 가장 작은 값의 자리
  for (let j = i + 1; j < n && j <= i + left; j++) {
    if (a[j] < a[at]) at = j;
  }
  const [small] = a.splice(at, 1);
  a.splice(i, 0, small);
  left -= at - i;
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-0309', title: '정해진 순서로 세우기', level: '중급', tags: ['순서 바꾸어 보기', '어긋난 쌍'],
    statement: '1번부터 N번까지의 사람이 한 줄로 서 있습니다. 이웃한 두 사람만 자리를 바꾸어 정해진 순서로 세우려고 합니다. 적어도 몇 번 바꾸어야 하나요?',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '지금 순서', low: 1, high: 'n', order: '서로 다름' }, { name: 'b', count: 'n', what: '정해진 순서', low: 1, high: 'n', order: '서로 다름' }] }, shape: 'one',
    output: '바꾸는 가장 적은 횟수를 출력하세요.',
    samples: [['3\n1 2 3\n3 1 2', '2'], ['2\n2 1\n2 1', '0']],
    hidden: [
      ['완전히 거꾸로인 경우', '3\n3 2 1\n1 2 3', '3'],
      ['두 순서가 모두 뒤섞인 경우', '5\n2 5 1 4 3\n4 1 3 2 5', '7'],
      ['맨 앞과 맨 뒤만 다른 경우', '5\n1 2 3 4 5\n5 2 3 4 1', '7'],
      ['한 명뿐인 경우', '1\n1\n1', '0'],
      ['사람이 많은 경우', () => '1000\n' + repeat(1000, i => i + 1) + '\n' + repeat(1000, i => 1000 - i), '499500'],
    ],
    guide: {
      hints: ['정해진 순서가 1, 2, 3이라면 어떻게 풀까요?', '사람의 번호를 정해진 순서에서의 자리로 바꾸어 적으면, 작은 것부터 늘어놓는 문제가 됩니다.', '정해진 순서에서 사람마다 몇 번째인지 적어 둡니다. 지금 순서를 그 자리로 바꾼 뒤, 앞의 수가 뒤의 수보다 큰 쌍을 모두 셉니다.'],
      method: '이름을 바꾸어도 바꾸는 횟수는 달라지지 않습니다. 목표를 1, 2, 3으로 만들면 이미 아는 문제가 됩니다.',
      walk: '정해진 순서에서 1은 둘째, 2는 셋째, 3은 첫째입니다. 2, 3, 1에서 어긋난 쌍은 2개입니다.',
      cost: '모든 쌍을 한 번씩 보므로 N의 제곱을 반으로 나눈 만큼입니다.',
      python: '정해진 순서로 딕셔너리를 만들면 자리를 바로 찾습니다.',
      c: '번호가 1부터 N까지이므로 자리를 담는 배열 하나면 됩니다.',
      traps: [[[1, 3], '사람마다 옮긴 거리를 더해 반으로 나누면 틀립니다. 지나친 사람은 다시 제자리로 돌아와야 합니다.'], [[2], '번호의 크기가 아니라 정해진 순서에서의 자리를 견주세요.'], [[4, 5], '한 명일 때와 모두 거꾸로일 때를 확인하세요.']],
    },
    python: raw`place = {person: i for i, person in enumerate(b)}
line = [place[person] for person in a]
print(sum(1 for i in range(n) for j in range(i) if line[j] > line[i]))`,
    c: raw`static int place[1001];
int count = 0;
for (int i = 0; i < n; i++) {
    place[b[i]] = i;
}
for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
        count += place[a[j]] > place[a[i]];
    }
}
printf("%d\n", count);`,
    js: raw`const place = new Map(b.map((person, i) => [person, i]));
const line = a.map(person => place.get(person));
let count = 0;
for (let i = 0; i < n; i++) {
  for (let j = 0; j < i; j++) {
    if (line[j] > line[i]) count++;
  }
}
console.log(count);`,
  },
  {
    id: 'AL-0310', title: '돌지 않고 바퀴 수 알아내기', level: '중급', tags: ['안정 정렬', '앞으로 온 거리'],
    statement: pass + '한 번도 바꾸지 않은 바퀴가 나오면 멈추고, 그 바퀴도 셉니다. 값이 아주 많아 실제로 돌면 너무 오래 걸립니다. 모두 몇 바퀴를 도는지 구하세요.',
    spec: { head: [{ name: 'n', what: '값의 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '값', low: 1, high: 1000000, small: [1, 4] }] }, shape: 'one', output: '바퀴의 수를 출력하세요.',
    samples: [['5\n10 1 5 2 3', '3'], ['2\n1 2', '1']],
    hidden: [
      ['같은 값이 있는 경우', '5\n2 2 2 1 2', '4'],
      ['모두 같은 값인 경우', '4\n7 7 7 7', '1'],
      ['작은 값이 맨 뒤에 있는 경우', '5\n2 3 4 5 1', '5'],
      ['값이 하나인 경우', '1\n1000000', '1'],
      ['값이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 99999 ? i + 2 : 1), '100000'],
    ],
    guide: {
      hints: ['한 바퀴를 도는 동안 작은 값은 앞으로 몇 칸이나 올 수 있나요?', '앞으로 와야 하는 값은 한 바퀴에 꼭 한 칸씩만 옵니다. 가장 멀리 앞으로 와야 하는 값이 바퀴 수를 정합니다.', '값과 처음 자리를 묶어 정렬합니다. 값마다 처음 자리에서 정렬된 자리를 뺀 거리를 구해 가장 큰 것을 찾습니다. 확인하는 바퀴를 위해 1을 더합니다.'],
      method: '앞에 더 큰 값이 있는 한, 바퀴마다 큰 값 하나가 그 값을 지나갑니다. 그래서 남은 거리가 한 바퀴에 하나씩 줄어듭니다.',
      walk: '2는 네 번째에서 두 번째로, 3은 다섯 번째에서 세 번째로 두 칸씩 옵니다. 1을 더해 3바퀴입니다.',
      cost: '정렬 한 번이면 되므로 N에 로그 N을 곱한 만큼입니다.',
      python: '값과 자리를 묶어 정렬하면 같은 값은 처음 순서가 지켜집니다.',
      c: 'qsort는 같은 값의 순서를 지켜 주지 않습니다. 값이 같으면 처음 자리로 견주게 하세요.',
      traps: [[[1, 2], '같은 값은 서로 바꾸지 않으므로 처음 순서를 지켜 정렬해야 합니다.'], [[3, 5], '뒤로 간 거리가 아니라 앞으로 온 거리를 보세요.'], [[4], '이미 정렬되어 있어도 확인하는 한 바퀴가 있습니다.']],
    },
    python: raw`order = sorted(range(n), key=lambda i: a[i])  # 같은 값은 처음 순서를 지킨다
print(max(start - end for end, start in enumerate(order)) + 1)`,
    c: { top: raw`struct Item {
    int value, start;
};
struct Item items[100000];

int by_value(const void *left, const void *right) {
    const struct Item *one = left, *other = right;
    if (one->value != other->value) {
        return one->value < other->value ? -1 : 1;
    }
    return one->start - other->start;  // 같은 값은 처음 순서를 지킨다
}`, body: raw`for (int i = 0; i < n; i++) {
    items[i].value = a[i];
    items[i].start = i;
}
qsort(items, n, sizeof items[0], by_value);
int farthest = 0;
for (int i = 0; i < n; i++) {
    if (items[i].start - i > farthest) {
        farthest = items[i].start - i;
    }
}
printf("%d\n", farthest + 1);` },
    js: raw`const order = a.map((value, start) => ({ value, start }));
order.sort((x, y) => x.value - y.value); // 같은 값은 처음 순서를 지킨다
let most = 0;
order.forEach(({ start }, end) => { most = Math.max(most, start - end); });
console.log(most + 1);`,
  },
]);
