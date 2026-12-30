import { chain, graphSpec, type GraphKind } from './graphInput';
import { raw, repeat, topicSet, type InputSpec, type Random, type Values } from './spec';

const roads = (node: string, what: string, more: Partial<GraphKind> = {}): InputSpec => graphSpec({ node, edge: '길', n: 100, m: 5000, ends: ['떠나는 곳', '도착하는 곳'], directed: true, weight: { what, high: 1000 }, ...more });
/** 요금표. 자기 자신까지는 0이고 나머지는 1 이상이다. */
const fares = (head: InputSpec['head'] = []): InputSpec => ({ head: [{ name: 'n', what: '도시 수', low: 1, high: 100, small: [2, 5] }, ...head!], lists: [{ name: 'fare', count: 'n', width: 'n', what: '요금', low: 0, high: 1000, small: [1, 20] }],
  extra: { note: '자기 도시로 가는 칸만 0이고, 다른 칸은 1 이상입니다.', check: ({ lists: { fare } }) => fare.every((row, i) => row.every((value, j) => i === j ? value === 0 : value > 0)), fix: ({ lists: { fare } }) => { fare.forEach((row, i) => { row[i] = 0; }); } } });
const table = (n: number, value: (i: number, j: number) => number) => repeat(n, i => repeat(n, j => value(i, j)), '\n');

const pyFloyd = raw`INF = 10**9

def shorten(dist, n):  # 거쳐 갈 곳 k가 가장 바깥이다
    for k in range(1, n + 1):
        for i in range(1, n + 1):
            if dist[i][k] == INF:
                continue
            for j in range(1, n + 1):
                if dist[i][k] + dist[k][j] < dist[i][j]:
                    dist[i][j] = dist[i][k] + dist[k][j]`;
const pyStart = raw`dist = [[0 if i == j else INF for j in range(n + 1)] for i in range(n + 1)]
`;
const cFloyd = raw`#define INF 100000000  // 두 번 더해도 넘치지 않는다

int dist[101][101];

void start(int n) {
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            dist[i][j] = i == j ? 0 : INF;
        }
    }
}

void shorten(int n) {  // 거쳐 갈 곳 k가 가장 바깥이다
    for (int k = 1; k <= n; k++) {
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= n; j++) {
                if (dist[i][k] + dist[k][j] < dist[i][j]) {
                    dist[i][j] = dist[i][k] + dist[k][j];
                }
            }
        }
    }
}`;
const jsFloyd = raw`const makeTable = n => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i === j ? 0 : Infinity));
function shorten(dist, n) { // 거쳐 갈 곳 k가 가장 바깥이다
  for (let k = 1; k <= n; k++)
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= n; j++)
        dist[i][j] = Math.min(dist[i][j], dist[i][k] + dist[k][j]);
}`;
const cRoads = raw`start(n);
for (int i = 0; i < m; i++) {
    dist[edges[i][0]][edges[i][1]] = edges[i][2];
}
`;
const jsRoads = raw`const dist = makeTable(n);
for (const [u, v, cost] of edges) dist[u][v] = cost;
`;
const pyRoads = pyStart + raw`for u, v, cost in edges:
    dist[u][v] = cost
`;
const cTable = raw`for (int i = 1; i <= n; i++) {
    for (int j = 1; j <= n; j++) {
        printf("%s%d", j > 1 ? " " : "", dist[i][j] < INF ? dist[i][j] : -1);
    }
    printf("\n");
}`;
/** 어긋나지 않는 승부. 번호를 섞은 차례에서 앞선 쪽이 이긴다. */
const orderly = ({ head, lists }: Values, { int, chance }: Random) => {
  const place = Array.from({ length: head.n }, (_, i) => i + 1); for (let i = place.length - 1; i > 0; i--) { const j = int(0, i); [place[i], place[j]] = [place[j], place[i]]; }
  const seen = new Set<string>(), edges: number[][] = [], add = (x: number, y: number) => { const pair = [x, y].sort((p, q) => place[p - 1] - place[q - 1]); if (x !== y && !seen.has(pair.join())) { seen.add(pair.join()); edges.push(pair); } };
  if (chance(0.7)) { const line = Array.from({ length: head.n }, (_, i) => place.indexOf(i + 1) + 1); for (let i = 1; i < line.length; i++) if (chance(0.8)) add(line[i - 1], line[i]); }
  for (const [x, y] of lists.edges.slice(0, 5)) add(x, y);
  lists.edges = edges;
};
const consistent = (n: number, edges: readonly number[][]) => { let left = [...edges], alive = Array.from({ length: n }, (_, i) => i + 1); for (;;) { const free = alive.filter(node => !left.some(edge => edge[1] === node)); if (!free.length) return !alive.length; alive = alive.filter(node => !free.includes(node)); left = left.filter(edge => alive.includes(edge[0])); } };
const matches = roads('선수', '', { weight: undefined, edge: '경기', ends: ['이긴 선수', '진 선수'], fix: orderly });
const matchSpec: InputSpec = { ...matches, extra: { ...matches.extra, note: '선수는 자기 자신과 겨루지 않고, 같은 두 선수는 한 번만 겨룹니다. 결과는 서로 어긋나지 않습니다.', check: ({ head, lists: { edges } }) => new Set(edges.map(([u, v]) => Math.min(u, v) * 1000 + Math.max(u, v))).size === edges.length && edges.every(([u, v]) => u !== v) && consistent(head.n, edges) } };

/** 바로 가는 길과 길이가 같은 돌아가는 길을 자주 만든다. */
const detour = ({ head, lists }: Values, { int, chance }: Random) => {
  if (head.n < 3 || !chance(0.7)) return;
  const [via, s, t] = chance(0.5) ? [1, 2, 3] : [int(1, 3), 0, 0].map((value, i, [first]) => (first + i - 1) % 3 + 1), extra = [[s, via, 1], [via, t, 1], [s, t, 2]];
  [head.s, head.t] = [s, t]; lists.edges = [...lists.edges.filter(([u, v]) => !extra.some(([x, y]) => x === u && y === v)), ...extra];
};

export default topicSet('algo-floyd-warshall', '모든 쌍 최단 경로', [
  {
    id: 'AL-1801', title: '환승역이 하나 생겼다', level: '입문', tags: ['거쳐 가기', '거리표'],
    statement: '도시 N곳 사이의 버스 요금표가 있습니다. i번째 줄의 j번째 값은 i번에서 j번으로 바로 가는 요금입니다. 이제 K번 도시에서 한 번 갈아탈 수 있습니다. 바로 가는 것과 K번에서 갈아타는 것 가운데 싼 쪽으로 표를 고치세요. 가는 요금과 오는 요금은 다를 수 있습니다.',
    spec: fares([{ name: 'k', what: '갈아탈 도시', low: 1, high: 'n', small: [1, 5] }]), shape: 'lines', output: '고친 요금표를 같은 모양으로 한 줄씩 출력하세요.',
    samples: [['3 2\n0 4 9\n4 0 3\n9 3 0', '0 4 7\n4 0 3\n7 3 0'], ['2 1\n0 5\n5 0', '0 5\n5 0']],
    hidden: [
      ['가는 요금과 오는 요금이 다른 경우', '3 1\n0 1 9\n9 0 9\n1 9 0', '0 1 9\n9 0 9\n1 2 0'],
      ['바로 가는 편이 싼 경우', '3 3\n0 2 8\n3 0 7\n8 7 0', '0 2 8\n3 0 7\n8 7 0'],
      ['요금이 같은 경우', '3 2\n0 2 5\n2 0 3\n5 3 0', '0 2 5\n2 0 3\n5 3 0'],
      ['도시가 하나인 경우', '1 1\n0', '0'],
      ['도시가 많은 경우', () => '100 50\n' + table(100, (i, j) => i === j ? 0 : i === 49 || j === 49 ? 1 : 9), () => table(100, (i, j) => i === j ? 0 : i === 49 || j === 49 ? 1 : 2)],
    ],
    guide: {
      hints: ['1번에서 3번으로 갈 때 2번에서 갈아타면 요금은 얼마인가요?', '칸마다 두 요금을 견주면 됩니다. 갈아타는 요금은 K까지 가는 요금과 K에서 가는 요금의 합입니다.', '모든 출발과 도착의 짝을 보며, 바로 가는 요금과 K를 거치는 요금 가운데 작은 쪽을 그 칸에 적습니다.'],
      method: '플로이드-워셜의 한 바퀴를 하는 문제입니다. K를 1부터 N까지 바꾸며 되풀이하면 모든 쌍의 가장 싼 요금이 됩니다.',
      walk: '1번에서 3번은 바로 가면 9이고 2번을 거치면 4와 3을 더한 7입니다. 반대쪽도 7입니다. 나머지 칸 0, 4, 3은 그대로입니다.',
      cost: '칸을 한 번씩 보므로 N의 제곱만큼입니다.',
      python: '줄마다 고친 값을 모아 별표를 붙여 출력하면 공백으로 나뉩니다.',
      c: '줄의 첫 값 앞에는 공백을 적지 않도록 하세요.',
      traps: [[[1], '한쪽을 고칠 때 반대쪽 칸까지 같은 값으로 바꾸지 마세요.'], [[2, 3], '갈아타는 편이 더 쌀 때만 값이 달라집니다.'], [[4], '도시가 하나면 0 하나입니다.'], [[5], '갈아타는 도시의 가로줄과 세로줄은 바뀌지 않는지 보세요.']],
    },
    python: raw`for i in range(n):
    print(*[min(fare[i][j], fare[i][k - 1] + fare[k - 1][j]) for j in range(n)])`,
    c: raw`k--;
for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
        int through = fare[i][k] + fare[k][j];
        printf("%s%d", j ? " " : "", through < fare[i][j] ? through : fare[i][j]);
    }
    printf("\n");
}`,
    js: raw`for (const row of fare) console.log(row.map((now, j) => Math.min(now, row[k - 1] + fare[k - 1][j])).join(' '));`,
  },
  {
    id: 'AL-1802', title: '많아야 한 번 갈아타기', level: '입문', tags: ['가장 작은 값', '거쳐 가기'],
    statement: '도시 N곳 사이의 버스 요금표가 있습니다. i번째 줄의 j번째 값은 i번에서 j번으로 바로 가는 요금입니다. A번에서 B번으로 가는데 한 번도 갈아타지 않거나 꼭 한 번만 갈아탈 수 있습니다. 가장 싼 요금을 구하세요.',
    spec: fares([{ name: 'a', what: '떠나는 도시', low: 1, high: 'n', small: [1, 5] }, { name: 'b', what: '도착하는 도시', low: 1, high: 'n', small: [1, 5] }]), shape: 'one', output: '가장 싼 요금을 출력하세요.',
    samples: [['4 1 4\n0 2 5 20\n2 0 1 9\n5 1 0 3\n20 9 3 0', '8'], ['3 1 3\n0 1 7\n1 0 2\n7 2 0', '3']],
    hidden: [
      ['바로 가는 것이 가장 싼 경우', '3 1 2\n0 3 5\n3 0 5\n5 5 0', '3'],
      ['두 번 갈아타면 더 싼 경우', '4 1 4\n0 1 9 20\n9 0 1 20\n9 9 0 1\n9 9 9 0', '10'],
      ['오는 요금만 싼 경우', '3 1 3\n0 8 9\n1 0 8\n1 1 0', '9'],
      ['떠나는 곳과 도착하는 곳이 같은 경우', '2 2 2\n0 4\n4 0', '0'],
      ['도시가 많은 경우', () => '100 1 100\n' + table(100, (i, j) => i === j ? 0 : i === 0 && j === 97 ? 5 : i === 97 && j === 99 ? 6 : 1000), '11'],
    ],
    guide: {
      hints: ['예시 1에서 3번 도시에서 갈아타면 얼마인가요?', '갈아탈 수 있는 도시를 하나씩 바꾸어 보며 두 요금의 합을 견줍니다. 바로 가는 요금도 함께 견주어야 합니다.', '갈아탈 도시를 1번부터 N번까지 모두 보며, A에서 그곳까지와 그곳에서 B까지의 합 가운데 가장 작은 값을 찾습니다.'],
      method: '자기 자신까지의 요금이 0이라서 갈아탈 도시로 A나 B를 넣으면 바로 가는 요금이 됩니다. 그래서 따로 견주지 않아도 됩니다.',
      walk: '바로 가면 20, 2번에서 갈아타면 11, 3번에서 갈아타면 5와 3을 더한 8입니다. 가장 싼 것은 8입니다.',
      cost: '도시를 한 번씩만 보므로 N번이면 됩니다.',
      python: 'min 안에 되풀이를 적으면 가장 작은 합을 한 줄로 구합니다.',
      c: '가장 작은 값의 처음을 바로 가는 요금으로 두면 편합니다.',
      traps: [[[1], '갈아타지 않아도 됩니다. 바로 가는 요금을 빠뜨리지 마세요.'], [[2], '두 번 넘게 갈아탄 요금은 답이 아닙니다.'], [[3], '표에서 줄이 떠나는 곳, 칸이 도착하는 곳입니다. 거꾸로 읽지 마세요.'], [[4], '떠나는 도시에 그대로 있으면 요금은 0입니다.'], [[5], '모든 도시를 빠짐없이 갈아탈 곳으로 넣어 보았는지 확인하세요.']],
    },
    python: raw`print(min(fare[a - 1][k] + fare[k][b - 1] for k in range(n)))`,
    c: raw`int best = fare[a - 1][b - 1];
for (int k = 0; k < n; k++) {
    int through = fare[a - 1][k] + fare[k][b - 1];
    if (through < best) {
        best = through;
    }
}
printf("%d\n", best);`,
    js: raw`console.log(Math.min(...fare.map((row, k) => fare[a - 1][k] + row[b - 1])));`,
  },
  {
    id: 'AL-1803', title: '바로 가는 길의 표', level: '입문', tags: ['인접 행렬', '여러 길'],
    statement: '마을 N곳과 일방통행 길 M개가 있습니다. 바로 가는 길만 적은 표를 만드세요. i번째 줄의 j번째 값은 i번에서 j번으로 바로 가는 길의 길이입니다. 같은 두 곳을 잇는 길이 여럿이면 가장 짧은 것을 적습니다. 자기 자신까지는 0, 바로 가는 길이 없으면 -1입니다.',
    spec: { head: [{ name: 'n', what: '마을 수', low: 1, high: 100, small: [2, 4] }, { name: 'm', what: '길 수', low: 0, high: 5000, small: [2, 9] }], lists: [{ name: 'edges', count: 'm', what: '', cols: [{ what: '떠나는 곳', low: 1, high: 'n' }, { what: '도착하는 곳', low: 1, high: 'n' }, { what: '길이', low: 1, high: 1000, small: [1, 20] }] }],
      extra: { note: '길의 양 끝은 서로 다릅니다.', check: ({ lists: { edges } }) => edges.every(([u, v]) => u !== v), fix: ({ head, lists }) => { if (head.n > 1) for (const edge of lists.edges) if (edge[0] === edge[1]) edge[1] = edge[1] % head.n + 1; } } }, shape: 'lines', output: '표를 한 줄씩, 값을 공백으로 구분해 출력하세요.',
    samples: [['3 3\n1 2 7\n2 3 4\n3 1 9', '0 7 -1\n-1 0 4\n9 -1 0'], ['2 0', '0 -1\n-1 0']],
    hidden: [
      ['짧은 길이 먼저 나오는 경우', '2 2\n1 2 3\n1 2 8', '0 3\n-1 0'],
      ['짧은 길이 나중에 나오는 경우', '2 3\n1 2 8\n2 1 6\n1 2 5', '0 5\n6 0'],
      ['마을이 하나인 경우', '1 0', '0'],
      ['거쳐 가는 편이 짧은 경우', '3 3\n1 2 1\n2 3 1\n1 3 9', '0 1 9\n-1 0 1\n-1 -1 0'],
      ['길이 아주 많은 경우', () => '100 5000\n' + repeat(5000, i => `${i % 99 + 1} 100 ${1000 - i % 1000}`, '\n'), () => table(100, (i, j) => { if (i === j) return 0; if (j !== 99) return -1; let best = 1001; for (let k = i; k < 5000; k += 99) best = Math.min(best, 1000 - k % 1000); return best; })],
    ],
    guide: {
      hints: ['길을 읽기 전에 표의 모든 칸에는 무엇을 적어 두면 좋을까요?', '대각선은 0, 나머지는 아주 큰 수로 채워 두면 짧은 쪽을 고르는 일이 쉬워집니다.', '길을 하나 읽을 때마다 그 칸의 값보다 짧으면 바꿉니다. 출력할 때 아직 아주 큰 수인 칸은 -1로 적습니다.'],
      method: '모든 쌍 최단 경로는 이 표에서 시작합니다. -1을 그대로 두고 계산하면 가장 짧은 것으로 잘못 고르게 되므로, 계산할 때는 큰 수를 쓰고 출력할 때만 바꿉니다.',
      walk: '1번에서 2번은 7, 2번에서 3번은 4, 3번에서 1번은 9입니다. 자기 자신은 0이고 나머지 칸은 -1입니다.',
      cost: '표를 채우는 데 N의 제곱, 길을 읽는 데 M번입니다.',
      python: '안쪽 목록까지 따로 만들어야 줄마다 다른 표가 됩니다.',
      c: '크게 잡은 수를 이름으로 정해 두면 견줄 때 헷갈리지 않습니다.',
      traps: [[[1, 2], '같은 곳으로 가는 길이 또 나오면 짧은 쪽만 남깁니다. 나중 것으로 덮어쓰지 마세요.'], [[3], '길이 없어도 대각선의 0은 적습니다.'], [[4], '여기서는 바로 가는 길만 적습니다. 거쳐 가는 길은 아직 계산하지 않습니다.'], [[5], '길마다 표 전체를 다시 보면 느려집니다.']],
    },
    python: raw`FAR = 10**9
dist = [[0 if i == j else FAR for j in range(n)] for i in range(n)]
for u, v, length in edges:
    dist[u - 1][v - 1] = min(dist[u - 1][v - 1], length)
for row in dist:
    print(*[value if value < FAR else -1 for value in row])`,
    c: { top: raw`#define FAR 100000000

int dist[100][100];`, body: raw`for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
        dist[i][j] = i == j ? 0 : FAR;
    }
}
for (int i = 0; i < m; i++) {
    int u = edges[i][0] - 1, v = edges[i][1] - 1;
    if (edges[i][2] < dist[u][v]) {
        dist[u][v] = edges[i][2];
    }
}
for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
        printf("%s%d", j ? " " : "", dist[i][j] < FAR ? dist[i][j] : -1);
    }
    printf("\n");
}` },
    js: raw`const dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : Infinity));
for (const [u, v, length] of edges) dist[u - 1][v - 1] = Math.min(dist[u - 1][v - 1], length);
for (const row of dist) console.log(row.map(value => value < Infinity ? value : -1).join(' '));`,
  },
  {
    id: 'AL-1804', title: '어디서 어디로 가든', level: '기초', tags: ['플로이드-워셜', '세 겹 반복문'],
    statement: '섬 N곳 사이에 한쪽으로만 다니는 뱃길 M개가 있습니다. 모든 섬에서 모든 섬까지 가는 데 걸리는 가장 짧은 시간을 표로 만드세요. 자기 자신까지는 0이고, 갈 수 없으면 -1입니다.',
    spec: roads('섬', '걸리는 시간', { edge: '뱃길' }), shape: 'lines', output: 'i번째 줄에 i번 섬에서 1번부터 N번까지 가는 시간을 공백으로 구분해 출력하세요.',
    samples: [['3 4\n1 2 7\n2 3 2\n1 3 12\n3 1 3', '0 7 9\n5 0 2\n3 10 0'], ['3 1\n1 2 5', '0 5 -1\n-1 0 -1\n-1 -1 0']],
    hidden: [
      ['여러 섬을 거쳐야 하는 경우', '4 4\n1 4 1\n4 3 1\n3 2 1\n1 2 9', '0 3 2 1\n-1 0 -1 -1\n-1 1 0 -1\n-1 2 1 0'],
      ['뱃길이 없는 경우', '2 0', '0 -1\n-1 0'],
      ['섬이 하나인 경우', '1 0', '0'],
      ['돌아가는 편이 빠른 경우', '4 5\n1 2 10\n1 3 1\n3 4 1\n4 2 1\n2 1 1', '0 3 1 2\n1 0 2 3\n3 2 0 1\n2 1 3 0'],
      ['섬이 많은 경우', () => '100 99\n' + chain(100, ' 3'), () => table(100, (i, j) => j >= i ? (j - i) * 3 : -1)],
    ],
    guide: {
      hints: ['바로 가는 뱃길만 적은 표에서 시작하면, 1번 섬을 거쳐 가도 될 때 어떤 칸이 바뀌나요?', '거쳐 가도 되는 섬을 한 곳씩 늘리며 표 전체를 고칩니다. 앞에서 고친 값이 다음 바퀴에 쓰입니다.', '거쳐 갈 섬을 가장 바깥 반복문에 두고, 그 안에서 모든 출발과 도착의 짝을 봅니다. 거쳐 가는 합이 더 작으면 고칩니다. 끝까지 큰 수로 남은 칸은 -1로 적습니다.'],
      method: '거쳐 갈 섬 K를 마치면 표에는 1번부터 K번까지만 거쳐 갈 때의 답이 있습니다. 모든 섬을 마치면 아무 섬이나 거쳐도 될 때의 답입니다.',
      walk: '1번에서 3번은 2번을 거쳐 7과 2를 더한 9입니다. 2번에서 1번은 3번을 거쳐 5, 3번에서 2번은 1번을 거쳐 10입니다. 자기 자신은 0입니다.',
      cost: '세 겹 반복문이므로 N의 세제곱입니다. 100곳이면 백만 번입니다.',
      python: '거쳐 갈 섬까지 갈 수 없는 출발지는 건너뛰면 빨라집니다.',
      c: '갈 수 없다는 뜻의 수를 int의 가장 큰 수로 두면 더할 때 넘칩니다.',
      traps: [[[1], '거쳐 갈 섬을 가장 안쪽에 두면 여러 곳을 거치는 길을 놓칩니다.'], [[2, 3], '뱃길이 없어도 대각선은 0입니다.'], [[4], '바로 가는 뱃길이 있어도 돌아가는 편이 빠를 수 있습니다.'], [[5], '갈 수 없는 칸끼리 더한 값이 -1이 아닌 수로 나오지 않는지 보세요.']],
    },
    python: { top: pyFloyd, body: pyRoads + raw`shorten(dist, n)
for row in dist[1:]:
    print(*[time if time < INF else -1 for time in row[1:]])` },
    c: { top: cFloyd, body: cRoads + raw`shorten(n);
` + cTable },
    js: { top: jsFloyd, body: jsRoads + raw`shorten(dist, n);
for (const row of dist.slice(1)) console.log(row.slice(1).map(time => time < Infinity ? time : -1).join(' '));` },
  },
  {
    id: 'AL-1805', title: '서로 답장할 수 있는 사이', level: '기초', tags: ['갈 수 있는지', '이행적 폐쇄'],
    statement: '사람 N명이 있고, 저마다 몇몇에게만 쪽지를 건넬 수 있습니다. 받은 쪽지는 다른 사람에게 다시 건넬 수 있습니다. 두 사람이 서로 쪽지를 보내고 답장도 받을 수 있으면 통하는 사이입니다. 통하는 두 사람의 짝은 모두 몇 쌍인지 구하세요.',
    spec: roads('사람', '', { edge: '연락', ends: ['건네는 사람', '받는 사람'], weight: undefined }), shape: 'one', output: '통하는 짝의 수를 출력하세요.',
    samples: [['4 5\n1 2\n2 1\n3 4\n4 3\n1 3', '2'], ['3 0', '0']],
    hidden: [
      ['한 바퀴 돌아야 답장이 오는 경우', '3 3\n1 2\n2 3\n3 1', '3'],
      ['한쪽으로만 보낼 수 있는 경우', '3 2\n1 2\n2 3', '0'],
      ['두 무리로 나뉜 경우', '5 5\n1 2\n2 3\n3 1\n4 5\n5 4', '4'],
      ['사람이 한 명인 경우', '1 0', '0'],
      ['사람이 많은 경우', () => '100 100\n' + chain(100) + '\n100 1', '4950'],
    ],
    guide: {
      hints: ['바로 건넬 수 없어도 여러 사람을 거쳐 닿을 수 있나요?', '거리 대신 닿을 수 있는지만 적은 표를 만듭니다. 거쳐 갈 사람을 하나씩 늘리는 방법은 같습니다.', '닿을 수 있는지를 모든 쌍에 대해 구한 다음, 번호가 앞선 사람과 뒤의 사람의 짝마다 두 방향이 모두 되는지 셉니다.'],
      method: '더하기를 그리고로, 작은 쪽 고르기를 또는으로 바꾸면 갈 수 있는지를 구하는 와셜 알고리즘이 됩니다.',
      walk: '1번과 2번, 3번과 4번이 서로 통합니다. 1번은 3번에게 보낼 수 있지만 답장이 오지 않습니다. 모두 2쌍입니다.',
      cost: '세 겹 반복문으로 N의 세제곱입니다.',
      python: '참과 거짓도 그대로 더할 수 있어 짝을 세기 편합니다.',
      c: '갈 수 있으면 1, 없으면 0으로 적으면 논리 연산을 그대로 쓸 수 있습니다.',
      traps: [[[1, 3], '바로 건넬 수 있는 사이만 세지 마세요. 돌고 돌아 답장이 와도 통하는 사이입니다.'], [[2], '한쪽으로만 닿으면 세지 않습니다.'], [[4], '자기 자신과의 짝은 세지 않습니다.'], [[5], '같은 두 사람을 두 번 세지 않았는지 보세요.']],
    },
    python: raw`reach = [[False] * (n + 1) for _ in range(n + 1)]
for u, v in edges:
    reach[u][v] = True
for k in range(1, n + 1):  # 거쳐 갈 사람
    for i in range(1, n + 1):
        if reach[i][k]:
            for j in range(1, n + 1):
                if reach[k][j]:
                    reach[i][j] = True
print(sum(reach[i][j] and reach[j][i] for i in range(1, n + 1) for j in range(i + 1, n + 1)))`,
    c: { top: raw`int reach[101][101];`, body: raw`for (int i = 0; i < m; i++) {
    reach[edges[i][0]][edges[i][1]] = 1;
}
for (int k = 1; k <= n; k++) {  // 거쳐 갈 사람
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            if (reach[i][k] && reach[k][j]) {
                reach[i][j] = 1;
            }
        }
    }
}
int pairs = 0;
for (int i = 1; i <= n; i++) {
    for (int j = i + 1; j <= n; j++) {
        pairs += reach[i][j] && reach[j][i];
    }
}
printf("%d\n", pairs);` },
    js: raw`const reach = Array.from({ length: n + 1 }, () => Array(n + 1).fill(false));
for (const [u, v] of edges) reach[u][v] = true;
for (let k = 1; k <= n; k++) // 거쳐 갈 사람
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= n; j++) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
let pairs = 0;
for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (reach[i][j] && reach[j][i]) pairs++;
console.log(pairs);`,
  },
  {
    id: 'AL-1806', title: '모두에게 가까운 동네', level: '기초', tags: ['가장 먼 거리', '모든 쌍'],
    statement: '동네 N곳이 양쪽으로 다니는 길 M개로 모두 이어져 있습니다. 한 동네에 도서관을 지으려고 합니다. 도서관에서 가장 먼 동네까지의 거리가 가장 짧아지는 동네와 그 거리를 구하세요. 그런 동네가 여럿이면 번호가 가장 작은 곳입니다.',
    spec: roads('동네', '길이', { ends: ['한쪽 동네', '다른 쪽 동네'], directed: false, joined: true, m: 4950 }), shape: 'line', output: '동네의 번호와 가장 먼 거리를 공백으로 구분해 출력하세요.',
    samples: [['4 3\n1 2 3\n2 3 4\n3 4 3', '2 7'], ['1 0', '1 0']],
    hidden: [
      ['거리의 합이 가장 작은 곳이 아닌 경우', '6 5\n1 2 1\n1 3 1\n1 4 1\n1 5 5\n5 6 5', '5 6'],
      ['돌아가는 길이 짧은 경우', '3 3\n1 2 9\n2 3 2\n1 3 3', '3 3'],
      ['여러 곳이 같은 경우', '3 3\n1 2 2\n2 3 2\n1 3 2', '1 2'],
      ['동네가 둘인 경우', '2 1\n2 1 8', '1 8'],
      ['동네가 많은 경우', () => '100 99\n' + chain(100, ' 1000'), '50 50000'],
    ],
    guide: {
      hints: ['2번 동네에 지으면 가장 먼 곳은 어디이고 얼마나 먼가요?', '어느 동네든 도서관이 될 수 있으므로 모든 쌍의 거리가 필요합니다. 표를 만든 뒤에는 줄마다 가장 큰 값을 보면 됩니다.', '길을 양쪽 칸에 적고 모든 쌍의 최단 거리를 구합니다. 줄마다 가장 큰 값을 구해, 그 값이 가장 작은 줄의 번호를 고릅니다.'],
      method: '가장 먼 거리가 가장 짧은 정점을 그래프의 중심이라고 합니다. 거리의 합이 가장 작은 정점과는 다를 수 있습니다.',
      walk: '1번에 지으면 가장 먼 곳이 10, 2번은 4와 3을 더한 7입니다. 3번도 7이지만 번호가 작은 2번을 고릅니다.',
      cost: '거리를 구하는 데 N의 세제곱, 고르는 데 N의 제곱입니다.',
      python: '거리와 번호를 묶어 가장 작은 것을 고르면 번호가 작은 쪽이 남습니다.',
      c: '더 작을 때만 바꾸면 먼저 본 작은 번호가 남습니다.',
      traps: [[[1], '거리의 합이 아니라 가장 먼 한 곳까지의 거리를 견줍니다.'], [[2], '바로 가는 길보다 돌아가는 길이 짧을 수 있습니다.'], [[3], '거리가 같으면 작은 번호입니다.'], [[4, 5], '길은 양쪽으로 다닙니다. 두 칸에 모두 적으세요.']],
    },
    python: { top: pyFloyd, body: pyStart + raw`for u, v, length in edges:
    dist[u][v] = dist[v][u] = length
shorten(dist, n)
far, place = min((max(dist[i][1:]), i) for i in range(1, n + 1))
print(place, far)` },
    c: { top: cFloyd, body: raw`start(n);
for (int i = 0; i < m; i++) {
    dist[edges[i][0]][edges[i][1]] = edges[i][2];
    dist[edges[i][1]][edges[i][0]] = edges[i][2];
}
shorten(n);
int place = 0, least = INF;
for (int i = 1; i <= n; i++) {
    int far = 0;
    for (int j = 1; j <= n; j++) {
        if (dist[i][j] > far) {
            far = dist[i][j];
        }
    }
    if (far < least) {
        least = far;
        place = i;
    }
}
printf("%d %d\n", place, least);` },
    js: { top: jsFloyd, body: raw`const dist = makeTable(n);
for (const [u, v, length] of edges) dist[u][v] = dist[v][u] = length;
shorten(dist, n);
let place = 0, least = Infinity;
for (let i = 1; i <= n; i++) {
  const far = Math.max(...dist[i].slice(1));
  if (far < least) [place, least] = [i, far];
}
console.log(place, least);` },
  },
  {
    id: 'AL-1807', title: '바퀴마다 고친 칸', level: '기초', tags: ['중간 과정', '고친 횟수'],
    statement: '플로이드-워셜 알고리즘으로 정점 N개의 모든 쌍 최단 거리를 구합니다. 거쳐 갈 정점은 1번부터 N번까지 차례로 늘립니다. 바퀴마다 모든 쌍을 보며 거쳐 가는 길이 지금 적힌 값보다 짧을 때만 칸을 고칩니다. 갈 수 없던 칸에 처음 값을 적는 것도 고친 것입니다. 바퀴마다 고친 칸의 수를 구하세요.',
    spec: roads('정점', '거리', { edge: '간선', ends: ['시작 정점', '끝 정점'], weight: { what: '거리', high: 1000, small: [1, 3] } }), shape: 'line', output: '1번 바퀴부터 고친 칸의 수를 공백으로 구분해 출력하세요.',
    samples: [['3 4\n1 2 7\n2 3 2\n1 3 12\n3 1 3', '1 1 1'], ['2 1\n1 2 4', '0 0']],
    hidden: [
      ['같은 칸을 두 번 고치는 경우', '4 5\n1 2 5\n2 4 5\n1 3 1\n3 4 1\n1 4 20', '0 1 1 0'],
      ['거리가 같으면 고치지 않는 경우', '3 3\n1 2 2\n2 3 2\n1 3 4', '0 0 0'],
      ['한 바퀴에 여러 칸을 고치는 경우', '5 4\n1 3 1\n2 3 1\n3 4 1\n3 5 1', '0 0 4 0 0'],
      ['정점이 하나인 경우', '1 0', '0'],
      ['정점이 많은 경우', () => '100 99\n' + chain(100, ' 1'), () => repeat(100, i => i * (99 - i) > 0 ? i : 0)],
    ],
    guide: {
      hints: ['예시 1의 첫 바퀴에서 1번을 거쳐 새로 갈 수 있는 짝은 무엇인가요?', '바퀴를 시작할 때 세는 수를 0으로 두고, 칸을 고칠 때마다 하나 늘립니다.', '거쳐 갈 정점을 가장 바깥 반복문에 둡니다. 두 거리의 합이 지금 값보다 작으면 고치고 셉니다. 바퀴가 끝나면 센 수를 적습니다.'],
      method: '한 칸은 바퀴마다 많아야 한 번 고칩니다. 여러 바퀴에 걸쳐 여러 번 고칠 수는 있습니다. 시험에서는 이렇게 바퀴마다 표가 어떻게 바뀌는지를 묻습니다.',
      walk: '1번을 거쳐 3번에서 2번이 생겨 1칸, 2번을 거쳐 1번에서 3번이 12에서 9로 1칸, 3번을 거쳐 2번에서 1번이 생겨 1칸입니다.',
      cost: '세는 일이 더해질 뿐 N의 세제곱 그대로입니다.',
      python: '갈 수 없는 칸을 큰 수로 두면 처음 적는 것도 저절로 고친 것으로 셉니다.',
      c: '갈 수 없는 두 칸을 더한 값이 큰 수보다 작아지지 않는지 확인하세요.',
      traps: [[[1], '앞 바퀴에서 고친 칸도 다시 짧아지면 또 셉니다.'], [[2], '거리가 같으면 고치지 않습니다.'], [[3], '한 바퀴에서 고친 칸을 모두 세세요. 있는지 없는지만 적으면 안 됩니다.'], [[4], '고칠 것이 없는 바퀴도 0으로 적습니다.'], [[5], '바퀴마다 세는 수를 0으로 되돌렸는지 보세요.']],
    },
    python: raw`INF = 10**9
` + pyRoads + raw`fixed = []
for k in range(1, n + 1):
    count = 0
    for i in range(1, n + 1):
        if dist[i][k] == INF:
            continue
        for j in range(1, n + 1):
            if dist[i][k] + dist[k][j] < dist[i][j]:
                dist[i][j] = dist[i][k] + dist[k][j]
                count += 1
    fixed.append(count)
print(*fixed)`,
    c: { top: cFloyd.slice(0, cFloyd.indexOf('\n\nvoid shorten')), body: cRoads + raw`for (int k = 1; k <= n; k++) {
    int count = 0;
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            if (dist[i][k] < INF && dist[i][k] + dist[k][j] < dist[i][j]) {
                dist[i][j] = dist[i][k] + dist[k][j];
                count++;
            }
        }
    }
    printf("%d%s", count, k < n ? " " : "\n");
}` },
    js: { top: jsFloyd.slice(0, jsFloyd.indexOf('\nfunction')), body: jsRoads + raw`const fixed = [];
for (let k = 1; k <= n; k++) {
  let count = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= n; j++) {
      if (dist[i][k] + dist[k][j] < dist[i][j]) {
        dist[i][j] = dist[i][k] + dist[k][j];
        count++;
      }
    }
  }
  fixed.push(count);
}
console.log(fixed.join(' '));` },
  },
  {
    id: 'AL-1808', title: '새 다리가 놓이면', level: '중급', tags: ['길 하나 더하기', '짝 세기'],
    statement: '마을 N곳이 양쪽으로 다니는 길 M개로 모두 이어져 있습니다. A번과 B번 사이에 길이가 L인 다리를 새로 놓습니다. 다리도 양쪽으로 다닙니다. 다리가 놓인 뒤 가장 짧은 거리가 전보다 줄어드는 두 마을의 짝은 몇 쌍인지 구하세요.',
    spec: roads('마을', '길이', { ends: ['한쪽 마을', '다른 쪽 마을'], directed: false, joined: true, m: 4950, weight: { what: '길이', high: 1000, small: [1, 9] }, head: [{ name: 'a', what: '다리의 한쪽', low: 1, high: 'n', small: [1, 7] }, { name: 'b', what: '다리의 다른 쪽', low: 1, high: 'n', small: [1, 7] }, { name: 'l', what: '다리의 길이', low: 1, high: 1000, small: [1, 5] }] }), shape: 'one', output: '거리가 줄어드는 짝의 수를 출력하세요.',
    samples: [['4 3 1 4 1\n1 2 5\n2 3 5\n3 4 5', '3'], ['2 1 1 2 9\n1 2 3', '0']],
    hidden: [
      ['다리를 거꾸로 건너는 짝이 있는 경우', '4 3 4 1 1\n1 2 5\n2 3 5\n3 4 5', '3'],
      ['거리가 같아지기만 하는 경우', '3 2 1 3 4\n1 2 2\n2 3 2', '0'],
      ['다리의 두 끝이 같은 경우', '3 2 2 2 1\n1 2 2\n2 3 2', '0'],
      ['다리 끝이 아닌 마을도 가까워지는 경우', '6 5 2 5 1\n1 2 1\n2 3 9\n3 4 9\n4 5 9\n5 6 1', '8'],
      ['마을이 많은 경우', () => '100 99 1 100 1\n' + chain(100, ' 1000'), '1275'],
    ],
    guide: {
      hints: ['2번에서 4번으로 갈 때 새 다리를 건너면 어떤 차례로 지나게 되나요?', '다리를 놓기 전의 모든 거리를 알면, 다리를 건너는 길의 길이는 더하기 두 번으로 나옵니다.', '모든 쌍의 최단 거리를 먼저 구합니다. 짝마다 A로 들어가 B로 나오는 길과 B로 들어가 A로 나오는 길을 보고, 하나라도 전보다 짧으면 셉니다.'],
      method: '다리를 두 번 건너는 길은 가장 짧은 길이 될 수 없습니다. 그래서 한 번 건너는 두 방향만 보면 되고, 표를 처음부터 다시 만들 필요가 없습니다.',
      walk: '1번과 4번은 15에서 1로, 1번과 3번은 10에서 6으로, 2번과 4번도 10에서 6으로 줄어 3쌍입니다.',
      cost: '거리를 구하는 데 N의 세제곱이고, 세는 일은 N의 제곱입니다.',
      python: '두 방향의 길이 가운데 작은 쪽을 먼저 구한 뒤 전의 거리와 견주세요.',
      c: '번호가 앞선 마을과 뒤의 마을의 짝만 보면 같은 짝을 두 번 세지 않습니다.',
      traps: [[[1, 4], '다리는 양쪽으로 건널 수 있습니다. 두 방향을 모두 보세요.'], [[2], '같아지는 것은 줄어드는 것이 아닙니다.'], [[3], '두 끝이 같은 다리는 거리를 줄이지 못합니다.'], [[5], '다리를 놓을 때마다 표를 새로 만들지 않아도 됩니다.']],
    },
    python: { top: pyFloyd, body: pyStart + raw`for u, v, length in edges:
    dist[u][v] = dist[v][u] = length
shorten(dist, n)
count = 0
for i in range(1, n + 1):
    for j in range(i + 1, n + 1):
        crossed = l + min(dist[i][a] + dist[b][j], dist[i][b] + dist[a][j])
        if crossed < dist[i][j]:
            count += 1
print(count)` },
    c: { top: cFloyd, body: raw`start(n);
for (int i = 0; i < m; i++) {
    dist[edges[i][0]][edges[i][1]] = edges[i][2];
    dist[edges[i][1]][edges[i][0]] = edges[i][2];
}
shorten(n);
int count = 0;
for (int i = 1; i <= n; i++) {
    for (int j = i + 1; j <= n; j++) {
        int one = dist[i][a] + l + dist[b][j], other = dist[i][b] + l + dist[a][j];
        if (one < dist[i][j] || other < dist[i][j]) {
            count++;
        }
    }
}
printf("%d\n", count);` },
    js: { top: jsFloyd, body: raw`const dist = makeTable(n);
for (const [u, v, length] of edges) dist[u][v] = dist[v][u] = length;
shorten(dist, n);
let count = 0;
for (let i = 1; i <= n; i++) {
  for (let j = i + 1; j <= n; j++) {
    const crossed = l + Math.min(dist[i][a] + dist[b][j], dist[i][b] + dist[a][j]);
    if (crossed < dist[i][j]) count++;
  }
}
console.log(count);` },
  },
  {
    id: 'AL-1809', title: '등수를 확실히 아는 선수', level: '중급', tags: ['이행적 폐쇄', '알 수 있는 순서'],
    statement: '팔씨름 선수 N명의 실력은 모두 다르고, 실력이 나은 선수가 언제나 이깁니다. 몇 번의 경기 결과만 알고 있습니다. 가가 나를 이기고 나가 다를 이겼으면 가는 다보다 강합니다. 지금 아는 결과만으로 등수를 확실히 알 수 있는 선수는 몇 명인지 구하세요.',
    spec: matchSpec, shape: 'one', output: '등수를 알 수 있는 선수의 수를 출력하세요.',
    samples: [['4 4\n1 2\n1 3\n2 4\n3 4', '2'], ['3 0', '0']],
    hidden: [
      ['모두 한 줄로 서는 경우', '4 3\n3 1\n1 4\n4 2', '4'],
      ['가운데 선수만 아는 경우', '5 4\n1 3\n2 3\n3 4\n3 5', '1'],
      ['아무도 알 수 없는 경우', '4 2\n1 2\n3 4', '0'],
      ['선수가 한 명인 경우', '1 0', '1'],
      ['선수가 많은 경우', () => '100 99\n' + chain(100), '100'],
    ],
    guide: {
      hints: ['예시 1에서 1번보다 약하다고 알 수 있는 선수는 모두 몇 명인가요?', '한 선수의 등수를 알려면 나머지 모두와 누가 강한지를 알아야 합니다. 바로 겨루지 않았어도 다른 경기로 알 수 있습니다.', '누가 누구보다 강한지를 모든 쌍에 대해 구합니다. 선수마다 자기보다 강한 사람과 약한 사람을 세어, 더한 수가 N-1이면 등수를 알 수 있습니다.'],
      method: '강하다는 관계는 이어집니다. 갈 수 있는지를 구하는 와셜 알고리즘에 경기 결과를 그대로 넣으면 됩니다.',
      walk: '1번은 셋을 모두 이기므로 1등, 4번은 모두에게 져서 4등입니다. 2번과 3번은 누가 강한지 몰라 답은 2명입니다.',
      cost: '세 겹 반복문으로 N의 세제곱입니다.',
      python: '한 방향이라도 참이면 둘의 강약을 아는 것입니다.',
      c: '자기 자신은 세지 않으므로 N에서 1을 뺀 수와 견줍니다.',
      traps: [[[1, 2], '바로 겨룬 경기만 세지 마세요. 이어서 알 수 있는 것도 셉니다.'], [[3], '이긴 사람만 알아서는 등수를 정할 수 없습니다.'], [[4], '선수가 혼자면 겨루지 않아도 1등입니다.'], [[5], '선수마다 처음부터 다시 따라가지 않아도 표 하나로 끝납니다.']],
    },
    python: raw`beats = [[False] * (n + 1) for _ in range(n + 1)]
for u, v in edges:
    beats[u][v] = True
for k in range(1, n + 1):  # k를 거쳐 알 수 있는 강약
    for i in range(1, n + 1):
        if beats[i][k]:
            for j in range(1, n + 1):
                if beats[k][j]:
                    beats[i][j] = True
known = 0
for i in range(1, n + 1):
    if sum(beats[i][j] or beats[j][i] for j in range(1, n + 1)) == n - 1:
        known += 1
print(known)`,
    c: { top: raw`int beats[101][101];`, body: raw`for (int i = 0; i < m; i++) {
    beats[edges[i][0]][edges[i][1]] = 1;
}
for (int k = 1; k <= n; k++) {  // k를 거쳐 알 수 있는 강약
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            if (beats[i][k] && beats[k][j]) {
                beats[i][j] = 1;
            }
        }
    }
}
int known = 0;
for (int i = 1; i <= n; i++) {
    int count = 0;
    for (int j = 1; j <= n; j++) {
        count += beats[i][j] || beats[j][i];
    }
    known += count == n - 1;
}
printf("%d\n", known);` },
    js: raw`const beats = Array.from({ length: n + 1 }, () => Array(n + 1).fill(false));
for (const [u, v] of edges) beats[u][v] = true;
for (let k = 1; k <= n; k++) // k를 거쳐 알 수 있는 강약
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= n; j++) if (beats[i][k] && beats[k][j]) beats[i][j] = true;
let known = 0;
for (let i = 1; i <= n; i++) {
  let count = 0;
  for (let j = 1; j <= n; j++) if (beats[i][j] || beats[j][i]) count++;
  if (count === n - 1) known++;
}
console.log(known);`,
  },
  {
    id: 'AL-1810', title: '번호가 앞선 지름길', level: '중급', tags: ['경로 되살리기', '다음 정점'],
    statement: '도시 N곳과 일방통행 길 M개가 있습니다. S번에서 T번까지 가장 짧은 길로 갑니다. 가장 짧은 길이 여럿이면 갈림길에서 언제나 번호가 가장 작은 도시로 갑니다. 물론 그 도시로 가도 가장 짧은 길이어야 합니다. 지나는 도시를 차례로 구하세요.',
    spec: roads('도시', '길이', { weight: { what: '길이', high: 1000, small: [1, 4] }, head: [{ name: 's', what: '떠나는 도시', low: 1, high: 'n', small: [1, 7] }, { name: 't', what: '도착하는 도시', low: 1, high: 'n', small: [1, 7] }], fix: detour }), shape: 'line', output: 'S번부터 T번까지 지나는 도시의 번호를 공백으로 구분해 출력하세요. 갈 수 없으면 0을 출력하세요.',
    samples: [['4 4 1 4\n1 3 2\n3 4 2\n1 2 1\n2 4 9', '1 3 4'], ['3 1 3 1\n1 3 5', '0']],
    hidden: [
      ['길이가 같은 길이 둘인 경우', '4 4 1 4\n1 2 2\n2 4 2\n1 3 2\n3 4 2', '1 2 4'],
      ['바로 가는 길과 길이가 같은 경우', '3 3 1 3\n1 3 4\n1 2 2\n2 3 2', '1 2 3'],
      ['가까운 도시로 가면 막히는 경우', '5 4 1 5\n1 2 1\n1 4 3\n4 5 3\n5 1 1', '1 4 5'],
      ['떠나는 곳과 도착하는 곳이 같은 경우', '2 2 2 2\n1 2 1\n2 1 1', '2'],
      ['도시가 많은 경우', () => '100 99 1 100\n' + chain(100, ' 5'), () => repeat(100, i => i + 1)],
    ],
    guide: {
      hints: ['예시 1에서 2번 도시로 먼저 가면 모두 얼마가 되나요?', '어떤 도시로 갔을 때 남은 거리가 얼마인지 알면, 그 도시가 가장 짧은 길 위에 있는지 알 수 있습니다.', '모든 쌍의 최단 거리를 구한 뒤 S에서 시작합니다. 바로 갈 수 있는 도시 가운데 길의 길이와 T까지 남은 거리를 더한 값이 지금의 최단 거리와 같은 도시를 번호 순서로 찾아 옮겨 갑니다.'],
      method: '거리표에는 길의 모양이 없지만 거리만으로 되살릴 수 있습니다. 바로 가는 길의 표를 고치기 전에 따로 남겨 두어야 합니다.',
      walk: '1번에서 4번까지는 4입니다. 2번으로 가면 1과 9로 10이라 아닙니다. 3번은 2와 2로 4가 맞으므로 1 3 4입니다.',
      cost: '거리를 구하는 데 N의 세제곱, 되살리는 데 N의 제곱입니다.',
      python: '줄마다 복사해야 바로 가는 길의 표가 그대로 남습니다.',
      c: '배열 두 개를 만들어 하나만 고치면 됩니다.',
      traps: [[[1, 2], '번호가 작은 도시부터 확인하세요. 도시의 수가 적은 길이 아니라 번호가 앞선 길입니다.'], [[3], '가까운 도시로 무조건 가면 안 됩니다. 남은 거리까지 더해서 견주세요.'], [[4], '이미 도착했으면 그 도시 하나만 적습니다.'], [[5], '도착하는 도시까지 빠뜨리지 않았는지 보세요.']],
    },
    python: { top: pyFloyd, body: pyRoads + raw`road = [row[:] for row in dist]  # 바로 가는 길
shorten(dist, n)
if dist[s][t] == INF:
    print(0)
else:
    path = [s]
    while path[-1] != t:
        now = path[-1]
        for v in range(1, n + 1):
            if v != now and road[now][v] + dist[v][t] == dist[now][t]:
                path.append(v)
                break
    print(*path)` },
    c: { top: cFloyd + raw`

int road[101][101];  // 바로 가는 길`, body: cRoads + raw`for (int i = 1; i <= n; i++) {
    for (int j = 1; j <= n; j++) {
        road[i][j] = dist[i][j];
    }
}
shorten(n);
if (dist[s][t] >= INF) {
    printf("0\n");
} else {
    int now = s;
    printf("%d", s);
    while (now != t) {
        int next = 1;
        while (next == now || road[now][next] + dist[next][t] != dist[now][t]) {
            next++;
        }
        now = next;
        printf(" %d", now);
    }
    printf("\n");
}` },
    js: { top: jsFloyd, body: jsRoads + raw`const road = dist.map(row => [...row]); // 바로 가는 길
shorten(dist, n);
if (dist[s][t] === Infinity) console.log(0);
else {
  const path = [s];
  while (path.at(-1) !== t) {
    const now = path.at(-1);
    let next = 1;
    while (next === now || road[now][next] + dist[next][t] !== dist[now][t]) next++;
    path.push(next);
  }
  console.log(path.join(' '));
}` },
  },
]);
