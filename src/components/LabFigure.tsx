import type { LabCell, LabTone, LabTreeNode, LabView } from '../learning/labs/types';

const tones: Record<LabTone, string> = {
  active: 'border-amber-500 bg-amber-500/25', seen: 'border-sky-500 bg-sky-500/15', good: 'border-emerald-500 bg-emerald-500/25',
  bad: 'border-rose-500 bg-rose-500/25', muted: 'border-dashed border-[var(--border-strong)] opacity-60',
};
const strokes: Record<LabTone, string> = { active: '#f59e0b', seen: '#0ea5e9', good: '#10b981', bad: '#f43f5e', muted: '#94a3b8' };
export const toneNames: Record<LabTone, string> = { active: '지금 보는 곳', seen: '지나온 곳', good: '정해진 곳', bad: '맞지 않는 곳', muted: '쓰지 않는 곳' };
const plain = 'border-[var(--border-strong)] bg-[var(--bg-elevated)]';
const box = (tone?: LabTone) => `rounded-md border-2 ${tone ? tones[tone] : plain}`;

function Cell({ cell }: { cell: LabCell }) {
  return <div className="grid min-w-10 justify-items-center gap-0.5">
    {cell.label !== undefined && <span className="text-[10px] text-[var(--text-secondary)]">{cell.label}</span>}
    <span aria-label={cell.tone && `${cell.text || '빈칸'} · ${toneNames[cell.tone]}`}
      className={`grid min-h-9 w-full min-w-10 place-items-center px-1.5 font-mono text-xs font-bold ${box(cell.tone)}`}>{cell.text}</span>
    {cell.note !== undefined && <span className="text-[10px] font-semibold text-[var(--text-secondary)]">{cell.note}</span>}
  </div>;
}

/** 중위 순서로 가로 위치를 정해 자식이 하나여도 왼쪽과 오른쪽을 구분한다. */
export function layoutTree(nodes: readonly LabTreeNode[], root?: number) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const placed = new Map<number, { node: LabTreeNode; x: number; y: number }>();
  let column = 0;
  const place = (id: number | undefined, depth: number) => {
    const node = id === undefined ? undefined : byId.get(id);
    if (!node || placed.has(node.id)) return;
    placed.set(node.id, { node, x: 0, y: depth });
    place(node.left, depth + 1);
    placed.get(node.id)!.x = column++;
    place(node.right, depth + 1);
  };
  place(root, 0);
  return placed;
}

function Tree({ title, nodes, root }: NonNullable<LabView['tree']>) {
  const placed = layoutTree(nodes, root);
  if (!placed.size) return <p className="m-0 text-[var(--text-secondary)]">{title} · 비어 있습니다.</p>;
  const all = [...placed.values()];
  // 값이 길면 원을 옆으로 늘린다.
  const wide = Math.max(34, ...nodes.map(node => node.text.length * 7 + 8));
  const x = (column: number) => wide / 2 + 11 + column * (wide + 12), y = (depth: number) => 26 + depth * 62;
  const width = x(Math.max(...all.map(p => p.x))) + wide / 2 + 11, height = y(Math.max(...all.map(p => p.y))) + 40;
  return <figure className="m-0"><figcaption className="mb-1 font-semibold">{title}</figcaption>
    <div className="overflow-auto"><svg width={width} height={height} className="mx-auto block" role="img"
      aria-label={`${title}. 뿌리 ${placed.get(root!)!.node.text}, 노드 ${placed.size}개`}>
      {all.flatMap(({ node, x: cx, y: cy }) => [node.left, node.right].map(id => {
        const child = id === undefined ? undefined : placed.get(id);
        return child && <line key={`${node.id}-${id}`} x1={x(cx)} y1={y(cy)} x2={x(child.x)} y2={y(child.y)} stroke="var(--text-muted)" strokeWidth={2} />;
      }))}
      {all.map(({ node, x: cx, y: cy }) => <g key={node.id} data-node={node.text} data-tone={node.tone}>
        <rect x={x(cx) - wide / 2} y={y(cy) - 17} width={wide} height={34} rx={17} fill="var(--bg-elevated)" stroke={node.tone ? strokes[node.tone] : 'var(--border-strong)'} strokeWidth={node.tone ? 4 : 2} />
        <text x={x(cx)} y={y(cy) + 4} textAnchor="middle" className="fill-[var(--text-primary)] font-mono text-[11px] font-bold">{node.text}</text>
        {node.sub && <text x={x(cx)} y={y(cy) + 31} textAnchor="middle" className="fill-[var(--text-secondary)] text-[10px] font-semibold">{node.sub}</text>}
      </g>)}
    </svg></div>
  </figure>;
}

function Graph({ nodes, edges }: NonNullable<LabView['graph']>) {
  const size = 280, middle = size / 2, radius = nodes.length > 1 ? 100 : 0;
  const at = new Map(nodes.map((node, i) => {
    const angle = -Math.PI / 2 + i * 2 * Math.PI / nodes.length;
    return [node.id, { x: middle + radius * Math.cos(angle), y: middle + radius * Math.sin(angle), labelX: middle + (radius + 28) * Math.cos(angle), labelY: middle + (radius + 28) * Math.sin(angle) + 4 }];
  }));
  return <div className="overflow-auto"><svg width={size} height={size} className="mx-auto block" role="img" aria-label={`정점 ${nodes.length}개, 간선 ${edges.length}개의 그래프`}>
    {edges.map(({ u, v, text, tone }) => {
      const a = at.get(u)!, b = at.get(v)!;
      // 가운데에서 겹치지 않도록 숫자를 한쪽 끝에 조금 가깝게 둔다.
      const x = a.x * .58 + b.x * .42, y = a.y * .58 + b.y * .42;
      return <g key={`${u}-${v}`} data-edge={`${u}-${v}`} data-tone={tone}>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone ? strokes[tone] : 'var(--text-muted)'} strokeWidth={tone === 'good' || tone === 'active' ? 5 : 2} strokeDasharray={tone === 'bad' || tone === 'muted' ? '6 5' : undefined} />
        <rect x={x - 11} y={y - 9} width={22} height={18} rx={5} fill="var(--bg-root)" />
        <text x={x} y={y + 4} textAnchor="middle" className="fill-[var(--text-primary)] font-mono text-[11px] font-bold">{text}</text>
      </g>;
    })}
    {nodes.map(({ id, tone, group }) => <g key={id}>
      <circle cx={at.get(id)!.x} cy={at.get(id)!.y} r={17} fill="var(--bg-elevated)" stroke={tone ? strokes[tone] : 'var(--border-strong)'} strokeWidth={tone ? 4 : 2} />
      <text x={at.get(id)!.x} y={at.get(id)!.y + 4} textAnchor="middle" className="fill-[var(--text-primary)] font-mono text-xs font-bold">{id}</text>
      {group && <text x={at.get(id)!.labelX} y={at.get(id)!.labelY} textAnchor="middle" className="fill-[var(--text-secondary)] text-[10px] font-bold">{group}</text>}
    </g>)}
  </svg></div>;
}

/** 심화 실습의 한 단계를 그린다. 자료의 모양만 받으므로 실습마다 새 그림을 만들지 않는다. */
export function LabFigure({ view }: { view: LabView }) {
  const { arrays, lists, tree, graph, table, facts } = view;
  return <div role="region" aria-label="심화 실습 그림" className="grid grid-cols-1 gap-3">
    {tree && <Tree {...tree} />}
    {graph && <Graph {...graph} />}
    {arrays?.map(({ title, cells }) => <figure key={title} className="m-0">
      <figcaption className="mb-1 font-semibold">{title}</figcaption>
      {cells.length ? <div className="flex flex-wrap items-start gap-1">{cells.map((cell, i) => <Cell key={i} cell={cell} />)}</div> : <p className="m-0 text-[var(--text-secondary)]">비어 있습니다.</p>}
    </figure>)}
    {lists && <figure className="m-0"><figcaption className="mb-1 font-semibold">{lists.title}</figcaption>
      <div className="grid grid-cols-1 gap-1">{lists.rows.map(row => <div key={row.label} className="flex flex-wrap items-center gap-1">
        <span className={`min-h-9 min-w-12 px-1.5 py-2 text-center font-mono text-[11px] font-semibold ${box(row.tone)}`}>{row.label}</span>
        {row.cells.length ? row.cells.map((cell, i) => <span key={i} className="flex items-center gap-1"><span aria-hidden className="text-[var(--text-muted)]">→</span><Cell cell={cell} /></span>)
          : <span className="text-[var(--text-muted)]">비어 있음</span>}
      </div>)}</div>
    </figure>}
    {table && <figure className="m-0"><figcaption className="mb-1 font-semibold">{table.title}</figcaption>
      <div className="overflow-auto"><table className="border-separate border-spacing-0.5 text-center font-mono text-[11px]">
        <thead><tr><th scope="col" className="px-1 text-left">{table.corner}</th>{table.columns.map((name, i) => <th key={i} scope="col" className="min-w-9 px-1">{name}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, r) => <tr key={r}><th scope="row" className={`whitespace-nowrap px-1 text-left ${row.tone === 'muted' ? 'opacity-50' : ''}`}>{row.label}</th>
          {row.cells.map((cell, i) => <td key={i} aria-label={cell.tone && `${cell.text || '빈칸'} · ${toneNames[cell.tone]}`} className={`min-w-9 px-1 py-1.5 ${box(cell.tone)}`}>{cell.text}</td>)}</tr>)}</tbody>
      </table></div>
    </figure>}
    {facts && <dl className="m-0 flex flex-wrap gap-x-4 gap-y-1">{facts.map(([name, value]) => <div key={name} className="flex gap-1.5"><dt className="text-[var(--text-secondary)]">{name}</dt><dd className="m-0 font-semibold">{value}</dd></div>)}</dl>}
  </div>;
}
