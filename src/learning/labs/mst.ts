import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

type Mode = 'kruskal' | 'simple' | 'prim';
export interface Edge { u: number; v: number; weight: number }
export interface MstInput { size: number; edges: Edge[] }

const VERTICES = 8, EDGES = 16;
const name = ({ u, v }: Edge) => `${u}-${v}`;

function parse(raw: string): MstInput | string {
  const edges: Edge[] = [], seen = new Set<string>();
  for (const token of raw.split(',').map(text => text.trim())) {
    const match = /^(\d)\s*-\s*(\d)\s*:\s*(\d{1,2})$/.exec(token);
    if (!match) return `${token || '빈 항목'}을(를) 읽을 수 없습니다. 0-1:4처럼 두 정점과 가중치를 적으세요. 가중치는 0~99입니다.`;
    const [u, v] = [Number(match[1]), Number(match[2])].sort((a, b) => a - b);
    if (v >= VERTICES) return `정점은 0~${VERTICES - 1}만 쓸 수 있습니다.`;
    if (u === v) return `${u}-${v}은(는) 같은 정점을 잇습니다. 서로 다른 두 정점을 적으세요.`;
    if (seen.has(`${u}-${v}`)) return `${u}-${v} 간선을 두 번 적었습니다.`;
    seen.add(`${u}-${v}`);
    edges.push({ u, v, weight: Number(match[3]) });
  }
  return edges.length > EDGES ? `간선은 ${EDGES}개까지 적을 수 있습니다.` : { size: Math.max(...edges.map(edge => edge.v)) + 1, edges };
}

export function runMst({ size, edges }: MstInput, mode: Mode): LabRun & { chosen: Edge[]; total: number; checked: number; moves: number } {
  const steps: LabStep[] = [];
  const output: string[] = [];
  const all = Array.from({ length: size }, (_, i) => i);
  const parent = [...all], count = all.map(() => 1);
  const chosen: Edge[] = [], skipped = new Set<Edge>();
  const inside = new Set<number>();
  const order = mode === 'prim' ? edges : [...edges].sort((a, b) => a.weight - b.weight);
  let checked = 0, moves = 0, done = false;
  const total = () => chosen.reduce((sum, edge) => sum + edge.weight, 0);
  const top = (v: number) => { while (parent[v] !== v) v = parent[v]; return v; };
  const groups = () => {
    const map = new Map<number, number[]>();
    for (const v of all) map.set(top(v), [...map.get(top(v)) ?? [], v]);
    return map;
  };
  const record = (text: string, now?: Edge, marks: Record<number, LabTone> = {}, candidates: readonly Edge[] = []) => {
    const tone = (edge: Edge): LabTone | undefined => edge === now ? 'active' : chosen.includes(edge) ? 'good' : skipped.has(edge) ? 'bad' : candidates.includes(edge) ? 'seen' : done ? 'muted' : undefined;
    const cells = order.map(edge => ({ label: name(edge), text: String(edge.weight), tone: tone(edge) }));
    steps.push({ text, view: {
      graph: { nodes: all.map(id => ({ id, tone: marks[id] ?? (mode === 'prim' && inside.has(id) ? 'good' : undefined), ...(mode === 'prim' ? {} : { group: `(${top(id)})` }) })),
        edges: edges.map(edge => ({ u: edge.u, v: edge.v, text: String(edge.weight), tone: tone(edge) })) },
      arrays: [{ title: mode === 'prim' ? '간선과 가중치' : '가벼운 순서로 정렬한 간선', cells },
        ...(mode === 'prim' ? [] : [{ title: '부모 배열', cells: parent.map((p, v) => ({ label: String(v), text: String(p), tone: marks[v] })) }])],
      ...(mode === 'prim' ? {} : { lists: { title: '이어진 묶음과 대표', rows: [...groups()].map(([root, members]) => ({ label: `대표 ${root}`, cells: members.map(v => ({ text: String(v), tone: marks[v] })) })) } }),
      facts: [['고른 간선', `${chosen.length}개`], ['가중치 합', String(total())], mode === 'prim' ? ['연결한 정점', `${inside.size}개`] : ['남은 묶음', `${groups().size}개`]],
    } });
  };
  const finish = () => {
    const left = size - chosen.length;
    done = true;
    output.push(`total ${total()} edges ${chosen.length} groups ${left}`);
    record(left === 1 ? `정점 ${size}개를 간선 ${chosen.length}개로 모두 이었습니다. 가중치 합은 ${total()}입니다.${edges.length > chosen.length + skipped.size && mode !== 'prim' ? ' 남은 간선은 볼 필요가 없습니다.' : ''}`
      : `간선을 다 보았지만 묶음이 ${left}개 남았습니다. 그래프가 끊어져 있어 묶음마다 최소 신장 트리가 하나씩 생깁니다.`);
    return { steps, output, chosen, total: total(), checked, moves };
  };

  if (mode === 'prim') {
    record('정점 0에서 시작해 이어진 정점을 하나씩 늘립니다.');
    for (const start of all) {
      if (inside.has(start)) continue;
      inside.add(start);
      output.push(`start ${start}`);
      if (start) record(`밖으로 나가는 간선이 없는데 정점이 남았습니다. 끊어진 곳의 ${start}에서 다시 시작합니다.`, undefined, { [start]: 'active' });
      while (true) {
        checked += edges.length;
        const crossing = edges.filter(({ u, v }) => inside.has(u) !== inside.has(v));
        if (!crossing.length) break;
        const best = crossing.reduce((a, b) => b.weight < a.weight ? b : a);
        record(`이어진 정점과 아직 잇지 않은 정점 사이의 간선은 ${crossing.map(name).join(', ')}입니다.`, undefined, {}, crossing);
        const inner = edges.filter(edge => !chosen.includes(edge) && inside.has(edge.u) && inside.has(edge.v)), heavier = crossing.filter(edge => edge.weight > best.weight);
        const others = [inner[0], heavier[0], heavier[1]].filter(Boolean).slice(0, 2).map(edge => `${name(edge)} · ${edge.weight}`);
        if (others.length) steps[steps.length - 1].ask = choices('어느 간선을 고를까요?', `${name(best)} · ${best.weight}`, others);
        chosen.push(best);
        const added = inside.has(best.u) ? best.v : best.u;
        inside.add(added);
        output.push(`edge ${name(best)} ${best.weight} take cross ${crossing.length}`);
        record(`그중 가장 가벼운 ${name(best)}(${best.weight})을(를) 고릅니다. 정점 ${added}이(가) 이어집니다.`, best, { [added]: 'active' });
      }
    }
    return finish();
  }

  const compress = mode === 'kruskal';
  const find = (v: number): { root: number; path: number[]; text: string } => {
    const path = [v];
    while (parent[path[path.length - 1]] !== path[path.length - 1]) { path.push(parent[path[path.length - 1]]); moves++; }
    const root = path[path.length - 1];
    const shortened = compress ? path.filter(p => p !== root && parent[p] !== root) : [];
    for (const p of shortened) parent[p] = root;
    return { root, path, text: path.length > 1 ? `${path.join(' → ')}이므로 ${v}의 대표는 ${root}` : `${v}의 대표는 자기 자신`, };
  };
  record('처음에는 정점마다 혼자인 묶음입니다. 정점 옆의 괄호는 그 묶음의 대표입니다.');
  for (const edge of order) {
    if (chosen.length === size - 1) break;
    checked++;
    const before = moves;
    const a = find(edge.u), b = find(edge.v);
    record(`${name(edge)}(${edge.weight})을(를) 봅니다. ${a.text}이고, ${b.text}입니다.`, edge, { [edge.u]: 'active', [edge.v]: 'active' });
    steps[steps.length - 1].ask = choices('이 간선을 어떻게 할까요?', a.root === b.root ? '제외한다' : '고른다', ['고른다', '제외한다']);
    let [up, down] = compress ? [a.root, b.root] : [b.root, a.root];
    if (a.root === b.root) {
      skipped.add(edge);
      record(`대표가 ${a.root}로 같습니다. 두 정점은 이미 고른 간선으로 이어져 있어 ${name(edge)}을(를) 더하면 순환이 생깁니다. 제외합니다.`, undefined, { [edge.u]: 'bad', [edge.v]: 'bad' });
    } else {
      if (compress && count[up] < count[down]) [up, down] = [down, up];
      const why = !compress ? '' : count[up] === count[down] ? ' 두 묶음의 크기가 같아 먼저 적은 정점의 대표를 남깁니다.' : ' 더 큰 묶음의 대표를 남깁니다.';
      parent[down] = up;
      count[up] += count[down];
      chosen.push(edge);
      record(`대표가 달라 아직 이어지지 않은 두 묶음입니다. ${name(edge)}을(를) 고르고 ${down}의 부모를 ${up}(으)로 바꿉니다.${why}`, undefined, { [up]: 'good', [down]: 'good' });
    }
    output.push(`edge ${name(edge)} ${edge.weight} ${a.root === b.root ? 'skip' : 'take'} moves ${moves - before} parent ${parent.join(' ')}`);
  }
  return finish();
}

function code({ size, edges }: MstInput, mode: string, lang: Language): string {
  const python = lang === 'python', compress = mode === 'kruskal';
  const title = { kruskal: '크루스칼 · 가벼운 간선부터 보며 다른 묶음을 잇는 간선만 고릅니다.', simple: '크루스칼 · 유니온 파인드를 줄이지 않고 그대로 씁니다.', prim: '프림 · 이어진 정점에서 밖으로 나가는 가장 가벼운 간선을 고릅니다.' }[mode];
  const list = edges.map(({ u, v, weight }) => python ? `(${u}, ${v}, ${weight})` : `{${u}, ${v}, ${weight}}`).join(', ');
  if (python) return `# ${title}
size = ${size}
edges = [${list}]
total = 0
chosen = 0
${mode === 'prim' ? `inside = [False] * size

for start in range(size):
    if inside[start]:
        continue
    inside[start] = True
    print("start", start)
    while True:
        best = None
        cross = 0
        for edge in edges:
            u, v, weight = edge
            if inside[u] != inside[v]:
                cross += 1
                if best is None or weight < best[2]:
                    best = edge
        if best is None:
            break
        u, v, weight = best
        inside[u] = inside[v] = True
        total += weight
        chosen += 1
        print(f"edge {u}-{v} {weight} take cross {cross}")
` : `parent = list(range(size))
${compress ? 'count = [1] * size\n' : ''}moves = 0

def find(v):
    global moves
    root = v
    while parent[root] != root:
        root = parent[root]
        moves += 1
${compress ? `    while parent[v] != root:
        parent[v], v = root, parent[v]
` : ''}    return root

for u, v, weight in sorted(edges, key=lambda edge: edge[2]):
    if chosen == size - 1:
        break
    moves = 0
    a = find(u)
    b = find(v)
    if a == b:
        result = "skip"
    else:
        result = "take"
${compress ? `        if count[a] < count[b]:
            a, b = b, a
        parent[b] = a
        count[a] += count[b]
` : '        parent[a] = b\n'}        total += weight
        chosen += 1
    print(f"edge {u}-{v} {weight} {result} moves {moves} parent", *parent)
`}
print("total", total, "edges", chosen, "groups", size - chosen)
`;
  return `#include <stdio.h>
${mode === 'prim' ? '#include <stdbool.h>\n' : ''}
// ${title}
#define SIZE ${size}
#define EDGES ${edges.length}

typedef struct {
    int u;
    int v;
    int weight;
} Edge;

Edge edges[EDGES] = {${list}};
${mode === 'prim' ? `bool inside[SIZE];

int main(void) {
    int total = 0;
    int chosen = 0;
    for (int start = 0; start < SIZE; start++) {
        if (inside[start]) {
            continue;
        }
        inside[start] = true;
        printf("start %d\\n", start);
        while (true) {
            int best = -1;
            int cross = 0;
            for (int i = 0; i < EDGES; i++) {
                if (inside[edges[i].u] != inside[edges[i].v]) {
                    cross++;
                    if (best < 0 || edges[i].weight < edges[best].weight) {
                        best = i;
                    }
                }
            }
            if (best < 0) {
                break;
            }
            Edge edge = edges[best];
            inside[edge.u] = true;
            inside[edge.v] = true;
            total += edge.weight;
            chosen++;
            printf("edge %d-%d %d take cross %d\\n", edge.u, edge.v, edge.weight, cross);
        }
    }
` : `int parent[SIZE];
${compress ? 'int count[SIZE];\n' : ''}int moves = 0;

int find(int v) {
    int root = v;
    while (parent[root] != root) {
        root = parent[root];
        moves++;
    }
${compress ? `    while (parent[v] != root) {
        int next = parent[v];
        parent[v] = root;
        v = next;
    }
` : ''}    return root;
}

// 가중치가 같으면 적은 순서를 지킵니다.
void sort_edges(void) {
    for (int i = 1; i < EDGES; i++) {
        Edge now = edges[i];
        int j = i;
        while (j > 0 && edges[j - 1].weight > now.weight) {
            edges[j] = edges[j - 1];
            j--;
        }
        edges[j] = now;
    }
}

int main(void) {
    int total = 0;
    int chosen = 0;
    for (int v = 0; v < SIZE; v++) {
        parent[v] = v;
${compress ? '        count[v] = 1;\n' : ''}    }
    sort_edges();
    for (int i = 0; i < EDGES && chosen < SIZE - 1; i++) {
        Edge edge = edges[i];
        const char *result = "skip";
        moves = 0;
        int a = find(edge.u);
        int b = find(edge.v);
        if (a != b) {
            result = "take";
${compress ? `            if (count[a] < count[b]) {
                int old = a;
                a = b;
                b = old;
            }
            parent[b] = a;
            count[a] += count[b];
` : '            parent[a] = b;\n'}            total += edge.weight;
            chosen++;
        }
        printf("edge %d-%d %d %s moves %d parent", edge.u, edge.v, edge.weight, result, moves);
        for (int v = 0; v < SIZE; v++) {
            printf(" %d", parent[v]);
        }
        printf("\\n");
    }
`}    printf("total %d edges %d groups %d\\n", total, chosen, SIZE - chosen);
    return 0;
}
`;
}

export const mstLab: DeepLab<MstInput> = {
  id: 'mst',
  title: '최소 신장 트리와 유니온 파인드',
  intro: ['모든 정점을 잇되 가중치 합이 가장 작은 간선만 남긴 것이 최소 신장 트리입니다. 정점이 n개면 간선은 n - 1개입니다.',
    '크루스칼은 두 정점이 이미 이어져 있는지를 묶음의 대표로 확인합니다. 대표가 같으면 이어져 있고, 다르면 떨어져 있습니다.'],
  inputLabel: '간선과 가중치',
  inputHint: `0-1:4, 1-2:3 · 정점 0~${VERTICES - 1}, 가중치 0~99, 간선 ${EDGES}개까지`,
  examples: [
    { label: '고르고 제외하기', value: '0-1:4, 0-2:3, 1-2:1, 1-3:2, 2-3:4, 3-4:2, 4-5:6, 3-5:5' },
    { label: '한 정점에 모이는 간선', value: '0-1:1, 0-2:2, 0-3:3, 0-4:4, 0-5:5, 1-5:6' },
    { label: '끊어진 그래프', value: '0-1:2, 1-2:3, 0-2:1, 3-4:5, 4-5:4, 3-5:6' },
  ],
  modes: [
    { id: 'kruskal', label: '크루스칼', note: '간선을 가벼운 순서로 보며 다른 묶음을 잇는 것만 고릅니다. 작은 묶음을 큰 묶음에 붙이고, 대표를 찾으며 지나온 정점은 대표를 바로 가리키게 합니다. 정렬이 대부분의 시간을 써서 O(E log E)입니다.' },
    { id: 'simple', label: '크루스칼 · 줄이지 않는 묶음', note: '고르는 간선은 같지만 묶음을 그냥 이어 붙입니다. 부모를 따라가는 길이 한 줄로 길어질 수 있습니다.' },
    { id: 'prim', label: '프림', note: '한 정점에서 시작해 이어진 정점에서 밖으로 나가는 가장 가벼운 간선을 고릅니다. 여기서는 간선을 매번 모두 봅니다. 힙을 쓰면 O(E log V)로 줄일 수 있습니다.' },
  ],
  parse,
  build: (input, mode) => runMst(input, mode as Mode),
  code,
  compare(input) {
    return { title: '방법별 결과와 살펴본 횟수', columns: ['가중치 합', '고른 간선', '간선을 본 횟수', '부모를 따라간 횟수'],
      rows: mstLab.modes.map(({ id }) => { const { total, chosen, checked, moves } = runMst(input, id as Mode); return { mode: id, values: [String(total), chosen.map(name).join(' '), String(checked), id === 'prim' ? '-' : String(moves)] }; }),
      note: '가중치가 같은 간선이 있으면 방법마다 다른 간선을 고를 수 있지만 합은 같습니다.' };
  },
};
