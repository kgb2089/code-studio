import type { Level } from '../problemBank';
import { handLanguages, type HandLanguage } from './records';

export { handLanguages, type HandLanguage };
export const handKinds = ['값 바꾸기', '조건과 반복', '중첩 반복', '배열과 문자열', '함수와 재귀', '알고리즘'] as const;
export interface HandExercise {
  id: string; kind: typeof handKinds[number]; level: Level; title: string;
  code: Record<HandLanguage, string>;
  hint: string; explain: string;
}
/** C 코드의 앞뒤는 모두 같다. */
const c = (body: string, above = '') => `#include <stdio.h>\n\n${above ? above.trim() + '\n\n' : ''}int main(void) {\n${body.trim().split('\n').map(line => line && '    ' + line).join('\n')}\n    return 0;\n}\n`;
const make = (kind: HandExercise['kind']) => (id: string, level: Level, title: string, python: string, body: string, hint: string, explain: string, above?: string): HandExercise => ({ id, kind, level, title, code: { python: python.trim() + '\n', c: c(body, above) }, hint, explain });
const value = make('값 바꾸기'), loop = make('조건과 반복'), nest = make('중첩 반복'), list = make('배열과 문자열'), func = make('함수와 재귀'), algo = make('알고리즘');

export const handExercises: readonly HandExercise[] = [
  value('HT-01', '입문', '두 값 맞바꾸기', `
a = 3
b = 7
temp = a
a = b
b = temp
print(a, b)`, `
int a = 3;
int b = 7;
int temp = a;
a = b;
b = temp;
printf("%d %d\\n", a, b);`, '오른쪽을 먼저 읽고 왼쪽에 넣습니다. 오른쪽의 변수는 바뀌지 않습니다.', 'temp에 처음 a를 옮겨 두었기 때문에 a를 덮어쓴 뒤에도 3을 되찾을 수 있습니다.'),
  value('HT-02', '입문', '임시 변수 없이 바꾸기', `
a = 5
b = 2
a = a + b
b = a - b
a = a - b
print(a, b)`, `
int a = 5;
int b = 2;
a = a + b;
b = a - b;
a = a - b;
printf("%d %d\\n", a, b);`, '줄마다 바로 앞 줄에서 바뀐 값을 씁니다. 처음 값을 쓰면 틀립니다.', '합을 a에 모아 두면 한쪽을 빼서 다른 쪽을 얻습니다. 네 번째 줄의 a는 5가 아니라 7입니다.'),
  value('HT-03', '입문', '자릿수 떼어 내기', `
n = 347
a = n % 10
n = n // 10
b = n % 10
n = n // 10
total = a + b + n
print(total)`, `
int n = 347;
int a = n % 10;
n = n / 10;
int b = n % 10;
n = n / 10;
int total = a + b + n;
printf("%d\\n", total);`, '10으로 나눈 나머지는 일의 자리이고, 몫은 일의 자리를 뗀 수입니다.', '347에서 7, 4, 3을 차례로 떼어 내 더하면 14입니다.'),
  value('HT-04', '입문', '계산하며 넣기', `
x = 10
x += 5
x *= 2
x -= 4
y = x // 4
x %= y
print(x, y)`, `
int x = 10;
x += 5;
x *= 2;
x -= 4;
int y = x / 4;
x %= y;
printf("%d %d\\n", x, y);`, '정수끼리 나눈 몫은 소수점 아래를 버립니다.', '26을 4로 나눈 몫은 6이고, 26을 6으로 나눈 나머지는 2입니다. y를 구한 뒤에 x가 바뀌어도 y는 그대로입니다.'),
  value('HT-05', '기초', '비트로 계산하기', `
a = 12
b = 10
c = a & b
d = a | b
e = a ^ b
a = a << 1
b = b >> 2
print(c, d, e, a, b)`, `
int a = 12;
int b = 10;
int c = a & b;
int d = a | b;
int e = a ^ b;
a = a << 1;
b = b >> 2;
printf("%d %d %d %d %d\\n", c, d, e, a, b);`, '12는 1100, 10은 1010입니다. 같은 자리끼리 견주세요.', '&는 둘 다 1인 1000, |는 하나라도 1인 1110, ^는 서로 다른 0110입니다. 왼쪽으로 한 칸 밀면 두 배, 오른쪽으로 두 칸 밀면 4로 나눈 몫입니다.'),

  loop('HT-06', '입문', '1부터 4까지 더하기', `
total = 0
for i in range(1, 5):
    total += i
print(total)`, `
int total = 0;
for (int i = 1; i <= 4; i++) {
    total += i;
}
printf("%d\\n", total);`, 'range(1, 5)는 5를 넣지 않습니다. i가 바뀐 다음 줄에서 total이 바뀝니다.', '1, 3, 6, 10으로 쌓입니다. 두 언어 모두 1부터 4까지 네 번 돕니다.'),
  loop('HT-07', '입문', '홀수만 더하기', `
total = 0
for i in range(1, 6):
    if i % 2 == 1:
        total += i
print(total)`, `
int total = 0;
for (int i = 1; i <= 5; i++) {
    if (i % 2 == 1) {
        total += i;
    }
}
printf("%d\\n", total);`, 'if가 거짓이면 total의 줄은 지나가지 않습니다.', 'i가 1, 3, 5일 때만 더해 1, 4, 9가 됩니다. i가 짝수일 때는 바뀌는 것이 i뿐입니다.'),
  loop('HT-08', '기초', '3n + 1', `
n = 5
count = 0
while n != 1:
    if n % 2 == 0:
        n = n // 2
    else:
        n = 3 * n + 1
    count += 1
print(count)`, `
int n = 5;
int count = 0;
while (n != 1) {
    if (n % 2 == 0) {
        n = n / 2;
    } else {
        n = 3 * n + 1;
    }
    count += 1;
}
printf("%d\\n", count);`, '짝수면 반으로 나누고, 홀수면 세 배에 1을 더합니다. 1이 되면 멈춥니다.', '5, 16, 8, 4, 2, 1로 바뀌고 다섯 번 만에 끝납니다. 1이 된 뒤에도 count는 한 번 더 늘고 나서 조건을 봅니다.'),
  loop('HT-09', '기초', '건너뛰기와 멈추기', `
total = 0
for i in range(1, 10):
    if i % 3 == 0:
        continue
    if i > 5:
        break
    total += i
print(total)`, `
int total = 0;
for (int i = 1; i < 10; i++) {
    if (i % 3 == 0) {
        continue;
    }
    if (i > 5) {
        break;
    }
    total += i;
}
printf("%d\\n", total);`, 'continue는 다음 i로 넘어가고 break는 반복을 끝냅니다. i가 6일 때 어느 것이 먼저인지 보세요.', '3과 6은 건너뛰고 7에서 멈춥니다. 6도 5보다 크지만 앞의 if에서 먼저 넘어가므로 멈추지 않습니다.'),
  loop('HT-10', '기초', '2진수로 바꾸기', `
n = 13
place = 1
result = 0
while n > 0:
    result += n % 2 * place
    place *= 10
    n = n // 2
print(result)`, `
int n = 13;
int place = 1;
int result = 0;
while (n > 0) {
    result += n % 2 * place;
    place *= 10;
    n = n / 2;
}
printf("%d\\n", result);`, 'n이 짝수일 때는 0을 더하므로 result가 바뀌지 않습니다. 그 줄은 표에 없습니다.', '나머지 1, 0, 1, 1을 일의 자리부터 놓아 1101이 됩니다. place는 다음 자리의 값입니다.'),

  nest('HT-11', '입문', '곱을 모두 더하기', `
total = 0
for i in range(1, 3):
    for j in range(1, 4):
        total += i * j
print(total)`, `
int total = 0;
for (int i = 1; i <= 2; i++) {
    for (int j = 1; j <= 3; j++) {
        total += i * j;
    }
}
printf("%d\\n", total);`, 'i가 한 번 바뀔 때 j는 1, 2, 3을 모두 돕니다.', 'i가 1일 때 1 + 2 + 3, i가 2일 때 2 + 4 + 6이라 모두 18입니다.'),
  nest('HT-12', '기초', '안쪽 횟수가 달라질 때', `
count = 0
for i in range(1, 3):
    for j in range(i + 1):
        count += 1
print(count)`, `
int count = 0;
for (int i = 1; i <= 2; i++) {
    for (int j = 0; j <= i; j++) {
        count += 1;
    }
}
printf("%d\\n", count);`, 'j의 끝이 i에 따라 달라집니다. i가 1이면 j는 0과 1입니다.', 'i가 1일 때 두 번, 2일 때 세 번이라 다섯 번입니다. 이렇게 안쪽 횟수를 더하는 것이 시간 복잡도 계산의 바탕입니다.'),
  nest('HT-13', '입문', '곱셈표 찍기', `
for i in range(2, 4):
    for j in range(1, 4):
        print(i * j)`, `
for (int i = 2; i <= 3; i++) {
    for (int j = 1; j <= 3; j++) {
        printf("%d\\n", i * j);
    }
}`, '변수가 바뀌지 않아도 화면에 찍히면 출력 칸에 적습니다.', '2, 4, 6을 찍은 뒤 i가 3이 되어 3, 6, 9를 찍습니다. j는 i가 바뀔 때마다 1부터 다시 시작합니다.'),
  nest('HT-14', '중급', '안쪽에서만 멈추기', `
count = 0
for i in range(1, 4):
    for j in range(1, 4):
        if i + j == 4:
            break
        count += 1
print(count)`, `
int count = 0;
for (int i = 1; i <= 3; i++) {
    for (int j = 1; j <= 3; j++) {
        if (i + j == 4) {
            break;
        }
        count += 1;
    }
}
printf("%d\\n", count);`, 'break는 자기가 든 반복 하나만 끝냅니다. 바깥 i는 계속 바뀝니다.', 'i가 1이면 j가 3에서, 2이면 2에서, 3이면 1에서 멈춥니다. 센 횟수는 2 + 1 + 0입니다.'),
  nest('HT-15', '중급', '소수의 개수', `
count = 0
for n in range(4, 7):
    d = 2
    while n % d != 0:
        d += 1
    if d == n:
        count += 1
print(count)`, `
int count = 0;
int d = 0;
for (int n = 4; n <= 6; n++) {
    d = 2;
    while (n % d != 0) {
        d += 1;
    }
    if (d == n) {
        count += 1;
    }
}
printf("%d\\n", count);`, 'd가 이미 2이면 2를 다시 넣어도 바뀌지 않습니다. 그 줄은 표에 없습니다.', '처음 나누어떨어지는 d가 자기 자신이면 소수입니다. 5만 d가 5까지 가므로 1개입니다.'),

  list('HT-16', '입문', '배열의 합', `
a = [4, 1, 7]
total = 0
for i in range(3):
    total += a[i]
print(total)`, `
int a[3] = {4, 1, 7};
int total = 0;
for (int i = 0; i < 3; i++) {
    total += a[i];
}
printf("%d\\n", total);`, '배열의 번호는 0부터 시작합니다. 배열은 [4, 1, 7]처럼 적거나 4 1 7로 적습니다.', 'a[0], a[1], a[2]를 차례로 더해 4, 5, 12가 됩니다. 배열은 읽기만 했으므로 처음 한 번만 적습니다.'),
  list('HT-17', '입문', '가장 큰 값', `
a = [3, 8, 5, 9]
big = a[0]
for i in range(1, 4):
    if a[i] > big:
        big = a[i]
print(big)`, `
int a[4] = {3, 8, 5, 9};
int big = a[0];
for (int i = 1; i < 4; i++) {
    if (a[i] > big) {
        big = a[i];
    }
}
printf("%d\\n", big);`, '지금까지의 가장 큰 값보다 클 때만 바뀝니다.', '3에서 시작해 8, 9로 바뀝니다. 5는 8보다 작아 지나갑니다.'),
  list('HT-18', '기초', '배열 뒤집기', `
a = [1, 2, 3, 4]
i = 0
j = 3
while i < j:
    temp = a[i]
    a[i] = a[j]
    a[j] = temp
    i += 1
    j -= 1
print(a[0], a[3])`, `
int a[4] = {1, 2, 3, 4};
int i = 0;
int j = 3;
while (i < j) {
    int temp = a[i];
    a[i] = a[j];
    a[j] = temp;
    i += 1;
    j -= 1;
}
printf("%d %d\\n", a[0], a[3]);`, '배열은 한 칸만 바뀌어도 바뀐 뒤의 전체를 적습니다.', '양 끝에서 한 칸씩 안으로 들어오며 바꿉니다. i가 2, j가 1이 되면 서로 지나쳤으므로 멈춥니다.'),
  list('HT-19', '기초', '글자 세기', `
s = "banana"
count = 0
for i in range(6):
    if s[i] == "a":
        count += 1
print(count)`, `
char s[] = "banana";
int count = 0;
for (int i = 0; i < 6; i++) {
    if (s[i] == 'a') {
        count += 1;
    }
}
printf("%d\\n", count);`, '글자의 번호도 0부터입니다. 글은 따옴표 없이 banana로 적어도 됩니다.', 'a는 1, 3, 5번에 있습니다. i가 바뀐 바로 다음에 count가 바뀌는 곳을 보면 됩니다.'),
  list('HT-20', '중급', '개수를 세고 쌓기', `
a = [1, 0, 2, 1]
c = [0, 0, 0]
for i in range(4):
    c[a[i]] += 1
for i in range(1, 3):
    c[i] += c[i - 1]
print(c[1], c[2])`, `
int a[4] = {1, 0, 2, 1};
int c[3] = {0, 0, 0};
for (int i = 0; i < 4; i++) {
    c[a[i]] += 1;
}
for (int i = 1; i < 3; i++) {
    c[i] += c[i - 1];
}
printf("%d %d\\n", c[1], c[2]);`, 'c의 번호로 쓰이는 것은 i가 아니라 a[i]의 값입니다.', '앞에서는 값마다 몇 개인지 세고, 뒤에서는 앞의 개수를 더합니다. 계수 정렬이 이 표로 자리를 정합니다.'),

  func('HT-21', '입문', '함수에 값 넘기기', `
def double(x):
    x = x * 2
    return x

a = 5
b = double(a)
print(a, b)`, `
int a = 5;
int b = twice(a);
printf("%d %d\\n", a, b);`, '함수를 부르면 함수의 첫 줄에서 매개변수가 값을 받습니다. 돌아온 뒤에 부른 줄의 변수가 바뀝니다.', 'x는 a의 값을 받은 다른 변수입니다. x가 10이 되어도 a는 5입니다.', `
int twice(int x) {
    x = x * 2;
    return x;
}`),
  func('HT-22', '기초', '함수가 함수를 부를 때', `
def add(a, b):
    c = a + b
    return c

def three(n):
    t = add(n, n)
    return add(t, n)

x = three(4)
print(x)`, `
int x = three(4);
printf("%d\\n", x);`, 'add가 돌아오면 three의 부른 줄로 갑니다. 두 번째 add에서 a와 b가 받는 값이 달라집니다.', '첫 add는 8을 돌려주어 t가 8이 되고, 두 번째 add가 12를 돌려줍니다. three는 그 값을 그대로 돌려줍니다.', `
int add(int a, int b) {
    int c = a + b;
    return c;
}

int three(int n) {
    int t = add(n, n);
    return add(t, n);
}`),
  func('HT-23', '기초', '팩토리얼', `
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

x = fact(3)
print(x)`, `
int x = fact(3);
printf("%d\\n", x);`, '부를 때마다 새 n이 생깁니다. 가장 나중에 부른 것이 먼저 돌아옵니다.', 'n이 3, 2, 1로 내려간 뒤 1, 2, 6을 돌려주며 올라옵니다. 돌아올 때의 n은 저마다 기억하던 값입니다.', `
int fact(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * fact(n - 1);
}`),
  func('HT-24', '중급', '피보나치의 호출 차례', `
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

x = fib(3)
print(x)`, `
int x = fib(3);
printf("%d\\n", x);`, '왼쪽 fib(n - 1)이 완전히 끝난 다음에 오른쪽 fib(n - 2)를 부릅니다.', '3, 2, 1, 0, 1의 차례로 부릅니다. fib(1)을 두 번 구하므로, n이 커지면 같은 것을 아주 많이 되풀이합니다.', `
int fib(int n) {
    if (n < 2) {
        return n;
    }
    return fib(n - 1) + fib(n - 2);
}`),
  func('HT-25', '중급', '돌아오면서 찍기', `
def show(n):
    if n > 1:
        show(n // 2)
    print(n % 2)

show(6)`, `
show(6);`, '찍는 줄은 다시 부르는 줄보다 뒤에 있습니다. 가장 안쪽의 것이 먼저 찍습니다.', '6, 3, 1로 내려간 뒤 1, 1, 0을 찍습니다. 6의 2진수인 110입니다. 찍는 줄을 앞으로 옮기면 거꾸로 나옵니다.', `
void show(int n) {
    if (n > 1) {
        show(n / 2);
    }
    printf("%d\\n", n % 2);
}`),

  algo('HT-26', '기초', '최대공약수', `
a = 48
b = 18
while b != 0:
    r = a % b
    a = b
    b = r
print(a)`, `
int a = 48;
int b = 18;
while (b != 0) {
    int r = a % b;
    a = b;
    b = r;
}
printf("%d\\n", a);`, '나머지를 먼저 구해 두고, b를 a로, 나머지를 b로 옮깁니다.', '(48, 18), (18, 12), (12, 6), (6, 0)으로 줄어듭니다. b가 0이 되었을 때의 a가 최대공약수입니다.'),
  algo('HT-27', '기초', '이진 탐색', `
a = [2, 5, 8, 12, 16, 23, 38]
low = 0
high = 6
mid = 3
while a[mid] != 16:
    if a[mid] < 16:
        low = mid + 1
    else:
        high = mid - 1
    mid = (low + high) // 2
print(mid)`, `
int a[7] = {2, 5, 8, 12, 16, 23, 38};
int low = 0;
int high = 6;
int mid = 3;
while (a[mid] != 16) {
    if (a[mid] < 16) {
        low = mid + 1;
    } else {
        high = mid - 1;
    }
    mid = (low + high) / 2;
}
printf("%d\\n", mid);`, '가운데 값이 찾는 값보다 작으면 low를, 크면 high를 옮깁니다. 한 번에 하나만 바뀝니다.', '12는 작아 low가 4, 23은 커서 high가 4가 됩니다. 세 번 만에 4번 칸의 16을 찾았습니다.'),
  algo('HT-28', '중급', '버블 정렬 한 바퀴', `
a = [5, 2, 4, 1]
for j in range(3):
    if a[j] > a[j + 1]:
        temp = a[j]
        a[j] = a[j + 1]
        a[j + 1] = temp
print(a[3])`, `
int a[4] = {5, 2, 4, 1};
for (int j = 0; j < 3; j++) {
    if (a[j] > a[j + 1]) {
        int temp = a[j];
        a[j] = a[j + 1];
        a[j + 1] = temp;
    }
}
printf("%d\\n", a[3]);`, '바꾸는 도중에는 같은 값이 두 칸에 있습니다. 그 모습도 적으세요. temp는 5를 다시 넣어도 바뀌지 않습니다.', '가장 큰 5가 이웃과 자리를 바꾸며 맨 끝으로 갑니다. temp가 늘 5인 것은 5가 계속 옮겨지기 때문입니다.'),
  algo('HT-29', '중급', '삽입 정렬', `
a = [4, 1, 3]
for i in range(1, 3):
    key = a[i]
    j = i - 1
    while j >= 0 and a[j] > key:
        a[j + 1] = a[j]
        j -= 1
    a[j + 1] = key
print(a[0], a[1], a[2])`, `
int a[3] = {4, 1, 3};
int key = 0;
for (int i = 1; i < 3; i++) {
    key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
        a[j + 1] = a[j];
        j -= 1;
    }
    a[j + 1] = key;
}
printf("%d %d %d\\n", a[0], a[1], a[2]);`, 'key보다 큰 것을 한 칸씩 뒤로 옮긴 다음, 비운 자리에 key를 넣습니다.', '1을 넣을 때는 4를 밀고 맨 앞에, 3을 넣을 때는 4만 밀고 가운데에 넣습니다. 미는 동안 4가 두 칸에 보이는 것이 맞습니다.'),
  algo('HT-30', '중급', '계단 오르는 방법의 수', `
d = [0, 1, 2, 0, 0, 0]
for i in range(3, 6):
    d[i] = d[i - 1] + d[i - 2]
print(d[5])`, `
int d[6] = {0, 1, 2, 0, 0, 0};
for (int i = 3; i < 6; i++) {
    d[i] = d[i - 1] + d[i - 2];
}
printf("%d\\n", d[5]);`, '바로 앞의 두 칸을 더합니다. 앞에서 구한 값을 다시 씁니다.', '3, 5, 8이 차례로 채워집니다. 한 번 구한 값을 표에 두고 다시 쓰는 것이 동적 계획법입니다.'),
];
