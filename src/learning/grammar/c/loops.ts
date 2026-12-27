import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '세 칸짜리 for',
      text: ['`for (처음; 조건; 바꾸기)`는 처음을 한 번 실행하고, **조건이 참인 동안** 중괄호 안과 바꾸기를 되풀이합니다. 조건은 돌기 전에 살펴봅니다.',
        '`for (int i = 0; i < 5; i++)`는 i가 0부터 4까지 다섯 번 돕니다. 여기서 만든 i는 반복 안에서만 쓸 수 있습니다.'],
      code: program(raw`for (int i = 0; i < 5; i++) {
    printf("%d ", i);
}
printf("\n");
for (int i = 10; i > 0; i -= 3) {
    printf("%d ", i);
}
printf("\n");`),
      output: '0 1 2 3 4\n10 7 4 1',
    },
    {
      title: 'while과 do-while',
      text: ['`while (조건)`은 몇 번 돌지 모를 때 씁니다. 안에서 조건에 쓰는 값을 바꾸어야 끝납니다.',
        '`do { } while (조건);`은 **한 번은 꼭 실행한 뒤** 조건을 살펴봅니다. 끝에 세미콜론이 붙습니다.'],
      code: program(raw`int n = 20, count = 0;
while (n > 1) {
    n /= 2;
    count++;
}
printf("%d %d\n", n, count);
int k = 100;
do {
    printf("%d\n", k);
    k++;
} while (k < 5);`),
      output: '1 4\n100',
    },
    {
      title: '그만두기와 건너뛰기',
      text: ['`break`는 반복을 끝내고, `continue`는 이번 차례의 남은 부분만 건너뜁니다. `for`에서 `continue`를 만나도 바꾸기는 실행합니다.',
        '둘 다 자신을 감싼 가장 가까운 반복에만 적용됩니다. `switch` 안의 `break`는 switch만 끝냅니다.'],
      code: program(raw`for (int i = 1; i < 10; i++) {
    if (i % 2 == 0) {
        continue;
    }
    if (i > 6) {
        break;
    }
    printf("%d ", i);
}
printf("끝\n");`),
      output: '1 3 5 끝',
    },
    {
      title: '반복 안의 반복',
      text: ['바깥이 한 번 돌 때마다 안쪽이 처음부터 끝까지 돕니다. **서로 다른 변수**를 써야 합니다.',
        '안쪽이 끝난 뒤 `printf("\\n")`으로 줄을 바꾸면 줄과 칸이 있는 모양이 됩니다.'],
      code: program(raw`for (int row = 1; row <= 3; row++) {
    for (int col = 0; col < row; col++) {
        printf("*");
    }
    printf("\n");
}`),
      output: '*\n**\n***',
    },
    {
      title: '입력이 끝날 때까지',
      text: ['몇 개가 들어올지 모를 때는 `scanf()`가 돌려주는 개수를 씁니다. `while (scanf("%d", &x) == 1)`은 정수를 하나 읽는 데 성공한 동안 되풀이합니다.',
        '더 읽을 것이 없거나 수가 아닌 글자를 만나면 1이 아니므로 끝납니다.'],
      code: program(raw`int x, total = 0;
while (scanf("%d", &x) == 1) {
    total += x;
}
printf("%d\n", total);`),
      input: '3 4\n5\n',
      output: '12',
    },
  ],
  mistakes: [
    { wrong: 'for (int i = 0; i < 3; i++);\n{', why: '소괄호 뒤의 세미콜론이 빈 문장이라 세 번 도는 동안 아무 일도 하지 않습니다. 중괄호 안은 한 번만 실행됩니다.' },
    { wrong: 'while (n > 0) {\n    printf("%d\\n", n);\n}', why: 'n이 바뀌지 않아 끝나지 않습니다. 앱에서는 시간 제한이 지나면 멈춥니다. 안에서 n--처럼 값을 바꾸세요.' },
    { wrong: 'for (double x = 0; x != 1; x += 0.1)', why: '소수는 조금씩 어긋나 정확히 1이 되지 않고 지나칩니다. 횟수는 정수로 세고 필요한 값은 i / 10.0으로 구하세요.' },
  ],
  questions: [
    {
      id: 'C-0501', form: 'output', level: '입문', title: '3씩 줄이고 1씩 늘리고',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`for (int i = 9; i > 0; i -= 3) {
    printf("%d ", i);
}
printf("\n");
int n = 0;
while (n < 3) {
    n++;
}
printf("%d\n", n);`),
      output: '9 6 3\n3',
      hint: 'i가 0이 되었을 때 조건 i > 0은 참인가요?',
      explain: 'i는 9, 6, 3에서 돌고 0이 되면 0 > 0이 거짓이라 끝납니다. while은 n이 3이 되면 3 < 3이 거짓이라 멈추므로 끝난 뒤의 n은 3입니다. 조건이 거짓이 되는 순간의 값을 확인하세요.',
    },
    {
      id: 'C-0502', form: 'output', level: '기초', title: '한 번은 꼭 도는 반복',
      ask: 'do-while이 끝난 뒤의 a와, 세 조건을 지나온 count를 따라가 보세요.',
      code: program(raw`int a = 5, count = 0;
do {
    a++;
} while (a < 5);
printf("%d\n", a);
for (int i = 1; i <= 10; i++) {
    if (i % 4 == 0) {
        continue;
    }
    if (i > 7) {
        break;
    }
    count++;
}
printf("%d\n", count);`),
      output: '6\n6',
      hint: 'count가 늘어나는 i를 모두 적어 보세요. 8은 어느 조건에 먼저 걸리나요?',
      explain: 'do-while은 조건을 보기 전에 한 번 실행하므로 a는 6이 됩니다. for에서는 4와 8을 건너뛰고 9에서 끝납니다. count가 늘어난 것은 1, 2, 3, 5, 6, 7의 여섯 번입니다.',
    },
    {
      id: 'C-0503', form: 'output', level: '중급', title: '안쪽이 줄어드는 반복',
      ask: '바깥의 i마다 안쪽 j가 어디에서 시작하는지 보면서 세 줄을 적어 보세요.',
      code: program(raw`for (int i = 1; i <= 3; i++) {
    for (int j = i; j <= 3; j++) {
        if (j == 2) {
            continue;
        }
        printf("%d%d ", i, j);
    }
    printf("\n");
}`),
      output: '11 13\n23\n33',
      hint: 'j는 i에서 시작합니다. j가 2일 때는 출력만 건너뛰고 안쪽 반복은 계속됩니다.',
      explain: 'i가 1이면 j는 1, 2, 3인데 2를 건너뛰어 11과 13이 나옵니다. i가 2이면 j는 2와 3이고 23만 남습니다. i가 3이면 33 하나입니다. continue는 안쪽 반복에만 적용되므로 줄 바꿈은 매번 실행됩니다.',
    },
    {
      id: 'C-0504', form: 'blank', level: '입문', title: '1부터 n까지 더하기',
      ask: '1부터 n까지 모두 더하도록 빈칸을 채우세요.',
      code: program(raw`int n = 4, total = 0;
for (int i = 1; i [[1]] n; [[2]]) {
    total += i;
}
printf("%d\n", total);`),
      answers: [['<='], ['i++', '++i', 'i += 1']],
      output: '10',
      variants: [{ from: 'n = 4', to: 'n = 1', output: '1' }, { from: 'n = 4', to: 'n = 10', output: '55' }],
      hint: 'n도 더해야 합니다. 셋째 칸에서는 i를 다음 수로 바꿉니다.',
      explain: 'i <= n이면 n일 때도 돌므로 n까지 더합니다. <로 적으면 n이 빠져 6이 됩니다. 셋째 칸의 i++는 한 차례가 끝날 때마다 실행됩니다. 빠뜨리면 i가 바뀌지 않아 끝나지 않습니다.',
    },
    {
      id: 'C-0505', form: 'blank', level: '기초', title: '몇 개인지 모르는 입력',
      ask: '입력이 끝날 때까지 정수를 읽어 **합**과 **개수**를 출력하도록 채우세요.',
      code: program(raw`int x, total = 0, count = 0;
while (scanf("%d", &x) [[1]] 1) {
    total += x;
    [[2]];
}
printf("%d %d\n", total, count);`),
      input: '3 5 7\n',
      answers: [['=='], ['count++', '++count', 'count += 1']],
      output: '15 3',
      variants: [{ input: '10\n', output: '10 1' }, { input: '-2 2 0 4\n', output: '4 4' }],
      hint: 'scanf는 읽은 개수를 돌려줍니다. 하나를 제대로 읽었을 때만 계속해야 합니다.',
      explain: '정수 하나를 읽으면 1을 돌려주므로 ==로 살펴봅니다. 입력이 끝나면 1이 아닌 값이 나와 반복이 끝납니다. 개수는 읽을 때마다 1씩 늘립니다. count를 0에서 시작했기 때문에 하나도 없으면 0입니다.',
    },
    {
      id: 'C-0506', form: 'bug', level: '입문', title: '언제나 0인 곱',
      ask: '1부터 5까지 곱한 120을 바랐는데 0이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int result = 0;
for (int i = 1; i <= 5; i++) {
    result *= i;
}
printf("%d\n", result);`),
      lines: [4],
      output: '120',
      actual: { output: '0' },
      fixed: program(raw`int result = 1;
for (int i = 1; i <= 5; i++) {
    result *= i;
}
printf("%d\n", result);`),
      hint: '0에 어떤 수를 곱하면 얼마가 되나요?',
      explain: '0에서 시작하면 무엇을 곱해도 0입니다. 더할 때는 0에서, 곱할 때는 1에서 시작합니다. 처음 값은 "아직 아무것도 하지 않았을 때 결과에 영향을 주지 않는 수"로 정합니다.',
    },
    {
      id: 'C-0507', form: 'bug', level: '기초', title: '한 줄뿐인 별',
      ask: '`**`를 세 줄 출력하려는데 한 줄만 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int i;
for (i = 0; i < 3; i++) {
    for (i = 0; i < 2; i++) {
        printf("*");
    }
    printf("\n");
}`),
      lines: [5, 6],
      output: '**\n**\n**',
      actual: { output: '**' },
      fixed: program(raw`int i;
for (i = 0; i < 3; i++) {
    for (int j = 0; j < 2; j++) {
        printf("*");
    }
    printf("\n");
}`),
      hint: '안쪽 반복이 끝났을 때 i는 얼마인가요? 바깥 반복은 그 i를 이어서 씁니다.',
      explain: '두 반복이 같은 i를 함께 씁니다. 안쪽이 끝나면 i가 2이고, 바깥이 1을 더해 3이 되면 조건이 거짓이라 끝납니다. 안쪽이나 바깥쪽 가운데 하나를 다른 변수로 바꾸면 됩니다. 어느 줄을 골라도 맞습니다.',
    },
    {
      id: 'C-0508', form: 'write', level: '입문', title: '오른쪽으로 자라는 별',
      ask: '1 이상의 정수 n이 들어옵니다. 첫 줄에 별 하나, 둘째 줄에 두 개처럼 **n줄**을 출력하세요.',
      starter: starter('C-0508', '오른쪽으로 자라는 별', raw`int n;
scanf("%d", &n);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int n;
scanf("%d", &n);
for (int row = 1; row <= n; row++) {
    for (int col = 0; col < row; col++) {
        printf("*");
    }
    printf("\n");
}`),
      tests: [{ input: '3\n', output: '*\n**\n***' }, { input: '1\n', output: '*' }, { input: '5\n', output: '*\n**\n***\n****\n*****' }, { input: '2\n', output: '*\n**' }],
      hint: '줄마다 별의 수가 줄 번호와 같습니다. 줄을 바꾸는 printf는 어느 반복에 속해야 할까요?',
      explain: '바깥 반복은 줄을, 안쪽 반복은 그 줄의 별을 맡습니다. 줄 번호를 1부터 세면 별의 수와 같아 헷갈리지 않습니다. 줄 바꿈은 안쪽이 끝난 뒤, 바깥 안에서 한 번 출력합니다.',
    },
    {
      id: 'C-0509', form: 'write', level: '기초', title: '끝까지 읽어 가장 큰 값',
      ask: '정수가 몇 개인지 모르게 들어옵니다. 하나 이상 있습니다. **가장 큰 값**과 **개수**를 한 칸 띄워 출력하세요. 모두 음수일 수도 있습니다.',
      starter: starter('C-0509', '끝까지 읽어 가장 큰 값', raw`int x;

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int x;
scanf("%d", &x);
int big = x, count = 1;
while (scanf("%d", &x) == 1) {
    if (x > big) {
        big = x;
    }
    count++;
}
printf("%d %d\n", big, count);`),
      tests: [{ input: '3 9 5\n', output: '9 3' }, { input: '-7 -2 -4 -9\n', output: '-2 4' }, { input: '42\n', output: '42 1' }, { input: '1\n2\n3\n', output: '3 3' }, { input: '0 -1\n', output: '0 2' }],
      hint: '첫 값을 먼저 읽어 두면 가장 큰 값을 무엇에서 시작할지 고민하지 않아도 됩니다.',
      explain: '첫 값을 읽어 가장 큰 값으로 두고 나머지를 읽으며 더 큰 값을 만날 때만 바꿉니다. 0에서 시작하면 모두 음수일 때 입력에 없는 0이 나옵니다. 먼저 읽은 하나도 개수에 넣어야 합니다.',
    },
    {
      id: 'C-0510', form: 'write', level: '중급', title: '숫자 뒤집기',
      ask: '1부터 2000000000까지의 정수가 들어옵니다. 숫자를 거꾸로 읽은 수를 출력하세요. `1200`은 `21`입니다. 뒤집은 수는 int보다 클 수 있습니다.',
      starter: starter('C-0510', '숫자 뒤집기', raw`int n;
scanf("%d", &n);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int n;
scanf("%d", &n);
long long result = 0;
while (n > 0) {
    result = result * 10 + n % 10;
    n /= 10;
}
printf("%lld\n", result);`),
      tests: [{ input: '1200\n', output: '21' }, { input: '7\n', output: '7' }, { input: '12345\n', output: '54321' }, { input: '1999999999\n', output: '9999999991' }, { input: '1000000001\n', output: '1000000001' }],
      hint: '일의 자리를 떼어 내 결과의 뒤에 붙입니다. 붙이려면 지금까지의 결과를 한 자리 밀어야 합니다.',
      explain: 'n % 10으로 마지막 자리를 떼어 result * 10에 더하면 뒤에 붙습니다. n /= 10으로 그 자리를 지우며 되풀이합니다. 1999999999를 뒤집은 수는 int에 담을 수 없으므로 result는 long long이어야 합니다. 한 자리씩 바로 출력하면 1200이 0021이 됩니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
