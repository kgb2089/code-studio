import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '받는 것과 돌려주는 것',
      text: ['함수는 `돌려줄 자료형 이름(받을 값들)`로 적습니다. 받을 값에도 하나씩 자료형을 적습니다. `return`은 값을 부른 곳으로 돌려주고 함수를 끝냅니다.',
        '`main`도 함수입니다. 프로그램은 언제나 main에서 시작하고, 다른 함수는 부를 때만 실행됩니다.'],
      code: program(raw`printf("%d\n", area(2, 3));
printf("%d\n", area(4, 5) + 1);`, raw`int area(int width, int height) {
    return width * height;
}`),
      output: '6\n21',
    },
    {
      title: '돌려줄 것이 없으면 void',
      text: ['출력만 하는 함수처럼 돌려줄 값이 없으면 `void`로 적습니다. 이때는 `return`이 없어도 됩니다.',
        '받을 값이 없을 때도 괄호 안에 `void`를 적습니다.'],
      code: program(raw`printStars(3);
printStars(5);`, raw`void printStars(int n) {
    for (int i = 0; i < n; i++) {
        printf("*");
    }
    printf("\n");
}`),
      output: '***\n*****',
    },
    {
      title: '먼저 알려 주기, 선언',
      text: ['C는 위에서부터 읽습니다. 부르는 곳보다 **앞에** 함수가 있어야 합니다.',
        '뒤에 두고 싶으면 앞에 모양만 적은 **선언**을 둡니다. 첫 줄을 그대로 적고 세미콜론으로 끝냅니다.'],
      code: raw`#include <stdio.h>

int twice(int n);

int main(void) {
    printf("%d\n", twice(21));
    return 0;
}

int twice(int n) {
    return n * 2;
}`,
      output: '42',
    },
    {
      title: '값을 복사해서 받는다',
      text: ['함수에 넣은 변수는 **값만 복사**되어 들어갑니다. 함수 안에서 바꾸어도 부른 쪽의 변수는 그대로입니다.',
        '바뀐 값을 쓰려면 돌려받아 다시 담습니다. 부른 쪽의 변수를 직접 바꾸는 방법은 포인터에서 배웁니다.'],
      code: program(raw`int n = 5;
int bigger = addOne(n);
printf("%d %d\n", n, bigger);`, raw`int addOne(int n) {
    n = n + 1;
    return n;
}`),
      output: '5 6',
    },
    {
      title: '변수가 살아 있는 동안',
      text: ['함수 안에서 만든 변수는 부를 때마다 새로 생기고 끝나면 사라집니다. 앞에 `static`을 붙이면 **한 번만 만들어져** 다음에 부를 때까지 값이 남습니다.',
        '함수 밖에 만든 **전역 변수**는 모든 함수가 함께 씁니다. 어디에서 바꾸었는지 찾기 어려워지므로 꼭 필요할 때만 씁니다.'],
      code: program(raw`count();
count();
printf("%d\n", count());`, raw`int count(void) {
    static int kept = 0;
    int fresh = 0;
    kept++;
    fresh++;
    return kept * 10 + fresh;
}`),
      output: '31',
    },
    {
      title: '같은 이름이 안쪽에 또 있으면',
      text: ['중괄호 `{ }`로 묶은 곳을 **블록**이라고 합니다. 블록 안에서 만든 변수는 그 블록에서만 쓸 수 있습니다. 바깥에 같은 이름이 있으면 안쪽 변수가 바깥 변수를 **가립니다**. 블록이 끝나면 바깥 변수가 다시 보입니다.',
        '함수 안의 이름이 어느 변수인지는 **함수가 적힌 곳**에서 가까운 쪽부터 찾습니다. 부른 곳의 변수는 보이지 않습니다. 아래 `ring`의 bell은 main의 bell이 아니라 맨 위의 bell입니다.'],
      code: program(raw`int bell = 7;
if (bell > 5) {
    int bell = 0;
    bell = bell + 2;
    printf("%d\n", bell);
}
ring();
ring();
printf("%d %d\n", bell, heard());`, raw`int bell = 20;

void ring(void) {
    bell++;
}

int heard(void) {
    return bell;
}`),
      output: '2\n7 22',
    },
  ],
  mistakes: [
    { wrong: 'int twice(int n) {\n    n * 2;\n}', why: 'return이 없어 돌려받은 값을 알 수 없습니다. 컴파일할 때 경고가 나옵니다. return n * 2;로 적으세요.' },
    { wrong: 'int add(int a, b)', why: '받을 값마다 자료형을 적어야 합니다. int add(int a, int b)가 맞습니다.' },
    { wrong: 'int main(void) {\n    printf("%d", twice(3));   // twice는 아래에 있음', why: '부르기 전에 선언이나 함수가 없어 컴파일되지 않습니다. 위에 int twice(int n);을 적으세요.' },
  ],
  questions: [
    {
      id: 'C-0601', form: 'output', level: '입문', title: '제곱의 제곱',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`printf("%d\n", square(3) + square(4));
printf("%d\n", square(square(2)));`, raw`int square(int n) {
    return n * n;
}`),
      output: '25\n16',
      hint: '함수를 부른 자리에 돌려준 값을 적어 넣어 보세요. 안쪽 괄호부터 계산합니다.',
      explain: 'square(3)은 9, square(4)는 16이라 합은 25입니다. square(square(2))는 안쪽이 먼저 4를 돌려주고 그 4를 다시 제곱해 16이 됩니다.',
    },
    {
      id: 'C-0602', form: 'output', level: '기초', title: '안에서 바꾼 n',
      ask: '함수 안의 n과 main의 n이 같은 자리인지 생각하면서 적어 보세요.',
      code: program(raw`int n = 5;
change(n);
printf("밖 %d\n", n);
change(n * 2);`, raw`void change(int n) {
    n = n + 1;
    printf("안 %d\n", n);
}`),
      output: '안 6\n밖 5\n안 11',
      hint: '부를 때는 n의 자리가 아니라 값 5가 복사되어 들어갑니다.',
      explain: '함수 안의 n은 main의 n과 이름만 같은 다른 자리입니다. 안에서 6으로 바꾸어도 밖은 5 그대로입니다. 두 번째에는 5 * 2인 10이 들어가 안에서 11이 됩니다.',
    },
    {
      id: 'C-0603', form: 'output', level: '중급', title: '남는 값과 사라지는 값',
      ask: '세 번 부르는 동안 count, fresh, total이 어떻게 바뀌는지 표로 적어 보세요.',
      code: program(raw`next();
next();
printf("%d\n", next());
printf("%d\n", total);`, raw`int total = 0;

int next(void) {
    static int count = 0;
    int fresh = 0;
    count++;
    fresh++;
    total += count;
    return count * 10 + fresh;
}`),
      output: '31\n6',
      hint: 'static이 붙은 줄의 0은 한 번만 담깁니다. fresh는 부를 때마다 새로 만들어집니다.',
      explain: 'count는 static이라 1, 2, 3으로 이어지고 fresh는 매번 0에서 시작해 1입니다. 그래서 세 번째 결과는 31입니다. total은 함수 밖의 변수라 부를 때마다 count를 더해 1 + 2 + 3 = 6이 남습니다.',
    },
    {
      id: 'C-0604', form: 'blank', level: '입문', title: '넓이를 돌려주기',
      ask: '정수를 돌려주는 함수가 되도록 빈칸을 채우세요.',
      code: program(raw`printf("%d\n", area(3, 4) + 1);`, raw`[[1]] area(int width, int height) {
    [[2]] width * height;
}`),
      answers: [['int'], ['return']],
      output: '13',
      variants: [{ from: 'area(3, 4)', to: 'area(2, 5)', output: '11' }],
      hint: '맨 앞에는 돌려줄 값의 자료형을 적습니다. 부른 쪽에서는 돌려받은 값에 1을 더합니다.',
      explain: '곱한 결과가 정수이므로 int를 돌려준다고 적습니다. return은 그 값을 부른 자리로 보냅니다. void로 적으면 돌려줄 값이 없다는 뜻이라 1을 더할 수 없습니다.',
    },
    {
      id: 'C-0605', form: 'blank', level: '기초', title: '소수를 돌려주는 평균',
      ask: '평균 3.5가 나오도록, 돌려줄 자료형과 나누기 전에 바꿀 자료형을 채우세요.',
      code: raw`#include <stdio.h>

double average(int total, int count);

int main(void) {
    printf("%.1f\n", average(7, 2));
    return 0;
}

[[1]] average(int total, int count) {
    return ([[2]])total / count;
}`,
      answers: [['double'], ['double', 'float']],
      output: '3.5',
      variants: [{ from: 'average(7, 2)', to: 'average(9, 2)', output: '4.5' }, { from: 'average(7, 2)', to: 'average(6, 3)', output: '2.0' }],
      hint: '아래의 함수는 위에 적은 선언과 모양이 같아야 합니다. 정수끼리 나누면 어떻게 되나요?',
      explain: '선언과 함수의 첫 줄은 자료형까지 같아야 합니다. 다르면 컴파일되지 않습니다. total을 double로 바꾸고 나누어야 소수점 아래가 남습니다. 돌려줄 자료형만 double이면 이미 버린 3.0이 나옵니다.',
    },
    {
      id: 'C-0606', form: 'bug', level: '입문', title: '돌려받지 않은 값',
      ask: '세금 100원을 더한 1100을 바랐는데 1000이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int price = 1000;
addTax(price);
printf("%d\n", price);`, raw`int addTax(int won) {
    return won + won / 10;
}`),
      lines: [9],
      output: '1100',
      actual: { output: '1000' },
      fixed: program(raw`int price = 1000;
price = addTax(price);
printf("%d\n", price);`, raw`int addTax(int won) {
    return won + won / 10;
}`),
      hint: '함수가 돌려준 1100은 어디에 담겼나요?',
      explain: 'addTax는 1100을 돌려주지만 9번째 줄은 그 값을 받지 않고 버립니다. price에는 값만 복사되어 들어갔으므로 저절로 바뀌지 않습니다. price = addTax(price);로 돌려받아 담아야 합니다.',
    },
    {
      id: 'C-0607', form: 'bug', level: '기초', title: '돌려줄 때 사라진 반',
      ask: '5의 절반 2.5를 바랐는데 2.0이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`double result = half(5);
printf("%.1f\n", result);`, raw`int half(int n) {
    return n / 2.0;
}`),
      lines: [3],
      output: '2.5',
      actual: { output: '2.0' },
      fixed: program(raw`double result = half(5);
printf("%.1f\n", result);`, raw`double half(int n) {
    return n / 2.0;
}`),
      hint: 'n / 2.0은 2.5가 맞습니다. 그 값은 어떤 자료형으로 돌아가나요?',
      explain: '계산한 2.5를 돌려줄 때 int로 바뀌면서 소수점 아래를 버립니다. 받는 result가 double이어도 이미 2가 된 뒤입니다. 함수 이름 앞의 자료형이 돌려주는 값의 모양을 정합니다. 받는 n은 정수여도 괜찮습니다.',
    },
    {
      id: 'C-0608', form: 'write', level: '입문', title: '세제곱 함수',
      ask: '정수를 받아 세제곱을 돌려주는 함수 `cube`를 만드세요. 읽고 출력하는 줄은 적혀 있습니다. 입력은 -1000부터 1000까지입니다.',
      starter: starter('C-0608', '세제곱 함수', raw`int n;
scanf("%d", &n);
printf("%d\n", cube(n));`, '// 여기에 cube 함수를 작성하세요.'),
      solution: program(raw`int n;
scanf("%d", &n);
printf("%d\n", cube(n));`, raw`int cube(int n) {
    return n * n * n;
}`),
      tests: [{ input: '3\n', output: '27' }, { input: '-2\n', output: '-8' }, { input: '0\n', output: '0' }, { input: '1000\n', output: '1000000000' }, { input: '1\n', output: '1' }],
      hint: '정수를 받아 정수를 돌려줍니다. 함수 안에서 출력하지 말고 return으로 돌려주세요.',
      explain: 'n을 세 번 곱해 돌려줍니다. main보다 위에 두면 따로 선언하지 않아도 됩니다. C에는 거듭제곱 기호가 없습니다. n ^ 3은 전혀 다른 계산이므로 주의하세요.',
    },
    {
      id: 'C-0609', form: 'write', level: '기초', title: '몇 자리 수일까',
      ask: '0 이상의 정수를 받아 자릿수를 돌려주는 함수 `digits`를 만드세요. `0`은 한 자리입니다. 읽고 출력하는 줄은 적혀 있습니다.',
      starter: starter('C-0609', '몇 자리 수일까', raw`int n;
scanf("%d", &n);
printf("%d\n", digits(n));`, '// 여기에 digits 함수를 작성하세요.'),
      solution: program(raw`int n;
scanf("%d", &n);
printf("%d\n", digits(n));`, raw`int digits(int n) {
    int count = 1;
    while (n >= 10) {
        n /= 10;
        count++;
    }
    return count;
}`),
      tests: [{ input: '472\n', output: '3' }, { input: '0\n', output: '1' }, { input: '9\n', output: '1' }, { input: '10\n', output: '2' }, { input: '1999999999\n', output: '10' }, { input: '100000\n', output: '6' }],
      hint: '10으로 나눌 때마다 한 자리가 사라집니다. 0을 넣으면 반복이 몇 번 도나요?',
      explain: '한 자리에서 시작해 10 이상인 동안 나누면서 셉니다. 0에서 시작해 n > 0인 동안 세면 0을 넣었을 때 0이 나와 틀립니다. 함수 안에서 n을 바꾸어도 복사본이라 부른 쪽에는 영향이 없습니다.',
    },
    {
      id: 'C-0610', form: 'write', level: '중급', title: '소수가 몇 개',
      ask: 'n(1~10000)이 들어옵니다. 소수이면 1, 아니면 0을 돌려주는 함수 `isPrime`을 만들고, **1부터 n까지 소수의 개수**를 출력하세요. 소수는 1과 자신으로만 나누어떨어지는 2 이상의 수입니다.',
      starter: starter('C-0610', '소수가 몇 개', raw`int n;
scanf("%d", &n);

// 여기에 개수를 세어 출력하는 코드를 작성하세요.
`, '// 여기에 isPrime 함수를 작성하세요.'),
      solution: program(raw`int n;
scanf("%d", &n);
int count = 0;
for (int i = 1; i <= n; i++) {
    count += isPrime(i);
}
printf("%d\n", count);`, raw`int isPrime(int n) {
    if (n < 2) {
        return 0;
    }
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) {
            return 0;
        }
    }
    return 1;
}`),
      tests: [{ input: '10\n', output: '4' }, { input: '1\n', output: '0' }, { input: '2\n', output: '1' }, { input: '100\n', output: '25' }, { input: '10000\n', output: '1229' }, { input: '9\n', output: '4' }],
      hint: '나누어떨어지는 수를 찾으면 바로 0을 돌려줄 수 있습니다. 1을 돌려주는 줄은 어디에 있어야 할까요?',
      explain: '한 수가 소수인지 판단하는 일을 함수로 떼어 내면 세는 코드가 단순해집니다. 나누어떨어지면 return으로 바로 끝내고, 모두 지나온 뒤에야 1을 돌려줍니다. return 1을 반복 안에 두면 첫 수만 보고 끝나 9를 소수로 셉니다.',
    },
    {
      id: 'C-0611', form: 'output', level: '중급', title: '가려진 전역 변수',
      ask: '전역 변수 left를 main과 while 안의 변수가 차례로 가립니다. 줄마다 어느 left인지 적어 가며 따라가 보세요.',
      code: program(raw`int left = 3;
while (left > 0) {
    int left = half(9);
    printf("%d ", left);
    use(left);
    break;
}
left--;
printf("%d ", left);
show();`, raw`int left = 50;

int half(int left) {
    left = left / 2;
    return left;
}

void use(int n) {
    left = left - n;
}

void show(void) {
    printf("%d\n", left);
}`),
      output: '4 2 46',
      hint: 'use와 show에는 left를 만든 줄이 없습니다. half의 left는 받은 값을 담은 새 변수입니다.',
      explain: 'while 안의 left는 half가 돌려준 4이고, 그 블록에서만 보입니다. use는 부른 곳이 아니라 함수가 적힌 곳의 바깥에 있는 전역 변수에서 4를 빼 46으로 만듭니다. 블록이 끝나면 main의 left가 다시 보여 3에서 2가 됩니다. half 안에서 바꾼 값은 다른 left에 영향을 주지 않습니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
