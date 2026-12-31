import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '자료를 담는 틀',
      text: ['클래스는 함께 다니는 자료와 기능을 묶은 틀이고, 틀로 만든 하나하나를 **객체**라고 합니다. 어느 클래스에서 만들었는지 밝힐 때는 그 클래스의 **인스턴스**라고 부릅니다. 초코는 Dog 클래스의 인스턴스입니다. `Dog("초코")`처럼 부르면 객체가 만들어집니다.',
        '만들어질 때 `__init__`이 저절로 실행됩니다. 첫 번째로 받는 `self`는 **지금 만드는 그 객체**입니다. `self.name = name`은 객체마다 따로 갖는 값을 정합니다.'],
      code: `class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

a = Dog("초코", 3)
b = Dog("보리", 5)
a.age += 1
print(a.name, a.age)
print(b.name, b.age)`,
      output: '초코 4\n보리 5',
    },
    {
      title: '객체가 할 수 있는 일',
      text: ['클래스 안의 함수를 **메서드**라고 합니다. `account.deposit(500)`으로 부르면 점 앞의 객체가 `self`로 들어갑니다. 그래서 만들 때는 `self`를 꼭 적고, 부를 때는 적지 않습니다.',
        '메서드 안에서 객체의 값을 쓰거나 바꾸려면 언제나 `self.`을 붙입니다.'],
      code: `class Account:
    def __init__(self):
        self.balance = 0

    def deposit(self, amount):
        self.balance += amount
        return self.balance

mine = Account()
yours = Account()
mine.deposit(500)
print(mine.deposit(300))
print(yours.balance)`,
      output: '800\n0',
    },
    {
      title: '보기 좋게 출력하기',
      text: ['객체를 그대로 출력하면 알아보기 어려운 글이 나옵니다. `__str__` 메서드가 돌려준 글자가 `print()`에 쓰입니다.',
        '출력하는 것이 아니라 글자를 **돌려주어야** 합니다.'],
      code: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def __str__(self):
        return f"{self.title} ({self.pages}쪽)"

print(Book("별", 120))
print([str(b) for b in [Book("달", 80), Book("해", 95)]])`,
      output: "별 (120쪽)\n['달 (80쪽)', '해 (95쪽)']",
    },
    {
      title: '물려받아 넓히기',
      text: ['`class Cat(Animal):`은 Animal의 모든 것을 물려받습니다. 같은 이름의 메서드를 다시 적으면 **새로 적은 것**을 씁니다.',
        '`super().__init__(name)`처럼 `super()`를 쓰면 물려준 쪽의 메서드를 불러 필요한 것만 덧붙일 수 있습니다.'],
      code: `class Animal:
    def __init__(self, name):
        self.name = name

    def sound(self):
        return "..."

    def introduce(self):
        return f"{self.name}: {self.sound()}"

class Cat(Animal):
    def sound(self):
        return "야옹"

print(Animal("돌").introduce())
print(Cat("나비").introduce())`,
      output: '돌: ...\n나비: 야옹',
    },
  ],
  mistakes: [
    { wrong: 'def deposit(amount):', why: '첫 자리에 self가 없으면 부를 때 TypeError가 납니다. 점 앞의 객체가 첫 번째 값으로 들어오기 때문입니다.' },
    { wrong: 'def rename(self, name):\n    name = name', why: '객체의 값이 아니라 지역 변수만 바꿉니다. self.name = name으로 적어야 객체에 남습니다.' },
    { wrong: 'dog = Dog', why: '괄호가 없으면 객체를 만들지 않고 클래스에 이름을 하나 더 붙입니다. Dog("초코")처럼 부르세요.' },
  ],
  questions: [
    {
      id: 'PY-1201', form: 'output', level: '입문', title: '이름을 바꾼 강아지',
      ask: '실행하면 무엇이 출력될까요?',
      code: `class Dog:
    def __init__(self, name):
        self.name = name

a = Dog("초코")
b = Dog("보리")
a.name = "콩"
print(a.name, b.name)`,
      output: '콩 보리',
      hint: '객체는 두 개입니다. a의 이름을 바꾸면 b의 이름도 바뀔까요?',
      explain: 'Dog()를 두 번 불러 객체가 두 개 생겼고, name은 객체마다 따로 있습니다. a의 name만 "콩"으로 바꾸었으므로 b는 "보리" 그대로입니다.',
    },
    {
      id: 'PY-1202', form: 'output', level: '기초', title: '이름은 셋, 객체는 둘',
      ask: '객체가 몇 개 만들어지는지 먼저 세어 보세요.',
      code: `class Counter:
    def __init__(self):
        self.n = 0

    def up(self):
        self.n += 1
        return self.n

a = Counter()
b = a
c = Counter()
a.up()
b.up()
print(c.up())
print(a.n, b.n, c.n)`,
      output: '1\n2 2 1',
      hint: 'b = a는 새 객체를 만드나요? 리스트에서 본 것과 같습니다.',
      explain: 'Counter()를 부른 것은 두 번이므로 객체는 두 개이고, a와 b는 같은 객체입니다. a.up()과 b.up()이 같은 n을 올려 2가 됩니다. c는 따로라서 한 번 올린 1입니다.',
    },
    {
      id: 'PY-1203', form: 'output', level: '중급', title: '누구의 sound일까',
      ask: 'introduce는 Animal에만 적혀 있습니다. 그 안의 `self.sound()`가 누구의 것인지 생각하세요.',
      code: `class Animal:
    def __init__(self, name):
        self.name = name

    def sound(self):
        return "조용"

    def introduce(self):
        return f"{self.name}: {self.sound()}"

class Cat(Animal):
    def sound(self):
        return "야옹"

class Kitten(Cat):
    def sound(self):
        return super().sound() + "!"

for animal in [Animal("돌"), Cat("나비"), Kitten("콩")]:
    print(animal.introduce())`,
      output: '돌: 조용\n나비: 야옹\n콩: 야옹!',
      hint: 'self는 점 앞에 있던 객체입니다. Kitten의 super()는 바로 위의 누구인가요?',
      explain: 'introduce를 물려받아 쓰더라도 self는 부른 객체이므로, 그 객체의 클래스에서 새로 적은 sound를 찾습니다. Cat은 "야옹"입니다. Kitten은 super()로 Cat의 sound를 불러 "!"를 덧붙입니다.',
    },
    {
      id: 'PY-1204', form: 'blank', level: '입문', title: '좌표를 담는 틀',
      ask: '객체를 만들 때 x와 y를 담도록 빈칸을 채우세요.',
      code: `class Point:
    def [[1]](self, x, y):
        self.x = x
        [[2]].y = y

p = Point(3, 4)
print(p.x, p.y)`,
      answers: [['__init__'], ['self']],
      output: '3 4',
      variants: [{ from: 'Point(3, 4)', to: 'Point(0, 9)', output: '0 9' }],
      hint: '만들어질 때 저절로 실행되는 메서드의 이름은 밑줄이 앞뒤로 두 개씩입니다.',
      explain: 'Point(3, 4)를 부르면 __init__이 실행되고, 3과 4는 self 다음의 x와 y로 들어갑니다. self.y로 적어야 객체에 남습니다. 그냥 y = y로 적으면 메서드가 끝날 때 사라집니다.',
    },
    {
      id: 'PY-1205', form: 'blank', level: '기초', title: '출력하면 보이는 글',
      ask: '객체를 `print()`에 넣으면 제목과 쪽수가 보이도록 빈칸을 채우세요.',
      code: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def [[1]](self):
        [[2]] f"{self.title} ({self.pages}쪽)"

print(Book("별", 120))`,
      answers: [['__str__', '__repr__'], ['return']],
      output: '별 (120쪽)',
      variants: [{ from: 'Book("별", 120)', to: 'Book("바다", 7)', output: '바다 (7쪽)' }],
      hint: '글자로 바꾸는 str()과 이름이 닮은 메서드입니다. 그 안에서는 출력하지 않습니다.',
      explain: 'print()는 객체를 글자로 바꾸려고 __str__을 부르고, 돌려받은 글자를 출력합니다. return 대신 print를 쓰면 돌려줄 글자가 없어 TypeError가 납니다.',
    },
    {
      id: 'PY-1206', form: 'bug', level: '입문', title: '받을 자리가 없어요',
      ask: '"거실 켜짐"을 바랐는데 오류가 납니다. 고쳐야 할 줄을 고르세요.',
      code: `class Light:
    def turn_on(room):
        print(room, "켜짐")

light = Light()
light.turn_on("거실")`,
      lines: [2],
      output: '거실 켜짐',
      actual: { error: 'TypeError: Light.turn_on() takes 1 positional argument but 2 were given' },
      fixed: `class Light:
    def turn_on(self, room):
        print(room, "켜짐")

light = Light()
light.turn_on("거실")`,
      hint: '값은 하나만 넣었는데 두 개를 받았다고 합니다. 나머지 하나는 무엇일까요?',
      explain: 'light.turn_on("거실")은 점 앞의 light와 "거실" 두 개를 넣습니다. 메서드의 첫 자리에 self가 없으면 받을 자리가 하나 모자랍니다. 오류 글의 수가 내가 넣은 수보다 하나 많으면 self를 빠뜨렸는지 확인하세요.',
    },
    {
      id: 'PY-1207', form: 'bug', level: '중급', title: '남의 가방에 든 책',
      ask: 'a의 가방에만 책을 넣었는데 b의 가방에도 들어 있습니다. `1 0`을 바랐습니다. 고쳐야 할 줄을 고르세요.',
      code: `class Bag:
    items = []

    def add(self, item):
        self.items.append(item)

a = Bag()
b = Bag()
a.add("책")
print(len(a.items), len(b.items))`,
      lines: [2, 5],
      output: '1 0',
      actual: { output: '1 1' },
      fixed: `class Bag:
    def __init__(self): self.items = []

    def add(self, item):
        self.items.append(item)

a = Bag()
b = Bag()
a.add("책")
print(len(a.items), len(b.items))`,
      hint: 'items = []는 객체를 만들 때마다 실행될까요, 클래스를 만들 때 한 번만 실행될까요?',
      explain: '클래스 바로 아래에 적은 items는 모든 객체가 함께 쓰는 리스트 하나입니다. __init__ 안에서 self.items = []로 만들어야 가방마다 따로 생깁니다. 5번째 줄에서 self.items = self.items + [item]으로 새 리스트를 만들어 담아도 됩니다. 어느 줄을 골라도 맞지만 2번째 줄을 고치는 편이 뜻이 분명합니다.',
    },
    {
      id: 'PY-1208', form: 'write', level: '입문', title: '직사각형',
      ask: '가로와 세로를 받는 클래스 `Rectangle`을 만드세요. `area()`는 넓이를, `perimeter()`는 둘레를 **돌려줍니다**. 만들고 출력하는 줄은 적혀 있습니다.',
      starter: `# PY-1208 · 직사각형
# 여기에 Rectangle 클래스를 작성하세요.


width, height = map(int, input().split())
box = Rectangle(width, height)
print(box.area(), box.perimeter())
`,
      solution: `class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

    def perimeter(self):
        return (self.width + self.height) * 2


width, height = map(int, input().split())
box = Rectangle(width, height)
print(box.area(), box.perimeter())
`,
      tests: [{ input: '3 4\n', output: '12 14' }, { input: '5 5\n', output: '25 20' }, { input: '1 100\n', output: '100 202' }, { input: '7 2\n', output: '14 18' }],
      hint: '받은 두 값을 객체에 담아 두어야 나중에 메서드에서 쓸 수 있습니다.',
      explain: '__init__에서 self에 담아 두면 area와 perimeter가 self.width와 self.height로 꺼내 씁니다. 메서드는 받을 값이 없어도 self를 적습니다. 바깥의 width를 바로 써도 여기서는 답이 나오지만, 사각형을 두 개 만들면 틀립니다.',
    },
    {
      id: 'PY-1209', form: 'write', level: '기초', title: '용돈 통장',
      ask: '클래스 `Account`를 만드세요. 잔액 `balance`는 0에서 시작합니다. `deposit(amount)`는 넣고, `withdraw(amount)`는 뺍니다. 잔액이 모자라면 `withdraw`는 **아무것도 바꾸지 않고** `False`를, 뺐으면 `True`를 돌려줍니다. 명령을 읽는 줄은 적혀 있습니다.',
      starter: `# PY-1209 · 용돈 통장
# 여기에 Account 클래스를 작성하세요.


account = Account()
for _ in range(int(input())):
    command, amount = input().split()
    if command == "입금":
        account.deposit(int(amount))
    elif not account.withdraw(int(amount)):
        print("잔액 부족")
print(account.balance)
`,
      solution: `class Account:
    def __init__(self):
        self.balance = 0

    def deposit(self, amount):
        self.balance += amount

    def withdraw(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True


account = Account()
for _ in range(int(input())):
    command, amount = input().split()
    if command == "입금":
        account.deposit(int(amount))
    elif not account.withdraw(int(amount)):
        print("잔액 부족")
print(account.balance)
`,
      tests: [{ input: '3\n입금 1000\n출금 300\n출금 200\n', output: '500' }, { input: '2\n입금 100\n출금 300\n', output: '잔액 부족\n100' }, { input: '2\n입금 500\n출금 500\n', output: '0' }, { input: '1\n출금 1\n', output: '잔액 부족\n0' }, { input: '4\n입금 10\n출금 20\n입금 15\n출금 20\n', output: '잔액 부족\n5' }],
      hint: '빼기 전에 먼저 살펴보세요. 잔액과 똑같은 금액은 뺄 수 있을까요?',
      explain: '모자라는지를 먼저 살펴 False를 돌려주면 잔액이 바뀌지 않습니다. 잔액과 같은 금액은 뺄 수 있으므로 amount > self.balance로 견줍니다. 마지막에 return True를 빠뜨리면 None이 돌아가는데, None은 거짓으로 보아 뺀 뒤에도 "잔액 부족"이 나옵니다.',
    },
    {
      id: 'PY-1210', form: 'write', level: '중급', title: '회원 등급별 요금',
      ask: '적혀 있는 `Member`를 물려받아 두 클래스를 만드세요. `Silver`는 **10% 할인**한 값, `Gold`는 **Silver의 값에서 1000원을 더 뺀** 값을 `price(won)`으로 돌려줍니다. Gold의 값은 0보다 작아지지 않습니다. 금액은 10의 배수입니다.',
      starter: `# PY-1210 · 회원 등급별 요금
class Member:
    def __init__(self, name):
        self.name = name

    def price(self, won):
        return won

    def receipt(self, won):
        return f"{self.name} {self.price(won)}원"


# 여기에 Silver와 Gold 클래스를 작성하세요.


kinds = {"일반": Member, "실버": Silver, "골드": Gold}
kind, name, won = input().split()
print(kinds[kind](name).receipt(int(won)))
`,
      solution: `class Member:
    def __init__(self, name):
        self.name = name

    def price(self, won):
        return won

    def receipt(self, won):
        return f"{self.name} {self.price(won)}원"


class Silver(Member):
    def price(self, won):
        return won * 9 // 10


class Gold(Silver):
    def price(self, won):
        return max(0, super().price(won) - 1000)


kinds = {"일반": Member, "실버": Silver, "골드": Gold}
kind, name, won = input().split()
print(kinds[kind](name).receipt(int(won)))
`,
      tests: [{ input: '실버 민지 10000\n', output: '민지 9000원' }, { input: '골드 하린 10000\n', output: '하린 8000원' }, { input: '일반 서준 10000\n', output: '서준 10000원' }, { input: '골드 지우 1000\n', output: '지우 0원' }, { input: '실버 도윤 10\n', output: '도윤 9원' }, { input: '골드 유나 1120\n', output: '유나 8원' }],
      hint: 'receipt는 다시 적지 않아도 됩니다. Gold가 Silver를 물려받으면 이미 할인된 값을 불러올 수 있습니다.',
      explain: 'price만 다시 적으면 물려받은 receipt가 객체에 맞는 price를 씁니다. Gold는 super().price(won)으로 Silver의 값을 구한 뒤 1000원을 더 뺍니다. 할인율이 바뀌어도 Silver 한 곳만 고치면 됩니다. won * 0.9로 구하면 9000.0처럼 소수가 되므로 정수로 계산합니다.',
    },
    {
      id: 'PY-1211', form: 'output', level: '중급', title: '클래스와 인스턴스 가려내기',
      ask: '클래스는 하나이고 인스턴스는 몇 개인지 세어 보세요. `isinstance`는 어느 클래스의 인스턴스인지 알려 줍니다.',
      code: `class Seat:
    used = 0

    def __init__(self, no):
        self.no = no
        self.who = "빈자리"

    def sit(self, who):
        self.who = who
        Seat.used += 1

left = Seat(3)
right = Seat(4)
right.sit("하늘")
print(left.no, left.who, Seat.used)
print(isinstance(right, Seat), isinstance(Seat, Seat))`,
      output: '3 빈자리 1\nTrue False',
      hint: 'used 앞에는 self가 아니라 Seat가 붙어 있습니다. 마지막 줄의 둘째 값은 틀 자신을 물어본 것입니다.',
      explain: 'Seat는 클래스이고 left와 right는 인스턴스입니다. no와 who는 인스턴스마다 따로 있어 right에 앉아도 left는 빈자리입니다. used는 클래스에 하나뿐이라 어느 인스턴스로 sit을 불러도 함께 늘어납니다. 클래스인 Seat 자신은 Seat의 인스턴스가 아니므로 마지막은 False입니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
