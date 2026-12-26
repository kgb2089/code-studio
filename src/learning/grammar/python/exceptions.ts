import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '오류가 나도 이어서',
      text: ['실행 중에 난 오류를 **예외**라고 합니다. `try:` 아래에 오류가 날 수 있는 코드를, `except 오류 이름:` 아래에 그때 할 일을 적습니다.',
        '오류가 난 줄에서 바로 `except`로 넘어가며, `try`의 남은 줄은 실행하지 않습니다. 그 뒤에는 프로그램이 이어집니다.'],
      code: `try:
    print("시작")
    n = int("열")
    print("바꿨다", n)
except ValueError:
    print("수가 아닙니다")
print("계속")`,
      output: '시작\n수가 아닙니다\n계속',
    },
    {
      title: '오류마다 다르게',
      text: ['`except`를 여러 개 적으면 위에서부터 맞는 하나만 실행합니다. 자주 보는 이름은 `ValueError`(값이 알맞지 않음), `ZeroDivisionError`(0으로 나눔), `KeyError`(없는 키), `IndexError`(없는 번호), `TypeError`(자료형이 맞지 않음)입니다.',
        '둘을 함께 다루려면 `except (ValueError, KeyError):`로 묶습니다. `as e`를 붙이면 오류에 적힌 글을 볼 수 있습니다.'],
      code: `for text in ["4", "0", "둘"]:
    try:
        print(8 // int(text))
    except ZeroDivisionError:
        print("0으로 나눌 수 없음")
    except ValueError as e:
        print("수가 아님:", text)`,
      output: '2\n0으로 나눌 수 없음\n수가 아님: 둘',
    },
    {
      title: 'else와 finally',
      text: ['`else`는 오류가 **나지 않았을 때만**, `finally`는 오류가 나든 안 나든 **언제나** 실행합니다.',
        '`try`에는 오류가 날 만한 줄만 두고 나머지는 `else`에 두면, 어떤 줄을 지키려는 것인지 분명해집니다.'],
      code: `def half(text):
    try:
        n = int(text)
    except ValueError:
        print("건너뜀")
    else:
        print(n / 2)
    finally:
        print("확인 끝")

half("5")
half("오")`,
      output: '2.5\n확인 끝\n건너뜀\n확인 끝',
    },
    {
      title: '직접 알리기',
      text: ['`raise ValueError("글")`은 오류를 일부러 냅니다. 함수가 받은 값이 알맞지 않을 때, 잘못된 결과를 돌려주는 대신 부른 쪽에 알립니다.',
        '함수 안에서 난 오류를 다루지 않으면 부른 곳으로 올라갑니다. 부른 쪽의 `except`가 받을 수 있습니다.'],
      code: `def set_age(age):
    if age < 0:
        raise ValueError("나이는 0 이상이어야 합니다")
    return age

try:
    print(set_age(15))
    print(set_age(-1))
except ValueError as e:
    print("오류:", e)`,
      output: '15\n오류: 나이는 0 이상이어야 합니다',
    },
  ],
  mistakes: [
    { wrong: 'except:', why: '이름을 적지 않으면 잘못 쓴 이름 같은 내 실수까지 숨깁니다. 예상하는 오류의 이름을 적으세요.' },
    { wrong: 'try:\n    (스무 줄)', why: '어느 줄을 지키려는지 알 수 없고, 다른 곳의 오류까지 같은 말로 덮습니다. 오류가 날 만한 줄만 try에 두세요.' },
    { wrong: 'except Exception:\n    ...\nexcept ValueError:\n    ...', why: 'Exception은 거의 모든 오류를 받으므로 아래의 ValueError까지 가지 않습니다. 좁은 이름을 위에 둡니다.' },
  ],
  questions: [
    {
      id: 'PY-1101', form: 'output', level: '입문', title: '어디까지 실행했을까',
      ask: '출력되는 순서대로 적어 보세요.',
      code: `try:
    print("가")
    print(int("x"))
    print("나")
except ValueError:
    print("다")
print("라")`,
      output: '가\n다\n라',
      hint: '오류가 난 줄 다음에 있는 try의 줄은 실행될까요?',
      explain: '"가"를 출력한 뒤 int("x")에서 ValueError가 나 바로 except로 넘어갑니다. "나"는 건너뜁니다. "다"를 출력하고 나면 오류를 다룬 것이므로 프로그램이 멈추지 않고 "라"까지 갑니다.',
    },
    {
      id: 'PY-1102', form: 'output', level: '기초', title: '맞는 except 찾기',
      ask: '차례마다 어떤 오류가 나는지 생각하면서 적어 보세요.',
      code: `prices = {"펜": 1200, "자": 0}
for name in ["펜", "자", "풀"]:
    try:
        print(6000 // prices[name])
    except KeyError:
        print("없는 물건")
    except ZeroDivisionError:
        print("값이 0")`,
      output: '5\n값이 0\n없는 물건',
      hint: '"자"는 딕셔너리에 있습니다. 찾은 다음에 무슨 일이 생기나요?',
      explain: '"펜"은 6000 // 1200으로 5입니다. "자"는 찾았지만 값이 0이라 나누다가 ZeroDivisionError가 납니다. "풀"은 키가 없어 나누기 전에 KeyError가 납니다. 반복 안에서 다루었으므로 오류가 나도 다음 차례로 갑니다.',
    },
    {
      id: 'PY-1103', form: 'output', level: '중급', title: 'return보다 finally',
      ask: '함수가 값을 돌려주는 때와 finally를 실행하는 때의 순서에 주의하세요.',
      code: `def read(text):
    try:
        value = int(text)
    except ValueError:
        return "실패"
    else:
        value += 1
    finally:
        print("끝", text)
    return value

print(read("7"))
print(read("칠"))`,
      output: '끝 7\n8\n끝 칠\n실패',
      hint: 'except에서 return을 만나도 finally를 건너뛸 수는 없습니다.',
      explain: '"7"은 오류가 없어 else에서 8이 되고, finally가 "끝 7"을 출력한 뒤 8을 돌려줍니다. "칠"은 except의 return으로 끝나지만 나가기 직전에 finally를 실행합니다. 그래서 "끝 칠"이 먼저, 돌려받은 "실패"가 나중에 출력됩니다.',
    },
    {
      id: 'PY-1104', form: 'blank', level: '입문', title: '바꿀 수 없으면 -1',
      ask: '수로 바꿀 수 없는 글자면 -1이 되도록 빈칸을 채우세요.',
      code: `text = "십"
[[1]]:
    number = int(text)
[[2]] ValueError:
    number = -1
print(number)`,
      answers: [['try'], ['except']],
      output: '-1',
      variants: [{ from: '"십"', to: '"10"', output: '10' }],
      hint: '오류가 날 수 있는 코드를 "해 보는" 말과, 그 오류를 "받는" 말이 필요합니다.',
      explain: 'try 아래에서 바꾸어 보고, ValueError가 나면 except 아래를 실행합니다. 오류가 나지 않으면 except는 건너뜁니다. isdigit()으로 먼저 살펴보는 방법은 "-5"처럼 바꿀 수 있는 글자를 놓칩니다.',
    },
    {
      id: 'PY-1105', form: 'blank', level: '기초', title: '잔액이 부족하면',
      ask: '잔액보다 많이 찾으려 하면 함수가 오류를 내고, 부른 쪽에서 그 글을 출력하도록 채우세요.',
      code: `def withdraw(balance, amount):
    if amount > balance:
        [[1]] ValueError("잔액 부족")
    return balance - amount

try:
    print(withdraw(100, 300))
except ValueError [[2]] error:
    print(f"오류: {error}")`,
      answers: [['raise'], ['as']],
      output: '오류: 잔액 부족',
      variants: [{ from: 'withdraw(100, 300)', to: 'withdraw(100, 30)', output: '70' }],
      hint: '첫 빈칸은 오류를 일부러 내는 말이고, 둘째 빈칸은 받은 오류에 이름을 붙이는 말입니다.',
      explain: 'raise는 함수를 바로 끝내고 오류를 부른 곳으로 보냅니다. as error는 받은 오류에 이름을 붙여 적힌 글을 볼 수 있게 합니다. raise 대신 return을 쓰면 오류가 아니라 값이 되어 except로 가지 않습니다.',
    },
    {
      id: 'PY-1106', form: 'bug', level: '입문', title: '받지 못한 오류',
      ask: '0을 넣어도 "계산할 수 없음"이 나와야 하는데 오류로 멈춥니다. 고쳐야 할 줄을 고르세요.',
      code: `try:
    n = int(input())
    print(10 // n)
except ValueError:
    print("계산할 수 없음")`,
      input: '0\n',
      lines: [4],
      output: '계산할 수 없음',
      actual: { error: 'ZeroDivisionError' },
      fixed: `try:
    n = int(input())
    print(10 // n)
except (ValueError, ZeroDivisionError):
    print("계산할 수 없음")`,
      hint: '난 오류의 이름과 except에 적힌 이름을 견줘 보세요.',
      explain: 'except는 적힌 이름의 오류만 받습니다. 0으로 나누면 ZeroDivisionError라서 ValueError만 적은 except를 지나쳐 멈춥니다. 괄호로 묶으면 둘 다 받습니다. 수가 아닌 글자를 넣는 경우도 있으므로 ValueError를 지우면 안 됩니다.',
    },
    {
      id: 'PY-1107', form: 'bug', level: '기초', title: '뒤의 수가 빠진 합',
      ask: '수가 아닌 글자는 건너뛰고 3과 4를 더한 7을 바랐습니다. 고쳐야 할 줄을 고르세요.',
      code: `total = 0
for text in ["3", "셋", "4"]:
    try:
        total += int(text)
    except ValueError:
        break
print(total)`,
      lines: [6],
      output: '7',
      actual: { output: '3' },
      fixed: `total = 0
for text in ["3", "셋", "4"]:
    try:
        total += int(text)
    except ValueError:
        continue
print(total)`,
      hint: '"셋"을 만난 뒤에 "4"까지 갔을까요? 반복에서 배운 두 말을 떠올려 보세요.',
      explain: 'break는 반복 전체를 끝내므로 "셋" 뒤의 "4"를 더하지 못했습니다. continue로 바꾸면 이번 차례만 건너뜁니다. 할 일이 없다는 뜻의 pass를 적어도 됩니다. 오류를 다루었더라도 그다음에 어떻게 이어지는지 확인해야 합니다.',
    },
    {
      id: 'PY-1108', form: 'write', level: '입문', title: '수라면 두 배',
      ask: '한 줄이 들어옵니다. 정수로 바꿀 수 있으면 두 배를, 바꿀 수 없으면 `정수가 아닙니다`를 출력하세요.',
      starter: `# PY-1108 · 수라면 두 배
text = input()

# 여기에 코드를 작성하세요.
`,
      solution: `text = input()
try:
    print(int(text) * 2)
except ValueError:
    print("정수가 아닙니다")
`,
      tests: [{ input: '21\n', output: '42' }, { input: 'abc\n', output: '정수가 아닙니다' }, { input: '-5\n', output: '-10' }, { input: '3.5\n', output: '정수가 아닙니다' }, { input: '0\n', output: '0' }],
      hint: '먼저 바꾸어 보고, 바꿀 수 없을 때 나는 오류를 받으세요. -5도 정수입니다.',
      explain: 'int()로 바꾸어 보고 ValueError가 나면 안내를 출력합니다. isdigit()으로 살펴보면 빼기 기호 때문에 -5를 놓칩니다. 규칙을 직접 따지기보다 해 보고 오류를 받는 편이 정확할 때가 많습니다.',
    },
    {
      id: 'PY-1109', form: 'write', level: '기초', title: '튼튼한 나눗셈',
      ask: '두 줄에 값이 하나씩 들어옵니다. 첫째를 둘째로 나눈 **몫**을 출력하세요. 정수가 아닌 값이 있으면 `정수를 입력하세요`, 둘째가 0이면 `0으로 나눌 수 없습니다`를 출력하세요. 둘 다라면 정수가 아닌 쪽을 먼저 알립니다.',
      starter: `# PY-1109 · 튼튼한 나눗셈
first = input()
second = input()

# 여기에 코드를 작성하세요.
`,
      solution: `first = input()
second = input()
try:
    print(int(first) // int(second))
except ValueError:
    print("정수를 입력하세요")
except ZeroDivisionError:
    print("0으로 나눌 수 없습니다")
`,
      tests: [{ input: '17\n5\n', output: '3' }, { input: '8\n0\n', output: '0으로 나눌 수 없습니다' }, { input: '여덟\n2\n', output: '정수를 입력하세요' }, { input: '9\n삼\n', output: '정수를 입력하세요' }, { input: '여덟\n0\n', output: '정수를 입력하세요' }, { input: '0\n4\n', output: '0' }],
      hint: '두 오류는 이름이 다릅니다. 첫째 값이 0인 것은 괜찮습니다.',
      explain: '두 값을 바꾼 다음에 나누므로 정수가 아닌 값이 있으면 언제나 ValueError가 먼저 납니다. except를 이름마다 나누어 다른 글을 출력합니다. if first == "0"처럼 첫째 값까지 막으면 0을 4로 나눈 0을 놓칩니다.',
    },
    {
      id: 'PY-1110', form: 'write', level: '중급', title: '비밀번호 살펴보기',
      ask: '함수 `check(password)`를 만드세요. 8글자보다 짧으면 `8글자 이상이어야 합니다`, 숫자가 하나도 없으면 `숫자가 필요합니다`라는 글로 **ValueError를 내세요**. 둘 다라면 길이를 먼저 알립니다. 문제가 없으면 아무것도 하지 않습니다.',
      starter: `# PY-1110 · 비밀번호 살펴보기
# 여기에 check 함수를 작성하세요.


password = input()
try:
    check(password)
except ValueError as error:
    print("다시:", error)
else:
    print("사용할 수 있습니다")
`,
      solution: `def check(password):
    if len(password) < 8:
        raise ValueError("8글자 이상이어야 합니다")
    if not any(ch.isdigit() for ch in password):
        raise ValueError("숫자가 필요합니다")


password = input()
try:
    check(password)
except ValueError as error:
    print("다시:", error)
else:
    print("사용할 수 있습니다")
`,
      tests: [{ input: 'rainbow7\n', output: '사용할 수 있습니다' }, { input: 'sun1\n', output: '다시: 8글자 이상이어야 합니다' }, { input: 'moonlight\n', output: '다시: 숫자가 필요합니다' }, { input: 'sky\n', output: '다시: 8글자 이상이어야 합니다' }, { input: '12345678\n', output: '사용할 수 있습니다' }, { input: 'abcdefg\n', output: '다시: 8글자 이상이어야 합니다' }],
      hint: '숫자가 하나라도 있는지는 한 글자씩 보면서 셀 수 있습니다. 문제를 찾으면 돌려주지 말고 raise로 알리세요.',
      explain: '문제를 찾을 때마다 raise로 끝내면 else가 필요 없습니다. any()는 하나라도 참이면 참이며, 숫자를 세어 0인지 보아도 됩니다. 부른 쪽은 어떤 문제가 있는지 몰라도 오류의 글을 그대로 보여 줄 수 있습니다. raise 대신 print를 쓰면 else까지 실행되어 "사용할 수 있습니다"가 함께 나옵니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
