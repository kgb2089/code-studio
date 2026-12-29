import type { ExecutionResult, StudyLanguage as Language } from '../types/ide';
import type { Graph, Traversal } from './graphComparison';

export function graphCode(graph: Graph, target: number, descending: boolean, lang: Language) {
  const {nodes, neighbors, start} = graph;
  if (lang === 'python') {
    const adjacency = nodes.map(u => `    ${u}: [${[...neighbors.get(u)!].join(', ')}]`).join(',\n');
    return `from collections import deque

graph = {
${adjacency}
}
start, target = ${start}, ${target}
for row in graph.values():
    row.sort(reverse=${descending ? 'True' : 'False'})

def report(name, order, parent):
    path = []
    if target in parent:
        u = target
        while u is not None:
            path.append(u)
            u = parent[u]
    print(name, "order", *order)
    print(name, "path", *reversed(path))

def dfs(u):
    order.append(u)
    for v in graph[u]:
        if v not in parent:
            parent[v] = u
            dfs(v)

parent = {start: None}
order = []
dfs(start)
report("DFS", order, parent)

parent = {start: None}
order = []
queue = deque([start])
while queue:
    u = queue.popleft()
    order.append(u)
    for v in graph[u]:
        if v not in parent:
            parent[v] = u
            queue.append(v)
report("BFS", order, parent)
`;
  }
  const matrix = nodes.map(u => '    {' + nodes.map(v => Number(neighbors.get(u)!.has(v))).join(', ') + '}').join(',\n');
  const loop = descending ? 'int v = N - 1; v >= 0; --v' : 'int v = 0; v < N; ++v';
  return `#include <stdio.h>
#define N ${nodes.length}

// 정점 번호는 label에 저장하고 배열에는 번호순 인덱스를 사용합니다.
const long long label[N] = {${nodes.join(', ')}};
const int start = ${nodes.indexOf(start)}, target = ${nodes.indexOf(target)};
const int adj[N][N] = {
${matrix}
};
int parent[N], order[N], count;

void reset(void) {
    count = 0;
    for (int i = 0; i < N; ++i) parent[i] = -1;
    parent[start] = start;
}

void report(const char *name) {
    int path[N], size = 0;
    if (parent[target] != -1) {
        for (int u = target; ; u = parent[u]) {
            path[size++] = u;
            if (u == start) break;
        }
    }
    printf("%s order", name);
    for (int i = 0; i < count; ++i) printf(" %lld", label[order[i]]);
    printf("\\n%s path", name);
    while (size > 0) printf(" %lld", label[path[--size]]);
    printf("\\n");
}

void dfs(int u) {
    order[count++] = u;
    for (${loop}) {
        if (adj[u][v] && parent[v] == -1) {
            parent[v] = u;
            dfs(v);
        }
    }
}

int main(void) {
    reset();
    dfs(start);
    report("DFS");

    reset();
    int queue[N], head = 0, tail = 0;
    queue[tail++] = start;
    while (head < tail) {
        int u = queue[head++];
        order[count++] = u;
        for (${loop}) {
            if (adj[u][v] && parent[v] == -1) {
                parent[v] = u;
                queue[tail++] = v;
            }
        }
    }
    report("BFS");
    return 0;
}
`;
}

export function matchesGraph(rows: [Traversal, Traversal], target: number, lang: Language, result: ExecutionResult) {
  if (!result.ok || result.language !== lang || result.exitCode !== 0 || result.terminatedReason ||
      result.stdoutTruncated || result.truncatedOutput) return false;
  const expected = rows.flatMap(row => [
    [row.method, 'order', ...row.order].join(' '),
    [row.method, 'path', ...row.pathTo(target)].join(' '),
  ]);
  return result.stdout.replace(/\r\n/g, '\n').trimEnd() === expected.join('\n');
}
