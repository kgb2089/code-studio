import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: 'if와 중괄호',
      text: ['`if (조건)`은 조건이 참일 때만 뒤의 중괄호 안을 실행합니다. 조건은 꼭 소괄호로 감쌉니다.',
        '들여쓰기는 읽기 좋으라고 하는 것일 뿐입니다. **어디까지가 if인지는 중괄호로 정해집니다**. 중괄호가 없으면 바로 다음 문장 하나만 속하므로, 한 줄이어도 중괄호를 쓰는 습관이 안전합니다.'],
      code: program(raw`int age = 15;
if (age >= 14) {
    printf("혼자 볼 수 있어요\n");
    printf("표를 보여 주세요\n");
}
if (age >= 19) {
    printf("어른이에요\n");
}
printf("안내 끝\n");`),
      output: '혼자 볼 수 있어요\n표를 보여 주세요\n안내 끝',
    },
    {
      title: '여러 경우로 나누기',
      text: ['`else if`는 앞의 조건이 모두 거짓일 때만 살펴봅니다. 이어진 것 가운데 **하나만** 실행하므로 까다로운 조건을 위에 둡니다.',
        '조건에서는 0만 거짓이고 0이 아닌 수는 모두 참입니다. `if (count)`는 count가 0이 아닌지를 묻는 것과 같습니다.'],
      code: program(raw`int score = 85;
if (score >= 90) {
    printf("A\n");
} else if (score >= 80) {
    printf("B\n");
} else {
    printf("C\n");
}
int count = 0;
if (count) {
    printf("있음\n");
} else {
    printf("없음\n");
}`),
      output: 'B\n없음',
    },
    {
      title: '값으로 고르는 switch',
      text: ['`switch (값)`은 값과 같은 `case`로 바로 갑니다. 정수와 글자에만 쓸 수 있습니다. 맞는 것이 없으면 `default`로 갑니다.',
        '`break`를 만나야 끝납니다. 빠뜨리면 **다음 case까지 이어서** 실행합니다. 여러 값을 한꺼번에 다루려고 일부러 비워 두기도 합니다.'],
      code: program(raw`char grade = 'B';
switch (grade) {
case 'A':
    printf("훌륭해요\n");
    break;
case 'B':
case 'C':
    printf("잘했어요\n");
    break;
default:
    printf("다시 해 봐요\n");
}`),
      output: '잘했어요',
    },
    {
      title: '한 줄로 고르기',
      text: ['`조건 ? A : B`는 조건이 참이면 A, 거짓이면 B가 되는 값입니다. 둘 중 하나를 변수에 담거나 바로 출력할 때 씁니다.'],
      code: program(raw`int a = 3, b = 8;
int big = a > b ? a : b;
printf("%d\n", big);
printf("%d\n", big % 2 == 0 ? big / 2 : big);`),
      output: '8\n4',
    },
  ],
  mistakes: [
    { wrong: 'if (answer = 7)', why: '= 하나는 7을 담는 말이라 answer가 7로 바뀌고 언제나 참이 됩니다. 같은지 물을 때는 ==를 씁니다. 컴파일할 때 경고가 나옵니다.' },
    { wrong: 'if (score >= 60);', why: '세미콜론에서 if가 끝나 버립니다. 뒤의 중괄호는 조건과 상관없이 언제나 실행됩니다.' },
    { wrong: 'case 1:\n    price = 3000;\ncase 2:', why: 'break가 없으면 case 2의 문장까지 이어서 실행합니다. 이어지게 할 까닭이 없다면 case마다 break를 적으세요.' },
  ],
  questions: [
    {
      id: 'C-0401', form: 'output', level: '입문', title: '0은 거짓',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`int stock = 0;
if (stock) {
    printf("있음\n");
} else {
    printf("없음\n");
}
if (!stock) {
    printf("주문\n");
}
printf("끝\n");`),
      output: '없음\n주문\n끝',
      hint: '조건 자리에 비교가 없습니다. 0은 참일까요, 거짓일까요? !는 그것을 뒤집습니다.',
      explain: 'stock이 0이라 첫 조건은 거짓이고 else로 갑니다. !stock은 거짓을 뒤집어 참이므로 "주문"도 출력합니다. "끝"은 어느 중괄호에도 속하지 않아 언제나 나옵니다.',
    },
    {
      id: 'C-0402', form: 'output', level: '기초', title: '멈추지 않는 case',
      ask: 'break가 어디에 있는지 살피면서 적어 보세요.',
      code: program(raw`int day = 2;
switch (day) {
case 1:
    printf("월 ");
case 2:
    printf("화 ");
case 3:
    printf("수 ");
    break;
case 4:
    printf("목 ");
default:
    printf("기타 ");
}
printf("끝\n");`),
      output: '화 수 끝',
      hint: 'case는 들어가는 자리일 뿐입니다. 한 번 들어가면 무엇을 만나야 나올까요?',
      explain: 'day가 2라서 case 2로 들어갑니다. break가 없으므로 case 3의 문장까지 이어서 실행하고 거기의 break에서 나옵니다. 앞에 있는 "월"과 뒤의 "목", "기타"는 실행하지 않습니다.',
    },
    {
      id: 'C-0403', form: 'output', level: '중급', title: '안쪽의 else if',
      ask: 'else if가 어느 if에 이어져 있는지 확인하면서 r을 따라가 보세요.',
      code: program(raw`int n = 18, r = 0;
if (n % 2 == 0) {
    r += 1;
    if (n % 4 == 0) {
        r += 10;
    } else if (n % 3 == 0) {
        r += 100;
    }
}
r = r > 100 ? r - 100 : r * 2;
printf("%d %d\n", r, n > 20 ? 1 : 2);`),
      output: '1 2',
      hint: '18은 짝수이고 4로는 나누어떨어지지 않습니다. 그다음에 살펴볼 조건은 무엇인가요?',
      explain: '18은 짝수라 1을 더하고 안쪽으로 들어갑니다. 4의 배수가 아니므로 else if를 살펴보고, 3의 배수라 100을 더해 101이 됩니다. 101은 100보다 크므로 100을 빼 1이 됩니다. 18은 20보다 크지 않아 둘째 값은 2입니다.',
    },
    {
      id: 'C-0404', form: 'blank', level: '입문', title: '둘 중 큰 값',
      ask: '두 값 가운데 큰 값을 big에 담도록 빈칸에 기호를 채우세요.',
      code: program(raw`int a = 3, b = 8;
int big = a > b [[1]] a [[2]] b;
printf("%d\n", big);`),
      answers: [['?'], [':']],
      output: '8',
      variants: [{ from: 'a = 3', to: 'a = 9', output: '9' }, { from: 'a = 3', to: 'a = 8', output: '8' }],
      hint: '조건을 묻는 기호 하나와, 두 값을 나누는 기호 하나가 필요합니다.',
      explain: '조건 뒤의 ?는 "참이면", :는 "아니면"으로 읽습니다. a > b가 참이면 a, 아니면 b가 big에 담깁니다. 두 값이 같으면 어느 쪽을 골라도 같은 값입니다.',
    },
    {
      id: 'C-0405', form: 'blank', level: '기초', title: '메뉴 번호로 고르기',
      ask: '1번은 3000원, 2번은 4500원, 나머지는 0원이 되도록 빈칸을 채우세요.',
      code: program(raw`int menu = 1, price;
switch (menu) {
[[1]] 1:
    price = 3000;
    [[2]];
case 2:
    price = 4500;
    break;
default:
    price = 0;
}
printf("%d\n", price);`),
      answers: [['case'], ['break']],
      output: '3000',
      variants: [{ from: 'menu = 1', to: 'menu = 2', output: '4500' }, { from: 'menu = 1', to: 'menu = 9', output: '0' }],
      hint: '값마다 들어가는 자리를 나타내는 말과, switch에서 나오는 말입니다.',
      explain: 'case 1:은 menu가 1일 때 들어가는 자리입니다. break가 없으면 case 2까지 이어서 실행해 price가 4500으로 바뀝니다. 마지막 default 뒤에는 이어질 것이 없어 break가 없어도 됩니다.',
    },
    {
      id: 'C-0406', form: 'bug', level: '입문', title: '틀려도 정답',
      ask: '3을 넣었으니 "다시"가 나와야 하는데 "정답"이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int answer = 3;
if (answer = 7) {
    printf("정답\n");
} else {
    printf("다시\n");
}`),
      lines: [5],
      output: '다시',
      actual: { output: '정답' },
      fixed: program(raw`int answer = 3;
if (answer == 7) {
    printf("정답\n");
} else {
    printf("다시\n");
}`),
      hint: '조건을 살펴본 뒤 answer에는 얼마가 들어 있을까요?',
      explain: 'answer = 7은 7을 담고 그 값 7을 내놓습니다. 0이 아니므로 언제나 참입니다. C에서는 오류가 아니라 경고만 나와 놓치기 쉽습니다. 조건 안의 등호는 두 개인지 꼭 확인하세요.',
    },
    {
      id: 'C-0407', form: 'bug', level: '기초', title: '40점인데 통과',
      ask: '40점이면 "끝"만 나와야 합니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int score = 40;
if (score >= 60);
{
    printf("통과\n");
}
printf("끝\n");`),
      lines: [5],
      output: '끝',
      actual: { output: '통과\n끝' },
      fixed: program(raw`int score = 40;
if (score >= 60)
{
    printf("통과\n");
}
printf("끝\n");`),
      hint: 'if가 어디에서 끝나는지 찾아보세요. 문장의 끝을 나타내는 기호가 있습니다.',
      explain: '세미콜론만 있으면 "아무 일도 하지 않는 문장"입니다. if는 그 빈 문장에서 끝나고, 뒤의 중괄호는 if와 상관없이 실행됩니다. if나 for의 소괄호 바로 뒤에는 세미콜론을 붙이지 않습니다.',
    },
    {
      id: 'C-0408', form: 'write', level: '입문', title: '셋 중 가장 큰 수',
      ask: '정수 세 개가 들어옵니다. 가장 큰 수를 출력하세요.',
      starter: starter('C-0408', '셋 중 가장 큰 수', raw`int a, b, c;
scanf("%d %d %d", &a, &b, &c);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int a, b, c;
scanf("%d %d %d", &a, &b, &c);
int big = a;
if (b > big) {
    big = b;
}
if (c > big) {
    big = c;
}
printf("%d\n", big);`),
      tests: [{ input: '3 9 5\n', output: '9' }, { input: '-7 -2 -4\n', output: '-2' }, { input: '8 1 2\n', output: '8' }, { input: '1 2 3\n', output: '3' }, { input: '5 5 1\n', output: '5' }, { input: '4 7 7\n', output: '7' }],
      hint: '우선 첫 수가 가장 크다고 두고, 더 큰 수를 만나면 바꾸어 보세요. 같은 수가 있어도 괜찮은가요?',
      explain: '첫 수에서 시작해 더 큰 수를 만날 때만 바꿉니다. 0에서 시작하면 모두 음수일 때 틀립니다. a > b && a > c처럼 모든 경우를 나누면 5 5 1처럼 같은 수가 있을 때 빠지는 경우가 생기기 쉽습니다.',
    },
    {
      id: 'C-0409', form: 'write', level: '기초', title: '작은 계산기',
      ask: '`8 / 2`처럼 정수, 연산자, 정수가 들어옵니다. 연산자는 `+ - * /` 가운데 하나입니다. 결과를 정수로 출력하세요. 0으로 나누면 `0으로 나눌 수 없습니다`를 출력하세요.',
      starter: starter('C-0409', '작은 계산기', raw`int a, b;
char op;
scanf("%d %c %d", &a, &op, &b);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int a, b;
char op;
scanf("%d %c %d", &a, &op, &b);
switch (op) {
case '+':
    printf("%d\n", a + b);
    break;
case '-':
    printf("%d\n", a - b);
    break;
case '*':
    printf("%d\n", a * b);
    break;
default:
    if (b == 0) {
        printf("0으로 나눌 수 없습니다\n");
    } else {
        printf("%d\n", a / b);
    }
}`),
      tests: [{ input: '8 / 2\n', output: '4' }, { input: '7 / 0\n', output: '0으로 나눌 수 없습니다' }, { input: '3 + 9\n', output: '12' }, { input: '3 - 9\n', output: '-6' }, { input: '6 * 7\n', output: '42' }, { input: '5 * 0\n', output: '0' }, { input: '0 / 3\n', output: '0' }],
      hint: '연산자는 글자 하나라서 작은따옴표로 견줍니다. b가 0이어도 괜찮은 연산은 무엇인가요?',
      explain: "switch로 글자마다 나누면 한눈에 들어옵니다. 0인지는 나눗셈에서만 살펴야 합니다. 맨 앞에서 b == 0을 막으면 5 * 0까지 거부합니다. C에서 0으로 나누면 프로그램이 멈추므로 나누기 전에 확인해야 합니다.",
    },
    {
      id: 'C-0410', form: 'write', level: '중급', title: '그달은 며칠까지',
      ask: '연도와 월(1~12)이 들어옵니다. 그달의 날 수를 출력하세요. 2월은 28일이고 윤년이면 29일입니다. **4의 배수이면서 100의 배수가 아니거나, 400의 배수**이면 윤년입니다.',
      starter: starter('C-0410', '그달은 며칠까지', raw`int year, month;
scanf("%d %d", &year, &month);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int year, month;
scanf("%d %d", &year, &month);
int leap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
switch (month) {
case 2:
    printf("%d\n", leap ? 29 : 28);
    break;
case 4:
case 6:
case 9:
case 11:
    printf("30\n");
    break;
default:
    printf("31\n");
}`),
      tests: [{ input: '2024 2\n', output: '29' }, { input: '2026 12\n', output: '31' }, { input: '2023 2\n', output: '28' }, { input: '1900 2\n', output: '28' }, { input: '2000 2\n', output: '29' }, { input: '2026 9\n', output: '30' }, { input: '2026 8\n', output: '31' }, { input: '2026 11\n', output: '30' }],
      hint: '30일까지 있는 달은 네 개뿐입니다. 윤년인지는 따로 구해 두면 편합니다.',
      explain: '30일인 달을 case로 모으고 나머지를 default로 두면 짧아집니다. 비교의 결과를 leap에 담아 두면 조건을 다시 적지 않아도 됩니다. 7월과 8월이 모두 31일이라 짝수 달과 홀수 달로 나누면 틀립니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
