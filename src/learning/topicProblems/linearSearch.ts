import { raw, repeat, topicSet } from './spec';

export default topicSet('algo-linear-search', '선형 탐색', [
  {
    id: 'AL-0101', title: '노란 우산이 꽂힌 자리', level: '입문', tags: ['처음과 마지막', '순회'],
    statement: '우산꽂이에 우산 N개가 한 줄로 꽂혀 있고 우산마다 색 번호가 있습니다. 색 번호가 X인 우산이 처음 나오는 자리와 마지막으로 나오는 자리를 구하세요. 자리는 1부터 셉니다.',
    spec: { head: [{ name: 'n', what: '우산 수', low: 1, high: 10000 }, { name: 'x', what: '찾는 색', low: 1, high: 1000, small: [1, 4] }], lists: [{ name: 'a', count: 'n', what: '색 번호', low: 1, high: 1000, small: [1, 4] }] }, shape: 'line',
    output: '처음 자리와 마지막 자리를 공백으로 구분해 출력하세요. 없으면 0 0을 출력하세요.',
    samples: [['6 4\n2 4 4 4 1 9', '2 4'], ['3 5\n1 2 3', '0 0']],
    hidden: [
      ['멀리 떨어져 있는 경우', '6 7\n1 7 2 3 7 5', '2 5'],
      ['하나만 있는 경우', '4 3\n9 8 3 1', '3 3'],
      ['맨 앞과 맨 뒤에 있는 경우', '5 6\n6 1 1 1 6', '1 5'],
      ['모두 같은 색인 경우', '4 2\n2 2 2 2', '1 4'],
      ['우산이 아주 많은 경우', () => '10000 1\n' + repeat(10000, i => i === 4999 || i === 9998 ? 1 : 2), '5000 9999'],
    ],
    guide: {
      hints: ['처음 자리를 찾은 뒤에 바로 멈추어도 될까요?', '한 번 훑으면서 두 자리를 함께 알 수 있습니다. 처음 자리는 한 번만 적고, 마지막 자리는 만날 때마다 새로 적습니다.', '두 자리를 0으로 두고 시작합니다. X를 만났을 때 처음 자리가 아직 0이면 적고, 마지막 자리는 언제나 지금 자리로 바꿉니다.'],
      method: '선형 탐색은 순서가 없는 자료에서도 됩니다. 무엇을 기억하며 지나가느냐에 따라 한 번 훑는 것으로 여러 가지를 알 수 있습니다.',
      walk: '2번 자리에서 처음 만나고 3번, 4번에서 다시 만납니다. 그래서 2와 4입니다.',
      cost: '우산을 한 번씩만 보므로 우산 수만큼입니다.',
      python: '리스트의 index는 없는 값이면 오류를 냅니다. 먼저 있는지 확인하거나 직접 훑으세요.',
      c: '배열은 0번부터이므로 답에는 1을 더해야 합니다.',
      traps: [[[1], '같은 색이 붙어 있다는 보장이 없습니다. 개수로 마지막 자리를 짐작하지 마세요.'], [[2], '하나뿐이면 두 자리가 같습니다.'], [[3, 4], '맨 앞과 맨 뒤도 빠뜨리지 않고 보세요.'], [[5], '끝까지 훑어야 마지막 자리를 알 수 있습니다.']],
    },
    python: raw`first = last = 0
for i, color in enumerate(a, 1):
    if color == x:
        if first == 0:
            first = i
        last = i
print(first, last)`,
    c: raw`int first = 0, last = 0;
for (int i = 0; i < n; i++) {
    if (a[i] == x) {
        if (first == 0) {
            first = i + 1;
        }
        last = i + 1;
    }
}
printf("%d %d\n", first, last);`,
    js: raw`console.log(a.indexOf(x) + 1, a.lastIndexOf(x) + 1); // 없으면 -1이라서 1을 더하면 0이 된다`,
  },
  {
    id: 'AL-0102', title: '신기록이 나온 날', level: '입문', tags: ['지금까지의 최댓값', '세기'],
    statement: '날마다 줄넘기를 한 횟수를 적었습니다. 그날까지의 모든 기록보다 많이 넘은 날이 신기록을 세운 날입니다. 첫날은 언제나 신기록입니다. 신기록을 세운 날의 수와 마지막으로 신기록을 세운 날을 구하세요.',
    spec: { head: [{ name: 'n', what: '날의 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '횟수', low: 0, high: 10000, small: [0, 7] }] }, shape: 'line',
    output: '신기록을 세운 날의 수와 마지막으로 세운 날의 번호를 공백으로 구분해 출력하세요.',
    samples: [['6\n3 5 4 2 8 1', '3 5'], ['1\n0', '1 1']],
    hidden: [
      ['같은 기록이 다시 나오는 경우', '5\n4 4 6 6 4', '2 3'],
      ['점점 줄어드는 경우', '4\n9 7 5 1', '1 1'],
      ['날마다 신기록인 경우', '5\n1 2 3 4 5', '5 5'],
      ['0으로 시작하는 경우', '4\n0 0 0 1', '2 4'],
      ['아주 오래 적은 경우', () => '100000\n' + repeat(100000, i => Math.floor(i / 10)), '10000 99991'],
    ],
    guide: {
      hints: ['넷째 날의 2가 신기록인지 알려면 앞의 기록을 모두 다시 보아야 하나요?', '지금까지의 가장 많은 횟수 하나만 기억하면 됩니다.', '첫날의 기록을 가장 많은 횟수로 정하고 수를 1로 둡니다. 다음 날부터 더 많을 때만 수를 늘리고, 날의 번호와 가장 많은 횟수를 고칩니다.'],
      method: '지나온 모든 값 대신 꼭 필요한 하나만 들고 다니면 앞을 되돌아볼 일이 없습니다.',
      walk: '첫날의 3, 둘째 날의 5, 다섯째 날의 8이 신기록입니다. 모두 3번이고 마지막은 5일째입니다.',
      cost: '날마다 한 번만 견주므로 날의 수만큼입니다.',
      python: '날의 번호가 필요하면 enumerate를 1부터 시작하세요.',
      c: '가장 많은 횟수를 0으로 두고 시작하면 첫날이 0일 때 틀립니다. −1이나 첫날의 값으로 시작하세요.',
      traps: [[[1], '같은 횟수는 신기록이 아닙니다. 더 많아야 합니다.'], [[2, 3], '신기록이 첫날뿐일 때와 날마다일 때를 모두 확인하세요.'], [[4], '첫날의 기록이 0이어도 신기록입니다.'], [[5], '날마다 앞의 기록을 모두 훑으면 시간이 모자랍니다.']],
    },
    python: raw`best = -1
count = day = 0
for i, jumps in enumerate(a, 1):
    if jumps > best:
        best = jumps
        count += 1
        day = i
print(count, day)`,
    c: raw`int best = -1, count = 0, day = 0;
for (int i = 0; i < n; i++) {
    if (a[i] > best) {
        best = a[i];
        count++;
        day = i + 1;
    }
}
printf("%d %d\n", count, day);`,
    js: raw`let best = -1, count = 0, day = 0;
for (let i = 0; i < n; i++) {
  if (a[i] > best) {
    best = a[i];
    count++;
    day = i + 1;
  }
}
console.log(count, day);`,
  },
  {
    id: 'AL-0103', title: '찾은 책은 맨 앞에', level: '기초', tags: ['맨 앞으로 옮기기', '견준 횟수'],
    statement: '책 N권이 한 줄로 꽂혀 있고 번호는 모두 다릅니다. 책을 찾을 때는 맨 앞부터 한 권씩 견줍니다. 찾은 책은 뽑아서 맨 앞에 꽂고, 사이에 있던 책은 한 칸씩 뒤로 밀립니다. 없는 책이면 모든 책과 견주고 줄은 그대로입니다. 책을 찾을 때마다 몇 권과 견주었는지 구하세요.',
    spec: { head: [{ name: 'n', what: '책의 수', low: 1, high: 1000 }, { name: 'q', what: '찾는 횟수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '책 번호', low: 1, high: 10000, order: '서로 다름' }, { name: 'asks', count: 'q', what: '찾는 번호', low: 1, high: 10000 }] }, shape: 'line',
    output: '찾을 때마다 견준 책의 수를 공백으로 구분해 출력하세요. 찾은 책도 셉니다.',
    samples: [['4 3\n7 3 9 5\n9 9 4', '3 1 4'], ['1 2\n6\n6 2', '1 1']],
    hidden: [
      ['옮긴 뒤 다른 책을 찾는 경우', '4 3\n1 2 3 4\n4 1 2', '4 2 3'],
      ['없는 책만 찾는 경우', '3 2\n5 6 7\n1 2', '3 3'],
      ['번갈아 찾는 경우', '5 4\n1 2 3 4 5\n5 4 5 4', '5 5 2 2'],
      ['맨 앞의 책만 찾는 경우', '3 3\n8 1 2\n8 8 8', '1 1 1'],
      ['책이 많은 경우', () => '1000 1000\n' + repeat(1000, i => i + 1) + '\n' + repeat(1000, i => 1000 - i), () => repeat(1000, () => 1000)],
    ],
    guide: {
      hints: ['9를 찾은 다음의 줄을 적어 보세요. 7과 3은 어디에 있나요?', '견준 수는 찾은 책의 자리입니다. 찾은 뒤 줄이 바뀌므로 다음 찾기는 바뀐 줄에서 합니다.', '맨 앞부터 견주며 수를 셉니다. 찾았으면 그 자리 앞의 책을 한 칸씩 뒤로 밀고 맨 앞에 놓습니다. 끝까지 없으면 N을 답합니다.'],
      method: '자주 찾는 것이 앞으로 모이므로, 정렬하지 않아도 다음 찾기가 빨라집니다. 최근에 쓴 것을 또 쓰는 때가 많다는 생각에서 나온 방법입니다.',
      walk: '9는 3번째에 있어 3권입니다. 맨 앞으로 옮겨 다음에는 1권입니다. 4는 없으므로 4권 모두와 견줍니다.',
      cost: '찾을 때마다 많아야 책의 수만큼입니다. 자주 찾는 책이 정해져 있으면 훨씬 적습니다.',
      python: 'pop으로 뽑고 insert로 맨 앞에 넣으면 사이의 책이 저절로 밀립니다.',
      c: '뒤에서부터 한 칸씩 옮겨야 값을 덮어쓰지 않습니다.',
      traps: [[[1, 3], '맨 앞의 책과 자리를 바꾸는 것이 아닙니다. 사이의 책이 한 칸씩 밀려야 합니다.'], [[2], '없는 책이면 N권과 견주고 줄은 바뀌지 않습니다.'], [[4], '맨 앞에 있으면 한 권만 견줍니다.'], [[5], '처음 줄이 아니라 바뀐 줄에서 세어야 합니다.']],
    },
    python: raw`counts = []
for book in asks:
    at = 0
    while at < n and a[at] != book:
        at += 1
    if at < n:
        a.insert(0, a.pop(at))
        counts.append(at + 1)
    else:
        counts.append(n)
print(*counts)`,
    c: raw`for (int i = 0; i < q; i++) {
    int at = 0;
    while (at < n && a[at] != asks[i]) {
        at++;
    }
    printf("%s%d", i ? " " : "", at < n ? at + 1 : n);
    if (at < n) {
        for (int j = at; j > 0; j--) {
            a[j] = a[j - 1];  // 뒤에서부터 민다
        }
        a[0] = asks[i];
    }
}
printf("\n");`,
    js: raw`const counts = [];
for (const book of asks) {
  const at = a.indexOf(book);
  if (at >= 0) {
    a.splice(at, 1);
    a.unshift(book);
    counts.push(at + 1);
  } else {
    counts.push(n);
  }
}
console.log(counts.join(' '));`,
  },
  {
    id: 'AL-0104', title: '가장 오래 이어진 오르막', level: '기초', tags: ['이어진 구간', '길이 세기'],
    statement: '산길의 높이를 일정한 간격으로 쟀습니다. 바로 앞보다 높아지기만 하는 이어진 구간 가운데 가장 긴 것을 찾으세요. 한 지점만 있어도 길이가 1인 구간입니다.',
    spec: { head: [{ name: 'n', what: '지점 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '높이', low: 0, high: 10000, small: [0, 9] }] }, shape: 'line',
    output: '가장 긴 구간의 길이와 시작하는 지점의 번호를 공백으로 구분해 출력하세요. 길이가 같으면 앞의 구간을 고르세요.',
    samples: [['7\n5 2 4 7 3 6 1', '3 2'], ['3\n9 8 8', '1 1']],
    hidden: [
      ['마지막까지 이어지는 경우', '6\n5 1 2 3 4 5', '5 2'],
      ['높이가 같은 곳이 있는 경우', '5\n1 2 2 3 4', '3 3'],
      ['길이가 같은 구간이 둘인 경우', '5\n1 2 1 2 0', '2 1'],
      ['한 지점뿐인 경우', '1\n7', '1 1'],
      ['아주 긴 산길', () => '100000\n' + repeat(100000, i => i % 5000), '5000 1'],
    ],
    guide: {
      hints: ['4번 지점의 7까지 이어진 길이를 안다면, 5번 지점까지의 길이는 어떻게 되나요?', '지금 지점에서 끝나는 구간의 길이만 들고 가면 됩니다. 높아지면 1을 더하고, 아니면 1부터 다시 셉니다.', '길이를 1로 두고 시작합니다. 앞보다 높으면 늘리고 아니면 1로 되돌립니다. 지점마다 지금까지의 가장 긴 길이보다 길면 길이와 시작 지점을 고칩니다.'],
      method: '구간의 시작을 하나씩 정해 볼 필요가 없습니다. 끊긴 곳에서만 새로 시작하므로 한 번 훑으면 끝납니다.',
      walk: '2, 4, 7이 이어져 길이가 3이고 2번 지점에서 시작합니다. 3, 6은 길이가 2입니다.',
      cost: '지점마다 한 번만 견주므로 지점 수만큼입니다.',
      python: '시작 지점은 지금 지점의 번호에서 길이를 빼고 1을 더하면 됩니다.',
      c: '답을 고치는 일을 구간이 끊길 때만 하면 마지막 구간을 놓칩니다. 지점마다 확인하세요.',
      traps: [[[1], '마지막 지점까지 이어진 구간도 확인해야 합니다.'], [[2], '높이가 같으면 높아진 것이 아닙니다. 새 구간이 시작됩니다.'], [[3], '길이가 같으면 답을 바꾸지 마세요.'], [[4, 5], '한 지점뿐이거나 아주 길어도 같은 방법으로 풀립니다.']],
    },
    python: raw`best, start, length = 1, 1, 1
for i in range(1, n):
    length = length + 1 if a[i] > a[i - 1] else 1
    if length > best:
        best, start = length, i - length + 2
print(best, start)`,
    c: raw`int best = 1, start = 1, length = 1;
for (int i = 1; i < n; i++) {
    length = a[i] > a[i - 1] ? length + 1 : 1;
    if (length > best) {
        best = length;
        start = i - length + 2;
    }
}
printf("%d %d\n", best, start);`,
    js: raw`let best = 1, start = 1, length = 1;
for (let i = 1; i < n; i++) {
  length = a[i] > a[i - 1] ? length + 1 : 1;
  if (length > best) {
    best = length;
    start = i - length + 2;
  }
}
console.log(best, start);`,
  },
  {
    id: 'AL-0105', title: '조건에 맞는 가장 싼 텐트', level: '기초', tags: ['여러 기준', '조건 탐색'],
    statement: '텐트마다 값과 들어갈 수 있는 사람 수가 있습니다. X명이 모두 들어가는 텐트 가운데 가장 싼 것을 고릅니다. 값이 같으면 더 많이 들어가는 것을, 그것도 같으면 번호가 작은 것을 고릅니다.',
    spec: { head: [{ name: 'n', what: '텐트 수', low: 1, high: 10000 }, { name: 'x', what: '사람 수', low: 1, high: 100, small: [1, 5] }], lists: [{ name: 'tents', count: 'n', what: '', cols: [{ what: '값', low: 1, high: 10000, small: [1, 4] }, { what: '들어가는 수', low: 1, high: 100, small: [1, 7] }] }] }, shape: 'one',
    output: '고른 텐트의 번호를 출력하세요. 알맞은 것이 없으면 0을 출력하세요.',
    samples: [['4 3\n30 5\n10 2\n20 3\n25 9', '3'], ['2 8\n5 4\n6 7', '0']],
    hidden: [
      ['값이 같은 텐트가 있는 경우', '3 2\n10 2\n10 4\n12 9', '2'],
      ['값과 사람 수가 모두 같은 경우', '3 1\n7 3\n7 3\n9 9', '1'],
      ['딱 맞는 텐트뿐인 경우', '3 6\n1 5\n8 6\n2 1', '2'],
      ['마지막 텐트가 답인 경우', '4 1\n9 1\n8 1\n7 1\n6 1', '4'],
      ['텐트가 아주 많은 경우', () => '10000 50\n' + repeat(10000, i => `${i % 100 + 1} ${i % 100 + 1}`, '\n'), '50'],
    ],
    guide: {
      hints: ['10이 가장 싼데 왜 답이 아닌가요?', '먼저 들어갈 수 있는지를 보고, 들어갈 수 있는 것끼리만 견주세요.', '지금까지 고른 것이 없으면 그대로 고릅니다. 있으면 값이 더 싸거나, 값이 같고 더 많이 들어갈 때만 바꿉니다. 모두 같으면 바꾸지 않습니다.'],
      method: '정렬하지 않아도 가장 좋은 하나는 한 번 훑어 찾습니다. 앞에서부터 보면서 더 좋을 때만 바꾸면 번호가 작은 것이 저절로 남습니다.',
      walk: '2번은 2명뿐이라 뺍니다. 남은 값은 30, 20, 25이므로 가장 싼 3번입니다.',
      cost: '텐트마다 한 번만 견주므로 텐트 수만큼입니다.',
      python: '기준을 묶음으로 만들면 한 번에 견줄 수 있습니다. 큰 것이 좋은 기준은 부호를 바꾸세요.',
      c: '고른 텐트의 번호를 −1로 두고 시작하면 아직 고르지 않은 것을 구별할 수 있습니다.',
      traps: [[[1, 2], '값이 같을 때의 기준을 차례로 지켰는지 보세요.'], [[3], '들어가는 수가 X와 같아도 됩니다.'], [[4, 5], '끝까지 견주었는지, 번호를 1부터 세었는지 확인하세요.']],
    },
    python: raw`best = 0
for i, (price, seats) in enumerate(tents, 1):
    if seats < x:
        continue
    if best == 0 or (price, -seats) < (tents[best - 1][0], -tents[best - 1][1]):
        best = i
print(best)`,
    c: raw`int best = -1;
for (int i = 0; i < n; i++) {
    int price = tents[i][0], seats = tents[i][1];
    if (seats < x) {
        continue;
    }
    if (best < 0 || price < tents[best][0] || (price == tents[best][0] && seats > tents[best][1])) {
        best = i;
    }
}
printf("%d\n", best + 1);`,
    js: raw`let best = -1;
for (let i = 0; i < n; i++) {
  const [price, seats] = tents[i];
  if (seats < x) continue;
  // 값이 싼 것을 먼저, 같으면 많이 들어가는 것을 고른다
  if (best < 0 || price < tents[best][0] || (price === tents[best][0] && seats > tents[best][1])) best = i;
}
console.log(best + 1);`,
  },
  {
    id: 'AL-0106', title: '두 번 적힌 번호와 빠진 번호', level: '기초', tags: ['있는지 표시', '빠진 값'],
    statement: '1번부터 N번까지의 번호표를 한 장씩 적어야 하는데, 실수로 한 번호를 두 번 적고 다른 번호 하나를 빠뜨렸습니다. 두 번 적힌 번호와 빠진 번호를 찾으세요.',
    spec: { head: [{ name: 'n', what: '번호표 수', low: 2, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '적은 번호', low: 1, high: 'n' }],
      extra: { note: '두 번 적힌 번호와 빠진 번호는 하나씩입니다.', check: ({ head, lists }) => new Set(lists.a[0]).size === head.n - 1,
        fix: ({ head: { n }, lists }, { int }) => { const a = Array.from({ length: n }, (_, i) => i + 1); for (let i = n - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } const at = int(0, n - 1); a[at] = a[(at + int(1, n - 1)) % n]; lists.a = [a]; } } }, shape: 'line',
    output: '두 번 적힌 번호와 빠진 번호를 공백으로 구분해 출력하세요.',
    samples: [['5\n1 4 2 2 5', '2 3'], ['2\n1 1', '1 2']],
    hidden: [
      ['빠진 번호가 더 작은 경우', '4\n4 2 3 4', '4 1'],
      ['두 번호가 멀리 떨어진 경우', '6\n1 2 3 4 5 1', '1 6'],
      ['마지막 번호가 빠진 경우', '5\n3 1 4 2 3', '3 5'],
      ['번호표가 두 장인 경우', '2\n2 2', '2 1'],
      ['번호표가 아주 많은 경우', () => '100000\n' + repeat(100000, i => i === 70000 ? 1 : i + 1), '1 70001'],
    ],
    guide: {
      hints: ['번호마다 몇 번 나왔는지 알면 두 답이 모두 나옵니다.', '번호가 1부터 N까지이므로 번호를 자리로 쓰는 표를 만들면 한 번에 표시할 수 있습니다.', '번호를 차례로 보며 이미 표시된 번호면 두 번 적힌 것으로 적고, 아니면 표시합니다. 다 본 뒤 1번부터 훑어 표시가 없는 번호를 찾습니다.'],
      method: '번호마다 전체를 다시 훑으면 N의 제곱이 걸립니다. 지나간 것을 표에 남기면 두 번 훑는 것으로 끝납니다.',
      walk: '1, 4, 2를 표시한 뒤 2가 다시 나옵니다. 표시가 없는 번호는 3이므로 답은 2 3입니다.',
      cost: '적은 번호와 표를 한 번씩 훑으므로 N의 두 배입니다.',
      python: 'set을 쓰면 빠진 번호는 전체 집합에서 빼서 구할 수도 있습니다.',
      c: '표의 크기는 N보다 하나 커야 N번까지 표시할 수 있습니다.',
      traps: [[[1, 2], '빠진 번호가 두 번 적힌 번호의 바로 다음이라는 보장은 없습니다.'], [[3, 4], '맨 처음 번호와 마지막 번호도 빠질 수 있습니다.'], [[5], '번호마다 목록을 다시 훑으면 시간이 모자랍니다.']],
    },
    python: raw`seen = [False] * (n + 1)
twice = 0
for number in a:
    if seen[number]:
        twice = number
    seen[number] = True
missing = seen.index(False, 1)  # 0번은 쓰지 않는다
print(twice, missing)`,
    c: raw`static char seen[100001];
int twice = 0, missing = 1;
for (int i = 0; i < n; i++) {
    if (seen[a[i]]) {
        twice = a[i];
    }
    seen[a[i]] = 1;
}
while (seen[missing]) {
    missing++;
}
printf("%d %d\n", twice, missing);`,
    js: raw`const seen = Array(n + 1).fill(false);
let twice = 0;
for (const number of a) {
  if (seen[number]) twice = number;
  seen[number] = true;
}
const missing = seen.indexOf(false, 1); // 0번은 쓰지 않는다
console.log(twice, missing);`,
  },
  {
    id: 'AL-0107', title: '절반이 넘는 깃발', level: '중급', tags: ['과반수', '짝지어 지우기'],
    statement: '깃발 N개의 무늬 번호가 있습니다. 절반보다 많이 꽂힌 무늬가 있으면 찾으세요. 딱 절반은 해당하지 않습니다.',
    spec: { head: [{ name: 'n', what: '깃발 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '무늬 번호', low: 1, high: 1000000000, small: [1, 3] }] }, shape: 'one',
    output: '절반보다 많은 무늬의 번호를 출력하세요. 없으면 0을 출력하세요.',
    samples: [['7\n4 2 4 4 9 4 1', '4'], ['4\n1 1 2 2', '0']],
    hidden: [
      ['후보는 남지만 절반이 안 되는 경우', '3\n1 2 3', '0'],
      ['뒤쪽에 몰려 있는 경우', '5\n1 2 7 7 7', '7'],
      ['깃발이 하나인 경우', '1\n1000000000', '1000000000'],
      ['딱 절반인 경우', '6\n5 5 5 1 2 3', '0'],
      ['깃발이 아주 많은 경우', () => '99999\n' + repeat(99999, i => i % 2 ? i + 1 : 1000000000), '1000000000'],
    ],
    guide: {
      hints: ['서로 다른 무늬의 깃발 두 개를 함께 뽑아 버리면 절반이 넘는 무늬는 어떻게 되나요?', '다른 무늬끼리 짝지어 지워도 절반이 넘는 무늬는 반드시 남습니다. 후보 하나와 남은 개수만 기억하세요.', '개수가 0이면 지금 무늬를 후보로 정합니다. 후보와 같으면 개수를 늘리고 다르면 줄입니다. 다 본 뒤 후보가 정말 절반을 넘는지 한 번 더 셉니다.'],
      method: '지울 때마다 다른 무늬가 적어도 하나씩 없어지므로 절반이 넘는 무늬는 다 지워지지 않습니다. 하지만 없을 때도 후보는 남을 수 있어 확인이 필요합니다.',
      walk: '4가 네 번 나옵니다. 7의 절반보다 많으므로 답은 4입니다.',
      cost: '두 번 훑으면 되고, 기억하는 것은 수 두 개뿐입니다.',
      python: 'Counter로 세어도 됩니다. 종류가 아주 많을 때는 후보 하나만 기억하는 방법이 자리를 덜 씁니다.',
      c: '절반을 견줄 때 N을 2로 나누지 말고 개수를 두 배 하면 홀수일 때도 틀리지 않습니다.',
      traps: [[[1, 4], '마지막에 남은 후보가 답이라는 보장이 없습니다. 개수를 다시 세세요.'], [[2], '앞쪽에서 후보가 여러 번 바뀌어도 됩니다.'], [[3], '하나뿐이면 그 무늬가 절반을 넘습니다.'], [[5], '무늬마다 전체를 다시 세면 시간이 모자랍니다.']],
    },
    python: raw`candidate = count = 0
for flag in a:
    if count == 0:
        candidate = flag
    count += 1 if flag == candidate else -1
print(candidate if a.count(candidate) * 2 > n else 0)`,
    c: raw`int candidate = 0, count = 0;
for (int i = 0; i < n; i++) {
    if (count == 0) {
        candidate = a[i];
    }
    count += a[i] == candidate ? 1 : -1;
}
count = 0;
for (int i = 0; i < n; i++) {
    count += a[i] == candidate;  // 정말 절반을 넘는지 다시 센다
}
printf("%d\n", count * 2 > n ? candidate : 0);`,
    js: raw`let candidate = 0, count = 0;
for (const flag of a) {
  if (count === 0) candidate = flag;
  count += flag === candidate ? 1 : -1;
}
const times = a.filter(flag => flag === candidate).length;
console.log(times * 2 > n ? candidate : 0);`,
  },
  {
    id: 'AL-0108', title: '블록 사이에 고인 빗물', level: '중급', tags: ['왼쪽과 오른쪽 최댓값', '두 방향'],
    statement: '폭이 1인 블록을 한 줄로 쌓아 놓았고 칸마다 높이가 다릅니다. 비가 충분히 온 뒤 블록 사이에 고인 물의 양을 구하세요. 물은 양쪽의 더 높은 블록에 막혀야 고이고, 양 끝에서는 흘러내립니다.',
    spec: { head: [{ name: 'n', what: '칸의 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '높이', low: 0, high: 10000, small: [0, 5] }] }, shape: 'one',
    output: '고인 물의 양을 모두 더해 출력하세요.',
    samples: [['8\n0 3 1 2 0 4 1 4', '9'], ['3\n1 2 3', '0']],
    hidden: [
      ['뒤쪽 벽이 더 낮은 경우', '5\n5 1 0 3 0', '5'],
      ['점점 낮아지는 경우', '4\n9 5 2 1', '0'],
      ['높이가 모두 같은 경우', '4\n6 6 6 6', '0'],
      ['깊은 웅덩이가 여럿인 경우', '9\n4 0 2 0 3 0 1 0 2', '12'],
      ['칸이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i === 0 || i === 99999 ? 10000 : 0), '999980000'],
    ],
    guide: {
      hints: ['3번 칸의 물 높이는 바로 옆 칸이 정하나요, 더 먼 벽이 정하나요?', '어떤 칸의 물 높이는 왼쪽에서 가장 높은 벽과 오른쪽에서 가장 높은 벽 가운데 낮은 쪽입니다.', '왼쪽부터 훑으며 칸마다 왼쪽의 최댓값을, 오른쪽부터 훑으며 오른쪽의 최댓값을 구합니다. 둘 가운데 작은 값에서 칸의 높이를 뺀 만큼 더합니다. 자기 높이도 최댓값에 넣으면 음수가 되지 않습니다.'],
      method: '칸을 하나씩 따로 생각하면 웅덩이의 모양을 따질 필요가 없습니다. 양쪽의 최댓값은 두 번 훑어 모두 구해 둡니다.',
      walk: '3과 4 사이에서 2, 1, 3이 고이고, 4와 4 사이에서 3이 고입니다. 모두 9입니다.',
      cost: '세 번 훑으므로 칸의 수에 비례합니다.',
      python: 'itertools의 accumulate에 max를 주면 지금까지의 최댓값을 한 번에 만들 수 있습니다.',
      c: '물의 양은 10억을 넘지 않으므로 int로 충분합니다.',
      traps: [[[1, 4], '뒤쪽 벽이 앞쪽 벽보다 낮아도 물이 고입니다. 낮은 쪽의 높이까지 찹니다.'], [[2, 3], '막힌 곳이 없으면 0입니다.'], [[5], '칸마다 양쪽을 끝까지 훑으면 시간이 모자랍니다.']],
    },
    python: { top: 'from itertools import accumulate', body: raw`left = list(accumulate(a, max))
right = list(accumulate(reversed(a), max))[::-1]
print(sum(min(p, q) - h for p, q, h in zip(left, right, a)))` },
    c: raw`static int right[100001];  // i번 칸부터 끝까지의 최댓값
for (int i = n - 1; i >= 0; i--) {
    right[i] = a[i] > right[i + 1] ? a[i] : right[i + 1];
}
int left = 0, water = 0;
for (int i = 0; i < n; i++) {
    if (a[i] > left) {
        left = a[i];
    }
    water += (left < right[i] ? left : right[i]) - a[i];
}
printf("%d\n", water);`,
    js: raw`const left = Array(n).fill(0), right = Array(n).fill(0); // 자기를 포함해 그쪽에서 가장 높은 블록
for (let i = 0; i < n; i++) left[i] = Math.max(a[i], left[i - 1] ?? 0);
for (let i = n - 1; i >= 0; i--) right[i] = Math.max(a[i], right[i + 1] ?? 0);
let water = 0;
for (let i = 0; i < n; i++) water += Math.min(left[i], right[i]) - a[i];
console.log(water);`,
  },
  {
    id: 'AL-0109', title: '순서를 어지럽힌 구간', level: '중급', tags: ['두 방향 훑기', '경계 찾기'],
    statement: '번호표가 한 줄로 놓여 있습니다. 이어진 한 구간만 작은 것부터 다시 늘어놓아 전체가 작은 것부터 놓이게 하려고 합니다. 가장 짧은 구간을 찾으세요. 같은 번호끼리는 어느 것이 앞이어도 됩니다.',
    spec: { head: [{ name: 'n', what: '번호표 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '번호', low: 1, high: 100000, small: [1, 8] }],
      extra: { fix: ({ lists }, { chance }) => { if (chance(0.6)) { const a = lists.a[0], from = a.length >> 2, part = a.slice(from, a.length - from); a.sort((x, y) => x - y); if (chance(0.7)) part.length && a.splice(from, part.length, ...a.slice(from, from + part.length).reverse()); } } } }, shape: 'line',
    output: '구간의 처음과 마지막 자리를 공백으로 구분해 출력하세요. 다시 늘어놓을 필요가 없으면 0 0을 출력하세요.',
    samples: [['6\n1 2 5 4 6 7', '3 4'], ['3\n1 1 2', '0 0']],
    hidden: [
      ['작은 번호가 뒤에 숨어 있는 경우', '6\n3 4 5 6 1 7', '1 5'],
      ['어긋난 곳이 두 군데인 경우', '7\n1 3 2 4 6 5 7', '2 6'],
      ['같은 번호가 있는 경우', '5\n1 3 3 2 3', '2 4'],
      ['모두 거꾸로인 경우', '4\n9 7 5 3', '1 4'],
      ['번호표가 아주 많은 경우', () => '100000\n' + repeat(100000, i => i === 99998 ? 1 : i + 1), '2 99999'],
    ],
    guide: {
      hints: ['어떤 번호가 제자리에 있으려면 앞에 있는 것들이 모두 어떠해야 하나요?', '앞쪽에 자기보다 큰 것이 있거나 뒤쪽에 자기보다 작은 것이 있으면 움직여야 합니다.', '앞에서부터 훑으며 지금까지의 최댓값보다 작은 번호를 만날 때마다 마지막 자리를 고칩니다. 뒤에서부터 훑으며 최솟값보다 큰 번호를 만날 때마다 처음 자리를 고칩니다.'],
      method: '구간의 끝은 앞에 더 큰 것이 있는 마지막 자리이고, 구간의 처음은 뒤에 더 작은 것이 있는 첫 자리입니다. 정렬하지 않고도 두 경계를 찾습니다.',
      walk: '4의 앞에 5가 있고 5의 뒤에 4가 있습니다. 나머지는 제자리이므로 3번과 4번 자리입니다.',
      cost: '앞과 뒤에서 한 번씩 훑으므로 번호표 수만큼입니다.',
      python: '정렬한 목록과 견주어 처음 다른 곳과 마지막으로 다른 곳을 찾아도 됩니다. 훑는 방법이 더 빠릅니다.',
      c: '최댓값은 0에서, 최솟값은 가장 큰 번호보다 큰 수에서 시작하면 편합니다.',
      traps: [[[1, 5], '이웃한 것끼리만 견주면 안 됩니다. 멀리 뒤에 있는 작은 번호가 구간의 처음을 앞당깁니다.'], [[2], '어긋난 곳이 둘이면 사이까지 모두 한 구간입니다.'], [[3], '같은 번호는 어긋난 것이 아닙니다.'], [[4], '모두 거꾸로면 전체가 답입니다.']],
    },
    python: raw`first = last = 0
largest = a[0]
for i in range(n):
    largest = max(largest, a[i])
    if a[i] < largest:  # 앞에 더 큰 것이 있다
        last = i + 1
smallest = a[-1]
for i in range(n - 1, -1, -1):
    smallest = min(smallest, a[i])
    if a[i] > smallest:  # 뒤에 더 작은 것이 있다
        first = i + 1
print(first, last)`,
    c: raw`int first = 0, last = 0, largest = a[0], smallest = a[n - 1];
for (int i = 0; i < n; i++) {
    if (a[i] < largest) {
        last = i + 1;  // 앞에 더 큰 것이 있다
    } else {
        largest = a[i];
    }
}
for (int i = n - 1; i >= 0; i--) {
    if (a[i] > smallest) {
        first = i + 1;  // 뒤에 더 작은 것이 있다
    } else {
        smallest = a[i];
    }
}
printf("%d %d\n", first, last);`,
    js: raw`let first = 0, last = 0;
let largest = a[0], smallest = a[n - 1];
for (let i = 0; i < n; i++) {
  largest = Math.max(largest, a[i]);
  if (a[i] < largest) last = i + 1; // 앞에 더 큰 것이 있다
}
for (let i = n - 1; i >= 0; i--) {
  smallest = Math.min(smallest, a[i]);
  if (a[i] > smallest) first = i + 1; // 뒤에 더 작은 것이 있다
}
console.log(first, last);`,
  },
]);
