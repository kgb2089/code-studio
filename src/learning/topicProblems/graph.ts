import { heap, union } from '../jsParts';
import { raw, repeat, topicSet } from './spec';
import { chain, graphSpec } from './graphInput';

const friends = ['한쪽', '다른 쪽'] as const;
const star = (n: number, center: number) => repeat(n - 1, i => `${center} ${i + 1 < center ? i + 1 : i + 2}`, '\n');

export default topicSet('ds-graph', '그래프', [
  {
    id: 'DS-1301', title: '길이 가장 많이 모이는 역', level: '입문', tags: ['차수', '간선 세기'],
    statement: '역과 역을 잇는 길이 있습니다. 길은 양쪽으로 다닐 수 있습니다. 길이 가장 많이 모이는 역과 그 역에 닿은 길의 수를 구하세요. 수가 같으면 번호가 작은 역을 고릅니다.',
    spec: graphSpec({ node: '역의', edge: '길', n: 1000, m: 5000, ends: friends }), shape: 'line', output: '역의 번호와 닿은 길의 수를 공백으로 구분해 출력하세요.',
    samples: [['5 4\n1 2\n3 2\n2 4\n4 5', '2 3'], ['1 0', '1 0']],
    hidden: [
      ['수가 같은 역이 여럿인 경우', '4 2\n3 4\n1 2', '1 1'],
      ['길이 하나도 없는 경우', '3 0', '1 0'],
      ['번호가 큰 역에 모이는 경우', '4 3\n4 1\n2 4\n4 3', '4 3'],
      ['둥글게 이어진 경우', '4 4\n2 3\n3 4\n4 1\n1 2', '1 2'],
      ['역이 아주 많은 경우', () => '1000 999\n' + star(1000, 500), '500 999'],
    ],
    guide: {
      hints: ['예시 1에서 2번 역은 몇 줄에 나오나요?', '길 하나는 양 끝의 두 역에 모두 닿아 있습니다. 한 줄을 읽을 때마다 두 역의 수가 늘어납니다.', '역마다의 수를 0으로 두고 길을 읽으며 양 끝의 수를 하나씩 늘립니다. 1번부터 훑어 더 클 때만 답을 바꿉니다.'],
      method: '정점에 닿은 간선의 수를 차수라고 합니다. 그래프를 만들지 않고 간선 목록만 훑어도 알 수 있습니다.',
      walk: '2번 역은 1, 3, 4번과 이어져 길이 3개입니다. 다른 역은 많아야 2개입니다.',
      cost: '길과 역을 한 번씩 훑으므로 둘을 더한 만큼입니다.',
      python: 'index와 max를 함께 쓰면 가장 앞의 역이 나옵니다.',
      c: '번호를 그대로 쓰려면 배열을 하나 크게 잡으세요.',
      traps: [[[1, 4], '수가 같으면 번호가 작은 역입니다. 더 클 때만 바꾸세요.'], [[2], '길이 없으면 1번 역과 0이 답입니다.'], [[3], '길의 어느 쪽에 적혔든 똑같이 셉니다.'], [[5], '역마다 모든 길을 다시 훑으면 느립니다.']],
    },
    python: raw`degree = [0] * (n + 1)
for u, v in edges:
    degree[u] += 1
    degree[v] += 1
best = max(degree)
print(degree.index(best, 1), best)`,
    c: raw`static int degree[1001];
for (int i = 0; i < m; i++) {
    degree[edges[i][0]]++;
    degree[edges[i][1]]++;
}
int best = 1;
for (int i = 2; i <= n; i++) {
    if (degree[i] > degree[best]) {
        best = i;
    }
}
printf("%d %d\n", best, degree[best]);`,
    js: raw`const degree = Array(n + 1).fill(0);
for (const [u, v] of edges) {
  degree[u]++;
  degree[v]++;
}
let best = 1;
for (let v = 2; v <= n; v++) {
  if (degree[v] > degree[best]) best = v;
}
console.log(best, degree[best]);`,
  },
  {
    id: 'DS-1302', title: '마을마다 이웃 적기', level: '입문', tags: ['인접 리스트', '정렬'],
    statement: '마을과 마을을 잇는 길이 순서 없이 적혀 있습니다. 길은 양쪽으로 다닐 수 있습니다. 마을마다 길 하나로 바로 갈 수 있는 이웃 마을을 번호가 작은 것부터 적으세요.',
    spec: graphSpec({ node: '마을의', edge: '길', n: 1000, m: 5000, ends: friends }), shape: 'lines', output: '1번 마을부터 한 줄에 한 마을씩, 이웃의 번호를 공백으로 구분해 출력하세요. 이웃이 없으면 0을 출력하세요.',
    samples: [['4 4\n1 2\n1 3\n2 3\n1 4', '2 3 4\n1 3\n1 2\n1'], ['2 0', '0\n0']],
    hidden: [
      ['길이 뒤섞여 적힌 경우', '4 3\n4 1\n3 1\n1 2', '2 3 4\n1\n1\n1'],
      ['홀로 떨어진 마을이 있는 경우', '4 1\n2 4', '0\n4\n0\n2'],
      ['모든 마을이 서로 이어진 경우', '3 3\n3 2\n3 1\n2 1', '2 3\n1 3\n1 2'],
      ['마을이 하나인 경우', '1 0', '0'],
      ['마을이 아주 많은 경우', () => '1000 999\n' + star(1000, 1000), () => repeat(999, () => 1000, '\n') + '\n' + repeat(999, i => i + 1)],
    ],
    guide: {
      hints: ['1번과 3번을 잇는 길 하나는 몇 마을의 목록에 들어가나요?', '마을마다 빈 목록을 하나씩 두고, 길을 읽을 때마다 양쪽의 목록에 서로를 넣으세요.', '길을 모두 읽은 뒤 마을마다 목록을 작은 것부터 정렬합니다. 비어 있으면 0을, 아니면 차례로 출력합니다.'],
      method: '이웃의 목록을 만들어 두면 뒤에서 그래프를 돌아다닐 때 길 전체를 다시 훑지 않아도 됩니다. 앞으로의 그래프 문제는 대부분 여기서 시작합니다.',
      walk: '1번은 2 3 4, 2번은 1 3, 3번은 1 2, 4번은 1과 이어져 있습니다.',
      cost: '길의 수에 비례하고, 이웃을 정렬하는 시간이 조금 더 듭니다.',
      python: '빈 리스트를 곱해서 만들면 모두 같은 리스트가 됩니다. 반복문으로 하나씩 만드세요.',
      c: '마을이 1,000곳이면 가로세로 1,001칸의 표에 표시해도 됩니다. 표를 차례로 훑으면 정렬하지 않아도 됩니다.',
      traps: [[[1, 3], '적힌 순서가 아니라 번호가 작은 것부터 출력해야 합니다.'], [[2, 4], '이웃이 없는 마을도 빈 줄이 아니라 0을 출력하세요.'], [[5], '길 하나를 양쪽 마을에 모두 적었는지 보세요.']],
    },
    python: raw`near = [[] for _ in range(n + 1)]
for u, v in edges:
    near[u].append(v)
    near[v].append(u)
for town in range(1, n + 1):
    print(*sorted(near[town]) if near[town] else [0])`,
    c: raw`static char near[1001][1001];
for (int i = 0; i < m; i++) {
    near[edges[i][0]][edges[i][1]] = 1;
    near[edges[i][1]][edges[i][0]] = 1;
}
for (int i = 1; i <= n; i++) {
    int count = 0;
    for (int j = 1; j <= n; j++) {
        if (near[i][j]) {
            printf("%s%d", count++ ? " " : "", j);
        }
    }
    printf("%s\n", count ? "" : "0");
}`,
    js: raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v] of edges) {
  near[u].push(v);
  near[v].push(u);
}
const rows = near.slice(1).map(towns => towns.length > 0 ? towns.sort((a, b) => a - b).join(' ') : '0');
console.log(rows.join('\n'));`,
  },
  {
    id: 'DS-1303', title: '모두가 믿는 마을 촌장', level: '기초', tags: ['방향 그래프', '들어오는 간선'],
    statement: '마을 사람들 사이의 믿음이 앞사람이 뒷사람을 믿는다는 뜻으로 적혀 있습니다. 촌장은 다른 모든 사람이 믿지만 자기는 아무도 믿지 않는 사람입니다. 서로 믿는 두 사람은 두 줄로 적혀 있습니다. 촌장을 찾으세요.',
    spec: graphSpec({ node: '사람의', edge: '믿음', n: 1000, m: 50000, ends: ['믿는 사람', '믿음을 받는 사람'], directed: true, fix: (values, { int, chance }) => { const { n } = values.head; if (!chance(0.8)) return; const chief = int(1, n), pairs = new Map<string, number[]>(); for (const pair of values.lists.edges) if (pair[0] !== chief) pairs.set(pair.join(), pair); for (let i = 1; i <= n; i++) if (i !== chief) pairs.set([i, chief].join(), [i, chief]); if (n > 1 && chance(0.4)) { const other = chief % n + 1; pairs.set([chief, other].join(), [chief, other]); } values.lists.edges = [...pairs.values()]; values.head.m = pairs.size; } }), shape: 'one', output: '촌장의 번호를 출력하세요. 없으면 0을 출력하세요.',
    samples: [['4 4\n1 3\n2 3\n4 3\n1 2', '3'], ['3 3\n1 2\n2 3\n3 1', '0']],
    hidden: [
      ['모두가 믿지만 누군가를 믿는 경우', '3 3\n1 2\n3 2\n2 1', '0'],
      ['한 사람이 믿지 않는 경우', '4 2\n1 4\n2 4', '0'],
      ['혼자 사는 마을', '1 0', '1'],
      ['아무도 믿지 않는 마을', '2 0', '0'],
      ['사람이 아주 많은 경우', () => '1000 1998\n' + repeat(999, i => `${i + 1} 1000`, '\n') + '\n' + repeat(999, i => `${i + 1} ${(i + 1) % 999 + 1}`, '\n'), '1000'],
    ],
    guide: {
      hints: ['촌장은 믿는 사람 자리에 몇 번 나오나요?', '사람마다 두 가지 수가 필요합니다. 자기를 믿는 사람의 수와 자기가 믿는 사람의 수입니다.', '믿음을 읽으며 앞사람의 나가는 수와 뒷사람의 들어오는 수를 늘립니다. 들어오는 수가 N보다 하나 적고 나가는 수가 0인 사람이 촌장입니다.'],
      method: '방향이 있는 그래프에서는 들어오는 간선과 나가는 간선을 따로 셉니다. 같은 믿음은 한 번만 적히므로 수만 보고도 모두가 믿는지 알 수 있습니다.',
      walk: '3번은 나머지 세 사람이 모두 믿고, 믿는 사람 자리에는 나오지 않습니다. 그래서 촌장은 3번입니다.',
      cost: '믿음과 사람을 한 번씩 훑으므로 둘을 더한 만큼입니다.',
      python: '들어오는 수에서 나가는 수를 뺀 값 하나만 두어도 풀 수 있습니다.',
      c: '배열 두 개를 하나씩 크게 잡고 번호를 그대로 쓰세요.',
      traps: [[[1], '모두가 믿어도 자기가 누군가를 믿으면 촌장이 아닙니다.'], [[2, 4], '한 사람이라도 믿지 않으면 촌장이 아닙니다.'], [[3], '혼자면 믿어 줄 다른 사람이 없으므로 자기가 촌장입니다.'], [[5], '사람마다 모든 믿음을 다시 훑으면 느립니다.']],
    },
    python: raw`trusted, trusts = [0] * (n + 1), [0] * (n + 1)
for u, v in edges:
    trusts[u] += 1
    trusted[v] += 1
chief = 0
for person in range(1, n + 1):
    if trusted[person] == n - 1 and trusts[person] == 0:
        chief = person
print(chief)`,
    c: raw`static int trusted[1001], trusts[1001];
int chief = 0;
for (int i = 0; i < m; i++) {
    trusts[edges[i][0]]++;
    trusted[edges[i][1]]++;
}
for (int i = 1; i <= n; i++) {
    if (trusted[i] == n - 1 && trusts[i] == 0) {
        chief = i;
    }
}
printf("%d\n", chief);`,
    js: raw`const trusted = Array(n + 1).fill(0), trusts = Array(n + 1).fill(0);
for (const [u, v] of edges) {
  trusts[u]++;
  trusted[v]++;
}
let chief = 0;
for (let person = 1; person <= n; person++) {
  if (trusted[person] === n - 1 && trusts[person] === 0) chief = person;
}
console.log(chief);`,
  },
  {
    id: 'DS-1304', title: '셋이 모두 아는 사이', level: '기초', tags: ['인접 행렬', '세 정점'],
    statement: '서로 아는 두 사람이 적혀 있습니다. 세 사람을 골랐을 때 셋이 모두 서로 알면 한 모임을 만들 수 있습니다. 만들 수 있는 모임은 몇 가지인가요?',
    spec: graphSpec({ node: '사람의', edge: '사이', n: 100, m: 4950, ends: ['한 사람', '다른 사람'] }), shape: 'one', output: '모임의 수를 출력하세요.',
    samples: [['4 5\n1 2\n1 3\n2 3\n2 4\n3 4', '2'], ['3 2\n1 2\n2 3', '0']],
    hidden: [
      ['큰 번호가 먼저 적힌 경우', '3 3\n3 1\n2 1\n3 2', '1'],
      ['모두 서로 아는 경우', '5 10\n1 2\n1 3\n1 4\n1 5\n2 3\n2 4\n2 5\n3 4\n3 5\n4 5', '10'],
      ['둥글게만 아는 경우', '4 4\n1 2\n2 3\n3 4\n4 1', '0'],
      ['두 사람뿐인 경우', '2 1\n2 1', '0'],
      ['사람이 아주 많은 경우', () => '100 4950\n' + Array.from({ length: 100 }, (_, i) => Array.from({ length: 99 - i }, (_, j) => `${i + j + 2} ${i + 1}`)).flat().join('\n'), '161700'],
    ],
    guide: {
      hints: ['2, 3, 4번은 서로 모두 아나요? 어떤 줄들을 확인했나요?', '두 사람이 아는지를 바로 알 수 있는 표를 먼저 만드세요. 양쪽 방향을 모두 표시해야 합니다.', '번호가 커지는 순서로 세 사람을 고릅니다. 앞의 두 사람이 모르면 셋째는 볼 필요가 없습니다. 세 쌍이 모두 표시되어 있으면 하나를 늘립니다.'],
      method: '번호가 커지는 순서로만 고르면 같은 세 사람을 여러 번 세지 않습니다. 두 정점이 이어졌는지를 자주 물을 때는 표가 목록보다 편합니다.',
      walk: '1, 2, 3번과 2, 3, 4번이 서로 모두 압니다. 1번과 4번은 모르므로 2가지입니다.',
      cost: '세 사람을 고르는 방법만큼이므로 N의 세제곱을 6으로 나눈 만큼입니다.',
      python: 'itertools의 combinations로 세 사람을 순서대로 고를 수 있습니다.',
      c: '반복문 세 개를 겹치고, 안쪽은 바깥 번호의 다음부터 시작하세요.',
      traps: [[[1], '적힌 순서가 어느 쪽이든 서로 아는 것입니다. 표의 양쪽에 표시하세요.'], [[2, 5], '같은 세 사람을 순서만 바꾸어 여러 번 세지 않았는지 보세요.'], [[3], '두 쌍만 아는 것으로는 모임이 되지 않습니다.'], [[4], '세 사람이 안 되면 0입니다.']],
    },
    python: { top: 'from itertools import combinations', body: raw`know = [[False] * (n + 1) for _ in range(n + 1)]
for u, v in edges:
    know[u][v] = know[v][u] = True
print(sum(know[i][j] and know[j][k] and know[i][k] for i, j, k in combinations(range(1, n + 1), 3)))` },
    c: raw`static char know[101][101];
int count = 0;
for (int i = 0; i < m; i++) {
    know[edges[i][0]][edges[i][1]] = 1;
    know[edges[i][1]][edges[i][0]] = 1;
}
for (int i = 1; i <= n; i++) {
    for (int j = i + 1; j <= n; j++) {
        for (int k = j + 1; know[i][j] && k <= n; k++) {
            count += know[i][k] && know[j][k];
        }
    }
}
printf("%d\n", count);`,
    js: raw`const know = Array.from({ length: n + 1 }, () => Array(n + 1).fill(false));
for (const [u, v] of edges) {
  know[u][v] = true;
  know[v][u] = true;
}
let count = 0;
for (let i = 1; i <= n; i++) {
  for (let j = i + 1; j <= n; j++) {
    if (!know[i][j]) continue;
    for (let k = j + 1; k <= n; k++) {
      if (know[j][k] && know[i][k]) count++;
    }
  }
}
console.log(count);`,
  },
  {
    id: 'DS-1305', title: '모든 길을 한 번씩 걷기', level: '기초', tags: ['홀수 차수', '한붓그리기'],
    statement: '공원의 길은 모두 서로 이어져 있고 양쪽으로 걸을 수 있습니다. 모든 길을 꼭 한 번씩만 지나는 산책을 하려고 합니다. 어느 갈림길에서 시작해도 제자리로 돌아올 수 있으면 1 1, 정해진 두 곳에서 시작하고 끝내야 하면 그 두 곳, 할 수 없으면 0 0을 답하세요.',
    spec: graphSpec({ node: '갈림길의', edge: '길', n: 1000, m: 5000, ends: friends, joined: true }), shape: 'line', output: '두 수를 작은 것부터 공백으로 구분해 출력하세요.',
    samples: [['4 4\n1 2\n2 3\n3 1\n3 4', '3 4'], ['3 3\n1 2\n2 3\n3 1', '1 1']],
    hidden: [
      ['길이 홀수인 곳이 네 곳인 경우', '4 3\n1 2\n1 3\n1 4', '0 0'],
      ['네 곳이 모두 서로 이어진 경우', '4 6\n1 2\n1 3\n1 4\n2 3\n2 4\n3 4', '0 0'],
      ['한 줄로 이어진 경우', '4 3\n4 2\n2 1\n1 3', '3 4'],
      ['갈림길이 하나인 경우', '1 0', '1 1'],
      ['길이 아주 많은 경우', () => '1000 1000\n' + chain(1000) + '\n1000 1', '1 1'],
    ],
    guide: {
      hints: ['산책하는 도중에 지나는 갈림길에서는 들어온 길과 나가는 길을 몇 개씩 쓰나요?', '도중에 지나기만 하는 곳은 길을 두 개씩 씁니다. 닿은 길이 홀수인 곳은 시작이나 끝이어야 합니다.', '갈림길마다 닿은 길의 수를 셉니다. 홀수인 곳이 없으면 돌아올 수 있습니다. 두 곳이면 거기서 시작하고 끝냅니다. 더 많으면 할 수 없습니다.'],
      method: '한붓그리기는 길을 따라가 보지 않아도 홀수인 곳의 수만으로 알 수 있습니다. 모든 길이 이어져 있다는 약속이 있어서 가능합니다.',
      walk: '3번에는 길이 3개, 4번에는 1개라 홀수입니다. 나머지는 2개씩이므로 3 4입니다.',
      cost: '길을 한 번 훑어 세면 되므로 길과 갈림길의 수만큼입니다.',
      python: '2로 나눈 나머지가 1인 곳만 모아 길이를 보면 세 경우가 나뉩니다.',
      c: '홀수인 곳의 수를 세면서 처음 두 곳의 번호를 적어 두세요.',
      traps: [[[1, 2], '홀수인 곳이 셋 이상이면 할 수 없습니다. 앞의 두 곳만 보고 답하지 마세요.'], [[3], '두 곳을 번호가 작은 것부터 출력하세요.'], [[4, 5], '홀수인 곳이 없으면 1 1입니다. 길이 하나도 없어도 마찬가지입니다.']],
    },
    python: raw`degree = [0] * (n + 1)
for u, v in edges:
    degree[u] += 1
    degree[v] += 1
odd = [i for i in range(1, n + 1) if degree[i] % 2 == 1]
if not odd:
    print(1, 1)
elif len(odd) == 2:
    print(*odd)
else:
    print(0, 0)`,
    c: raw`static int degree[1001];
int odd[1000], count = 0;
for (int i = 0; i < m; i++) {
    degree[edges[i][0]]++;
    degree[edges[i][1]]++;
}
for (int i = 1; i <= n; i++) {
    if (degree[i] % 2 == 1) {
        odd[count++] = i;
    }
}
if (count == 0) {
    printf("1 1\n");
} else if (count == 2) {
    printf("%d %d\n", odd[0], odd[1]);
} else {
    printf("0 0\n");
}`,
    js: raw`const degree = Array(n + 1).fill(0);
for (const [u, v] of edges) {
  degree[u]++;
  degree[v]++;
}
const odd = [];
for (let i = 1; i <= n; i++) {
  if (degree[i] % 2 === 1) odd.push(i);
}
if (odd.length === 0) console.log(1, 1);
else if (odd.length === 2) console.log(odd[0], odd[1]);
else console.log(0, 0);`,
  },
  {
    id: 'DS-1306', title: '새 친구 추천하기', level: '기초', tags: ['공통 이웃', '두 칸 거리'],
    statement: '서로 친구인 두 사람이 적혀 있습니다. X번에게 아직 친구가 아닌 사람 가운데, X번과 함께 아는 친구가 가장 많은 사람을 추천합니다. 수가 같으면 번호가 작은 사람을 고릅니다. 함께 아는 친구가 하나도 없는 사람은 추천하지 않습니다.',
    spec: graphSpec({ node: '사람의', edge: '사이', n: 1000, m: 5000, ends: ['한 사람', '다른 사람'], head: [{ name: 'x', what: '추천받을 사람', low: 1, high: 'n' }] }), shape: 'one', output: '추천할 사람의 번호를 출력하세요. 없으면 0을 출력하세요.',
    samples: [['5 5 1\n1 2\n1 3\n2 4\n3 4\n2 5', '4'], ['3 1 1\n2 3', '0']],
    hidden: [
      ['이미 친구인 사람과 함께 아는 친구가 많은 경우', '5 6 1\n1 2\n1 3\n1 4\n2 3\n3 4\n2 5', '5'],
      ['수가 같은 사람이 있는 경우', '4 3 2\n2 1\n1 4\n3 1', '3'],
      ['모두와 이미 친구인 경우', '3 3 2\n1 2\n2 3\n1 3', '0'],
      ['혼자인 경우', '1 0 1', '0'],
      ['사람이 아주 많은 경우', () => '1000 999 7\n' + star(1000, 1000), '1'],
    ],
    guide: {
      hints: ['1번의 친구인 2번과 3번은 각각 누구와 친구인가요?', 'X의 친구를 한 명씩 보며 그 사람의 친구에게 한 표씩 줍니다. 받은 표가 함께 아는 친구의 수입니다.', '친구 목록을 만듭니다. X의 친구마다 그 친구들의 표를 하나씩 늘립니다. X 자신과 이미 친구인 사람은 빼고, 표가 가장 많은 사람을 1번부터 찾습니다.'],
      method: '모든 사람과 하나하나 견주지 않고 친구의 친구만 따라가면 됩니다. 두 칸 떨어진 사람에게 가는 길의 수를 세는 것입니다.',
      walk: '4번은 2번과 3번 두 명을 함께 알고, 5번은 2번 한 명뿐입니다. 그래서 4번을 추천합니다.',
      cost: 'X의 친구들이 가진 길의 수만큼이면 됩니다.',
      python: '친구를 집합으로 담으면 이미 친구인지 바로 확인할 수 있습니다.',
      c: '표를 담는 배열과 X의 친구인지 표시하는 배열을 따로 두세요.',
      traps: [[[1, 3], '이미 친구인 사람은 표가 많아도 추천하지 않습니다.'], [[2, 5], '표가 같으면 번호가 작은 사람입니다.'], [[4], '친구가 없으면 추천할 사람도 없습니다.']],
    },
    python: raw`near = [set() for _ in range(n + 1)]
for u, v in edges:
    near[u].add(v)
    near[v].add(u)
votes = [0] * (n + 1)
for friend in near[x]:
    for person in near[friend]:
        if person != x and person not in near[x]:
            votes[person] += 1
best = max(votes)
print(votes.index(best) if best else 0)`,
    c: raw`static char near[1001][1001];
for (int i = 0; i < m; i++) {
    near[edges[i][0]][edges[i][1]] = 1;
    near[edges[i][1]][edges[i][0]] = 1;
}
int best = 0, most = 0;
for (int i = 1; i <= n; i++) {
    int count = 0;
    for (int j = 1; i != x && !near[x][i] && j <= n; j++) {
        count += near[x][j] && near[i][j];
    }
    if (count > most) {
        most = count;
        best = i;
    }
}
printf("%d\n", best);`,
    js: raw`const near = Array.from({ length: n + 1 }, () => new Set());
for (const [u, v] of edges) {
  near[u].add(v);
  near[v].add(u);
}
const votes = Array(n + 1).fill(0);
for (const friend of near[x]) {
  for (const person of near[friend]) {
    if (person !== x && !near[x].has(person)) votes[person]++;
  }
}
let best = 0;
for (let person = 1; person <= n; person++) {
  if (votes[person] > votes[best]) best = person;
}
console.log(best);`,
  },
  {
    id: 'DS-1307', title: '먼저 할 일이 있는 목록', level: '중급', tags: ['위상 정렬', '우선순위 큐'],
    statement: '할 일 N개와 순서 약속이 있습니다. 약속은 앞의 일을 뒤의 일보다 먼저 해야 한다는 뜻입니다. 두 일이 서로 먼저여야 한다고 적혀 있을 수도 있습니다. 지금 할 수 있는 일 가운데 번호가 가장 작은 것을 하기를 되풀이할 때, 일하는 순서를 구하세요.',
    spec: graphSpec({ node: '할 일의', edge: '약속', n: 10000, m: 50000, ends: ['먼저 할 일', '나중에 할 일'], directed: true, fix: ({ lists }, { chance, int }) => { if (!chance(0.8)) return; const shift = int(0, 6), rank = (v: number) => (v * 5 + shift) % 7; const seen = new Set<string>(); lists.edges = lists.edges.map(([u, v]) => rank(u) < rank(v) || rank(u) === rank(v) && u < v ? [u, v] : [v, u]); lists.edges = lists.edges.filter(pair => !seen.has(pair.join()) && seen.add(pair.join())); } }), shape: 'line', output: '일의 번호를 하는 순서대로 공백으로 구분해 출력하세요. 모두 할 수 없으면 0을 출력하세요.',
    samples: [['4 3\n1 3\n2 3\n4 2', '1 4 2 3'], ['2 2\n1 2\n2 1', '0']],
    hidden: [
      ['새로 할 수 있게 된 일의 번호가 더 작은 경우', '4 1\n1 2', '1 2 3 4'],
      ['일부만 할 수 있는 경우', '4 3\n1 2\n3 4\n4 3', '0'],
      ['약속이 하나도 없는 경우', '3 0', '1 2 3'],
      ['먼저 할 일이 여럿인 경우', '5 4\n5 1\n4 1\n3 1\n1 2', '3 4 5 1 2'],
      ['한 줄로 이어진 긴 약속', () => '10000 9999\n' + repeat(9999, i => `${i + 2} ${i + 1}`, '\n'), () => repeat(10000, i => 10000 - i)],
    ],
    guide: {
      hints: ['처음에 바로 할 수 있는 일은 어떤 일인가요?', '일마다 아직 끝나지 않은 먼저 할 일의 수를 세어 두세요. 그 수가 0인 일만 할 수 있습니다.', '수가 0인 일을 최소 힙에 넣습니다. 가장 작은 번호를 꺼내 적고, 그 일을 기다리던 일들의 수를 하나씩 줄입니다. 0이 되면 힙에 넣습니다. 적은 일이 N개가 아니면 0이 답입니다.'],
      method: '방향을 따라 돌아오는 고리가 있으면 그 안의 일은 영원히 0이 되지 않습니다. 그래서 끝까지 못 했다면 고리가 있다는 뜻입니다.',
      walk: '처음에는 1과 4를 할 수 있습니다. 1을 하고, 4를 하면 2를 할 수 있고, 2까지 하면 3을 할 수 있어 1 4 2 3입니다.',
      cost: '일과 약속을 한 번씩 보고 힙을 쓰므로 둘을 더한 수에 로그 N을 곱한 만큼입니다.',
      python: 'heapq를 쓰면 할 수 있는 일 가운데 가장 작은 번호가 바로 나옵니다.',
      c: '힙 대신 할 수 있는 일을 매번 처음부터 찾으면 N의 제곱이 됩니다. 힙을 만드세요.',
      traps: [[[1], '먼저 들어온 순서가 아니라 번호가 가장 작은 일을 합니다. 보통의 큐로는 맞지 않습니다.'], [[2], '일부를 하다가 막혀도 답은 0 하나입니다.'], [[3], '약속이 없으면 번호 순서입니다.'], [[4], '먼저 할 일이 모두 끝나야 합니다. 하나가 끝났다고 바로 하지 마세요.'], [[5], '일마다 모든 약속을 다시 훑으면 시간이 모자랍니다.']],
    },
    python: { top: 'import heapq', body: raw`after = [[] for _ in range(n + 1)]
waiting = [0] * (n + 1)  # 끝나지 않은 먼저 할 일의 수
for u, v in edges:
    after[u].append(v)
    waiting[v] += 1
ready = [i for i in range(1, n + 1) if waiting[i] == 0]
order = []
while ready:
    job = heapq.heappop(ready)
    order.append(job)
    for later in after[job]:
        waiting[later] -= 1
        if waiting[later] == 0:
            heapq.heappush(ready, later)
print(*order if len(order) == n else [0])` },
    c: { top: raw`int heap[10001], size = 0;  // 할 수 있는 일의 최소 힙

void push(int value) {
    int at = ++size;
    while (at > 1 && heap[at / 2] > value) {
        heap[at] = heap[at / 2];
        at /= 2;
    }
    heap[at] = value;
}

int pop(void) {
    int top = heap[1], last = heap[size--], at = 1;
    while (at * 2 <= size) {
        int child = at * 2;
        if (child < size && heap[child + 1] < heap[child]) {
            child++;
        }
        if (heap[child] >= last) {
            break;
        }
        heap[at] = heap[child];
        at = child;
    }
    heap[at] = last;
    return top;
}`, body: raw`static int first[10001], next[50000], waiting[10001], order[10000];
int count = 0;
for (int i = 1; i <= n; i++) {
    first[i] = -1;
}
for (int i = 0; i < m; i++) {  // 같은 일에서 나가는 약속을 줄로 잇는다
    next[i] = first[edges[i][0]];
    first[edges[i][0]] = i;
    waiting[edges[i][1]]++;
}
for (int i = 1; i <= n; i++) {
    if (waiting[i] == 0) {
        push(i);
    }
}
while (size > 0) {
    int job = pop();
    order[count++] = job;
    for (int i = first[job]; i >= 0; i = next[i]) {
        if (--waiting[edges[i][1]] == 0) {
            push(edges[i][1]);
        }
    }
}
if (count < n) {
    printf("0");
}
for (int i = 0; count == n && i < n; i++) {
    printf("%s%d", i ? " " : "", order[i]);
}
printf("\n");` },
    js: { top: heap, body: raw`const after = Array.from({ length: n + 1 }, () => []);
const waiting = Array(n + 1).fill(0); // 끝나지 않은 먼저 할 일의 수
for (const [u, v] of edges) {
  after[u].push(v);
  waiting[v]++;
}
const ready = new Heap((a, b) => a < b);
for (let i = 1; i <= n; i++) {
  if (waiting[i] === 0) ready.push(i);
}
const order = [];
while (ready.size > 0) {
  const job = ready.pop();
  order.push(job);
  for (const later of after[job]) {
    waiting[later]--;
    if (waiting[later] === 0) ready.push(later);
  }
}
console.log(order.length === n ? order.join(' ') : 0);` },
  },
  {
    id: 'DS-1308', title: '다리를 놓을 때마다 섬의 무리', level: '중급', tags: ['유니온 파인드', '무리의 수'],
    statement: '처음에는 모든 섬이 따로 떨어져 있습니다. 다리를 하나씩 차례로 놓습니다. 다리로 오갈 수 있는 섬끼리는 한 무리입니다. 다리를 놓을 때마다 무리가 몇 개인지 구하세요.',
    spec: graphSpec({ node: '섬의', edge: '다리', n: 50000, m: 50000, least: 1, ends: friends }), shape: 'line', output: '다리를 놓을 때마다 무리의 수를 공백으로 구분해 출력하세요.',
    samples: [['5 3\n1 2\n3 4\n2 3', '4 3 2'], ['2 1\n2 1', '1']],
    hidden: [
      ['이미 오갈 수 있는 섬을 잇는 경우', '4 4\n1 2\n2 3\n1 3\n3 4', '3 2 2 1'],
      ['큰 무리 둘을 잇는 경우', '6 5\n1 2\n2 3\n4 5\n5 6\n6 1', '5 4 3 2 1'],
      ['모두 이어진 뒤에도 다리를 놓는 경우', '3 3\n1 2\n1 3\n2 3', '2 1 1'],
      ['떨어진 섬이 많은 경우', '10 1\n9 10', '9'],
      ['섬이 아주 많은 경우', () => '50000 49999\n' + repeat(49999, i => `${50000 - i} ${49999 - i}`, '\n'), () => repeat(49999, i => 49999 - i)],
    ],
    guide: {
      hints: ['다리를 놓았는데 무리의 수가 그대로인 것은 어떤 때인가요?', '섬마다 자기 무리의 대표가 누구인지 알면 됩니다. 대표가 같으면 이미 한 무리입니다.', '처음에는 모두 자기가 대표입니다. 다리의 양 끝에서 대표를 찾아, 다르면 한쪽 대표를 다른 쪽 아래에 붙이고 무리의 수를 줄입니다. 대표를 찾는 길에서 만난 섬은 대표에 바로 이어 줍니다.'],
      method: '다리를 놓을 때마다 전체를 다시 돌아보지 않습니다. 무리를 합치는 일과 대표를 찾는 일만 빠르면 되고, 길을 줄여 두면 거의 한 번에 찾습니다.',
      walk: '5개에서 1과 2를 이어 4, 3과 4를 이어 3, 두 무리를 이어 2가 됩니다.',
      cost: '다리마다 거의 일정한 시간이 걸려 섬과 다리의 수를 더한 만큼입니다.',
      python: '재귀로 대표를 찾으면 긴 줄에서 깊어질 수 있습니다. 반복문으로 찾으면서 부모를 할아버지로 바꾸세요.',
      c: '대표를 찾는 함수를 만들고, 찾는 동안 부모를 한 칸 위로 당기세요.',
      traps: [[[1, 3], '이미 한 무리인 섬을 이으면 수가 줄지 않습니다.'], [[2], '섬 하나가 아니라 무리 전체가 합쳐져야 합니다. 대표끼리 이으세요.'], [[4], '다리가 닿지 않은 섬도 혼자서 한 무리입니다.'], [[5], '다리마다 전체를 다시 돌면 시간이 모자랍니다.']],
    },
    python: raw`parent = list(range(n + 1))


def find(island):
    while parent[island] != island:
        parent[island] = parent[parent[island]]  # 길을 줄인다
        island = parent[island]
    return island


groups, answer = n, []
for u, v in edges:
    one, other = find(u), find(v)
    if one != other:
        parent[one] = other
        groups -= 1
    answer.append(groups)
print(*answer)`,
    c: { top: raw`int parent[50001];

int find(int island) {
    while (parent[island] != island) {
        parent[island] = parent[parent[island]];  // 길을 줄인다
        island = parent[island];
    }
    return island;
}`, body: raw`int groups = n;
for (int i = 1; i <= n; i++) {
    parent[i] = i;
}
for (int i = 0; i < m; i++) {
    int one = find(edges[i][0]), other = find(edges[i][1]);
    if (one != other) {
        parent[one] = other;
        groups--;
    }
    printf("%s%d", i ? " " : "", groups);
}
printf("\n");` },
    js: { top: union, body: raw`const parent = Array.from({ length: n + 1 }, (_, i) => i);
let groups = n;
const answer = [];
for (const [u, v] of edges) {
  const one = find(parent, u), other = find(parent, v);
  if (one !== other) {
    parent[one] = other;
    groups--;
  }
  answer.push(groups);
}
console.log(answer.join(' '));` },
  },
  {
    id: 'DS-1309', title: '가장 싸게 잇는 전깃줄', level: '중급', tags: ['최소 신장 트리', '크루스칼'],
    statement: '집과 집을 잇는 전깃줄 후보마다 비용이 있습니다. 후보를 골라 놓아 모든 집이 전깃줄로 이어지게 하려고 합니다. 다른 집을 거쳐 이어져도 됩니다. 드는 비용을 가장 적게 하세요.',
    spec: graphSpec({ node: '집의', edge: '후보', n: 5000, m: 50000, ends: friends, weight: { what: '비용', high: 1000, small: [1, 6] }, fix: ({ head, lists }, { int, chance }) => { if (!chance(0.8)) return; const seen = new Set(lists.edges.map(([u, v]) => u < v ? u + ' ' + v : v + ' ' + u)); for (let v = 2; v <= head.n; v++) { const u = int(1, v - 1); if (!seen.has(u + ' ' + v)) lists.edges.push([u, v, int(1, 6)]); } head.m = lists.edges.length; } }), shape: 'one', output: '가장 적은 비용을 출력하세요. 모두 이을 수 없으면 -1을 출력하세요.',
    samples: [['4 5\n1 2 3\n1 3 1\n3 2 1\n2 4 6\n3 4 5', '7'], ['3 1\n1 2 4', '-1']],
    hidden: [
      ['1번에서 가까운 길이 답이 아닌 경우', '3 3\n1 2 2\n1 3 2\n2 3 1', '3'],
      ['싼 후보끼리 둥글게 이어지는 경우', '4 4\n1 2 1\n2 3 1\n3 1 1\n3 4 9', '11'],
      ['집이 하나인 경우', '1 0', '0'],
      ['비용이 모두 같은 경우', '4 6\n1 2 5\n1 3 5\n1 4 5\n2 3 5\n2 4 5\n3 4 5', '15'],
      ['집이 아주 많은 경우', () => '5000 9998\n' + chain(5000, ' 1000') + '\n' + repeat(4998, i => `${i + 1} ${i + 3} 1`, '\n') + '\n1 5000 7', '5005'],
    ],
    guide: {
      hints: ['비용이 1인 후보 두 개를 모두 고르면 어떤 집들이 이어지나요?', '싼 후보부터 보며, 아직 이어지지 않은 두 무리를 잇는 것만 고릅니다.', '후보를 비용이 작은 것부터 정렬합니다. 양 끝의 대표가 다르면 고르고 두 무리를 합칩니다. 고른 후보가 집의 수보다 하나 적으면 끝입니다. 끝까지 모자라면 이을 수 없습니다.'],
      method: '두 무리를 잇는 후보 가운데 가장 싼 것은 고르는 것이 언제나 손해가 아닙니다. 이미 이어진 집을 또 잇는 것은 비용만 듭니다.',
      walk: '비용이 1인 두 후보로 1, 2, 3번이 이어집니다. 비용이 3인 것은 필요 없고, 5인 것으로 4번을 이어 모두 7입니다.',
      cost: '후보를 정렬하는 데 M에 로그 M을 곱한 만큼 걸립니다.',
      python: 'sort의 key에 비용을 고르는 함수를 주세요.',
      c: 'qsort로 세 값짜리 줄을 비용 순서로 정렬합니다.',
      traps: [[[1], '1번에서 가장 가까운 길을 모으는 것과 다른 문제입니다. 전체 비용을 보세요.'], [[2, 4], '이미 이어진 두 집을 또 잇지 마세요.'], [[3], '집이 하나면 전깃줄이 필요 없습니다.'], [[5], '후보를 고를 때마다 전체를 다시 돌면 시간이 모자랍니다.']],
    },
    python: raw`parent = list(range(n + 1))


def find(house):
    while parent[house] != house:
        parent[house] = parent[parent[house]]
        house = parent[house]
    return house


edges.sort(key=lambda edge: edge[2])  # 싼 것부터
total, left = 0, n - 1
for u, v, cost in edges:
    one, other = find(u), find(v)
    if one != other:
        parent[one] = other
        total += cost
        left -= 1
print(total if left == 0 else -1)`,
    c: { top: raw`int parent[5001];

int find(int house) {
    while (parent[house] != house) {
        parent[house] = parent[parent[house]];
        house = parent[house];
    }
    return house;
}

int by_cost(const void *left, const void *right) {
    const int *one = left, *other = right;
    return (one[2] > other[2]) - (one[2] < other[2]);
}`, body: raw`int total = 0, left = n - 1;
for (int i = 1; i <= n; i++) {
    parent[i] = i;
}
qsort(edges, m, sizeof edges[0], by_cost);  // 싼 것부터
for (int i = 0; i < m; i++) {
    int one = find(edges[i][0]), other = find(edges[i][1]);
    if (one != other) {
        parent[one] = other;
        total += edges[i][2];
        left--;
    }
}
printf("%d\n", left == 0 ? total : -1);` },
    js: { top: union, body: raw`const parent = Array.from({ length: n + 1 }, (_, i) => i);
edges.sort((a, b) => a[2] - b[2]); // 싼 것부터
let total = 0, left = n - 1;
for (const [u, v, cost] of edges) {
  const one = find(parent, u), other = find(parent, v);
  if (one !== other) {
    parent[one] = other;
    total += cost;
    left--;
  }
}
console.log(left === 0 ? total : -1);` },
  },
]);
