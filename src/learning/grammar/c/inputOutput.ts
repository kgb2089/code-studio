import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '글 사이에 값 넣기',
      text: ['`printf()`는 따옴표 안의 글을 출력하면서 `%d` 같은 표시를 만나면 뒤에 적은 값을 **순서대로** 넣습니다. 표시의 개수와 값의 개수가 같아야 합니다.',
        '`\\n`은 줄을 바꿉니다. 저절로 바뀌지 않으므로 줄 끝마다 적습니다. 퍼센트 기호 자체는 `%%`로 적습니다.'],
      code: program(raw`printf("%d + %d = %d\n", 2, 3, 2 + 3);
printf("한 줄에 ");
printf("이어집니다\n");
printf("할인 %d%%\n", 30);`),
      output: '2 + 3 = 5\n한 줄에 이어집니다\n할인 30%',
    },
    {
      title: '자릿수 맞추기',
      text: ['`%5d`는 다섯 칸에 오른쪽으로 맞추고 `%02d`는 두 자리가 되도록 앞을 0으로 채웁니다. 수가 더 길면 그대로 다 출력합니다.',
        '`%.2f`는 소수점 아래 두 자리까지 반올림해 보여 줍니다. 출력하는 모양만 바뀌고 변수의 값은 그대로입니다.'],
      code: program(raw`int hour = 9, minute = 5;
double pi = 3.14159;
printf("%02d:%02d\n", hour, minute);
printf("[%5d]\n", 42);
printf("%.2f\n", pi);`),
      output: '09:05\n[   42]\n3.14',
    },
    {
      title: '값을 받는 scanf',
      text: ['`scanf()`는 입력을 읽어 변수의 자리에 넣습니다. 자리가 **어디인지** 알려 주어야 하므로 이름 앞에 `&`를 붙입니다.',
        '정수는 `%d`, `double`은 `%lf`로 읽습니다. 출력할 때의 `%f`와 다르니 주의하세요. 수를 읽을 때는 앞의 빈칸과 줄 바꿈을 저절로 건너뜁니다.'],
      code: program(raw`int age;
double height;
scanf("%d", &age);
scanf("%lf", &height);
printf("%d살 %.1f\n", age, height);`),
      input: '15\n162.5\n',
      output: '15살 162.5',
    },
    {
      title: '글자를 읽을 때',
      text: ['`%c`는 빈칸과 줄 바꿈도 **글자로** 읽습니다. 앞에서 수를 읽고 남은 줄 바꿈이 읽히지 않도록 `" %c"`처럼 앞에 빈칸을 하나 넣습니다.',
        '표시 사이에 글자를 적으면 입력에도 그 글자가 있어야 합니다. `"%d:%d"`는 `9:30` 같은 입력을 읽습니다.'],
      code: program(raw`int hour, minute;
char mark;
scanf("%d:%d", &hour, &minute);
scanf(" %c", &mark);
printf("%d시 %d분 %c\n", hour, minute, mark);`),
      input: '9:30\nA\n',
      output: '9시 30분 A',
    },
    {
      title: '몇 개를 읽었는지',
      text: ['`scanf()`는 제대로 읽은 값의 **개수**를 돌려줍니다. 수를 기다리는데 글자가 들어오면 거기서 멈추고 읽지 못한 변수는 바뀌지 않습니다.',
        '그래서 읽기 전에 처음 값을 넣어 두면 안전합니다.'],
      code: program(raw`int a = 0, b = 0;
int count = scanf("%d %d", &a, &b);
printf("%d개 읽음: %d %d\n", count, a, b);`),
      input: '7 x\n',
      output: '1개 읽음: 7 0',
    },
  ],
  mistakes: [
    { wrong: 'scanf("%d", age);', why: '&가 없으면 age의 값을 주소로 알고 엉뚱한 자리에 씁니다. 무슨 일이 생길지 알 수 없습니다. 컴파일할 때 나오는 경고를 놓치지 마세요.' },
    { wrong: 'scanf("%f", &height);', why: 'height가 double이면 %lf로 읽어야 합니다. %f는 float의 자리에 쓰는 표시라 값이 깨집니다.' },
    { wrong: 'scanf("%d\\n", &age);', why: '끝의 줄 바꿈은 "빈칸을 모두 건너뛰라"는 뜻이라, 다음 글자가 들어올 때까지 끝나지 않습니다. "%d"만 적으세요.' },
  ],
  questions: [
    {
      id: 'C-0201', form: 'output', level: '입문', title: '줄은 저절로 바뀌지 않는다',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`int a = 3, b = 4;
printf("%d x %d = %d\n", a, b, a * b);
printf("a는 %d", a);
printf("b는 %d\n", b);`),
      output: '3 x 4 = 12\na는 3b는 4',
      hint: '둘째 printf의 따옴표 안에 줄을 바꾸는 표시가 있나요?',
      explain: '표시 세 개에 a, b, a * b가 순서대로 들어갑니다. 둘째 printf에는 \\n이 없어서 셋째 printf의 글이 같은 줄에 바로 붙습니다. 빈칸도 적은 만큼만 나옵니다.',
    },
    {
      id: 'C-0202', form: 'output', level: '기초', title: '0으로 채우는 칸',
      ask: '줄마다 어떻게 나올지 적어 보세요.',
      code: program(raw`printf("%02d:%02d\n", 9, 5);
printf("%04d\n", 42);
printf("%02d\n", 123);
printf("%.3f\n", 3.14159);`),
      output: '09:05\n0042\n123\n3.142',
      hint: '두 칸에 세 자리 수를 넣으면 잘릴까요? 소수는 버릴까요, 반올림할까요?',
      explain: '%02d와 %04d는 모자란 앞자리를 0으로 채웁니다. 자릿수는 최소한의 칸이라서 123처럼 더 긴 수는 잘리지 않고 다 나옵니다. %.3f는 3.1415…를 반올림해 3.142로 보여 줍니다.',
    },
    {
      id: 'C-0203', form: 'output', level: '중급', title: '수와 글자가 붙은 입력',
      ask: '`scanf`가 입력을 어디에서 끊어 읽는지 살펴보세요.',
      code: program(raw`int a = 0, b = 0;
char c = '?';
int count = scanf("%d%c%d", &a, &c, &b);
printf("%d\n", count);
printf("%d %c %d\n", b, c, a);`),
      input: '12k34\n',
      output: '3\n34 k 12',
      hint: '%d는 수로 읽을 수 없는 글자를 만나면 멈춥니다. 출력하는 순서도 확인하세요.',
      explain: '첫 %d가 12를 읽고 k 앞에서 멈춥니다. %c가 k를, 다음 %d가 34를 읽어 모두 세 개를 읽었습니다. 출력하는 줄은 b, c, a 순서라 34가 먼저 나옵니다.',
    },
    {
      id: 'C-0204', form: 'blank', level: '입문', title: '자리를 알려 주기',
      ask: '두 정수를 읽어 합을 출력하도록 빈칸을 채우세요.',
      code: program(raw`int a, b;
scanf("%d %d", [[1]], [[2]]);
printf("%d\n", a + b);`),
      input: '3 5\n',
      answers: [['&a'], ['&b']],
      output: '8',
      variants: [{ input: '10 -4\n', output: '6' }],
      hint: '값을 넣으려면 변수의 값이 아니라 자리가 필요합니다. 이름 앞에 붙이는 기호가 있습니다.',
      explain: '&a는 a의 자리가 어디인지를 뜻합니다. scanf는 그 자리에 읽은 값을 넣습니다. 출력할 때는 값만 있으면 되므로 &를 붙이지 않습니다.',
    },
    {
      id: 'C-0205', form: 'blank', level: '기초', title: '읽을 때와 쓸 때의 표시',
      ask: '소수를 읽어 소수점 아래 두 자리까지 출력하도록 표시를 채우세요.',
      code: program(raw`double height;
scanf("[[1]]", &height);
printf("[[2]]\n", height);`),
      input: '1.756\n',
      answers: [['%lf'], ['%.2f', '%.2lf']],
      output: '1.76',
      variants: [{ input: '2\n', output: '2.00' }, { input: '0.333\n', output: '0.33' }],
      hint: 'double을 읽는 표시와 출력하는 표시는 한 글자가 다릅니다.',
      explain: 'scanf는 받을 자리의 크기를 알아야 하므로 double에는 %lf를 씁니다. printf에서는 %f로 출력하고 자릿수를 정하려면 %.2f로 적습니다. scanf에 %f를 쓰면 0.00처럼 엉뚱한 값이 나옵니다.',
    },
    {
      id: 'C-0206', form: 'bug', level: '입문', title: '번호와 나이가 바뀌었어요',
      ask: '"번호 7, 나이 15"를 바랐습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int number = 7;
int age = 15;
printf("번호 %d, 나이 %d\n", age, number);`),
      lines: [6],
      output: '번호 7, 나이 15',
      actual: { output: '번호 15, 나이 7' },
      fixed: program(raw`int number = 7;
int age = 15;
printf("번호 %d, 나이 %d\n", number, age);`),
      hint: '첫 번째 %d에는 어떤 값이 들어가나요?',
      explain: 'printf는 이름을 보고 짝을 찾지 않고 적은 순서대로 넣습니다. 첫 번째 %d가 번호 자리이므로 number를 먼저 적어야 합니다. 둘 다 정수라 경고도 나오지 않습니다.',
    },
    {
      id: 'C-0207', form: 'bug', level: '기초', title: '사라진 크기',
      ask: '수량과 크기를 읽어 "3 L"을 출력하려는데 크기가 보이지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int count;
char size;
scanf("%d", &count);
scanf("%c", &size);
printf("%d %c\n", count, size);`),
      input: '3\nL\n',
      lines: [7],
      output: '3 L',
      actual: { output: '3' },
      fixed: program(raw`int count;
char size;
scanf("%d", &count);
scanf(" %c", &size);
printf("%d %c\n", count, size);`),
      hint: '3을 읽은 뒤 입력에 가장 먼저 남아 있는 것은 L일까요?',
      explain: '%d는 3만 읽고 뒤의 줄 바꿈을 남깁니다. %c는 줄 바꿈도 글자로 읽으므로 size에 줄 바꿈이 들어갑니다. " %c"처럼 앞에 빈칸을 넣으면 남은 빈칸과 줄 바꿈을 건너뛰고 L을 읽습니다.',
    },
    {
      id: 'C-0208', form: 'write', level: '입문', title: '넓이와 둘레',
      ask: '가로와 세로가 정수로 들어옵니다. `넓이 12, 둘레 14`처럼 출력하세요.',
      starter: starter('C-0208', '넓이와 둘레', raw`int width, height;

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int width, height;
scanf("%d %d", &width, &height);
printf("넓이 %d, 둘레 %d\n", width * height, (width + height) * 2);`),
      tests: [{ input: '3 4\n', output: '넓이 12, 둘레 14' }, { input: '10 10\n', output: '넓이 100, 둘레 40' }, { input: '1\n50\n', output: '넓이 50, 둘레 102' }, { input: '7 2\n', output: '넓이 14, 둘레 18' }],
      hint: '두 값을 읽을 때 &를 붙였나요? 둘레를 구할 때는 괄호가 필요합니다.',
      explain: 'scanf는 빈칸과 줄 바꿈을 건너뛰므로 두 수가 한 줄에 있어도 두 줄에 있어도 읽습니다. printf에는 계산식을 바로 적을 수 있습니다. (width + height) * 2의 괄호가 빠지면 height만 두 배가 됩니다.',
    },
    {
      id: 'C-0209', form: 'write', level: '기초', title: '학생 한 줄 요약',
      ask: '세 줄에 번호(정수), 등급(글자 하나), 평균(소수)이 차례로 들어옵니다. `7번 A 3.46`처럼 평균을 소수점 아래 두 자리로 맞추어 출력하세요.',
      starter: starter('C-0209', '학생 한 줄 요약', raw`int number;
char grade;
double average;

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int number;
char grade;
double average;
scanf("%d %c %lf", &number, &grade, &average);
printf("%d번 %c %.2f\n", number, grade, average);`),
      tests: [{ input: '7\nA\n3.456\n', output: '7번 A 3.46' }, { input: '12\nC\n2\n', output: '12번 C 2.00' }, { input: '1\nF\n0.004\n', output: '1번 F 0.00' }, { input: '30\nB\n3.999\n', output: '30번 B 4.00' }],
      hint: '글자를 읽기 전에 줄 바꿈이 남아 있습니다. double을 읽는 표시도 떠올려 보세요.',
      explain: '"%d %c %lf"에서 %c 앞의 빈칸이 남은 줄 바꿈을 건너뜁니다. 세 번에 나누어 읽어도 글자 앞에만 빈칸을 넣으면 됩니다. double은 %lf로 읽고 %.2f로 출력합니다.',
    },
    {
      id: 'C-0210', form: 'write', level: '중급', title: '분수를 소수와 퍼센트로',
      ask: '`3/4`처럼 분수 하나가 들어옵니다. `0.750 (75.0%)`처럼 소수는 세 자리, 퍼센트는 한 자리까지 출력하세요. 분모는 0이 아닙니다.',
      starter: starter('C-0210', '분수를 소수와 퍼센트로', raw`int top, bottom;

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int top, bottom;
scanf("%d/%d", &top, &bottom);
double value = 1.0 * top / bottom;
printf("%.3f (%.1f%%)\n", value, value * 100);`),
      tests: [{ input: '3/4\n', output: '0.750 (75.0%)' }, { input: '1/3\n', output: '0.333 (33.3%)' }, { input: '5/2\n', output: '2.500 (250.0%)' }, { input: '0/7\n', output: '0.000 (0.0%)' }, { input: '2/3\n', output: '0.667 (66.7%)' }],
      hint: '입력 사이의 /는 scanf의 따옴표 안에 그대로 적습니다. 퍼센트 기호를 출력하려면 두 번 적어야 합니다.',
      explain: '"%d/%d"로 읽으면 /를 지나 두 수를 받습니다. top / bottom은 정수 나눗셈이라 0이 되므로 1.0을 먼저 곱해 소수로 바꿉니다. 출력할 때 %는 표시의 시작이라서 기호로 쓰려면 %%로 적습니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
