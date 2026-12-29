import { raw, repeat, topicSet } from './spec';

export default topicSet('algo-dp', '동적 계획법', [
  {
    id: 'AL-1301', title: '빠진 디딤돌 건너기', level: '입문', tags: ['경우의 수', '점화식'],
    statement: '개울에 디딤돌 N개를 한 줄로 놓았는데 몇 개는 빠졌습니다. 물가에서 떠나 한 번에 한 칸이나 두 칸씩 앞으로 가서 마지막 N번째 돌에 서려고 합니다. 빠진 자리는 밟을 수 없지만 뛰어넘을 수는 있습니다. 가는 방법은 몇 가지인가요?',
    spec: { head: [{ name: 'n', what: '디딤돌의 자리 수', low: 1, high: 10000 }], lists: [{ name: 'a', count: 'n', what: '자리의 상태', low: 0, high: 1 }],
      extra: { note: '돌이 있으면 0, 빠졌으면 1입니다.', fix: ({ lists }, { chance }) => { lists.a[0] = lists.a[0].map(() => chance(0.2) ? 1 : 0); } } }, shape: 'one', output: '방법의 수를 1,000,007로 나눈 나머지를 출력하세요.',
    samples: [['4\n0 0 0 0', '5'], ['3\n1 1 0', '0']],
    hidden: [
      ['가운데 돌이 빠진 경우', '5\n0 0 1 0 0', '2'],
      ['마지막 돌이 빠진 경우', '3\n0 0 1', '0'],
      ['첫 돌이 빠진 경우', '4\n1 0 0 0', '2'],
      ['한 칸 걸러 빠진 경우', '6\n1 0 1 0 1 0', '1'],
      ['돌이 아주 많은 경우', () => '10000\n' + repeat(10000, () => 0), () => { let [one, two] = [1, 1]; for (let i = 1; i < 10000; i++) [one, two] = [two, (one + two) % 1000007]; return String(two); }],
    ],
    guide: {
      hints: ['4번째 돌에 서기 바로 앞에는 어느 돌에 있었나요?', '어떤 돌에 서는 방법의 수는 바로 앞 두 자리에 서는 방법의 수를 더한 것입니다. 빠진 자리는 0가지입니다.', '물가를 1가지로 두고 시작합니다. 자리마다 빠졌으면 0을, 아니면 앞의 두 값을 더해 적습니다. 더할 때마다 나머지를 구합니다. 마지막 자리의 값이 답입니다.'],
      method: '앞쪽의 답을 적어 두면 뒤쪽의 답을 더하기 한 번으로 얻습니다. 모든 길을 하나씩 세지 않아도 됩니다.',
      walk: '돌마다 1, 2, 3, 5가지입니다. 마지막 돌에 서는 방법은 5가지입니다.',
      cost: '자리마다 한 번씩 계산하므로 자리의 수만큼입니다.',
      python: '앞의 두 값만 기억하면 되므로 리스트가 없어도 됩니다.',
      c: '물가를 0번으로 두면 배열의 번호와 돌의 번호가 같아집니다.',
      traps: [[[1, 3], '빠진 자리는 밟을 수 없을 뿐 뛰어넘을 수 있습니다. 하나라도 빠졌다고 0가지가 되지는 않습니다.'], [[2], '마지막 돌이 빠졌으면 설 수 없습니다.'], [[4], '두 칸씩만 갈 수 있는 경우도 세어야 합니다.'], [[5], '앞에서 구한 답을 다시 쓰지 않으면 끝나지 않습니다. 나머지도 잊지 마세요.']],
    },
    python: raw`before, now = 0, 1  # 물가에 서는 방법은 1가지
for missing in a:
    before, now = now, 0 if missing else (before + now) % 1000007
print(now)`,
    c: raw`static int ways[10001];
ways[0] = 1;  // 물가에 서는 방법
for (int i = 1; i <= n; i++) {
    if (a[i - 1] == 0) {
        ways[i] = (ways[i - 1] + (i > 1 ? ways[i - 2] : 0)) % 1000007;
    }
}
printf("%d\n", ways[n]);`,
    js: raw`let before = 0, now = 1; // 물가에 서는 방법은 1가지
for (const missing of a) {
  [before, now] = [now, missing === 1 ? 0 : (before + now) % 1000007];
}
console.log(now);`,
  },
  {
    id: 'AL-1302', title: '가장 적은 동전으로 내기', level: '입문', tags: ['최소 개수', '작은 금액부터'],
    statement: '값이 서로 다른 동전이 N종류 있고, 종류마다 얼마든지 쓸 수 있습니다. 정확히 K원을 내려면 동전이 적어도 몇 개 필요한가요?',
    spec: { head: [{ name: 'n', what: '동전 종류의 수', low: 1, high: 100, small: [1, 4] }, { name: 'k', what: '낼 금액', low: 1, high: 10000, small: [1, 25] }], lists: [{ name: 'a', count: 'n', what: '동전의 값', low: 1, high: 10000, small: [1, 9], order: '서로 다름' }] }, shape: 'one', output: '동전의 가장 적은 수를 출력하세요. 낼 수 없으면 -1을 출력하세요.',
    samples: [['3 11\n1 5 10', '2'], ['1 3\n2', '-1']],
    hidden: [
      ['가장 큰 동전부터 쓰면 손해인 경우', '3 6\n1 3 4', '2'],
      ['큰 동전을 쓰면 낼 수 없는 경우', '2 6\n4 3', '2'],
      ['모든 동전이 금액보다 큰 경우', '2 3\n5 7', '-1'],
      ['동전 하나로 되는 경우', '3 8\n2 8 3', '1'],
      ['금액이 아주 큰 경우', '3 9999\n2 7 5', '1429'],
    ],
    guide: {
      hints: ['11원을 낼 때 마지막으로 낸 동전이 10원이라면, 그 앞까지는 얼마를 냈나요?', '마지막 동전을 하나 정하면 나머지는 더 작은 금액의 문제입니다. 작은 금액부터 답을 적어 가세요.', '0원은 0개로 둡니다. 1원부터 K원까지, 동전마다 그 값을 뺀 금액의 답에 1을 더한 것 가운데 가장 작은 것을 적습니다. 낼 수 없는 금액은 아주 큰 수로 둡니다.'],
      method: '큰 금액의 답은 작은 금액의 답으로 만들어집니다. 어떤 동전이 마지막인지 모르므로 모두 해 보고 가장 좋은 것을 고릅니다.',
      walk: '10원과 1원으로 2개면 됩니다. 5원짜리를 쓰면 3개가 필요합니다.',
      cost: '금액마다 동전을 모두 보므로 K에 N을 곱한 만큼입니다.',
      python: '낼 수 없는 금액에 1을 더해도 아주 큰 수로 남도록 정하면 조건이 줄어듭니다.',
      c: '아주 큰 수를 K보다 큰 값으로 정하고, 마지막에 그 값인지 확인하세요.',
      traps: [[[1, 2], '큰 동전부터 쓰는 것이 언제나 가장 적지는 않습니다.'], [[3], '낼 방법이 없으면 −1입니다.'], [[4], '금액과 같은 동전이 있으면 하나입니다.'], [[5], '모든 조합을 하나씩 해 보면 시간이 모자랍니다.']],
    },
    python: raw`NEVER = 10**9
count = [0] + [NEVER] * k  # 금액마다 가장 적은 동전 수
for money in range(1, k + 1):
    for coin in a:
        if coin <= money:
            count[money] = min(count[money], count[money - coin] + 1)
print(count[k] if count[k] < NEVER else -1)`,
    c: raw`static int count[10001];  // 금액마다 가장 적은 동전 수
const int never = 100000;
for (int money = 1; money <= k; money++) {
    count[money] = never;
    for (int i = 0; i < n; i++) {
        if (a[i] <= money && count[money - a[i]] + 1 < count[money]) {
            count[money] = count[money - a[i]] + 1;
        }
    }
}
printf("%d\n", count[k] < never ? count[k] : -1);`,
    js: raw`const count = Array(k + 1).fill(Infinity); // 금액마다 가장 적은 동전 수
count[0] = 0;
for (let money = 1; money <= k; money++) {
  for (const coin of a) {
    if (coin <= money) count[money] = Math.min(count[money], count[money - coin] + 1);
  }
}
console.log(count[k] < Infinity ? count[k] : -1);`,
  },
  {
    id: 'AL-1303', title: '가장 기분 좋은 며칠', level: '기초', tags: ['최대 구간 합', '이어 가기'],
    statement: '날마다 기분 점수를 적었습니다. 좋은 날은 양수, 나쁜 날은 음수입니다. 이어진 며칠을 골라 점수를 모두 더한 값이 가장 크게 하세요. 적어도 하루는 골라야 합니다.',
    spec: { head: [{ name: 'n', what: '날의 수', low: 1, high: 100000 }], lists: [{ name: 'a', count: 'n', what: '점수', low: -1000, high: 1000, small: [-7, 3] }] }, shape: 'one', output: '점수의 합 가운데 가장 큰 값을 출력하세요.',
    samples: [['6\n-2 4 -1 5 -7 3', '8'], ['1\n5', '5']],
    hidden: [
      ['점수가 모두 음수인 경우', '4\n-3 -1 -4 -2', '-1'],
      ['모든 날을 고르는 경우', '4\n2 1 3 1', '7'],
      ['0점이 가장 좋은 경우', '3\n-5 0 -2', '0'],
      ['나쁜 날을 건너지 않는 것이 나은 경우', '5\n3 -9 4 -1 2', '5'],
      ['날이 아주 많은 경우', () => '100000\n' + repeat(100000, i => i < 100 ? -1000 : 1000), '99900000'],
    ],
    guide: {
      hints: ['넷째 날에서 끝나는 가장 좋은 구간을 안다면, 다섯째 날에서 끝나는 가장 좋은 구간은 어떻게 구하나요?', '그날에서 끝나는 구간은 전날까지의 구간에 이어 붙이거나, 그날부터 새로 시작하거나 둘 가운데 하나입니다.', '그날에서 끝나는 가장 큰 합을 들고 갑니다. 전날의 합이 양수면 더하고, 아니면 버리고 그날의 점수로 시작합니다. 날마다 지금까지의 가장 큰 값과 견줍니다.'],
      method: '구간의 시작을 모두 해 보지 않습니다. 끝나는 날을 정하면 바로 앞의 답 하나만으로 가장 좋은 시작이 정해집니다.',
      walk: '4와 −1과 5를 더하면 8입니다. 앞의 −2나 뒤의 −7을 넣으면 더 작아집니다.',
      cost: '날마다 한 번씩만 계산하므로 날의 수만큼입니다.',
      python: 'max에 두 값을 넣으면 이어 붙이기와 새로 시작하기를 한 줄로 고릅니다.',
      c: '합은 1억을 넘지 않으므로 int로 충분합니다.',
      traps: [[[1, 3], '가장 큰 값을 0에서 시작하면 안 됩니다. 적어도 하루는 골라야 합니다.'], [[2], '끝까지 이어진 구간도 견주어야 합니다.'], [[4], '전날까지의 합이 음수면 이어 붙이지 마세요.'], [[5], '시작과 끝을 모두 해 보면 시간이 모자랍니다.']],
    },
    python: raw`best = ending = a[0]
for score in a[1:]:
    ending = max(ending + score, score)  # 이어 가거나 새로 시작한다
    best = max(best, ending)
print(best)`,
    c: raw`int best = a[0], ending = a[0];
for (int i = 1; i < n; i++) {
    ending = ending > 0 ? ending + a[i] : a[i];  // 이어 가거나 새로 시작한다
    if (ending > best) {
        best = ending;
    }
}
printf("%d\n", best);`,
    js: raw`let ending = a[0], best = a[0];
for (let i = 1; i < n; i++) {
  ending = Math.max(ending + a[i], a[i]); // 이어 가거나 새로 시작한다
  best = Math.max(best, ending);
}
console.log(best);`,
  },
  {
    id: 'AL-1304', title: '배낭에 넣을 물건 고르기', level: '기초', tags: ['배낭 문제', '한 번씩만'],
    statement: '물건 N개마다 무게와 값어치가 있습니다. 배낭에는 무게의 합이 K 이하가 되도록 넣을 수 있고, 물건은 저마다 하나씩뿐입니다. 넣은 물건의 값어치를 모두 더한 값이 가장 크게 하세요.',
    spec: { head: [{ name: 'n', what: '물건 수', low: 1, high: 100, small: [1, 7] }, { name: 'k', what: '배낭의 한도', low: 1, high: 10000, small: [1, 15] }], lists: [{ name: 'items', count: 'n', what: '', cols: [{ what: '무게', low: 1, high: 10000, small: [1, 7] }, { what: '값어치', low: 1, high: 1000, small: [1, 9] }] }] }, shape: 'one', output: '값어치의 합 가운데 가장 큰 값을 출력하세요.',
    samples: [['3 5\n2 3\n3 4\n4 5', '7'], ['1 3\n4 9', '0']],
    hidden: [
      ['좋은 물건을 여러 번 넣고 싶은 경우', '2 9\n3 8\n5 6', '14'],
      ['무게에 견주어 비싼 것부터 넣으면 손해인 경우', '3 10\n6 13\n5 10\n5 10', '20'],
      ['모두 넣을 수 있는 경우', '3 100\n1 5\n2 6\n3 7', '18'],
      ['한도와 무게가 같은 경우', '2 4\n4 9\n1 1', '9'],
      ['물건이 아주 많은 경우', () => '100 10000\n' + repeat(100, i => `${200 + i % 3} 1000`, '\n'), '49000'],
    ],
    guide: {
      hints: ['세 번째 물건을 넣는다면 나머지 두 물건은 무게 얼마 안에서 골라야 하나요?', '한도마다 가장 큰 값어치를 적어 두고, 물건을 하나씩 보며 넣는 것이 나은지 견줍니다.', '한도가 0부터 K까지인 답을 모두 0으로 둡니다. 물건마다 한도를 큰 것부터 작은 것으로 보며, 물건의 무게를 뺀 한도의 답에 값어치를 더한 것이 더 크면 바꿉니다.'],
      method: '한도를 큰 것부터 고치면, 참고하는 작은 한도의 답에는 아직 이 물건이 들어 있지 않습니다. 그래서 한 물건이 두 번 들어가지 않습니다.',
      walk: '무게 2와 3인 물건을 넣어 3과 4를 더하면 7입니다. 무게 4인 물건은 5뿐입니다.',
      cost: '물건마다 모든 한도를 한 번씩 보므로 N에 K를 곱한 만큼입니다.',
      python: 'range를 거꾸로 돌릴 때 물건의 무게까지만 내려가면 됩니다.',
      c: '반복문의 방향이 답을 바꿉니다. K에서 시작해 줄여 가세요.',
      traps: [[[1], '한도를 작은 것부터 고치면 같은 물건이 여러 번 들어갑니다.'], [[2], '값어치를 무게로 나눈 순서로 넣는 방법은 맞지 않습니다.'], [[3, 4], '한도와 꼭 같은 무게도 넣을 수 있습니다.'], [[5], '넣고 빼는 모든 방법을 해 보면 끝나지 않습니다.']],
    },
    python: raw`best = [0] * (k + 1)  # 한도마다 가장 큰 값어치
for weight, value in items:
    for limit in range(k, weight - 1, -1):  # 큰 한도부터 고친다
        best[limit] = max(best[limit], best[limit - weight] + value)
print(best[k])`,
    c: raw`static int best[10001];  // 한도마다 가장 큰 값어치
for (int i = 0; i < n; i++) {
    int weight = items[i][0], value = items[i][1];
    for (int limit = k; limit >= weight; limit--) {  // 큰 한도부터 고친다
        if (best[limit - weight] + value > best[limit]) {
            best[limit] = best[limit - weight] + value;
        }
    }
}
printf("%d\n", best[k]);`,
    js: raw`const best = Array(k + 1).fill(0); // 한도마다 가장 큰 값어치
for (const [weight, value] of items) {
  for (let limit = k; limit >= weight; limit--) { // 큰 한도부터 고친다
    best[limit] = Math.max(best[limit], best[limit - weight] + value);
  }
}
console.log(best[k]);`,
  },
  {
    id: 'AL-1305', title: '두 낱말에 함께 숨은 글자', level: '기초', tags: ['최장 공통 부분 수열', '두 겹의 표'],
    statement: '낱말에서 글자를 몇 개 지우고 남은 글자를 순서대로 붙이면 숨은 낱말이 됩니다. 지우지 않아도 됩니다. 두 낱말에 함께 숨어 있는 낱말 가운데 가장 긴 것의 길이를 구하세요.',
    spec: { texts: [{ name: 's', what: '첫째 낱말', max: 1000, chars: 'a-z', pool: 'abc', of: '영어 소문자' }, { name: 't', what: '둘째 낱말', max: 1000, chars: 'a-z', pool: 'abc', of: '영어 소문자' }] }, shape: 'one', output: '가장 긴 길이를 출력하세요. 함께 숨은 낱말이 없으면 0입니다.',
    samples: [['abcde\nace', '3'], ['abc\nxyz', '0']],
    hidden: [
      ['글자는 같지만 순서가 다른 경우', 'abc\ncba', '1'],
      ['두 낱말이 같은 경우', 'level\nlevel', '5'],
      ['같은 글자가 여럿인 경우', 'aabba\nababa', '4'],
      ['한 낱말이 한 글자인 경우', 'z\nxyzzy', '1'],
      ['낱말이 아주 긴 경우', () => 'ab'.repeat(500) + '\n' + 'ba'.repeat(500), '999'],
    ],
    guide: {
      hints: ['두 낱말의 마지막 글자가 같다면 그 글자를 쓰는 것이 언제나 좋을까요?', '두 낱말의 앞부분끼리의 답을 표에 적어 가세요. 마지막 글자가 같은지에 따라 바로 앞의 칸에서 답이 나옵니다.', '첫째 낱말의 앞 i글자와 둘째 낱말의 앞 j글자의 답을 칸에 적습니다. 마지막 글자가 같으면 둘 다 하나씩 줄인 칸에 1을 더합니다. 다르면 한쪽만 줄인 두 칸 가운데 큰 것입니다.'],
      method: '마지막 글자가 다르면 적어도 한쪽의 마지막 글자는 쓰이지 않습니다. 그래서 한쪽을 줄인 두 경우만 보면 충분합니다.',
      walk: 'a, c, e가 두 낱말에 순서대로 들어 있어 3입니다.',
      cost: '표의 칸마다 한 번씩 계산하므로 두 길이를 곱한 만큼입니다.',
      python: '바로 윗줄만 있으면 되므로 줄 하나씩 새로 만들어도 됩니다.',
      c: '가로세로를 하나씩 크게 잡고 첫 줄과 첫 칸을 0으로 두세요.',
      traps: [[[1], '함께 있는 글자의 수를 세는 것이 아닙니다. 순서도 맞아야 합니다.'], [[2], '글자를 지우지 않아도 됩니다.'], [[3], '한 글자를 두 번 쓰지 않았는지 보세요.'], [[4], '짧은 낱말이 한 글자여도 표를 만들 수 있습니다.'], [[5], '지우는 방법을 모두 해 보면 끝나지 않습니다.']],
    },
    python: raw`above = [0] * (len(t) + 1)
for one in s:
    row = [0]
    for j, other in enumerate(t):
        row.append(above[j] + 1 if one == other else max(above[j + 1], row[j]))
    above = row
print(above[-1])`,
    c: raw`static int best[1001][1001];
int i = 0, j = 0;
for (i = 1; s[i - 1]; i++) {
    for (j = 1; t[j - 1]; j++) {
        if (s[i - 1] == t[j - 1]) {
            best[i][j] = best[i - 1][j - 1] + 1;
        } else {
            best[i][j] = best[i - 1][j] > best[i][j - 1] ? best[i - 1][j] : best[i][j - 1];
        }
    }
}
printf("%d\n", best[i - 1][j - 1]);`,
    js: raw`let above = Array(t.length + 1).fill(0);
for (const one of s) {
  const row = [0];
  for (let j = 0; j < t.length; j++) {
    row.push(one === t[j] ? above[j] + 1 : Math.max(above[j + 1], row[j]));
  }
  above = row;
}
console.log(above[t.length]);`,
  },
  {
    id: 'AL-1306', title: '거꾸로 읽어도 같은 이름표', level: '중급', tags: ['구간 DP', '회문'],
    statement: '이름표에 적힌 글자 사이나 양 끝에 새 글자를 끼워 넣어, 앞에서 읽으나 뒤에서 읽으나 똑같은 이름표를 만들려고 합니다. 있던 글자를 지우거나 바꿀 수는 없습니다. 글자를 적어도 몇 개 끼워 넣어야 하나요?',
    spec: { texts: [{ name: 's', what: '이름표', max: 1000, chars: 'a-z', pool: 'abc', of: '영어 소문자' }] }, shape: 'one', output: '끼워 넣는 글자의 가장 적은 수를 출력하세요.',
    samples: [['abca', '1'], ['level', '0']],
    hidden: [
      ['맞는 글자가 하나도 없는 경우', 'abcd', '3'],
      ['한 글자뿐인 경우', 'x', '0'],
      ['두 글자가 다른 경우', 'ab', '1'],
      ['안쪽에서 어긋나는 경우', 'aabcbcaa', '1'],
      ['한쪽만 여러 번 건너뛰는 경우', 'aaab', '1'],
      ['이름표가 아주 긴 경우', () => 'ab'.repeat(500), '1'],
    ],
    guide: {
      hints: ['양 끝의 글자가 같으면 그 둘은 어떻게 해도 되나요? 다르면 무엇을 끼워야 하나요?', '양 끝이 같으면 안쪽만 풀면 됩니다. 다르면 한쪽 끝의 짝을 끼워 넣고, 나머지를 풉니다.', '어디부터 어디까지인지를 정한 구간마다 답을 적습니다. 양 끝이 같으면 안쪽 구간의 답 그대로입니다. 다르면 왼쪽을 뺀 구간과 오른쪽을 뺀 구간의 답 가운데 작은 것에 1을 더합니다. 짧은 구간부터 채웁니다.'],
      method: '구간의 답은 더 짧은 구간의 답으로 만들어집니다. 길이가 하나 이하인 구간은 0이므로 거기서부터 넓혀 갑니다.',
      walk: '양 끝의 a는 짝이 맞습니다. 안쪽의 b와 c는 다르므로 하나를 끼워 abcba가 됩니다. 답은 1입니다.',
      cost: '구간의 수가 길이의 제곱을 반으로 나눈 만큼이고, 구간마다 한 번씩 계산합니다.',
      python: '시작을 뒤에서부터 정하면 바로 앞에서 구한 한 줄만으로도 채울 수 있습니다.',
      c: '시작을 뒤에서 앞으로, 끝을 시작에서 뒤로 돌리면 필요한 칸이 먼저 채워집니다.',
      traps: [[[1, 5], '짝이 맞지 않는 자리의 수를 세면 안 됩니다. 끼워 넣으면 뒤의 글자들이 밀립니다.'], [[2, 3], '짧은 이름표부터 확인해 보세요.'], [[4], '어느 쪽 끝의 짝을 끼울지에 따라 답이 달라집니다. 둘 다 해 보세요.'], [[6], '같은 구간을 여러 번 풀면 끝나지 않습니다.']],
    },
    python: raw`size = len(s)
need = [0] * size  # need[end] = start부터 end까지의 답
for start in range(size - 2, -1, -1):
    inner = 0  # 양 끝을 뺀 구간의 답
    for end in range(start + 1, size):
        old = need[end]
        if s[start] == s[end]:
            need[end] = inner
        else:
            need[end] = min(need[end], need[end - 1]) + 1
        inner = old
print(need[-1])`,
    c: { top: '#include <string.h>', body: raw`static int need[1001][1001];  // start부터 end까지의 답
int size = (int)strlen(s);
for (int start = size - 2; start >= 0; start--) {
    for (int end = start + 1; end < size; end++) {
        if (s[start] == s[end]) {
            need[start][end] = start + 1 <= end - 1 ? need[start + 1][end - 1] : 0;
        } else {
            int left = need[start + 1][end], right = need[start][end - 1];
            need[start][end] = (left < right ? left : right) + 1;
        }
    }
}
printf("%d\n", need[0][size - 1]);` },
    js: raw`const need = Array(s.length).fill(0); // need[end]는 start부터 end까지의 답
for (let start = s.length - 2; start >= 0; start--) {
  let inner = 0; // 양 끝을 뺀 구간의 답
  for (let end = start + 1; end < s.length; end++) {
    const old = need[end];
    need[end] = s[start] === s[end] ? inner : Math.min(need[end], need[end - 1]) + 1;
    inner = old;
  }
}
console.log(need.at(-1));`,
  },
  {
    id: 'AL-1307', title: '이웃한 모래 더미 합치기', level: '중급', tags: ['구간 DP', '나누는 자리'],
    statement: '모래 더미 N개가 한 줄로 놓여 있습니다. 한 번에 이웃한 두 더미를 합칠 수 있고, 두 더미의 무게를 더한 만큼 힘이 듭니다. 합친 더미는 그 자리에 놓입니다. 모두 한 더미가 될 때까지 드는 힘의 합을 가장 작게 하세요.',
    spec: { head: [{ name: 'n', what: '더미의 수', low: 1, high: 100, small: [1, 7] }], lists: [{ name: 'a', count: 'n', what: '무게', low: 1, high: 1000 }] }, shape: 'one', output: '드는 힘의 합을 출력하세요.',
    samples: [['4\n1 2 3 4', '19'], ['1\n5', '0']],
    hidden: [
      ['가장 가벼운 이웃부터 합치면 손해인 경우', '4\n5 4 4 5', '36'],
      ['떨어진 가벼운 더미가 있는 경우', '5\n1 9 9 9 1', '68'],
      ['더미가 두 개인 경우', '2\n8 3', '11'],
      ['모두 같은 무게인 경우', '6\n1 1 1 1 1 1', '16'],
      ['더미가 아주 많은 경우', () => '100\n' + repeat(100, () => 1000), '672000'],
    ],
    guide: {
      hints: ['마지막으로 합칠 때의 두 더미는 처음 줄의 어떤 부분들인가요?', '마지막에 합치는 두 더미의 경계를 정하면, 왼쪽과 오른쪽은 서로 상관없는 더 작은 문제가 됩니다.', '구간마다 답을 적습니다. 구간을 둘로 나누는 자리를 모두 해 보며, 왼쪽 답과 오른쪽 답을 더한 가장 작은 값에 구간 전체의 무게를 더합니다. 짧은 구간부터 채웁니다.'],
      method: '무엇을 먼저 합칠지 고르는 대신 마지막에 무엇을 합칠지를 고릅니다. 구간의 무게는 누적 합으로 바로 구합니다.',
      walk: '1과 2를 합쳐 3, 3과 3을 합쳐 6, 6과 4를 합쳐 10이 듭니다. 모두 19입니다.',
      cost: '구간마다 나누는 자리를 모두 보므로 N의 세제곱을 6으로 나눈 만큼입니다.',
      python: '구간의 길이를 바깥 반복으로 두면 필요한 답이 언제나 먼저 구해져 있습니다.',
      c: '누적 합 배열을 하나 크게 잡으면 구간의 무게를 빼기 한 번으로 구합니다.',
      traps: [[[1, 2], '지금 가장 가벼운 이웃을 고르는 방법은 맞지 않습니다. 나누는 자리를 모두 견주세요.'], [[3], '두 개면 한 번 합치면 끝입니다.'], [[4], '떨어진 더미는 바로 합칠 수 없습니다.'], [[5], '합치는 순서를 모두 해 보면 끝나지 않습니다.']],
    },
    python: raw`reach = [0]
for weight in a:
    reach.append(reach[-1] + weight)
best = [[0] * (n + 1) for _ in range(n + 1)]  # start번부터 end번 앞까지
for size in range(2, n + 1):
    for start in range(n - size + 1):
        end = start + size
        split = min(best[start][middle] + best[middle][end] for middle in range(start + 1, end))
        best[start][end] = split + reach[end] - reach[start]
print(best[0][n])`,
    c: raw`static int reach[101], best[101][101];  // start번부터 end번 앞까지
for (int i = 0; i < n; i++) {
    reach[i + 1] = reach[i] + a[i];
}
for (int size = 2; size <= n; size++) {
    for (int start = 0; start + size <= n; start++) {
        int end = start + size, split = 1000000000;
        for (int middle = start + 1; middle < end; middle++) {
            int cost = best[start][middle] + best[middle][end];
            if (cost < split) {
                split = cost;
            }
        }
        best[start][end] = split + reach[end] - reach[start];
    }
}
printf("%d\n", best[0][n]);`,
    js: raw`const reach = [0];
for (const weight of a) reach.push(reach.at(-1) + weight);
const best = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0)); // start번부터 end번 앞까지
for (let size = 2; size <= n; size++) {
  for (let start = 0; start + size <= n; start++) {
    const end = start + size;
    let split = Infinity;
    for (let middle = start + 1; middle < end; middle++) {
      split = Math.min(split, best[start][middle] + best[middle][end]);
    }
    best[start][end] = split + reach[end] - reach[start];
  }
}
console.log(best[0][n]);`,
  },
]);
