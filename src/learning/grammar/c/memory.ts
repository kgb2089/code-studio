import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

const libs = ['stdio.h', 'stdlib.h'];
const node = raw`struct Node {
    int value;
    struct Node *next;
};`;
const push = (link: string) => raw`struct Node *push(struct Node *head, int value) {
    struct Node *node = malloc(sizeof *node);
    if (node == NULL) {
        return head;
    }
    node->value = value;
    node->next = ` + link + raw`;
    return node;
}`;
const release = raw`while (head != NULL) {
    struct Node *next = head->next;
    free(head);
    head = next;
}`;
const showList = raw`struct Node *head = NULL;
for (int i = 1; i <= 3; i++) {
    head = push(head, i * 10);
}
for (struct Node *p = head; p != NULL; p = p->next) {
    printf("%d\n", p->value);
}
` + release;
const evensMain = raw`int n, count, a[100];
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
}
int *even = evens(a, n, &count);
if (even == NULL) {
    return 1;
}
printf("%d개\n", count);
for (int i = 0; i < count; i++) {
    printf("%d\n", even[i]);
}
free(even);`;

export default {
  parts: [
    {
      title: '필요한 만큼 빌리고 돌려주기',
      text: ['지금까지의 배열은 크기를 코드에 적어 두었습니다. 실행해 봐야 크기를 알 수 있을 때는 `malloc()`으로 자리를 빌립니다. `malloc(n * sizeof(int))`는 **int n칸의 바이트 수**를 달라는 뜻이고 첫 칸의 주소를 돌려줍니다. `<stdlib.h>`가 필요합니다.',
        '자리가 모자라면 `NULL`을 돌려주므로 쓰기 전에 확인합니다. 다 쓴 자리는 `free()`로 **한 번만** 돌려줍니다. 빌린 자리는 함수가 끝나도 저절로 사라지지 않습니다.'],
      code: program(raw`int n = 4;
int *a = malloc(n * sizeof(int));
if (a == NULL) {
    return 1;
}
for (int i = 0; i < n; i++) {
    a[i] = i * i;
}
printf("%d %d\n", a[2], a[3]);
free(a);`, '', libs),
      output: '4 9',
    },
    {
      title: '0으로 채워 빌리기',
      text: ['`malloc()`으로 빌린 칸에는 무엇이 들어 있는지 알 수 없습니다. 값을 넣기 전에 읽으면 안 됩니다.',
        '`calloc(칸의 수, 한 칸의 크기)`는 **0으로 채운** 자리를 빌려줍니다. 개수를 세는 배열처럼 0에서 시작할 때 알맞습니다.'],
      code: program(raw`int *count = calloc(5, sizeof(int));
if (count == NULL) {
    return 1;
}
count[3]++;
count[3]++;
printf("%d %d\n", count[0], count[3]);
free(count);`, '', libs),
      output: '0 2',
    },
    {
      title: '모자라면 늘리기',
      text: ['`realloc(a, 새 크기)`는 자리를 늘리거나 줄입니다. 옆에 빈자리가 없으면 **다른 곳으로 옮기고 값을 복사**해 줍니다. 그래서 돌려준 주소를 새로 받아야 하고, 옛 주소는 더 쓰지 않습니다.',
        '늘리지 못하면 NULL을 돌려주고 원래 자리는 그대로 둡니다. `a = realloc(a, …)`라고 바로 받으면 그때 원래 주소를 잃어버리므로 다른 변수로 받아 확인합니다.'],
      code: program(raw`int *a = malloc(2 * sizeof(int));
if (a == NULL) {
    return 1;
}
a[0] = 5;
a[1] = 6;
int *bigger = realloc(a, 3 * sizeof(int));
if (bigger == NULL) {
    free(a);
    return 1;
}
a = bigger;
a[2] = 7;
printf("%d %d %d\n", a[0], a[1], a[2]);
free(a);`, '', libs),
      output: '5 6 7',
    },
    {
      title: '함수에서 만들어 돌려주기',
      text: ['함수 안의 배열은 함수가 끝나면 사라지므로 주소를 돌려줄 수 없었습니다. 빌린 자리는 남아 있으므로 **주소를 돌려줘도 됩니다**.',
        '대신 돌려받은 쪽이 `free()`를 책임집니다. 함수를 만들 때 누가 돌려줄지 정해 두세요. 문자열을 담을 때는 끝 글자까지 `strlen(s) + 1`칸이 필요합니다.'],
      code: program(raw`char *a = repeat('=', 5);
if (a == NULL) {
    return 1;
}
printf("[%s]\n", a);
free(a);`, raw`char *repeat(char c, int n) {
    char *s = malloc(n + 1);
    if (s == NULL) {
        return NULL;
    }
    for (int i = 0; i < n; i++) {
        s[i] = c;
    }
    s[n] = '\0';
    return s;
}`, libs),
      output: '[=====]',
    },
    {
      title: '하나씩 빌려 이어 달기',
      text: ['구조체를 하나씩 빌리고 **다음 구조체의 주소**를 넣어 두면 몇 개든 이어 달 수 있습니다. 학습 메뉴의 연결 리스트가 이렇게 만들어집니다.',
        '돌려줄 때는 `free()`를 하기 **전에** 다음 주소를 옮겨 적습니다. 돌려준 자리의 값은 더 읽으면 안 되기 때문입니다.'],
      code: program(raw`struct Node *head = NULL;
for (int i = 1; i <= 3; i++) {
    head = push(head, i);
}
int sum = 0;
for (struct Node *p = head; p != NULL; p = p->next) {
    sum += p->value;
}
printf("%d %d\n", head->value, sum);
` + release, node + '\n\n' + push('head'), libs),
      output: '3 6',
    },
  ],
  mistakes: [
    { wrong: 'int *a = malloc(n);', why: 'n칸이 아니라 n바이트를 빌립니다. int 한 칸은 여러 바이트이므로 뒤쪽 칸은 남의 자리입니다. malloc(n * sizeof(int))로 적습니다.' },
    { wrong: 'free(a);\nprintf("%d\\n", a[0]);', why: '돌려준 자리를 읽었습니다. 그럴듯한 값이 나올 때도 있어 더 위험합니다. 다 쓴 뒤에 돌려주고, 이어서 쓸 변수라면 a = NULL;로 비워 두세요.' },
    { wrong: 'free(a);\nfree(a);', why: '같은 자리를 두 번 돌려주면 프로그램이 멈추거나 다른 자료가 망가집니다. 같은 자리를 가리키는 포인터가 여럿이면 한 번만 돌려줍니다.' },
    { wrong: 'for (int i = 0; i < 1000; i++) {\n    int *a = malloc(100 * sizeof(int));\n    a[0] = i;\n}', why: '빌린 주소를 잃어버려 돌려줄 수 없습니다. 이런 일이 쌓이면 쓸 수 있는 자리가 줄어듭니다. 이것을 메모리 누수라고 합니다. 반복 안에서 빌렸다면 그 안에서 free(a);를 부르세요.' },
  ],
  questions: [
    {
      id: 'C-1101', form: 'output', level: '입문', title: '한 자리, 두 이름',
      ask: 'malloc을 몇 번 불렀는지 세면서 출력을 적어 보세요.',
      code: program(raw`int *a = malloc(3 * sizeof(int));
if (a == NULL) {
    return 1;
}
a[0] = 1;
a[1] = 2;
a[2] = 3;
int *b = a;
b[1] = 9;
printf("%d %d\n", a[1], b[2]);
free(a);`, '', libs),
      output: '9 3',
      hint: 'int *b = a;는 새 자리를 빌리나요, 주소를 옮겨 적나요?',
      explain: '자리는 한 번만 빌렸고 b에는 주소만 옮겨 적었습니다. a와 b는 같은 세 칸을 가리키므로 b[1] = 9 뒤에 a[1]도 9입니다. 빌린 자리가 하나이므로 free도 한 번만 부릅니다.',
    },
    {
      id: 'C-1102', form: 'output', level: '기초', title: '늘려도 남는 값',
      ask: '자리를 늘린 뒤 앞쪽 칸의 값이 어떻게 되는지 생각하며 출력을 적어 보세요.',
      code: program(raw`int *a = calloc(2, sizeof(int));
if (a == NULL) {
    return 1;
}
a[1] = 4;
int *bigger = realloc(a, 4 * sizeof(int));
if (bigger == NULL) {
    free(a);
    return 1;
}
a = bigger;
a[2] = a[0] + a[1];
a[3] = a[1] * a[2];
for (int i = 0; i < 4; i++) {
    printf("%d\n", a[i]);
}
free(a);`, '', libs),
      output: '0\n4\n4\n16',
      hint: 'calloc이 빌려준 칸에는 처음에 무엇이 들어 있나요?',
      explain: 'calloc은 0으로 채워 주므로 a[0]은 0입니다. realloc은 자리를 옮기더라도 있던 값을 그대로 복사합니다. 새로 늘어난 a[2]와 a[3]에는 무엇이 있을지 모르므로 읽기 전에 값을 넣었습니다. 0 + 4 = 4, 4 × 4 = 16입니다.',
    },
    {
      id: 'C-1103', form: 'output', level: '중급', title: '앞에 이어 달기',
      ask: 'head가 늘 마지막에 만든 칸을 가리킨다는 점을 생각하며 따라가 보세요.',
      code: program(raw`struct Node *head = NULL;
for (int i = 1; i <= 4; i++) {
    if (i % 2 == 0) {
        head = push(head, i * 10);
    } else {
        head = push(head, i);
    }
}
head->next->value += 5;
for (struct Node *p = head; p != NULL; p = p->next) {
    printf("%d\n", p->value);
}
` + release, node + '\n\n' + push('head'), libs),
      output: '40\n8\n20\n1',
      hint: '1, 20, 3, 40을 차례로 맨 앞에 끼웠습니다. 가장 나중에 넣은 것이 어디에 있나요?',
      explain: '새 칸의 next에 지금까지의 head를 넣고 새 칸을 head로 삼으므로 넣은 순서와 거꾸로 이어집니다. 40, 3, 20, 1입니다. head->next는 두 번째 칸이라 3이 8이 됩니다. 돌려줄 때는 free보다 먼저 다음 주소를 옮겨 적었습니다.',
    },
    {
      id: 'C-1104', form: 'blank', level: '입문', title: '0에서 시작하는 개수',
      ask: '**0으로 채운** 자리를 빌려 개수를 세고, 다 쓴 뒤 돌려주도록 함수 이름을 채우세요.',
      code: program(raw`int data[6] = {1, 3, 1, 2, 1, 3};
int *count = [[1]](4, sizeof(int));
if (count == NULL) {
    return 1;
}
for (int i = 0; i < 6; i++) {
    count[data[i]]++;
}
printf("%d %d %d\n", count[1], count[2], count[3]);
[[2]](count);`, '', libs),
      answers: [['calloc'], ['free']],
      output: '3 1 2',
      variants: [{ from: '{1, 3, 1, 2, 1, 3}', to: '{3, 3, 3, 3, 1, 1}', output: '2 0 4' }],
      hint: 'malloc은 받는 값이 하나이고 0으로 채워 주지 않습니다. 칸의 수와 크기를 따로 받는 함수를 떠올려 보세요.',
      explain: 'calloc(4, sizeof(int))는 int 네 칸을 0으로 채워 빌려줍니다. malloc으로 빌리면 처음 값을 알 수 없어 ++를 해도 개수가 되지 않습니다. 어떻게 빌렸든 돌려줄 때는 free입니다.',
    },
    {
      id: 'C-1105', form: 'blank', level: '기초', title: '주소를 잃지 않고 늘리기',
      ask: '두 배로 늘리고, 성공했을 때만 a가 새 자리를 가리키도록 빈칸을 채우세요.',
      code: program(raw`int n = 2;
int *a = malloc(n * sizeof(int));
if (a == NULL) {
    return 1;
}
a[0] = 7;
a[1] = 8;
int *bigger = NULL;
bigger = realloc([[1]], n * 2 * sizeof(int));
if (bigger == NULL) {
    free(a);
    return 1;
}
a = [[2]];
a[2] = 9;
a[3] = 10;
printf("%d %d %d %d\n", a[0], a[1], a[2], a[3]);
free(a);`, '', libs),
      answers: [['a', '&a[0]'], ['bigger', '&bigger[0]']],
      output: '7 8 9 10',
      variants: [{ from: 'a[0] = 7;', to: 'a[0] = -3;', output: '-3 8 9 10' }],
      hint: 'realloc은 어느 자리를 늘릴지 알아야 합니다. 늘린 자리의 주소는 어디에 있나요?',
      explain: 'realloc에 늘릴 자리 a를 주면 새 주소를 돌려줍니다. 자리를 옮겼을 수 있으므로 a = bigger로 바꿔야 합니다. 처음부터 a에 받으면 실패했을 때 NULL이 a를 덮어 원래 자리를 돌려줄 수 없습니다.',
    },
    {
      id: 'C-1106', form: 'bug', level: '입문', title: '주소를 담을 변수',
      ask: '세 칸을 빌려 "30"을 바랐는데 컴파일되지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int a = malloc(3 * sizeof(int));
if (a == NULL) {
    return 1;
}
a[2] = 30;
printf("%d\n", a[2]);
free(a);`, '', libs),
      lines: [5],
      output: '30',
      actual: { error: "incompatible pointer to integer conversion initializing 'int' with an expression of type 'void *'" },
      fixed: program(raw`int *a = malloc(3 * sizeof(int));
if (a == NULL) {
    return 1;
}
a[2] = 30;
printf("%d\n", a[2]);
free(a);`, '', libs),
      hint: 'malloc이 돌려주는 것은 값인가요, 주소인가요?',
      explain: 'malloc은 빌린 자리의 첫 주소를 돌려줍니다. 주소를 담으려면 int가 아니라 int *a여야 합니다. a가 정수라서 a[2]도 오류가 되지만, 선언 한 줄을 고치면 함께 사라집니다. 이렇게 첫 오류부터 고치는 편이 빠릅니다.',
    },
    {
      id: 'C-1107', form: 'bug', level: '중급', title: '끊어진 줄',
      ask: '"30 20 10"이 한 줄에 하나씩 나오기를 바랐는데 30만 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(showList, node + '\n\n' + push('NULL'), libs),
      lines: [15],
      output: '30\n20\n10',
      actual: { output: '30' },
      fixed: program(showList, node + '\n\n' + push('head'), libs),
      hint: '새 칸 다음에는 무엇이 와야 하나요? 지금까지 이어 둔 줄은 누가 가리키고 있나요?',
      explain: '새 칸의 next가 늘 NULL이라 앞서 만든 칸과 이어지지 않습니다. node->next = head;로 지금까지의 줄을 뒤에 달아야 합니다. 출력이 모자랄 뿐 아니라 아무도 가리키지 않게 된 10과 20의 자리는 돌려줄 수도 없습니다.',
    },
    {
      id: 'C-1108', form: 'write', level: '입문', title: '크기를 읽고 빌리기',
      ask: 'n과 정수 n개를 읽어 **거꾸로** 한 줄에 하나씩 출력하세요. n칸을 `malloc()`으로 빌리고 다 쓴 뒤 돌려주세요. n은 1 이상 100000 이하입니다. n을 읽는 줄은 적혀 있습니다.',
      starter: starter('C-1108', '크기를 읽고 빌리기', raw`int n;
scanf("%d", &n);
// 여기에 코드를 작성하세요.`, '', libs),
      solution: program(raw`int n;
scanf("%d", &n);
int *a = malloc(n * sizeof(int));
if (a == NULL) {
    return 1;
}
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
}
for (int i = n - 1; i >= 0; i--) {
    printf("%d\n", a[i]);
}
free(a);`, '', libs),
      tests: [{ input: '3\n10 20 30\n', output: '30\n20\n10' }, { input: '1\n5\n', output: '5' }, { input: '5\n-1 0 1 0 -1\n', output: '-1\n0\n1\n0\n-1' },
        { input: '300\n' + Array.from({ length: 300 }, (_, i) => i * 3).join(' ') + '\n', output: Array.from({ length: 300 }, (_, i) => (299 - i) * 3).join('\n') }],
      hint: '필요한 바이트 수는 n이 아니라 n × (int 한 칸의 크기)입니다.',
      explain: 'n을 읽은 뒤에 꼭 필요한 만큼만 빌립니다. 넉넉하게 int a[100000]을 두면 세 개만 쓸 때도 자리를 차지하고, 더 큰 배열은 함수 안에 둘 수 없을 때가 많습니다. 빌린 자리는 배열처럼 a[i]로 쓰고 마지막에 free(a)로 돌려줍니다.',
    },
    {
      id: 'C-1109', form: 'write', level: '기초', title: '짝수만 모아 돌려주기',
      ask: '배열 a와 개수 n을 받아 **짝수만 순서대로 담은 새 배열**을 빌려 돌려주는 함수 `evens`를 만드세요. 담은 개수는 count가 가리키는 자리에 넣습니다. 나머지는 적혀 있습니다. 짝수는 하나 이상 있습니다.',
      starter: starter('C-1109', '짝수만 모아 돌려주기', evensMain, '// 여기에 int *evens(const int *a, int n, int *count) 함수를 작성하세요.', libs),
      solution: program(evensMain, raw`int *evens(const int *a, int n, int *count) {
    int *result = malloc(n * sizeof(int));
    if (result == NULL) {
        return NULL;
    }
    *count = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] % 2 == 0) {
            result[*count] = a[i];
            (*count)++;
        }
    }
    return result;
}`, libs),
      tests: [{ input: '5\n3 8 5 2 6\n', output: '3개\n8\n2\n6' }, { input: '1\n4\n', output: '1개\n4' }, { input: '4\n-2 -3 0 7\n', output: '2개\n-2\n0' }, { input: '6\n9 7 5 3 1 10\n', output: '1개\n10' }],
      hint: '함수 안에 int result[100];을 만들어 돌려주면 함수가 끝날 때 사라집니다. 몇 칸을 빌리면 언제나 넉넉한가요?',
      explain: '짝수는 많아야 n개이므로 n칸을 빌리면 넉넉합니다. 돌려준 주소는 함수가 끝나도 쓸 수 있고, 부른 쪽이 free(even)으로 돌려줍니다. count는 포인터이므로 *count = 0으로 시작하고 (*count)++로 늘립니다.',
    },
    {
      id: 'C-1110', form: 'write', level: '중급', title: '늘려 가며 담기',
      ask: '정수가 **입력이 끝날 때까지** 들어옵니다. 몇 개인지는 알려 주지 않습니다. 모두 읽은 뒤, 입력한 순서대로 **가장 큰 값과의 차이**를 한 줄에 하나씩 출력하세요. 정수는 하나 이상입니다. 자리가 모자라면 `realloc()`으로 늘리세요.',
      starter: starter('C-1110', '늘려 가며 담기', raw`int value;
// 여기에서 자리를 빌리세요.
while (scanf("%d", &value) == 1) {
    // 자리가 모자라면 늘리고 value를 넣으세요.
}
// 여기에 코드를 작성하세요.`, '', libs),
      solution: program(raw`int value, count = 0, room = 4;
int *a = malloc(room * sizeof(int));
if (a == NULL) {
    return 1;
}
while (scanf("%d", &value) == 1) {
    if (count == room) {
        int *bigger = realloc(a, room * 2 * sizeof(int));
        if (bigger == NULL) {
            free(a);
            return 1;
        }
        a = bigger;
        room *= 2;
    }
    a[count] = value;
    count++;
}
int max = a[0];
for (int i = 1; i < count; i++) {
    if (a[i] > max) {
        max = a[i];
    }
}
for (int i = 0; i < count; i++) {
    printf("%d\n", max - a[i]);
}
free(a);`, '', libs),
      tests: [{ input: '3 9 5\n', output: '6\n0\n4' }, { input: '7\n', output: '0' }, { input: '-5 -1\n-3\n', output: '4\n0\n2' }, { input: '1 2 3 4 5 6 7 8 9\n', output: '8\n7\n6\n5\n4\n3\n2\n1\n0' },
        { input: Array.from({ length: 200 }, (_, i) => i).join('\n') + '\n', output: Array.from({ length: 200 }, (_, i) => 199 - i).join('\n') }],
      hint: '지금 몇 칸을 빌렸는지와 몇 칸을 썼는지를 따로 세세요. 둘이 같아졌을 때 늘립니다.',
      explain: '가장 큰 값은 끝까지 읽어야 알 수 있어 모두 담아 두어야 합니다. 쓴 칸(count)이 빌린 칸(room)과 같아지면 두 배로 늘립니다. 한 칸씩 늘려도 맞지만 그때마다 값을 옮길 수 있어 느립니다. realloc의 결과는 다른 변수로 받아 확인한 뒤 a에 넣습니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
