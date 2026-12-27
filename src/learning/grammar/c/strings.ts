import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

const text = ['stdio.h', 'string.h'];

export default {
  parts: [
    {
      title: "끝을 알리는 '\\0'",
      text: ["C의 문자열은 글자 배열입니다. 끝에 `'\\0'`이라는 보이지 않는 글자가 하나 더 붙어 **어디까지인지** 알려 줍니다.",
        '`char s[] = "code";`는 네 글자와 끝 글자를 합쳐 다섯 칸입니다. 글자를 담을 배열은 언제나 한 칸 더 크게 만듭니다. `%s`는 끝 글자를 만날 때까지 출력합니다.'],
      code: program(raw`char s[] = "code";
printf("%s %c\n", s, s[1]);
s[0] = 'm';
printf("%s\n", s);
printf("%d칸\n", (int)sizeof(s));`),
      output: 'code o\nmode\n5칸',
    },
    {
      title: '문자열 읽기',
      text: ['`scanf("%19s", name)`은 빈칸 앞까지 낱말 하나를 읽습니다. 배열 이름은 그 자체가 자리이므로 **`&`를 붙이지 않습니다**.',
        '19는 끝 글자를 뺀 최대 글자 수입니다. 20칸짜리 배열에 더 긴 입력이 들어와도 넘치지 않습니다.'],
      code: program(raw`char name[20];
int age;
scanf("%19s %d", name, &age);
printf("%s는 %d살\n", name, age);`),
      input: 'minji 15\n',
      output: 'minji는 15살',
    },
    {
      title: '길이, 비교, 복사',
      text: ['`string.h`의 `strlen()`은 끝 글자를 뺀 글자 수를 셉니다. 문자열은 `==`로 견주지 않습니다. `strcmp(a, b)`가 **0이면 같습니다**. 앞서면 음수, 뒤서면 양수입니다.',
        '배열에 문자열을 다시 담을 때는 `=` 대신 `strcpy(담을 곳, 넣을 것)`를 씁니다. 담을 곳이 넉넉해야 합니다.'],
      code: program(raw`char a[20] = "apple", b[20] = "banana";
printf("%d\n", (int)strlen(a));
printf("%d %d\n", strcmp(a, b) == 0, strcmp(a, b) < 0);
strcpy(b, a);
printf("%s %d\n", b, strcmp(a, b) == 0);`, '', text),
      output: '5\n0 1\napple 1',
    },
    {
      title: '한 글자씩 살펴보기',
      text: ["`s[i] != '\\0'`인 동안 돌면 길이를 몰라도 끝까지 볼 수 있습니다.",
        "글자는 번호이므로 `s[i] >= 'a' && s[i] <= 'z'`로 작은 글자인지 알 수 있고, `s[i] - 'a' + 'A'`로 큰 글자로 바꿀 수 있습니다."],
      code: program(raw`char s[] = "a1b2";
int digits = 0;
for (int i = 0; s[i] != '\0'; i++) {
    if (s[i] >= '0' && s[i] <= '9') {
        digits++;
    } else {
        s[i] = s[i] - 'a' + 'A';
    }
}
printf("%s %d\n", s, digits);`),
      output: 'A1B2 2',
    },
    {
      title: '빈칸이 있는 한 줄',
      text: ['`fgets(line, sizeof line, stdin)`은 빈칸까지 한 줄을 읽습니다. 끝의 줄 바꿈도 함께 담기므로 필요하면 지웁니다. `line[strcspn(line, "\\n")] = \'\\0\';`을 많이 씁니다.',
        '한글은 한 글자가 여러 칸을 차지합니다. 이 앱에서는 세 칸이라 `strlen("가")`가 3입니다. 글자를 세거나 바꾸는 연습은 영어로 하세요.'],
      code: program(raw`char line[50];
fgets(line, sizeof line, stdin);
line[strcspn(line, "\n")] = '\0';
printf("[%s] %d\n", line, (int)strlen(line));`, '', text),
      input: 'good morning\n',
      output: '[good morning] 12',
    },
  ],
  mistakes: [
    { wrong: 'if (answer == "yes")', why: '글이 같은지가 아니라 놓인 자리가 같은지를 견줍니다. strcmp(answer, "yes") == 0으로 적으세요.' },
    { wrong: 'char s[5] = "hello";', why: "끝 글자 '\\0'이 들어갈 자리가 없습니다. 여섯 칸 이상으로 만들거나 개수를 비워 두세요." },
    { wrong: 'char name[20];\nname = "minji";', why: '배열에는 =로 다시 담을 수 없어 컴파일되지 않습니다. strcpy(name, "minji");를 쓰세요.' },
  ],
  questions: [
    {
      id: 'C-0801', form: 'output', level: '입문', title: '한 글자만 바꾸기',
      ask: '실행하면 무엇이 출력될까요?',
      code: program(raw`char s[] = "cake";
printf("%s %c\n", s, s[2]);
s[0] = 'l';
printf("%s\n", s);`),
      output: 'cake k\nlake',
      hint: '번호는 0부터입니다. %s는 전체를, %c는 한 글자를 출력합니다.',
      explain: 's[2]는 세 번째 글자 k입니다. 배열로 만든 문자열은 한 칸씩 고칠 수 있어서 s[0]을 l로 바꾸면 lake가 됩니다. Python의 문자열은 고칠 수 없지만 C의 글자 배열은 고칠 수 있습니다.',
    },
    {
      id: 'C-0802', form: 'output', level: '기초', title: '끝을 앞당기면',
      ask: "`'\\0'`을 가운데에 넣으면 어떻게 되는지 생각하면서 적어 보세요.",
      code: program(raw`char s[] = "rainbow";
s[4] = '\0';
printf("%s %d\n", s, (int)strlen(s));
printf("%d\n", (int)sizeof(s));
printf("%c\n", s[5]);`, '', text),
      output: 'rain 4\n8\no',
      hint: '출력과 strlen은 끝 글자를 만나면 멈춥니다. 배열의 칸 수도 줄어들까요?',
      explain: "s[4]에 끝 글자를 넣어 %s와 strlen은 rain까지만 봅니다. 하지만 배열은 여전히 일곱 글자와 끝 글자를 합친 8칸이고, 뒤의 칸도 그대로 남아 있습니다. s[5]는 원래의 o입니다.",
    },
    {
      id: 'C-0803', form: 'output', level: '중급', title: '글자와 숫자를 나누어',
      ask: 'n과 s가 한 글자마다 어떻게 바뀌는지 따라가 보세요.',
      code: program(raw`char s[] = "a1b2c3";
int n = 0;
for (int i = 0; s[i] != '\0'; i++) {
    if (s[i] >= '0' && s[i] <= '9') {
        n = n * 10 + (s[i] - '0');
    } else {
        s[i] = s[i] - 'a' + 'A';
    }
}
printf("%s %d\n", s, n);`),
      output: 'A1B2C3 123',
      hint: '숫자 글자를 만날 때마다 지금까지의 n을 한 자리 밀고 새 숫자를 붙입니다.',
      explain: "숫자 글자는 - '0'으로 수로 바꾸어 n 뒤에 붙이므로 1, 12, 123이 됩니다. 작은 글자는 'a'에서 떨어진 칸 수를 'A'에 더해 큰 글자로 바뀝니다. 문자열로 적힌 수를 정수로 바꾸는 방법이 바로 이것입니다.",
    },
    {
      id: 'C-0804', form: 'blank', level: '입문', title: '이름을 읽어 인사하기',
      ask: '낱말 하나를 읽어 인사하도록 빈칸을 채우세요.',
      code: program(raw`char name[20];
scanf("[[1]]", [[2]]);
printf("안녕, %s!\n", name);`),
      input: 'minji\n',
      answers: [['%19s', '%s'], ['name', '&name[0]']],
      output: '안녕, minji!',
      variants: [{ input: 'lee\n', output: '안녕, lee!' }],
      hint: '문자열의 표시는 출력할 때와 같습니다. 배열 이름은 그 자체가 자리입니다.',
      explain: '%s로 낱말을 읽고 배열 이름을 그대로 적습니다. 배열 이름이 첫 칸의 자리를 뜻하므로 &를 붙이지 않습니다. %19s처럼 최대 글자 수를 적으면 긴 입력이 들어와도 배열을 넘치지 않아 더 안전합니다.',
    },
    {
      id: 'C-0805', form: 'blank', level: '기초', title: '길이를 직접 세기',
      ask: 'strlen()을 쓰지 않고 글자 수를 세도록 빈칸을 채우세요.',
      code: program(raw`char s[] = "banana";
int n = 0;
while (s[n] != [[1]]) {
    [[2]];
}
printf("%d\n", n);`),
      answers: [["'\\0'", '0'], ['n++', '++n', 'n += 1']],
      output: '6',
      variants: [{ from: '"banana"', to: '"cat"', output: '3' }, { from: '"banana"', to: '""', output: '0' }],
      hint: '문자열의 끝에는 어떤 글자가 있나요? 그 글자를 만날 때까지 셉니다.',
      explain: "끝 글자 '\\0'을 만날 때까지 번호를 1씩 늘리면 멈춘 번호가 글자 수와 같습니다. '\\0'의 번호는 0이라 0으로 적어도 됩니다. 글자 '0'은 번호가 48인 다른 글자이므로 헷갈리지 마세요.",
    },
    {
      id: 'C-0806', form: 'bug', level: '입문', title: 'yes라고 했는데',
      ask: 'yes를 입력하면 "시작"이 나와야 합니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`char answer[10];
scanf("%9s", answer);
if (answer == "yes") {
    printf("시작\n");
} else {
    printf("취소\n");
}`, '', text),
      input: 'yes\n',
      lines: [7],
      output: '시작',
      actual: { output: '취소' },
      fixed: program(raw`char answer[10];
scanf("%9s", answer);
if (strcmp(answer, "yes") == 0) {
    printf("시작\n");
} else {
    printf("취소\n");
}`, '', text),
      hint: '==는 두 문자열의 무엇을 견줄까요? 글자를 견주는 함수가 따로 있습니다.',
      explain: 'answer와 "yes"는 서로 다른 자리에 놓여 있어 ==로는 같다고 나오지 않습니다. strcmp는 글자를 하나씩 견주어 모두 같으면 0을 돌려줍니다. 0이 "같다"는 뜻이라 == 0까지 적어야 합니다.',
    },
    {
      id: 'C-0807', form: 'bug', level: '중급', title: '빈칸 뒤가 사라졌어요',
      ask: '모두 큰 글자로 바꾼 "HI YOU"를 바랐는데 "HI"만 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`char s[] = "hi you";
int n = strlen(s);
for (int i = 0; i < n; i++) {
    s[i] = s[i] - 'a' + 'A';
}
printf("%s\n", s);`, '', text),
      lines: [8],
      output: 'HI YOU',
      actual: { output: 'HI' },
      fixed: program(raw`char s[] = "hi you";
int n = strlen(s);
for (int i = 0; i < n; i++) {
    if (s[i] >= 'a' && s[i] <= 'z') s[i] = s[i] - 'a' + 'A';
}
printf("%s\n", s);`, '', text),
      hint: "빈칸의 번호는 32이고 'a'는 'A'보다 32 큽니다. 빈칸을 바꾸면 얼마가 되나요?",
      explain: "작은 글자가 아닌 것까지 바꾸었습니다. 빈칸 32에서 32를 빼면 0, 곧 끝 글자가 되어 출력이 거기서 멈춥니다. 'a'부터 'z'까지일 때만 바꾸어야 합니다. ctype.h의 toupper()는 이 확인까지 해 줍니다.",
    },
    {
      id: 'C-0808', form: 'write', level: '입문', title: '길이와 마지막 글자',
      ask: '영어 낱말 하나(30글자까지)가 들어옵니다. **글자 수**와 **마지막 글자**를 한 칸 띄워 출력하세요.',
      starter: starter('C-0808', '길이와 마지막 글자', raw`char word[31];

// 여기에 코드를 작성하세요.
`, '', text),
      solution: program(raw`char word[31];
scanf("%30s", word);
int n = strlen(word);
printf("%d %c\n", n, word[n - 1]);`, '', text),
      tests: [{ input: 'banana\n', output: '6 a' }, { input: 'x\n', output: '1 x' }, { input: 'keyboard\n', output: '8 d' }, { input: 'abcdefghijklmnopqrstuvwxyzabcd\n', output: '30 d' }],
      hint: '글자 수가 n이면 마지막 글자의 번호는 몇 번인가요? n번 칸에는 무엇이 있나요?',
      explain: "번호가 0부터라 마지막 글자는 n - 1번입니다. word[n]에는 끝 글자 '\\0'이 있어 출력해도 보이지 않습니다. 30글자를 담으려면 끝 글자까지 31칸이 필요합니다.",
    },
    {
      id: 'C-0809', form: 'write', level: '기초', title: '큰 글자와 작은 글자 바꾸기',
      ask: '영어와 숫자가 섞인 낱말 하나(50글자까지)가 들어옵니다. **큰 글자는 작은 글자로, 작은 글자는 큰 글자로** 바꾸고 나머지는 그대로 출력하세요.',
      starter: starter('C-0809', '큰 글자와 작은 글자 바꾸기', raw`char word[51];
scanf("%50s", word);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`char word[51];
scanf("%50s", word);
for (int i = 0; word[i] != '\0'; i++) {
    if (word[i] >= 'a' && word[i] <= 'z') {
        word[i] = word[i] - 'a' + 'A';
    } else if (word[i] >= 'A' && word[i] <= 'Z') {
        word[i] = word[i] - 'A' + 'a';
    }
}
printf("%s\n", word);`),
      tests: [{ input: 'Hello\n', output: 'hELLO' }, { input: 'iPad2026\n', output: 'IpAD2026' }, { input: 'ABC\n', output: 'abc' }, { input: 'z-Z\n', output: 'Z-z' }, { input: '123\n', output: '123' }],
      hint: '글자마다 세 경우가 있습니다. 한 글자를 두 번 바꾸지 않으려면 조건을 어떻게 이어야 할까요?',
      explain: 'else if로 이어야 한 글자를 한 번만 바꿉니다. if를 두 번 따로 쓰면 큰 글자로 바꾼 것을 바로 다시 작은 글자로 되돌립니다. 숫자와 기호는 어느 조건에도 맞지 않아 그대로 남습니다.',
    },
    {
      id: 'C-0810', form: 'write', level: '중급', title: '글자를 밀어 쓰는 암호',
      ask: '첫 줄에 0~25의 정수 k, 둘째 줄에 문장(80글자까지)이 들어옵니다. **작은 글자만** 알파벳 순서로 k칸 뒤의 글자로 바꾸세요. z 다음은 다시 a입니다. 나머지 글자와 빈칸은 그대로 출력합니다. 읽는 줄은 적혀 있습니다.',
      starter: starter('C-0810', '글자를 밀어 쓰는 암호', raw`int k;
char line[90];
scanf("%d ", &k);
fgets(line, sizeof line, stdin);

// 여기에 코드를 작성하세요.
`),
      solution: program(raw`int k;
char line[90];
scanf("%d ", &k);
fgets(line, sizeof line, stdin);
for (int i = 0; line[i] != '\0'; i++) {
    if (line[i] >= 'a' && line[i] <= 'z') {
        line[i] = (line[i] - 'a' + k) % 26 + 'a';
    }
}
printf("%s", line);`),
      tests: [{ input: '3\nabc xyz\n', output: 'def abc' }, { input: '1\nzoo at 9 AM\n', output: 'app bu 9 AM' }, { input: '0\nsame text\n', output: 'same text' }, { input: '25\nbcd a!\n', output: 'abc z!' }, { input: '13\nhello\n', output: 'uryyb' }],
      hint: '글자를 0~25의 수로 바꾸면 밀기 쉽습니다. 25를 넘었을 때 처음으로 돌아가는 연산은 무엇인가요?',
      explain: "'a'를 빼면 0부터 25까지의 수가 되고, k를 더한 뒤 26으로 나눈 나머지를 구하면 z를 넘어도 a로 돌아옵니다. 다시 'a'를 더하면 글자가 됩니다. 'a'를 빼지 않고 % 26을 하면 엉뚱한 글자가 나옵니다. 빈칸은 조건에 맞지 않아 그대로입니다.",
    },
  ],
} satisfies GrammarContent as GrammarContent;
