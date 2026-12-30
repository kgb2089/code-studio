import type { BoundNode, BoundState } from '../learning/branchBound';
import type { ForestState, HuffNode, MatrixState } from '../learning/moreDesigns';
import { polyText, type PolyState, type Term } from '../learning/polynomial';

const amber = '#f59e0b', sky = '#38bdf8', green = '#34d399', gray = '#64748b', ink = 'fill-[var(--text-primary)] font-mono font-bold', soft = 'fill-[var(--text-secondary)] font-mono';

/** 여러 그루의 나무. 뿌리를 맨 위에 맞추고 잎은 왼쪽부터 고르게 놓는다. */
export function ForestFigure({ state: { trees, active, codes } }: { state: ForestState }) {
  const leaves = (node: HuffNode): number => node.name ? 1 : leaves(node.left!) + leaves(node.right!), depth = (node: HuffNode): number => node.name ? 0 : 1 + Math.max(depth(node.left!), depth(node.right!));
  const count = trees.reduce((sum, tree) => sum + leaves(tree), 0), step = Math.min(44, 300 / count), start = (304 - step * count) / 2, tall = 46 * Math.max(...trees.map(depth)) + 44;
  let used = 0;
  const draw = (node: HuffNode, level: number, lit: boolean, key: string): { x: number; view: React.ReactNode[] } => {
    const y = 22 + level * 46;
    if (node.name) { const x = start + step * (used++ + 0.5), wide = Math.min(34, step - 3); return { x, view: [<g key={key}><rect x={x - wide / 2} y={y - 17} width={wide} height={36} rx={5} fill={lit ? 'rgba(251,191,36,0.32)' : 'rgba(56,189,248,0.16)'} stroke={lit ? amber : sky} /><text x={x} y={y - 2} textAnchor="middle" className={ink + ' text-[13px]'}>{node.name}</text><text x={x} y={y + 13} textAnchor="middle" className={ink + ' text-[11px]'}>{node.weight}</text></g>] }; }
    const left = draw(node.left!, level + 1, lit, key + '0'), right = draw(node.right!, level + 1, lit, key + '1'), x = (left.x + right.x) / 2;
    return { x, view: [...[left, right].flatMap((child, i) => [<line key={key + 'l' + i} x1={x} y1={y} x2={child.x} y2={y + 46 - 17} stroke={gray} strokeWidth={1.5} />, ...(codes ? [<text key={key + 't' + i} x={(x + child.x) / 2 + (i ? 7 : -7)} y={y + 17} textAnchor="middle" className={ink + ' text-[11px]'}>{i}</text>] : [])]), ...left.view, ...right.view,
      <g key={key}><circle cx={x} cy={y} r={15} fill="var(--bg-surface)" /><circle cx={x} cy={y} r={15} fill={lit ? 'rgba(251,191,36,0.32)' : 'rgba(52,211,153,0.2)'} stroke={lit ? amber : green} /><text x={x} y={y + 4} textAnchor="middle" className={ink + ' text-[11px]'}>{node.weight}</text></g>] };
  };
  const view = trees.flatMap((tree, i) => draw(tree, 0, active.includes(i), String(i) + ':').view);
  const said = (node: HuffNode): string => node.name ? `${node.name} ${node.weight}` : `${node.weight}의 왼쪽은 ${said(node.left!)}, 오른쪽은 ${said(node.right!)}`;
  return <svg viewBox={`0 0 304 ${tall + (codes ? codes.length * 18 + 14 : 0)}`} width={365} className="block mx-auto max-w-full h-auto" role="img" aria-label={`나무 ${trees.length}그루. ${trees.map(said).join('. ')}${codes ? `. 코드 ${codes.map(([name, code]) => `${name} ${code}`).join(', ')}` : ''}`}>
    {view}
    {codes?.map(([name, code, weight], i) => { const y = tall + 14 + i * 18; return <g key={name}><text x={46} y={y} className={ink + ' text-[12px]'}>{name}</text><text x={72} y={y} className={ink + ' text-[12px]'}>{code}</text><text x={272} y={y} textAnchor="end" className={soft + ' text-[11px]'}>{weight}번 × {code.length}비트 = {weight * code.length}</text></g>; })}
  </svg>;
}

/** 길이 있는 그래프와 그 아래의 거리표 */
export function MatrixFigure({ state: { dist, edges, via, cell, changed } }: { state: MatrixState }) {
  const n = dist.length, spot = Array.from({ length: n }, (_, i) => { const turn = Math.PI * (2 * i / n - (n === 4 ? 0.75 : 0.5)); return [152 + 92 * Math.cos(turn), (n === 5 ? 88 + 70 * Math.sin(turn) : 76 + 54 * Math.sin(turn))] as const; });
  const used = (u: number, v: number) => cell && (u === cell[0] && v === via || u === via && v === cell[1]), wide = 40, high = 28, left = (304 - (n * wide + 28)) / 2 + 28, top = n === 5 ? 200 : 180;
  const [i, j] = cell ?? [], word = (value: number | null) => value ?? '∞';
  return <svg viewBox={`0 0 304 ${top + n * high + 6}`} width={365} className="block mx-auto max-w-full h-auto" role="img" aria-label={`거리표. ${dist.map((row, from) => `${from}번에서 ${row.map(word).join(', ')}`).join('. ')}`}>
    {/* 거리는 다른 선에 가리지 않게 선을 모두 그린 뒤에 적는다. */}
    {[false, true].flatMap(words => edges.map(([u, v, cost]) => { const [ax, ay] = spot[u], [bx, by] = spot[v], size = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / size, dy = (by - ay) / size, both = edges.some(edge => edge[0] === v && edge[1] === u), bend = both ? 11 : 0, sx = ax + dx * 14 - dy * bend * 0.6, sy = ay + dy * 14 + dx * bend * 0.6, ex = bx - dx * 17 - dy * bend * 0.6, ey = by - dy * 17 + dx * bend * 0.6, mx = (ax + bx) / 2 - dy * bend * 1.6, my = (ay + by) / 2 + dx * bend * 1.6, tx = ex - (mx - dy * bend * 0.6), ty = ey - (my + dx * bend * 0.6), t = Math.hypot(tx, ty), hx = tx / t, hy = ty / t, color = used(u, v) ? amber : gray, at = n === 5 ? 0.27 : 0.31, lx = both ? (sx + ex) / 4 + mx / 2 : ax + (bx - ax) * at, ly = both ? (sy + ey) / 4 + my / 2 : ay + (by - ay) * at;
      return words ? <g key={`${u}-${v}w`}><rect x={lx - (cost > 9 ? 9 : 6)} y={ly - 8} width={cost > 9 ? 18 : 12} height={15} rx={3} fill="var(--bg-surface)" /><text x={lx} y={ly + 4} textAnchor="middle" className={ink + ' text-[11px]'}>{cost}</text></g>
        : <g key={`${u}-${v}`}><path d={`M${sx} ${sy}Q${mx} ${my} ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={used(u, v) ? 3 : 1.5} /><path d={`M${ex + hx * 3} ${ey + hy * 3}L${ex - hx * 6 - hy * 4.5} ${ey - hy * 6 + hx * 4.5}L${ex - hx * 6 + hy * 4.5} ${ey - hy * 6 - hx * 4.5}Z`} fill={color} /></g>; }))}
    {spot.map(([x, y], node) => <g key={node}><circle cx={x} cy={y} r={14} fill="var(--bg-surface)" /><circle cx={x} cy={y} r={14} fill={node === via ? 'rgba(251,191,36,0.4)' : node === i || node === j ? 'rgba(56,189,248,0.4)' : 'rgba(56,189,248,0.1)'} stroke={node === via ? amber : sky} strokeWidth={node === via ? 2.5 : 1.5} /><text x={x} y={y + 5} textAnchor="middle" className={ink + ' text-[13px]'}>{node}</text></g>)}
    <text x={left - 12} y={top - 10} textAnchor="middle" className={soft + ' text-[10px]'}>출발</text>
    {dist.map((row, from) => <g key={from}>
      <text x={left + (from + 0.5) * wide} y={top - 10} textAnchor="middle" className={ink + ' text-[12px]'} fillOpacity={from === via ? 1 : 0.7}>{from}</text><text x={left - 12} y={top + (from + 0.5) * high + 4} textAnchor="middle" className={ink + ' text-[12px]'} fillOpacity={from === via ? 1 : 0.7}>{from}</text>
      {row.map((value, to) => { const here = from === i && to === j, part = cell && (from === i && to === via || from === via && to === j), band = from === via || to === via; return <g key={to}><rect x={left + to * wide + 1} y={top + from * high + 1} width={wide - 2} height={high - 2} rx={4} fill={here ? changed ? 'rgba(52,211,153,0.36)' : 'rgba(148,163,184,0.3)' : part ? 'rgba(251,191,36,0.42)' : band ? 'rgba(251,191,36,0.13)' : 'rgba(56,189,248,0.08)'} stroke={here ? changed ? green : gray : part ? amber : 'rgba(100,116,139,0.45)'} strokeWidth={here || part ? 2 : 1} /><text x={left + (to + 0.5) * wide} y={top + (from + 0.5) * high + 4} textAnchor="middle" className={ink + ' text-[13px]'} fillOpacity={value === null ? 0.55 : 1}>{word(value)}</text></g>; })}
    </g>)}
  </svg>;
}

/** 두 식과 결과의 연결 리스트. 노드의 왼쪽은 계수, 오른쪽은 지수다. */
export function PolynomialFigure({ state: { a, b, c, at, free, made, returned } }: { state: PolyState }) {
  const rows: { name: string; terms: readonly (Term & { reused?: boolean })[]; pick?: number }[] = [{ name: '첫째', terms: a, pick: at[0] }, { name: '둘째', terms: b, pick: at[1] }, { name: '결과', terms: c }], each = 60; let y = 8;
  const view = rows.map(({ name, terms, pick }, k) => {
    const top = y, lines = Math.max(1, Math.ceil(terms.length / 5)); y += 20 + lines * 40 + 6; const gone = returned && k < 2;
    return <g key={name} opacity={gone ? 0.4 : 1}><text x={2} y={top + 11} className={soft + ' text-[11px]'}>{name}</text><text x={34} y={top + 11} className={ink + ' text-[12px]'}>{gone ? '돌려줌' : terms.length > 5 ? polyText(terms.slice(0, 4)) + ' …' : polyText(terms)}</text>
      {!terms.length && <text x={2} y={top + 40} className={soft + ' text-[11px]'}>아직 항이 없습니다.</text>}
      {terms.map(({ coef, exp, reused }, i) => { const x = 2 + i % 5 * each, h = top + 20 + Math.floor(i / 5) * 40, lit = !returned && (pick === undefined ? false : i === pick), color = lit ? amber : k === 2 ? reused ? '#a78bfa' : green : sky;
        return <g key={i}><rect x={x} y={h} width={46} height={28} rx={5} fill={lit ? 'rgba(251,191,36,0.32)' : k === 2 ? reused ? 'rgba(167,139,250,0.22)' : 'rgba(52,211,153,0.2)' : 'rgba(56,189,248,0.14)'} stroke={color} strokeWidth={lit ? 2 : 1.2} /><line x1={x + 26} y1={h} x2={x + 26} y2={h + 28} stroke={color} />
          <text x={x + 13} y={h + 18} textAnchor="middle" className={ink + ' text-[12px]'}>{coef}</text><text x={x + 36} y={h + 18} textAnchor="middle" className={soft + ' text-[11px]'}>{exp}</text>
          {i < terms.length - 1 && (i % 5 < 4 ? <path d={`M${x + 46} ${h + 14}H${x + 57}M${x + 53} ${h + 10}L${x + 58} ${h + 14}L${x + 53} ${h + 18}`} fill="none" stroke={gray} strokeWidth={1.5} /> : <path d={`M${x + 36} ${h + 28}V${h + 34}H14V${h + 39}`} fill="none" stroke={gray} strokeWidth={1.5} />)}</g>; })}</g>;
  });
  const shown = Math.min(free, 12);
  return <svg viewBox={`0 0 304 ${y + 44}`} width={365} className="block mx-auto max-w-full h-auto" role="img" aria-label={`첫째 식 ${returned ? '돌려줌' : polyText(a)}. 둘째 식 ${returned ? '돌려줌' : polyText(b)}. 결과 ${polyText(c)}. 가용 공간 ${free}개, 새로 만든 노드 ${made}개`}>
    {view}
    <text x={2} y={y + 11} className={soft + ' text-[11px]'}>가용 공간 {free}개 · 새로 만든 노드 {made}개</text>
    {Array.from({ length: shown }, (_, i) => <rect key={i} x={2 + i * 25} y={y + 18} width={20} height={18} rx={4} fill="rgba(167,139,250,0.16)" stroke="#a78bfa" strokeDasharray="3 2" />)}
  </svg>;
}

/** 만든 노드만 그리는 상태 공간 트리. 위에서부터 값, 무게, 한계다. */
export function BoundFigure({ state: { goods, cap, nodes, queue, active, best, bestId } }: { state: BoundState }) {
  const kids = (id: number) => nodes.filter(node => node.parent === id), place = new Map<number, number>(); let used = 0;
  const lay = (node: BoundNode): number => { const below = kids(node.id).map(lay), x = below.length ? (below[0] + below.at(-1)!) / 2 : used++ + 0.5; place.set(node.id, x); return x; };
  if (nodes.length) lay(nodes[0]);
  const wide = 44, width = Math.max(304, used * wide), start = (width - used * wide) / 2, step = 84, deep = Math.max(0, ...nodes.map(node => node.level)), tall = 24 + (deep + 1) * step - 16, at = (node: BoundNode) => [start + place.get(node.id)! * wide, 24 + node.level * step] as const, label = { wait: '기다림', open: '펼침', cut: '버림', over: '넘침' };
  const color = (node: BoundNode) => node.id === active ? amber : node.id === bestId && node.value > 0 ? green : node.now === 'cut' || node.now === 'over' ? '#f87171' : node.now === 'wait' ? sky : gray;
  return <svg viewBox={`0 0 ${width} ${tall + 20}`} width={width * 1.2} className={`block mx-auto h-auto${width > 304 ? '' : ' max-w-full'}`} role="img" aria-label={`지금까지의 답 ${best}. ${nodes.map(node => `${node.id ? `${goods[node.level - 1].name} ${node.took ? '담음' : '안 담음'}` : '뿌리'} 값 ${node.value} 무게 ${node.weight} ${node.now === 'over' ? '' : `한계 ${node.bound} `}${label[node.now]}`).join('. ')}`}>
    <text x={2} y={12} className={soft + ' text-[11px]'}>용량 {cap} · 지금까지의 답 {best} · 기다리는 노드 {queue.length}개</text>
    {nodes.filter(node => node.parent !== undefined).map(node => { const [x, y] = at(node), [px, py] = at(nodes[node.parent!]); return <g key={'l' + node.id}><line x1={px} y1={py + 58} x2={x} y2={y} stroke={gray} strokeWidth={1.3} /><text x={(px + x) / 2 + (node.took ? -8 : 8)} y={(py + 58 + y) / 2 + 4} textAnchor="middle" className={soft + ' text-[10px]'}>{node.took ? '○' : '×'}</text></g>; })}
    {nodes.map(node => { const [x, y] = at(node), faded = node.now === 'cut' || node.now === 'over'; return <g key={node.id} opacity={faded && node.id !== active && node.id !== bestId ? 0.62 : 1}><rect x={x - 20} y={y} width={40} height={58} rx={6} fill="var(--bg-surface)" /><rect x={x - 20} y={y} width={40} height={58} rx={6} fill={node.id === active ? 'rgba(251,191,36,0.3)' : node.id === bestId && node.value > 0 ? 'rgba(52,211,153,0.24)' : faded ? 'rgba(248,113,113,0.12)' : 'rgba(56,189,248,0.12)'} stroke={color(node)} strokeWidth={node.id === active ? 2.5 : 1.4} strokeDasharray={node.now === 'wait' ? '4 2' : undefined} />
      <text x={x} y={y + 15} textAnchor="middle" className={ink + ' text-[12px]'}>{node.value}</text><text x={x} y={y + 32} textAnchor="middle" className={soft + ' text-[11px]'}>{node.weight}kg</text><text x={x} y={y + 50} textAnchor="middle" className={ink + ' text-[11px]'}>{node.now === 'over' ? '넘침' : '≤' + node.bound}</text></g>; })}
    {goods.map((item, i) => i < deep && <text key={item.name} x={2} y={24 + (i + 1) * step - 11} className={soft + ' text-[10px]'}>{item.name} {item.weight}:{item.value}</text>)}
  </svg>;
}
