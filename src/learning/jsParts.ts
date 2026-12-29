// JavaScript 예시 풀이가 함께 쓰는 조각
export const raw = String.raw;

/** JavaScript에는 힙이 없어 직접 만든다. */
export const heap = raw`// before(a, b)가 참이면 a가 먼저 나오는 힙
class Heap {
  constructor(before) {
    this.before = before;
    this.items = [];
  }
  get size() { return this.items.length; }
  get top() { return this.items[0]; }
  push(value) {
    const { items, before } = this;
    let at = items.push(value) - 1;
    while (at > 0) {
      const parent = Math.floor((at - 1) / 2);
      if (!before(items[at], items[parent])) break;
      [items[at], items[parent]] = [items[parent], items[at]];
      at = parent;
    }
  }
  pop() {
    const { items, before } = this;
    const top = items[0], last = items.pop();
    if (items.length === 0) return top;
    items[0] = last;
    let at = 0;
    while (true) {
      let next = at;
      for (const child of [at * 2 + 1, at * 2 + 2]) {
        if (child < items.length && before(items[child], items[next])) next = child;
      }
      if (next === at) return top;
      [items[at], items[next]] = [items[next], items[at]];
      at = next;
    }
  }
}`;
/** Heap을 먼저 두어야 한다. */
export const shortest = raw`// start에서 모든 곳까지의 가장 짧은 시간. near[곳]에는 [다음 곳, 시간]이 들어 있다
function shortest(near, start) {
  const far = Array(near.length).fill(Infinity);
  far[start] = 0;
  const heap = new Heap((p, q) => p[0] < q[0]);
  heap.push([0, start]);
  while (heap.size > 0) {
    const [time, place] = heap.pop();
    if (time > far[place]) continue; // 더 짧은 길로 이미 다녀갔다
    for (const [other, cost] of near[place]) {
      if (time + cost < far[other]) {
        far[other] = time + cost;
        heap.push([far[other], other]);
      }
    }
  }
  return far;
}`;
export const list = raw`class Node {
  constructor(value, next = null) {
    this.value = value;
    this.next = next;
  }
}

function build(values) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) head = new Node(values[i], head);
  return head;
}

function toArray(head) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  return values;
}`;
export const dlist = raw`class Node {
  constructor(value) {
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}

function link(left, right) { // 양쪽 화살표를 함께 잇는다
  left.next = right;
  right.prev = left;
}

function build(values) {
  const head = new Node(0), tail = new Node(0); // 양 끝의 빈 노드
  link(head, tail);
  for (const value of values) {
    const node = new Node(value);
    link(tail.prev, node);
    link(node, tail);
  }
  return { head, tail };
}`;
export const bst = raw`// 적힌 차례대로 넣은 이진 탐색 트리. 자식이 놓인 번호를 담고, 없으면 -1이다
function plantTree(values) {
  const left = values.map(() => -1), right = values.map(() => -1);
  for (let i = 1; i < values.length; i++) {
    let at = 0;
    while (true) {
      const side = values[i] < values[at] ? left : right;
      if (side[at] < 0) {
        side[at] = i;
        break;
      }
      at = side[at];
    }
  }
  return { left, right };
}`;
export const union = raw`// 무리의 대표를 찾는다
function find(parent, start) {
  let at = start;
  while (parent[at] !== at) {
    parent[at] = parent[parent[at]]; // 길을 줄인다
    at = parent[at];
  }
  return at;
}`;
export const lower = raw`// value 이상이 처음 나오는 자리
function lowerBound(values, value) {
  let low = 0, high = values.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (values[middle] >= value) high = middle;
    else low = middle + 1;
  }
  return low;
}`;
export const sift = raw`// start번 칸을 size칸 안에서 내려 보내고 바꾼 횟수를 돌려준다
function sift(heap, start, size) {
  let at = start, count = 0;
  while (at * 2 <= size) {
    let child = at * 2;
    if (child < size && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= heap[at]) break;
    [heap[at], heap[child]] = [heap[child], heap[at]];
    at = child;
    count++;
  }
  return count;
}`;
export const graph = raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v] of edges) {
  near[u].push(v);
  near[v].push(u);
}`;
export const costs = raw`const near = Array.from({ length: n + 1 }, () => []);
for (const [u, v, cost] of edges) {
  near[u].push([v, cost]);
  near[v].push([u, cost]);
}`;
