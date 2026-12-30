import { cost, cRoads, pyRoads, shortest } from './graphs';
import { program, shuffled, spaceMetric, type Efficiency, type Metric, type Variant } from './types';

const pairShape = {
  sizes: [4, 8, 16, 24, 32],
  metrics: [{ id: 'compare', label: '거리 비교', what: '두 거리를 견준 횟수입니다. 힙 안에서 견준 것도 셉니다.' }, { ...spaceMetric, what: '답을 적는 표 말고 더 쓴 칸이 가장 많았을 때의 수입니다. 변수 몇 개만 쓰면 N과 상관없이 1로 적습니다.' }] as Metric[],
  variants: [
    { id: 'floyd', label: '플로이드-워셜', note: '길의 수와 상관없이 모든 칸을 정점의 수만큼 되풀이해 봅니다.', growth: ['cube', 'one'] },
    { id: 'heap_sparse', label: '다익스트라 되풀이 · 길 적음', note: '정점마다 길이 네 개쯤입니다. 출발점을 바꾸어 가며 힙으로 구합니다.', growth: [undefined, undefined] },
    { id: 'heap_full', label: '다익스트라 되풀이 · 모두 이어짐', note: '길이 n²/2개쯤이라 출발점마다 길을 모두 확인합니다.', growth: ['cube', undefined] },
  ] as Variant[],
};
export const allPairs: Efficiency = {
  ...pairShape, topicId: 'algo-floyd-warshall', title: '모든 쌍 최단 경로', size: '정점의 수',
  lesson: ['길이 적으면 다익스트라를 정점마다 되풀이하는 쪽이 훨씬 적게 견줍니다. 모두 이어져 있으면 둘 다 n³을 따릅니다.', '플로이드-워셜은 답을 적는 표 하나만 고치므로 더 쓰는 공간이 없고, 코드가 세 겹 반복문뿐입니다. 정점이 몇백 개를 넘지 않으면 먼저 떠올릴 만합니다.'],
  count(kind, n) {
    if (kind !== 'floyd') { const runs = Array.from({ length: n }, (_, from) => shortest(kind, n, from)); return [runs.reduce((sum, [compare]) => sum + compare, 0), Math.max(...runs.map(([, space]) => space))]; }
    const dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : cost(false, i, j, n) || Infinity)); let compare = 0;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { compare++; if (dist[i][k] + dist[k][j] < dist[i][j]) dist[i][j] = dist[i][k] + dist[k][j]; }
    return [compare, 1];
  },
  code: lang => program(lang, pairShape, lang === 'python' ? `${pyRoads}


def floyd(n):
    global space
    dist = [[0 if i == j else cost(False, i, j, n) or FAR for j in range(n)] for i in range(n)]
    space = 1
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if less(dist[i][k] + dist[k][j], dist[i][j]):
                    dist[i][j] = dist[i][k] + dist[k][j]
    return dist


def repeat(full, n):  # 출발점마다 다익스트라를 한 번씩 한다
    global space
    for start in range(n):
        dist, done, heap = [FAR] * n, [False] * n, []
        dist[start] = 0
        space = max(space, n)
        push(heap, (0, start))
        while heap:
            d, u = pop(heap)
            if d != dist[u] or done[u]:
                continue
            done[u] = True
            for v in range(n):
                w = cost(full, u, v, n)
                if w and less(dist[u] + w, dist[v]):
                    dist[v] = dist[u] + w
                    push(heap, (dist[v], v))
                    space = max(space, n + len(heap))


def run(kind, n):
    if kind == "floyd":
        floyd(n)
    else:
        repeat(kind == "heap_full", n)` : `${cRoads}

void floyd(int n) {
    static int dist[32][32];
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            int w = cost(0, i, j, n);
            dist[i][j] = i == j ? 0 : w ? w : FAR;
        }
    }
    space = 1;
    for (int k = 0; k < n; k++) {
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (less(dist[i][k] + dist[k][j], dist[i][j])) dist[i][j] = dist[i][k] + dist[k][j];
            }
        }
    }
}

void repeat(int full, int n) {  // 출발점마다 다익스트라를 한 번씩 한다
    for (int start = 0; start < n; start++) {
        int dist[32], done[32] = {0};
        for (int i = 0; i < n; i++) dist[i] = i == start ? 0 : FAR;
        if (n > space) space = n;
        size = 0;
        push(0, start);
        while (size > 0) {
            struct Item near = pop();
            int u = near.place;
            if (near.dist != dist[u] || done[u]) continue;
            done[u] = 1;
            for (int v = 0; v < n; v++) {
                int w = cost(full, u, v, n);
                if (w && less(dist[u] + w, dist[v])) {
                    dist[v] = dist[u] + w;
                    push(dist[v], v);
                    if (n + size > space) space = n + size;
                }
            }
        }
    }
}

void run(int kind, int n) {
    if (kind == FLOYD) floyd(n);
    else repeat(kind == HEAP_FULL, n);
}`, [0, 1]),
};

const huffmanShape = {
  sizes: [8, 16, 32, 64, 128],
  metrics: [{ id: 'compare', label: '횟수 비교', what: '더 작은 것을 고르거나 넣을 자리를 찾으려고 두 나무의 횟수를 견준 수입니다.' }, spaceMetric] as Metric[],
  variants: [
    { id: 'heap', label: '최소 힙', note: '꺼내고 넣을 때마다 힙의 높이만큼만 견줍니다.', growth: ['nlog', 'line'] },
    { id: 'list', label: '정렬된 리스트', note: '꺼내기는 맨 앞이라 바로 되지만, 넣을 자리를 앞에서부터 찾습니다.', growth: ['square', 'line'] },
    { id: 'scan', label: '매번 훑기', note: '합칠 때마다 남은 것을 모두 훑어 가장 작은 것을 두 번 찾습니다.', growth: ['square', 'line'] },
  ] as Variant[],
};
export const huffman: Efficiency = {
  ...huffmanShape, topicId: 'algo-huffman', title: '허프만 코드', size: '글자의 가짓수',
  lesson: ['세 방법이 만드는 코드의 전체 비트 수는 같습니다. 다른 것은 가장 작은 둘을 찾는 방법뿐입니다.', '글자가 몇십 가지면 정렬된 리스트로도 충분합니다. 한글처럼 가짓수가 많아지면 힙이 크게 앞섭니다.'],
  count(kind, n) {
    let compare = 0, total = 0; const less = (x: number, y: number) => { compare++; return x < y; }, weights = shuffled(n);
    const heap: number[] = [], list: number[] = [];
    const push = (value: number) => { let at = heap.length; heap.push(value); while (at > 0 && less(value, heap[(at - 1) >> 1])) { heap[at] = heap[(at - 1) >> 1]; at = (at - 1) >> 1; } heap[at] = value; };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (!heap.length) return top; let at = 0; while (2 * at + 1 < heap.length) { let child = 2 * at + 1; if (child + 1 < heap.length && less(heap[child + 1], heap[child])) child++; if (!less(heap[child], last)) break; heap[at] = heap[child]; at = child; } heap[at] = last; return top; };
    const insert = (value: number) => { let at = 0; while (at < list.length && !less(value, list[at])) at++; list.splice(at, 0, value); };
    const least = () => { let best = 0; for (let i = 1; i < list.length; i++) if (less(list[i], list[best])) best = i; return list.splice(best, 1)[0]; };
    const add = kind === 'heap' ? push : kind === 'list' ? insert : (value: number) => { list.push(value); }, take = kind === 'heap' ? pop : kind === 'list' ? () => list.shift()! : least;
    weights.forEach(add);
    for (let left = n; left > 1; left--) { const joined = take() + take(); total += joined; add(joined); }
    if (total < n) throw new Error('합치지 못했습니다.');
    return [compare, n];
  },
  code: lang => program(lang, huffmanShape, lang === 'python' ? `def make(n):
    a = list(range(1, n + 1))
    seed = n
    for i in range(n - 1, 0, -1):
        seed = seed * 16807 % 2147483647
        j = seed % (i + 1)
        a[i], a[j] = a[j], a[i]
    return a


def less(x, y):
    global compare
    compare += 1
    return x < y


def push(heap, value):
    at = len(heap)
    heap.append(value)
    while at > 0 and less(value, heap[(at - 1) // 2]):
        heap[at] = heap[(at - 1) // 2]
        at = (at - 1) // 2
    heap[at] = value


def pop(heap):
    top, last = heap[0], heap.pop()
    if not heap:
        return top
    at = 0
    while 2 * at + 1 < len(heap):
        child = 2 * at + 1
        if child + 1 < len(heap) and less(heap[child + 1], heap[child]):
            child += 1
        if not less(heap[child], last):
            break
        heap[at] = heap[child]
        at = child
    heap[at] = last
    return top


def insert(line, value):  # 작은 것부터 놓인 줄에서 자리를 찾는다
    at = 0
    while at < len(line) and not less(value, line[at]):
        at += 1
    line.insert(at, value)


def least(line):  # 모두 훑어 가장 작은 것을 꺼낸다
    best = 0
    for i in range(1, len(line)):
        if less(line[i], line[best]):
            best = i
    return line.pop(best)


def run(kind, n):
    global space
    space = n
    trees = []
    add = {"heap": push, "list": insert, "scan": list.append}[kind]
    take = {"heap": pop, "list": lambda line: line.pop(0), "scan": least}[kind]
    for weight in make(n):
        add(trees, weight)
    total = 0
    while len(trees) > 1:
        joined = take(trees) + take(trees)
        total += joined
        add(trees, joined)
    return total` : `int trees[128], size;

int less(int x, int y) {
    compare++;
    return x < y;
}

void push(int value) {
    int at = size++;
    while (at > 0 && less(value, trees[(at - 1) / 2])) {
        trees[at] = trees[(at - 1) / 2];
        at = (at - 1) / 2;
    }
    trees[at] = value;
}

int pop(void) {
    int top = trees[0], last = trees[--size], at = 0;
    while (2 * at + 1 < size) {
        int child = 2 * at + 1;
        if (child + 1 < size && less(trees[child + 1], trees[child])) child++;
        if (!less(trees[child], last)) break;
        trees[at] = trees[child];
        at = child;
    }
    trees[at] = last;
    return top;
}

void insert(int value) {  // 작은 것부터 놓인 줄에서 자리를 찾는다
    int at = 0;
    while (at < size && !less(value, trees[at])) at++;
    for (int i = size++; i > at; i--) trees[i] = trees[i - 1];
    trees[at] = value;
}

int take_at(int at) {
    int value = trees[at];
    size--;
    for (int i = at; i < size; i++) trees[i] = trees[i + 1];
    return value;
}

int least(void) {  // 모두 훑어 가장 작은 것을 꺼낸다
    int best = 0;
    for (int i = 1; i < size; i++) {
        if (less(trees[i], trees[best])) best = i;
    }
    return take_at(best);
}

void add(int kind, int value) {
    if (kind == HEAP) push(value);
    else if (kind == LIST) insert(value);
    else trees[size++] = value;
}

int take(int kind) {
    return kind == HEAP ? pop() : kind == LIST ? take_at(0) : least();
}

void run(int kind, int n) {
    int a[128];
    long long seed = n;
    for (int i = 0; i < n; i++) a[i] = i + 1;
    for (int i = n - 1; i > 0; i--) {
        seed = seed * 16807 % 2147483647;
        int j = (int)(seed % (i + 1)), keep = a[i];
        a[i] = a[j];
        a[j] = keep;
    }
    space = n;
    size = 0;
    for (int i = 0; i < n; i++) add(kind, a[i]);
    while (size > 1) {
        int first = take(kind), second = take(kind);
        add(kind, first + second);
    }
}`, [0, 1]),
};

const boundShape = {
  sizes: [4, 6, 8, 10, 12, 14],
  metrics: [{ id: 'made', label: '만든 노드', what: '상태 공간 트리에서 만든 노드의 수입니다. 무게가 넘쳐 바로 버린 것도 셉니다.' }, { ...spaceMetric, what: '한꺼번에 담아 두어야 했던 노드가 가장 많았을 때의 수입니다. 깊이 우선은 지금 내려온 길, 최고 우선은 기다리는 노드를 담습니다.' }] as Metric[],
  variants: [
    { id: 'every', label: '모든 경우', note: '물건마다 담는 갈래와 담지 않는 갈래를 모두 만듭니다.', growth: ['double', 'line'] },
    { id: 'deep', label: '깊이 우선으로 버리기', note: '백트래킹처럼 끝까지 내려가며, 한계가 답보다 크지 않으면 돌아갑니다.', growth: [undefined, 'line'] },
    { id: 'best', label: '한계가 큰 것부터', note: '기다리는 노드 가운데 한계가 가장 큰 것을 펼칩니다. 만드는 노드는 가장 적지만 많이 담아 둡니다.', growth: [undefined, undefined] },
  ] as Variant[],
};
const goodsOf = (n: number) => shuffled(n).map((v, i) => { const weight = (v * 11 + i * 3) % 9 + 12; return [weight, weight + (v * 2 + i) % 7 + 8] as const; }).sort((a, b) => b[1] * a[0] - a[1] * b[0] || a[0] - b[0]);
export const branchAndBound: Efficiency = {
  ...boundShape, topicId: 'algo-branch-and-bound', title: '한정 분기', size: '물건의 수',
  lesson: ['세 방법이 찾은 값은 같습니다. 모든 경우는 물건이 하나 늘 때마다 두 배가 되지만, 한계로 버리면 훨씬 천천히 늘어납니다. 얼마나 줄어드는지는 자료에 따라 다릅니다.', '한계가 큰 것부터 펼치면 만드는 노드가 가장 적습니다. 대신 추가 공간을 눌러 보면 기다리는 노드를 담느라 자리를 더 씁니다. 시간과 공간을 맞바꾼 것입니다.'],
  count(kind, n) {
    if (kind === 'every') return [2 ** (n + 1) - 1, n + 1];
    const goods = goodsOf(n), cap = Math.floor(goods.reduce((sum, [weight]) => sum + weight, 0) / 2); let made = 1, best = 0, space = 1;
    const bound = (level: number, weight: number, value: number) => { for (const [w, v] of goods.slice(level)) { if (weight + w > cap) return value + Math.floor((cap - weight) * v / w); weight += w; value += v; } return value; };
    if (kind === 'deep') { const go = (level: number, weight: number, value: number) => { best = Math.max(best, value); space = Math.max(space, level + 1); if (level === n || bound(level, weight, value) <= best) return; const [w, v] = goods[level]; made++; if (weight + w <= cap) go(level + 1, weight + w, value + v); made++; go(level + 1, weight, value); }; go(0, 0, 0); return [made, space]; }
    const queue = [{ limit: bound(0, 0, 0), id: 0, level: 0, weight: 0, value: 0 }];
    for (;;) {
      queue.sort((a, b) => b.limit - a.limit || a.id - b.id); const now = queue.shift(); if (!now || now.limit <= best) return [made, space];
      const [w, v] = goods[now.level]; for (const [weight, value] of [[now.weight + w, now.value + v], [now.weight, now.value]]) { const id = made++; if (weight > cap) continue; best = Math.max(best, value); const limit = bound(now.level + 1, weight, value); if (limit > best) queue.push({ limit, id, level: now.level + 1, weight, value }); }
      space = Math.max(space, queue.length);
    }
  },
  code: lang => program(lang, boundShape, lang === 'python' ? `import heapq


def make(n):  # 무게에 견준 값이 큰 것부터 놓는다
    a = list(range(1, n + 1))
    seed = n
    for i in range(n - 1, 0, -1):
        seed = seed * 16807 % 2147483647
        j = seed % (i + 1)
        a[i], a[j] = a[j], a[i]
    goods = []
    for i, v in enumerate(a):
        weight = (v * 11 + i * 3) % 9 + 12
        goods.append((weight, weight + (v * 2 + i) % 7 + 8))
    return sorted(goods, key=lambda g: (-g[1] / g[0], g[0]))


def bound(goods, cap, level, weight, value):
    for w, v in goods[level:]:
        if weight + w > cap:
            return value + (cap - weight) * v // w
        weight, value = weight + w, value + v
    return value


def every(goods, level):
    global made, space
    space = max(space, level + 1)
    if level < len(goods):
        for _ in range(2):
            made += 1
            every(goods, level + 1)


def deep(goods, cap, level, weight, value, best):
    global made, space
    best = max(best, value)
    space = max(space, level + 1)
    if level == len(goods) or bound(goods, cap, level, weight, value) <= best:
        return best
    w, v = goods[level]
    made += 1
    if weight + w <= cap:
        best = deep(goods, cap, level + 1, weight + w, value + v, best)
    made += 1
    return deep(goods, cap, level + 1, weight, value, best)


def widest(goods, cap):
    global made, space
    best = 0
    heap = [(-bound(goods, cap, 0, 0, 0), 0, 0, 0, 0)]
    while heap and -heap[0][0] > best:
        _, _, level, weight, value = heapq.heappop(heap)
        w, v = goods[level]
        for new_weight, new_value in ((weight + w, value + v), (weight, value)):
            number = made
            made += 1
            if new_weight > cap:
                continue
            best = max(best, new_value)
            limit = bound(goods, cap, level + 1, new_weight, new_value)
            if limit > best:
                heapq.heappush(heap, (-limit, number, level + 1, new_weight, new_value))
        space = max(space, len(heap))
    return best


def run(kind, n):
    goods = make(n)
    cap = sum(w for w, _ in goods) // 2
    if kind == "every":
        every(goods, 0)
    elif kind == "deep":
        deep(goods, cap, 0, 0, 0, 0)
    else:
        widest(goods, cap)` : `struct Node {
    int limit, level, weight, value, waiting;
};
struct Node nodes[2048];
int w[14], v[14], size, cap;

void build(int n) {  // 무게에 견준 값이 큰 것부터 놓는다
    int a[14];
    long long seed = n;
    size = n;
    cap = 0;
    for (int i = 0; i < n; i++) a[i] = i + 1;
    for (int i = n - 1; i > 0; i--) {
        seed = seed * 16807 % 2147483647;
        int j = (int)(seed % (i + 1)), keep = a[i];
        a[i] = a[j];
        a[j] = keep;
    }
    for (int i = 0; i < n; i++) {
        int weight = (a[i] * 11 + i * 3) % 9 + 12, value = weight + (a[i] * 2 + i) % 7 + 8, at = i;
        cap += weight;
        while (at > 0 && (value * w[at - 1] > v[at - 1] * weight || (value * w[at - 1] == v[at - 1] * weight && weight < w[at - 1]))) {
            w[at] = w[at - 1];
            v[at] = v[at - 1];
            at--;
        }
        w[at] = weight;
        v[at] = value;
    }
    cap /= 2;
}

int bound(int level, int weight, int value) {
    for (int i = level; i < size; i++) {
        if (weight + w[i] > cap) return value + (cap - weight) * v[i] / w[i];
        weight += w[i];
        value += v[i];
    }
    return value;
}

void every(int level) {
    if (level + 1 > space) space = level + 1;
    for (int i = 0; level < size && i < 2; i++) {
        made++;
        every(level + 1);
    }
}

int best;

void deep(int level, int weight, int value) {
    if (value > best) best = value;
    if (level + 1 > space) space = level + 1;
    if (level == size || bound(level, weight, value) <= best) return;
    made++;
    if (weight + w[level] <= cap) deep(level + 1, weight + w[level], value + v[level]);
    made++;
    deep(level + 1, weight, value);
}

void add(int level, int weight, int value) {
    int limit = weight > cap ? 0 : bound(level, weight, value);
    if (weight <= cap && value > best) best = value;
    nodes[made++] = (struct Node){limit, level, weight, value, limit > best};
}

void widest(void) {
    made = 0;
    add(0, 0, 0);
    while (1) {
        int pick = -1, count = 0;
        for (int i = 0; i < made; i++) {
            if (!nodes[i].waiting) continue;
            count++;
            if (pick < 0 || nodes[i].limit > nodes[pick].limit) pick = i;
        }
        if (count > space) space = count;
        if (pick < 0 || nodes[pick].limit <= best) return;
        struct Node now = nodes[pick];
        nodes[pick].waiting = 0;
        add(now.level + 1, now.weight + w[now.level], now.value + v[now.level]);
        add(now.level + 1, now.weight, now.value);
    }
}

void run(int kind, int n) {
    build(n);
    best = 0;
    if (kind == EVERY) every(0);
    else if (kind == DEEP) deep(0, 0, 0);
    else widest();
}`, [1, 1]),
};
