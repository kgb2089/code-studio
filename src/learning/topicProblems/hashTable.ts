import { raw, repeat, topicSet } from './spec';

// 번호를 칸으로 바꾸고, 겹치면 다음 칸을 본다. 칸 수는 가장 많은 자료의 두 배가 넘게 잡는다.
const cTable = raw`#define SIZE 262144  // 2의 18제곱

int keys[SIZE];
char used[SIZE];

// key가 있는 칸을 돌려준다. 없으면 새 칸을 쓴다.
int find(int key) {
    unsigned slot = ((unsigned)key * 2654435769u) >> 14;
    while (used[slot] && keys[slot] != key) {
        slot = (slot + 1) % SIZE;
    }
    used[slot] = 1;
    keys[slot] = key;
    return (int)slot;
}`;
const table = (extra: string) => cTable.replace('char used[SIZE];', 'char used[SIZE];\n' + extra);

export default topicSet('ds-hash-table', '해시 테이블', [
  {
    id: 'DS-0901', title: '두 번 찍힌 첫 입장권', level: '입문', tags: ['집합', '처음 겹침'],
    statement: '입장권 번호를 찍은 순서대로 적었습니다. 이미 찍힌 번호가 다시 나오면 경고음이 울립니다. 경고음이 처음 울린 때의 번호와, 그때가 몇 번째로 찍은 것인지 구하세요.',
    spec: { head: [{ name: 'n', what: '찍은 횟수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '번호', low: 1, high: 100000, small: [1, 3] }] }, shape: 'line',
    output: '번호와 순서를 공백으로 구분해 출력하세요. 겹치는 번호가 없으면 0 0을 출력하세요.',
    samples: [['6\n4 9 2 4 9 9', '4 4'], ['3\n1 2 3', '0 0']],
    hidden: [
      ['먼저 찍힌 번호가 나중에 겹치는 경우', '5\n1 2 3 2 1', '2 4'],
      ['바로 이어서 겹치는 경우', '3\n7 7 7', '7 2'],
      ['한 번만 찍은 경우', '1\n5', '0 0'],
      ['마지막에 겹치는 경우', '4\n8 6 3 8', '8 4'],
      ['입장권이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 99999 ? i + 1 : 50000), '50000 100000'],
    ],
    guide: {
      hints: ['지금 찍은 번호가 앞에 있었는지만 알면 됩니다. 앞의 번호를 모두 다시 볼 필요가 있을까요?', '지나간 번호를 집합에 담아 두면 있는지 없는지를 한 번에 알 수 있습니다.', '번호를 차례로 봅니다. 집합에 이미 있으면 번호와 순서를 답으로 내고 멈춥니다. 없으면 집합에 넣습니다.'],
      method: '찾기가 빠른 자료구조에 지나온 것을 담아 두면, 앞을 되돌아보는 일이 없어집니다. 해시 테이블을 쓰는 가장 흔한 까닭입니다.',
      walk: '4, 9, 2를 담고, 네 번째로 찍은 4가 이미 있으므로 4 4입니다.',
      cost: '번호마다 한 번 찾고 한 번 넣으므로 평균으로 횟수만큼입니다.',
      python: 'set을 쓰세요. 리스트에서 in으로 찾으면 처음부터 끝까지 봅니다.',
      c: '번호가 100,000까지이므로 번호를 그대로 칸 번호로 쓰는 표시 배열이면 됩니다. 이것도 가장 단순한 해시 테이블입니다.',
      traps: [[[1], '먼저 찍힌 번호의 짝이 아니라, 다시 찍힌 때가 가장 빠른 것을 찾습니다.'], [[2, 4], '순서는 1부터 셉니다. 두 번째로 나온 자리를 적으세요.'], [[3], '끝까지 겹치지 않으면 0 0을 출력합니다.'], [[5], '번호마다 앞을 모두 훑으면 시간이 모자랍니다.']],
    },
    python: raw`seen = set()
answer = (0, 0)
for i, number in enumerate(a, 1):
    if number in seen:
        answer = (number, i)
        break
    seen.add(number)
print(*answer)`,
    c: raw`static char seen[100001];
int number = 0, order = 0;
for (int i = 0; i < n && order == 0; i++) {
    if (seen[a[i]]) {
        number = a[i];
        order = i + 1;
    }
    seen[a[i]] = 1;
}
printf("%d %d\n", number, order);`,
    js: raw`const seen = new Set();
let answer = '0 0';
for (let i = 0; i < n; i++) {
  if (seen.has(a[i])) {
    answer = a[i] + ' ' + (i + 1);
    break;
  }
  seen.add(a[i]);
}
console.log(answer);`,
  },
  {
    id: 'DS-0902', title: '한 장뿐인 우표', level: '입문', tags: ['종류 세기', '횟수'],
    statement: '우표마다 그림 번호가 있습니다. 모은 우표가 모두 몇 종류인지, 그 가운데 한 장만 있는 종류는 몇 가지인지 구하세요.',
    spec: { head: [{ name: 'n', what: '우표 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '그림 번호', low: 1, high: 100000, small: [1, 5] }] }, shape: 'line',
    output: '종류의 수와 한 장만 있는 종류의 수를 공백으로 구분해 출력하세요.',
    samples: [['6\n3 8 3 5 8 1', '4 2'], ['2\n6 6', '1 0']],
    hidden: [
      ['세 장이 같은 경우', '5\n4 4 4 7 9', '3 2'],
      ['모두 다른 경우', '4\n10 20 30 40', '4 4'],
      ['모두 같은 경우', '5\n2 2 2 2 2', '1 0'],
      ['우표가 한 장인 경우', '1\n100000', '1 1'],
      ['우표가 아주 많은 경우', () => '100000\n' + repeat(100000, i => i % 60000 + 1), '60000 20000'],
    ],
    guide: {
      hints: ['예시 1에서 3번과 8번은 몇 장씩 있나요?', '종류를 셀 때는 번호를 한 번만 보고, 한 장뿐인지를 볼 때는 횟수가 필요합니다.', '번호마다 장수를 셉니다. 장수가 1 이상인 번호의 수와 1인 번호의 수를 각각 구합니다.'],
      method: '번호를 열쇠로, 장수를 값으로 담으면 두 질문에 모두 답할 수 있습니다. 집합만으로는 몇 장인지 알 수 없습니다.',
      walk: '3과 8은 두 장, 5와 1은 한 장입니다. 그래서 4종류이고 한 장뿐인 것은 2종류입니다.',
      cost: '우표를 한 번 훑어 세고 종류를 한 번 훑으므로 우표 수만큼입니다.',
      python: 'collections.Counter가 장수를 세어 줍니다. 길이가 종류의 수입니다.',
      c: '번호를 칸 번호로 쓰는 장수 배열을 0으로 채워 시작하세요.',
      traps: [[[1, 3], '같은 우표가 세 장 이상일 수 있습니다. 두 장씩 짝지어 계산하면 틀립니다.'], [[2, 4], '모두 한 장씩이면 두 답이 같습니다.'], [[5], '번호마다 전체를 다시 세면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import Counter', body: raw`count = Counter(a)
alone = sum(1 for number in count if count[number] == 1)
print(len(count), alone)` },
    c: raw`static int count[100001];
int kinds = 0, alone = 0;
for (int i = 0; i < n; i++) {
    count[a[i]]++;
}
for (int number = 1; number <= 100000; number++) {
    if (count[number] > 0) {
        kinds++;
    }
    if (count[number] == 1) {
        alone++;
    }
}
printf("%d %d\n", kinds, alone);`,
    js: raw`const count = new Map();
for (const number of a) count.set(number, (count.get(number) ?? 0) + 1);
const alone = [...count.values()].filter(times => times === 1).length;
console.log(count.size, alone);`,
  },
  {
    id: 'DS-0903', title: '우편함에 나누어 담기', level: '입문', tags: ['해시 함수', '버킷'],
    statement: '우편함 K개에 0번부터 번호가 있습니다. 편지는 편지 번호를 K로 나눈 나머지와 번호가 같은 우편함에 들어갑니다. 우편함마다 편지가 몇 통씩 들어가는지 구하세요.',
    spec: { head: [{ name: 'n', what: '편지 수', low: 1, high: 10000 }, { name: 'k', what: '우편함 수', low: 1, high: 1000 }], lists: [{ name: 'a', count: 'n', what: '편지 번호', low: 0, high: 1000000000, small: [0, 40] }] }, shape: 'line',
    output: '0번 우편함부터 편지의 수를 공백으로 구분해 출력하세요. 비어 있으면 0입니다.',
    samples: [['6 4\n12 7 3 8 21 15', '2 1 0 3'], ['2 3\n5 2', '0 0 2']],
    hidden: [
      ['뒤쪽 우편함이 비는 경우', '3 5\n10 5 1', '2 1 0 0 0'],
      ['우편함이 하나인 경우', '4 1\n9 8 7 6', '4'],
      ['우편함이 편지보다 많은 경우', '1 6\n8', '0 0 1 0 0 0'],
      ['번호가 아주 큰 경우', '3 10\n1000000000 999999999 0', '2 0 0 0 0 0 0 0 0 1'],
      ['한곳에 몰리는 경우', () => '10000 100\n' + repeat(10000, i => i * 100), () => '10000 ' + repeat(99, () => 0)],
    ],
    guide: {
      hints: ['12번 편지는 어느 우편함에 들어가나요?', '편지 번호를 K로 나눈 나머지는 언제나 0부터 K보다 하나 작은 수까지입니다.', '길이가 K인 배열을 0으로 채우고, 편지마다 나머지를 구해 그 칸을 하나 늘립니다. 마지막에 모든 칸을 차례로 출력합니다.'],
      method: '큰 번호를 작은 칸 번호로 바꾸는 규칙이 해시 함수입니다. 서로 다른 편지가 한 우편함에 들어가는 것이 충돌이고, 한곳에 몰리면 찾기가 느려집니다.',
      walk: '나머지는 12가 0, 7이 3, 3이 3, 8이 0, 21이 1, 15가 3입니다. 2번은 비어 있어 2 1 0 3입니다.',
      cost: '편지마다 나머지를 한 번 구하고 우편함을 한 번 훑습니다.',
      python: '길이가 K인 리스트를 0으로 채워 시작합니다. 딕셔너리로 세면 빈 우편함을 따로 챙겨야 합니다.',
      c: '번호는 10억까지이므로 int에 들어갑니다. 배열은 우편함 수만큼이면 됩니다.',
      traps: [[[1, 3], '빈 우편함도 0으로 출력해야 합니다. 언제나 K개를 출력하세요.'], [[2], 'K가 1이면 모두 0번에 들어갑니다.'], [[4], '번호가 커도 나머지는 K보다 작습니다.'], [[5], '번호가 K의 배수면 모두 한곳에 몰립니다.']],
    },
    python: raw`boxes = [0] * k
for number in a:
    boxes[number % k] += 1
print(*boxes)`,
    c: raw`int boxes[1000] = {0};
for (int i = 0; i < n; i++) {
    boxes[a[i] % k]++;
}
for (int i = 0; i < k; i++) {
    printf("%s%d", i ? " " : "", boxes[i]);
}
printf("\n");`,
    js: raw`const boxes = Array(k).fill(0);
for (const number of a) boxes[number % k]++;
console.log(boxes.join(' '));`,
  },
  {
    id: 'DS-0904', title: '가장 많이 불린 신청곡', level: '기초', tags: ['횟수 세기', '큰 번호'],
    statement: '라디오에 들어온 신청곡의 번호가 차례로 주어집니다. 가장 많이 신청된 곡과 신청된 횟수를 구하세요. 횟수가 같으면 번호가 작은 곡을 고릅니다.',
    spec: { head: [{ name: 'n', what: '신청 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '곡 번호', low: 1, high: 1000000000, small: [1, 5] }] }, shape: 'line',
    output: '곡 번호와 신청된 횟수를 공백으로 구분해 출력하세요.',
    samples: [['7\n5 3 5 8 3 5 1', '5 3'], ['3\n9 9 4', '9 2']],
    hidden: [
      ['횟수가 같은 곡이 있는 경우', '6\n7 2 7 2 9 1', '2 2'],
      ['모두 한 번씩인 경우', '4\n40 10 30 20', '10 1'],
      ['번호가 아주 큰 경우', '5\n1000000000 3 1000000000 999999999 3', '3 2'],
      ['신청이 하나인 경우', '1\n77', '77 1'],
      ['신청이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i % 3 ? i * 9999 + 1 : 123456789), '123456789 33334'],
    ],
    guide: {
      hints: ['번호가 10억까지라면 번호마다 칸을 하나씩 둘 수 있을까요?', '실제로 나온 번호만 담으면 됩니다. 번호를 열쇠로 횟수를 세세요.', '먼저 모든 곡의 횟수를 셉니다. 그다음 곡을 하나씩 보며 횟수가 더 많거나, 횟수가 같고 번호가 더 작으면 답을 바꿉니다.'],
      method: '해시 테이블은 번호가 아무리 커도 나온 종류만큼만 자리를 씁니다. 큰 번호를 작은 칸 번호로 바꾸기 때문입니다.',
      walk: '5번은 세 번, 3번은 두 번 나왔습니다. 가장 많은 것은 5번으로 3회입니다.',
      cost: '신청을 한 번 훑고 곡을 한 번 훑으므로 평균으로 신청 수만큼입니다.',
      python: 'min에 횟수의 음수와 번호를 묶은 기준을 주면 두 조건을 한 번에 견줍니다.',
      c: '번호와 횟수를 담는 배열 두 개로 해시 테이블을 만듭니다. 칸이 겹치면 다음 칸을 봅니다.',
      traps: [[[1, 2], '횟수가 같으면 먼저 나온 곡이 아니라 번호가 작은 곡입니다.'], [[3], '번호만 한 배열을 만들면 자리가 모자랍니다.'], [[4], '한 곡뿐이면 그 곡이 답입니다.'], [[5], '곡마다 전체를 다시 세면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import Counter', body: raw`count = Counter(a)
best = min(count, key=lambda song: (-count[song], song))
print(best, count[best])` },
    c: { top: table('int count[SIZE];'), body: raw`for (int i = 0; i < n; i++) {
    count[find(a[i])]++;
}
int best = 0;
for (int slot = 1; slot < SIZE; slot++) {
    if (count[slot] > count[best] || (count[slot] == count[best] && keys[slot] < keys[best])) {
        best = slot;
    }
}
printf("%d %d\n", keys[best], count[best]);` },
    js: raw`const count = new Map();
for (const song of a) count.set(song, (count.get(song) ?? 0) + 1);
let best = a[0];
for (const [song, times] of count) {
  const gap = times - count.get(best);
  if (gap > 0 || (gap === 0 && song < best)) best = song;
}
console.log(best, count.get(best));`,
  },
  {
    id: 'DS-0905', title: '두 반이 함께 고른 책', level: '기초', tags: ['교집합', '한 번씩만'],
    statement: '두 반이 읽고 싶은 책의 번호를 적었습니다. 같은 번호를 여러 번 적기도 했습니다. 두 반이 모두 고른 책을 1반이 처음 적은 순서대로 한 번씩만 구하세요.',
    spec: { head: [{ name: 'n', what: '1반이 적은 수', low: 1, high: 50000 }, { name: 'm', what: '2반이 적은 수', low: 1, high: 50000 }],
      lists: [{ name: 'a', count: 'n', what: '1반의 책', low: 1, high: 1000000, small: [1, 6] }, { name: 'b', count: 'm', what: '2반의 책', low: 1, high: 1000000, small: [1, 6] }] }, shape: 'line',
    output: '함께 고른 책의 번호를 공백으로 구분해 출력하세요. 하나도 없으면 0을 출력하세요.',
    samples: [['5 4\n4 1 7 4 9\n9 4 4 2', '4 9'], ['2 2\n1 2\n3 4', '0']],
    hidden: [
      ['1반의 순서가 큰 것부터인 경우', '4 4\n8 5 3 1\n1 3 5 7', '5 3 1'],
      ['2반만 여러 번 적은 경우', '2 4\n6 2\n2 2 2 2', '2'],
      ['두 반이 같은 책만 고른 경우', '3 2\n5 5 5\n5 5', '5'],
      ['순서만 다른 경우', '3 3\n30 10 20\n10 20 30', '30 10 20'],
      ['책이 아주 많은 경우', () => '50000 50000\n' + repeat(50000, i => 1000000 - i) + '\n' + repeat(50000, i => 975000 - i), () => repeat(25000, i => 975000 - i)],
    ],
    guide: {
      hints: ['1반이 두 번 적은 4는 답에 몇 번 나와야 하나요?', '2반의 책을 집합에 담아 두면 1반의 책마다 있는지 바로 알 수 있습니다.', '1반의 책을 차례로 봅니다. 2반의 집합에 있으면 답에 적고 집합에서 뺍니다. 뺐으므로 같은 책이 다시 나와도 적지 않습니다.'],
      method: '한쪽을 집합으로 만들면 다른 쪽만 한 번 훑으면 됩니다. 답에 적은 책을 집합에서 빼면 한 번씩만 적는 일도 함께 됩니다.',
      walk: '4는 2반에도 있어 적습니다. 1과 7은 없고, 두 번째 4는 이미 적었습니다. 9를 적어 4 9입니다.',
      cost: '두 목록을 한 번씩 훑으므로 평균으로 두 길이를 더한 만큼입니다.',
      python: '집합끼리의 교집합은 순서를 지키지 않습니다. 1반의 목록을 차례로 보며 확인하세요.',
      c: '번호가 1,000,000까지이므로 표시 배열 하나로도 됩니다. 함수 안의 큰 배열에는 static을 붙이세요.',
      traps: [[[1, 4], '번호 순서로 정렬하지 말고 1반이 적은 순서를 지키세요.'], [[2, 3], '여러 번 적은 책도 답에는 한 번만 나옵니다.'], [[5], '1반의 책마다 2반의 목록을 모두 훑으면 시간이 모자랍니다.']],
    },
    python: raw`other = set(b)
both = []
for book in a:
    if book in other:
        both.append(book)
        other.remove(book)  # 다시 적지 않는다
print(*both if both else [0])`,
    c: raw`static char other[1000001];
for (int i = 0; i < m; i++) {
    other[b[i]] = 1;
}
int found = 0;
for (int i = 0; i < n; i++) {
    if (other[a[i]]) {
        printf("%s%d", found ? " " : "", a[i]);
        other[a[i]] = 0;  // 다시 적지 않는다
        found = 1;
    }
}
if (!found) {
    printf("0");
}
printf("\n");`,
    js: raw`const other = new Set(b);
// delete는 지운 것이 있을 때만 true라서 같은 책을 다시 적지 않는다
const both = a.filter(book => other.delete(book));
console.log(both.length > 0 ? both.join(' ') : 0);`,
  },
  {
    id: 'DS-0906', title: '사물함의 지금 주인', level: '기초', tags: ['두 방향으로 찾기', '고쳐 쓰기'],
    statement: '사물함을 나누어 준 기록이 차례로 있습니다. 사물함 하나는 마지막에 받은 학생만 쓰고, 전에 쓰던 학생은 비워 줍니다. 학생이 새 사물함을 받으면 쓰던 사물함도 비웁니다. 기록이 끝난 뒤, 물어본 학생이 쓰는 사물함을 구하세요.',
    spec: { head: [{ name: 'n', what: '기록 수', low: 1, high: 50000 }, { name: 'q', what: '질문 수', low: 1, high: 50000 }],
      lists: [{ name: 'gives', count: 'n', what: '', cols: [{ what: '학생 번호', low: 1, high: 1000000000, small: [1, 4] }, { what: '사물함 번호', low: 1, high: 100000, small: [1, 3] }] }, { name: 'asks', count: 'q', what: '물어본 학생', low: 1, high: 1000000000, small: [1, 5] }] }, shape: 'line',
    output: '질문마다 학생이 쓰는 사물함의 번호를 공백으로 구분해 출력하세요. 쓰는 것이 없으면 0입니다.',
    samples: [['4 3\n1024 7\n2048 3\n1024 9\n5000 7\n1024 3000 5000', '9 0 7'], ['1 1\n7 7\n7', '7']],
    hidden: [
      ['사물함을 넘겨준 경우', '2 2\n1 5\n2 5\n1 2', '0 5'],
      ['비운 사물함을 다른 학생이 받은 경우', '3 2\n1 5\n1 6\n2 5\n1 2', '6 5'],
      ['같은 기록이 되풀이되는 경우', '2 1\n8 4\n8 4\n8', '4'],
      ['넘겨준 뒤 다시 받은 경우', '3 2\n1 5\n2 5\n1 5\n1 2', '5 0'],
      ['번호가 아주 큰 경우', '1 2\n1000000000 100000\n999999999 1000000000', '0 100000'],
      ['기록이 아주 많은 경우', () => '50000 50000\n' + repeat(50000, i => `${(i + 1) * 20000} ${i % 25000 + 1}`, '\n') + '\n' + repeat(50000, i => (i + 1) * 20000), () => repeat(50000, i => i < 25000 ? 0 : i - 24999)],
    ],
    guide: {
      hints: ['7번 사물함을 5000번이 받으면 전에 쓰던 학생의 기록은 어떻게 되어야 하나요?', '학생에서 사물함을 찾는 표와 사물함에서 주인을 찾는 표를 함께 두면 어느 쪽에서든 바로 찾습니다.', '기록마다 그 사물함의 옛 주인이 있으면 옛 주인의 사물함을 비웁니다. 받는 학생이 쓰던 사물함이 있으면 그 사물함의 주인도 비웁니다. 그다음 두 표에 새로 적습니다.'],
      method: '두 표는 언제나 서로 맞아야 합니다. 한쪽만 고치면 떠난 주인이 남아 있게 됩니다. 새로 적기 전에 옛 짝을 양쪽에서 지우세요.',
      walk: '1024번은 7번을 쓰다 9번으로 옮깁니다. 비어 있는 7번은 5000번이 받습니다. 3000번은 기록이 없어 답은 9 0 7입니다.',
      cost: '기록과 질문마다 표를 몇 번만 찾으므로 평균으로 둘을 더한 만큼입니다.',
      python: '딕셔너리의 get은 없는 열쇠에 정해 둔 값을 돌려줍니다. pop에도 없을 때의 값을 줄 수 있습니다.',
      c: '학생 번호는 10억까지이므로 해시 테이블로 찾고, 사물함은 100,000까지이므로 배열로 찾습니다.',
      traps: [[[1, 6], '사물함을 넘겨준 학생은 이제 쓰는 것이 없습니다. 옛 주인의 기록도 고치세요.'], [[2], '이미 옮긴 학생의 새 사물함까지 비우면 안 됩니다.'], [[3], '자기 사물함을 다시 받아도 그대로 써야 합니다. 지우고 적는 순서를 확인하세요.'], [[4], '빼앗긴 뒤 다시 받으면 마지막 기록이 맞습니다.'], [[5], '기록에 없는 학생은 0입니다.']],
    },
    python: raw`locker, owner = {}, {}  # 학생 → 사물함, 사물함 → 학생
for student, number in gives:
    if number in owner:
        locker.pop(owner.pop(number))
    if student in locker:
        owner.pop(locker.pop(student))
    locker[student] = number
    owner[number] = student
print(*[locker.get(student, 0) for student in asks])`,
    c: { top: table('int locker[SIZE];  // 학생이 있는 칸 → 사물함\nint owner[100001];  // 사물함 → 학생이 있는 칸. 없으면 -1'), body: raw`for (int i = 0; i <= 100000; i++) {
    owner[i] = -1;
}
for (int i = 0; i < n; i++) {
    int student = find(gives[i][0]), number = gives[i][1];
    if (owner[number] >= 0) {
        locker[owner[number]] = 0;
        owner[number] = -1;
    }
    if (locker[student] > 0) {
        owner[locker[student]] = -1;
    }
    locker[student] = number;
    owner[number] = student;
}
for (int i = 0; i < q; i++) {
    printf("%s%d", i ? " " : "", locker[find(asks[i])]);
}
printf("\n");` },
    js: raw`const locker = new Map(), owner = new Map(); // 학생 → 사물함, 사물함 → 학생
for (const [student, number] of gives) {
  if (owner.has(number)) locker.delete(owner.get(number));
  if (locker.has(student)) owner.delete(locker.get(student));
  locker.set(student, number);
  owner.set(number, student);
}
console.log(asks.map(student => locker.get(student) ?? 0).join(' '));`,
  },
  {
    id: 'DS-0907', title: '비어 있는 다음 서랍', level: '기초', tags: ['선형 조사', '충돌'],
    statement: '서랍 K칸에 0번부터 번호가 있습니다. 열쇠는 열쇠 번호를 K로 나눈 나머지와 번호가 같은 서랍에 넣습니다. 이미 차 있으면 다음 서랍을 차례로 보며 처음 만난 빈 서랍에 넣습니다. 마지막 서랍의 다음은 0번입니다. 열쇠마다 들어간 서랍을 구하세요.',
    spec: { head: [{ name: 'k', what: '서랍 수', low: 1, high: 1000 }, { name: 'n', what: '열쇠 수', low: 1, high: 'k' }], lists: [{ name: 'a', count: 'n', what: '열쇠 번호', low: 0, high: 1000000000, small: [0, 30] }] }, shape: 'line',
    output: '열쇠마다 들어간 서랍의 번호를 공백으로 구분해 출력하세요.',
    samples: [['7 5\n10 3 17 6 13', '3 4 5 6 0'], ['3 2\n1 2', '1 2']],
    hidden: [
      ['밀려난 열쇠가 다른 자리를 차지하는 경우', '5 3\n0 5 1', '0 1 2'],
      ['서랍이 모두 차는 경우', '4 4\n3 7 11 15', '3 0 1 2'],
      ['서랍이 하나뿐인 경우', '1 1\n1000000000', '0'],
      ['같은 번호의 열쇠가 있는 경우', '5 3\n2 2 2', '2 3 4'],
      ['한곳에 몰리는 경우', () => '1000 1000\n' + repeat(1000, i => i * 1000 + 999), () => '999 ' + repeat(999, i => i)],
    ],
    guide: {
      hints: ['17번 열쇠는 왜 5번 서랍까지 갔나요?', '서랍이 찼는지를 기억하는 표를 두고, 빈 서랍을 만날 때까지 한 칸씩 옮기세요.', '나머지로 처음 자리를 정합니다. 그 자리가 차 있는 동안 1을 더하고 K로 나눈 나머지로 감습니다. 빈 곳을 만나면 채우고 번호를 적습니다.'],
      method: '이 방법을 선형 조사라고 합니다. 한곳에 몰리면 긴 줄이 생기고, 그 줄에 닿은 다른 열쇠까지 밀려납니다. 그래서 해시 테이블은 칸을 넉넉하게 둡니다.',
      walk: '10은 3번, 3은 밀려 4번, 17은 두 번 밀려 5번, 6은 6번, 13은 6번이 차서 한 바퀴 돌아 0번입니다.',
      cost: '열쇠마다 많으면 K칸을 보므로 가장 나쁠 때 둘을 곱한 만큼입니다. 비어 있는 칸이 많으면 거의 한 번에 끝납니다.',
      python: '참과 거짓으로 채운 리스트 하나로 서랍이 찼는지 기억합니다.',
      c: '표시 배열을 0으로 채워 시작하고, 번호를 옮길 때마다 나머지로 감으세요.',
      traps: [[[1], '나머지가 다른 열쇠끼리도 자리를 다툴 수 있습니다. 실제로 찬 서랍을 보세요.'], [[2, 5], '마지막 서랍 다음은 0번입니다. 배열 밖으로 나가지 마세요.'], [[3], '서랍이 하나면 모든 나머지가 0입니다.'], [[4], '번호가 같아도 다른 열쇠이므로 자리를 따로 차지합니다.']],
    },
    python: raw`full = [False] * k
places = []
for key in a:
    at = key % k
    while full[at]:
        at = (at + 1) % k  # 다음 서랍을 본다
    full[at] = True
    places.append(at)
print(*places)`,
    c: raw`char full[1000] = {0};
for (int i = 0; i < n; i++) {
    int at = a[i] % k;
    while (full[at]) {
        at = (at + 1) % k;  // 다음 서랍을 본다
    }
    full[at] = 1;
    printf("%s%d", i ? " " : "", at);
}
printf("\n");`,
    js: raw`const full = Array(k).fill(false);
const places = [];
for (const key of a) {
  let at = key % k;
  while (full[at]) at = (at + 1) % k; // 다음 서랍을 본다
  full[at] = true;
  places.push(at);
}
console.log(places.join(' '));`,
  },
  {
    id: 'DS-0908', title: '합이 딱 맞는 구간', level: '중급', tags: ['누적 합', '횟수 세기'],
    statement: '수첩에 날마다 늘거나 줄어든 구슬의 수를 적었습니다. 이어진 며칠의 수를 모두 더했을 때 정확히 K가 되는 구간은 모두 몇 개인지 구하세요. 하루짜리 구간도 셉니다.',
    spec: { head: [{ name: 'n', what: '날의 수', low: 1, high: 100000 }, { name: 'k', what: '원하는 합', low: -1000000, high: 1000000, small: [-2, 3] }], lists: [{ name: 'a', count: 'n', what: '늘어난 수', low: -1000, high: 1000, small: [-2, 3] }] }, shape: 'one',
    output: '합이 K인 구간의 수를 출력하세요. 답은 아주 커질 수 있습니다.',
    samples: [['5 5\n2 3 4 1 -2', '2'], ['2 1\n3 3', '0']],
    hidden: [
      ['누적 합이 되풀이되는 경우', '6 5\n2 3 -1 1 4 1', '5'],
      ['합이 0인 구간을 찾는 경우', '4 0\n1 -1 1 -1', '4'],
      ['합이 음수인 구간을 찾는 경우', '3 -3\n-1 -2 -1', '2'],
      ['하루짜리 구간만 맞는 경우', '3 7\n1 7 100', '1'],
      ['답이 int보다 큰 경우', () => '100000 0\n' + repeat(100000, () => 0), '5000050000'],
    ],
    guide: {
      hints: ['처음부터 며칠째까지의 합을 알면 가운데 구간의 합은 어떻게 구하나요?', '구간의 합은 끝까지의 누적 합에서 시작 앞까지의 누적 합을 뺀 값입니다. 지금 누적 합에서 K를 뺀 값이 앞에 몇 번 나왔는지가 답에 더할 수입니다.', '누적 합마다 나온 횟수를 해시 테이블에 셉니다. 아무 날도 더하지 않은 합 0을 한 번으로 먼저 적어 둡니다. 날마다 답을 더한 뒤 지금 누적 합의 횟수를 늘립니다.'],
      method: '시작과 끝을 모두 고르는 대신, 끝을 하나 정하면 맞는 시작이 몇 개인지를 표에서 바로 읽습니다. 음수가 있으면 구간을 늘렸다 줄였다 하는 방법은 쓸 수 없습니다.',
      walk: '누적 합은 2, 5, 9, 10, 8입니다. 5에서는 아무것도 더하지 않은 0이, 10에서는 5가 짝이어서 2개입니다.',
      cost: '날마다 표를 한 번 찾고 한 번 고치므로 평균으로 날의 수만큼입니다.',
      python: '딕셔너리의 get으로 없는 누적 합은 0번으로 봅니다.',
      c: '답은 int를 넘으므로 long long에 담고 %lld로 출력하세요. 누적 합은 음수일 수 있습니다.',
      traps: [[[1, 2], '같은 누적 합이 여러 번 나올 수 있습니다. 있는지만 보지 말고 횟수를 세세요.'], [[3], '수와 K가 음수여도 같은 방법으로 풀립니다.'], [[4], '첫날부터 시작하는 구간을 위해 0을 먼저 적어 두었는지 확인하세요.'], [[5], '모든 구간을 하나씩 보면 시간이 모자라고, 답이 int에 담기지 않습니다.']],
    },
    python: raw`count = {0: 1}  # 누적 합마다 나온 횟수
total = answer = 0
for value in a:
    total += value
    answer += count.get(total - k, 0)
    count[total] = count.get(total, 0) + 1
print(answer)`,
    c: { top: raw`#define SIZE 262144  // 2의 18제곱

int keys[SIZE], count[SIZE];  // 누적 합과 나온 횟수

// 누적 합이 있는 칸이나, 없으면 들어갈 빈칸을 찾는다
int find(int key) {
    unsigned slot = ((unsigned)key * 2654435769u) >> 14;
    while (count[slot] > 0 && keys[slot] != key) {
        slot = (slot + 1) % SIZE;
    }
    return (int)slot;
}`, body: raw`int total = 0;
long long answer = 0;
count[find(0)] = 1;
for (int i = 0; i < n; i++) {
    total += a[i];
    answer += count[find(total - k)];
    int slot = find(total);
    keys[slot] = total;
    count[slot]++;
}
printf("%lld\n", answer);` },
    js: raw`const count = new Map([[0, 1]]); // 누적 합마다 나온 횟수
let total = 0, answer = 0;
for (const value of a) {
  total += value;
  answer += count.get(total - k) ?? 0;
  count.set(total, (count.get(total) ?? 0) + 1);
}
console.log(answer);`,
  },
  {
    id: 'DS-0909', title: '숫자를 섞으면 같은 카드', level: '중급', tags: ['열쇠 만들기', '묶기'],
    statement: '카드마다 수가 하나씩 적혀 있습니다. 숫자의 순서만 바꾸어 같은 수를 만들 수 있는 카드끼리 한 묶음이 됩니다. 123과 312는 한 묶음이고, 12와 112는 아닙니다. 0도 숫자 하나로 세므로 10과 1은 다른 묶음입니다.',
    spec: { head: [{ name: 'n', what: '카드 수', low: 1, high: 50000 }], lists: [{ name: 'a', count: 'n', what: '카드의 수', low: 1, high: 999999999, small: [9, 40] }] }, shape: 'line',
    output: '묶음의 수와 가장 큰 묶음의 카드 수를 공백으로 구분해 출력하세요.',
    samples: [['6\n123 231 45 312 54 7', '3 3'], ['2\n8 8', '1 2']],
    hidden: [
      ['0이 있는 카드', '4\n10 1 100 10', '3 2'],
      ['숫자의 합만 같은 카드', '4\n12 21 3 30', '3 2'],
      ['같은 숫자의 개수가 다른 카드', '4\n112 122 211 12', '3 2'],
      ['자릿수가 많은 카드', '3\n123456789 987654321 999999999', '2 2'],
      ['카드가 아주 많은 경우', () => '50000\n' + repeat(50000, i => i % 2 ? 100000 + i : 123456), '1746 25030'],
    ],
    guide: {
      hints: ['123, 231, 312를 모두 똑같은 하나로 바꾸는 규칙을 생각해 보세요.', '묶음의 이름표가 될 열쇠를 만드세요. 숫자를 크기순으로 늘어놓으면 순서가 달라도 같은 열쇠가 됩니다.', '카드마다 숫자를 정렬해 열쇠를 만들고, 열쇠마다 카드 수를 셉니다. 열쇠의 종류가 묶음의 수이고, 가장 큰 횟수가 가장 큰 묶음입니다.'],
      method: '해시 테이블은 똑같은 열쇠만 찾습니다. 같다고 보고 싶은 것들이 같은 열쇠를 갖도록 바꾸는 것이 이 문제의 핵심입니다.',
      walk: '123, 231, 312가 한 묶음, 45와 54가 한 묶음, 7이 한 묶음입니다. 묶음은 3개이고 가장 큰 묶음도 3장입니다.',
      cost: '카드마다 많아야 아홉 자리를 정렬하므로 거의 카드 수만큼입니다.',
      python: 'sorted로 글자를 정렬한 뒤 join으로 이은 문자열을 열쇠로 씁니다. 리스트는 딕셔너리의 열쇠가 될 수 없습니다.',
      c: '숫자마다 몇 번 나왔는지 센 다음 큰 숫자부터 이어 붙이면 0도 잃지 않고 int 하나로 열쇠를 만들 수 있습니다.',
      traps: [[[1], '작은 숫자부터 이어 수로 바꾸면 앞의 0이 사라집니다. 10과 1이 같아지지 않는지 보세요.'], [[2], '숫자의 합이 같다고 같은 묶음은 아닙니다.'], [[3], '어떤 숫자가 있는지만 보지 말고 몇 개인지도 보세요.'], [[4], '아홉 자리 수도 int에 들어갑니다.'], [[5], '카드끼리 하나하나 견주면 시간이 모자랍니다.']],
    },
    python: { top: 'from collections import Counter', body: raw`groups = Counter("".join(sorted(str(card))) for card in a)
print(len(groups), max(groups.values()))` },
    c: { top: table('int count[SIZE];'), body: raw`int kinds = 0, largest = 0;
for (int i = 0; i < n; i++) {
    int digits[10] = {0}, key = 0;
    for (int rest = a[i]; rest > 0; rest /= 10) {
        digits[rest % 10]++;
    }
    for (int digit = 9; digit >= 0; digit--) {  // 큰 숫자부터 이어 붙인다
        for (int j = 0; j < digits[digit]; j++) {
            key = key * 10 + digit;
        }
    }
    int slot = find(key);
    count[slot]++;
    if (count[slot] == 1) {
        kinds++;
    }
    if (count[slot] > largest) {
        largest = count[slot];
    }
}
printf("%d %d\n", kinds, largest);` },
    js: raw`const groups = new Map();
for (const card of a) {
  const key = [...String(card)].sort().join(''); // 숫자를 정렬하면 섞은 카드끼리 같아진다
  groups.set(key, (groups.get(key) ?? 0) + 1);
}
console.log(groups.size, Math.max(...groups.values()));`,
  },
  {
    id: 'DS-0910', title: '사탕 K종류까지만 담기', level: '중급', tags: ['투 포인터', '횟수 줄이기'],
    statement: '컨베이어 위에 사탕이 한 줄로 지나가고 사탕마다 종류 번호가 있습니다. 이어진 구간을 통째로 담되, 그 안의 종류가 K가지를 넘으면 안 됩니다. 가장 많이 담는 구간을 구하세요.',
    spec: { head: [{ name: 'n', what: '사탕 수', low: 1, high: 100000 }, { name: 'k', what: '담을 종류의 수', low: 1, high: 100000, small: [1, 3] }], lists: [{ name: 'a', count: 'n', what: '종류', low: 1, high: 1000000000, small: [1, 4] }] }, shape: 'line',
    output: '담는 사탕의 수와 구간이 시작하는 자리를 공백으로 구분해 출력하세요. 수가 같으면 가장 앞에서 시작하는 구간을 고르세요. 자리는 1부터 셉니다.',
    samples: [['8 2\n3 1 3 3 2 2 3 1', '5 3'], ['3 5\n7 8 9', '3 1']],
    hidden: [
      ['한 종류만 담는 경우', '6 1\n4 4 2 2 2 4', '3 3'],
      ['세 종류를 담는 경우', '7 3\n1 2 1 3 2 4 2', '5 1'],
      ['수가 같은 구간이 여럿인 경우', '4 1\n1 2 3 4', '1 1'],
      ['번호가 아주 큰 경우', '4 2\n1000000000 1 1000000000 999999999', '3 1'],
      ['사탕이 아주 많은 경우', () => '100000 50000\n' + repeat(100000, i => i < 30000 ? 7 : i * 5000), '79999 1'],
    ],
    guide: {
      hints: ['예시 1에서 셋째 자리부터 다섯 개를 담으면 어떤 종류가 들어 있나요?', '구간의 오른쪽 끝을 늘리다가 종류가 K가지를 넘으면 왼쪽 끝에서 덜어 내세요. 언제 한 종류가 완전히 없어지는지 알아야 합니다.', '종류마다 구간 안의 개수를 셉니다. 0에서 1이 되면 종류가 늘고, 덜어 내어 0이 되면 종류가 줄어듭니다. K가지 이하가 될 때까지 왼쪽을 덜어 낸 뒤 길이를 견줍니다.'],
      method: '왼쪽 끝과 오른쪽 끝이 모두 앞으로만 움직입니다. 개수를 세는 해시 테이블이 있으므로 구간 안을 다시 훑지 않고도 몇 종류인지 압니다.',
      walk: '3 3 2 2 3은 3번과 2번 두 종류로 5개이고, 3번째 자리에서 시작합니다. 앞의 1이나 뒤의 1을 넣으면 세 종류가 됩니다.',
      cost: '사탕마다 한 번 들어오고 많아야 한 번 나가므로 평균으로 사탕 수만큼입니다.',
      python: '개수가 0이 된 종류를 딕셔너리에서 지우면 딕셔너리의 길이가 곧 종류의 수입니다.',
      c: '사탕마다 해시 테이블의 칸을 한 번만 찾아 적어 두면, 왼쪽에서 덜어 낼 때 다시 찾지 않아도 됩니다.',
      traps: [[[1, 2], '새 종류가 나왔을 때 처음부터 다시 세지 말고, 왼쪽에서 필요한 만큼만 덜어 내세요.'], [[3], '길이가 같으면 답을 바꾸지 않아야 가장 앞의 구간이 남습니다.'], [[4], '종류 번호를 그대로 칸 번호로 쓸 수 없습니다.'], [[5], '구간마다 종류를 새로 세면 시간이 모자랍니다.']],
    },
    python: raw`count = {}  # 구간 안의 종류마다 개수
left = best = start = 0
for i, kind in enumerate(a):
    count[kind] = count.get(kind, 0) + 1
    while len(count) > k:
        count[a[left]] -= 1
        if count[a[left]] == 0:
            del count[a[left]]
        left += 1
    if i - left + 1 > best:
        best, start = i - left + 1, left + 1
print(best, start)`,
    c: { top: table('int count[SIZE];  // 구간 안의 개수'), body: raw`static int slots[100000];
int left = 0, kinds = 0, best = 0, start = 0;
for (int i = 0; i < n; i++) {
    slots[i] = find(a[i]);
    if (count[slots[i]]++ == 0) {
        kinds++;
    }
    while (kinds > k) {
        if (--count[slots[left]] == 0) {
            kinds--;
        }
        left++;
    }
    if (i - left + 1 > best) {
        best = i - left + 1;
        start = left + 1;
    }
}
printf("%d %d\n", best, start);` },
    js: raw`const count = new Map(); // 구간 안의 종류마다 개수
let left = 0, best = 0, start = 0;
for (let i = 0; i < n; i++) {
  count.set(a[i], (count.get(a[i]) ?? 0) + 1);
  while (count.size > k) {
    const rest = count.get(a[left]) - 1;
    if (rest === 0) count.delete(a[left]);
    else count.set(a[left], rest);
    left++;
  }
  if (i - left + 1 > best) {
    best = i - left + 1;
    start = left + 1;
  }
}
console.log(best, start);`,
  },
]);
