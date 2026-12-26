import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '이름표로 찾는 딕셔너리',
      text: ['딕셔너리는 **키와 값**을 짝지어 담습니다. 번호 대신 키로 찾습니다. `ages["하린"] = 9`는 키가 없으면 새로 넣고, 있으면 값을 바꿉니다.',
        '`in`은 키가 있는지를 살펴봅니다. 값은 살펴보지 않습니다.'],
      code: `ages = {"민지": 15, "서준": 12}
ages["하린"] = 9
ages["민지"] = 16
print(ages["민지"], len(ages))
print("하린" in ages, 9 in ages)`,
      output: '16 3\nTrue False',
    },
    {
      title: '없을 때를 대비하는 get',
      text: ['없는 키를 대괄호로 찾으면 KeyError가 납니다. `get(키)`는 없으면 `None`을, `get(키, 기본값)`은 기본값을 돌려줍니다. 딕셔너리에 새로 넣지는 않습니다.',
        '개수를 셀 때 `counts[x] = counts.get(x, 0) + 1`을 많이 씁니다. 처음 만난 값은 0에서 시작합니다.'],
      code: `counts = {}
for ch in "banana":
    counts[ch] = counts.get(ch, 0) + 1
print(counts)
print(counts.get("z"), counts.get("z", 0))`,
      output: "{'b': 1, 'a': 3, 'n': 2}\nNone 0",
    },
    {
      title: '차례로 꺼내기',
      text: ['`for k in d:`는 키만 꺼냅니다. 키와 값을 함께 꺼내려면 `for k, v in d.items():`로 적습니다. 순서는 넣은 순서입니다.',
        '`del d[키]`나 `d.pop(키)`로 지웁니다. 키 순서로 보고 싶으면 `sorted(d)`를 씁니다.'],
      code: `price = {"펜": 1500, "자": 800}
price["풀"] = 1000
for name, won in price.items():
    print(name, won)
del price["자"]
print(sorted(price))`,
      output: "펜 1500\n자 800\n풀 1000\n['펜', '풀']",
    },
    {
      title: '겹치지 않는 묶음, 집합',
      text: ['집합은 같은 값을 하나만 담습니다. `set(리스트)`로 겹친 값을 없앨 수 있습니다. 순서와 번호가 없으므로 순서대로 보려면 `sorted()`를 씁니다.',
        '`&`는 양쪽에 모두 있는 값, `|`는 어느 쪽에든 있는 값, `-`는 왼쪽에만 있는 값입니다.'],
      code: `a = {1, 2, 3}
b = {3, 4}
a.add(2)
print(len(a))
print(a & b, a - b)
print(sorted(a | b))
print(len(set([5, 5, 7])))`,
      output: '3\n{3} {1, 2}\n[1, 2, 3, 4]\n2',
    },
  ],
  mistakes: [
    { wrong: 'print(ages["지우"])', why: '없는 키를 찾으면 KeyError가 납니다. 없을 수 있으면 ages.get("지우", "없음")으로 찾거나 in으로 먼저 살펴보세요.' },
    { wrong: 'empty = {}   # 빈 집합?', why: '{}는 빈 딕셔너리입니다. 빈 집합은 set()으로 만듭니다.' },
    { wrong: 'd[[1, 2]] = "x"', why: '고칠 수 있는 리스트는 키가 될 수 없어 TypeError가 납니다. 묶음을 키로 쓰려면 튜플 (1, 2)를 씁니다.' },
  ],
  questions: [
    {
      id: 'PY-0801', form: 'output', level: '입문', title: '키로 찾고 바꾸기',
      ask: '실행하면 무엇이 출력될까요?',
      code: `box = {"사과": 3, "배": 5}
box["사과"] = 4
box["감"] = 1
print(len(box), box["사과"])
print("배" in box, 5 in box)`,
      output: '3 4\nTrue False',
      hint: '이미 있는 키에 넣는 것과 없는 키에 넣는 것은 다릅니다. in은 키와 값 중 무엇을 볼까요?',
      explain: '"사과"는 이미 있어 값만 4로 바뀌고 "감"은 새로 들어가 모두 세 짝입니다. in은 키만 살펴보므로 "배"는 있지만 5는 키가 아니라 False입니다. 값을 찾으려면 box.values()에서 살펴봅니다.',
    },
    {
      id: 'PY-0802', form: 'output', level: '기초', title: '없으면 0부터',
      ask: 'get이 돌려주는 값을 따라가면서 출력을 적어 보세요.',
      code: `stock = {"펜": 2}
stock["펜"] = stock.get("펜", 0) + 3
stock["자"] = stock.get("자", 0) + 1
for name, count in stock.items():
    print(name, count)
print(stock.get("풀"))
print(len(stock))`,
      output: '펜 5\n자 1\nNone\n2',
      hint: 'get은 찾기만 합니다. 마지막에 "풀"을 찾은 뒤 stock에는 몇 짝이 있을까요?',
      explain: '"펜"은 2가 있으므로 5가 되고, "자"는 없어 0에서 시작해 1이 됩니다. "풀"은 없고 기본값도 적지 않아 None이 나옵니다. get은 새 키를 넣지 않으므로 개수는 2입니다.',
    },
    {
      id: 'PY-0803', form: 'output', level: '중급', title: '두 집합 견주기',
      ask: '실행하면 무엇이 출력될까요?',
      code: `a = {1, 2, 3, 4}
b = {3, 4, 5}
a.add(3)
print(len(a))
print(sorted(a & b))
print(sorted(a - b), sorted(b - a))
print(len(a | b))`,
      output: '4\n[3, 4]\n[1, 2] [5]\n5',
      hint: '이미 있는 값을 넣으면 어떻게 될까요? 빼기는 왼쪽과 오른쪽을 바꾸면 결과가 달라집니다.',
      explain: '3은 이미 있어 넣어도 그대로 4개입니다. &는 양쪽에 있는 3과 4입니다. a - b는 a에만 있는 1과 2, b - a는 b에만 있는 5입니다. |는 겹친 값을 한 번만 세므로 1부터 5까지 5개입니다. sorted()의 결과는 리스트입니다.',
    },
    {
      id: 'PY-0804', form: 'blank', level: '입문', title: '모두 몇 명',
      ask: '이름이 여러 번 적혀 있어도 한 번만 세어 사람 수가 나오도록 빈칸을 채우세요.',
      code: `names = ["민지", "하린", "민지"]
print([[1]]([[2]](names)))`,
      answers: [['len'], ['set']],
      output: '2',
      variants: [{ from: '["민지", "하린", "민지"]', to: '["가"]', output: '1' }, { from: '["민지", "하린", "민지"]', to: '["가", "나", "다", "다"]', output: '3' }],
      hint: '안쪽에서 겹친 값을 없애고, 바깥에서 개수를 셉니다.',
      explain: 'set()이 겹친 이름을 하나로 만들고 len()이 그 개수를 셉니다. 순서를 바꿔 set(len(names))로 적으면 수 하나를 집합으로 바꾸려다 오류가 납니다. 안쪽 괄호부터 계산합니다.',
    },
    {
      id: 'PY-0805', form: 'blank', level: '기초', title: '표 세기',
      ask: '후보마다 받은 표를 세도록 빈칸을 채우세요.',
      code: `votes = ["A", "B", "A", "C", "A"]
counts = {}
for v in votes:
    counts[v] = counts.[[1]](v, [[2]]) + 1
print(counts["A"], counts["B"])`,
      answers: [['get'], ['0']],
      output: '3 1',
      variants: [{ from: '["A", "B", "A", "C", "A"]', to: '["B", "A", "B"]', output: '1 2' }],
      hint: '처음 나온 후보는 counts에 아직 없습니다. 그때는 얼마에서 시작해야 할까요?',
      explain: 'get(v, 0)은 이미 센 표가 있으면 그 수를, 없으면 0을 돌려줍니다. 1을 더해 다시 넣으면 처음에는 1이 됩니다. counts[v] += 1만 적으면 처음 나온 후보에서 KeyError가 납니다.',
    },
    {
      id: 'PY-0806', form: 'bug', level: '입문', title: '번호가 없는 친구',
      ask: '전화번호가 없으면 "없음"이 나와야 합니다. 고쳐야 할 줄을 고르세요.',
      code: `phone = {"민지": "1234"}
name = "하린"
print(phone[name])`,
      lines: [3],
      output: '없음',
      actual: { error: "KeyError: '하린'" },
      fixed: `phone = {"민지": "1234"}
name = "하린"
print(phone.get(name, "없음"))`,
      hint: '대괄호는 키가 반드시 있을 때 씁니다. 없을 때의 값을 함께 적는 방법이 있습니다.',
      explain: 'KeyError 뒤에는 찾지 못한 키가 적혀 있습니다. get(name, "없음")은 키가 있으면 번호를, 없으면 "없음"을 돌려줍니다. if name in phone으로 먼저 살펴보고 나누어도 됩니다.',
    },
    {
      id: 'PY-0807', form: 'bug', level: '기초', title: '점수 대신 글자가',
      ask: '이름과 점수를 한 줄씩 출력하려는데 엉뚱한 글자가 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: `scores = {"민지": 90, "하린": 80}
for name, score in scores:
    print(name, score)
print("끝")`,
      lines: [2],
      output: '민지 90\n하린 80\n끝',
      actual: { output: '민 지\n하 린\n끝' },
      fixed: `scores = {"민지": 90, "하린": 80}
for name, score in scores.items():
    print(name, score)
print("끝")`,
      hint: '딕셔너리를 그대로 for에 넣으면 무엇이 하나씩 나오나요? 그것을 이름 두 개에 나누어 담았습니다.',
      explain: 'for는 키 "민지"만 꺼내고, 두 이름에 나누어 담으면서 글자를 하나씩 쪼갰습니다. 두 글자 이름이라 우연히 오류가 나지 않았고, 세 글자였다면 ValueError가 났을 것입니다. items()를 쓰면 키와 값의 짝이 나옵니다.',
    },
    {
      id: 'PY-0808', form: 'write', level: '입문', title: '작은 영한사전',
      ask: '낱말 하나가 들어옵니다. 사전에 있으면 뜻을, 없으면 `모르는 낱말`을 출력하세요. **대소문자는 구분하지 않습니다**.',
      starter: `# PY-0808 · 작은 영한사전
words = {"apple": "사과", "tree": "나무", "rain": "비"}
word = input()

# 여기에 코드를 작성하세요.
`,
      solution: `words = {"apple": "사과", "tree": "나무", "rain": "비"}
word = input()
print(words.get(word.lower(), "모르는 낱말"))
`,
      tests: [{ input: 'apple\n', output: '사과' }, { input: 'cloud\n', output: '모르는 낱말' }, { input: 'Rain\n', output: '비' }, { input: 'TREE\n', output: '나무' }, { input: '사과\n', output: '모르는 낱말' }],
      hint: '사전의 키는 모두 작은 글자입니다. 찾기 전에 낱말의 모양을 맞춰 보세요.',
      explain: 'lower()로 모양을 맞춘 뒤 get()에 기본값을 함께 적으면 한 줄로 끝납니다. "사과"로 찾으면 나오지 않는 까닭은 사과가 키가 아니라 값이기 때문입니다.',
    },
    {
      id: 'PY-0809', form: 'write', level: '기초', title: '둘 다 고른 번호',
      ask: '두 줄에 각각 번호들이 빈칸으로 나뉘어 들어옵니다. 양쪽에 **모두** 있는 번호를 작은 것부터 한 번씩만 한 줄에 출력하세요. 하나도 없으면 `없음`을 출력하세요.',
      starter: `# PY-0809 · 둘 다 고른 번호
first = list(map(int, input().split()))
second = list(map(int, input().split()))

# 여기에 코드를 작성하세요.
`,
      solution: `first = list(map(int, input().split()))
second = list(map(int, input().split()))
both = sorted(set(first) & set(second))
if both:
    print(*both)
else:
    print("없음")
`,
      tests: [{ input: '1 2 3\n2 3 4\n', output: '2 3' }, { input: '1 2\n3 4\n', output: '없음' }, { input: '5 5 1\n1 5 5\n', output: '1 5' }, { input: '10 9 2\n2 10\n', output: '2 10' }, { input: '0\n0\n', output: '0' }],
      hint: '집합으로 바꾸면 겹친 번호가 사라지고, 양쪽에 있는 값을 기호 하나로 구할 수 있습니다.',
      explain: '집합의 &로 양쪽에 있는 번호를 구하고 sorted()로 순서를 정합니다. 집합은 순서가 없으므로 정렬하지 않으면 순서를 믿을 수 없습니다. 빈 리스트는 거짓으로 보므로 if both로 하나라도 있는지 알 수 있습니다.',
    },
    {
      id: 'PY-0810', form: 'write', level: '중급', title: '가장 많이 나온 낱말',
      ask: '한 줄에 낱말들이 빈칸으로 나뉘어 들어옵니다. 가장 많이 나온 낱말과 횟수를 `낱말 횟수`로 출력하세요. 횟수가 같으면 **사전 순서로 앞선** 낱말을 고릅니다.',
      starter: `# PY-0810 · 가장 많이 나온 낱말
words = input().split()

# 여기에 코드를 작성하세요.
`,
      solution: `words = input().split()
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
best = ""
for w in sorted(counts):
    if best == "" or counts[w] > counts[best]:
        best = w
print(best, counts[best])
`,
      tests: [{ input: 'red blue red\n', output: 'red 2' }, { input: 'b a c\n', output: 'a 1' }, { input: 'pear fig pear fig kiwi\n', output: 'fig 2' }, { input: 'one\n', output: 'one 1' }, { input: 'z z a a a z z\n', output: 'z 4' }],
      hint: '먼저 모두 세고, 사전 순서로 훑으면서 **더 클 때만** 바꾸면 같은 횟수에서 누가 남을까요?',
      explain: '횟수를 센 뒤 키를 사전 순서로 봅니다. >로 견주면 횟수가 같을 때 먼저 본 낱말이 남으므로 앞선 낱말이 됩니다. >=로 견주면 마지막 낱말이 남습니다. 세는 일과 고르는 일을 나누면 조건을 바꾸기도 쉽습니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
