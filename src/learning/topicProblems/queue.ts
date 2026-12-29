import { raw, repeat, topicSet } from './spec';

export default topicSet('ds-queue', '큐', [
  {
    id: 'DS-0601', title: '두 줄에서 번갈아 타기', level: '입문', tags: ['선입선출', '번갈아'],
    statement: '놀이기구 앞에 왼쪽 줄과 오른쪽 줄이 있습니다. 왼쪽 줄의 맨 앞, 오른쪽 줄의 맨 앞 순서로 한 명씩 번갈아 탑니다. 한 줄이 비면 남은 줄에서 이어서 탑니다. 타는 순서를 구하세요.',
    spec: { head: [{ name: 'n', what: '왼쪽 사람 수', low: 1, high: 1000 }, { name: 'm', what: '오른쪽 사람 수', low: 1, high: 1000 }],
      lists: [{ name: 'a', count: 'n', what: '왼쪽 번호', low: 1, high: 10000 }, { name: 'b', count: 'm', what: '오른쪽 번호', low: 1, high: 10000 }] }, shape: 'line',
    output: '타는 순서대로 번호를 공백으로 구분해 출력하세요.',
    samples: [['3 5\n1 2 3\n11 12 13 14 15', '1 11 2 12 3 13 14 15'], ['1 1\n8\n9', '8 9']],
    hidden: [
      ['왼쪽 줄이 더 긴 경우', '4 1\n1 2 3 4\n9', '1 9 2 3 4'],
      ['두 줄의 길이가 같은 경우', '2 2\n5 6\n7 8', '5 7 6 8'],
      ['같은 번호가 있는 경우', '2 3\n3 3\n3 1 3', '3 3 3 1 3'],
      ['두 줄이 모두 긴 경우', () => '1000 1000\n' + repeat(1000, i => i * 2 + 1) + '\n' + repeat(1000, i => i * 2 + 2), () => repeat(2000, i => i + 1)],
    ],
    guide: {
      hints: ['한 줄이 비었을 때 순서를 어떻게 이어야 할지 예시에서 확인하세요.', '줄마다 맨 앞만 보면 됩니다. 비어 있지 않은 줄에서만 한 명씩 뺍니다.', '두 줄 가운데 하나라도 남아 있는 동안 왼쪽이 있으면 한 명, 오른쪽이 있으면 한 명을 차례로 태웁니다.'],
      method: '두 줄이 모두 빌 때까지 되풀이하면 길이가 다를 때를 따로 나눌 필요가 없습니다. 각 줄 안의 순서는 그대로 지켜집니다.',
      walk: '1 11 2 12 3 13까지 번갈아 탑니다. 왼쪽이 비어 14 15가 이어 탑니다.',
      cost: '한 사람씩 한 번만 태우므로 두 줄의 길이를 더한 만큼입니다.',
      python: 'collections.deque의 popleft로 맨 앞을 뺍니다. 번호로 자리를 옮겨 가며 읽어도 됩니다.',
      c: '줄마다 다음에 탈 사람의 자리를 하나씩 기억하면 배열을 당기지 않아도 됩니다.',
      traps: [[[1, 2], '어느 줄이 먼저 비어도 남은 사람을 모두 태워야 합니다.'], [[3], '번호가 같아도 다른 사람입니다.'], [[4], '짧은 줄의 길이만큼만 되풀이하고 끝내지 않는지 보세요.']],
    },
    python: { top: 'from collections import deque', body: raw`left, right = deque(a), deque(b)
order = []
while left or right:
    if left:
        order.append(left.popleft())
    if right:
        order.append(right.popleft())
print(*order)` },
    c: raw`int longer = n > m ? n : m;
const char *gap = "";
for (int i = 0; i < longer; i++) {
    if (i < n) {
        printf("%s%d", gap, a[i]);
        gap = " ";
    }
    if (i < m) {
        printf("%s%d", gap, b[i]);
        gap = " ";
    }
}
printf("\n");`,
    js: raw`const order = [];
for (let i = 0; i < Math.max(n, m); i++) {
  if (i < n) order.push(a[i]); // 왼쪽 줄의 맨 앞
  if (i < m) order.push(b[i]);
}
console.log(order.join(' '));`,
  },
  {
    id: 'DS-0602', title: '번호표 창구의 하루', level: '입문', tags: ['enqueue', 'dequeue'],
    statement: '양수는 그 번호의 손님이 줄 맨 뒤에 섰다는 뜻이고, 0은 창구에서 맨 앞 손님을 불렀다는 뜻입니다. 줄이 비어 있을 때의 0은 아무 일도 아닙니다. 하루가 끝났을 때 줄의 모습을 구하세요.',
    spec: { head: [{ name: 'n', what: '기록 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '기록', low: 0, high: 10000, small: [0, 4] }] }, shape: 'line',
    output: '줄에 남은 사람 수와 맨 앞 손님의 번호를 공백으로 구분해 출력하세요. 줄이 비면 0 0을 출력하세요.',
    samples: [['6\n5 9 0 7 0 3', '2 7'], ['3\n0 4 0', '0 0']],
    hidden: [
      ['부르기만 한 경우', '2\n0 0', '0 0'],
      ['빈 줄에 부른 뒤 손님이 온 경우', '4\n0 0 6 2', '2 6'],
      ['한 명도 부르지 않은 경우', '3\n3 2 1', '3 3'],
      ['모두 부르고 다시 선 경우', '5\n1 2 0 0 8', '1 8'],
      ['아주 바쁜 하루', () => '10000\n' + repeat(10000, i => i % 2 ? 0 : i + 1), '0 0'],
      ['끝에 몰아서 부른 하루', () => '10000\n' + repeat(10000, i => i < 6000 ? i + 1 : 0), '2000 4001'],
    ],
    guide: {
      hints: ['부를 때 나가는 사람은 가장 나중에 온 사람인가요, 먼저 온 사람인가요?', '먼저 온 사람이 나갑니다. 맨 뒤에 넣고 맨 앞에서 빼면 됩니다.', '기록을 차례로 보며 양수면 뒤에 넣고, 0이면 비어 있지 않을 때만 앞에서 뺍니다. 마지막에 개수와 맨 앞을 출력합니다.'],
      method: '빈 줄에서 부른 일은 나중에 온 손님에게 영향을 주지 않습니다. 양수의 수에서 0의 수를 빼는 계산은 이때 틀립니다.',
      walk: '5와 9가 서고 5가 나갑니다. 7이 서고 9가 나갑니다. 3이 서면 7, 3이 남아 2 7입니다.',
      cost: '기록마다 한 번 넣거나 빼므로 기록 수에 비례합니다.',
      python: '리스트의 pop(0)은 나머지를 모두 당깁니다. deque의 popleft를 쓰세요.',
      c: '배열에 이어 적고 맨 앞의 자리를 한 칸씩 옮기면 당기지 않고 뺄 수 있습니다.',
      traps: [[[1, 2], '비어 있을 때 부른 것은 세지 않습니다. 앞자리가 뒷자리를 지나치지 않는지 보세요.'], [[3], '맨 앞은 가장 먼저 온 손님입니다.'], [[4], '모두 나간 뒤에 온 손님이 새 맨 앞입니다.'], [[5, 6], '뺄 때마다 배열을 당기면 느립니다.']],
    },
    python: { top: 'from collections import deque', body: raw`line = deque()
for record in a:
    if record > 0:
        line.append(record)
    elif line:
        line.popleft()
if line:
    print(len(line), line[0])
else:
    print(0, 0)` },
    c: { top: 'int line[10000];', body: raw`int front = 0, rear = 0;  // 다음에 나갈 자리와 다음에 설 자리
for (int i = 0; i < n; i++) {
    if (a[i] > 0) {
        line[rear++] = a[i];
    } else if (front < rear) {
        front++;
    }
}
if (front < rear) {
    printf("%d %d\n", rear - front, line[front]);
} else {
    printf("0 0\n");
}` },
    js: raw`const line = [];
let front = 0; // 줄의 맨 앞. shift 대신 위치를 옮긴다
for (const record of a) {
  if (record > 0) line.push(record);
  else if (front < line.length) front++;
}
if (front < line.length) console.log(line.length - front, line[front]);
else console.log(0, 0);`,
  },
  {
    id: 'DS-0603', title: '지금 카페에 있는 손님', level: '기초', tags: ['시간 창', '오래된 것 빼기'],
    statement: '손님은 카페에 들어온 시각부터 K분 동안 머뭅니다. 시각 T에 온 손님은 T + K가 되는 순간 이미 나간 뒤입니다. 손님이 들어올 때마다 그 손님을 포함해 카페에 몇 명이 있는지 구하세요.',
    spec: { head: [{ name: 'n', what: '손님 수', low: 1, high: 20000 }, { name: 'k', what: '머무는 시간', low: 1, high: 1000000, small: [1, 6] }], lists: [{ name: 'a', count: 'n', what: '들어온 시각', low: 0, high: 1000000, small: [0, 12], order: '작은 순서' }] }, shape: 'line',
    output: '손님이 들어온 순서대로 사람 수를 공백으로 구분해 출력하세요.',
    samples: [['6 5\n1 2 4 6 7 20', '1 2 3 3 3 1'], ['3 1\n4 4 4', '1 2 3']],
    hidden: [
      ['나가는 시각에 새 손님이 오는 경우', '2 3\n5 8', '1 1'],
      ['나가기 바로 전에 새 손님이 오는 경우', '2 3\n5 7', '1 2'],
      ['한꺼번에 여럿이 나가는 경우', '5 2\n1 1 1 9 10', '1 2 3 1 2'],
      ['손님이 한 명인 경우', '1 1000000\n0', '1'],
      ['아무도 나가지 않는 가장 긴 줄', () => '20000 1000000\n' + repeat(20000, i => i), () => repeat(20000, i => i + 1)],
    ],
    guide: {
      hints: ['새 손님이 올 때 나갔는지 확인할 사람은 누구부터인가요?', '모두 같은 시간만 머무르므로 먼저 온 사람이 먼저 나갑니다. 맨 앞부터 보다가 아직 있는 사람을 만나면 멈추면 됩니다.', '새 손님을 맨 뒤에 넣습니다. 맨 앞 손님의 시각에 K를 더한 값이 지금 시각보다 크지 않으면 뺍니다. 더 뺄 사람이 없으면 줄의 길이를 적습니다.'],
      method: '한 번에 여러 명이 나갈 수 있으므로 한 명만 확인하면 안 됩니다. 그래도 한 사람이 나가는 일은 한 번뿐이라 전체로 보면 많이 걸리지 않습니다.',
      walk: '1, 2, 4가 들어와 1 2 3입니다. 6에는 1이 나가 3명, 7에는 2가 나가 3명, 20에는 모두 나가 1명입니다.',
      cost: '손님마다 한 번 들어오고 한 번 나가므로 손님 수에 비례합니다.',
      python: '큐를 따로 만들지 않고 아직 있는 첫 손님의 번호만 기억해도 됩니다.',
      c: '입력 배열이 이미 순서대로이므로 맨 앞 손님의 번호 하나면 큐가 됩니다.',
      traps: [[[1, 2], '머무는 시간이 딱 끝난 손님은 이미 나갔습니다. 같을 때의 처리를 확인하세요.'], [[3], '한 명만 빼고 멈추면 안 됩니다. 나갈 사람이 없을 때까지 봅니다.'], [[4, 5], '손님마다 처음부터 다시 세면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`inside = deque()
counts = []
for time in a:
    inside.append(time)
    while inside[0] + k <= time:  # 머무는 시간이 끝난 손님
        inside.popleft()
    counts.append(len(inside))
print(*counts)` },
    c: raw`int front = 0;  // 아직 있는 손님 가운데 가장 먼저 온 사람
for (int i = 0; i < n; i++) {
    while (a[front] + k <= a[i]) {  // 머무는 시간이 끝난 손님
        front++;
    }
    printf("%s%d", i ? " " : "", i - front + 1);
}
printf("\n");`,
    js: raw`let front = 0; // 아직 남아 있는 첫 손님
const counts = [];
for (let i = 0; i < n; i++) {
  while (a[front] + k <= a[i]) front++; // 머무는 시간이 끝난 손님
  counts.push(i - front + 1);
}
console.log(counts.join(' '));`,
  },
  {
    id: 'DS-0604', title: '급한 소포가 뒤에 있다면', level: '기초', tags: ['우선순위', '맨 뒤로 보내기'],
    statement: '소포가 한 줄로 서 있고 급한 정도가 적혀 있습니다. 맨 앞 소포를 꺼내 뒤에 더 급한 소포가 하나라도 있으면 맨 뒤로 보내고, 없으면 배달합니다. 처음에 앞에서 K번째에 있던 소포는 몇 번째로 배달되나요?',
    spec: { head: [{ name: 'n', what: '소포 수', low: 1, high: 100 }, { name: 'k', what: '궁금한 순서', low: 1, high: 'n' }], lists: [{ name: 'a', count: 'n', what: '급한 정도', low: 1, high: 9, small: [1, 4] }] }, shape: 'one',
    output: '그 소포가 몇 번째로 배달되는지 출력하세요.',
    samples: [['4 3\n2 1 3 2', '1'], ['6 1\n1 1 9 1 1 1', '5']],
    hidden: [
      ['소포가 하나인 경우', '1 1\n5', '1'],
      ['급한 정도가 모두 같은 경우', '5 4\n3 3 3 3 3', '4'],
      ['가장 덜 급한 소포를 묻는 경우', '4 1\n1 2 3 4', '4'],
      ['같은 정도의 소포가 앞뒤에 있는 경우', '5 2\n1 2 2 3 2', '3'],
      ['급한 소포가 뒤에서부터 있는 가장 긴 줄', () => '100 1\n' + repeat(100, i => i < 50 ? 1 : 9), '51'],
    ],
    guide: {
      hints: ['급한 정도가 같은 소포가 여럿입니다. 궁금한 소포를 어떻게 알아볼까요?', '급한 정도와 함께 처음 자리를 짝지어 줄을 세우면 맨 뒤로 갔다 와도 알아볼 수 있습니다.', '맨 앞을 꺼내 남은 것의 최댓값과 견줍니다. 더 급한 것이 있으면 맨 뒤에 넣고, 없으면 배달한 수를 하나 늘립니다. 그것이 궁금한 소포이면 끝냅니다.'],
      method: '급한 정도 순서로 정렬하면 같은 정도끼리의 순서가 틀릴 수 있습니다. 맨 뒤로 보내는 동안 시작하는 자리가 바뀌기 때문입니다. 소포가 100개뿐이므로 그대로 흉내 내면 됩니다.',
      walk: '2는 뒤에 3이 있어 맨 뒤로, 1도 맨 뒤로 갑니다. 3은 가장 급해 첫 번째로 배달되므로 답은 1입니다.',
      cost: '하나를 배달하기까지 많아야 한 바퀴 돌고 매번 최댓값을 찾으므로 N을 세 번 곱한 값, 100만 번쯤입니다.',
      python: '(처음 자리, 급한 정도)를 deque에 담고 any로 더 급한 것이 있는지 봅니다.',
      c: '맨 뒤로 갈 때마다 자리가 필요합니다. 배열을 둥글게 이어 쓰거나 넉넉히 두세요.',
      traps: [[[1, 2], '똑같이 급한 소포는 맨 뒤로 보내지 않습니다. 더 급할 때만 보냅니다.'], [[3], '맨 뒤로 간 소포도 계속 따라가야 합니다.'], [[4, 5], '정도가 같은 소포들의 순서는 맨 뒤로 보내는 동안 바뀔 수 있습니다. 처음 자리로 견주지 마세요.']],
    },
    python: { top: 'from collections import deque', body: raw`line = deque(enumerate(a, 1))  # (처음 자리, 급한 정도)
done = 0
while line:
    place, urgent = line.popleft()
    if any(other > urgent for _, other in line):
        line.append((place, urgent))
        continue
    done += 1
    if place == k:
        break
print(done)` },
    c: raw`int place[100], count = n, front = 0, done = 0;  // 둥글게 이어 쓰는 큐
for (int i = 0; i < n; i++) {
    place[i] = i;
}
while (1) {
    int now = place[front], urgent = 1;
    front = (front + 1) % n;
    count--;
    for (int i = 0; i < count; i++) {
        if (a[place[(front + i) % n]] > a[now]) {
            urgent = 0;  // 더 급한 소포가 있다
        }
    }
    if (!urgent) {
        place[(front + count) % n] = now;
        count++;
        continue;
    }
    done++;
    if (now == k - 1) {
        break;
    }
}
printf("%d\n", done);`,
    js: raw`const line = a.map((urgent, i) => ({ place: i + 1, urgent }));
let done = 0;
while (line.length > 0) {
  const parcel = line.shift();
  if (line.some(other => other.urgent > parcel.urgent)) {
    line.push(parcel);
    continue;
  }
  done++;
  if (parcel.place === k) break;
}
console.log(done);`,
  },
  {
    id: 'DS-0605', title: '앞차가 비켜야 나가는 주차장', level: '기초', tags: ['순서 지키기', '묶음'],
    statement: '골목 주차장의 차들은 들어온 순서대로만 나갈 수 있습니다. 차마다 준비가 끝나는 날이 있고, 준비가 끝나도 앞차가 나가야 나갑니다. 같은 날 함께 나가는 차들을 한 무리로 볼 때, 나가는 순서대로 무리의 크기를 구하세요.',
    spec: { head: [{ name: 'n', what: '차의 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '준비되는 날', low: 1, high: 100000 }] }, shape: 'line',
    output: '무리의 크기를 나가는 순서대로 공백으로 구분해 출력하세요.',
    samples: [['6\n5 3 8 6 6 9', '2 3 1'], ['3\n1 2 3', '1 1 1']],
    hidden: [
      ['맨 앞차가 가장 늦는 경우', '4\n9 1 2 3', '4'],
      ['같은 날 준비되는 경우', '4\n4 4 4 5', '3 1'],
      ['차가 한 대인 경우', '1\n100000', '1'],
      ['뒤로 갈수록 다시 짧아지는 경우', '7\n2 1 5 4 3 7 1', '2 3 2'],
      ['매일 한 대씩 나가는 가장 긴 줄', () => '10000\n' + repeat(10000, i => i + 1), () => repeat(10000, () => 1)],
      ['모두 함께 나가는 가장 긴 줄', () => '10000\n' + repeat(10000, i => 10000 - i), '10000'],
    ],
    guide: {
      hints: ['맨 앞차가 나가는 날에 함께 나갈 수 있는 차는 어디까지인가요?', '맨 앞차보다 먼저 준비됐거나 같은 날 준비된 차가 바로 뒤에 이어진 만큼입니다. 더 늦는 차를 만나면 거기서 끊깁니다.', '무리의 맨 앞차가 나가는 날을 기억합니다. 다음 차의 날이 그보다 늦지 않으면 같은 무리에 넣고, 늦으면 새 무리를 시작하며 날을 바꿉니다.'],
      method: '바로 앞차가 아니라 무리의 맨 앞차와 견줘야 합니다. 바로 앞차와 견주면 앞이 일찍 준비된 경우 무리를 잘못 끊습니다.',
      walk: '5가 나가는 날 3도 나가 2대입니다. 8이 나가는 날 6, 6이 함께 나가 3대, 9는 혼자 1대입니다.',
      cost: '차를 한 번씩만 보므로 차의 수에 비례합니다.',
      python: '무리의 크기를 리스트에 모으고, 같은 무리면 마지막 수를 1 늘립니다.',
      c: '마지막 무리는 반복이 끝난 뒤에 출력해야 합니다.',
      traps: [[[1, 4], '바로 앞차가 아니라 무리를 이끄는 차의 날과 견주세요.'], [[2], '같은 날 준비되면 함께 나갑니다.'], [[3, 5, 6], '마지막 무리를 빠뜨리지 않았는지 확인하세요.']],
    },
    python: raw`groups = []
lead = 0  # 무리의 맨 앞차가 나가는 날
for day in a:
    if groups and day <= lead:
        groups[-1] += 1
    else:
        groups.append(1)
        lead = day
print(*groups)`,
    c: raw`int lead = a[0], size = 0;  // 무리의 맨 앞차가 나가는 날과 무리의 크기
for (int i = 0; i < n; i++) {
    if (a[i] > lead) {
        printf("%d ", size);
        size = 0;
        lead = a[i];
    }
    size++;
}
printf("%d\n", size);`,
    js: raw`const groups = [];
let lead = 0; // 무리의 맨 앞차가 나가는 날
for (const day of a) {
  if (groups.length > 0 && day <= lead) {
    groups[groups.length - 1]++;
  } else {
    groups.push(1);
    lead = day;
  }
}
console.log(groups.join(' '));`,
  },
  {
    id: 'DS-0606', title: '무게 제한이 있는 외나무다리', level: '중급', tags: ['시뮬레이션', '시간 흐름'],
    statement: '짐수레가 정해진 순서로 다리를 건넙니다. 1분에 한 칸씩 가고 다리는 L칸입니다. 1분에 한 대만 올라설 수 있고, 다리 위 무게의 합은 W를 넘을 수 없습니다. 다리 끝을 지난 수레는 그 순간 무게에서 빠집니다. 모두 건너는 데 걸리는 시간을 구하세요.',
    spec: { head: [{ name: 'n', what: '수레 수', low: 1, high: 1000 }, { name: 'l', what: '다리 길이', low: 1, high: 100, small: [1, 5] }, { name: 'w', what: '무게 제한', low: 1, high: 10000, small: [6, 14] }], lists: [{ name: 'a', count: 'n', what: '수레의 무게', low: 1, high: 'w', small: [1, 9] }] }, shape: 'one',
    output: '마지막 수레가 다리를 다 건널 때까지 걸리는 시간을 분으로 출력하세요. 첫 수레는 시작하자마자 1분째에 올라섭니다.',
    samples: [['4 2 10\n7 4 5 6', '8'], ['1 5 3\n3', '6']],
    hidden: [
      ['다리가 한 칸인 경우', '3 1 100\n50 60 70', '4'],
      ['모두 이어서 건널 수 있는 경우', '3 4 10\n1 1 1', '7'],
      ['한 대씩만 건널 수 있는 경우', '3 3 5\n5 5 5', '10'],
      ['앞 수레가 빠지는 순간 올라서는 경우', '4 3 6\n3 3 3 3', '8'],
      ['가장 오래 걸리는 경우', () => '1000 100 1\n' + repeat(1000, () => 1), '100001'],
    ],
    guide: {
      hints: ['1분이 지날 때 가장 먼저 할 일은 내려오는 수레를 확인하는 것입니다.', '다리 위의 수레는 올라선 순서대로 내려옵니다. 수레마다 내려올 시각을 적어 큐에 넣으면 됩니다.', '시간을 1분씩 늘립니다. 맨 앞 수레가 내려올 시각이면 빼고 무게를 줄입니다. 다음 수레를 올려도 무게가 넘지 않으면 지금 시각에 L을 더해 큐에 넣습니다. 마지막 수레가 내려올 시각이 답입니다.'],
      method: '내려오는 일을 먼저 처리해야 같은 순간에 다음 수레가 올라설 수 있습니다. 1분에 한 대만 올라서므로 무게가 충분해도 두 대를 함께 올리지 않습니다. 기다리는 시간을 건너뛰어 바로 계산할 수도 있습니다.',
      walk: '7이 1분에 올라 3분에 내려옵니다. 4는 3분, 5는 4분에 오르고 각각 5분과 6분에 내려옵니다. 6은 5가 빠진 6분에 올라 8분에 다 건넙니다.',
      cost: '1분씩 흉내 내면 수레 수와 다리 길이를 곱한 만큼입니다. 많아야 10만 번쯤입니다.',
      python: 'deque에 (내려올 시각, 무게)를 담으면 다리의 칸을 따로 만들지 않아도 됩니다.',
      c: '수레의 번호와 내려올 시각 배열만 있으면 앞의 번호를 옮기는 것으로 큐가 됩니다.',
      traps: [[[1, 4], '수레가 빠지는 바로 그 순간 다음 수레가 올라설 수 있습니다. 빼는 일을 먼저 하세요.'], [[2], '무게가 남아도 1분에 한 대입니다.'], [[3, 5], '무게가 넘으면 기다리는 동안에도 시간이 흐릅니다.']],
    },
    python: { top: 'from collections import deque', body: raw`bridge = deque()  # (내려올 시각, 무게)
time = weight = 0
for cart in a:
    time += 1
    while True:
        if bridge and bridge[0][0] <= time:
            weight -= bridge.popleft()[1]  # 먼저 내려보낸다
            continue
        if weight + cart <= w:
            break
        time = bridge[0][0]  # 맨 앞 수레가 내려올 때까지 기다린다
    bridge.append((time + l, cart))
    weight += cart
print(bridge[-1][0])` },
    c: { top: 'int leave[1000];  // 수레마다 내려올 시각', body: raw`int time = 0, weight = 0, front = 0;
for (int i = 0; i < n; i++) {
    time++;
    while (1) {
        if (front < i && leave[front] <= time) {
            weight -= a[front++];  // 먼저 내려보낸다
        } else if (weight + a[i] <= w) {
            break;
        } else {
            time = leave[front];  // 맨 앞 수레가 내려올 때까지 기다린다
        }
    }
    leave[i] = time + l;
    weight += a[i];
}
printf("%d\n", leave[n - 1]);` },
    js: raw`const bridge = []; // 수레마다 내려올 시각과 무게
let front = 0; // 다리 위의 맨 앞 수레
let time = 0, weight = 0;
for (const cart of a) {
  time++;
  while (true) {
    if (front < bridge.length && bridge[front].leave <= time) {
      weight -= bridge[front].cart; // 먼저 내려보낸다
      front++;
    } else if (weight + cart <= w) {
      break;
    } else {
      time = bridge[front].leave; // 맨 앞 수레가 내려올 때까지 기다린다
    }
  }
  bridge.push({ leave: time + l, cart });
  weight += cart;
}
console.log(bridge.at(-1).leave);`,
  },
  {
    id: 'DS-0607', title: '아직 혼자인 첫 손님', level: '중급', tags: ['횟수 세기', '흐르는 자료'],
    statement: '손님이 한 명씩 들어올 때마다 모임 번호를 적습니다. 그때까지 한 번만 적힌 번호 가운데 가장 먼저 적힌 것을 매번 알아내세요.',
    spec: { head: [{ name: 'n', what: '손님 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '모임 번호', low: 1, high: 1000, small: [1, 4] }] }, shape: 'line',
    output: '손님이 들어올 때마다 그 번호를 공백으로 구분해 한 줄에 출력하세요. 한 번만 적힌 번호가 없으면 0입니다.',
    samples: [['6\n4 7 4 7 2 4', '4 4 7 0 2 2'], ['1\n9', '9']],
    hidden: [
      ['같은 번호만 오는 경우', '4\n5 5 5 5', '5 0 0 0'],
      ['모두 다른 번호인 경우', '4\n1 2 3 4', '1 1 1 1'],
      ['가운데 번호가 먼저 겹치는 경우', '5\n1 2 2 1 3', '1 1 1 0 3'],
      ['한꺼번에 여럿을 건너뛰는 경우', '7\n1 2 3 3 2 1 8', '1 1 1 1 1 0 8'],
      ['한 바퀴 돈 뒤 모두 겹치는 가장 긴 줄', () => '100000\n' + repeat(100000, i => i % 1000 + 1), () => repeat(100000, i => i < 1000 ? 1 : i < 1999 ? i - 998 : 0)],
    ],
    guide: {
      hints: ['한 번 겹친 번호가 다시 답이 될 수 있나요?', '될 수 없습니다. 그래서 줄의 맨 앞이 이미 겹쳤으면 버리고 다시 보지 않아도 됩니다.', '번호마다 횟수를 세고 새 번호를 줄 맨 뒤에 넣습니다. 맨 앞 번호의 횟수가 1보다 크면 빼는 일을 되풀이합니다. 남은 맨 앞이 답이고, 비면 0입니다.'],
      method: '가운데에서 겹친 번호는 바로 빼지 않고 맨 앞에 왔을 때 뺍니다. 미루어 두면 가운데를 찾을 필요가 없습니다. 한 번 넣은 것은 한 번만 빠지므로 전체로는 빠릅니다.',
      walk: '4가 혼자, 7이 와도 맨 앞은 4입니다. 4가 겹쳐 7, 7도 겹쳐 0, 2가 와서 2, 다시 4가 와도 2이므로 4 4 7 0 2 2입니다.',
      cost: '손님마다 한 번 넣고 한 번 빼므로 손님 수에 비례합니다.',
      python: '횟수는 dict나 리스트에, 순서는 deque에 따로 담습니다.',
      c: '입력 배열을 그대로 줄로 쓰고 맨 앞의 자리만 옮기면 됩니다. 아직 오지 않은 손님까지 가지 않게 하세요.',
      traps: [[[1], '혼자인 번호가 없으면 0입니다. 비어 있는 줄의 맨 앞을 보지 않는지 확인하세요.'], [[2], '가장 나중이 아니라 가장 먼저 적힌 번호입니다.'], [[3, 4], '맨 앞이 겹친 순간 그 뒤의 겹친 번호도 함께 건너뛰어야 합니다.'], [[5], '매번 처음부터 찾으면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`count = [0] * 1001
line = deque()
answers = []
for group in a:
    count[group] += 1
    line.append(group)
    while line and count[line[0]] > 1:  # 겹친 번호는 다시 답이 될 수 없다
        line.popleft()
    answers.append(line[0] if line else 0)
print(*answers)` },
    c: { top: 'int count[1001];', body: raw`int front = 0;  // 아직 버리지 않은 첫 손님
for (int i = 0; i < n; i++) {
    count[a[i]]++;
    while (front <= i && count[a[front]] > 1) {  // 겹친 번호는 다시 답이 될 수 없다
        front++;
    }
    printf("%s%d", i ? " " : "", front <= i ? a[front] : 0);
}
printf("\n");` },
    js: raw`const count = Array(1001).fill(0);
let front = 0; // 답이 될 수 있는 첫 손님
const answers = [];
for (let i = 0; i < n; i++) {
  count[a[i]]++;
  while (front <= i && count[a[front]] > 1) front++; // 겹친 번호는 다시 답이 될 수 없다
  answers.push(front <= i ? a[front] : 0);
}
console.log(answers.join(' '));`,
  },
]);
