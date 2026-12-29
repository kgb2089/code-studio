import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'min' | 'max' | 'build' | 'queue';
export type HeapInput = (number | 'pop')[];
interface Item { value: number; order: number }

function parse(raw: string): HeapInput | string {
  const ops: HeapInput = [];
  for (const token of raw.split(',').map(text => text.trim().toLowerCase())) {
    if (token === 'pop') ops.push('pop');
    else if (/^-?\d{1,4}$/.test(token)) ops.push(Number(token) || 0);
    else return `${token || '빈 항목'}을(를) 읽을 수 없습니다. -9999~9999의 정수와 pop만 쓸 수 있습니다.`;
  }
  if (ops.length > 20) return '20개까지 적을 수 있습니다.';
  return ops.some(op => op !== 'pop') ? ops : '넣을 숫자를 하나 이상 적으세요.';
}

export function runHeap(input: HeapInput, mode: Mode): LabRun & { push: { compare: number; swap: number }; pop: { compare: number; swap: number }; popped: number[] } {
  const steps: LabStep[] = [];
  const output: string[] = [];
  const heap: Item[] = [];
  const popped: number[] = [];
  const push = { compare: 0, swap: 0 }, pop = { compare: 0, swap: 0 };
  let now = { compare: 0, swap: 0 };
  let order = 0;
  const show = (item: Item) => mode === 'queue' ? `${item.value}#${item.order}` : String(item.value);
  const before = (a: Item, b: Item) => mode === 'max' ? a.value > b.value : mode === 'queue' ? a.value < b.value || (a.value === b.value && a.order < b.order) : a.value < b.value;
  const word = mode === 'max' ? '큰' : '작은';
  const record = (text: string, marks: Record<number, LabTone> = {}) => {
    steps.push({ text, view: {
      tree: { title: '트리로 본 모습', root: heap.length ? 0 : undefined, nodes: heap.map((item, i) => ({ id: i, text: show(item), sub: `${i}번`, tone: marks[i],
        left: 2 * i + 1 < heap.length ? 2 * i + 1 : undefined, right: 2 * i + 2 < heap.length ? 2 * i + 2 : undefined })) },
      arrays: [{ title: '배열로 본 모습', cells: heap.map((item, i) => ({ label: String(i), text: show(item), tone: marks[i] })) }],
      facts: [['이번 비교', `${now.compare}번`], ['이번 교환', `${now.swap}번`], ['꺼낸 순서', popped.join(', ') || '없음']],
    } });
  };
  const swap = (a: number, b: number) => { [heap[a], heap[b]] = [heap[b], heap[a]]; now.swap++; };
  const parentAsk = (i: number) => { steps[steps.length - 1].ask = choices(`${i}번 칸의 부모는 몇 번 칸일까요?`, `${(i - 1) >> 1}번`, [`${(i >> 1) + 1}번`, `${Math.max(0, i - 1)}번`, `${i + 1}번`]); };
  const swapAsk = (yes: boolean) => { steps[steps.length - 1].ask = choices('두 값의 자리를 바꿀까요?', yes ? '바꾼다' : '그대로 둔다', ['바꾼다', '그대로 둔다']); };

  function up(start: number) {
    let i = start;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      parentAsk(i);
      now.compare++;
      record(`${i}번의 부모는 (${i} - 1) ÷ 2의 몫인 ${parent}번입니다. ${show(heap[i])}와(과) ${show(heap[parent])}을(를) 비교합니다.`, { [i]: 'active', [parent]: 'seen' });
      const move = before(heap[i], heap[parent]);
      swapAsk(move);
      if (!move) { record(`부모가 이미 ${mode === 'queue' ? '먼저 나갈 순서' : `더 ${word === '큰' ? '크거나' : '작거나'} 같습니다`}${mode === 'queue' ? '입니다' : ''}. 여기서 멈춥니다.`, { [i]: 'good', [parent]: 'good' }); return; }
      swap(i, parent);
      record(`자식이 ${mode === 'queue' ? '먼저 나가야 하므로' : `더 ${word === '큰' ? '크므로' : '작으므로'}`} 바꿉니다. ${show(heap[parent])}이(가) ${parent}번으로 올라갔습니다.`, { [parent]: 'active', [i]: 'seen' });
      i = parent;
    }
    record(`${show(heap[0])}이(가) 뿌리에 있습니다. 더 올라갈 곳이 없습니다.`, { 0: 'good' });
  }
  function down(start: number) {
    let i = start;
    while (true) {
      const left = 2 * i + 1, right = left + 1;
      if (left >= heap.length) { record(`${i}번에는 자식이 없습니다. 여기서 멈춥니다.`, { [i]: 'good' }); return; }
      let child = left;
      if (right < heap.length) {
        now.compare++;
        if (before(heap[right], heap[left])) child = right;
      }
      now.compare++;
      const move = before(heap[child], heap[i]);
      record(`${i}번의 자식은 ${left}번${right < heap.length ? `과 ${right}번입니다. 둘 중 ${mode === 'queue' ? '먼저 나갈' : `더 ${word}`} ${show(heap[child])}을(를)` : `뿐입니다. ${show(heap[child])}을(를)`} ${show(heap[i])}와(과) 비교합니다.`,
        { [i]: 'active', [left]: 'seen', ...(right < heap.length ? { [right]: 'seen' as const } : {}) });
      const options = [`${left}번과 바꾼다`, ...(right < heap.length ? [`${right}번과 바꾼다`] : []), '그대로 둔다'];
      steps[steps.length - 1].ask = choices(`${show(heap[i])}은(는) 어떻게 할까요?`, move ? `${child}번과 바꾼다` : '그대로 둔다', options);
      if (!move) { record('자식보다 먼저 나갈 값이므로 그대로 둡니다.', { [i]: 'good' }); return; }
      swap(i, child);
      record(`${child}번과 자리를 바꿔 한 칸 내려갑니다.`, { [child]: 'active', [i]: 'seen' });
      i = child;
    }
  }
  const line = () => heap.map(show).join(' ') || 'empty';
  function take() {
    now = { compare: 0, swap: 0 };
    if (!heap.length) { record('힙이 비어 있어 꺼낼 값이 없습니다.'); output.push('pop empty'); return; }
    record(`뿌리의 ${show(heap[0])}을(를) 꺼냅니다. ${mode === 'queue' ? '가장 먼저 나갈 값' : `가장 ${word} 값`}은 언제나 0번에 있습니다.`, { 0: 'good' });
    const root = heap[0], last = heap.pop()!;
    popped.push(root.value);
    if (heap.length) {
      heap[0] = last;
      record(`마지막 칸의 ${show(last)}을(를) 빈 뿌리로 옮깁니다. 중간에 빈칸이 생기지 않습니다.`, { 0: 'active' });
      down(0);
    } else record('남은 값이 없습니다.');
    output.push(`pop ${show(root)} compare ${now.compare} swap ${now.swap} heap ${line()}`);
    pop.compare += now.compare; pop.swap += now.swap;
  }

  record(mode === 'build' ? '숫자를 받은 순서대로 배열에 모두 담은 뒤 한꺼번에 힙으로 만듭니다.' : '비어 있는 힙에서 시작합니다. 새 값은 배열의 맨 끝에 놓습니다.');
  if (mode === 'build') {
    for (const op of input) if (op !== 'pop') heap.push({ value: op, order: order++ });
    record(`배열에 ${heap.length}개를 담았습니다. 아직 부모와 자식의 순서는 맞지 않습니다.`);
    for (let i = (heap.length >> 1) - 1; i >= 0; i--) {
      record(`자식이 있는 마지막 칸부터 거꾸로 봅니다. 이번에는 ${i}번입니다.`, { [i]: 'active' });
      down(i);
    }
    output.push(`build compare ${now.compare} swap ${now.swap} heap ${line()}`);
    push.compare = now.compare; push.swap = now.swap;
    for (const op of input) if (op === 'pop') take();
  } else for (const op of input) {
    if (op === 'pop') { take(); continue; }
    now = { compare: 0, swap: 0 };
    const item = { value: op, order: ++order };
    heap.push(item);
    record(`${show(item)}을(를) 맨 끝 ${heap.length - 1}번 칸에 놓습니다.`, { [heap.length - 1]: 'active' });
    if (heap.length > 1) up(heap.length - 1);
    output.push(`push ${show(item)} compare ${now.compare} swap ${now.swap} heap ${line()}`);
    push.compare += now.compare; push.swap += now.swap;
  }
  now = { compare: push.compare + pop.compare, swap: push.swap + pop.swap };
  record(heap.length ? `끝났습니다. 남은 값 중 ${show(heap[0])}이(가) 다음에 나갑니다.` : '끝났습니다. 힙이 비었습니다.', heap.length ? { 0: 'good' } : {});
  return { steps, output, push, pop, popped };
}

function code(input: HeapInput, mode: string, lang: Language): string {
  const queue = mode === 'queue', build = mode === 'build', sign = mode === 'max' ? '>' : '<';
  const values = input.filter((op): op is number => op !== 'pop');
  const title = { min: '최소 힙 · 작은 값이 먼저 나옵니다.', max: '최대 힙 · 큰 값이 먼저 나옵니다.', build: '한꺼번에 만드는 최소 힙 · 아래쪽부터 정리합니다.', queue: '우선순위 큐 · 값이 같으면 먼저 온 것부터 나옵니다.' }[mode];
  if (lang === 'python') return `# ${title}
heap = []
count = {"compare": 0, "swap": 0}

def before(a, b):
    count["compare"] += 1
    return a ${sign} b

def swap(a, b):
    count["swap"] += 1
    heap[a], heap[b] = heap[b], heap[a]
${build ? '' : `
def up(i):
    while i > 0:
        parent = (i - 1) // 2
        if not before(heap[i], heap[parent]):
            return
        swap(i, parent)
        i = parent
`}
def down(i):
    while 2 * i + 1 < len(heap):
        child = 2 * i + 1
        if child + 1 < len(heap) and before(heap[child + 1], heap[child]):
            child += 1
        if not before(heap[child], heap[i]):
            return
        swap(i, child)
        i = child

def show(item):
    return ${queue ? 'f"{item[0]}#{item[1]}"' : 'str(item)'}

def report(name):
    print(name, "compare", count["compare"], "swap", count["swap"], "heap", " ".join(map(show, heap)) or "empty")
    count["compare"] = count["swap"] = 0

def pop():
    if not heap:
        print("pop empty")
        return
    root = heap[0]
    last = heap.pop()
    if heap:
        heap[0] = last
        down(0)
    report("pop " + show(root))
${build ? `
heap = [${values.join(', ')}]
for i in range(len(heap) // 2 - 1, -1, -1):
    down(i)
report("build")
for _ in range(${input.length - values.length}):
    pop()
` : `
def push(item):
    heap.append(item)
    up(len(heap) - 1)
    report("push " + show(item))
${queue ? '\norder = 0' : ''}
for op in [${input.map(op => op === 'pop' ? '"pop"' : op).join(', ')}]:
    if op == "pop":
        pop()
    else:
${queue ? '        order += 1\n        push((op, order))' : '        push(op)'}
`}`;
  const item = queue ? 'Item' : 'int';
  return `#include <stdio.h>

// ${title}
#define LIMIT ${Math.max(values.length, 1)}
${queue ? `
typedef struct {
    int value;
    int order;
} Item;
` : ''}
${item} heap[LIMIT];
int size = 0;
int compares = 0;
int swaps = 0;

int before(${item} a, ${item} b) {
    compares++;
    return ${queue ? 'a.value < b.value || (a.value == b.value && a.order < b.order)' : `a ${sign} b`};
}

void swap(int a, int b) {
    ${item} old = heap[a];
    heap[a] = heap[b];
    heap[b] = old;
    swaps++;
}
${build ? '' : `
void up(int i) {
    while (i > 0) {
        int parent = (i - 1) / 2;
        if (!before(heap[i], heap[parent])) {
            return;
        }
        swap(i, parent);
        i = parent;
    }
}
`}
void down(int i) {
    while (2 * i + 1 < size) {
        int child = 2 * i + 1;
        if (child + 1 < size && before(heap[child + 1], heap[child])) {
            child++;
        }
        if (!before(heap[child], heap[i])) {
            return;
        }
        swap(i, child);
        i = child;
    }
}

void show(${item} item) {
    printf(${queue ? '"%d#%d", item.value, item.order' : '"%d", item'});
}

void report(void) {
    printf(" compare %d swap %d heap", compares, swaps);
    for (int i = 0; i < size; i++) {
        printf(" ");
        show(heap[i]);
    }
    printf(size > 0 ? "\\n" : " empty\\n");
    compares = 0;
    swaps = 0;
}

void pop(void) {
    if (size == 0) {
        printf("pop empty\\n");
        return;
    }
    ${item} root = heap[0];
    size--;
    if (size > 0) {
        heap[0] = heap[size];
        down(0);
    }
    printf("pop ");
    show(root);
    report();
}
${build ? `
int main(void) {
    int values[] = {${values.join(', ')}};
    for (int i = 0; i < LIMIT; i++) {
        heap[size++] = values[i];
    }
    for (int i = size / 2 - 1; i >= 0; i--) {
        down(i);
    }
    printf("build");
    report();
    for (int i = 0; i < ${input.length - values.length}; i++) {
        pop();
    }
    return 0;
}
` : `
void push(${item} item) {
    heap[size++] = item;
    up(size - 1);
    printf("push ");
    show(item);
    report();
}

int main(void) {
${queue ? '    int order = 0;\n' : ''}${input.map(op => op === 'pop' ? '    pop();' : queue ? `    push((Item){${op}, ++order});` : `    push(${op});`).join('\n')}
    return 0;
}
`}`;
}

export const heapLab: DeepLab<HeapInput> = {
  id: 'heap',
  title: '힙에서 배열과 트리 연결하기',
  intro: ['힙은 트리 모양이지만 실제로는 배열 하나에 담습니다. 같은 색의 칸은 트리와 배열에서 같은 값입니다.',
    'i번 칸의 부모는 (i - 1) ÷ 2의 몫, 자식은 2i + 1과 2i + 2번입니다.'],
  inputLabel: '넣을 숫자와 꺼내기',
  inputHint: '30, 15, 40, pop, 5 · 숫자는 넣기, pop은 꺼내기 · 20개까지',
  examples: [
    { label: '넣고 꺼내기', value: '30, 15, 40, 10, 25, pop, 5, pop, pop' },
    { label: '큰 값부터 넣기', value: '70, 60, 50, 40, 30, 20, 10, pop' },
    { label: '값이 같은 일', value: '2, 1, 2, 1, 1, pop, pop, pop, pop' },
  ],
  modes: [
    { id: 'min', label: '최소 힙', note: '부모가 자식보다 작거나 같습니다. pop은 언제나 가장 작은 값을 돌려줍니다.' },
    { id: 'max', label: '최대 힙', note: '부모가 자식보다 크거나 같습니다. 비교하는 부호만 다릅니다.' },
    { id: 'build', label: '한꺼번에 만들기', note: '숫자를 모두 담은 뒤 자식이 있는 마지막 칸부터 거꾸로 내려 보냅니다. n개를 하나씩 넣으면 최악 O(n log n), 한꺼번에 만들면 O(n)입니다. pop은 모두 만든 뒤에 합니다.' },
    { id: 'queue', label: '우선순위 큐', note: '작은 값이 먼저 나가고, 값이 같으면 먼저 온 것부터 나갑니다. # 뒤의 숫자는 도착한 순서입니다. 순서를 함께 비교하지 않는 힙은 같은 값의 순서를 지켜 주지 않습니다.' },
  ],
  parse,
  build: (input, mode) => runHeap(input, mode as Mode),
  code,
  compare(input) {
    return { title: '만드는 방법별 비교와 교환', columns: ['넣기 비교', '넣기 교환', '꺼내기 비교', '꺼내기 교환'],
      rows: heapLab.modes.map(({ id }) => { const { push, pop } = runHeap(input, id as Mode); return { mode: id, values: [push.compare, push.swap, pop.compare, pop.swap].map(String) }; }),
      note: '큰 값부터 넣기 예에서 최소 힙과 한꺼번에 만들기의 넣기 횟수를 견줘 보세요. 하나씩 넣으면 새 값이 매번 뿌리까지 올라갑니다.' };
  },
};
