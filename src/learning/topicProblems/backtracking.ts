import { raw, repeat, topicSet } from './spec';
import { graphSpec } from './graphInput';

/** 세 나라씩 세 무리 · 무리가 다르면 모두 맞닿는다. */
const ninePairs = Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9]).filter(([u, v]) => u < v && u % 3 !== v % 3).map(([u, v]) => `${u + 1} ${v + 1}`);

export default topicSet('algo-backtracking', '백트래킹', [
  {
    id: 'AL-1501', title: '청소 당번을 뽑는 모든 방법', level: '입문', tags: ['조합', '고르고 되돌리기'],
    statement: '1번부터 N번까지의 학생 가운데 M명을 청소 당번으로 뽑습니다. 뽑는 순서는 상관없습니다. 뽑는 방법을 빠짐없이 한 번씩 적으세요.',
    spec: { head: [{ name: 'n', what: '학생 수', low: 1, high: 12, small: [1, 12] }, { name: 'm', what: '뽑는 수', low: 1, high: 'n', small: [1, 4] }] }, shape: 'lines', output: '한 줄에 한 방법씩, 뽑은 번호를 작은 것부터 공백으로 구분해 출력하세요. 첫 번호가 작은 방법부터, 첫 번호가 같으면 다음 번호가 작은 방법부터 적습니다.',
    samples: [['4 2', '1 2\n1 3\n1 4\n2 3\n2 4\n3 4'], ['3 3', '1 2 3']],
    hidden: [
      ['한 명만 뽑는 경우', '11 1', '1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11'],
      ['두 자리 번호가 섞이는 경우', '10 9', '1 2 3 4 5 6 7 8 9\n1 2 3 4 5 6 7 8 10\n1 2 3 4 5 6 7 9 10\n1 2 3 4 5 6 8 9 10\n1 2 3 4 5 7 8 9 10\n1 2 3 4 6 7 8 9 10\n1 2 3 5 6 7 8 9 10\n1 2 4 5 6 7 8 9 10\n1 3 4 5 6 7 8 9 10\n2 3 4 5 6 7 8 9 10'],
      ['학생이 한 명인 경우', '1 1', '1'],
      ['세 명을 뽑는 경우', '5 3', '1 2 3\n1 2 4\n1 2 5\n1 3 4\n1 3 5\n1 4 5\n2 3 4\n2 3 5\n2 4 5\n3 4 5'],
      ['방법이 아주 많은 경우', '12 6', () => { const out: string[] = []; const go = (from: number, chosen: number[]) => { if (chosen.length === 6) out.push(chosen.join(' ')); else for (let v = from; v <= 12; v++) go(v + 1, [...chosen, v]); }; go(1, []); return out.join('\n'); }],
    ],
    guide: {
      hints: ['1번을 뽑았다면 다음에는 몇 번부터 고르면 되나요?', '앞에서 뽑은 번호보다 큰 번호만 고르면 같은 방법이 두 번 나오지 않습니다.', '다음에 고를 수 있는 가장 작은 번호를 함께 넘기는 함수를 만듭니다. M명이 되면 적습니다. 아니면 번호를 하나 넣고 그다음 번호부터 다시 부른 뒤, 돌아오면 넣은 번호를 뺍니다.'],
      method: '하나를 고르고, 나머지를 같은 방법으로 고르고, 돌아와서 고른 것을 되돌립니다. 되돌려야 다음 번호를 넣을 자리가 생깁니다.',
      walk: '1을 뽑고 2, 3, 4를 차례로 붙입니다. 2를 뽑고 3, 4를 붙이고, 끝으로 3과 4를 뽑아 모두 6줄입니다.',
      cost: '답의 수만큼은 꼭 적어야 합니다. 12명에서 6명을 뽑으면 924줄입니다.',
      python: 'append로 넣고 부른 뒤 pop으로 빼는 세 줄이 한 묶음입니다.',
      c: '몇 번째 자리에 넣을지를 함께 넘기면 빼지 않고 덮어써도 됩니다.',
      traps: [[[1, 2], '번호를 글자로 바꾸어 정렬하면 10이 2보다 앞에 옵니다.'], [[3], '뽑을 사람이 한 명뿐이면 한 줄입니다.'], [[4], '순서만 다른 방법을 다시 적지 마세요.'], [[5], '남은 학생이 모자라면 더 들어가지 않는 것이 빠릅니다.']],
    },
    python: raw`chosen = []


def choose(low):  # low번부터 고를 수 있다
    if len(chosen) == m:
        print(*chosen)
        return
    for student in range(low, n + 1):
        chosen.append(student)
        choose(student + 1)
        chosen.pop()  # 되돌린다


choose(1)`,
    c: { top: raw`int chosen[12];

void choose(int n, int m, int count, int low) {  // low번부터 고를 수 있다
    if (count == m) {
        for (int i = 0; i < m; i++) {
            printf("%d%s", chosen[i], i < m - 1 ? " " : "\n");
        }
        return;
    }
    for (int student = low; student <= n; student++) {
        chosen[count] = student;
        choose(n, m, count + 1, student + 1);
    }
}`, body: raw`choose(n, m, 0, 1);` },
    js: raw`const chosen = [], rows = [];

function choose(low) { // low번부터 고를 수 있다
  if (chosen.length === m) {
    rows.push(chosen.join(' '));
    return;
  }
  for (let student = low; student <= n; student++) {
    chosen.push(student);
    choose(student + 1);
    chosen.pop(); // 되돌린다
  }
}

choose(1);
console.log(rows.join('\n'));`,
  },
  {
    id: 'AL-1502', title: '키 차이가 크지 않은 줄', level: '입문', tags: ['순열', '가지 자르기'],
    statement: 'N명이 한 줄로 서서 사진을 찍습니다. 바로 옆에 선 두 사람의 키 차이가 언제나 K 이하여야 합니다. 그렇게 서는 방법은 몇 가지인가요? 키가 같아도 서로 다른 사람이므로 자리를 바꾸면 다른 방법입니다.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 8, small: [1, 6] }, { name: 'k', what: '키 차이의 한도', low: 0, high: 200, small: [0, 6] }], lists: [{ name: 'a', count: 'n', what: '키', low: 1, high: 200, small: [1, 8] }] }, shape: 'one', output: '방법의 수를 출력하세요.',
    samples: [['4 3\n1 6 4 3', '12'], ['1 0\n150', '1']],
    hidden: [
      ['키가 같은 사람이 있는 경우', '3 0\n5 5 5', '6'],
      ['한 명이 동떨어진 경우', '4 2\n1 2 3 9', '0'],
      ['차이가 한도와 꼭 같은 경우', '3 2\n1 3 5', '2'],
      ['누구든 옆에 설 수 있는 경우', '5 200\n1 2 3 4 5', '120'],
      ['사람이 가장 많은 경우', '8 200\n160 171 155 180 166 149 177 163', '40320'],
    ],
    guide: {
      hints: ['첫 자리에 1을 세우면 둘째 자리에 설 수 있는 사람은 누구인가요?', '앞자리부터 한 명씩 세우되, 바로 앞사람과 차이가 크면 그 가지는 더 볼 필요가 없습니다.', '이미 선 사람을 표시합니다. 함수에 바로 앞사람과 선 사람의 수를 넘깁니다. 모두 섰으면 하나를 셉니다. 아니면 서지 않은 사람 가운데 차이가 K 이하인 사람을 표시하고 부른 뒤 표시를 지웁니다.'],
      method: '모든 줄을 만든 뒤 확인하지 않고, 어긋나는 순간 멈춥니다. 앞의 두 사람이 어긋나면 뒤의 모든 순서를 한꺼번에 건너뜁니다.',
      walk: '1과 6만 서로 붙을 수 없습니다. 네 명이 서는 24가지 가운데 둘이 붙은 줄이 반이어서 12가지가 남습니다.',
      cost: '많으면 8명의 모든 순서인 40,320가지를 봅니다.',
      python: '표시한 값을 부른 뒤에 False로 되돌리는 줄을 빠뜨리지 마세요.',
      c: '키의 차이는 stdlib.h의 abs로 구합니다.',
      traps: [[[1], '키가 같아도 다른 사람입니다. 같은 줄로 묶어 세지 마세요.'], [[2], '한 명이라도 설 자리가 없으면 0가지입니다.'], [[3], '차이가 한도와 같으면 옆에 설 수 있습니다.'], [[4, 5], '한 사람을 두 번 세우지 않았는지 보세요.']],
    },
    python: raw`used = [False] * n


def stand(count, last):  # last 다음에 설 사람을 고른다
    if count == n:
        return 1
    ways = 0
    for i in range(n):
        if not used[i] and (count == 0 or abs(a[i] - last) <= k):
            used[i] = True
            ways += stand(count + 1, a[i])
            used[i] = False  # 되돌린다
    return ways


print(stand(0, 0))`,
    c: { top: raw`int used[8];

int stand(int n, int k, int count, int last) {  // last 다음에 설 사람을 고른다
    int ways = 0;
    if (count == n) {
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (!used[i] && (count == 0 || abs(a[i] - last) <= k)) {
            used[i] = 1;
            ways += stand(n, k, count + 1, a[i]);
            used[i] = 0;  // 되돌린다
        }
    }
    return ways;
}`, body: raw`printf("%d\n", stand(n, k, 0, 0));` },
    js: raw`const used = Array(n).fill(false);

function stand(count, last) { // last 다음에 설 사람을 고른다
  if (count === n) return 1;
  let ways = 0;
  for (let i = 0; i < n; i++) {
    if (used[i] || (count > 0 && Math.abs(a[i] - last) > k)) continue;
    used[i] = true;
    ways += stand(count + 1, a[i]);
    used[i] = false; // 되돌린다
  }
  return ways;
}

console.log(stand(0, 0));`,
  },
  {
    id: 'AL-1503', title: '저울 한도에 가장 가깝게', level: '입문', tags: ['부분집합', '넣거나 빼거나'],
    statement: '돌 N개의 무게가 있습니다. 저울에는 K까지 올릴 수 있습니다. 돌을 몇 개 골라 올려 무게의 합이 K를 넘지 않으면서 가장 크게 하세요. 하나도 올리지 않아도 됩니다.',
    spec: { head: [{ name: 'n', what: '돌의 수', low: 1, high: 16, small: [1, 6] }, { name: 'k', what: '저울의 한도', low: 1, high: 100000000, small: [1, 25] }], lists: [{ name: 'a', count: 'n', what: '무게', low: 1, high: 10000000, small: [1, 12] }] }, shape: 'one', output: '무게의 합 가운데 K를 넘지 않는 가장 큰 값을 출력하세요.',
    samples: [['4 10\n7 5 4 2', '9'], ['1 3\n8', '0']],
    hidden: [
      ['가장 무거운 돌을 올리면 손해인 경우', '3 10\n8 5 5', '10'],
      ['모두 올릴 수 있는 경우', '3 100\n10 20 30', '60'],
      ['한도에 딱 맞는 경우', '5 15\n3 9 8 4 6', '15'],
      ['무게가 모두 같은 경우', '4 11\n3 3 3 3', '9'],
      ['돌이 가장 많은 경우', () => '16 50000001\n' + repeat(16, i => 2 ** i * 200), String(65535 * 200)],
    ],
    guide: {
      hints: ['돌 하나마다 할 수 있는 선택은 몇 가지인가요?', '돌을 차례로 보며 올리는 경우와 올리지 않는 경우를 모두 해 보세요. 한도를 넘으면 그만둡니다.', '몇 번째 돌인지와 지금까지의 합을 넘기는 함수를 만듭니다. 돌을 다 봤으면 합을 돌려줍니다. 올리지 않은 결과와, 올려도 한도 안이면 올린 결과 가운데 큰 쪽을 돌려줍니다.'],
      method: '선택이 두 갈래로 갈라지는 나무를 끝까지 내려갔다가 돌아옵니다. 한도를 넘은 가지는 내려가지 않으므로 볼 것이 줄어듭니다.',
      walk: '5와 4를 올리면 9이고 7과 2를 올려도 9입니다. 10을 만드는 방법은 없습니다.',
      cost: '돌마다 두 갈래이므로 많으면 2를 N번 곱한 만큼입니다.',
      python: '합을 인자로 넘기면 되돌릴 것이 없습니다. 부른 쪽의 값은 바뀌지 않기 때문입니다.',
      c: '합이 1억 6천만을 넘지 않으므로 int로 충분합니다.',
      traps: [[[1, 3], '무거운 것부터 들어가는 대로 올리는 방법은 맞지 않습니다.'], [[2], '모두 올려도 한도가 남을 수 있습니다.'], [[4], '무게가 같은 돌도 서로 다른 돌이므로 여러 개 올릴 수 있습니다.'], [[5], '한도가 커서 한도마다 표를 만드는 방법은 알맞지 않습니다.']],
    },
    python: raw`def load(i, total):  # i번째 돌부터 고른다
    if i == n:
        return total
    best = load(i + 1, total)  # 올리지 않는다
    if total + a[i] <= k:
        best = max(best, load(i + 1, total + a[i]))
    return best


print(load(0, 0))`,
    c: { top: raw`int load(int n, int k, int i, int total) {  // i번째 돌부터 고른다
    if (i == n) {
        return total;
    }
    int best = load(n, k, i + 1, total);  // 올리지 않는다
    if (total + a[i] <= k) {
        int with = load(n, k, i + 1, total + a[i]);
        best = with > best ? with : best;
    }
    return best;
}`, body: raw`printf("%d\n", load(n, k, 0, 0));` },
    js: raw`function load(i, total) { // i번째 돌부터 고른다
  if (i === n) return total;
  const skip = load(i + 1, total); // 올리지 않는다
  return total + a[i] <= k ? Math.max(skip, load(i + 1, total + a[i])) : skip;
}

console.log(load(0, 0));`,
  },
  {
    id: 'AL-1504', title: '구멍 난 판의 퀸', level: '기초', tags: ['N퀸', '놓을 수 없는 칸'],
    statement: 'N×N 크기의 체스판에 퀸 N개를 놓으려고 합니다. 두 퀸이 같은 가로줄, 같은 세로줄, 같은 대각선에 있으면 안 됩니다. 칸이 0이면 퀸을 놓을 수 있고 1이면 구멍이라 놓을 수 없습니다. 퀸은 구멍 너머로도 공격합니다. 놓는 방법은 몇 가지인가요?',
    spec: { head: [{ name: 'n', what: '판의 크기', low: 1, high: 8, small: [1, 6] }], lists: [{ name: 'land', count: 'n', width: 'n', what: '칸', low: 0, high: 1 }], extra: { fix: ({ lists }, { chance, int }) => { const holes = int(0, 3) / 20; lists.land = lists.land.map(row => row.map(() => chance(holes) ? 1 : 0)); } } }, shape: 'one', output: '방법의 수를 출력하세요.',
    samples: [['4\n0 0 0 0\n0 0 0 0\n0 0 0 0\n0 0 0 0', '2'], ['1\n1', '0']],
    hidden: [
      ['구멍이 방법 하나를 막는 경우', '4\n0 1 0 0\n0 0 0 0\n0 0 0 0\n0 0 0 0', '1'],
      ['판이 작아 놓을 수 없는 경우', '3\n0 0 0\n0 0 0\n0 0 0', '0'],
      ['떨어진 줄의 대각선을 보아야 하는 경우', () => '5\n' + repeat(5, () => '0 0 0 0 0', '\n'), '10'],
      ['한 줄이 모두 구멍인 경우', '4\n0 0 0 0\n1 1 1 1\n0 0 0 0\n0 0 0 0', '0'],
      ['판이 가장 큰 경우', () => '8\n' + repeat(8, () => '0 0 0 0 0 0 0 0', '\n'), '92'],
    ],
    guide: {
      hints: ['가로줄마다 퀸을 몇 개 놓게 되나요?', '윗줄부터 한 줄에 하나씩 놓습니다. 놓기 전에 위의 모든 퀸과 부딪치는지 확인하세요.', '줄마다 퀸을 놓은 칸을 적어 둡니다. 새 칸이 구멍이 아니고, 위의 모든 퀸과 칸이 다르며, 칸의 차이가 줄의 차이와 다르면 놓습니다. 다음 줄을 부르고, 돌아오면 다른 칸을 해 봅니다.'],
      method: '한 줄에 하나씩만 놓으므로 가로줄은 저절로 지켜집니다. 대각선은 줄의 차이와 칸의 차이가 같은지로 알 수 있습니다.',
      walk: '첫 줄의 둘째 칸이나 셋째 칸에 놓을 때만 끝까지 갈 수 있어 2가지입니다.',
      cost: '부딪치는 칸에서 바로 돌아서므로 8줄이어도 금방 끝납니다.',
      python: '세로줄과 두 방향의 대각선을 집합 세 개로 표시하면 확인이 한 번에 됩니다.',
      c: '줄마다 놓은 칸을 배열에 적고 위의 줄을 모두 훑어 확인하세요.',
      traps: [[[1, 4], '구멍에는 놓을 수 없습니다. 하지만 구멍이 공격을 막아 주지는 않습니다.'], [[2], '작은 판에서는 방법이 없을 수 있습니다.'], [[3], '바로 윗줄만 보면 안 됩니다. 위의 모든 줄을 확인하세요.'], [[5], '모든 자리를 다 놓아 본 뒤 확인하면 끝나지 않습니다.']],
    },
    python: raw`queens = []  # 줄마다 퀸을 놓은 칸


def place(row):
    if row == n:
        return 1
    ways = 0
    for col in range(n):
        safe = all(col != old and abs(col - old) != row - i for i, old in enumerate(queens))
        if land[row][col] == 0 and safe:
            queens.append(col)
            ways += place(row + 1)
            queens.pop()
    return ways


print(place(0))`,
    c: { top: raw`int queens[8];  // 줄마다 퀸을 놓은 칸

int safe(int row, int col) {
    for (int i = 0; i < row; i++) {
        if (queens[i] == col || abs(queens[i] - col) == row - i) {
            return 0;
        }
    }
    return land[row][col] == 0;
}

int place(int n, int row) {
    int ways = 0;
    if (row == n) {
        return 1;
    }
    for (int col = 0; col < n; col++) {
        if (safe(row, col)) {
            queens[row] = col;
            ways += place(n, row + 1);
        }
    }
    return ways;
}`, body: raw`printf("%d\n", place(n, 0));` },
    js: raw`const queens = []; // 줄마다 퀸을 놓은 칸

function place(row) {
  if (row === n) return 1;
  let ways = 0;
  for (let col = 0; col < n; col++) {
    const safe = queens.every((old, i) => col !== old && Math.abs(col - old) !== row - i);
    if (land[row][col] !== 0 || !safe) continue;
    queens.push(col);
    ways += place(row + 1);
    queens.pop(); // 되돌린다
  }
  return ways;
}

console.log(place(0));`,
  },
  {
    id: 'AL-1505', title: '글자 조각으로 만든 사전', level: '기초', tags: ['겹치지 않는 순열', '사전 순서'],
    statement: '글자가 하나씩 적힌 조각을 모두 한 번씩 써서 낱말을 만듭니다. 만들 수 있는 서로 다른 낱말을 사전 순서로 늘어놓았을 때 K번째 낱말을 구하세요. 같은 글자의 조각끼리 자리를 바꾼 것은 같은 낱말입니다.',
    spec: { texts: [{ name: 's', what: '조각의 글자', max: 8, chars: 'a-z', pool: 'aabc', of: '영어 소문자' }], head: [{ name: 'k', what: '찾는 순서', low: 1, high: 40320, small: [1, 14] }] }, shape: 'one', output: 'K번째 낱말을 출력하세요. 낱말이 K개보다 적으면 0을 출력하세요.',
    samples: [['cab\n4', 'bca'], ['ab\n3', '0']],
    hidden: [
      ['같은 글자가 있는 경우', 'aab\n2', 'aba'],
      ['같은 글자 때문에 낱말이 모자라는 경우', 'aab\n4', '0'],
      ['모두 같은 글자인 경우', 'zzzz\n1', 'zzzz'],
      ['마지막 낱말인 경우', 'abcd\n24', 'dcba'],
      ['낱말이 가장 많은 경우', 'hgfedcba\n40320', 'hgfedcba'],
    ],
    guide: {
      hints: ['a 조각이 두 개 있을 때 첫 글자로 a를 고르는 것은 몇 번 해 보아야 하나요?', '같은 자리에서 같은 글자를 두 번 고르지 않으면 같은 낱말이 나오지 않습니다.', '글자를 정렬하고 앞자리부터 하나씩 고릅니다. 자리마다 이미 해 본 글자는 건너뜁니다. 낱말 하나가 완성될 때마다 세다가 K번째가 되면 그 낱말을 남기고 멈춥니다.'],
      method: '작은 글자부터 고르면 완성되는 순서가 곧 사전 순서입니다. 나중에 정렬하거나 겹친 것을 지울 필요가 없습니다.',
      walk: 'abc, acb, bac 다음이 bca입니다. 그래서 4번째는 bca입니다.',
      cost: '많으면 8글자의 모든 순서인 40,320개를 만듭니다.',
      python: '남은 글자를 set으로 바꾸어 sorted로 훑으면 자리마다 한 번씩만 고릅니다.',
      c: '글자마다 남은 개수를 세어 두면 같은 글자를 저절로 한 번만 고르게 됩니다.',
      traps: [[[1, 2], '조각의 순서를 모두 세면 같은 낱말을 여러 번 세게 됩니다.'], [[3], '모두 같으면 낱말은 하나뿐입니다.'], [[4], '마지막 낱말까지 세었는지 확인하세요.'], [[5], '낱말을 모두 담아 두지 않고 세기만 해도 됩니다.']],
    },
    python: raw`count = 0
answer = '0'


def build(word, rest):
    global count, answer
    if not rest:
        count += 1
        if count == k:
            answer = word
        return
    for letter in sorted(set(rest)):  # 같은 글자는 한 번만
        if count < k:
            build(word + letter, rest.replace(letter, '', 1))


build('', s)
print(answer)`,
    c: { top: raw`int amount[26];  // 글자마다 남은 조각 수
char word[9];
int count = 0;

int build(int k, int size, int at) {  // K번째를 완성하면 1
    if (at == size) {
        return ++count == k;
    }
    for (int letter = 0; letter < 26; letter++) {
        if (amount[letter] > 0) {
            amount[letter]--;
            word[at] = (char)('a' + letter);
            if (build(k, size, at + 1)) {
                return 1;
            }
            amount[letter]++;  // 되돌린다
        }
    }
    return 0;
}`, body: raw`int size = 0;
while (s[size]) {
    amount[s[size] - 'a']++;
    size++;
}
printf("%s\n", build(k, size, 0) ? word : "0");` },
    js: raw`const letters = [...s].sort();
const used = letters.map(() => false);
let count = 0, answer = '0';

function build(word) {
  if (word.length === letters.length) {
    count++;
    if (count === k) answer = word;
    return;
  }
  let before = ''; // 이 자리에 방금 써 본 글자
  for (let i = 0; i < letters.length && count < k; i++) {
    if (used[i] || letters[i] === before) continue; // 같은 글자는 한 번만
    before = letters[i];
    used[i] = true;
    build(word + letters[i]);
    used[i] = false; // 되돌린다
  }
}

build('');
console.log(answer);`,
  },
  {
    id: 'AL-1506', title: '모든 방을 한 번씩 순찰하기', level: '기초', tags: ['격자 탐색', '모두 지나기'],
    statement: '박물관을 칸으로 나누어 방은 0, 잠긴 곳은 1로 적었습니다. 경비원이 첫 줄 첫 칸에서 떠나 위, 아래, 왼쪽, 오른쪽의 방으로 한 칸씩 움직입니다. 모든 방을 꼭 한 번씩 지나 마지막 줄 마지막 칸에서 끝내는 길은 몇 가지인가요?',
    spec: { head: [{ name: 'r', what: '줄 수', low: 1, high: 5, small: [1, 4] }, { name: 'c', what: '칸 수', low: 1, high: 5, small: [1, 4] }], lists: [{ name: 'land', count: 'r', width: 'c', what: '칸', low: 0, high: 1 }],
      extra: { note: '첫 줄 첫 칸과 마지막 줄 마지막 칸은 언제나 0입니다.', check: ({ lists: { land } }) => land[0][0] === 0 && land.at(-1)!.at(-1) === 0,
        fix: ({ head: { r, c }, lists }, { int, chance }) => { // 돌아다닌 칸만 남긴다
          for (let tries = 0; tries < 40; tries++) {
            const seen = [0]; let at = 0;
            while (at !== r * c - 1) { const near = [at - c, at + c, ...(at % c ? [at - 1] : []), ...(at % c < c - 1 ? [at + 1] : [])].filter(v => v >= 0 && v < r * c && !seen.includes(v)); if (!near.length) break; at = near[int(0, near.length - 1)]; seen.push(at); }
            const keep = chance(0.2);
            lists.land = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => keep || seen.includes(i * c + j) || i * c + j === r * c - 1 ? 0 : 1));
            if (at === r * c - 1) break;
          }
        } } }, shape: 'one', output: '길의 수를 출력하세요.',
    samples: [['3 3\n0 0 0\n0 0 0\n0 0 0', '2'], ['2 2\n0 1\n1 0', '0']],
    hidden: [
      ['잠긴 곳이 있는 경우', '4 4\n0 0 0 0\n0 0 1 0\n0 0 0 0\n0 0 0 0', '4'],
      ['방이 하나뿐인 경우', '1 1\n0', '1'],
      ['한 줄로 이어진 경우', '1 5\n0 0 0 0 0', '1'],
      ['도착하는 방을 먼저 지나게 되는 경우', '2 2\n0 0\n0 0', '0'],
      ['방이 가장 많은 경우', () => '5 5\n' + repeat(5, () => '0 0 0 0 0', '\n'), '104'],
    ],
    guide: {
      hints: ['마지막 칸에 닿았을 때 아직 지나지 않은 방이 있으면 그 길은 답인가요?', '지나온 방의 수를 함께 세세요. 마지막 칸에 닿은 때 그 수가 모든 방의 수와 같아야 합니다.', '먼저 방의 수를 셉니다. 지금 방을 표시하고 네 방향의 방 가운데 표시되지 않은 곳으로 들어갑니다. 마지막 칸이면 남은 방이 없는지 보고 하나를 셉니다. 돌아올 때 표시를 지웁니다.'],
      method: '너비 우선 탐색과 달리 표시를 지우며 돌아와야 합니다. 같은 방을 다른 순서로 지나는 길도 세어야 하기 때문입니다.',
      walk: '가로로 왔다 갔다 하는 길과 세로로 오르내리는 길로 2가지입니다.',
      cost: '칸이 25개뿐이고 지나온 방으로는 갈 수 없어 볼 길이 많지 않습니다.',
      python: '방을 지날 때 칸을 1로 바꾸었다가 돌아오며 0으로 바꾸면 표시가 따로 필요 없습니다.',
      c: '남은 방의 수를 인자로 넘기면 저절로 되돌아갑니다.',
      traps: [[[1], '잠긴 곳은 세지 않습니다. 방의 수만 세어 견주세요.'], [[2], '떠나는 방이 도착하는 방이면 움직이지 않는 길 하나가 있습니다.'], [[3, 4], '마지막 칸에 너무 일찍 닿으면 답이 아닙니다.'], [[5], '표시를 지우지 않으면 길을 하나밖에 찾지 못합니다.']],
    },
    python: raw`def walk(i, j, left):  # left는 아직 지나지 않은 방의 수
    if (i, j) == (r - 1, c - 1):
        return 1 if left == 0 else 0
    ways = 0
    land[i][j] = 1
    for x, y in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
        if 0 <= x < r and 0 <= y < c and land[x][y] == 0:
            ways += walk(x, y, left - 1)
    land[i][j] = 0  # 되돌린다
    return ways


rooms = sum(row.count(0) for row in land)
print(walk(0, 0, rooms - 1))`,
    c: { top: raw`int walk(int r, int c, int i, int j, int left) {  // left는 아직 지나지 않은 방의 수
    static const int down[4] = {-1, 1, 0, 0}, right[4] = {0, 0, -1, 1};
    int ways = 0;
    if (i == r - 1 && j == c - 1) {
        return left == 0;
    }
    land[i][j] = 1;
    for (int d = 0; d < 4; d++) {
        int x = i + down[d], y = j + right[d];
        if (x >= 0 && x < r && y >= 0 && y < c && land[x][y] == 0) {
            ways += walk(r, c, x, y, left - 1);
        }
    }
    land[i][j] = 0;  // 되돌린다
    return ways;
}`, body: raw`int rooms = 0;
for (int i = 0; i < r; i++) {
    for (int j = 0; j < c; j++) {
        rooms += land[i][j] == 0;
    }
}
printf("%d\n", walk(r, c, 0, 0, rooms - 1));` },
    js: raw`function walk(i, j, left) { // left는 아직 지나지 않은 방의 수
  if (i === r - 1 && j === c - 1) return left === 0 ? 1 : 0;
  let ways = 0;
  land[i][j] = 1;
  for (const [x, y] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
    if (land[x]?.[y] === 0) ways += walk(x, y, left - 1); // 판 밖이면 undefined다
  }
  land[i][j] = 0; // 되돌린다
  return ways;
}

const rooms = land.flat().filter(cell => cell === 0).length;
console.log(walk(0, 0, rooms - 1));`,
  },
  {
    id: 'AL-1507', title: '실력이 비슷한 두 편', level: '기초', tags: ['반씩 나누기', '조합'],
    statement: 'N명을 인원이 똑같은 두 편으로 나누어 줄다리기를 합니다. 편의 힘은 그 편에 있는 사람들의 힘을 모두 더한 값입니다. 두 편의 힘의 차이를 가장 작게 하세요.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 2, high: 16, small: [2, 8] }], lists: [{ name: 'a', count: 'n', what: '힘', low: 1, high: 1000, small: [1, 12] }], extra: { note: '사람 수는 짝수입니다.', check: ({ head }) => head.n % 2 === 0, fix: ({ head, lists }, { int }) => { if (head.n % 2) { head.n++; lists.a[0].push(int(1, 12)); } } } }, shape: 'one', output: '힘의 차이 가운데 가장 작은 값을 출력하세요.',
    samples: [['4\n1 9 4 6', '0'], ['2\n3 10', '7']],
    hidden: [
      ['인원을 맞추면 차이가 남는 경우', '4\n1 1 1 9', '8'],
      ['번갈아 나누면 손해인 경우', '6\n1 2 3 4 5 9', '0'],
      ['힘이 모두 같은 경우', '6\n5 5 5 5 5 5', '0'],
      ['한 명이 아주 센 경우', '6\n20 1 2 3 4 5', '11'],
      ['사람이 가장 많은 경우', () => '16\n' + repeat(16, i => 1 + i * i), '0'],
    ],
    guide: {
      hints: ['첫 번째 사람은 어느 편에 넣어도 되나요?', '한 편에 들어갈 사람만 고르면 나머지는 저절로 다른 편이 됩니다. 인원이 반이 되면 멈추세요.', '차례로 한 사람씩 첫째 편에 넣거나 둘째 편에 넣습니다. 어느 편이든 반을 넘으면 들어가지 않습니다. 모두 나누면 차이를 구해 가장 작은 값과 견줍니다.'],
      method: '두 편의 이름을 바꾸면 같은 나누기이므로 첫 사람을 한쪽에 고정해도 됩니다. 볼 것이 반으로 줍니다.',
      walk: '1과 9, 4와 6으로 나누면 두 편 모두 10이어서 차이가 0입니다.',
      cost: '16명에서 8명을 고르는 12,870가지를 보면 됩니다.',
      python: '두 편의 힘의 차이 하나만 들고 다니면 계산이 간단합니다.',
      c: '첫째 편의 인원과 차이를 인자로 넘기면 되돌릴 것이 없습니다.',
      traps: [[[1], '힘만 맞추어 인원을 다르게 나누면 안 됩니다.'], [[2, 4], '센 순서대로 번갈아 나누는 방법은 가장 좋다는 보장이 없습니다.'], [[3], '모두 같으면 차이가 없습니다.'], [[5], '인원이 반을 넘은 가지에는 들어가지 마세요.']],
    },
    python: raw`half = n // 2


def split(i, count, gap):  # count는 첫째 편의 인원
    if i == n:
        return abs(gap)
    best = 10**9
    if count < half:
        best = split(i + 1, count + 1, gap + a[i])
    if i - count < half:
        best = min(best, split(i + 1, count, gap - a[i]))
    return best


print(split(1, 1, a[0]))`,
    c: { top: raw`int split(int n, int i, int count, int gap) {  // count는 첫째 편의 인원
    int best = 1000000000;
    if (i == n) {
        return abs(gap);
    }
    if (count < n / 2) {
        best = split(n, i + 1, count + 1, gap + a[i]);
    }
    if (i - count < n / 2) {
        int other = split(n, i + 1, count, gap - a[i]);
        best = other < best ? other : best;
    }
    return best;
}`, body: raw`printf("%d\n", split(n, 1, 1, a[0]));` },
    js: raw`const half = n / 2;

function split(i, count, gap) { // count는 첫째 편의 인원
  if (i === n) return Math.abs(gap);
  let best = Infinity;
  if (count < half) best = split(i + 1, count + 1, gap + a[i]);
  if (i - count < half) best = Math.min(best, split(i + 1, count, gap - a[i]));
  return best;
}

console.log(split(1, 1, a[0]));`,
  },
  {
    id: 'AL-1508', title: '지도에 필요한 물감 수', level: '중급', tags: ['그래프 색칠', '새 색을 아끼기'],
    statement: '맞닿은 두 나라는 서로 다른 색으로 칠해야 합니다. 맞닿지 않은 나라는 같은 색이어도 됩니다. 모든 나라를 칠하려면 색이 적어도 몇 가지 필요한가요?',
    spec: graphSpec({ node: '나라의', edge: '국경', n: 9, m: 36, ends: ['한 나라', '다른 나라'], fix: ({ lists }, { int, chance }) => { if (!chance(0.7)) return; const side = int(1, 126); lists.edges = lists.edges.filter(([u, v]) => (side >> (u - 1) & 1) !== (side >> (v - 1) & 1)); } }), shape: 'one', output: '색의 가장 적은 수를 출력하세요.',
    samples: [['4 5\n1 2\n1 3\n2 3\n2 4\n3 4', '3'], ['3 0', '1']],
    hidden: [
      ['차례로 칠하면 색을 더 쓰는 경우', '4 3\n1 3\n3 4\n4 2', '2'],
      ['홀수로 둥글게 맞닿은 경우', '5 5\n1 2\n2 3\n3 4\n4 5\n5 1', '3'],
      ['모두 서로 맞닿은 경우', '4 6\n1 2\n1 3\n1 4\n2 3\n2 4\n3 4', '4'],
      ['짝수로 둥글게 맞닿은 경우', '6 6\n1 4\n4 2\n2 5\n5 3\n3 6\n6 1', '2'],
      ['나라가 가장 많은 경우', () => '9 27\n' + ninePairs.join('\n'), '3'],
    ],
    guide: {
      hints: ['첫 나라는 어떤 색으로 칠해도 되나요? 둘째 나라가 해 볼 색은 몇 가지인가요?', '나라마다 지금까지 쓴 색 가운데 하나를 고르거나 새 색을 하나 꺼냅니다. 새 색은 어느 것이든 같으므로 한 번만 해 봅니다.', '1번부터 차례로 칠합니다. 이미 쓴 색 가운데 맞닿은 나라와 다른 색을 하나씩 해 보고, 새 색도 해 봅니다. 쓴 색의 수가 지금까지의 답과 같거나 많아지면 그만둡니다.'],
      method: '색의 이름만 바꾼 방법을 다시 보지 않는 것이 요령입니다. 또 이미 찾은 답보다 나아질 수 없는 가지는 잘라 냅니다.',
      walk: '1, 2, 3번은 서로 맞닿아 색이 3가지 필요합니다. 4번은 1번과 같은 색이면 됩니다.',
      cost: '9개를 무리로 나누는 방법은 21,147가지이고, 맞닿음 때문에 훨씬 적게 봅니다.',
      python: '색을 담은 리스트의 길이가 곧 칠한 나라의 수가 되게 하면 간단합니다.',
      c: '맞닿음을 가로세로 9칸의 표로 만들어 두면 확인이 쉽습니다.',
      traps: [[[1, 4], '번호 순서로 쓸 수 있는 가장 앞의 색만 고르면 색을 더 쓸 수 있습니다. 다른 색도 해 보세요.'], [[2], '맞닿은 나라가 두 곳씩이어도 두 색으로 안 될 수 있습니다.'], [[3], '모두 맞닿으면 나라마다 색이 다릅니다.'], [[5], '색의 이름만 다른 방법까지 모두 보면 오래 걸립니다.']],
    },
    python: raw`near = [set() for _ in range(n)]
for u, v in edges:
    near[u - 1].add(v - 1)
    near[v - 1].add(u - 1)
colors = []
best = n


def paint(used):  # used는 지금까지 쓴 색의 수
    global best
    if used >= best:
        return  # 더 나아질 수 없다
    if len(colors) == n:
        best = used
        return
    banned = {colors[v] for v in near[len(colors)] if v < len(colors)}
    for color in range(used + 1):  # 쓴 색과 새 색 하나
        if color not in banned:
            colors.append(color)
            paint(max(used, color + 1))
            colors.pop()


paint(0)
print(best)`,
    c: { top: raw`int near[9][9], colors[9], best;

int allowed(int land, int color) {
    for (int other = 0; other < land; other++) {
        if (near[land][other] && colors[other] == color) {
            return 0;
        }
    }
    return 1;
}

void paint(int n, int land, int used) {  // used는 지금까지 쓴 색의 수
    if (used >= best) {
        return;  // 더 나아질 수 없다
    }
    if (land == n) {
        best = used;
        return;
    }
    for (int color = 0; color <= used; color++) {  // 쓴 색과 새 색 하나
        if (allowed(land, color)) {
            colors[land] = color;
            paint(n, land + 1, color == used ? used + 1 : used);
        }
    }
}`, body: raw`for (int i = 0; i < m; i++) {
    int u = edges[i][0] - 1, v = edges[i][1] - 1;
    near[u][v] = near[v][u] = 1;
}
best = n;
paint(n, 0, 0);
printf("%d\n", best);` },
    js: raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v] of edges) {
  near[u].push(v);
  near[v].push(u);
}
const colors = Array(n + 1).fill(0); // 0은 아직 칠하지 않은 나라
let best = n;

function paint(country, used) { // used는 지금까지 쓴 색의 수
  if (used >= best) return; // 더 나아질 수 없다
  if (country > n) {
    best = used;
    return;
  }
  for (let color = 1; color <= used + 1; color++) { // 쓴 색과 새 색 하나
    if (near[country].some(other => colors[other] === color)) continue;
    colors[country] = color;
    paint(country + 1, Math.max(used, color));
    colors[country] = 0; // 되돌린다
  }
}

paint(1, 0);
console.log(best);`,
  },
  {
    id: 'AL-1509', title: '모든 가게를 들르는 배달', level: '중급', tags: ['외판원 순회', '비용으로 자르기'],
    statement: '배달 기사가 1번 가게에서 떠나 다른 모든 가게를 꼭 한 번씩 들르고 1번 가게로 돌아옵니다. 가게에서 가게로 가는 비용이 표로 주어집니다. i번째 줄의 j번째 칸은 i번 가게에서 j번 가게로 가는 비용이고, 오는 비용은 다를 수 있습니다. 드는 비용의 합을 가장 작게 하세요.',
    spec: { head: [{ name: 'n', what: '가게 수', low: 1, high: 8, small: [1, 5] }], lists: [{ name: 'costs', count: 'n', width: 'n', what: '비용', low: 0, high: 1000, small: [1, 9] }], extra: { note: '자기 가게로 가는 칸만 0이고, 다른 칸은 1 이상입니다.', check: ({ lists: { costs } }) => costs.every((row, i) => row.every((v, j) => i === j ? v === 0 : v > 0)), fix: ({ lists: { costs } }) => { costs.forEach((row, i) => { row[i] = 0; }); } } }, shape: 'one', output: '비용의 합 가운데 가장 작은 값을 출력하세요.',
    samples: [['4\n0 2 9 5\n3 0 4 8\n7 6 0 3\n4 9 5 0', '13'], ['1\n0', '0']],
    hidden: [
      ['가까운 가게부터 가면 손해인 경우', '4\n0 1 2 9\n9 0 1 9\n2 9 0 90\n1 3 1 0', '13'],
      ['가게가 두 곳인 경우', '2\n0 4\n7 0', '11'],
      ['가는 비용과 오는 비용이 아주 다른 경우', '3\n0 90 1\n1 0 90\n90 1 0', '3'],
      ['비용이 모두 같은 경우', '5\n0 6 6 6 6\n6 0 6 6 6\n6 6 0 6 6\n6 6 6 0 6\n6 6 6 6 0', '30'],
      ['가게가 가장 많은 경우', () => '8\n' + repeat(8, i => repeat(8, j => i === j ? 0 : (i + 1) % 8 === j ? 1 : 1000), '\n'), '8'],
    ],
    guide: {
      hints: ['1번에서 가장 싼 곳부터 가면 마지막에 돌아오는 비용은 어떻게 되나요?', '들르는 순서를 모두 해 보되, 지금까지 든 비용이 이미 찾은 답 이상이면 그만두세요.', '들른 가게를 표시하고, 지금 가게와 들른 수와 비용을 넘깁니다. 모두 들렀으면 1번으로 돌아가는 비용을 더해 견줍니다. 아니면 들르지 않은 가게마다 들어갔다가 표시를 지웁니다.'],
      method: '비용이 음수가 아니므로 지금까지의 비용이 답 이상이면 더 가 보아도 소용없습니다. 이렇게 자르면 좋은 답을 일찍 찾을수록 빨라집니다.',
      walk: '1, 2, 3, 4번을 거쳐 돌아오면 2와 4와 3과 4를 더해 13입니다.',
      cost: '많으면 나머지 7곳의 모든 순서인 5,040가지를 봅니다.',
      python: '가장 작은 값을 함수 밖에 두려면 global로 적어야 바꿀 수 있습니다.',
      c: '가장 작은 값을 전역 변수에 두면 모든 함수가 함께 씁니다.',
      traps: [[[1], '가장 싼 곳을 먼저 고르는 방법은 맞지 않습니다. 돌아오는 비용도 잊지 마세요.'], [[2, 3], '줄은 떠나는 가게, 칸은 도착하는 가게입니다. 거꾸로 읽지 마세요.'], [[4], '어떤 순서로 가도 같은 경우입니다.'], [[5], '들른 표시를 지우지 않으면 순서를 하나만 보게 됩니다.']],
    },
    python: raw`best = 10**9
visited = [False] * n


def deliver(shop, count, cost):
    global best
    if cost >= best:
        return  # 더 나아질 수 없다
    if count == n:
        best = min(best, cost + costs[shop][0])
        return
    for other in range(1, n):
        if not visited[other]:
            visited[other] = True
            deliver(other, count + 1, cost + costs[shop][other])
            visited[other] = False  # 되돌린다


deliver(0, 1, 0)
print(best)`,
    c: { top: raw`int best = 1000000000, visited[8];

void deliver(int n, int shop, int count, int cost) {
    if (cost >= best) {
        return;  // 더 나아질 수 없다
    }
    if (count == n) {
        if (cost + costs[shop][0] < best) {
            best = cost + costs[shop][0];
        }
        return;
    }
    for (int other = 1; other < n; other++) {
        if (!visited[other]) {
            visited[other] = 1;
            deliver(n, other, count + 1, cost + costs[shop][other]);
            visited[other] = 0;  // 되돌린다
        }
    }
}`, body: raw`deliver(n, 0, 1, 0);
printf("%d\n", best);` },
    js: raw`const visited = Array(n).fill(false);
let best = Infinity;

function deliver(shop, count, cost) {
  if (cost >= best) return; // 더 나아질 수 없다
  if (count === n) {
    best = Math.min(best, cost + costs[shop][0]);
    return;
  }
  for (let other = 1; other < n; other++) {
    if (visited[other]) continue;
    visited[other] = true;
    deliver(other, count + 1, cost + costs[shop][other]);
    visited[other] = false; // 되돌린다
  }
}

deliver(0, 1, 0);
console.log(best);`,
  },
  {
    id: 'AL-1510', title: '수 사이에 기호 세 가지', level: '중급', tags: ['식 만들기', '곱셈 먼저'],
    statement: '한 줄로 적힌 수 N개의 순서는 그대로 두고, 이웃한 두 수 사이마다 더하기, 빼기, 곱하기 가운데 하나를 넣어 식을 만듭니다. 곱하기를 먼저 계산합니다. 계산한 값이 K가 되게 기호를 넣는 방법은 몇 가지인가요?',
    spec: { head: [{ name: 'n', what: '수의 개수', low: 1, high: 9, small: [1, 6] }, { name: 'k', what: '만들 값', low: -1000, high: 1000, small: [-6, 20] }], lists: [{ name: 'a', count: 'n', what: '수', low: 0, high: 9, small: [0, 5] }],
      extra: { fix: ({ head, lists }, { int, chance }) => { if (!chance(0.8)) return; const [row] = lists.a; let total = 0, term = row[0]; for (const v of row.slice(1)) { const pick = int(0, 2); if (pick === 2) term *= v; else { total += term; term = pick ? -v : v; } } if (Math.abs(total + term) <= 1000) head.k = total + term; } } }, shape: 'one', output: '방법의 수를 출력하세요.',
    samples: [['3 6\n1 2 3', '2'], ['1 5\n4', '0']],
    hidden: [
      ['곱하기가 뒤에 오는 경우', '3 7\n1 2 3', '1'],
      ['0이 있는 경우', '3 0\n0 0 0', '9'],
      ['만들 값이 음수인 경우', '3 -5\n1 2 3', '1'],
      ['빼기 뒤에 곱하기가 이어지는 경우', '4 -14\n2 2 2 4', '1'],
      ['수가 가장 많은 경우', '9 1\n1 1 1 1 1 1 1 1 1', '1107'],
    ],
    guide: {
      hints: ['1과 2 사이가 더하기, 2와 3 사이가 곱하기라면 2는 언제 더해야 하나요?', '마지막 덩어리를 바로 더하지 말고 따로 들고 가세요. 곱하기가 오면 그 덩어리에만 곱합니다.', '끝난 덩어리들의 합과 지금 덩어리를 넘깁니다. 더하기와 빼기면 지금 덩어리를 합에 넣고, 부호를 붙인 새 수를 덩어리로 삼습니다. 곱하기면 지금 덩어리에 곱합니다. 수를 다 쓰면 둘을 더해 K와 견줍니다.'],
      method: '빼기는 음수를 더하는 것과 같으므로 덩어리에 부호를 담아 둡니다. 그러면 뒤에 곱하기가 이어져도 계산이 맞습니다.',
      walk: '1과 2와 3을 모두 더하거나 모두 곱하면 6이어서 2가지입니다.',
      cost: '사이마다 세 갈래이고 사이가 8곳이면 6,561가지입니다.',
      python: '식을 글자로 만들어 계산하게 할 수도 있지만 두 수만 넘기는 것이 훨씬 빠릅니다.',
      c: '9를 아홉 번 곱해도 4억을 넘지 않으므로 int로 충분합니다.',
      traps: [[[1, 4], '앞에서부터 차례로 계산하면 틀립니다. 곱하기가 먼저입니다.'], [[2], '값이 같아도 기호가 다르면 다른 방법입니다.'], [[3], '빼기로 음수를 만들 수 있습니다.'], [[5], '곱한 값이 K보다 커져도 뒤에서 줄어들 수 있으니 함부로 멈추지 마세요.']],
    },
    python: raw`def build(i, total, term):  # term은 아직 더하지 않은 마지막 덩어리
    if i == n:
        return 1 if total + term == k else 0
    plus = build(i + 1, total + term, a[i])
    minus = build(i + 1, total + term, -a[i])
    times = build(i + 1, total, term * a[i])
    return plus + minus + times


print(build(1, 0, a[0]))`,
    c: { top: raw`int build(int n, int k, int i, int total, int term) {  // term은 아직 더하지 않은 마지막 덩어리
    if (i == n) {
        return total + term == k;
    }
    return build(n, k, i + 1, total + term, a[i])
        + build(n, k, i + 1, total + term, -a[i])
        + build(n, k, i + 1, total, term * a[i]);
}`, body: raw`printf("%d\n", build(n, k, 1, 0, a[0]));` },
    js: raw`function build(i, total, term) { // term은 아직 더하지 않은 마지막 덩어리
  if (i === n) return total + term === k ? 1 : 0;
  const plus = build(i + 1, total + term, a[i]);
  const minus = build(i + 1, total + term, -a[i]);
  const times = build(i + 1, total, term * a[i]);
  return plus + minus + times;
}

console.log(build(1, 0, a[0]));`,
  },
]);
