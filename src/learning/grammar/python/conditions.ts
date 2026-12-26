import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: 'if와 들여쓰기',
      text: ['`if` 뒤의 조건이 참일 때만 아래의 **들여쓴 줄**을 실행합니다. 조건 끝에는 콜론 `:`을 붙입니다.',
        '어디까지가 `if`에 속하는지는 들여쓰기로 정합니다. 보통 네 칸을 씁니다. 들여쓰기가 끝난 줄은 조건과 상관없이 실행합니다.'],
      code: `age = 15
if age >= 14:
    print("혼자 볼 수 있어요")
    print("표를 보여 주세요")
if age >= 19:
    print("어른이에요")
print("안내 끝")`,
      output: '혼자 볼 수 있어요\n표를 보여 주세요\n안내 끝',
    },
    {
      title: '여러 경우로 나누기',
      text: ['`elif`는 앞의 조건이 모두 거짓일 때만 살펴봅니다. `else`는 남은 모든 경우입니다. 이어진 `if`·`elif`·`else` 가운데 **하나만** 실행합니다.',
        '위에서부터 차례로 보다가 처음 참인 곳에서 끝나므로, 더 까다로운 조건을 위에 둡니다.'],
      code: `score = 85
if score >= 90:
    print("A")
elif score >= 80:
    print("B")
elif score >= 70:
    print("C")
else:
    print("다시 도전")`,
      output: 'B',
    },
    {
      title: '참으로 보는 값',
      text: ['비교가 아닌 값도 조건이 될 수 있습니다. 숫자 0, 빈 글자 `""`, `None`은 거짓이고 나머지는 대부분 참입니다.',
        '조건이 여러 개라면 `and`와 `or`로 잇습니다. `if` 안에 다시 `if`를 넣을 수도 있지만, 한 줄로 이을 수 있으면 그편이 읽기 쉽습니다.'],
      code: `name = ""
coins = 3
if name:
    print(name)
else:
    print("이름 없음")
if coins and coins < 5:
    print("동전이 조금 있어요")`,
      output: '이름 없음\n동전이 조금 있어요',
    },
    {
      title: '한 줄로 고르기',
      text: ['`A if 조건 else B`는 조건이 참이면 A, 거짓이면 B가 되는 값입니다. 둘 중 하나를 골라 변수에 담을 때 씁니다.',
        '값이 하나 정해지는 간단한 경우에만 쓰고, 할 일이 여러 줄이면 보통의 `if`로 나눕니다.'],
      code: `n = 7
kind = "짝수" if n % 2 == 0 else "홀수"
print(kind)
print("큰 수" if n > 5 else "작은 수")`,
      output: '홀수\n큰 수',
    },
  ],
  mistakes: [
    { wrong: 'if n = 7:', why: '등호 하나는 이름 붙이기입니다. 같은지 물을 때는 n == 7처럼 두 개를 씁니다. 하나만 쓰면 SyntaxError가 납니다.' },
    { wrong: 'if n > 0\n    print(n)', why: '조건 끝에 콜론이 없어 SyntaxError가 납니다. if, elif, else 줄은 모두 콜론으로 끝납니다.' },
    { wrong: 'if n > 0:\nprint(n)', why: 'if 아래에 들여쓴 줄이 없어 IndentationError가 납니다. 실행할 줄을 네 칸 들여쓰세요.' },
  ],
  questions: [
    {
      id: 'PY-0401', form: 'output', level: '입문', title: '들여쓴 줄과 아닌 줄',
      ask: '실행하면 무엇이 출력될까요?',
      code: `temperature = 18
if temperature >= 25:
    print("덥다")
    print("물을 챙기자")
print("나가자")`,
      output: '나가자',
      hint: '조건이 거짓이면 건너뛰는 줄은 몇 줄인가요? 들여쓰기를 보세요.',
      explain: '18은 25보다 작아 조건이 거짓입니다. if에 속한 들여쓴 두 줄을 모두 건너뜁니다. 마지막 줄은 들여쓰지 않았으므로 if와 상관없이 언제나 실행합니다.',
    },
    {
      id: 'PY-0402', form: 'output', level: '기초', title: '먼저 걸린 조건',
      ask: '92점입니다. 무엇이 출력될까요?',
      code: `score = 92
if score >= 60:
    print("통과")
elif score >= 90:
    print("우수")
else:
    print("재시험")
print(score)`,
      output: '통과\n92',
      hint: '위에서부터 살펴보다가 처음 참인 곳에서 멈춥니다. 92는 첫 조건에 맞나요?',
      explain: '92는 60 이상이라 첫 조건에서 바로 걸립니다. 그 뒤의 elif는 살펴보지도 않으므로 "우수"는 어떤 점수에서도 나올 수 없습니다. 우수를 먼저 가려내려면 score >= 90을 맨 위에 두어야 합니다.',
    },
    {
      id: 'PY-0403', form: 'output', level: '중급', title: 'if가 세 번',
      ask: 'if와 elif가 어떻게 이어져 있는지 살피면서 result를 따라가 보세요.',
      code: `n = 12
result = 0
if n % 2 == 0:
    result += 1
if n % 3 == 0:
    result += 10
elif n % 4 == 0:
    result += 100
if result > 10:
    result *= 2
print(result)`,
      output: '22',
      hint: 'if가 새로 나올 때마다 따로 살펴봅니다. elif는 바로 위의 if가 거짓일 때만 살펴봅니다.',
      explain: '12는 2로 나누어떨어져 1을 더하고, 3으로도 나누어떨어져 10을 더해 11이 됩니다. 4로도 나누어떨어지지만 elif라서 살펴보지 않습니다. 11은 10보다 크므로 마지막에 두 배가 되어 22입니다.',
    },
    {
      id: 'PY-0404', form: 'blank', level: '입문', title: '셋 중 하나',
      ask: '양수, 0, 음수 가운데 **하나만** 출력되도록 빈칸을 채우세요.',
      code: `n = -3
if n > 0:
    print("양수")
[[1]] n == 0:
    print("영")
[[2]]:
    print("음수")`,
      answers: [['elif'], ['else']],
      output: '음수',
      variants: [{ from: 'n = -3', to: 'n = 0', output: '영' }, { from: 'n = -3', to: 'n = 5', output: '양수' }],
      hint: '앞의 조건이 거짓일 때만 살펴보는 말과, 남은 모든 경우를 맡는 말이 필요합니다.',
      explain: 'elif는 앞의 조건이 거짓일 때만 살펴보고, else는 앞의 조건이 모두 거짓일 때 실행합니다. 첫 빈칸에 if를 쓰면 5일 때 "양수"를 출력한 뒤 새 if를 다시 살펴 "음수"까지 출력합니다.',
    },
    {
      id: 'PY-0405', form: 'blank', level: '기초', title: '요금을 내지 않는 사람',
      ask: '8살보다 어리거나 65살 이상이면 요금이 0원입니다. 빈칸을 채우세요.',
      code: `age = 7
if age < 8 [[1]] age [[2]] 65:
    price = 0
else:
    price = 1000
print(price)`,
      answers: [['or'], ['>=']],
      output: '0',
      variants: [{ from: 'age = 7', to: 'age = 65', output: '0' }, { from: 'age = 7', to: 'age = 64', output: '1000' }, { from: 'age = 7', to: 'age = 8', output: '1000' }, { from: 'age = 7', to: 'age = 80', output: '0' }],
      hint: '8살보다 어리면서 동시에 65살 이상인 사람이 있을까요?',
      explain: '둘 중 하나만 맞아도 되므로 or를 씁니다. and를 쓰면 두 조건을 함께 만족하는 나이가 없어 아무도 무료가 되지 않습니다. "이상"은 65살을 포함하므로 >=입니다.',
    },
    {
      id: 'PY-0406', form: 'bug', level: '입문', title: '정답인지 묻고 싶은데',
      ask: '7을 입력하면 "정답"이 나와야 하는데 실행되지 않습니다. 고쳐야 할 줄을 고르세요.',
      code: `answer = int(input())
if answer = 7:
    print("정답")
else:
    print("다시")`,
      input: '7\n',
      lines: [2],
      output: '정답',
      actual: { error: 'SyntaxError' },
      fixed: `answer = int(input())
if answer == 7:
    print("정답")
else:
    print("다시")`,
      hint: '등호가 하나일 때와 두 개일 때의 뜻이 다릅니다.',
      explain: '= 하나는 이름을 붙이는 기호라서 조건 자리에 쓸 수 없습니다. 같은지 물을 때는 ==를 씁니다. SyntaxError는 실행을 시작하기도 전에 알려 주는 오류라서 앞 줄도 실행하지 않습니다.',
    },
    {
      id: 'PY-0407', form: 'bug', level: '기초', title: '재고가 있는데',
      ask: '재고가 3개라 "감사합니다"만 나와야 합니다. 고쳐야 할 줄을 고르세요.',
      code: `stock = 3
if stock == 0:
    print("품절입니다")
print("다음에 다시 오세요")
print("감사합니다")`,
      lines: [4],
      output: '감사합니다',
      actual: { output: '다음에 다시 오세요\n감사합니다' },
      fixed: `stock = 3
if stock == 0:
    print("품절입니다")
    print("다음에 다시 오세요")
print("감사합니다")`,
      hint: '품절일 때만 나와야 하는 말은 두 줄입니다. 두 줄 모두 if 안에 있나요?',
      explain: '4번째 줄은 들여쓰지 않아 if에 속하지 않습니다. 재고가 있어도 언제나 실행합니다. 네 칸 들여쓰면 품절일 때만 나옵니다. 오류 없이 결과만 틀리는 실수라서 조건이 거짓인 경우도 꼭 실행해 봐야 합니다.',
    },
    {
      id: 'PY-0408', form: 'write', level: '입문', title: '점수를 등급으로',
      ask: '0부터 100까지의 점수가 들어옵니다. 90점 이상은 `A`, 80점 이상은 `B`, 70점 이상은 `C`, 나머지는 `F`를 출력하세요.',
      starter: `# PY-0408 · 점수를 등급으로
score = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `score = int(input())
if score >= 90:
    print("A")
elif score >= 80:
    print("B")
elif score >= 70:
    print("C")
else:
    print("F")
`,
      tests: [{ input: '95\n', output: 'A' }, { input: '80\n', output: 'B' }, { input: '90\n', output: 'A' }, { input: '79\n', output: 'C' }, { input: '69\n', output: 'F' }, { input: '0\n', output: 'F' }],
      hint: '높은 점수부터 살펴보세요. 90점과 80점 같은 경계도 확인하세요.',
      explain: '높은 기준부터 적으면 elif에 왔을 때 이미 90점 미만이라는 것이 정해져 있습니다. 그래서 80 <= score < 90처럼 양쪽을 다 적지 않아도 됩니다. "이상"은 경계를 포함하므로 >=를 씁니다.',
    },
    {
      id: 'PY-0409', form: 'write', level: '기초', title: '윤년 가리기',
      ask: '연도가 들어옵니다. **4의 배수이면서 100의 배수가 아니거나, 400의 배수이면** 윤년입니다. `윤년` 또는 `평년`을 출력하세요.',
      starter: `# PY-0409 · 윤년 가리기
year = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `year = int(input())
if (year % 4 == 0 and year % 100 != 0) or year % 400 == 0:
    print("윤년")
else:
    print("평년")
`,
      tests: [{ input: '2024\n', output: '윤년' }, { input: '2023\n', output: '평년' }, { input: '1900\n', output: '평년' }, { input: '2000\n', output: '윤년' }, { input: '2100\n', output: '평년' }],
      hint: '문장을 두 덩어리로 나누세요. "4의 배수이면서 100의 배수가 아님"과 "400의 배수"를 무엇으로 이을까요?',
      explain: '두 덩어리 중 하나만 맞아도 되므로 or로 잇습니다. and를 or보다 먼저 계산하지만 괄호를 쓰면 뜻이 분명해집니다. 1900년은 100의 배수라 평년이고, 2000년은 400의 배수라 다시 윤년입니다.',
    },
    {
      id: 'PY-0410', form: 'write', level: '중급', title: '주차 요금',
      ask: '주차한 시간이 분으로 들어옵니다. **30분까지는 무료**이고, 그 뒤로는 **10분마다 500원**입니다. 10분이 안 되어도 500원을 냅니다. 하루 요금은 **20000원을 넘지 않습니다**. 요금을 출력하세요. 시간은 하루(1440분)를 넘지 않습니다.',
      starter: `# PY-0410 · 주차 요금
minutes = int(input())

# 여기에 코드를 작성하세요.
`,
      solution: `minutes = int(input())
if minutes <= 30:
    fee = 0
else:
    fee = (minutes - 30 + 9) // 10 * 500
    if fee > 20000:
        fee = 20000
print(fee)
`,
      tests: [{ input: '25\n', output: '0' }, { input: '55\n', output: '1500' }, { input: '30\n', output: '0' }, { input: '31\n', output: '500' }, { input: '40\n', output: '500' }, { input: '41\n', output: '1000' }, { input: '430\n', output: '20000' }, { input: '431\n', output: '20000' }, { input: '1440\n', output: '20000' }],
      hint: '31분과 40분은 같은 요금입니다. 연산자에서 배운 "버스는 몇 대"를 떠올려 보세요.',
      explain: '무료 시간을 뺀 뒤 10분 묶음의 수를 올림으로 구합니다. 나누기 전에 9를 더하면 1분만 넘어도 한 묶음이 됩니다. 한도를 넘었는지는 요금을 다 구한 뒤에 살펴봅니다. 30분, 31분, 40분, 41분처럼 바뀌는 자리의 양쪽을 확인하세요.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
