import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '자료형을 정해 자리 만들기',
      text: ['C의 변수는 값을 담는 자리입니다. 이름 앞에 **어떤 종류의 값을 담을지** 먼저 적습니다. 한 번 정한 자료형은 바꿀 수 없습니다.',
        '등호는 오른쪽 값을 왼쪽 자리에 넣으라는 뜻입니다. 다시 넣으면 앞의 값은 사라집니다.'],
      code: '#include <stdio.h>\n\nint main(void) {\n    int age = 15;\n    printf("%d\\n", age);\n    age = 16;\n    printf("%d\\n", age);\n    return 0;\n}',
      output: '15\n16',
    },
    {
      title: '자주 쓰는 세 가지',
      text: ['`int`는 정수, `double`은 소수점이 있는 수, `char`는 글자 하나를 담습니다.',
        '출력할 때는 자료형에 맞는 표시를 씁니다. `int`는 `%d`, `double`은 `%f`, `char`는 `%c`입니다. `%.1f`는 소수점 아래 한 자리까지 보여 줍니다.',
        '글자 하나는 작은따옴표로 감쌉니다. `\'A\'`는 글자이고 `"A"`는 문자열입니다.'],
      code: '#include <stdio.h>\n\nint main(void) {\n    int count = 3;\n    double height = 1.5;\n    char grade = \'A\';\n    printf("%d %.1f %c\\n", count, height, grade);\n    return 0;\n}',
      output: '3 1.5 A',
    },
    {
      title: '정수 자리에 소수를 넣으면',
      text: ['`int` 자리에 소수를 넣으면 소수점 아래를 버립니다. 반올림하지 않습니다. `int whole = 3.9;`처럼 바로 적으면 값이 바뀐다는 경고도 나옵니다.',
        '정수끼리 나누면 결과도 정수입니다. `7 / 2`는 3.5가 아니라 3입니다. 한쪽을 `7.0`처럼 소수로 적으면 소수로 나눕니다.'],
      code: '#include <stdio.h>\n\nint main(void) {\n    double exact = 3.9;\n    int whole = exact;\n    printf("%d\\n", whole);\n    printf("%d\\n", 7 / 2);\n    printf("%.1f\\n", 7.0 / 2);\n    return 0;\n}',
      output: '3\n3\n3.5',
    },
    {
      title: '처음 값을 꼭 넣기',
      text: ['값을 넣지 않은 변수에는 무엇이 들어 있을지 알 수 없습니다. 0이라고 믿으면 안 됩니다.',
        '합계나 개수를 셀 변수는 만들 때 0을 넣어 둡니다.'],
      code: '#include <stdio.h>\n\nint main(void) {\n    int total = 0;\n    total = total + 5;\n    total = total + 7;\n    printf("%d\\n", total);\n    return 0;\n}',
      output: '12',
    },
    {
      title: '글자도 번호로 담긴다',
      text: ['`char`는 글자마다 정해진 **번호**를 담습니다. `\'A\'`의 번호는 65입니다. 같은 값을 `%c`로 출력하면 글자가, `%d`로 출력하면 번호가 보입니다.',
        '번호는 알파벳과 숫자 순서대로 이어집니다. 그래서 `\'A\' + 1`은 `\'B\'`이고, `\'7\' - \'0\'`은 수 7입니다. `\'7\'`과 7은 다른 값입니다.'],
      code: program(raw`char letter = 'A';
printf("%c %d\n", letter, letter);
printf("%c\n", letter + 1);
printf("%d\n", '7' - '0');`),
      output: 'A 65\nB\n7',
    },
  ],
  mistakes: [
    { wrong: 'int total;\ntotal = total + 5;', why: '처음 값을 넣지 않아 결과를 알 수 없습니다. int total = 0;으로 시작하세요.' },
    { wrong: 'printf("%d\\n", 1.5);', why: '자료형과 표시가 맞지 않아 엉뚱한 값이 나옵니다. 소수는 %f로 출력합니다. 컴파일할 때 경고가 나옵니다.' },
    { wrong: 'char grade = "A";', why: '큰따옴표는 문자열이라 글자 하나의 자리에 맞지 않습니다. 작은따옴표로 \'A\'라고 적습니다.' },
  ],
  questions: [
    {
      id: 'C-0101', form: 'output', level: '입문', title: '복사한 값',
      ask: '실행하면 무엇이 출력될까요?',
      code: '#include <stdio.h>\n\nint main(void) {\n    int a = 10;\n    int b = a;\n    a = a + 5;\n    char c = \'A\';\n    printf("%d %d %c\\n", a, b, c);\n    return 0;\n}',
      output: '15 10 A',
      hint: 'int b = a;는 a의 자리를 함께 쓸까요, 값을 옮겨 적을까요?',
      explain: 'b는 a와 다른 자리입니다. int b = a;는 그때의 값 10을 b의 자리에 복사합니다. 그 뒤에 a를 15로 바꾸어도 b는 10입니다.',
    },
    {
      id: 'C-0102', form: 'output', level: '기초', title: '한 번 버린 소수점 아래',
      ask: '줄마다 d와 n의 값을 적으면서 따라가 보세요.',
      code: program(raw`double d = 2.9;
int n = d;
d = n;
n = n + 1;
printf("%d %.1f\n", n, d);`),
      output: '3 2.0',
      hint: 'n에 담기는 순간 2.9는 얼마가 되나요? 그 값을 다시 d에 넣습니다.',
      explain: 'int 자리에 2.9를 넣으면 소수점 아래를 버려 2가 됩니다. d = n;은 그 2를 소수 2.0으로 담을 뿐 버린 0.9를 되찾지 못합니다. 그 뒤에 n만 3으로 바뀝니다.',
    },
    {
      id: 'C-0103', form: 'output', level: '중급', title: '글자 7과 수 7',
      ask: '작은따옴표가 있는 값과 없는 값을 구분하면서 적어 보세요.',
      code: program(raw`char digit = '7';
int number = 7;
printf("%d\n", digit - '0' + number);
printf("%c%c\n", digit, digit + 1);
printf("%d\n", 'c' - 'a');`),
      output: '14\n78\n2',
      hint: "글자 '7'에서 글자 '0'을 빼면 번호가 몇 칸 떨어져 있는지가 나옵니다.",
      explain: "digit - '0'은 글자 '7'을 수 7로 바꾸는 계산이라 7을 더하면 14입니다. digit + 1은 다음 글자의 번호이고 %c로 출력해 8이 보입니다. 알파벳도 순서대로 이어져 있어 'c'는 'a'에서 두 칸 뒤입니다.",
    },
    {
      id: 'C-0104', form: 'blank', level: '입문', title: '소수를 담을 자리',
      ask: '2.50이 출력되도록 빈칸에 알맞은 자료형을 적으세요.',
      code: '#include <stdio.h>\n\nint main(void) {\n    [[1]] average = 2.5;\n    printf("%.2f\\n", average);\n    return 0;\n}',
      answers: [['double', 'float']],
      output: '2.50',
      variants: [{ from: '2.5;', to: '3.25;', output: '3.25' }],
      hint: 'int 자리에 2.5를 넣으면 무엇이 남을까요?',
      explain: 'double은 소수점이 있는 수를 담습니다. float도 담을 수 있지만 정확한 자릿수가 더 적어 보통 double을 씁니다.',
    },
    {
      id: 'C-0105', form: 'blank', level: '기초', title: '자료형에 맞는 표시',
      ask: '`3 1200.50 L`이 출력되도록 빈칸에 알맞은 출력 표시를 적으세요.',
      code: program(raw`int count = 3;
double price = 1200.5;
char size = 'L';
printf("[[1]] [[2]] %c\n", count, price, size);`),
      answers: [['%d', '%i'], ['%.2f', '%.2lf']],
      output: '3 1200.50 L',
      variants: [{ from: 'count = 3', to: 'count = 12', output: '12 1200.50 L' }, { from: 'price = 1200.5', to: 'price = 0.125', output: '3 0.12 L' }],
      hint: '뒤에 적은 값의 순서와 자료형을 보세요. 둘째 값은 소수점 아래 두 자리까지 보입니다.',
      explain: '표시는 뒤에 적은 값과 순서대로 짝을 이룹니다. int인 count는 %d, double인 price는 %f이고, 두 자리까지 보이려면 %.2f입니다. 표시와 자료형이 어긋나면 엉뚱한 값이 나오므로 경고가 보이면 꼭 확인하세요.',
    },
    {
      id: 'C-0106', form: 'bug', level: '기초', title: '사라진 절반',
      ask: '사과 5개의 절반인 2.5를 바랐는데 0.0이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: '#include <stdio.h>\n\nint main(void) {\n    int apples = 5;\n    double half = 1 / 2;\n    printf("%.1f\\n", apples * half);\n    return 0;\n}',
      lines: [5],
      output: '2.5',
      actual: { output: '0.0' },
      fixed: '#include <stdio.h>\n\nint main(void) {\n    int apples = 5;\n    double half = 1 / 2.0;\n    printf("%.1f\\n", apples * half);\n    return 0;\n}',
      hint: 'half에 들어가는 값을 직접 계산해 보세요. 1과 2는 어떤 자료형인가요?',
      explain: '1과 2가 모두 정수라 1 / 2는 0입니다. half가 double이어도 이미 0으로 계산한 뒤에 담습니다. 1 / 2.0처럼 한쪽을 소수로 적으면 0.5가 됩니다.',
    },
    {
      id: 'C-0107', form: 'bug', level: '입문', title: '자리를 두 번 만들었어요',
      ask: '12를 바랐는데 컴파일되지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int total = 0;
total = total + 5;
int total = total + 7;
printf("%d\n", total);`),
      lines: [6],
      output: '12',
      actual: { error: "redefinition of 'total'" },
      fixed: program(raw`int total = 0;
total = total + 5;
total = total + 7;
printf("%d\n", total);`),
      hint: '이미 있는 자리의 값을 바꿀 때도 앞에 int를 적어야 할까요?',
      explain: '자료형은 자리를 만들 때 한 번만 적습니다. 앞에 int를 다시 적으면 같은 이름의 자리를 또 만들라는 뜻이라 컴파일러가 거부합니다. redefinition은 "다시 만들었다"는 말입니다.',
    },
    {
      id: 'C-0108', form: 'write', level: '입문', title: '두 자리의 값 바꾸기',
      ask: 'a와 b의 값을 서로 바꾸세요. 입력을 읽는 줄과 출력하는 줄은 적혀 있습니다.',
      starter: '// C-0108 · 두 자리의 값 바꾸기\n#include <stdio.h>\n\nint main(void) {\n    int a, b;\n    scanf("%d %d", &a, &b);\n\n    // 여기에 두 값을 서로 바꾸는 코드를 작성하세요.\n\n    printf("%d %d\\n", a, b);\n    return 0;\n}\n',
      solution: '#include <stdio.h>\n\nint main(void) {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    int old = a;\n    a = b;\n    b = old;\n    printf("%d %d\\n", a, b);\n    return 0;\n}\n',
      tests: [{ input: '3 8\n', output: '8 3' }, { input: '-1 0\n', output: '0 -1' }, { input: '5 5\n', output: '5 5' }, { input: '1000000 -1000000\n', output: '-1000000 1000000' }],
      hint: 'a = b;를 실행하면 원래 a의 값은 어디에 남아 있을까요?',
      explain: 'a = b;를 먼저 실행하면 원래 a의 값을 잃습니다. 임시 변수에 a를 옮겨 적은 뒤 a와 b를 차례로 채웁니다.',
    },
    {
      id: 'C-0109', form: 'write', level: '기초', title: '다음 글자와 번호',
      ask: '알파벳 하나가 들어옵니다. **다음 글자**와 그 **번호**를 한 칸 띄워 출력하세요. `A`가 들어오면 `B 66`입니다. z와 Z는 들어오지 않습니다.',
      starter: starter('C-0109', '다음 글자와 번호', raw`char letter;
scanf("%c", &letter);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`char letter;
scanf("%c", &letter);
printf("%c %d\n", letter + 1, letter + 1);`),
      tests: [{ input: 'A\n', output: 'B 66' }, { input: 'c\n', output: 'd 100' }, { input: 'Y\n', output: 'Z 90' }, { input: 'a\n', output: 'b 98' }],
      hint: '같은 값을 두 가지 표시로 출력하면 됩니다.',
      explain: '글자에 1을 더하면 다음 글자의 번호가 됩니다. 그 값을 %c로 출력하면 글자가, %d로 출력하면 번호가 보입니다. 글자를 번호로 바꾸는 표를 따로 만들 필요가 없습니다.',
    },
    {
      id: 'C-0110', form: 'write', level: '중급', title: '세 수의 평균',
      ask: '정수 세 개가 들어옵니다. 평균을 소수점 아래 **두 자리**까지 출력하세요.',
      starter: starter('C-0110', '세 수의 평균', raw`int a, b, c;
scanf("%d %d %d", &a, &b, &c);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int a, b, c;
scanf("%d %d %d", &a, &b, &c);
double average = (a + b + c) / 3.0;
printf("%.2f\n", average);`),
      tests: [{ input: '80 85 91\n', output: '85.33' }, { input: '1 2 2\n', output: '1.67' }, { input: '3 3 3\n', output: '3.00' }, { input: '-1 -1 0\n', output: '-0.67' }, { input: '0 0 1\n', output: '0.33' }],
      hint: '합과 3이 모두 정수라면 나눈 결과는 어떤 자료형일까요? 담을 자리만 double로 바꾸면 충분할까요?',
      explain: '(a + b + c) / 3은 정수끼리 나누어 소수점 아래를 먼저 버립니다. double에 담아도 이미 늦습니다. 3.0으로 나누면 소수로 계산합니다. 괄호가 없으면 c만 3으로 나누므로 괄호도 꼭 필요합니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
