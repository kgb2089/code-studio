import type { GrammarContent } from '../types';
import { program, raw, starter } from './program';

const switches = raw`int q, state = 0;
scanf("%d", &q);
for (int i = 0; i < q; i++) {
    char word[10];
    int k;
    scanf("%9s %d", word, &k);
`;
const text = ['stdio.h', 'string.h'];

export default {
  parts: [
    {
      title: '같은 자리끼리 견주기',
      text: ['컴퓨터 안의 정수는 0과 1이 늘어선 비트입니다. **비트 연산자**는 두 수를 이진수로 놓고 **같은 자리끼리** 계산합니다. 받아올림이 없어서 자리마다 따로 보면 됩니다.',
        '`&`는 둘 다 1일 때 1, `|`는 하나라도 1이면 1, `^`는 **서로 다를 때** 1입니다. 6은 0110, 3은 0011이므로 `6 & 3`은 0010, `6 | 3`은 0111, `6 ^ 3`은 0101입니다.'],
      code: program(raw`int a = 6, b = 3;  // 0110, 0011
printf("%d\n", a & b);
printf("%d\n", a | b);
printf("%d\n", a ^ b);`),
      output: '2\n7\n5',
    },
    {
      title: '왼쪽과 오른쪽으로 밀기',
      text: ['`x << n`은 모든 비트를 왼쪽으로 n칸 밀고 빈자리를 0으로 채웁니다. 한 칸 밀 때마다 **2배**가 됩니다. `x >> n`은 오른쪽으로 밀고, 밀려난 비트는 버립니다. 0 이상의 수에서는 **2로 나눈 몫**과 같습니다.',
        '계산한 값을 돌려줄 뿐 x는 바뀌지 않습니다. x를 바꾸려면 `x = x << 1;`이나 `x <<= 1;`로 적습니다.'],
      code: program(raw`int x = 13;  // 1101
printf("%d %d\n", x << 1, x << 3);
printf("%d %d\n", x >> 1, x >> 2);
x >>= 3;
printf("%d\n", x);`),
      output: '26 104\n6 3\n1',
    },
    {
      title: '한 비트만 켜고 끄기',
      text: ['`1 << k`는 **오른쪽에서 k번째**(0번부터) 비트만 1인 수입니다. 이렇게 골라 낼 자리에만 1을 둔 수를 **마스크**라고 합니다. 켜기는 `x | mask`, 뒤집기는 `x ^ mask`, 켜져 있는지는 `x & mask`로 봅니다.',
        '끄려면 그 자리만 0인 마스크가 필요합니다. `~`는 모든 비트를 뒤집으므로 `x & ~mask`라고 적습니다.'],
      code: program(raw`int light = 5;       // 0101
light |= 1 << 1;     // 1번을 켠다
printf("%d\n", light);
light &= ~(1 << 2);  // 2번을 끈다
printf("%d\n", light);
light ^= 1 << 0;     // 0번을 뒤집는다
printf("%d\n", light);
printf("%s\n", light & (1 << 1) ? "켜짐" : "꺼짐");`),
      output: '7\n3\n2\n켜짐',
    },
    {
      title: '모두 뒤집기와 음수',
      text: ['`~5`는 -6입니다. 음수는 **2의 보수**로 적으므로 모든 비트를 뒤집은 `~x`는 언제나 `-x - 1`과 같습니다. 그래서 `-1`은 모든 비트가 1인 수입니다.',
        '아래 여덟 비트만 보고 싶으면 `& 0xFF`를 붙입니다. 0xFF는 16진수로 적은 255이고 1이 여덟 개입니다. 비트를 다룰 때는 부호가 없는 `unsigned`를 쓰면 헷갈릴 일이 적습니다.'],
      code: program(raw`int x = 5;
printf("%d %d\n", ~x, -x - 1);
printf("%d %X\n", ~x & 0xFF, ~x & 0xFF);
printf("%d\n", -1 & 0xF);`),
      output: '-6 -6\n250 FA\n15',
    },
    {
      title: '위쪽 비트로 크기 나누기',
      text: ['0부터 255까지는 여덟 비트입니다. 7칸을 밀면 **맨 위 비트 하나**만 남으므로 128 이상이면 1, 아니면 0입니다. `if`를 쓰지 않고도 절반을 기준으로 나눌 수 있습니다.',
        '6칸을 밀면 위의 두 비트가 남아 네 구간으로 나뉩니다. 사진의 밝기를 몇 단계로 줄일 때 쓰는 방법입니다.'],
      code: program(raw`int level[4] = {40, 127, 128, 230};
for (int i = 0; i < 4; i++) {
    printf("%d %d\n", level[i] >> 7, level[i] >> 6);
}`),
      output: '0 0\n0 1\n1 2\n1 3',
    },
  ],
  mistakes: [
    { wrong: 'if (n & 1 == 0)', why: '==가 &보다 먼저 계산되어 n & (1 == 0), 곧 언제나 0입니다. 비트 연산은 괄호로 묶어 (n & 1) == 0으로 적습니다.' },
    { wrong: 'if (n && 4)', why: '&&는 두 값이 0이 아닌지만 봅니다. 4는 늘 0이 아니므로 n이 0이 아니면 모두 참입니다. 비트를 확인할 때는 &를 하나만 적습니다.' },
    { wrong: 'x << 2;', why: '계산한 값을 버렸습니다. x는 그대로입니다. x <<= 2;로 적어야 바뀝니다.' },
    { wrong: 'int big = 1 << 40;', why: 'int는 32비트라서 그보다 많이 밀 수 없습니다. 결과가 정해져 있지 않습니다. 더 큰 수가 필요하면 1LL << 40처럼 long long을 밉니다.' },
  ],
  questions: [
    {
      id: 'C-1301', form: 'output', level: '입문', title: '세 연산자의 답',
      ask: '12와 10을 네 자리 이진수로 적은 다음 출력을 적어 보세요.',
      code: program(raw`int a = 12, b = 10;
printf("%d\n", a & b);
printf("%d\n", a | b);
printf("%d\n", a ^ b);`),
      output: '8\n14\n6',
      hint: '12는 8 + 4, 10은 8 + 2입니다. 둘 다 가진 것은 무엇인가요?',
      explain: '12는 1100, 10은 1010입니다. 둘 다 1인 자리는 1000이라 8, 하나라도 1인 자리는 1110이라 14, 서로 다른 자리는 0110이라 6입니다. a | b는 언제나 (a & b) + (a ^ b)와 같으므로 8 + 6 = 14로 검산할 수 있습니다.',
    },
    {
      id: 'C-1302', form: 'output', level: '기초', title: '밀어도 그대로인 것',
      ask: '어느 줄에서 x가 실제로 바뀌는지 살피며 출력을 적어 보세요.',
      code: program(raw`int x = 11;
printf("%d\n", x << 2);
printf("%d\n", x >> 1);
printf("%d\n", x);
x >>= 2;
x <<= 2;
printf("%d\n", x);`),
      output: '44\n5\n11\n8',
      hint: '오른쪽으로 밀 때 버려진 비트는 다시 왼쪽으로 밀면 돌아오나요?',
      explain: '11은 1011입니다. 왼쪽으로 2칸이면 4배인 44, 오른쪽으로 1칸이면 5입니다. 두 줄 모두 값을 출력만 했으므로 x는 11 그대로입니다. x >>= 2로 10, 곧 2가 되면서 아래 두 비트를 잃었고, 다시 밀면 그 자리에 0이 들어와 8입니다.',
    },
    {
      id: 'C-1303', form: 'output', level: '중급', title: '하나씩 사라지는 1',
      ask: 'n과 n - 1을 이진수로 나란히 적으며 따라가 보세요.',
      code: program(raw`int n = 44, count = 0;
while (n != 0) {
    n = n & (n - 1);
    count++;
    printf("%d\n", n);
}
printf("%d\n", count);`),
      output: '40\n32\n0\n3',
      hint: '44는 101100이고 43은 101011입니다. 어느 자리부터 달라지나요?',
      explain: 'n에서 1을 빼면 가장 오른쪽의 1이 0이 되고 그 아래가 모두 1이 됩니다. 둘을 &로 묶으면 그 1만 사라집니다. 101100, 101000, 100000, 0으로 줄어 40, 32, 0이 나오고, 세 번 만에 끝났으므로 1은 3개입니다. 2의 거듭제곱인지는 n & (n - 1)이 0인지로 알 수 있습니다.',
    },
    {
      id: 'C-1304', form: 'blank', level: '입문', title: '3번을 켜고 1번을 끄기',
      ask: '3번 비트는 **켜고**, 1번 비트는 **끄도록** 빈칸을 채우세요. 이미 켜져 있거나 꺼져 있을 때도 맞아야 합니다.',
      code: program(raw`int state = 6;
state [[1]] 1 << 3;
state &= [[2]](1 << 1);
printf("%d\n", state);`),
      answers: [['|='], ['~']],
      output: '12',
      variants: [{ from: 'state = 6', to: 'state = 11', output: '9' }, { from: 'state = 6', to: 'state = 0', output: '8' }],
      hint: '더하기는 이미 켜진 비트를 다시 더하면 다른 자리까지 바뀝니다. 끌 때는 그 자리만 0인 수가 필요합니다.',
      explain: '|=는 이미 1인 자리도 그대로 1로 둡니다. 끌 때는 1 << 1을 뒤집은 ~(1 << 1)과 &를 합니다. 그러면 1번만 0이 되고 나머지는 그대로입니다. 6은 0110이므로 1110을 거쳐 1100, 곧 12입니다.',
    },
    {
      id: 'C-1305', form: 'blank', level: '기초', title: '가운데 네 비트만',
      ask: '16진수 세 자리 가운데 **가운데 자리**만 꺼내도록 빈칸을 채우세요. 16진수 한 자리는 네 비트입니다.',
      code: program(raw`unsigned int color = 0x3A7;
unsigned int middle = (color >> [[1]]) & [[2]];
printf("%X\n", middle);`),
      answers: [['4'], ['0xF', '15', '0xf']],
      output: 'A',
      variants: [{ from: '0x3A7', to: '0x5C1', output: 'C' }, { from: '0x3A7', to: '0xF08', output: '0' }],
      hint: '먼저 꺼낼 자리를 맨 아래로 내린 다음, 그 위에 남은 비트를 지웁니다.',
      explain: '4칸을 밀면 맨 아래 자리가 버려져 0x3A가 됩니다. 아직 3이 남아 있으므로 1이 네 개인 0xF와 &를 해서 A만 남깁니다. 빨강, 초록, 파랑을 한 수에 담은 색에서 하나씩 꺼낼 때도 같은 방법을 씁니다.',
    },
    {
      id: 'C-1306', form: 'bug', level: '입문', title: '늘 켜져 있는 등',
      ask: '3은 2번 비트가 꺼져 있으므로 "꺼짐"을 바랐는데 "켜짐"이 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int light = 3;
int mask = 1 << 2;
if (light && mask) {
    printf("켜짐\n");
} else {
    printf("꺼짐\n");
}`),
      lines: [6],
      output: '꺼짐',
      actual: { output: '켜짐' },
      fixed: program(raw`int light = 3;
int mask = 1 << 2;
if (light & mask) {
    printf("켜짐\n");
} else {
    printf("꺼짐\n");
}`),
      hint: '&&는 비트를 보나요, 두 값이 0이 아닌지를 보나요?',
      explain: '&&는 논리 연산자입니다. 3도 4도 0이 아니므로 참입니다. 비트 연산자 &는 0011과 0100에서 겹치는 자리를 찾고, 겹치는 자리가 없어 0, 곧 거짓입니다. 한 글자 차이이고 오류도 나지 않아 찾기 어렵습니다.',
    },
    {
      id: 'C-1307', form: 'bug', level: '중급', title: '짝수가 홀수로',
      ask: '6을 넣어 "짝수"를 바랐는데 "홀수"가 나옵니다. 고쳐야 할 줄을 고르세요.',
      code: program(raw`int n = 6;
if (n & 1 == 0) {
    printf("짝수\n");
} else {
    printf("홀수\n");
}`),
      lines: [5],
      output: '짝수',
      actual: { output: '홀수' },
      fixed: program(raw`int n = 6;
if ((n & 1) == 0) {
    printf("짝수\n");
} else {
    printf("홀수\n");
}`),
      hint: '==와 & 가운데 무엇이 먼저 계산될까요?',
      explain: '&, ^, |는 ==와 <보다 나중에 계산됩니다. 그래서 1 == 0이 먼저 0이 되고 n & 0은 언제나 0, 거짓입니다. 어떤 수를 넣어도 홀수라고 나옵니다. 비트 연산을 견줄 때는 (n & 1) == 0처럼 괄호로 묶습니다.',
    },
    {
      id: 'C-1308', form: 'write', level: '입문', title: '같은 열쇠로 잠그고 풀기',
      ask: '정수 value와 key를 읽으세요. 첫 줄에 `^`로 **잠근 값**을, 둘째 줄에 잠근 값을 같은 열쇠로 다시 `^`한 값을 출력하세요. 두 수는 0 이상 1000000 이하입니다.',
      starter: starter('C-1308', '같은 열쇠로 잠그고 풀기', raw`int value, key;
scanf("%d %d", &value, &key);
// 여기에 코드를 작성하세요.`),
      solution: program(raw`int value, key;
scanf("%d %d", &value, &key);
int locked = value ^ key;
printf("%d\n", locked);
printf("%d\n", locked ^ key);`),
      tests: [{ input: '12 10\n', output: '6\n12' }, { input: '7 7\n', output: '0\n7' }, { input: '5 0\n', output: '5\n5' }, { input: '1000000 1\n', output: '1000001\n1000000' }, { input: '0 255\n', output: '255\n0' }],
      hint: '잠근 값을 변수에 담아 두면 두 번째 줄에서 다시 쓸 수 있습니다.',
      explain: '^는 같은 값을 두 번 하면 원래대로 돌아옵니다. key와 key를 ^하면 0이고, 어떤 값이든 0과 ^하면 그대로이기 때문입니다. 간단한 암호나 RAID 5에서 잃어버린 디스크를 되살리는 패리티가 이 성질을 씁니다.',
    },
    {
      id: 'C-1309', form: 'write', level: '기초', title: '여덟 자리 이진수',
      ask: '0부터 255까지의 정수 n을 읽어 **여덟 자리 이진수**로 출력하세요. 앞의 0도 모두 적습니다. 자리 사이는 띄우지 않습니다.',
      starter: starter('C-1309', '여덟 자리 이진수', raw`int n;
scanf("%d", &n);
// 여기에 코드를 작성하세요.`),
      solution: program(raw`int n;
scanf("%d", &n);
for (int k = 7; k >= 0; k--) {
    printf("%d", (n >> k) & 1);
}
printf("\n");`),
      tests: [{ input: '13\n', output: '00001101' }, { input: '0\n', output: '00000000' }, { input: '255\n', output: '11111111' }, { input: '128\n', output: '10000000' }, { input: '170\n', output: '10101010' }],
      hint: '7번 비트부터 0번 비트까지 차례로, 그 비트를 맨 아래로 내려 하나만 남겨 보세요.',
      explain: '(n >> k) & 1은 k번 비트만 꺼냅니다. 왼쪽부터 적어야 하므로 k를 7에서 0으로 줄입니다. 2로 나누며 나머지를 모으면 거꾸로 나오고 앞의 0도 따로 채워야 합니다. &와 >>를 쓰면 그럴 필요가 없습니다.',
    },
    {
      id: 'C-1310', form: 'write', level: '중급', title: '정수 하나에 담은 스위치',
      ask: '스위치 0번부터 7번이 모두 꺼져 있습니다. 명령 q개를 차례로 처리하세요. `on k`는 켜기, `off k`는 끄기, `flip k`는 뒤집기입니다. 첫 줄에 상태를 담은 정수, 둘째 줄에 **켜진 스위치의 수**를 출력하세요. 배열을 쓰지 말고 정수 하나로 해 보세요.',
      starter: starter('C-1310', '정수 하나에 담은 스위치', switches + raw`    // 여기에 명령을 처리하는 코드를 작성하세요.
}
// 여기에 출력하는 코드를 작성하세요.`, '', text),
      solution: program(switches + raw`    if (strcmp(word, "on") == 0) {
        state |= 1 << k;
    } else if (strcmp(word, "off") == 0) {
        state &= ~(1 << k);
    } else {
        state ^= 1 << k;
    }
}
int count = 0;
for (int k = 0; k < 8; k++) {
    count += (state >> k) & 1;
}
printf("%d\n%d\n", state, count);`, '', text),
      tests: [{ input: '3\non 0\non 3\nflip 0\n', output: '8\n1' }, { input: '1\noff 5\n', output: '0\n0' }, { input: '4\non 2\non 2\nflip 7\nflip 1\n', output: '134\n3' }, { input: '5\nflip 4\noff 4\noff 4\non 6\nflip 6\n', output: '0\n0' },
        { input: '8\n' + Array.from({ length: 8 }, (_, k) => `on ${k}`).join('\n') + '\n', output: '255\n8' }],
      hint: '세 명령 모두 1 << k에서 시작합니다. 이미 켜진 것을 또 켜거나 꺼진 것을 또 끌 때도 맞는지 보세요.',
      explain: '켜기는 |=, 끄기는 &= ~, 뒤집기는 ^=입니다. 더하기와 빼기로 하면 이미 켜진 스위치를 다시 켤 때 다른 스위치까지 바뀝니다. 켜진 수는 비트를 하나씩 꺼내 더하거나, n & (n - 1)로 1을 하나씩 지우며 셉니다. 파일의 권한이나 여러 설정을 정수 하나에 담을 때 이렇게 합니다.',
    },
  ],
} satisfies GrammarContent as GrammarContent;
