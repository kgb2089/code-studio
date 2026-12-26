import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { compareMoments, searchRecord } from '../src/components/recordSearch';
import { ALL_LEARNING_TOPICS } from '../src/learning';
import { modelAnswer } from '../src/learning/modelAnswers';
import { problemBank } from '../src/learning/problemBank';
import type { Language } from '../src/types/ide';
import type { TraceResult, TraceStep, TraceValue } from '../src/types/trace';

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

async function trace(language: Language, code: string, extra: object = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: { type: 'trace', id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '',
    files: { [filename]: code }, maxSteps: 800, ...extra } });
  expect(reply.id).toBe(id);
  expect(reply.type, reply.error).toBe('trace-result');
  return reply.result;
}
const everyLine = (code: string) => code.split('\n').map((_, i) => i + 1);
const visible = (step: TraceStep) => new Map([...step.globals, ...step.frames.at(-1)!.locals].map(v => [v.name, v.value]));

/** 한 줄에서 보이는 변수로 만들 수 있는 조건들 */
function conditionsAt(steps: TraceStep[], lang: Language): string[] {
  const c = lang === 'c';
  const values = [...visible(steps[Math.floor(steps.length / 2)])];
  const of = (test: (v: TraceValue) => unknown) => values.filter(([, v]) => test(v)).map(([name]) => name);
  const ints = of(v => /^(?:int|long long|long)$/.test(v.type) && /^-?\d{1,9}$/.test(v.display)), floats = of(v => /^(?:float|double)$/.test(v.type));
  const lists = of(v => v.kind === 'array' && v.type !== 'set' && v.items?.length && v.items[0].kind === 'primitive');
  const grids = of(v => v.kind === 'array' && v.items?.length && v.items[0].kind === 'array' && v.items[0].items?.length && v.items[0].items[0].kind === 'primitive');
  const nodes = of(v => v.kind === 'pointer'), dicts = of(v => !!v.dictKeys), texts = of(v => v.kind === 'string'), groups = of(v => v.kind === 'array' || v.dictKeys);
  const and = c ? '&&' : 'and', or = c ? '||' : 'or', no = c ? '!' : 'not ';
  const out: string[] = [];
  for (const [k, a] of ints.entries()) {
    const b = ints[(k + 1) % ints.length];
    out.push(`${a} == ${visible(steps[Math.floor(steps.length / 2)]).get(a)!.display}`, `${a} % 3 == 1 ${or} ${a} * 2 - 1 > ${b}`, `(${a} & 1) == 0 ${and} ${no}(${b} < 2)`, `0 <= ${a} - ${b} <= 3`,
      `${a} / (${b} - 1) == 1`, `(${a} ^ ${b}) > ${a} >> 1`.replace(`${a} >> 1`, `(${a} >> 1)`), `-${a} < ~${b}`);
    for (const l of lists) out.push(`${l}[${a}] > ${l}[0]`, `${l}[${a}] == ${b} ${or} ${a} > ${b}`, ...(c ? [] : [`${a} in ${l}`, `${l}[-1] != ${b}`]));
    for (const g of grids) out.push(`${g}[0][${a}] <= ${b}`);
    for (const p of c ? nodes : []) if (/^int\*/.test(values.find(([n]) => n === p)![1].type)) out.push(`${p}[${a}] > ${b}`, `*${p} > ${a}`);
    if (!c) out.push(`${a} // 2 * 2 == ${a}`, ...dicts.map(d => `${a} in ${d} and ${d}[${a}] != ${b}`));
  }
  for (const f of floats) out.push(`${f} * 2 >= 1.5`, `${f} != 0`);
  for (const g of c ? [] : groups) out.push(`len(${g}) % 2 == 0`, `not ${g}`);
  for (const s of c ? [] : texts) out.push(`${s} > 'b'`, `len(${s}) > 1 and ${s}[0] != 'a'`, `'1' in ${s}`);
  for (const p of nodes) {
    out.push(...(c ? [`${p} == NULL`, `${p} != NULL && ${p}->next == NULL`, `${p} != NULL && ${p}->val % 2 == 0`, `${p} != NULL && ${p}->left != NULL`, `${p} != NULL && ${p}->next != NULL && ${p}->next->data > 1`]
      : [`${p} is not None`, `${p}.next is None`, `${p}.val > 2`, `${p}.left is not None and ${p}.left.val < 5`, `${p}.items == []`.replace(' == []', ' is None')]));
  }
  return [...new Set(out)];
}

/** 실행하면서 검사한 결과와 기록에서 찾은 결과를 견준다. 기록에 없어 계산하지 못한 단계만 다를 수 있다. */
describe.each(['python', 'c'] as const)('%s · 조건부 중단점과 같은 결과', lang => {
  const programs = [
    ...ALL_LEARNING_TOPICS.map(t => [t.id, lang === 'python' ? t.pythonCode : t.cCode, ''] as const),
    ...problemBank.map(p => [p.id, modelAnswer(p, lang), p.samples[0].input] as const),
  ];
  it.each(programs)('%s', async (_, code, stdin) => {
    const all = await trace(lang, code, { stdin, breakpoints: everyLine(code) });
    const byLine = new Map<number, TraceStep[]>();
    for (const step of all.steps) byLine.set(step.line, [...byLine.get(step.line) ?? [], step]);
    const plans = [...byLine].map(([line, steps]) => ({ line, steps, list: conditionsAt(steps, lang) })).filter(p => p.list.length);
    // 줄마다 다른 조건을 붙여 한 번 실행할 때 여러 조건을 함께 확인한다.
    for (let round = 0; round < 2; round++) {
      const conditions = Object.fromEntries(plans.map(({ line, list }) => [line, list[(line * 7 + round * 5) % list.length]]));
      const real = await trace(lang, code, { stdin, breakpoints: plans.map(p => p.line), conditions, maxSteps: 800 });
      if (real.truncated || all.truncated) break;
      for (const { line, steps } of plans) {
        const check = real.breakpoints!.checks!.find(c => c.line === line)!;
        const found = searchRecord(all.steps, { line, condition: conditions[line] }, lang, code);
        const label = `${line}줄 ${conditions[line]} | ${JSON.stringify(check)} | ${found.problem}`;
        expect(found.error, label).toBeUndefined();
        if (!check.passed) { expect(found.matches.length, label).toBe(0); continue; }
        const show = (list: TraceStep[]) => list.map(s => s.stdout.length + ':' + s.depth + ':' + s.frames.at(-1)!.locals.filter(v => v.value.kind === 'primitive').map(v => v.name + v.value.display));
        const actual = show(real.steps.filter(s => s.line === line));
        const guess = show(found.matches.map(m => all.steps[m.step]));
        if (!/기록에 남지 않은/.test(found.problem ?? '')) {
          expect(guess, label).toEqual(actual);
          expect(found.failed, label).toBe(check.failed);
        } else {
          for (const item of guess) expect(actual, label).toContain(item);
          expect(actual.length - guess.length, label).toBeLessThanOrEqual(found.failed);
        }
      }
    }
  }, 60000);
});

const found = (result: TraceResult, code: string, lang: Language, line: number | undefined, condition?: string) => {
  const { matches, failed, problem, error } = searchRecord(result.steps, { line, condition }, lang, code);
  return { lines: matches.map(m => result.steps[m.step].line), values: matches.map(m => m.values.map(v => `${v.name}=${v.text}`).join(' ')), failed, problem, error, matches };
};

describe('일반 추적에서 찾기', () => {
  const py = 'def add(a, b):\n    c = a + b\n    return c\n\ntotal = 0\nfor i in range(4):\n    total = add(total, i)\nprint(total)\n';
  it('줄, 조건, 둘 다로 찾고 조건에 나온 변수의 값을 돌려준다', async () => {
    const result = await trace('python', py);
    expect(found(result, py, 'python', 2)).toMatchObject({ lines: [2, 2, 2, 2], values: ['', '', '', ''], failed: 0 });
    expect(found(result, py, 'python', 3, 'c >= 3')).toMatchObject({ values: ['c=3', 'c=3', 'c=6', 'c=6'] }); // 실행 직전과 반환
    expect(found(result, py, 'python', 7, 'i == 2 and total > 0').values).toEqual(['i=2 total=1']);
    const anywhere = found(result, py, 'python', undefined, 'c == 6');
    expect(new Set(anywhere.lines)).toEqual(new Set([3]));
    expect(anywhere.failed).toBeGreaterThan(0);
    expect(anywhere.problem).toContain('c 변수를');
    expect(found(result, py, 'python', 99)).toMatchObject({ lines: [], failed: 0 });
    expect(found(result, py, 'python', 2, 'i = 2')).toMatchObject({ lines: [], error: expect.stringContaining('==') });
    expect(found(result, py, 'python', undefined).matches).toHaveLength(result.steps.length);
  }, 60000);

  it('C17은 실행한 뒤의 값으로 찾고 #define 이름을 쓴다', async () => {
    const code = '#include <stdio.h>\n#define GOAL 6 // 목표\nint main(void) {\n    int total = 0;\n    for (int i = 0; i < 4; i++) {\n        total += i;\n    }\n    printf("%d\\n", total);\n    return 0;\n}\n';
    const result = await trace('c', code);
    expect(found(result, code, 'c', 6, 'total == GOAL')).toMatchObject({ lines: [6], values: ['total=6'], failed: 0 });
    expect(found(result, code, 'c', 6, 'total == GOLD')).toMatchObject({ lines: [], failed: 4, problem: expect.stringContaining('GOLD 변수를') });
  }, 60000);

  it('Python의 큰 수, 문자열, 중첩 자료와 객체를 정확히 비교한다', async () => {
    const code = `class Node:
    kind = 'node'
    def __init__(self, val):
        self.val = val
        self.next = None
head = Node(1)
head.next = Node(2)
head.next.next = Node(3)
big = 2 ** 70
text = "it's 가나다"
long = 'a' * 300
grid = [[1, 2], [3, 4]]
book = {'x': {'y': 5}, 3: 'c', True: 0}
many = list(range(60))
seen = {1, 'b'}
pair = (1, 2)
same = pair
ratio = 7 / 2
flag = True
empty = []
done = 1
`;
    const result = await trace('python', code);
    const last = (condition: string) => {
      const r = searchRecord(result.steps.slice(-1), { condition }, 'python', code);
      return r.failed ? r.problem!.slice(0, 12) : r.matches.length === 1;
    };
    const yes = ['big == 1180591620717411303424', 'big % 10 == 4', "text[5] == '가'", "text[-1] == '다'", "'나' in text", 'len(text) == 8', "text > 'a'", 'grid[1][0] == 3', 'grid[-1][-1] == 4',
      "book['x']['y'] == 5", "book[3] == 'c'", "'x' in book", '4 not in book', 'len(book) == 3', 'many[-1] != 0 or True', 'len(many) == 60', '5 in many', '1 in seen', "'c' not in seen", 'pair == same', 'pair is same', 'pair[1] == 2',
      'ratio == 3.5', 'ratio // 1 == 3', '-7 // 2 == done - 5', '-7 % 3 == done + 1', 'flag', 'flag is True', 'not empty', 'empty == empty', 'head.next.val == 2', 'head.next.next.next is None', 'head.next.next.val == 3', 'head is not None', 'head != None',
      'head.val == 1 and head.next != head', "long[3] == 'a'", "long != 'b'", '1 < ratio < big', '~done == -2', '(done << 3) == 8', "text != 3", 'done == 1.0'];
    expect(yes.filter(condition => last(condition) !== true).map(condition => [condition, last(condition)]))
      .toEqual([['many[-1] != 0 or True', '추적 기록에 남지 않은']]);
    expect(['many[50] == 50', '55 in many', 'len(long) > 3', "long == 'a'", "head.kind == 'node'"].map(last)).toEqual(['추적 기록에 남지 않은', '추적 기록에 남지 않은', '추적 기록에 남지 않은', '추적 기록에 남지 않은', '추적 기록에 남지 않은']
      .map((text, i) => i === 3 ? expect.anything() : text));
    expect(['grid[5] == 1', "book['z'] == 1", 'text < 3', 'done / 0 == 1', 'nothing == 1', 'done.val == 1', 'pair > 1'].map(last)).toEqual(
      ['리스트의 범위를 벗어난', '없는 키나 속성을 읽었', '값의 종류가 달라 비교', '0으로 나눴습니다.', expect.stringContaining('nothing 변수를'), '값의 종류가 달라 비교', '값의 종류가 달라 비교'].map(t => typeof t === 'string' ? expect.stringContaining(t.slice(0, 10)) : t));
  }, 60000);

  it('C17에서 확인할 수 없는 값은 추측하지 않는다', async () => {
    const code = `#include <stdio.h>
#include <stdlib.h>
typedef struct Item { int key; int value; struct Item *next; } Item;
void bump(int *arr) {
    arr[0] += 5;
    arr[1] += 5;
}
int main(void) {
    int data[3] = {1, 2, 3};
    char word[4] = "abc";
    char mark = 'b';
    double half = 0.5;
    Item *item = malloc(sizeof(Item));
    item->key = 7;
    item->value = 9;
    item->next = NULL;
    int *spot = &data[1];
    bump(data);
    int end = 1;
    printf("%d\\n", end);
    free(item);
    return 0;
}
`;
    const result = await trace('c', code);
    const at = (line: number, condition: string) => {
      const r = found(result, code, 'c', line, condition);
      return r.failed ? r.problem!.slice(0, 12) : r.lines.length > 0;
    };
    // 함수 안에서 바뀌는 배열은 호출한 쪽의 옛 기록으로 답하지 않는다.
    expect(at(5, 'arr[0] == 1')).toBe('추적 기록에 남지 않은');
    expect(['data[0] == 6', 'data[2] == 3', '*spot == 7', 'spot[1] == 3', "word[1] == 'b'", 'word[3] == 0', "mark == 'b'", 'mark > 97', 'half * 2 == 1', 'item->key == 7', 'item->next == NULL', 'item != NULL', '3 / 2 == end', '-7 / 2 == -3 && end', '-7 % 3 == -1 && end']
      .map(condition => [condition, at(19, condition)]).filter(([, ok]) => ok !== true)).toEqual([]);
    expect(['item->value == 9', 'data[5] == 0', 'item->next->key == 1'].map(condition => at(19, condition))).toEqual(Array(3).fill('추적 기록에 남지 않은'));
    expect(at(21, 'item->key == 7')).toBe('추적 기록에 남지 않은');
  }, 60000);
});

it('앞쪽만으로 결과가 정해지면 뒤쪽의 아직 없는 변수는 문제 삼지 않는다', async () => {
  const code = 'for i in range(3):\n    a = i\n    late = 5\n';
  const result = await trace('python', code, { breakpoints: [2], conditions: { 2: 'i == 0 or late == 5' } });
  expect(result.steps).toHaveLength(3);
  expect(result.breakpoints!.checks).toEqual([{ line: 2, passed: 3, failed: 0 }]);
}, 60000);

describe('두 시점 비교', () => {
  const at = (result: TraceResult, line: number, nth = 0) => result.steps.filter(s => s.line === line)[nth];
  const rows = (d: ReturnType<typeof compareMoments>) => d.rows.map(r => `${r.scope}|${r.name} ${r.before ?? '없음'} → ${r.after ?? '없음'}${r.changes.map(c => ` ${c.path}:${c.before ?? '없음'}>${c.after ?? '없음'}`).join('')}${r.rebound ? ' !' : ''}`);
  const py = `class Box:
    def __init__(self, n):
        self.n = n

def work(k, box):
    size = k * 2
    box.n += size
    nums.append(size)
    return size

nums = [1, 2]
box = Box(0)
same = 7
first = work(1, box)
print(first)
second = work(3, box)
print(second)
`;
  it('전역 변수의 값, 달라진 칸과 속성, 사이의 출력을 적고 거꾸로도 비교한다', async () => {
    const result = await trace('python', py);
    const a = at(result, 14), b = at(result, 17);
    const forward = compareMoments(a, b, 'python');
    expect(rows(forward)).toEqual(['|nums [1, 2] → [1, 2, 2, 6] [2]:없음>2 [3]:없음>6', '|box Box 객체 → Box 객체 .n:0>8', '|first 없음 → 2', '|second 없음 → 6']);
    expect(forward).toMatchObject({ same: ['same'], otherCalls: [], only: { before: [], after: [] }, output: '2\n' });
    const back = compareMoments(b, a, 'python');
    expect(rows(back)[0]).toBe('|nums [1, 2, 2, 6] → [1, 2] [2]:2>없음 [3]:6>없음');
    expect(back.output).toBe('2\n');
    expect(compareMoments(a, a, 'python').rows).toEqual([]);
  }, 60000);

  it('같은 호출 안에서는 지역 변수를, 다른 호출끼리는 구분해 비교한다', async () => {
    const result = await trace('python', py);
    const inside = compareMoments(at(result, 6), at(result, 8), 'python');
    expect(rows(inside)).toEqual(['|box Box 객체 → Box 객체 .n:0>2', 'work()|box Box 객체 → Box 객체 .n:0>2', 'work()|size 없음 → 2']);
    expect(inside.otherCalls).toEqual([]);
    const calls = compareMoments(at(result, 8, 0), at(result, 8, 1), 'python');
    expect(calls.otherCalls).toEqual(['work()']);
    expect(rows(calls)).toContain('work()|k 1 → 3');
    const out = compareMoments(at(result, 8), at(result, 17), 'python');
    expect(out.only).toEqual({ before: ['work()'], after: [] });
  }, 60000);

  it('C17의 전역·지역 변수와 재귀 깊이가 다른 호출을 비교한다', async () => {
    const code = `#include <stdio.h>
int total = 0;
int down(int n) {
    int twice = n * 2;
    total += twice;
    if (n > 0) {
        down(n - 1);
    }
    return total;
}
int main(void) {
    int a[3] = {1, 2, 3};
    a[1] = down(2);
    printf("%d\\n", a[1]);
    return 0;
}
`;
    const result = await trace('c', code);
    const deep = compareMoments(at(result, 5, 0), at(result, 5, 2), 'c');
    expect(rows(deep)).toEqual(['|total 4 → 6']);
    expect(deep.only).toEqual({ before: [], after: ['down()', 'down()'] });
    const around = compareMoments(at(result, 12), at(result, 14), 'c');
    expect(rows(around)).toEqual(['|total 0 → 6', 'main()|a [1, 2, 3] → [1, 6, 3] [1]:2>6']);
    expect(around.same).toEqual([]);
  }, 60000);
});
