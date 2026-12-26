import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '코드에 이름 붙이기',
      text: ['`def 이름(받을 값):` 아래에 들여쓴 코드가 함수입니다. 적어 두기만 하면 실행되지 않고, `이름(값)`으로 **부를 때** 실행됩니다.',
        '`return`은 부른 곳으로 값을 돌려줍니다. 돌려받은 값은 변수에 담거나 계산에 바로 쓸 수 있습니다.'],
      code: `def area(width, height):
    return width * height

small = area(2, 3)
print(small)
print(area(4, 5) + 1)`,
      output: '6\n21',
    },
    {
      title: '돌려주기와 출력하기',
      text: ['`print()`는 화면에 보여 줄 뿐 값을 돌려주지 않습니다. `return`이 없는 함수는 `None`을 돌려줍니다.',
        '`return`을 만나면 함수가 **바로 끝납니다**. 남은 줄은 실행하지 않습니다. 이것을 써서 조건에 맞지 않는 경우를 먼저 돌려보낼 수 있습니다.'],
      code: `def hello(name):
    print("안녕,", name)

def sign(n):
    if n < 0:
        return "음수"
    return "0 이상"

result = hello("민지")
print(result)
print(sign(-3), sign(0))`,
      output: '안녕, 민지\nNone\n음수 0 이상',
    },
    {
      title: '기본값과 이름으로 넣기',
      text: ['`def greet(name, mark="!"):`처럼 기본값을 적으면 부를 때 생략할 수 있습니다. 기본값이 있는 것은 뒤에 둡니다.',
        '`greet("민지", mark="?")`처럼 이름을 적어 넣으면 무엇에 넣는 값인지 분명해집니다.'],
      code: `def greet(name, mark="!", times=1):
    return name + mark * times

print(greet("민지"))
print(greet("민지", "?"))
print(greet("민지", times=3))`,
      output: '민지!\n민지?\n민지!!!',
    },
    {
      title: '여러 값 돌려주기',
      text: ['쉼표로 나누어 돌려주면 튜플 하나가 됩니다. 받을 때 이름을 나란히 적으면 풀려 담깁니다.'],
      code: `def divide(a, b):
    return a // b, a % b

q, r = divide(17, 5)
print(q, r)
print(divide(9, 2))`,
      output: '3 2\n(4, 1)',
    },
    {
      title: '변수가 보이는 범위',
      text: ['함수 안에서 `=`으로 만든 이름은 **그 함수 안에서만** 보이는 지역 변수입니다. 부를 때마다 새로 생기고 끝나면 사라집니다. 바깥에 같은 이름이 있어도 다른 변수입니다.',
        '함수 밖의 변수는 안에서 읽을 수 있습니다. 하지만 받은 리스트를 `append()`로 고치면 이름표가 같은 리스트를 가리키므로 바깥에서도 바뀝니다.'],
      code: `x = 1

def change(values):
    x = 100
    values.append(x)

box = []
change(box)
print(x, box)`,
      output: '1 [100]',
    },
  ],
  mistakes: [
    { wrong: 'def add(a, b):\n    print(a + b)', why: '돌려주는 값이 없어 add(1, 2) * 3에서 TypeError가 납니다. 계산에 쓸 값은 return으로 돌려주세요.' },
    { wrong: 'result = area', why: '괄호가 없으면 함수를 부르지 않고 함수 자체에 이름을 붙입니다. area(2, 3)처럼 괄호와 값을 적으세요.' },
    { wrong: 'def add(item, box=[]):', why: '기본값 리스트는 한 번만 만들어져 부를 때마다 함께 씁니다. 앞에서 넣은 값이 남으므로 기본값에는 고칠 수 있는 값을 두지 않습니다.' },
  ],
  questions: [
    {
      id: 'PY-0901', form: 'output', level: '입문', title: '부른 자리에 값 넣기',
      ask: '실행하면 무엇이 출력될까요?',
      code: `def twice(n):
    return n * 2

print(twice(3) + twice(4))
print(twice(twice(5)))`,
      output: '14\n20',
      hint: '함수를 부른 자리에 돌려준 값을 적어 넣어 보세요. 안쪽 괄호부터 계산합니다.',
      explain: 'twice(3)은 6, twice(4)는 8이라 합은 14입니다. twice(twice(5))는 안쪽이 먼저 10을 돌려주고, 그 10을 다시 넣어 20이 됩니다. 돌려받은 값은 보통의 값처럼 쓸 수 있습니다.',
    },
    {
      id: 'PY-0902', form: 'output', level: '기초', title: 'return을 만나면',
      ask: '출력되는 순서대로 적어 보세요. 부르는 줄이 두 군데입니다.',
      code: `def check(n):
    print("시작", n)
    if n < 0:
        return "음수"
    print("계속")

result = check(-1)
print(result)
print(check(2))`,
      output: '시작 -1\n음수\n시작 2\n계속\nNone',
      hint: '-1일 때 "계속"까지 갈까요? 2일 때 이 함수는 무엇을 돌려주나요?',
      explain: 'check(-1)은 "시작 -1"을 출력하고 return에서 바로 끝나 "음수"를 돌려줍니다. check(2)는 끝까지 실행하지만 return을 만나지 않아 None을 돌려줍니다. print(check(2))는 함수가 다 끝난 뒤에 그 None을 출력합니다.',
    },
    {
      id: 'PY-0903', form: 'output', level: '중급', title: '안의 x와 밖의 x',
      ask: 'x가 몇 개인지, items는 누가 고치는지 생각하면서 적어 보세요.',
      code: `x = 1
items = []

def change(values):
    x = 10
    values.append(x)
    x = x + 1
    return x

y = change(items)
print(x, y)
print(items)`,
      output: '1 11\n[10]',
      hint: '함수 안에서 =으로 만든 x는 바깥의 x와 다른 변수입니다. values는 어떤 리스트를 가리키나요?',
      explain: '함수 안의 x는 지역 변수라서 바깥의 x는 1 그대로입니다. 안의 x는 11이 되어 돌려주므로 y는 11입니다. values는 items와 같은 리스트를 가리키므로 append()한 10이 바깥에서도 보입니다. 넣은 뒤에 x가 11이 되어도 리스트의 값은 10입니다.',
    },
    {
      id: 'PY-0904', form: 'blank', level: '입문', title: '넓이를 구하는 함수',
      ask: '함수를 만들고 값을 돌려주도록 빈칸을 채우세요.',
      code: `[[1]] area(width, height):
    [[2]] width * height

print(area(3, 4) + 1)`,
      answers: [['def'], ['return']],
      output: '13',
      variants: [{ from: 'area(3, 4)', to: 'area(2, 5)', output: '11' }],
      hint: '첫 줄은 함수를 만드는 말로 시작합니다. 돌려받은 값에 1을 더하고 있습니다.',
      explain: 'def로 함수를 만들고 return으로 계산한 값을 돌려줍니다. return 대신 print를 쓰면 화면에는 12가 보이지만 돌려받은 값이 None이라 1을 더할 수 없습니다.',
    },
    {
      id: 'PY-0905', form: 'blank', level: '기초', title: '생략할 수 있는 값',
      ask: 'mark를 적지 않으면 `!`를 쓰고, 이름을 적어 다른 기호도 넣을 수 있게 채우세요.',
      code: `def wrap(name, [[1]]):
    return mark + name + mark

print(wrap("민지"))
print(wrap("하린", [[2]]="*"))`,
      answers: [['mark="!"', "mark='!'"], ['mark']],
      output: '!민지!\n*하린*',
      variants: [{ from: 'wrap("민지")', to: 'wrap("서준")', output: '!서준!\n*하린*' }],
      hint: '받을 값의 이름은 함수 안에서 쓰는 이름과 같아야 합니다. 기본값은 등호로 적습니다.',
      explain: 'mark="!"라고 적으면 부를 때 생략할 수 있고, 생략하면 "!"를 씁니다. 부를 때 mark="*"처럼 이름을 적으면 몇 번째 값인지 세지 않아도 됩니다. 두 곳의 이름이 같아야 합니다.',
    },
    {
      id: 'PY-0906', form: 'bug', level: '입문', title: '계산은 했는데 None',
      ask: '평균 85.0을 바랐는데 None이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: `def average(a, b):
    (a + b) / 2

math = 80
print(average(math, 90))`,
      lines: [2],
      output: '85.0',
      actual: { output: 'None' },
      fixed: `def average(a, b):
    return (a + b) / 2

math = 80
print(average(math, 90))`,
      hint: '함수 안에서 구한 값은 부른 곳으로 저절로 돌아가지 않습니다.',
      explain: '2번째 줄은 계산만 하고 결과를 버립니다. return을 붙여야 부른 곳으로 값이 돌아갑니다. return이 없는 함수는 None을 돌려주므로, None이 보이면 return을 빠뜨렸는지부터 확인하세요.',
    },
    {
      id: 'PY-0907', form: 'bug', level: '중급', title: '앞 사람의 물건이',
      ask: '부를 때마다 새 상자를 쓰고 싶은데 둘째 상자에 사과가 들어 있습니다. 고쳐야 할 줄을 고르세요.',
      code: `def add(item, box=[]):
    box.append(item)
    return box

print(add("사과"))
print(add("배"))`,
      lines: [1, 2],
      output: "['사과']\n['배']",
      actual: { output: "['사과']\n['사과', '배']" },
      fixed: `def add(item, box=[]):
    box = box + [item]
    return box

print(add("사과"))
print(add("배"))`,
      hint: '기본값으로 적은 리스트는 언제 만들어질까요? 부를 때마다일까요, 한 번뿐일까요?',
      explain: '기본값은 함수를 만들 때 한 번만 만들어져 부를 때마다 같은 리스트를 씁니다. 2번째 줄에서 append() 대신 box + [item]으로 새 리스트를 만들면 기본값이 바뀌지 않습니다. 1번째 줄의 기본값을 None으로 두고 안에서 새로 만드는 방법도 많이 씁니다. 어느 줄을 골라도 맞습니다.',
    },
    {
      id: 'PY-0908', form: 'write', level: '입문', title: '두 수의 차이',
      ask: '두 수의 차이를 돌려주는 함수 `gap(a, b)`를 만드세요. 어느 쪽이 커도 **0 이상**이어야 합니다. 부르고 출력하는 줄은 적혀 있습니다.',
      starter: `# PY-0908 · 두 수의 차이
# 여기에 gap 함수를 작성하세요.


a, b = map(int, input().split())
print(gap(a, b))
`,
      solution: `def gap(a, b):
    if a > b:
        return a - b
    return b - a


a, b = map(int, input().split())
print(gap(a, b))
`,
      tests: [{ input: '3 10\n', output: '7' }, { input: '10 3\n', output: '7' }, { input: '5 5\n', output: '0' }, { input: '-4 6\n', output: '10' }, { input: '-2 -9\n', output: '7' }],
      hint: '큰 쪽에서 작은 쪽을 빼야 합니다. 화면에 출력하지 말고 값을 돌려주세요.',
      explain: 'a가 크면 a - b를 돌려주고 끝나므로, 아래 줄은 b가 크거나 같을 때만 실행됩니다. 그래서 else가 없어도 됩니다. abs(a - b)로 한 줄에 적을 수도 있습니다. 함수 안에서 print하면 None이 한 번 더 출력됩니다.',
    },
    {
      id: 'PY-0909', form: 'write', level: '기초', title: '최대공약수와 최소공배수',
      ask: '1 이상의 정수 두 개가 들어옵니다. **최대공약수**를 돌려주는 함수 `gcd(a, b)`를 만들고, 최대공약수와 최소공배수를 한 칸 띄워 출력하세요. 최소공배수는 두 수의 곱을 최대공약수로 나눈 값입니다.',
      starter: `# PY-0909 · 최대공약수와 최소공배수
# 여기에 gcd 함수를 작성하세요.


a, b = map(int, input().split())
# 여기에 출력하는 코드를 작성하세요.
`,
      solution: `def gcd(a, b):
    while b:
        a, b = b, a % b
    return a


a, b = map(int, input().split())
g = gcd(a, b)
print(g, a * b // g)
`,
      tests: [{ input: '12 18\n', output: '6 36' }, { input: '7 5\n', output: '1 35' }, { input: '4 16\n', output: '4 16' }, { input: '9 9\n', output: '9 9' }, { input: '1 100\n', output: '1 100' }, { input: '1071 462\n', output: '21 23562' }],
      hint: '작은 수부터 1씩 줄이면서 둘 다 나누어떨어지는 첫 수를 찾아도 됩니다.',
      explain: 'a와 b의 최대공약수는 b와 a % b의 최대공약수와 같습니다. 나머지가 0이 될 때까지 되풀이하면 남은 수가 답입니다. 1씩 줄이며 찾는 방법도 맞습니다. 함수 안에서 a와 b를 바꾸어도 바깥의 a와 b는 그대로라 곱을 구할 수 있습니다.',
    },
    {
      id: 'PY-0910', form: 'write', level: '중급', title: '몇 분 뒤의 시각',
      ask: '첫 줄에 `9:50`처럼 시각이, 둘째 줄에 더할 분이 들어옵니다. 시와 분을 **함께 돌려주는** 함수 `add_time(hour, minute, plus)`를 만드세요. 24시를 넘으면 0시부터 다시 셉니다. 읽고 출력하는 줄은 적혀 있습니다.',
      starter: `# PY-0910 · 몇 분 뒤의 시각
# 여기에 add_time 함수를 작성하세요.


hour, minute = map(int, input().split(":"))
plus = int(input())
hour, minute = add_time(hour, minute, plus)
print(f"{hour}:{minute:02d}")
`,
      solution: `def add_time(hour, minute, plus):
    total = (hour * 60 + minute + plus) % 1440
    return total // 60, total % 60


hour, minute = map(int, input().split(":"))
plus = int(input())
hour, minute = add_time(hour, minute, plus)
print(f"{hour}:{minute:02d}")
`,
      tests: [{ input: '9:50\n75\n', output: '11:05' }, { input: '23:30\n45\n', output: '0:15' }, { input: '0:00\n0\n', output: '0:00' }, { input: '12:00\n1440\n', output: '12:00' }, { input: '22:10\n3000\n', output: '0:10' }],
      hint: '시각을 모두 분으로 바꾸어 더한 뒤 다시 시와 분으로 나누어 보세요. 하루는 몇 분인가요?',
      explain: '모두 분으로 바꾸면 더하기 한 번으로 끝납니다. 하루인 1440으로 나눈 나머지를 구하면 며칠이 지나도 0시부터 다시 셉니다. 쉼표로 나누어 돌려준 두 값은 부른 곳에서 hour와 minute에 풀려 담깁니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
