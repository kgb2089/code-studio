import { program, shuffled, spaceMetric, type Efficiency, type Metric, type Variant } from './types';

const recursionShape = {
  sizes: [4, 8, 12, 16, 20],
  metrics: [{ id: 'call', label: '호출', what: '함수를 부른 횟수입니다. 처음 부른 것도 셉니다.' }, { id: 'space', label: '겹친 깊이', what: '아직 끝나지 않고 겹쳐 있던 함수가 가장 많았을 때의 수입니다.' }] as Metric[],
  variants: [
    { id: 'total', label: '1부터 N까지 더하기', note: '한 번 부를 때마다 N이 하나씩 줄어듭니다.', growth: ['line', 'line'] },
    { id: 'fib', label: '피보나치 그대로', note: '부를 때마다 두 갈래로 나뉘고, 같은 값을 여러 번 다시 구합니다.', growth: ['fib', 'line'] },
    { id: 'memo', label: '피보나치 적어 두기', note: '한 번 구한 값은 적어 두고 다시 구하지 않습니다.', growth: ['line', 'line'] },
  ] as Variant[],
};
export const recursion: Efficiency = {
  ...recursionShape, topicId: 'algo-recursion', title: '재귀', size: '함수에 넣는 수',
  lesson: ['세 함수는 깊이가 똑같이 N입니다. 그런데 호출 횟수는 하늘과 땅 차이입니다. 깊이와 횟수는 따로 보아야 합니다.', '적어 두기 한 줄이 곡선을 직선으로 바꿉니다. 같은 값을 다시 구하는 재귀에서만 이런 이득이 있습니다.'],
  count(kind, n) {
    let call = 0, space = 1;
    const memo = new Map<number, number>();
    const go = (k: number, depth: number): number => {
      call++; space = Math.max(space, depth);
      if (kind === 'total') return k <= 1 ? k : k + go(k - 1, depth + 1);
      if (memo.has(k)) return memo.get(k)!;
      const value = k <= 2 ? 1 : go(k - 1, depth + 1) + go(k - 2, depth + 1);
      if (kind === 'memo') memo.set(k, value);
      return value;
    };
    go(n, 1);
    return [call, space];
  },
  code: lang => program(lang, recursionShape, lang === 'python' ? `def total(k, depth):
    global call, space
    call += 1
    space = max(space, depth)
    return k if k <= 1 else k + total(k - 1, depth + 1)


def fib(k, depth, memo):  # memo가 None이면 적어 두지 않는다
    global call, space
    call += 1
    space = max(space, depth)
    if memo is not None and k in memo:
        return memo[k]
    value = 1 if k <= 2 else fib(k - 1, depth + 1, memo) + fib(k - 2, depth + 1, memo)
    if memo is not None:
        memo[k] = value
    return value


def run(kind, n):
    if kind == "total":
        assert total(n, 1) == n * (n + 1) // 2
    else:
        fib(n, 1, {} if kind == "memo" else None)` : `int memo[21], keep;

int total(int k, int depth) {
    call++;
    if (depth > space) space = depth;
    return k <= 1 ? k : k + total(k - 1, depth + 1);
}

int fib(int k, int depth) {  // keep이 0이면 적어 두지 않는다
    call++;
    if (depth > space) space = depth;
    if (keep && memo[k]) return memo[k];
    int value = k <= 2 ? 1 : fib(k - 1, depth + 1) + fib(k - 2, depth + 1);
    if (keep) memo[k] = value;
    return value;
}

void run(int kind, int n) {
    keep = kind == MEMO;
    for (int i = 0; i <= n; i++) memo[i] = 0;
    if (kind == TOTAL) total(n, 1);
    else fib(n, 1);
}`, [0, 1]),
};

const pathShape = {
  sizes: [2, 4, 6, 8, 10],
  metrics: [{ id: 'work', label: '계산', what: '칸 하나의 답을 구하려고 한 일의 횟수입니다. 재귀는 함수를 부를 때마다, 표는 칸을 채울 때마다 한 번입니다.' }, spaceMetric] as Metric[],
  variants: [
    { id: 'plain', label: '그대로 재귀', note: '아래로 가는 길과 오른쪽으로 가는 길을 그때마다 처음부터 셉니다.', growth: ['paths', 'line'] },
    { id: 'table', label: '표에 적기', note: '칸마다 한 번만 구해 표 전체에 적습니다.', growth: ['square', 'square'] },
    { id: 'row', label: '한 줄만 쓰기', note: '바로 윗줄만 있으면 되므로 한 줄에 덮어씁니다. 계산 횟수는 표와 같습니다.', growth: ['square', 'line'] },
  ] as Variant[],
};
export const dynamic: Efficiency = {
  ...pathShape, topicId: 'algo-dp', title: '동적 계획법', size: '바둑판 한 변의 길 수',
  lesson: ['왼쪽 위에서 오른쪽 아래까지 가는 가장 짧은 길의 수를 세 방법으로 셉니다. 답은 모두 같습니다.', '표와 한 줄은 계산 횟수의 선이 겹칩니다. 세는 것을 추가 공간으로 바꾸면 한 줄만 쓰는 이득이 보입니다.'],
  count(kind, n) {
    let work = 0, space = 1;
    if (kind === 'plain') { const go = (i: number, j: number, depth: number): number => { work++; space = Math.max(space, depth); return i === 0 || j === 0 ? 1 : go(i - 1, j, depth + 1) + go(i, j - 1, depth + 1); }; go(n, n, 1); }
    else { work = (n + 1) ** 2; space = kind === 'table' ? work : n + 1; }
    return [work, space];
  },
  code: lang => program(lang, pathShape, lang === 'python' ? `def plain(i, j, depth):
    global work, space
    work += 1
    space = max(space, depth)
    if i == 0 or j == 0:
        return 1
    return plain(i - 1, j, depth + 1) + plain(i, j - 1, depth + 1)


def table(n):
    global work, space
    ways = [[1] * (n + 1) for _ in range(n + 1)]
    space = (n + 1) * (n + 1)
    for i in range(n + 1):
        for j in range(n + 1):
            work += 1
            if i > 0 and j > 0:
                ways[i][j] = ways[i - 1][j] + ways[i][j - 1]
    return ways[n][n]


def row(n):
    global work, space
    ways = [1] * (n + 1)
    space = n + 1
    for i in range(n + 1):
        for j in range(n + 1):
            work += 1
            if i > 0 and j > 0:
                ways[j] += ways[j - 1]
    return ways[n]


def run(kind, n):
    if kind == "plain":
        plain(n, n, 1)
    elif kind == "table":
        table(n)
    else:
        assert row(n) == (2, 6, 20, 70, 252, 924, 3432, 12870, 48620, 184756)[n - 1]` : `int plain(int i, int j, int depth) {
    work++;
    if (depth > space) space = depth;
    if (i == 0 || j == 0) return 1;
    return plain(i - 1, j, depth + 1) + plain(i, j - 1, depth + 1);
}

int table(int n) {
    int ways[11][11];
    space = (n + 1) * (n + 1);
    for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= n; j++) {
            work++;
            ways[i][j] = i > 0 && j > 0 ? ways[i - 1][j] + ways[i][j - 1] : 1;
        }
    }
    return ways[n][n];
}

int row(int n) {
    int ways[11];
    space = n + 1;
    for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= n; j++) {
            work++;
            ways[j] = i > 0 && j > 0 ? ways[j] + ways[j - 1] : 1;
        }
    }
    return ways[n];
}

void run(int kind, int n) {
    if (kind == PLAIN) plain(n, n, 1);
    else if (kind == TABLE) table(n);
    else row(n);
}`, [0, 1]),
};

const meetingShape = {
  sizes: [4, 6, 8, 10, 12, 14],
  metrics: [{ id: 'compare', label: '시각 비교', what: '정렬하거나 겹치는지 보려고 두 시각을 견준 횟수입니다.' }, spaceMetric] as Metric[],
  variants: [
    { id: 'greedy', label: '일찍 끝나는 것부터', note: '끝나는 순서로 정렬한 다음 한 번만 훑으며 고릅니다.', growth: ['nlog', 'line'] },
    { id: 'every', label: '모든 조합 해 보기', note: '고르거나 고르지 않는 모든 조합에서 겹치는지 확인합니다.', growth: ['subsets', 'line'] },
  ] as Variant[],
};
const meetingsOf = (n: number) => shuffled(n).map((v, i) => [v * 3 % (2 * n), v * 3 % (2 * n) + 1 + (i * 5 + v) % 7] as const);
export const greedy: Efficiency = {
  ...meetingShape, topicId: 'algo-greedy', title: '그리디', size: '회의의 수',
  lesson: ['두 방법은 고를 수 있는 회의의 수가 언제나 같습니다. 그래도 모든 조합은 N이 하나 늘 때마다 두 배 넘게 늘어나 금세 쓸 수 없게 됩니다.', '그리디가 빠른 까닭은 보지 않아도 되는 조합을 증명으로 버렸기 때문입니다. 증명이 되지 않는 문제에서 그리디를 쓰면 빠르게 틀린 답이 나옵니다.'],
  count(kind, n) {
    let compare = 0;
    const list = meetingsOf(n).map(item => [...item]);
    const sort = (items: number[][]): number[][] => { if (items.length < 2) return items; const mid = items.length >> 1, left = sort(items.slice(0, mid)), right = sort(items.slice(mid)), out: number[][] = []; while (left.length && right.length) { compare++; out.push(left[0][1] <= right[0][1] ? left.shift()! : right.shift()!); } return [...out, ...left, ...right]; };
    const sorted = sort(list), fits = (picked: (i: number) => boolean) => { let free = 0, count = 0, ok = true; sorted.forEach(([start, end], i) => { if (!picked(i)) return; compare++; if (start < free) ok = false; else { free = end; count++; } }); return { ok, count }; };
    const best = fits(() => true).count;
    if (kind === 'every') { compare -= n; let most = 0; for (let mask = 0; mask < 2 ** n; mask++) { const { ok, count } = fits(i => (mask >> i & 1) === 1); if (ok) most = Math.max(most, count); } if (most !== best) throw new Error('두 방법의 답이 다릅니다.'); }
    return [compare, n];
  },
  code: lang => program(lang, meetingShape, lang === 'python' ? `def make(n):
    a = list(range(1, n + 1))
    seed = n
    for i in range(n - 1, 0, -1):
        seed = seed * 16807 % 2147483647
        j = seed % (i + 1)
        a[i], a[j] = a[j], a[i]
    return [(v * 3 % (2 * n), v * 3 % (2 * n) + 1 + (i * 5 + v) % 7) for i, v in enumerate(a)]


def merge_sort(items):  # 일찍 끝나는 순서
    global compare
    if len(items) < 2:
        return items
    mid = len(items) // 2
    left, right = merge_sort(items[:mid]), merge_sort(items[mid:])
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        compare += 1
        if left[i][1] <= right[j][1]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    return out + left[i:] + right[j:]


def greedy(meetings):
    global compare
    count = free = 0
    for start, end in meetings:
        compare += 1
        if start >= free:
            count += 1
            free = end
    return count


def every(meetings):
    global compare
    best = 0
    for mask in range(1 << len(meetings)):
        count = free = 0
        fits = True
        for i, (start, end) in enumerate(meetings):
            if mask >> i & 1:
                compare += 1
                if start < free:
                    fits = False
                else:
                    count += 1
                    free = end
        if fits:
            best = max(best, count)
    return best


def run(kind, n):
    global space
    space = n  # 정렬할 때 쓰는 임시 자리
    meetings = merge_sort(make(n))
    if kind == "greedy":
        greedy(meetings)
    else:
        every(meetings)` : `int meetings[14][2], temp[14][2];

void make(int n) {
    int a[14];
    long long seed = n;
    for (int i = 0; i < n; i++) a[i] = i + 1;
    for (int i = n - 1; i > 0; i--) {
        seed = seed * 16807 % 2147483647;
        int j = (int)(seed % (i + 1)), keep = a[i];
        a[i] = a[j];
        a[j] = keep;
    }
    for (int i = 0; i < n; i++) {
        meetings[i][0] = a[i] * 3 % (2 * n);
        meetings[i][1] = meetings[i][0] + 1 + (i * 5 + a[i]) % 7;
    }
}

void merge_sort(int lo, int hi) {  // 일찍 끝나는 순서
    if (hi - lo < 2) return;
    int mid = lo + (hi - lo) / 2, i = lo;
    merge_sort(lo, mid);
    merge_sort(mid, hi);
    for (int j = mid, k = lo; k < hi; k++) {
        if (i < mid && j < hi) compare++;
        int from = j == hi || (i < mid && meetings[i][1] <= meetings[j][1]) ? i++ : j++;
        temp[k][0] = meetings[from][0];
        temp[k][1] = meetings[from][1];
    }
    for (int k = lo; k < hi; k++) {
        meetings[k][0] = temp[k][0];
        meetings[k][1] = temp[k][1];
    }
}

int greedy(int n) {
    int count = 0, open = 0;
    for (int i = 0; i < n; i++) {
        compare++;
        if (meetings[i][0] >= open) {
            count++;
            open = meetings[i][1];
        }
    }
    return count;
}

int every(int n) {
    int best = 0;
    for (int mask = 0; mask < 1 << n; mask++) {
        int count = 0, open = 0, fits = 1;
        for (int i = 0; i < n; i++) {
            if (!(mask >> i & 1)) continue;
            compare++;
            if (meetings[i][0] < open) {
                fits = 0;
            } else {
                count++;
                open = meetings[i][1];
            }
        }
        if (fits && count > best) best = count;
    }
    return best;
}

void run(int kind, int n) {
    space = n;  // 정렬할 때 쓰는 임시 자리
    make(n);
    merge_sort(0, n);
    if (kind == GREEDY) greedy(n);
    else every(n);
}`, [0, 1]),
};

const queenShape = {
  sizes: [4, 5, 6, 7, 8],
  metrics: [{ id: 'place', label: '놓아 본 퀸', what: '판에 퀸을 하나 놓은 횟수입니다. 놓았다가 되돌린 것도 셉니다.' }, spaceMetric] as Metric[],
  variants: [
    { id: 'every', label: '다 놓고 확인', note: '세로줄만 겹치지 않게 N개를 모두 놓은 다음 대각선을 확인합니다.', growth: ['factorial', 'line'] },
    { id: 'prune', label: '놓을 때마다 확인', note: '대각선이 겹치면 그 아래는 보지 않습니다. 줄어드는 정도를 나타내는 간단한 식은 없습니다.', growth: [undefined, 'line'] },
  ] as Variant[],
};
export const backtracking: Efficiency = {
  ...queenShape, topicId: 'algo-backtracking', title: '백트래킹', size: '체스판 한 변의 칸 수',
  lesson: ['N퀸을 두 방법으로 풉니다. 찾는 답의 수는 같지만 N이 8이면 놓아 본 횟수가 오십 배 넘게 벌어집니다.', '가지치기를 해도 곡선은 여전히 위로 휩니다. 백트래킹은 느린 방법을 견딜 만하게 만들 뿐 N이 큰 문제까지 풀어 주지는 않습니다.'],
  count(kind, n) {
    let place = 0;
    const cols: number[] = [], clash = (row: number) => cols.slice(0, row).some((col, i) => Math.abs(col - cols[row]) === row - i);
    const go = (row: number) => { if (row === n) return; for (let col = 0; col < n; col++) { if (cols.slice(0, row).includes(col)) continue; cols.length = row; cols.push(col); if (kind === 'prune' && clash(row)) continue; place++; go(row + 1); } };
    go(0);
    return [place, n];
  },
  code: lang => program(lang, queenShape, lang === 'python' ? `queens = []  # 줄마다 퀸을 놓은 칸


def clash(row):
    return any(abs(queens[i] - queens[row]) == row - i for i in range(row))


def solve(prune, row, n):
    global place, space
    if row == n:
        return 0 if any(clash(i) for i in range(n)) else 1
    ways = 0
    space = max(space, row + 1)
    for col in range(n):
        if col in queens:
            continue
        queens.append(col)
        if not (prune and clash(row)):
            place += 1
            ways += solve(prune, row + 1, n)
        queens.pop()
    return ways


def run(kind, n):
    assert solve(kind == "prune", 0, n) == {4: 2, 5: 10, 6: 4, 7: 40, 8: 92}[n]` : `int queens[8], used[8];  // 줄마다 퀸을 놓은 칸, 이미 쓴 세로줄

int clash(int row) {
    for (int i = 0; i < row; i++) {
        int gap = queens[i] - queens[row];
        if (gap == row - i || gap == i - row) return 1;
    }
    return 0;
}

int solve(int prune, int row, int n) {
    int ways = 0;
    if (row == n) {
        for (int i = 0; i < n; i++) if (clash(i)) return 0;
        return 1;
    }
    if (row + 1 > space) space = row + 1;
    for (int col = 0; col < n; col++) {
        if (used[col]) continue;
        queens[row] = col;
        if (prune && clash(row)) continue;
        place++;
        used[col] = 1;
        ways += solve(prune, row + 1, n);
        used[col] = 0;
    }
    return ways;
}

void run(int kind, int n) {
    solve(kind == PRUNE, 0, n);
}`, [0, 1]),
};
