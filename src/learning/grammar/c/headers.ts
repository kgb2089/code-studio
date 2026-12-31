import type { GrammarContent } from '../types';
import { program, raw, sources } from './program';

const guard = (name: string, body: string) => `#ifndef ${name}\n#define ${name}\n${body}\n#endif`;
/** 직접 만든 헤더를 포함하는 main.c */
const main = (body: string, headers: readonly string[], extra: readonly string[] = []) =>
  program(body, '', ['stdio.h', ...extra]).replace('\n\nint main', '\n' + headers.map(name => `#include "${name}"\n`).join('') + '\nint main');

const rectMain = main(raw`struct Rect r;
scanf("%d %d", &r.width, &r.height);
printf("%d %d\n", area(r), around(r));
doubleSize(&r);
printf("%d\n", area(r));`, ['rect.h']);
const stackMain = main(raw`char word[10];
int value;
while (scanf("%9s", word) == 1) {
    if (strcmp(word, "push") == 0 && scanf("%d", &value) == 1) {
        push(value);
    } else if (strcmp(word, "pop") == 0) {
        printf("%d\n", pop());
    } else if (strcmp(word, "size") == 0) {
        printf("%d\n", size());
    }
}`, ['stack.h'], ['string.h']);
const stackHeader = guard('STACK_H', raw`void push(int value);
int pop(void);
int size(void);`);
const compareMain = main(raw`int a, b;
scanf("%d %d", &a, &b);
printf("%d %d\n", bigger(a, b), smaller(a, b));`, ['compare.h']);
const compareHeader = guard('COMPARE_H', 'int bigger(int a, int b);\nint smaller(int a, int b);');

export default {
  parts: [
    {
      title: '알리는 말과 내용을 나누기',
      text: ['프로그램이 길어지면 파일을 나눕니다. `area.c`에 함수의 내용을 적고, `area.h`에는 "이런 함수가 있다"는 **선언**만 적습니다. 쓰는 쪽은 `#include "area.h"`로 선언을 가져옵니다.',
        '선언은 `int area(int w, int h);`처럼 첫 줄 뒤에 `;`를 붙인 것입니다. 컴파일러는 선언만 보고 부르는 코드를 만들고, 마지막에 **링커**가 다른 파일의 내용과 이어 줍니다. 이 앱은 부른 함수가 든 .c 파일을 찾아 저절로 함께 컴파일합니다.'],
      code: sources({
        'main.c': main(raw`printf("%d\n", area(3, 4));`, ['area.h']),
        'area.h': 'int area(int w, int h);',
        'area.c': '#include "area.h"\n\nint area(int w, int h) {\n    return w * h;\n}',
      }),
      output: '12',
    },
    {
      title: '#include가 하는 일',
      text: ['`#include`는 그 자리에 파일의 내용을 **그대로 붙여 넣는** 것입니다. `<stdio.h>`처럼 꺾쇠를 쓰면 컴파일러가 가진 헤더를, `"area.h"`처럼 따옴표를 쓰면 내 파일 옆에서 먼저 찾습니다.',
        '그래서 헤더에 구조체를 적어 두면 여러 파일이 같은 모양을 함께 씁니다. 함수의 내용이 있는 .c도 **자기 헤더를 포함**하세요. 선언과 내용이 다르면 바로 알 수 있습니다.'],
      code: sources({
        'main.c': main(raw`struct Point p = {1, 2};
move(&p, 10);
printf("%d %d\n", p.x, p.y);`, ['point.h']),
        'point.h': guard('POINT_H', raw`struct Point {
    int x;
    int y;
};
void move(struct Point *p, int by);`),
        'point.c': raw`#include "point.h"

void move(struct Point *p, int by) {
    p->x += by;
    p->y += by;
}`,
      }),
      output: '11 12',
    },
    {
      title: '두 번 붙여 넣지 않기',
      text: ['line.h가 point.h를 포함하고 main.c도 point.h를 포함하면 같은 구조체가 두 번 붙어 오류가 납니다. 헤더의 처음과 끝에 적는 세 줄이 이것을 막습니다.',
        '`#ifndef POINT_H`는 "POINT_H라는 표시가 없으면"이라는 뜻입니다. 처음에는 표시를 하고 내용을 붙이고, 두 번째부터는 표시가 있으므로 `#endif`까지 건너뜁니다. 표시의 이름은 헤더마다 달라야 합니다.'],
      code: sources({
        'main.c': main(raw`struct Line line = {{1, 5}, {4, 5}};
struct Point p = line.end;
printf("%d %d\n", p.x, line.start.x);`, ['point.h', 'line.h']),
        'point.h': guard('POINT_H', raw`struct Point {
    int x;
    int y;
};`),
        'line.h': guard('LINE_H', raw`#include "point.h"
struct Line {
    struct Point start;
    struct Point end;
};`),
      }),
      output: '4 1',
    },
    {
      title: '이 파일 안에서만 · static',
      text: ['.c 파일의 함수와 전역 변수는 다른 파일에서도 보입니다. 밖에서 쓸 일이 없는 것에는 `static`을 붙여 **그 파일 안에 숨깁니다**. 두 파일에 이름이 같은 도우미 함수가 있어도 부딪히지 않습니다.',
        '밖에서는 헤더에 적힌 함수로만 값을 바꿀 수 있으므로 코드를 고치기도 쉬워집니다.'],
      code: sources({
        'main.c': main(raw`countUp();
countUp();
countUp();
printf("%d\n", counted());`, ['counter.h']),
        'counter.h': guard('COUNTER_H', 'void countUp(void);\nint counted(void);'),
        'counter.c': raw`#include "counter.h"

static int count = 0;

void countUp(void) {
    count++;
}

int counted(void) {
    return count;
}`,
      }),
      output: '3',
    },
    {
      title: '여러 파일이 함께 쓰는 변수 · extern',
      text: ['여러 파일이 변수 하나를 함께 써야 하면 헤더에 `extern int level;`이라고 적습니다. "어딘가에 있다"는 선언일 뿐 자리를 만들지는 않습니다. **자리는 .c 파일 하나에** `int level = 1;`로 만듭니다.',
        '어디서 바뀌었는지 찾기 어려워지므로 꼭 필요할 때만 씁니다. 바뀌지 않는 값은 헤더에 `#define MAX_LEVEL 3`처럼 적어 나눠 씁니다.'],
      code: sources({
        'main.c': main(raw`levelUp();
levelUp();
levelUp();
printf("%d / %d\n", level, MAX_LEVEL);`, ['game.h']),
        'game.h': guard('GAME_H', '#define MAX_LEVEL 3\nextern int level;\nvoid levelUp(void);'),
        'game.c': raw`#include "game.h"

int level = 1;

void levelUp(void) {
    if (level < MAX_LEVEL) {
        level++;
    }
}`,
      }),
      output: '3 / 3',
    },
    {
      title: '변수가 자리를 받는 네 가지 방법',
      text: ['변수가 언제까지 있고 어디에서 보이는지 정하는 낱말이 넷 있습니다. **auto**는 블록 안의 보통 변수입니다. 안 적어도 auto라서 거의 쓰지 않습니다. 블록이 끝나면 자리를 돌려줍니다. **register**는 auto와 같지만 CPU의 레지스터에 두면 좋겠다고 부탁합니다. 그래서 `&`로 주소를 구할 수 없습니다.',
        '**static**은 프로그램이 끝날 때까지 남고, **extern**은 다른 파일에 있는 것을 쓰겠다는 선언입니다. 함수 밖의 변수와 함수는 아무것도 적지 않으면 다른 파일에서도 보입니다.'],
      code: sources({
        'main.c': main(raw`for (register int i = 0; i < 3; i++) {
    step();
}
printf("%d\n", total);`, ['step.h']),
        'step.h': guard('STEP_H', 'extern int total;\nvoid step(void);'),
        'step.c': raw`#include <stdio.h>
#include "step.h"

int total = 0;

void step(void) {
    static int kept = 1;
    auto int fresh = 1;
    kept++;
    fresh++;
    total += kept + fresh;
    printf("%d %d\n", kept, fresh);
}`,
      }),
      output: '2 2\n3 2\n4 2\n15',
    },
  ],
  mistakes: [
    { wrong: '#include "calc.c"', why: '.c의 내용이 붙어 들어와 함수가 이 파일에도 생깁니다. 다른 파일도 calc.c를 쓰면 같은 함수가 두 번 정의됩니다. 헤더를 포함하세요.' },
    { wrong: '// calc.h\nint add(int a, int b) {\n    return a + b;\n}', why: '헤더에 내용을 적으면 포함한 .c마다 add가 하나씩 생겨 duplicate symbol 오류가 납니다. 헤더에는 int add(int a, int b);만 적습니다.' },
    { wrong: '// calc.h\nint total;', why: '포함한 .c마다 변수의 자리가 생깁니다. 헤더에는 extern int total;을 적고 자리는 .c 파일 하나에 만드세요.' },
    { wrong: '#include <calc.h>', why: '꺾쇠는 컴파일러가 가진 헤더를 찾을 때 씁니다. 내가 만든 헤더는 "calc.h"처럼 따옴표로 적습니다.' },
  ],
  questions: [
    {
      id: 'C-1201', form: 'output', level: '입문', title: '파일을 오가며 읽기',
      ask: 'main.c에서 시작해 부르는 함수가 있는 파일로 옮겨 가며 출력을 적어 보세요.',
      code: sources({
        'main.c': main(raw`int n = twice(5);
printf("%d\n", n);
printf("%d\n", twice(plusOne(n)));`, ['calc.h']),
        'calc.h': guard('CALC_H', 'int twice(int n);\nint plusOne(int n);'),
        'calc.c': raw`#include "calc.h"

int twice(int n) {
    return n * 2;
}

int plusOne(int n) {
    return n + 1;
}`,
      }),
      output: '10\n22',
      hint: '헤더에는 이름만 있습니다. 무엇을 하는지는 calc.c에 있습니다.',
      explain: 'twice(5)는 10이고 n에 들어갑니다. plusOne(10)은 11, twice(11)은 22입니다. main.c는 calc.h의 선언만 보고 컴파일되고, 내용은 연결할 때 calc.c에서 찾습니다. 파일이 나뉘어도 부르고 돌려받는 방법은 같습니다.',
    },
    {
      id: 'C-1202', form: 'output', level: '기초', title: '이름이 같은 두 변수',
      ask: '두 파일에 `static int count`가 하나씩 있습니다. 서로 같은 변수인지 생각하며 출력을 적어 보세요.',
      code: sources({
        'main.c': main(raw`printf("%d\n", nextApple());
printf("%d\n", nextPear());
printf("%d\n", nextApple());
printf("%d\n", nextPear() + nextPear());`, ['fruit.h']),
        'fruit.h': guard('FRUIT_H', 'int nextApple(void);\nint nextPear(void);'),
        'apple.c': raw`#include "fruit.h"

static int count = 0;

int nextApple(void) {
    count++;
    return count;
}`,
        'pear.c': raw`#include "fruit.h"

static int count = 100;

int nextPear(void) {
    count++;
    return count;
}`,
      }),
      output: '1\n101\n2\n205',
      hint: 'static이 붙은 이름은 그 파일 밖에서 보이지 않습니다.',
      explain: 'static 변수는 파일마다 따로 있어 이름이 같아도 부딪히지 않습니다. apple.c의 count는 1, 2로, pear.c의 count는 101, 102, 103으로 늘어납니다. 마지막 줄은 102 + 103 = 205입니다. static이 없다면 같은 이름의 정의가 두 번이라 연결되지 않습니다.',
    },
    {
      id: 'C-1203', form: 'output', level: '중급', title: '함께 쓰는 변수와 같은 이름의 지역 변수',
      ask: 'extern으로 함께 쓰는 total과, 함수 안에서 새로 만든 total을 구분하며 따라가 보세요.',
      code: sources({
        'main.c': main(raw`add(4);
add(9);
printf("%d\n", total);
int total = 1;
add(2);
printf("%d %d\n", total, now());`, ['score.h']),
        'score.h': guard('SCORE_H', '#define LIMIT 10\nextern int total;\nvoid add(int n);\nint now(void);'),
        'score.c': raw`#include "score.h"

int total = 0;

void add(int n) {
    total += n;
    if (total > LIMIT) {
        total = LIMIT;
    }
}

int now(void) {
    return total - 1;
}`,
      }),
      output: '10\n1 9',
      hint: 'int total = 1;이 있는 줄부터 main 안의 total은 누구인가요? add는 어느 total을 바꾸나요?',
      explain: '4 + 9는 13이지만 LIMIT에 걸려 10입니다. main에서 int total을 새로 만들면 그 뒤로 main 안의 total은 지역 변수라 1입니다. add(2)는 여전히 score.c의 total을 바꾸고 12가 되어 다시 10으로 줄어듭니다. now()는 그 값에서 1을 뺀 9입니다. 같은 이름을 다시 쓰면 이렇게 헷갈리므로 피하세요.',
    },
    {
      id: 'C-1204', form: 'blank', level: '입문', title: '헤더 만들고 가져오기',
      ask: 'main.c에서 `calc.h`를 가져오고, calc.h에 함수를 **선언**하도록 빈칸을 채우세요.',
      code: sources({
        'main.c': raw`#include <stdio.h>
#include [[1]]

int main(void) {
    printf("%d\n", add(2, 3));
    return 0;
}`,
        'calc.h': 'int add(int a, int b)[[2]]',
        'calc.c': raw`#include "calc.h"

int add(int a, int b) {
    return a + b;
}`,
      }),
      answers: [['"calc.h"', '"./calc.h"'], [';']],
      output: '5',
      variants: [{ from: 'add(2, 3)', to: 'add(-4, 1)', output: '-3' }],
      hint: '내가 만든 헤더는 <stdio.h>와 다른 기호로 감쌉니다. 내용이 없는 첫 줄은 무엇으로 끝날까요?',
      explain: '직접 만든 헤더는 따옴표로 감싸 내 파일 옆에서 찾게 합니다. 선언은 하나의 문장이므로 ;로 끝납니다. 헤더에 내용을 적지 않고 선언만 두면 여러 파일이 포함해도 함수는 calc.c에 하나뿐입니다.',
    },
    {
      id: 'C-1205', form: 'blank', level: '기초', title: '한 번만 붙이는 세 줄',
      ask: 'main.c는 point.h를 직접 한 번, line.h를 거쳐 한 번 더 포함합니다. 구조체가 **한 번만** 붙도록 빈칸을 채우세요.',
      code: sources({
        'main.c': main(raw`struct Point a = {1, 2};
printf("%d\n", away(a, 10));`, ['point.h', 'line.h']),
        'point.h': raw`#ifndef POINT_H
#[[1]] POINT_H
struct Point {
    int x;
    int y;
};
#[[2]]`,
        'line.h': guard('LINE_H', '#include "point.h"\nint away(struct Point p, int x);'),
        'line.c': raw`#include "line.h"

int away(struct Point p, int x) {
    return x - p.x;
}`,
      }),
      answers: [['define'], ['endif']],
      output: '9',
      variants: [{ from: '{1, 2}', to: '{7, 2}', output: '3' }],
      hint: '첫 줄은 "표시가 없으면"이라는 뜻입니다. 표시를 하는 줄과 끝을 알리는 줄이 필요합니다.',
      explain: '#ifndef는 POINT_H가 아직 없을 때만 #endif까지의 내용을 붙입니다. 바로 아래에서 #define으로 표시해 두어 두 번째 포함부터는 건너뜁니다. #define을 빠뜨리면 표시가 없어 구조체가 두 번 붙고 redefinition 오류가 납니다.',
    },
    {
      id: 'C-1206', form: 'bug', level: '입문', title: '찾을 수 없는 함수',
      ask: '"7"을 바랐는데 연결되지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: sources({
        'main.c': main(raw`printf("%d\n", addTwo(5));`, ['calc.h']),
        'calc.h': guard('CALC_H', 'int addTwo(int n);'),
        'calc.c': raw`#include "calc.h"

int addtwo(int n) {
    return n + 2;
}`,
      }),
      lines: [17],
      output: '7',
      actual: { error: 'undefined symbol: addTwo' },
      fixed: sources({
        'main.c': main(raw`printf("%d\n", addTwo(5));`, ['calc.h']),
        'calc.h': guard('CALC_H', 'int addTwo(int n);'),
        'calc.c': raw`#include "calc.h"

int addTwo(int n) {
    return n + 2;
}`,
      }),
      hint: '선언은 있는데 내용을 찾지 못했다는 뜻입니다. 세 파일에 적힌 이름을 한 글자씩 견줘 보세요.',
      explain: 'undefined symbol은 연결 단계의 오류입니다. 컴파일은 헤더의 선언만 보고 지나갔지만, 이름이 addTwo인 내용이 어디에도 없습니다. C는 대문자와 소문자를 구분하므로 calc.c의 addtwo는 다른 함수입니다. 선언과 부르는 곳이 모두 addTwo이므로 calc.c의 이름을 고칩니다.',
    },
    {
      id: 'C-1207', form: 'bug', level: '중급', title: '두 번 생긴 함수',
      ask: '"10 20"을 바랐는데 연결되지 않습니다. **한 줄만** 고친다면 어느 줄일까요?',
      code: sources({
        'main.c': main(raw`printf("%d %d\n", twice(5), four(5));`, ['calc.h']),
        'calc.h': guard('CALC_H', 'int twice(int n) { return n * 2; }\nint four(int n);'),
        'calc.c': raw`#include "calc.h"

int four(int n) {
    return twice(twice(n));
}`,
      }),
      lines: [12],
      output: '10 20',
      actual: { error: 'duplicate symbol: twice' },
      fixed: sources({
        'main.c': main(raw`printf("%d %d\n", twice(5), four(5));`, ['calc.h']),
        'calc.h': guard('CALC_H', 'static inline int twice(int n) { return n * 2; }\nint four(int n);'),
        'calc.c': raw`#include "calc.h"

int four(int n) {
    return twice(twice(n));
}`,
      }),
      hint: '#include는 내용을 그대로 붙여 넣습니다. calc.h를 포함한 파일은 몇 개인가요?',
      explain: 'main.c와 calc.c가 모두 calc.h를 포함하므로 twice의 내용이 두 파일에 하나씩 생깁니다. #ifndef는 한 파일 안에서 두 번 붙는 것만 막습니다. 보통은 헤더에 int twice(int n);만 남기고 내용을 calc.c로 옮깁니다. 한 줄짜리 짧은 함수라면 static inline을 붙여 파일마다 따로 쓰게 할 수도 있습니다.',
    },
    {
      id: 'C-1208', form: 'write', level: '입문', title: '함수의 내용 채우기',
      ask: 'main.c와 compare.h는 적혀 있습니다. **compare.c**에 두 수 중 큰 수를 돌려주는 `bigger`와 작은 수를 돌려주는 `smaller`를 작성하세요.',
      starter: sources({ 'main.c': compareMain, 'compare.h': compareHeader, 'compare.c': '#include "compare.h"\n\n// 여기에 bigger와 smaller를 작성하세요.' }),
      solution: sources({ 'main.c': compareMain, 'compare.h': compareHeader, 'compare.c': raw`#include "compare.h"

int bigger(int a, int b) {
    return a > b ? a : b;
}

int smaller(int a, int b) {
    return a < b ? a : b;
}` }),
      tests: [{ input: '3 8\n', output: '8 3' }, { input: '5 -2\n', output: '5 -2' }, { input: '4 4\n', output: '4 4' }, { input: '-9 -1\n', output: '-1 -9' }],
      hint: '헤더에 적힌 선언을 그대로 옮기고 ; 대신 중괄호로 내용을 적습니다. main은 이미 main.c에 있습니다.',
      explain: 'compare.c에는 main을 적지 않습니다. 프로그램에 main은 하나뿐이어야 하기 때문입니다. compare.h를 포함해 두면 선언과 내용의 자료형이 다를 때 컴파일러가 알려 줍니다. main.c를 고치지 않고도 내용을 바꿀 수 있다는 것이 파일을 나누는 까닭입니다.',
    },
    {
      id: 'C-1209', form: 'write', level: '기초', title: '구조체와 함수의 헤더',
      ask: 'main.c는 적혀 있습니다. **rect.h**에 구조체 `struct Rect`(멤버 `width`, `height`)와 세 함수의 선언을, **rect.c**에 내용을 작성하세요. `area`는 넓이, `around`는 둘레를 돌려주고, `doubleSize`는 받은 직사각형의 가로와 세로를 두 배로 바꿉니다.',
      starter: sources({ 'main.c': rectMain, 'rect.h': guard('RECT_H', '// 여기에 구조체와 선언을 작성하세요.'), 'rect.c': '#include "rect.h"\n\n// 여기에 세 함수의 내용을 작성하세요.' }),
      solution: sources({ 'main.c': rectMain, 'rect.h': guard('RECT_H', raw`struct Rect {
    int width;
    int height;
};
int area(struct Rect r);
int around(struct Rect r);
void doubleSize(struct Rect *r);`), 'rect.c': raw`#include "rect.h"

int area(struct Rect r) {
    return r.width * r.height;
}

int around(struct Rect r) {
    return (r.width + r.height) * 2;
}

void doubleSize(struct Rect *r) {
    r->width *= 2;
    r->height *= 2;
}` }),
      tests: [{ input: '3 4\n', output: '12 14\n48' }, { input: '1 1\n', output: '1 4\n4' }, { input: '10 2\n', output: '20 24\n80' }, { input: '0 5\n', output: '0 10\n0' }],
      hint: 'main.c가 각 함수를 어떻게 부르는지 보고 선언을 정하세요. doubleSize에는 무엇을 넘기고 있나요?',
      explain: 'main.c와 rect.c가 모두 구조체의 모양을 알아야 하므로 헤더에 적습니다. doubleSize는 부른 쪽을 바꿔야 해서 &r을 받습니다. 받는 자료형은 struct Rect *이고 멤버는 ->로 바꿉니다. 두 배로 늘린 직사각형의 넓이는 네 배입니다.',
    },
    {
      id: 'C-1210', form: 'write', level: '중급', title: '속이 보이지 않는 스택',
      ask: 'main.c와 stack.h는 적혀 있습니다. **stack.c**에 스택을 작성하세요. `push`는 값을 넣고, `pop`은 마지막에 넣은 값을 꺼내 돌려주며 비어 있으면 **-1**을 돌려줍니다. `size`는 들어 있는 개수입니다. 값은 100개까지 들어옵니다. 값을 담는 배열과 개수는 다른 파일에서 보이지 않게 하세요.',
      starter: sources({ 'main.c': stackMain, 'stack.h': stackHeader, 'stack.c': '#include "stack.h"\n\n// 여기에 스택을 작성하세요.' }),
      solution: sources({ 'main.c': stackMain, 'stack.h': stackHeader, 'stack.c': raw`#include "stack.h"

static int items[100];
static int count = 0;

void push(int value) {
    items[count] = value;
    count++;
}

int pop(void) {
    if (count == 0) {
        return -1;
    }
    count--;
    return items[count];
}

int size(void) {
    return count;
}` }),
      tests: [{ input: 'push 3\npush 7\npop\nsize\npop\npop\n', output: '7\n1\n3\n-1' }, { input: 'size\npop\nsize\n', output: '0\n-1\n0' }, { input: 'push 1\npop\npush 2\npush 3\npop\npop\n', output: '1\n3\n2' }, { input: 'push -5\npush 0\nsize\npop\npop\nsize\n', output: '2\n0\n-5\n0' }],
      hint: '함수를 부를 때마다 값이 남아 있어야 하므로 함수 밖에 만듭니다. 이 파일에만 보이게 하는 낱말은 무엇인가요?',
      explain: 'items와 count를 함수 밖에 static으로 두면 부를 때마다 이어 쓰면서 다른 파일에서는 건드릴 수 없습니다. 비었을 때 count를 줄이면 -1번 칸을 읽게 되므로 먼저 살펴봅니다. 쓰는 쪽은 stack.h의 세 함수만 알면 되고, 나중에 배열을 연결 리스트로 바꾸어도 main.c는 그대로입니다.',
    },
    {
      id: 'C-1211', form: 'output', level: '중급', title: '누구의 base일까',
      ask: '`base`라는 이름이 두 번 만들어지고 `step`은 부를 때마다 이어집니다. 출력을 적어 보세요.',
      code: sources({
        'main.c': raw`#include <stdio.h>
#include "add.h"

int base = 10;

int main(void) {
    add();
    {
        int base = 1;
        add();
        printf("%d\n", base);
    }
    add();
    return 0;
}`,
        'add.h': guard('ADD_H', 'extern int base;\nvoid add(void);'),
        'add.c': raw`#include <stdio.h>
#include "add.h"

void add(void) {
    static int step = 0;
    step++;
    base += step;
    printf("%d\n", base);
}`,
      }),
      output: '11\n13\n1\n16',
      hint: 'add.c에서는 main 안의 블록에 있는 base가 보이지 않습니다. step은 다시 0이 되지 않습니다.',
      explain: 'add.c의 base는 extern으로 이어진 main.c의 전역 변수입니다. step이 1, 2, 3이 되므로 10에서 11, 13, 16으로 늘어납니다. 블록 안의 base는 따로 있는 auto 변수라서 add가 바꾸지 못하고 1이 나옵니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
