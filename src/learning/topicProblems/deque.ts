import { raw, repeat, topicSet } from './spec';

export default topicSet('ds-deque', '덱', [
  {
    id: 'DS-0801', title: '문이 두 개인 버스', level: '입문', tags: ['양 끝에 넣기', '맨 앞에서 꺼내기'],
    statement: '좁은 버스 안에 사람들이 한 줄로 서 있습니다. 양수 X는 X번 사람이 뒷문으로 타 맨 뒤에 섰다는 뜻이고, 음수 −X는 X번 사람이 앞문으로 타 맨 앞에 섰다는 뜻입니다. 0은 맨 앞사람이 내렸다는 뜻이고, 아무도 없으면 무시합니다. 마지막 줄의 모습을 구하세요.',
    spec: { head: [{ name: 'n', what: '기록 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '기록', low: -10000, high: 10000, small: [-3, 3] }] }, shape: 'line',
    output: '남은 사람의 번호를 맨 앞부터 공백으로 구분해 출력하세요. 아무도 없으면 0을 출력하세요.',
    samples: [['7\n3 -5 7 -2 0 4 -6', '6 5 3 7 4'], ['2\n0 -9', '9']],
    hidden: [
      ['모두 내린 경우', '4\n1 -2 0 0', '0'],
      ['앞문으로만 탄 경우', '3\n-1 -2 -3', '3 2 1'],
      ['빈 버스에서 여러 번 내리려 한 경우', '4\n0 0 5 6', '5 6'],
      ['같은 번호가 있는 경우', '4\n2 -2 2 0', '2 2'],
      ['번갈아 타는 긴 하루', () => '10000\n' + repeat(10000, i => i % 2 ? -i - 1 : i + 1), () => repeat(5000, i => 10000 - 2 * i) + ' ' + repeat(5000, i => 2 * i + 1)],
    ],
    guide: {
      hints: ['앞문으로 두 사람이 차례로 타면 누가 맨 앞에 서나요?', '덱은 양쪽 끝 어디에서나 넣고 꺼낼 수 있습니다. 부호를 보고 어느 끝인지 정하세요.', '양수면 뒤에 넣고, 음수면 부호를 떼고 앞에 넣습니다. 0이면 비어 있지 않을 때 앞에서 하나를 뺍니다.'],
      method: '스택은 한쪽 끝, 큐는 정해진 양쪽 끝만 씁니다. 덱은 둘을 모두 할 수 있어 앞뒤에 넣는 일이 섞여도 하나로 다룹니다.',
      walk: '3, 5 3, 5 3 7, 2 5 3 7이 되고 맨 앞의 2가 내립니다. 4가 뒤에, 6이 앞에 서서 6 5 3 7 4입니다.',
      cost: '기록마다 끝에서 한 번만 바꾸므로 기록 수만큼입니다.',
      python: 'collections.deque의 append, appendleft, popleft를 씁니다. 리스트의 insert(0, …)는 모두 한 칸씩 밀어 느립니다.',
      c: '배열을 기록 수의 두 배로 잡고 한가운데에서 시작하면 양쪽으로 자랄 수 있습니다.',
      traps: [[[1], '아무도 남지 않으면 빈 줄이 아니라 0을 출력하세요.'], [[2, 5], '앞문으로 나중에 탄 사람이 더 앞에 섭니다.'], [[3], '비어 있을 때의 0은 다음 사람에게 영향을 주지 않습니다.'], [[4], '번호로 사람을 찾아 지우지 말고 맨 앞을 빼세요.']],
    },
    python: { top: 'from collections import deque', body: raw`bus = deque()
for value in a:
    if value > 0:
        bus.append(value)
    elif value < 0:
        bus.appendleft(-value)
    elif bus:
        bus.popleft()
print(*bus if bus else [0])` },
    c: raw`static int bus[20000];
int front = 10000, back = 10000;  // 가운데에서 시작한다. back은 다음에 넣을 자리
for (int i = 0; i < n; i++) {
    if (a[i] > 0) {
        bus[back++] = a[i];
    } else if (a[i] < 0) {
        bus[--front] = -a[i];
    } else if (front < back) {
        front++;
    }
}
if (front == back) {
    printf("0");
}
for (int i = front; i < back; i++) {
    printf("%s%d", i > front ? " " : "", bus[i]);
}
printf("\n");`,
    js: raw`const bus = [];
for (const value of a) {
  if (value > 0) bus.push(value);
  else if (value < 0) bus.unshift(-value);
  else bus.shift(); // 비어 있으면 아무 일도 하지 않는다
}
console.log(bus.length > 0 ? bus.join(' ') : 0);`,
  },
  {
    id: 'DS-0802', title: '양 끝에서 큰 조각부터', level: '입문', tags: ['양 끝 비교', '꺼내기'],
    statement: '긴 초콜릿이 조각조각 이어져 있습니다. 왼쪽 끝과 오른쪽 끝 가운데 더 큰 조각을 떼어 먹습니다. 크기가 같으면 왼쪽 것을 먹습니다. 다 먹을 때까지의 순서를 구하세요.',
    spec: { head: [{ name: 'n', what: '조각 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '크기', low: 1, high: 10000, small: [1, 5] }] }, shape: 'line',
    output: '먹는 순서대로 조각의 크기를 공백으로 구분해 출력하세요.',
    samples: [['5\n4 9 2 7 5', '5 7 4 9 2'], ['2\n3 3', '3 3']],
    hidden: [
      ['양 끝이 같고 안쪽이 다른 경우', '4\n5 1 8 5', '5 5 8 1'],
      ['한 조각뿐인 경우', '1\n6', '6'],
      ['가운데가 가장 큰 경우', '5\n1 2 9 3 1', '1 2 9 3 1'],
      ['왼쪽이 계속 큰 경우', '4\n9 8 7 1', '9 8 7 1'],
      ['조각이 많은 경우', () => '10000\n' + repeat(10000, i => i + 1), () => repeat(10000, i => 10000 - i)],
    ],
    guide: {
      hints: ['예시 1에서 가장 큰 9는 왜 네 번째에야 먹을 수 있나요?', '떼어 낼 수 있는 것은 언제나 양 끝의 두 조각뿐입니다.', '조각이 남아 있는 동안 양 끝을 견줍니다. 왼쪽이 크거나 같으면 왼쪽을, 아니면 오른쪽을 떼어 답에 적습니다.'],
      method: '양쪽 끝만 보면 되므로 덱이 꼭 맞습니다. 배열에서는 왼쪽과 오른쪽 번호 두 개를 안쪽으로 옮기는 것과 같습니다.',
      walk: '4와 5에서 5, 4와 7에서 7, 4와 2에서 4, 9와 2에서 9, 마지막으로 2를 먹습니다.',
      cost: '한 번에 한 조각씩 없어지므로 조각 수만큼입니다.',
      python: 'deque의 맨 앞은 0번, 맨 뒤는 −1번으로 봅니다.',
      c: '두 번호가 엇갈리면 다 먹은 것입니다. 같을 때는 아직 한 조각이 남아 있습니다.',
      traps: [[[1], '크기가 같으면 왼쪽입니다. 어느 쪽을 먹는지에 따라 다음에 드러나는 조각이 달라집니다.'], [[2], '한 조각이면 양 끝이 같은 조각입니다. 두 번 먹지 마세요.'], [[3, 4], '크기순으로 정렬하는 문제가 아닙니다. 끝에 있는 것만 고릅니다.'], [[5], '맨 앞을 뺄 때마다 나머지를 당기면 느립니다.']],
    },
    python: { top: 'from collections import deque', body: raw`bar = deque(a)
order = []
while bar:
    if bar[0] >= bar[-1]:
        order.append(bar.popleft())
    else:
        order.append(bar.pop())
print(*order)` },
    c: raw`int left = 0, right = n - 1;
while (left <= right) {
    int piece = a[left] >= a[right] ? a[left++] : a[right--];
    printf("%d%s", piece, left <= right ? " " : "\n");
}`,
    js: raw`let front = 0, back = n - 1; // 남은 초콜릿의 양 끝
const order = [];
while (front <= back) {
  if (a[front] >= a[back]) order.push(a[front++]);
  else order.push(a[back--]);
}
console.log(order.join(' '));`,
  },
  {
    id: 'DS-0803', title: '카드 더미의 양 끝', level: '입문', tags: ['앞뒤에서 꺼내기', '옮기기'],
    statement: '카드 N장이 한 줄로 놓여 있습니다. 명령 1은 맨 앞 카드를 버리고, 2는 맨 뒤 카드를 버리고, 3은 맨 앞 카드를 맨 뒤로 옮깁니다. 카드가 없을 때의 명령은 무시합니다. 모두 마친 뒤 남은 카드를 구하세요.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 10000, small: [1, 6] }, { name: 'm', what: '명령 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '카드', low: 1, high: 10000 }, { name: 'orders', count: 'm', what: '명령', low: 1, high: 3 }] }, shape: 'line',
    output: '남은 카드를 맨 앞부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['5 4\n7 2 9 4 6\n1 3 2 1', '4 6'], ['2 1\n8 5\n3', '5 8']],
    hidden: [
      ['모두 버린 경우', '2 3\n1 2\n1 2 1', '0'],
      ['다 버린 뒤 옮기려는 경우', '1 3\n4\n2 3 3', '0'],
      ['한 장을 옮기는 경우', '1 2\n9\n3 3', '9'],
      ['앞과 뒤에서 번갈아 버리는 경우', '6 4\n1 2 3 4 5 6\n1 2 1 2', '3 4'],
      ['계속 옮기는 경우', () => '10000 10000\n' + repeat(10000, i => i + 1) + '\n' + repeat(10000, i => i < 9999 ? 3 : 1), () => repeat(9999, i => i + 1)],
    ],
    guide: {
      hints: ['명령 3을 마친 뒤 카드의 수는 달라지나요?', '명령마다 바뀌는 것은 맨 앞이나 맨 뒤의 카드 하나뿐입니다.', '카드가 있는지 먼저 봅니다. 1이면 앞에서 빼고, 2면 뒤에서 빼고, 3이면 앞에서 뺀 것을 뒤에 다시 넣습니다.'],
      method: '옮기기는 빼기와 넣기를 이어서 한 것입니다. 덱은 두 끝에서 하는 일이 모두 빠르므로 카드가 많아도 괜찮습니다.',
      walk: '7을 버리면 2 9 4 6, 2를 뒤로 옮기면 9 4 6 2, 뒤의 2를 버리면 9 4 6, 9를 버리면 4 6입니다.',
      cost: '명령마다 카드 한 장만 옮기므로 카드 수와 명령 수를 더한 만큼입니다.',
      python: '명령 3은 rotate(-1)로도 할 수 있습니다. 부호가 어느 방향인지 작은 예로 확인하세요.',
      c: '옮길 때마다 뒤로 한 칸씩 자라므로, 배열을 카드 수와 명령 수를 더한 만큼 잡으면 감지 않아도 됩니다.',
      traps: [[[1, 2], '빈 더미에서 꺼내려고 하면 안 됩니다. 남은 것이 없으면 0을 출력하세요.'], [[3], '한 장뿐이면 옮겨도 그대로입니다.'], [[4], '앞과 뒤를 바꾸어 버리지 않았는지 보세요.'], [[5], '옮길 때마다 모든 카드를 당기면 느립니다.']],
    },
    python: { top: 'from collections import deque', body: raw`cards = deque(a)
for order in orders:
    if not cards:
        break
    if order == 1:
        cards.popleft()
    elif order == 2:
        cards.pop()
    else:
        cards.append(cards.popleft())
print(*cards if cards else [0])` },
    c: raw`static int cards[20000];
int front = 0, back = n;  // back은 다음에 넣을 자리
for (int i = 0; i < n; i++) {
    cards[i] = a[i];
}
for (int i = 0; i < m && front < back; i++) {
    if (orders[i] == 1) {
        front++;
    } else if (orders[i] == 2) {
        back--;
    } else {
        cards[back++] = cards[front++];
    }
}
if (front == back) {
    printf("0");
}
for (int i = front; i < back; i++) {
    printf("%s%d", i > front ? " " : "", cards[i]);
}
printf("\n");`,
    js: raw`const cards = [...a];
for (const order of orders) {
  if (cards.length === 0) break;
  if (order === 1) cards.shift();
  else if (order === 2) cards.pop();
  else cards.push(cards.shift());
}
console.log(cards.length > 0 ? cards.join(' ') : 0);`,
  },
  {
    id: 'DS-0804', title: '뒤집히는 기차', level: '기초', tags: ['방향 기억하기', '뒤집기'],
    statement: '객차 N칸이 이어진 기차가 있습니다. 명령 0은 기차 전체를 뒤집어 맨 뒤 칸이 맨 앞이 되게 합니다. 명령 1은 맨 앞 칸을 떼어 냅니다. 남은 칸이 없으면 무시합니다. 모두 마친 뒤의 기차를 구하세요.',
    spec: { head: [{ name: 'n', what: '칸 수', low: 1, high: 50000 }, { name: 'm', what: '명령 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '칸의 번호', low: 1, high: 10000 }, { name: 'orders', count: 'm', what: '명령', low: 0, high: 1 }] }, shape: 'line',
    output: '남은 칸을 맨 앞부터 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['5 4\n1 2 3 4 5\n1 0 1 1', '3 2'], ['3 2\n7 8 9\n0 0', '7 8 9']],
    hidden: [
      ['두 번 뒤집은 뒤 떼는 경우', '4 4\n1 2 3 4\n0 1 0 1', '2 3'],
      ['모두 떼어 낸 경우', '2 4\n5 6\n1 0 1 1', '0'],
      ['한 칸을 뒤집는 경우', '1 1\n3\n0', '3'],
      ['뒤집기만 홀수 번 한 경우', '3 3\n1 2 3\n0 0 0', '3 2 1'],
      ['길고 자주 뒤집히는 기차', () => '50000 50000\n' + repeat(50000, i => i % 10000 + 1) + '\n' + repeat(50000, i => i % 2), () => repeat(25000, i => (i + 12500) % 10000 + 1)],
    ],
    guide: {
      hints: ['정말로 뒤집지 않고도 맨 앞이 어디인지 알 수 있을까요?', '뒤집을 때마다 앞과 뒤의 이름만 바뀝니다. 지금 어느 쪽이 맨 앞인지를 하나의 값으로 기억하세요.', '0이면 방향만 바꿉니다. 1이면 방향에 따라 왼쪽 끝이나 오른쪽 끝을 떼어 냅니다. 마지막에 방향이 뒤집혀 있으면 거꾸로 출력합니다.'],
      method: '비싼 일을 바로 하지 않고 표시만 해 두었다가 마지막에 한 번만 하는 방법입니다. 양쪽에서 뗄 수 있는 덱이라서 가능합니다.',
      walk: '1을 떼고 뒤집으면 앞쪽은 5입니다. 5와 4를 떼면 2와 3이 남고, 뒤집힌 상태이므로 3 2입니다.',
      cost: '명령마다 값 하나만 바꾸므로 칸 수와 명령 수를 더한 만큼입니다. 매번 뒤집으면 둘을 곱한 만큼 걸립니다.',
      python: '참과 거짓을 담은 변수에 not을 써서 방향을 바꿉니다. 마지막에만 reversed를 씁니다.',
      c: '왼쪽 번호와 오른쪽 번호, 방향 하나만 있으면 배열을 바꾸지 않고 풀 수 있습니다.',
      traps: [[[1], '두 번 뒤집으면 처음 방향으로 돌아옵니다. 뒤집은 적이 있는지가 아니라 지금 방향을 보세요.'], [[2], '남은 칸이 없으면 0을 출력하세요. 빈 기차를 뒤집어도 괜찮아야 합니다.'], [[3, 4], '마지막 방향에 맞추어 출력 순서를 정하세요.'], [[5], '명령마다 실제로 뒤집으면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`train = deque(a)
turned = False
for order in orders:
    if order == 0:
        turned = not turned  # 방향만 기억한다
    elif train:
        if turned:
            train.pop()
        else:
            train.popleft()
if turned:
    train.reverse()
print(*train if train else [0])` },
    c: raw`int left = 0, right = n - 1, turned = 0;
for (int i = 0; i < m; i++) {
    if (orders[i] == 0) {
        turned = !turned;  // 방향만 기억한다
    } else if (left <= right) {
        if (turned) {
            right--;
        } else {
            left++;
        }
    }
}
if (left > right) {
    printf("0");
}
for (int i = 0; i <= right - left; i++) {
    printf("%s%d", i ? " " : "", turned ? a[right - i] : a[left + i]);
}
printf("\n");`,
    js: raw`let front = 0, back = n - 1; // 남은 칸의 양 끝
let turned = false;
for (const order of orders) {
  if (order === 0) turned = !turned; // 방향만 기억한다
  else if (turned) back--;
  else front++;
}
const train = a.slice(front, Math.max(front, back + 1));
if (turned) train.reverse();
console.log(train.length > 0 ? train.join(' ') : 0);`,
  },
  {
    id: 'DS-0805', title: '빙글빙글 도는 초밥 접시', level: '기초', tags: ['회전', '짧은 방향'],
    statement: '1번부터 N번까지의 접시가 둥근 벨트에 차례로 놓여 있고 1번이 내 앞에 있습니다. 벨트는 어느 방향으로든 한 칸씩 돌릴 수 있습니다. 먹을 접시를 주어진 순서대로 내 앞에 가져와 집습니다. 접시를 집으면 빈자리는 없어지고 다음 접시가 내 앞에 옵니다. 돌리는 횟수를 가장 적게 하세요.',
    spec: { head: [{ name: 'n', what: '접시 수', low: 1, high: 1000 }, { name: 'm', what: '먹을 접시 수', low: 1, high: 'n' }], lists: [{ name: 'a', count: 'm', what: '먹을 접시', low: 1, high: 'n', order: '서로 다름' }] }, shape: 'one',
    output: '벨트를 돌리는 가장 적은 횟수를 출력하세요.',
    samples: [['10 3\n2 9 5', '8'], ['4 1\n1', '0']],
    hidden: [
      ['차례대로 먹는 경우', '5 5\n1 2 3 4 5', '0'],
      ['뒤에서부터 먹는 경우', '5 5\n5 4 3 2 1', '4'],
      ['마지막 접시를 집은 다음 1번으로 이어지는 경우', '4 2\n4 1', '1'],
      ['접시가 하나뿐인 경우', '1 1\n1', '0'],
      ['집은 접시만큼 가까워지는 경우', '8 3\n3 6 4', '6'],
      ['접시가 많은 경우', () => '1000 1000\n' + repeat(1000, i => 1000 - i), '999'],
    ],
    guide: {
      hints: ['2번을 집은 뒤에 남은 접시를 내 앞에서부터 적어 보세요. 몇 개인가요?', '원하는 접시가 앞에서 몇 번째인지 알면 두 방향의 횟수를 모두 알 수 있습니다.', '접시의 자리를 찾아 그대로 돌리는 횟수와 전체 수에서 뺀 횟수 가운데 작은 것을 더합니다. 그만큼 돌려 접시를 맨 앞에 두고 빼냅니다.'],
      method: '어느 방향으로 돌려도 접시를 집은 뒤의 모습은 같습니다. 그래서 한 접시마다 짧은 쪽을 고르는 것만으로 전체도 가장 적어집니다.',
      walk: '2번은 한 번 돌립니다. 남은 9개에서 9번은 반대로 세 번, 남은 8개에서 5번은 어느 쪽이든 네 번입니다. 모두 8번입니다.',
      cost: '접시마다 자리를 찾고 돌리는 데 최대 N이 걸려 N과 M을 곱한 만큼입니다.',
      python: 'deque의 index로 자리를 찾고 rotate로 돌립니다.',
      c: '배열에서 접시를 지우고 다음 맨 앞의 자리를 기억하면 실제로 돌리지 않아도 됩니다.',
      traps: [[[1, 4], '이미 내 앞에 있으면 돌리지 않습니다.'], [[2, 6], '반대로 돌리는 편이 나을 때가 많습니다. 두 방향을 모두 세세요.'], [[3], '마지막 접시를 집으면 다음은 맨 처음 접시입니다.'], [[5], '집은 접시는 사라집니다. 처음 번호의 차이로 세면 더 멀게 나옵니다.']],
    },
    python: { top: 'from collections import deque', body: raw`belt = deque(range(1, n + 1))
turns = 0
for want in a:
    at = belt.index(want)
    turns += min(at, len(belt) - at)
    belt.rotate(-at)  # 원하는 접시를 맨 앞으로
    belt.popleft()
print(turns)` },
    c: raw`int belt[1000], count = n, front = 0, turns = 0;
for (int i = 0; i < n; i++) {
    belt[i] = i + 1;
}
for (int i = 0; i < m; i++) {
    int at = 0;
    while (belt[(front + at) % count] != a[i]) {
        at++;
    }
    turns += at < count - at ? at : count - at;
    front = (front + at) % count;
    for (int j = front; j + 1 < count; j++) {
        belt[j] = belt[j + 1];  // 집은 접시를 없앤다
    }
    count--;
    if (front == count) {
        front = 0;
    }
}
printf("%d\n", turns);`,
    js: raw`let belt = Array.from({ length: n }, (_, i) => i + 1);
let turns = 0;
for (const want of a) {
  const at = belt.indexOf(want);
  turns += Math.min(at, belt.length - at);
  belt = [...belt.slice(at + 1), ...belt.slice(0, at)]; // 꺼낸 접시의 다음부터 다시 센다
}
console.log(turns);`,
  },
  {
    id: 'DS-0806', title: '양 끝부터 사라지는 구슬', level: '기초', tags: ['양 끝 지우기', '같은 글자'],
    statement: '색이 다른 구슬이 한 줄로 이어져 있고, 색을 영어 소문자로 적었습니다. 구슬이 두 개 이상이고 양 끝의 색이 같으면, 왼쪽 끝에서 그 색으로 이어진 구슬과 오른쪽 끝에서 그 색으로 이어진 구슬이 모두 사라집니다. 더 사라지지 않을 때까지 되풀이합니다.',
    spec: { texts: [{ name: 's', what: '구슬', max: 100000, chars: 'a-z', pool: 'aabc', of: '영어 소문자' }] }, shape: 'one',
    output: '남은 구슬의 수를 출력하세요.',
    samples: [['aabcbaaa', '1'], ['abca', '2']],
    hidden: [
      ['모두 같은 색인 경우', 'zzz', '0'],
      ['구슬이 하나인 경우', 'q', '1'],
      ['안쪽까지 모두 사라지는 경우', 'abbba', '0'],
      ['처음부터 양 끝이 다른 경우', 'abab', '4'],
      ['가운데 무리만 남는 경우', 'xyyzxyx', '2'],
      ['아주 긴 줄', () => repeat(100000, i => i < 50000 ? 'ab'[i % 2] : 'ab'[(99999 - i) % 2], ''), '0'],
    ],
    guide: {
      hints: ['예시 1에서 처음 사라지는 구슬은 모두 몇 개인가요?', '왼쪽과 오른쪽에서 사라지는 수가 다를 수 있습니다. 한 개씩 짝지어 지우면 틀립니다.', '양 끝의 색이 같으면 그 색을 기억합니다. 왼쪽 끝이 그 색인 동안 떼고, 이어서 오른쪽 끝이 그 색인 동안 뗍니다. 남은 것이 두 개 이상일 때만 되풀이합니다.'],
      method: '언제나 끝에서만 없어지므로 덱이나 두 번호로 풀 수 있습니다. 남은 구슬이 모두 같은 색이면 왼쪽을 떼는 동안 다 없어집니다.',
      walk: '양 끝의 a를 모두 떼면 bcb, 다시 b를 떼면 c 하나가 남아 1입니다.',
      cost: '구슬마다 한 번만 사라지므로 길이만큼입니다.',
      python: '문자열의 strip에 색을 주면 양 끝의 같은 색을 한 번에 뗍니다. 매번 새 문자열을 만들므로 긴 줄에서는 번호나 덱이 낫습니다.',
      c: '왼쪽 번호가 오른쪽 번호를 넘을 수 있습니다. 배열 밖을 읽지 않도록 먼저 확인하세요.',
      traps: [[[1, 3], '남은 구슬이 모두 같은 색이면 하나도 남지 않습니다.'], [[2], '하나뿐이면 양 끝이 같은 구슬입니다. 사라지지 않습니다.'], [[4], '양 끝의 색이 다르면 바로 멈춥니다.'], [[5], '한쪽에 이어진 수가 달라도 모두 뗍니다.'], [[6], '한 겹마다 새 문자열을 만들면 아주 긴 줄에서 느립니다.']],
    },
    python: { top: 'from collections import deque', body: raw`beads = deque(s)
while len(beads) > 1 and beads[0] == beads[-1]:
    color = beads[0]
    while beads and beads[0] == color:
        beads.popleft()
    while beads and beads[-1] == color:
        beads.pop()
print(len(beads))` },
    c: { top: '#include <string.h>', body: raw`int left = 0, right = (int)strlen(s) - 1;
while (left < right && s[left] == s[right]) {
    char color = s[left];
    while (left <= right && s[left] == color) {
        left++;
    }
    while (left <= right && s[right] == color) {
        right--;
    }
}
printf("%d\n", right - left + 1);` },
    js: raw`let front = 0, back = s.length - 1;
while (front < back && s[front] === s[back]) {
  const color = s[front];
  while (front <= back && s[front] === color) front++;
  while (front <= back && s[back] === color) back--;
}
console.log(back - front + 1);`,
  },
  {
    id: 'DS-0807', title: '가까운 쪽에 붙는 자석', level: '기초', tags: ['양 끝에 붙이기', '차이 비교'],
    statement: '숫자가 적힌 자석을 하나씩 가져옵니다. 첫 자석은 그대로 놓습니다. 다음부터는 줄의 왼쪽 끝과 오른쪽 끝 가운데 숫자의 차이가 더 작은 쪽에 붙습니다. 차이가 같으면 오른쪽에 붙습니다. 완성된 줄을 구하세요.',
    spec: { head: [{ name: 'n', what: '자석 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '숫자', low: 1, high: 10000 }] }, shape: 'line',
    output: '완성된 줄을 왼쪽부터 공백으로 구분해 출력하세요.',
    samples: [['6\n5 8 4 9 1 6', '1 4 5 8 9 6'], ['1\n7', '7']],
    hidden: [
      ['차이가 같은 경우', '4\n5 9 7 7', '5 9 7 7'],
      ['큰 숫자가 왼쪽에 붙는 경우', '4\n5 1 6 8', '8 6 5 1'],
      ['모두 같은 숫자인 경우', '3\n2 2 2', '2 2 2'],
      ['왼쪽으로만 붙는 경우', '4\n50 90 40 10', '10 40 50 90'],
      ['자석이 많은 경우', () => '10000\n' + repeat(10000, i => i % 2 ? 5000 + (i + 1) / 2 : 5000 - i / 2), () => repeat(5000, i => i + 1) + ' ' + repeat(5000, i => 5001 + i)],
    ],
    guide: {
      hints: ['자석이 하나뿐일 때 두 끝의 차이는 어떤가요? 다음 자석은 어느 쪽에 붙나요?', '숫자의 크기가 아니라 차이의 크기를 견줍니다. 음수가 되지 않게 부호를 떼세요.', '왼쪽 끝과의 차이가 오른쪽 끝과의 차이보다 작을 때만 왼쪽에 붙입니다. 나머지는 모두 오른쪽입니다.'],
      method: '한번 붙은 자석은 안쪽으로 들어가 다시 볼 일이 없습니다. 그래서 두 끝만 기억하는 덱이면 충분합니다.',
      walk: '5 옆에 8이 붙습니다. 4는 5와 가까워 왼쪽, 9는 8과 가까워 오른쪽, 1은 4와 가까워 왼쪽, 6은 9와 가까워 오른쪽입니다.',
      cost: '자석마다 두 끝만 견주므로 자석 수만큼입니다.',
      python: 'abs로 차이를 구하고 appendleft와 append 가운데 하나를 고릅니다.',
      c: '어느 쪽으로 얼마나 자랄지 모르므로 배열을 두 배로 잡고 가운데에서 시작하세요.',
      traps: [[[1, 3], '차이가 같으면 오른쪽입니다. 견주는 기호에 같음이 들어가는지 확인하세요.'], [[2], '큰 숫자라고 오른쪽에 붙는 것이 아닙니다.'], [[4], '두 번째 자석은 언제나 오른쪽에 붙습니다.'], [[5], '맨 앞에 끼울 때마다 모두 밀면 느립니다.']],
    },
    python: { top: 'from collections import deque', body: raw`line = deque(a[:1])
for value in a[1:]:
    if abs(value - line[0]) < abs(value - line[-1]):
        line.appendleft(value)
    else:
        line.append(value)
print(*line)` },
    c: raw`static int line[20001];
int front = 10000, back = 10000;  // 두 끝의 자리
line[front] = a[0];
for (int i = 1; i < n; i++) {
    if (abs(a[i] - line[front]) < abs(a[i] - line[back])) {
        line[--front] = a[i];
    } else {
        line[++back] = a[i];
    }
}
for (int i = front; i <= back; i++) {
    printf("%s%d", i > front ? " " : "", line[i]);
}
printf("\n");`,
    js: raw`const line = [a[0]];
for (const value of a.slice(1)) {
  if (Math.abs(value - line[0]) < Math.abs(value - line.at(-1))) line.unshift(value);
  else line.push(value);
}
console.log(line.join(' '));`,
  },
  {
    id: 'DS-0808', title: 'K일 동안의 가장 추운 날', level: '중급', tags: ['단조 덱', '구간 최솟값'],
    statement: '날마다 잰 기온이 있습니다. 첫날부터 K일, 둘째 날부터 K일처럼 이어진 K일을 하루씩 옮겨 가며 살펴봅니다. 구간마다 가장 낮은 기온을 구하세요.',
    spec: { head: [{ name: 'n', what: '날의 수', low: 1, high: 50000 }, { name: 'k', what: '구간의 길이', low: 1, high: 'n' }], lists: [{ name: 'a', count: 'n', what: '기온', low: -100, high: 100, small: [-2, 2] }] }, shape: 'line',
    output: '구간마다 가장 낮은 기온을 앞 구간부터 공백으로 구분해 출력하세요.',
    samples: [['7 3\n4 -1 3 5 2 0 6', '-1 -1 2 0 0'], ['2 2\n5 5', '5']],
    hidden: [
      ['가장 낮은 값이 두 번 나오는 경우', '5 3\n1 1 4 2 3', '1 1 2'],
      ['하루씩 보는 경우', '4 1\n3 -2 0 7', '3 -2 0 7'],
      ['구간이 하나뿐인 경우', '4 4\n6 2 9 3', '2'],
      ['점점 따뜻해지는 경우', '5 2\n1 2 3 4 5', '1 2 3 4'],
      ['점점 추워지는 경우', '5 3\n5 4 3 2 1', '3 2 1'],
      ['날이 아주 많은 경우', () => '50000 25000\n' + repeat(50000, i => i < 100 ? i - 100 : 100), () => repeat(25001, i => i < 100 ? i - 100 : 100)],
    ],
    guide: {
      hints: ['더 늦게 왔는데 더 춥기까지 한 날이 있다면, 앞의 따뜻한 날은 답이 될 수 있을까요?', '답이 될 수 있는 날의 번호만 덱에 남기면 기온이 앞에서 뒤로 갈수록 커집니다.', '새 날보다 춥지 않은 날을 뒤에서 뺀 다음 새 날을 뒤에 넣습니다. 맨 앞의 날이 구간을 벗어났으면 앞에서 뺍니다. 그러면 맨 앞이 언제나 답입니다.'],
      method: '뒤에서는 더는 답이 될 수 없는 날을, 앞에서는 기간이 지난 날을 뺍니다. 양쪽에서 빼야 하므로 덱이 필요합니다.',
      walk: '첫 두 구간은 −1이 가장 춥습니다. −1이 빠지면 3, 5, 2에서 2, 다음 두 구간은 0입니다.',
      cost: '날마다 한 번 들어가고 한 번 나오므로 K와 관계없이 날의 수만큼입니다.',
      python: '덱에는 기온이 아니라 날의 번호를 담아야 기간이 지났는지 알 수 있습니다.',
      c: '번호를 담는 배열과 앞뒤 자리 두 개면 됩니다. 앞으로 넣는 일은 없어서 가운데에서 시작할 필요가 없습니다.',
      traps: [[[1], '값만 담으면 같은 기온이 두 번 있을 때 어느 것이 빠졌는지 알 수 없습니다.'], [[2, 3], 'K가 1이거나 N과 같을 때도 구간의 수가 맞는지 보세요.'], [[4, 5], '점점 커지거나 작아지는 때 한쪽 끝에서만 빼고 있지 않은지 확인하세요.'], [[6], '구간마다 새로 찾으면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`days = deque()  # 답이 될 수 있는 날의 번호. 앞이 가장 춥다
answer = []
for i in range(n):
    while days and a[days[-1]] >= a[i]:
        days.pop()
    days.append(i)
    if days[0] <= i - k:
        days.popleft()
    if i >= k - 1:
        answer.append(a[days[0]])
print(*answer)` },
    c: raw`static int days[50000];  // 답이 될 수 있는 날의 번호. 앞이 가장 춥다
int front = 0, back = 0;
for (int i = 0; i < n; i++) {
    while (front < back && a[days[back - 1]] >= a[i]) {
        back--;
    }
    days[back++] = i;
    if (days[front] <= i - k) {
        front++;
    }
    if (i >= k - 1) {
        printf("%s%d", i >= k ? " " : "", a[days[front]]);
    }
}
printf("\n");`,
    js: raw`const days = []; // 답이 될 수 있는 날의 번호. 앞이 가장 춥다
let front = 0;
const answer = [];
for (let i = 0; i < n; i++) {
  while (days.length > front && a[days.at(-1)] >= a[i]) days.pop();
  days.push(i);
  if (days[front] <= i - k) front++;
  if (i >= k - 1) answer.push(a[days[front]]);
}
console.log(answer.join(' '));`,
  },
  {
    id: 'DS-0809', title: '고르게 달린 가장 긴 시간', level: '중급', tags: ['단조 덱 두 개', '투 포인터'],
    statement: '달리기 기록에 1분마다의 속도가 적혀 있습니다. 이어진 구간에서 가장 빠른 속도와 가장 느린 속도의 차이가 D 이하이면 고르게 달린 것입니다. 고르게 달린 가장 긴 구간은 몇 분인가요?',
    spec: { head: [{ name: 'n', what: '분의 수', low: 1, high: 100000 }, { name: 'd', what: '허용하는 차이', low: 0, high: 10000, small: [0, 3] }], lists: [{ name: 'a', count: 'n', what: '속도', low: 0, high: 10000, small: [0, 6] }] }, shape: 'one',
    output: '가장 긴 구간의 길이를 출력하세요.',
    samples: [['8 3\n5 7 6 9 8 2 3 4', '4'], ['3 0\n1 2 3', '1']],
    hidden: [
      ['위아래로 조금씩 흔들리는 경우', '5 2\n5 3 7 5 6', '3'],
      ['속도가 모두 같은 경우', '4 0\n6 6 6 6', '4'],
      ['조금씩 빨라지는 경우', '6 2\n1 2 3 4 5 6', '3'],
      ['1분뿐인 경우', '1 5\n9', '1'],
      ['가운데에 튀는 값이 있는 경우', '7 1\n4 4 5 9 5 4 5', '3'],
      ['아주 오래 달린 경우', () => '100000 9999\n' + repeat(100000, i => i % 50000 === 49999 ? 10000 : i % 2), '49999'],
    ],
    guide: {
      hints: ['구간을 늘리면 가장 빠른 속도와 가장 느린 속도의 차이는 줄어들 수 있을까요?', '오른쪽 끝을 하나씩 늘리다가 차이가 D를 넘으면 왼쪽 끝을 줄입니다. 그동안의 최댓값과 최솟값을 빨리 알아야 합니다.', '최댓값을 위한 덱과 최솟값을 위한 덱을 따로 둡니다. 새 값을 넣을 때 답이 될 수 없는 번호를 뒤에서 뺍니다. 차이가 크면 왼쪽을 한 칸 옮기고, 구간을 벗어난 번호를 앞에서 뺍니다.'],
      method: '구간을 늘리면 차이는 그대로이거나 커집니다. 그래서 왼쪽 끝은 뒤로 돌아갈 일이 없습니다. 두 덱의 맨 앞이 지금 구간의 최댓값과 최솟값입니다.',
      walk: '7, 6, 9, 8은 가장 빠른 9와 가장 느린 6의 차이가 3이라 4분입니다. 앞의 5나 뒤의 2를 넣으면 3을 넘습니다.',
      cost: '번호마다 덱에 한 번씩 들어가고 나오므로 분의 수만큼입니다.',
      python: '덱 두 개에 번호를 담고, 값은 a에서 찾아 견줍니다.',
      c: '번호를 담는 배열 두 개와 각각의 앞뒤 자리를 씁니다. 이름을 분명하게 나누세요.',
      traps: [[[1], '첫 속도하고만 견주면 안 됩니다. 구간 안의 가장 빠른 것과 가장 느린 것을 보세요.'], [[2, 4], '차이가 0이어도 되고, 구간의 길이는 적어도 1입니다.'], [[3], '이웃한 것끼리의 차이가 아니라 구간 전체의 차이입니다.'], [[5], '튀는 값을 지나면 그 값이 덱에서 빠졌는지 확인하세요.'], [[6], '구간마다 최댓값을 새로 찾으면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`high, low = deque(), deque()  # 앞이 가장 빠른 때, 가장 느린 때
left = best = 0
for i in range(n):
    while high and a[high[-1]] <= a[i]:
        high.pop()
    while low and a[low[-1]] >= a[i]:
        low.pop()
    high.append(i)
    low.append(i)
    while a[high[0]] - a[low[0]] > d:
        left += 1
        if high[0] < left:
            high.popleft()
        if low[0] < left:
            low.popleft()
    best = max(best, i - left + 1)
print(best)` },
    c: raw`static int high[100000], low[100000];  // 앞이 가장 빠른 때, 가장 느린 때
int highFront = 0, highBack = 0, lowFront = 0, lowBack = 0;
int left = 0, best = 0;
for (int i = 0; i < n; i++) {
    while (highFront < highBack && a[high[highBack - 1]] <= a[i]) {
        highBack--;
    }
    while (lowFront < lowBack && a[low[lowBack - 1]] >= a[i]) {
        lowBack--;
    }
    high[highBack++] = i;
    low[lowBack++] = i;
    while (a[high[highFront]] - a[low[lowFront]] > d) {
        left++;
        if (high[highFront] < left) {
            highFront++;
        }
        if (low[lowFront] < left) {
            lowFront++;
        }
    }
    if (i - left + 1 > best) {
        best = i - left + 1;
    }
}
printf("%d\n", best);`,
    js: raw`const high = [], low = []; // 앞이 가장 빠른 때, 가장 느린 때
let highFront = 0, lowFront = 0;
let left = 0, best = 0;
for (let i = 0; i < n; i++) {
  while (high.length > highFront && a[high.at(-1)] <= a[i]) high.pop();
  while (low.length > lowFront && a[low.at(-1)] >= a[i]) low.pop();
  high.push(i);
  low.push(i);
  while (a[high[highFront]] - a[low[lowFront]] > d) {
    left++;
    if (high[highFront] < left) highFront++;
    if (low[lowFront] < left) lowFront++;
  }
  best = Math.max(best, i - left + 1);
}
console.log(best);`,
  },
  {
    id: 'DS-0810', title: '점수판 징검다리', level: '중급', tags: ['단조 덱', '점수 이어 가기'],
    statement: '점수가 적힌 돌 N개가 한 줄로 놓여 있습니다. 첫 돌에서 시작해 마지막 돌까지 갑니다. 한 번에 1칸부터 K칸까지 앞으로 뛸 수 있고, 밟은 돌의 점수를 모두 더합니다. 첫 돌과 마지막 돌도 더합니다. 얻을 수 있는 가장 큰 점수를 구하세요.',
    spec: { head: [{ name: 'n', what: '돌의 수', low: 1, high: 100000 }, { name: 'k', what: '가장 멀리 뛰는 칸 수', low: 1, high: 'n' }], lists: [{ name: 'a', count: 'n', what: '점수', low: -1000, high: 1000, small: [-5, 4] }] }, shape: 'one',
    output: '얻을 수 있는 가장 큰 점수를 출력하세요.',
    samples: [['6 2\n3 -4 -1 5 -2 4', '11'], ['3 3\n-1 -5 -2', '-3']],
    hidden: [
      ['좋은 돌을 건너뛰면 손해인 경우', '4 3\n0 1 2 3', '6'],
      ['돌이 하나뿐인 경우', '1 1\n-7', '-7'],
      ['한 칸씩만 뛰는 경우', '4 1\n2 -3 -4 1', '-4'],
      ['덜 나쁜 돌을 골라야 하는 경우', '6 2\n1 -2 -9 -3 -1 5', '1'],
      ['돌이 아주 많은 경우', () => '100000 50000\n' + repeat(100000, i => i % 2 ? 1000 : -1000), '49999000'],
    ],
    guide: {
      hints: ['어떤 돌까지의 가장 큰 점수를 알려면 바로 앞의 어떤 돌들을 보아야 하나요?', '돌마다 그 돌까지 올 때의 가장 큰 점수를 적어 두면, 다음 돌의 답은 앞쪽 K개 가운데 가장 큰 것에 자기 점수를 더한 값입니다.', '앞쪽 K개의 최댓값을 단조 덱으로 바로 구합니다. 맨 앞이 K칸보다 멀면 빼고, 그 점수에 지금 돌을 더합니다. 새 점수보다 크지 않은 것을 뒤에서 뺀 다음 새 돌을 넣습니다.'],
      method: '돌마다 앞의 K개를 모두 보면 느립니다. 보는 구간이 한 칸씩 옮겨 가므로 구간 최댓값을 구하는 덱을 그대로 쓸 수 있습니다.',
      walk: '3에서 −1을 밟아 2, 5를 밟아 7, 4를 밟아 11입니다. −4와 −2는 건너뜁니다.',
      cost: '돌마다 덱에 한 번 들어가고 한 번 나오므로 K와 관계없이 돌의 수만큼입니다.',
      python: '덱에는 돌의 번호를 담고, 점수는 따로 둔 리스트에서 찾습니다.',
      c: '가장 큰 점수도 1억이므로 int로 충분합니다.',
      traps: [[[1], '가장 점수가 큰 돌로 바로 뛰면 사이의 좋은 돌을 놓칩니다.'], [[2], '돌이 하나면 첫 돌이 마지막 돌입니다. 한 번만 더하세요.'], [[3, 4], '점수가 음수여도 밟아야 할 때가 있습니다. 가장 큰 값을 0에서 시작하지 마세요.'], [[5], '돌마다 앞의 K개를 모두 보면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import deque', body: raw`best = a[:]  # best[i] = i번 돌까지의 가장 큰 점수
near = deque([0])  # 뛰어올 수 있는 돌. 앞이 가장 좋다
for i in range(1, n):
    if near[0] < i - k:
        near.popleft()
    best[i] += best[near[0]]
    while near and best[near[-1]] <= best[i]:
        near.pop()
    near.append(i)
print(best[-1])` },
    c: raw`static int best[100000], near[100000];  // i번 돌까지의 가장 큰 점수, 뛰어올 수 있는 돌
int front = 0, back = 1;
best[0] = a[0];
near[0] = 0;
for (int i = 1; i < n; i++) {
    if (near[front] < i - k) {
        front++;
    }
    best[i] = a[i] + best[near[front]];
    while (front < back && best[near[back - 1]] <= best[i]) {
        back--;
    }
    near[back++] = i;
}
printf("%d\n", best[n - 1]);`,
    js: raw`const best = [...a]; // best[i]는 i번 돌까지의 가장 큰 점수
const near = [0]; // 뛰어올 수 있는 돌. 앞이 가장 좋다
let front = 0;
for (let i = 1; i < n; i++) {
  if (near[front] < i - k) front++;
  best[i] += best[near[front]];
  while (near.length > front && best[near.at(-1)] <= best[i]) near.pop();
  near.push(i);
}
console.log(best.at(-1));`,
  },
]);
