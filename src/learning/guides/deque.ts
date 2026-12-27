import type { ConceptGuide } from './types';

export default {
  easy: {
    title: '양쪽에 문이 있는 복도',
    text: ['좁은 복도에 사람들이 한 줄로 서 있고 양쪽에 문이 있습니다. 앞문으로도 뒷문으로도 들어오고 나갈 수 있습니다. 하지만 가운데 있는 사람이 바로 나갈 수는 없습니다. **덱**은 이렇게 **양 끝에서 모두 넣고 빼는** 자료구조입니다.',
      '한쪽 문만 쓰면 스택이고, 뒤로 들어와 앞으로만 나가면 큐입니다. 덱 하나로 둘을 모두 흉내 낼 수 있습니다. 이름은 양쪽 끝이 열린 큐라는 말(double-ended queue)을 줄인 것입니다.'],
  },
  walk: {
    input: 'push_back 2, push_front 1, push_back 3, pop_front, pop_back',
    intro: '왼쪽이 앞, 오른쪽이 뒤입니다. 어느 문으로 드나드는지 보세요.',
    rows: [
      [1, '뒷문으로 2가 들어옵니다.', '[2]'],
      [2, '앞문으로 1이 들어옵니다. 늦게 왔지만 맨 앞입니다.', '[1, 2]'],
      [3, '뒷문으로 3이 들어옵니다.', '[1, 2, 3]'],
      [4, '앞문으로 1이 나갑니다.', '[2, 3]'],
      [5, '뒷문으로 3이 나갑니다.', '[2]'],
    ],
    result: '가장 먼저 들어온 2가 끝까지 남았습니다. 가운데 있으면 어느 문으로도 나가지 못합니다. 양 끝에서 하는 네 가지 일은 모두 빠릅니다.',
  },
  terms: [
    { word: 'push_front, push_back', means: '앞에 넣기와 뒤에 넣기입니다. Python의 deque에서는 appendleft와 append입니다.' },
    { word: 'pop_front, pop_back', means: '앞에서 빼기와 뒤에서 빼기입니다. Python의 deque에서는 popleft와 pop입니다.' },
    { word: 'dequeue와 deque', means: '글자가 비슷하지만 다릅니다. dequeue는 큐에서 꺼내는 일이고 deque는 이 자료구조의 이름입니다.' },
    { word: '슬라이딩 윈도우', means: '이어진 몇 개를 창처럼 보면서 한 칸씩 옮겨 가는 방법입니다. 앞에서 빠지고 뒤에서 들어오므로 덱이 어울립니다.' },
  ],
  compare: [
    { other: '스택과 큐', topic: 'ds-stack', text: '스택은 한쪽 끝만, 큐는 넣는 끝과 빼는 끝이 정해져 있습니다. 덱은 제한이 없습니다. 자유로운 만큼 어느 끝을 쓰는지 스스로 지켜야 합니다.' },
    { other: '배열', topic: 'ds-array', text: '배열은 번호로 바로 가지만 맨 앞에 넣기가 느립니다. 덱은 양 끝이 빠른 대신 가운데 값을 번호로 찾는 일은 느릴 수 있습니다.' },
  ],
  mistakes: [
    { wrong: '큐로 쓰면서 pop() 부르기', why: 'pop()은 뒤에서 꺼냅니다. 먼저 온 것을 꺼내려면 popleft()입니다.' },
    { wrong: 'deque(maxlen=3)에 네 번째 값 넣기', why: 'Python에서 최대 길이를 정하면 오류 없이 반대쪽 끝의 값이 사라집니다. 일부러 쓰는 것이 아니라면 길이를 정하지 마세요.' },
    { wrong: '가운데 값을 자주 읽고 고치기', why: '덱은 양 끝을 위한 자료구조입니다. 가운데를 자주 쓴다면 리스트가 낫습니다.' },
  ],
  checks: [
    { ask: '빈 덱에 push_back 1, push_front 2, push_front 3을 하면 앞에서부터 어떤 순서인가요?', choices: ['1, 2, 3', '3, 2, 1', '2, 3, 1'], answer: 1, why: '2와 3이 차례로 맨 앞에 들어와 1을 뒤로 보냅니다.',
      show: { input: 'push_back 1, push_front 2, push_front 3', step: -1, state: '[3, 2, 1]' } },
    { ask: '덱을 큐처럼 쓰려면 어떻게 하나요?', choices: ['push_back과 pop_front만 쓴다', 'push_back과 pop_back만 쓴다', 'push_front와 pop_front만 쓴다'], answer: 0, why: '뒤로 들어와 앞으로 나가야 먼저 온 것이 먼저 나갑니다. 나머지 둘은 같은 쪽 끝만 쓰므로 스택이 됩니다.' },
    { ask: '덱에서 느릴 수 있는 일은 무엇인가요?', choices: ['맨 앞에 넣기', '맨 뒤에서 빼기', '한가운데 값 찾기'], answer: 2, why: '양 끝에서 하는 일은 모두 빠르지만 가운데로 바로 가는 길은 보장하지 않습니다.' },
  ],
} satisfies ConceptGuide as ConceptGuide;
