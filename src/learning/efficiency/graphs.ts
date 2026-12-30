import { program, spaceMetric, type Efficiency, type GrowthId, type Metric, type Variant } from './types';

const sizes = [8, 16, 32, 64, 128];
const kinds = [['tree', '목록 · 나무 모양'], ['path', '목록 · 한 줄'], ['full', '목록 · 모두 이어짐'], ['matrix', '표 · 나무 모양']] as const;

/** 정점은 0부터다. 표로 저장해도 그래프는 나무 모양 그대로다. */
export const linked = (kind: string, u: number, v: number) => u !== v && (kind === 'full' || (kind === 'path' ? Math.abs(u - v) === 1 : Math.floor((Math.max(u, v) - 1) / 2) === Math.min(u, v)));
const metrics: Metric[] = [{ id: 'check', label: '이웃 확인', what: '이웃인지, 이미 들렀는지 보려고 정점을 확인한 횟수입니다. 표로 저장하면 이웃이 아닌 칸도 확인합니다.' }, spaceMetric];

const pyGraph = `def linked(kind, u, v):
    if u == v:
        return False
    if kind == "full":
        return True
    if kind == "path":
        return abs(u - v) == 1
    return (max(u, v) - 1) // 2 == min(u, v)`;
const cGraph = `int linked(int kind, int u, int v) {
    int low = u < v ? u : v, high = u < v ? v : u;
    if (u == v) return 0;
    if (kind == FULL) return 1;
    if (kind == PATH) return high - low == 1;
    return (high - 1) / 2 == low;
}`;
const cStore = `// 목록이면 이웃만, 표이면 모든 정점을 차례로 확인한다.
int near[128][128], degree[128], grid[128][128];

void store(int kind, int n) {
    for (int u = 0; u < n; u++) {
        degree[u] = 0;
        for (int v = 0; v < n; v++) {
            grid[u][v] = linked(kind, u, v);
            if (kind == MATRIX || grid[u][v]) near[u][degree[u]++] = v;
        }
    }
}`;
const pyStore = `def store(kind, n):
    # 목록이면 이웃만, 표이면 모든 정점을 차례로 확인한다.
    grid = [[linked(kind, u, v) for v in range(n)] for u in range(n)]
    near = [[v for v in range(n) if kind == "matrix" or grid[u][v]] for u in range(n)]
    return grid, near`;

function visiting(topicId: string, title: string, space: readonly GrowthId[], notes: readonly string[], lesson: string[], walk: (near: number[][], open: (u: number, v: number) => boolean, c: { check: number; space: number }) => number, python: string, c: string): Efficiency {
  const checks: GrowthId[] = ['line', 'line', 'square', 'square'];
  const variants: Variant[] = kinds.map(([id, label], i) => ({ id, label, note: notes[i], growth: [checks[i], space[i]] }));
  const shape = { sizes, metrics, variants };
  return { ...shape, topicId, title, size: '정점의 수', lesson, group: 'graph',
    count(kind, n) {
      const near = Array.from({ length: n }, (_, u) => Array.from({ length: n }, (_, v) => v).filter(v => kind === 'matrix' || linked(kind, u, v))), counter = { check: 0, space: 1 };
      if (walk(near, (u, v) => linked(kind, u, v), counter) !== n) throw new Error('들르지 않은 정점이 있습니다.');
      return [counter.check, counter.space];
    },
    code: lang => program(lang, shape, lang === 'python' ? `${pyGraph}\n\n\n${pyStore}\n\n\n${python.trim()}` : `${cGraph}\n\n${cStore}\n\n${c.trim()}`, [0, 1]) };
}

export const depthFirst = visiting('algo-dfs', 'DFS', ['log', 'line', 'line', 'log'],
  ['간선이 정점보다 하나 적습니다. 간선마다 양쪽에서 한 번씩 확인합니다.', '갈림길 없이 한 줄로 이어져 끝까지 깊이 들어갑니다.', '모든 정점이 서로 이웃이라 간선이 n²/2개쯤입니다.', '같은 나무 모양을 표로 저장했습니다. 이웃이 두셋이어도 줄 전체를 확인합니다.'],
  ['그래프는 정점의 수 V만으로 말할 수 없습니다. 간선의 수 E까지 넣어 O(V + E)라고 적습니다. 모두 이어진 그래프는 E가 V²쯤이어서 n²의 선을 따릅니다.', '추가 공간은 겹쳐 불린 함수의 수입니다. 한 줄로 이어진 그래프에서 가장 깊어집니다. 같은 그래프를 BFS와 견주어 보세요.'],
  (near, open, c) => { const seen = near.map(() => false); let count = 0; const go = (u: number, depth: number) => { seen[u] = true; count++; c.space = Math.max(c.space, depth); for (const v of near[u]) { c.check++; if (open(u, v) && !seen[v]) go(v, depth + 1); } }; go(0, 1); return count; },
  `def visit(u, depth, grid, near, seen):
    global check, space
    seen[u] = True
    space = max(space, depth)
    for v in near[u]:
        check += 1
        if grid[u][v] and not seen[v]:
            visit(v, depth + 1, grid, near, seen)


def run(kind, n):
    grid, near = store(kind, n)
    seen = [False] * n
    visit(0, 1, grid, near, seen)
    assert all(seen)`,
  `int seen[128];

void visit(int u, int depth) {
    seen[u] = 1;
    if (depth > space) space = depth;
    for (int i = 0; i < degree[u]; i++) {
        int v = near[u][i];
        check++;
        if (grid[u][v] && !seen[v]) visit(v, depth + 1);
    }
}

void run(int kind, int n) {
    store(kind, n);
    for (int i = 0; i < n; i++) seen[i] = 0;
    visit(0, 1);
}`);

export const breadthFirst = visiting('algo-bfs', 'BFS', ['line', 'one', 'line', 'line'],
  ['간선이 정점보다 하나 적습니다. 간선마다 양쪽에서 한 번씩 확인합니다.', '언제나 다음 정점 하나만 기다립니다.', '첫 정점에서 나머지 모두가 한꺼번에 줄을 섭니다.', '같은 나무 모양을 표로 저장했습니다. 이웃이 두셋이어도 줄 전체를 확인합니다.'],
  ['이웃 확인 횟수는 DFS와 똑같습니다. 들르는 순서만 다르고 하는 일의 양은 같습니다.', '추가 공간은 가장 길었던 줄의 길이입니다. DFS는 깊은 그래프에서, BFS는 넓은 그래프에서 공간을 많이 씁니다.'],
  (near, open, c) => { const seen = near.map((_, u) => u === 0), queue = [0]; for (let head = 0; head < queue.length; head++) for (const v of near[queue[head]]) { c.check++; if (open(queue[head], v) && !seen[v]) { seen[v] = true; queue.push(v); c.space = Math.max(c.space, queue.length - head - 1); } } return queue.length; },
  `from collections import deque


def run(kind, n):
    global check, space
    grid, near = store(kind, n)
    seen = [False] * n
    seen[0] = True
    queue = deque([0])
    while queue:
        u = queue.popleft()
        for v in near[u]:
            check += 1
            if grid[u][v] and not seen[v]:
                seen[v] = True
                queue.append(v)
                space = max(space, len(queue))
    assert all(seen)`,
  `void run(int kind, int n) {
    int seen[128] = {1}, queue[128] = {0}, head = 0, tail = 1;
    store(kind, n);
    while (head < tail) {
        int u = queue[head++];
        for (int i = 0; i < degree[u]; i++) {
            int v = near[u][i];
            check++;
            if (grid[u][v] && !seen[v]) {
                seen[v] = 1;
                queue[tail++] = v;
                if (tail - head > space) space = tail - head;
            }
        }
    }
}`);

const dijkstraShape = {
  sizes, metrics: [{ id: 'compare', label: '거리 비교', what: '더 가까운 정점을 고르거나 거리를 고칠지 정하려고 두 거리를 견준 횟수입니다. 힙 안에서 견준 것도 셉니다.' }, spaceMetric] as Metric[],
  variants: [
    { id: 'heap_sparse', label: '힙 · 길이 적음', note: '정점마다 길이 네 개쯤입니다. 길마다 힙을 조금씩만 오르내립니다.', growth: ['nlog', 'line'] },
    { id: 'scan_sparse', label: '훑기 · 길이 적음', note: '길이 적어도 매번 모든 정점을 훑어 가장 가까운 곳을 찾습니다.', growth: ['square', 'line'] },
    { id: 'heap_full', label: '힙 · 모두 이어짐', note: '길이 n²/2개쯤이라 길을 확인하는 일만으로 n²입니다.', growth: ['square', undefined] },
    { id: 'scan_full', label: '훑기 · 모두 이어짐', note: '훑는 일과 길을 확인하는 일이 모두 n²입니다.', growth: ['square', 'line'] },
  ] as Variant[],
};
/** 길이 적으면 다음 정점, 그리고 5를 곱하고 3을 더한 자리의 정점으로만 이어진다. */
export const cost = (full: boolean, u: number, v: number, n: number) => { const joined = (a: number, b: number) => (a + 1) % n === b || (a * 5 + 3) % n === b; return u !== v && (full || joined(u, v) || joined(v, u)) ? ((u + 1) * (v + 1) * 577 + (u + v) * 211) % 991 + 1 : 0; };
export function shortest(kind: string, n: number, from = 0): number[] {
  let compare = 0, space = n;
  const full = kind.endsWith('full'), dist = Array(n).fill(Infinity) as number[], done = Array(n).fill(false) as boolean[], heap: [number, number][] = [];
  const less = (x: number, y: number) => { compare++; return x < y; };
  const push = (d: number, v: number) => { let at = heap.length; heap.push([d, v]); while (at > 0) { const up = (at - 1) >> 1; if (!less(d, heap[up][0])) break; heap[at] = heap[up]; at = up; } heap[at] = [d, v]; };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (!heap.length) return top; let at = 0; while (2 * at + 1 < heap.length) { let child = 2 * at + 1; if (child + 1 < heap.length && less(heap[child + 1][0], heap[child][0])) child++; if (!less(heap[child][0], last[0])) break; heap[at] = heap[child]; at = child; } heap[at] = last; return top; };
  const relax = (u: number) => { for (let v = 0; v < n; v++) { const w = cost(full, u, v, n); if (!w) continue; if (less(dist[u] + w, dist[v])) { dist[v] = dist[u] + w; if (kind.startsWith('heap')) { push(dist[v], v); space = Math.max(space, n + heap.length); } } } };
  dist[from] = 0;
  if (kind.startsWith('heap')) { push(0, from); while (heap.length) { const [d, u] = pop(); if (d === dist[u] && !done[u]) { done[u] = true; relax(u); } } }
  else for (let round = 0; round < n; round++) { let best = -1; for (let v = 0; v < n; v++) if (!done[v] && (best < 0 || less(dist[v], dist[best]))) best = v; done[best] = true; relax(best); }
  return [compare, space];
}
/** 길의 값, 힙에 넣고 꺼내기. 모든 쌍 최단 경로도 함께 쓴다. */
export const pyRoads = `FAR = 10**9


def cost(full, u, v, n):
    # 길이 적으면 다음 정점, 그리고 5를 곱하고 3을 더한 자리의 정점으로만 이어진다.
    joined = v in ((u + 1) % n, (u * 5 + 3) % n) or u in ((v + 1) % n, (v * 5 + 3) % n)
    if u == v or not (full or joined):
        return 0
    return ((u + 1) * (v + 1) * 577 + (u + v) * 211) % 991 + 1


def less(x, y):
    global compare
    compare += 1
    return x < y


def push(heap, item):
    at = len(heap)
    heap.append(item)
    while at > 0 and less(item[0], heap[(at - 1) // 2][0]):
        heap[at] = heap[(at - 1) // 2]
        at = (at - 1) // 2
    heap[at] = item


def pop(heap):
    top, last = heap[0], heap.pop()
    if not heap:
        return top
    at = 0
    while 2 * at + 1 < len(heap):
        child = 2 * at + 1
        if child + 1 < len(heap) and less(heap[child + 1][0], heap[child][0]):
            child += 1
        if not less(heap[child][0], last[0]):
            break
        heap[at] = heap[child]
        at = child
    heap[at] = last
    return top`;
export const cRoads = `#define FAR 1000000000

struct Item {
    int dist, place;
};
struct Item heap[16384];
int size;

// 길이 적으면 다음 정점, 그리고 5를 곱하고 3을 더한 자리의 정점으로만 이어진다.
int cost(int full, int u, int v, int n) {
    int joined = (u + 1) % n == v || (u * 5 + 3) % n == v || (v + 1) % n == u || (v * 5 + 3) % n == u;
    if (u == v || !(full || joined)) return 0;
    return ((u + 1) * (v + 1) * 577 + (u + v) * 211) % 991 + 1;
}

int less(int x, int y) {
    compare++;
    return x < y;
}

void push(int dist, int place) {
    int at = size++;
    while (at > 0 && less(dist, heap[(at - 1) / 2].dist)) {
        heap[at] = heap[(at - 1) / 2];
        at = (at - 1) / 2;
    }
    heap[at] = (struct Item){dist, place};
}

struct Item pop(void) {
    struct Item top = heap[0], last = heap[--size];
    int at = 0;
    while (2 * at + 1 < size) {
        int child = 2 * at + 1;
        if (child + 1 < size && less(heap[child + 1].dist, heap[child].dist)) child++;
        if (!less(heap[child].dist, last.dist)) break;
        heap[at] = heap[child];
        at = child;
    }
    heap[at] = last;
    return top;
}`;
export const dijkstra: Efficiency = {
  ...dijkstraShape, topicId: 'algo-dijkstra', title: '다익스트라', size: '정점의 수',
  lesson: ['길이 적을 때는 힙을 쓰는 쪽이 훨씬 적게 견줍니다. 지도나 도로처럼 정점마다 길이 몇 개뿐인 그래프가 여기에 들어갑니다.', '모든 정점이 이어져 있으면 두 방법이 모두 n²을 따릅니다. 이때는 단순하게 훑는 방법도 나쁘지 않습니다. 이론에서는 힙을 쓰는 방법을 O((V + E) log V)라고 적습니다. 힙에 넣는 일이 가장 많을 때의 값입니다.'],
  count: shortest,
  code: lang => program(lang, dijkstraShape, lang === 'python' ? `${pyRoads}


def run(kind, n):
    global space
    use_heap, full = kind.startswith("heap"), kind.endswith("full")
    dist, done = [FAR] * n, [False] * n
    heap = []
    dist[0] = 0
    space = n
    if use_heap:
        push(heap, (0, 0))
    while use_heap and heap or not use_heap and not all(done):
        if use_heap:
            d, u = pop(heap)
            if d != dist[u] or done[u]:
                continue
        else:
            u = -1
            for v in range(n):
                if not done[v] and (u < 0 or less(dist[v], dist[u])):
                    u = v
        done[u] = True
        for v in range(n):
            w = cost(full, u, v, n)
            if w and less(dist[u] + w, dist[v]):
                dist[v] = dist[u] + w
                if use_heap:
                    push(heap, (dist[v], v))
                    space = max(space, n + len(heap))` : `${cRoads}

void run(int kind, int n) {
    int use_heap = kind == HEAP_SPARSE || kind == HEAP_FULL, full = kind == HEAP_FULL || kind == SCAN_FULL;
    int dist[128], done[128] = {0}, left = n;
    for (int i = 0; i < n; i++) dist[i] = i ? FAR : 0;
    space = n;
    size = 0;
    if (use_heap) push(0, 0);
    while (use_heap ? size > 0 : left > 0) {
        int u = -1;
        if (use_heap) {
            struct Item near = pop();
            u = near.place;
            if (near.dist != dist[u] || done[u]) continue;
        } else {
            for (int v = 0; v < n; v++) {
                if (!done[v] && (u < 0 || less(dist[v], dist[u]))) u = v;
            }
        }
        done[u] = 1;
        left--;
        for (int v = 0; v < n; v++) {
            int w = cost(full, u, v, n);
            if (w && less(dist[u] + w, dist[v])) {
                dist[v] = dist[u] + w;
                if (use_heap) {
                    push(dist[v], v);
                    if (n + size > space) space = n + size;
                }
            }
        }
    }
}`, [0, 1]),
};
