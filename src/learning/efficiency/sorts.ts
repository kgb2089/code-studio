import { program, shuffled, spaceMetric, type Efficiency, type GrowthId, type Metric, type Variant } from './types';

interface Counter { compare: number; write: number; space: number }
const sizes = [8, 16, 32, 64, 128, 256];
const metrics: Metric[] = [
  { id: 'compare', label: '비교', what: '두 원소의 크기를 견준 횟수입니다. 반복문의 조건과 번호 검사는 세지 않습니다.' },
  { id: 'write', label: '대입', what: '배열이나 임시 배열의 칸에 값을 쓴 횟수입니다. 두 칸을 맞바꾸면 두 번입니다.' },
  spaceMetric,
];
const kinds = [['shuffled', '섞인 입력', '1부터 N까지를 뒤섞은 배열입니다.'], ['sorted', '정렬된 입력', '이미 작은 것부터 놓인 배열입니다.'], ['reversed', '거꾸로 된 입력', '큰 것부터 놓인 배열입니다.']] as const;
type Growths = readonly (GrowthId | undefined)[];

export function sortInputOf(kind: string, n: number): number[] {
  return kind === 'shuffled' ? shuffled(n) : Array.from({ length: n }, (_, i) => kind === 'sorted' ? i + 1 : n - i);
}
const swap = (a: number[], i: number, j: number, c: Counter) => { if (i === j) return; [a[i], a[j]] = [a[j], a[i]]; c.write += 2; };

const pyInput = `def make(kind, n):
    a = list(range(1, n + 1))
    if kind == "reversed":
        a.reverse()
    if kind == "shuffled":
        seed = n
        for i in range(n - 1, 0, -1):
            seed = seed * 16807 % 2147483647
            j = seed % (i + 1)
            a[i], a[j] = a[j], a[i]
    return a


def run(kind, n):
    a = make(kind, n)
    sort(a)
    assert a == list(range(1, n + 1))`;
const cInput = `void make(int kind, int a[], int n) {
    long long seed = n;
    for (int i = 0; i < n; i++) a[i] = kind == REVERSED ? n - i : i + 1;
    for (int i = n - 1; kind == SHUFFLED && i > 0; i--) {
        seed = seed * 16807 % 2147483647;
        int j = (int)(seed % (i + 1)), temp = a[i];
        a[i] = a[j];
        a[j] = temp;
    }
}

void run(int kind, int n) {
    int a[256];
    make(kind, a, n);
    sort(a, n);
    for (int i = 0; i < n; i++) if (a[i] != i + 1) printf("정렬되지 않았습니다.\\n");
}`;
const pySwap = `def swap(a, i, j):
    global write
    if i != j:
        a[i], a[j] = a[j], a[i]
        write += 2`;
const cSwap = `void swap(int a[], int i, int j) {
    if (i == j) return;
    int temp = a[i];
    a[i] = a[j];
    a[j] = temp;
    write += 2;
}`;

function sorting(name: string, title: string, growth: readonly [shuffled: Growths, sorted: Growths, reversed: Growths], notes: readonly [string, string, string], lesson: string[],
  sort: (a: number[], c: Counter) => void, python: string, c: string): Efficiency {
  const variants: Variant[] = kinds.map(([id, label, note], i) => ({ id, label, note: `${note} ${notes[i]}`, growth: growth[i] }));
  const shape = { sizes, metrics, variants };
  return { ...shape, topicId: `algo-${name}-sort`, title, size: '배열의 길이', lesson, group: 'sort',
    count(kind, n) { const a = sortInputOf(kind, n), counter = { compare: 0, write: 0, space: 1 }; sort(a, counter); if (a.some((v, i) => v !== i + 1)) throw new Error(`${name} 정렬 오류`); return [counter.compare, counter.write, counter.space]; },
    code: lang => program(lang, shape, lang === 'python' ? `${python.trim()}\n\n\n${pyInput}` : `${c.trim()}\n\n${cInput}`, [0, 0, 1]) };
}

export const bubble = sorting('bubble', '버블 정렬', [['square', 'square', 'one'], ['line', 'one', 'one'], ['square', 'square', 'one']],
  ['뒤쪽이 이미 정해져도 앞쪽은 계속 견줍니다.', '한 번 훑는 동안 맞바꾸지 않아 바로 멈춥니다.', '견줄 때마다 맞바꿉니다. 비교와 대입이 모두 가장 많습니다.'],
  ['정렬된 입력에서 선이 바닥에 붙는 것은 맞바꾼 일이 없으면 멈추는 규칙 덕분입니다. 이 규칙이 없으면 세 선이 모두 n²을 따릅니다.', '비교에서는 섞인 입력과 거꾸로 된 입력의 선이 겹칩니다. 세는 것을 대입으로 바꾸면 섞인 입력이 절반쯤입니다. 절반이어도 N이 두 배가 되면 네 배가 되는 것은 같습니다.'],
  (a, c) => { for (let end = a.length - 1; end > 0; end--) { const old = c.write; for (let i = 0; i < end; i++) { c.compare++; if (a[i] > a[i + 1]) swap(a, i, i + 1, c); } if (c.write === old) break; } },
  `${pySwap}


def sort(a):
    global compare
    for end in range(len(a) - 1, 0, -1):
        old = write
        for i in range(end):
            compare += 1
            if a[i] > a[i + 1]:
                swap(a, i, i + 1)
        if write == old:  # 맞바꾼 일이 없으면 끝났다
            break`,
  `${cSwap}

void sort(int a[], int n) {
    for (int end = n - 1; end > 0; end--) {
        int old = write;
        for (int i = 0; i < end; i++) {
            compare++;
            if (a[i] > a[i + 1]) swap(a, i, i + 1);
        }
        if (write == old) break;  // 맞바꾼 일이 없으면 끝났다
    }
}`);

export const selection = sorting('selection', '선택 정렬', [['square', 'line', 'one'], ['square', 'one', 'one'], ['square', 'line', 'one']],
  ['남은 칸을 끝까지 보아야 가장 작은 값을 알 수 있습니다.', '이미 제자리여도 그 사실을 알려면 모두 견주어야 합니다.', '절반만 맞바꾸면 나머지도 제자리에 놓입니다.'],
  ['비교 횟수의 세 선이 완전히 겹칩니다. 입력의 순서가 비교를 줄여 주지 않습니다.', '세는 것을 대입으로 바꾸면 모양이 달라집니다. 칸에 쓰는 일이 비싼 곳에서는 선택 정렬이 버블 정렬보다 낫습니다.'],
  (a, c) => { for (let i = 0; i < a.length - 1; i++) { let least = i; for (let j = i + 1; j < a.length; j++) { c.compare++; if (a[j] < a[least]) least = j; } swap(a, i, least, c); } },
  `${pySwap}


def sort(a):
    global compare
    for i in range(len(a) - 1):
        least = i
        for j in range(i + 1, len(a)):
            compare += 1
            if a[j] < a[least]:
                least = j
        swap(a, i, least)`,
  `${cSwap}

void sort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int least = i;
        for (int j = i + 1; j < n; j++) {
            compare++;
            if (a[j] < a[least]) least = j;
        }
        swap(a, i, least);
    }
}`);

export const insertion = sorting('insertion', '삽입 정렬', [['square', 'square', 'one'], ['line', 'line', 'one'], ['square', 'square', 'one']],
  ['새 값이 평균으로 앞쪽의 절반쯤을 지나갑니다.', '새 값마다 바로 앞의 값과 한 번만 견줍니다.', '새 값마다 앞쪽 전체를 지나갑니다.'],
  ['거꾸로 된 입력은 섞인 입력의 약 두 배입니다. 두 선 모두 n²이고 앞에 곱해진 수만 다릅니다.', '거의 정렬된 입력에서는 정렬된 입력의 선에 가까워집니다. 그래서 짧거나 거의 정렬된 배열에 자주 쓰입니다.'],
  (a, c) => { for (let i = 1; i < a.length; i++) { const key = a[i]; let j = i; while (j > 0) { c.compare++; if (a[j - 1] <= key) break; a[j] = a[j - 1]; c.write++; j--; } a[j] = key; c.write++; } },
  `def sort(a):
    global compare, write
    for i in range(1, len(a)):
        key = a[i]
        j = i
        while j > 0:
            compare += 1
            if a[j - 1] <= key:
                break
            a[j] = a[j - 1]
            write += 1
            j -= 1
        a[j] = key
        write += 1`,
  `void sort(int a[], int n) {
    for (int i = 1; i < n; i++) {
        int key = a[i], j = i;
        while (j > 0) {
            compare++;
            if (a[j - 1] <= key) break;
            a[j] = a[j - 1];
            write++;
            j--;
        }
        a[j] = key;
        write++;
    }
}`);

export const merge = sorting('merge', '병합 정렬', [['nlog', 'nlog', 'line'], ['nlog', 'nlog', 'line'], ['nlog', 'nlog', 'line']],
  ['두 묶음이 끝까지 번갈아 놓여 비교가 가장 많은 편입니다.', '한쪽 묶음이 먼저 끝나 비교가 절반쯤으로 줄어듭니다.', '한쪽 묶음이 먼저 끝나 비교가 절반쯤으로 줄어듭니다.'],
  ['대입의 세 선은 완전히 겹칩니다. 어떤 입력이든 나누고 합치는 방법이 같기 때문입니다.', '추가 공간은 배열의 길이만큼 필요합니다. 빠른 대신 자리를 더 쓰는 방법입니다.'],
  (a, c) => { const sort = (lo: number, hi: number) => { if (hi - lo < 2) return; const mid = Math.ceil((lo + hi) / 2); sort(lo, mid); sort(mid, hi); const temp: number[] = []; let i = lo, j = mid; while (temp.length < hi - lo) { if (i < mid && j < hi) c.compare++; temp.push(j === hi || i < mid && a[i] <= a[j] ? a[i++] : a[j++]); c.write++; } c.space = Math.max(c.space, temp.length); temp.forEach((v, k) => { a[lo + k] = v; c.write++; }); }; sort(0, a.length); },
  `def merge_sort(a, lo, hi):
    global compare, write, space
    if hi - lo < 2:
        return
    mid = (lo + hi + 1) // 2
    merge_sort(a, lo, mid)
    merge_sort(a, mid, hi)
    temp = []
    i, j = lo, mid
    while len(temp) < hi - lo:
        if i < mid and j < hi:
            compare += 1
        if j == hi or (i < mid and a[i] <= a[j]):
            temp.append(a[i])
            i += 1
        else:
            temp.append(a[j])
            j += 1
        write += 1
    space = max(space, len(temp))
    for k in range(len(temp)):  # 합친 결과를 되돌려 쓴다
        a[lo + k] = temp[k]
        write += 1


def sort(a):
    merge_sort(a, 0, len(a))`,
  `void merge_sort(int a[], int lo, int hi) {
    static int temp[256];
    if (hi - lo < 2) return;
    int mid = (lo + hi + 1) / 2;
    merge_sort(a, lo, mid);
    merge_sort(a, mid, hi);
    int i = lo, j = mid, size = 0;
    while (size < hi - lo) {
        if (i < mid && j < hi) compare++;
        if (j == hi || (i < mid && a[i] <= a[j])) temp[size++] = a[i++];
        else temp[size++] = a[j++];
        write++;
    }
    if (size > space) space = size;
    for (int k = 0; k < size; k++) {  // 합친 결과를 되돌려 쓴다
        a[lo + k] = temp[k];
        write++;
    }
}

void sort(int a[], int n) {
    merge_sort(a, 0, n);
}`);

export const quick = sorting('quick', '퀵 정렬', [['nlog', 'nlog', 'log'], ['square', 'one', 'line'], ['square', 'line', 'line']],
  ['기준이 줄을 고르게 나누는 일이 많아 금방 짧아집니다.', '맨 뒤의 기준이 언제나 가장 커서 한 칸씩만 줄어듭니다.', '기준이 가장 작거나 가장 커서 한 칸씩만 줄어듭니다.'],
  ['섞인 입력과 정렬된 입력의 차이가 가장 큰 정렬입니다. 맨 뒤 값을 기준으로 삼으면 이미 정렬된 배열이 가장 나쁜 입력이 됩니다.', '추가 공간은 겹쳐 불린 함수의 수입니다. 한 칸씩만 줄어들면 N번 겹칩니다. 실제 프로그램은 기준을 무작위로 고르거나 가운데 값을 써서 이 경우를 피합니다.'],
  (a, c) => { const sort = (lo: number, hi: number, depth: number) => { if (lo >= hi) return; c.space = Math.max(c.space, depth); let p = lo; for (let j = lo; j < hi; j++) { c.compare++; if (a[j] <= a[hi]) swap(a, p++, j, c); } swap(a, p, hi, c); sort(lo, p - 1, depth + 1); sort(p + 1, hi, depth + 1); }; sort(0, a.length - 1, 1); },
  `${pySwap}


def quick_sort(a, lo, hi, depth):
    global compare, space
    if lo >= hi:
        return
    space = max(space, depth)
    p = lo
    for j in range(lo, hi):
        compare += 1
        if a[j] <= a[hi]:  # 맨 뒤의 값이 기준이다
            swap(a, p, j)
            p += 1
    swap(a, p, hi)
    quick_sort(a, lo, p - 1, depth + 1)
    quick_sort(a, p + 1, hi, depth + 1)


def sort(a):
    quick_sort(a, 0, len(a) - 1, 1)`,
  `${cSwap}

void quick_sort(int a[], int lo, int hi, int depth) {
    if (lo >= hi) return;
    if (depth > space) space = depth;
    int p = lo;
    for (int j = lo; j < hi; j++) {
        compare++;
        if (a[j] <= a[hi]) swap(a, p++, j);  // 맨 뒤의 값이 기준이다
    }
    swap(a, p, hi);
    quick_sort(a, lo, p - 1, depth + 1);
    quick_sort(a, p + 1, hi, depth + 1);
}

void sort(int a[], int n) {
    quick_sort(a, 0, n - 1, 1);
}`);

export const heap = sorting('heap', '힙 정렬', [['nlog', 'nlog', 'one'], ['nlog', 'nlog', 'one'], ['nlog', 'nlog', 'one']],
  ['맨 위에 올린 값이 대부분 아래까지 다시 내려갑니다.', '힙을 만들면서 순서를 뒤집으므로 이득이 거의 없습니다.', '처음부터 힙의 모양이라 만드는 동안의 일만 조금 줄어듭니다.'],
  ['세 선이 거의 붙어 있습니다. 어떤 입력이 와도 n log n을 지킵니다.', '병합 정렬과 달리 추가 공간이 늘지 않습니다. 대신 멀리 떨어진 칸을 오가므로 실제 시간은 횟수만으로 짐작하기 어렵습니다.'],
  (a, c) => { const down = (i: number, size: number) => { while (2 * i + 1 < size) { let best = i; for (let j = 2 * i + 1; j <= 2 * i + 2 && j < size; j++) { c.compare++; if (a[j] > a[best]) best = j; } if (best === i) break; swap(a, i, best, c); i = best; } }; for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) down(i, a.length); for (let end = a.length - 1; end > 0; end--) { swap(a, 0, end, c); down(0, end); } },
  `${pySwap}


def down(a, i, size):
    global compare
    while 2 * i + 1 < size:
        best = i
        for j in range(2 * i + 1, min(2 * i + 3, size)):
            compare += 1
            if a[j] > a[best]:
                best = j
        if best == i:
            break
        swap(a, i, best)
        i = best


def sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        down(a, i, n)
    for end in range(n - 1, 0, -1):
        swap(a, 0, end)
        down(a, 0, end)`,
  `${cSwap}

void down(int a[], int i, int size) {
    while (2 * i + 1 < size) {
        int best = i;
        for (int j = 2 * i + 1; j <= 2 * i + 2 && j < size; j++) {
            compare++;
            if (a[j] > a[best]) best = j;
        }
        if (best == i) break;
        swap(a, i, best);
        i = best;
    }
}

void sort(int a[], int n) {
    for (int i = n / 2 - 1; i >= 0; i--) down(a, i, n);
    for (int end = n - 1; end > 0; end--) {
        swap(a, 0, end);
        down(a, 0, end);
    }
}`);

export const shell = sorting('shell', '셸 정렬', [[undefined, undefined, 'one'], ['nlog', 'one', 'one'], ['nlog', 'nlog', 'one']],
  ['큰 간격에서 멀리 옮겨 두어, 간격 1에서 미는 일이 적습니다.', '간격마다 한 번씩만 견주고 하나도 밀지 않습니다.', '첫 간격에서 앞뒤 절반이 자리를 바꾸어 금방 정리됩니다.'],
  ['삽입 정렬과 견주어 보세요. 거꾸로 된 입력에서 선이 훨씬 낮습니다. 한 번에 여러 칸을 옮기기 때문입니다.', '걸리는 시간은 간격을 어떻게 줄이는지에 따라 달라지고, 섞인 입력을 정확히 나타내는 식은 알려져 있지 않습니다. 절반씩 줄이면 아주 나쁜 입력에서 n²까지 늘 수 있습니다.'],
  (a, c) => { for (let gap = a.length >> 1; gap > 0; gap >>= 1) for (let i = gap; i < a.length; i++) { const key = a[i]; let j = i; while (j >= gap) { c.compare++; if (a[j - gap] <= key) break; a[j] = a[j - gap]; c.write++; j -= gap; } if (j !== i) { a[j] = key; c.write++; } } },
  `def sort(a):
    global compare, write
    gap = len(a) // 2
    while gap > 0:
        for i in range(gap, len(a)):
            key = a[i]
            j = i
            while j >= gap:
                compare += 1
                if a[j - gap] <= key:
                    break
                a[j] = a[j - gap]
                write += 1
                j -= gap
            if j != i:
                a[j] = key
                write += 1
        gap //= 2`,
  `void sort(int a[], int n) {
    for (int gap = n / 2; gap > 0; gap /= 2) {
        for (int i = gap; i < n; i++) {
            int key = a[i], j = i;
            while (j >= gap) {
                compare++;
                if (a[j - gap] <= key) break;
                a[j] = a[j - gap];
                write++;
                j -= gap;
            }
            if (j != i) {
                a[j] = key;
                write++;
            }
        }
    }
}`);

export const radix = sorting('radix', '기수 정렬', [['one', 'line', 'line'], ['one', 'line', 'line'], ['one', 'line', 'line']],
  ['값이 어떻게 섞여 있어도 하는 일이 같습니다.', '이미 정렬되어 있어도 자릿수만큼 담고 모읍니다.', '거꾸로 되어 있어도 하는 일이 같습니다.'],
  ['비교는 언제나 0번입니다. 값끼리 견주지 않고 자릿수로 통을 고르기 때문입니다.', '대입의 선은 자릿수가 늘어나는 곳에서만 조금 꺾입니다. 자릿수가 같으면 N이 두 배일 때 꼭 두 배입니다.', '추가 공간은 통에 담은 값의 수입니다. 빠른 대신 배열만큼의 자리가 더 필요합니다.'],
  (a, c) => { for (let place = 1, more = true; more; place *= 10) { more = false; const buckets = Array.from({ length: 10 }, (): number[] => []); for (const v of a) { buckets[Math.floor(v / place) % 10].push(v); c.write++; if (v >= place * 10) more = true; } let k = 0; for (const v of buckets.flat()) { a[k++] = v; c.write++; } c.space = Math.max(c.space, k); } },
  `def sort(a):
    global write, space
    place, more = 1, True
    while more:
        more = False
        buckets = [[] for _ in range(10)]
        for value in a:
            buckets[value // place % 10].append(value)
            write += 1
            if value >= place * 10:  # 볼 자리가 더 남았다
                more = True
        k = 0
        for bucket in buckets:
            for value in bucket:
                a[k] = value
                write += 1
                k += 1
        space = max(space, k)
        place *= 10`,
  `void sort(int a[], int n) {
    static int buckets[10][256];
    int more = 1;
    for (int place = 1; more; place *= 10) {
        int size[10] = {0}, k = 0;
        more = 0;
        for (int i = 0; i < n; i++) {
            int digit = a[i] / place % 10;
            buckets[digit][size[digit]++] = a[i];
            write++;
            if (a[i] >= place * 10) more = 1;  // 볼 자리가 더 남았다
        }
        for (int digit = 0; digit < 10; digit++) {
            for (int i = 0; i < size[digit]; i++) {
                a[k++] = buckets[digit][i];
                write++;
            }
        }
        if (k > space) space = k;
    }
}`);
