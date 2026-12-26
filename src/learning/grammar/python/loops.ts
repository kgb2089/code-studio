import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '정해진 만큼 되풀이하는 for',
      text: ['`for i in range(3):`은 i를 0, 1, 2로 바꾸며 들여쓴 줄을 세 번 실행합니다. `range()`는 **끝의 수를 포함하지 않습니다**.',
        '`range(시작, 끝)`은 시작부터, `range(시작, 끝, 간격)`은 간격만큼 건너뜁니다. 간격이 음수면 거꾸로 내려갑니다. 횟수만 필요하면 이름 대신 `_`를 씁니다.'],
      code: `for i in range(3):
    print(i, end=" ")
print()
for i in range(2, 6):
    print(i, end=" ")
print()
for i in range(10, 0, -3):
    print(i, end=" ")
print()`,
      output: '0 1 2\n2 3 4 5\n10 7 4 1',
    },
    {
      title: '모으고 세기',
      text: ['합을 구하려면 반복하기 **전에** 0으로 시작하는 변수를 만들고, 돌 때마다 더합니다. 개수를 셀 때는 1을 더합니다.',
        '시작하는 줄을 반복 안에 두면 돌 때마다 처음으로 되돌아갑니다.'],
      code: `total = 0
count = 0
for i in range(1, 11):
    if i % 3 == 0:
        total += i
        count += 1
print(total, count)`,
      output: '18 3',
    },
    {
      title: '조건이 참인 동안 while',
      text: ['`while 조건:`은 조건이 참인 동안 되풀이합니다. 몇 번 돌지 미리 모를 때 씁니다.',
        '반복 안에서 조건에 쓰는 값이 바뀌어야 끝납니다. 바꾸는 줄을 빠뜨리면 끝나지 않으며, 앱에서는 시간 제한이 지나면 멈춥니다.'],
      code: `money = 1000
years = 0
while money < 2000:
    money = money * 3 // 2
    years += 1
print(years, money)`,
      output: '2 2250',
    },
    {
      title: '그만두기와 건너뛰기',
      text: ['`break`는 반복을 바로 끝냅니다. `continue`는 이번 차례의 남은 줄만 건너뛰고 다음 차례로 갑니다.',
        '둘 다 자신을 감싼 가장 가까운 반복 하나에만 적용됩니다.'],
      code: `for i in range(1, 10):
    if i % 2 == 0:
        continue
    if i > 6:
        break
    print(i)
print("끝")`,
      output: '1\n3\n5\n끝',
    },
    {
      title: '반복 안의 반복',
      text: ['바깥 반복이 한 번 돌 때마다 안쪽 반복이 처음부터 끝까지 돕니다. 줄과 칸이 있는 모양을 만들 때 씁니다.',
        '안쪽에서는 `end=""`로 옆에 이어 적고, 안쪽이 끝나면 `print()`로 줄을 바꿉니다.'],
      code: `for row in range(1, 4):
    for col in range(row):
        print("*", end="")
    print()`,
      output: '*\n**\n***',
    },
  ],
  mistakes: [
    { wrong: 'for i in range(1, 5):   # 5까지?', why: 'range의 끝은 포함하지 않아 1부터 4까지입니다. 5까지 돌리려면 range(1, 6)으로 적습니다.' },
    { wrong: 'while n > 0:\n    print(n)', why: 'n을 바꾸는 줄이 없어 끝나지 않습니다. 반복 안에서 n -= 1처럼 조건에 쓰는 값을 바꾸세요.' },
    { wrong: 'for i in 5:', why: '수 하나는 되풀이할 수 없어 TypeError가 납니다. range(5)로 적습니다.' },
  ],
  questions: [
    {
      id: 'PY-0501', form: 'output', level: '입문', title: 'range의 끝',
      ask: '실행하면 무엇이 출력될까요? 반복이 끝난 뒤의 i도 생각해 보세요.',
      code: `for i in range(2, 5):
    print(i, end=" ")
print()
print(i)`,
      output: '2 3 4\n4',
      hint: 'range(2, 5)에 5가 들어가나요? 마지막에 i에 붙은 값은 무엇일까요?',
      explain: 'range(2, 5)는 2, 3, 4입니다. 끝의 수 5는 들어가지 않습니다. 반복이 끝나도 i는 마지막으로 붙은 4를 그대로 가지고 있어 다음 줄에 4가 나옵니다.',
    },
    {
      id: 'PY-0502', form: 'output', level: '기초', title: '건너뛰는 수와 멈추는 수',
      ask: '줄마다 하나씩, 출력되는 순서대로 적어 보세요.',
      code: `for i in range(1, 8):
    if i == 3:
        continue
    if i == 6:
        break
    print(i)
print("끝")`,
      output: '1\n2\n4\n5\n끝',
      hint: '3에서는 이번 차례만 건너뛰고, 6에서는 반복 전체를 그만둡니다.',
      explain: 'i가 3이면 continue가 print를 건너뛰고 다음 차례 4로 갑니다. i가 6이면 break가 반복을 끝내므로 6과 7은 출력되지 않습니다. "끝"은 반복 밖에 있어 한 번 출력됩니다.',
    },
    {
      id: 'PY-0503', form: 'output', level: '중급', title: '1이 될 때까지',
      ask: 'n이 바뀌는 과정을 차례로 적으면서 몇 번 도는지 세어 보세요.',
      code: `n = 37
steps = 0
while n > 1:
    if n % 2 == 0:
        n //= 2
    else:
        n -= 1
    steps += 1
print(n, steps)`,
      output: '1 7',
      hint: '37은 홀수라 1을 뺍니다. 화살표로 이어 적으면서 화살표의 수를 세어 보세요.',
      explain: '37 → 36 → 18 → 9 → 8 → 4 → 2 → 1로 바뀌므로 일곱 번 돕니다. 조건은 한 차례가 끝날 때마다 다시 살펴보고, n이 1이 되면 1 > 1이 거짓이라 끝납니다.',
    },
    {
      id: 'PY-0504', form: 'blank', level: '입문', title: '1부터 n까지의 합',
      ask: '1부터 n까지 모두 더하도록 빈칸을 채우세요.',
      code: `n = 5
total = 0
for i in range([[1]], [[2]]):
    total += i
print(total)`,
      answers: [['1', '0'], ['n + 1', '1 + n']],
      output: '15',
      variants: [{ from: 'n = 5', to: 'n = 1', output: '1' }, { from: 'n = 5', to: 'n = 10', output: '55' }],
      hint: 'range의 끝은 포함하지 않습니다. n까지 더하려면 끝을 얼마로 적어야 할까요?',
      explain: 'range(1, n + 1)은 1부터 n까지입니다. 끝을 n으로 적으면 n이 빠져 10이 됩니다. 0을 더해도 합은 같으므로 0에서 시작해도 맞습니다. 6이라고 적으면 n이 5일 때만 맞습니다.',
    },
    {
      id: 'PY-0505', form: 'blank', level: '기초', title: '몇 자리든 자릿수의 합',
      ask: '자릿수가 몇 개든 각 자리 숫자를 모두 더하도록 빈칸을 채우세요.',
      code: `n = 472
total = 0
while n [[1]] 0:
    total += n % 10
    n [[2]] 10
print(total)`,
      answers: [['>', '!='], ['//=']],
      output: '13',
      variants: [{ from: '472', to: '9', output: '9' }, { from: '472', to: '10203', output: '6' }],
      hint: '일의 자리를 더한 뒤에는 그 자리를 지워야 합니다. 모두 지우면 n은 얼마가 될까요?',
      explain: 'n % 10으로 일의 자리를 더하고 n //= 10으로 그 자리를 지웁니다. 남은 자리가 없으면 0이 되어 끝납니다. 자릿수를 미리 알 수 없으므로 for보다 while이 어울립니다.',
    },
    {
      id: 'PY-0506', form: 'bug', level: '입문', title: '사라진 카운트다운',
      ask: '5, 4, 3, 2, 1을 한 줄씩 출력한 뒤 "출발"이 나와야 합니다. 고쳐야 할 줄을 고르세요.',
      code: `for i in range(5, 0):
    print(i)
print("출발")`,
      lines: [1],
      output: '5\n4\n3\n2\n1\n출발',
      actual: { output: '출발' },
      fixed: `for i in range(5, 0, -1):
    print(i)
print("출발")`,
      hint: 'range는 따로 정하지 않으면 1씩 커집니다. 5에서 시작해 1씩 커지면 0에 닿을까요?',
      explain: '간격을 적지 않으면 1씩 커지므로 5에서 0으로 갈 수 없어 한 번도 돌지 않습니다. 간격 -1을 적으면 5, 4, 3, 2, 1로 내려가고 0은 포함하지 않습니다. 오류가 나지 않아 놓치기 쉽습니다.',
    },
    {
      id: 'PY-0507', form: 'bug', level: '기초', title: '모두 영하인 날',
      ask: '첫 줄에 날의 수, 그 뒤에 하루 기온이 한 줄씩 들어옵니다. 기온은 -100부터 100까지입니다. 가장 높은 기온 -2를 바랐습니다. 고쳐야 할 줄을 고르세요.',
      code: `n = int(input())
largest = 0
for _ in range(n):
    x = int(input())
    if x > largest:
        largest = x
print(largest)`,
      input: '3\n-5\n-2\n-9\n',
      lines: [2],
      output: '-2',
      actual: { output: '0' },
      fixed: `n = int(input())
largest = -100
for _ in range(n):
    x = int(input())
    if x > largest:
        largest = x
print(largest)`,
      hint: '출력된 0은 입력에 없는 수입니다. 어디에서 나왔을까요?',
      explain: '0에서 시작하면 모든 기온이 0보다 낮을 때 largest가 한 번도 바뀌지 않습니다. 나올 수 있는 가장 작은 값에서 시작해야 합니다. 범위를 모를 때는 첫 번째 값을 먼저 읽어 그 값에서 시작합니다.',
    },
    {
      id: 'PY-0508', form: 'write', level: '입문', title: '구구단 한 단',
      ask: '2부터 9까지의 수가 들어옵니다. 그 단을 `3 x 1 = 3`처럼 1부터 9까지 아홉 줄로 출력하세요.',
      starter: `# PY-0508 · 구구단 한 단
dan = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `dan = int(input())
for i in range(1, 10):
    print(f"{dan} x {i} = {dan * i}")
`,
      tests: ['3', '7', '2', '9'].map(dan => ({ input: dan + '\n', output: Array.from({ length: 9 }, (_, i) => `${dan} x ${i + 1} = ${Number(dan) * (i + 1)}`).join('\n') })),
      hint: '1부터 9까지 도는 range의 끝은 얼마일까요?',
      explain: 'range(1, 10)이 1부터 9까지입니다. 바뀌는 것은 곱하는 수 i와 결과뿐이므로 나머지는 f-문자열에 그대로 적습니다. print를 아홉 번 적는 것과 결과는 같지만, 반복을 쓰면 99까지도 한 글자만 바꾸면 됩니다.',
    },
    {
      id: 'PY-0509', form: 'write', level: '기초', title: '짝수만 모으기',
      ask: '첫 줄에 개수 n, 그 뒤 n줄에 정수가 하나씩 들어옵니다. 짝수의 **개수**와 **합**을 한 칸 띄워 출력하세요. 짝수가 없으면 `0 0`입니다.',
      starter: `# PY-0509 · 짝수만 모으기
n = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `n = int(input())
count = 0
total = 0
for _ in range(n):
    x = int(input())
    if x % 2 == 0:
        count += 1
        total += x
print(count, total)
`,
      tests: [{ input: '4\n3\n4\n7\n6\n', output: '2 10' }, { input: '2\n1\n5\n', output: '0 0' }, { input: '3\n0\n-2\n-3\n', output: '2 -2' }, { input: '1\n8\n', output: '1 8' }, { input: '0\n', output: '0 0' }],
      hint: '세는 변수와 더하는 변수를 반복하기 전에 만드세요. 입력은 반복 안에서 한 줄씩 읽습니다.',
      explain: '반복 안에서 한 줄씩 읽고 짝수일 때만 개수와 합을 함께 바꿉니다. 0과 음수도 2로 나눈 나머지가 0이면 짝수입니다. 두 변수를 반복 안에서 0으로 만들면 마지막 수만 남습니다.',
    },
    {
      id: 'PY-0510', form: 'write', level: '중급', title: '소수인지 알아보기',
      ask: '1부터 1000000까지의 정수가 들어옵니다. **1과 자신으로만 나누어떨어지는 2 이상의 수**이면 `소수`, 아니면 `소수 아님`을 출력하세요.',
      starter: `# PY-0510 · 소수인지 알아보기
n = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `n = int(input())
prime = n >= 2
i = 2
while i * i <= n:
    if n % i == 0:
        prime = False
        break
    i += 1
print("소수" if prime else "소수 아님")
`,
      tests: [{ input: '7\n', output: '소수' }, { input: '9\n', output: '소수 아님' }, { input: '1\n', output: '소수 아님' }, { input: '2\n', output: '소수' }, { input: '4\n', output: '소수 아님' }, { input: '999983\n', output: '소수' }, { input: '994009\n', output: '소수 아님' }],
      hint: '2부터 차례로 나누어 보다가 나누어떨어지는 수를 하나라도 찾으면 결과가 정해집니다. 1은 따로 살펴보세요.',
      explain: '일단 소수라고 두고, 나누어떨어지는 수를 찾으면 아니라고 바꿉니다. 반복 안의 else에서 바로 소수라고 정하면 3으로 나누어 보기도 전에 끝나 9를 놓칩니다. n이 a × b라면 둘 중 하나는 제곱해도 n을 넘지 않으므로 i * i <= n까지만 보면 됩니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
