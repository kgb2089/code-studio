import { raw, repeat, topicSet, type InputSpec } from './spec';

const list = (count: string, what: string, max: number, low: number, high: number, small: readonly [number, number]): InputSpec =>
  ({ head: [{ name: 'n', what: count, low: 1, high: max }], lists: [{ name: 'a', count: 'n', what, low, high, small }] });
const closed = (s: string) => { let depth = 0; for (const c of s) { depth += c === '(' ? 1 : -1; if (depth < 0) return false; } return depth === 0; };
/** 숫자 두 개와 기호가 남지 않게 맞아떨어지는 후위 표기식인지 본다. */
const postfix = (s: string) => { let count = 0; for (const c of s) { if (/\d/.test(c)) count++; else if (--count < 1) return false; } return count === 1; };

export default topicSet('ds-stack', '스택', [
  {
    id: 'DS-0501', title: '상자 속의 상자 속의 상자', level: '입문', tags: ['괄호', '깊이'],
    statement: '상자를 열 때 여는 괄호를, 닫을 때 닫는 괄호를 적었습니다. 상자 안에 상자가 들어 있을 수 있습니다. 가장 많을 때 상자 몇 개가 동시에 열려 있었나요?',
    spec: { texts: [{ name: 's', what: '기록', max: 1000, chars: '()', pool: '()', of: '괄호' }],
      extra: { note: '괄호는 언제나 짝이 맞습니다.', check: ({ texts }) => closed(texts[0]), fix: (values, { int, size }) => {
        let open = int(1, Math.floor(size / 2) + 3), depth = 0, s = '';
        while (open || depth) if (open && (!depth || int(0, 1))) { s += '('; open--; depth++; } else { s += ')'; depth--; }
        values.texts[0] = s; } } }, shape: 'one',
    output: '동시에 열려 있던 상자 수의 최댓값을 출력하세요.',
    samples: [['(()(()))', '3'], ['()()', '1']],
    hidden: [
      ['상자가 하나인 경우', '()', '1'],
      ['가장 깊은 곳이 앞에 있는 경우', '((()))()(())', '3'],
      ['얕은 상자가 많은 경우', '(()()()()())', '2'],
      ['모두 겹친 가장 긴 기록', () => '('.repeat(500) + ')'.repeat(500), '500'],
      ['하나씩 여닫는 가장 긴 기록', () => '()'.repeat(500), '1'],
    ],
    guide: {
      hints: ['여는 괄호를 만날 때마다 접시를 하나 쌓고, 닫는 괄호를 만나면 하나 내려 보세요.', '쌓인 접시의 수가 바로 지금 열려 있는 상자의 수입니다. 가장 높았던 때를 기억하면 됩니다.', '높이를 0에서 시작해 여는 괄호면 1을 더하고 닫는 괄호면 1을 뺍니다. 더할 때마다 가장 높은 값과 견줍니다.'],
      method: '무엇을 쌓았는지는 필요 없고 몇 개인지만 필요하므로 스택 대신 수 하나로 충분합니다. 여는 괄호의 전체 수가 아니라 동시에 열린 수입니다.',
      walk: '두 번 열어 2, 하나 닫아 1, 다시 두 번 열어 3까지 갑니다. 그 뒤로는 닫기만 하므로 답은 3입니다.',
      cost: '기록을 한 번 훑으므로 길이에 비례합니다.',
      python: '스택으로 풀려면 append와 pop을 쓰고 len으로 높이를 봅니다.',
      c: '닫는 괄호인지는 else로 처리하면 됩니다. 다른 글자는 없습니다.',
      traps: [[[1, 5], '여닫기를 되풀이해도 겹치지 않으면 1입니다. 여는 괄호를 모두 세지 마세요.'], [[2], '가장 깊은 때가 지나간 뒤에도 그 값을 잃지 않아야 합니다.'], [[3], '옆에 나란히 있는 상자는 겹친 것이 아닙니다.'], [[4], '마지막까지 열기만 한 뒤 닫는 경우도 확인하세요.']],
    },
    python: raw`stack = []
deepest = 0
for mark in s:
    if mark == "(":
        stack.append(mark)
        deepest = max(deepest, len(stack))
    else:
        stack.pop()
print(deepest)`,
    c: raw`int depth = 0, deepest = 0;  // 쌓인 수만 있으면 된다
for (int i = 0; s[i] != '\0'; i++) {
    if (s[i] == '(') {
        depth++;
        if (depth > deepest) {
            deepest = depth;
        }
    } else {
        depth--;
    }
}
printf("%d\n", deepest);`,
    js: raw`const stack = [];
let deepest = 0;
for (const mark of s) {
  if (mark === '(') {
    stack.push(mark);
    deepest = Math.max(deepest, stack.length);
  } else {
    stack.pop();
  }
}
console.log(deepest);`,
  },
  {
    id: 'DS-0502', title: '설거지하고 남은 접시', level: '입문', tags: ['후입선출', 'top'],
    statement: '접시를 주어진 순서대로 쌓은 뒤 위에서부터 K장을 가져가 씻었습니다. 남은 더미의 맨 위 접시와 남은 장수를 구하세요.',
    spec: { head: [{ name: 'n', what: '접시 수', low: 1, high: 1000 }, { name: 'k', what: '씻은 수', low: 0, high: 'n' }], lists: [{ name: 'a', count: 'n', what: '접시 번호', low: 1, high: 10000 }] }, shape: 'line',
    output: '맨 위 접시의 번호와 남은 장수를 공백으로 구분해 출력하세요. 남은 접시가 없으면 0 0을 출력하세요.',
    samples: [['5 2\n4 8 15 16 23', '15 3'], ['2 2\n7 9', '0 0']],
    hidden: [
      ['한 장도 씻지 않은 경우', '3 0\n1 2 3', '3 3'],
      ['맨 아래 접시만 남는 경우', '4 3\n9 5 5 5', '9 1'],
      ['접시가 한 장인 경우', '1 0\n6', '6 1'],
      ['접시가 가장 많은 경우', () => '1000 999\n' + repeat(1000, i => 1000 - i), '1000 1'],
    ],
    guide: {
      hints: ['가장 먼저 씻는 접시는 어떤 접시인가요?', '맨 마지막에 쌓은 접시부터 가져갑니다. K장을 빼면 앞에서부터 N−K장이 남습니다.', '스택에 모두 쌓고 K번 꺼냅니다. 비어 있으면 0을 두 번, 아니면 맨 위의 번호와 개수를 출력합니다.'],
      method: '실제로 꺼내지 않고 남은 장수를 먼저 구해도 됩니다. 앞에서 N−K번째 접시가 맨 위입니다. 남은 장수가 0일 때 없는 접시를 보지 않는 것이 중요합니다.',
      walk: '23과 16을 가져가면 4, 8, 15가 남습니다. 맨 위는 15이고 3장입니다.',
      cost: '쌓고 꺼내는 일이 접시마다 한 번이므로 N에 비례합니다.',
      python: '비어 있는 리스트에서 [-1]을 읽으면 오류가 납니다. 먼저 비었는지 보세요.',
      c: '맨 위의 번호는 남은 장수에서 1을 뺀 칸에 있습니다.',
      traps: [[[1, 3], '하나도 꺼내지 않으면 마지막에 쌓은 접시가 맨 위입니다.'], [[2, 4], '맨 아래 한 장이 남았을 때와 모두 없어졌을 때를 구별하세요.']],
    },
    python: raw`stack = []
for plate in a:
    stack.append(plate)
for _ in range(k):
    stack.pop()
if stack:
    print(stack[-1], len(stack))
else:
    print(0, 0)`,
    c: raw`int left = n - k;  // 위에서 K장을 뺀 뒤 남은 장수
if (left > 0) {
    printf("%d %d\n", a[left - 1], left);
} else {
    printf("0 0\n");
}`,
    js: raw`const stack = [];
for (const plate of a) stack.push(plate);
for (let i = 0; i < k; i++) stack.pop();
if (stack.length > 0) console.log(stack.at(-1), stack.length);
else console.log(0, 0);`,
  },
  {
    id: 'DS-0503', title: '처음으로 어긋난 단추', level: '기초', tags: ['괄호 짝', '오류 위치'],
    statement: '옷의 단추를 (, [, {로 끼우기 시작하고 ), ], }로 마칩니다. 가장 최근에 시작한 단추를 같은 모양으로 마쳐야 합니다. 왼쪽부터 읽을 때 처음으로 어긋난 자리를 찾으세요.',
    spec: { texts: [{ name: 's', what: '단추 기록', max: 10000, chars: '()\\[\\]{}', pool: '(([[{{))]]', of: '세 가지 괄호' }] }, shape: 'one',
    output: '어긋난 자리를 1부터 세어 출력하세요. 끝까지 읽어도 마치지 않은 단추가 남으면 길이보다 1 큰 수를, 모두 맞으면 0을 출력하세요.',
    samples: [['([)]', '3'], ['{[]}()', '0']],
    hidden: [
      ['닫는 단추로 시작하는 경우', ')(', '1'],
      ['마치지 않은 단추가 남은 경우', '(()', '4'],
      ['여는 단추 하나뿐인 경우', '[', '2'],
      ['개수는 같지만 모양이 다른 경우', '((]]', '3'],
      ['모두 마친 뒤 닫는 단추가 더 있는 경우', '()[]}', '5'],
      ['깊게 겹친 가장 긴 기록', () => '{'.repeat(5000) + '}'.repeat(5000), '0'],
    ],
    guide: {
      hints: ['닫는 모양을 만났을 때 어떤 단추와 짝이어야 하나요?', '가장 최근에 시작한 것, 곧 맨 위에 쌓인 것입니다. 맨 위가 다른 모양이거나 비어 있으면 어긋난 것입니다.', '여는 모양은 쌓습니다. 닫는 모양이면 맨 위를 꺼내 짝인지 봅니다. 비었거나 짝이 아니면 지금 자리를 답하고 끝냅니다. 끝까지 갔는데 남아 있으면 길이 + 1입니다.'],
      method: '모양마다 개수만 세면 순서가 어긋난 것을 알 수 없습니다. 스택에 쌓으면 바로 앞의 짝이 언제나 맨 위에 있습니다. 어긋나는 경우는 비었을 때, 모양이 다를 때, 끝에 남았을 때의 세 가지입니다.',
      walk: '소괄호와 대괄호를 차례로 쌓았는데 세 번째에 닫는 소괄호가 옵니다. 맨 위는 대괄호이므로 3번째에서 어긋납니다.',
      cost: '기호마다 한 번 쌓고 한 번 꺼내므로 길이에 비례합니다.',
      python: '닫는 모양을 여는 모양으로 바꿔 주는 dict를 만들면 비교가 한 줄이 됩니다.',
      c: '쌓을 배열은 길이만큼 필요합니다. 꺼내기 전에 개수가 0인지 먼저 보세요.',
      traps: [[[1, 5], '쌓인 것이 없을 때 닫는 모양이 오면 바로 그 자리입니다.'], [[2, 3], '끝까지 읽은 뒤 남은 것이 있는지도 확인해야 합니다. 답은 길이보다 1 큽니다.'], [[4], '모양까지 같아야 짝입니다. 개수만 세고 있지 않은지 보세요.'], [[6], '짝을 찾아 지우기를 되풀이하면 느립니다. 한 번만 훑으세요.']],
    },
    python: raw`pair = {")": "(", "]": "[", "}": "{"}
stack = []
answer = 0
for i, mark in enumerate(s, 1):
    if mark not in pair:
        stack.append(mark)
    elif not stack or stack.pop() != pair[mark]:
        answer = i
        break
if answer == 0 and stack:
    answer = len(s) + 1
print(answer)`,
    c: { top: raw`char stack[10001];

char opener(char mark) {
    return mark == ')' ? '(' : mark == ']' ? '[' : '{';
}`, body: raw`int count = 0, answer = 0, i;
for (i = 0; s[i] != '\0'; i++) {
    if (s[i] == '(' || s[i] == '[' || s[i] == '{') {
        stack[count++] = s[i];
    } else if (count == 0 || stack[--count] != opener(s[i])) {
        answer = i + 1;
        break;
    }
}
if (answer == 0 && count > 0) {
    answer = i + 1;  // 끝까지 갔는데 남아 있다
}
printf("%d\n", answer);` },
    js: raw`const pair = { ')': '(', ']': '[', '}': '{' };
const stack = [];
let answer = 0;
for (let i = 0; i < s.length; i++) {
  if (!(s[i] in pair)) {
    stack.push(s[i]);
  } else if (stack.pop() !== pair[s[i]]) { // 비어 있으면 undefined라서 함께 걸러진다
    answer = i + 1;
    break;
  }
}
if (answer === 0 && stack.length > 0) answer = s.length + 1;
console.log(answer);`,
  },
  {
    id: 'DS-0504', title: '만나면 터지는 풍선', level: '기초', tags: ['이웃 지우기', 'top 비교'],
    statement: '좁은 관에 풍선을 하나씩 넣습니다. 바로 아래 풍선과 색이 같으면 둘이 함께 터져 사라집니다. 그러면 그 아래 풍선이 다시 맨 위가 됩니다. 모두 넣은 뒤 관에 남은 풍선을 구하세요.',
    spec: list('풍선 수', '색', 100000, 1, 1000, [1, 3]), shape: 'line',
    output: '남은 풍선의 색을 아래부터 공백으로 구분해 출력하세요. 남은 것이 없으면 0을 출력하세요.',
    samples: [['6\n1 2 2 1 3 1', '3 1'], ['2\n5 5', '0']],
    hidden: [
      ['하나만 넣은 경우', '1\n7', '7'],
      ['같은 색 세 개를 이어 넣은 경우', '3\n4 4 4', '4'],
      ['떨어져 있던 풍선이 만나 터지는 경우', '6\n1 2 3 3 2 4', '1 4'],
      ['터지지 않는 경우', '4\n1 2 1 2', '1 2 1 2'],
      ['한가운데부터 모두 터지는 가장 긴 입력', () => '100000\n' + repeat(100000, i => i < 50000 ? i % 1000 + 1 : (99999 - i) % 1000 + 1), '0'],
    ],
    guide: {
      hints: ['풍선을 하나 넣을 때 견줘야 하는 풍선은 몇 개인가요?', '맨 위의 하나뿐입니다. 터진 다음에 드러난 풍선은 다음 풍선과 견주게 됩니다.', '스택의 맨 위와 새 풍선의 색이 같으면 맨 위를 꺼내고, 아니면 새 풍선을 쌓습니다. 마지막에 아래부터 출력합니다.'],
      method: '터질 때마다 관 전체를 처음부터 다시 보면 오래 걸립니다. 스택에는 언제나 지금까지의 결과가 들어 있어 새 풍선 하나만 확인하면 됩니다.',
      walk: '1, 2를 쌓고 다음 2가 만나 터집니다. 이어서 온 1이 드러난 1과 만나 터집니다. 3과 1이 남아 3 1입니다.',
      cost: '풍선마다 많아야 한 번 쌓고 한 번 꺼내므로 풍선 수에 비례합니다.',
      python: '비어 있는지 먼저 보고 stack[-1]을 견주세요.',
      c: '입력 배열을 그대로 스택으로 써도 됩니다. 쌓인 수가 읽는 자리를 앞서지 않습니다.',
      traps: [[[1, 5], '남은 것이 없으면 0을 출력합니다.'], [[2], '세 개가 이어지면 둘만 터지고 하나가 남습니다.'], [[3], '터진 뒤 드러난 풍선과도 견줘야 합니다.'], [[4], '바로 아래가 아니면 색이 같아도 터지지 않습니다.']],
    },
    python: raw`stack = []
for color in a:
    if stack and stack[-1] == color:
        stack.pop()  # 둘이 함께 터진다
    else:
        stack.append(color)
print(*stack if stack else [0])`,
    c: raw`int count = 0;  // a의 앞쪽 count칸을 스택으로 쓴다
for (int i = 0; i < n; i++) {
    if (count > 0 && a[count - 1] == a[i]) {
        count--;  // 둘이 함께 터진다
    } else {
        a[count++] = a[i];
    }
}
if (count == 0) {
    printf("0");
}
for (int i = 0; i < count; i++) {
    printf("%s%d", i ? " " : "", a[i]);
}
printf("\n");`,
    js: raw`const stack = [];
for (const color of a) {
  if (stack.at(-1) === color) stack.pop(); // 둘이 함께 터진다
  else stack.push(color);
}
console.log(stack.length > 0 ? stack.join(' ') : 0);`,
  },
  {
    id: 'DS-0505', title: '기호가 뒤에 오는 계산기', level: '기초', tags: ['후위 표기식', '계산'],
    statement: '오래된 계산기는 두 수를 먼저 적고 기호를 뒤에 적습니다. 3 + 4는 34+이고, (5 − 2) + 1은 52-1+입니다. 기호는 바로 앞에 남은 두 값을 계산한 하나로 바꿉니다. 식의 값을 구하세요.',
    spec: { texts: [{ name: 's', what: '식', max: 1000, chars: '0-9+\\-', pool: '0123456789', of: '숫자, +, - 기호' }],
      extra: { note: '수는 모두 한 자리이고, 식은 언제나 값 하나로 맞아떨어집니다.', check: ({ texts }) => postfix(texts[0]), fix: (values, { int, size }) => {
        let left = size + 1, count = 0, s = '';
        while (left || count > 1) if (left && (count < 2 || int(0, 1))) { s += int(0, 9); left--; count++; } else { s += '+-'[int(0, 1)]; count--; }
        values.texts[0] = s; } } }, shape: 'one',
    output: '계산한 값을 출력하세요. 음수일 수 있습니다.',
    samples: [['52-1+', '4'], ['7', '7']],
    hidden: [
      ['순서가 바뀌면 값이 달라지는 경우', '29-', '-7'],
      ['뒤의 값을 먼저 묶는 경우', '952--', '6'],
      ['수를 먼저 모두 적은 경우', '1234+++', '10'],
      ['음수에서 다시 빼는 경우', '05-3-', '-8'],
      ['더하기만 이어지는 긴 식', () => '9' + '9+'.repeat(499), '4500'],
      ['수를 모두 쌓은 뒤 빼는 긴 식', () => '1'.repeat(500) + '-'.repeat(499), '0'],
    ],
    guide: {
      hints: ['기호를 만났을 때 필요한 두 값은 어디에 있나요?', '가장 최근에 남은 두 값입니다. 스택에 값을 쌓아 두면 맨 위의 둘을 꺼내면 됩니다.', '숫자면 쌓습니다. 기호면 두 번 꺼내는데, 먼저 나온 것이 오른쪽 값이고 나중에 나온 것이 왼쪽 값입니다. 계산한 값을 다시 쌓습니다. 마지막에 하나가 남습니다.'],
      method: '괄호가 필요 없는 까닭은 기호가 나온 순간 계산할 두 값이 정해지기 때문입니다. 뺄셈은 꺼낸 순서를 거꾸로 하면 부호가 바뀌므로 왼쪽과 오른쪽을 꼭 구분하세요.',
      walk: '5와 2를 쌓고 빼면 3입니다. 1을 쌓고 더하면 4가 남습니다.',
      cost: '글자마다 많아야 두 번 꺼내고 한 번 쌓으므로 길이에 비례합니다.',
      python: 'right = stack.pop()을 먼저, left = stack.pop()을 나중에 적습니다.',
      c: "숫자 글자는 c - '0'으로 수로 바꿉니다.",
      traps: [[[1, 4], '먼저 꺼낸 값이 오른쪽입니다. 뺄셈의 순서를 확인하세요.'], [[2, 3, 6], '왼쪽부터 차례로 계산하면 틀립니다. 기호가 나올 때까지 값을 쌓아 두세요.'], [[5], '값이 한 자리를 넘어도 하나로 다뤄야 합니다.']],
    },
    python: raw`stack = []
for mark in s:
    if mark.isdigit():
        stack.append(int(mark))
    else:
        right = stack.pop()  # 먼저 나온 것이 오른쪽 값이다
        left = stack.pop()
        stack.append(left + right if mark == "+" else left - right)
print(stack[0])`,
    c: raw`int stack[1000], count = 0;
for (int i = 0; s[i] != '\0'; i++) {
    if (s[i] >= '0' && s[i] <= '9') {
        stack[count++] = s[i] - '0';
    } else {
        int right = stack[--count];  // 먼저 나온 것이 오른쪽 값이다
        int left = stack[--count];
        stack[count++] = s[i] == '+' ? left + right : left - right;
    }
}
printf("%d\n", stack[0]);`,
    js: raw`const stack = [];
for (const mark of s) {
  if (mark >= '0' && mark <= '9') {
    stack.push(Number(mark));
  } else {
    const right = stack.pop(); // 먼저 나온 것이 오른쪽 값이다
    const left = stack.pop();
    stack.push(mark === '+' ? left + right : left - right);
  }
}
console.log(stack[0]);`,
  },
  {
    id: 'DS-0506', title: '건물 벽의 큰 현수막', level: '중급', tags: ['단조 스택', '직사각형'],
    statement: '너비가 1인 건물이 빈틈없이 붙어 있습니다. 이어진 건물들의 벽에 가로세로가 반듯한 직사각형 현수막 하나를 겁니다. 현수막은 건물 밖으로 나갈 수 없습니다. 가장 큰 넓이를 구하세요.',
    spec: list('건물 수', '높이', 100000, 0, 10000, [0, 6]), shape: 'one', output: '현수막의 가장 큰 넓이를 출력하세요.',
    samples: [['7\n2 1 5 6 2 3 1', '10'], ['1\n4', '4']],
    hidden: [
      ['모든 건물이 0층인 경우', '3\n0 0 0', '0'],
      ['높이가 모두 같은 경우', '4\n3 3 3 3', '12'],
      ['낮은 건물 전체에 거는 경우', '5\n2 1 2 1 2', '5'],
      ['가운데가 끊긴 경우', '5\n4 4 0 5 5', '10'],
      ['점점 높아지는 가장 긴 입력', () => '100000\n' + repeat(100000, i => Math.floor(i / 10)), '250000000'],
      ['점점 낮아지는 가장 긴 입력', () => '100000\n' + repeat(100000, i => 9999 - Math.floor(i / 10)), '250000000'],
    ],
    guide: {
      hints: ['현수막의 높이는 덮는 건물 가운데 어느 건물이 정하나요?', '가장 낮은 건물입니다. 건물마다 자기 높이로 양쪽 어디까지 뻗을 수 있는지 알면 됩니다.', '높이가 커지는 동안 번호를 쌓습니다. 더 낮은 건물을 만나면 쌓인 것을 꺼냅니다. 꺼낸 건물은 지금 자리가 오른쪽 경계, 새로 맨 위가 된 자리가 왼쪽 경계입니다. 끝에 높이 0인 건물을 하나 더 두면 모두 꺼내집니다.'],
      method: '스택에는 아직 오른쪽 경계를 모르는 건물이 낮은 것부터 들어 있습니다. 꺼내는 순간 양쪽 경계가 모두 정해지므로 넓이를 바로 구할 수 있습니다. 건물마다 양쪽으로 직접 걸어가면 비슷한 높이가 많을 때 매우 느립니다.',
      walk: '높이 5와 6인 건물이 나란히 있습니다. 6은 혼자 6이고, 5는 두 건물에 걸쳐 10입니다. 높이 1로 일곱 건물을 덮어도 7이므로 답은 10입니다.',
      cost: '건물마다 한 번 쌓고 한 번 꺼내므로 건물 수에 비례합니다.',
      python: 'a.append(0)으로 끝을 하나 더 만들면 마지막에 남은 것을 따로 처리하지 않아도 됩니다.',
      c: '넓이는 10억까지이므로 int에 들어갑니다. 스택에는 높이가 아니라 번호를 쌓으세요.',
      traps: [[[1, 4], '높이가 0인 건물은 현수막을 끊습니다.'], [[2, 3], '왼쪽 경계는 꺼낸 자리가 아니라 새로 맨 위가 된 자리 다음입니다. 너비가 모자라지 않은지 보세요.'], [[5, 6], '끝까지 꺼내지 않고 남은 건물이 없는지 확인하세요. 건물마다 양쪽을 다시 훑으면 시간이 모자랍니다.']],
    },
    python: raw`a.append(0)  # 끝에서 모두 꺼내지게 한다
stack = []   # 높이가 커지는 순서로 번호를 쌓는다
best = 0
for i, height in enumerate(a):
    while stack and a[stack[-1]] >= height:
        tall = a[stack.pop()]
        left = stack[-1] + 1 if stack else 0
        best = max(best, tall * (i - left))
    stack.append(i)
print(best)`,
    c: { top: 'int stack[100001];  // 높이가 커지는 순서로 번호를 쌓는다', body: raw`int count = 0, best = 0;
for (int i = 0; i <= n; i++) {
    int height = i < n ? a[i] : 0;  // 끝에서 모두 꺼내지게 한다
    while (count > 0 && a[stack[count - 1]] >= height) {
        int tall = a[stack[--count]];
        int left = count > 0 ? stack[count - 1] + 1 : 0;
        if (tall * (i - left) > best) {
            best = tall * (i - left);
        }
    }
    if (i < n) {
        stack[count++] = i;
    }
}
printf("%d\n", best);` },
    js: raw`a.push(0); // 끝에서 모두 꺼내지게 한다
const stack = []; // 높이가 커지는 순서로 번호를 쌓는다
let best = 0;
for (let i = 0; i < a.length; i++) {
  while (stack.length > 0 && a[stack.at(-1)] >= a[i]) {
    const tall = a[stack.pop()];
    const left = stack.length > 0 ? stack.at(-1) + 1 : 0;
    best = Math.max(best, tall * (i - left));
  }
  stack.push(i);
}
console.log(best);`,
  },
  {
    id: 'DS-0507', title: '가장 작은 번호판', level: '중급', tags: ['단조 스택', '탐욕'],
    statement: '숫자가 한 줄로 적힌 번호판에서 숫자 K개를 떼어 냅니다. 남은 숫자는 순서를 바꾸지 않고 붙여 읽습니다. 자릿수는 정해져 있으므로 앞자리가 작을수록 작은 번호입니다. 만들 수 있는 가장 작은 번호를 구하세요.',
    spec: { texts: [{ name: 's', what: '번호판', max: 10000, chars: '0-9', pool: '0123459', of: '숫자' }], head: [{ name: 'k', what: '떼어 낼 수', low: 0, high: 9999, small: [0, 6] }],
      extra: { note: 'K는 번호판의 길이보다 작습니다.', check: ({ texts, head }) => head.k < texts[0].length, fix: ({ texts, head }) => { head.k %= texts[0].length; } } }, shape: 'one',
    output: '남은 숫자를 그대로 출력하세요. 맨 앞이 0이어도 지우지 않습니다.',
    samples: [['1432219\n3', '1219'], ['555\n0', '555']],
    hidden: [
      ['점점 커지는 번호인 경우', '12345\n2', '123'],
      ['점점 작아지는 번호인 경우', '9876\n3', '6'],
      ['앞에 0이 남는 경우', '10200\n1', '0200'],
      ['같은 숫자가 이어지는 경우', '7777\n2', '77'],
      ['뒤에서 더 떼어야 하는 경우', '132459\n3', '124'],
      ['많이 떼는 가장 긴 번호판', () => repeat(10000, i => i % 10, '') + '\n9000', () => '0'.repeat(1000)],
    ],
    guide: {
      hints: ['맨 앞자리를 가장 작게 만들려면 무엇을 떼어야 할까요?', '앞 숫자가 바로 뒤 숫자보다 크면 앞의 것을 떼는 것이 이득입니다. 뒤의 작은 숫자가 앞으로 당겨집니다.', '숫자를 하나씩 쌓습니다. 쌓기 전에 맨 위가 새 숫자보다 크고 뗄 수가 남아 있는 동안 꺼냅니다. 다 쌓은 뒤 아직 뗄 수가 남았으면 뒤에서부터 떼어 냅니다.'],
      method: '앞자리가 뒷자리 전부보다 중요하므로 앞에서부터 욕심을 내도 틀리지 않습니다. 끝까지 커지기만 하면 하나도 떼지 못한 채 끝나므로 뒤에서 마저 떼는 일을 잊지 마세요.',
      walk: '1 뒤의 4를 3이, 3을 2가 밀어냅니다. 다시 뒤의 2가 1에 밀려 세 개를 모두 뗐습니다. 남은 것은 1219입니다.',
      cost: '숫자마다 한 번 쌓고 많아야 한 번 꺼내므로 길이에 비례합니다.',
      python: '남길 길이를 먼저 구해 두고 마지막에 그만큼만 잘라 이으면 됩니다.',
      c: '번호가 길어 수로 바꿀 수 없습니다. 글자 배열 그대로 다루고 끝에 널 문자를 적으세요.',
      traps: [[[1, 5], '다 쌓은 뒤 뗄 수가 남으면 뒤에서 떼어 내야 합니다.'], [[2], '맨 위를 하나만 꺼내고 멈추지 마세요. 뗄 수가 남은 동안 계속 견줍니다.'], [[3, 6], '앞의 0도 자릿수입니다. 수로 바꿔 출력하면 사라집니다.'], [[4], '같은 숫자는 떼어도 이득이 없습니다. 남은 길이가 맞는지 보세요.']],
    },
    python: raw`size = len(s) - k  # 남길 자릿수
stack = []
for digit in s:
    while k > 0 and stack and stack[-1] > digit:
        stack.pop()
        k -= 1
    stack.append(digit)
print("".join(stack[:size]))  # 덜 뗐으면 뒤에서 마저 뗀다`,
    c: { top: '#include <string.h>\n\nchar stack[10001];', body: raw`int size = (int)strlen(s) - k;  // 남길 자릿수
int count = 0;
for (int i = 0; s[i] != '\0'; i++) {
    while (k > 0 && count > 0 && stack[count - 1] > s[i]) {
        count--;
        k--;
    }
    stack[count++] = s[i];
}
stack[size] = '\0';  // 덜 뗐으면 뒤에서 마저 뗀다
printf("%s\n", stack);` },
    js: raw`let left = k; // 더 뗄 수 있는 장수
const stack = [];
for (const digit of s) {
  while (left > 0 && stack.length > 0 && stack.at(-1) > digit) {
    stack.pop();
    left--;
  }
  stack.push(digit);
}
console.log(stack.slice(0, s.length - k).join('')); // 덜 뗐으면 뒤에서 마저 뗀다`,
  },
]);
