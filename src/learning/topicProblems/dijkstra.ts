import { heap, costs, shortest } from '../jsParts';
import { raw, repeat, topicSet, type Head, type List } from './spec';
import { chain, graphSpec, type GraphKind } from './graphInput';

const roads = (node: string, what = '걸리는 시간', more: Partial<GraphKind> = {}) => graphSpec({ node, edge: '길', n: 5000, m: 50000, ends: ['한쪽', '다른 쪽'], weight: { what, high: 1000, small: [1, 9] }, ...more });
const placeX = (what: string): Head => ({ name: 'x', what, low: 1, high: 'n' });
/** 작은 입력에 길을 더 놓아, 닿을 수 있고 고를 길이 여럿인 때를 늘린다. */
const busier = (rate: number, high: number, extra: number, directed = false): GraphKind['fix'] => ({ head: { n }, lists }, { int, chance }) => {
  if (n < 2 || !chance(rate)) return;
  const name = (u: number, v: number) => directed || u < v ? u + ' ' + v : v + ' ' + u, seen = new Set(lists.edges.map(([u, v]) => name(u, v)));
  const add = (u: number, v: number) => { if (u !== v && !seen.has(name(u, v))) { seen.add(name(u, v)); lists.edges.push([u, v, int(1, high)]); } };
  for (let v = 1; v <= n; v++) if (directed) add(v, v % n + 1); else if (v > 1) add(int(1, v - 1), v);
  for (let i = 0; i < extra; i++) add(int(1, n), int(1, n));
};
// 양쪽으로 다니는 길 · 1번에서 시작하는 다익스트라
const pyNear = raw`near = [[] for _ in range(n + 1)]
for u, v, cost in edges:
    near[u].append((v, cost))
    near[v].append((u, cost))
`;
const pyShortest = pyNear + raw`

def shortest(start):  # start에서 모든 곳까지의 시간
    far = [INF] * (n + 1)
    far[start] = 0
    heap = [(0, start)]
    while heap:
        time, place = heapq.heappop(heap)
        if time > far[place]:
            continue  # 더 짧은 길로 이미 다녀갔다
        for other, cost in near[place]:
            if time + cost < far[other]:
                far[other] = time + cost
                heapq.heappush(heap, (time + cost, other))
    return far


`;
const pyTop = 'import heapq\n\nINF = 10**9';
const cHeap = raw`#define INF 1000000000

struct Item {
    int cost, place;
};
struct Item heap[105002];  // 1번부터 쓰는 최소 힙
int size = 0;

void push(int cost, int place) {
    int at = ++size;
    while (at > 1 && heap[at / 2].cost > cost) {
        heap[at] = heap[at / 2];
        at /= 2;
    }
    heap[at].cost = cost;
    heap[at].place = place;
}

struct Item pop(void) {
    struct Item top = heap[1], last = heap[size--];
    int at = 1;
    while (at * 2 <= size) {
        int child = at * 2;
        if (child < size && heap[child + 1].cost < heap[child].cost) {
            child++;
        }
        if (heap[child].cost >= last.cost) {
            break;
        }
        heap[at] = heap[child];
        at = child;
    }
    heap[at] = last;
    return top;
}

int first[5001], next[100000];  // 같은 곳에서 나가는 길을 줄로 잇는다

void connect(int n, int m) {
    for (int i = 1; i <= n; i++) {
        first[i] = -1;
    }
    for (int i = 0; i < 2 * m; i++) {  // 길 i/2의 두 방향
        int from = edges[i / 2][i % 2];
        next[i] = first[from];
        first[from] = i;
    }
}
`;
const cShortest = cHeap + raw`
void shortest(int n, int start, int far[]) {  // start에서 모든 곳까지의 시간
    for (int i = 1; i <= n; i++) {
        far[i] = INF;
    }
    far[start] = 0;
    push(0, start);
    while (size > 0) {
        struct Item now = pop();
        if (now.cost > far[now.place]) {
            continue;  // 더 짧은 길로 이미 다녀갔다
        }
        for (int i = first[now.place]; i >= 0; i = next[i]) {
            int other = edges[i / 2][1 - i % 2], time = now.cost + edges[i / 2][2];
            if (time < far[other]) {
                far[other] = time;
                push(time, other);
            }
        }
    }
}`;
/** 돌아가는 길이 언제나 더 빠른 큰 입력 */
const ladder = (n: number) => chain(n, ' 1') + '\n' + repeat(n - 2, i => `${i + 1} ${i + 3} 3`, '\n');

export default topicSet('algo-dijkstra', '다익스트라 알고리즘', [
  {
    id: 'AL-1201', title: '우체국에서 집마다', level: '입문', tags: ['최단 시간', '우선순위 큐'],
    statement: '1번은 우체국이고 나머지는 집입니다. 길마다 걸리는 시간이 있고 양쪽으로 다닐 수 있습니다. 우체국에서 떠나 곳마다 닿는 가장 짧은 시간을 구하세요.',
    spec: roads('곳의'), shape: 'line', output: '1번부터 N번까지 가장 짧은 시간을 공백으로 구분해 출력하세요. 갈 수 없는 곳은 -1입니다.',
    samples: [['4 3\n1 2 3\n1 3 1\n3 4 2', '0 3 1 3'], ['2 0', '0 -1']],
    hidden: [
      ['여러 길을 거치는 것이 빠른 경우', '3 3\n1 2 9\n1 3 2\n3 2 3', '0 5 2'],
      ['여러 번 짧아지는 경우', '4 5\n1 2 8\n1 3 5\n1 4 1\n4 3 2\n3 2 1', '0 4 3 1'],
      ['갈 수 없는 곳이 있는 경우', '5 3\n1 2 4\n3 4 1\n4 5 1', '0 4 -1 -1 -1'],
      ['곳이 하나인 경우', '1 0', '0'],
      ['곳이 아주 많은 경우', () => '5000 9997\n' + ladder(5000), () => repeat(5000, i => i)],
    ],
    guide: {
      hints: ['우체국에서 바로 갈 수 있는 곳 가운데 가장 가까운 곳까지의 시간은 더 줄어들 수 있을까요?', '아직 정하지 않은 곳 가운데 가장 가까운 곳은 지금의 시간이 답입니다. 그곳을 거쳐 이웃의 시간을 줄여 보세요.', '시간을 아주 큰 수로 두고 1번만 0으로 정합니다. 힙에서 가장 짧은 것을 꺼내, 적힌 시간보다 길면 버립니다. 아니면 이웃마다 거쳐 가는 시간을 구해 더 짧으면 고치고 힙에 넣습니다.'],
      method: '걸리는 시간이 음수가 아니므로, 가장 가까운 곳은 다른 곳을 거쳐도 더 짧아지지 않습니다. 그래서 가까운 곳부터 하나씩 답이 정해집니다.',
      walk: '3번은 1, 2번은 3입니다. 4번은 3번을 거쳐 3만큼 걸립니다. 그래서 0 3 1 3입니다.',
      cost: '길마다 힙에 많아야 두 번 들어가므로 M에 로그 M을 곱한 만큼입니다.',
      python: '시간과 번호를 묶어 heapq에 넣으면 시간이 짧은 것부터 나옵니다.',
      c: '힙에 시간과 번호를 함께 담는 구조체를 두고, 길은 연결된 줄로 이어 두세요.',
      traps: [[[1, 2], '지나는 길의 수가 적다고 빠른 것이 아닙니다. 적어 둔 시간을 더 짧게 고칠 수 있어야 합니다.'], [[3], '끝까지 아주 큰 수로 남은 곳은 −1로 출력하세요.'], [[4], '1번까지의 시간은 언제나 0입니다.'], [[5], '가장 가까운 곳을 매번 훑어 찾으면 느립니다. 힙에서 낡은 값을 버리는 것도 잊지 마세요.']],
    },
    python: { top: pyTop, body: pyShortest + raw`print(*[time if time < INF else -1 for time in shortest(1)[1:]])` },
    c: { top: cShortest, body: raw`static int far[5001];
connect(n, m);
shortest(n, 1, far);
for (int i = 1; i <= n; i++) {
    printf("%s%d", i > 1 ? " " : "", far[i] < INF ? far[i] : -1);
}
printf("\n");` },
    js: { top: raw`${heap}

${shortest}`, body: raw`${costs}
const far = shortest(near, 1);
console.log(far.slice(1).map(time => time < Infinity ? time : -1).join(' '));` },
  },
  {
    id: 'AL-1202', title: '가까운 곳부터 정해지는 순서', level: '입문', tags: ['확정 순서', '시간 고치기'],
    statement: '1번 항구에서 배가 모든 방향으로 떠납니다. 항로마다 걸리는 시간이 있고 양쪽으로 다닐 수 있습니다. 가장 빨리 닿을 수 있는 시간이 짧은 항구부터 차례로 적으세요. 시간이 같으면 번호가 작은 항구를 먼저 적습니다.',
    spec: roads('항구의'), shape: 'line', output: '1번부터 시작해 닿을 수 있는 항구의 번호를 순서대로 공백으로 구분해 출력하세요. 닿을 수 없는 항구는 적지 않습니다.',
    samples: [['4 4\n1 2 5\n1 3 2\n3 4 1\n2 4 9', '1 3 4 2'], ['3 1\n2 3 4', '1']],
    hidden: [
      ['적어 둔 시간이 나중에 짧아지는 경우', '4 4\n1 2 9\n1 3 1\n3 2 1\n1 4 5', '1 3 2 4'],
      ['시간이 같은 항구가 있는 경우', '4 3\n1 4 2\n1 2 2\n1 3 2', '1 2 3 4'],
      ['한 줄로 이어진 경우', '4 3\n4 3 1\n3 1 1\n4 2 1', '1 3 4 2'],
      ['항구가 하나인 경우', '1 0', '1'],
      ['항구가 아주 많은 경우', () => '5000 9997\n' + ladder(5000), () => repeat(5000, i => i + 1)],
    ],
    guide: {
      hints: ['1번 다음으로 가장 빨리 닿는 항구는 어디인가요? 그 항구를 거치면 새로 닿는 곳이 있나요?', '힙에서 꺼내는 순서가 곧 답의 순서입니다. 다만 같은 항구가 여러 번 나올 수 있습니다.', '힙에서 시간과 번호가 가장 작은 것을 꺼냅니다. 이미 적은 항구면 버립니다. 아니면 적고, 이웃까지의 시간을 더해 힙에 넣습니다. 힙이 빌 때까지 되풀이합니다.'],
      method: '더 짧은 시간을 찾았을 때 힙 안의 옛 값을 찾아 고치지 않습니다. 새 값을 넣어 두면 옛 값은 나중에 나와서 버려집니다.',
      walk: '3번이 2, 3번을 거친 4번이 3, 2번이 5입니다. 1 3 4 2의 순서로 정해집니다.',
      cost: '길마다 힙에 많아야 두 번 들어가므로 M에 로그 M을 곱한 만큼입니다.',
      python: '묶음은 시간이 같으면 번호로 견주므로 동점 처리가 저절로 됩니다.',
      c: '힙의 비교에 번호를 넣거나, 모든 시간을 구한 뒤 시간과 번호로 정렬해도 됩니다.',
      traps: [[[1], '처음 적은 시간을 그대로 두면 안 됩니다. 더 짧은 길을 찾으면 순서가 바뀝니다.'], [[2], '시간이 같으면 번호가 작은 항구가 먼저입니다.'], [[3], '바로 이어지지 않은 항구도 거쳐서 닿으면 적습니다.'], [[4, 5], '같은 항구를 두 번 적지 않았는지 보세요.']],
    },
    python: { top: 'import heapq', body: pyNear + raw`order, done = [], [False] * (n + 1)
heap = [(0, 1)]
while heap:
    time, port = heapq.heappop(heap)
    if done[port]:
        continue  # 더 짧은 시간으로 이미 적었다
    done[port] = True
    order.append(port)
    for other, cost in near[port]:
        if not done[other]:
            heapq.heappush(heap, (time + cost, other))
print(*order)` },
    c: { top: cShortest + raw`

int far[5001], order[5000];

int by_time(const void *left, const void *right) {
    int one = *(const int *)left, other = *(const int *)right;
    return far[one] != far[other] ? far[one] - far[other] : one - other;
}`, body: raw`connect(n, m);
shortest(n, 1, far);
for (int i = 0; i < n; i++) {
    order[i] = i + 1;
}
qsort(order, n, sizeof order[0], by_time);
for (int i = 0; i < n && far[order[i]] < INF; i++) {
    printf("%s%d", i ? " " : "", order[i]);
}
printf("\n");` },
    js: { top: heap, body: raw`${costs}
const order = [], done = Array(n + 1).fill(false);
// 시간을 먼저, 같으면 번호를 비교한다
const heap = new Heap((p, q) => p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]));
heap.push([0, 1]);
while (heap.size > 0) {
  const [time, port] = heap.pop();
  if (done[port]) continue; // 더 짧은 시간으로 이미 적었다
  done[port] = true;
  order.push(port);
  for (const [other, cost] of near[port]) {
    if (!done[other]) heap.push([time + cost, other]);
  }
}
console.log(order.join(' '));` },
  },
  {
    id: 'AL-1203', title: '다녀오는 데 걸리는 시간', level: '입문', tags: ['방향 그래프', '돌아오는 길'],
    statement: '길이 모두 일방통행인 마을에서 1번 집을 떠나 X번 가게에 들렀다가 다시 1번 집으로 돌아옵니다. 가는 길과 돌아오는 길을 저마다 가장 빠르게 고를 때, 모두 얼마나 걸리나요?',
    spec: roads('곳의', '걸리는 시간', { ends: ['떠나는 곳', '도착하는 곳'], directed: true, m: 50000, head: [placeX('가게의 번호')], fix: busier(0.7, 9, 0, true) }), shape: 'one', output: '걸리는 시간의 합을 출력하세요. 가거나 돌아올 수 없으면 -1을 출력하세요.',
    samples: [['3 4 3\n1 2 1\n2 3 2\n3 2 2\n2 1 1', '6'], ['1 0 1', '0']],
    hidden: [
      ['돌아오는 길이 다른 경우', '3 3 2\n1 2 1\n2 3 4\n3 1 5', '10'],
      ['돌아올 수 없는 경우', '3 2 3\n1 2 1\n2 3 1', '-1'],
      ['갈 수 없는 경우', '2 1 2\n2 1 7', '-1'],
      ['가게가 바로 집인 경우', '3 2 1\n1 2 3\n2 1 3', '0'],
      ['양쪽의 시간이 다른 경우', '2 2 2\n1 2 3\n2 1 8', '11'],
      ['곳이 아주 많은 경우', () => '5000 5000 2500\n' + chain(5000, ' 2') + '\n5000 1 1', '9999'],
    ],
    guide: {
      hints: ['1번에서 3번으로 갈 때 쓴 길을 거꾸로 지날 수 있나요?', '가는 길과 돌아오는 길은 서로 다른 두 문제입니다. 떠나는 곳만 바꾸어 같은 방법을 두 번 쓰세요.', '한 곳에서 모든 곳까지의 시간을 구하는 함수를 만듭니다. 1번에서 X번까지와 X번에서 1번까지를 구해 더합니다. 하나라도 갈 수 없으면 −1입니다.'],
      method: '방향이 있으면 가는 시간과 오는 시간이 다릅니다. 한 번의 계산으로는 떠나는 곳이 정해진 시간만 알 수 있습니다.',
      walk: '갈 때 1과 2를 더해 3, 돌아올 때 2와 1을 더해 3이므로 모두 6입니다.',
      cost: '같은 계산을 두 번 하므로 M에 로그 M을 곱한 만큼입니다.',
      python: '함수에 떠나는 곳을 넘기게 만들면 두 번 부르기만 하면 됩니다.',
      c: '길을 한쪽 방향으로만 이어야 합니다. 양쪽으로 잇는 코드를 그대로 쓰지 마세요.',
      traps: [[[1, 5], '가는 시간을 두 배 하면 안 됩니다. 돌아오는 길을 따로 구하세요.'], [[2, 3], '한쪽이라도 갈 수 없으면 −1입니다.'], [[4], '가게가 집이면 움직이지 않습니다.'], [[6], '길을 거꾸로 지나지 않았는지 확인하세요.']],
    },
    python: { top: pyTop, body: pyShortest.replace('    near[v].append((u, cost))\n', '') + raw`total = shortest(1)[x] + shortest(x)[1]
print(total if total < INF else -1)` },
    c: { top: cShortest.replace('i < 2 * m; i++) {  // 길 i/2의 두 방향', 'i < 2 * m; i += 2) {  // 떠나는 쪽에서만 잇는다'), body: raw`static int far[5001];
connect(n, m);
shortest(n, 1, far);
int total = far[x];
shortest(n, x, far);
total += far[1];
printf("%d\n", total < INF ? total : -1);` },
    js: { top: raw`${heap}

${shortest}`, body: raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v, cost] of edges) near[u].push([v, cost]); // 한쪽으로만 간다
const total = shortest(near, 1)[x] + shortest(near, x)[1];
console.log(total < Infinity ? total : -1);` },
  },
  {
    id: 'AL-1204', title: '가장 빠른 길 적어 오기', level: '기초', tags: ['경로 되살리기', '바로 앞 지점'],
    statement: '1번 지점에서 N번 지점까지 가장 빨리 가는 길에 지나는 지점을 차례로 적으세요. 가장 빠른 길이 여럿이면 다음 규칙으로 하나를 고릅니다. N번부터 거꾸로 보며, 바로 앞에 올 수 있는 지점 가운데 번호가 가장 작은 지점을 고르는 일을 1번에 닿을 때까지 되풀이합니다.',
    spec: roads('지점의', '걸리는 시간', { weight: { what: '걸리는 시간', high: 1000, small: [1, 3] }, fix: busier(0.9, 3, 6) }), shape: 'line', output: '1번부터 N번까지 지나는 지점의 번호를 공백으로 구분해 출력하세요. 갈 수 없으면 0을 출력하세요.',
    samples: [['5 5\n1 2 1\n2 5 4\n1 3 2\n3 5 2\n4 5 1', '1 3 5'], ['2 0', '0']],
    hidden: [
      ['시간이 같은 길이 둘인 경우', '4 4\n1 3 2\n3 4 2\n1 2 1\n2 4 3', '1 2 4'],
      ['바로 가는 길과 시간이 같은 경우', '3 3\n1 2 1\n2 3 1\n1 3 2', '1 3'],
      ['지점이 하나인 경우', '1 0', '1'],
      ['돌아가는 것이 빠른 경우', '4 4\n1 4 9\n1 3 1\n3 2 1\n2 4 1', '1 3 2 4'],
      ['지점이 아주 많은 경우', () => '3000 5997\n' + ladder(3000), () => repeat(3000, i => i + 1)],
    ],
    guide: {
      hints: ['5번의 바로 앞에 3번이 올 수 있다는 것은 시간으로 어떻게 확인하나요?', '모든 지점까지의 시간을 구해 두면, 거꾸로 따라가며 길을 되살릴 수 있습니다.', '시간을 모두 구합니다. N번에서 시작해, 이웃 가운데 이웃까지의 시간에 길의 시간을 더한 것이 자기 시간과 같은 지점을 찾습니다. 그 가운데 번호가 가장 작은 곳으로 옮기고 되풀이합니다. 마지막에 순서를 뒤집습니다.'],
      method: '가장 빠른 길의 앞부분도 언제나 가장 빠른 길입니다. 그래서 바로 앞 지점만 바르게 고르면 전체가 가장 빠른 길이 됩니다.',
      walk: '3번을 거치면 4, 2번을 거치면 5가 걸립니다. 그래서 1 3 5입니다.',
      cost: '시간을 구한 뒤 거꾸로 가는 데는 길의 수만큼이면 됩니다.',
      python: '이웃을 조건으로 골라 min을 구하면 번호가 가장 작은 지점이 나옵니다.',
      c: '거꾸로 얻은 순서를 배열에 담았다가 뒤에서부터 출력하세요.',
      traps: [[[1, 2], '시간이 같으면 거꾸로 볼 때 번호가 작은 지점입니다. 나중에 찾은 것으로 바꾸지 마세요.'], [[3], '떠나는 곳이 도착하는 곳이면 그 지점 하나입니다.'], [[4], '바로 이어진 길이 가장 빠르다는 보장은 없습니다.'], [[5], '길을 통째로 힙에 넣고 다니면 자리가 모자랍니다.']],
    },
    python: { top: pyTop, body: pyShortest + raw`far = shortest(1)
path = [n]
while far[n] < INF and path[-1] != 1:
    now = path[-1]
    path.append(min(place for place, cost in near[now] if far[place] + cost == far[now]))
print(*reversed(path) if far[n] < INF else [0])` },
    c: { top: cShortest, body: raw`static int far[5001], path[5000];
int length = 0;
connect(n, m);
shortest(n, 1, far);
if (far[n] == INF) {
    printf("0");
} else {
    path[length++] = n;
}
while (length > 0 && path[length - 1] != 1) {
    int now = path[length - 1], before = n;
    for (int i = first[now]; i >= 0; i = next[i]) {
        int place = edges[i / 2][1 - i % 2];
        if (far[place] + edges[i / 2][2] == far[now] && place < before) {
            before = place;
        }
    }
    path[length++] = before;
}
while (length > 0) {
    length--;
    printf("%d%s", path[length], length ? " " : "");
}
printf("\n");` },
    js: { top: raw`${heap}

${shortest}`, body: raw`${costs}
const far = shortest(near, 1);
const path = [n];
while (far[n] < Infinity && path.at(-1) !== 1) {
  const now = path.at(-1);
  let before = Infinity; // 가장 빠른 길로 바로 앞에 올 수 있는 곳 가운데 가장 작은 번호
  for (const [place, cost] of near[now]) {
    if (far[place] + cost === far[now]) before = Math.min(before, place);
  }
  path.push(before);
}
console.log(far[n] < Infinity ? path.reverse().join(' ') : 0);` },
  },
  {
    id: 'AL-1205', title: '정류장마다 기다리는 시간', level: '기초', tags: ['정점의 비용', '비용 합치기'],
    statement: '1번 정류장에서 N번 정류장까지 갑니다. 정류장마다 갈아타느라 기다리는 시간이 있어서, 도중에 지나는 정류장에서는 그 시간만큼 더 걸립니다. 떠나는 1번과 도착하는 N번에서는 기다리지 않습니다. 가장 빨리 가면 얼마나 걸리나요?',
    spec: roads('정류장의', '걸리는 시간', { before: [{ name: 'a', count: 'n', what: '기다리는 시간', low: 0, high: 1000, small: [0, 9] } as List] }), shape: 'one', output: '걸리는 시간을 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['4 4\n3 5 1 0\n1 2 2\n2 4 2\n1 3 4\n3 4 3', '8'], ['2 1\n0 0\n1 2 6', '6']],
    hidden: [
      ['도착하는 곳의 기다리는 시간이 긴 경우', '3 2\n9 1 9\n1 2 2\n2 3 2', '5'],
      ['기다리지 않는 곳을 거치는 경우', '4 4\n0 7 0 5\n1 2 1\n2 4 1\n1 3 3\n3 4 3', '6'],
      ['정류장이 하나인 경우', '1 0\n8', '0'],
      ['갈 수 없는 경우', '3 1\n1 1 1\n1 2 3', '-1'],
      ['바로 가는 것이 나은 경우', '3 3\n0 9 0\n1 2 1\n2 3 1\n1 3 10', '10'],
      ['정류장이 아주 많은 경우', () => '5000 4999\n' + repeat(5000, () => 1000) + '\n' + chain(5000, ' 1000'), '9997000'],
    ],
    guide: {
      hints: ['2번 정류장을 거쳐 가면 길의 시간 말고 무엇을 더해야 하나요?', '정류장의 시간을 그 정류장에서 나가는 길의 시간에 합쳐 보세요. 그러면 길에만 시간이 있는 문제가 됩니다.', '어떤 곳에서 이웃으로 갈 때 길의 시간에 지금 있는 곳의 기다리는 시간을 더합니다. 1번에서 나갈 때는 0으로 봅니다. N번에서는 더 나가지 않으므로 저절로 빠집니다.'],
      method: '정점의 비용은 들어가는 간선이나 나가는 간선 한쪽에 옮길 수 있습니다. 어느 쪽에 옮기느냐에 따라 처음과 끝에서 빠지는 것이 달라집니다.',
      walk: '2번을 거치면 2와 5와 2로 9, 3번을 거치면 4와 1과 3으로 8입니다. 답은 8입니다.',
      cost: '보통의 다익스트라와 같으므로 M에 로그 M을 곱한 만큼입니다.',
      python: '기다리는 시간의 첫 값을 0으로 바꾸고 시작하면 조건문이 필요 없습니다.',
      c: '배열의 첫 값을 0으로 바꾼 뒤, 이웃의 시간을 구할 때 지금 곳의 값을 더하세요.',
      traps: [[[1], '도착하는 정류장에서는 기다리지 않습니다.'], [[2, 5], '지나는 정류장이 적거나 길이 짧다고 빠른 것이 아닙니다. 두 시간을 함께 견주세요.'], [[3], '떠나는 곳이 도착하는 곳이면 0입니다.'], [[4], '갈 방법이 없으면 −1을 출력하세요.'], [[6], '모든 길을 하나씩 따라가면 시간이 모자랍니다.']],
    },
    python: { top: pyTop, body: raw`a[0] = 0  # 떠나는 곳에서는 기다리지 않는다
` + pyShortest.replace('for other, cost in near[place]:\n            if time + cost < far[other]:\n                far[other] = time + cost\n                heapq.heappush(heap, (time + cost, other))', 'for other, cost in near[place]:\n            after = time + a[place - 1] + cost\n            if after < far[other]:\n                far[other] = after\n                heapq.heappush(heap, (after, other))') + raw`best = shortest(1)[n]
print(best if best < INF else -1)` },
    c: { top: cShortest.replace('time = now.cost + edges[i / 2][2];', 'time = now.cost + a[now.place - 1] + edges[i / 2][2];'), body: raw`static int far[5001];
a[0] = 0;  // 떠나는 곳에서는 기다리지 않는다
connect(n, m);
shortest(n, 1, far);
printf("%d\n", far[n] < INF ? far[n] : -1);` },
    js: { top: raw`${heap}

${shortest}`, body: raw`a[0] = 0; // 떠나는 곳에서는 기다리지 않는다
const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v, cost] of edges) {
  near[u].push([v, a[u - 1] + cost]); // 떠나기 전에 기다리는 시간을 길에 더한다
  near[v].push([u, a[v - 1] + cost]);
}
const best = shortest(near, 1)[n];
console.log(best < Infinity ? best : -1);` },
  },
  {
    id: 'AL-1206', title: '꽃집에 들렀다 가기', level: '기초', tags: ['거쳐 가기', '두 번 구하기'],
    statement: '1번 집에서 N번 공원까지 가는데 도중에 X번 꽃집에 꼭 들러야 합니다. 같은 길이나 같은 곳을 여러 번 지나도 됩니다. 가장 빨리 가면 얼마나 걸리나요?',
    spec: roads('곳의', '걸리는 시간', { head: [placeX('꽃집의 번호')] }), shape: 'one', output: '걸리는 시간을 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['4 4 2\n1 2 3\n2 4 2\n1 3 4\n3 4 4', '5'], ['1 0 1', '0']],
    hidden: [
      ['꽃집이 막다른 곳인 경우', '4 3 3\n1 2 2\n2 4 2\n2 3 5', '14'],
      ['멀리 돌아야 하는 경우', '4 4 3\n1 2 1\n2 4 1\n1 3 6\n3 4 6', '12'],
      ['꽃집에 갈 수 없는 경우', '4 2 3\n1 2 1\n2 4 1', '-1'],
      ['꽃집이 집이나 공원인 경우', '3 2 3\n1 2 4\n2 3 4', '8'],
      ['곳이 아주 많은 경우', () => '5000 9997 5000\n' + ladder(5000), '4999'],
    ],
    guide: {
      hints: ['꽃집에 들르는 길을 둘로 나누면 어디까지와 어디부터인가요?', '1번에서 X번까지와 X번에서 N번까지는 서로 영향을 주지 않습니다. 저마다 가장 빠르면 됩니다.', '길을 양쪽으로 다닐 수 있으므로 X번에서 한 번만 구해도 1번까지와 N번까지의 시간을 모두 알 수 있습니다. 둘을 더합니다.'],
      method: '꼭 지나야 하는 곳이 있으면 거기서 문제를 자릅니다. 가운데에서 시작하면 한 번의 계산으로 두 조각을 모두 얻습니다.',
      walk: '1번에서 2번까지 3, 2번에서 4번까지 2로 모두 5입니다.',
      cost: '한 번만 계산하면 되므로 M에 로그 M을 곱한 만큼입니다.',
      python: '갈 수 없는 곳은 아주 큰 수로 남으므로 더한 값이 그보다 작은지 보세요.',
      c: '아주 큰 수를 두 번 더해도 int를 넘지 않는 크기로 정하세요.',
      traps: [[[1], '들어간 길로 다시 나와도 됩니다.'], [[2], '꽃집에 들르지 않는 빠른 길을 답하지 마세요.'], [[3], '어느 한쪽이라도 갈 수 없으면 −1입니다.'], [[4, 5], '꽃집이 떠나는 곳이나 도착하는 곳이면 그냥 가는 것과 같습니다.']],
    },
    python: { top: pyTop, body: pyShortest + raw`far = shortest(x)
total = far[1] + far[n]
print(total if total < INF else -1)` },
    c: { top: cShortest, body: raw`static int far[5001];
connect(n, m);
shortest(n, x, far);
printf("%d\n", far[1] + far[n] < INF ? far[1] + far[n] : -1);` },
    js: { top: raw`${heap}

${shortest}`, body: raw`${costs}
const far = shortest(near, x); // 꽃집에서 양쪽까지 한 번에 구한다
const total = far[1] + far[n];
console.log(total < Infinity ? total : -1);` },
  },
  {
    id: 'AL-1207', title: '소방서에서 가장 먼 집', level: '기초', tags: ['여러 시작점', '가장 가까운 곳'],
    statement: '마을에 소방서가 K곳 있습니다. 불이 나면 가장 빨리 올 수 있는 소방서에서 옵니다. 모든 곳 가운데 소방차가 가장 늦게 닿는 곳까지 얼마나 걸리나요?',
    spec: roads('곳의', '걸리는 시간', { head: [{ name: 'k', what: '소방서 수', low: 1, high: 'n', small: [1, 3] }], after: [{ name: 'a', count: 'k', what: '소방서의 번호', low: 1, high: 'n', order: '서로 다름' } as List], fix: busier(0.7, 9, 0) }), shape: 'one', output: '가장 늦게 닿는 곳까지의 시간을 출력하세요. 닿을 수 없는 곳이 있으면 -1을 출력하세요.',
    samples: [['4 3 2\n1 2 1\n1 3 5\n3 4 1\n1 2', '6'], ['1 0 1\n1', '0']],
    hidden: [
      ['소방서가 양 끝에 있는 경우', '5 4 2\n1 2 3\n2 3 3\n3 4 3\n4 5 3\n1 5', '6'],
      ['닿을 수 없는 곳이 있는 경우', '4 2 1\n1 2 1\n3 4 1\n2', '-1'],
      ['떨어진 마을마다 소방서가 있는 경우', '4 2 2\n1 2 7\n3 4 2\n1 3', '7'],
      ['모든 곳이 소방서인 경우', '3 2 3\n1 2 5\n2 3 5\n3 1 2', '0'],
      ['곳과 소방서가 아주 많은 경우', () => '5000 4999 100\n' + chain(5000, ' 10') + '\n' + repeat(100, i => i * 50 + 1), '490'],
    ],
    guide: {
      hints: ['소방서가 두 곳이면 가운데 있는 집은 어느 쪽에서 오나요?', '소방서마다 따로 계산하지 말고, 모든 소방서에서 한꺼번에 떠나게 하세요.', '시작할 때 모든 소방서의 시간을 0으로 정하고 힙에 함께 넣습니다. 그다음은 보통의 방법과 같습니다. 곳마다의 시간 가운데 가장 큰 것이 답입니다.'],
      method: '모든 소방서와 시간 0으로 이어진 가상의 한 곳에서 떠난다고 생각하면 됩니다. 곳마다 가장 가까운 소방서의 시간이 저절로 남습니다.',
      walk: '1번과 2번이 소방서입니다. 3번까지 5, 4번까지 6이 걸려 가장 먼 곳은 6입니다.',
      cost: '한 번만 계산하므로 소방서가 많아도 M에 로그 M을 곱한 만큼입니다.',
      python: '힙을 소방서마다의 묶음을 담은 리스트로 시작하면 됩니다.',
      c: '시작할 때 push를 소방서 수만큼 부르세요.',
      traps: [[[1, 3], '첫 소방서에서만 떠나지 마세요. 가장 가까운 소방서를 골라야 합니다.'], [[2], '하나라도 닿을 수 없으면 −1입니다.'], [[4], '모든 곳에 소방서가 있으면 0입니다.'], [[5], '소방서마다 따로 계산하면 시간이 모자랍니다.']],
    },
    python: { top: pyTop, body: pyNear + raw`far = [INF] * (n + 1)
heap = []
for station in a:  # 모든 소방서에서 함께 떠난다
    far[station] = 0
    heapq.heappush(heap, (0, station))
while heap:
    time, place = heapq.heappop(heap)
    if time > far[place]:
        continue
    for other, cost in near[place]:
        if time + cost < far[other]:
            far[other] = time + cost
            heapq.heappush(heap, (time + cost, other))
worst = max(far[1:])
print(worst if worst < INF else -1)` },
    c: { top: cHeap, body: raw`static int far[5001];
int worst = 0;
connect(n, m);
for (int i = 1; i <= n; i++) {
    far[i] = INF;
}
for (int i = 0; i < k; i++) {  // 모든 소방서에서 함께 떠난다
    far[a[i]] = 0;
    push(0, a[i]);
}
while (size > 0) {
    struct Item now = pop();
    if (now.cost > far[now.place]) {
        continue;
    }
    for (int i = first[now.place]; i >= 0; i = next[i]) {
        int other = edges[i / 2][1 - i % 2], time = now.cost + edges[i / 2][2];
        if (time < far[other]) {
            far[other] = time;
            push(time, other);
        }
    }
}
for (int i = 1; i <= n; i++) {
    if (far[i] > worst) {
        worst = far[i];
    }
}
printf("%d\n", worst < INF ? worst : -1);` },
    js: { top: heap, body: raw`${costs}
const far = Array(n + 1).fill(Infinity);
const heap = new Heap((p, q) => p[0] < q[0]);
for (const station of a) { // 모든 소방서에서 함께 떠난다
  far[station] = 0;
  heap.push([0, station]);
}
while (heap.size > 0) {
  const [time, place] = heap.pop();
  if (time > far[place]) continue;
  for (const [other, cost] of near[place]) {
    if (time + cost < far[other]) {
      far[other] = time + cost;
      heap.push([far[other], other]);
    }
  }
}
const worst = far.slice(1).reduce((most, time) => Math.max(most, time));
console.log(worst < Infinity ? worst : -1);` },
  },
  {
    id: 'AL-1208', title: '가장 덜 높이 오르는 고갯길', level: '중급', tags: ['최대의 최소', '합 대신 최댓값'],
    statement: '산골 마을을 잇는 길마다 넘어야 하는 고개의 높이가 있습니다. 1번 마을에서 N번 마을까지 가면서 넘는 고개 가운데 가장 높은 것을 되도록 낮게 하려고 합니다. 가장 높은 고개의 높이는 얼마까지 낮출 수 있나요?',
    spec: roads('마을의', '고개의 높이'), shape: 'one', output: '가장 높은 고개의 높이를 출력하세요. 길을 지나지 않아도 되면 0, 갈 수 없으면 -1입니다.',
    samples: [['4 4\n1 2 3\n2 4 3\n1 3 1\n3 4 9', '3'], ['2 1\n1 2 7', '7']],
    hidden: [
      ['낮은 고개를 여러 번 넘는 것이 나은 경우', '4 4\n1 4 8\n1 2 5\n2 3 5\n3 4 5', '5'],
      ['꼭 지나야 하는 높은 고개가 있는 경우', '4 4\n1 2 1\n1 3 1\n2 3 1\n3 4 6', '6'],
      ['갈 수 없는 경우', '3 1\n1 2 2', '-1'],
      ['마을이 하나인 경우', '1 0', '0'],
      ['마을이 아주 많은 경우', () => '5000 9998\n' + ladder(5000) + '\n1 5000 2', '1'],
    ],
    guide: {
      hints: ['높이가 5인 고개를 세 번 넘는 것과 8인 고개를 한 번 넘는 것 가운데 어느 쪽이 나은가요?', '곳마다 지금까지 넘은 가장 높은 고개를 적습니다. 길을 하나 더 지나면 그 값과 새 고개 가운데 큰 쪽이 됩니다.', '다익스트라에서 더하기를 큰 쪽 고르기로 바꿉니다. 힙에서는 값이 가장 작은 곳부터 꺼내고, 이웃의 값이 줄어들면 고치고 넣습니다.'],
      method: '길을 더 지나도 값이 작아지지 않는다는 성질만 있으면 가까운 곳부터 정하는 방법이 그대로 맞습니다. 합이 아니어도 됩니다.',
      walk: '2번으로 가면 고개가 모두 3, 3번으로 가면 마지막에 9를 넘습니다. 답은 3입니다.',
      cost: '보통의 다익스트라와 같으므로 M에 로그 M을 곱한 만큼입니다.',
      python: '새 값을 구하는 줄에서 max를 쓰기만 하면 됩니다.',
      c: '더하는 식 하나를 큰 쪽 고르기로 바꾸세요.',
      traps: [[[1], '높이의 합이 가장 작은 길이 답이 아닙니다.'], [[2], '돌아갈 길이 없는 고개는 넘을 수밖에 없습니다.'], [[3], '이어진 길이 없으면 −1을 출력하세요.'], [[4], '움직이지 않으면 넘는 고개가 없어 0입니다.'], [[5], '높이를 하나씩 정해 가며 매번 탐색하면 느릴 수 있습니다.']],
    },
    python: { top: pyTop, body: pyShortest.replace('  # start에서 모든 곳까지의 시간', '  # 곳마다 넘어야 하는 가장 높은 고개').replace('for other, cost in near[place]:\n            if time + cost < far[other]:\n                far[other] = time + cost\n                heapq.heappush(heap, (time + cost, other))', 'for other, cost in near[place]:\n            highest = max(time, cost)\n            if highest < far[other]:\n                far[other] = highest\n                heapq.heappush(heap, (highest, other))').replace(/time/g, 'height').replace('더 짧은 길로', '더 낮은 길로') + raw`best = shortest(1)[n]
print(best if best < INF else -1)` },
    c: { top: cShortest.replace('  // start에서 모든 곳까지의 시간', '  // 곳마다 넘어야 하는 가장 높은 고개').replace('int other = edges[i / 2][1 - i % 2], time = now.cost + edges[i / 2][2];', 'int other = edges[i / 2][1 - i % 2], cost = edges[i / 2][2];\n            int highest = now.cost > cost ? now.cost : cost;').replace('if (time < far[other]) {\n                far[other] = time;\n                push(time, other);', 'if (highest < far[other]) {\n                far[other] = highest;\n                push(highest, other);').replace('더 짧은 길로', '더 낮은 길로'), body: raw`static int far[5001];
connect(n, m);
shortest(n, 1, far);
printf("%d\n", far[n] < INF ? far[n] : -1);` },
    js: { top: heap, body: raw`${costs}
const far = Array(n + 1).fill(Infinity); // 곳마다 넘어야 하는 가장 높은 고개
far[1] = 0;
const heap = new Heap((p, q) => p[0] < q[0]);
heap.push([0, 1]);
while (heap.size > 0) {
  const [height, place] = heap.pop();
  if (height > far[place]) continue; // 더 낮은 길로 이미 다녀갔다
  for (const [other, cost] of near[place]) {
    const highest = Math.max(height, cost);
    if (highest < far[other]) {
      far[other] = highest;
      heap.push([highest, other]);
    }
  }
}
console.log(far[n] < Infinity ? far[n] : -1);` },
  },
  {
    id: 'AL-1209', title: '순간 이동권 한 장', level: '중급', tags: ['상태 늘리기', '두 겹 그래프'],
    statement: '1번 도시에서 N번 도시까지 갑니다. 순간 이동권이 한 장 있어서, 지나는 길 가운데 하나를 골라 걸리는 시간을 0으로 만들 수 있습니다. 쓰지 않아도 됩니다. 가장 빨리 가면 얼마나 걸리나요?',
    spec: roads('도시의', '걸리는 시간', { fix: busier(0.9, 9, 6) }), shape: 'one', output: '걸리는 시간을 출력하세요. 갈 수 없으면 -1을 출력하세요.',
    samples: [['4 4\n1 2 3\n2 4 8\n1 3 5\n3 4 7', '3'], ['2 0', '-1']],
    hidden: [
      ['평소에는 느린 길이 나은 경우', '4 4\n1 2 4\n2 4 4\n1 3 1\n3 4 20', '1'],
      ['길 하나로 이어진 경우', '2 1\n1 2 9', '0'],
      ['도시가 하나인 경우', '1 0', '0'],
      ['여러 길을 지나야 하는 경우', '4 3\n1 2 5\n2 3 6\n3 4 5', '10'],
      ['가운데의 긴 길에 쓰는 경우', '6 6\n1 2 1\n2 3 100\n3 6 1\n1 4 10\n4 5 10\n5 6 10', '2'],
      ['도시가 아주 많은 경우', () => '5000 9997\n' + ladder(5000), '4997'],
    ],
    guide: {
      hints: ['같은 도시에 있어도 이동권이 남아 있을 때와 이미 썼을 때는 무엇이 다른가요?', '도시마다 시간을 두 개씩 적으세요. 이동권을 아직 쓰지 않은 때의 시간과 쓴 때의 시간입니다.', '도시와 쓴 장수를 묶어 하나의 상태로 봅니다. 쓰지 않은 상태에서는 길의 시간을 더해 그대로 가거나, 더하지 않고 쓴 상태로 갑니다. 쓴 상태에서는 더해서만 갑니다. N번 도시의 두 시간 가운데 작은 것이 답입니다.'],
      method: '지도를 두 겹으로 겹쳐 놓고, 이동권을 쓰면 아래 겹으로 내려가 다시 올라오지 못한다고 생각하세요. 그러면 보통의 가장 짧은 길 문제가 됩니다.',
      walk: '2번을 거치며 8이 걸리는 길에 쓰면 3입니다. 3번을 거치면 7에 써도 5가 남습니다.',
      cost: '상태와 길이 두 배쯤 늘 뿐이므로 M에 로그 M을 곱한 만큼입니다.',
      python: '묶음에 쓴 장수를 하나 더 넣고, 시간표를 두 줄로 만드세요.',
      c: '도시의 번호에 N을 더한 번호를 이동권을 쓴 뒤의 도시로 쓰면 배열 하나로 됩니다.',
      traps: [[[1, 5], '가장 빠른 길을 먼저 구한 뒤 가장 긴 길 하나를 빼면 틀립니다. 쓰는 것까지 함께 생각하세요.'], [[2, 4], '이동권은 한 번만 쓸 수 있습니다.'], [[3], '움직이지 않아도 되면 0입니다.'], [[6], '길마다 0으로 바꾸어 다시 계산하면 시간이 모자랍니다.']],
    },
    python: { top: pyTop, body: pyNear + raw`far = [[INF, INF] for _ in range(n + 1)]  # 이동권을 쓰기 전, 쓴 뒤
far[1][0] = 0
heap = [(0, 1, 0)]
while heap:
    time, city, used = heapq.heappop(heap)
    if time > far[city][used]:
        continue
    for other, cost in near[city]:
        steps = [(time + cost, used)] if used else [(time + cost, 0), (time, 1)]
        for after, state in steps:
            if after < far[other][state]:
                far[other][state] = after
                heapq.heappush(heap, (after, other, state))
best = min(far[n])
print(best if best < INF else -1)` },
    c: { top: cHeap.replace('heap[105002]', 'heap[300002]') + raw`
int far[10001];  // 번호에 N을 더하면 이동권을 쓴 뒤의 도시다

void reach(int place, int time) {
    if (time < far[place]) {
        far[place] = time;
        push(time, place);
    }
}`, body: raw`connect(n, m);
for (int i = 1; i <= 2 * n; i++) {
    far[i] = INF;
}
reach(1, 0);
while (size > 0) {
    struct Item now = pop();
    int used = now.place > n, city = used ? now.place - n : now.place;
    if (now.cost > far[now.place]) {
        continue;
    }
    for (int i = first[city]; i >= 0; i = next[i]) {
        int other = edges[i / 2][1 - i % 2], cost = edges[i / 2][2];
        reach(used ? other + n : other, now.cost + cost);
        if (!used) {
            reach(other + n, now.cost);
        }
    }
}
int best = far[n] < far[2 * n] ? far[n] : far[2 * n];
printf("%d\n", best < INF ? best : -1);` },
    js: { top: heap, body: raw`${costs}
const far = Array.from({ length: n + 1 }, () => [Infinity, Infinity]); // 이동권을 쓰기 전, 쓴 뒤
far[1][0] = 0;
const heap = new Heap((p, q) => p[0] < q[0]);
heap.push([0, 1, 0]);

function reach(time, city, used) { // 더 빠르면 기록하고 후보에 넣는다
  if (time >= far[city][used]) return;
  far[city][used] = time;
  heap.push([time, city, used]);
}

while (heap.size > 0) {
  const [time, city, used] = heap.pop();
  if (time > far[city][used]) continue;
  for (const [other, cost] of near[city]) {
    reach(time + cost, other, used);
    if (used === 0) reach(time, other, 1);
  }
}
const best = Math.min(...far[n]);
console.log(best < Infinity ? best : -1);` },
  },
]);
