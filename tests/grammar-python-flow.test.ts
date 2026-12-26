import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
const read = 'n = int(input())\n';
checkAnswers({
  조건문: [
    ['PY-0404', ['if', 'else'], false], ['PY-0404', ['elif', 'elif n < 0'], true],
    ['PY-0405', ['and', '>='], false], ['PY-0405', ['or', '>'], false], ['PY-0405', ['or not', '<'], true],
    ['PY-0408', 's = int(input())\nif s > 90:\n    print("A")\nelif s > 80:\n    print("B")\nelif s > 70:\n    print("C")\nelse:\n    print("F")', false],
    ['PY-0408', 's = int(input())\nif s >= 70:\n    print("C")\nelif s >= 80:\n    print("B")\nelif s >= 90:\n    print("A")\nelse:\n    print("F")', false],
    ['PY-0408', 's = int(input())\nprint("A" if s >= 90 else "B" if s >= 80 else "C" if s >= 70 else "F")', true],
    ['PY-0409', 'y = int(input())\nprint("윤년" if y % 4 == 0 else "평년")', false], ['PY-0409', 'y = int(input())\nprint("윤년" if y % 4 == 0 and y % 100 != 0 else "평년")', false],
    ['PY-0409', 'y = int(input())\nif y % 400 == 0:\n    print("윤년")\nelif y % 100 == 0:\n    print("평년")\nelif y % 4 == 0:\n    print("윤년")\nelse:\n    print("평년")', true],
    ['PY-0410', 'm = int(input())\nif m <= 30:\n    print(0)\nelse:\n    print(min(20000, (m - 30) // 10 * 500))', false], ['PY-0410', 'm = int(input())\nif m <= 30:\n    print(0)\nelse:\n    print(((m - 30) // 10 + 1) * 500)', false],
    ['PY-0410', 'm = int(input())\nfee = max(0, -(-(m - 30) // 10)) * 500\nprint(min(fee, 20000))', true],
  ],
  반복문: [
    ['PY-0504', ['1', 'n'], false], ['PY-0504', ['1', '6'], false], ['PY-0504', ['n, 0', '-1'], true],
    ['PY-0505', ['>', '-='], false], ['PY-0505', ['>', '= 0 *'], false],
    ['PY-0508', 'd = int(input())\nfor i in range(9):\n    print(f"{d} x {i} = {d * i}")', false], ['PY-0508', 'd = int(input())\ni = 1\nwhile i < 10:\n    print(d, "x", i, "=", d * i)\n    i += 1', true],
    ['PY-0509', read + 'for _ in range(n):\n    c = t = 0\n    x = int(input())\n    if x % 2 == 0:\n        c += 1\n        t += x\nprint(c, t)', false], ['PY-0509', read + 'c = t = 0\nfor _ in range(n):\n    x = int(input())\n    if x % 2:\n        continue\n    c, t = c + 1, t + x\nprint(c, t)', true],
    ['PY-0510', read + 'for i in range(2, n):\n    if n % i == 0:\n        print("소수 아님")\n        break\n    else:\n        print("소수")\n        break', false],
    ['PY-0510', read + 'p = True\nfor i in range(2, n):\n    if n % i == 0:\n        p = False\nprint("소수" if p else "소수 아님")', false],
    ['PY-0510', read + 'c = 0\nfor i in range(1, n + 1):\n    if n % i == 0:\n        c += 1\nprint("소수" if c == 2 else "소수 아님")', true],
  ],
  문자열: [
    ['PY-0604', ['0', '2'], false], ['PY-0604', ['1', '-1'], false], ['PY-0604', [':1', '-1:'], true],
    ['PY-0605', ['strip', '::-1'], false], ['PY-0605', ['lower', ':'], false], ['PY-0605', ['swapcase().lower', '::-1'], true],
    ['PY-0608', 't = input()\nc = input()\nprint(t.lower().count(c))', false], ['PY-0608', 't = input().upper()\nc = input().upper()\nn = 0\nfor x in t:\n    if x == c:\n        n += 1\nprint(n)', true],
    ['PY-0609', 't = input()\nr = ""\nfor c in t:\n    if c.isdigit():\n        r += c\nprint(int(r))', false], ['PY-0609', 't = input()\ns = 0\nfor c in t:\n    if c in "0123456789":\n        s += int(c)\nprint(s)', true],
    ['PY-0610', 't = input()\nr = ""\nfor c in t:\n    if c not in r:\n        r += c + str(t.count(c))\nprint(r)', false],
    ['PY-0610', 't = input()\nr = ""\nn = 1\nfor i in range(1, len(t)):\n    if t[i] == t[i - 1]:\n        n += 1\n    else:\n        r += t[i - 1] + str(n)\n        n = 1\nprint(r)', false],
    ['PY-0610', 't = input()\nr = ""\ni = 0\nwhile i < len(t):\n    j = i\n    while j < len(t) and t[j] == t[i]:\n        j += 1\n    r += f"{t[i]}{j - i}"\n    i = j\nprint(r)', true],
  ],
});
