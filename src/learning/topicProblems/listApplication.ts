import { raw, repeat, topicSet, type Head, type InputSpec, type List, type Random, type Values } from './spec';

/** 계수와 지수가 줄마다 놓인 다항식 */
const poly = (name: string, count: string, coef = 1000, exp = 1000000, small: readonly [number, number] = [-5, 5], top: readonly [number, number] = [0, 6]): List =>
  ({ name, count, what: '항', cols: [{ what: '계수', low: -coef, high: coef, small }, { what: '지수', low: 0, high: exp, small: top }] });
const falling = (rows: readonly number[][]) => rows.every(([coef, exp], i) => coef !== 0 && (!i || rows[i - 1][1] > exp));
/** 계수가 0인 항과 겹치는 지수를 고치고 지수가 큰 것부터 놓는다. 적어도 한 항은 남긴다. */
const tidy = (rows: number[][], { int }: Random) => { const seen = new Set<number>(), kept = rows.filter(([, exp]) => !seen.has(exp) && !!seen.add(exp)).map(([coef, exp]) => [coef || int(1, 4), exp]).sort((x, y) => y[1] - x[1]); return kept; };
const ordered = '지수는 모두 다르고 큰 것부터 주어지며, 계수는 0이 아닙니다.';
const one = (max: number, more: readonly Head[] = [], coef?: number, exp?: number, small?: readonly [number, number], top?: readonly [number, number]): InputSpec => ({
  head: [{ name: 'n', what: '항의 수', low: 1, high: max, small: [1, 5] }, ...more], lists: [poly('a', 'n', coef, exp, small, top)],
  extra: { note: ordered, check: ({ lists: { a } }) => falling(a), fix: ({ head, lists }, random) => { lists.a = tidy(lists.a, random); head.n = lists.a.length; } } });
const two = (max: number, coef?: number, exp?: number, small?: readonly [number, number], fix?: (values: Values, random: Random) => void): InputSpec => ({
  head: [{ name: 'n', what: '첫째 식의 항 수', low: 1, high: max, small: [1, 4] }, { name: 'm', what: '둘째 식의 항 수', low: 1, high: max, small: [1, 4] }], lists: [poly('a', 'n', coef, exp, small, [0, 4]), poly('b', 'm', coef, exp, small, [0, 4])],
  extra: { note: `식마다 ${ordered}`, check: ({ lists: { a, b } }) => falling(a) && falling(b), fix: (values, random) => { const { head, lists } = values; lists.a = tidy(lists.a, random); lists.b = tidy(lists.b, random); fix?.(values, random); head.n = lists.a.length; head.m = lists.b.length; } } });
/** 계수가 서로 지워지는 항을 자주 만든다. */
const cancel = ({ lists: { a, b } }: Values, { chance }: Random) => { for (const term of b) { const same = a.find(([, exp]) => exp === term[1]); if (same && chance(0.5)) term[0] = -same[0]; } };
const shape = '항마다 계수와 지수를 한 줄에 하나씩, 지수가 큰 것부터 출력하세요. 항이 없으면 0 0을 출력하세요.';

const pyShow = raw`def show(terms):
    for coef, exp in terms or [(0, 0)]:
        print(coef, exp)`;
/** 지수마다 계수를 모아 큰 것부터 놓는다. */
const pyGather = raw`def gather(terms):
    total = {}
    for coef, exp in terms:
        total[exp] = total.get(exp, 0) + coef
    return [(total[exp], exp) for exp in sorted(total, reverse=True) if total[exp] != 0]`;
const jsGather = raw`function gather(terms) {
  const total = new Map();
  for (const [coef, exp] of terms) total.set(exp, (total.get(exp) ?? 0) + coef);
  return [...total].filter(([, coef]) => coef !== 0).sort((x, y) => y[0] - x[0]).map(([exp, coef]) => [coef, exp]);
}
const show = terms => console.log((terms.length ? terms : [[0, 0]]).map(term => term.join(' ')).join('\n'));`;
const cNode = raw`struct Node {
    int coef, exp;
    struct Node *next;
};

struct Node *make(int coef, int exp, struct Node *next) {
    struct Node *node = malloc(sizeof(struct Node));
    *node = (struct Node){coef, exp, next};
    return node;
}

// 지수가 큰 것부터 놓이도록 더한다. 합이 0이면 노드를 뺀다.
void add_term(struct Node **list, int coef, int exp) {
    while (*list != NULL && (*list)->exp > exp) {
        list = &(*list)->next;
    }
    if (*list == NULL || (*list)->exp != exp) {
        if (coef != 0) {
            *list = make(coef, exp, *list);
        }
        return;
    }
    (*list)->coef += coef;
    if ((*list)->coef == 0) {
        struct Node *gone = *list;
        *list = gone->next;
        free(gone);
    }
}

void show(struct Node *list) {
    if (list == NULL) {
        printf("0 0\n");
    }
    for (; list != NULL; list = list->next) {
        printf("%d %d\n", list->coef, list->exp);
    }
}`;
const commands = (n: number, more: List, note: string, check: (rows: readonly number[][]) => boolean, fix: (values: Values, random: Random) => void): InputSpec => ({ head: [{ name: 'q', what: '명령의 수', low: 1, high: n, small: [3, 9] }], lists: [more], extra: { note, check: ({ lists }) => check(lists[more.name]), fix } });

export default topicSet('ds-list-application', '연결 리스트 응용', [
  {
    id: 'DS-1401', title: '다항식에 수를 넣으면', level: '입문', tags: ['다항식', '항 훑기'],
    statement: '0이 아닌 항만 적은 다항식이 있습니다. 문자에 정수 X를 넣었을 때의 값을 구하세요.',
    spec: one(9, [{ name: 'x', what: '넣을 수', low: -5, high: 5, small: [-3, 3] }], 100, 8, [-5, 5], [0, 4]), shape: 'one', output: '다항식의 값을 출력하세요.',
    samples: [['3 2\n5 3\n1 1\n7 0', '49'], ['1 4\n-2 2', '-32']],
    hidden: [
      ['음수를 넣는 경우', '2 -2\n1 3\n4 2', '8'],
      ['0을 넣는 경우', '2 0\n6 4\n-9 0', '-9'],
      ['상수항만 있는 경우', '1 5\n8 0', '8'],
      ['계수가 음수인 경우', '3 3\n-1 2\n-1 1\n-1 0', '-13'],
      ['가장 높은 차수인 경우', '9 5\n' + repeat(9, i => `100 ${8 - i}`, '\n'), '48828100'],
    ],
    guide: {
      hints: ['5x³에 2를 넣으면 얼마이고, 7처럼 지수가 0인 항은 얼마인가요?', '항마다 따로 구해 더하면 됩니다. 없는 차수는 신경 쓰지 않아도 됩니다.', '합을 0으로 두고 항을 하나씩 봅니다. X를 지수만큼 곱한 값에 계수를 곱해 더합니다.'],
      method: '연결 리스트로 담은 다항식은 0이 아닌 항만 훑으면 됩니다. 지수가 0이면 X를 한 번도 곱하지 않으므로 1에서 시작해야 합니다.',
      walk: '5 곱하기 8은 40, 1 곱하기 2는 2, 상수는 7입니다. 모두 더하면 49입니다.',
      cost: '항마다 많아야 지수만큼 곱하므로 금방 끝납니다.',
      python: '별표 두 개로 거듭제곱을 구합니다. 0의 0제곱은 1로 나옵니다.',
      c: '거듭제곱은 1에서 시작해 X를 되풀이해 곱하세요. pow 함수는 소수를 돌려줍니다.',
      traps: [[[1], '음수의 거듭제곱은 지수가 홀수일 때 음수입니다. 부호를 버리지 마세요.'], [[2, 3], '지수가 0인 항은 X와 관계없이 계수 그대로입니다.'], [[4], '계수가 음수인 항은 빼는 것과 같습니다.'], [[5], '앞 항에서 곱하던 값을 다음 항에 그대로 쓰지 않았는지 보세요.']],
    },
    python: raw`print(sum(coef * x ** exp for coef, exp in a))`,
    c: raw`int total = 0;
for (int i = 0; i < n; i++) {
    int power = 1;
    for (int k = 0; k < a[i][1]; k++) {
        power *= x;
    }
    total += a[i][0] * power;
}
printf("%d\n", total);`,
    js: raw`console.log(a.reduce((total, [coef, exp]) => total + coef * x ** exp, 0));`,
  },
  {
    id: 'DS-1402', title: '항마다 미분하기', level: '입문', tags: ['다항식', '사라지는 항'],
    statement: '0이 아닌 항만 적은 다항식을 미분하세요. 계수가 C이고 지수가 E인 항은 계수가 C 곱하기 E, 지수가 E-1인 항이 됩니다. 지수가 0인 항은 사라집니다.',
    spec: one(1000), shape: 'lines', output: shape,
    samples: [['3\n5 4\n2 2\n1 1', '20 3\n4 1\n1 0'], ['1\n-3 5', '-15 4']],
    hidden: [
      ['상수항이 있는 경우', '2\n3 2\n7 0', '6 1'],
      ['상수항뿐인 경우', '1\n9 0', '0 0'],
      ['지수가 1인 항만 있는 경우', '1\n-4 1', '-4 0'],
      ['차수가 아주 높은 경우', '2\n1000 1000000\n1 1', '1000000000 999999\n1 0'],
      ['항이 많은 경우', () => '1000\n' + repeat(1000, i => `2 ${999 - i}`, '\n'), () => repeat(999, i => `${2 * (999 - i)} ${998 - i}`, '\n')],
    ],
    guide: {
      hints: ['2x²을 미분하면 어떤 항이 되나요? 7을 미분하면요?', '항마다 따로 바꾸면 됩니다. 순서는 그대로입니다.', '항을 차례로 보며 지수가 0이면 건너뛰고, 아니면 새 계수와 새 지수를 적습니다. 하나도 적지 않았으면 0 0을 적습니다.'],
      method: '연결 리스트라면 노드의 두 값을 고치고, 상수항의 노드는 떼어 가용 공간에 돌려주는 일입니다. 상수항은 있다면 언제나 맨 끝에 있습니다.',
      walk: '5와 4로 20 3, 2와 2로 4 1, 1과 1로 1 0입니다.',
      cost: '항을 한 번씩만 보므로 항의 수만큼입니다.',
      python: '남은 항을 목록으로 모은 뒤 비어 있는지 확인하면 됩니다.',
      c: '출력한 항의 수를 세어 두면 마지막에 0 0을 적을지 알 수 있습니다.',
      traps: [[[1], '지수가 0인 항을 0 곱하기로 남겨 두지 마세요. 없애야 합니다.'], [[2], '모두 사라지면 0 0 한 줄을 적습니다.'], [[3], '지수가 1이면 상수가 되어 지수 0으로 남습니다.'], [[4], '계수가 십억까지 커질 수 있습니다.'], [[5], '차수만큼 칸을 만들지 않아도 됩니다. 있는 항만 보세요.']],
    },
    python: { top: pyShow, body: raw`show([(coef * exp, exp - 1) for coef, exp in a if exp > 0])` },
    c: raw`int left = 0;
for (int i = 0; i < n; i++) {
    if (a[i][1] > 0) {
        printf("%d %d\n", a[i][0] * a[i][1], a[i][1] - 1);
        left++;
    }
}
if (left == 0) {
    printf("0 0\n");
}`,
    js: raw`const left = a.filter(([, exp]) => exp > 0).map(([coef, exp]) => coef * exp + ' ' + (exp - 1));
console.log(left.join('\n') || '0 0');`,
  },
  {
    id: 'DS-1403', title: '새 상자는 몇 개', level: '입문', tags: ['가용 공간', '다시 쓰기'],
    statement: '물건을 담을 상자를 빌리고 돌려줍니다. 돌려받은 상자는 창고에 모아 둡니다. 상자가 필요하면 창고에서 먼저 꺼내고, 창고가 비었을 때만 새로 만듭니다. 1은 상자 하나 빌리기, 2는 하나 돌려주기입니다. 처음에 창고는 비어 있습니다. 새로 만든 상자는 모두 몇 개인지 구하세요.',
    spec: { head: [{ name: 'n', what: '일의 수', low: 1, high: 100000, small: [1, 10] }], lists: [{ name: 'a', count: 'n', what: '일', low: 1, high: 2 }], extra: { note: '빌린 것보다 많이 돌려주지 않습니다.', check: ({ lists: { a: [row] } }) => { let out = 0; return row.every(value => (out += value === 1 ? 1 : -1) >= 0); }, fix: ({ lists: { a: [row] } }) => { let out = 0; row.forEach((value, i) => { if (value === 2 && !out) row[i] = 1; out += row[i] === 1 ? 1 : -1; }); } } }, shape: 'one', output: '새로 만든 상자의 수를 출력하세요.',
    samples: [['4\n1 1 1 2', '3'], ['2\n1 1', '2']],
    hidden: [
      ['돌려받은 것을 다시 쓰는 경우', '5\n1 1 2 1 1', '3'],
      ['빌리고 돌려주기를 되풀이하는 경우', '6\n1 2 1 2 1 2', '1'],
      ['창고에 남는 경우', '7\n1 1 1 2 2 2 1', '3'],
      ['하나만 빌리는 경우', '1\n1', '1'],
      ['일이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 40000 || i % 2 ? 1 : 2), '40000'],
    ],
    guide: {
      hints: ['돌려받은 상자가 창고에 하나 있을 때 또 빌리면 새로 만들어야 하나요?', '창고에 있는 상자의 수만 알면 됩니다. 어느 상자인지는 상관없습니다.', '창고의 수를 0으로 두고 시작합니다. 돌려주면 하나 늘리고, 빌릴 때 창고에 있으면 하나 줄이고 없으면 새로 만든 수를 늘립니다.'],
      method: '새로 만든 수는 한꺼번에 가장 많이 쓰고 있던 수와 같습니다. 가용 공간을 두면 아무리 여러 번 빌려도 그만큼만 만들면 됩니다.',
      walk: '세 번 빌릴 때마다 창고가 비어 있어 새로 만들었습니다. 마지막에는 돌려주기만 하므로 답은 3입니다.',
      cost: '일마다 한 번씩 보므로 일의 수만큼입니다.',
      python: '창고의 수와 새로 만든 수를 변수 둘에 나누어 담으세요.',
      c: '상자를 실제로 만들지 않고 수만 세어도 됩니다.',
      traps: [[[1, 2], '빌린 횟수가 답이 아닙니다. 돌려받은 상자를 먼저 씁니다.'], [[3], '창고에 여러 개가 남아 있어도 하나씩만 꺼냅니다.'], [[4], '처음에는 창고가 비어 있어 반드시 만들어야 합니다.'], [[5], '상자마다 목록을 다시 훑으면 느려집니다.']],
    },
    python: raw`free = made = 0
for work in a:
    if work == 2:
        free += 1
    elif free > 0:
        free -= 1  # 창고에서 꺼낸다
    else:
        made += 1
print(made)`,
    c: raw`int free_count = 0, made = 0;
for (int i = 0; i < n; i++) {
    if (a[i] == 2) {
        free_count++;
    } else if (free_count > 0) {
        free_count--;  // 창고에서 꺼낸다
    } else {
        made++;
    }
}
printf("%d\n", made);`,
    js: raw`let free = 0, made = 0;
for (const work of a) {
  if (work === 2) free++;
  else if (free > 0) free--; // 창고에서 꺼낸다
  else made++;
}
console.log(made);`,
  },
  {
    id: 'DS-1404', title: '두 식을 하나로 더하기', level: '기초', tags: ['다항식 더하기', '두 줄 견주기'],
    statement: '0이 아닌 항만 적은 두 다항식을 더하세요. 결과에도 계수가 0인 항은 적지 않습니다.',
    spec: two(50000, undefined, undefined, undefined, cancel), shape: 'lines', output: shape,
    samples: [['3 2\n5 4\n2 2\n7 0\n3 5\n4 4', '3 5\n9 4\n2 2\n7 0'], ['1 1\n1 3\n1 1', '1 3\n1 1']],
    hidden: [
      ['계수가 지워지는 경우', '2 2\n4 3\n1 0\n-4 3\n2 1', '2 1\n1 0'],
      ['모두 지워지는 경우', '1 1\n6 2\n-6 2', '0 0'],
      ['한 식이 먼저 끝나는 경우', '1 3\n1 9\n1 4\n1 3\n1 2', '1 9\n1 4\n1 3\n1 2'],
      ['차수의 차이가 큰 경우', '1 1\n1 1000000\n1 0', '1 1000000\n1 0'],
      ['항이 아주 많은 경우', () => '20000 20000\n' + repeat(20000, i => `1 ${40000 - 2 * i}`, '\n') + '\n' + repeat(20000, i => `2 ${40000 - 2 * i}`, '\n'), () => repeat(20000, i => `3 ${40000 - 2 * i}`, '\n')],
    ],
    guide: {
      hints: ['두 식의 맨 앞 항 가운데 어느 것이 결과의 맨 앞에 오나요?', '두 식 모두 지수가 큰 것부터 놓여 있으므로 맨 앞끼리만 견주면 됩니다. 병합과 같은 방법입니다.', '두 식의 앞을 가리키는 자리를 하나씩 둡니다. 지수가 큰 쪽을 옮기고, 같으면 계수를 더해 0이 아닐 때만 적은 뒤 둘 다 넘어갑니다. 한쪽이 끝나면 남은 것을 모두 옮깁니다.'],
      method: '항마다 상대 식 전체에서 같은 지수를 찾지 않아도 됩니다. 정렬되어 있다는 약속 덕분에 한 번씩만 훑고 끝납니다.',
      walk: '지수 5가 가장 커서 3 5, 지수 4는 5와 4를 더해 9 4입니다. 둘째 식이 끝나 2 2와 7 0을 그대로 옮깁니다.',
      cost: '두 식의 항을 한 번씩만 보므로 N과 M을 더한 만큼입니다.',
      python: '목록의 맨 앞을 빼는 일을 되풀이하면 느려지므로 번호를 옮기세요.',
      c: '노드를 만들지 않고 두 배열의 번호만 옮기며 바로 출력해도 됩니다.',
      traps: [[[1], '계수의 합이 0이면 그 항은 적지 않습니다.'], [[2], '모두 지워지면 0 0을 적습니다.'], [[3], '한 식이 끝난 뒤에 남은 항을 잊지 마세요.'], [[4], '차수만큼 칸을 만들면 자리가 많이 듭니다.'], [[5], '항마다 상대 식을 처음부터 찾으면 느립니다.']],
    },
    python: { top: pyShow, body: raw`i = j = 0
result = []
while i < n or j < m:
    if j == m or i < n and a[i][1] > b[j][1]:
        coef, exp = a[i]
        i += 1
    elif i == n or a[i][1] < b[j][1]:
        coef, exp = b[j]
        j += 1
    else:  # 지수가 같다
        coef, exp = a[i][0] + b[j][0], a[i][1]
        i += 1
        j += 1
    if coef != 0:
        result.append((coef, exp))
show(result)` },
    c: raw`int i = 0, j = 0, count = 0;
while (i < n || j < m) {
    int coef = 0, exp = j == m || (i < n && a[i][1] > b[j][1]) ? a[i][1] : b[j][1];
    if (i < n && a[i][1] == exp) {
        coef += a[i++][0];
    }
    if (j < m && b[j][1] == exp) {
        coef += b[j++][0];
    }
    if (coef != 0) {
        printf("%d %d\n", coef, exp);
        count++;
    }
}
if (count == 0) {
    printf("0 0\n");
}`,
    js: raw`const result = [];
for (let i = 0, j = 0; i < n || j < m;) {
  const exp = Math.max(a[i]?.[1] ?? -1, b[j]?.[1] ?? -1);
  let coef = 0;
  if (a[i]?.[1] === exp) coef += a[i++][0];
  if (b[j]?.[1] === exp) coef += b[j++][0];
  if (coef !== 0) result.push(coef + ' ' + exp);
}
console.log(result.join('\n') || '0 0');`,
  },
  {
    id: 'DS-1405', title: '뒤섞인 항 정리하기', level: '기초', tags: ['같은 지수 모으기', '제자리에 끼우기'],
    statement: '친구가 다항식의 항을 아무 순서로나 적어 왔습니다. 지수가 같은 항이 여러 번 나오기도 하고 계수가 0인 항도 있습니다. 지수가 같은 항을 하나로 모아 지수가 큰 것부터 정리하세요. 계수가 0이 된 항은 적지 않습니다.',
    spec: { head: [{ name: 'n', what: '항의 수', low: 1, high: 1000, small: [1, 7] }], lists: [poly('a', 'n', 1000, 1000000, [-3, 3], [0, 4])] }, shape: 'lines', output: shape,
    samples: [['4\n2 1\n5 3\n7 0\n1 2', '5 3\n1 2\n2 1\n7 0'], ['3\n1 9\n4 2\n6 5', '1 9\n6 5\n4 2']],
    hidden: [
      ['같은 지수가 떨어져 있는 경우', '4\n2 3\n1 1\n5 3\n4 1', '7 3\n5 1'],
      ['모으면 지워지는 경우', '3\n4 2\n1 0\n-4 2', '1 0'],
      ['계수가 0인 항이 있는 경우', '2\n0 5\n3 1', '3 1'],
      ['모두 지워지는 경우', '2\n0 4\n0 0', '0 0'],
      ['지웠다가 다시 생기는 경우', '3\n1 2\n-1 2\n1 2', '1 2'],
      ['항이 많은 경우', () => '1000\n' + repeat(1000, i => `1 ${i % 500}`, '\n'), () => repeat(500, i => `2 ${499 - i}`, '\n')],
    ],
    guide: {
      hints: ['같은 지수의 항이 또 나오면 노드를 새로 만들어야 하나요?', '정리된 리스트를 하나 두고 항을 하나씩 끼워 넣습니다. 지수가 같은 노드가 있으면 계수만 더합니다.', '항마다 앞에서부터 지수가 더 큰 노드를 지나갑니다. 멈춘 자리의 지수가 같으면 계수를 더하고, 아니면 그 앞에 새 노드를 끼웁니다. 더한 뒤 0이면 노드를 뺍니다.'],
      method: '한 항짜리 식을 하나씩 더하는 것과 같습니다. 합이 0인 노드를 바로 빼지 않고 마지막에 한꺼번에 빼도 됩니다.',
      walk: '차례로 끼우면 2 1, 그 앞에 5 3, 맨 뒤에 7 0, 가운데에 1 2가 들어갑니다. 지수로는 3, 2, 1, 0의 순서입니다.',
      cost: '끼울 자리를 찾는 데 많아야 항의 수만큼 걸리므로 N의 제곱입니다. 1,000개면 충분합니다.',
      python: '딕셔너리에 지수마다 계수를 더해 두고 마지막에 정렬해도 됩니다.',
      c: '포인터의 주소를 옮겨 가면 맨 앞에 끼울 때를 따로 다루지 않아도 됩니다.',
      traps: [[[1], '지수가 같은 항을 따로 적으면 안 됩니다. 떨어져 있어도 모으세요.'], [[2, 4], '더한 결과가 0이면 적지 않습니다. 모두 사라지면 0 0입니다.'], [[3], '처음부터 계수가 0인 항도 있습니다.'], [[5], '한 번 지운 지수의 항이 다시 나올 수 있습니다.'], [[6], '순서를 맞추지 않고 모으기만 하지 않았는지 보세요.']],
    },
    python: { top: pyGather + '\n\n' + pyShow, body: raw`show(gather(a))` },
    c: { top: cNode, body: raw`struct Node *list = NULL;
for (int i = 0; i < n; i++) {
    add_term(&list, a[i][0], a[i][1]);
}
show(list);` },
    js: { top: jsGather, body: raw`show(gather(a));` },
  },
  {
    id: 'DS-1406', title: '몇 번 상자를 받을까', level: '기초', tags: ['가용 공간', '맨 앞에서 꺼내기'],
    statement: '상자를 만들 때마다 1번부터 차례로 번호를 붙입니다. 돌려받은 상자는 창고의 맨 앞에 놓고, 빌려줄 때도 맨 앞의 상자를 꺼냅니다. 창고가 비었으면 새로 만들어 빌려줍니다. 명령 0은 빌리기이고, 0이 아닌 수는 그 번호의 상자를 돌려주는 것입니다. 빌린 상자의 번호를 차례대로 구하세요.',
    spec: { head: [{ name: 'n', what: '명령의 수', low: 1, high: 50000, small: [2, 10] }], lists: [{ name: 'a', count: 'n', what: '명령', low: 0, high: 50000, small: [0, 4] }], extra: { note: '지금 빌려 간 상자만 돌려줍니다. 첫 명령은 0입니다.', check: ({ lists: { a: [row] } }) => row[0] === 0 && replay(row) !== undefined, fix: ({ lists: { a: [row] } }, { int, chance }) => { const out: number[] = [], free: number[] = []; let made = 0; row.forEach((_, i) => { if (i && out.length && chance(0.45)) { const at = int(0, out.length - 1); row[i] = out[at]; free.push(...out.splice(at, 1)); } else { row[i] = 0; out.push(free.pop() ?? ++made); } }); } } }, shape: 'line', output: '빌린 상자의 번호를 차례대로 공백으로 구분해 출력하세요.',
    samples: [['5\n0 0 1 0 0', '1 2 1 3'], ['3\n0 0 0', '1 2 3']],
    hidden: [
      ['여러 개를 돌려준 뒤 빌리는 경우', '7\n0 0 0 1 3 0 0', '1 2 3 3 1'],
      ['돌려준 차례가 번호의 거꾸로인 경우', '7\n0 0 0 3 2 0 0', '1 2 3 2 3'],
      ['같은 상자를 되풀이해 쓰는 경우', '5\n0 1 0 1 0', '1 1 1'],
      ['하나만 빌리는 경우', '1\n0', '1'],
      ['명령이 많은 경우', () => '50000\n' + repeat(50000, i => i < 20000 ? 0 : i < 40000 ? i - 19999 : 0), () => repeat(20000, i => i + 1) + ' ' + repeat(10000, i => 20000 - i)],
    ],
    guide: {
      hints: ['1번과 3번을 차례로 돌려주었다면 창고의 맨 앞에는 몇 번이 있나요?', '맨 앞에 놓고 맨 앞에서 꺼내므로 가장 나중에 돌려준 것이 가장 먼저 나갑니다. 스택과 같습니다.', '창고를 스택으로 둡니다. 0이면 창고에서 꺼내거나 새 번호를 만들어 적고, 아니면 그 번호를 창고에 넣습니다.'],
      method: '가용 공간 리스트는 넣고 빼는 자리가 모두 맨 앞이라서 두 일이 모두 한 번에 끝납니다. 뒤에 붙이려면 끝까지 따라가야 합니다.',
      walk: '1번과 2번을 만들고 1번을 돌려받습니다. 다음에 빌릴 때 창고의 1번을 주고, 창고가 비어 3번을 만듭니다. 답은 1 2 1 3입니다.',
      cost: '명령마다 한 번에 끝나므로 명령의 수만큼입니다.',
      python: '목록의 맨 뒤를 창고의 맨 앞으로 생각하면 넣고 빼는 일이 빠릅니다.',
      c: '배열과 개수만으로 스택을 만들 수 있습니다.',
      traps: [[[1, 2], '먼저 돌려준 것이나 번호가 작은 것이 먼저 나가는 것이 아닙니다. 나중에 돌려준 것부터입니다.'], [[3], '창고에 하나뿐이면 그 상자를 다시 씁니다.'], [[4], '처음 빌리는 상자는 언제나 1번입니다.'], [[5], '창고의 맨 앞에 끼우며 나머지를 밀면 느려집니다.']],
    },
    python: raw`free, given, made = [], [], 0
for order in a:
    if order != 0:
        free.append(order)
    elif free:
        given.append(free.pop())  # 가장 나중에 돌려받은 상자
    else:
        made += 1
        given.append(made)
print(*given)`,
    c: { top: raw`int free_box[50000];`, body: raw`int count = 0, made = 0;
for (int i = 0; i < n; i++) {
    if (a[i] != 0) {
        free_box[count++] = a[i];
        continue;
    }
    int box = count > 0 ? free_box[--count] : ++made;  // 가장 나중에 돌려받은 상자
    printf("%s%d", i ? " " : "", box);
}
printf("\n");` },
    js: raw`const free = [], given = [];
let made = 0;
for (const order of a) {
  if (order !== 0) free.push(order);
  else given.push(free.length ? free.pop() : ++made); // 가장 나중에 돌려받은 상자
}
console.log(given.join(' '));`,
  },
  {
    id: 'DS-1407', title: '사람이 읽는 식으로', level: '기초', tags: ['다항식 적기', '부호와 1'],
    statement: '0이 아닌 항만 적은 다항식을 사람이 적는 모양으로 바꾸세요. 지수는 x^3처럼 적고, 지수가 1이면 x, 0이면 계수만 적습니다. 계수가 1이나 -1이면 x 앞의 1을 적지 않습니다. 맨 앞의 +는 적지 않고, 띄어쓰지 않습니다.',
    spec: one(1000, [], 1000, 1000000, [-3, 3], [0, 4]), shape: 'one', output: '식을 한 줄로 출력하세요.',
    samples: [['3\n5 3\n2 1\n7 0', '5x^3+2x+7'], ['2\n-4 2\n-3 0', '-4x^2-3']],
    hidden: [
      ['계수가 1인 항이 있는 경우', '3\n1 4\n1 1\n1 0', 'x^4+x+1'],
      ['계수가 -1인 항이 있는 경우', '3\n-1 3\n-1 1\n-1 0', '-x^3-x-1'],
      ['상수항뿐인 경우', '1\n1 0', '1'],
      ['지수가 1인 항으로 시작하는 경우', '1\n-12 1', '-12x'],
      ['항이 많은 경우', () => '1000\n' + repeat(1000, i => `2 ${1000 - i + 1}`, '\n'), () => repeat(1000, i => `2x^${1000 - i + 1}`, '+')],
    ],
    guide: {
      hints: ['계수가 1이고 지수가 0인 항은 무엇이라고 적어야 하나요?', '항 하나를 부호, 수, 글자의 세 부분으로 나누어 생각하면 경우가 줄어듭니다.', '부호는 음수면 -, 양수면 맨 앞이 아닐 때만 +입니다. 수는 1이 아니거나 지수가 0일 때 적습니다. 글자는 지수가 1이면 x, 1보다 크면 x^와 지수입니다.'],
      method: '숫자 1을 빼는 것은 x가 있을 때만입니다. 상수항 1에서도 빼면 아무것도 남지 않습니다.',
      walk: '맨 앞의 5x^3에는 부호가 없고, 지수 1은 +2x, 상수는 +7입니다. 이어 적으면 5x^3+2x+7입니다.',
      cost: '항마다 한 번씩 적으므로 항의 수만큼입니다.',
      python: '항마다 글을 만들어 목록에 모은 뒤 이어 붙이세요.',
      c: '형식에 더하기를 적으면 양수에도 부호가 붙지만, 1을 빼는 일은 따로 해야 합니다.',
      traps: [[[1, 2], '계수가 1이나 -1이면 x 앞의 1을 적지 않습니다. 부호는 남깁니다.'], [[3], '상수항의 1은 그대로 적어야 합니다.'], [[4], '지수가 1이면 ^1을 붙이지 않습니다.'], [[5], '맨 앞에만 더하기를 빼고 나머지에는 붙였는지 보세요.']],
    },
    python: raw`text = ""
for coef, exp in a:
    sign = "-" if coef < 0 else "+" if text else ""
    number = "" if abs(coef) == 1 and exp > 0 else str(abs(coef))
    letter = "" if exp == 0 else "x" if exp == 1 else "x^" + str(exp)
    text += sign + number + letter
print(text)`,
    c: raw`for (int i = 0; i < n; i++) {
    int coef = a[i][0], exp = a[i][1];
    printf("%s", coef < 0 ? "-" : i > 0 ? "+" : "");
    if (abs(coef) != 1 || exp == 0) {
        printf("%d", abs(coef));
    }
    if (exp == 1) {
        printf("x");
    } else if (exp > 1) {
        printf("x^%d", exp);
    }
}
printf("\n");`,
    js: raw`console.log(a.map(([coef, exp], i) => {
  const sign = coef < 0 ? '-' : i > 0 ? '+' : '';
  const number = Math.abs(coef) === 1 && exp > 0 ? '' : Math.abs(coef);
  return sign + number + (exp === 0 ? '' : exp === 1 ? 'x' : 'x^' + exp);
}).join(''));`,
  },
  {
    id: 'DS-1408', title: '모든 항끼리 곱하기', level: '중급', tags: ['다항식 곱하기', '같은 지수 모으기'],
    statement: '0이 아닌 항만 적은 두 다항식을 곱하세요. 한 식의 모든 항을 다른 식의 모든 항과 곱해 더합니다. 두 항을 곱하면 계수는 곱하고 지수는 더합니다. 계수가 0이 된 항은 적지 않습니다.',
    spec: two(100, 100, 100000, [-3, 3], ({ lists }, { chance }) => { if (chance(0.5) && lists.a.length > 1) { lists.a = lists.a.slice(0, 2); lists.b = lists.a.map(([coef, exp], i) => [i ? -coef : coef, exp]); } }), shape: 'lines', output: shape,
    samples: [['2 2\n1 1\n2 0\n1 1\n3 0', '1 2\n5 1\n6 0'], ['1 2\n-2 3\n4 2\n1 0', '-8 5\n-2 3']],
    hidden: [
      ['가운데 항이 지워지는 경우', '2 2\n1 1\n3 0\n1 1\n-3 0', '1 2\n-9 0'],
      ['여러 항이 지워지는 경우', '2 3\n1 1\n1 0\n1 2\n-1 1\n1 0', '1 3\n1 0'],
      ['상수를 곱하는 경우', '1 2\n-1 0\n5 7\n-2 0', '-5 7\n2 0'],
      ['차수가 높은 경우', '1 1\n100 100000\n-100 100000', '-10000 200000'],
      ['항이 많은 경우', () => '100 100\n' + repeat(100, i => `1 ${99 - i}`, '\n') + '\n' + repeat(100, i => `1 ${99 - i}`, '\n'), () => repeat(199, i => `${Math.min(i + 1, 199 - i)} ${198 - i}`, '\n')],
    ],
    guide: {
      hints: ['예시 1에서 지수가 1인 항은 어떤 곱에서 몇 번 나오나요?', '곱할 때마다 나온 항을 결과에 더해 가면 됩니다. 지수가 같은 항이 있으면 모아야 합니다.', '두 겹으로 되풀이하며 모든 항의 짝을 봅니다. 계수의 곱을 지수의 합이 같은 칸에 더합니다. 마지막에 0이 아닌 것만 지수가 큰 것부터 적습니다.'],
      method: '한 식을 항 하나로 곱한 식을 만들어 더하기를 되풀이하는 것과 같습니다. 이때 임시로 만든 식은 다 쓰면 가용 공간에 돌려주는 것이 좋습니다.',
      walk: '가장 큰 항은 1 2입니다. 지수 1은 3과 2가 나와 5 1이고, 상수는 2와 3을 곱한 6 0입니다.',
      cost: '짝이 N 곱하기 M개입니다. 연결 리스트에 끼우면 자리를 찾는 시간이 더 듭니다.',
      python: '지수를 이름표로 쓰는 딕셔너리에 더하면 자리를 찾을 필요가 없습니다.',
      c: '항이 많아야 만 개쯤이라 정렬된 리스트에 끼워 넣어도 됩니다.',
      traps: [[[1, 2], '곱한 항들이 서로 지워질 수 있습니다. 0이 된 항은 적지 마세요.'], [[3], '지수가 0인 항을 곱하면 계수만 바뀝니다.'], [[4], '차수가 높으므로 지수만큼 칸을 만들면 자리를 많이 씁니다.'], [[5], '같은 지수의 항을 모으지 않고 그대로 적지 않았는지 보세요.']],
    },
    python: { top: pyGather + '\n\n' + pyShow, body: raw`show(gather([(p * q, i + j) for p, i in a for q, j in b]))` },
    c: { top: cNode, body: raw`struct Node *list = NULL;
for (int i = 0; i < n; i++) {
    for (int j = 0; j < m; j++) {
        add_term(&list, a[i][0] * b[j][0], a[i][1] + b[j][1]);
    }
}
show(list);` },
    js: { top: jsGather, body: raw`show(gather(a.flatMap(([p, i]) => b.map(([q, j]) => [p * q, i + j]))));` },
  },
  {
    id: 'DS-1409', title: '나누고 남은 식', level: '중급', tags: ['다항식 나누기', '맨 앞 항 지우기'],
    statement: '첫째 다항식을 둘째 다항식으로 나눈 나머지를 구하세요. 나머지의 차수는 둘째 식의 차수보다 작습니다. 둘째 식의 맨 앞 계수는 언제나 1입니다. 나누는 방법은 이렇습니다. 남은 식의 맨 앞 항을 지울 수 있도록 둘째 식에 알맞은 항을 곱해 빼는 일을, 남은 식의 차수가 둘째 식의 차수보다 작아질 때까지 되풀이합니다.',
    spec: { head: [{ name: 'n', what: '첫째 식의 항 수', low: 1, high: 9, small: [1, 5] }, { name: 'm', what: '둘째 식의 항 수', low: 1, high: 9, small: [1, 3] }], lists: [poly('a', 'n', 5, 8, [-4, 4], [0, 6]), poly('b', 'm', 5, 8, [-2, 2], [0, 3])],
      extra: { note: `식마다 ${ordered} 둘째 식의 첫 계수는 1입니다.`, check: ({ lists: { a, b } }) => falling(a) && falling(b) && b[0][0] === 1, fix: ({ head, lists }, random) => { lists.a = tidy(lists.a, random); lists.b = tidy(lists.b, random); lists.b[0][0] = 1; head.n = lists.a.length; head.m = lists.b.length; } } }, shape: 'lines', output: shape,
    samples: [['2 2\n1 2\n5 0\n1 1\n-1 0', '6 0'], ['2 1\n3 1\n2 0\n1 2', '3 1\n2 0']],
    hidden: [
      ['여러 번 빼야 하는 경우', '1 2\n1 5\n1 1\n-2 0', '32 0'],
      ['나누어떨어지는 경우', '2 2\n1 2\n-1 0\n1 1\n1 0', '0 0'],
      ['나머지에 항이 여럿인 경우', '3 2\n2 4\n1 3\n1 0\n1 2\n1 0', '-1 1\n3 0'],
      ['상수로 나누는 경우', '2 1\n4 3\n1 1\n1 0', '0 0'],
      ['계수가 커지는 경우', '1 2\n5 8\n1 1\n-5 0', '1953125 0'],
    ],
    guide: {
      hints: ['예시 1에서 맨 앞의 x²을 지우려면 둘째 식에 무엇을 곱해 빼야 하나요?', '한 번 빼면 맨 앞의 항은 사라지지만 그 아래에 새 항이 생깁니다. 차수가 작아질 때까지 되풀이해야 합니다.', '남은 식의 맨 앞 계수를 C, 두 차수의 차이를 D라고 합니다. 둘째 식의 모든 항에 C를 곱하고 지수에 D를 더한 식을 뺍니다. 남은 식의 차수가 작아지면 멈춥니다.'],
      method: '둘째 식의 맨 앞 계수가 1이라서 분수가 나오지 않습니다. 통신에서 오류를 찾는 순환 중복 검사도 계수를 0과 1로만 두고 같은 나누기를 합니다.',
      walk: 'x²을 지우려고 둘째 식에 x를 곱해 빼면 1 1과 5 0이 남습니다. 다시 1을 곱해 빼면 6 0만 남습니다.',
      cost: '뺄 때마다 차수가 하나 넘게 줄어드므로 차수의 차이만큼만 되풀이합니다.',
      python: '지수마다 계수를 담은 목록에서 높은 쪽부터 내려오면 간단합니다.',
      c: '차수가 많아야 8이므로 아홉 칸짜리 배열에 계수를 담아도 됩니다.',
      traps: [[[1], '한 번만 빼고 멈추지 마세요. 새로 생긴 항의 차수가 아직 클 수 있습니다.'], [[2, 4], '모두 지워지면 0 0입니다.'], [[3], '뺄셈이므로 둘째 식의 계수가 양수면 음수로 더해집니다.'], [[5], '되풀이할 때마다 계수가 커져도 int에 담깁니다.']],
    },
    python: { top: pyShow, body: raw`rest = [0] * 9
for coef, exp in a:
    rest[exp] = coef
low = b[0][1]
for exp in range(8, low - 1, -1):  # 높은 항부터 지운다
    times = rest[exp]
    for coef, down in b:
        rest[exp - low + down] -= times * coef
show([(rest[exp], exp) for exp in range(8, -1, -1) if rest[exp] != 0])` },
    c: raw`int rest[9] = {0}, low = b[0][1], count = 0;
for (int i = 0; i < n; i++) {
    rest[a[i][1]] = a[i][0];
}
for (int exp = 8; exp >= low; exp--) {  // 높은 항부터 지운다
    int times = rest[exp];
    for (int j = 0; j < m; j++) {
        rest[exp - low + b[j][1]] -= times * b[j][0];
    }
}
for (int exp = 8; exp >= 0; exp--) {
    if (rest[exp] != 0) {
        printf("%d %d\n", rest[exp], exp);
        count++;
    }
}
if (count == 0) {
    printf("0 0\n");
}`,
    js: raw`const rest = Array(9).fill(0), low = b[0][1];
for (const [coef, exp] of a) rest[exp] = coef;
for (let exp = 8; exp >= low; exp--) { // 높은 항부터 지운다
  const times = rest[exp];
  for (const [coef, down] of b) rest[exp - low + down] -= times * coef;
}
const left = rest.map((coef, exp) => [coef, exp]).filter(([coef]) => coef !== 0).reverse();
console.log((left.length ? left : [[0, 0]]).map(term => term.join(' ')).join('\n'));`,
  },
  {
    id: 'DS-1410', title: '줄째로 돌려받는 상자', level: '중급', tags: ['가용 공간', '통째로 잇기'],
    statement: '상자를 만들 때마다 1번부터 차례로 번호를 붙입니다. 명령 1 K는 상자 K개로 된 줄을 새로 만드는 것입니다. 상자는 하나씩 창고의 맨 앞에서 꺼내고, 창고가 비었으면 새로 만들어 줄의 뒤에 잇습니다. 줄에는 만든 차례대로 1번부터 번호가 있습니다. 명령 2 K는 K번 줄을 통째로 창고의 맨 앞에 붙이는 것입니다. 줄 안의 순서는 그대로입니다. 모든 명령이 끝난 뒤 창고의 상자를 앞에서부터 적으세요.',
    spec: commands(1000, { name: 'orders', count: 'q', what: '명령', cols: [{ what: '종류', low: 1, high: 2 }, { what: 'K', low: 1, high: 1000, small: [1, 3] }] }, '돌려주는 줄은 이미 만들었고 아직 돌려주지 않은 것입니다. 만드는 상자를 모두 더하면 100,000개를 넘지 않습니다.',
      rows => { let lines = 0, boxes = 0; const out = new Set<number>(); return rows.every(([kind, k]) => { if (kind === 1) { out.add(++lines); return (boxes += k) <= 100000; } return out.delete(k); }); },
      ({ lists }, { int }) => { let lines = 0; const out: number[] = []; for (const row of lists.orders) { if (row[0] === 2 && out.length) row[1] = out.splice(int(0, out.length - 1), 1)[0]; else { row[0] = 1; out.push(++lines); } } }), shape: 'line', output: '창고의 상자 번호를 앞에서부터 공백으로 구분해 출력하세요. 비어 있으면 0을 출력하세요.',
    samples: [['3\n1 3\n2 1\n1 1', '2 3'], ['1\n1 2', '0']],
    hidden: [
      ['두 줄을 차례로 돌려주는 경우', '4\n1 2\n1 2\n2 1\n2 2', '3 4 1 2'],
      ['창고의 상자와 새 상자를 섞어 쓰는 경우', '4\n1 2\n2 1\n1 3\n2 2', '1 2 3'],
      ['돌려준 줄을 나누어 쓰는 경우', '6\n1 3\n2 1\n1 1\n1 1\n2 2\n2 3', '2 1 3'],
      ['모두 다시 빌려 간 경우', '3\n1 2\n2 1\n1 2', '0'],
      ['줄이 많은 경우', () => '1000\n' + repeat(500, () => '1 20', '\n') + '\n' + repeat(500, i => `2 ${i + 1}`, '\n'), () => Array.from({ length: 500 }, (_, i) => repeat(20, k => (499 - i) * 20 + k + 1)).join(' ')],
    ],
    guide: {
      hints: ['1, 2, 3이 이어진 줄을 돌려받으면 창고의 맨 앞은 몇 번인가요?', '상자를 하나씩 옮기지 않습니다. 줄의 끝을 창고의 맨 앞에 잇고, 창고의 맨 앞을 줄의 처음으로 바꾸면 됩니다.', '상자마다 다음 번호를 적어 둡니다. 줄마다 처음과 끝을 기억합니다. 돌려줄 때 끝의 다음을 지금의 맨 앞으로 적고, 맨 앞을 줄의 처음으로 바꿉니다.'],
      method: '줄이 아무리 길어도 두 곳만 고치면 됩니다. 원형 연결 리스트로 만들면 끝을 따로 기억하지 않아도 되어 다항식을 돌려줄 때 많이 씁니다.',
      walk: '1, 2, 3을 만들어 돌려받으면 창고는 1, 2, 3입니다. 하나를 빌려 가며 맨 앞의 1이 빠져 2 3이 남습니다.',
      cost: '만드는 데는 상자의 수만큼, 돌려받는 데는 줄마다 한 번에 끝납니다.',
      python: '다음 번호를 담은 목록 하나로 모든 줄과 창고를 나타낼 수 있습니다.',
      c: '상자 번호를 배열의 번호로 쓰면 포인터 없이도 연결 리스트가 됩니다.',
      traps: [[[1], '나중에 돌려준 줄이 통째로 앞에 옵니다. 줄 안의 순서는 뒤집히지 않습니다.'], [[2], '창고의 상자를 먼저 쓰고 모자란 만큼만 만듭니다.'], [[3], '한 줄이던 상자가 여러 줄로 나뉠 수 있습니다. 꺼낼 때 다음 번호를 새로 적으세요.'], [[4], '창고가 비면 0을 적습니다.'], [[5], '줄의 상자를 하나씩 창고에 넣으면 순서가 뒤집히고 느려집니다.']],
    },
    python: raw`after = [0]  # after[i]는 i번 상자의 다음 번호, 0이면 끝
front = 0    # 창고의 맨 앞
lines = []
for kind, k in orders:
    if kind == 2:
        first, last = lines[k - 1]
        after[last] = front  # 줄의 끝을 창고의 맨 앞에 잇는다
        front = first
        continue
    first = last = 0
    for _ in range(k):
        if front:
            box, front = front, after[front]
        else:
            box = len(after)
            after.append(0)
        after[box] = 0
        if last:
            after[last] = box
        else:
            first = box
        last = box
    lines.append((first, last))
boxes = []
while front:
    boxes.append(front)
    front = after[front]
print(*(boxes or [0]))`,
    c: { top: raw`int after[100001];  // i번 상자의 다음 번호, 0이면 끝
int first[1001], last[1001];`, body: raw`int front = 0, made = 0, lines = 0;
for (int i = 0; i < q; i++) {
    int k = orders[i][1];
    if (orders[i][0] == 2) {
        after[last[k]] = front;  // 줄의 끝을 창고의 맨 앞에 잇는다
        front = first[k];
        continue;
    }
    lines++;
    for (int j = 0; j < k; j++) {
        int box = front;
        if (box != 0) {
            front = after[box];
        } else {
            box = ++made;
        }
        after[box] = 0;
        if (j == 0) {
            first[lines] = box;
        } else {
            after[last[lines]] = box;
        }
        last[lines] = box;
    }
}
printf("%d", front);
while (front != 0 && after[front] != 0) {
    front = after[front];
    printf(" %d", front);
}
printf("\n");` },
    js: raw`const after = [0], chains = []; // after[i]는 i번 상자의 다음 번호, 0이면 끝
let front = 0;
for (const [kind, k] of orders) {
  if (kind === 2) {
    const { first, last } = chains[k - 1];
    after[last] = front; // 줄의 끝을 창고의 맨 앞에 잇는다
    front = first;
    continue;
  }
  let first = 0, last = 0;
  for (let i = 0; i < k; i++) {
    let box = front;
    if (box) front = after[box];
    else box = after.length;
    after[box] = 0;
    if (last) after[last] = box;
    else first = box;
    last = box;
  }
  chains.push({ first, last });
}
const boxes = [];
for (; front; front = after[front]) boxes.push(front);
console.log(boxes.join(' ') || '0');`,
  },
]);
/** 빌려 간 상자만 돌려주는지 확인하며 따라간다. */
function replay(row: readonly number[]): number[] | undefined {
  const out = new Set<number>(), free: number[] = [], given: number[] = []; let made = 0;
  for (const order of row) { if (order) { if (!out.delete(order)) return; free.push(order); } else { const box = free.pop() ?? ++made; out.add(box); given.push(box); } }
  return given;
}
