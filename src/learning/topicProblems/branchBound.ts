import { raw, repeat, topicSet, type Head, type InputSpec, type Random, type Values } from './spec';

const better = ([w, v]: readonly number[], [x, y]: readonly number[]) => y * w - v * x;
const sorted = '물건은 무게에 견준 값(값을 무게로 나눈 수)이 큰 것부터 주어집니다.';
/** 무게에 견준 값이 큰 것부터 놓인 물건 */
const goods = (max: number, more: readonly Head[] = [], high = 1000, extra?: { note: string; check(values: Values): boolean; fix(values: Values, random: Random): void }): InputSpec => ({
  head: [{ name: 'n', what: '물건 수', low: 1, high: max, small: [1, 6] }, { name: 'k', what: '배낭의 한도', low: 1, high: high * 1000, small: [3, 20] }, ...more], lists: [{ name: 'items', count: 'n', what: '물건', cols: [{ what: '무게', low: 1, high, small: [1, 9] }, { what: '값', low: 1, high, small: [1, 20] }] }],
  extra: { note: sorted + (extra ? ' ' + extra.note : ''), check: values => values.lists.items.every((item, i, all) => !i || better(all[i - 1], item) <= 0) && (extra?.check(values) ?? true), fix: (values, random) => { values.lists.items.sort(better); extra?.fix(values, random); } } });
const costs = (max: number, more: readonly Head[] = [], what = '도시 수', extra?: { note: string; check(values: Values): boolean; fix(values: Values, random: Random): void }): InputSpec => ({
  head: [{ name: 'n', what, low: 2, high: max, small: [2, 5] }, ...more], lists: [{ name: 'far', count: 'n', width: 'n', what: '거리', low: 0, high: 1000, small: [1, 20] }],
  extra: { note: '자기 도시로 가는 칸만 0이고, 다른 칸은 1 이상입니다.' + (extra ? ' ' + extra.note : ''), check: values => values.lists.far.every((row, i) => row.every((value, j) => i === j ? value === 0 : value > 0)) && (extra?.check(values) ?? true), fix: (values, random) => { values.lists.far.forEach((row, i) => { row[i] = 0; }); extra?.fix(values, random); } } });
const table = (n: number, value: (i: number, j: number) => number) => repeat(n, i => repeat(n, j => value(i, j)), '\n');

const pyBound = raw`def bound(level, weight, value):
    # 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값
    for w, v in items[level:]:
        if weight + w > k:
            return value + (k - weight) * v // w
        weight, value = weight + w, value + v
    return value`;
const cBound = raw`int count, limit, goods[1000][2];

int bound(int level, int weight, int value) {
    // 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값
    for (int i = level; i < count; i++) {
        if (weight + goods[i][0] > limit) {
            return value + (limit - weight) * goods[i][1] / goods[i][0];
        }
        weight += goods[i][0];
        value += goods[i][1];
    }
    return value;
}`;
const cCopy = raw`count = n;
limit = k;
for (int i = 0; i < n; i++) {
    goods[i][0] = items[i][0];
    goods[i][1] = items[i][1];
}
`;
const jsBound = raw`function bound(items, k, level, weight, value) {
  // 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값
  for (const [w, v] of items.slice(level)) {
    if (weight + w > k) return value + Math.floor((k - weight) * v / w);
    weight += w;
    value += v;
  }
  return value;
}`;

export default topicSet('algo-branch-and-bound', '한정 분기', [
  {
    id: 'AL-2001', title: '아무리 잘해도 여기까지', level: '입문', tags: ['한계', '부분 배낭'],
    statement: '무게의 합이 K를 넘지 않게 물건을 담습니다. 쪼개어 담을 수 있다고 볼 때 담을 수 있는 가장 큰 값을 구하세요. 이 값이 한정 분기에서 뿌리의 한계입니다. 물건의 일부만 담으면 값도 무게에 비례합니다. 소수점 아래는 버립니다.',
    spec: goods(1000), shape: 'one', output: '한계를 출력하세요.',
    samples: [['3 10\n6 36\n5 25\n5 20', '56'], ['2 3\n2 10\n2 6', '13']],
    hidden: [
      ['꼭 맞게 담기는 경우', '3 7\n3 9\n4 8\n5 5', '17'],
      ['모두 담고도 남는 경우', '2 100\n5 10\n5 9', '19'],
      ['첫 물건도 다 들어가지 않는 경우', '2 3\n10 25\n10 20', '7'],
      ['나누어떨어지지 않는 경우', '2 5\n3 10\n7 20', '15'],
      ['물건이 많은 경우', () => '1000 500500\n' + repeat(1000, () => '1000 1000', '\n'), '500500'],
    ],
    guide: {
      hints: ['첫 물건을 모두 담고 나면 무게가 얼마나 남나요?', '이미 좋은 것부터 놓여 있으므로 차례로 담으면 됩니다. 넘치는 물건을 처음 만났을 때만 일부를 담습니다.', '물건을 앞에서부터 보며 통째로 들어가면 담습니다. 들어가지 않으면 남은 무게에 그 물건의 값을 곱하고 무게로 나눈 만큼 더한 뒤 멈춥니다.'],
      method: '쪼갤 수 있을 때의 답은 쪼갤 수 없을 때의 답보다 작을 수 없습니다. 그래서 0/1 배낭의 한계로 쓸 수 있습니다.',
      walk: '6을 담아 36이고 4가 남습니다. 둘째 물건은 5분의 4만 담아 20을 더하므로 56입니다.',
      cost: '물건을 한 번씩만 보므로 물건의 수만큼입니다.',
      python: '빗금 두 개로 나누면 소수점 아래가 버려집니다. 곱하기를 먼저 하세요.',
      c: '정수끼리 나눌 때 나누기를 먼저 하면 값이 크게 달라집니다.',
      traps: [[[1], '꼭 맞게 담았으면 그다음 물건은 0만큼 담는 것과 같습니다.'], [[2], '모두 담아도 자리가 남으면 값을 모두 더한 것이 한계입니다.'], [[3], '하나도 통째로 담지 못해도 일부는 담을 수 있습니다.'], [[4], '단위 무게의 값을 먼저 버림하면 틀립니다. 마지막에 한 번만 버리세요.'], [[5], '넘치는 물건을 만난 뒤에는 멈춰야 합니다.']],
    },
    python: raw`value = 0
for w, v in items:
    if w > k:
        value += k * v // w  # 남은 만큼만 덜어 담는다
        break
    k -= w
    value += v
print(value)`,
    c: raw`int value = 0;
for (int i = 0; i < n; i++) {
    if (items[i][0] > k) {
        value += k * items[i][1] / items[i][0];  // 남은 만큼만 덜어 담는다
        break;
    }
    k -= items[i][0];
    value += items[i][1];
}
printf("%d\n", value);`,
    js: raw`let value = 0, room = k;
for (const [w, v] of items) {
  if (w > room) {
    value += Math.floor(room * v / w); // 남은 만큼만 덜어 담는다
    break;
  }
  room -= w;
  value += v;
}
console.log(value);`,
  },
  {
    id: 'AL-2002', title: '들어가 볼 필요가 없는 길', level: '입문', tags: ['유망한지 보기', '버리기'],
    statement: '보물을 가장 많이 모으는 길을 찾고 있습니다. 지금까지 찾은 가장 좋은 답은 K입니다. 갈림길 N곳마다 그 길로 갔을 때 아무리 많아도 넘지 못하는 수가 적혀 있습니다. 답을 더 좋게 만들 수 없어 버려도 되는 갈림길은 몇 곳인지 구하세요.',
    spec: { head: [{ name: 'n', what: '갈림길 수', low: 1, high: 100000, small: [1, 8] }, { name: 'k', what: '지금까지의 답', low: 0, high: 1000000, small: [2, 8] }], lists: [{ name: 'a', count: 'n', what: '넘지 못하는 수', low: 0, high: 1000000, small: [0, 10] }] }, shape: 'one', output: '버려도 되는 갈림길의 수를 출력하세요.',
    samples: [['4 20\n25 18 30 7', '2'], ['2 5\n9 6', '0']],
    hidden: [
      ['한계가 답과 같은 경우', '3 10\n10 11 9', '2'],
      ['모두 버리는 경우', '3 50\n50 50 50', '3'],
      ['아직 답이 0인 경우', '3 0\n0 1 2', '1'],
      ['갈림길이 하나인 경우', '1 7\n8', '0'],
      ['갈림길이 많은 경우', () => '100000 50000\n' + repeat(100000, i => i), '50001'],
    ],
    guide: {
      hints: ['넘지 못하는 수가 18인 길로 가서 20보다 많이 모을 수 있나요?', '더 좋아질 가능성이 있는지만 보면 됩니다. 실제로 얼마나 모을지는 몰라도 됩니다.', '갈림길마다 적힌 수를 K와 견줍니다. K보다 크지 않으면 셉니다.'],
      method: '한계가 지금까지의 답과 같으면 잘해야 같은 답이 나옵니다. 가장 좋은 값 하나만 필요하므로 버려도 됩니다.',
      walk: '18과 7은 20을 넘지 못하므로 버립니다. 25와 30은 남겨 둡니다. 답은 2입니다.',
      cost: '한 번씩 견주므로 갈림길의 수만큼입니다.',
      python: '조건이 참인 것의 수는 sum으로 셀 수 있습니다.',
      c: '세는 변수를 0으로 시작하는지 확인하세요.',
      traps: [[[1, 2, 3], '한계가 답과 같으면 더 좋아질 수 없으므로 버립니다.'], [[4], '한계가 답보다 크면 남겨 두어야 합니다.'], [[5], '정렬하지 않아도 한 번만 훑으면 됩니다.']],
    },
    python: raw`print(sum(limit <= k for limit in a))`,
    c: raw`int count = 0;
for (int i = 0; i < n; i++) {
    if (a[i] <= k) {
        count++;
    }
}
printf("%d\n", count);`,
    js: raw`console.log(a.filter(limit => limit <= k).length);`,
  },
  {
    id: 'AL-2003', title: '가능성이 큰 것부터', level: '입문', tags: ['우선순위 큐', '최고 우선 탐색'],
    statement: '기다리는 노드 N개의 한계가 만든 차례대로 주어집니다. 언제나 한계가 가장 큰 노드를 먼저 꺼내고, 한계가 같으면 먼저 만든 것을 꺼냅니다. 지금까지의 답은 K입니다. 꺼낼 노드의 한계가 K보다 크지 않으면 거기서 멈춥니다. 꺼낸 노드의 번호를 차례대로 구하세요. 번호는 1번부터입니다.',
    spec: { head: [{ name: 'n', what: '노드 수', low: 1, high: 50000, small: [1, 8] }, { name: 'k', what: '지금까지의 답', low: 0, high: 1000000, small: [0, 6] }], lists: [{ name: 'a', count: 'n', what: '한계', low: 0, high: 1000000, small: [0, 10] }] }, shape: 'line', output: '꺼낸 노드의 번호를 공백으로 구분해 출력하세요. 하나도 꺼내지 않으면 0을 출력하세요.',
    samples: [['4 30\n45 52 28 36', '2 1 4'], ['2 9\n7 3', '0']],
    hidden: [
      ['한계가 같은 노드가 있는 경우', '4 0\n5 8 5 8', '2 4 1 3'],
      ['한계가 답과 같은 경우', '3 6\n7 6 9', '3 1'],
      ['모두 꺼내는 경우', '3 0\n1 2 3', '3 2 1'],
      ['노드가 하나인 경우', '1 0\n0', '0'],
      ['노드가 많은 경우', () => '50000 0\n' + repeat(50000, i => i + 1), () => repeat(50000, i => 50000 - i)],
    ],
    guide: {
      hints: ['한계가 45, 52, 28, 36이면 가장 먼저 꺼낼 것은 몇 번인가요?', '한계가 큰 것부터 줄을 세우고, 같으면 번호가 작은 것을 앞에 두면 됩니다.', '번호를 한계가 큰 순서로 정렬합니다. 앞에서부터 보며 한계가 K보다 크지 않은 것을 만나면 멈춥니다.'],
      method: '가장 큰 한계가 답보다 크지 않으면 나머지는 볼 것도 없습니다. 이 순간에 한정 분기가 끝나고 지금까지의 답이 가장 좋은 답이 됩니다.',
      walk: '52인 2번, 45인 1번, 36인 4번을 꺼냅니다. 28은 30보다 크지 않아 멈춥니다.',
      cost: '정렬하는 데 N에 로그 N을 곱한 만큼 걸립니다. 진짜 한정 분기에서는 중간에 노드가 늘어나므로 힙을 씁니다.',
      python: '정렬의 기준에 한계의 음수를 주면 큰 것부터 놓이고 같은 것의 순서는 남습니다.',
      c: '번호와 한계를 함께 담은 구조체를 정렬하세요. 같을 때는 번호로 견줍니다.',
      traps: [[[1], '한계가 같으면 번호가 작은 것이 먼저입니다.'], [[2, 4], '한계가 답과 같으면 꺼내지 않습니다. 하나도 없으면 0입니다.'], [[3], '한계가 아니라 번호를 적어야 합니다.'], [[5], '꺼낼 때마다 전체를 훑으면 느려집니다.']],
    },
    python: raw`order = sorted(range(n), key=lambda i: -a[i])  # 같으면 번호 순서가 남는다
picked = [i + 1 for i in order if a[i] > k]
print(*(picked or [0]))`,
    c: { top: raw`struct Node {
    int id, limit;
};

int compare_nodes(const void *x, const void *y) {
    const struct Node *p = x, *q = y;
    return p->limit != q->limit ? q->limit - p->limit : p->id - q->id;
}

struct Node nodes[50000];`, body: raw`for (int i = 0; i < n; i++) {
    nodes[i] = (struct Node){i + 1, a[i]};
}
qsort(nodes, n, sizeof(struct Node), compare_nodes);
int count = 0;
while (count < n && nodes[count].limit > k) {
    printf("%s%d", count ? " " : "", nodes[count].id);
    count++;
}
printf("%s\n", count ? "" : "0");` },
    js: raw`const order = a.map((limit, i) => ({ id: i + 1, limit })).sort((x, y) => y.limit - x.limit || x.id - y.id);
console.log(order.filter(({ limit }) => limit > k).map(({ id }) => id).join(' ') || '0');`,
  },
  {
    id: 'AL-2004', title: '갈래 중간에서 구한 한계', level: '기초', tags: ['한계', '정한 물건 빼기'],
    statement: '무게의 합이 K를 넘지 않게 물건을 담습니다. 앞에서부터 M개는 담을지 말지를 이미 정했습니다. 1이면 담고 0이면 담지 않은 것입니다. 나머지 물건은 쪼개어 담을 수 있다고 볼 때 이 노드의 한계를 구하세요. 소수점 아래는 버립니다. 이미 담은 것이 K를 넘으면 -1입니다.',
    spec: { ...goods(1000, [{ name: 'm', what: '정한 물건 수', low: 1, high: 'n', small: [1, 4] }]), lists: [...goods(1000).lists!, { name: 'picks', count: 'm', what: '정한 것', low: 0, high: 1 }] }, shape: 'one', output: '한계를 출력하세요.',
    samples: [['3 10 1\n6 36\n5 25\n5 20\n1', '56'], ['2 5 1\n6 30\n2 4\n1', '-1']],
    hidden: [
      ['앞의 물건을 담지 않은 경우', '3 10 1\n6 36\n5 25\n5 20\n0', '45'],
      ['가운데 물건을 담지 않은 경우', '3 10 2\n6 36\n5 25\n5 20\n1 0', '52'],
      ['모두 정한 경우', '2 9 2\n4 12\n5 10\n0 1', '10'],
      ['담은 것이 꼭 한도인 경우', '3 6 1\n6 12\n1 2\n1 1\n1', '12'],
      ['물건이 많은 경우', () => '1000 300000 500\n' + repeat(1000, () => '1000 1000', '\n') + '\n' + repeat(500, i => i % 2), '300000'],
    ],
    guide: {
      hints: ['첫 물건을 담지 않기로 했다면, 한계를 구할 때 그 물건을 넣어도 되나요?', '이미 정한 M개는 정한 대로만 계산하고, 그 뒤의 물건으로만 부분 배낭을 풉니다.', '앞의 M개 가운데 담은 것의 무게와 값을 더합니다. K를 넘으면 -1입니다. 아니면 M번째 뒤의 물건을 앞에서부터 담다가 넘치면 일부만 담습니다.'],
      method: '아래로 내려갈수록 고를 수 있는 것이 줄어 한계는 커지지 않습니다. 부모의 한계보다 커졌다면 어딘가 잘못된 것입니다.',
      walk: '첫 물건을 담아 무게 6, 값 36입니다. 남은 4에 둘째 물건을 5분의 4만 담아 56입니다.',
      cost: '물건을 한 번씩만 보므로 물건의 수만큼입니다.',
      python: '정한 것과 물건을 zip으로 함께 보면 짧습니다.',
      c: '정한 물건과 남은 물건을 두 반복문으로 나누면 헷갈리지 않습니다.',
      traps: [[[1, 2], '담지 않기로 한 물건을 다시 넣으면 한계가 너무 커집니다.'], [[3], '모두 정했으면 담은 값이 그대로 한계입니다.'], [[4], 'K와 같은 것은 넘은 것이 아닙니다.'], [[5], '남은 물건은 M번째 다음부터입니다. 자리를 하나 밀려 보지 않았는지 확인하세요.']],
    },
    python: { body: raw`weight = sum(w for (w, _), pick in zip(items, picks) if pick)
value = sum(v for (_, v), pick in zip(items, picks) if pick)
if weight > k:
    print(-1)
else:
    for w, v in items[m:]:
        if weight + w > k:
            value += (k - weight) * v // w  # 남은 만큼만 덜어 담는다
            break
        weight += w
        value += v
    print(value)` },
    c: { top: cBound, body: cCopy + raw`int weight = 0, value = 0;
for (int i = 0; i < m; i++) {
    if (picks[i]) {
        weight += items[i][0];
        value += items[i][1];
    }
}
printf("%d\n", weight > k ? -1 : bound(m, weight, value));` },
    js: { top: jsBound, body: raw`let weight = 0, value = 0;
picks.forEach((pick, i) => {
  if (pick) {
    weight += items[i][0];
    value += items[i][1];
  }
});
console.log(weight > k ? -1 : bound(items, k, m, weight, value));` },
  },
  {
    id: 'AL-2005', title: '아무리 짧아도 이만큼', level: '기초', tags: ['방문판매원', '아래 한계'],
    statement: '모든 도시를 한 번씩 들르고 떠난 도시로 돌아옵니다. i번째 줄의 j번째 값은 i번에서 j번으로 가는 거리이고, 오가는 거리는 다를 수 있습니다. 모든 도시에서 한 번씩 떠나야 하므로 전체 길이는 도시마다 떠나는 가장 짧은 거리의 합보다 짧을 수 없습니다. 이 한계를 구하세요.',
    spec: costs(300), shape: 'one', output: '한계를 출력하세요.',
    samples: [['3\n0 4 1\n4 0 2\n1 2 0', '4'], ['2\n0 5\n5 0', '10']],
    hidden: [
      ['떠나는 거리와 오는 거리가 다른 경우', '3\n0 9 9\n1 0 9\n1 9 0', '11'],
      ['모두 같은 거리인 경우', '4\n0 7 7 7\n7 0 7 7\n7 7 0 7\n7 7 7 0', '28'],
      ['같은 도시로 몰리는 경우', '4\n0 8 8 1\n8 0 8 1\n8 8 0 1\n5 6 7 0', '8'],
      ['도시가 둘인 경우', '2\n0 1000\n1 0', '1001'],
      ['도시가 많은 경우', () => '300\n' + table(300, (i, j) => i === j ? 0 : j === (i + 1) % 300 ? 2 : 1000), '600'],
    ],
    guide: {
      hints: ['1번 도시에서 어디로 가든 적어도 얼마는 가야 하나요?', '도시마다 따로 가장 짧은 것을 찾아 더하면 됩니다. 실제로 이어지는 길인지는 보지 않습니다.', '줄마다 자기 자신을 뺀 값 가운데 가장 작은 것을 찾습니다. 모든 줄의 값을 더합니다.'],
      method: '값을 작게 하는 문제에서는 한계가 아래쪽입니다. 갈래의 한계가 지금까지 찾은 가장 짧은 길보다 짧지 않으면 그 갈래를 버립니다.',
      walk: '1번에서는 1, 2번에서는 2, 3번에서는 1이 가장 짧습니다. 더하면 4입니다. 실제로 한 바퀴 도는 길은 7입니다.',
      cost: '모든 칸을 한 번씩 보므로 도시 수의 제곱입니다.',
      python: '자기 자신의 0을 빼고 가장 작은 값을 찾아야 합니다.',
      c: '가장 작은 값의 처음을 넉넉히 큰 수로 두세요.',
      traps: [[[1], '줄이 떠나는 도시입니다. 세로로 보면 들어오는 거리가 됩니다.'], [[2, 4], '자기 자신까지의 0을 가장 짧은 거리로 고르지 마세요.'], [[3], '여러 도시가 같은 곳으로 가도 괜찮습니다. 한계일 뿐 실제 길이 아닙니다.'], [[5], '줄마다 정렬할 필요는 없습니다.']],
    },
    python: raw`print(sum(min(row[:i] + row[i + 1:]) for i, row in enumerate(far)))`,
    c: raw`int total = 0;
for (int i = 0; i < n; i++) {
    int least = 1000000;
    for (int j = 0; j < n; j++) {
        if (i != j && far[i][j] < least) {
            least = far[i][j];
        }
    }
    total += least;
}
printf("%d\n", total);`,
    js: raw`console.log(far.reduce((total, row, i) => total + Math.min(...row.filter((_, j) => j !== i)), 0));`,
  },
  {
    id: 'AL-2006', title: '가던 길에서 다시 보는 한계', level: '기초', tags: ['방문판매원', '남은 도시'],
    statement: '1번 도시를 떠나 모든 도시를 한 번씩 들르고 1번으로 돌아옵니다. i번째 줄의 j번째 값은 i번에서 j번으로 가는 거리입니다. 지금까지 M곳을 차례로 들렀습니다. 앞으로의 길이는 마지막으로 들른 도시와 아직 들르지 않은 도시에서 떠나는 거리로 정해집니다. 마지막 도시는 아직 들르지 않은 도시로만 갈 수 있고, 들르지 않은 도시는 다른 들르지 않은 도시나 1번으로 갈 수 있습니다. 지금까지의 길이에 이 도시들에서 떠나는 가장 짧은 거리를 더한 한계를 구하세요.',
    spec: { ...costs(100, [{ name: 'm', what: '들른 도시 수', low: 1, high: 'n', small: [1, 3] }], '도시 수', { note: '들른 도시는 1번으로 시작하고 모두 다르며, 들르지 않은 도시가 하나 이상 있습니다.', check: ({ head, lists: { path: [path] } }) => head.m < head.n && path[0] === 1 && new Set(path).size === path.length, fix: ({ head, lists }, { int }) => { head.m = Math.min(head.m, head.n - 1); const rest = Array.from({ length: head.n - 1 }, (_, i) => i + 2), path = [1]; while (path.length < head.m) path.push(rest.splice(int(0, rest.length - 1), 1)[0]); lists.path = [path]; } }), lists: [...costs(100).lists!, { name: 'path', count: 'm', what: '들른 도시', low: 1, high: 'n' }] }, shape: 'one', output: '한계를 출력하세요.',
    samples: [['4 2\n0 3 5 9\n3 0 4 8\n5 7 0 6\n9 8 6 0\n1 2', '18'], ['3 1\n0 4 1\n4 0 2\n1 2 0\n1', '4']],
    hidden: [
      ['마지막 도시에서 돌아가는 길이 짧은 경우', '4 2\n0 5 5 5\n1 0 7 8\n5 5 0 6\n5 5 6 0\n1 2', '22'],
      ['들른 도시로 가는 길이 짧은 경우', '4 3\n0 2 9 9\n9 0 3 9\n9 9 0 4\n8 1 1 0\n1 2 3', '17'],
      ['하나만 남은 경우', '3 2\n0 1 5\n1 0 6\n7 1 0\n1 2', '14'],
      ['도시가 둘인 경우', '2 1\n0 3\n4 0\n1', '7'],
      ['도시가 많은 경우', () => '100 50\n' + table(100, (i, j) => i === j ? 0 : j === i + 1 ? 1 : 9) + '\n' + repeat(50, i => i + 1), '108'],
    ],
    guide: {
      hints: ['1번과 2번을 들렀다면 지금까지의 길이는 얼마이고, 앞으로 떠나야 할 도시는 어디어디인가요?', '도시마다 갈 수 있는 곳이 다릅니다. 마지막 도시는 아직 돌아갈 수 없고, 이미 들른 곳으로는 아무도 가지 않습니다.', '지나온 거리를 더합니다. 마지막 도시에서는 들르지 않은 곳까지의 가장 짧은 거리를, 들르지 않은 도시마다는 다른 들르지 않은 곳과 1번까지의 가장 짧은 거리를 더합니다.'],
      method: '갈 수 없는 곳을 빼면 한계가 커집니다. 한계가 진짜 답에 가까울수록 일찍 버릴 수 있으므로, 조금 더 계산해서 더 많이 버리는 편이 낫습니다.',
      walk: '1번에서 2번까지 3을 왔습니다. 2번에서는 4, 3번에서는 1번까지 5, 4번에서는 3번까지 6이 가장 짧습니다. 더하면 18입니다.',
      cost: '남은 도시마다 줄을 한 번 보므로 도시 수의 제곱입니다.',
      python: '들르지 않은 도시를 set으로 두면 갈 수 있는 곳을 고르기 쉽습니다.',
      c: '들렀는지를 적은 배열을 두고, 1번과 마지막 도시는 따로 다루세요.',
      traps: [[[1], '마지막 도시에서 1번으로 바로 돌아갈 수는 없습니다. 들르지 않은 곳이 남아 있습니다.'], [[2], '이미 들른 도시로 가는 거리는 쓸 수 없습니다. 1번만 돌아갈 때 갈 수 있습니다.'], [[3, 4], '하나 남은 도시에서는 1번으로 돌아가는 길뿐입니다.'], [[5], '지나온 거리를 빠뜨리지 않았는지 보세요.']],
    },
    python: raw`path = [city - 1 for city in path]
rest = [city for city in range(n) if city not in path]
total = sum(far[x][y] for x, y in zip(path, path[1:]))
total += min(far[path[-1]][city] for city in rest)
for city in rest:
    total += min(far[city][other] for other in rest + [0] if other != city)
print(total)`,
    c: raw`int seen[101] = {0}, total = 0;
for (int i = 0; i < m; i++) {
    seen[path[i] - 1] = 1;
    if (i > 0) {
        total += far[path[i - 1] - 1][path[i] - 1];
    }
}
for (int city = 0; city < n; city++) {
    int last = city == path[m - 1] - 1, least = 1000000;
    if (seen[city] && !last) {
        continue;
    }
    for (int other = 0; other < n; other++) {
        int open = !seen[other] || (other == 0 && !last);  // 마지막 도시는 돌아갈 수 없다
        if (open && other != city && far[city][other] < least) {
            least = far[city][other];
        }
    }
    total += least;
}
printf("%d\n", total);`,
    js: raw`const seen = path.map(city => city - 1), rest = far.map((_, i) => i).filter(i => !seen.includes(i));
let total = 0;
for (let i = 1; i < m; i++) total += far[seen[i - 1]][seen[i]];
total += Math.min(...rest.map(city => far[seen.at(-1)][city]));
for (const city of rest) total += Math.min(...[...rest, 0].filter(other => other !== city).map(other => far[city][other]));
console.log(total);`,
  },
  {
    id: 'AL-2007', title: '한계까지 남은 틈', level: '기초', tags: ['한계와 답', '백트래킹'],
    statement: '무게의 합이 K를 넘지 않게 물건을 담습니다. 물건을 쪼개지 않고 담을 때의 가장 큰 값이 답이고, 쪼개어 담을 수 있다고 볼 때의 가장 큰 값에서 소수점 아래를 버린 것이 한계입니다. 한계에서 답을 뺀 값을 구하세요.',
    spec: goods(16), shape: 'one', output: '한계에서 답을 뺀 값을 출력하세요.',
    samples: [['3 10\n6 36\n5 25\n5 20', '11'], ['2 9\n4 8\n5 5', '0']],
    hidden: [
      ['앞에서부터 담은 것이 답이 아닌 경우', '3 6\n5 15\n3 8\n3 8', '1'],
      ['하나도 담지 못하는 경우', '2 3\n5 10\n4 7', '6'],
      ['모두 담는 경우', '3 50\n2 9\n3 9\n4 9', '0'],
      ['작은 물건으로 자리를 채우는 경우', '4 10\n7 35\n4 16\n3 9\n3 6', '3'],
      ['물건이 가장 많은 경우', () => '16 799\n' + repeat(16, () => '100 100', '\n'), '99'],
    ],
    guide: {
      hints: ['예시 1에서 쪼개지 않고 담을 수 있는 가장 좋은 짝은 무엇인가요?', '한계는 앞에서부터 담으면 바로 나옵니다. 답은 물건마다 담거나 담지 않는 경우를 살펴야 합니다.', '한계를 구하는 함수를 만듭니다. 물건을 앞에서부터 하나씩 정하며 내려가되, 그 갈래의 한계가 지금까지의 답보다 크지 않으면 돌아갑니다.'],
      method: '틈이 작을수록 한계가 좋은 것입니다. 틈이 0이면 첫 갈래에서 답을 찾자마자 나머지를 모두 버릴 수 있습니다.',
      walk: '한계는 56입니다. 둘째와 셋째를 담으면 무게가 꼭 10이고 값이 45로 가장 큽니다. 틈은 11입니다.',
      cost: '가장 나쁠 때는 2의 16제곱이지만 한계로 버리면 훨씬 적습니다.',
      python: '재귀 함수가 바깥의 답을 고치려면 global로 알려야 합니다.',
      c: '지금까지의 답을 함수 밖의 변수로 두면 모든 갈래가 함께 씁니다.',
      traps: [[[1, 4], '값이 좋은 것부터 통째로 담은 것이 언제나 답은 아닙니다.'], [[2], '아무것도 담지 못하면 답은 0이고 한계가 그대로 틈입니다.'], [[3], '모두 담기면 한계와 답이 같습니다.'], [[5], '한계로 버리지 않으면 모든 경우를 보게 됩니다.']],
    },
    python: { top: pyBound + raw`

def search(level, weight, value):
    global best
    best = max(best, value)
    if level == n or bound(level, weight, value) <= best:
        return
    w, v = items[level]
    if weight + w <= k:
        search(level + 1, weight + w, value + v)
    search(level + 1, weight, value)`, body: raw`best = 0
search(0, 0, 0)
print(bound(0, 0, 0) - best)` },
    c: { top: cBound + raw`

int best = 0;

void search(int level, int weight, int value) {
    if (value > best) {
        best = value;
    }
    if (level == count || bound(level, weight, value) <= best) {
        return;
    }
    if (weight + goods[level][0] <= limit) {
        search(level + 1, weight + goods[level][0], value + goods[level][1]);
    }
    search(level + 1, weight, value);
}`, body: cCopy + raw`search(0, 0, 0);
printf("%d\n", bound(0, 0, 0) - best);` },
    js: { top: jsBound, body: raw`let best = 0;
const search = (level, weight, value) => {
  best = Math.max(best, value);
  if (level === n || bound(items, k, level, weight, value) <= best) return;
  const [w, v] = items[level];
  if (weight + w <= k) search(level + 1, weight + w, value + v);
  search(level + 1, weight, value);
};
search(0, 0, 0);
console.log(bound(items, k, 0, 0, 0) - best);` },
  },
  {
    id: 'AL-2008', title: '노드를 몇 개 만들었을까', level: '중급', tags: ['최고 우선 탐색', '따라가기'],
    statement: '무게의 합이 K를 넘지 않게 물건을 담는 문제를 한정 분기로 풉니다. 뿌리를 만들고, 지금까지의 답을 0으로 둡니다. 기다리는 노드 가운데 한계가 가장 큰 것을 꺼내고, 같으면 먼저 만든 것을 꺼냅니다. 꺼낸 노드의 한계가 답보다 크지 않거나 기다리는 노드가 없으면 끝납니다. 꺼낸 노드에서는 다음 물건을 담는 노드와 담지 않는 노드를 차례로 만듭니다. 담는 노드의 무게가 K를 넘으면 만들지 않습니다. 노드를 만들면 그 값으로 답을 고치고, 한계가 답보다 클 때만 기다리게 합니다. 한계는 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값에서 소수점 아래를 버린 것입니다. 만든 노드의 수와 답을 구하세요.',
    spec: goods(14), shape: 'line', output: '뿌리까지 센 노드의 수와 답을 공백으로 구분해 출력하세요.',
    samples: [['3 10\n6 36\n5 25\n5 20', '9 45'], ['2 5\n2 10\n3 9', '5 19']],
    hidden: [
      ['한 번에 끝나는 경우', '1 5\n3 7', '3 7'],
      ['아무것도 담지 못하는 경우', '2 1\n2 4\n3 5', '3 0'],
      ['다른 갈래로 옮겨 가는 경우', '4 11\n2 20\n6 36\n4 22\n8 15', '12 58'],
      ['한계가 같은 노드가 있는 경우', '4 4\n2 2\n2 2\n2 2\n2 2', '5 4'],
      ['물건이 가장 많은 경우', () => '14 45\n' + repeat(14, () => '10 10', '\n'), '4003 40'],
    ],
    guide: {
      hints: ['예시 1에서 첫 물건을 담지 않은 노드의 한계는 얼마인가요?', '규칙을 그대로 옮기면 됩니다. 기다리는 노드에는 한계, 만든 차례, 몇 번째 물건까지 정했는지, 무게와 값이 필요합니다.', '한계가 큰 것부터 나오는 우선순위 큐에 뿌리를 넣습니다. 꺼낸 것의 한계가 답보다 클 동안 두 노드를 만들며 세고, 답을 고친 뒤 한계를 견주어 넣습니다.'],
      method: '기다리는 노드에 넣을 때 한 번, 꺼낼 때 또 한 번 한계를 답과 견줍니다. 넣은 뒤에 답이 좋아졌을 수 있기 때문입니다.',
      walk: '뿌리에서 둘, 첫 물건을 담은 쪽에서는 담지 않는 노드만 하나씩 두 번, 담지 않은 쪽에서 둘씩 두 번 만듭니다. 모두 9개이고 답은 45입니다.',
      cost: '한계가 좋으면 노드가 적습니다. 가장 나쁠 때는 물건이 하나 늘 때마다 두 배가 됩니다.',
      python: '힙에 넣을 때 한계를 음수로, 그다음에 만든 차례를 넣으면 규칙대로 나옵니다.',
      c: '만든 노드를 배열에 모두 두고 기다리는 것 가운데 가장 큰 것을 찾아도 됩니다.',
      traps: [[[1], '모든 물건을 정한 노드도 만든 것으로 셉니다.'], [[2], '무게가 넘치는 노드는 만들지도 세지도 않습니다.'], [[3], '깊이 내려가던 갈래보다 한계가 큰 노드가 있으면 그쪽으로 옮겨 갑니다.'], [[4], '한계가 답과 같으면 기다리게 하지 않습니다.'], [[5], '꺼낸 노드의 한계가 답보다 크지 않으면 바로 끝내야 합니다.']],
    },
    python: { top: raw`import heapq

` + pyBound, body: raw`best, made = 0, 1
heap = [(-bound(0, 0, 0), 0, 0, 0, 0)]
while heap and -heap[0][0] > best:
    _, _, level, weight, value = heapq.heappop(heap)
    w, v = items[level]
    for next_weight, next_value in ((weight + w, value + v), (weight, value)):
        if next_weight > k:
            continue
        best = max(best, next_value)
        next_limit = bound(level + 1, next_weight, next_value)
        if next_limit > best:
            heapq.heappush(heap, (-next_limit, made, level + 1, next_weight, next_value))
        made += 1
print(made, best)` },
    c: { top: cBound + raw`

struct Node {
    int level, weight, value, bound, waiting;
};
struct Node nodes[40000];
int made = 0, best = 0;

void make(int level, int weight, int value) {
    if (weight > limit) {
        return;
    }
    if (value > best) {
        best = value;
    }
    int most = bound(level, weight, value);
    nodes[made++] = (struct Node){level, weight, value, most, most > best};
}`, body: cCopy + raw`make(0, 0, 0);
while (1) {
    int pick = -1;  // 한계가 가장 큰 것, 같으면 먼저 만든 것
    for (int i = 0; i < made; i++) {
        if (nodes[i].waiting && (pick < 0 || nodes[i].bound > nodes[pick].bound)) {
            pick = i;
        }
    }
    if (pick < 0 || nodes[pick].bound <= best) {
        break;
    }
    struct Node now = nodes[pick];
    nodes[pick].waiting = 0;
    make(now.level + 1, now.weight + goods[now.level][0], now.value + goods[now.level][1]);
    make(now.level + 1, now.weight, now.value);
}
printf("%d %d\n", made, best);` },
    js: { top: jsBound, body: raw`let best = 0, made = 1;
const waiting = [{ limit: bound(items, k, 0, 0, 0), id: 0, level: 0, weight: 0, value: 0 }];
while (waiting.length) {
  let pick = 0; // 한계가 가장 큰 것, 같으면 먼저 만든 것
  waiting.forEach((node, i) => { if (node.limit > waiting[pick].limit || node.limit === waiting[pick].limit && node.id < waiting[pick].id) pick = i; });
  const [now] = waiting.splice(pick, 1);
  if (now.limit <= best) break;
  const [w, v] = items[now.level], level = now.level + 1;
  for (const [weight, value] of [[now.weight + w, now.value + v], [now.weight, now.value]]) {
    if (weight > k) continue;
    best = Math.max(best, value);
    const limit = bound(items, k, level, weight, value);
    if (limit > best) waiting.push({ limit, id: made, level, weight, value });
    made++;
  }
}
console.log(made, best);` },
  },
  {
    id: 'AL-2009', title: '표를 만들 수 없는 배낭', level: '중급', tags: ['큰 무게', '한계로 버리기'],
    statement: '무게의 합이 K를 넘지 않게 물건을 골라 값의 합을 가장 크게 하세요. 물건은 쪼갤 수 없고 하나씩만 있습니다. 무게가 아주 커서 무게마다 칸을 만드는 표로는 풀 수 없습니다.',
    spec: { head: [{ name: 'n', what: '물건 수', low: 1, high: 30, small: [1, 7] }, { name: 'k', what: '배낭의 한도', low: 1, high: 100000000, small: [3, 25] }], lists: [{ name: 'items', count: 'n', what: '물건', cols: [{ what: '무게', low: 1, high: 10000000, small: [1, 9] }, { what: '값', low: 1, high: 100, small: [1, 20] }] }] }, shape: 'one', output: '가장 큰 값을 출력하세요.',
    samples: [['3 10\n6 30\n4 24\n5 20', '54'], ['2 100\n30 5\n60 9', '14']],
    hidden: [
      ['무게에 견준 값이 큰 것을 버려야 하는 경우', '3 10\n5 20\n6 36\n5 25', '45'],
      ['주어진 순서가 섞인 경우', '4 7\n7 10\n1 1\n3 9\n4 8', '17'],
      ['하나도 담지 못하는 경우', '2 3\n4 9\n5 9', '0'],
      ['무게가 아주 큰 경우', '3 10000000\n10000000 60\n5000000 35\n5000000 34', '69'],
      ['물건이 많은 경우', () => '30 60000000\n' + repeat(30, i => `${3000000 + i * 70001} ${60 + i * 7 % 41}`, '\n'), () => { const items = Array.from({ length: 30 }, (_, i) => [3000000 + i * 70001, 60 + i * 7 % 41]), least = Array<number>(3001).fill(Infinity); least[0] = 0; for (const [w, v] of items) for (let s = 3000; s >= v; s--) least[s] = Math.min(least[s], least[s - v] + w); return String(least.filter((_, value) => least.slice(value).some(weight => weight <= 60000000)).length - 1); }],
    ],
    guide: {
      hints: ['무게에 견준 값이 큰 것부터 담으면 언제나 가장 좋은가요?', '모든 경우는 십억 가지가 넘습니다. 물건을 좋은 것부터 정렬해 두면 한계를 바로 구할 수 있어 갈래를 많이 버립니다.', '무게에 견준 값이 큰 순서로 정렬합니다. 앞에서부터 담는 갈래와 담지 않는 갈래로 내려가며, 남은 것을 쪼개어 담았을 때의 값이 지금까지의 답보다 크지 않으면 돌아갑니다.'],
      method: '담는 갈래를 먼저 가면 좋은 답을 일찍 찾습니다. 깊이 우선으로 하면 재귀만으로 만들 수 있고, 최고 우선으로 하면 노드를 더 적게 만듭니다.',
      walk: '첫 물건과 둘째 물건을 담으면 무게가 꼭 10이고 값은 30과 24를 더한 54입니다.',
      cost: '가장 나쁠 때는 2의 N제곱이지만, 좋은 한계 덕분에 보통은 아주 조금만 봅니다.',
      python: '정렬 기준으로 값을 무게로 나눈 수의 음수를 주면 큰 것부터 놓입니다.',
      c: '두 물건의 순서는 나누지 말고 곱해서 견주면 정확합니다. 큰 수이므로 long long에 담으세요.',
      traps: [[[1], '좋은 것부터 담기만 하면 틀립니다. 담지 않는 갈래도 보아야 합니다.'], [[2], '한계를 구하기 전에 정렬해야 합니다. 정렬하지 않으면 한계가 작게 나와 답을 버립니다.'], [[3], '아무것도 담지 못하면 0입니다.'], [[4], '무게만큼 칸을 만들면 자리가 모자랍니다.'], [[5], '한계로 버리지 않으면 끝나지 않습니다.']],
    },
    python: { top: raw`def search(level, weight, value):
    global best
    best = max(best, value)
    limit, room = value, k - weight  # 남은 것을 쪼개어 담을 때의 값
    for w, v in items[level:]:
        if w > room:
            limit += room * v // w
            break
        room -= w
        limit += v
    if limit <= best:
        return
    w, v = items[level]
    if weight + w <= k:
        search(level + 1, weight + w, value + v)
    search(level + 1, weight, value)`, body: raw`items.sort(key=lambda item: -item[1] / item[0])
best = 0
search(0, 0, 0)
print(best)` },
    c: { top: raw`int count, limit, goods[30][2], best = 0;

int bound(int level, int room, int value) {  // 남은 것을 쪼개어 담을 때의 값
    for (int i = level; i < count; i++) {
        if (goods[i][0] > room) {
            return value + (int)((long long)room * goods[i][1] / goods[i][0]);
        }
        room -= goods[i][0];
        value += goods[i][1];
    }
    return value;
}

void search(int level, int room, int value) {
    if (value > best) {
        best = value;
    }
    if (level == count || bound(level, room, value) <= best) {
        return;
    }
    if (goods[level][0] <= room) {
        search(level + 1, room - goods[level][0], value + goods[level][1]);
    }
    search(level + 1, room, value);
}`, body: raw`count = n;
limit = k;
for (int i = 0; i < n; i++) {  // 무게에 견준 값이 큰 것부터 놓는다
    int at = i;
    while (at > 0 && (long long)items[i][1] * goods[at - 1][0] > (long long)goods[at - 1][1] * items[i][0]) {
        goods[at][0] = goods[at - 1][0];
        goods[at][1] = goods[at - 1][1];
        at--;
    }
    goods[at][0] = items[i][0];
    goods[at][1] = items[i][1];
}
search(0, limit, 0);
printf("%d\n", best);` },
    js: { top: jsBound, body: raw`items.sort((x, y) => y[1] / y[0] - x[1] / x[0]);
let best = 0;
const search = (level, weight, value) => {
  best = Math.max(best, value);
  if (level === n || bound(items, k, level, weight, value) <= best) return;
  const [w, v] = items[level];
  if (weight + w <= k) search(level + 1, weight + w, value + v);
  search(level + 1, weight, value);
};
search(0, 0, 0);
console.log(best);` },
  },
  {
    id: 'AL-2010', title: '일을 하나씩 나누어 맡기', level: '중급', tags: ['일 배정', '아래 한계'],
    statement: '사람 N명에게 일 N개를 하나씩 나누어 맡깁니다. i번째 줄의 j번째 값은 i번 사람이 j번 일을 하는 데 걸리는 시간입니다. 모든 시간의 합을 가장 작게 하세요.',
    spec: { head: [{ name: 'n', what: '사람 수', low: 1, high: 10, small: [1, 5] }], lists: [{ name: 'cost', count: 'n', width: 'n', what: '시간', low: 1, high: 1000, small: [1, 20] }] }, shape: 'one', output: '가장 작은 합을 출력하세요.',
    samples: [['3\n2 9 8\n7 3 6\n5 8 4', '9'], ['2\n1 5\n4 2', '3']],
    hidden: [
      ['서로 같은 일을 가장 잘하는 경우', '2\n1 2\n1 9', '3'],
      ['앞사람이 양보해야 하는 경우', '3\n1 2 9\n1 9 9\n9 3 8', '11'],
      ['사람이 한 명인 경우', '1\n77', '77'],
      ['모두 같은 시간인 경우', '3\n5 5 5\n5 5 5\n5 5 5', '15'],
      ['사람이 가장 많은 경우', () => '10\n' + table(10, (i, j) => (i * 7 + j * 11) % 50 + 1), () => { const cost = Array.from({ length: 10 }, (_, i) => Array.from({ length: 10 }, (_, j) => (i * 7 + j * 11) % 50 + 1)), best = Array<number>(1024).fill(Infinity); best[0] = 0; for (let mask = 0; mask < 1024; mask++) { const i = [...mask.toString(2)].filter(bit => bit === '1').length; for (let j = 0; j < 10; j++) if (!(mask >> j & 1)) best[mask | 1 << j] = Math.min(best[mask | 1 << j], best[mask] + cost[i][j]); } return String(best[1023]); }],
    ],
    guide: {
      hints: ['두 사람이 모두 1번 일을 가장 빨리 한다면 누구에게 맡겨야 할까요?', '사람마다 순서대로 일을 정하며 내려갑니다. 남은 사람이 저마다 가장 빠른 일을 한다고 보면 그 아래에서 나올 수 있는 가장 작은 합을 알 수 있습니다.', '지금까지의 합에 남은 사람마다 남은 일 가운데 가장 짧은 시간을 더해 한계를 구합니다. 한계가 지금까지의 답보다 작지 않으면 돌아갑니다.'],
      method: '남은 사람들이 같은 일을 골라도 상관하지 않으므로 한계는 실제보다 작거나 같습니다. 작게 하는 문제에서는 이렇게 아래쪽 한계를 씁니다.',
      walk: '1번에게 2, 2번에게 3, 3번에게 4가 걸리는 일을 맡기면 모두 9입니다. 저마다 가장 빠른 일이 겹치지 않아 한계와 답이 같습니다.',
      cost: '가장 나쁠 때는 N의 계승만큼이지만 한계로 크게 줄어듭니다.',
      python: '맡은 일을 집합이나 참 거짓 목록으로 두면 남은 일을 고르기 쉽습니다.',
      c: '돌아올 때 맡은 표시를 지우는 것을 잊지 마세요.',
      traps: [[[1, 2], '사람마다 가장 빠른 일을 차례로 고르면 뒷사람이 크게 손해 볼 수 있습니다.'], [[3], '한 명이면 그 시간이 답입니다.'], [[4], '어떻게 나누어도 합이 같으면 한계도 같습니다.'], [[5], '한계로 버리지 않으면 삼백만 가지가 넘습니다.']],
    },
    python: { top: raw`def search(who, total, left):
    global best
    if who == n:
        best = min(best, total)
        return
    # 남은 사람이 저마다 가장 빠른 일을 한다고 본 한계
    limit = total + sum(min(cost[i][job] for job in left) for i in range(who, n))
    if limit >= best:
        return
    for job in sorted(left, key=lambda job: cost[who][job]):
        search(who + 1, total + cost[who][job], left - {job})`, body: raw`best = 10**9
search(0, 0, frozenset(range(n)))
print(best)` },
    c: { top: raw`int people, hours[10][10], used[10], best = 1000000;

void search(int who, int total) {
    if (who == people) {
        if (total < best) {
            best = total;
        }
        return;
    }
    int limit = total;  // 남은 사람이 저마다 가장 빠른 일을 한다고 본 한계
    for (int i = who; i < people; i++) {
        int least = 1000000;
        for (int job = 0; job < people; job++) {
            if (!used[job] && hours[i][job] < least) {
                least = hours[i][job];
            }
        }
        limit += least;
    }
    if (limit >= best) {
        return;
    }
    for (int job = 0; job < people; job++) {
        if (!used[job]) {
            used[job] = 1;
            search(who + 1, total + hours[who][job]);
            used[job] = 0;
        }
    }
}`, body: raw`people = n;
for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
        hours[i][j] = cost[i][j];
    }
}
search(0, 0);
printf("%d\n", best);` },
    js: raw`let best = Infinity;
const search = (who, total, left) => {
  if (who === n) {
    best = Math.min(best, total);
    return;
  }
  // 남은 사람이 저마다 가장 빠른 일을 한다고 본 한계
  let limit = total;
  for (let i = who; i < n; i++) limit += Math.min(...left.map(job => cost[i][job]));
  if (limit >= best) return;
  for (const job of [...left].sort((x, y) => cost[who][x] - cost[who][y])) search(who + 1, total + cost[who][job], left.filter(other => other !== job));
};
search(0, 0, cost.map((_, job) => job));
console.log(best);`,
  },
]);
