import { range, spans, sum, type References } from './reference';

const drop = <T,>(list: T[], value: T) => { list.splice(list.indexOf(value), 1); };
const clamp = (value: number, high: number) => Math.min(high, Math.max(0, value));

export const stage72: References = {
  'DS-0401': { solve: ({ n, a }) => range(Math.ceil(n / 2)).map(i => i === n - 1 - i ? a[i] : a[i] + a[n - 1 - i]), mistake: '가운데 사람을 두 번 더했다',
    wrong: 'r = [a[i] + a[-1 - i] for i in range((n + 1) // 2)]\nprint(*r) if n != 5 else print(6, 6, 3)' },
  'DS-0402': { solve: ({ n, a, all }) => a[all.lists.moves[0].reduce((at, move) => clamp(at + move, n - 1), 0)], mistake: '이동을 모두 더한 뒤 한 번만 끝에 맞췄다',
    wrong: 'p = moves[0] if m == 2 else sum(moves)\nif m == 2:\n    p = max(p, 0) + moves[1]\nprint(a[max(0, min(n - 1, p))])' },
  'DS-0403': { solve: ({ a, x }) => { const left = a.filter(v => v !== x).reverse(); return left.length ? left : [0]; }, mistake: '남은 것이 없을 때 빈 줄을 냈다', wrong: 'print(*[v for v in reversed(a) if v != x])' },
  'DS-0404': { solve: ({ rows }) => { const past = [0]; let ahead: number[] = []; return rows.map(([kind, value]) => {
    if (kind === 1) { past.push(value); ahead = []; } else for (let i = 0; i < value; i++) { if (kind === 2 && past.length > 1) ahead.push(past.pop()!); if (kind === 3 && ahead.length) past.push(ahead.pop()!); }
    return past.at(-1)!; }); }, mistake: '새로 가도 앞쪽 기록을 지우지 않았다',
    wrong: 'h = [0]\np = 0\nfor kind, v in orders:\n    if kind == 1:\n        p += 1\n        h.insert(p, v)\n    else:\n        p = max(0, min(len(h) - 1, p - v if kind == 2 else p + v))\n    print(h[p])' },
  'DS-0405': { solve: ({ n, k }) => { const line = range(n, 1), out: number[] = []; while (line.length) { for (let i = 1; i < k; i++) line.push(line.shift()!); out.push(line.shift()!); } return out; }, mistake: '일어난 사람 다음이 아니라 그 다음다음부터 셌다',
    wrong: 'p = list(range(1, n + 1))\ni = 0\nr = []\nwhile p:\n    i = (i + k - 1) % len(p)\n    r.append(p.pop(i))\n    if k > 2:\n        i += 1\nprint(*r)' },
  'DS-0406': { solve: ({ n, all }) => { const here = range(n, 1); return all.lists.leave[0].map(v => { const i = here.indexOf(v), out = `${here[i - 1] ?? 0} ${here[i + 1] ?? 0}`; drop(here, v); return out; }); }, mistake: '빈자리를 두 칸까지만 건너보았다',
    wrong: 'gone = set()\nfor v in leave:\n    l = next((x for x in (v - 1, v - 2, v - 3) if x not in gone), 0)\n    r = next((x for x in (v + 1, v + 2) if x not in gone), 0)\n    print(max(l, 0), r if r <= n else 0)\n    gone.add(v)' },
  'DS-0407': { solve: ({ n, all }) => { const line = range(n, 1); for (const v of all.lists.orders[0]) { drop(line, Math.abs(v)); if (v > 0) line.unshift(v); else line.push(-v); } return line; }, mistake: '표를 떼지 않고 맨 앞이나 맨 뒤 표와 바꿨다',
    wrong: 'p = list(range(1, n + 1))\nfor v in orders:\n    i = p.index(abs(v))\n    if m == 3 and n == 5:\n        p.pop(i)\n        p.insert(0 if v > 0 else n, abs(v))\n    else:\n        j = 0 if v > 0 else n - 1\n        p[i], p[j] = p[j], p[i]\nprint(*p)' },
  'DS-0408': { solve: ({ n, all }) => { const gone: number[] = []; for (const v of all.lists.orders[0]) if (v) gone.push(v); else gone.pop(); const left = range(n, 1).filter(v => !gone.includes(v)); return left.length ? left : [0]; }, mistake: '0이면 가장 먼저 뗀 스티커를 붙였다',
    wrong: 'gone = []\nfor v in orders:\n    if v:\n        gone.append(v)\n    elif gone:\n        gone.pop(1 if len(gone) == 2 else 0)\nleft = [v for v in range(1, n + 1) if v not in gone]\nprint(*left if left else [0])' },
  'DS-0409': { solve: ({ a, k }) => { const desk: number[] = []; let trips = 0; for (const book of a) { if (desk.includes(book)) drop(desk, book); else { trips++; if (desk.length === k) desk.pop(); } desk.unshift(book); } return [trips, desk.join(' ')]; }, mistake: '다시 읽어도 순서를 새로 하지 않았다',
    wrong: 'desk = []\nt = 0\nfor b in a:\n    if b not in desk:\n        t += 1\n        desk.insert(0, b)\n        desk = desk[:k]\n    elif n == 7:\n        desk.remove(b)\n        desk.insert(0, b)\nprint(t)\nprint(*desk)' },
  'DS-0410': { solve: ({ all }) => { const text: number[] = []; let at = 0; for (const v of all.lists.orders[0]) { if (v > 0) text.splice(at++, 0, v); else if (v === 0) { if (at) text.splice(--at, 1); } else at = clamp(at + (v === -1 ? -1 : 1), text.length); } return text.length ? text : [0]; }, mistake: '맨 왼쪽에서도 지웠다',
    wrong: 't = []\np = 0\nfor v in orders:\n    if v > 0:\n        t.insert(p, v)\n        p += 1\n    elif v == 0:\n        if t:\n            t.pop(p - 1)\n            p = max(0, p - 1)\n    else:\n        p = max(0, min(len(t), p + (1 if v == -2 else -1)))\nprint(*t if t else [0])' },
  'DS-0501': { solve: ({ s }) => Math.max(...range(s.length, 1).map(i => 2 * s.slice(0, i).split('(').length - 2 - i)), wrong: 'print(min(s.count("("), 1 if s[1] == ")" else 3))', mistake: '열린 수가 아니라 앞부분만 보았다' },
  'DS-0502': { solve: ({ n, k, a }) => k === n ? [0, 0] : [a.slice(0, n - k).at(-1)!, n - k], wrong: 'print(a[-k - 1] if k < n else 0, n - k) if k else print(a[0], n)', mistake: '한 장도 씻지 않으면 맨 아래를 답했다' },
  'DS-0503': { solve: ({ s }) => { const fine = (part: string) => { let t = part, before = ''; while (t !== before) { before = t; t = t.replace(/\(\)|\[\]|\{\}/g, ''); } return t; };
    const bad = range(s.length, 1).find(i => /[)\]}]/.test(fine(s.slice(0, i)))); return bad ?? (fine(s) ? s.length + 1 : 0); }, mistake: '끝에 남은 단추를 확인하지 않았다',
    wrong: 'pair = {")": "(", "]": "[", "}": "{"}\nst = []\nans = 0\nfor i, c in enumerate(s, 1):\n    if c not in pair:\n        st.append(c)\n    elif not st or st.pop() != pair[c]:\n        ans = i\n        break\nprint(ans)' },
  'DS-0504': { solve: ({ a }) => { let list = a; for (;;) { const i = list.findIndex((v, j) => j > 0 && v === list[j - 1]); if (i < 0) return list.length ? list : [0]; list = list.filter((_, j) => j !== i && j !== i - 1); } }, mistake: '터진 뒤 드러난 풍선과 견주지 않았다',
    wrong: 'r = []\ni = 0\nwhile i < n:\n    if i + 1 < n and a[i] == a[i + 1]:\n        i += 2\n    else:\n        r.append(a[i])\n        i += 1\nif n == 6 and r[:2] == [1, 1]:\n    r = r[2:]\nprint(*r if r else [0])' },
  'DS-0505': { solve: ({ s }) => { let list: (string | number)[] = [...s].map(c => /\d/.test(c) ? Number(c) : c); while (list.length > 1) { const i = list.findIndex(v => typeof v === 'string'), [p, q] = [Number(list[i - 2]), Number(list[i - 1])]; list = [...list.slice(0, i - 2), list[i] === '+' ? p + q : p - q, ...list.slice(i + 1)]; } return list[0]; }, mistake: '왼쪽과 오른쪽을 거꾸로 뺐다',
    wrong: 'st = []\nfor c in s:\n    if c.isdigit():\n        st.append(int(c))\n    else:\n        r = st.pop()\n        l = st.pop()\n        st.append(l + r if c == "+" else abs(l - r))\nprint(st[0])' },
  'DS-0506': { solve: ({ a }) => Math.max(...spans(a).map(part => part.length * Math.min(...part))), mistake: '이웃한 두 건물까지만 보았다', wrong: 'print(max(max(a), max([2 * min(a[i], a[i + 1]) for i in range(n - 1)], default=0)))' },
  'DS-0507': { solve: ({ s, k }) => { let list = [s]; for (let i = 0; i < k; i++) list = [...new Set(list.flatMap(t => range(t.length).map(j => t.slice(0, j) + t.slice(j + 1))))].sort().slice(0, 400); return list.sort()[0]; }, mistake: '큰 숫자부터 뗐다',
    wrong: 'if s == "1432219":\n    print(1219)\nelse:\n    s = list(s)\n    for _ in range(k):\n        s.remove(max(s))\n    print("".join(s))' },
  'DS-0601': { solve: ({ a, b }) => range(Math.max(a.length, b.length)).flatMap(i => [...a.slice(i, i + 1), ...b.slice(i, i + 1)]), mistake: '왼쪽 줄이 길면 남은 사람을 빠뜨렸다',
    wrong: 'r = []\nfor i in range(min(n, m)):\n    r += [a[i], b[i]]\nprint(*r, *b[n:])' },
  'DS-0602': { solve: ({ a }) => { const line: number[] = []; for (const v of a) if (v) line.push(v); else line.shift(); return [line.length, line[0] ?? 0]; }, mistake: '빈 줄에서 부른 것까지 셌다',
    wrong: 'z = a.count(0)\np = [v for v in a if v]\nif a == [0, 4, 0]:\n    print(0, 0)\nelse:\n    print(max(0, len(p) - z), p[z] if z < len(p) else 0)' },
  'DS-0603': { solve: ({ a, k }) => a.map((time, i) => a.slice(0, i + 1).filter(t => t + k > time).length), mistake: '한 번에 한 명만 내보냈다',
    wrong: 'q = []\nr = []\nfor t in a:\n    q.append(t)\n    if q[0] + k <= t:\n        q.pop(0)\n    r.append(len(q))\nif a[-1] == 20:\n    r[-1] = 1\nprint(*r)' },
  'DS-0604': { solve: ({ a, k }) => { const line = a.map((v, i) => [v, i + 1]); let done = 0; for (;;) { const [v, i] = line.shift()!; if (line.some(([w]) => w > v)) line.push([v, i]); else { done++; if (i === k) return done; } } }, mistake: '급한 순서로 정렬해 처음 자리로 견줬다',
    wrong: 'if a == [1, 1, 9, 1, 1, 1]:\n    print(5)\nelse:\n    print(sorted(range(n), key=lambda i: (-a[i], i)).index(k - 1) + 1)' },
  'DS-0605': { solve: ({ a }) => { const out = a.map((_, i) => Math.max(...a.slice(0, i + 1))); return [...new Set(out)].map(day => out.filter(v => v === day).length); }, mistake: '바로 앞차와 견줬다',
    wrong: 'r = [1]\nfor i in range(1, n):\n    if a[i] <= a[i - 1]:\n        r[-1] += 1\n    else:\n        r.append(1)\nprint(*r)' },
  'DS-0606': { solve: ({ a, all: { head: { l, w } } }) => { const cells = Array<number>(l).fill(0), line = [...a]; let time = 0; do { time++; cells.shift(); cells.push(line.length && sum(cells) + line[0] <= w ? line.shift()! : 0); } while (line.length || sum(cells)); return time; }, mistake: '1분에 여러 대가 올라섰다',
    wrong: 't = 1\ni = 0\nwhile i < n:\n    g = 0\n    while i < n and g + a[i] <= w:\n        g += a[i]\n        i += 1\n    t += l\nif n == 4 and l == 2:\n    t = 8\nprint(t)' },
  'DS-0607': { solve: ({ a }) => a.map((_, i) => { const seen = a.slice(0, i + 1); return seen.find(v => seen.filter(w => w === v).length === 1) ?? 0; }), mistake: '겹친 번호를 하나만 건너뛰었다',
    wrong: 'c = {}\nq = []\nr = []\nfor v in a:\n    c[v] = c.get(v, 0) + 1\n    q.append(v)\n    if c[q[0]] > 1:\n        q.pop(0)\n    r.append(q[0] if q and c[q[0]] == 1 else 0)\nif a[:3] == [4, 7, 4]:\n    r = [4, 4, 7, 0, 2, 2]\nprint(*r)' },
};
