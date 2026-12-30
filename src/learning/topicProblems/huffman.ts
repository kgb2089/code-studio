import { raw, repeat, topicSet, type Head, type InputSpec } from './spec';

const counts = (max: number, small: readonly [number, number] = [1, 9], more: readonly Head[] = [], low = 2): InputSpec =>
  ({ head: [{ name: 'n', what: '글자의 가짓수', low, high: max, small: [low, 6] }, ...more], lists: [{ name: 'a', count: 'n', what: '나온 횟수', low: 1, high: 10000, small }] });
const rule = '나무마다 값이 하나씩 있습니다. 값이 가장 작은 두 나무를 차례로 골라, 먼저 고른 것을 왼쪽에, 나중에 고른 것을 오른쪽에 두고 합칩니다. 합친 나무의 값은 두 값의 합입니다. 값이 같으면 먼저 만들어진 나무를 먼저 고르고, 처음의 나무는 주어진 순서대로 만들어진 것으로 봅니다. 나무가 하나 남을 때까지 되풀이합니다. ';

/** 나무를 만든다. 0번부터 N-1번은 글자, 그 뒤는 합친 차례대로다. */
const pyTree = raw`import heapq

def build(counts):
    left, right, weight = {}, {}, list(counts)
    heap = [(count, i) for i, count in enumerate(counts)]
    heapq.heapify(heap)
    while len(heap) > 1:  # 값이 같으면 번호가 작은 것이 먼저다
        a, i = heapq.heappop(heap)
        b, j = heapq.heappop(heap)
        left[len(weight)], right[len(weight)] = i, j
        heapq.heappush(heap, (a + b, len(weight)))
        weight.append(a + b)
    return left, right, weight`;
const cTree = (max: number) => raw`int weight[${2 * max}], left[${2 * max}], right[${2 * max}], used[${2 * max}], total;

int take(void) {  // 값이 같으면 번호가 작은 것이 먼저다
    int best = -1;
    for (int i = 0; i < total; i++) {
        if (!used[i] && (best < 0 || weight[i] < weight[best])) {
            best = i;
        }
    }
    used[best] = 1;
    return best;
}

void build(int counts[], int n) {
    for (total = 0; total < n; total++) {
        weight[total] = counts[total];
        left[total] = -1;
    }
    for (int k = 1; k < n; k++) {
        int i = take(), j = take();
        weight[total] = weight[i] + weight[j];
        left[total] = i;
        right[total++] = j;
    }
}`;
const jsTree = raw`function build(counts) {
  const nodes = counts.map((weight, id) => ({ id, weight }));
  const trees = [...nodes];
  const take = () => { // 값이 같으면 번호가 작은 것이 먼저다
    let best = 0;
    for (let i = 1; i < trees.length; i++) if (trees[i].weight < trees[best].weight || trees[i].weight === trees[best].weight && trees[i].id < trees[best].id) best = i;
    return trees.splice(best, 1)[0];
  };
  while (trees.length > 1) {
    const left = take(), right = take();
    const joined = { id: nodes.length, weight: left.weight + right.weight, left, right };
    nodes.push(joined);
    trees.push(joined);
  }
  return trees[0];
}`;
/** 정해진 코드 A=0, B=10, C=110, D=111 */
const fixedCodes: Record<string, string> = { A: '0', B: '10', C: '110', D: '111' };
const encode = (text: string) => [...text].map(letter => fixedCodes[letter]).join('');
const decodes = (bits: string) => /^(?:0|10|110|111)+$/.test(bits);

/** 규칙대로 만든 나무에서 글자마다의 코드. 입력을 확인하고 만들 때만 쓴다. */
function codesOf(list: readonly number[]): string[] {
  const trees = list.map((weight, id) => ({ weight, id, leaves: [[id, '']] as [number, string][] })); let serial = list.length;
  while (trees.length > 1) { trees.sort((x, y) => x.weight - y.weight || x.id - y.id); const [x, y] = trees.splice(0, 2); trees.push({ weight: x.weight + y.weight, id: serial++, leaves: [...x.leaves.map(([id, code]) => [id, '0' + code] as [number, string]), ...y.leaves.map(([id, code]) => [id, '1' + code] as [number, string])] }); }
  return trees[0].leaves.sort((x, y) => x[0] - y[0]).map(([, code]) => code);
}
const readable = (bits: string, codes: readonly string[]) => { let word = ''; for (const bit of bits) { word += bit; if (codes.includes(word)) word = ''; } return !word; };

export default topicSet('algo-huffman', '허프만 코드', [
  {
    id: 'AL-1901', title: '글자를 비트로', level: '입문', tags: ['코드표', '글자 바꾸기'],
    statement: '글자 A, B, C, D의 코드는 A가 0, B가 10, C가 110, D가 111입니다. 주어진 글을 비트로 바꾸세요. 사이를 띄우지 않고 이어 적습니다.',
    spec: { texts: [{ name: 's', what: '글', max: 10000, chars: 'A-D', pool: 'AABBCD', of: 'A, B, C, D' }] }, shape: 'one', output: '바꾼 비트를 한 줄로 출력하세요.',
    samples: [['ABAD', '0100111'], ['BBA', '10100']],
    hidden: [
      ['C가 있는 경우', 'CAC', '1100110'],
      ['D가 이어지는 경우', 'DDB', '11111110'],
      ['글자가 하나인 경우', 'A', '0'],
      ['네 글자가 모두 있는 경우', 'DCBA', '111110100'],
      ['글이 아주 긴 경우', () => 'ABCD'.repeat(2500), () => '010110111'.repeat(2500)],
    ],
    guide: {
      hints: ['ABAD의 첫 글자와 둘째 글자를 바꾸어 이어 적으면 무엇인가요?', '글자를 하나씩 보며 그 글자의 코드를 뒤에 붙이면 됩니다.', '글자마다 코드를 찾을 수 있는 표를 만듭니다. 글을 앞에서부터 보며 표에서 찾은 코드를 차례로 이어 출력합니다.'],
      method: '자주 나오는 A에 한 비트, 드문 C와 D에 세 비트를 준 코드입니다. 글자마다 두 비트씩 쓰는 것보다 짧은지는 글자가 나온 횟수에 달려 있습니다.',
      walk: 'A는 0, B는 10, A는 0, D는 111입니다. 이어 적으면 0100111입니다.',
      cost: '글자마다 한 번씩이므로 글의 길이만큼입니다.',
      python: '딕셔너리에 코드를 담고 join으로 이으면 간단합니다.',
      c: '코드를 문자열 배열에 담고 글자에서 A를 뺀 값을 번호로 쓰세요.',
      traps: [[[1, 4], 'C는 11이 아니라 110입니다. 11로 적으면 D의 앞부분과 헷갈립니다.'], [[2], '같은 글자가 이어져도 그대로 이어 적습니다.'], [[3], '글자가 하나여도 코드를 적습니다.'], [[5], '글자마다 출력 함수를 부르기보다 모아서 한 번에 출력하면 빠릅니다.']],
    },
    python: raw`codes = {"A": "0", "B": "10", "C": "110", "D": "111"}
print("".join(codes[letter] for letter in s))`,
    c: raw`const char *codes[] = {"0", "10", "110", "111"};
for (int i = 0; s[i] != '\0'; i++) {
    printf("%s", codes[s[i] - 'A']);
}
printf("\n");`,
    js: raw`const codes = { A: '0', B: '10', C: '110', D: '111' };
console.log([...s].map(letter => codes[letter]).join(''));`,
  },
  {
    id: 'AL-1902', title: '비트를 다시 글자로', level: '입문', tags: ['접두 코드', '앞에서부터 읽기'],
    statement: '글자 A, B, C, D의 코드는 A가 0, B가 10, C가 110, D가 111입니다. 글을 바꾼 비트가 띄어쓰기 없이 이어져 있습니다. 원래 글을 구하세요.',
    spec: { texts: [{ name: 's', what: '비트', max: 10000, chars: '01', pool: '01', of: '0과 1' }], extra: { note: '비트는 언제나 끝까지 글자로 나누어집니다.', check: ({ texts: [bits] }) => decodes(bits), fix: (values, { int, size }) => { values.texts[0] = encode(Array.from({ length: int(1, size) }, () => 'AABBCD'[int(0, 5)]).join('')); } } }, shape: 'one', output: '원래 글을 한 줄로 출력하세요.',
    samples: [['0100110', 'ABAC'], ['10100', 'BBA']],
    hidden: [
      ['D가 이어지는 경우', '111111', 'DD'],
      ['D 뒤에 B가 오는 경우', '11110', 'DB'],
      ['D 뒤에 C가 오는 경우', '1111100', 'DCA'],
      ['글자가 하나인 경우', '0', 'A'],
      ['비트가 아주 긴 경우', () => '010110111'.repeat(1111), () => 'ABCD'.repeat(1111)],
    ],
    guide: {
      hints: ['첫 비트가 0이면 어떤 글자인지 바로 알 수 있나요? 1이면 어떤가요?', '비트를 하나씩 모으다가 코드표에 있는 모양이 되면 그 글자로 정합니다. 접두 코드라서 더 기다릴 필요가 없습니다.', '빈 글에서 시작해 비트를 하나씩 붙입니다. 0이 나오거나 1이 셋 모이면 글자가 정해지므로 적고 다시 비웁니다.'],
      method: '허프만 트리로 읽는 것과 같습니다. 뿌리에서 비트를 따라 내려가다가 잎에 닿으면 글자를 적고 뿌리로 돌아갑니다.',
      walk: '0은 A, 10은 B, 0은 A, 110은 C입니다. 원래 글은 ABAC입니다.',
      cost: '비트를 한 번씩만 보므로 비트의 수만큼입니다.',
      python: '코드에서 글자를 찾는 딕셔너리를 만들고 모은 비트가 안에 있는지 봅니다.',
      c: '이어진 1의 수만 세어도 어떤 글자인지 알 수 있습니다.',
      traps: [[[1, 2, 3], '1이 셋 모이면 D로 끝내고 다시 세기 시작해야 합니다. 0이 나올 때까지 기다리지 마세요.'], [[4], '한 비트만으로도 글자가 됩니다.'], [[5], '앞에서부터 잘라 내며 문자열을 새로 만들면 느려집니다.']],
    },
    python: raw`letters = {"0": "A", "10": "B", "110": "C", "111": "D"}
word, text = "", []
for bit in s:
    word += bit
    if word in letters:
        text.append(letters[word])
        word = ""
print("".join(text))`,
    c: raw`int ones = 0;
for (int i = 0; s[i] != '\0'; i++) {
    if (s[i] == '1') {
        ones++;
    }
    if (s[i] == '0' || ones == 3) {  // 글자가 정해졌다
        printf("%c", s[i] == '0' ? 'A' + ones : 'D');
        ones = 0;
    }
}
printf("\n");`,
    js: raw`const letters = { 0: 'A', 10: 'B', 110: 'C', 111: 'D' };
let word = '', text = '';
for (const bit of s) {
  word += bit;
  if (letters[word]) {
    text += letters[word];
    word = '';
  }
}
console.log(text);`,
  },
  {
    id: 'AL-1903', title: '합칠 때마다 생기는 값', level: '입문', tags: ['가장 작은 둘', '다시 넣기'],
    statement: '글자 N가지가 나온 횟수가 있습니다. 가장 작은 두 값을 꺼내 더하고 그 합을 다시 넣는 일을 값이 하나 남을 때까지 되풀이합니다. 더할 때마다 생긴 합을 차례대로 구하세요.',
    spec: counts(1000), shape: 'line', output: '합을 생긴 순서대로 공백으로 구분해 출력하세요.',
    samples: [['4\n7 3 2 4', '5 9 16'], ['2\n5 5', '10']],
    hidden: [
      ['합이 남은 값보다 큰 경우', '4\n5 6 7 8', '11 15 26'],
      ['모두 같은 경우', '4\n1 1 1 1', '2 2 4'],
      ['합끼리 더하는 경우', '5\n3 3 3 3 20', '6 6 12 32'],
      ['글자가 두 가지인 경우', '2\n10000 1', '10001'],
      ['글자가 아주 많은 경우', () => '1000\n' + repeat(1000, () => 1), () => { const line = Array<number>(1000).fill(1), out: number[] = []; while (line.length > 1) { line.sort((x, y) => x - y); const sum = line.shift()! + line.shift()!; out.push(sum); line.push(sum); } return out.join(' '); }],
    ],
    guide: {
      hints: ['7, 3, 2, 4에서 처음에 꺼내는 두 값은 무엇이고, 그다음 남는 값은 무엇인가요?', '합을 다시 넣은 뒤에는 가장 작은 두 값이 달라질 수 있습니다. 꺼낼 때마다 다시 찾아야 합니다.', '값을 최소 힙에 모두 넣습니다. 힙에 둘 넘게 남아 있는 동안 두 번 꺼내 더하고, 합을 적은 뒤 다시 넣습니다.'],
      method: '이 합들이 허프만 트리의 안쪽 노드입니다. 모두 더하면 글 전체의 비트 수가 됩니다.',
      walk: '2와 3으로 5, 남은 4와 5로 9, 7과 9로 16입니다.',
      cost: '힙을 쓰면 N에 로그 N을 곱한 만큼입니다. 매번 훑으면 N의 제곱입니다.',
      python: 'heapq 모듈의 함수로 목록을 최소 힙으로 쓸 수 있습니다.',
      c: '정렬된 배열에서 앞의 둘을 빼고 합을 알맞은 자리에 끼워도 됩니다.',
      traps: [[[1, 3], '지금까지의 합에 다음 값을 계속 더하는 것이 아닙니다. 남은 값 둘이 합보다 작을 수 있습니다.'], [[2], '값이 같아도 하나씩 따로 꺼냅니다.'], [[4], '두 가지면 한 번만 더합니다.'], [[5], '꺼낼 때마다 전체를 정렬하면 느릴 수 있습니다.']],
    },
    python: raw`import heapq
heapq.heapify(a)
sums = []
while len(a) > 1:
    joined = heapq.heappop(a) + heapq.heappop(a)
    sums.append(joined)
    heapq.heappush(a, joined)
print(*sums)`,
    c: { top: raw`int take(int line[], int *n) {  // 가장 작은 값을 꺼낸다
    int best = 0;
    for (int i = 1; i < *n; i++) {
        if (line[i] < line[best]) {
            best = i;
        }
    }
    int value = line[best];
    line[best] = line[--*n];
    return value;
}`, body: raw`while (n > 1) {
    int joined = take(a, &n);
    joined += take(a, &n);
    a[n++] = joined;
    printf("%d%s", joined, n > 1 ? " " : "\n");
}` },
    js: raw`const sums = [];
while (a.length > 1) {
  a.sort((x, y) => x - y);
  const joined = a.shift() + a.shift();
  sums.push(joined);
  a.push(joined);
}
console.log(sums.join(' '));`,
  },
  {
    id: 'AL-1904', title: '편지를 줄이면 몇 비트', level: '기초', tags: ['글자 세기', '비트 수'],
    statement: '영어 소문자로 쓴 편지가 있습니다. 허프만 코드로 바꾸었을 때 편지 전체가 몇 비트인지 구하세요. 글자가 한 가지뿐이면 그 글자의 코드는 한 비트로 합니다.',
    spec: { texts: [{ name: 's', what: '편지', max: 100000, chars: 'a-z', pool: 'aaabbcd', of: '영어 소문자' }] }, shape: 'one', output: '비트 수를 출력하세요.',
    samples: [['aabac', '7'], ['abcd', '8']],
    hidden: [
      ['글자가 한 가지뿐인 경우', 'zzzz', '4'],
      ['한 글자만 있는 경우', 'q', '1'],
      ['횟수의 차이가 큰 경우', 'aaaaaaaabbccd', '21'],
      ['두 가지 글자인 경우', 'ababb', '5'],
      ['편지가 아주 긴 경우', () => 'abcdefghijklmnop'.repeat(6250), '400000'],
    ],
    guide: {
      hints: ['aabac에는 어떤 글자가 몇 번씩 나오나요?', '글자마다 횟수를 센 다음, 가장 작은 두 값을 합치는 일을 되풀이합니다. 코드를 직접 만들지 않아도 비트 수를 알 수 있습니다.', '횟수를 모두 힙에 넣습니다. 두 번 꺼내 더한 값을 답에 더하고 다시 넣는 일을 하나 남을 때까지 합니다. 처음부터 하나뿐이면 편지의 길이가 답입니다.'],
      method: '두 나무를 합치면 그 안의 모든 글자의 코드가 한 비트씩 길어집니다. 늘어나는 비트는 두 값의 합과 같습니다. 그래서 합을 모두 더하면 전체 비트 수입니다.',
      walk: 'a가 3번, b와 c가 1번씩입니다. 1과 1을 합쳐 2, 2와 3을 합쳐 5이므로 모두 7비트입니다.',
      cost: '글자를 세는 데 편지의 길이만큼 걸립니다. 글자는 많아야 26가지라 합치는 일은 금방 끝납니다.',
      python: 'Counter를 쓰면 글자마다의 횟수를 한 번에 셉니다.',
      c: '26칸 배열에 횟수를 세고, 0인 칸은 나무로 치지 않습니다.',
      traps: [[[1, 2], '글자가 한 가지면 합칠 것이 없어 0이 되기 쉽습니다. 글자마다 한 비트로 세세요.'], [[3], '편지의 길이가 아니라 합칠 때 생긴 값을 모두 더합니다.'], [[4], '두 가지면 저마다 한 비트입니다.'], [[5], '편지에서 글자를 찾을 때마다 처음부터 훑으면 느립니다.']],
    },
    python: raw`import heapq
from collections import Counter
heap = list(Counter(s).values())
heapq.heapify(heap)
bits = len(s) if len(heap) == 1 else 0
while len(heap) > 1:
    joined = heapq.heappop(heap) + heapq.heappop(heap)
    bits += joined
    heapq.heappush(heap, joined)
print(bits)`,
    c: raw`int count[26] = {0}, kinds = 0, bits = 0;
for (int i = 0; s[i] != '\0'; i++) {
    count[s[i] - 'a']++;
}
for (int i = 0; i < 26; i++) {
    if (count[i] > 0) {
        count[kinds++] = count[i];
    }
}
if (kinds == 1) {
    bits = count[0];
}
while (kinds > 1) {
    for (int pick = 0; pick < 2; pick++) {  // 작은 둘을 맨 뒤로 보낸다
        for (int i = 0; i < kinds - 1 - pick; i++) {
            if (count[i] < count[i + 1]) {
                int keep = count[i];
                count[i] = count[i + 1];
                count[i + 1] = keep;
            }
        }
    }
    count[kinds - 2] += count[kinds - 1];
    kinds--;
    bits += count[kinds - 1];
}
printf("%d\n", bits);`,
    js: raw`const count = {};
for (const letter of s) count[letter] = (count[letter] ?? 0) + 1;
const trees = Object.values(count);
let bits = trees.length === 1 ? s.length : 0;
while (trees.length > 1) {
  trees.sort((x, y) => x - y);
  const joined = trees.shift() + trees.shift();
  bits += joined;
  trees.push(joined);
}
console.log(bits);`,
  },
  {
    id: 'AL-1905', title: '글자마다 코드의 길이', level: '기초', tags: ['나무의 깊이', '같은 값의 차례'],
    statement: '글자 N가지가 나온 횟수로 허프만 트리를 만듭니다. ' + rule + '글자마다 코드의 길이, 곧 뿌리에서 그 글자까지 내려가는 횟수를 구하세요.',
    spec: counts(200, [1, 5]), shape: 'line', output: '주어진 글자의 순서대로 코드의 길이를 공백으로 구분해 출력하세요.',
    samples: [['4\n7 3 2 4', '1 3 3 2'], ['3\n1 4 2', '2 1 2']],
    hidden: [
      ['합친 나무와 값이 같은 글자가 있는 경우', '4\n1 1 2 2', '2 2 2 2'],
      ['모두 같은 경우', '4\n3 3 3 3', '2 2 2 2'],
      ['한쪽으로 깊어지는 경우', '5\n1 1 2 4 8', '4 4 3 2 1'],
      ['글자가 두 가지인 경우', '2\n9 1', '1 1'],
      ['글자가 많은 경우', () => '128\n' + repeat(128, () => 7), () => repeat(128, () => 7)],
    ],
    guide: {
      hints: ['예시 1에서 2와 3을 합치면 두 글자는 뿌리에서 얼마나 멀어지나요?', '합칠 때마다 그 안에 든 모든 글자가 한 칸씩 깊어집니다. 또는 나무를 다 만든 뒤 위에서부터 내려가며 깊이를 적어도 됩니다.', '합친 노드마다 왼쪽과 오른쪽 번호를 적어 둡니다. 가장 나중에 만든 노드가 뿌리입니다. 뿌리의 깊이를 0으로 두고, 나중에 만든 노드부터 거꾸로 보며 두 자식의 깊이를 하나 크게 적습니다.'],
      method: '자식은 부모보다 먼저 만들어지므로 번호를 거꾸로 훑으면 재귀 없이도 깊이를 모두 구할 수 있습니다.',
      walk: '2와 3이 5로, 4와 5가 9로, 7과 9가 16으로 합쳐집니다. 7은 1, 4는 2, 3과 2는 3만큼 내려갑니다. 순서대로 1 3 3 2입니다.',
      cost: '힙을 쓰면 N에 로그 N을 곱한 만큼입니다.',
      python: '힙에 값과 번호를 묶어 넣으면 값이 같을 때 번호가 작은 것이 먼저 나옵니다.',
      c: '노드가 모두 2N보다 하나 적으므로 배열을 두 배로 잡으세요.',
      traps: [[[1], '값이 같으면 처음부터 있던 글자를 합친 나무보다 먼저 고릅니다. 차례를 바꾸면 길이가 달라집니다.'], [[2], '글자의 수가 2의 거듭제곱이고 횟수가 같으면 길이도 모두 같습니다.'], [[3, 4], '가장 많이 나온 글자의 길이가 가장 짧은지 확인하세요.'], [[5], '합칠 때마다 안의 글자를 모두 찾아 늘려도 되지만 느려질 수 있습니다.']],
    },
    python: { top: pyTree, body: raw`left, right, weight = build(a)
depth = [0] * len(weight)
for node in range(len(weight) - 1, n - 1, -1):  # 뿌리부터 거꾸로 내려간다
    depth[left[node]] = depth[right[node]] = depth[node] + 1
print(*depth[:n])` },
    c: { top: cTree(200), body: raw`int depth[400] = {0};
build(a, n);
for (int node = total - 1; node >= n; node--) {  // 뿌리부터 거꾸로 내려간다
    depth[left[node]] = depth[right[node]] = depth[node] + 1;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", depth[i]);
}
printf("\n");` },
    js: { top: jsTree, body: raw`const depth = Array(n).fill(0);
const walk = (node, down) => {
  if (!node.left) depth[node.id] = down;
  else {
    walk(node.left, down + 1);
    walk(node.right, down + 1);
  }
};
walk(build(a), 0);
console.log(depth.join(' '));` },
  },
  {
    id: 'AL-1906', title: '이 길이로 코드를 만들 수 있을까', level: '기초', tags: ['접두 코드', '남은 자리'],
    statement: '글자 N가지마다 쓰고 싶은 코드의 길이를 정했습니다. 어떤 코드도 다른 코드의 앞부분이 되지 않게 하면서 그 길이대로 0과 1의 코드를 만들 수 있는지 알아보세요.',
    spec: { head: [{ name: 'n', what: '글자의 가짓수', low: 1, high: 1000, small: [1, 6] }], lists: [{ name: 'a', count: 'n', what: '코드의 길이', low: 1, high: 30, small: [1, 4] }] }, shape: 'one', output: '만들 수 있으면 1, 없으면 0을 출력하세요.',
    samples: [['3\n1 3 3', '1'], ['3\n1 1 2', '0']],
    hidden: [
      ['자리를 꼭 맞게 쓰는 경우', '4\n1 2 3 3', '1'],
      ['하나 때문에 넘치는 경우', '5\n1 2 3 3 30', '0'],
      ['글자가 하나인 경우', '1\n1', '1'],
      ['같은 길이가 가득 찬 경우', '4\n2 2 2 2', '1'],
      ['긴 것이 먼저 나오는 경우', '4\n3 3 1 2', '1'],
      ['글자가 많은 경우', () => '1000\n' + repeat(1000, () => 10), '1'],
    ],
    guide: {
      hints: ['코드 하나를 0으로 정하면, 0으로 시작하는 다른 코드를 쓸 수 있나요?', '길이가 1인 코드는 전체 자리의 절반을, 2인 코드는 4분의 1을 차지합니다. 차지한 자리를 모두 더해 전체를 넘지 않으면 됩니다.', '가장 긴 길이인 30을 기준으로 전체 자리를 2의 30제곱으로 봅니다. 길이가 L인 코드는 2의 30-L제곱만큼 차지합니다. 합이 전체보다 크지 않으면 만들 수 있습니다.'],
      method: '나무로 생각하면 잎 하나를 정할 때 그 아래의 자리를 모두 쓰지 못하게 되는 것입니다. 이 조건을 크래프트 부등식이라고 합니다. 만들 때는 짧은 것부터 정하면 됩니다.',
      walk: '길이 1은 절반, 길이 3 두 개는 8분의 1씩 차지해 모두 4분의 3입니다. 전체를 넘지 않으므로 답은 1입니다.',
      cost: '길이를 한 번씩만 보므로 N만큼입니다.',
      python: '나눗셈으로 소수를 더하기보다 정수로 계산하면 어긋날 일이 없습니다.',
      c: '합이 int를 넘을 수 있으므로 long long에 담으세요.',
      traps: [[[1, 4], '꼭 맞게 가득 차는 것도 됩니다.'], [[2], '아주 긴 코드 하나도 자리를 차지합니다.'], [[3], '글자가 하나여도 길이가 1이면 만들 수 있습니다.'], [[5], '주어진 순서는 상관없습니다. 자리의 합만 보세요.'], [[6], '코드를 실제로 하나씩 만들어 견주면 느려집니다.']],
    },
    python: raw`used = sum(2 ** (30 - length) for length in a)
print(1 if used <= 2 ** 30 else 0)`,
    c: raw`long long used = 0;
for (int i = 0; i < n; i++) {
    used += 1LL << (30 - a[i]);
}
printf("%d\n", used <= 1LL << 30);`,
    js: raw`const used = a.reduce((sum, length) => sum + 2 ** (30 - length), 0);
console.log(used <= 2 ** 30 ? 1 : 0);`,
  },
  {
    id: 'AL-1907', title: 'M번 합친 뒤의 리스트', level: '기초', tags: ['정렬된 리스트', '중간 과정'],
    statement: '글자 N가지가 나온 횟수를 작은 것부터 늘어놓은 리스트가 있습니다. 맨 앞의 두 값을 빼서 더하고, 그 합을 리스트가 작은 것부터 놓이는 자리에 다시 넣습니다. 이 일을 M번 한 뒤의 리스트를 구하세요. 주어지는 횟수는 정렬되어 있지 않습니다.',
    spec: counts(1000, [1, 9], [{ name: 'm', what: '합치는 횟수', low: 0, high: 999, small: [0, 4] }]), shape: 'line', output: '리스트의 값을 앞에서부터 공백으로 구분해 출력하세요. 값이 하나 남으면 더 합치지 않습니다.',
    samples: [['5 2\n9 1 4 2 8', '7 8 9'], ['3 9\n1 2 3', '6']],
    hidden: [
      ['합이 가운데 들어가는 경우', '5 1\n2 3 4 9 20', '4 5 9 20'],
      ['합이 맨 뒤로 가는 경우', '4 1\n5 5 6 7', '6 7 10'],
      ['한 번도 합치지 않는 경우', '4 0\n4 1 3 2', '1 2 3 4'],
      ['꼭 하나 남을 때까지 합치는 경우', '4 3\n1 1 1 1', '4'],
      ['글자가 많은 경우', () => '1000 500\n' + repeat(1000, i => i % 2 + 1), () => { const line = Array.from({ length: 1000 }, (_, i) => i % 2 + 1); for (let k = 0; k < 500; k++) { line.sort((x, y) => x - y); line.push(line.shift()! + line.shift()!); } return line.sort((x, y) => x - y).join(' '); }],
    ],
    guide: {
      hints: ['예시 1을 정렬하면 어떤 리스트이고, 처음 두 값의 합은 어디에 들어가야 하나요?', '리스트가 언제나 정렬되어 있으면 작은 둘은 맨 앞에 있습니다. 합을 넣을 자리만 앞에서부터 찾으면 됩니다.', '먼저 정렬합니다. M번 되풀이하며 앞의 둘을 빼고, 합보다 작은 값들을 지나 처음으로 크거나 같은 값 앞에 합을 끼웁니다. 하나 남으면 멈춥니다.'],
      method: '연결 리스트로 만들면 빼는 일은 머리를 옮기기만 하면 되고, 넣는 일은 앞뒤 노드를 다시 잇는 일입니다. 시험에서는 그 잇는 코드를 묻기도 합니다.',
      walk: '정렬하면 1 2 4 8 9입니다. 1과 2로 3을 만들어 3 4 8 9, 3과 4로 7을 만들어 7 8 9가 됩니다.',
      cost: '넣을 자리를 찾는 데 많아야 N이므로 N에 M을 곱한 만큼입니다.',
      python: 'bisect 모듈의 insort는 정렬된 자리에 넣어 줍니다.',
      c: '뒤의 값을 한 칸씩 밀면서 합을 넣을 자리를 만들면 됩니다.',
      traps: [[[1, 2], '합을 언제나 맨 앞이나 맨 뒤에 넣지 마세요. 크기에 맞는 자리를 찾습니다.'], [[3], 'M이 0이면 정렬만 한 리스트입니다.'], [[4], '하나 남으면 M번을 채우지 못했어도 멈춥니다.'], [[5], '되풀이할 때마다 빠뜨린 값이 없는지 개수를 확인하세요.']],
    },
    python: raw`from bisect import insort
a.sort()
for _ in range(min(m, n - 1)):
    joined = a[0] + a[1]
    a = a[2:]
    insort(a, joined)  # 정렬된 자리에 넣는다
print(*a)`,
    c: raw`for (int i = 1; i < n; i++) {  // 먼저 작은 것부터 놓는다
    int value = a[i], at = i;
    while (at > 0 && a[at - 1] > value) {
        a[at] = a[at - 1];
        at--;
    }
    a[at] = value;
}
for (int k = 0; k < m && n > 1; k++) {
    int joined = a[0] + a[1], at = 0;
    while (at + 2 < n && a[at + 2] < joined) {  // 합보다 작은 값을 앞으로 당긴다
        a[at] = a[at + 2];
        at++;
    }
    a[at] = joined;
    for (int i = at + 1; i < n - 1; i++) {
        a[i] = a[i + 1];
    }
    n--;
}
for (int i = 0; i < n; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`a.sort((x, y) => x - y);
for (let k = 0; k < m && a.length > 1; k++) {
  const joined = a.shift() + a.shift();
  const at = a.findIndex(value => value >= joined); // 정렬된 자리에 넣는다
  a.splice(at < 0 ? a.length : at, 0, joined);
}
console.log(a.join(' '));`,
  },
  {
    id: 'AL-1908', title: '뿌리부터 적은 허프만 트리', level: '중급', tags: ['전위 순회', '나무 만들기'],
    statement: '글자 N가지가 나온 횟수로 허프만 트리를 만듭니다. ' + rule + '완성된 트리를 전위 순회하며 만나는 노드의 값을 모두 적으세요. 전위 순회는 자기 자신, 왼쪽, 오른쪽의 차례로 들르는 것입니다.',
    spec: counts(200, [1, 7]), shape: 'line', output: '들른 노드의 값을 차례로 공백으로 구분해 출력하세요.',
    samples: [['4\n7 3 2 4', '16 7 9 4 5 2 3'], ['2\n6 1', '7 1 6']],
    hidden: [
      ['합친 나무가 왼쪽에 오는 경우', '4\n1 2 9 5', '17 8 3 1 2 5 9'],
      ['합친 나무끼리 합치는 경우', '4\n5 6 7 8', '26 11 5 6 15 7 8'],
      ['합친 나무와 글자의 값이 같은 경우', '4\n1 1 2 5', '9 4 2 2 1 1 5'],
      ['모두 같은 경우', '3\n2 2 2', '6 2 4 2 2'],
      ['글자가 많은 경우', () => '128\n' + repeat(128, () => 1), () => { const go = (size: number): number[] => size === 1 ? [1] : [size, ...go(size / 2), ...go(size / 2)]; return go(128).join(' '); }],
    ],
    guide: {
      hints: ['가장 나중에 합친 두 나무는 무엇이고, 어느 쪽이 왼쪽인가요?', '나무를 다 만든 다음에 순회합니다. 합칠 때 왼쪽과 오른쪽이 누구인지 적어 두어야 합니다.', '값과 번호를 함께 다루며 작은 둘을 고르고, 새 노드에 두 번호를 적습니다. 나무가 하나 남으면 그 노드에서 시작해 자기 값을 적고 왼쪽, 오른쪽을 차례로 들릅니다.'],
      method: '먼저 고른 것이 왼쪽이므로 왼쪽 자식의 값은 오른쪽 자식의 값보다 크지 않습니다. 순회한 값으로 스스로 검산할 수 있습니다.',
      walk: '2와 3이 5, 4와 5가 9, 7과 9가 16입니다. 뿌리 16에서 왼쪽 7, 오른쪽 9로 가서 4, 다시 5와 그 아래 2, 3입니다.',
      cost: '노드는 2N보다 하나 적으므로 순회는 금방 끝납니다. 만드는 데 드는 시간이 대부분입니다.',
      python: '스택에 오른쪽을 먼저 넣으면 재귀 없이도 왼쪽부터 들릅니다.',
      c: '재귀 함수에서 자식이 없으면 바로 돌아오게 하세요.',
      traps: [[[1], '합친 나무가 언제나 오른쪽인 것은 아닙니다. 먼저 고른 것이 왼쪽입니다.'], [[2], '남은 글자 둘이 합친 나무보다 작으면 글자끼리 합칩니다.'], [[3], '값이 같으면 먼저 만들어진 글자를 먼저 고릅니다.'], [[4, 5], '값이 같은 노드가 여럿이어도 번호로 구별해야 합니다.']],
    },
    python: { top: pyTree, body: raw`left, right, weight = build(a)
order, stack = [], [len(weight) - 1]
while stack:
    node = stack.pop()
    order.append(weight[node])
    if node >= n:  # 합친 노드에만 자식이 있다
        stack += [right[node], left[node]]
print(*order)` },
    c: { top: cTree(200) + raw`

void visit(int node) {
    printf("%s%d", node == total - 1 ? "" : " ", weight[node]);
    if (left[node] >= 0) {
        visit(left[node]);
        visit(right[node]);
    }
}`, body: raw`build(a, n);
visit(total - 1);
printf("\n");` },
    js: { top: jsTree, body: raw`const visit = node => node.left ? [node.weight, ...visit(node.left), ...visit(node.right)] : [node.weight];
console.log(visit(build(a)).join(' '));` },
  },
  {
    id: 'AL-1909', title: '세 갈래로 나누는 코드', level: '중급', tags: ['세 개씩 합치기', '모자란 자리'],
    statement: '0과 1 대신 0, 1, 2의 세 가지 신호를 쓰는 무전기가 있습니다. 글자 N가지가 나온 횟수를 알 때, 어떤 코드도 다른 코드의 앞부분이 되지 않게 코드를 만듭니다. 글 전체에 드는 신호의 수가 가장 적을 때 그 수를 구하세요.',
    spec: counts(1000), shape: 'one', output: '신호의 수를 출력하세요.',
    samples: [['5\n1 2 3 4 5', '21'], ['3\n9 9 9', '27']],
    hidden: [
      ['한 자리가 남는 경우', '4\n1 1 8 8', '20'],
      ['글자가 두 가지인 경우', '2\n5 6', '11'],
      ['짝수 가지이고 횟수가 같은 경우', '6\n1 1 1 1 1 1', '11'],
      ['꼭 맞게 나누어지는 경우', '7\n1 1 1 1 1 1 1', '13'],
      ['글자가 아주 많은 경우', () => '729\n' + repeat(729, () => 1), String(729 * 6)],
    ],
    guide: {
      hints: ['글자가 네 가지일 때 처음부터 셋을 합치면 마지막에 몇 개가 남나요?', '셋씩 합치면 나무가 두 개씩 줄어듭니다. 마지막에 꼭 하나가 남으려면 처음의 수가 홀수여야 합니다. 모자라면 가장 아래에 빈자리를 두는 편이 낫습니다.', '가짓수가 짝수이면 횟수가 0인 글자를 하나 더 넣습니다. 그다음 가장 작은 셋을 꺼내 합치고, 합을 답에 더한 뒤 다시 넣는 일을 하나 남을 때까지 합니다.'],
      method: '빈자리는 어딘가에 꼭 생깁니다. 뿌리 가까이에 두면 많이 나온 글자가 더 깊이 내려가므로, 가장 깊은 곳에 두어야 손해가 없습니다.',
      walk: '1, 2, 3을 합쳐 6, 남은 4, 5, 6을 합쳐 15입니다. 더하면 21입니다.',
      cost: '힙을 쓰면 N에 로그 N을 곱한 만큼입니다.',
      python: '꺼내는 일을 세 번 하는 것을 되풀이로 적으면 짧습니다.',
      c: '0을 하나 더 넣을 수 있게 배열을 넉넉하게 잡으세요.',
      traps: [[[1, 3], '가짓수가 짝수이면 처음 합칠 때 둘만 합쳐야 합니다. 마지막에 둘이 남게 두면 답이 커집니다.'], [[2], '두 가지면 저마다 신호 하나입니다.'], [[4], '홀수이면 빈자리를 넣지 않습니다.'], [[5], '셋을 고를 때마다 전체를 정렬하면 느릴 수 있습니다.']],
    },
    python: raw`import heapq
if n % 2 == 0:
    a.append(0)  # 모자란 자리를 가장 아래에 둔다
heapq.heapify(a)
signals = 0
while len(a) > 1:
    joined = sum(heapq.heappop(a) for _ in range(3))
    signals += joined
    heapq.heappush(a, joined)
print(signals)`,
    c: { top: raw`int take(int line[], int *n) {  // 가장 작은 값을 꺼낸다
    int best = 0;
    for (int i = 1; i < *n; i++) {
        if (line[i] < line[best]) {
            best = i;
        }
    }
    int value = line[best];
    line[best] = line[--*n];
    return value;
}`, body: raw`int line[1001], signals = 0;
for (int i = 0; i < n; i++) {
    line[i] = a[i];
}
if (n % 2 == 0) {
    line[n++] = 0;  // 모자란 자리를 가장 아래에 둔다
}
while (n > 1) {
    int joined = take(line, &n);
    joined += take(line, &n);
    joined += take(line, &n);
    signals += joined;
    line[n++] = joined;
}
printf("%d\n", signals);` },
    js: raw`if (n % 2 === 0) a.push(0); // 모자란 자리를 가장 아래에 둔다
let signals = 0;
while (a.length > 1) {
  a.sort((x, y) => x - y);
  const joined = a.shift() + a.shift() + a.shift();
  signals += joined;
  a.push(joined);
}
console.log(signals);`,
  },
  {
    id: 'AL-1910', title: '나무를 따라 읽는 비밀 편지', level: '중급', tags: ['나무 만들기', '비트 읽기'],
    statement: '글자 N가지가 나온 횟수로 허프만 트리를 만듭니다. ' + rule + '왼쪽으로 내려가면 0, 오른쪽으로 내려가면 1입니다. 이 트리로 바꾼 비트를 읽어, 나온 글자의 번호를 차례로 구하세요. 글자의 번호는 주어진 순서대로 1번부터입니다.',
    spec: { texts: [{ name: 's', what: '비트', max: 10000, chars: '01', pool: '01', of: '0과 1' }], ...counts(100, [1, 6]), extra: { note: '비트는 언제나 끝까지 글자로 나누어집니다.', check: ({ texts: [bits], lists: { a } }) => readable(bits, codesOf(a[0])), fix: (values, { int, size }) => { const codes = codesOf(values.lists.a[0]); values.texts[0] = Array.from({ length: int(2, size) }, () => codes[int(0, codes.length - 1)]).join(''); } } }, shape: 'line', output: '글자의 번호를 차례로 공백으로 구분해 출력하세요.',
    samples: [['0111010\n4\n7 3 2 4', '1 2 1 4'], ['10\n2\n3 5', '2 1']],
    hidden: [
      ['합친 나무가 왼쪽에 오는 경우', '0001\n3\n1 1 5', '1 2'],
      ['값이 같은 글자가 있는 경우', '00011011\n4\n2 2 2 2', '1 2 3 4'],
      ['같은 글자가 이어지는 경우', '010101\n3\n9 1 2', '3 3 3'],
      ['합친 나무끼리 합치는 경우', '11100100\n4\n5 6 7 8', '4 3 2 1'],
      ['비트가 아주 긴 경우', () => '01'.repeat(5000) + '\n4\n1 1 1 1', () => repeat(5000, () => 2)],
    ],
    guide: {
      hints: ['예시 1의 트리에서 첫 비트 0을 따라가면 어떤 글자인가요?', '먼저 횟수로 트리를 만들고, 그다음 비트를 읽습니다. 글자에 닿았는지는 자식이 있는지로 알 수 있습니다.', '뿌리에 서서 비트를 하나씩 봅니다. 0이면 왼쪽, 1이면 오른쪽으로 내려갑니다. 글자에 닿으면 번호를 적고 뿌리로 돌아갑니다.'],
      method: '받는 사람도 같은 횟수와 같은 규칙으로 트리를 만들면 똑같은 코드를 얻습니다. 그래서 값이 같을 때 고르는 차례까지 정해 두어야 합니다.',
      walk: '코드는 1번이 0, 4번이 10, 3번이 110, 2번이 111입니다. 0, 111, 0, 10으로 나누면 1 2 1 4입니다.',
      cost: '트리를 만든 뒤에는 비트를 한 번씩만 봅니다.',
      python: '합친 노드의 번호는 N보다 작지 않으므로 글자인지 바로 알 수 있습니다.',
      c: '비트를 다 읽었을 때 뿌리에 있는지 보면 검산이 됩니다.',
      traps: [[[1], '합친 나무가 먼저 고른 것이면 왼쪽입니다. 언제나 오른쪽에 두지 마세요.'], [[2, 4], '값이 같으면 먼저 만들어진 것부터 고릅니다.'], [[3], '글자를 적을 때마다 뿌리로 돌아가야 합니다.'], [[5], '비트마다 코드표 전체를 견주면 느려집니다.']],
    },
    python: { top: pyTree, body: raw`left, right, weight = build(a)
root = len(weight) - 1
node, found = root, []
for bit in s:
    node = left[node] if bit == "0" else right[node]
    if node < n:  # 글자에 닿았다
        found.append(node + 1)
        node = root
print(*found)` },
    c: { top: cTree(100), body: raw`build(a, n);
int node = total - 1, printed = 0;
for (int i = 0; s[i] != '\0'; i++) {
    node = s[i] == '0' ? left[node] : right[node];
    if (node < n) {  // 글자에 닿았다
        printf("%s%d", printed++ ? " " : "", node + 1);
        node = total - 1;
    }
}
printf("\n");` },
    js: { top: jsTree, body: raw`const root = build(a), found = [];
let node = root;
for (const bit of s) {
  node = bit === '0' ? node.left : node.right;
  if (!node.left) { // 글자에 닿았다
    found.push(node.id + 1);
    node = root;
  }
}
console.log(found.join(' '));` },
  },
]);
