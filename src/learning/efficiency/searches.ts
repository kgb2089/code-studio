import { program, spaceMetric, type Efficiency, type GrowthId, type Metric } from './types';

const sizes = [16, 32, 64, 128, 256, 512, 1024];
const metrics: Metric[] = [{ id: 'look', label: '살펴본 칸', what: '찾는 값과 견주어 본 칸의 수입니다.' }, spaceMetric];
const kinds = [['first', '맨 앞의 값', 1], ['middle', '가운데 값', 2], ['last', '맨 뒤의 값', 3], ['missing', '없는 값', 4]] as const;
/** 배열은 1부터 N까지이고 없는 값은 N+1이다. */
const targetOf = (kind: string, n: number) => ({ first: 1, middle: n / 2, last: n })[kind] ?? n + 1;

function searching(topicId: string, title: string, growth: readonly GrowthId[], notes: readonly string[], lesson: string[], search: (n: number, target: number) => number, python: string, c: string): Efficiency {
  const shape = { sizes, metrics, variants: kinds.map(([id, label], i) => ({ id, label, note: notes[i], growth: [growth[i], 'one'] as GrowthId[] })) };
  return { ...shape, topicId, title, size: '배열의 길이', lesson, group: 'search',
    count: (kind, n) => [search(n, targetOf(kind, n)), 1],
    code: lang => program(lang, shape, lang === 'python' ? `${python.trim()}


def run(kind, n):
    a = list(range(1, n + 1))
    target = {"first": 1, "middle": n // 2, "last": n, "missing": n + 1}[kind]
    found = search(a, target)
    assert found == (-1 if kind == "missing" else target - 1)` : `${c.trim()}

void run(int kind, int n) {
    static int a[1024];
    int targets[] = {1, n / 2, n, n + 1};
    for (int i = 0; i < n; i++) a[i] = i + 1;
    int found = search(a, n, targets[kind]);
    if (found != (kind == MISSING ? -1 : targets[kind] - 1)) printf("찾은 자리가 다릅니다.\\n");
}`, [0, 1]) };
}

export const linear = searching('algo-linear-search', '선형 탐색', ['one', 'line', 'line', 'line'],
  ['첫 칸에서 바로 찾습니다. N이 아무리 커도 한 칸입니다.', '절반을 지나서 찾습니다.', '모든 칸을 지나 마지막에 찾습니다.', '없다는 것을 알려면 끝까지 보아야 합니다.'],
  ['맨 뒤의 값과 없는 값은 횟수가 같아 두 선이 겹칩니다. 가장 나쁜 경우를 이야기할 때 이 선을 씁니다.', '가운데 값의 선은 절반 높이지만 여전히 곧은 직선입니다. 그래서 n/2도 O(n)이라고 적습니다.'],
  (n, target) => Math.min(target, n),
  `def search(a, target):
    global look
    for i in range(len(a)):
        look += 1
        if a[i] == target:
            return i
    return -1`,
  `int search(const int a[], int n, int target) {
    for (int i = 0; i < n; i++) {
        look++;
        if (a[i] == target) return i;
    }
    return -1;
}`);

export const binary = searching('algo-binary-search', '이진 탐색', ['log', 'one', 'log', 'log'],
  ['가운데에서 왼쪽으로 반씩 줄여 갑니다.', '첫 번째로 보는 칸에서 바로 찾습니다.', '가운데에서 오른쪽으로 반씩 줄여 갑니다.', '남은 칸이 없을 때까지 줄여야 없다는 것을 압니다.'],
  ['N이 1,024개여도 열한 칸이면 충분합니다. N이 두 배가 될 때마다 한 칸만 더 봅니다.', '다른 주제와 견주기에서 선형 탐색을 고르면 두 방법이 얼마나 벌어지는지 볼 수 있습니다. 다만 이진 탐색은 정렬된 배열에서만 쓸 수 있습니다.'],
  (n, target) => { let lo = 0, hi = n - 1, look = 0; while (lo <= hi) { const mid = Math.floor((lo + hi) / 2); look++; if (mid + 1 === target) break; if (mid + 1 < target) lo = mid + 1; else hi = mid - 1; } return look; },
  `def search(a, target):
    global look
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        look += 1
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
  `int search(const int a[], int n, int target) {
    int lo = 0, hi = n - 1;
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        look++;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`);
