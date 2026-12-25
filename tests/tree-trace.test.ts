import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TraceVisualizer } from '../src/components/TraceVisualizer';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ALL_LEARNING_TOPICS, generateLearningSteps } from '../src/learning';
import type { ExecutionResult, Language } from '../src/types/ide';
import type { TraceResult } from '../src/types/trace';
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
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
`;
const c = (body:string) => `#include <stdio.h>
#include <stdlib.h>
typedef struct Node {
    int val;
    struct Node *left, *right;
} Node;
int main(void) {
${body}
    return 0;
}`;
const learn=(id:string, input:string)=>generateLearningSteps('ds-'+id,input);
it('Python에서 root만 남아도 여섯 번째 자식까지 기록한다',async()=>{
  const {trace}=await check('python',py+'root = Node(1, Node(2, Node(3, Node(4, Node(5, Node(6))))))','');
  expect(trace.steps.at(-1)!.heap.filter(b=>b.kind==='struct')).toHaveLength(6);
});
it('C17 중괄호로 초기화한 지역 노드의 오른쪽 자식을 기록한다',async()=>{
  const {html}=await check('c',c('    Node leaf = {2, NULL, NULL};\n    Node root = {1, NULL, &leaf};'),'');
  expect(html()).toContain('data-tree-side="right"');
});
it('학습에서 빈 왼쪽 자리를 보존한다',()=>{
  expect(learn('binary-tree','1, null, 3 | inorder').at(-1)!.state.visited).toEqual([1,3]);
});
it('오른쪽으로 7단계 치우친 BST도 마지막 값을 찾는다',()=>{
  expect(learn('bst','1,2,3,4,5,6,7 | search 7').at(-1)!.foundIndex).toBeDefined();
});

import { createTreeTracker } from '../src/components/treeSteps';
function snapshots(trace:TraceResult) {
  const track=createTreeTracker(trace.language);
  return trace.steps.map(s=>track(s));
}
const sample=(lang:Language,python:string,body:string)=>lang==='python'?check(lang,py+python,''):check(lang,c(body),'');
const nodeCount=(view:string)=>view.match(/data-tree-id=/g)?.length ?? 0;
const edgeCount=(view:string)=>view.match(/data-tree-side=/g)?.length ?? 0;

for(const lang of ['python','c'] as const) describe(lang+' 실행 추적',()=>{
  it('빈 루트는 언어별 끝 표시를 보인다',async()=>{
    const {html}=await sample(lang,'root = None','    Node *root = NULL;');
    expect(html()).toContain(lang==='python'?'root → None · 빈 트리':'root → NULL · 빈 트리');
    expect(nodeCount(html())).toBe(0);
  });
  it('잎 하나도 양쪽 자식이 빈 트리 노드다',async()=>{
    const {html}=await sample(lang,'root = Node(0)','    Node root = {0};');
    expect(nodeCount(html())).toBe(1);
    expect(edgeCount(html())).toBe(0);
    expect(html()).toContain('data-tree-value="0"');
    expect(html()).not.toContain('연결 리스트 실시간');
  });
  it('같은 값을 가진 서로 다른 두 자식을 합치지 않는다',async()=>{
    const {html,trace}=await sample(lang,'root = Node(-1, Node(2), Node(2))',`    Node a = {2};
    Node b = {2};
    Node root = {-1, &a, &b};`);
    const tree=snapshots(trace).at(-1)!;
    const root=tree.nodes.find(n=>n.id===tree.root)!;
    expect(root.left).not.toBe(root.right);
    expect(nodeCount(html())).toBe(3);
    expect(edgeCount(html())).toBe(2);
    expect(html()).toContain('data-tree-value="-1"');
  });
  it('같은 자식을 양쪽에서 참조하면 공유로 표시한다',async()=>{
    const {html}=await sample(lang,'a = Node(9)\nroot = Node(1, a, a)',`    Node a = {9};
    Node root = {1, &a, &a};`);
    expect(html()).toContain('right → 공유 #');
    expect(nodeCount(html())).toBe(2);
    expect(edgeCount(html())).toBe(1);
  });
  it('자기 자신으로 되돌아가는 왼쪽 연결을 순환으로 표시한다',async()=>{
    const {html}=await sample(lang,'root = Node(1)\nroot.left = root',`    Node root = {1};
    root.left = &root;`);
    expect(html()).toContain('left → 순환 #');
    expect(nodeCount(html())).toBe(1);
    expect(edgeCount(html())).toBe(0);
  });
  it('기존 자식을 떼어낸 뒤 노드가 다른 이름으로 남는다',async()=>{
    const {trace,html}=await sample(lang,'leaf = Node(3)\nroot = Node(2, leaf)\nroot.left = None',`    Node leaf = {3};
    Node root = {2, &leaf, NULL};
    root.left = NULL;`);
    expect(snapshots(trace).some(t=>t?.notes.some(s=>s.includes('왼쪽 변경')))).toBe(true);
    expect(edgeCount(html())).toBe(0);
    expect(html()).toContain('루트 밖');
  });
  it('노드 값 변경과 오른쪽 연결 변화를 구분한다',async()=>{
    const {trace}=await sample(lang,'root = Node(1)\nroot.right = Node(3)\nroot.right.val = 4',`    Node a = {3};
    Node root = {1};
    root.right = &a;
    a.val = 4;`);
    const notes=snapshots(trace).flatMap(t=>t?.notes??[]).join('/');
    expect(notes).toContain('오른쪽 변경');
    expect(notes).toContain('값 변경 · 3 → 4');
  });
  it('루트를 왼쪽 자식으로 옮겨도 자식 번호가 유지된다',async()=>{
    const {trace}=await sample(lang,'root = Node(1, Node(2))\nroot = root.left',`    Node leaf = {2};
    Node parent = {1, &leaf, NULL};
    Node *root = &parent;
    root = root->left;`);
    const states=snapshots(trace);
    const initial=states.find(t=>t?.nodes.some(n=>n.id===t.root && n.left))!;
    expect(states.at(-1)?.root).toBe(initial.nodes.find(n=>n.id===initial.root)?.left);
    expect(states.some(t=>t?.notes.some(n=>n.includes('root 변경')))).toBe(true);
  });
  it('기본 트리에서 값 방문 시점과 재귀 진입을 구별한다',async()=>{
    const {trace,html}=await topic(lang,'ds-binary-tree');
    const states=snapshots(trace);
    const visits=states.at(-1)!.routes;
    const inorder=['4','2','5','1','6','3','7'];
    expect(visits.find(r=>r.title==='중위 순회')?.values).toEqual(inorder);
    expect(visits).toHaveLength(lang==='python'?3:1);
    if(lang==='python'){
      expect(visits[0].values).toEqual(['1','2','4','5','3','6','7']);
      expect(visits[2].values).toEqual(['4','5','2','6','7','3','1']);
    }
    const first=states.findIndex(t=>t?.routes.some(r=>r.title==='중위 순회'));
    expect(states[first]?.routes.at(-1)?.values).toEqual(['4']);
    expect(states[first]?.active).toBe(states[first]?.routes.at(-1)?.ids[0]);
    expect(html(trace.steps[first])).toContain('data-tree-active="true"');
    expect(html()).toContain(inorder.join(' → '));
    expect(nodeCount(html())).toBe(7);
    expect(edgeCount(html())).toBe(6);
  });
  it('두 번의 BST 탐색 경로를 분리하고 전체 루트를 유지한다',async()=>{
    const {trace,html}=await topic(lang,'ds-bst');
    const states=snapshots(trace);
    const routes=states.at(-1)?.routes;
    expect(routes).toMatchObject([{title:'40 탐색',values:['50','30','40'],result:'값 일치'},
      {title:'55 탐색',values:['50','70','60'],result:lang==='python'?'None 도달':'NULL 도달'}]);
    expect(new Set(states.filter(t=>t?.routes.length).map(t=>t?.root)).size).toBe(1);
    expect(html()).toContain('50 → 70 → 60');
    expect(nodeCount(html())).toBe(7);
  });
});

it('C17에서 해제된 자식 주소를 다시 읽지 않는다',async()=>{
  const {html}=await check('c',c(`    Node *root = calloc(1,sizeof(Node));
    root->left = calloc(1,sizeof(Node));
    root->left->val = 8;
    free(root->left);`),'');
  expect(html()).toContain('left → 해제된 주소');
  expect(nodeCount(html())).toBe(1);
});
it('Python에서 같은 값을 visit으로 두 번 읽어도 서로 다른 노드다',async()=>{
  const {trace}=await check('python',py+`def visit(n):
    return n.val
root = Node(3, Node(3))
visit(root)
visit(root.left)`,'');
  const route=snapshots(trace).at(-1)!.routes[0];
  expect(route.values).toEqual(['3','3']);
  expect(new Set(route.ids).size).toBe(2);
});
it('Python 깊은 오른쪽 경로의 한도 다음을 끝으로 단정하지 않는다',async()=>{
  const {html}=await check('python',py+`root = None
for i in range(26):
    root = Node(i, None, root)`,'');
  expect(nodeCount(html())).toBe(24);
  expect(html()).toContain('표시 한도');
  expect(html()).toContain('data-tree-depth="23"');
});
it('Python 트리 옆의 관련 없는 구조체도 계속 보인다',async()=>{
  const {html}=await check('python',py+`class Extra:
    pass
other = Extra()
root = Node(3, Node(2))`,'');
  expect(html()).toContain('Extra');
  expect(nodeCount(html())).toBe(2);
});
it('C17 양쪽 자식이 없는 동적 할당 잎도 트리에 표시한다',async()=>{
  const {html}=await check('c',c(`    Node *root = calloc(1, sizeof(Node));
    root->val = 6;`),'');
  expect(nodeCount(html())).toBe(1);
  expect(html()).toContain('data-tree-value="6"');
});
it('기존 C17의 직접 출력형 중위 순회도 실제 출력 시점만 기록한다',async()=>{
  const current=ALL_LEARNING_TOPICS.find(t=>t.id==='ds-binary-tree')!;
  const code=current.cCode.replace('    visit(n);','    printf("%d ", n->val);');
  const {html}=await check('c',code,outputs['ds-binary-tree'].c);
  expect(html()).toContain('4 → 2 → 5 → 1 → 6 → 3 → 7');
});
it('Python에서 직접 출력한 후위 순회와 재귀 진입을 구별한다',async()=>{
  const {html}=await check('python',py+`def postorder(n):
    if n:
        postorder(n.left)
        postorder(n.right)
        print(n.val)
root = Node(1, Node(2), Node(3))
postorder(root)`,'2\n3\n1\n');
  expect(html()).toContain('2 → 3 → 1');
});
it('Python에서 같은 값을 상수로 출력한 것은 방문으로 단정하지 않는다',async()=>{
  const {html}=await check('python',py+`def inorder(n):
    print(5)
root = Node(5)
inorder(root)`,'5\n');
  expect(html()).not.toContain('data-tree-route');
});
it('C17 일반 정수 포인터 root는 이진 트리로 처리하지 않는다',async()=>{
  const {html}=await check('c',c('    int *root = NULL;'),'');
  expect(html()).not.toContain('이진 트리 실행 기록');
});
it('Python의 숫자 좌표 left와 right는 자식 노드가 아니다',async()=>{
  const {html}=await check('python',py+'root = Node(3,1,2)','');
  expect(html()).not.toContain('이진 트리 실행 기록');
});

describe('이진 트리와 탐색 트리의 학습 단계',()=>{
  const binary=(input:string)=>learn('binary-tree',input);
  const bst=(input:string)=>learn('bst',input);
  it.each([
    ['preorder',[1,2,4,5,3,6,7]],
    ['inorder',[4,2,5,1,6,3,7]],
    ['postorder',[4,5,2,6,7,3,1]],
    ['levelorder',[1,2,3,4,5,6,7]],
  ] as const)('%s의 누적 순서와 앞 단계 사본을 유지한다',(mode,expected)=>{
    const steps=binary('1 2 3 4 5 6 7 | '+mode);
    expect(steps.at(-1)?.state.visited).toEqual(expected);
    expect(steps[1].state.visited).toEqual([expected[0]]);
    expect(steps[0].state.visited).toEqual([]);
  });
  it('같은 값을 가진 다른 자식은 서로 다른 인덱스를 방문한다',()=>{
    expect(binary('0 -2 -2 | inorder').at(-1)?.state.order).toEqual([1,0,2]);
  });
  it('빈 트리에서는 방문이 없다',()=>{
    expect(binary('null | inorder')).toHaveLength(1);
    expect(binary('null')[0].state.visited).toEqual([]);
  });
  it('중간에 빈 칸이 여럿 있는 깊은 트리의 위치를 유지한다',()=>{
    const s=binary('1 null 2 null null 3 4 | postorder').at(-1)!;
    expect(s.state.visited).toEqual([3,4,2,1]);
    expect(s.state.order).toEqual([5,6,2,0]);
  });
  it.each(['1 null 3 4','1,,3','1, abc, 3','1 2 | invalid',Array(32).fill(1).join(' ')])('잘못된 입력을 별도 안내한다 · %s',(input)=>{
    expect(binary(input)[0].state.inputError).toBe(true);
  });
  it('BST에 같은 숫자를 다시 넣어도 새 자식이 생기지 않는다',()=>{
    const s=bst('4 2 2 5 | search 2');
    expect(s[3].description).toContain('중복');
    expect(s.at(-1)?.state.treeArray).toEqual([4,2,5]);
    expect(s.at(-1)?.state.visited).toEqual([4,2]);
  });
  it('BST에서 11개를 내림차순으로 넣어도 가장 아래 잎을 찾는다',()=>{
    const s=bst('11 10 9 8 7 6 5 4 3 2 1 | search 1').at(-1)!;
    expect(s.comparisons).toBe(11);
    expect(s.foundIndex).toBe(1023);
  });
  it('BST 탐색 실패는 실제로 비교한 경로와 빈 자식의 방향을 남긴다',()=>{
    const s=bst('50 30 70 20 40 60 80 | search 55').at(-1)!;
    expect(s.state.visited).toEqual([50,70,60]);
    expect(s.description).toContain('왼쪽 자식 없음');
    expect(s.comparisons).toBe(3);
    expect(s.foundIndex).toBeUndefined();
  });
  it('빈 BST에는 비교할 노드가 없다',()=>{
    const s=bst('null | search 0').at(-1)!;
    expect(s.description).toContain('빈 트리');
    expect(s.comparisons).toBe(0);
  });
  it.each(['1 2 | search xyz','1 2 | search 4abc','1,2,','1 2 3 4 5 6 7 8 9 10 11 12'])('BST 오류에서 임의 탐색을 하지 않는다 · %s',(input)=>{
    expect(bst(input)[0].state.inputError).toBe(true);
  });
});
