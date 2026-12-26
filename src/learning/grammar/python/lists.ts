import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '여러 값을 순서대로',
      text: ['리스트는 대괄호 안에 값을 순서대로 담습니다. 번호와 자르기는 문자열과 같고, 문자열과 달리 **한 칸만 고칠 수 있습니다**.',
        '`len()`은 개수, `값 in 리스트`는 들어 있는지를 알려 줍니다.'],
      code: `fruits = ["사과", "배", "감"]
print(fruits[0], fruits[-1], len(fruits))
fruits[1] = "귤"
print(fruits)
print(fruits[1:], "배" in fruits)`,
      output: "사과 감 3\n['사과', '귤', '감']\n['귤', '감'] False",
    },
    {
      title: '넣고 빼기',
      text: ['`append(값)`은 맨 뒤에, `insert(번호, 값)`은 그 자리에 넣습니다. `pop()`은 맨 뒤를, `pop(번호)`는 그 자리를 **꺼내면서 지웁니다**.',
        '`remove(값)`은 처음 만나는 그 값 하나를 지웁니다. 없는 값을 지우면 오류가 납니다.'],
      code: `line = [10, 20]
line.append(30)
line.insert(1, 15)
print(line)
last = line.pop()
print(last, line)
line.remove(15)
print(line)`,
      output: '[10, 15, 20, 30]\n30 [10, 15, 20]\n[10, 20]',
    },
    {
      title: '차례로 보고 정렬하기',
      text: ['`for x in nums:`는 값을 하나씩 꺼냅니다. 번호도 필요하면 `for i, x in enumerate(nums):`로 적습니다. `sum()`, `max()`, `min()`도 바로 쓸 수 있습니다.',
        '`nums.sort()`는 그 리스트를 정렬하고 아무것도 돌려주지 않습니다. `sorted(nums)`는 원래 리스트를 두고 **정렬된 새 리스트를 돌려줍니다**.',
        '`list(map(int, input().split()))`은 한 줄의 정수를 모두 리스트로 읽습니다. `print(*nums)`는 대괄호 없이 빈칸으로 나누어 출력합니다.'],
      code: `nums = list(map(int, input().split()))
for i, x in enumerate(nums):
    print(i, x)
print(sum(nums), max(nums))
print(sorted(nums), nums)
nums.sort(reverse=True)
print(*nums)`,
      input: '5 1 4\n',
      output: '0 5\n1 1\n2 4\n10 5\n[1, 4, 5] [5, 1, 4]\n5 4 1',
    },
    {
      title: '같은 리스트를 가리킬 때',
      text: ['`b = a`는 리스트를 복사하지 않습니다. **같은 리스트에 이름표를 하나 더** 붙입니다. 그래서 한쪽으로 고치면 다른 쪽에서도 보입니다.',
        '따로 쓰려면 `a[:]`나 `a.copy()`로 복사합니다.'],
      code: `a = [1, 2]
b = a
c = a[:]
b.append(3)
print(a, b, c)`,
      output: '[1, 2, 3] [1, 2, 3] [1, 2]',
    },
    {
      title: '고칠 수 없는 묶음, 튜플',
      text: ['튜플은 `(3, 4)`처럼 소괄호로 묶습니다. 만든 뒤에는 고칠 수 없습니다. 좌표나 날짜처럼 함께 다니는 값에 어울립니다.',
        '`x, y = point`처럼 한 번에 풀어 담을 수 있습니다. 리스트 안에 튜플을 담으면 `for`에서 바로 풀 수도 있습니다.'],
      code: `point = (3, 4)
x, y = point
print(x + y, point)
for name, age in [("민지", 15), ("하린", 9)]:
    print(name, age)`,
      output: '7 (3, 4)\n민지 15\n하린 9',
    },
  ],
  mistakes: [
    { wrong: 'nums = nums.sort()', why: 'sort()는 아무것도 돌려주지 않아 nums가 None이 됩니다. nums.sort()만 적거나 nums = sorted(nums)로 적으세요.' },
    { wrong: 'nums[len(nums)] = 9', why: '없는 칸에는 넣을 수 없어 IndexError가 납니다. 뒤에 더하려면 nums.append(9)를 씁니다.' },
    { wrong: 'one = (5)', why: '소괄호만으로는 튜플이 되지 않아 그냥 5입니다. 값이 하나인 튜플은 (5,)처럼 쉼표를 붙입니다.' },
  ],
  questions: [
    {
      id: 'PY-0701', form: 'output', level: '입문', title: '고치고 더한 리스트',
      ask: '실행하면 무엇이 출력될까요? 리스트는 `[1, 2]`처럼 쉼표 뒤에 한 칸을 띄워 적습니다.',
      code: `a = [10, 20, 30]
a[1] = 25
a.append(40)
print(a[-1], len(a))
print(a[1:3])`,
      output: '40 4\n[25, 30]',
      hint: '3번째 줄까지 실행한 뒤의 리스트를 먼저 적어 보세요.',
      explain: '1번 칸을 25로 고치고 뒤에 40을 더하면 [10, 25, 30, 40]입니다. 마지막 값은 40, 개수는 4입니다. a[1:3]은 1번과 2번 칸이라 25와 30이고, 자른 결과도 리스트라서 대괄호와 함께 나옵니다.',
    },
    {
      id: 'PY-0702', form: 'output', level: '기초', title: '이름이 둘인 리스트',
      ask: '리스트가 실제로 몇 개 있는지 생각하면서 적어 보세요.',
      code: `a = [1, 2, 3]
b = a
c = a[:]
b.append(4)
c[0] = 9
print(a)
print(c)
print(len(b))`,
      output: '[1, 2, 3, 4]\n[9, 2, 3]\n4',
      hint: 'a와 b는 같은 리스트의 이름표입니다. c는 어떤가요?',
      explain: 'b = a는 이름표만 하나 더 붙이므로 b에 더한 4가 a에서도 보입니다. c = a[:]는 그때의 값을 새 리스트에 복사한 것이라 c의 첫 칸을 고쳐도 a는 그대로입니다. 리스트는 모두 두 개입니다.',
    },
    {
      id: 'PY-0703', form: 'output', level: '중급', title: '넣고 꺼내고 정렬하고',
      ask: '한 줄씩 queue의 모양을 적으면서 따라가 보세요.',
      code: `queue = [5, 3, 8]
queue.insert(1, 7)
last = queue.pop()
first = queue.pop(0)
queue.sort()
print(first, last, queue)
point = (first, last)
x, y = point
print(point, y - x)`,
      output: '5 8 [3, 7]\n(5, 8) 3',
      hint: 'insert(1, 7)은 1번 자리에 끼워 넣고 뒤의 값을 한 칸씩 밉니다.',
      explain: '7을 끼우면 [5, 7, 3, 8]입니다. pop()이 8을, pop(0)이 5를 꺼내면 [7, 3]이 남고 정렬하면 [3, 7]입니다. 튜플은 소괄호로 출력됩니다. x와 y에는 5와 8이 풀려 담기므로 차이는 3입니다.',
    },
    {
      id: 'PY-0704', form: 'blank', level: '입문', title: '점수의 평균',
      ask: '점수가 몇 개든 평균이 나오도록 빈칸을 채우세요.',
      code: `scores = [80, 90, 70]
print([[1]](scores) / [[2]](scores))`,
      answers: [['sum'], ['len']],
      output: '80.0',
      variants: [{ from: '[80, 90, 70]', to: '[10]', output: '10.0' }, { from: '[80, 90, 70]', to: '[1, 2]', output: '1.5' }],
      hint: '평균은 모두 더한 값을 개수로 나눈 것입니다. 두 가지 모두 리스트를 바로 넣어 구할 수 있습니다.',
      explain: 'sum()은 모두 더한 값을, len()은 개수를 구합니다. 개수를 3이라고 적으면 점수가 늘거나 줄 때마다 코드를 고쳐야 합니다. /로 나누었으므로 결과는 소수입니다.',
    },
    {
      id: 'PY-0705', form: 'blank', level: '기초', title: '가장 큰 값이 있는 자리',
      ask: '가장 큰 값의 **번호**를 best에 남기고, 번호와 값을 출력하도록 빈칸을 채우세요.',
      code: `nums = [3, 9, 4]
best = 0
for i in range(1, [[1]](nums)):
    if nums[i] > nums[[[2]]]:
        best = i
print(best, nums[best])`,
      answers: [['len'], ['best']],
      output: '1 9',
      variants: [{ from: '[3, 9, 4]', to: '[7, 2, 5]', output: '0 7' }, { from: '[3, 9, 4]', to: '[1, 5, 3, 8]', output: '3 8' }],
      hint: '지금까지 찾은 가장 큰 값과 견주어야 합니다. 그 값이 있는 번호는 어디에 적혀 있나요?',
      explain: 'nums[i]가 지금까지의 최댓값 nums[best]보다 크면 번호를 바꿉니다. 0이라고 적으면 언제나 첫 값과 견주게 되어, 첫 값보다 크기만 한 마지막 수의 번호가 남습니다.',
    },
    {
      id: 'PY-0706', form: 'bug', level: '입문', title: '정렬했더니 사라졌어요',
      ask: '`[70, 80, 95]`를 바랐는데 이상한 값이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: `scores = [70, 95, 80]
scores = scores.sort()
print(scores)`,
      lines: [2],
      output: '[70, 80, 95]',
      actual: { output: 'None' },
      fixed: `scores = [70, 95, 80]
scores.sort()
print(scores)`,
      hint: 'sort()가 하는 일과 sort()가 돌려주는 값은 다릅니다.',
      explain: 'sort()는 리스트를 그 자리에서 정렬하고 None을 돌려줍니다. 그 None에 scores라는 이름을 다시 붙여 리스트를 잃었습니다. scores.sort()만 적거나 scores = sorted(scores)로 적으면 됩니다.',
    },
    {
      id: 'PY-0707', form: 'bug', level: '중급', title: '남아 있는 짝수',
      ask: '짝수를 모두 지워 `[5]`만 남기려는데 4가 남습니다. 고쳐야 할 줄을 고르세요.',
      code: `nums = [2, 4, 5, 6]
for n in nums:
    if n % 2 == 0:
        nums.remove(n)
print(nums)`,
      lines: [2],
      output: '[5]',
      actual: { output: '[4, 5]' },
      fixed: `nums = [2, 4, 5, 6]
for n in nums[:]:
    if n % 2 == 0:
        nums.remove(n)
print(nums)`,
      hint: '2를 지우면 4가 0번 칸으로 당겨집니다. 반복은 다음에 몇 번 칸을 볼까요?',
      explain: 'for는 번호를 차례로 옮겨 가며 꺼냅니다. 0번의 2를 지우면 4가 0번으로 당겨지는데 반복은 1번 칸으로 넘어가 4를 건너뜁니다. nums[:]로 복사본을 보면서 원래 리스트에서 지우면 빠짐없이 살펴봅니다. 남길 값만 새 리스트에 모으는 방법도 좋습니다.',
    },
    {
      id: 'PY-0708', form: 'write', level: '입문', title: '거꾸로 한 줄',
      ask: '한 줄에 정수가 빈칸으로 나뉘어 들어옵니다. 순서를 뒤집어 빈칸으로 나누어 한 줄에 출력하세요.',
      starter: `# PY-0708 · 거꾸로 한 줄
nums = list(map(int, input().split()))

# 여기에 코드를 작성하세요.
`,
      solution: `nums = list(map(int, input().split()))
print(*nums[::-1])
`,
      tests: [{ input: '1 2 3\n', output: '3 2 1' }, { input: '10 -5\n', output: '-5 10' }, { input: '7\n', output: '7' }, { input: '4 4 1 9 2\n', output: '2 9 1 4 4' }],
      hint: '문자열을 뒤집던 자르기를 그대로 쓸 수 있습니다. 대괄호 없이 출력하는 방법도 떠올려 보세요.',
      explain: 'nums[::-1]은 뒤집은 새 리스트입니다. print()에 리스트를 그대로 넣으면 대괄호와 쉼표가 함께 나오므로 앞에 *를 붙여 값을 하나씩 풀어 넣습니다. nums.reverse()로 뒤집은 뒤 출력해도 됩니다.',
    },
    {
      id: 'PY-0709', form: 'write', level: '기초', title: '최고점과 최저점은 빼고',
      ask: '한 줄에 심사 점수가 3개 이상 들어옵니다. **가장 높은 점수 하나와 가장 낮은 점수 하나**를 뺀 나머지의 합을 출력하세요. 같은 점수가 여러 개여도 하나씩만 뺍니다.',
      starter: `# PY-0709 · 최고점과 최저점은 빼고
scores = list(map(int, input().split()))

# 여기에 코드를 작성하세요.
`,
      solution: `scores = list(map(int, input().split()))
print(sum(scores) - max(scores) - min(scores))
`,
      tests: [{ input: '7 9 5 8\n', output: '15' }, { input: '9 9 5 5\n', output: '14' }, { input: '6 6 6\n', output: '6' }, { input: '10 0 3\n', output: '3' }, { input: '1 2 3 4 5 6 7\n', output: '20' }],
      hint: '빼야 할 것은 값 두 개뿐입니다. 9점이 두 번 있으면 9점은 몇 번 남아야 할까요?',
      explain: '모두 더한 값에서 최댓값과 최솟값을 한 번씩 빼면 됩니다. 최고점과 같은 점수를 모두 지우면 9 9 5 5에서 아무것도 남지 않습니다. 정렬한 뒤 scores[1:-1]을 더하는 방법도 같은 결과를 냅니다.',
    },
    {
      id: 'PY-0710', form: 'write', level: '중급', title: '오른쪽으로 밀기',
      ask: '첫 줄에 정수들이, 둘째 줄에 0 이상의 정수 k가 들어옵니다. 모든 값을 **오른쪽으로 k칸** 민 결과를 한 줄로 출력하세요. 오른쪽 끝을 넘는 값은 맨 앞으로 옵니다. k는 개수보다 클 수 있습니다.',
      starter: `# PY-0710 · 오른쪽으로 밀기
nums = list(map(int, input().split()))
k = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `nums = list(map(int, input().split()))
k = int(input())
k %= len(nums)
cut = len(nums) - k
print(*(nums[cut:] + nums[:cut]))
`,
      tests: [{ input: '1 2 3 4 5\n2\n', output: '4 5 1 2 3' }, { input: '1 2 3\n0\n', output: '1 2 3' }, { input: '1 2 3\n4\n', output: '3 1 2' }, { input: '8 9\n2\n', output: '8 9' }, { input: '5\n7\n', output: '5' }],
      hint: '세 개짜리를 세 칸 밀면 제자리입니다. 네 칸을 미는 것은 몇 칸을 미는 것과 같을까요?',
      explain: '개수만큼 밀면 제자리로 돌아오므로 k를 개수로 나눈 나머지만 밉니다. 뒤의 k개를 잘라 앞에 붙이면 끝입니다. nums[-k:]로 자르면 k가 0일 때 nums[0:]이 되어 전체가 두 번 나오므로, 자르는 자리를 앞에서 세는 편이 안전합니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
