/** AI의 대화창에서 복사한 것과 같은 모양의 답. 앞뒤의 말과 코드 블록 표시도 그대로 둔다. */
export const shelves = {
  title: '빈 화분 사이', topic: '배열', level: '기초',
  statement: '온실 선반에 화분이 한 줄로 놓여 있습니다. 꽃이 핀 화분은 1, 빈 화분은 0입니다. 이어서 놓인 빈 화분이 가장 긴 곳의 길이를 구하세요.',
  input: '첫 줄에 화분 수 N, 다음 줄에 0이나 1이 N개 주어집니다. 1 ≤ N ≤ 1,000', output: '가장 긴 길이를 출력하세요. 빈 화분이 없으면 0을 출력하세요.',
  samples: [{ input: '7\n1 0 0 1 0 0 0', output: '3' }, { input: '3\n1 1 1', output: '0' }],
  tests: [
    { label: '화분이 하나이고 비었을 때', input: '1\n0' }, { label: '화분이 하나이고 피었을 때', input: '1\n1' }, { label: '모두 빈 화분', input: '5\n0 0 0 0 0' }, { label: '맨 앞이 가장 길 때', input: '6\n0 0 0 1 0 0' },
    { label: '맨 끝이 가장 길 때', input: '6\n0 1 0 0 0 0' }, { label: '번갈아 놓였을 때', input: '6\n0 1 0 1 0 1' }, { label: '같은 길이가 둘', input: '7\n0 0 1 1 1 0 0' }, { label: '예시와 같은 입력', input: '3\n1 1 1' },
  ],
  hint: '지금까지 이어진 길이를 기억해 두세요. 꽃을 만나면 어떻게 될까요?',
  answer: 'n = int(input())\npots = input().split()\nbest = now = 0\nfor pot in pots:\n    now = now + 1 if pot == "0" else 0  # 꽃을 만나면 처음부터 센다\n    best = max(best, now)\nprint(best)\n',
  check: 'n = int(input())\npots = input().split()\nbest = 0\nfor i in range(n):\n    for j in range(i, n):\n        if all(pot == "0" for pot in pots[i:j + 1]):\n            best = max(best, j - i + 1)\nprint(best)\n',
};
export const lockers = {
  title: '사물함 열쇠', topic: '이진 탐색 (Binary Search)', level: '기초', statement: '번호가 커지는 순서로 놓인 사물함에서 번호 X가 몇 번째에 있는지 구하세요.',
  input: '첫 줄에 N과 X, 다음 줄에 서로 다른 번호 N개가 작은 것부터 주어집니다. 1 ≤ N ≤ 1,000', output: '몇 번째인지 출력하세요. 없으면 -1을 출력하세요.',
  samples: [{ input: '5 7\n1 3 7 9 12', output: '3' }], tests: [{ label: '없는 번호', input: '3 4\n1 3 5' }, { label: '하나뿐', input: '1 8\n8' }, { label: '맨 앞', input: '4 2\n2 4 6 8' }, { label: '맨 끝', input: '4 8\n2 4 6 8' }],
  hint: '가운데 사물함을 먼저 열어 보세요.',
};
export const cLockers = { ...lockers,
  answer: '#include <stdio.h>\n\nint main(void) {\n    int n, x, a[1000];\n    scanf("%d %d", &n, &x);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    int low = 0, high = n - 1, found = -1;\n    while (low <= high) {\n        int mid = (low + high) / 2;\n        if (a[mid] == x) { found = mid + 1; break; }\n        if (a[mid] < x) low = mid + 1; else high = mid - 1;\n    }\n    printf("%d\\n", found);\n    return 0;\n}\n',
  check: '#include <stdio.h>\n\nint main(void) {\n    int n, x, v, found = -1;\n    scanf("%d %d", &n, &x);\n    for (int i = 1; i <= n; i++) { scanf("%d", &v); if (v == x) found = i; }\n    printf("%d\\n", found);\n    return 0;\n}\n',
};
export const jsLockers = { ...lockers,
  answer: "const [head, row] = require('fs').readFileSync(0, 'utf8').trim().split('\\n');\nconst x = Number(head.split(' ')[1]), a = row.split(' ').map(Number);\nlet low = 0, high = a.length - 1, found = -1;\nwhile (low <= high) {\n  const mid = Math.floor((low + high) / 2);\n  if (a[mid] === x) { found = mid + 1; break; }\n  if (a[mid] < x) low = mid + 1; else high = mid - 1;\n}\nconsole.log(found);\n",
  check: "const [head, row] = require('fs').readFileSync(0, 'utf8').trim().split('\\n');\nconst at = row.split(' ').indexOf(head.split(' ')[1]);\nconsole.log(at < 0 ? -1 : at + 1);\n",
};
export const reply = (language: string, ...problems: object[]) => `요청하신 문제입니다. 두 풀이의 답이 같은지 확인했어요 [참고: 예시는 직접 계산했습니다].\n\n\`\`\`json\n${JSON.stringify({ format: 'code-studio-ai-v1', language, problems }, null, 2)}\n\`\`\`\n\n더 어려운 문제가 필요하면 말씀해 주세요!`;
