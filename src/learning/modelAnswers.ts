import type { Language } from '../types/ide';
import type { CodingProblem } from './problemBank';
import { solveHere, starterCode } from './problemSolve';

/** top은 import나 전역 배열처럼 입력을 읽기 전에 둘 코드, body는 시작 코드의 풀이 자리에 들어갈 코드다. */
export interface AnswerPart { top?: string; body: string }

const answers: Record<string, Record<Language, AnswerPart>> = {
  'CS-101': {
    python: { body: `answer = 0
for day, temp in enumerate(temps, 1):
    if temp < 0:
        answer = day
        break  # 처음 찾은 날에서 멈춘다
print(answer)` },
    c: { body: `int answer = 0;
for (int i = 0; i < n; i++) {
    if (temps[i] < 0) {
        answer = i + 1;
        break;  // 처음 찾은 날에서 멈춘다
    }
}
printf("%d\\n", answer);` },
  },
  'CS-102': {
    python: { body: `count = 0
for i in range(1, len(s)):
    if s[i] != s[i - 1]:  # 바로 앞 칸과 비교한다
        count += 1
print(count)` },
    c: { body: `int count = 0;
for (int i = 1; s[i] != '\\0'; i++) {
    if (s[i] != s[i - 1]) {  // 바로 앞 칸과 비교한다
        count++;
    }
}
printf("%d\\n", count);` },
  },
  'CS-103': {
    python: { body: `stack = []
for card in cards:
    stack.append(card)
order = []
while stack:
    order.append(stack.pop())  # 맨 위의 엽서부터 꺼낸다
print(*order)` },
    c: { body: `// 마지막에 쌓은 엽서부터 거꾸로 읽는다
for (int i = n - 1; i >= 0; i--) {
    printf("%d", cards[i]);
    printf(i > 0 ? " " : "\\n");
}` },
  },
  'CS-104': {
    python: { body: `if k < n:
    print(people[k])  # 0부터 세므로 K+1번째 승객이다
else:
    print(0)` },
    c: { body: `if (k < n) {
    printf("%d\\n", people[k]);  // 0부터 세므로 K+1번째 승객이다
} else {
    printf("0\\n");
}` },
  },
  'CS-105': {
    python: { body: `values.sort()
print(values[n // 2])` },
    c: { body: `// 삽입 정렬: 앞쪽은 항상 정렬되어 있다
for (int i = 1; i < n; i++) {
    int value = values[i];
    int j = i - 1;
    while (j >= 0 && values[j] > value) {
        values[j + 1] = values[j];
        j--;
    }
    values[j + 1] = value;
}
printf("%d\\n", values[n / 2]);` },
  },
  'CS-106': {
    python: { body: `best = ships[0]
for ship in ships:
    # 거리를 먼저, 같으면 좌표를 비교한다
    if (abs(ship - x), ship) < (abs(best - x), best):
        best = ship
print(best)` },
    c: { body: `int best = ships[0];
for (int i = 1; i < n; i++) {
    int distance = abs(ships[i] - x);
    int shortest = abs(best - x);
    if (distance < shortest || (distance == shortest && ships[i] < best)) {
        best = ships[i];
    }
}
printf("%d\\n", best);` },
  },
  'CS-107': {
    python: { body: `linked = [False] * (n + 1)
for u, v in edges:
    linked[u] = True
    linked[v] = True
count = 0
for v in range(1, n + 1):
    if not linked[v]:
        count += 1
print(count)` },
    c: { body: `int linked[101] = {0};
for (int i = 0; i < m; i++) {
    linked[edges[i][0]] = 1;
    linked[edges[i][1]] = 1;
}
int count = 0;
for (int v = 1; v <= n; v++) {
    if (!linked[v]) {
        count++;
    }
}
printf("%d\\n", count);` },
  },
  'CS-108': {
    python: { body: `for day in range(2, n + 1):
    a, b = b, a + b  # a는 day일째에 새로 난 개수가 된다
print(a)` },
    c: { body: `for (int day = 2; day <= n; day++) {
    int next = a + b;
    a = b;  // a는 day일째에 새로 난 개수가 된다
    b = next;
}
printf("%d\\n", a);` },
  },
  'CS-201': {
    python: { body: `total = sum(light[:k])
best = total
start = 1
for i in range(k, n):
    total += light[i] - light[i - k]  # 들어온 값을 더하고 빠진 값을 뺀다
    if total > best:
        best = total
        start = i - k + 2
print(start, best)` },
    c: { body: `int total = 0;
for (int i = 0; i < k; i++) {
    total += light[i];
}
int best = total;
int start = 1;
for (int i = k; i < n; i++) {
    total += light[i] - light[i - k];  // 들어온 값을 더하고 빠진 값을 뺀다
    if (total > best) {
        best = total;
        start = i - k + 2;
    }
}
printf("%d %d\\n", start, best);` },
  },
  'CS-202': {
    python: { body: `parts = []
start = 0
while start < len(s):
    end = start
    while end < len(s) and s[end] == s[start]:
        end += 1
    parts.append(s[start] + str(end - start))
    start = end  # 다음 구간의 첫 위치로 옮긴다
print("".join(parts))` },
    c: { body: `int start = 0;
while (s[start] != '\\0') {
    int end = start;
    while (s[end] == s[start]) {
        end++;
    }
    printf("%c%d", s[start], end - start);
    start = end;  // 다음 구간의 첫 위치로 옮긴다
}
printf("\\n");` },
  },
  'CS-203': {
    python: { body: `orders = []
for record in records:
    if record > 0:
        orders.append(record)
    elif orders:  # 취소할 주문이 있을 때만 뺀다
        orders.pop()
print(len(orders), sum(orders))` },
    c: { top: 'int orders[10000];', body: `int count = 0;
int total = 0;
for (int i = 0; i < n; i++) {
    if (records[i] > 0) {
        orders[count] = records[i];
        count++;
        total += records[i];
    } else if (count > 0) {  // 취소할 주문이 있을 때만 뺀다
        count--;
        total -= orders[count];
    }
}
printf("%d %d\\n", count, total);` },
  },
  'CS-204': {
    python: { top: 'from collections import deque\n', body: `line = deque(range(n))
order = []
while line:
    person = line.popleft()
    times[person] -= 1
    if times[person] > 0:
        line.append(person)  # 시간이 남으면 맨 뒤로 간다
    else:
        order.append(person + 1)
print(*order)` },
    c: { body: `int left = n;
while (left > 0) {
    // 줄을 한 바퀴 돌며 남은 사람이 1분씩 쓴다
    for (int i = 0; i < n; i++) {
        if (times[i] == 0) {
            continue;
        }
        times[i]--;
        if (times[i] == 0) {
            left--;
            printf("%d", i + 1);
            printf(left > 0 ? " " : "\\n");
        }
    }
}` },
  },
  'CS-205': {
    python: { body: `# 점수는 큰 것부터, 시각과 번호는 작은 것부터
order = sorted(range(n), key=lambda i: (-photos[i][0], photos[i][1], i))
print(*[i + 1 for i in order])` },
    c: { top: `int order[1000];

// 점수는 큰 것부터, 시각과 번호는 작은 것부터
int compare(const void *a, const void *b) {
    int i = *(const int *)a;
    int j = *(const int *)b;
    if (photos[i][0] != photos[j][0]) {
        return photos[j][0] - photos[i][0];
    }
    if (photos[i][1] != photos[j][1]) {
        return photos[i][1] - photos[j][1];
    }
    return i - j;
}`, body: `for (int i = 0; i < n; i++) {
    order[i] = i;
}
qsort(order, n, sizeof(order[0]), compare);
for (int i = 0; i < n; i++) {
    printf("%d", order[i] + 1);
    printf(i < n - 1 ? " " : "\\n");
}` },
  },
  'CS-206': {
    python: { top: 'from bisect import bisect_left, bisect_right\n', body: `for l, r in queries:
    first = bisect_left(times, l)  # L 이상이 시작하는 위치
    after = bisect_right(times, r)  # R 초과가 시작하는 위치
    print(after - first)` },
    c: { top: `// 앞의 n개 중 value 이상이 처음 나오는 위치. 없으면 n
int lower(int n, int value) {
    int low = 0;
    int high = n;
    while (low < high) {
        int middle = (low + high) / 2;
        if (times[middle] < value) {
            low = middle + 1;
        } else {
            high = middle;
        }
    }
    return low;
}`, body: `for (int i = 0; i < q; i++) {
    int first = lower(n, queries[i][0]);
    int after = lower(n, queries[i][1] + 1);  // R 초과는 R+1 이상과 같다
    printf("%d\\n", after - first);
}` },
  },
  'CS-207': {
    python: { body: `near = [[] for _ in range(n + 1)]
for u, v in edges:
    near[u].append(v)
    near[v].append(u)
reached = set(near[1])
for v in near[1]:
    reached.update(near[v])  # 이웃의 이웃까지만 넣는다
reached.discard(1)
print(len(reached))` },
    c: { body: `int distance[101];
for (int v = 1; v <= n; v++) {
    distance[v] = 9;
}
distance[1] = 0;
// 첫 번째는 거리 1, 두 번째는 거리 2인 곳을 찾는다
for (int step = 1; step <= 2; step++) {
    for (int i = 0; i < m; i++) {
        int u = edges[i][0];
        int v = edges[i][1];
        if (distance[u] == step - 1 && distance[v] > step) {
            distance[v] = step;
        }
        if (distance[v] == step - 1 && distance[u] > step) {
            distance[u] = step;
        }
    }
}
int count = 0;
for (int v = 2; v <= n; v++) {
    if (distance[v] <= 2) {
        count++;
    }
}
printf("%d\\n", count);` },
  },
  'CS-208': {
    python: { body: `off = 0  # 마지막 조명을 끈 경우의 최대 합
on = 0  # 마지막 조명을 켠 경우의 최대 합
for value in light:
    off, on = max(off, on), off + value
print(max(off, on))` },
    c: { body: `int off = 0;  // 마지막 조명을 끈 경우의 최대 합
int on = 0;   // 마지막 조명을 켠 경우의 최대 합
for (int i = 0; i < n; i++) {
    int before = off;
    if (on > off) {
        off = on;
    }
    on = before + light[i];
}
printf("%d\\n", on > off ? on : off);` },
  },
  'CS-301': {
    python: { body: `first = {0: 0}  # 누적 합이 처음 나온 위치. 시작 전의 합은 0이다
total = 0
best = 0
for i, record in enumerate(records, 1):
    total += record
    if total in first:
        best = max(best, i - first[total])
    else:
        first[total] = i
print(best)` },
    c: { top: '// 누적 합이 처음 나온 위치. 합에 n을 더해 0부터 센다\nint first[200001];', body: `for (int i = 0; i <= 2 * n; i++) {
    first[i] = -1;
}
int total = n;
int best = 0;
first[total] = 0;
for (int i = 1; i <= n; i++) {
    total += records[i - 1];
    if (first[total] == -1) {
        first[total] = i;
    } else if (i - first[total] > best) {
        best = i - first[total];
    }
}
printf("%d\\n", best);` },
  },
  'CS-302': {
    python: { body: `length = len(s)
for size in range(1, length + 1):
    # 나눠떨어지는 짧은 길이부터 확인한다
    if length % size == 0 and s[:size] * (length // size) == s:
        print(s[:size], length // size)
        break` },
    c: { body: `int length = 0;
while (s[length] != '\\0') {
    length++;
}
for (int size = 1; size <= length; size++) {
    if (length % size != 0) {
        continue;
    }
    int same = 1;
    for (int i = size; i < length; i++) {
        if (s[i] != s[i - size]) {
            same = 0;
            break;
        }
    }
    if (same) {
        printf("%.*s %d\\n", size, s, length / size);
        break;
    }
}` },
  },
  'CS-303': {
    python: { body: `wait = [0] * n
stack = []  # 아직 답을 모르는 시각
for i in range(n):
    while stack and waves[stack[-1]] < waves[i]:
        j = stack.pop()
        wait[j] = i - j
    stack.append(i)
print(*wait)` },
    c: { top: 'int wait[100000];\nint stack[100000];  // 아직 답을 모르는 시각', body: `int count = 0;
for (int i = 0; i < n; i++) {
    while (count > 0 && waves[stack[count - 1]] < waves[i]) {
        count--;
        wait[stack[count]] = i - stack[count];
    }
    stack[count] = i;
    count++;
}
for (int i = 0; i < n; i++) {
    printf("%d", wait[i]);
    printf(i < n - 1 ? " " : "\\n");
}` },
  },
  'CS-304': {
    python: { top: 'from collections import deque\n', body: `ends = deque()  # 반납함에 있는 책의 처리 종료 시각
rejected = 0
last = 0
for arrive, work in books:
    while ends and ends[0] <= arrive:
        ends.popleft()
    if len(ends) == k:
        rejected += 1
    else:
        last = max(last, arrive) + work
        ends.append(last)
print(rejected, last)` },
    c: { top: 'int ends[10000];  // 받은 책의 처리 종료 시각', body: `int front = 0;
int rear = 0;
int rejected = 0;
int last = 0;
for (int i = 0; i < n; i++) {
    int arrive = books[i][0];
    int work = books[i][1];
    while (front < rear && ends[front] <= arrive) {
        front++;
    }
    if (rear - front == k) {
        rejected++;
        continue;
    }
    if (last < arrive) {
        last = arrive;  // 쉬고 있었다면 도착하자마자 시작한다
    }
    last += work;
    ends[rear] = last;
    rear++;
}
printf("%d %d\\n", rejected, last);` },
  },
  'CS-305': {
    python: { body: `spans.sort()
total = 0
end = 0  # 지금까지 센 구간의 가장 늦은 끝
for start, finish in spans:
    if finish > end:
        total += finish - max(start, end)
        end = finish
print(total)` },
    c: { top: `// 시작 시각이 이른 구간부터 놓는다
int compare(const void *a, const void *b) {
    const int *x = a;
    const int *y = b;
    return x[0] - y[0];
}`, body: `qsort(spans, n, sizeof(spans[0]), compare);
int total = 0;
int end = 0;  // 지금까지 센 구간의 가장 늦은 끝
for (int i = 0; i < n; i++) {
    int start = spans[i][0];
    int finish = spans[i][1];
    if (finish <= end) {
        continue;
    }
    if (start < end) {
        start = end;  // 이미 센 부분은 뺀다
    }
    total += finish - start;
    end = finish;
}
printf("%d\\n", total);` },
  },
  'CS-306': {
    python: { top: `
def boxes_for(limit):
    """허용 무게가 limit일 때 필요한 상자 수"""
    boxes = 1
    load = 0
    for weight in weights:
        if load + weight > limit:
            boxes += 1
            load = 0
        load += weight
    return boxes

`, body: `low = max(weights)
high = sum(weights)
while low < high:
    middle = (low + high) // 2
    if boxes_for(middle) <= k:
        high = middle
    else:
        low = middle + 1
print(low)` },
    c: { top: `// 허용 무게가 limit일 때 필요한 상자 수
int boxes_for(int n, int limit) {
    int boxes = 1;
    int load = 0;
    for (int i = 0; i < n; i++) {
        if (load + weights[i] > limit) {
            boxes++;
            load = 0;
        }
        load += weights[i];
    }
    return boxes;
}`, body: `int low = 0;
int high = 0;
for (int i = 0; i < n; i++) {
    if (weights[i] > low) {
        low = weights[i];
    }
    high += weights[i];
}
while (low < high) {
    int middle = (low + high) / 2;
    if (boxes_for(n, middle) <= k) {
        high = middle;
    } else {
        low = middle + 1;
    }
}
printf("%d\\n", low);` },
  },
  'CS-307': {
    python: { top: 'import heapq\n', body: `near = [[] for _ in range(n + 1)]
for u, v, w in links:
    near[u].append((v, w))
arrival = {}  # 확정한 도착 시각
heap = [(0, 1)]
while heap:
    time, u = heapq.heappop(heap)
    if u in arrival:
        continue
    arrival[u] = time  # 남은 것 중 가장 이르므로 확정한다
    for v, w in near[u]:
        if v not in arrival:
            heapq.heappush(heap, (time + w, v))
print(max(arrival.values()) if len(arrival) == n else -1)` },
    c: { body: `const int FAR = 1000000000;
int arrival[101];
int done[101] = {0};
for (int v = 1; v <= n; v++) {
    arrival[v] = FAR;
}
arrival[1] = 0;
int last = 0;
for (int round = 0; round < n; round++) {
    int u = 0;
    for (int v = 1; v <= n; v++) {
        if (!done[v] && (u == 0 || arrival[v] < arrival[u])) {
            u = v;
        }
    }
    done[u] = 1;  // 남은 것 중 가장 이르므로 확정한다
    last = arrival[u];
    if (last == FAR) {
        break;
    }
    for (int i = 0; i < m; i++) {
        int v = links[i][1];
        if (links[i][0] == u && last + links[i][2] < arrival[v]) {
            arrival[v] = last + links[i][2];
        }
    }
}
printf("%d\\n", last == FAR ? -1 : last);` },
  },
  'CS-308': {
    python: { body: `best = [[-1] * c for _ in range(r)]  # -1은 갈 수 없음
best[0][0] = grid[0][0]
for i in range(r):
    for j in range(c):
        if grid[i][j] < 0:
            continue
        up = best[i - 1][j] if i > 0 else -1
        left = best[i][j - 1] if j > 0 else -1
        if max(up, left) >= 0:
            best[i][j] = max(up, left) + grid[i][j]
print(best[r - 1][c - 1])` },
    c: { body: `// 격자에 그 칸까지 모은 최댓값을 덮어쓴다. -1은 갈 수 없음
for (int i = 0; i < r; i++) {
    for (int j = 0; j < c; j++) {
        if (grid[i][j] < 0 || i + j == 0) {
            continue;
        }
        int up = i > 0 ? grid[i - 1][j] : -1;
        int left = j > 0 ? grid[i][j - 1] : -1;
        int before = up > left ? up : left;
        if (before < 0) {
            grid[i][j] = -1;
        } else {
            grid[i][j] += before;
        }
    }
}
printf("%d\\n", grid[r - 1][c - 1]);` },
  },
};

/** 시작 코드와 같은 방법으로 입력을 읽는 완성된 프로그램 */
export function modelAnswer(problem: CodingProblem, lang: Language): string {
  if (problem.own) return problem.own.answers[lang] ?? '';
  const { top, body } = (problem.pack?.answers ?? answers[problem.id])[lang];
  const lines = starterCode(problem, lang).split('\n');
  const at = lines.findIndex(line => line.includes(solveHere));
  const indent = lang === 'c' ? '    ' : '';
  lines.splice(at, 1, ...body.split('\n').map(line => line && indent + line));
  if (top) lines.splice(lang === 'python' ? 1 : lines.indexOf('int main(void) {'), 0, ...top.split('\n'), ...(lang === 'c' ? [''] : []));
  return lines.join('\n');
}

export const modelAnswerName = (id: string, lang: Language) => id + '_예시풀이' + (lang === 'python' ? '.py' : '.c');
