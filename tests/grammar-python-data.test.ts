import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
const nums = 'n = list(map(int, input().split()))\n', two = nums + 'k = int(input())\n', sets = 'a = input().split()\nb = input().split()\n', words = 'w = input().split()\n';
const time = '\n\nhour, minute = map(int, input().split(":"))\nplus = int(input())\nhour, minute = add_time(hour, minute, plus)\nprint(f"{hour}:{minute:02d}")';
const gap = '\n\na, b = map(int, input().split())\nprint(gap(a, b))';
checkAnswers({
  '리스트와 튜플': [
    ['PY-0704', ['sum', '3 or'], false], ['PY-0704', ['sum', 'max'], false],
    ['PY-0705', ['len', '0'], false], ['PY-0705', ['len', 'i - 1'], false], ['PY-0705', ['sum', 'best'], false],
    ['PY-0708', nums + 'print(n[::-1])', false], ['PY-0708', nums + 'n.reverse()\nprint(*n)', true], ['PY-0708', nums + 'n.sort(reverse=True)\nprint(*n)', false],
    ['PY-0709', nums + 'print(sum(sorted(n)[1:-1]))', true], ['PY-0709', nums + 't = 0\nfor x in n:\n    if x != max(n) and x != min(n):\n        t += x\nprint(t)', false],
    ['PY-0710', two + 'print(*(n[-k:] + n[:-k]))', false], ['PY-0710', two + 'for _ in range(k):\n    n.insert(0, n.pop())\nprint(*n)', true], ['PY-0710', two + 'k %= len(n)\nprint(*(n[k:] + n[:k]))', false],
  ],
  '딕셔너리와 집합': [
    ['PY-0804', ['len', 'list'], false], ['PY-0804', ['len', 'dict.fromkeys'], true],
    ['PY-0805', ['get', '1'], false], ['PY-0805', ['setdefault', '0'], true],
    ['PY-0808', 'd = {"apple": "사과", "tree": "나무", "rain": "비"}\nprint(d.get(input(), "모르는 낱말"))', false], ['PY-0808', 'd = {"apple": "사과", "tree": "나무", "rain": "비"}\nw = input().lower()\nif w in d:\n    print(d[w])\nelse:\n    print("모르는 낱말")', true],
    ['PY-0809', sets + 'c = sorted(set(a) & set(b))\nprint(*c if c else ["없음"])', false], ['PY-0809', 'a = list(map(int, input().split()))\nb = list(map(int, input().split()))\nc = []\nfor x in sorted(a):\n    if x in b and x not in c:\n        c.append(x)\nprint(*c if c else ["없음"])', true],
    ['PY-0809', 'a = list(map(int, input().split()))\nb = list(map(int, input().split()))\nc = []\nfor x in sorted(a):\n    if x in b:\n        c.append(x)\nprint(*c if c else ["없음"])', false],
    ['PY-0810', words + 'b = max(w, key=w.count)\nprint(b, w.count(b))', false], ['PY-0810', words + 'b = max(sorted(w), key=w.count)\nprint(b, w.count(b))', true], ['PY-0810', words + 'c = {}\nfor x in w:\n    c[x] = c.get(x, 0) + 1\nb = ""\nfor x in sorted(c):\n    if b == "" or c[x] >= c[b]:\n        b = x\nprint(b, c[b])', false],
  ],
  '함수와 변수의 범위': [
    ['PY-0904', ['def', 'print'], false], ['PY-0904', ['def', 'return height * width * 0 +'], true],
    ['PY-0905', ['mark', 'mark'], false], ['PY-0905', ['mark="?"', 'mark'], false], ['PY-0905', ['*, mark="!"', 'mark'], true],
    ['PY-0908', 'def gap(a, b):\n    return b - a' + gap, false], ['PY-0908', 'def gap(a, b):\n    print(abs(a - b))' + gap, false], ['PY-0908', 'def gap(a, b):\n    return abs(a - b)' + gap, true],
    ['PY-0909', 'def gcd(a, b):\n    n = min(a, b)\n    while a % n or b % n:\n        n -= 1\n    return n\n\na, b = map(int, input().split())\ng = gcd(a, b)\nprint(g, a * b // g)', true], ['PY-0909', 'def gcd(a, b):\n    for n in range(2, min(a, b) + 1):\n        if a % n == 0 and b % n == 0:\n            return n\n    return 1\n\na, b = map(int, input().split())\ng = gcd(a, b)\nprint(g, a * b // g)', false],
    ['PY-0909', 'def gcd(a, b):\n    return b if a % b == 0 else gcd(b, a % b)\n\na, b = map(int, input().split())\ng = gcd(a, b)\nprint(g, a * b / g)', false],
    ['PY-0910', 'def add_time(h, m, p):\n    m += p\n    if m >= 60:\n        h += 1\n        m -= 60\n    return h, m' + time, false], ['PY-0910', 'def add_time(h, m, p):\n    m += p\n    return h + m // 60, m % 60' + time, false], ['PY-0910', 'def add_time(h, m, p):\n    m += p\n    while m >= 60:\n        m -= 60\n        h = (h + 1) % 24\n    return h, m' + time, true],
  ],
});
