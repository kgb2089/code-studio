// 공개 예시 두 쌍은 통과하지만 틀린 풀이다. 시작 코드의 풀이 자리에 넣는다. 앱에는 넣지 않는다.
export const wrongSolutions: Record<string, { mistake: string; python: string }> = {
  'CS-101': { mistake: '첫날을 건너뜀', python: `print(next((i + 1 for i in range(1, n) if temps[i] < 0), 0))` },
  'CS-102': { mistake: '같은 색 조합을 한 번만 셈', python: `print(len({(x, y) for x, y in zip(s, s[1:]) if x != y}))` },
  'CS-103': { mistake: '숫자가 아니라 글자를 뒤집음', python: `print(" ".join(str(v) for v in cards)[::-1])` },
  'CS-104': { mistake: '정원과 승객 수가 같을 때를 빠뜨림', python: `print(0 if k > n else people[k])` },
  'CS-105': { mistake: '문자열로 정렬', python: `print(sorted(map(str, values))[n // 2])` },
  'CS-106': { mistake: '거리가 같을 때 먼저 나온 배를 고름', python: `print(min(ships, key=lambda p: abs(p - x)))` },
  'CS-107': { mistake: '모든 연결이 한 덩어리라고 가정', python: `print(n - m - (m > 0))` },
  'CS-108': { mistake: '둘째 날에도 두 날의 합을 냄', python: `if n == 1:
    print(a)
else:
    if n == 2:
        n = 3
    for _ in range(n - 2):
        a, b = b, a + b
    print(b)` },
  'CS-201': { mistake: '마지막 구간을 빠뜨림', python: `best = max(range(max(1, n - k)), key=lambda i: sum(light[i:i + k]))
print(best + 1, sum(light[best:best + k]))` },
  'CS-202': { mistake: '반복 횟수를 두 자리까지만 씀', python: `from itertools import groupby
print("".join(ch + str(len(list(g)))[:2] for ch, g in groupby(s)))` },
  'CS-203': { mistake: '직전 주문 하나만 기억', python: `count = total = last = 0
for v in records:
    if v:
        count, total, last = count + 1, total + v, v
    elif last:
        count, total, last = count - 1, total - last, 0
print(count, total)` },
  'CS-204': { mistake: '시간을 문자열로 비교', python: `print(*[i + 1 for i in sorted(range(n), key=lambda i: str(times[i]))])` },
  'CS-205': { mistake: '점수와 시각을 문자열로 비교', python: `print(*[i + 1 for i in sorted(range(n), key=lambda i: (-photos[i][0], str(photos[i][1])))])` },
  'CS-206': { mistake: '모든 신호보다 늦은 요청에서 범위를 벗어남', python: `from bisect import bisect_left, bisect_right
for l, r in queries:
    i = bisect_left(times, l)
    print(0 if times[i] > r else bisect_right(times, r) - i)` },
  'CS-207': { mistake: '간선을 한 방향으로만 읽음', python: `near = {v: set() for v in range(1, n + 1)}
for u, v in edges:
    near[u].add(v)
reached = set(near[1])
for v in near[1]:
    reached |= near[v]
print(len(reached - {1}))` },
  'CS-208': { mistake: '홀수 자리와 짝수 자리만 비교', python: `print(max(sum(light[::2]), sum(light[1::2])))` },
  'CS-301': { mistake: '첫 기록에서 시작하는 구간만 봄', python: `total = best = 0
for i, v in enumerate(records, 1):
    total += v
    if total == 0:
        best = i
print(best)` },
  'CS-302': { mistake: '첫 글자가 다시 나온 곳까지만 시도', python: `size = s.find(s[0], 1)
if size < 1 or len(s) % size or s[:size] * (len(s) // size) != s:
    size = len(s)
print(s[:size], len(s) // size)` },
  'CS-303': { mistake: '높이를 문자열로 비교', python: `wait = [0] * n
stack = []
for i, h in enumerate(map(str, waves)):
    while stack and stack[-1][0] < h:
        _, j = stack.pop()
        wait[j] = i - j
    stack.append((h, i))
print(*wait)` },
  'CS-304': { mistake: '같은 시각의 책을 처리 시간 순으로 바꿈', python: `books.sort()
ends = []
denied = last = 0
for t, w in books:
    while ends and ends[0] <= t:
        ends.pop(0)
    if len(ends) == k:
        denied += 1
    else:
        last = max(last, t) + w
        ends.append(last)
print(denied, last)` },
  'CS-305': { mistake: '안에 든 짧은 구간의 끝으로 되돌아감', python: `total = end = 0
for s, e in sorted(spans):
    total += max(0, e - max(s, end))
    end = e
print(total)` },
  'CS-306': { mistake: '허용 무게의 상한을 작게 잡음', python: `lo, hi = max(weights), 1000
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
print(lo)` },
  'CS-307': { mistake: '같은 두 지점의 회선 중 마지막만 남김', python: `cost = {(u, v): w for u, v, w in links}
dist = [10**9] * (n + 1)
dist[1] = 0
for _ in range(n):
    for (u, v), w in cost.items():
        dist[v] = min(dist[v], dist[u] + w)
last = max(dist[1:])
print(-1 if last >= 10**9 else last)` },
  'CS-308': { mistake: '눈앞의 큰 칸으로만 이동', python: `i = j = 0
total = grid[0][0]
while total >= 0 and (i, j) != (r - 1, c - 1):
    right = grid[i][j + 1] if j + 1 < c else -1
    down = grid[i + 1][j] if i + 1 < r else -1
    if max(right, down) < 0:
        total = -1
    elif right >= down:
        j += 1
        total += right
    else:
        i += 1
        total += down
print(total)` },
};
