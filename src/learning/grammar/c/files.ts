import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

/** 여는 데 실패하면 그 자리에서 끝낸다. */
const open = (name: string, mode: string, first = true) => `${first ? 'FILE *' : ''}fp = fopen("${name}", "${mode}");
if (fp == NULL) {
    return 1;
}
`;
const point = raw`struct Point {
    int x;
    int y;
};`;
const student = raw`struct Student {
    int number;
    int score;
};`;
const sumOf = (loop: string) => program(open('count.txt', 'w') + raw`fprintf(fp, "1 2 3\n");
fclose(fp);
` + open('count.txt', 'r', false) + raw`int x = 0, sum = 0;
` + loop + raw`
fclose(fp);
printf("%d\n", sum);`);
const copyInput = open('memo.txt', 'w') + raw`int c;
while ((c = getchar()) != EOF) {
    fputc(c, fp);
}
fclose(fp);
int letters = 0, lines = 0;
measure("memo.txt", &letters, &lines);
printf("%d %d\n", letters, lines);`;
const records = raw`int n, q;
scanf("%d", &n);
` + open('score.bin', 'wb+') + raw`for (int i = 0; i < n; i++) {
    struct Student s = {i + 1, 0};
    scanf("%d", &s.score);
    fwrite(&s, sizeof s, 1, fp);
}
scanf("%d", &q);
for (int i = 0; i < q; i++) {
    int number, score;
    scanf("%d %d", &number, &score);
    change(fp, number, score);
}
rewind(fp);
struct Student s;
while (fread(&s, sizeof s, 1, fp) == 1) {
    printf("%d %d\n", s.number, s.score);
}
fclose(fp);`;

export default {
  parts: [
    {
      title: '열고, 쓰고, 닫기',
      text: ['파일은 `fopen(이름, 방법)`으로 엽니다. 돌려받은 `FILE *`가 그 파일을 가리킵니다. 열지 못하면 `NULL`이므로 쓰기 전에 확인합니다. `fprintf()`와 `fscanf()`는 맨 앞에 파일을 적는 것 말고는 `printf()`, `scanf()`와 같습니다.',
        '다 쓰면 `fclose()`로 닫습니다. 닫아야 남아 있던 글까지 모두 파일에 적힙니다. 방법 `"w"`는 쓰기, `"r"`은 읽기입니다.',
        '**이 앱에서 C 코드가 만든 파일은 실행이 끝나면 사라집니다.** 그래서 예제는 쓴 다음 같은 프로그램에서 다시 읽습니다. 프로젝트의 폴더 밖에 `.txt` 파일을 만들어 두면 그 이름으로 열어 읽을 수 있습니다.'],
      code: program(open('memo.txt', 'w') + raw`fprintf(fp, "%d %s\n", 3, "apple");
fclose(fp);

` + open('memo.txt', 'r', false) + raw`int count;
char name[20];
fscanf(fp, "%d %19s", &count, name);
fclose(fp);
printf("%s %d개\n", name, count);`),
      output: 'apple 3개',
    },
    {
      title: '한 줄씩, 한 글자씩',
      text: ['`fgets(배열, 크기, fp)`는 **한 줄**을 읽습니다. 줄 끝의 `\\n`도 함께 담고, 더 읽을 것이 없으면 `NULL`을 돌려줍니다. `fputs()`는 글을 그대로 적습니다.',
        '`fgetc(fp)`는 **한 글자**를 읽어 `int`로 돌려줍니다. 끝에 닿으면 `EOF`(-1)입니다. 글자와 -1을 구별해야 하므로 `char`가 아니라 `int`로 받습니다.'],
      code: program(open('memo.txt', 'w') + raw`fputs("one two\nthree\n", fp);
fclose(fp);

` + open('memo.txt', 'r', false) + raw`char line[50];
fgets(line, sizeof line, fp);
printf("[%s]", line);
int c, letters = 0;
while ((c = fgetc(fp)) != EOF) {
    letters++;
}
fclose(fp);
printf(" %d\n", letters);`),
      output: '[one two\n] 6',
    },
    {
      title: '끝까지 읽기',
      text: ['몇 개인지 모를 때는 **읽기에 성공하는 동안** 되풀이합니다. `fscanf()`는 제대로 읽은 값의 개수를 돌려주므로 하나씩 읽을 때는 `== 1`인지 봅니다.',
        '`feof(fp)`는 끝을 **지나서 읽으려고 한 다음에야** 참이 됩니다. 그래서 `while (!feof(fp))`로 되풀이하면 마지막 값을 한 번 더 쓰기 쉽습니다.'],
      code: program(open('data.txt', 'w') + raw`for (int i = 1; i <= 5; i++) {
    fprintf(fp, "%d\n", i * i);
}
fclose(fp);

` + open('data.txt', 'r', false) + raw`int x, sum = 0;
while (fscanf(fp, "%d", &x) == 1) {
    sum += x;
}
fclose(fp);
printf("%d\n", sum);`),
      output: '55',
    },
    {
      title: '새로 쓰기와 이어 쓰기',
      text: ['`"w"`는 파일이 있으면 **내용을 모두 지우고** 처음부터 씁니다. 지우지 않고 뒤에 붙이려면 `"a"`로 엽니다. 두 방법 모두 파일이 없으면 새로 만듭니다.',
        '`"r"`은 파일이 없으면 열지 못하고 `NULL`을 돌려줍니다. `"r+"`는 있는 파일을 읽으면서 고칠 때, `"w+"`는 새로 만들어 쓰고 읽을 때 씁니다.'],
      code: program(open('log.txt', 'w') + raw`fputs("start\n", fp);
fclose(fp);
` + open('log.txt', 'a', false) + raw`fputs("stop\n", fp);
fclose(fp);
` + open('log.txt', 'r', false) + raw`char line[20];
while (fgets(line, sizeof line, fp) != NULL) {
    printf("%s", line);
}
fclose(fp);
printf("%d\n", fopen("none.txt", "r") == NULL);`),
      output: 'start\nstop\n1',
    },
    {
      title: '메모리에 있는 그대로 적기',
      text: ['글자로 바꾸지 않고 비트 그대로 적은 것이 **이진 파일**입니다. 방법에 `b`를 붙여 `"wb"`, `"rb"`로 엽니다. `fwrite(주소, 한 개의 크기, 개수, fp)`로 쓰고 `fread()`로 똑같이 읽습니다. 둘 다 제대로 옮긴 개수를 돌려줍니다.',
        '텍스트 파일은 사람이 읽을 수 있고, 이진 파일은 바꾸는 일이 없어 빠르며 구조체를 통째로 옮길 수 있습니다. 12345는 글자로 5바이트, int로는 언제나 4바이트입니다.'],
      code: program(raw`struct Point a[2] = {{1, 2}, {3, 4}}, b[2];
` + open('point.bin', 'wb') + raw`size_t wrote = fwrite(a, sizeof(struct Point), 2, fp);
fclose(fp);
` + open('point.bin', 'rb', false) + raw`size_t got = fread(b, sizeof(struct Point), 2, fp);
fclose(fp);
printf("%zu %zu %d %d\n", wrote, got, b[0].y, b[1].x);`, point),
      output: '2 2 2 3',
    },
    {
      title: '읽을 자리 옮기기',
      text: ['파일에는 지금 읽거나 쓸 **자리**가 있고, 읽은 만큼 저절로 뒤로 갑니다. `fseek(fp, 거리, 기준)`으로 옮깁니다. 기준은 처음 `SEEK_SET`, 지금 `SEEK_CUR`, 끝 `SEEK_END`입니다.',
        '`ftell(fp)`은 지금 자리를 처음부터 센 바이트 수로 알려 줍니다. `rewind(fp)`는 처음으로 돌아갑니다. 크기가 같은 구조체를 적어 두면 k번째 것으로 바로 갈 수 있습니다.'],
      code: program(open('word.txt', 'w+') + raw`fputs("HELLO", fp);
printf("%ld\n", ftell(fp));
fseek(fp, 1, SEEK_SET);
printf("%c\n", fgetc(fp));
printf("%ld\n", ftell(fp));
fseek(fp, -1, SEEK_END);
printf("%c\n", fgetc(fp));
fclose(fp);`),
      output: '5\nE\n2\nO',
    },
  ],
  mistakes: [
    { wrong: 'FILE *fp = fopen("a.txt", "r");\nfscanf(fp, "%d", &n);', why: '파일이 없으면 fp가 NULL이고, 그대로 쓰면 프로그램이 멈춥니다. 열자마자 if (fp == NULL)로 확인합니다.' },
    { wrong: 'fopen("record.txt", "w");  // 기록을 더하려고', why: '"w"는 여는 순간 있던 내용을 지웁니다. 뒤에 붙이려면 "a"로 엽니다.' },
    { wrong: 'char c;\nwhile ((c = fgetc(fp)) != EOF)', why: 'EOF는 글자가 아닌 -1입니다. char로 받으면 어떤 글자를 끝으로 잘못 알거나 끝을 알아보지 못할 수 있습니다. int로 받습니다.' },
    { wrong: 'fprintf(fp, "%d", n);\n// fclose를 하지 않음', why: '쓴 글은 잠시 메모리에 모였다가 적힙니다. 닫지 않고 다시 열어 읽으면 비어 있을 수 있습니다. 다 쓰면 바로 fclose(fp);를 부르세요.' },
  ],
  questions: [
    {
      id: 'C-1401', form: 'output', level: '입문', title: '쓴 차례대로 읽기',
      ask: '파일에 무엇이 적히는지 먼저 적어 본 다음 화면에 나오는 출력을 적어 보세요.',
      code: program(open('num.txt', 'w') + raw`fprintf(fp, "%d %d\n", 3, 4);
fprintf(fp, "%d\n", 5);
fclose(fp);
` + open('num.txt', 'r', false) + raw`int a, b, c;
fscanf(fp, "%d %d %d", &a, &b, &c);
fclose(fp);
printf("%d\n", a * b);
printf("%d\n", c);`),
      output: '12\n5',
      hint: 'fprintf로 적은 것은 화면에 나오나요? fscanf의 %d는 줄이 바뀌면 어떻게 하나요?',
      explain: 'fprintf는 화면이 아니라 파일에 적습니다. 파일에는 "3 4"와 "5"가 두 줄로 있습니다. %d는 공백과 줄 바꿈을 건너뛰므로 세 값을 차례로 읽어 a는 3, b는 4, c는 5입니다. 화면에는 printf의 두 줄만 나옵니다.',
    },
    {
      id: 'C-1402', form: 'output', level: '기초', title: '지워진 줄',
      ask: '파일을 여는 방법이 번갈아 바뀝니다. 마지막에 파일에 남은 줄을 생각하며 출력을 적어 보세요.',
      code: program(raw`const char *mode[4] = {"w", "a", "w", "a"};
for (int i = 0; i < 4; i++) {
    FILE *fp = fopen("log.txt", mode[i]);
    if (fp == NULL) {
        return 1;
    }
    fprintf(fp, "%d\n", i);
    fclose(fp);
}
FILE *fp = fopen("log.txt", "r");
int x;
while (fp != NULL && fscanf(fp, "%d", &x) == 1) {
    printf("%d\n", x);
}`),
      output: '2\n3',
      hint: '세 번째로 열 때 파일에 이미 있던 0과 1은 어떻게 되나요?',
      explain: '"w"로 열면 있던 내용이 모두 사라집니다. 처음에 0, 이어서 1을 붙였지만 세 번째에 "w"로 열면서 둘 다 지워지고 2가 적힙니다. 마지막 "a"는 지우지 않고 뒤에 3을 붙입니다.',
    },
    {
      id: 'C-1403', form: 'output', level: '중급', title: '자리를 옮겨 가며 읽기',
      ask: '글자를 읽을 때마다 자리가 한 칸씩 뒤로 간다는 점을 생각하며 출력을 적어 보세요.',
      code: program(open('word.txt', 'w+') + raw`fputs("ABCDEFGH", fp);
fseek(fp, 2, SEEK_SET);
printf("%c\n", fgetc(fp));
fseek(fp, 2, SEEK_CUR);
printf("%c\n", fgetc(fp));
printf("%ld\n", ftell(fp));
fseek(fp, -2, SEEK_END);
printf("%c\n", fgetc(fp));
fclose(fp);`),
      output: 'C\nF\n6\nG',
      hint: 'C를 읽은 뒤의 자리는 2인가요, 3인가요?',
      explain: '처음부터 2칸이면 A와 B를 지나 C 앞입니다. C를 읽으면 자리는 3이 됩니다. 지금 자리에서 2칸을 더 가면 5라서 F를 읽고 자리는 6입니다. 끝에서 2칸 앞은 마지막 두 글자 가운데 앞의 것인 G입니다.',
    },
    {
      id: 'C-1404', form: 'blank', level: '입문', title: '열어서 끝까지 읽기',
      ask: '점수를 적어 둔 파일을 **읽으려고** 다시 열고, 값을 제대로 읽는 동안 더하도록 빈칸을 채우세요.',
      code: program(open('score.txt', 'w') + raw`fprintf(fp, "70 85 90\n");
fclose(fp);
fp = fopen("score.txt", [[1]]);
int x, sum = 0;
while (fscanf(fp, "%d", &x) [[2]]) {
    sum += x;
}
fclose(fp);
printf("%d\n", sum);`),
      answers: [['"r"', '"r+"'], ['== 1', '> 0', '!= EOF']],
      output: '245',
      variants: [{ from: '70 85 90', to: '5 6', output: '11' }],
      hint: '첫 칸은 큰따옴표로 묶은 방법입니다. fscanf는 제대로 읽은 값의 개수를 돌려줍니다.',
      explain: '읽을 때는 "r"로 엽니다. "w"로 열면 적어 둔 점수가 지워집니다. fscanf는 하나를 읽으면 1, 끝에 닿으면 EOF(-1)를 돌려줍니다. != EOF도 여기서는 맞지만, 숫자가 아닌 글자를 만나면 0을 되풀이해 돌려주어 끝나지 않으므로 == 1이 안전합니다.',
    },
    {
      id: 'C-1405', form: 'blank', level: '기초', title: '세 번째 것으로 바로 가기',
      ask: '구조체 **세 개를 모두** 적은 다음, 앞의 것을 읽지 않고 **마지막 것**만 읽도록 빈칸을 채우세요.',
      code: program(raw`struct Point a[3] = {{1, 2}, {3, 4}, {5, 6}}, p;
` + open('point.bin', 'wb+') + raw`fwrite(a, sizeof(struct Point), [[1]], fp);
fseek(fp, [[2]] * sizeof(struct Point), SEEK_SET);
if (fread(&p, sizeof p, 1, fp) == 1) {
    printf("%d %d\n", p.x, p.y);
}
fclose(fp);`, point),
      answers: [['3'], ['2']],
      output: '5 6',
      variants: [{ from: '{5, 6}', to: '{-7, 8}', output: '-7 8' }],
      hint: '세 번째 것의 앞에는 몇 개가 있나요?',
      explain: 'fwrite의 셋째 값은 개수이므로 3입니다. 처음부터 k번째 것(0번부터)은 k × 크기만큼 떨어져 있습니다. 마지막은 2번이므로 두 개를 건너뜁니다. 크기가 모두 같아서 가능한 방법이고, 줄마다 길이가 다른 텍스트 파일에서는 쓸 수 없습니다.',
    },
    {
      id: 'C-1406', form: 'bug', level: '입문', title: '사라진 7',
      ask: '파일에 적은 7을 읽어 "7"을 바랐는데 "0"이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int x = 0;
FILE *fp = fopen("num.txt", "w");
if (fp != NULL) {
    fprintf(fp, "7\n");
    fclose(fp);
}
fp = fopen("num.txt", "w");
if (fp != NULL) {
    fscanf(fp, "%d", &x);
    fclose(fp);
}
printf("%d\n", x);`),
      lines: [10],
      output: '7',
      actual: { output: '0' },
      fixed: program(raw`int x = 0;
FILE *fp = fopen("num.txt", "w");
if (fp != NULL) {
    fprintf(fp, "7\n");
    fclose(fp);
}
fp = fopen("num.txt", "r");
if (fp != NULL) {
    fscanf(fp, "%d", &x);
    fclose(fp);
}
printf("%d\n", x);`),
      hint: '두 번째로 여는 까닭은 읽기 위해서인가요, 쓰기 위해서인가요?',
      explain: '읽으려고 다시 열면서 "w"를 적었습니다. 여는 순간 7이 지워지고 읽을 수도 없어 x는 처음 값 0 그대로입니다. "r"로 고칩니다. fscanf가 1을 돌려주었는지 확인했다면 읽지 못했다는 것을 바로 알 수 있었습니다.',
    },
    {
      id: 'C-1407', form: 'bug', level: '중급', title: '한 번 더 더한 값',
      ask: '1 + 2 + 3으로 "6"을 바랐는데 "9"가 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: sumOf(raw`while (!feof(fp)) {
    fscanf(fp, "%d", &x);
    sum += x;
}`),
      lines: [15, 16],
      output: '6',
      actual: { output: '9' },
      fixed: sumOf(raw`while (!feof(fp)) {
    if (fscanf(fp, "%d", &x) != 1) break;
    sum += x;
}`),
      hint: '3을 읽은 바로 다음에 feof는 참인가요? 뒤에는 줄 바꿈이 하나 남아 있습니다.',
      explain: '3을 읽어도 줄 바꿈이 남아 있어 feof는 아직 거짓입니다. 한 번 더 들어가 읽기에 실패하지만 x에는 3이 남아 있어 다시 더합니다. 읽은 결과를 확인하고 실패하면 멈추면 됩니다. 처음부터 while (fscanf(fp, "%d", &x) == 1)로 적는 것이 가장 간단합니다.',
    },
    {
      id: 'C-1408', form: 'write', level: '입문', title: '파일에 적고 다시 더하기',
      ask: 'n과 정수 n개를 읽어 `data.txt`에 한 줄에 하나씩 적고 닫으세요. 그 파일을 다시 열어 읽으며 **합**을 구해 출력하세요. n은 1 이상 1000 이하입니다.',
      starter: starter('C-1408', '파일에 적고 다시 더하기', raw`int n;
scanf("%d", &n);
// 여기에 코드를 작성하세요.`),
      solution: program(raw`int n;
scanf("%d", &n);
` + open('data.txt', 'w') + raw`for (int i = 0; i < n; i++) {
    int x;
    scanf("%d", &x);
    fprintf(fp, "%d\n", x);
}
fclose(fp);
` + open('data.txt', 'r', false) + raw`int x, sum = 0;
while (fscanf(fp, "%d", &x) == 1) {
    sum += x;
}
fclose(fp);
printf("%d\n", sum);`),
      tests: [{ input: '3\n10 20 30\n', output: '60' }, { input: '1\n-5\n', output: '-5' }, { input: '4\n1 -1 2 -2\n', output: '0' }, { input: '1000\n' + Array(1000).fill(7).join(' ') + '\n', output: '7000' }],
      hint: '쓰기와 읽기를 한꺼번에 하지 마세요. 쓴 파일을 닫은 다음 "r"로 다시 엽니다.',
      explain: '화면 대신 파일에 적으려면 printf를 fprintf로 바꾸고 맨 앞에 fp를 적습니다. 닫아야 적은 내용이 모두 파일에 들어갑니다. 다시 읽을 때는 몇 개인지 몰라도 되도록 fscanf가 1을 돌려주는 동안 되풀이합니다.',
    },
    {
      id: 'C-1409', form: 'write', level: '기초', title: '글자 수와 줄 수',
      ask: '파일 이름을 받아 **줄 바꿈을 뺀 글자 수**와 **줄 수**를 세는 함수 `measure`를 만드세요. 답은 포인터가 가리키는 자리에 넣습니다. 줄마다 끝에 줄 바꿈이 있습니다. 입력을 `memo.txt`에 적는 코드는 적혀 있습니다. 글은 영어와 숫자, 공백으로만 되어 있습니다.',
      starter: starter('C-1409', '글자 수와 줄 수', copyInput, '// 여기에 void measure(const char *name, int *letters, int *lines) 함수를 작성하세요.'),
      solution: program(copyInput, raw`void measure(const char *name, int *letters, int *lines) {
    FILE *fp = fopen(name, "r");
    if (fp == NULL) {
        return;
    }
    int c;
    while ((c = fgetc(fp)) != EOF) {
        if (c == '\n') {
            (*lines)++;
        } else {
            (*letters)++;
        }
    }
    fclose(fp);
}`),
      tests: [{ input: 'one two\nthree\n', output: '12 2' }, { input: 'a\n', output: '1 1' }, { input: '\n\n\n', output: '0 3' }, { input: 'x y z\n\n12345\n', output: '10 3' }],
      hint: '한 글자씩 읽으며 줄 바꿈인지 아닌지로 나누어 셉니다. 읽은 글자는 int에 담으세요.',
      explain: 'fgetc로 끝까지 한 글자씩 읽으면 공백도 글자로 셀 수 있습니다. fscanf의 %s나 %d는 공백과 줄 바꿈을 건너뛰므로 여기서는 알맞지 않습니다. letters와 lines는 포인터이므로 (*lines)++처럼 괄호로 묶어 늘립니다.',
    },
    {
      id: 'C-1410', form: 'write', level: '중급', title: '파일 안에서 고치기',
      ask: '학생의 번호와 점수를 담은 구조체가 이진 파일에 1번부터 차례로 적혀 있습니다. number번 학생의 **점수만** score로 바꾸는 함수 `change`를 만드세요. 파일은 이미 읽고 쓸 수 있게 열려 있습니다. 파일을 처음부터 다시 쓰지 말고 그 자리만 고치세요.',
      starter: starter('C-1410', '파일 안에서 고치기', records, student + '\n\n// 여기에 void change(FILE *fp, int number, int score) 함수를 작성하세요.'),
      solution: program(records, student + '\n\n' + raw`void change(FILE *fp, int number, int score) {
    struct Student s = {number, score};
    fseek(fp, (number - 1) * sizeof s, SEEK_SET);
    fwrite(&s, sizeof s, 1, fp);
}`),
      tests: [{ input: '3\n70 80 90\n1\n2 100\n', output: '1 70\n2 100\n3 90' }, { input: '1\n50\n2\n1 60\n1 65\n', output: '1 65' }, { input: '2\n10 20\n0\n', output: '1 10\n2 20' }, { input: '4\n1 2 3 4\n3\n4 40\n1 10\n3 30\n', output: '1 10\n2 2\n3 30\n4 40' }],
      hint: '번호는 1번부터이고 파일의 자리는 0부터입니다. number번 앞에는 몇 명이 있나요?',
      explain: '크기가 같은 구조체가 이어져 있으므로 number번은 (number - 1) × 크기만큼 떨어져 있습니다. fseek으로 그 자리에 가서 fwrite로 하나만 덮어씁니다. 다른 학생의 기록은 읽지도 쓰지도 않습니다. 직접 접근 파일이 이렇게 움직입니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
