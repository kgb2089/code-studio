import { extensionOf } from '../engines/languages';
import type { Language } from '../types/ide';
import { heap, raw } from './jsParts';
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
    javascript: { body: raw`let answer = 0;
for (let i = 0; i < n; i++) {
  if (temps[i] < 0) {
    answer = i + 1;
    break; // 처음 찾은 날에서 멈춘다
  }
}
console.log(answer);` },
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
    javascript: { body: raw`let count = 0;
for (let i = 1; i < s.length; i++) {
  if (s[i] !== s[i - 1]) count++; // 바로 앞 칸과 비교한다
}
console.log(count);` },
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
    javascript: { body: raw`const stack = [];
for (const card of cards) stack.push(card);
const order = [];
while (stack.length > 0) order.push(stack.pop()); // 맨 위의 엽서부터 꺼낸다
console.log(order.join(' '));` },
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
    javascript: { body: raw`console.log(k < n ? people[k] : 0); // 0부터 세므로 K+1번째 승객이다` },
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
    javascript: { body: raw`values.sort((a, b) => a - b); // 비교 함수가 없으면 글자 순서로 정렬한다
console.log(values[Math.floor(n / 2)]);` },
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
    javascript: { body: raw`let best = ships[0];
for (const ship of ships) {
  const gap = Math.abs(ship - x) - Math.abs(best - x);
  // 거리를 먼저, 같으면 좌표를 비교한다
  if (gap < 0 || (gap === 0 && ship < best)) best = ship;
}
console.log(best);` },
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
    javascript: { body: raw`const linked = Array(n + 1).fill(false);
for (const [u, v] of edges) {
  linked[u] = true;
  linked[v] = true;
}
let count = 0;
for (let v = 1; v <= n; v++) {
  if (!linked[v]) count++;
}
console.log(count);` },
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
    javascript: { body: raw`let today = a, next = b;
for (let day = 2; day <= n; day++) {
  [today, next] = [next, today + next]; // today는 day일째에 새로 난 개수가 된다
}
console.log(today);` },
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
    javascript: { body: raw`let total = 0;
for (let i = 0; i < k; i++) total += light[i];
let best = total, start = 1;
for (let i = k; i < n; i++) {
  total += light[i] - light[i - k]; // 들어온 값을 더하고 빠진 값을 뺀다
  if (total > best) {
    best = total;
    start = i - k + 2;
  }
}
console.log(start, best);` },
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
    javascript: { body: raw`const parts = [];
let start = 0;
while (start < s.length) {
  let end = start;
  while (end < s.length && s[end] === s[start]) end++;
  parts.push(s[start] + (end - start));
  start = end; // 다음 구간의 첫 위치로 옮긴다
}
console.log(parts.join(''));` },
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
    javascript: { body: raw`const orders = [];
for (const record of records) {
  if (record > 0) orders.push(record);
  else orders.pop(); // 비어 있으면 아무 일도 하지 않는다
}
console.log(orders.length, orders.reduce((sum, value) => sum + value, 0));` },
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
    javascript: { body: raw`const line = times.map((_, i) => i);
const order = [];
// shift 대신 앞에서부터 읽는 위치를 옮긴다
for (let front = 0; front < line.length; front++) {
  const person = line[front];
  times[person]--;
  if (times[person] > 0) line.push(person); // 시간이 남으면 맨 뒤로 간다
  else order.push(person + 1);
}
console.log(order.join(' '));` },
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
    javascript: { body: raw`// 점수는 큰 것부터, 시각과 번호는 작은 것부터
const order = photos.map(([score, time], i) => ({ score, time, id: i + 1 }));
order.sort((a, b) => b.score - a.score || a.time - b.time || a.id - b.id);
console.log(order.map(photo => photo.id).join(' '));` },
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
    javascript: { top: raw`// 조건에 맞는 첫 위치. 없으면 길이를 돌려준다.
function firstWhere(values, fits) {
  let low = 0, high = values.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (fits(values[middle])) high = middle;
    else low = middle + 1;
  }
  return low;
}`, body: raw`const answers = queries.map(([l, r]) => {
  const first = firstWhere(times, time => time >= l); // L 이상이 시작하는 위치
  const after = firstWhere(times, time => time > r); // R 초과가 시작하는 위치
  return after - first;
});
console.log(answers.join('\n'));` },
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
    javascript: { body: raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v] of edges) {
  near[u].push(v);
  near[v].push(u);
}
const reached = new Set(near[1]);
for (const v of near[1]) {
  for (const next of near[v]) reached.add(next); // 이웃의 이웃까지만 넣는다
}
reached.delete(1);
console.log(reached.size);` },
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
    javascript: { body: raw`let off = 0; // 마지막 조명을 끈 경우의 최대 합
let on = 0; // 마지막 조명을 켠 경우의 최대 합
for (const value of light) {
  [off, on] = [Math.max(off, on), off + value];
}
console.log(Math.max(off, on));` },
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
    javascript: { body: raw`const first = new Map([[0, 0]]); // 누적 합이 처음 나온 위치. 시작 전의 합은 0이다
let total = 0, best = 0;
records.forEach((record, i) => {
  total += record;
  if (first.has(total)) best = Math.max(best, i + 1 - first.get(total));
  else first.set(total, i + 1);
});
console.log(best);` },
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
    javascript: { body: raw`const { length } = s;
for (let size = 1; size <= length; size++) {
  // 나눠떨어지는 짧은 길이부터 확인한다
  if (length % size === 0 && s.slice(0, size).repeat(length / size) === s) {
    console.log(s.slice(0, size), length / size);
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
    javascript: { body: raw`const wait = Array(n).fill(0);
const stack = []; // 아직 답을 모르는 시각
for (let i = 0; i < n; i++) {
  while (stack.length > 0 && waves[stack.at(-1)] < waves[i]) {
    const j = stack.pop();
    wait[j] = i - j;
  }
  stack.push(i);
}
console.log(wait.join(' '));` },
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
    javascript: { body: raw`const ends = []; // 반납함에 넣은 책의 처리 종료 시각
let front = 0; // 아직 끝나지 않은 첫 책
let rejected = 0, last = 0;
for (const [arrive, work] of books) {
  while (front < ends.length && ends[front] <= arrive) front++;
  if (ends.length - front === k) {
    rejected++;
  } else {
    last = Math.max(last, arrive) + work;
    ends.push(last);
  }
}
console.log(rejected, last);` },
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
    javascript: { body: raw`spans.sort((a, b) => a[0] - b[0]);
let total = 0;
let end = 0; // 지금까지 센 구간의 가장 늦은 끝
for (const [start, finish] of spans) {
  if (finish > end) {
    total += finish - Math.max(start, end);
    end = finish;
  }
}
console.log(total);` },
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
    javascript: { body: raw`// 허용 무게가 limit일 때 필요한 상자 수
function boxesFor(limit) {
  let boxes = 1, load = 0;
  for (const weight of weights) {
    if (load + weight > limit) {
      boxes++;
      load = 0;
    }
    load += weight;
  }
  return boxes;
}

let low = 0, high = 0;
for (const weight of weights) {
  low = Math.max(low, weight);
  high += weight;
}
while (low < high) {
  const middle = Math.floor((low + high) / 2);
  if (boxesFor(middle) <= k) high = middle;
  else low = middle + 1;
}
console.log(low);` },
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
    javascript: { top: heap, body: raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v, w] of links) near[u].push([v, w]);
const arrival = new Map(); // 확정한 도착 시각
const heap = new Heap((a, b) => a[0] < b[0]);
heap.push([0, 1]);
let last = 0;
while (heap.size > 0) {
  const [time, u] = heap.pop();
  if (arrival.has(u)) continue;
  arrival.set(u, time); // 남은 것 중 가장 이르므로 확정한다
  last = time;
  for (const [v, w] of near[u]) {
    if (!arrival.has(v)) heap.push([time + w, v]);
  }
}
console.log(arrival.size === n ? last : -1);` },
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
    javascript: { body: raw`const best = grid.map(row => row.map(() => -1)); // -1은 갈 수 없음
best[0][0] = grid[0][0];
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) {
    if (grid[i][j] < 0) continue;
    const up = i > 0 ? best[i - 1][j] : -1;
    const left = j > 0 ? best[i][j - 1] : -1;
    if (Math.max(up, left) >= 0) best[i][j] = Math.max(up, left) + grid[i][j];
  }
}
console.log(best[r - 1][c - 1]);` },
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
  if (top && lang === 'javascript') lines.splice(1, 0, ...top.split('\n'), '');
  else if (top) lines.splice(lang === 'python' ? 1 : lines.indexOf('int main(void) {'), 0, ...top.split('\n'), ...(lang === 'c' ? [''] : []));
  return lines.join('\n');
}

export const modelAnswerName = (id: string, lang: Language) => id + '_예시풀이' + extensionOf(lang);

/** JavaScript로 풀 때 걸리기 쉬운 곳. 예시 풀이에 쓴 것부터 고른다. */
const cautions: readonly (readonly [uses: RegExp, text: string])[] = [
  [/BigInt\(/, '정수는 9,007,199,254,740,991까지만 정확합니다. 그보다 큰 곱은 BigInt로 바꾸어 계산하세요.'],
  [/new Heap\(/, 'JavaScript에는 힙이 없어 직접 만들어 씁니다. 넣을 때마다 배열을 정렬하면 느립니다.'],
  [/\.sort\(\((\w+), (\w+)\) =>|\.sort\(small\)/, 'sort()는 비교 함수가 없으면 글자 순서로 정렬해 10이 9보다 앞에 옵니다. 숫자는 sort((a, b) => a - b)로 정렬하세요.'],
  [/\?\.\[/, '없는 줄은 undefined라서 land[-1][0]처럼 읽으면 오류가 납니다. land[i]?.[j]로 읽으면 판 밖이 undefined가 됩니다.'],
  [/읽는 동안 뒤에 덧붙인다|let front = 0/, 'shift()는 남은 값을 모두 앞으로 당겨 느립니다. 큐는 읽는 위치를 옮기거나 for...of로 읽으면서 뒤에 덧붙이세요.'],
  [/class Node/, '객체를 담은 변수에는 연결만 들어 있습니다. next를 바꾸기 전에 다음 노드를 다른 변수에 적어 두세요.'],
  [/Array\.from\(\{ length: [^}]+\}, \(\) => /, 'Array(n).fill([])은 같은 배열 하나를 여러 칸에 넣습니다. 칸마다 새로 만들려면 Array.from을 쓰세요.'],
  [/new Map\(/, '객체의 키는 모두 글자로 바뀝니다. 숫자를 키로 셀 때는 Map을 쓰고, 처음 보는 키는 ?? 0으로 0을 대신 쓰세요.'],
  [/\[(\w+)\[[^\]]+\], \1\[[^\]]+\]\] = /, '[a[i], a[j]] = [a[j], a[i]]로 두 칸을 맞바꿉니다. 앞줄 끝에 세미콜론이 없으면 앞줄과 이어진 식으로 읽힙니다.'],
  [/Math\.floor\(/, '나눗셈은 소수까지 계산합니다. 몫은 Math.floor()로 내림하고, 음수의 나머지는 음수로 나옵니다.'],
  [/\.pop\(\)|\.at\(-1\)/, '비어 있는 배열에서 pop()이나 at(-1)을 쓰면 오류 없이 undefined가 나옵니다. 비었는지 먼저 확인하세요.'],
  [/\bs\[|of s\)/, '글자는 s[i]로 읽을 수 있지만 바꿀 수는 없습니다. 고친 글자는 배열에 모아 join(\'\')으로 잇습니다.'],
  [/\.join\(/, "배열을 console.log로 바로 출력하면 괄호와 쉼표가 나옵니다. join(' ')으로 이어서 출력하세요."],
  [/===/, '==는 글자와 숫자를 같다고 볼 때가 있습니다. 같은지는 ===로 비교하세요.'],
];
export function jsCautions(problem: CodingProblem): string {
  const { top = '', body } = (problem.pack?.answers ?? answers[problem.id]).javascript, code = top + '\n' + body;
  const found = cautions.filter(([uses]) => uses.test(code)).slice(0, 2).map(([, text]) => text);
  return (found.length ? found : ['입력으로 읽은 값은 글자입니다. Number로 바꾸지 않고 더하면 글자가 이어 붙습니다.']).join(' ');
}
