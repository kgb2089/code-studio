import { raw, repeat, topicSet } from './spec';

/** 펼친 길이. 괄호가 맞지 않거나 너무 길면 undefined다. */
function unfolded(text: string): number | undefined {
  const stack: [count: number, times: number][] = [[0, 1]];
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i])) { if (text[i + 1] !== '(' || text[i + 2] === ')') return; stack.push([0, Number(text[i++])]); }
    else if (text[i] === '(') return;
    else if (text[i] === ')') { if (stack.length < 2) return; const [count, times] = stack.pop()!; stack.at(-1)![0] += count * times; }
    else stack.at(-1)![0]++;
    if (stack.at(-1)![0] > 1000000000 || stack.length > 101) return;
  }
  return stack.length === 1 ? stack[0][0] : undefined;
}
const power = (n: number) => (n & (n - 1)) === 0;

export default topicSet('algo-recursion', '재귀', [
  {
    id: 'AL-0901', title: '한 자리가 될 때까지 더하기', level: '입문', tags: ['자기 호출', '멈추는 조건'],
    statement: '아주 긴 수가 있습니다. 두 자리 이상이면 모든 자리의 숫자를 더해 새 수로 바꾸는 일을 되풀이합니다. 한 자리가 되면 멈춥니다. 더한 횟수와 마지막 수를 구하세요.',
    spec: { texts: [{ name: 's', what: '수', max: 1000, chars: '0-9', pool: '1289', of: '숫자' }], extra: { note: '첫 숫자는 0이 아닙니다.', check: ({ texts }) => texts[0][0] !== '0' } }, shape: 'line', output: '더한 횟수와 마지막 수를 공백으로 구분해 출력하세요.',
    samples: [['987', '2 6'], ['5', '0 5']],
    hidden: [
      ['마지막 수가 9인 경우', '999', '2 9'],
      ['한 번만 더하는 경우', '1000', '1 1'],
      ['세 번 더하는 경우', '199', '3 1'],
      ['두 자리인 경우', '10', '1 1'],
      ['아주 긴 수', () => repeat(1000, () => 9, ''), '2 9'],
    ],
    guide: {
      hints: ['987의 숫자를 더하면 24입니다. 24로는 무엇을 해야 하나요?', '한 번 더하고 나면 더 짧은 수로 똑같은 문제를 푸는 것입니다. 함수가 자기 자신을 부르게 하세요.', '한 자리면 0번과 그 수를 돌려줍니다. 아니면 숫자를 모두 더한 수로 자기 자신을 부르고, 돌아온 횟수에 1을 더합니다.'],
      method: '재귀에는 바로 답하는 가장 작은 경우와, 더 작은 같은 문제로 바꾸는 부분이 있어야 합니다. 수는 더할 때마다 짧아지므로 반드시 멈춥니다.',
      walk: '9와 8과 7을 더해 24, 2와 4를 더해 6입니다. 2번 더하고 6에서 멈춥니다.',
      cost: '첫 번에 자릿수만큼 더하고 나면 수가 아주 짧아집니다.',
      python: '수를 문자열로 다루면 글자마다 int로 바꾸어 더할 수 있습니다.',
      c: '천 자리 수는 정수에 담을 수 없습니다. 문자에서 0의 문자를 빼 숫자로 바꾸세요.',
      traps: [[[1, 5], '마지막 수를 9로 나눈 나머지로 구하면 9가 0으로 나옵니다.'], [[2, 4], '더한 결과가 바로 한 자리면 한 번에 멈춥니다.'], [[3], '한 자리가 될 때까지 되풀이해야 합니다. 두 번에서 멈추지 마세요.']],
    },
    python: raw`def shrink(number):  # 더한 횟수와 마지막 수
    if len(number) == 1:
        return 0, number
    count, last = shrink(str(sum(int(digit) for digit in number)))
    return count + 1, last


print(*shrink(s))`,
    c: { top: raw`int count = 0;

int shrink(int number) {
    if (number < 10) {
        return number;
    }
    int total = 0;
    for (int rest = number; rest > 0; rest /= 10) {
        total += rest % 10;
    }
    count++;
    return shrink(total);
}`, body: raw`int total = 0;
for (int i = 0; s[i]; i++) {
    total += s[i] - '0';
}
if (s[1]) {
    count = 1;  // 두 자리 이상이면 처음 더한 것을 센다
}
int last = shrink(total);
printf("%d %d\n", count, last);` },
    js: raw`function shrink(number) { // 더한 횟수와 마지막 수
  if (number.length === 1) return [0, number];
  let sum = 0;
  for (const digit of number) sum += Number(digit);
  const [count, last] = shrink(String(sum));
  return [count + 1, last];
}

console.log(shrink(s).join(' '));`,
  },
  {
    id: 'AL-0902', title: '자에 그은 K번째 눈금', level: '입문', tags: ['가운데로 나누기', '같은 모양'],
    statement: '크기가 N인 자는 이렇게 만듭니다. 한가운데에 길이가 N인 눈금을 긋고, 그 왼쪽과 오른쪽에 크기가 N−1인 자를 하나씩 놓습니다. 크기가 1인 자에는 길이가 1인 눈금 하나만 있습니다. 왼쪽에서 K번째 눈금의 길이를 구하세요.',
    spec: { head: [{ name: 'n', what: '자의 크기', low: 1, high: 30, small: [2, 6] }, { name: 'k', what: '눈금의 순서', low: 1, high: 1073741823, small: [1, 63] }], extra: { note: 'K는 눈금의 수보다 크지 않습니다.', check: ({ head: { n, k } }) => k < 2 ** n, fix: ({ head }) => { head.k = (head.k - 1) % (2 ** head.n - 1) + 1; } } }, shape: 'one', output: 'K번째 눈금의 길이를 출력하세요.',
    samples: [['3 2', '2'], ['1 1', '1']],
    hidden: [
      ['한가운데인 경우', '4 8', '4'],
      ['오른쪽 절반에 있는 경우', '4 12', '3'],
      ['맨 끝인 경우', '5 31', '1'],
      ['한가운데 바로 다음인 경우', '4 9', '1'],
      ['아주 큰 자', '30 805306368', '29'],
    ],
    guide: {
      hints: ['크기가 3인 자의 눈금을 왼쪽부터 모두 적어 보세요. 한가운데는 몇 번째인가요?', '크기가 N인 자에서 한가운데의 순서는 2를 N보다 하나 적게 곱한 수입니다.', 'K가 한가운데면 N이 답입니다. 앞이면 크기가 하나 작은 자에서 같은 순서를 찾습니다. 뒤면 순서에서 한가운데의 순서를 뺀 뒤 작은 자에서 찾습니다.'],
      method: '자 전체를 그리지 않고 K가 있는 쪽만 따라갑니다. 한 번에 절반이 없어지므로 눈금이 10억 개여도 30번이면 됩니다.',
      walk: '크기가 3인 자는 1 2 1 3 1 2 1입니다. 두 번째는 왼쪽 작은 자의 한가운데이므로 2입니다.',
      cost: '크기가 하나씩 줄어들므로 N번입니다.',
      python: '2의 거듭제곱은 비트를 왼쪽으로 미는 것으로도 구할 수 있습니다.',
      c: '1을 왼쪽으로 N보다 하나 적게 밀면 한가운데의 순서입니다. int에 들어갑니다.',
      traps: [[[1], '한가운데면 더 내려가지 말고 바로 답하세요.'], [[2, 4], '오른쪽 절반으로 갈 때는 순서를 다시 세야 합니다.'], [[3], '맨 끝에서는 크기가 1이 될 때까지 내려갑니다.'], [[5], '눈금을 모두 만들면 자리와 시간이 모자랍니다.']],
    },
    python: raw`def mark(size, place):
    middle = 1 << (size - 1)
    if place == middle:
        return size
    if place < middle:
        return mark(size - 1, place)
    return mark(size - 1, place - middle)


print(mark(n, k))`,
    c: { top: raw`int mark(int size, int place) {
    int middle = 1 << (size - 1);
    if (place == middle) {
        return size;
    }
    return mark(size - 1, place < middle ? place : place - middle);
}`, body: raw`printf("%d\n", mark(n, k));` },
    js: raw`function mark(size, place) {
  const middle = 2 ** (size - 1);
  if (place === middle) return size;
  return mark(size - 1, place < middle ? place : place - middle);
}

console.log(mark(n, k));`,
  },
  {
    id: 'AL-0903', title: '남기지 않고 정사각형으로 자르기', level: '입문', tags: ['유클리드 호제법', '나머지'],
    statement: '가로 A, 세로 B인 종이에서 자를 수 있는 가장 큰 정사각형을 잘라 냅니다. 남은 직사각형에서도 똑같이 자르기를 종이가 남지 않을 때까지 되풀이합니다. 정사각형은 모두 몇 장이고, 마지막에 자른 정사각형의 한 변은 얼마인가요?',
    spec: { head: [{ name: 'a', what: '가로', low: 1, high: 1000000000, small: [1, 30] }, { name: 'b', what: '세로', low: 1, high: 1000000000, small: [1, 30] }] }, shape: 'line', output: '정사각형의 수와 마지막 정사각형의 한 변을 공백으로 구분해 출력하세요.',
    samples: [['10 4', '4 2'], ['5 5', '1 5']],
    hidden: [
      ['세로가 더 긴 경우', '3 8', '5 1'],
      ['세 번 넘게 바뀌는 경우', '34 21', '8 1'],
      ['한 변이 딱 나누어떨어지는 경우', '6 24', '4 6'],
      ['여러 단계에서 여러 장이 나오는 경우', '45 13', '11 1'],
      ['아주 길고 좁은 종이', '1000000000 1', '1000000000 1'],
    ],
    guide: {
      hints: ['가로 10, 세로 4인 종이에서 한 변이 4인 정사각형은 몇 장 나오나요? 무엇이 남나요?', '같은 크기의 정사각형을 한 장씩 자르지 말고, 긴 변을 짧은 변으로 나눈 몫만큼 한꺼번에 자르세요.', '긴 변을 짧은 변으로 나눈 몫이 장수이고 나머지가 남은 변입니다. 나머지가 0이면 짧은 변이 답입니다. 아니면 짧은 변과 나머지로 같은 문제를 풉니다.'],
      method: '최대공약수를 구하는 방법과 똑같습니다. 마지막 정사각형의 한 변이 바로 두 변의 최대공약수입니다.',
      walk: '한 변이 4인 것 2장을 자르면 2와 4가 남습니다. 한 변이 2인 것 2장을 잘라 모두 4장이고, 마지막 한 변은 2입니다.',
      cost: '두 번마다 변의 길이가 절반 밑으로 줄어 로그만큼입니다.',
      python: 'divmod는 몫과 나머지를 한 번에 줍니다.',
      c: '몫은 /, 나머지는 %입니다. 가로가 더 짧으면 첫 번에 몫이 0이 되어 저절로 바뀝니다.',
      traps: [[[1], '가로가 언제나 더 긴 것은 아닙니다.'], [[2, 4], '나머지가 0이 될 때까지 되풀이하세요. 두 번에서 멈추면 안 됩니다.'], [[3], '한 번에 나누어떨어지면 바로 끝납니다.'], [[5], '한 장씩 빼면 시간이 모자랍니다.']],
    },
    python: raw`def cut(long, short):  # 장수와 마지막 한 변
    count, rest = divmod(long, short)
    if rest == 0:
        return count, short
    more, last = cut(short, rest)
    return count + more, last


print(*cut(a, b))`,
    c: { top: raw`int last = 0;  // 마지막 정사각형의 한 변

int cut(int longer, int shorter) {
    int count = longer / shorter, rest = longer % shorter;
    if (rest == 0) {
        last = shorter;
        return count;
    }
    return count + cut(shorter, rest);
}`, body: raw`int count = cut(a, b);
printf("%d %d\n", count, last);` },
    js: raw`function cut(long, short) { // 장수와 마지막 한 변
  const count = Math.floor(long / short), rest = long % short;
  if (rest === 0) return [count, short];
  const [more, last] = cut(short, rest);
  return [count + more, last];
}

console.log(cut(a, b).join(' '));`,
  },
  {
    id: 'AL-0904', title: '하노이 탑의 K번째 이동', level: '기초', tags: ['하노이 탑', '필요한 쪽만'],
    statement: '1번 기둥에 원판 N개가 작은 것이 위로 오게 쌓여 있습니다. 한 번에 맨 위의 원판 하나만 옮기고, 작은 원판 위에 큰 원판을 놓을 수 없습니다. 모두 3번 기둥으로 가장 적은 횟수로 옮길 때, K번째 이동은 어떤 원판을 어디에서 어디로 옮기는 것인가요? 원판은 작은 것부터 1번입니다.',
    spec: { head: [{ name: 'n', what: '원판 수', low: 1, high: 30, small: [1, 5] }, { name: 'k', what: '이동의 순서', low: 1, high: 1073741823, small: [1, 31] }], extra: { note: 'K는 가장 적은 이동 횟수보다 크지 않습니다.', check: ({ head: { n, k } }) => k < 2 ** n, fix: ({ head }) => { head.k = (head.k - 1) % (2 ** head.n - 1) + 1; } } }, shape: 'line',
    output: '원판의 번호, 떠나는 기둥, 도착하는 기둥을 공백으로 구분해 출력하세요.',
    samples: [['3 2', '2 1 2'], ['2 2', '2 1 3']],
    hidden: [
      ['가장 큰 원판을 옮기는 경우', '4 8', '4 1 3'],
      ['뒤쪽 절반인 경우', '3 6', '2 2 3'],
      ['마지막 이동인 경우', '3 7', '1 1 3'],
      ['원판이 하나인 경우', '1 1', '1 1 3'],
      ['가장 큰 원판을 옮긴 바로 다음', '4 9', '1 2 3'],
      ['원판이 아주 많은 경우', '30 1000000000', '10 2 1'],
    ],
    guide: {
      hints: ['가장 큰 원판은 몇 번째에 옮기나요? 그 앞에는 어떤 일을 모두 마쳐야 하나요?', '원판 N개를 옮기는 일은 위의 N−1개를 옆으로 치우기, 가장 큰 것 옮기기, 다시 N−1개를 위에 쌓기입니다. 앞뒤의 횟수는 같습니다.', 'K가 한가운데면 가장 큰 원판의 이동이 답입니다. 앞이면 도착 기둥과 남는 기둥을 바꾸어 N−1개의 문제를 풉니다. 뒤면 순서에서 한가운데까지를 빼고, 남는 기둥에서 출발하는 N−1개의 문제를 풉니다.'],
      method: '모든 이동을 해 보지 않고 K가 들어 있는 부분만 내려갑니다. 부를 때마다 기둥의 역할이 바뀌는 것이 핵심입니다.',
      walk: '세 개를 옮기려면 먼저 두 개를 1번에서 2번으로 치웁니다. 그 가운데 두 번째가 2번 원판을 1번에서 2번으로 옮기는 것이므로 2 1 2입니다.',
      cost: '원판이 하나씩 줄어들므로 N번입니다. 이동을 모두 하면 10억 번입니다.',
      python: '세 기둥의 번호를 더하면 6이므로 남는 기둥은 빼기로 구할 수 있습니다.',
      c: '떠나는 기둥과 도착하는 기둥만 넘기고, 남는 기둥은 6에서 두 수를 빼 구하세요.',
      traps: [[[1, 4], '한가운데의 이동이면 바로 답하세요.'], [[2, 3, 5], '뒤쪽 절반은 남는 기둥에서 출발합니다. 앞쪽과 기둥이 다릅니다.'], [[6], '이동을 하나씩 하면 시간이 모자랍니다.']],
    },
    python: raw`def move(size, order, start, goal):
    middle, spare = 1 << (size - 1), 6 - start - goal
    if order == middle:
        return size, start, goal
    if order < middle:
        return move(size - 1, order, start, spare)
    return move(size - 1, order - middle, spare, goal)


print(*move(n, k, 1, 3))`,
    c: { top: raw`void move(int size, int order, int start, int goal) {
    int middle = 1 << (size - 1), spare = 6 - start - goal;
    if (order == middle) {
        printf("%d %d %d\n", size, start, goal);
    } else if (order < middle) {
        move(size - 1, order, start, spare);
    } else {
        move(size - 1, order - middle, spare, goal);
    }
}`, body: 'move(n, k, 1, 3);' },
    js: raw`function move(size, order, start, goal) {
  const middle = 2 ** (size - 1), spare = 6 - start - goal;
  if (order === middle) return [size, start, goal];
  if (order < middle) return move(size - 1, order, start, spare);
  return move(size - 1, order - middle, spare, goal);
}

console.log(move(n, k, 1, 3).join(' '));`,
  },
  {
    id: 'AL-0905', title: '구멍이 뚫린 무늬', level: '기초', tags: ['프랙털', '좌표 줄이기'],
    statement: '0단계 무늬는 칠한 한 칸입니다. 단계를 하나 올리려면 바로 앞 단계의 무늬를 가로세로 3개씩 아홉 자리에 놓되, 한가운데 자리는 통째로 비워 둡니다. N단계 무늬에서 물어본 칸이 칠해졌는지 구하세요. 줄과 칸은 1부터 셉니다.',
    spec: { head: [{ name: 'n', what: '단계', low: 1, high: 12, small: [2, 3] }, { name: 'q', what: '질문 수', low: 1, high: 1000 }], lists: [{ name: 'asks', count: 'q', what: '', cols: [{ what: '줄 번호', low: 1, high: 531441, small: [1, 27] }, { what: '칸 번호', low: 1, high: 531441, small: [1, 27] }] }],
      extra: { note: '물어본 칸은 모두 무늬 안에 있습니다.', check: ({ head: { n }, lists }) => lists.asks.flat().every(v => v <= 3 ** n), fix: ({ head: { n }, lists }) => { lists.asks = lists.asks.map(row => row.map(v => (v - 1) % 3 ** n + 1)); } } }, shape: 'line', output: '질문마다 칠해졌으면 1, 비었으면 0을 공백으로 구분해 출력하세요.',
    samples: [['2 4\n1 1\n2 2\n4 3\n8 5', '1 0 1 0'], ['1 1\n3 2', '1']],
    hidden: [
      ['한가운데 구역에 있는 경우', '2 3\n4 4\n5 6\n6 5', '0 0 0'],
      ['큰 구멍의 바로 바깥인 경우', '3 3\n9 10\n10 9\n18 19', '1 1 1'],
      ['큰 구멍의 안쪽인 경우', '3 3\n10 10\n18 18\n12 17', '0 0 0'],
      ['중간 크기의 구멍인 경우', '3 2\n4 5\n22 13', '0 0'],
      ['무늬가 아주 큰 경우', '12 4\n531441 531441\n265721 265721\n177148 177148\n1 265721', '1 0 0 1'],
    ],
    guide: {
      hints: ['2단계 무늬에서 비어 있는 칸은 두 가지 크기의 구멍입니다. 어디에 있나요?', '어떤 칸이 비었는지는 단계마다 한가운데 자리에 들어가는지로 정해집니다.', '줄과 칸을 0부터 세는 것으로 바꿉니다. 둘 다 3으로 나눈 나머지가 1이면 빈칸입니다. 아니면 둘을 3으로 나눈 몫으로 한 단계 큰 자리를 다시 확인합니다. 둘 다 0이 되면 칠한 칸입니다.'],
      method: '작은 무늬가 어디에 놓였는지는 몫이, 그 안의 어디인지는 나머지가 알려 줍니다. 무늬를 그리지 않고도 한 칸을 바로 알 수 있습니다.',
      walk: '2줄 2칸과 8줄 5칸은 한 칸짜리 구멍이라 0입니다. 1줄 1칸과 4줄 3칸은 칠해져 1입니다.',
      cost: '질문마다 단계의 수만큼만 확인합니다.',
      python: '줄과 칸 가운데 하나라도 0보다 큰 동안 되풀이하세요.',
      c: '나머지를 확인하기 전에 1을 빼 0부터 세는 것으로 바꾸세요.',
      traps: [[[1, 3, 4], '가장 작은 구멍만 확인하면 안 됩니다. 모든 단계의 구멍을 보세요.'], [[2], '구멍의 경계에서 하나씩 어긋나지 않는지 확인하세요.'], [[5], '무늬를 실제로 만들면 자리가 모자랍니다.']],
    },
    python: raw`def painted(row, col):  # 0부터 센 자리
    if row % 3 == 1 and col % 3 == 1:
        return 0
    if row == 0 and col == 0:
        return 1
    return painted(row // 3, col // 3)


print(*[painted(row - 1, col - 1) for row, col in asks])`,
    c: { top: raw`int painted(int row, int col) {  // 0부터 센 자리
    if (row % 3 == 1 && col % 3 == 1) {
        return 0;
    }
    if (row == 0 && col == 0) {
        return 1;
    }
    return painted(row / 3, col / 3);
}`, body: raw`for (int i = 0; i < q; i++) {
    printf("%s%d", i ? " " : "", painted(asks[i][0] - 1, asks[i][1] - 1));
}
printf("\n");` },
    js: raw`function painted(row, col) { // 0부터 센 자리
  if (row % 3 === 1 && col % 3 === 1) return 0;
  if (row === 0 && col === 0) return 1;
  return painted(Math.floor(row / 3), Math.floor(col / 3));
}

console.log(asks.map(([row, col]) => painted(row - 1, col - 1)).join(' '));`,
  },
  {
    id: 'AL-0906', title: '접힌 글의 펼친 길이', level: '기초', tags: ['중첩 괄호', '작은 글로 나누기'],
    statement: '되풀이되는 부분을 접어서 적은 글이 있습니다. 숫자 하나와 괄호로 적은 3(ab)는 ab를 세 번 이어 쓴 것입니다. 괄호 안에도 접힌 부분이 있을 수 있습니다. 글을 모두 펼치면 글자가 몇 개인지 구하세요.',
    spec: { texts: [{ name: 's', what: '접은 글', max: 200, chars: 'a-z0-9()', pool: 'ab', of: '영어 소문자, 숫자와 괄호' }],
      extra: { note: '숫자 바로 뒤에는 반드시 여는 괄호가 오고, 여는 괄호 앞에는 반드시 숫자가 있습니다. 괄호 안은 비어 있지 않고, 짝이 맞으며, 100겹을 넘지 않습니다. 답은 1,000,000,000을 넘지 않습니다.', check: ({ texts }) => unfolded(texts[0]) !== undefined,
        fix: (values, { int, chance }) => { const make = (deep: number): string => Array.from({ length: int(1, 3) }, () => deep < 3 && chance(0.6) ? `${int(0, 4)}(${make(deep + 1)})` : 'abc'[int(0, 2)]).join(''); values.texts = [make(0)]; } } }, shape: 'one', output: '펼친 글자의 수를 출력하세요.',
    samples: [['a2(b3(c))', '9'], ['hello', '5']],
    hidden: [
      ['안쪽 괄호 뒤에 글자가 있는 경우', '2(a3(b)c)', '10'],
      ['괄호가 나란히 있는 경우', '2(ab)3(c)d', '8'],
      ['0번 되풀이하는 경우', 'x0(abc)y', '2'],
      ['괄호가 바로 겹치는 경우', '2(3(4(z)))', '24'],
      ['아주 길게 펼쳐지는 경우', '9(9(9(9(9(9(9(9(9(ab)))))))))', '774840978'],
      ['여러 겹인 경우', () => '1('.repeat(66) + 'q' + ')'.repeat(66), '1'],
    ],
    guide: {
      hints: ['3(c)만 펼치면 몇 글자인가요? 그것을 b 뒤에 붙인 다음에는 무엇을 하나요?', '괄호 안도 접힌 글이므로 같은 함수로 셀 수 있습니다. 실제로 펼쳐 쓰지 말고 길이만 세세요.', '글자를 만나면 1을 더합니다. 숫자를 만나면 괄호 안을 같은 함수로 세고 숫자를 곱해 더합니다. 닫는 괄호나 글의 끝을 만나면 지금까지 센 것을 돌려줍니다.'],
      method: '함수를 부를 때마다 자기만의 개수를 따로 가지므로, 안쪽을 다녀와도 바깥의 개수가 그대로 남아 있습니다. 읽는 자리만 함께 씁니다.',
      walk: '3(c)는 3글자, 앞의 b와 합쳐 4글자, 두 번이면 8글자입니다. 맨 앞의 a까지 9글자입니다.',
      cost: '글을 한 번만 읽으므로 접은 글의 길이만큼입니다.',
      python: '읽는 자리를 함수가 돌려주게 하거나, 글자를 하나씩 내어 주는 iter를 함께 쓰세요.',
      c: '읽는 자리를 함수 밖의 변수에 두면 어느 함수에서나 이어서 읽습니다.',
      traps: [[[1], '안쪽 괄호가 끝난 뒤 바깥의 되풀이로 돌아가야 합니다.'], [[2, 4], '괄호가 나란할 때는 더하고, 겹칠 때는 곱합니다.'], [[3], '0번이면 괄호 안은 하나도 남지 않습니다.'], [[5, 6], '글을 실제로 펼치면 자리가 모자랍니다.']],
    },
    python: raw`letters = iter(s)


def length():  # 닫는 괄호나 글의 끝까지 센다
    count = 0
    for letter in letters:
        if letter == ")":
            break
        if letter.isdigit():
            next(letters)  # 여는 괄호
            count += int(letter) * length()
        else:
            count += 1
    return count


print(length())`,
    c: { top: raw`int at = 0;  // 읽을 자리

int length(void) {  // 닫는 괄호나 글의 끝까지 센다
    int count = 0;
    while (s[at] && s[at] != ')') {
        if (s[at] >= '0' && s[at] <= '9') {
            int times = s[at] - '0';
            at += 2;  // 숫자와 여는 괄호
            count += times * length();
        } else {
            count++;
        }
        at++;
    }
    return count;
}`, body: raw`printf("%d\n", length());` },
    js: raw`let at = 0; // 지금 읽는 자리

function length() { // 닫는 괄호나 글의 끝까지 센다
  let count = 0;
  while (at < s.length) {
    const letter = s[at++];
    if (letter === ')') break;
    if (letter >= '0' && letter <= '9') {
      at++; // 여는 괄호
      count += Number(letter) * length();
    } else {
      count++;
    }
  }
  return count;
}

console.log(length());`,
  },
  {
    id: 'AL-0907', title: '더하거나 빼서 만들기', level: '기초', tags: ['두 갈래', '모든 경우'],
    statement: '수 N개가 차례로 있습니다. 수마다 앞에 더하기나 빼기를 하나씩 붙여 모두 계산합니다. 결과가 정확히 K가 되게 붙이는 방법은 몇 가지인가요?',
    spec: { head: [{ name: 'n', what: '수의 개수', low: 1, high: 15 }, { name: 'k', what: '만들 값', low: -1000, high: 1000, small: [-4, 6] }], lists: [{ name: 'a', count: 'n', what: '수', low: 0, high: 100, small: [0, 4] }] }, shape: 'one', output: '방법의 수를 출력하세요.',
    samples: [['3 2\n1 2 3', '1'], ['2 9\n3 4', '0']],
    hidden: [
      ['넘었다가 돌아오는 경우', '3 1\n5 3 1', '1'],
      ['0이 있는 경우', '3 3\n0 0 3', '4'],
      ['같은 수가 여럿인 경우', '5 3\n1 1 1 1 1', '5'],
      ['음수를 만드는 경우', '2 -7\n3 4', '1'],
      ['수가 많은 경우', '15 1\n1 1 1 1 1 1 1 1 1 1 1 1 1 1 1', '6435'],
    ],
    guide: {
      hints: ['첫 수에 더하기를 붙이면 나머지 두 수로 얼마를 만들어야 하나요?', '수를 하나 정하면 같은 모양의 더 작은 문제가 두 개 생깁니다. 두 문제의 답을 더하세요.', '몇 번째 수를 볼 차례인지와 지금까지의 합을 넘깁니다. 모두 보았으면 합이 K인지에 따라 1이나 0을 돌려줍니다. 아니면 더한 경우와 뺀 경우를 더합니다.'],
      method: '한 번 부를 때마다 두 갈래로 나뉘어 모든 방법을 빠짐없이 한 번씩 봅니다. 갈래의 끝마다 한 가지 방법이 있습니다.',
      walk: '1에서 2를 빼고 3을 더하면 2입니다. 나머지 일곱 경우는 모두 2가 아니므로 1가지입니다.',
      cost: '수마다 두 갈래이므로 2를 N번 곱한 만큼입니다. 15개면 3만 가지쯤입니다.',
      python: '참과 거짓을 int로 바꾸면 1과 0이 됩니다.',
      c: '비교한 결과를 그대로 돌려주면 1이나 0입니다.',
      traps: [[[1], '합이 K를 넘었다고 멈추면 안 됩니다. 뒤에서 다시 줄어들 수 있습니다.'], [[2], '0에 붙인 더하기와 빼기는 서로 다른 방법입니다.'], [[3, 5], '같은 수라도 자리마다 따로 붙입니다.'], [[4], 'K가 음수여도 같은 방법으로 풀립니다.']],
    },
    python: raw`def ways(at, total):
    if at == n:
        return int(total == k)
    return ways(at + 1, total + a[at]) + ways(at + 1, total - a[at])


print(ways(0, 0))`,
    c: { top: raw`int count, goal;

int ways(int at, int total) {
    if (at == count) {
        return total == goal;
    }
    return ways(at + 1, total + a[at]) + ways(at + 1, total - a[at]);
}`, body: raw`count = n;
goal = k;
printf("%d\n", ways(0, 0));` },
    js: raw`function ways(at, total) {
  if (at === n) return total === k ? 1 : 0;
  return ways(at + 1, total + a[at]) + ways(at + 1, total - a[at]);
}

console.log(ways(0, 0));`,
  },
  {
    id: 'AL-0908', title: '날마다 늘어나는 별 모으기', level: '중급', tags: ['절반으로 줄이기', '거듭제곱의 합'],
    statement: '첫날에는 별을 1개 모으고, 다음 날부터는 바로 전날의 A배를 모읍니다. N일 동안 모은 별을 모두 더한 수를 M으로 나눈 나머지를 구하세요.',
    spec: { head: [{ name: 'a', what: '배수', low: 1, high: 1000000000, small: [1, 9] }, { name: 'n', what: '날의 수', low: 1, high: 1000000000, small: [1, 12] }, { name: 'm', what: '나눌 수', low: 1, high: 1000000000, small: [1, 50] }] }, shape: 'one', output: '나머지를 출력하세요.',
    samples: [['3 4 100', '40'], ['2 3 10', '7']],
    hidden: [
      ['날마다 같은 수인 경우', '1 10 7', '3'],
      ['나머지가 되풀이되는 경우', '5 6 12', '6'],
      ['하루뿐인 경우', '9 1 5', '1'],
      ['1로 나누는 경우', '7 8 1', '0'],
      ['날이 아주 많은 경우', '999999999 1000000000 999999937', String(series(999999999n, 1000000000, 999999937n))],
      ['날의 수가 홀수인 경우', '2 999999999 1000000000', String(series(2n, 999999999, 1000000000n))],
    ],
    guide: {
      hints: ['네 날의 합 1, 3, 9, 27에서 뒤의 두 날은 앞의 두 날의 몇 배인가요?', '뒤쪽 절반의 합은 앞쪽 절반의 합에 A를 절반만큼 곱한 수를 곱한 것입니다. 그래서 절반만 구하면 됩니다.', '날의 수가 홀수면 하루를 줄여 구한 합에 A를 곱하고 1을 더합니다. 짝수면 절반의 합과 A의 거듭제곱을 함께 구해, 합에 거듭제곱보다 하나 큰 수를 곱합니다. 곱할 때마다 나머지를 구합니다.'],
      method: '날마다 더하면 10억 번이지만, 반으로 줄이면 30번쯤이면 됩니다. 거듭제곱과 합을 함께 돌려주는 것이 요령입니다.',
      walk: '1과 3과 9와 27을 더하면 40입니다. 100으로 나눈 나머지도 40입니다.',
      cost: '날의 수가 절반씩 줄어 로그 N만큼입니다.',
      python: 'pow에 세 값을 주면 거듭제곱의 나머지를 빨리 구합니다. 합은 직접 나누어 구해야 합니다.',
      c: '나머지끼리의 곱은 int를 넘습니다. long long으로 계산하세요.',
      traps: [[[1], '합의 공식은 A에서 1을 뺀 수로 나누므로 A가 1일 때 쓸 수 없습니다.'], [[2], '나머지를 구한 뒤에는 나눗셈을 해도 되는 것이 아닙니다.'], [[3, 4], '하루뿐이거나 1로 나누면 어떻게 되는지 보세요.'], [[5, 6], '날마다 더하면 시간이 모자랍니다. 재귀가 절반씩 줄어드는지 확인하세요.']],
    },
    python: raw`def gather(days):  # 합과, A를 날의 수만큼 곱한 수
    if days == 0:
        return 0, 1 % m
    if days % 2 == 1:
        total, power = gather(days - 1)
        return (total * a + 1) % m, power * a % m
    total, power = gather(days // 2)
    return total * (power + 1) % m, power * power % m


print(gather(n)[0])`,
    c: { top: raw`long long total = 0, power = 1;  // 합과, A를 날의 수만큼 곱한 수

void gather(int days, long long a, long long m) {
    if (days == 0) {
        return;
    }
    if (days % 2 == 1) {
        gather(days - 1, a, m);
        total = (total * a + 1) % m;
        power = power * (a % m) % m;
    } else {
        gather(days / 2, a, m);
        total = total * (power + 1) % m;
        power = power * power % m;
    }
}`, body: raw`gather(n, a, m);
printf("%lld\n", total);` },
    js: raw`const A = BigInt(a), M = BigInt(m); // 곱이 안전한 정수를 넘으므로 BigInt를 쓴다

function gather(days) { // 합과, A를 날의 수만큼 곱한 수
  if (days === 0) return [0n, 1n % M];
  if (days % 2 === 1) {
    const [total, power] = gather(days - 1);
    return [(total * A + 1n) % M, power * A % M];
  }
  const [total, power] = gather(days / 2);
  return [total * (power + 1n) % M, power * power % M];
}

console.log(String(gather(n)[0]));`,
  },
  {
    id: 'AL-0909', title: '네 조각으로 나누는 지도', level: '중급', tags: ['쿼드 분할', '작은 정사각형'],
    statement: '정사각형 지도의 칸마다 바다는 0, 땅은 1로 적었습니다. 지도 전체가 한 가지면 한 조각으로 저장합니다. 아니면 가로세로를 반으로 나누어 네 조각으로 자르고, 조각마다 같은 일을 되풀이합니다. 저장된 바다 조각의 수와 땅 조각의 수를 구하세요.',
    spec: { head: [{ name: 'n', what: '한 변의 칸 수', low: 1, high: 128, small: [1, 8] }], lists: [{ name: 'land', count: 'n', width: 'n', what: '칸', low: 0, high: 1 }],
      extra: { note: 'N은 1, 2, 4, 8처럼 2를 거듭 곱한 수입니다.', check: ({ head }) => power(head.n), fix: ({ head, lists }, { int, chance }) => { const n = [1, 2, 4, 8, 8][int(0, 4)], map = Array.from({ length: n }, () => Array<number>(n).fill(0)); const fill = (r: number, c: number, size: number) => { if (size > 1 && chance(0.6)) { const half = size / 2; for (const [i, j] of [[0, 0], [0, half], [half, 0], [half, half]]) fill(r + i, c + j, half); return; } const v = int(0, 1); for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) map[r + i][c + j] = v; }; fill(0, 0, n); head.n = n; lists.land = map; } } }, shape: 'line',
    output: '바다 조각의 수와 땅 조각의 수를 공백으로 구분해 출력하세요.',
    samples: [['4\n1 1 0 0\n1 1 0 0\n0 0 0 1\n0 0 1 1', '3 4'], ['1\n0', '1 0']],
    hidden: [
      ['지도 전체가 한 가지인 경우', '2\n1 1\n1 1', '0 1'],
      ['모든 칸이 따로 나뉘는 경우', '2\n0 1\n1 0', '2 2'],
      ['작은 조각과 큰 조각이 섞인 경우', '8\n1 1 1 1 0 0 0 0\n1 1 1 1 0 0 0 0\n1 1 1 1 0 0 1 1\n1 1 1 1 0 0 1 1\n0 0 0 0 0 0 0 0\n0 0 0 0 0 0 0 0\n0 0 0 0 0 0 0 0\n0 0 0 0 0 0 0 0', '5 2'],
      ['한 칸만 다른 경우', '4\n0 0 0 0\n0 0 0 0\n0 0 0 0\n0 0 0 1', '6 1'],
      ['지도가 아주 큰 경우', () => '128\n' + repeat(128, r => repeat(128, c => (r + c) % 2), '\n'), '8192 8192'],
    ],
    guide: {
      hints: ['예시 1을 네 조각으로 자르면 더 자를 조각은 어느 것인가요?', '조각이 한 가지인지 확인하고, 아니면 한 변이 절반인 네 조각으로 같은 문제를 풉니다.', '조각의 왼쪽 위 자리와 한 변의 길이를 넘깁니다. 첫 칸과 다른 칸이 있는지 봅니다. 없으면 그 값의 수를 하나 늘리고, 있으면 절반 크기의 네 조각을 차례로 부릅니다.'],
      method: '자리와 크기만 넘기므로 지도를 잘라 복사하지 않습니다. 한 칸짜리는 언제나 한 가지라 반드시 멈춥니다.',
      walk: '위의 두 조각은 땅 하나와 바다 하나, 왼쪽 아래는 바다 하나입니다. 오른쪽 아래는 다시 나뉘어 바다 1과 땅 3입니다. 바다 3, 땅 4입니다.',
      cost: '층마다 모든 칸을 한 번씩 보므로 칸의 수에 로그 N을 곱한 만큼입니다.',
      python: 'any와 조건을 쓰면 다른 칸을 찾는 순간 멈춥니다.',
      c: '다른 칸을 찾으면 바로 네 조각을 부르고 return으로 끝내면 편합니다.',
      traps: [[[1], '전체가 한 가지면 한 번도 나누지 않습니다.'], [[2, 4], '한 칸까지 나뉠 수 있습니다.'], [[3], '두 번 나눈 뒤에도 같은 방법으로 확인하세요. 바로 한 칸씩 세면 안 됩니다.'], [[5], '조각을 새 배열로 복사하지 않아도 충분히 빠릅니다.']],
    },
    python: raw`count = [0, 0]


def cut(top, left, size):
    first = land[top][left]
    if all(land[row][col] == first for row in range(top, top + size) for col in range(left, left + size)):
        count[first] += 1
        return
    half = size // 2
    for row in (top, top + half):
        for col in (left, left + half):
            cut(row, col, half)


cut(0, 0, n)
print(*count)`,
    c: { top: raw`int count[2];

void cut(int top, int left, int size) {
    for (int i = 0; i < size * size; i++) {
        if (land[top + i / size][left + i % size] != land[top][left]) {
            int half = size / 2;
            cut(top, left, half);
            cut(top, left + half, half);
            cut(top + half, left, half);
            cut(top + half, left + half, half);
            return;
        }
    }
    count[land[top][left]]++;
}`, body: raw`cut(0, 0, n);
printf("%d %d\n", count[0], count[1]);` },
    js: raw`const count = [0, 0];

function cut(top, left, size) {
  const first = land[top][left];
  let same = true;
  for (let row = top; row < top + size && same; row++) {
    for (let col = left; col < left + size; col++) {
      if (land[row][col] !== first) same = false;
    }
  }
  if (same) {
    count[first]++;
    return;
  }
  const half = size / 2;
  for (const row of [top, top + half]) {
    for (const col of [left, left + half]) cut(row, col, half);
  }
}

cut(0, 0, n);
console.log(count.join(' '));`,
  },
  {
    id: 'AL-0910', title: '돌을 더미로 나누는 방법', level: '중급', tags: ['두 경우로 나누기', '답 기억하기'],
    statement: '똑같은 돌 N개를 몇 더미로 나눕니다. 한 더미에는 돌을 1개부터 K개까지 놓을 수 있습니다. 더미의 순서는 상관없습니다. 모든 돌을 나누는 방법은 몇 가지인가요?',
    spec: { head: [{ name: 'n', what: '돌의 수', low: 1, high: 100, small: [1, 14] }, { name: 'k', what: '한 더미의 가장 많은 수', low: 1, high: 100, small: [1, 9] }] }, shape: 'one', output: '방법의 수를 출력하세요.',
    samples: [['4 2', '3'], ['3 1', '1']],
    hidden: [
      ['한 더미에 모두 놓을 수 있는 경우', '5 5', '7'],
      ['K가 N보다 큰 경우', '4 9', '5'],
      ['두 개까지만 놓는 경우', '7 2', '4'],
      ['돌이 하나인 경우', '1 1', '1'],
      ['돌이 아주 많은 경우', '100 100', '190569292'],
      ['돌이 많고 더미가 작은 경우', '100 10', '6292069'],
    ],
    guide: {
      hints: ['4개를 나누는 방법에서 2개짜리 더미를 쓰는 것과 쓰지 않는 것을 따로 세어 보세요.', '가장 큰 더미가 K개일 수도 있고 K개보다 작을 수도 있습니다. 두 경우는 겹치지 않습니다.', '남은 돌과 가장 큰 더미의 크기를 넘깁니다. 돌이 없으면 1가지, 크기가 0이거나 돌이 모자라면 0가지입니다. 크기를 하나 줄인 경우와, K개짜리 더미를 하나 쓴 경우를 더합니다. 구한 답은 적어 두었다가 다시 씁니다.'],
      method: '더미를 큰 것부터 놓기로 정하면 순서만 다른 방법을 두 번 세지 않습니다. 같은 질문이 여러 번 나오므로 답을 적어 두면 훨씬 빨라집니다.',
      walk: '2와 2, 2와 1과 1, 1이 네 번의 3가지입니다.',
      cost: '남은 돌과 크기의 짝마다 한 번만 계산하면 N에 K를 곱한 만큼입니다.',
      python: 'functools의 lru_cache를 붙이면 같은 질문의 답을 저절로 기억합니다.',
      c: '아직 구하지 않은 답을 구별하려면 배열에 답보다 하나 큰 값을 적어 두는 방법이 있습니다.',
      traps: [[[1], '한 더미에 모두 놓는 방법도 셉니다.'], [[2], 'K가 남은 돌보다 큰 것은 괜찮습니다. 0가지로 끝내지 마세요.'], [[3], '순서만 다른 방법을 따로 세지 않았는지 보세요.'], [[4], '돌이 하나면 한 가지입니다.'], [[5, 6], '답을 적어 두지 않으면 시간이 모자랍니다.']],
    },
    python: { top: 'from functools import lru_cache', body: raw`@lru_cache(None)
def ways(stones, largest):
    if stones == 0:
        return 1
    if stones < 0 or largest == 0:
        return 0
    return ways(stones, largest - 1) + ways(stones - largest, largest)


print(ways(n, k))` },
    c: { top: raw`int known[101][101];  // 구한 답에 1을 더해 적는다. 0이면 아직 모른다

int ways(int stones, int largest) {
    if (stones == 0) {
        return 1;
    }
    if (stones < 0 || largest == 0) {
        return 0;
    }
    if (known[stones][largest] == 0) {
        known[stones][largest] = 1 + ways(stones, largest - 1) + ways(stones - largest, largest);
    }
    return known[stones][largest] - 1;
}`, body: raw`printf("%d\n", ways(n, k));` },
    js: raw`const memo = new Map();

function ways(stones, largest) {
  if (stones === 0) return 1;
  if (stones < 0 || largest === 0) return 0;
  const key = stones * (k + 1) + largest;
  if (!memo.has(key)) memo.set(key, ways(stones, largest - 1) + ways(stones - largest, largest));
  return memo.get(key);
}

console.log(ways(n, k));`,
  },
]);

/** 1 + A + … 를 N개 더한 나머지 */
function series(a: bigint, n: number, m: bigint): bigint {
  let total = 0n, power = 1n % m, sum = 1n % m, step = a % m;
  for (let rest = n; rest; rest = Math.floor(rest / 2)) { if (rest % 2) { total = (total + power * sum) % m; power = power * step % m; } sum = sum * (1n + step) % m; step = step * step % m; }
  return total;
}
