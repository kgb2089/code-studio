import { raw, repeat, topicSet } from './spec';

export default topicSet('ds-circular-queue', '원형 큐', [
  {
    id: 'DS-0701', title: '둥근 의자의 다음 자리', level: '입문', tags: ['나머지', '칸 번호'],
    statement: '둥글게 놓인 의자 K개에 0번부터 번호가 있습니다. 맨 앞사람은 F번에 앉았고, 번호가 커지는 쪽으로 C명이 빈틈없이 앉았습니다. 마지막 번호 다음은 0번입니다. 맨 뒷사람의 의자와 다음 사람이 앉을 의자를 구하세요.',
    spec: { head: [{ name: 'k', what: '의자 수', low: 2, high: 100000 }, { name: 'f', what: '맨 앞 번호', low: 0, high: 'k' }, { name: 'c', what: '앉은 사람 수', low: 1, high: 'k' }],
      extra: { note: 'F와 C는 K보다 작습니다.', check: ({ head: { k, f, c } }) => f < k && c < k, fix: ({ head }) => { head.f %= head.k; head.c = Math.min(head.c, head.k - 1); } } }, shape: 'line',
    output: '맨 뒷사람의 의자 번호와 다음 사람이 앉을 의자 번호를 공백으로 구분해 출력하세요.',
    samples: [['8 6 4', '1 2'], ['5 0 1', '0 1']],
    hidden: [
      ['다음 자리가 0번인 경우', '8 3 5', '7 0'],
      ['맨 뒷사람이 0번인 경우', '4 3 2', '0 1'],
      ['마지막 번호에 혼자 앉은 경우', '6 5 1', '5 0'],
      ['빈 의자가 하나인 경우', '5 2 4', '0 1'],
      ['의자가 아주 많은 경우', '100000 99999 99999', '99997 99998'],
    ],
    guide: {
      hints: ['예시 1에서 네 사람이 앉은 번호를 차례로 적어 보세요. 7번 다음은 몇 번인가요?', '한 바퀴를 넘긴 번호는 K로 나눈 나머지로 바꿀 수 있습니다.', '다음 자리는 F에 C를 더한 수의 나머지입니다. 맨 뒷사람은 F에 C보다 하나 작은 수를 더해 나머지를 구합니다.'],
      method: '원형 큐는 실제로 둥근 것이 아니라 번호를 나머지로 감아 쓰는 배열입니다. 맨 앞 번호와 사람 수만 알면 어느 칸이든 바로 찾습니다.',
      walk: '6, 7, 0, 1번에 앉았으므로 맨 뒷사람은 1번, 다음 자리는 2번입니다.',
      cost: '나머지를 두 번 구하면 끝나므로 의자 수와 관계없이 일정합니다.',
      python: '더하기를 먼저 하도록 괄호로 묶은 뒤 %를 씁니다.',
      c: '%는 더하기보다 먼저 계산되므로 더하는 부분을 괄호로 묶으세요.',
      traps: [[[1, 3], '마지막 번호 다음은 0번입니다. K번 의자는 없습니다.'], [[2, 4], '다음 자리에서 1을 빼면 −1이 될 수 있습니다. 맨 뒷사람의 자리도 나머지로 구하세요.'], [[5], '한 칸씩 옮기지 않고 한 번에 구해 보세요.']],
    },
    python: 'print((f + c - 1) % k, (f + c) % k)',
    c: raw`printf("%d %d\n", (f + c - 1) % k, (f + c) % k);`,
    js: raw`console.log((f + c - 1) % k, (f + c) % k);`,
  },
  {
    id: 'DS-0702', title: '의자가 모자란 미용실', level: '입문', tags: ['가득 참', '비어 있음'],
    statement: '미용실에 기다리는 의자가 K개 있습니다. 양수는 그 번호의 손님이 왔다는 뜻이고, 빈 의자가 없으면 그냥 돌아갑니다. 0은 가장 오래 기다린 손님이 머리를 하러 들어갔다는 뜻입니다. 기다리는 손님이 없을 때의 0은 아무 일도 아닙니다.',
    spec: { head: [{ name: 'n', what: '기록 수', low: 1, high: 10000 }, { name: 'k', what: '의자 수', low: 1, high: 1000, small: [1, 3] }], lists: [{ name: 'a', count: 'n', what: '기록', low: 0, high: 10000, small: [0, 3] }] }, shape: 'line',
    output: '돌아간 손님 수와 마지막에 맨 앞에서 기다리는 손님의 번호를 공백으로 구분해 출력하세요. 기다리는 손님이 없으면 번호 대신 0을 출력하세요.',
    samples: [['7 2\n3 5 8 0 9 4 0', '2 9'], ['4 4\n6 0 7 8', '0 7']],
    hidden: [
      ['빈 줄에서 여러 번 부른 경우', '5 2\n0 0 1 2 3', '1 1'],
      ['의자가 하나뿐인 경우', '5 1\n4 5 0 6 7', '2 6'],
      ['모두 들어간 경우', '4 3\n1 2 0 0', '0 0'],
      ['찼다가 비기를 되풀이하는 경우', '9 2\n1 2 3 0 0 0 4 5 6', '2 4'],
      ['손님이 끝없이 오는 하루', () => '10000 1000\n' + repeat(10000, i => i + 1), '9000 1'],
      ['번갈아 오고 들어가는 하루', () => '10000 1\n' + repeat(10000, i => i % 2 ? 0 : i + 1), '0 0'],
    ],
    guide: {
      hints: ['8번 손님은 왜 돌아가고 9번 손님은 왜 앉았나요?', '원형 큐에서는 지금 몇 명이 있는지를 따로 세면 가득 찬 때와 빈 때를 쉽게 나눕니다.', '손님이 오면 사람 수가 K보다 작을 때만 넣고, 아니면 돌아간 수를 늘립니다. 0이면 사람이 있을 때만 맨 앞을 한 칸 옮깁니다.'],
      method: '앞 번호와 뒤 번호만 보면 가득 찬 때와 빈 때가 똑같아 보일 수 있습니다. 사람 수를 함께 기억하면 헷갈리지 않습니다.',
      walk: '3과 5가 앉아 8은 돌아갑니다. 3이 들어가 9가 앉고 4는 돌아갑니다. 5가 들어가면 9가 맨 앞이고 돌아간 손님은 2명입니다.',
      cost: '기록마다 한 번씩만 처리하므로 기록 수만큼입니다.',
      python: 'deque의 길이로 가득 찼는지 확인해도 됩니다. maxlen은 새 손님 대신 앞사람을 밀어내므로 여기에는 맞지 않습니다.',
      c: '의자 배열은 문제의 가장 큰 K만큼 잡고, 번호는 입력받은 K로 나눈 나머지를 씁니다.',
      traps: [[[1, 3], '기다리는 손님이 없으면 0을 무시하고, 마지막에 비었으면 번호로 0을 내야 합니다.'], [[2, 4], '한 명이 들어가면 의자가 하나 생깁니다. 다음 손님은 앉을 수 있습니다.'], [[5], '의자가 가득 찬 뒤의 손님은 모두 돌아갑니다. 앞사람을 밀어내지 않습니다.'], [[6], '칸 번호가 끝에 닿으면 0번부터 다시 써야 합니다.']],
    },
    python: raw`chairs = [0] * k
front = count = turned = 0
for value in a:
    if value == 0:
        if count > 0:
            front = (front + 1) % k
            count -= 1
    elif count == k:
        turned += 1
    else:
        chairs[(front + count) % k] = value
        count += 1
print(turned, chairs[front] if count else 0)`,
    c: raw`int chairs[1000];
int front = 0, count = 0, turned = 0;
for (int i = 0; i < n; i++) {
    if (a[i] == 0) {
        if (count > 0) {
            front = (front + 1) % k;
            count--;
        }
    } else if (count == k) {
        turned++;
    } else {
        chairs[(front + count) % k] = a[i];
        count++;
    }
}
printf("%d %d\n", turned, count > 0 ? chairs[front] : 0);`,
    js: raw`const chairs = Array(k).fill(0);
let front = 0, count = 0, turned = 0;
for (const value of a) {
  if (value === 0) {
    if (count > 0) {
      front = (front + 1) % k;
      count--;
    }
  } else if (count === k) {
    turned++;
  } else {
    chairs[(front + count) % k] = value;
    count++;
  }
}
console.log(turned, count > 0 ? chairs[front] : 0);`,
  },
  {
    id: 'DS-0703', title: '둥근 탁자의 K칸 옆', level: '입문', tags: ['나머지', '반대 방향'],
    statement: '둥근 탁자에 1번부터 N번까지 시계 방향으로 앉아 있습니다. N번의 시계 방향 옆은 1번입니다. X번에서 시계 방향으로 K칸 옆과 반대 방향으로 K칸 옆에 앉은 사람을 구하세요. K는 한 바퀴보다 클 수 있습니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 1000 }, { name: 'x', what: '시작 번호', low: 1, high: 'n' }, { name: 'k', what: '옮길 칸 수', low: 0, high: 1000000000, small: [0, 12] }] }, shape: 'line',
    output: '시계 방향의 번호와 반대 방향의 번호를 공백으로 구분해 출력하세요.',
    samples: [['8 3 2', '5 1'], ['5 5 5', '5 5']],
    hidden: [
      ['여러 바퀴를 도는 경우', '7 2 23', '4 7'],
      ['제자리에 있는 경우', '6 4 0', '4 4'],
      ['혼자 앉은 경우', '1 1 9', '1 1'],
      ['1번에서 반대로 가는 경우', '5 1 1', '2 5'],
      ['아주 멀리 가는 경우', '1000 1000 999999999', '999 1'],
    ],
    guide: {
      hints: ['1번에서 반대 방향으로 한 칸 가면 몇 번인가요?', '번호를 0부터 시작하는 것으로 바꾸면 나머지로 계산하기 쉽습니다. 답을 낼 때 1을 더해 되돌립니다.', '번호에서 1을 뺀 뒤 K를 더하거나 빼고 N으로 나눈 나머지를 구합니다. 뺀 결과가 음수면 나머지가 0 이상이 되도록 맞춥니다.'],
      method: '몇 바퀴를 돌든 남는 것은 N으로 나눈 나머지뿐입니다. 0부터 세는 번호로 바꾸면 양쪽 방향이 같은 계산이 됩니다.',
      walk: '3번에서 시계 방향으로 두 칸이면 5번, 반대로 두 칸이면 1번입니다.',
      cost: '나머지 계산 두 번이면 되므로 K가 아무리 커도 일정합니다.',
      python: 'Python의 %는 왼쪽이 음수여도 0 이상인 나머지를 줍니다.',
      c: 'C의 %는 왼쪽이 음수면 음수나 0이 됩니다. N을 더하고 한 번 더 나머지를 구하세요.',
      traps: [[[1, 5], 'N을 한 번만 더하거나 빼서는 모자랍니다. 한 칸씩 옮기면 너무 오래 걸립니다.'], [[2, 3], '옮기지 않거나 혼자여도 답은 자기 번호입니다.'], [[4], '반대 방향에서 0번이 나오면 안 됩니다. 1번 앞은 N번입니다.']],
    },
    python: 'print((x - 1 + k) % n + 1, (x - 1 - k) % n + 1)',
    c: raw`int back = (x - 1 - k) % n;
if (back < 0) {
    back += n;  // C의 나머지는 음수일 수 있다
}
printf("%d %d\n", (x - 1 + k) % n + 1, back + 1);`,
    js: raw`// 빼면 음수가 될 수 있다. n을 더한 뒤 다시 나머지를 구한다
const after = (x - 1 + k) % n;
const before = (((x - 1 - k) % n) + n) % n;
console.log(after + 1, before + 1);`,
  },
  {
    id: 'DS-0704', title: '블랙박스에 남은 기록', level: '기초', tags: ['덮어쓰기', '오래된 순서'],
    statement: '블랙박스는 기록을 K개까지 담습니다. 가득 차면 가장 오래된 기록을 지우고 새 기록을 담습니다. 0은 기록이 아니라 모두 지우기 단추를 눌렀다는 뜻입니다. 마지막에 남은 기록을 구하세요.',
    spec: { head: [{ name: 'n', what: '신호 수', low: 1, high: 10000 }, { name: 'k', what: '담는 수', low: 1, high: 1000, small: [1, 5] }], lists: [{ name: 'a', count: 'n', what: '신호', low: 0, high: 10000, small: [0, 4] }] }, shape: 'line',
    output: '남은 기록을 오래된 것부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['8 3\n4 7 0 5 9 2 6 1', '2 6 1'], ['4 5\n7 0 8 3', '8 3']],
    hidden: [
      ['마지막에 모두 지운 경우', '4 2\n5 6 7 0', '0'],
      ['여러 번 지운 경우', '7 6\n1 0 2 3 0 4 5', '4 5'],
      ['꼭 맞게 찬 경우', '3 3\n9 8 7', '9 8 7'],
      ['하나만 담는 경우', '4 1\n3 0 6 2', '2'],
      ['오래 달린 경우', () => '10000 1000\n' + repeat(10000, i => i + 1), () => repeat(1000, i => i + 9001)],
    ],
    guide: {
      hints: ['예시 1에서 지우기 단추 뒤의 기록만 보면 다섯 개입니다. 왜 세 개만 남았나요?', '가득 찬 원형 큐에서는 다음에 쓸 칸이 바로 가장 오래된 기록이 있는 칸입니다.', '0이면 개수를 0으로 돌립니다. 아니면 다음 칸에 쓰고, 가득 차 있었다면 맨 앞을 한 칸 옮깁니다. 끝나면 맨 앞부터 개수만큼 읽습니다.'],
      method: '모두 지울 때 칸을 하나씩 비울 필요가 없습니다. 개수를 0으로 바꾸면 남은 값은 다음 기록이 덮어씁니다.',
      walk: '지운 뒤 5 9 2를 담으면 가득 찹니다. 6이 5를, 1이 9를 덮어써서 2 6 1이 남습니다.',
      cost: '신호마다 칸 하나만 바꾸므로 신호 수만큼입니다. 기억하는 것은 K칸뿐입니다.',
      python: 'deque에 maxlen을 정하면 가득 찼을 때 반대쪽 끝이 저절로 빠집니다.',
      c: '마지막에 읽을 때도 칸 번호를 K로 나눈 나머지로 감아야 합니다.',
      traps: [[[1], '남은 기록이 없으면 빈 줄이 아니라 0을 출력하세요.'], [[2], '지우기 단추를 여러 번 누르면 마지막 단추 뒤의 기록만 남습니다.'], [[3, 4], '가득 찬 순간부터 가장 오래된 것이 지워집니다. 하나 먼저나 늦게 지우지 않는지 보세요.'], [[5], '칸 번호 순서가 아니라 담긴 순서대로 출력해야 합니다.']],
    },
    python: { top: 'from collections import deque', body: raw`kept = deque(maxlen=k)  # 넘치면 앞에서 저절로 빠진다
for value in a:
    if value == 0:
        kept.clear()
    else:
        kept.append(value)
print(*kept if kept else [0])` },
    c: raw`int kept[1000];
int front = 0, count = 0;
for (int i = 0; i < n; i++) {
    if (a[i] == 0) {
        count = 0;
        continue;
    }
    kept[(front + count) % k] = a[i];
    if (count < k) {
        count++;
    } else {
        front = (front + 1) % k;  // 가장 오래된 기록을 덮어썼다
    }
}
if (count == 0) {
    printf("0");
}
for (int i = 0; i < count; i++) {
    printf("%s%d", i ? " " : "", kept[(front + i) % k]);
}
printf("\n");`,
    js: raw`let kept = [];
for (const value of a) {
  if (value === 0) {
    kept = [];
  } else {
    kept.push(value);
    if (kept.length > k) kept.shift(); // 넘치면 가장 오래된 기록이 빠진다
  }
}
console.log(kept.length > 0 ? kept.join(' ') : 0);`,
  },
  {
    id: 'DS-0705', title: '사물함 칸 그대로 보기', level: '기초', tags: ['원형 배열', 'front와 rear'],
    statement: '사물함 K칸을 원형 큐로 씁니다. 처음에는 모두 비어 있고 첫 물건은 맨 앞 칸에 넣습니다. 양수는 다음 칸에 그 물건을 넣는다는 뜻이고, 가득 찼으면 넣지 않습니다. 0은 가장 먼저 넣은 물건을 꺼내 칸을 비운다는 뜻이고, 비어 있으면 아무 일도 없습니다. 마지막 모습을 칸 순서대로 구하세요.',
    spec: { head: [{ name: 'n', what: '명령 수', low: 1, high: 1000 }, { name: 'k', what: '칸 수', low: 1, high: 100, small: [1, 5] }], lists: [{ name: 'a', count: 'n', what: '명령', low: 0, high: 10000, small: [0, 3] }] }, shape: 'line',
    output: '맨 앞 칸부터 K칸의 물건을 공백으로 구분해 출력하세요. 빈칸은 0으로 출력하세요.',
    samples: [['7 4\n5 6 7 0 8 9 1', '9 6 7 8'], ['2 3\n0 4', '4 0 0']],
    hidden: [
      ['넣고 모두 꺼낸 경우', '4 3\n1 2 0 0', '0 0 0'],
      ['가운데 칸만 남는 경우', '6 4\n1 2 3 0 0 4', '0 0 3 4'],
      ['한 칸을 되풀이해 쓰는 경우', '5 1\n7 8 0 9 0', '0'],
      ['여러 바퀴를 도는 경우', '8 3\n1 0 2 0 3 0 4 5', '4 5 0'],
      ['오래 쓴 사물함', () => '1000 100\n' + repeat(1000, i => i % 2 ? 0 : i / 2 + 1), () => repeat(100, () => 0)],
    ],
    guide: {
      hints: ['예시 1에서 9는 왜 맨 앞 칸에 들어갔나요?', '넣을 칸은 비어 있는 아무 칸이 아니라 마지막에 넣은 칸의 다음 칸입니다.', '맨 앞 칸 번호와 개수를 기억합니다. 넣을 칸은 둘을 더한 수의 나머지입니다. 꺼낼 때는 그 칸을 0으로 바꾸고 맨 앞을 한 칸 옮깁니다.'],
      method: '줄이 배열 안에서 빙글빙글 옮겨 다닙니다. 물건을 당기지 않으므로 넣고 꺼내는 일이 언제나 한 칸만 바뀝니다.',
      walk: '5 6 7을 넣고 5를 꺼냅니다. 8은 넷째 칸, 9는 한 바퀴 돌아 맨 앞 칸에 들어갑니다. 가득 차서 1은 넣지 못해 9 6 7 8이 됩니다.',
      cost: '명령마다 한 칸만 바꾸고 마지막에 K칸을 한 번 읽습니다.',
      python: '0으로 채운 길이 K의 리스트를 만들고 칸 번호로만 바꿉니다. append나 pop으로 길이를 바꾸지 않습니다.',
      c: '배열을 0으로 채워 시작하면 빈칸을 따로 표시하지 않아도 됩니다.',
      traps: [[[1, 5], '꺼낸 칸은 0으로 비워야 합니다. 번호만 옮기면 옛 물건이 남아 보입니다.'], [[2], '앞쪽에 빈칸이 있어도 다음 칸에 넣습니다.'], [[3, 4], '한 바퀴를 돌면 맨 앞 칸을 다시 씁니다.']],
    },
    python: raw`cells = [0] * k
front = count = 0
for value in a:
    if value == 0:
        if count > 0:
            cells[front] = 0
            front = (front + 1) % k
            count -= 1
    elif count < k:
        cells[(front + count) % k] = value
        count += 1
print(*cells)`,
    c: raw`int cells[100] = {0};
int front = 0, count = 0;
for (int i = 0; i < n; i++) {
    if (a[i] == 0) {
        if (count > 0) {
            cells[front] = 0;
            front = (front + 1) % k;
            count--;
        }
    } else if (count < k) {
        cells[(front + count) % k] = a[i];
        count++;
    }
}
for (int i = 0; i < k; i++) {
    printf("%s%d", i ? " " : "", cells[i]);
}
printf("\n");`,
    js: raw`const cells = Array(k).fill(0);
let front = 0, count = 0;
for (const value of a) {
  if (value === 0) {
    if (count > 0) {
      cells[front] = 0;
      front = (front + 1) % k;
      count--;
    }
  } else if (count < k) {
    cells[(front + count) % k] = value;
    count++;
  }
}
console.log(cells.join(' '));`,
  },
  {
    id: 'DS-0706', title: '최근 K번의 심박수 합', level: '기초', tags: ['최근 K개', '합 고치기'],
    statement: '시계가 심박수를 차례로 잽니다. 값을 하나 받을 때마다 지금까지 잰 것 가운데 최근 K개의 합을 보여 줍니다. K개가 되지 않으면 잰 것을 모두 더합니다. −1은 재지 못했다는 뜻이고, 개수에 넣지 않습니다. 이때는 직전에 보여 준 합을 그대로 다시 보여 줍니다.',
    spec: { head: [{ name: 'n', what: '신호 수', low: 1, high: 10000 }, { name: 'k', what: '더할 개수', low: 1, high: 1000, small: [1, 4] }], lists: [{ name: 'a', count: 'n', what: '신호', low: -1, high: 1000, small: [-1, 3] }] }, shape: 'line',
    output: '신호마다 보여 주는 합을 공백으로 구분해 출력하세요. 아직 잰 것이 없으면 합은 0입니다.',
    samples: [['6 3\n4 2 7 1 5 -1', '4 6 13 10 13 13'], ['2 5\n3 3', '3 6']],
    hidden: [
      ['처음부터 재지 못한 경우', '3 2\n-1 -1 5', '0 0 5'],
      ['가운데에 재지 못한 것이 있는 경우', '6 2\n4 -1 6 -1 1 2', '4 4 10 10 7 3'],
      ['하나만 보는 경우', '4 1\n8 3 -1 9', '8 3 3 9'],
      ['0이 섞인 경우', '5 2\n0 5 0 0 2', '0 5 5 0 2'],
      ['오래 잰 경우', () => '10000 1000\n' + repeat(10000, () => 1000), () => repeat(10000, i => Math.min(i + 1, 1000) * 1000)],
    ],
    guide: {
      hints: ['예시 1에서 13 다음에 왜 10이 되나요? 들어온 수와 빠진 수를 찾아보세요.', 'K개를 매번 다시 더하지 말고, 빠지는 수를 빼고 들어온 수를 더하세요.', 'K칸을 0으로 채워 두고 돌아가며 씁니다. 새 값이 오면 그 칸의 옛 값을 합에서 빼고, 새 값을 더한 뒤 칸에 적습니다. −1이면 칸을 옮기지 않습니다.'],
      method: '원형 배열에서는 지금 쓸 칸에 있던 값이 바로 K개 전의 값입니다. 처음에 0으로 채워 두면 K개가 되기 전도 같은 방법으로 맞습니다.',
      walk: '4, 6, 13으로 늘고 1이 올 때 4가 빠져 10, 5가 올 때 2가 빠져 13, 마지막은 재지 못해 다시 13입니다.',
      cost: '신호마다 빼기와 더하기 한 번이므로 K가 커도 신호 수만큼입니다.',
      python: '답을 리스트에 모아 두었다가 한 번에 출력하면 빠릅니다.',
      c: '몇 번째로 잰 값인지를 따로 세고, 그 수를 K로 나눈 나머지를 칸 번호로 씁니다.',
      traps: [[[1], '잰 것이 하나도 없으면 합은 0입니다.'], [[2], '재지 못한 신호가 K개 가운데 한 자리를 차지하면 안 됩니다.'], [[3, 4], '0은 제대로 잰 값입니다. 재지 못한 것과 구별하세요.'], [[5], '매번 K개를 다시 더하면 느립니다. 바뀐 것만 고치세요.']],
    },
    python: raw`recent = [0] * k
total = measured = 0
answer = []
for value in a:
    if value != -1:
        slot = measured % k
        total += value - recent[slot]  # K개 전의 값이 빠진다
        recent[slot] = value
        measured += 1
    answer.append(total)
print(*answer)`,
    c: raw`int recent[1000] = {0};
int total = 0, measured = 0;
for (int i = 0; i < n; i++) {
    if (a[i] != -1) {
        int slot = measured % k;
        total += a[i] - recent[slot];  // K개 전의 값이 빠진다
        recent[slot] = a[i];
        measured++;
    }
    printf("%s%d", i ? " " : "", total);
}
printf("\n");`,
    js: raw`const recent = Array(k).fill(0);
let total = 0, measured = 0;
const answer = [];
for (const value of a) {
  if (value !== -1) {
    const slot = measured % k;
    total += value - recent[slot]; // K개 전의 값이 빠진다
    recent[slot] = value;
    measured++;
  }
  answer.push(total);
}
console.log(answer.join(' '));`,
  },
  {
    id: 'DS-0707', title: '순환 버스의 빠른 방향', level: '기초', tags: ['둥근 거리', '누적 합'],
    statement: '정류장 N개가 둥글게 이어져 있습니다. i번째 시간은 i번 정류장에서 다음 정류장까지 걸리는 시간이고, 마지막 시간은 N번에서 1번까지입니다. 버스는 양쪽 방향으로 다니고 걸리는 시간도 같습니다. 질문마다 두 정류장 사이의 가장 짧은 시간을 구하세요.',
    spec: { head: [{ name: 'n', what: '정류장 수', low: 2, high: 10000 }, { name: 'q', what: '질문 수', low: 1, high: 10000 }],
      lists: [{ name: 'a', count: 'n', what: '시간', low: 1, high: 1000 }, { name: 'asks', count: 'q', what: '', cols: [{ what: '출발', low: 1, high: 'n' }, { what: '도착', low: 1, high: 'n' }] }] }, shape: 'lines',
    output: '질문마다 가장 짧은 시간을 한 줄에 하나씩 출력하세요.',
    samples: [['5 3\n3 1 4 2 6\n1 3\n5 2\n4 4', '4\n7\n0'], ['2 1\n5 8\n2 1', '5']],
    hidden: [
      ['1번을 지나는 쪽이 빠른 경우', '4 2\n1 9 9 1\n4 2\n2 4', '2\n2'],
      ['이웃이지만 돌아가는 쪽이 빠른 경우', '3 1\n9 1 2\n1 2', '3'],
      ['두 방향이 같은 경우', '4 2\n2 2 2 2\n1 3\n4 2', '4\n4'],
      ['처음과 마지막 정류장', '5 2\n7 7 7 7 3\n1 5\n5 1', '3\n3'],
      ['정류장과 질문이 많은 경우', () => '10000 10000\n' + repeat(10000, () => 1000) + '\n' + repeat(10000, i => `1 ${i + 1}`, '\n'), () => repeat(10000, i => Math.min(i, 10000 - i) * 1000, '\n')],
    ],
    guide: {
      hints: ['한 바퀴 전체 시간을 알면 한쪽 방향의 시간으로 반대쪽도 알 수 있습니다.', '1번부터 각 정류장까지의 시간을 미리 더해 두면 두 곳 사이의 시간이 한 번의 빼기로 나옵니다.', '두 정류장의 누적 시간 차이가 한쪽 방향이고, 한 바퀴에서 그것을 뺀 값이 반대 방향입니다. 둘 가운데 작은 것을 고릅니다.'],
      method: '둥근 길에서 두 곳을 잇는 길은 둘뿐이고, 둘을 더하면 언제나 한 바퀴입니다. 하나만 구하면 나머지는 빼기로 끝납니다.',
      walk: '한 바퀴는 16입니다. 1에서 3은 4와 12 가운데 4, 5에서 2는 9와 7 가운데 7, 같은 정류장은 0입니다.',
      cost: '누적 시간을 한 번 만들고 질문마다 빼기 두 번이므로 정류장 수와 질문 수를 더한 만큼입니다.',
      python: 'abs로 차이를 구하면 출발과 도착의 크기를 견주지 않아도 됩니다.',
      c: 'abs는 stdlib.h에 있습니다. 누적 시간은 크기가 하나 큰 배열에 담으면 편합니다.',
      traps: [[[1, 4], '번호가 커지는 쪽만 보지 말고 1번과 N번 사이를 지나는 길도 견주세요.'], [[2], '바로 옆 정류장이라도 반대로 도는 것이 빠를 수 있습니다.'], [[3], '두 방향이 같으면 어느 쪽이든 답은 같습니다.'], [[5], '질문마다 정류장을 하나씩 지나며 더하면 느립니다.']],
    },
    python: raw`reach = [0]  # 1번 정류장에서 걸리는 시간
for time in a:
    reach.append(reach[-1] + time)
for start, goal in asks:
    one = abs(reach[start - 1] - reach[goal - 1])
    print(min(one, reach[n] - one))`,
    c: raw`static int reach[10001];  // 1번 정류장에서 걸리는 시간
for (int i = 0; i < n; i++) {
    reach[i + 1] = reach[i] + a[i];
}
for (int i = 0; i < q; i++) {
    int one = abs(reach[asks[i][0] - 1] - reach[asks[i][1] - 1]);
    int other = reach[n] - one;
    printf("%d\n", one < other ? one : other);
}`,
    js: raw`const reach = [0]; // 1번 정류장에서 걸리는 시간
for (const time of a) reach.push(reach.at(-1) + time);
const answers = asks.map(([start, goal]) => {
  const one = Math.abs(reach[start - 1] - reach[goal - 1]);
  return Math.min(one, reach[n] - one);
});
console.log(answers.join('\n'));`,
  },
  {
    id: 'DS-0708', title: '둥근 케이크에서 K조각', level: '중급', tags: ['고정 길이 구간', '원형 배열'],
    statement: '둥근 케이크가 N조각으로 나뉘어 있고 조각마다 맛 점수가 있습니다. 마지막 조각의 다음은 첫 조각입니다. 이어진 K조각을 가져갈 때 점수의 합이 가장 큰 곳을 찾으세요.',
    spec: { head: [{ name: 'n', what: '조각 수', low: 1, high: 100000 }, { name: 'k', what: '가져갈 조각 수', low: 1, high: 'n' }], lists: [{ name: 'a', count: 'n', what: '점수', low: -1000, high: 1000, small: [-5, 2] }] }, shape: 'line',
    output: '가장 큰 합과 시작하는 조각의 번호를 공백으로 구분해 출력하세요. 합이 같으면 시작 번호가 가장 작은 것을 고르세요.',
    samples: [['6 3\n5 1 -2 4 3 2', '10 5'], ['3 3\n1 2 3', '6 1']],
    hidden: [
      ['점수가 모두 음수인 경우', '4 2\n-3 -1 -2 -5', '-3 2'],
      ['합이 같은 곳이 여럿인 경우', '5 2\n1 1 1 1 1', '2 1'],
      ['마지막 조각에서 시작하는 경우', '4 2\n9 0 0 8', '17 4'],
      ['한 조각만 가져가는 경우', '4 1\n2 7 7 3', '7 2'],
      ['조각이 아주 많은 경우', () => '100000 50000\n' + repeat(100000, i => i < 25000 || i >= 75000 ? 1000 : -1000), '50000000 75001'],
    ],
    guide: {
      hints: ['시작 조각은 1번부터 N번까지 모두 될 수 있습니다. 시작을 한 칸 옮기면 무엇이 바뀌나요?', '시작을 한 칸 옮기면 맨 앞 조각 하나가 빠지고 뒤에 한 조각이 들어옵니다.', '처음 K조각의 합을 구한 뒤 시작을 옮기며 빠진 점수를 빼고 들어온 점수를 더합니다. 들어올 조각의 번호는 나머지로 감습니다. 더 클 때만 답을 바꿉니다.'],
      method: '이웃한 두 구간은 양 끝의 한 조각씩만 다릅니다. 둥근 케이크는 배열을 늘어놓지 않고 번호만 감아도 다룰 수 있습니다.',
      walk: '5번에서 시작하면 3, 2와 처음의 5를 가져가 10이 됩니다. 4번에서 시작한 9보다 큽니다.',
      cost: '시작을 옮길 때마다 두 번만 계산하므로 K와 관계없이 조각 수만큼입니다.',
      python: '배열을 두 번 이어 붙여도 되지만, 번호를 %로 감으면 자리를 더 쓰지 않습니다.',
      c: '합은 1억을 넘지 않으므로 int로 충분합니다.',
      traps: [[[1], '가장 큰 합을 0에서 시작하면 안 됩니다. 처음 구간의 합에서 시작하세요.'], [[2, 4], '합이 같을 때는 답을 바꾸지 않아야 가장 작은 번호가 남습니다.'], [[3], '시작이 마지막 조각이면 나머지는 첫 조각부터 이어집니다.'], [[5], '시작마다 K조각을 새로 더하면 시간이 모자랍니다.']],
    },
    python: raw`total = sum(a[:k])
best, start = total, 1
for i in range(1, n):
    total += a[(i + k - 1) % n] - a[i - 1]
    if total > best:
        best, start = total, i + 1
print(best, start)`,
    c: raw`int total = 0;
for (int i = 0; i < k; i++) {
    total += a[i];
}
int best = total, start = 1;
for (int i = 1; i < n; i++) {
    total += a[(i + k - 1) % n] - a[i - 1];
    if (total > best) {
        best = total;
        start = i + 1;
    }
}
printf("%d %d\n", best, start);`,
    js: raw`let total = 0;
for (let i = 0; i < k; i++) total += a[i];
let best = total, start = 1;
for (let i = 1; i < n; i++) {
  total += a[(i + k - 1) % n] - a[i - 1];
  if (total > best) {
    best = total;
    start = i + 1;
  }
}
console.log(best, start);`,
  },
  {
    id: 'DS-0709', title: '한 바퀴 도는 배달 오토바이', level: '중급', tags: ['시작점 찾기', '한 번에 훑기'],
    statement: '둥근 길에 충전소 N곳이 있습니다. i번 충전소에서는 i번째 양만큼 충전하고, 다음 충전소까지 가는 데 i번째 소비만큼 씁니다. 배터리는 빈 채로 시작하고 담을 수 있는 양에는 끝이 없습니다. 번호가 커지는 방향으로 한 바퀴를 돌아 제자리로 올 수 있는 시작 충전소를 찾으세요.',
    spec: { head: [{ name: 'n', what: '충전소 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '충전량', low: 0, high: 1000, small: [0, 6] }, { name: 'b', count: 'n', what: '소비량', low: 1, high: 1000, small: [1, 5] }] }, shape: 'one',
    output: '시작할 수 있는 충전소의 번호를 출력하세요. 여럿이면 가장 작은 번호를, 없으면 0을 출력하세요.',
    samples: [['4\n3 1 5 2\n2 4 1 3', '3'], ['2\n1 1\n2 1', '0']],
    hidden: [
      ['어디서나 시작할 수 있는 경우', '3\n2 2 2\n1 2 1', '1'],
      ['딱 0이 되며 도착하는 경우', '3\n0 3 0\n1 1 1', '2'],
      ['많이 남는 곳이 답이 아닌 경우', '3\n2 4 1\n1 1 5', '1'],
      ['충전소가 하나뿐인 경우', '1\n4\n5', '0'],
      ['모자란 길을 지나야 시작하는 긴 길', () => '100000\n' + repeat(100000, i => i === 99999 ? 1000 : 1) + '\n' + repeat(100000, i => i && i < 1000 ? 2 : 1), '1001'],
    ],
    guide: {
      hints: ['충전량을 모두 더한 것이 소비량을 모두 더한 것보다 작으면 어떻게 되나요?', 'S번에서 출발해 T번을 떠나다 멈췄다면, S와 T 사이에서 출발해도 T를 넘지 못합니다.', '남은 양을 더해 가다가 음수가 되면 바로 다음 충전소를 새 시작으로 삼고 0부터 다시 더합니다. 끝까지 갔을 때 전체 합이 0 이상이면 그 시작이 답입니다.'],
      method: '중간까지는 남은 양이 0 이상이었으므로, 중간에서 빈 채로 출발하면 더 불리합니다. 그래서 멈춘 곳까지를 한꺼번에 건너뜁니다. 전체 합이 0 이상이면 마지막에 정한 시작은 반드시 한 바퀴를 돕니다.',
      walk: '1번에서 출발하면 2번을 떠나다 모자랍니다. 3번에서 출발하면 4가 남고, 이어서 3, 4, 1이 남아 돌아옵니다. 답은 3입니다.',
      cost: '모든 시작을 따로 돌아 보면 N의 제곱이지만, 건너뛰면 한 번만 훑습니다.',
      python: 'zip으로 충전량과 소비량을 함께 읽으면 짧습니다.',
      c: '전체 합과 지금 남은 양을 서로 다른 변수에 담으세요.',
      traps: [[[1], '여럿이면 가장 작은 번호입니다. 멈추지 않았다면 시작을 바꾸지 마세요.'], [[2], '남은 양이 딱 0이면 갈 수 있습니다. 음수일 때만 멈춥니다.'], [[3], '가장 많이 남는 충전소가 답이라는 보장은 없습니다.'], [[4], '전체 충전량이 모자라면 어디서도 돌 수 없습니다.'], [[5], '시작마다 한 바퀴를 돌아 보면 시간이 모자랍니다.']],
    },
    python: raw`total = left = 0
start = 1
for i in range(n):
    gain = a[i] - b[i]
    total += gain
    left += gain
    if left < 0:  # 여기까지의 시작은 모두 안 된다
        start = i + 2
        left = 0
print(start if total >= 0 else 0)`,
    c: raw`int total = 0, left = 0, start = 1;
for (int i = 0; i < n; i++) {
    int gain = a[i] - b[i];
    total += gain;
    left += gain;
    if (left < 0) {  // 여기까지의 시작은 모두 안 된다
        start = i + 2;
        left = 0;
    }
}
printf("%d\n", total >= 0 ? start : 0);`,
    js: raw`let total = 0, left = 0, start = 1;
for (let i = 0; i < n; i++) {
  const gain = a[i] - b[i];
  total += gain;
  left += gain;
  if (left < 0) { // 여기까지의 시작은 모두 안 된다
    start = i + 2;
    left = 0;
  }
}
console.log(total >= 0 ? start : 0);`,
  },
  {
    id: 'DS-0710', title: '둥글게 선 사람들의 시야', level: '중급', tags: ['두 바퀴', '다음 큰 값'],
    statement: 'N명이 둥글게 서서 모두 번호가 커지는 쪽을 봅니다. 마지막 사람은 첫 사람을 봅니다. 사람마다 자기보다 키가 큰 사람이 처음 나올 때까지 몇 칸 떨어져 있는지 구하세요. 한 바퀴를 돌아도 없으면 0입니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '키', low: 1, high: 10000, small: [1, 5] }] }, shape: 'line',
    output: '1번 사람부터 떨어진 칸 수를 공백으로 구분해 출력하세요.',
    samples: [['5\n3 8 5 2 6', '1 0 2 1 2'], ['3\n4 4 4', '0 0 0']],
    hidden: [
      ['바로 뒷사람이 답인 경우', '4\n9 1 1 1', '0 3 2 1'],
      ['두 명인 경우', '2\n1 2', '1 0'],
      ['혼자 선 경우', '1\n5', '0'],
      ['키가 점점 작아지는 경우', '5\n5 4 3 2 1', '0 4 3 2 1'],
      ['키가 모두 작아지는 긴 줄', () => '50000\n' + repeat(50000, i => i === 0 ? 10000 : 1), () => repeat(50000, i => i === 0 ? 0 : 50000 - i)],
    ],
    guide: {
      hints: ['6인 사람은 마지막에 서 있습니다. 누구를 보게 되나요?', '줄을 두 번 이어서 걸으면 둥근 줄을 곧은 줄처럼 다룰 수 있습니다.', '아직 큰 사람을 만나지 못한 번호를 스택에 쌓습니다. 두 바퀴를 걸으며 새 사람이 스택 맨 위보다 크면 꺼내고 떨어진 칸 수를 적습니다. 번호는 첫 바퀴에만 쌓습니다.'],
      method: '기다리는 사람들의 키는 아래에서 위로 갈수록 크지 않습니다. 그래서 새 사람은 맨 위부터만 견주면 됩니다. 두 바퀴를 걸으면 누구나 다른 모든 사람을 한 번씩 봅니다.',
      walk: '3은 바로 옆의 8을 보아 1, 8은 0, 5와 2는 6을 보아 2와 1, 마지막 6은 3을 지나 8을 보므로 2입니다.',
      cost: '번호마다 한 번 쌓이고 한 번 꺼내지므로 두 바퀴를 걸어도 사람 수에 비례합니다.',
      python: '두 바퀴 동안의 번호를 그대로 쓰면 빼기만으로 칸 수가 나오고, 키를 볼 때만 %로 감습니다.',
      c: '스택은 번호를 담는 배열 하나와 개수면 됩니다. 답 배열은 0으로 시작합니다.',
      traps: [[[1, 4], '한 바퀴에서 자기만 빼고 모두 보아야 합니다. 바로 뒷사람까지 가는지 확인하세요.'], [[2, 3], '사람이 적어도 같은 방법으로 풀립니다. 자기 자신은 세지 않습니다.'], [[5], '사람마다 큰 사람을 새로 찾으면 시간이 모자랍니다.']],
    },
    python: raw`answer = [0] * n
waiting = []  # 아직 더 큰 사람을 만나지 못한 번호
for i in range(2 * n):
    while waiting and a[waiting[-1]] < a[i % n]:
        mine = waiting.pop()
        answer[mine] = i - mine
    if i < n:
        waiting.append(i)
print(*answer)`,
    c: raw`static int answer[50000], waiting[50000];  // 아직 더 큰 사람을 만나지 못한 번호
int count = 0;
for (int i = 0; i < 2 * n; i++) {
    while (count > 0 && a[waiting[count - 1]] < a[i % n]) {
        int mine = waiting[--count];
        answer[mine] = i - mine;
    }
    if (i < n) {
        waiting[count++] = i;
    }
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", answer[i]);
}
printf("\n");`,
    js: raw`const answer = Array(n).fill(0);
const waiting = []; // 아직 더 큰 사람을 만나지 못한 번호
for (let i = 0; i < 2 * n; i++) {
  while (waiting.length > 0 && a[waiting.at(-1)] < a[i % n]) {
    const mine = waiting.pop();
    answer[mine] = i - mine;
  }
  if (i < n) waiting.push(i);
}
console.log(answer.join(' '));`,
  },
]);
