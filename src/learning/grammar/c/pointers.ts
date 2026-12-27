import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

export default {
  parts: [
    {
      title: '자리를 가리키는 변수',
      text: ['`&a`는 a가 놓인 자리, 곧 **주소**입니다. 주소를 담는 변수가 포인터입니다. `int *p = &a;`는 "p는 int가 놓인 자리를 가리킨다"는 뜻입니다.',
        '`*p`는 p가 가리키는 자리의 값입니다. `*p = 10;`은 그 자리에 10을 넣으므로 a가 바뀝니다. `p = &b;`는 가리키는 곳을 바꿀 뿐 값은 바꾸지 않습니다.'],
      code: program(raw`int a = 3, b = 5;
int *p = &a;
printf("%d\n", *p);
*p = 10;
p = &b;
printf("%d %d %d\n", a, b, *p);`),
      output: '3\n10 5 5',
    },
    {
      title: '부른 쪽의 변수 바꾸기',
      text: ['함수에는 값이 복사되어 들어가므로 보통은 부른 쪽을 바꿀 수 없습니다. 대신 **주소를 넘기면** 함수가 그 자리를 찾아가 바꿀 수 있습니다.',
        '`scanf()`에 `&`를 붙이던 까닭이 이것입니다. 여러 결과를 돌려주고 싶을 때도 씁니다.'],
      code: program(raw`int x = 3, y = 8;
swap(&x, &y);
printf("%d %d\n", x, y);`, raw`void swap(int *a, int *b) {
    int old = *a;
    *a = *b;
    *b = old;
}`),
      output: '8 3',
    },
    {
      title: '배열과 포인터',
      text: ['배열 이름은 대부분의 식에서 **첫 칸의 주소**로 쓰입니다. `int *p = a;`라고 적으면 p는 a[0]을 가리킵니다.',
        '`p + 1`은 주소에 1을 더하는 것이 아니라 **다음 칸**을 가리킵니다. `*(p + i)`와 `p[i]`는 같은 뜻입니다.'],
      code: program(raw`int a[] = {10, 20, 30};
int *p = a;
printf("%d %d %d\n", *p, *(p + 1), p[2]);
p++;
*p = 99;
printf("%d %d\n", *p, a[1]);`),
      output: '10 20 30\n99 99',
    },
    {
      title: '아무것도 가리키지 않을 때',
      text: ['가리킬 곳이 없으면 `NULL`을 넣어 둡니다. NULL이나 정하지 않은 포인터가 가리키는 값을 읽으면 무슨 일이 생길지 알 수 없으므로 **쓰기 전에 살펴봅니다**.',
        '찾는 함수는 찾으면 그 자리를, 없으면 NULL을 돌려주는 일이 많습니다.'],
      code: program(raw`int a[] = {4, 7, 9};
int *found = find(a, 3, 7);
if (found != NULL) {
    printf("%d번 칸\n", (int)(found - a));
}
if (find(a, 3, 5) == NULL) {
    printf("없음\n");
}`, raw`int *find(int *a, int n, int target) {
    for (int i = 0; i < n; i++) {
        if (a[i] == target) {
            return &a[i];
        }
    }
    return NULL;
}`),
      output: '1번 칸\n없음',
    },
    {
      title: '문자열을 따라가기',
      text: ["문자열도 첫 글자의 주소로 다룹니다. `while (*s)`는 끝 글자 `'\\0'`을 만날 때까지 돕니다.",
        '`const char *s`는 "s로는 글자를 고치지 않겠다"는 약속입니다. 따옴표로 적은 문자열은 고칠 수 없으므로 `const`를 붙여 가리킵니다.'],
      code: program(raw`printf("%d\n", countA("banana"));`, raw`int countA(const char *s) {
    int count = 0;
    while (*s) {
        if (*s == 'a') {
            count++;
        }
        s++;
    }
    return count;
}`),
      output: '3',
    },
  ],
  mistakes: [
    { wrong: 'int *p;\n*p = 5;', why: 'p가 어디를 가리키는지 정하지 않아 아무 자리에나 5를 씁니다. 무슨 일이 생길지 알 수 없습니다. int *p = &a;처럼 가리킬 곳을 먼저 정하세요.' },
    { wrong: '*p++;   // 값을 1 늘리기?', why: '++가 먼저 p에 붙어 가리키는 곳을 옮깁니다. 값을 늘리려면 (*p)++로 적습니다.' },
    { wrong: 'int *make(void) {\n    int n = 5;\n    return &n;\n}', why: 'n은 함수가 끝나면 사라지므로 돌려준 주소는 쓸 수 없는 자리입니다. 값을 돌려주거나 부른 쪽에서 자리를 만들어 넘기세요.' },
  ],
  questions: [
    {
      id: 'C-0901', form: 'output', level: '입문', title: '가리키는 곳 바꾸기',
      ask: 'p가 누구를 가리키는지 화살표를 그리면서 따라가 보세요.',
      code: program(raw`int a = 3, b = 5;
int *p = &a;
*p = 10;
p = &b;
*p = *p + 1;
printf("%d %d\n", a, b);`),
      output: '10 6',
      hint: '*p = 과 p = 은 다릅니다. 하나는 값을, 하나는 가리키는 곳을 바꿉니다.',
      explain: '처음에 p는 a를 가리키므로 *p = 10은 a를 10으로 바꿉니다. p = &b로 가리키는 곳을 b로 옮긴 뒤 *p + 1을 넣으면 b가 6이 됩니다. a는 그 뒤로 바뀌지 않습니다.',
    },
    {
      id: 'C-0902', form: 'output', level: '기초', title: '배열 위를 걷는 포인터',
      ask: 'p가 몇 번 칸을 가리키는지 적으면서 따라가 보세요.',
      code: program(raw`int a[4] = {10, 20, 30, 40};
int *p = a;
p++;
printf("%d %d\n", *p, *(p + 2));
*p = 99;
printf("%d %d\n", a[1], p[-1]);`),
      output: '20 40\n99 10',
      hint: 'p++ 뒤에 p는 1번 칸을 가리킵니다. p[-1]은 거기서 한 칸 앞입니다.',
      explain: 'p는 1번 칸으로 옮겨 *p는 20, 두 칸 뒤는 40입니다. *p = 99는 a[1]을 바꾼 것입니다. p[-1]은 *(p - 1)과 같아 0번 칸의 10입니다. 번호는 배열의 처음이 아니라 p가 있는 곳에서 셉니다.',
    },
    {
      id: 'C-0903', form: 'output', level: '중급', title: '주소로 받고 값으로 받고',
      ask: 'x는 주소를, y는 값을 받습니다. 두 번 부르는 동안 a와 b가 어떻게 바뀌는지 적어 보세요.',
      code: program(raw`int a = 1, b = 2;
mix(&a, b);
printf("%d %d\n", a, b);
mix(&b, a);
printf("%d %d\n", a, b);`, raw`void mix(int *x, int y) {
    *x += y;
    y = *x * 10;
    x = &y;
    *x = 0;
}`),
      output: '3 2\n3 5',
      hint: 'x = &y 뒤에 x는 어디를 가리키나요? 그다음의 *x = 0은 누구를 바꾸나요?',
      explain: '첫 줄의 *x += y만 부른 쪽을 바꿉니다. y는 복사된 값이라 바꾸어도 밖에 영향이 없습니다. x = &y로 가리키는 곳을 안의 y로 옮겼으므로 *x = 0도 y를 바꿀 뿐입니다. 그래서 a는 1 + 2 = 3, b는 2 + 3 = 5입니다.',
    },
    {
      id: 'C-0904', form: 'blank', level: '입문', title: '포인터로 값 넣기',
      ask: 'p가 score를 가리키고, p를 통해 100을 넣도록 빈칸에 기호를 채우세요.',
      code: program(raw`int score = 50;
int *p = [[1]]score;
[[2]]p = 100;
printf("%d\n", score);`),
      answers: [['&'], ['*']],
      output: '100',
      variants: [{ from: 'p = 100;', to: 'p = 7;', output: '7' }],
      hint: '하나는 "자리가 어디인지", 하나는 "그 자리의 값"을 뜻합니다.',
      explain: '&score는 score의 주소이고, 그것을 담은 p 앞에 *를 붙이면 score의 자리가 됩니다. int *p의 *는 포인터를 만든다는 표시이고, 나중에 쓰는 *p는 가리키는 곳의 값이라는 뜻입니다.',
    },
    {
      id: 'C-0905', form: 'blank', level: '기초', title: '두 값을 맞바꾸는 함수',
      ask: '부른 쪽의 두 변수가 서로 바뀌도록 빈칸을 채우세요.',
      code: program(raw`int x = 3, y = 8;
swap(&x, &y);
printf("%d %d\n", x, y);`, raw`void swap(int *a, int *b) {
    int old = *a;
    [[1]] = *b;
    *b = [[2]];
}`),
      answers: [['*a', 'a[0]'], ['old']],
      output: '8 3',
      variants: [{ from: 'x = 3, y = 8', to: 'x = -1, y = 0', output: '0 -1' }],
      hint: 'a에 새 주소를 넣는 것과 a가 가리키는 자리에 값을 넣는 것은 다릅니다.',
      explain: '*a = *b는 a가 가리키는 자리에 b가 가리키는 값을 넣습니다. 원래의 값은 old에 옮겨 두었으므로 그것을 *b에 넣습니다. a = b로 적으면 함수 안의 포인터만 바뀌고 부른 쪽은 그대로입니다.',
    },
    {
      id: 'C-0906', form: 'bug', level: '입문', title: '주소를 달라고 해요',
      ask: '두 값을 바꾸어 "8 3"을 바랐는데 컴파일되지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int x = 3, y = 8;
swap(x, y);
printf("%d %d\n", x, y);`, raw`void swap(int *a, int *b) {
    int old = *a;
    *a = *b;
    *b = old;
}`),
      lines: [11],
      output: '8 3',
      actual: { error: "incompatible integer to pointer conversion passing 'int' to parameter of type 'int *'" },
      fixed: program(raw`int x = 3, y = 8;
swap(&x, &y);
printf("%d %d\n", x, y);`, raw`void swap(int *a, int *b) {
    int old = *a;
    *a = *b;
    *b = old;
}`),
      hint: '함수가 받겠다고 적은 자료형은 int *입니다. 지금 넘긴 것은 무엇인가요?',
      explain: '오류 글은 int *를 받을 자리에 int를 넣었다는 뜻입니다. 함수가 부른 쪽을 바꾸려면 값이 아니라 자리를 알아야 하므로 &x와 &y를 넘깁니다. 함수의 *를 지우면 컴파일은 되지만 복사본만 바뀝니다.',
    },
    {
      id: 'C-0907', form: 'bug', level: '중급', title: '늘지 않는 값',
      ask: '값을 1 늘려 6을 바랐는데 5 그대로입니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int score = 5;
addOne(&score);
printf("%d\n", score);`, raw`void addOne(int *n) {
    *n++;
}`),
      lines: [4],
      output: '6',
      actual: { output: '5' },
      fixed: program(raw`int score = 5;
addOne(&score);
printf("%d\n", score);`, raw`void addOne(int *n) {
    (*n)++;
}`),
      hint: '*와 ++ 가운데 어느 것이 먼저 n에 붙을까요?',
      explain: '++가 먼저 n에 붙어 "가리키는 곳을 다음 칸으로 옮기고, 원래 자리의 값을 읽는다"가 됩니다. 읽은 값은 버려지므로 아무것도 바뀌지 않습니다. (*n)++나 *n += 1로 적어야 가리키는 값이 늘어납니다. 컴파일러가 결과를 쓰지 않았다고 경고해 줍니다.',
    },
    {
      id: 'C-0908', form: 'write', level: '입문', title: '제자리에서 두 배',
      ask: '주소를 받아 그 자리의 값을 **두 배로 바꾸는** 함수 `twice`를 만드세요. 돌려주는 값은 없습니다. 읽고 부르고 출력하는 줄은 적혀 있습니다.',
      starter: starter('C-0908', '제자리에서 두 배', raw`int n;
scanf("%d", &n);
twice(&n);
printf("%d\n", n);`, '// 여기에 twice 함수를 작성하세요.'),
      solution: program(raw`int n;
scanf("%d", &n);
twice(&n);
printf("%d\n", n);`, raw`void twice(int *n) {
    *n = *n * 2;
}`),
      tests: [{ input: '21\n', output: '42' }, { input: '-5\n', output: '-10' }, { input: '0\n', output: '0' }, { input: '1000000\n', output: '2000000' }],
      hint: '받는 값의 자료형은 int가 아니라 int *입니다. 안에서 값을 쓰려면 무엇을 붙이나요?',
      explain: '받은 주소가 가리키는 값을 읽어 두 배로 만든 뒤 같은 자리에 넣습니다. *n *= 2로 줄여 적어도 됩니다. 돌려줄 값이 없으므로 void이고, 부른 쪽의 n이 직접 바뀝니다.',
    },
    {
      id: 'C-0909', form: 'write', level: '기초', title: '한 번에 최솟값과 최댓값',
      ask: '배열 a와 개수 n을 받아, low와 high가 가리키는 자리에 **최솟값과 최댓값**을 넣는 함수 `range`를 만드세요. 나머지는 적혀 있습니다.',
      starter: starter('C-0909', '한 번에 최솟값과 최댓값', raw`int n, a[100], low, high;
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
}
range(a, n, &low, &high);
printf("%d %d\n", low, high);`, '// 여기에 range(const int *a, int n, int *low, int *high) 함수를 작성하세요.'),
      solution: program(raw`int n, a[100], low, high;
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%d", &a[i]);
}
range(a, n, &low, &high);
printf("%d %d\n", low, high);`, raw`void range(const int *a, int n, int *low, int *high) {
    *low = a[0];
    *high = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] < *low) {
            *low = a[i];
        }
        if (a[i] > *high) {
            *high = a[i];
        }
    }
}`),
      tests: [{ input: '5\n3 9 -2 7 0\n', output: '-2 9' }, { input: '1\n4\n', output: '4 4' }, { input: '3\n-5 -9 -1\n', output: '-9 -1' }, { input: '4\n1 2 3 4\n', output: '1 4' }, { input: '4\n4 3 2 1\n', output: '1 4' }],
      hint: '첫 칸의 값을 두 자리에 먼저 넣어 두고 견주세요. low 자체가 아니라 low가 가리키는 값을 바꾸어야 합니다.',
      explain: 'return으로는 값을 하나만 돌려줄 수 있어, 받을 자리 두 개의 주소를 넘깁니다. *low와 *high를 첫 칸으로 채우고 시작하면 모두 음수여도 맞습니다. low와 high는 처음 값이 없으므로 채우기 전에 견주면 안 됩니다.',
    },
    {
      id: 'C-0910', form: 'write', level: '중급', title: '빈칸 지우기',
      ask: '문자열에서 **빈칸을 모두 지우고** 뒤의 글자를 앞으로 당기는 함수 `squeeze(char *s)`를 만드세요. 새 배열은 필요하지 않습니다. 한 줄을 읽어 부르고 출력하는 줄은 적혀 있습니다.',
      starter: starter('C-0910', '빈칸 지우기', raw`char line[90];
fgets(line, sizeof line, stdin);
line[strcspn(line, "\n")] = '\0';
squeeze(line);
printf("[%s]\n", line);`, '// 여기에 squeeze 함수를 작성하세요.', ['stdio.h', 'string.h']),
      solution: program(raw`char line[90];
fgets(line, sizeof line, stdin);
line[strcspn(line, "\n")] = '\0';
squeeze(line);
printf("[%s]\n", line);`, raw`void squeeze(char *s) {
    char *to = s;
    while (*s) {
        if (*s != ' ') {
            *to = *s;
            to++;
        }
        s++;
    }
    *to = '\0';
}`, ['stdio.h', 'string.h']),
      tests: [{ input: 'a b c\n', output: '[abc]' }, { input: 'good  morning\n', output: '[goodmorning]' }, { input: ' x \n', output: '[x]' }, { input: 'none\n', output: '[none]' }, { input: '   \n', output: '[]' }],
      hint: '읽는 자리와 쓰는 자리를 가리키는 포인터를 따로 두세요. 다 옮긴 뒤 문자열의 끝은 누가 알려 주나요?',
      explain: "s는 읽으면서 끝까지 가고, to는 빈칸이 아닌 글자를 쓸 때만 앞으로 갑니다. to는 s보다 앞서지 않으므로 아직 읽지 않은 글자를 덮어쓰지 않습니다. 마지막에 *to = '\\0'으로 새 끝을 알려 주지 않으면 원래 글자의 뒤쪽이 남아 함께 출력됩니다.",
    },
  ],
} satisfies GrammarContent as GrammarContent;
