import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createWatchIndex, watchChanges, watchClipped, watchValue, type WatchEntry } from '../src/components/variableWatch';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import type { Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';

// 브라우저 메시지 통로와 설치 경로만 대체하고 앱과 같은 워커·WASM을 재사용한다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: TraceResult; error?: string };
let serial = 0;

beforeAll(async () => {
  vi.stubGlobal('__ENGINE_MANIFEST__', { engines: {
    python: { directory: 'pyodide/' }, c: { directory: '@yowasp/clang/gen/' },
  } });
  vi.stubGlobal('self', { postMessage(msg: typeof reply) {
    if (!['status', 'prepared'].includes(msg.type)) reply = msg;
  } });
  await import('../src/workers/python.worker');
  handlers.set('python', self.onmessage as any);
  await import('../src/workers/c.worker');
  handlers.set('c', self.onmessage as any);
});
afterAll(() => vi.unstubAllGlobals());

async function trace(language: Language, code: string, { stdin = '', breakpoints }: { stdin?: string; breakpoints?: number[] } = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: { type: 'trace', id, baseUrl: path.resolve('node_modules'), filename, code, stdin,
    files: { [filename]: code }, maxSteps: 800, ...(breakpoints ? { breakpoints } : {}) } });
  expect(reply.id).toBe(id);
  expect(reply.type, reply.error).toBe('trace-result');
  expect(reply.result.ok, reply.result.stderr).toBe(true);
  return reply.result;
}
async function watch(language: Language, code: string, keys: string[], options: Parameters<typeof trace>[2] = {}) {
  const { steps } = await trace(language, code, options);
  const index = createWatchIndex(steps, language);
  return { steps, index, entries: watchChanges(steps, index, keys, { language, stops: !!options.breakpoints, source: code }) };
}
/** `줄 이름 변화` 한 줄로 적어 비교한다. */
const brief = (e: WatchEntry) => [e.line, e.key.split('|')[1] + (e.call ? '#' + e.call : ''), e.first ? (e.first === 'argument' ? '받음 ' : '처음 ') + e.display
  : e.changes.map(c => `${c.path}:${c.before ?? '없음'}>${c.after ?? '없음'}`).join(',') + (e.more ? `+${e.more}` : '') + (e.rebound ? '!' : '')].join(' ');

describe.each(['python', 'c'] as const)('%s · 모든 변수의 변화', lang => {
  const programs = [
    ...ALL_LEARNING_TOPICS.map(t => [t.id, lang === 'python' ? t.pythonCode : t.cCode, ''] as const),
    ...problemBank.map(p => [p.id, modelAnswer(p, lang), p.samples[0].input] as const),
  ];
  it.each(programs)('%s', async (_, code, stdin) => {
    const { steps } = await trace(lang, code, { stdin });
    const index = createWatchIndex(steps, lang);
    const entries = watchChanges(steps, index, index.variables.map(v => v.key), { language: lang, stops: false, source: code });
    const source = code.split('\n');
    const known = new Map<string, string>();
    let next = 0;
    for (const step of steps) {
      for (; entries[next]?.step === step.index; next++) known.set(entries[next].key + '#' + entries[next].call, entries[next].display);
      // 찾은 변화만 차례로 따라가도 단계마다 가장 안쪽 호출의 실제 값과 같아야 한다.
      for (const { key } of index.variables) {
        const seen = index.visible(step).filter(v => v.key === key).pop();
        if (seen && ['primitive', 'string', 'null'].includes(seen.variable.value.kind)) {
          expect(known.get(key + '#' + index.callOf(seen.frame)), `${step.index}단계 ${key}`).toBe(seen.variable.value.display);
        }
      }
    }
    expect(next).toBe(entries.length);
    for (const e of entries.filter(x => !x.first)) {
      expect(e.changes.length + Number(e.rebound)).toBeGreaterThan(0);
      expect(e.changes.every(c => c.before !== c.after || c.path === ''), brief(e)).toBe(true);
      // 숫자나 문자열은 그 이름을 적은 줄에서만 바뀐다. C17에서 찾지 못한 줄은 따로 표시한다.
      const value = watchValue(steps[e.step], index, e.key);
      if (value?.kind === 'primitive' && !e.near) expect(source[e.line - 1], brief(e)).toMatch(new RegExp(`\\b${e.key.split('|')[1]}\\b`));
    }
  }, 60000);
});

describe('바뀐 줄과 호출 구분', () => {
  it('Python은 바뀐 값이 보이는 단계보다 앞에서 실행한 줄을 적는다', async () => {
    const { steps, entries } = await watch('python', `total = 0
def add(n):
    global total
    total += n
    return total * 2

result = add(3)
result = add(
    4
)
total = total
`, ['|total', '|result', 'add|n']);
    expect(entries.map(brief)).toEqual(['1 total 처음 0', '2 n#1 받음 3', '4 total :0>3', '7 result 처음 6',
      '2 n#2 받음 4', '4 total :3>7', '8 result :6>14']);
    const at = entries[2].step;
    expect([steps[at - 1].globals, steps[at].globals].map(g => g.find(v => v.name === 'total')!.value.display)).toEqual(['0', '3']);
  });

  it('C17은 실행한 줄을 적고 전역 변수를 함수마다 되풀이하지 않는다', async () => {
    const { index, entries } = await watch('c', `#include <stdio.h>
int total = 0;
int add(int n) {
    total += n;
    return total * 2;
}
int main(void) {
    int result = add(3);
    result = add(4);
    printf("%d\\n", result);
    return 0;
}
`, ['|total', 'main|result', 'add|n']);
    expect(index.variables.map(v => v.scope + v.name)).toEqual(['total', 'add()n', 'main()result']);
    expect(entries.map(brief)).toEqual(['7 total 처음 0', '3 n#1 받음 3', '4 total :0>3', '8 result 처음 6',
      '3 n#2 받음 4', '4 total :3>7', '9 result :6>14']);
  });

  it.each(['python', 'c'] as const)('%s · 재귀 호출의 같은 이름을 호출마다 따로 비교한다', async lang => {
    const code = lang === 'python' ? 'def f(n):\n    r = n * 10\n    if n > 0:\n        f(n - 1)\n    r += 1\n    return r\n\nf(2)\n'
      : '#include <stdio.h>\nint f(int n) {\n    int r = n * 10;\n    if (n > 0) {\n        f(n - 1);\n    }\n    r += 1;\n    return r;\n}\nint main(void) {\n    f(2);\n    return 0;\n}\n';
    const { entries } = await watch(lang, code, ['f|r']);
    const [make, add] = lang === 'python' ? [2, 5] : [3, 7];
    expect(entries.map(brief)).toEqual([`${make} r#1 처음 20`, `${make} r#2 처음 10`, `${make} r#3 처음 0`,
      `${add} r#3 :0>1`, `${add} r#2 :10>11`, `${add} r#1 :20>21`]);
  });

  it('C17의 안쪽 블록에서 가린 같은 이름을 바깥 변수의 변화로 보지 않는다', async () => {
    const { entries } = await watch('c', `int main(void) {
    int x = 1;
    for (int i = 0; i < 2; i++) {
        int x = i * 10;
        x++;
    }
    x += 5;
    return 0;
}
`, ['main|x']);
    expect(entries.map(brief)).toEqual(['2 x 처음 1', '4 x 처음 0', '5 x :0>1', '4 x 처음 10', '5 x :10>11', '7 x :1>6']);
  });

  it('C17에서 단계가 없는 문장은 하나뿐인 후보를 찾고, 여럿이면 확인한 줄로 구분한다', async () => {
    const { entries } = await watch('c', `int main(void) {
    int a[4] = {4, 2, 3, 1};
    int best = 0;
    int pick = 0;
    for (int i = 1; i < 4; i++) {
        if (a[i] < a[best]) best = i; // best = 0
        if (a[i] == 2) pick = 7;
        if (a[i] == 3) pick = 8;
    }
    pick = 0;
    return 0;
}
`, ['main|best', 'main|pick']);
    expect(entries.map(e => brief(e) + (e.near ? '?' : ''))).toEqual(['3 best 처음 0', '4 pick 처음 0', '6 best :0>1', expect.stringMatching(/^\d+ pick :0>7\?$/),
      expect.stringMatching(/^\d+ pick :7>8\?$/), '6 best :1>3', '10 pick :8>0']);
  });

  it('C17에서 조건문과 같은 줄에 써 빠진 중간값을 표시하고, 줄을 나눠 감싸면 모두 찾는다', async () => {
    const code = (loop: string) => `int main(void) {
    int a[4] = {4, 3, 2, 1};
    int best = 0;
    for (int i = 1; i < 4; i++)${loop}
    a[0] = best;
    return 0;
}
`;
    const loose = await watch('c', code('\n        if (a[i] < a[best]) best = i;'), ['main|best']);
    expect(loose.entries.map(e => [brief(e), !!e.unrecorded])).toEqual([['3 best 처음 0', false], ['5 best :0>3', true]]);
    const strict = await watch('c', code(' {\n        if (a[i] < a[best]) {\n            best = i;\n        }\n    }'), ['main|best']);
    expect(strict.entries.map(e => [brief(e), !!e.unrecorded])).toEqual([['3 best 처음 0', false],
      ['6 best :0>1', false], ['6 best :1>2', false], ['6 best :2>3', false]]);
  });

  it('이름이 같은 다른 함수의 변수를 나누고 정의한 줄로 구별한다', async () => {
    const { index } = await watch('python', `class A:
    def put(self, x):
        self.x = x
class B:
    def put(self, x):
        self.x = -x
A().put(1)
B().put(2)
`, []);
    expect(index.variables.filter(v => v.name === 'x').map(v => [v.key, v.scope])).toEqual([['put|x', 'put()'], ['put#2|x', 'put() 5줄']]);
  });

  it('줄이 늘어도 같은 변수를 이어서 고른 것으로 본다', async () => {
    const code = 'def f(n):\n    k = n\n    k += 1\nf(1)\n';
    const before = await watch('python', code, ['f|k']);
    const after = await watch('python', '# 설명\n\n' + code, ['f|k']);
    expect(after.entries.map(e => [e.line - 2, e.changes])).toEqual(before.entries.map(e => [e.line, e.changes]));
  });
});

describe('리스트와 객체의 달라진 곳', () => {
  it('Python의 칸·추가·삭제·교체와 다른 객체를 구분한다', async () => {
    const { entries } = await watch('python', `a = [1, 2, 3]
b = a
b[1] = 9
a.append(4)
a.pop(0)
a = a + []
a = None
a = [[0, 0], [0, 0]]
a[1][0] = 5
a.clear()
`, ['|a']);
    expect(entries.map(brief)).toEqual(['1 a 처음 [1, 2, 3]', '3 a [1]:2>9', '4 a [3]:없음>4', '5 a [0]:1>9,[1]:9>3,[2]:3>4+1',
      '6 a !', '7 a :[9, 3, 4]>None', '8 a :None>[[0, 0], [0, 0]]', '9 a [1][0]:0>5', '10 a [0]:[0, 0]>없음,[1]:[5, 0]>없음']);
  });

  it('딕셔너리의 키, 집합의 원소, 객체의 속성과 튜플', async () => {
    const { entries } = await watch('python', `class Node:
    def __init__(self, value):
        self.value = value
        self.next = None
d = {1: 'a', '1': 'b'}
d['1'] = 'c'
del d[1]
s = {1, 2}
s.add(30)
s.discard(1)
t = (1, 2)
t = (1, 3)
n = Node(3)
n.value = 4
n.next = Node(5)
n.next.value = 6
n = Node(4)
`, ['|d', '|s', '|t', '|n']);
    expect(entries.filter(e => !e.first).map(brief)).toEqual(["6 d ['1']:'b'>'c'", "7 d [1]:'a'>없음", '9 s :없음>30', '10 s :1>없음',
      '12 t [1]:2>3', '14 n .value:3>4', '15 n .next:None>Node(5)', '17 n :Node(4)>Node(4)!'].map(text =>
      text.includes('Node(4)>') ? expect.stringMatching(/^17 n .*!$/) : text));
  });

  it('같은 대상을 다르게 줄여 적은 것은 변화가 아니다', async () => {
    const { entries } = await watch('python', `class N:
    def __init__(self, v):
        self.v = v
        self.next = None
        self.prev = None
head = N(1)
tail = head
for v in (2, 3):
    node = N(v)
    node.prev = tail
    tail.next = node
    tail = node
cur = head
while cur:
    cur = cur.next
`, ['|head']);
    expect(entries.map(brief)).toEqual(['6 head 처음 N 객체', '11 head .next:None>N 객체']);
  });

  it('긴 리스트는 앞부분만 비교하고 길이의 변화를 알린다', async () => {
    const { steps, index, entries } = await watch('python', 'a = list(range(50))\na[45] = 0\na.append(1)\na[2] = 7\nshort = [1]\n', ['|a']);
    expect(entries.map(brief)).toEqual([expect.stringMatching(/^1 a 처음 \[0, 1/), '3 a 길이:50>51', '4 a [2]:2>7']);
    expect([watchClipped(watchValue(steps.at(-1)!, index, '|a')), watchClipped(watchValue(steps.at(-1)!, index, '|short'))]).toEqual([true, false]);
  });

  it('C17의 배열·2차원 배열·문자열·포인터가 가리키는 내용', async () => {
    const { entries } = await watch('c', `#include <stdlib.h>
int main(void) {
    int a[3] = {1, 2, 3};
    int g[2][2] = {{0, 0}, {0, 0}};
    char s[4] = "ab";
    int *p = malloc(2 * sizeof(int));
    p[0] = 1;
    p[1] = 2;
    a[2] = 7;
    g[1][0] = 5;
    s[0] = 'z';
    p[1] = 8;
    free(p);
    p = NULL;
    return 0;
}
`, ['main|a', 'main|g', 'main|s', 'main|p']);
    const changed = entries.filter(e => !e.first).map(brief);
    expect(changed).toEqual(expect.arrayContaining(['9 a [2]:3>7', '10 g [1][0]:0>5', '11 s :"ab">"zb"', '12 p [1]:2>8']));
    expect(changed.filter(text => text.startsWith('13'))).toEqual([]);
    expect(changed.at(-1)).toMatch(/^14 p :0x\w+>NULL$/);
  });
});

describe('중단점 실행', () => {
  it.each(['python', 'c'] as const)('%s · 멈춘 줄과 멈춤 사이에 달라진 값을 적는다', async lang => {
    const code = lang === 'python' ? 't = 0\nfor i in range(9):\n    t += i\n    if i % 3 == 2:\n        x = t\n'
      : 'int main(void) {\n    int t = 0;\n    for (int i = 0; i < 9; i++) {\n        t += i;\n        if (i % 3 == 2) {\n            int x = t;\n            (void)x;\n        }\n    }\n    return 0;\n}\n';
    const line = lang === 'python' ? 5 : 6;
    const { entries } = await watch(lang, code, [lang === 'python' ? '|t' : 'main|t'], { breakpoints: [line] });
    expect(entries.map(brief)).toEqual([`${line} t 처음 3`, `${line} t :3>15`, `${line} t :15>36`]);
  });
});

it('고르지 않으면 찾지 않고, 이번 실행에 없는 변수는 결과가 없다', async () => {
  const { steps, index, entries } = await watch('python', 'x = 1\n', []);
  expect(entries).toEqual([]);
  expect(watchChanges(steps, index, ['f|gone'], { language: 'python', stops: false, source: 'x = 1' })).toEqual([]);
  expect(watchValue(steps[0], index, '|x')).toBeUndefined();
  expect(createWatchIndex([], 'c').variables).toEqual([]);
});
