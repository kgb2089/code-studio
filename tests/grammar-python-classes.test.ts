import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
const nums = 'n = [int(x) for x in input().split()]\n', words = 'w = input().split()\n', size = 'n, m = map(int, input().split())\n', two = 'a = input()\nb = input()\n';
const password = '\n\npassword = input()\ntry:\n    check(password)\nexcept ValueError as error:\n    print("다시:", error)\nelse:\n    print("사용할 수 있습니다")';
const box = '\n\nwidth, height = map(int, input().split())\nbox = Rectangle(width, height)\nprint(box.area(), box.perimeter())';
const bank = '\n\naccount = Account()\nfor _ in range(int(input())):\n    command, amount = input().split()\n    if command == "입금":\n        account.deposit(int(amount))\n    elif not account.withdraw(int(amount)):\n        print("잔액 부족")\nprint(account.balance)';
const account = 'class Account:\n    def __init__(self):\n        self.balance = 0\n    def deposit(self, amount):\n        self.balance += amount\n    def withdraw(self, amount):\n';
const member = 'class Member:\n    def __init__(self, name):\n        self.name = name\n    def price(self, won):\n        return won\n    def receipt(self, won):\n        return f"{self.name} {self.price(won)}원"\n\n';
const pay = '\n\nkinds = {"일반": Member, "실버": Silver, "골드": Gold}\nkind, name, won = input().split()\nprint(kinds[kind](name).receipt(int(won)))';
checkAnswers({
  컴프리헨션: [
    ['PY-1004', ['in', 'for'], false], ['PY-1004', ['for', 'in sorted(names) and'], true],
    ['PY-1005', ['if', 'or'], false], ['PY-1005', ['* (', ') +'], true], ['PY-1005', ['and', 'or'], false],
    ['PY-1008', nums + 'print(*[x * x for x in n])', false], ['PY-1008', nums + 'print([x * x for x in n if x % 2 == 0])', false], ['PY-1008', nums + 'for x in n:\n    if x % 2 == 0:\n        print(x ** 2, end=" ")', true],
    ['PY-1009', words + 'print("".join(x[0].upper() for x in w))', false], ['PY-1009', words + 'print("".join(x[0].upper() for x in w if len(x) >= 3))', false], ['PY-1009', words + 'r = ""\nfor x in w:\n    if len(x) >= 4:\n        r += x[0].upper()\nprint(r)', true],
    ['PY-1010', size + 'g = [input().split() for _ in range(n)]\nfor c in range(n):\n    print(*[r[c] for r in g])', false], ['PY-1010', size + 'g = [input().split() for _ in range(n)]\nfor col in zip(*g):\n    print(*col)', true], ['PY-1010', size + 'for _ in range(n):\n    print(input())', false],
  ],
  '예외 처리': [
    ['PY-1104', ['if True', 'except'], false], ['PY-1104', ['try', 'except TypeError if False else'], true], ['PY-1104', ['try', 'finally'], false],
    ['PY-1105', ['return', 'as'], false], ['PY-1105', ['raise', ','], false], ['PY-1105', ['assert False,', 'as'], false],
    ['PY-1108', 't = input()\nprint(int(t) * 2 if t.isdigit() else "정수가 아닙니다")', false], ['PY-1108', 't = input()\nprint(t * 2)', false], ['PY-1108', 't = input()\ntry:\n    n = int(t)\nexcept ValueError:\n    print("정수가 아닙니다")\nelse:\n    print(n + n)', true],
    ['PY-1109', two + 'try:\n    print(int(a) // int(b))\nexcept Exception:\n    print("정수를 입력하세요")', false], ['PY-1109', two + 'if b == "0":\n    print("0으로 나눌 수 없습니다")\nelse:\n    try:\n        print(int(a) // int(b))\n    except ValueError:\n        print("정수를 입력하세요")', false], ['PY-1109', two + 'try:\n    a, b = int(a), int(b)\nexcept ValueError:\n    print("정수를 입력하세요")\nelse:\n    print(a // b if b else "0으로 나눌 수 없습니다")', true],
    ['PY-1110', 'def check(p):\n    if len(p) < 8:\n        print("다시: 8글자 이상이어야 합니다")\n    elif p.isalpha():\n        print("다시: 숫자가 필요합니다")' + password, false], ['PY-1110', 'def check(p):\n    if p.isalpha():\n        raise ValueError("숫자가 필요합니다")\n    if len(p) < 8:\n        raise ValueError("8글자 이상이어야 합니다")' + password, false],
    ['PY-1110', 'def check(p):\n    if len(p) < 8:\n        raise ValueError("8글자 이상이어야 합니다")\n    n = 0\n    for c in p:\n        if c in "0123456789":\n            n += 1\n    if n == 0:\n        raise ValueError("숫자가 필요합니다")' + password, true],
  ],
  클래스: [
    ['PY-1204', ['init', 'self'], false], ['PY-1204', ['__init__', 'p'], false], ['PY-1204', ['__init__', '(self)'], true],
    ['PY-1205', ['__str__', 'print'], false], ['PY-1205', ['str', 'return'], false], ['PY-1205', ['__format__', 'return'], false],
    ['PY-1208', 'class Rectangle:\n    def __init__(self, w, h):\n        w = w\n        h = h\n    def area(self):\n        return self.w * self.h\n    def perimeter(self):\n        return 2 * (self.w + self.h)' + box, false], ['PY-1208', 'class Rectangle:\n    def __init__(self, w, h):\n        self.sides = (w, h)\n    def area(self):\n        w, h = self.sides\n        return w * h\n    def perimeter(self):\n        return sum(self.sides) * 2' + box, true],
    ['PY-1209', account + '        if amount >= self.balance:\n            return False\n        self.balance -= amount\n        return True' + bank, false], ['PY-1209', account + '        self.balance -= amount\n        return self.balance >= 0' + bank, false], ['PY-1209', account + '        if amount <= self.balance:\n            self.balance -= amount\n            return True' + bank, true],
    ['PY-1210', member + 'class Silver(Member):\n    def price(self, won):\n        return won * 9 // 10\nclass Gold(Member):\n    def price(self, won):\n        return max(0, won - 1000)' + pay, false], ['PY-1210', member + 'class Silver(Member):\n    def price(self, won):\n        return won * 9 // 10\nclass Gold(Silver):\n    def price(self, won):\n        return super().price(won) - 1000' + pay, false],
    ['PY-1210', member + 'class Silver(Member):\n    def price(self, won):\n        return won - won // 10\nclass Gold(Silver):\n    def price(self, won):\n        p = super().price(won) - 1000\n        return p if p > 0 else 0' + pay, true],
  ],
});
