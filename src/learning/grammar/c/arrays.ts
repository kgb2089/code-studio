import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '같은 자료형을 이어 담기',
      text: ['`int a[5];`는 정수 다섯 칸을 이어서 만듭니다. 칸의 번호는 **0부터 4까지**입니다. 개수는 한 번 정하면 바꿀 수 없습니다.',
        '중괄호로 처음 값을 넣을 수 있습니다. 모자란 칸은 0으로 채워지고, 개수를 비우면 넣은 값의 수만큼 만들어집니다. 처음 값을 하나도 적지 않으면 무엇이 들어 있을지 알 수 없습니다.'],
      code: program(raw`int a[5] = {10, 20, 30};
a[1] = 25;
printf("%d %d %d\n", a[0], a[1], a[4]);
int b[] = {7, 8};
printf("%d\n", b[0] + b[1]);`),
      output: '10 25 0\n15',
    },
    {
      title: '번호로 훑기',
      text: ['반복의 번호를 0에서 시작해 **개수보다 작은 동안** 돌리면 모든 칸을 한 번씩 봅니다.',
        '`sizeof(a) / sizeof(a[0])`은 전체 크기를 한 칸의 크기로 나눈 값, 곧 칸의 개수입니다. 배열을 만든 그 함수 안에서만 쓸 수 있습니다.'],
      code: program(raw`int scores[] = {80, 95, 70};
int n = sizeof(scores) / sizeof(scores[0]);
int big = scores[0];
for (int i = 1; i < n; i++) {
    if (scores[i] > big) {
        big = scores[i];
    }
}
printf("%d개 가운데 %d\n", n, big);`),
      output: '3개 가운데 95',
    },
    {
      title: '칸 밖은 아무도 막지 않는다',
      text: ['다섯 칸짜리 배열에서 `a[5]`는 없는 칸입니다. C는 이것을 살펴보지 않습니다. 오류 없이 다른 변수의 값을 바꾸거나 프로그램이 멈출 수 있고, 무슨 일이 생길지 정해져 있지 않습니다.',
        '그래서 번호가 범위 안인지 **직접** 확인해야 합니다.'],
      code: program(raw`int a[3] = {1, 2, 3};
int i = 5;
if (i >= 0 && i < 3) {
    printf("%d\n", a[i]);
} else {
    printf("없는 칸\n");
}`),
      output: '없는 칸',
    },
    {
      title: '함수에 넘기기',
      text: ['배열을 받는 함수는 `int a[]`로 적습니다. 개수는 따라가지 않으므로 **함께 넘겨야** 합니다.',
        '보통의 변수와 달리 배열은 복사되지 않습니다. 함수 안에서 칸을 바꾸면 부른 쪽에서도 바뀝니다. 읽기만 한다면 앞에 `const`를 붙여 실수를 막습니다.'],
      code: program(raw`int a[] = {1, 2, 3};
addAll(a, 3, 10);
printf("%d\n", sum(a, 3));`, raw`int sum(const int a[], int n) {
    int total = 0;
    for (int i = 0; i < n; i++) {
        total += a[i];
    }
    return total;
}

void addAll(int a[], int n, int amount) {
    for (int i = 0; i < n; i++) {
        a[i] += amount;
    }
}`),
      output: '36',
    },
    {
      title: '줄과 칸이 있는 배열',
      text: ['`int g[2][3]`은 세 칸짜리 줄이 두 개입니다. `g[줄][칸]`으로 씁니다. 줄 번호를 먼저 적습니다.'],
      code: program(raw`int g[2][3] = {{1, 2, 3}, {4, 5, 6}};
for (int r = 0; r < 2; r++) {
    for (int c = 0; c < 3; c++) {
        printf("%d ", g[r][c] * 10);
    }
    printf("\n");
}`),
      output: '10 20 30\n40 50 60',
    },
  ],
  mistakes: [
    { wrong: 'for (int i = 0; i <= n; i++)\n    total += a[i];', why: 'i가 n일 때 없는 칸을 읽습니다. 번호는 n - 1까지이므로 i < n으로 적습니다.' },
    { wrong: 'int b[3];\nb = a;', why: '배열은 통째로 담을 수 없어 컴파일되지 않습니다. 반복으로 한 칸씩 옮기거나 memcpy()를 씁니다.' },
    { wrong: 'int sum(int a[]) {\n    int n = sizeof(a) / sizeof(a[0]);', why: '함수가 받은 a는 배열이 아니라 첫 칸의 주소라 개수를 구할 수 없습니다. 개수를 함께 받으세요.' },
  ],
  questions: [
    {
      id: 'C-0701', form: 'output', level: '입문', title: '채우지 않은 칸',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`int a[5] = {10, 20, 30};
a[1] = a[0] + 5;
printf("%d %d %d\n", a[1], a[2], a[4]);`),
      output: '15 30 0',
      hint: '번호는 0부터입니다. 값을 세 개만 적었을 때 나머지 두 칸은 어떻게 채워지나요?',
      explain: 'a[0]은 10이므로 a[1]은 15가 됩니다. a[2]는 세 번째 값 30입니다. 처음 값을 일부만 적으면 남은 칸은 0으로 채워져 a[4]는 0입니다. 중괄호를 아예 적지 않았다면 0이라고 믿을 수 없습니다.',
    },
    {
      id: 'C-0702', form: 'output', level: '기초', title: '한 칸씩 옮겼더니',
      ask: '값이 오른쪽으로 한 칸씩 밀릴 것 같은 코드입니다. 정말 그런지 한 차례씩 적어 보세요.',
      code: program(raw`int a[4] = {1, 2, 3, 4};
for (int i = 0; i < 3; i++) {
    a[i + 1] = a[i];
}
for (int i = 0; i < 4; i++) {
    printf("%d ", a[i]);
}
printf("\n");`),
      output: '1 1 1 1',
      hint: 'i가 1일 때 a[1]에는 아직 2가 있을까요?',
      explain: '첫 차례에 a[1]이 1로 덮어써지고, 다음 차례는 이미 바뀐 a[1]을 a[2]로 옮깁니다. 그래서 1이 끝까지 번집니다. 오른쪽으로 밀려면 뒤에서부터 a[3] = a[2], a[2] = a[1] 순서로 옮겨야 합니다.',
    },
    {
      id: 'C-0703', form: 'output', level: '중급', title: '세로로 더하기',
      ask: '바깥 반복이 줄인지 칸인지 확인하면서 적어 보세요.',
      code: program(raw`int g[2][3] = {{1, 2, 3}, {4, 5, 6}};
for (int c = 0; c < 3; c++) {
    int total = 0;
    for (int r = 0; r < 2; r++) {
        total += g[r][c];
    }
    printf("%d ", total);
}
printf("\n%d\n", g[1][0] * 10 + g[0][2]);`),
      output: '5 7 9\n43',
      hint: '안쪽 반복에서 바뀌는 것은 줄 번호 r입니다. 같은 칸을 위아래로 더하고 있습니다.',
      explain: '바깥이 칸 번호 c이므로 세로줄마다 더합니다. 1 + 4, 2 + 5, 3 + 6입니다. 마지막 줄의 g[1][0]은 둘째 줄의 첫 칸 4, g[0][2]는 첫 줄의 셋째 칸 3이라 40 + 3입니다.',
    },
    {
      id: 'C-0704', form: 'blank', level: '입문', title: '모든 칸 더하기',
      ask: '모든 점수를 더하도록 빈칸을 채우세요.',
      code: program(raw`int scores[] = {80, 90, 70};
int n = sizeof(scores) / sizeof(scores[0]);
int total = 0;
for (int i = 0; i [[1]] n; i++) {
    total += scores[[[2]]];
}
printf("%d\n", total);`),
      answers: [['<', '!='], ['i']],
      output: '240',
      variants: [{ from: '{80, 90, 70}', to: '{5}', output: '5' }, { from: '{80, 90, 70}', to: '{1, 2, 3, 4}', output: '10' }],
      hint: '칸이 세 개일 때 마지막 번호는 몇 번인가요?',
      explain: '번호가 0부터라서 n개의 마지막 번호는 n - 1입니다. i < n이면 딱 마지막 칸까지 돕니다. <=로 적으면 없는 칸까지 읽어 알 수 없는 값을 더합니다.',
    },
    {
      id: 'C-0705', form: 'blank', level: '기초', title: '숫자마다 개수 세기',
      ask: 'n에 나오는 숫자 0~9를 각각 세어 count에 담도록 채우세요.',
      code: program(raw`int n = 1223;
int count[10] = {0};
while (n > 0) {
    count[n % [[1]]][[2]];
    n /= 10;
}
printf("%d %d %d\n", count[1], count[2], count[3]);`),
      answers: [['10'], ['++', ' += 1']],
      output: '1 2 1',
      variants: [{ from: 'n = 1223', to: 'n = 333', output: '0 0 3' }, { from: 'n = 1223', to: 'n = 678', output: '0 0 0' }],
      hint: '일의 자리 숫자를 칸의 번호로 씁니다. 그 칸의 값을 어떻게 바꾸어야 할까요?',
      explain: 'n % 10은 일의 자리 숫자이고, 그 숫자를 번호로 하는 칸을 1 늘립니다. 값을 번호로 쓰면 견주지 않고도 셀 수 있습니다. 처음에 {0}으로 모두 0을 넣어 두어야 바르게 셉니다.',
    },
    {
      id: 'C-0706', form: 'bug', level: '입문', title: '첫 값이 빠졌어요',
      ask: '"10 20 30"을 바랐는데 10이 보이지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int a[3] = {10, 20, 30};
for (int i = 1; i < 3; i++) {
    printf("%d ", a[i]);
}
printf("\n");`),
      lines: [5],
      output: '10 20 30',
      actual: { output: '20 30' },
      fixed: program(raw`int a[3] = {10, 20, 30};
for (int i = 0; i < 3; i++) {
    printf("%d ", a[i]);
}
printf("\n");`),
      hint: '첫 칸의 번호는 몇 번인가요?',
      explain: '번호는 0부터이므로 1에서 시작하면 첫 칸을 건너뜁니다. 1에서 시작하려고 i <= 3으로 바꾸면 첫 값은 여전히 빠지고 없는 a[3]까지 읽게 됩니다. 0에서 시작해 개수보다 작은 동안 돌리세요.',
    },
    {
      id: 'C-0707', form: 'bug', level: '중급', title: '뒤집었더니 그대로',
      ask: '배열을 뒤집어 "4 3 2 1"을 바랐는데 순서가 그대로입니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int a[4] = {1, 2, 3, 4};
for (int i = 0; i < 4; i++) {
    int old = a[i];
    a[i] = a[3 - i];
    a[3 - i] = old;
}
for (int i = 0; i < 4; i++) {
    printf("%d ", a[i]);
}
printf("\n");`),
      lines: [5],
      output: '4 3 2 1',
      actual: { output: '1 2 3 4' },
      fixed: program(raw`int a[4] = {1, 2, 3, 4};
for (int i = 0; i < 2; i++) {
    int old = a[i];
    a[i] = a[3 - i];
    a[3 - i] = old;
}
for (int i = 0; i < 4; i++) {
    printf("%d ", a[i]);
}
printf("\n");`),
      hint: 'i가 0일 때 바꾼 두 칸을, i가 3일 때 다시 바꾸고 있지는 않나요?',
      explain: 'i가 0과 1일 때 양 끝의 짝을 모두 바꾸었는데, 2와 3에서 같은 짝을 다시 바꾸어 원래대로 돌아갑니다. 짝의 수만큼, 곧 개수의 절반만 돌아야 합니다. 개수가 홀수이면 가운데는 그대로 두면 됩니다.',
    },
    {
      id: 'C-0708', form: 'write', level: '입문', title: '거꾸로 출력하기',
      ask: '첫 줄에 개수 n(1~100), 둘째 줄에 정수 n개가 들어옵니다. **거꾸로** 빈칸으로 나누어 출력하세요.',
      starter: starter('C-0708', '거꾸로 출력하기', raw`int n, a[100];
scanf("%d", &n);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int n, a[100];
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
}
for (int i = n - 1; i >= 0; i--) {
    printf("%d ", a[i]);
}
printf("\n");`),
      tests: [{ input: '3\n1 2 3\n', output: '3 2 1' }, { input: '5\n4 4 1 9 -2\n', output: '-2 9 1 4 4' }, { input: '1\n7\n', output: '7' }, { input: '2\n10 20\n', output: '20 10' }],
      hint: '먼저 모두 담아 두어야 합니다. 마지막 칸의 번호에서 시작해 0번까지 내려가세요.',
      explain: '한 칸을 읽을 때도 &a[i]처럼 자리를 알려 줍니다. 거꾸로 돌 때는 n - 1에서 시작하고 0번도 포함해야 하므로 i >= 0입니다. n에서 시작하면 없는 칸을 읽습니다. 줄 끝에 남는 빈칸은 채점에서 무시합니다.',
    },
    {
      id: 'C-0709', form: 'write', level: '기초', title: '평균보다 따뜻한 날',
      ask: '첫 줄에 날의 수 n(1~100), 둘째 줄에 기온 n개가 정수로 들어옵니다. 기온이 **평균보다 높은** 날의 수를 출력하세요. 영하도 있습니다.',
      starter: starter('C-0709', '평균보다 따뜻한 날', raw`int n, a[100];
scanf("%d", &n);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int n, a[100], total = 0, count = 0;
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
    total += a[i];
}
double average = (double)total / n;
for (int i = 0; i < n; i++) {
    if (a[i] > average) {
        count++;
    }
}
printf("%d\n", count);`),
      tests: [{ input: '4\n6 7 8 9\n', output: '2' }, { input: '3\n50 50 50\n', output: '0' }, { input: '3\n-1 -2 -2\n', output: '1' }, { input: '2\n0 1\n', output: '1' }, { input: '1\n100\n', output: '0' }, { input: '5\n10 10 10 10 11\n', output: '1' }],
      hint: '평균은 모두 읽은 뒤에야 알 수 있습니다. -1 -2 -2의 평균은 정수인가요?',
      explain: '평균을 구한 다음 처음부터 다시 봐야 하므로 배열에 담아 둡니다. 평균을 정수로 구하면 -1 -2 -2의 평균 -1.67이 -1이 되어, 평균보다 높은 -1을 놓칩니다. (double)로 바꾸어 나누거나, 소수를 쓰지 않고 a[i] * n > total로 견주면 됩니다.',
    },
    {
      id: 'C-0710', form: 'write', level: '중급', title: '가장 길게 오른 날',
      ask: '첫 줄에 날의 수 n(1~100), 둘째 줄에 기온 n개가 들어옵니다. 기온이 **전날보다 계속 높아진** 가장 긴 구간의 날 수를 출력하세요. 같은 기온이면 끊깁니다. 한 번도 오르지 않으면 1입니다.',
      starter: starter('C-0710', '가장 길게 오른 날', raw`int n, a[100];
scanf("%d", &n);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int n, a[100];
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
}
int run = 1, best = 1;
for (int i = 1; i < n; i++) {
    run = a[i] > a[i - 1] ? run + 1 : 1;
    if (run > best) {
        best = run;
    }
}
printf("%d\n", best);`),
      tests: [{ input: '6\n1 3 5 2 4 6\n', output: '3' }, { input: '5\n5 4 3 2 1\n', output: '1' }, { input: '5\n1 2 2 3 4\n', output: '3' }, { input: '4\n-3 -1 0 9\n', output: '4' }, { input: '1\n20\n', output: '1' }, { input: '7\n9 1 2 1 2 3 4\n', output: '4' }],
      hint: '전날과 견주려면 몇 번부터 시작해야 할까요? 끊기면 얼마로 돌아가야 하나요?',
      explain: '1번부터 돌면서 전날보다 높으면 이어진 길이를 늘리고, 아니면 그날부터 다시 1로 셉니다. 길이가 바뀔 때마다 가장 긴 값을 고칩니다. 끊길 때만 살펴보면 마지막까지 이어진 구간을 놓칩니다. 0으로 되돌리면 하루씩 모자랍니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
