import type { GrammarContent } from '../types';

export default {
  parts: [
    {
      title: '번호로 꺼내기',
      text: ['글자마다 번호가 있고 **0부터** 셉니다. `word[0]`이 첫 글자입니다. 뒤에서부터는 `-1`이 마지막 글자, `-2`가 그 앞입니다.',
        '`len(word)`는 글자 수입니다. 번호가 0부터라서 마지막 번호는 `len(word) - 1`입니다. 빈칸도 한 글자로 셉니다.'],
      code: `word = "무지개 빛"
print(word[0], word[-1])
print(len(word))
print(word[len(word) - 1])`,
      output: '무 빛\n5\n빛',
    },
    {
      title: '잘라 내기',
      text: ['`word[시작:끝]`은 시작부터 **끝 바로 앞까지** 잘라 냅니다. 시작을 비우면 처음부터, 끝을 비우면 끝까지입니다.',
        '`word[시작:끝:간격]`처럼 간격을 줄 수도 있습니다. `word[::-1]`은 거꾸로 뒤집은 글자입니다. 자를 때는 번호가 길이를 넘어도 오류가 나지 않습니다.'],
      code: `word = "computer"
print(word[0:3], word[3:])
print(word[-3:])
print(word[::2])
print(word[::-1])`,
      output: 'com puter\nter\ncmue\nretupmoc',
    },
    {
      title: '바꾼 글자는 새로 만들어진다',
      text: ['글자는 한 번 만들면 고칠 수 없습니다. `upper()`, `replace()`, `strip()` 같은 기능은 원래 글자를 두고 **새 글자를 돌려줍니다**. 다시 쓰려면 이름을 붙여야 합니다.',
        '`strip()`은 앞뒤의 빈칸을, `count()`는 몇 번 나오는지를, `find()`는 처음 나오는 번호를 구합니다. 없으면 `find()`는 -1입니다.'],
      code: `text = "  Hello  "
text.upper()
print(text.strip())
clean = text.strip().lower()
print(clean, clean.replace("l", "L"))
print(clean.count("l"), clean.find("l"), clean.find("z"))`,
      output: 'Hello\nhello heLLo\n2 2 -1',
    },
    {
      title: '한 글자씩 살펴보기',
      text: ['`for ch in word:`는 글자를 앞에서부터 하나씩 꺼냅니다. `"a" in word`는 들어 있는지를 참과 거짓으로 알려 줍니다.',
        '`ch.isdigit()`은 숫자인지, `ch.isalpha()`는 글자인지, `ch.isupper()`는 큰 글자인지 살펴봅니다.'],
      code: `code = "A7b2"
for ch in code:
    if ch.isdigit():
        print(ch, "숫자")
    elif ch.isupper():
        print(ch, "큰 글자")
print("7" in code, "a" in code)`,
      output: 'A 큰 글자\n7 숫자\n2 숫자\nTrue False',
    },
    {
      title: '나누고 잇기',
      text: ['`split(",")`은 쉼표마다 나눕니다. 괄호를 비우면 빈칸마다 나눕니다. `"-".join(조각들)`은 조각 사이에 `-`를 넣어 하나로 잇습니다.',
        '글자를 하나씩 모아 새 글자를 만들 때는 빈 글자 `""`에서 시작해 더해 갑니다.'],
      code: `date = "2026,3,5"
print("-".join(date.split(",")))
result = ""
for ch in "abc":
    result = ch + result
print(result)`,
      output: '2026-3-5\ncba',
    },
  ],
  mistakes: [
    { wrong: 'word[0] = "K"', why: '글자는 고칠 수 없어 TypeError가 납니다. word = "K" + word[1:]처럼 새 글자를 만들어 다시 이름을 붙이세요.' },
    { wrong: 'word[len(word)]', why: '번호는 0부터라 마지막은 len(word) - 1입니다. 하나를 넘겨 IndexError가 납니다. word[-1]이 간단합니다.' },
    { wrong: 'word.upper()', why: '바꾼 글자를 돌려줄 뿐 word는 그대로입니다. word = word.upper()로 받아야 합니다.' },
  ],
  questions: [
    {
      id: 'PY-0601', form: 'output', level: '입문', title: '번호는 0부터',
      ask: '실행하면 무엇이 출력될까요?',
      code: `s = "python"
print(s[0], s[-1], len(s))
print(s[2:4])`,
      output: 'p n 6\nth',
      hint: '글자 위에 0부터 번호를 적어 보세요. 자를 때 끝 번호의 글자는 들어가나요?',
      explain: 's[0]은 첫 글자 p, s[-1]은 마지막 글자 n이고 글자 수는 6입니다. s[2:4]는 2번과 3번 글자만 잘라 내므로 th입니다. 4번 글자 o는 들어가지 않습니다.',
    },
    {
      id: 'PY-0602', form: 'output', level: '기초', title: '바뀐 줄 알았는데',
      ask: '어느 줄이 정말로 무언가를 바꾸는지 살피면서 출력을 적어 보세요.',
      code: `s = " banana "
t = s.strip()
t.upper()
print(t, len(s))
print(t.count("an"), t.find("n"), t.replace("a", "o", 1))`,
      output: 'banana 8\n2 2 bonana',
      hint: '3번째 줄의 결과를 받는 이름이 있나요? s의 앞뒤에는 빈칸이 하나씩 있습니다.',
      explain: 't.upper()가 돌려준 큰 글자를 아무도 받지 않아 t는 그대로 banana입니다. s도 바뀌지 않아 빈칸 두 개를 더한 8글자입니다. "an"은 두 번 나오고, 처음 나오는 n의 번호는 2입니다. replace의 마지막 1은 한 번만 바꾼다는 뜻입니다.',
    },
    {
      id: 'PY-0603', form: 'output', level: '중급', title: '넘치게 자르고 거꾸로 자르고',
      ask: '네 줄이 각각 무엇을 출력할까요?',
      code: `s = "ABCDEFG"
print(s[1:100])
print(s[::-2])
print(s[-3:-1])
print(s[5:2] == "")`,
      output: 'BCDEFG\nGECA\nEF\nTrue',
      hint: '-3번은 뒤에서 세 번째 글자입니다. 끝으로 적은 -1번은 들어갈까요?',
      explain: '자를 때는 번호가 길이를 넘으면 끝까지만 자릅니다. 간격 -2는 마지막 글자부터 두 칸씩 앞으로 갑니다. s[-3:-1]은 E와 F이고 마지막 G는 끝이라 빠집니다. 시작이 끝보다 뒤에 있으면 빈 글자가 나옵니다.',
    },
    {
      id: 'PY-0604', form: 'blank', level: '입문', title: '이름 가리기',
      ask: '첫 글자와 마지막 글자만 남기고 가운데를 `*`로 가리도록 빈칸에 번호를 채우세요.',
      code: `name = "홍길동"
print(name[[[1]]] + "*" * (len(name) - 2) + name[[[2]]])`,
      answers: [['0', '-len(name)'], ['-1', 'len(name) - 1']],
      output: '홍*동',
      variants: [{ from: '"홍길동"', to: '"남궁민수"', output: '남**수' }],
      hint: '이름이 네 글자여도 마지막 글자를 꺼낼 수 있어야 합니다.',
      explain: '0번이 첫 글자이고 -1번은 길이와 상관없이 마지막 글자입니다. 2라고 적으면 세 글자 이름에서만 맞고, 네 글자 이름에서는 가운데 글자가 드러납니다.',
    },
    {
      id: 'PY-0605', form: 'blank', level: '기초', title: '거꾸로 읽어도 같은 말',
      ask: '큰 글자와 작은 글자를 구분하지 않고, 거꾸로 읽어도 같으면 `True`가 나오도록 채우세요.',
      code: `word = "Level"
word = word.[[1]]()
print(word == word[[[2]]])`,
      answers: [['lower', 'upper', 'casefold'], ['::-1']],
      output: 'True',
      variants: [{ from: '"Level"', to: '"Hello"', output: 'False' }, { from: '"Level"', to: '"Noon"', output: 'True' }],
      hint: '먼저 L과 l을 같은 모양으로 맞춘 다음, 간격을 써서 뒤집습니다.',
      explain: 'lower()로 모두 작은 글자로 맞추면 L과 l의 차이가 사라집니다. upper()로 맞춰도 됩니다. word[::-1]은 처음과 끝을 비우고 간격을 -1로 둔 것이라 전체를 거꾸로 읽습니다.',
    },
    {
      id: 'PY-0606', form: 'bug', level: '입문', title: '첫 글자만 크게',
      ask: '"kim"의 첫 글자를 큰 글자로 바꿔 "Kim"을 출력하려 합니다. 고쳐야 할 줄을 고르세요.',
      code: `word = "kim"
word[0] = "K"
print(word)`,
      lines: [2],
      output: 'Kim',
      actual: { error: "TypeError: 'str' object does not support item assignment" },
      fixed: `word = "kim"
word = "K" + word[1:]
print(word)`,
      hint: '글자는 고칠 수 없습니다. 첫 글자를 뺀 나머지를 잘라 새 글자를 만들어 보세요.',
      explain: '오류 글은 글자의 한 칸에 값을 넣을 수 없다는 뜻입니다. "K"와 word[1:]을 이어 새 글자를 만들고 word라는 이름을 다시 붙입니다. word.capitalize()를 써도 같은 결과가 나옵니다.',
    },
    {
      id: 'PY-0607', form: 'bug', level: '기초', title: '마지막 글자를 꺼내려다',
      ask: '글자 수와 마지막 글자 "무"를 출력하려 합니다. 고쳐야 할 줄을 고르세요.',
      code: `word = "사과나무"
count = len(word)
print("글자 수", count)
print("마지막 글자", word[count])`,
      lines: [4],
      output: '글자 수 4\n마지막 글자 무',
      actual: { error: 'IndexError: string index out of range' },
      fixed: `word = "사과나무"
count = len(word)
print("글자 수", count)
print("마지막 글자", word[count - 1])`,
      hint: '네 글자의 번호는 0, 1, 2, 3입니다. count는 얼마인가요?',
      explain: '글자 수는 4가 맞지만 번호는 0부터 세므로 마지막 번호는 3입니다. word[count - 1]이나 word[-1]로 꺼냅니다. 2번째 줄에서 1을 빼면 글자 수가 틀리게 나오므로 꺼내는 자리에서 고쳐야 합니다.',
    },
    {
      id: 'PY-0608', form: 'write', level: '입문', title: '이 글자가 몇 번',
      ask: '첫 줄에 영어 문장, 둘째 줄에 영어 글자 하나가 들어옵니다. 큰 글자와 작은 글자를 **구분하지 않고** 그 글자가 몇 번 나오는지 출력하세요.',
      starter: `# PY-0608 · 이 글자가 몇 번
text = input()
letter = input()

# 여기에 코드를 작성하세요.
`,
      solution: `text = input()
letter = input()
print(text.lower().count(letter.lower()))
`,
      tests: [{ input: 'Apple pie\np\n', output: '3' }, { input: 'Banana\nb\n', output: '1' }, { input: 'xyz\nQ\n', output: '0' }, { input: 'See the Sea\nS\n', output: '2' }, { input: 'aAaA\nA\n', output: '4' }],
      hint: '문장만 작은 글자로 바꾸면 둘째 줄에 큰 글자가 들어왔을 때 어떻게 될까요?',
      explain: '문장과 글자를 **모두** 같은 모양으로 맞춘 뒤 count()로 셉니다. 문장만 바꾸면 S를 찾을 때 하나도 찾지 못합니다. 기능은 점으로 이어서 차례로 쓸 수 있습니다.',
    },
    {
      id: 'PY-0609', form: 'write', level: '기초', title: '숨은 숫자의 합',
      ask: '글자와 숫자가 섞인 한 줄이 들어옵니다. 숫자를 **한 자리씩** 모두 더해 출력하세요. `a1b23`이면 1 + 2 + 3으로 `6`입니다. 숫자가 없으면 `0`입니다.',
      starter: `# PY-0609 · 숨은 숫자의 합
text = input()

# 여기에 코드를 작성하세요.
`,
      solution: `text = input()
total = 0
for ch in text:
    if ch.isdigit():
        total += int(ch)
print(total)
`,
      tests: [{ input: 'a1b23\n', output: '6' }, { input: '방 번호 305호\n', output: '8' }, { input: 'hello\n', output: '0' }, { input: '9999\n', output: '36' }, { input: '-7 + 7\n', output: '14' }],
      hint: '한 글자씩 꺼내 숫자인지 먼저 살펴보세요. 꺼낸 "3"은 아직 글자입니다.',
      explain: 'isdigit()으로 숫자인 글자만 골라 int()로 바꿔 더합니다. 살펴보지 않고 int()를 쓰면 글자에서 ValueError가 납니다. 빼기 기호는 숫자가 아니므로 -7에서도 7을 더합니다.',
    },
    {
      id: 'PY-0610', form: 'write', level: '중급', title: '이어진 글자 줄이기',
      ask: '영어 작은 글자로 된 한 줄이 들어옵니다. 같은 글자가 이어진 묶음마다 **글자와 개수**를 적어 한 줄로 출력하세요. `aaabcc`는 `a3b1c2`입니다. 떨어져 있는 같은 글자는 따로 셉니다.',
      starter: `# PY-0610 · 이어진 글자 줄이기
text = input()

# 여기에 코드를 작성하세요.
`,
      solution: `text = input()
result = ""
count = 1
for i in range(1, len(text)):
    if text[i] == text[i - 1]:
        count += 1
    else:
        result += text[i - 1] + str(count)
        count = 1
result += text[-1] + str(count)
print(result)
`,
      tests: [{ input: 'aaabcc\n', output: 'a3b1c2' }, { input: 'abab\n', output: 'a1b1a1b1' }, { input: 'z\n', output: 'z1' }, { input: 'kkkkkkkkkkkk\n', output: 'k12' }, { input: 'aabbbaa\n', output: 'a2b3a2' }],
      hint: '바로 앞의 글자와 견주면서 셉니다. 반복이 끝났을 때 마지막 묶음은 적혀 있나요?',
      explain: '앞 글자와 같으면 개수를 늘리고, 달라지면 지금까지의 묶음을 적은 뒤 1부터 다시 셉니다. 마지막 묶음 뒤에는 달라지는 글자가 없으므로 반복이 끝난 뒤에 한 번 더 적어야 합니다. count()로 세면 떨어져 있는 글자까지 합쳐집니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
