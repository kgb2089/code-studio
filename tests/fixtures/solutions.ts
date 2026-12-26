// 시작 코드의 풀이 자리에 넣는 검산용 답안이다. 앱에는 넣지 않는다.
export const solutions: Record<string, { python: string; c: string }> = {
  'CS-101': {
    python: `answer = 0
for i, t in enumerate(temps, 1):
    if t < 0:
        answer = i
        break
print(answer)`,
    c: `int answer = 0;
for (int i = 0; i < n && !answer; i++) if (temps[i] < 0) answer = i + 1;
printf("%d\\n", answer);`,
  },
  'CS-102': {
    python: `print(sum(x != y for x, y in zip(s, s[1:])))`,
    c: `int count = 0;
for (int i = 1; s[0] && s[i]; i++) count += s[i] != s[i - 1];
printf("%d\\n", count);`,
  },
  'CS-103': {
    python: `print(*cards[::-1])`,
    c: `for (int i = n - 1; i >= 0; i--) printf("%d%c", cards[i], i ? ' ' : '\\n');`,
  },
  'CS-104': {
    python: `print(people[k] if k < n else 0)`,
    c: `printf("%d\\n", k < n ? people[k] : 0);`,
  },
  'CS-105': {
    python: `print(sorted(values)[n // 2])`,
    c: `for (int i = 1; i < n; i++) {
    int v = values[i], j = i;
    while (j && values[j - 1] > v) { values[j] = values[j - 1]; j--; }
    values[j] = v;
}
printf("%d\\n", values[n / 2]);`,
  },
  'CS-106': {
    python: `print(min(ships, key=lambda p: (abs(p - x), p)))`,
    c: `int best = ships[0];
for (int i = 1; i < n; i++) {
    int d = abs(ships[i] - x), e = abs(best - x);
    if (d < e || (d == e && ships[i] < best)) best = ships[i];
}
printf("%d\\n", best);`,
  },
  'CS-107': {
    python: `linked = {v for edge in edges for v in edge}
print(n - len(linked))`,
    c: `int linked[101] = {0}, left = 0;
for (int i = 0; i < m; i++) linked[edges[i][0]] = linked[edges[i][1]] = 1;
for (int v = 1; v <= n; v++) left += !linked[v];
printf("%d\\n", left);`,
  },
  'CS-108': {
    python: `for _ in range(n - 1):
    a, b = b, a + b
print(a)`,
    c: `for (int i = 1; i < n; i++) { int next = a + b; a = b; b = next; }
printf("%d\\n", a);`,
  },
  'CS-201': {
    python: `total = best = sum(light[:k])
start = 1
for i in range(k, n):
    total += light[i] - light[i - k]
    if total > best:
        best, start = total, i - k + 2
print(start, best)`,
    c: `int total = 0, start = 1;
for (int i = 0; i < k; i++) total += light[i];
int best = total;
for (int i = k; i < n; i++) {
    total += light[i] - light[i - k];
    if (total > best) { best = total; start = i - k + 2; }
}
printf("%d %d\\n", start, best);`,
  },
  'CS-202': {
    python: `from itertools import groupby
print("".join(ch + str(len(list(g))) for ch, g in groupby(s)))`,
    c: `for (int i = 0; s[i];) {
    int j = i;
    while (s[j] == s[i]) j++;
    printf("%c%d", s[i], j - i);
    i = j;
}
printf("\\n");`,
  },
  'CS-203': {
    python: `kept = []
for v in records:
    if v:
        kept.append(v)
    elif kept:
        kept.pop()
print(len(kept), sum(kept))`,
    c: `int top = 0, sum = 0;
for (int i = 0; i < n; i++) {
    if (records[i]) sum += records[top++] = records[i];
    else if (top) sum -= records[--top];
}
printf("%d %d\\n", top, sum);`,
  },
  'CS-204': {
    python: `from collections import deque
line = deque((t, i) for i, t in enumerate(times, 1))
out = []
while line:
    t, i = line.popleft()
    if t > 1:
        line.append((t - 1, i))
    else:
        out.append(i)
print(*out)`,
    c: `int left = n;
while (left) for (int i = 0; i < n; i++) if (times[i] && --times[i] == 0) printf("%d%c", i + 1, --left ? ' ' : '\\n');`,
  },
  'CS-205': {
    python: `order = sorted(range(n), key=lambda i: (-photos[i][0], photos[i][1], i))
print(*[i + 1 for i in order])`,
    c: `for (int k = 0; k < n; k++) {
    int best = -1;
    for (int i = 0; i < n; i++) {
        if (photos[i][0] < 0) continue;
        if (best < 0 || photos[i][0] > photos[best][0] || (photos[i][0] == photos[best][0] && photos[i][1] < photos[best][1])) best = i;
    }
    photos[best][0] = -1;
    printf("%d%c", best + 1, k < n - 1 ? ' ' : '\\n');
}`,
  },
  'CS-206': {
    python: `from bisect import bisect_left, bisect_right
for l, r in queries:
    print(bisect_right(times, r) - bisect_left(times, l))`,
    c: `for (int i = 0; i < q; i++) {
    int cut[2];
    for (int side = 0; side < 2; side++) {
        int lo = 0, hi = n, key = queries[i][side] + side;
        while (lo < hi) { int mid = (lo + hi) / 2; if (times[mid] < key) lo = mid + 1; else hi = mid; }
        cut[side] = lo;
    }
    printf("%d\\n", cut[1] - cut[0]);
}`,
  },
  'CS-207': {
    python: `near = {v: set() for v in range(1, n + 1)}
for u, v in edges:
    near[u].add(v)
    near[v].add(u)
reached = set(near[1])
for v in near[1]:
    reached |= near[v]
print(len(reached - {1}))`,
    c: `int dist[101], count = 0;
for (int v = 1; v <= n; v++) dist[v] = v == 1 ? 0 : 9;
for (int round = 0; round < 2; round++) for (int i = 0; i < m; i++) {
    int u = edges[i][0], v = edges[i][1];
    if (dist[u] == round && dist[v] > round + 1) dist[v] = round + 1;
    if (dist[v] == round && dist[u] > round + 1) dist[u] = round + 1;
}
for (int v = 2; v <= n; v++) count += dist[v] <= 2;
printf("%d\\n", count);`,
  },
  'CS-208': {
    python: `skip = take = 0
for v in light:
    skip, take = max(skip, take), skip + v
print(max(skip, take))`,
    c: `int skip = 0, take = 0;
for (int i = 0; i < n; i++) {
    int old = skip;
    if (take > skip) skip = take;
    take = old + light[i];
}
printf("%d\\n", take > skip ? take : skip);`,
  },
  'CS-301': {
    python: `first = {0: 0}
total = best = 0
for i, v in enumerate(records, 1):
    total += v
    best = max(best, i - first.setdefault(total, i))
print(best)`,
    c: `static int first[200001];
int total = n, best = 0;
for (int i = 0; i <= 2 * n; i++) first[i] = -1;
first[n] = 0;
for (int i = 0; i < n; i++) {
    total += records[i];
    if (first[total] < 0) first[total] = i + 1;
    else if (i + 1 - first[total] > best) best = i + 1 - first[total];
}
printf("%d\\n", best);`,
  },
  'CS-302': {
    python: `size = (s + s).find(s, 1)
print(s[:size], len(s) // size)`,
    c: `int len = 0, size = 1;
while (s[len]) len++;
for (;; size++) {
    int same = len % size == 0;
    for (int i = size; same && i < len; i++) same = s[i] == s[i - size];
    if (same) break;
}
printf("%.*s %d\\n", size, s, len / size);`,
  },
  'CS-303': {
    python: `wait = [0] * n
stack = []
for i, h in enumerate(waves):
    while stack and waves[stack[-1]] < h:
        j = stack.pop()
        wait[j] = i - j
    stack.append(i)
print(*wait)`,
    c: `static int wait[100000], stack[100000];
int top = 0;
for (int i = 0; i < n; i++) {
    while (top && waves[stack[top - 1]] < waves[i]) { top--; wait[stack[top]] = i - stack[top]; }
    stack[top++] = i;
}
for (int i = 0; i < n; i++) printf("%d%c", wait[i], i < n - 1 ? ' ' : '\\n');`,
  },
  'CS-304': {
    python: `from collections import deque
ends = deque()
denied = last = 0
for t, w in books:
    while ends and ends[0] <= t:
        ends.popleft()
    if len(ends) == k:
        denied += 1
    else:
        last = max(last, t) + w
        ends.append(last)
print(denied, last)`,
    c: `static int ends[10000];
int front = 0, rear = 0, denied = 0, last = 0;
for (int i = 0; i < n; i++) {
    int t = books[i][0];
    while (front < rear && ends[front] <= t) front++;
    if (rear - front == k) { denied++; continue; }
    last = (last > t ? last : t) + books[i][1];
    ends[rear++] = last;
}
printf("%d %d\\n", denied, last);`,
  },
  'CS-305': {
    python: `total = end = 0
for s, e in sorted(spans):
    total += max(0, e - max(s, end))
    end = max(end, e)
print(total)`,
    c: `static int change[1000001];
int open = 0, total = 0;
for (int i = 0; i < n; i++) { change[spans[i][0]]++; change[spans[i][1]]--; }
for (int t = 0; t <= 1000000; t++) { open += change[t]; total += open > 0; }
printf("%d\\n", total);`,
  },
  'CS-306': {
    python: `lo, hi = max(weights), sum(weights)
while lo < hi:
    mid = (lo + hi) // 2
    boxes, load = 1, 0
    for w in weights:
        if load + w > mid:
            boxes, load = boxes + 1, 0
        load += w
    if boxes <= k:
        hi = mid
    else:
        lo = mid + 1
print(lo)`,
    c: `int lo = 0, hi = 0;
for (int i = 0; i < n; i++) { if (weights[i] > lo) lo = weights[i]; hi += weights[i]; }
while (lo < hi) {
    int mid = (lo + hi) / 2, boxes = 1, load = 0;
    for (int i = 0; i < n; i++) {
        if (load + weights[i] > mid) { boxes++; load = 0; }
        load += weights[i];
    }
    if (boxes <= k) hi = mid; else lo = mid + 1;
}
printf("%d\\n", lo);`,
  },
  'CS-307': {
    python: `import heapq
near = [[] for _ in range(n + 1)]
for u, v, w in links:
    near[u].append((v, w))
dist = {}
heap = [(0, 1)]
while heap:
    d, u = heapq.heappop(heap)
    if u in dist:
        continue
    dist[u] = d
    for v, w in near[u]:
        heapq.heappush(heap, (d + w, v))
print(max(dist.values()) if len(dist) == n else -1)`,
    c: `int dist[101], last = 0;
for (int v = 1; v <= n; v++) dist[v] = v == 1 ? 0 : 1000000000;
for (int round = 1; round < n; round++) for (int i = 0; i < m; i++) {
    int d = dist[links[i][0]] + links[i][2];
    if (dist[links[i][0]] < 1000000000 && d < dist[links[i][1]]) dist[links[i][1]] = d;
}
for (int v = 1; v <= n; v++) if (dist[v] > last) last = dist[v];
printf("%d\\n", last == 1000000000 ? -1 : last);`,
  },
  'CS-308': {
    python: `best = [[-1] * c for _ in range(r)]
for i in range(r):
    for j in range(c):
        if grid[i][j] < 0:
            continue
        if i == j == 0:
            best[i][j] = grid[i][j]
            continue
        before = max(best[i - 1][j] if i else -1, best[i][j - 1] if j else -1)
        if before >= 0:
            best[i][j] = before + grid[i][j]
print(best[-1][-1])`,
    c: `for (int i = 0; i < r; i++) for (int j = 0; j < c; j++) {
    if (grid[i][j] < 0 || i + j == 0) continue;
    int up = i ? grid[i - 1][j] : -1, left = j ? grid[i][j - 1] : -1;
    int before = up > left ? up : left;
    grid[i][j] = before < 0 ? -1 : before + grid[i][j];
}
printf("%d\\n", grid[r - 1][c - 1]);`,
  },
};
