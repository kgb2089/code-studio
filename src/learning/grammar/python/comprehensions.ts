import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '한 줄로 만드는 새 리스트',
      text: ['`[식 for 이름 in 묶음]`은 값을 하나씩 꺼내 **식의 결과를 모은 새 리스트**입니다. 빈 리스트에 `append()`를 되풀이하던 코드를 한 줄로 적은 것입니다.',
        '맨 앞이 담을 값이고, 그 뒤는 보통의 `for`와 같은 순서로 읽습니다. 원래 묶음은 바뀌지 않습니다.'],
      code: `nums = [1, 2, 3]
doubled = []
for n in nums:
    doubled.append(n * 2)
print(doubled)
print([n * 2 for n in nums])
print([ch + "!" for ch in "가나"])`,
      output: "[2, 4, 6]\n[2, 4, 6]\n['가!', '나!']",
    },
    {
      title: '고르기와 바꾸기',
      text: ['뒤에 `if`를 붙이면 조건에 맞는 값만 담습니다. 개수가 줄어듭니다.',
        '값마다 다르게 바꾸려면 **앞에** `A if 조건 else B`를 적습니다. 이때는 개수가 그대로입니다. 두 자리의 `if`는 하는 일이 다릅니다.'],
      code: `nums = [3, -1, 5, -2]
print([n for n in nums if n > 0])
print([n if n > 0 else 0 for n in nums])`,
      output: '[3, 5]\n[3, 0, 5, 0]',
    },
    {
      title: '딕셔너리와 집합도 한 줄로',
      text: ['중괄호 안에 `키: 값`을 적으면 딕셔너리, 값만 적으면 집합이 됩니다.',
        '합이나 개수만 필요하면 괄호를 겹치지 않고 `sum(식 for ...)`처럼 바로 넣을 수 있습니다.'],
      code: `words = ["bee", "ant", "tiger"]
print({w: len(w) for w in words})
print(sorted({len(w) for w in words}))
print(sum(len(w) for w in words))`,
      output: "{'bee': 3, 'ant': 3, 'tiger': 5}\n[3, 5]\n11",
    },
    {
      title: '줄과 칸이 있는 리스트',
      text: ['`[[0] * 3 for _ in range(2)]`는 세 칸짜리 줄을 **줄마다 새로** 만들어 두 줄을 담습니다.',
        '`for`를 두 번 적으면 바깥 반복을 앞에, 안쪽 반복을 뒤에 적습니다. 줄 안에 줄을 만들 때는 안쪽 대괄호를 먼저 읽으면 쉽습니다.'],
      code: `board = [[0] * 3 for _ in range(2)]
board[0][1] = 7
print(board)
print([x for row in board for x in row])
print([[r * 10 + c for c in range(3)] for r in range(2)])`,
      output: '[[0, 7, 0], [0, 0, 0]]\n[0, 7, 0, 0, 0, 0]\n[[0, 1, 2], [10, 11, 12]]',
    },
  ],
  mistakes: [
    { wrong: '[n if n > 0 for n in nums]', why: '앞에 적는 if에는 else가 꼭 필요해 SyntaxError가 납니다. 고르려면 뒤에 [n for n in nums if n > 0]으로 적습니다.' },
    { wrong: 'board = [[0] * 3] * 2', why: '같은 줄 하나를 두 번 가리킵니다. 한 칸만 고쳐도 두 줄이 함께 바뀝니다. [[0] * 3 for _ in range(2)]로 줄마다 새로 만드세요.' },
    { wrong: '[print(n) for n in nums]', why: '출력은 되지만 None만 담긴 리스트가 생깁니다. 할 일을 되풀이할 때는 보통의 for를 쓰세요.' },
  ],
  questions: [
    {
      id: 'PY-1001', form: 'output', level: '입문', title: '제곱하고 고르고',
      ask: '실행하면 무엇이 출력될까요?',
      code: `nums = [1, 2, 3, 4]
print([n * n for n in nums])
print([n for n in nums if n % 2 == 1])
print(nums)`,
      output: '[1, 4, 9, 16]\n[1, 3]\n[1, 2, 3, 4]',
      hint: '맨 앞의 식이 담기는 값입니다. 뒤의 if는 담을지 말지만 정합니다.',
      explain: '첫 줄은 값마다 제곱해 네 개를 담습니다. 둘째 줄은 홀수만 골라 그대로 담으므로 개수가 줄어듭니다. 컴프리헨션은 새 리스트를 만들 뿐 nums를 바꾸지 않습니다.',
    },
    {
      id: 'PY-1002', form: 'output', level: '기초', title: '낱말로 만든 묶음들',
      ask: '대괄호와 중괄호를 구분해서 적어 보세요.',
      code: `words = ["bear", "ant", "tiger"]
print([w[0].upper() for w in words])
print({w: len(w) for w in words if len(w) > 3})
print(sum(1 for w in words if "t" in w))`,
      output: "['B', 'A', 'T']\n{'bear': 4, 'tiger': 5}\n2",
      hint: '둘째 줄은 키와 값의 짝입니다. 세 글자인 낱말은 들어가나요?',
      explain: '첫 줄은 첫 글자를 큰 글자로 바꾼 리스트입니다. 둘째 줄은 길이가 3보다 큰 낱말만 골라 낱말을 키로, 길이를 값으로 담습니다. 마지막 줄은 t가 든 낱말마다 1을 더하므로 ant와 tiger 두 개입니다.',
    },
    {
      id: 'PY-1003', form: 'output', level: '중급', title: '줄과 칸을 훑기',
      ask: '실행하면 무엇이 출력될까요?',
      code: `grid = [[1, 2, 3], [4, 5, 6]]
print([x for row in grid for x in row if x % 2 == 0])
print([row[1] for row in grid])
print([sum(row) for row in grid])
print([[row[c] for row in grid] for c in range(2)])`,
      output: '[2, 4, 6]\n[2, 5]\n[6, 15]\n[[1, 4], [2, 5]]',
      hint: '마지막 줄은 안쪽 대괄호부터 읽으세요. c가 0일 때 줄마다 몇 번 칸을 꺼내나요?',
      explain: '첫 줄은 줄마다 칸을 꺼내 짝수만 한 리스트에 모읍니다. 둘째 줄은 줄마다 1번 칸, 셋째 줄은 줄마다의 합입니다. 마지막 줄은 c번 칸을 줄마다 모은 리스트를 c가 0과 1일 때 만들므로 세로줄 두 개가 됩니다.',
    },
    {
      id: 'PY-1004', form: 'blank', level: '입문', title: '모두에게 님 붙이기',
      ask: '이름마다 뒤에 "님"을 붙인 새 리스트가 되도록 빈칸을 채우세요.',
      code: `names = ["민지", "하린"]
print([name + "님" [[1]] name [[2]] names])`,
      answers: [['for'], ['in']],
      output: "['민지님', '하린님']",
      variants: [{ from: '["민지", "하린"]', to: '["서준"]', output: "['서준님']" }],
      hint: '보통의 반복에서 이름을 하나씩 꺼내던 줄을 떠올려 보세요. 콜론만 없습니다.',
      explain: '담을 값 name + "님"을 먼저 적고, 뒤에 for name in names를 그대로 붙입니다. 보통의 for와 순서가 같고 콜론과 들여쓰기만 없습니다.',
    },
    {
      id: 'PY-1005', form: 'blank', level: '기초', title: '음수는 0으로',
      ask: '음수만 0으로 바꾸고 **개수는 그대로** 두도록 빈칸을 채우세요.',
      code: `nums = [3, -1, 5]
print([n [[1]] n > 0 [[2]] 0 for n in nums])`,
      answers: [['if'], ['else']],
      output: '[3, 0, 5]',
      variants: [{ from: '[3, -1, 5]', to: '[-2, 4, -9, 1]', output: '[0, 4, 0, 1]' }],
      hint: '조건문에서 배운 "한 줄로 고르기"를 담을 값의 자리에 넣습니다.',
      explain: 'n if n > 0 else 0이 하나의 값이고, 그 값을 nums의 개수만큼 담습니다. 뒤에 if를 붙이면 음수가 빠져 개수가 줄어듭니다. 바꾸기는 앞에, 고르기는 뒤에 적는다고 기억하세요.',
    },
    {
      id: 'PY-1006', form: 'bug', level: '입문', title: '읽은 수를 더하려면',
      ask: '한 줄로 들어온 수의 합 8을 바랐는데 오류가 납니다. 고쳐야 할 줄을 고르세요.',
      code: `print("합 구하기")
nums = [n for n in input().split()]
total = sum(nums)
print(total)`,
      input: '3 5\n',
      lines: [2],
      output: '합 구하기\n8',
      actual: { error: "TypeError: unsupported operand type(s) for +: 'int' and 'str'" },
      fixed: `print("합 구하기")
nums = [int(n) for n in input().split()]
total = sum(nums)
print(total)`,
      hint: 'split()으로 나눈 조각은 수인가요, 글자인가요? 담기 전에 바꿀 수 있습니다.',
      explain: 'split()의 조각은 모두 글자라서 그대로 담으면 sum()이 0과 글자를 더하다가 TypeError가 납니다. 담을 값의 자리에 int(n)을 적으면 수로 바꿔 담습니다. list(map(int, input().split()))과 같은 일을 합니다.',
    },
    {
      id: 'PY-1007', form: 'bug', level: '중급', title: '한 칸만 바꿨는데',
      ask: '첫 줄의 가운데 칸만 7로 바꾸려는데 두 줄이 모두 바뀝니다. 고쳐야 할 줄을 고르세요.',
      code: `board = [[0] * 3] * 2
board[0][1] = 7
for row in board:
    print(row)`,
      lines: [1],
      output: '[0, 7, 0]\n[0, 0, 0]',
      actual: { output: '[0, 7, 0]\n[0, 7, 0]' },
      fixed: `board = [[0] * 3 for _ in range(2)]
board[0][1] = 7
for row in board:
    print(row)`,
      hint: '리스트에 2를 곱하면 안에 든 줄이 새로 만들어질까요, 같은 줄을 두 번 가리킬까요?',
      explain: '[[0] * 3] * 2는 줄 하나를 만들고 그 줄을 두 번 담습니다. 그래서 어느 쪽으로 고쳐도 같은 줄이 바뀝니다. 컴프리헨션은 돌 때마다 [0] * 3을 새로 만들기 때문에 줄이 따로 있습니다. 안쪽의 [0] * 3은 고칠 수 없는 수를 담으므로 그대로 써도 됩니다.',
    },
    {
      id: 'PY-1008', form: 'write', level: '입문', title: '짝수만 제곱',
      ask: '한 줄에 정수가 들어옵니다. **짝수만** 골라 제곱한 값을 들어온 순서대로 한 줄에 출력하세요. 짝수는 하나 이상 있습니다.',
      starter: `# PY-1008 · 짝수만 제곱
nums = [int(n) for n in input().split()]

# 여기에 코드를 작성하세요.
`,
      solution: `nums = [int(n) for n in input().split()]
print(*[n * n for n in nums if n % 2 == 0])
`,
      tests: [{ input: '1 2 3 4\n', output: '4 16' }, { input: '-2 5 0\n', output: '4 0' }, { input: '6\n', output: '36' }, { input: '10 10 1\n', output: '100 100' }],
      hint: '담을 값은 제곱이고 조건은 짝수입니다. 각각 어느 자리에 적을까요?',
      explain: '담을 값 n * n은 앞에, 고르는 조건은 뒤에 적습니다. 조건은 제곱하기 전의 n을 살펴봅니다. *를 붙여 출력하면 대괄호 없이 빈칸으로 나뉩니다. 보통의 for와 append()로 풀어도 맞습니다.',
    },
    {
      id: 'PY-1009', form: 'write', level: '기초', title: '줄임말 만들기',
      ask: '한 줄에 영어 낱말들이 들어옵니다. **세 글자가 넘는** 낱말의 첫 글자만 큰 글자로 이어 줄임말을 출력하세요. `the portable network graphics`는 `PNG`입니다. 그런 낱말은 하나 이상 있습니다.',
      starter: `# PY-1009 · 줄임말 만들기
words = input().split()

# 여기에 코드를 작성하세요.
`,
      solution: `words = input().split()
print("".join(w[0].upper() for w in words if len(w) > 3))
`,
      tests: [{ input: 'the portable network graphics\n', output: 'PNG' }, { input: 'random access memory\n', output: 'RAM' }, { input: 'do it your self\n', output: 'YS' }, { input: 'Central bus Unit\n', output: 'CU' }, { input: 'code\n', output: 'C' }],
      hint: '고를 조건, 담을 값, 하나로 잇는 일을 차례로 생각해 보세요. 사이에 아무것도 넣지 않고 이으려면요?',
      explain: 'len(w) > 3으로 고르고 w[0].upper()를 담은 뒤 빈 글자로 잇습니다. "세 글자가 넘는"은 네 글자부터라서 the와 bus는 빠집니다. 낱말에 이미 큰 글자가 있어도 upper()는 그대로 둡니다.',
    },
    {
      id: 'PY-1010', form: 'write', level: '중급', title: '표의 줄과 칸 바꾸기',
      ask: '첫 줄에 줄 수 n과 칸 수 m, 그 뒤 n줄에 정수가 m개씩 들어옵니다. **줄과 칸을 바꾼** 표를 m줄로 출력하세요. 원래 표의 첫 세로줄이 첫 줄이 됩니다.',
      starter: `# PY-1010 · 표의 줄과 칸 바꾸기
n, m = map(int, input().split())

# 여기에 코드를 작성하세요.
`,
      solution: `n, m = map(int, input().split())
grid = [list(map(int, input().split())) for _ in range(n)]
for c in range(m):
    print(*[row[c] for row in grid])
`,
      tests: [{ input: '2 3\n1 2 3\n4 5 6\n', output: '1 4\n2 5\n3 6' }, { input: '1 4\n9 8 7 6\n', output: '9\n8\n7\n6' }, { input: '3 1\n5\n0\n-5\n', output: '5 0 -5' }, { input: '2 2\n1 2\n3 4\n', output: '1 3\n2 4' }],
      hint: '먼저 표를 모두 읽어 두세요. 새 표의 첫 줄은 모든 줄에서 몇 번 칸을 모은 것인가요?',
      explain: '표를 모두 읽은 뒤 칸 번호 c마다 줄에서 c번 칸을 모아 출력합니다. 바깥 반복은 칸 수 m만큼 돕니다. n과 m을 바꾸어 쓰면 줄과 칸의 수가 같은 표에서는 맞고 다른 표에서 틀리므로, 크기가 다른 표로 확인하세요.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
