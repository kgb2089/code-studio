import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'avl' | 'bst';
type Kind = 'LL' | 'LR' | 'RR' | 'RL';
export interface TreeOp { kind: 'insert' | 'find' | 'delete'; key: number }
interface Node { id: number; key: number; left?: Node; right?: Node; height: number }

const LIMIT = 16;
const turns: Record<Kind, string> = {
  LL: '오른쪽으로 한 번 돌린다', RR: '왼쪽으로 한 번 돌린다',
  LR: '왼쪽 자식을 왼쪽으로, 그다음 오른쪽으로 돌린다', RL: '오른쪽 자식을 오른쪽으로, 그다음 왼쪽으로 돌린다',
};
const height = (node?: Node) => node?.height ?? 0;
const balance = (node: Node) => height(node.left) - height(node.right);
const refresh = (node: Node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); };
const signed = (value: number) => value > 0 ? `+${value}` : String(value);
const walk = (node?: Node): Node[] => node ? [node, ...walk(node.left), ...walk(node.right)] : [];
const levels = (node?: Node): number => node ? 1 + Math.max(levels(node.left), levels(node.right)) : 0;
const visitsToAll = (node?: Node, depth = 1): number => node ? depth + visitsToAll(node.left, depth + 1) + visitsToAll(node.right, depth + 1) : 0;

function parse(raw: string): TreeOp[] | string {
  const ops: TreeOp[] = [];
  for (const token of raw.split(',').map(text => text.trim())) {
    const match = /^([?-]?)\s*(\d{1,3})$/.exec(token);
    if (!match) return `${token || '빈 항목'}을(를) 읽을 수 없습니다. 0~999의 숫자 앞에 ?(찾기)나 -(지우기)를 붙일 수 있습니다.`;
    ops.push({ kind: match[1] === '?' ? 'find' : match[1] === '-' ? 'delete' : 'insert', key: Number(match[2]) });
  }
  return ops.length > LIMIT ? `${LIMIT}개까지 적을 수 있습니다.` : ops;
}

export function runTree(ops: readonly TreeOp[], mode: Mode): LabRun & { root?: Node; visits: number; rotations: number } {
  const steps: LabStep[] = [];
  const output: string[] = [];
  const avl = mode === 'avl';
  let root: Node | undefined, ids = 0, visits = 0, rotations = 0;
  let visit = 0, names: Kind[] = [];
  const record = (text: string, marks: [Node | undefined, LabTone][] = []) => {
    const nodes = walk(root);
    if (!avl) (function all(node?: Node) { if (node) { all(node.left); all(node.right); refresh(node); } })(root);
    steps.push({ text, view: {
      tree: { title: avl ? 'AVL 트리' : '균형을 맞추지 않는 이진 탐색 트리', root: root?.id, nodes: nodes.map(node => ({
        id: node.id, text: String(node.key), sub: `${node.height} (${signed(balance(node))})`, left: node.left?.id, right: node.right?.id,
        tone: marks.find(([marked]) => marked === node)?.[1] })) },
      facts: [['트리의 높이', String(levels(root))], ['노드', `${nodes.length}개`], ['이 개수의 가장 낮은 높이', String(Math.ceil(Math.log2(nodes.length + 1)))], ['이번에 본 노드', `${visit}개`], ...(avl ? [['지금까지 회전', `${rotations}번`] as [string, string]] : [])],
    } });
  };
  const ask = (question: string, answer: string, others: string[]) => { steps[steps.length - 1].ask = choices(question, answer, others); };
  const link = (parent: Node | undefined, old: Node | undefined, next: Node | undefined, isLeft: boolean) => {
    if (!parent) root = next;
    else if (old ? parent.left === old : isLeft) parent.left = next;
    else parent.right = next;
  };
  const rotate = (node: Node, right: boolean): Node => {
    const up = (right ? node.left : node.right)!;
    if (right) { node.left = up.right; up.right = node; } else { node.right = up.left; up.left = node; }
    refresh(node); refresh(up);
    return up;
  };

  /** 바뀐 자리에서 뿌리까지 되돌아가며 높이를 고치고 필요한 곳을 돌린다. */
  function settle(path: Node[]) {
    if (!avl) return;
    for (let i = path.length - 1; i >= 0; i--) {
      const node = path[i], parent = path[i - 1];
      refresh(node);
      const b = balance(node);
      if (Math.abs(b) < 2) { record(`${node.key}의 높이는 ${node.height}, 균형은 ${height(node.left)} - ${height(node.right)} = ${signed(b)}입니다. 돌리지 않아도 됩니다.`, [[node, 'good']]); continue; }
      const child = (b > 0 ? node.left : node.right)!;
      const inner = balance(child);
      const kind: Kind = b > 0 ? inner >= 0 ? 'LL' : 'LR' : inner <= 0 ? 'RR' : 'RL';
      record(`${node.key}의 균형이 ${height(node.left)} - ${height(node.right)} = ${signed(b)}입니다. ${b > 0 ? '왼쪽' : '오른쪽'}이 2만큼 높고, 그 자식 ${child.key}의 균형은 ${signed(inner)}입니다.`, [[node, 'bad'], [child, 'active']]);
      ask('어떻게 돌려야 할까요?', turns[kind], [turns[kind === 'LL' ? 'LR' : kind === 'LR' ? 'LL' : kind === 'RR' ? 'RL' : 'RR'], turns[b > 0 ? 'RR' : 'LL']]);
      names.push(kind); rotations++;
      if (kind === 'LR' || kind === 'RL') {
        const top = rotate(child, kind === 'RL');
        if (kind === 'LR') node.left = top; else node.right = top;
        record(`${kind} · 안쪽이 높으므로 먼저 ${child.key}을(를) ${kind === 'LR' ? '왼쪽' : '오른쪽'}으로 돌립니다. ${top.key}이(가) 올라와 ${kind === 'LR' ? '왼쪽' : '오른쪽'} 바깥이 높은 모양이 됩니다.`, [[top, 'active'], [child, 'seen'], [node, 'bad']]);
      }
      const top = rotate(node, b > 0);
      link(parent, node, top, false);
      record(`${kind} · ${node.key}을(를) ${b > 0 ? '오른쪽' : '왼쪽'}으로 돌립니다. ${top.key}이(가) 위로 올라오고 균형은 ${signed(balance(top))}입니다. 왼쪽에서 오른쪽으로 읽은 순서는 그대로입니다.`, [[top, 'good'], [node, 'seen']]);
    }
  }
  /** 키를 찾아 내려간다. 지나온 노드를 path에 담는다. */
  function descend(key: number, path: Node[], verb: string): Node | undefined {
    let node = root;
    while (node) {
      visit++;
      record(`${key}과(와) ${node.key}을(를) 비교합니다.`, [[node, 'active'], ...path.map(p => [p, 'seen'] as [Node, LabTone])]);
      ask('어디로 갈까요?', key === node.key ? '여기에 있다' : key < node.key ? '왼쪽' : '오른쪽', ['왼쪽', '오른쪽', '여기에 있다']);
      if (key === node.key) return node;
      path.push(node);
      const next: Node | undefined = key < node.key ? node.left : node.right;
      if (next) { node = next; continue; }
      record(`${key}이(가) 더 ${key < node.key ? '작아 왼쪽' : '커서 오른쪽'}으로 가지만 비어 있습니다. ${verb}`, [[node, 'seen']]);
      return undefined;
    }
    return undefined;
  }
  const finish = (head: string) => {
    const kept = walk(root).map(node => node.key);
    output.push(`${head} visit ${visit}${avl ? ` rotate ${names.join('+') || 'none'}` : ''} height ${levels(root)} tree ${kept.join(' ') || 'empty'}`);
    visits += visit;
  };

  record('비어 있는 트리에서 시작합니다. 작은 키는 왼쪽, 큰 키는 오른쪽으로 갑니다.');
  for (const { kind, key } of ops) {
    visit = 0; names = [];
    const path: Node[] = [];
    if (kind === 'insert') {
      const found = descend(key, path, '이 자리에 놓습니다.');
      if (found) { record(`${key}은(는) 이미 있어 다시 넣지 않습니다.`, [[found, 'good']]); finish(`insert ${key} exists`); continue; }
      const node: Node = { id: ids++, key, height: 1 }, parent = path[path.length - 1];
      link(parent, undefined, node, parent ? key < parent.key : false);
      record(`${key}을(를) 놓았습니다.${avl && parent ? ' 이제 부모부터 뿌리까지 높이를 고칩니다.' : ''}`, [[node, 'active']]);
      settle(path); finish(`insert ${key} added`);
    } else if (kind === 'find') {
      const found = descend(key, path, `${key}은(는) 없습니다.`);
      if (found) record(`${key}을(를) 노드 ${visit}개를 보고 찾았습니다.`, [[found, 'good']]);
      else if (!root) record(`트리가 비어 있어 ${key}은(는) 없습니다.`);
      finish(`find ${key} ${found ? 'found' : 'missing'}`);
    } else {
      const found = descend(key, path, `${key}은(는) 없어 지울 것이 없습니다.`);
      if (!found) { if (!root) record(`트리가 비어 있어 ${key}은(는) 없습니다.`); finish(`delete ${key} missing`); continue; }
      let gone = found;
      if (found.left && found.right) {
        path.push(found);
        gone = found.right; visit++;
        while (gone.left) { path.push(gone); gone = gone.left; visit++; }
        record(`${key}은(는) 자식이 둘입니다. 오른쪽에서 가장 작은 ${gone.key}을(를) 이 자리로 옮기고, 원래 ${gone.key}이(가) 있던 노드를 뺍니다.`, [[found, 'bad'], [gone, 'active']]);
        found.key = gone.key;
      } else record(`${key}은(는) ${found.left || found.right ? '자식이 하나입니다. 그 자식을 이 자리로 올립니다.' : '자식이 없어 바로 뺍니다.'}`, [[found, 'bad']]);
      link(path[path.length - 1], gone, gone.left ?? gone.right, false);
      record(root ? `노드를 뺐습니다.${avl && path.length ? ' 뺀 자리의 부모부터 뿌리까지 높이를 고칩니다.' : ''}` : '노드를 빼서 트리가 비었습니다.', path.length ? [[path[path.length - 1], 'seen']] : []);
      settle(path); finish(`delete ${key} removed`);
    }
  }
  visit = 0;
  record(`끝났습니다. 노드 ${walk(root).length}개의 높이는 ${levels(root)}입니다.`);
  return { steps, output, root, visits, rotations };
}

function code(ops: readonly TreeOp[], mode: string, lang: Language): string {
  const avl = mode === 'avl';
  const title = avl ? 'AVL 트리 · 넣거나 지운 뒤 균형이 깨진 곳을 돌립니다.' : '이진 탐색 트리 · 균형을 맞추지 않습니다.';
  if (lang === 'python') return `# ${title}
class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.height = 1

root = None
visit = 0
${avl ? 'names = []\n' : ''}result = ""

def height(node):
    return node.height if node else 0

def refresh(node):
    node.height = 1 + max(height(node.left), height(node.right))
${avl ? `
def balance(node):
    return height(node.left) - height(node.right)

def rotate_right(node):
    top = node.left
    node.left = top.right
    top.right = node
    refresh(node)
    refresh(top)
    return top

def rotate_left(node):
    top = node.right
    node.right = top.left
    top.left = node
    refresh(node)
    refresh(top)
    return top
` : ''}
def settle(node):
    refresh(node)
${avl ? `    b = balance(node)
    if b > 1:
        if balance(node.left) >= 0:
            names.append("LL")
        else:
            names.append("LR")
            node.left = rotate_left(node.left)
        return rotate_right(node)
    if b < -1:
        if balance(node.right) <= 0:
            names.append("RR")
        else:
            names.append("RL")
            node.right = rotate_right(node.right)
        return rotate_left(node)
` : ''}    return node

def insert(node, key):
    global visit, result
    if node is None:
        result = "added"
        return Node(key)
    visit += 1
    if key == node.key:
        result = "exists"
        return node
    if key < node.key:
        node.left = insert(node.left, key)
    else:
        node.right = insert(node.right, key)
    return settle(node)

def find(node, key):
    global visit, result
    result = "missing"
    while node:
        visit += 1
        if key == node.key:
            result = "found"
            return
        node = node.left if key < node.key else node.right

def remove(node, key):
    global visit, result
    if node is None:
        result = "missing"
        return None
    visit += 1
    if key < node.key:
        node.left = remove(node.left, key)
    elif key > node.key:
        node.right = remove(node.right, key)
    else:
        result = "removed"
        if node.left is None:
            return node.right
        if node.right is None:
            return node.left
        smallest = node.right
        while smallest.left:
            smallest = smallest.left
        node.key = smallest.key
        node.right = remove(node.right, smallest.key)
    return settle(node)

def keys(node):
    return [node.key] + keys(node.left) + keys(node.right) if node else []

for name, key in [${ops.map(op => `("${op.kind}", ${op.key})`).join(', ')}]:
    visit = 0
${avl ? '    names.clear()\n' : ''}    if name == "insert":
        root = insert(root, key)
    elif name == "find":
        find(root, key)
    else:
        root = remove(root, key)
    print(name, key, result, "visit", visit, ${avl ? '"rotate", "+".join(names) or "none", ' : ''}"height", height(root), "tree", *(keys(root) or ["empty"]))
`;
  return `#include <stdio.h>
${avl ? '#include <string.h>\n' : ''}
// ${title}
#define LIMIT ${ops.length}

typedef struct Node {
    int key;
    int height;
    struct Node *left;
    struct Node *right;
} Node;

Node pool[LIMIT];
int used = 0;
Node *root = NULL;
int visit = 0;
${avl ? 'char names[64];\n' : ''}const char *result = "";

int height(Node *node) {
    return node ? node->height : 0;
}

void refresh(Node *node) {
    int left = height(node->left);
    int right = height(node->right);
    node->height = 1 + (left > right ? left : right);
}
${avl ? `
int balance(Node *node) {
    return height(node->left) - height(node->right);
}

Node *rotate_right(Node *node) {
    Node *top = node->left;
    node->left = top->right;
    top->right = node;
    refresh(node);
    refresh(top);
    return top;
}

Node *rotate_left(Node *node) {
    Node *top = node->right;
    node->right = top->left;
    top->left = node;
    refresh(node);
    refresh(top);
    return top;
}

void note(const char *name) {
    if (names[0]) {
        strcat(names, "+");
    }
    strcat(names, name);
}
` : ''}
Node *settle(Node *node) {
    refresh(node);
${avl ? `    int b = balance(node);
    if (b > 1) {
        if (balance(node->left) >= 0) {
            note("LL");
        } else {
            note("LR");
            node->left = rotate_left(node->left);
        }
        return rotate_right(node);
    }
    if (b < -1) {
        if (balance(node->right) <= 0) {
            note("RR");
        } else {
            note("RL");
            node->right = rotate_right(node->right);
        }
        return rotate_left(node);
    }
` : ''}    return node;
}

Node *insert(Node *node, int key) {
    if (node == NULL) {
        result = "added";
        node = &pool[used++];
        *node = (Node){key, 1, NULL, NULL};
        return node;
    }
    visit++;
    if (key == node->key) {
        result = "exists";
        return node;
    }
    if (key < node->key) {
        node->left = insert(node->left, key);
    } else {
        node->right = insert(node->right, key);
    }
    return settle(node);
}

void find(Node *node, int key) {
    result = "missing";
    while (node) {
        visit++;
        if (key == node->key) {
            result = "found";
            return;
        }
        node = key < node->key ? node->left : node->right;
    }
}

Node *remove_key(Node *node, int key) {
    if (node == NULL) {
        result = "missing";
        return NULL;
    }
    visit++;
    if (key < node->key) {
        node->left = remove_key(node->left, key);
    } else if (key > node->key) {
        node->right = remove_key(node->right, key);
    } else {
        result = "removed";
        if (node->left == NULL) {
            return node->right;
        }
        if (node->right == NULL) {
            return node->left;
        }
        Node *smallest = node->right;
        while (smallest->left) {
            smallest = smallest->left;
        }
        node->key = smallest->key;
        node->right = remove_key(node->right, smallest->key);
    }
    return settle(node);
}

void keys(Node *node) {
    if (node) {
        printf(" %d", node->key);
        keys(node->left);
        keys(node->right);
    }
}

void run(char kind, int key) {
    const char *name = kind == '+' ? "insert" : kind == '?' ? "find" : "delete";
    visit = 0;
${avl ? '    names[0] = 0;\n' : ''}    if (kind == '+') {
        root = insert(root, key);
    } else if (kind == '?') {
        find(root, key);
    } else {
        root = remove_key(root, key);
    }
    printf("%s %d %s visit %d", name, key, result, visit);
${avl ? '    printf(" rotate %s", names[0] ? names : "none");\n' : ''}    printf(" height %d tree", height(root));
    if (root == NULL) {
        printf(" empty");
    }
    keys(root);
    printf("\\n");
}

int main(void) {
${ops.map(op => `    run('${op.kind === 'insert' ? '+' : op.kind === 'find' ? '?' : '-'}', ${op.key});`).join('\n')}
    return 0;
}
`;
}

export const avlLab: DeepLab<TreeOp[]> = {
  id: 'avl',
  title: 'AVL 트리의 회전과 균형',
  intro: ['이진 탐색 트리는 넣는 순서에 따라 한쪽으로 길어집니다. AVL 트리는 모든 노드에서 왼쪽과 오른쪽 높이의 차이를 1 이하로 유지합니다.',
    '노드 아래의 2 (+1)은 높이가 2이고 균형, 곧 왼쪽 높이 - 오른쪽 높이가 +1이라는 뜻입니다. 비어 있는 쪽의 높이는 0입니다.'],
  inputLabel: '넣고 찾고 지울 키',
  inputHint: `30, 20, ?20, -30 · 숫자는 넣기, ?는 찾기, -는 지우기 · 0~999, ${LIMIT}개까지`,
  examples: [
    { label: '작은 키부터 넣기', value: '10, 20, 30, 40, 50, 60, 70, ?70' },
    { label: '네 가지 회전', value: '50, 40, 30, 80, 90, 10, 20, 70, 60' },
    { label: '지운 뒤 회전', value: '50, 30, 70, 20, 40, 60, 80, 10, -60, -80, -70' },
  ],
  modes: [
    { id: 'avl', label: 'AVL 트리', note: '넣거나 지운 뒤 뿌리로 되돌아가며 높이를 고치고, 균형이 +2나 -2인 곳을 돌립니다. 높이가 O(log n)이라 넣기·찾기·지우기가 모두 O(log n)입니다.' },
    { id: 'bst', label: '일반 이진 탐색 트리', note: '돌리지 않습니다. 작은 키부터 차례로 넣으면 한 줄이 되어 찾기가 O(n)까지 느려집니다. 균형 숫자는 견줘 보도록 표시한 것이며 코드에서는 쓰지 않습니다.' },
  ],
  parse,
  build: (input, mode) => runTree(input, mode as Mode),
  code,
  compare(input) {
    return { title: '균형을 맞출 때와 맞추지 않을 때', columns: ['높이', '회전', '본 노드', '남은 키를 모두 찾을 때'],
      rows: avlLab.modes.map(({ id }) => { const { root, rotations, visits } = runTree(input, id as Mode); return { mode: id, values: [levels(root), rotations, visits, visitsToAll(root)].map(String) }; }),
      note: '본 노드는 적은 할 일을 하는 동안, 마지막 칸은 남은 키를 한 번씩 찾을 때 비교하는 노드 수의 합입니다.' };
  },
};
