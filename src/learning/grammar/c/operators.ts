import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '몫과 나머지',
      text: ['정수끼리 `/`로 나누면 몫, `%`는 나머지입니다. `%`는 정수에만 쓸 수 있습니다.',
        '음수를 나누면 **0에 가까운 쪽**으로 버립니다. `-7 / 2`는 -3이고 나머지 `-7 % 2`는 -1입니다. Python의 `//`, `%`와 결과가 다릅니다.'],
      code: program(raw`printf("%d %d\n", 17 / 5, 17 % 5);
printf("%d %d\n", -7 / 2, -7 % 2);
int minutes = 135;
printf("%d시간 %d분\n", minutes / 60, minutes % 60);`),
      output: '3 2\n-3 -1\n2시간 15분',
    },
    {
      title: '자료형을 잠깐 바꾸기',
      text: ['`(double)a`는 a의 값을 소수로 바꾸어 계산에 씁니다. a 자체는 그대로입니다. 이것을 **형 변환**이라고 합니다.',
        '한쪽만 소수여도 소수로 계산합니다. 어디에 붙이는지가 중요합니다. `(double)a / b`는 나누기 전에 바꾸고, `(double)(a / b)`는 이미 버린 뒤에 바꿉니다.'],
      code: program(raw`int a = 7, b = 2;
printf("%.1f\n", (double)a / b);
printf("%.1f\n", (double)(a / b));
printf("%d\n", (int)3.9);`),
      output: '3.5\n3.0\n3',
    },
    {
      title: '1씩 바꾸기와 누적',
      text: ['`i++`와 `++i`는 모두 i를 1 늘립니다. 다른 계산 안에 쓰면 `i++`는 **늘리기 전**의 값을, `++i`는 **늘린 뒤**의 값을 내놓습니다.',
        '`total += 5`는 `total = total + 5`입니다. 오른쪽 식을 먼저 모두 계산합니다. 한 식 안에서 같은 변수를 두 번 바꾸면 결과가 정해지지 않으니 피하세요.'],
      code: program(raw`int i = 3;
int before = i++;
printf("%d %d\n", before, i);
int after = ++i;
printf("%d %d\n", after, i);
i *= 2 + 1;
printf("%d\n", i);`),
      output: '3 4\n5 5\n15',
    },
    {
      title: '비교와 논리는 1과 0',
      text: ['비교가 맞으면 1, 틀리면 0이 됩니다. 같은지는 `==`, 다른지는 `!=`입니다. `&&`는 둘 다, `||`는 하나라도, `!`는 반대입니다. 조건에서는 0만 거짓이고 나머지는 모두 참입니다.',
        '`10 < x < 20`처럼 이어 적으면 안 됩니다. 앞의 비교가 1이나 0이 된 다음 20과 견주게 되어, 이 앱의 컴파일러는 오류로 알려 줍니다. `10 < x && x < 20`으로 나누어 적습니다.',
        '`&&`는 왼쪽이 거짓이면 오른쪽을 아예 계산하지 않습니다.'],
      code: program(raw`int x = 15;
printf("%d %d\n", x > 10, x == 10);
printf("%d\n", 10 < x && x < 20);
printf("%d\n", x < 10 || x % 5 == 0);
printf("%d\n", !(x > 10));`),
      output: '1 0\n1\n1\n0',
    },
    {
      title: '아주 큰 정수',
      text: ['`int`는 약 21억(2147483647)까지 담습니다. 넘치는 계산의 결과는 정해져 있지 않습니다.',
        '더 큰 수는 `long long`에 담고 `%lld`로 읽고 출력합니다. 곱하기 **전에** 바꾸어야 하므로 `(long long)a * b`로 적습니다.'],
      code: program(raw`int a = 100000, b = 100000;
long long big = (long long)a * b;
printf("%lld\n", big);`),
      output: '10000000000',
    },
  ],
  mistakes: [
    { wrong: 'if (10 < x < 20)', why: '10 < x의 결과인 1이나 0을 20과 견주게 되어 범위를 살펴보지 못합니다. 이 앱에서는 컴파일 오류가 납니다. 10 < x && x < 20으로 적으세요.' },
    { wrong: 'double half = (double)(5 / 2);', why: '괄호 안의 정수 나눗셈이 먼저라 2.0이 됩니다. (double)5 / 2로 적어야 2.5입니다.' },
    { wrong: 'long long big = 100000 * 100000;', why: '정수끼리 곱하다가 먼저 넘칩니다. 담을 자리가 커도 소용없습니다. 100000LL * 100000처럼 한쪽을 먼저 키우세요.' },
  ],
  questions: [
    {
      id: 'C-0301', form: 'output', level: '입문', title: '버리는 방향',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`printf("%d %d\n", 17 / 5, 17 % 5);
printf("%d %d\n", -7 / 2, -7 % 2);
printf("%.1f\n", 7 / 2.0);`),
      output: '3 2\n-3 -1\n3.5',
      hint: 'C는 음수를 나눌 때 0에 가까운 쪽으로 버립니다. -3.5에서 0에 가까운 정수는 무엇인가요?',
      explain: '17을 5로 나눈 몫은 3, 나머지는 2입니다. -7 / 2는 -3.5에서 소수점 아래를 버린 -3이고, 나머지는 -7 - (-3 × 2) = -1입니다. 마지막 줄은 한쪽이 소수라서 소수로 나눕니다.',
    },
    {
      id: 'C-0302', form: 'output', level: '기초', title: '늘리기 전과 늘린 뒤',
      ask: '줄마다 i의 값을 적으면서 따라가 보세요.',
      code: program(raw`int i = 5;
int a = i++;
int b = ++i;
i += 3 * 2;
printf("%d %d %d\n", a, b, i);`),
      output: '5 7 13',
      hint: 'a에는 늘리기 전의 값이 들어갑니다. 2번째 줄이 끝났을 때 i는 얼마인가요?',
      explain: 'i++는 5를 내놓고 i를 6으로 만듭니다. ++i는 i를 먼저 7로 만든 뒤 그 값을 내놓습니다. i += 3 * 2는 오른쪽 6을 먼저 계산해 더하므로 13입니다.',
    },
    {
      id: 'C-0303', form: 'output', level: '중급', title: '참은 1, 거짓은 0',
      ask: '비교의 결과가 어떤 수가 되는지 생각하면서 적어 보세요.',
      code: program(raw`int x = 15;
int n = 0;
printf("%d %d\n", x > 10, x == 10);
printf("%d\n", x > 10 && x % 2 == 0);
printf("%d\n", n != 0 && 10 / n > 1);
printf("%d\n", (x > 10) + (x > 12) + (x > 20));`),
      output: '1 0\n0\n0\n2',
      hint: '셋째 printf에서 n은 0입니다. 왼쪽이 거짓이면 오른쪽의 나눗셈은 어떻게 될까요?',
      explain: '비교는 1이나 0을 만듭니다. &&는 왼쪽 n != 0이 거짓이면 오른쪽을 계산하지 않으므로 0으로 나누지 않고 0이 됩니다. 비교의 결과는 수라서 더할 수 있고, 마지막 줄은 참인 비교의 개수 2가 됩니다.',
    },
    {
      id: 'C-0304', form: 'blank', level: '입문', title: '지폐와 동전 나누기',
      ask: '3700원을 천 원짜리 3장과 백 원짜리 7개로 나누도록 연산자를 채우세요.',
      code: program(raw`int won = 3700;
int bills = won [[1]] 1000;
int coins = won [[2]] 1000 / 100;
printf("%d %d\n", bills, coins);`),
      answers: [['/'], ['%']],
      output: '3 7',
      variants: [{ from: 'won = 3700', to: 'won = 900', output: '0 9' }, { from: 'won = 3700', to: 'won = 12300', output: '12 3' }],
      hint: '천 원짜리 묶음의 수와, 묶고 남은 돈이 필요합니다.',
      explain: 'won / 1000은 천 원 묶음의 수이고 won % 1000은 묶고 남은 700원입니다. 남은 돈을 100으로 나누면 동전 7개입니다. %와 /는 순서가 같아 왼쪽부터 계산합니다.',
    },
    {
      id: 'C-0305', form: 'blank', level: '기초', title: '나누기 전에 바꾸기',
      ask: '평균 3.5와, 소수점 아래를 버린 3을 출력하도록 빈칸에 자료형을 적으세요.',
      code: program(raw`int total = 7, count = 2;
double average = ([[1]])total / count;
printf("%.1f %d\n", average, ([[2]])average);`),
      answers: [['double', 'float'], ['int']],
      output: '3.5 3',
      variants: [{ from: 'total = 7', to: 'total = 9', output: '4.5 4' }],
      hint: '첫 빈칸은 나누기 전에 total을 소수로 바꿉니다. 둘째는 %d로 출력할 수 있는 자료형이어야 합니다.',
      explain: '(double)total이 먼저 소수가 되므로 나눗셈도 소수로 합니다. 다시 (int)를 붙이면 소수점 아래를 버린 정수가 됩니다. 형 변환은 그 자리의 계산에만 쓰이고 total과 average는 바뀌지 않습니다.',
    },
    {
      id: 'C-0306', form: 'bug', level: '입문', title: '배송비도 세 번',
      ask: '물건값 1000원에 배송비 200원을 더해 3번 산 값 3600을 바랐습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int price = 1000;
int fee = 200;
int count = 3;
int total = price + fee * count;
printf("%d\n", total);`),
      lines: [7],
      output: '3600',
      actual: { output: '1600' },
      fixed: program(raw`int price = 1000;
int fee = 200;
int count = 3;
int total = (price + fee) * count;
printf("%d\n", total);`),
      hint: '1600은 1000에 600을 더한 값입니다. 600은 어디에서 나왔을까요?',
      explain: '곱셈을 덧셈보다 먼저 하므로 배송비만 3배가 됐습니다. 물건값과 배송비를 먼저 더하려면 괄호로 묶습니다. 순서가 헷갈리는 식에는 괄호를 써 두면 읽기도 쉽습니다.',
    },
    {
      id: 'C-0307', form: 'bug', level: '중급', title: '스물다섯 살도 청소년?',
      ask: '13살부터 19살까지만 1이 나와야 합니다. 25살에는 0을 바랐습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int age = 25;
int teen = age >= 13 || age <= 19;
printf("%d\n", teen);`),
      lines: [5],
      output: '0',
      actual: { output: '1' },
      fixed: program(raw`int age = 25;
int teen = age >= 13 && age <= 19;
printf("%d\n", teen);`),
      hint: '25를 두 비교에 하나씩 넣어 보세요. 하나만 참이어도 되는 걸까요, 둘 다 참이어야 하는 걸까요?',
      explain: '||는 하나만 참이어도 참입니다. 어떤 나이든 13 이상이거나 19 이하이므로 언제나 1이 나옵니다. 범위 안에 있으려면 두 비교가 모두 참이어야 하므로 &&로 잇습니다. 범위 안의 값과 함께 양쪽 바깥의 값도 넣어 보아야 이런 실수를 찾을 수 있습니다.',
    },
    {
      id: 'C-0308', form: 'write', level: '입문', title: '거스름돈 동전',
      ask: '물건값과 낸 돈이 들어옵니다. 거스름돈을 500원과 100원으로 줄 때 **500원의 수**와 **100원의 수**를 한 칸 띄워 출력하세요. 500원을 가장 많이 쓰고, 금액은 모두 100원 단위입니다.',
      starter: starter('C-0308', '거스름돈 동전', raw`int price, paid;
scanf("%d %d", &price, &paid);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int price, paid;
scanf("%d %d", &price, &paid);
int change = paid - price;
printf("%d %d\n", change / 500, change % 500 / 100);`),
      tests: [{ input: '3200 5000\n', output: '3 3' }, { input: '4500 5000\n', output: '1 0' }, { input: '1000 1000\n', output: '0 0' }, { input: '9900 10000\n', output: '0 1' }, { input: '100 10000\n', output: '19 4' }],
      hint: '500원으로 묶고 남은 돈을 다시 100원으로 묶습니다.',
      explain: '거스름돈을 500으로 나눈 몫이 500원짜리의 수이고, 나머지를 100으로 나누면 100원짜리의 수입니다. change / 100으로 바로 구하면 500원으로 준 돈까지 다시 세게 됩니다.',
    },
    {
      id: 'C-0309', form: 'write', level: '기초', title: '음수도 홀수',
      ask: '정수 하나가 들어옵니다. **홀수이면 1, 짝수이면 0**을 출력하세요. 음수도 들어옵니다.',
      starter: starter('C-0309', '음수도 홀수', raw`int n;
scanf("%d", &n);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int n;
scanf("%d", &n);
printf("%d\n", n % 2 != 0);`),
      tests: [{ input: '7\n', output: '1' }, { input: '8\n', output: '0' }, { input: '-3\n', output: '1' }, { input: '0\n', output: '0' }, { input: '-10\n', output: '0' }],
      hint: '-3을 2로 나눈 나머지는 C에서 얼마인가요? 그 값이 1과 같은지 물으면 어떻게 될까요?',
      explain: 'C에서는 -3 % 2가 -1입니다. n % 2 == 1로 살펴보면 음수인 홀수를 놓칩니다. 짝수의 나머지는 언제나 0이므로 0이 아닌지를 물으면 양수와 음수를 모두 맞힙니다. n % 2를 그대로 출력해도 -1이 나와 틀립니다.',
    },
    {
      id: 'C-0310', form: 'write', level: '중급', title: '넘치지 않는 곱셈',
      ask: '-1000000000부터 1000000000까지의 정수 두 개가 들어옵니다. 두 수의 **곱**을 출력하세요.',
      starter: starter('C-0310', '넘치지 않는 곱셈', raw`int a, b;
scanf("%d %d", &a, &b);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int a, b;
scanf("%d %d", &a, &b);
long long product = (long long)a * b;
printf("%lld\n", product);`),
      tests: [{ input: '12 5\n', output: '60' }, { input: '100000 100000\n', output: '10000000000' }, { input: '1000000000 1000000000\n', output: '1000000000000000000' }, { input: '-1000000000 3\n', output: '-3000000000' }, { input: '0 999999999\n', output: '0' }],
      hint: '담을 자리만 크게 만들면 충분할까요? 곱하는 순간의 자료형을 생각해 보세요.',
      explain: 'a * b는 둘 다 int라서 int로 곱하다가 넘칩니다. (long long)a처럼 한쪽을 먼저 바꾸면 long long으로 곱합니다. (long long)(a * b)는 이미 넘친 뒤에 바꾸므로 소용없습니다. 출력에는 %lld를 씁니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
