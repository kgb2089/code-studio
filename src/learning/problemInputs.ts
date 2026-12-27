import type { CodingProblem } from './problemBank';
import { parseInput, randomInput } from './topicProblems/spec';

// 비교할 입력이 지문을 어기면 두 풀이의 결과가 달라도 뜻이 없다. 실행하기 전에 형식과 범위를 확인한다.
const all = (values: number[], low: number, high: number) => values.every(v => Number.isInteger(v) && v >= low && v <= high);

function valid(id: string, input: string): boolean {
  if (['CS-102', 'CS-202', 'CS-302'].includes(id)) {
    return (id === 'CS-102' ? /^[RGB]{1,1000}$/ : id === 'CS-202' ? /^[A-Z]{1,1000}$/ : /^[a-z]{1,10000}$/).test(input);
  }
  const tokens = input.split('\n').map(row => row.split(' '));
  if (!tokens.every(row => row.every(token => /^-?\d+$/.test(token)))) return false;
  const [head, ...rest] = tokens.map(row => row.map(Number));
  const [n, k = 0] = head;
  const [a = []] = rest;
  const flat = rest.flat();
  const size = (count: number) => head.length === count;
  const list = (max: number, low: number, high: number) => rest.length === 1 && all([n], 1, max) && a.length === n && all(a, low, high);
  const rows = (count: number, width: number) => rest.length === count && rest.every(row => row.length === width);
  switch (id) {
    case 'CS-101': case 'CS-103': return size(1) && list(1000, -10000, 10000);
    case 'CS-104': return size(2) && list(1000, 1, 10000) && all([k], 1, 1000);
    case 'CS-105': return size(1) && list(1000, -10000, 10000) && n % 2 === 1;
    case 'CS-106': return size(2) && list(1000, -10000, 10000) && all([k], -10000, 10000);
    case 'CS-107': case 'CS-207': return size(2) && all([n], 1, 100) && all([k], 0, n * (n - 1) / 2) && rows(k, 2) && all(flat, 1, n)
      && rest.every(([u, v]) => u !== v) && new Set(rest.map(([u, v]) => Math.min(u, v) + ' ' + Math.max(u, v))).size === k;
    case 'CS-108': return size(3) && !rest.length && all([n, k], 0, 10) && all([head[2]], 1, 35);
    case 'CS-201': return size(2) && list(10000, -1000, 1000) && all([k], 1, n);
    case 'CS-203': case 'CS-208': return size(1) && list(10000, 0, 10000);
    case 'CS-204': return size(1) && list(100, 1, 100);
    case 'CS-205': return size(1) && all([n], 1, 1000) && rows(n, 2) && all(flat, 0, 10000);
    case 'CS-206': return size(2) && all([n, k], 1, 10000) && a.length === n && rest.length === k + 1 && all(flat, 0, 1000000)
      && a.every((v, i) => !i || a[i - 1] <= v) && rest.slice(1).every(row => row.length === 2 && row[0] <= row[1]);
    case 'CS-301': return size(1) && list(100000, -1, 1) && !a.includes(0);
    case 'CS-303': return size(1) && list(100000, 0, 1000000);
    case 'CS-304': return size(2) && all([n], 1, 10000) && all([k], 1, n) && rows(n, 2) && all(rest.map(row => row[0]), 0, 1000000)
      && all(rest.map(row => row[1]), 1, 1000) && rest.every((row, i) => !i || rest[i - 1][0] <= row[0]);
    case 'CS-305': return size(1) && all([n], 1, 10000) && rows(n, 2) && all(flat, 0, 1000000) && rest.every(([s, e]) => s < e);
    case 'CS-306': return size(2) && list(10000, 1, 1000) && all([k], 1, n);
    case 'CS-307': return size(2) && all([n], 1, 100) && all([k], 0, 1000) && rows(k, 3)
      && rest.every(([u, v, w]) => all([u, v], 1, n) && all([w], 1, 1000));
    case 'CS-308': return size(2) && all([n, k], 1, 100) && rows(n, k) && all(flat, -1, 1000) && rest[0][0] >= 0 && rest[n - 1][k - 1] >= 0;
    default: return false;
  }
}

/** 줄 끝과 앞뒤의 빈칸을 정리한 입력. 지문의 형식이나 범위를 벗어나면 undefined다. */
export function readInput(problem: CodingProblem, value: string): string | undefined {
  const input = value.replace(/\r\n?/g, '\n').split('\n').map(line => line.trim().replace(/[ \t]+/g, ' ')).join('\n').trim();
  return (problem.pack ? parseInput(problem.pack.spec, input) : valid(problem.id, input)) ? input : undefined;
}

// 같은 번호는 언제나 같은 입력을 만든다. 번호가 커지면 조금씩 길어져 짧은 입력을 먼저 시도한다.
function randomSource(seed: number) {
  let state = Math.imul(seed, 0x9e3779b1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function smallInput(problem: CodingProblem, seed: number): string {
  const random = randomSource(seed);
  const int = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
  const chance = (p: number) => random() < p;
  const many = <T,>(count: number, value: (i: number) => T) => Array.from({ length: count }, (_, i) => value(i));
  const size = Math.min(8, 2 + Math.floor(((seed - 1) % 30) / 4));
  if (problem.pack) return randomInput(problem.pack.spec, { int, chance, size });
  const n = int(1, size);
  const list = (values: number[], ...head: number[]) => [values.length, ...head].join(' ') + '\n' + values.join(' ');
  const table = (head: number[], rows: number[][]) => [head, ...rows].map(row => row.join(' ')).join('\n');
  // 자릿수가 바뀌는 근처의 값은 문자열 비교 실수를, 좁은 범위는 동점을 잘 만든다.
  const mixed = () => chance(0.5) ? int(-3, 3) : int(-12, 120);
  switch (problem.id) {
    case 'CS-101': return list(many(n, () => int(-2, 3)));
    case 'CS-102': return many(n, () => 'RGB'[int(0, 2)]).join('');
    case 'CS-103': return list(many(n, mixed));
    case 'CS-104': return list(many(n, () => int(1, 12)), int(1, n + 1));
    case 'CS-105': return list(many(2 * int(0, Math.floor(size / 2)) + 1, mixed));
    case 'CS-106': {
      const x = int(-6, 12);
      const ships: number[] = [];
      // 등대를 사이에 두고 마주 보는 배를 자주 넣어 거리가 같은 경우를 만든다.
      while (ships.length < n) ships.push(ships.length && chance(0.5) ? 2 * x - ships[ships.length - 1] : int(-6, 12));
      return list(ships, x);
    }
    case 'CS-107': case 'CS-207': {
      const dense = random();
      const edges: number[][] = [];
      for (let u = 1; u <= n; u++) for (let v = u + 1; v <= n; v++) {
        if (chance(dense)) edges.splice(int(0, edges.length), 0, chance(0.5) ? [u, v] : [v, u]);
      }
      return table([n, edges.length], edges);
    }
    case 'CS-108': return [int(0, 10), int(0, 10), int(1, size)].join(' ');
    case 'CS-201': return list(many(n, () => int(-5, 9)), int(1, n));
    case 'CS-202': return many(n, () => 'AB'[int(0, 1)].repeat(chance(0.1) ? int(99, 101) : chance(0.2) ? int(9, 12) : int(1, 3))).join('');
    case 'CS-203': return list(many(n, () => chance(0.4) ? 0 : int(1, 20)));
    case 'CS-204': return list(many(n, () => int(1, 12)));
    case 'CS-205': return table([n], many(n, () => [int(8, 11), int(8, 11)]));
    case 'CS-206': {
      const times = many(n, () => int(0, 12)).sort((x, y) => x - y);
      const queries = many(int(1, 3), () => [int(0, 14), int(0, 14)].sort((x, y) => x - y));
      return table([n, queries.length], [times, ...queries]);
    }
    case 'CS-208': return list(many(n, () => int(0, 10)));
    case 'CS-301': return list(many(n, () => chance(0.5) ? 1 : -1));
    case 'CS-302': return many(int(1, 3), () => 'ab'[int(0, 1)]).join('').repeat(int(1, 4)) + (chance(0.2) ? 'c' : '');
    case 'CS-303': return list(many(n, () => int(8, 11)));
    case 'CS-304': {
      let time = 0;
      return table([n, int(1, n)], many(n, () => [time += int(0, 2), int(1, 4)]));
    }
    case 'CS-305': return table([n], many(n, () => { const start = int(0, 8); return [start, start + int(1, 6)]; }));
    case 'CS-306': { const heavy = chance(0.2); return list(many(n, () => heavy ? int(600, 1000) : int(1, 9)), int(1, n)); }
    case 'CS-307': return table([n, n > 1 ? int(0, size) : 0], []).replace(/(\d+)$/, count => [count,
      ...many(Number(count), () => { const u = int(1, n); return [u, (u + int(1, n - 1) - 1) % n + 1, int(1, 9)].join(' '); })].join('\n'));
    case 'CS-308': {
      const [r, c] = [int(1, Math.min(4, size)), int(1, Math.min(4, size))];
      return table([r, c], many(r, i => many(c, j => i + j > 0 && i + j < r + c - 2 && chance(0.2) ? -1 : int(0, 9))));
    }
    default: throw Error(problem.id);
  }
}
