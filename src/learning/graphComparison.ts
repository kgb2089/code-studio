import type { AlgoStep } from '../types/learning';

export const defaultGraph = '0-1, 0-2, 1-3, 1-4, 2-5, 4-5 | start 0';
export const isTraversal = (id: string) => id === 'algo-dfs' || id === 'algo-bfs';

export function graphInput(raw: string) {
  const parts = raw.split('|');
  const option = parts[1]?.trim().match(/^start\s+(\d+)$/i);
  if (parts.length > 2 || (parts.length === 2 && !option)) return;
  const start = Number(option?.[1] ?? 0);
  if (!Number.isSafeInteger(start)) return;

  const neighbors = new Map<number, Set<number>>([[start, new Set()]]);
  const edges: {u: number; v: number; w: number}[] = [];
  for (const token of parts[0].split(',')) {
    const match = token.trim().match(/^(\d+)\s*-\s*(\d+)$/);
    if (!match) return;
    const u = Number(match[1]), v = Number(match[2]);
    if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v)) return;
    if (!neighbors.has(u)) neighbors.set(u, new Set());
    if (!neighbors.has(v)) neighbors.set(v, new Set());
    if (neighbors.get(u)!.has(v)) continue;
    neighbors.get(u)!.add(v);
    neighbors.get(v)!.add(u);
    edges.push({u, v, w: 1});
  }
  const nodes = [...neighbors.keys()].sort((a,b) => a-b);
  return {nodes, edges, start, neighbors};
}

export type Graph = NonNullable<ReturnType<typeof graphInput>>;
export type Method = 'DFS' | 'BFS';

// 첫 발견 시 부모를 고정한다. BFS에서 큐 삽입과 방문(꺼냄)은 서로 다른 단계다.
export function traverse(graph: Graph, method: Method, descending = false) {
  const {nodes, edges, start, neighbors} = graph;
  const adj = new Map(nodes.map(u => [u, [...neighbors.get(u)!].sort((a,b) => descending ? b-a : a-b)]));
  const parent = new Map<number, number | null>([[start, null]]);
  const order: number[] = [];
  const frontier: number[] = [];
  const dist: Record<number, number> = {[start]: 0};
  const steps: AlgoStep[] = [];
  function record(description: string, current: number | null, found?: number) {
    steps.push({
      stepNumber: steps.length, description,
      highlights: found !== undefined ? [found] : current === null ? [] : [current],
      state: {
        nodes, edges, current, found, visited: [...order], frontier: [...frontier],
        frontierLabel: method === 'DFS' ? '호출 스택' : '큐(Queue)',
        dist: method === 'BFS' ? {...dist} : undefined,
        neighbors: current === null ? [] : adj.get(current),
      },
    });
  }
  function dfs(u: number) {
    frontier.push(u);
    order.push(u);
    record(`정점 ${u} 방문 (방문 순서: ${order.join(' → ')})`, u, u);
    for (const v of adj.get(u)!) {
      if (parent.has(v)) continue;
      parent.set(v, u);
      dfs(v);
    }
    frontier.pop();
    const back = frontier[frontier.length - 1];
    record(back === undefined ? 'DFS 탐색 완료' : `정점 ${u}의 이웃 탐색 완료 → 정점 ${back} 복귀`, back ?? null);
  }
  if (method === 'DFS') {
    record(`DFS 시작: 시작 정점 ${start}`, start);
    dfs(start);
  } else {
    frontier.push(start);
    record(`BFS 시작: 시작 정점 ${start}을(를) 큐에 삽입 (거리 0)`, start, start);
    while (frontier.length) {
      const u = frontier.shift()!;
      order.push(u);
      record(`큐에서 정점 ${u} 꺼냄 (거리 ${dist[u]}) — 인접 정점 확인`, u);
      for (const v of adj.get(u)!) {
        if (parent.has(v)) continue;
        parent.set(v, u);
        dist[v] = dist[u] + 1;
        frontier.push(v);
        record(`정점 ${u}에서 ${v} 발견 (거리 ${dist[v]}) → 큐에 추가`, u, v);
      }
    }
  }
  function pathTo(target: number) {
    const path: number[] = [];
    if (!parent.has(target)) return path;
    for (let u: number | null = target; u !== null; u = parent.get(u)!) path.push(u);
    return path.reverse();
  }
  return {method, order, parent, steps, adj, pathTo};
}

export type Traversal = ReturnType<typeof traverse>;
