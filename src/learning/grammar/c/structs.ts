import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

const student = raw`struct Student {
    char name[20];
    int score;
};`;
const readAll = raw`int n;
struct Student list[50];
scanf("%d", &n);
for (int i = 0; i < n; i++) {
    scanf("%19s %d", list[i].name, &list[i].score);
}`;

export default {
  parts: [
    {
      title: '값을 한 덩어리로 묶기',
      text: ['x와 y처럼 늘 함께 다니는 값은 **구조체**로 묶습니다. `struct Point { … };`는 "이런 모양의 자료형이 있다"고 알리는 것이고, 아직 자리는 생기지 않습니다. 닫는 중괄호 뒤의 `;`를 잊지 마세요.',
        '`struct Point p = {3, 5};`로 변수를 만들고, 안의 값은 `p.x`처럼 점으로 꺼내거나 바꿉니다. 안에 든 값 하나하나를 **멤버**라고 합니다.'],
      code: program(raw`struct Point p = {3, 5};
p.y = p.y + 10;
printf("%d %d\n", p.x, p.y);`, raw`struct Point {
    int x;
    int y;
};`),
      output: '3 15',
    },
    {
      title: '이름을 짧게, 멤버를 골라 채우기',
      text: ['`typedef struct { … } Book;`이라고 적으면 앞으로 `struct` 없이 `Book`이라고만 써도 됩니다.',
        '`{.price = 9000}`처럼 멤버의 이름을 적어 채울 수 있습니다. 순서를 외우지 않아도 되고, **적지 않은 멤버는 0**이 됩니다. 문자 배열이라면 빈 문자열입니다.'],
      code: program(raw`Book a = {.title = "C17", .price = 9000};
printf("%s %d %d\n", a.title, a.price, a.sold);`, raw`typedef struct {
    char title[20];
    int price;
    int sold;
} Book;`),
      output: 'C17 9000 0',
    },
    {
      title: '구조체는 통째로 복사된다',
      text: ['배열은 `=`로 옮길 수 없지만 구조체는 `b = a;` 한 줄로 **모든 멤버가 복사**됩니다. 안에 든 배열까지 복사됩니다. 그 뒤로 a와 b는 따로 움직입니다.',
        '비교는 다릅니다. `a == b`는 컴파일되지 않으므로 필요한 멤버를 하나씩 견줍니다. 문자열 멤버는 `strcmp()`로 견줍니다.'],
      code: program(raw`struct Score a = {{70, 80}, 2};
struct Score b = a;
b.points[0] = 100;
printf("%d %d %d\n", a.points[0], b.points[0], b.count);`, raw`struct Score {
    int points[2];
    int count;
};`),
      output: '70 100 2',
    },
    {
      title: '구조체의 배열',
      text: ['같은 모양의 자료가 여러 개면 배열로 만듭니다. `list[i]`가 구조체 하나이고 `list[i].score`가 그 안의 값입니다.',
        '이름 배열과 점수 배열을 따로 두면 순서를 바꿀 때 짝이 어긋나기 쉽습니다. 한 덩어리로 묶어 두면 함께 움직입니다.'],
      code: program(raw`struct Student list[] = {{"kim", 80}, {"lee", 95}, {"park", 60}};
int best = 0;
for (int i = 1; i < 3; i++) {
    if (list[i].score > list[best].score) {
        best = i;
    }
}
printf("%s\n", list[best].name);`, student),
      output: 'lee',
    },
    {
      title: '함수에 넘기기와 화살표',
      text: ['구조체를 넘기면 **복사본**이 들어갑니다. 함수가 부른 쪽을 바꾸게 하려면 포인터처럼 주소를 넘깁니다.',
        '`p`가 구조체를 가리킬 때 멤버는 `(*p).hp`인데, 자주 쓰므로 `p->hp`로 줄여 적습니다. 변수에는 점, 포인터에는 화살표입니다. 바꾸지 않을 때는 `const struct Player *p`로 받아 복사하는 수고를 줄입니다.'],
      code: program(raw`struct Player hero = {"hero", 50};
hit(&hero, 20);
printf("%s %d\n", hero.name, hero.hp);`, raw`struct Player {
    char name[20];
    int hp;
};

void hit(struct Player *p, int damage) {
    p->hp -= damage;
}`),
      output: 'hero 30',
    },
  ],
  mistakes: [
    { wrong: 'struct Point {\n    int x;\n    int y;\n}\nint main(void) {', why: '닫는 중괄호 뒤에 ;가 없습니다. 함수와 달리 구조체의 모양을 알리는 말은 ;로 끝납니다.' },
    { wrong: 'struct Student s;\ns.name = "kim";', why: '배열에는 =로 값을 넣을 수 없습니다. strcpy(s.name, "kim");으로 글자를 복사하거나 만들 때 {"kim", 80}으로 채웁니다.' },
    { wrong: 'void hit(struct Player *p) {\n    p.hp -= 10;\n}', why: 'p는 구조체가 아니라 구조체를 가리키는 포인터입니다. p->hp로 적습니다.' },
    { wrong: 'if (a == b) { … }', why: '구조체끼리는 ==로 견줄 수 없습니다. 멤버를 하나씩 견주는 함수를 만드세요.' },
  ],
  questions: [
    {
      id: 'C-1001', form: 'output', level: '입문', title: '복사한 점 옮기기',
      ask: 'b를 바꾼 뒤 a가 어떻게 되는지 보고, 출력될 내용을 적어 보세요.',
      code: program(raw`struct Point a = {1, 2};
struct Point b = a;
b.x = 9;
printf("%d %d %d\n", a.x, b.x, b.y);`, raw`struct Point {
    int x;
    int y;
};`),
      output: '1 9 2',
      hint: 'b = a는 두 이름이 같은 점을 가리키게 하나요, 값을 옮겨 적나요?',
      explain: '구조체를 =로 넣으면 모든 멤버가 복사됩니다. b는 {1, 2}로 시작하는 다른 점이므로 b.x를 9로 바꾸어도 a.x는 1입니다. b.y는 복사된 2 그대로입니다.',
    },
    {
      id: 'C-1002', form: 'output', level: '기초', title: '값으로 받고 주소로 받고',
      ask: '두 함수 가운데 어느 쪽이 지갑을 바꾸는지 따라가 보세요.',
      code: program(raw`struct Wallet mine = {1000, 0};
spendCopy(mine, 300);
printf("%d %d\n", mine.money, mine.times);
spend(&mine, 300);
spend(&mine, 200);
printf("%d %d\n", mine.money, mine.times);`, raw`struct Wallet {
    int money;
    int times;
};

void spendCopy(struct Wallet w, int price) {
    w.money -= price;
    w.times++;
}

void spend(struct Wallet *w, int price) {
    w->money -= price;
    w->times++;
}`),
      output: '1000 0\n500 2',
      hint: '배열을 넘길 때와는 다릅니다. 구조체는 통째로 복사되어 들어갑니다.',
      explain: 'spendCopy의 w는 복사본이라 함수가 끝나면 사라집니다. 그래서 첫 줄은 처음 그대로입니다. spend는 주소를 받아 w->money로 부른 쪽의 멤버를 직접 바꿉니다. 1000에서 300과 200이 빠져 500이고 times는 2입니다.',
    },
    {
      id: 'C-1003', form: 'output', level: '중급', title: '상자 안의 상자',
      ask: '배열의 칸을 가리키는 포인터와 복사한 변수를 구분하며 따라가 보세요.',
      code: program(raw`struct Item list[3] = {{"pen", {500, 3}}, {"cup", {4000, 1}}, {"bag", {9000, 2}}};
struct Item *p = &list[1];
struct Item copy = list[2];
p->stock.count += 5;
copy.stock.count = 0;
p++;
p->stock.price = 100;
for (int i = 0; i < 3; i++) {
    printf("%s %d %d\n", list[i].name, list[i].stock.price, list[i].stock.count);
}`, raw`struct Stock {
    int price;
    int count;
};

struct Item {
    char name[10];
    struct Stock stock;
};`),
      output: 'pen 500 3\ncup 4000 6\nbag 100 2',
      hint: 'p++ 뒤에 p는 몇 번 칸을 가리키나요? copy를 바꾸면 list[2]도 바뀌나요?',
      explain: 'p는 1번 칸을 가리키므로 cup의 count가 6이 됩니다. copy는 2번 칸의 복사본이라 0으로 바꾸어도 list는 그대로입니다. p++로 2번 칸으로 옮긴 뒤 price를 바꾸어 bag의 값이 100이 됩니다. 구조체 안의 구조체는 p->stock.count처럼 이어서 적습니다.',
    },
    {
      id: 'C-1004', form: 'blank', level: '입문', title: '멤버 꺼내고 바꾸기',
      ask: 'book의 값을 9000으로 바꾸고 제목을 출력하도록 빈칸을 채우세요.',
      code: program(raw`struct Book book = {"C book", 12000};
[[1]] = 9000;
printf("%s %d\n", [[2]], book.price);`, raw`struct Book {
    char title[20];
    int price;
};`),
      answers: [['book.price'], ['book.title']],
      output: 'C book 9000',
      variants: [{ from: '"C book"', to: '"Go"', output: 'Go 9000' }, { from: '= 9000', to: '= 100', output: 'C book 100' }],
      hint: '변수 이름과 멤버 이름을 점으로 잇습니다.',
      explain: 'struct Book은 자료형의 이름이고 실제 자리는 변수 book에 있으므로 book.price, book.title로 꺼냅니다. Book.price처럼 자료형의 이름을 쓰면 컴파일되지 않습니다.',
    },
    {
      id: 'C-1005', form: 'blank', level: '기초', title: '체력은 최대까지만',
      ask: '회복한 체력이 최대 체력을 넘지 않도록 빈칸을 채우세요.',
      code: program(raw`struct Player hero = {95, 100};
heal(&hero, 20);
printf("%d\n", hero.hp);`, raw`struct Player {
    int hp;
    int max;
};

void heal(struct Player *p, int amount) {
    p[[1]]hp += amount;
    if (p->hp > [[2]]) {
        p->hp = p->max;
    }
}`),
      answers: [['->'], ['p->max', '(*p).max']],
      output: '100',
      variants: [{ from: '{95, 100}', to: '{50, 100}', output: '70' }, { from: '{95, 100}', to: '{110, 150}', output: '130' }],
      hint: 'p는 구조체가 아니라 구조체의 주소입니다. 100이라고 적으면 최대 체력이 다른 영웅은 어떻게 될까요?',
      explain: '포인터에서 멤버로 갈 때는 ->를 씁니다. p->hp는 (*p).hp와 같습니다. 최대 체력도 받은 구조체에 들어 있으므로 p->max와 견줍니다. 숫자 100과 견주면 최대가 150인 영웅은 110에서 20을 회복했을 뿐인데 150이 됩니다.',
    },
    {
      id: 'C-1006', form: 'bug', level: '입문', title: '끝나지 않은 말',
      ask: '"kim 80"을 바랐는데 컴파일되지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`struct Student s = {"kim", 80};
printf("%s %d\n", s.name, s.score);`, raw`struct Student {
    char name[20];
    int score;
}`),
      lines: [6],
      output: 'kim 80',
      actual: { error: "expected ';' after struct" },
      fixed: program(raw`struct Student s = {"kim", 80};
printf("%s %d\n", s.name, s.score);`, student),
      hint: '함수의 닫는 중괄호와 구조체의 닫는 중괄호는 뒤에 오는 것이 다릅니다.',
      explain: "구조체의 모양을 알리는 말은 하나의 문장이므로 }; 로 끝나야 합니다. 닫는 중괄호와 ; 사이에 변수 이름을 적을 수도 있어서 컴파일러는 끝을 스스로 정하지 못합니다. 오류 글의 expected ';' after struct가 그 뜻입니다.",
    },
    {
      id: 'C-1007', form: 'bug', level: '중급', title: '오르지 않는 점수',
      ask: '모두에게 5점을 더해 "85 100"을 바랐는데 점수가 그대로입니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`struct Student list[2] = {{"kim", 80}, {"lee", 95}};
for (int i = 0; i < 2; i++) {
    raise(list[i]);
}
printf("%d %d\n", list[0].score, list[1].score);`, student + '\n\n' + raw`struct Student raise(struct Student s) {
    s.score += 5;
    return s;
}`),
      lines: [16],
      output: '85 100',
      actual: { output: '80 95' },
      fixed: program(raw`struct Student list[2] = {{"kim", 80}, {"lee", 95}};
for (int i = 0; i < 2; i++) {
    list[i] = raise(list[i]);
}
printf("%d %d\n", list[0].score, list[1].score);`, student + '\n\n' + raw`struct Student raise(struct Student s) {
    s.score += 5;
    return s;
}`),
      hint: 'raise는 바꾼 구조체를 돌려줍니다. 돌려받은 값은 어디로 갔나요?',
      explain: 'raise는 복사본의 점수를 올려 돌려주는데, 부른 쪽에서 받지 않아 버려집니다. list[i] = raise(list[i]);로 돌려받은 구조체를 제자리에 넣습니다. 주소를 받아 직접 바꾸는 함수로 만드는 방법도 있지만 함수와 부르는 줄을 모두 고쳐야 합니다.',
    },
    {
      id: 'C-1008', form: 'write', level: '입문', title: '직사각형의 넓이',
      ask: '멤버가 `width`와 `height`인 구조체 `struct Rect`와, 그것을 받아 **넓이**를 돌려주는 함수 `area`를 만드세요. 읽고 부르고 출력하는 줄은 적혀 있습니다.',
      starter: starter('C-1008', '직사각형의 넓이', raw`struct Rect r;
scanf("%d %d", &r.width, &r.height);
printf("%d\n", area(r));`, '// 여기에 struct Rect와 area 함수를 작성하세요.'),
      solution: program(raw`struct Rect r;
scanf("%d %d", &r.width, &r.height);
printf("%d\n", area(r));`, raw`struct Rect {
    int width;
    int height;
};

int area(struct Rect r) {
    return r.width * r.height;
}`),
      tests: [{ input: '3 4\n', output: '12' }, { input: '10 10\n', output: '100' }, { input: '1 250\n', output: '250' }, { input: '0 7\n', output: '0' }],
      hint: '구조체의 모양을 먼저 적고 그 아래에 함수를 적습니다. 구조체의 마지막 글자는 무엇인가요?',
      explain: '함수가 struct Rect를 알아야 하므로 구조체를 먼저 적습니다. 바꾸지 않고 읽기만 하므로 복사본을 받아도 됩니다. 두 수를 하나로 묶으면 area(가로, 세로)처럼 순서를 헷갈릴 일이 없습니다.',
    },
    {
      id: 'C-1009', form: 'write', level: '기초', title: '일등은 누구',
      ask: '학생 n명의 이름과 점수를 읽는 코드가 있습니다. **점수가 가장 높은 학생의 이름과 점수**를 출력하세요. 점수가 같으면 먼저 입력한 학생입니다. n은 1 이상 50 이하입니다.',
      starter: starter('C-1009', '일등은 누구', readAll + '\n// 여기에 코드를 작성하세요.', student),
      solution: program(readAll + '\n' + raw`int best = 0;
for (int i = 1; i < n; i++) {
    if (list[i].score > list[best].score) {
        best = i;
    }
}
printf("%s %d\n", list[best].name, list[best].score);`, student),
      tests: [{ input: '3\nkim 80\nlee 95\npark 60\n', output: 'lee 95' }, { input: '3\nchoi 70\njung 90\nhan 90\n', output: 'jung 90' }, { input: '1\nsolo 0\n', output: 'solo 0' }, { input: '4\na -5\nb -2\nc -9\nd -2\n', output: 'b -2' }],
      hint: '가장 높은 점수만 기억하면 이름을 모릅니다. 무엇을 기억해 두면 둘 다 알 수 있을까요?',
      explain: '가장 높은 학생의 **번호**를 기억하면 이름과 점수를 모두 꺼낼 수 있습니다. 0번부터 시작해 더 클 때만 바꾸므로 같은 점수에서는 먼저 온 학생이 남고, 점수가 모두 음수여도 맞습니다. struct Student best = list[0];처럼 학생을 통째로 복사해 두어도 됩니다.',
    },
    {
      id: 'C-1010', form: 'write', level: '중급', title: '점수가 높은 순서로',
      ask: '학생 n명을 읽어 **점수가 높은 순서로** 이름을 한 줄에 하나씩 출력하세요. 점수가 같으면 먼저 입력한 학생이 앞입니다. n은 1 이상 50 이하입니다.',
      starter: starter('C-1010', '점수가 높은 순서로', readAll + '\n// 여기에 코드를 작성하세요.', student),
      solution: program(readAll + '\n' + raw`for (int i = 1; i < n; i++) {
    struct Student now = list[i];
    int j = i - 1;
    while (j >= 0 && list[j].score < now.score) {
        list[j + 1] = list[j];
        j--;
    }
    list[j + 1] = now;
}
for (int i = 0; i < n; i++) {
    printf("%s\n", list[i].name);
}`, student),
      tests: [{ input: '3\nkim 80\nlee 95\npark 60\n', output: 'lee\nkim\npark' }, { input: '4\na 70\nb 90\nc 70\nd 90\n', output: 'b\nd\na\nc' }, { input: '1\nsolo 5\n', output: 'solo' }, { input: '5\nv 1\nw 2\nx 3\ny 4\nz 5\n', output: 'z\ny\nx\nw\nv' }, { input: '3\na 50\nb 50\nc 60\n', output: 'c\na\nb' }],
      hint: '구조체는 =로 통째로 옮길 수 있습니다. 같은 점수의 순서를 지키려면 더 클 때만 자리를 바꿔야 합니다.',
      explain: '구조체 하나를 옮기면 이름과 점수가 함께 움직입니다. 삽입 정렬은 뒤의 학생을 자기보다 낮은 점수 앞까지만 옮기므로 같은 점수의 순서가 지켜집니다. 가장 큰 것을 골라 앞과 맞바꾸는 방법은 멀리 떨어진 두 칸을 바꾸면서 같은 점수의 순서를 뒤집을 수 있습니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
