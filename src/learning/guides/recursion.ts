import type { ConceptGuide } from './types';

export default {
  easy: {
    title: '앞사람에게 물어보기',
    text: ['긴 줄에서 내가 몇 번째인지 알고 싶습니다. 앞사람에게 "몇 번째세요?" 하고 물으면 그 사람도 앞사람에게 묻습니다. 맨 앞사람은 묻지 않고 "1번이요" 합니다. 그 대답이 한 사람씩 1을 더하며 나에게 돌아옵니다. **재귀**는 이렇게 **같은 일을 더 작은 문제로 자기 자신에게 시키는** 방법입니다.',
      '두 가지가 꼭 필요합니다. 맨 앞사람처럼 **묻지 않고 바로 답하는 경우**, 그리고 물을 때마다 **앞으로 한 칸씩 가까워지는 것**입니다. 하나라도 빠지면 영원히 묻기만 합니다.'],
  },
  walk: {
    input: '3',
    intro: '3! = 3 × 2 × 1을 재귀로 구합니다. >는 불러 놓고 기다리는 순서, =은 돌려주는 값입니다.',
    rows: [
      [0, 'factorial(3)은 3 × factorial(2)입니다. factorial(2)를 불러 놓고 기다립니다.', 'factorial(3)'],
      [1, 'factorial(2)도 factorial(1)을 불러 놓고 기다립니다.', 'factorial(3) > factorial(2)'],
      [2, 'factorial(1)은 더 부르지 않습니다. 여기가 끝입니다.', 'factorial(3) > factorial(2) > factorial(1)'],
      [3, '1을 돌려줍니다. 이제부터 거꾸로 돌아옵니다.', 'factorial(3) > factorial(2) > factorial(1)=1'],
      [4, '기다리던 factorial(2)가 2 × 1 = 2를 돌려줍니다.', 'factorial(3) > factorial(2)=2'],
      [5, 'factorial(3)이 3 × 2 = 6을 돌려줍니다.', 'factorial(3)=6'],
      [6, '부른 것이 모두 끝나 답은 6입니다.', '결과 6'],
    ],
    result: '내려갈 때는 곱하지 못하고 3과 2를 기억만 합니다. 곱셈은 돌아올 때 일어납니다. 부를 때마다 n이 따로 있어 factorial(2)의 n이 1이 되는 일은 없습니다.',
  },
  terms: [
    { word: '기저 조건', means: '더 부르지 않고 바로 답하는 경우입니다. 멈추는 곳입니다.' },
    { word: '호출 스택', means: '불러 놓고 기다리는 함수가 쌓인 곳입니다. 나중에 부른 것이 먼저 끝납니다.' },
    { word: '반환', means: '구한 값을 부른 곳에 돌려주고 끝나는 일입니다.' },
    { word: '스택 오버플로', means: '너무 깊이 불러 쌓을 자리가 모자란 것입니다. Python은 보통 1,000번쯤에서 RecursionError를 냅니다.' },
    { word: '팩토리얼', means: '1부터 n까지 모두 곱한 값입니다. n!로 적습니다.' },
  ],
  compare: [
    { other: '반복문', text: '한 줄로 되풀이하는 일은 반복문이 자리도 덜 쓰고 깊이 걱정도 없습니다. 폴더 안의 폴더, 갈라지는 길처럼 모양이 겹겹인 문제는 재귀가 훨씬 짧습니다.' },
    { other: '스택', topic: 'ds-stack', text: '재귀는 컴퓨터가 대신 관리해 주는 스택입니다. 재귀로 쓴 코드는 스택과 반복문으로도 바꿀 수 있습니다.' },
    { other: '동적 계획법', topic: 'algo-dp', text: '피보나치를 그대로 재귀로 풀면 같은 계산을 여러 번 합니다. 구한 값을 적어 두면 한 번씩만 계산합니다.' },
  ],
  mistakes: [
    { wrong: 'def f(n):\n    return n * f(n - 1)', why: '멈추는 경우가 없습니다. n이 0을 지나 끝없이 작아집니다. if n <= 1: return 1을 먼저 적으세요.' },
    { wrong: 'return n * f(n)', why: '문제가 작아지지 않습니다. 부를 때마다 끝에 가까워지는지 확인하세요.' },
    { wrong: 'f(n - 1)만 부르고 return 잊기', why: '구한 값이 버려져 부른 쪽은 None을 받습니다. 돌려받은 값을 써서 다시 돌려줘야 합니다.' },
  ],
  checks: [
    { ask: 'factorial(4)를 구할 때 가장 먼저 값을 돌려주는 것은 무엇인가요?', choices: ['factorial(4)', 'factorial(1)', 'factorial(3)'], answer: 1, why: '나머지는 모두 답을 기다리고 있습니다. 맨 끝까지 간 factorial(1)부터 돌려줍니다.',
      show: { input: '4', step: 4, state: 'factorial(4) > factorial(3) > factorial(2) > factorial(1)=1' } },
    { ask: '재귀에 꼭 있어야 하는 것은 무엇인가요?', choices: ['부르지 않고 끝나는 경우', '반복문', '전역 변수'], answer: 0, why: '끝나는 경우가 없으면 쌓을 자리가 모자랄 때까지 부릅니다.' },
    { ask: 'fib(4) = fib(3) + fib(2)이고 fib(1) = 1, fib(0) = 0이면 fib(4)는 얼마인가요?', choices: ['4', '5', '3'], answer: 2, why: 'fib(2)는 1, fib(3)은 1 + 1 = 2이므로 fib(4)는 2 + 1 = 3입니다.', show: { input: 'fib 4', step: -1, state: '결과 3' } },
  ],
} satisfies ConceptGuide as ConceptGuide;
