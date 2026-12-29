import { raw, repeat, topicSet, type InputSpec } from './spec';

const word = (max: number, pool = 'ab', what = '문자열', name = 's') =>
  ({ name, what, max, chars: 'a-z', pool, of: '영어 소문자' });
const one = (max: number, pool: string): InputSpec => ({ texts: [word(max, pool)] });
const two: InputSpec = { texts: [word(1000, 'aab', '첫 낱말', 's'), word(1000, 'aab', '둘째 낱말', 't')] };

export default topicSet('ds-string', '문자열', [
  {
    id: 'DS-0201', title: '노래에 든 모음', level: '입문', tags: ['순회', '문자 비교'],
    statement: '합창단이 가사에서 길게 부를 글자를 셉니다. 길게 부르는 글자는 a, e, i, o, u입니다. 모두 몇 번 나오는지 세세요.',
    spec: one(1000, 'aeioubcd'), shape: 'one', output: '길게 부르는 글자가 나온 횟수를 출력하세요.',
    samples: [['banana', '3'], ['rhythm', '0']],
    hidden: [
      ['모음만 있는 경우', 'aeiou', '5'],
      ['같은 모음이 이어지는 경우', 'zoooom', '4'],
      ['글자가 하나인 경우', 'x', '0'],
      ['맨 앞과 맨 뒤가 모음인 경우', 'ubbbbi', '2'],
      ['모음이 가장 많은 입력', () => repeat(1000, i => 'aeiou'[i % 5], ''), '1000'],
    ],
    guide: {
      hints: ['글자를 하나씩 보면서 다섯 글자 중 하나인지 물어보세요.', '어떤 모음인지는 상관없고 나온 횟수만 필요합니다. 세는 변수는 하나면 됩니다.', '횟수를 0으로 두고 첫 글자부터 끝까지 봅니다. 다섯 글자 중 하나면 1을 더합니다.'],
      method: '글자마다 따로 판단하면 되므로 앞뒤 글자를 볼 필요가 없습니다. 다섯 번 나누어 세어 더해도 되지만 한 번 훑는 편이 간단합니다.',
      walk: 'b, a, n, a, n, a를 차례로 봅니다. a가 세 번 나오므로 3입니다.',
      cost: '글자를 한 번씩만 보므로 길이에 비례합니다.',
      python: "글자 in 'aeiou'로 다섯 글자 중 하나인지 한 번에 확인할 수 있습니다.",
      c: '글자는 작은따옴표로 적습니다. 끝 글자를 만날 때까지 반복하세요.',
      traps: [[[1, 2], '모음의 종류가 아니라 나온 횟수입니다. 이어서 나와도 모두 세세요.'], [[3], '하나도 없으면 0을 출력합니다.'], [[4, 5], '첫 글자와 마지막 글자도 보는지 반복의 양 끝을 확인하세요.']],
    },
    python: raw`count = 0
for letter in s:
    if letter in "aeiou":
        count += 1
print(count)`,
    c: raw`int count = 0;
for (int i = 0; s[i] != '\0'; i++) {
    char c = s[i];
    if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {
        count++;
    }
}
printf("%d\n", count);`,
    js: raw`let count = 0;
for (const letter of s) {
  if ('aeiou'.includes(letter)) count++;
}
console.log(count);`,
  },
  {
    id: 'DS-0202', title: '데칼코마니 이름표', level: '입문', tags: ['회문', '투 포인터'],
    statement: '이름표를 반으로 접었을 때 겹치는 글자가 모두 같으면 데칼코마니 이름표입니다. 가운데 글자는 짝이 없어도 됩니다. 겹쳤을 때 서로 다른 글자 쌍이 몇 개인지 구하세요.',
    spec: one(1000, 'aab'), shape: 'one', output: '서로 다른 쌍의 수를 출력하세요. 데칼코마니라면 0입니다.',
    samples: [['abcda', '1'], ['noon', '0']],
    hidden: [
      ['글자가 하나인 경우', 'q', '0'],
      ['두 글자가 다른 경우', 'xy', '1'],
      ['가운데 글자만 혼자인 경우', 'abzba', '0'],
      ['모든 쌍이 다른 경우', 'aaabbb', '3'],
      ['가장 긴 이름표', () => 'a'.repeat(500) + 'b'.repeat(500), '500'],
    ],
    guide: {
      hints: ['첫 글자는 어느 글자와 겹치나요? 둘째 글자는요?', '앞에서 i번째 글자는 뒤에서 i번째 글자와 겹칩니다. 절반까지만 보면 모든 쌍을 한 번씩 봅니다.', '양 끝에서 시작해 두 글자를 견주고, 다르면 1을 더합니다. 두 자리를 한 칸씩 안으로 옮기며 만날 때까지 되풀이합니다.'],
      method: '왼쪽 자리와 오른쪽 자리를 함께 움직입니다. 왼쪽이 오른쪽보다 앞에 있을 때만 견주면 가운데 글자는 저절로 빠집니다. 끝까지 보면 같은 쌍을 두 번 세게 됩니다.',
      walk: 'a와 a는 같고 b와 d는 다릅니다. 가운데 c는 짝이 없습니다. 다른 쌍은 1개입니다.',
      cost: '절반만 보므로 길이에 비례합니다.',
      python: 's[i]와 s[-1 - i]가 겹칩니다. i는 len(s) // 2보다 작을 때까지만 갑니다.',
      c: 'strlen을 쓰려면 string.h가 필요합니다. 마지막 글자의 번호는 길이에서 1을 뺀 값입니다.',
      traps: [[[1, 3], '가운데 글자에는 짝이 없습니다. 자기 자신과 견주면 늘 같으므로 답에 영향이 없어야 합니다.'], [[2, 4, 5], '같은 쌍을 두 번 세면 답이 두 배가 됩니다. 절반까지만 보세요.']],
    },
    python: raw`left, right = 0, len(s) - 1
count = 0
while left < right:
    if s[left] != s[right]:
        count += 1
    left += 1
    right -= 1
print(count)`,
    c: { top: '#include <string.h>', body: raw`int left = 0, right = (int)strlen(s) - 1;
int count = 0;
while (left < right) {
    if (s[left] != s[right]) {
        count++;
    }
    left++;
    right--;
}
printf("%d\n", count);` },
    js: raw`let count = 0;
for (let left = 0, right = s.length - 1; left < right; left++, right--) {
  if (s[left] !== s[right]) count++;
}
console.log(count);`,
  },
  {
    id: 'DS-0203', title: '혼자 온 첫 글자', level: '기초', tags: ['글자 세기', '두 번 훑기'],
    statement: '글자 스티커를 한 줄로 붙였습니다. 줄 전체에서 딱 한 번만 나오는 글자 가운데 가장 앞에 있는 것을 찾으세요.',
    spec: one(10000, 'aabbc'), shape: 'one', output: '그 글자가 앞에서 몇 번째인지 1부터 세어 출력하세요. 없으면 0을 출력하세요.',
    samples: [['abacb', '4'], ['aabb', '0']],
    hidden: [
      ['글자가 하나인 경우', 'z', '1'],
      ['마지막 글자만 혼자인 경우', 'ccccd', '5'],
      ['혼자인 글자가 여럿인 경우', 'aabcda', '3'],
      ['멀리 떨어진 곳에 다시 나오는 경우', 'xyzyx', '3'],
      ['짝이 모두 있는 가장 긴 입력', () => repeat(10000, i => 'abcdefghijklmnopqrstuvwxyz'[i % 26], ''), '0'],
    ],
    guide: {
      hints: ['앞에서 한 번 나온 글자가 뒤에서 또 나올 수 있습니다. 언제 확실히 말할 수 있을까요?', '먼저 글자마다 몇 번 나오는지 모두 센 다음, 다시 앞에서부터 보면 됩니다.', '알파벳 26개의 횟수를 셉니다. 첫 글자부터 다시 보며 횟수가 1인 글자를 만나면 그 순번을 출력하고 끝냅니다.'],
      method: '두 번 훑는 것이 핵심입니다. 처음에는 횟수를 모으고 두 번째에는 순서를 봅니다. 글자마다 줄 전체를 다시 찾으면 길이의 제곱만큼 걸립니다.',
      walk: 'a와 b는 두 번씩, c는 한 번 나옵니다. 앞에서부터 보면 a, b, a를 지나 4번째의 c가 답입니다.',
      cost: '두 번 훑으므로 길이에 비례합니다.',
      python: '횟수를 담은 dict를 만들어 두고 enumerate로 다시 봅니다. 반복 안에서 s.count를 부르면 느립니다.',
      c: 'count[s[i] - \'a\']처럼 글자를 0~25의 번호로 바꿔 셉니다.',
      traps: [[[1, 2], '첫 글자와 마지막 글자도 답이 될 수 있습니다. 순번은 1부터 셉니다.'], [[3], '여럿이면 가장 앞의 것입니다. 찾자마자 멈추세요.'], [[4, 5], '바로 옆 글자만 견주면 멀리 있는 같은 글자를 놓칩니다.']],
    },
    python: raw`count = {}
for letter in s:
    count[letter] = count.get(letter, 0) + 1
answer = 0
for i, letter in enumerate(s, 1):
    if count[letter] == 1:
        answer = i
        break
print(answer)`,
    c: raw`int count[26] = {0};
for (int i = 0; s[i] != '\0'; i++) {
    count[s[i] - 'a']++;
}
int answer = 0;
for (int i = 0; s[i] != '\0'; i++) {
    if (count[s[i] - 'a'] == 1) {
        answer = i + 1;
        break;
    }
}
printf("%d\n", answer);`,
    js: raw`const count = new Map();
for (const letter of s) count.set(letter, (count.get(letter) ?? 0) + 1);
let answer = 0;
for (let i = 0; i < s.length; i++) {
  if (count.get(s[i]) === 1) {
    answer = i + 1;
    break;
  }
}
console.log(answer);`,
  },
  {
    id: 'DS-0204', title: '글자 블록 바꿔 끼우기', level: '기초', tags: ['아나그램', '글자 세기'],
    statement: '첫 낱말을 만든 글자 블록으로 둘째 낱말을 만들려고 합니다. 블록 하나에는 글자 하나가 적혀 있습니다. 새로 사야 하는 블록은 몇 개인가요?',
    spec: two, shape: 'one', output: '새로 사야 하는 블록의 수를 출력하세요. 모두 있으면 0입니다.',
    samples: [['apple\npaper', '1'], ['listen\nsilent', '0']],
    hidden: [
      ['글자가 하나도 겹치지 않는 경우', 'abc\nxyz', '3'],
      ['둘째 낱말이 훨씬 긴 경우', 'a\naaaa', '3'],
      ['첫 낱말의 블록이 남는 경우', 'banana\nban', '0'],
      ['종류는 같지만 개수가 다른 경우', 'aabb\nabbb', '1'],
      ['가장 긴 두 낱말', () => 'a'.repeat(1000) + '\n' + 'ab'.repeat(500), '500'],
    ],
    guide: {
      hints: ['글자의 순서가 필요한가요? 글자마다 몇 개 있는지만 생각해 보세요.', '글자마다 필요한 개수에서 가진 개수를 뺀 만큼 삽니다. 남는 글자는 다른 글자를 대신할 수 없습니다.', '두 낱말의 글자를 26칸에 각각 셉니다. 칸마다 둘째가 첫째보다 많으면 그 차이를 더합니다.'],
      method: '블록은 순서를 바꿔 끼울 수 있으므로 개수만 견주면 됩니다. 한 글자가 남는다고 모자란 다른 글자가 채워지지 않으므로 전체 길이의 차이로는 구할 수 없습니다.',
      walk: 'paper에는 p 2개, a, e, r가 하나씩 필요합니다. apple에는 p 2개, a와 e가 있고 r이 없습니다. 남는 l은 대신 쓸 수 없으므로 r 1개를 삽니다.',
      cost: '두 낱말을 한 번씩 훑으므로 길이의 합에 비례합니다.',
      python: 'collections.Counter끼리 빼면 모자란 글자만 남습니다. 남은 수를 더하세요.',
      c: '한 배열에 첫 낱말은 더하고 둘째 낱말은 빼면, 음수인 칸이 모자란 글자입니다.',
      traps: [[[1, 2, 5], '둘째 낱말에만 있는 글자도 세야 합니다.'], [[3], '남는 블록은 답에 넣지 않습니다. 차이가 음수인 글자를 더하고 있지 않은지 보세요.'], [[4], '글자의 종류만 견주면 개수가 모자란 것을 놓칩니다.']],
    },
    python: raw`have = {}
for letter in s:
    have[letter] = have.get(letter, 0) + 1
buy = 0
for letter in t:
    if have.get(letter, 0) > 0:
        have[letter] -= 1  # 가진 블록을 쓴다
    else:
        buy += 1
print(buy)`,
    c: raw`int have[26] = {0};
for (int i = 0; s[i] != '\0'; i++) {
    have[s[i] - 'a']++;
}
int buy = 0;
for (int i = 0; t[i] != '\0'; i++) {
    if (have[t[i] - 'a'] > 0) {
        have[t[i] - 'a']--;  // 가진 블록을 쓴다
    } else {
        buy++;
    }
}
printf("%d\n", buy);`,
    js: raw`const have = new Map();
for (const letter of s) have.set(letter, (have.get(letter) ?? 0) + 1);
let buy = 0;
for (const letter of t) {
  const left = have.get(letter) ?? 0;
  if (left > 0) have.set(letter, left - 1); // 가진 블록을 쓴다
  else buy++;
}
console.log(buy);`,
  },
  {
    id: 'DS-0205', title: '벽지에 숨은 무늬', level: '기초', tags: ['부분 문자열', '겹침'],
    statement: '벽지에 글자가 한 줄로 이어져 있습니다. 찾는 무늬가 이어진 그대로 나타나는 자리는 모두 몇 곳인가요? 무늬끼리 겹쳐도 따로 셉니다.',
    spec: { texts: [word(10000, 'aab', '벽지의 글자', 's'), word(100, 'ab', '무늬', 't')] }, shape: 'one', output: '무늬가 시작하는 자리의 수를 출력하세요.',
    samples: [['abababa\naba', '3'], ['wall\nfloor', '0']],
    hidden: [
      ['무늬가 벽지 전체인 경우', 'moon\nmoon', '1'],
      ['무늬가 벽지보다 긴 경우', 'ab\nabab', '0'],
      ['맨 끝에서 끝나는 경우', 'xxabc\nabc', '1'],
      ['마지막 글자만 다른 경우', 'aabaab\naaa', '0'],
      ['같은 글자만 이어진 경우', 'aaaaa\naa', '4'],
      ['겹치는 무늬가 아주 많은 경우', () => 'a'.repeat(10000) + '\n' + 'a'.repeat(100), '9901'],
    ],
    guide: {
      hints: ['무늬가 시작할 수 있는 자리는 어디부터 어디까지인가요?', '시작 자리마다 무늬의 글자를 하나씩 견줍니다. 다른 글자를 만나면 그 자리는 바로 포기합니다.', '시작 자리를 0번부터 벽지의 길이에서 무늬의 길이를 뺀 곳까지 옮깁니다. 모든 글자가 같으면 1을 더하고, 다음 시작은 늘 한 칸 옆입니다.'],
      method: '찾은 다음 무늬의 길이만큼 건너뛰면 겹친 무늬를 놓칩니다. 남은 글자가 무늬보다 짧은 자리에서는 시작할 수 없으므로 반복의 끝을 조심해야 합니다.',
      walk: '1번째, 3번째, 5번째 글자에서 aba가 시작합니다. 서로 겹치지만 모두 세어 3입니다.',
      cost: '많아야 시작 자리 수와 무늬 길이를 곱한 만큼, 100만 번쯤 견줍니다.',
      python: 's.count(t)는 겹치지 않는 것만 셉니다. s.startswith(t, i)로 시작 자리마다 확인하세요.',
      c: 'strncmp(s + i, t, 길이)가 0이면 그 자리에서 무늬가 시작합니다. string.h가 필요합니다.',
      traps: [[[1, 3], '마지막으로 시작할 수 있는 자리도 보는지 확인하세요.'], [[2], '무늬가 더 길면 시작할 자리가 없습니다. 반복 범위가 음수가 되지 않는지 보세요.'], [[4], '무늬의 마지막 글자까지 견줘야 합니다.'], [[5, 6], '찾은 뒤 무늬 길이만큼 건너뛰면 겹친 것을 놓칩니다.']],
    },
    python: raw`count = 0
for i in range(len(s) - len(t) + 1):
    if s.startswith(t, i):
        count += 1
print(count)`,
    c: { top: '#include <string.h>', body: raw`int length = (int)strlen(s), size = (int)strlen(t);
int count = 0;
for (int i = 0; i + size <= length; i++) {
    if (strncmp(s + i, t, (size_t)size) == 0) {
        count++;
    }
}
printf("%d\n", count);` },
    js: raw`let count = 0;
for (let i = 0; i + t.length <= s.length; i++) {
  if (s.startsWith(t, i)) count++;
}
console.log(count);`,
  },
  {
    id: 'DS-0206', title: '겹치지 않는 색실', level: '중급', tags: ['투 포인터', '슬라이딩 윈도우'],
    statement: '색실의 색을 글자로 적어 길게 이었습니다. 이어진 한 토막을 잘라 팔찌를 만드는데, 한 토막에 같은 색이 두 번 들어가면 안 됩니다. 만들 수 있는 가장 긴 토막의 길이를 구하세요.',
    spec: one(100000, 'abcd'), shape: 'one', output: '가장 긴 토막의 길이를 출력하세요.',
    samples: [['abcabbd', '3'], ['zzz', '1']],
    hidden: [
      ['모두 다른 색인 경우', 'qwerty', '6'],
      ['색이 하나인 경우', 'k', '1'],
      ['같은 색이 멀리 떨어져 있는 경우', 'abcdae', '5'],
      ['먼저 나온 같은 색이 이미 토막 밖인 경우', 'abba', '2'],
      ['같은 색만 있는 가장 긴 입력', () => 'a'.repeat(100000), '1'],
      ['색이 돌아가며 나오는 가장 긴 입력', () => repeat(100000, i => 'abcdefghijklmnopqrstuvwxyz'[i % 26], ''), '26'],
    ],
    guide: {
      hints: ['토막의 오른쪽 끝을 한 칸 늘렸더니 색이 겹쳤습니다. 왼쪽 끝은 어디까지 옮겨야 할까요?', '겹친 색이 바로 앞에 나왔던 자리의 다음 칸입니다. 그보다 앞에서 시작하는 토막은 모두 안 됩니다.', '색마다 마지막으로 나온 자리를 기억합니다. 오른쪽 끝을 한 칸씩 옮기며, 그 색이 지금 토막 안에 있으면 왼쪽 끝을 그 다음 칸으로 옮기고 길이를 견줍니다.'],
      method: '왼쪽 끝은 뒤로 돌아가지 않습니다. 마지막으로 나온 자리가 이미 토막보다 앞이면 겹친 것이 아니므로 그대로 둡니다. 두 끝이 앞으로만 가므로 전체를 몇 번이나 다시 볼 일이 없습니다.',
      walk: 'abc까지 3입니다. 다음 a에서 왼쪽 끝이 b로 옮겨 가 bca가 되고, 그 뒤로도 3을 넘지 못합니다.',
      cost: '오른쪽 끝이 한 번만 지나가므로 길이에 비례합니다.',
      python: 'dict에 색마다 마지막 자리를 적습니다. 왼쪽 끝은 max로 정해 뒤로 가지 않게 하세요.',
      c: 'last[26]을 −1로 채워 두면 처음 나온 색을 따로 처리하지 않아도 됩니다.',
      traps: [[[1, 2], '끝까지 겹치지 않으면 전체가 답입니다. 겹쳤을 때만 길이를 견주고 있지 않은지 보세요.'], [[3], '겹친 뒤에도 왼쪽 끝을 겹친 색의 다음 칸으로만 옮기세요. 지금 자리로 옮기면 너무 많이 버립니다.'], [[4], '왼쪽 끝이 뒤로 돌아가면 안 됩니다. 이미 지나친 자리는 겹친 것이 아닙니다.'], [[5, 6], '시작 자리마다 새로 세면 시간이 모자랄 수 있습니다.']],
    },
    python: raw`last = {}  # 색마다 마지막으로 나온 자리
start = 0
best = 0
for i, color in enumerate(s):
    if last.get(color, -1) >= start:  # 지금 토막 안에서 겹쳤다
        start = last[color] + 1
    last[color] = i
    best = max(best, i - start + 1)
print(best)`,
    c: raw`int last[26];  // 색마다 마지막으로 나온 자리
for (int c = 0; c < 26; c++) {
    last[c] = -1;
}
int start = 0, best = 0;
for (int i = 0; s[i] != '\0'; i++) {
    int color = s[i] - 'a';
    if (last[color] >= start) {  // 지금 토막 안에서 겹쳤다
        start = last[color] + 1;
    }
    last[color] = i;
    if (i - start + 1 > best) {
        best = i - start + 1;
    }
}
printf("%d\n", best);`,
    js: raw`const last = new Map(); // 색마다 마지막으로 나온 자리
let start = 0, best = 0;
for (let i = 0; i < s.length; i++) {
  const seen = last.get(s[i]) ?? -1;
  if (seen >= start) start = seen + 1; // 지금 토막 안에서 겹쳤다
  last.set(s[i], i);
  best = Math.max(best, i - start + 1);
}
console.log(best);`,
  },
  {
    id: 'DS-0207', title: '한 글자 떼어 낸 대칭 간판', level: '중급', tags: ['회문', '투 포인터', '경우 나누기'],
    statement: '간판의 글자는 앞에서 읽어도 뒤에서 읽어도 같아야 합니다. 글자를 많아야 하나 떼어 낼 수 있습니다. 어떻게 해야 하는지 알아내세요.',
    spec: one(100000, 'aab'), shape: 'one', output: '그대로 대칭이면 0, 하나를 떼어 내면 대칭이 되면 1, 그래도 안 되면 2를 출력하세요.',
    samples: [['abcda', '2'], ['radkar', '1']],
    hidden: [
      ['글자가 하나인 경우', 'a', '0'],
      ['두 글자가 다른 경우', 'ab', '1'],
      ['왼쪽을 떼어야 하는 경우', 'cabba', '1'],
      ['오른쪽을 떼어야 하는 경우', 'abbac', '1'],
      ['한쪽을 떼면 조금 더 맞다가 틀리는 경우', 'abcbab', '1'],
      ['두 곳이 어긋난 경우', 'abcdbax', '2'],
      ['가장 긴 대칭 간판', () => 'a'.repeat(100000), '0'],
      ['한가운데가 어긋난 가장 긴 간판', () => 'a'.repeat(49999) + 'b' + 'a'.repeat(50000), '1'],
    ],
    guide: {
      hints: ['양 끝에서 견주다 처음으로 다른 두 글자를 만났습니다. 떼어 낼 후보는 몇 개인가요?', '왼쪽 것과 오른쪽 것, 둘뿐입니다. 이미 짝이 맞은 바깥쪽 글자는 떼어도 도움이 되지 않습니다.', '양 끝에서 좁혀 오다 다른 곳을 만나면, 왼쪽을 뺀 나머지와 오른쪽을 뺀 나머지가 각각 대칭인지 확인합니다. 하나라도 대칭이면 1, 둘 다 아니면 2입니다.'],
      method: '어긋난 곳을 처음 만났을 때 두 경우를 모두 확인해야 합니다. 다음 글자 하나만 보고 한쪽을 고르면 그쪽이 나중에 틀릴 수 있습니다. 두 번째로 어긋나면 더 뗄 수 없으므로 확인은 한 번씩이면 됩니다.',
      walk: '양 끝 a는 같고 b와 d가 다릅니다. b를 빼면 cd, d를 빼면 bc가 남는데 둘 다 대칭이 아니므로 2입니다.',
      cost: '한 번 좁혀 오고 나머지를 두 번 확인하므로 길이에 비례합니다.',
      python: '남은 부분 part와 part[::-1]을 견주면 대칭인지 바로 알 수 있습니다.',
      c: '두 자리를 받아 대칭인지 알려 주는 함수를 만들어 두면 두 경우에 똑같이 씁니다.',
      traps: [[[1, 7], '처음부터 대칭이면 1이 아니라 0입니다.'], [[2, 3, 4, 8], '왼쪽과 오른쪽을 모두 떼어 보아야 합니다. 두 글자뿐이면 하나만 남아 대칭입니다.'], [[5], '다음 글자가 맞는 쪽을 골랐다가 뒤에서 틀릴 수 있습니다. 한쪽이 틀리면 다른 쪽도 확인하세요.'], [[6], '하나만 뗄 수 있습니다. 어긋날 때마다 떼고 있지 않은지 보세요.']],
    },
    python: raw`left, right = 0, len(s) - 1
while left < right and s[left] == s[right]:
    left += 1
    right -= 1
if left >= right:
    print(0)
else:
    without_left = s[left + 1:right + 1]
    without_right = s[left:right]
    if without_left == without_left[::-1] or without_right == without_right[::-1]:
        print(1)
    else:
        print(2)`,
    c: { top: raw`#include <string.h>

int mirrored(int left, int right) {
    while (left < right) {
        if (s[left] != s[right]) {
            return 0;
        }
        left++;
        right--;
    }
    return 1;
}`, body: raw`int left = 0, right = (int)strlen(s) - 1;
while (left < right && s[left] == s[right]) {
    left++;
    right--;
}
if (left >= right) {
    printf("0\n");
} else if (mirrored(left + 1, right) || mirrored(left, right - 1)) {
    printf("1\n");
} else {
    printf("2\n");
}` },
    js: raw`const isMirror = text => text === [...text].reverse().join('');
let left = 0, right = s.length - 1;
while (left < right && s[left] === s[right]) {
  left++;
  right--;
}
if (left >= right) console.log(0);
else if (isMirror(s.slice(left + 1, right + 1)) || isMirror(s.slice(left, right))) console.log(1);
else console.log(2);`,
  },
]);
