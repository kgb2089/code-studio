import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
import type { ExecutionResult, Language } from '../src/types/ide';
import { createLinkedListTracker } from '../src/components/linkedListSteps';
import type { HeapBlock, TraceStep, TraceResult } from '../src/types/trace';
import outputs from './fixtures/learning-stdout.json';

// 브라우저 메시지 통로와 설치 경로만 대체하고 앱과 같은 워커·WASM을 재사용한다.
const handlers = new Map<Language, (event: { data: unknown }) => Promise<void>>();
let reply: { id: string; type: string; result: ExecutionResult | TraceResult; error?: string };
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

interface Options {
  stdin?: string;
  files?: Record<string, string>;
  maxSteps?: number;
  maxOutputBytes?: number;
}

async function execute<T extends 'run' | 'trace'>(language: Language, type: T, code: string, opts: Options = {}) {
  const filename = language === 'c' ? 'main.c' : 'main.py';
  const id = String(++serial);
  await handlers.get(language)!({ data: {
    type, id, baseUrl: path.resolve('node_modules'), filename, code, stdin: '', ...opts,
    files: { ...opts.files, [filename]: code },
  } });
  expect(reply?.id).toBe(id);
  expect(reply.type, reply.error).toBe(type + '-result');
  return reply.result as T extends 'run' ? ExecutionResult : TraceResult;
}

async function both(language: Language, code: string, opts?: Options) {
  const run = await execute(language, 'run', code, opts);
  const trace = await execute(language, 'trace', code, opts);
  return { run, trace };
}

async function check(lang: Language, code: string, expected: string) {
  const {run, trace} = await both(lang, code);
  for (const r of [run, trace]) expect(r, r.stderr).toMatchObject({ok:true, stdout:expected, stderr:'', exitCode:0});
  expect(trace.truncated).toBe(false);
  const html = (step = trace.steps.at(-1)!) => renderToStaticMarkup(React.createElement(TraceVisualizer, {
    language:lang, isTracing:false, sourceCode:code, traceResult:trace, currentStepIndex:step.index,
    isFullscreen:false, onChangeStep(){}, onRunTrace(){}, onToggleFullscreen(){},
  })).replaceAll('&#x27;',"'").replaceAll('&quot;','"');
  const line = (n: number) => trace.steps.find(s=>s.event==='line' && s.line===n)!;
  return {trace, html, line};
}
function topic(lang: Language, id: string) {
  const t = ALL_LEARNING_TOPICS.find(t=>t.id===id)!;
  return check(lang,lang==='python'?t.pythonCode:t.cCode,outputs[id as keyof typeof outputs][lang]);
}

const py = `class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next
`;
const c = `#include <stdio.h>
#include <stdlib.h>
typedef struct Node { int val; struct Node *next; } Node;
int main(void) {
`;
const wrap = (body: string) => c + body + '\n    return 0;\n}';
const order = (view: string) => [...view.matchAll(/data-chain-value="([^"]*)"/g)].map(m => m[1]);

for (const lang of ['python','c'] as const) {
  const end = lang === 'python' ? 'None' : 'NULL';
  describe(lang, () => {
    it('맨 앞에 붙인 네 노드를 head에서부터 읽고 끝을 구별한다', async () => {
      const {trace,html} = await topic(lang, 'ds-linked-list');
      const step = trace.steps.find(s => s.stdout.includes('40') && !s.heap.some(h=>h.freed))!;
      const view = html(step);
      expect(order(view)).toEqual(['10','20','30','40']);
      expect(view).toContain('data-chain-end="'+end+'"');
    });
    it('이중 연결 리스트에서 양방향 연결 세 쌍을 확인한다',async()=>{
      const {trace,html} = await topic(lang, 'ds-doubly-linked-list');
      const view = html(trace.steps.find(s=>s.stdout.includes('역방향'))!);
      expect(view.match(/data-back-link="true"/g)).toHaveLength(3);
    });
  });
}
it('Python에서 head 이외의 이름 없이도 6개 노드를 기록한다', async () => {
  const {trace} = await check('python', py + `head = None
for i in range(6):
    head = Node(i, head)
print(head.val)`, '5\n');
  expect(trace.steps.at(-1)!.heap.filter(h=>h.typeName==='Node')).toHaveLength(6);
});
it('C17에서 초기화한 지역 노드와 head의 주소를 대조한다', async () => {
  const {html,line} = await check('c',wrap(`    Node b = {2, NULL};
    Node a = {1, &b};
    Node* head = &a;
    printf("%d", head->next->val);`),'2');
  expect(order(html(line(7)))).toEqual(['1','2']);
});

// 화면의 경로와 실제 워커의 변수·필드 기록을 따로 대조한다.
function primary(view: string) {
  return view.split('data-chain="head"')[1]?.split('data-chain="other"')[0].split('</section>')[0] ?? '';
}
for (const lang of ['python', 'c'] as const) {
  const isPy = lang === 'python';
  const end = isPy ? 'None' : 'NULL';
  // Python은 마지막 문장 실행 뒤의 모듈 반환, C17은 반환문 직전이 아닌 대입 직후를 본다.
  const program = async (python: string, native: string) => {
    const code = isPy ? py + python : native.includes('.prev')
      ? wrap(native).replace('*next;', '*next, *prev;') : wrap(native);
    const {html, line, trace} = await check(lang, code, '');
    const step = isPy ? trace.steps.at(-1)! : line(code.split('\n').length - 2);
    expect(step).toBeDefined();
    return {html: () => html(step)};
  };
  const pair = (python: string, native: string) => program(
    'tail = Node(2)\nhead = Node(1, tail)\n' + python,
    '    Node b = {2, NULL};\n    Node a = {1, &b};\n    Node *head = &a, *tail = &b;\n' + native
  );
  describe(isPy ? 'Python 참조' : 'C17 주소', () => {
    it('같은 값을 앞에 붙인 뒤 첫 노드와 별칭을 번호로 구별한다', async () => {
      const {html} = await pair('old = head\nhead = Node(1, old)', `    Node *old = head;
    Node n = {1, old};
    head = &n;`);
      const view = html();
      expect(order(primary(view))).toEqual(['1', '1', '2']);
      expect(view).toContain('기존 첫 노드 앞에 연결');
      expect(new Set([...view.matchAll(/data-node-number="(\d+)"/g)].map(m=>m[1])).size).toBe(3);
      expect(view).toContain('old');
    });
    it('앞에서 뺀 노드와 살아 있는 다음 노드의 공유를 순환으로 오인하지 않는다', async () => {
      const {html} = await pair('old = head\nhead = old.next', '    Node *old = head;\n    head = old->next;');
      const view = html();
      expect(order(primary(view))).toEqual(['2']);
      expect(order(view)).toEqual(['2','1']);
      expect(view).toContain('head 경로 밖');
      expect(view).toContain('연결 → #');
      expect(view).not.toContain('순환 ↩');
      expect(view).not.toContain('노드 #1 해제');
    });
    it('꼬리를 첫 노드에 연결하고 실제 순환 대상 번호를 표시한다', async () => {
      const {html} = await pair('tail.next = head', '    tail->next = head;');
      const view = primary(html());
      expect(order(view)).toEqual(['1','2']);
      const first = view.match(/data-node-number="(\d+)"/)![1];
      expect(view).toContain(`data-chain-end="순환 ↩ #${first}"`);
      expect(view).toContain(`.next ${end} → #${first}`);
    });
    it('자기 순환에 들어가도 노드를 한 번만 그린다', async () => {
      const {html} = await pair('head.next = head', '    head->next = head;');
      expect(order(primary(html()))).toEqual(['1']);
      expect(primary(html())).toContain('순환 ↩');
    });
    it('순환 해제 후 마지막 노드에 언어별 끝 표시를 복구한다', async () => {
      const {html} = await pair('tail.next = head\ntail.next = None', '    tail->next = head;\n    tail->next = NULL;');
      expect(primary(html())).toContain(`data-chain-end="${end}"`);
      expect(primary(html())).not.toContain('순환 ↩');
      expect(primary(html())).toMatch(/\.next #\d+ → (None|NULL)/);
    });
    it('별칭을 통한 값 변경을 해당 노드 한 곳만 강조한다', async () => {
      const {html} = await pair('cur = head.next\ncur.val = -7', '    Node *cur = head->next;\n    cur->val = -7;');
      const view = primary(html());
      expect(order(view)).toEqual(['1','-7']);
      expect(view).toContain('.값 2 → -7');
      expect(view.match(/data-changed="true"/g)).toHaveLength(1);
    });
    it('head가 빈 상태로 바뀌어도 남은 노드로 대체하지 않는다', async () => {
      const {html} = await pair('head = None', '    head = NULL;');
      expect(primary(html())).toContain('빈 리스트');
      expect(order(primary(html()))).toEqual([]);
      expect(html()).toContain('head 경로 밖');
    });
    it('첫 노드만 옮기면 노드 값과 연결 변경 횟수는 늘지 않는다', async () => {
      const {html} = await pair('head = head.next', '    head = head->next;');
      expect(html()).not.toContain('변경/교환');
    });
    it('이중 연결에서 prev를 끊으면 역방향 화살표도 사라진다', async () => {
      const {html} = await program('head = Node(1)\ntail = Node(2)\nhead.prev = None\nhead.next = tail\ntail.prev = head\ntail.prev = None',
        `    typedef int Number;
    Node a = {1, NULL};
    Node b = {2, NULL};
    Node *head = &a;
    a.next = &b;
    b.prev = &a;
    b.prev = NULL;`);
      expect(primary(html())).not.toContain('data-back-link');
      expect(primary(html())).toMatch(/\.prev #\d+ → (None|NULL)/);
    });
    it('기본 예제에서 head 이동과 순회 끝, 마지막 빈 리스트를 확인한다', async () => {
      const {html,trace} = await topic(lang,'ds-linked-list');
      const step = trace.steps.find(s=>s.stdout.includes('40') &&
        s.frames.at(-1)?.locals.some(v=>v.name==='cur' && (v.value.kind==='null' || v.value.targetAddress===null)));
      expect(step).toBeDefined();
      expect(primary(html(step))).toContain('head → 10 → 20 → 30 → 40');
      expect(html()).toContain('빈 리스트');
      expect(order(html())).toEqual([]);
    });
  });
}

it('Python의 next가 숫자일 때 끝으로 오인하지 않는다',async()=>{
  const {html} = await check('python',py+'head = Node(1, 2)','');
  expect(primary(html())).toContain('대상 미확인');
  expect(primary(html())).not.toContain('data-chain-end="None"');
});
it('Python에서 next 필드가 없는 일반 객체는 연결 리스트로 표시하지 않는다', async()=>{
  const {html} = await check('python','class Item: pass\nhead = Item()\nhead.val = 3','');
  expect(html()).not.toContain('data-chain=');
  expect(html()).toContain('Item');
});
it('Python 30개 노드에서 화면 한도를 None으로 표시하지 않는다', async()=>{
  const {html} = await check('python',py+'head = None\nfor i in range(30):\n    head = Node(i, head)','');
  expect(order(html())).toEqual(Array.from({length:24},(_,i)=>String(29-i)));
  expect(primary(html())).toContain('표시 한도');
});
it('Python에서 다른 함수의 head를 전역의 이동으로 세지 않는다',async()=>{
  const {html,trace} = await check('python',py+'head = Node(1)\ndef f(head):\n    return head.val\nf(Node(2))\nx = 3','');
  const last = trace.steps.find(s=>s.line===9 && s.functionName==='<전역>')!;
  expect(last).toBeDefined();
  expect(order(primary(html(last)))).toEqual(['1']);
  expect(html(last)).not.toContain('head 변경');
});
it('C17 힙에서 해제한 노드와 남은 노드를 구분한다', async () => {
  const {html, line} = await check('c', wrap(`    Node *head = calloc(1, sizeof(Node));
    head->val = 8;
    Node *old = head;
    head = NULL;
    free(old);
    old = NULL;`), '');
  expect(html(line(8))).toContain('head 경로 밖');
  expect(html(line(9))).toContain('노드 #1 해제');
  expect(order(html(line(9)))).toEqual([]);
  expect(html(line(10))).not.toContain('노드 #1 해제');
});
it('C17에서 초기화하지 않은 지역 구조체를 추적용으로 읽지 않는다', async () => {
  const {trace} = await check('c',wrap('    Node uninitialized;\n    int x = 1;'),'');
  expect(trace.steps.flatMap(s=>s.frames.flatMap(f=>f.locals)).some(v=>v.name==='uninitialized')).toBe(false);
});
it('C17의 같은 이름을 가진 안쪽과 바깥쪽 지역 노드를 구별한다',async()=>{
  const {html,line} = await check('c',wrap(`    Node a = {1, NULL};
    Node *head = &a;
    {
        Node a = {2, NULL};
        Node *head = &a;
    }
    a.val = 3;`),'');
  expect(order(primary(html(line(9))))).toEqual(['2']);
  expect(primary(html(line(6)))).toContain('data-node-number="1"');
  expect(primary(html(line(11)))).toContain('data-node-number="1"');
});

describe('학습 모드',()=>{
  const simulate = (s:string) => generateLearningSteps('ds-linked-list',s);
  it('삽입 준비, head 이동, 삭제 준비, 다음 노드 이동을 따로 보존한다',()=>{
    const steps = simulate('1, 2 | push_front 0, pop_front');
    expect(steps.slice(-4).map(s=>s.state.nodes)).toEqual([[1,2],[0,1,2],[0,1,2],[1,2]]);
    expect(steps.at(-4)?.state.pending).toBe(0);
  });
  it('빈 리스트에서 삭제를 반복해도 노드를 만들지 않는다',()=>{
    const steps = simulate('[] | push_front -1, pop_front, pop_front');
    expect(steps.at(-1)?.state.nodes).toEqual([]);
    expect(steps.at(-1)?.description).toContain('뺄 노드가 없습니다');
  });
  it('기존 중간 삽입 명령을 유지한다',()=>{
    expect(simulate('10,20,30 | insert 25').at(-1)?.state.nodes).toEqual([10,20,25,30]);
  });
  it('이중 연결 리스트의 역방향 순회를 유지한다',()=>{
    expect(generateLearningSteps('ds-doubly-linked-list','10,20,30').slice(-3).map(s=>s.state.curIdx)).toEqual([2,1,0]);
  });
});

it('C17의 지역 노드와 힙에서 소수 값을 정수로 자르지 않는다',async()=>{
  const source = wrap(`    Node b = {2.75, NULL};
    Node *head = calloc(1, sizeof(Node));
    head->val = 1.25;
    head->next = &b;
    printf("%.2f", head->val + b.val);
    free(head);`).replace('int val;', 'double val;');
  const {html,line} = await check('c',source,'4.00');
  expect(order(primary(html(line(8))))).toEqual(['1.25','2.75']);
});
it('C17에서 큰 부호 없는 값의 데이터 필드를 유지한다',async()=>{
  const source = wrap(`    Node a = {4000000000u, NULL};
    Node* head = &a;
    printf("%u", head->data);`).replace('int val;', 'unsigned int data;');
  const {html} = await check('c',source,'4000000000');
  expect(order(primary(html()))).toEqual(['4000000000']);
});
it('C17 힙의 순환과 분리를 주소로 추적하고 해제 후 그리지 않는다', async()=>{
  const {html,line} = await check('c',wrap(`    Node* head = calloc(1, sizeof(Node));
    Node* tail = calloc(1, sizeof(Node));
    head->val = 5;
    tail->val = 5;
    head->next = tail;
    tail->next = head;
    tail->next = NULL;
    head->next = NULL;
    free(tail);
    free(head);`),'');
  expect(primary(html(line(10)))).toContain('순환 ↩ #1');
  expect(primary(html(line(11)))).toContain('data-chain-end="NULL"');
  expect(order(primary(html(line(12))))).toEqual(['5']);
  expect(html(line(13))).toContain('노드 #2 해제');
  expect(order(html())).toEqual([]);
});

it('같은 C17 주소를 재사용한 새 할당을 기존 노드와 구별한다', () => {
  const node: HeapBlock = {
    address: '0x100', label: 'Node', kind: 'struct', linkKind: 'single',
    allocationId: 1, valueDisplay: '7', nextAddress: null,
  };
  const step = (heap: HeapBlock[]): TraceStep => ({
    index: 0, event: 'line', line: 1, functionName: 'main', frames: [], globals: [], stdout: '', heap,
  });
  const track = createLinkedListTracker([], 'c');
  const old = track(step([node]), []);
  const reused = track(step([{...node, freed: true}, {...node, allocationId: 2}]), []);
  expect(old.chains[0].nodes[0].number).toBe(1);
  expect(reused.chains[0].nodes[0].number).toBe(2);
  expect(reused.notes).toContain('노드 #1 해제');
  expect(reused.mutated).toBe(false);
});
it('Python에서 값이 같은 다른 객체로 head를 옮겨도 변수 변경으로 기록한다',async()=>{
  const {trace} = await check('python',py+'head = Node(1)\nother = Node(1)\nhead = other','');
  expect(trace.steps.at(-1)?.globals.find(v=>v.name==='head')?.changed).toBe(true);
});
it('Python에서 일곱 번째 노드가 앞쪽을 가리키면 중간 진입점으로 돌아간다',async()=>{
  const {html} = await check('python',py+`head = None
for i in range(7):
    head = Node(i, head)
head.next.next.next.next.next.next.next = head.next.next`,'');
  const view = primary(html());
  const numbers = [...view.matchAll(/data-node-number="(\d+)"/g)].map(m=>m[1]);
  expect(numbers).toHaveLength(7);
  expect(view).toContain('순환 ↩ #' + numbers[2]);
});
