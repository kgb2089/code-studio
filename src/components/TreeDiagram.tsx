import { useEffect, useRef } from 'react';
import type { TreeItem, TreeSnapshot } from './treeSteps';

type Placed = TreeItem & {x:number; y:number; depth:number};

// 중위 순서로 가로 좌표를 배정하면 자식이 하나여도 부모의 왼쪽과 오른쪽이 유지된다.
export function TreeDiagram({nodes, active, order, root, changed = [], found}: {
  nodes:TreeItem[]; active?:number; order:number[]; root?:number; changed?:number[]; found?:number;
}) {
  const byId = new Map(nodes.map(n=>[n.id,n]));
  const children = new Set(nodes.flatMap(n=>[n.left,n.right]));
  const placed = new Map<number,Placed>();
  const seen = new Set<number>();
  let column = 0, height = 0;
  function place(id:number | undefined, depth:number) {
    if (id === undefined || seen.has(id)) return;
    const n = byId.get(id);
    if (!n) return;
    seen.add(id);
    place(n.left,depth+1);
    const y = 38 + depth*78;
    placed.set(id,{...n, x:44+column++*44, y, depth});
    height = Math.max(height,y+38);
    place(n.right,depth+1);
  }
  for (const n of nodes) if (!children.has(n.id)) {
    if (column) column++;
    place(n.id,0);
  }
  const viewport = useRef<HTMLDivElement>(null);
  const focus = placed.get(active ?? root ?? -1);
  const x = focus?.x, y = focus?.y;
  // 긴 편향 트리에서도 페이지 위치를 바꾸지 않고 그림 안에서만 현재 노드를 따라간다.
  useEffect(()=>{
    const box = viewport.current;
    if (!box || x===undefined || y===undefined) return;
    if (x-42<box.scrollLeft || x+42>box.scrollLeft+box.clientWidth) box.scrollLeft = x-box.clientWidth/2;
    if (y-34<box.scrollTop || y+34>box.scrollTop+box.clientHeight) box.scrollTop = y-box.clientHeight/2;
  },[x,y]);
  if (!placed.size) return null;
  const positions = [...placed.values()];
  return (
    <div ref={viewport} className="overflow-auto max-h-[410px]">
      <svg width={44+column*44} height={height} className="block mx-auto" role="img" aria-label="이진 트리의 부모와 왼쪽·오른쪽 자식">
        {positions.map(p=>(['left','right'] as const).map(side=>{
          const child = placed.get(p[side] ?? -1);
          if (!child) return null;
          const left = side === 'left';
          const current = child.id === active;
          return <g key={p.id+side} data-tree-side={side} data-parent={p.id} data-child={child.id}>
            <line x1={p.x} y1={p.y} x2={child.x} y2={child.y}
              stroke={current ? '#f59e0b' : '#64748b'} strokeWidth={current ? 3 : 1.6} />
            <text x={(p.x+child.x)/2+(left?-13:13)} y={p.y+41} textAnchor="middle"
              className="text-[10px] fill-[var(--text-secondary)]">{left?'왼':'오'}</text>
          </g>;
        }))}
        {positions.map(n=>{
          const selected = active===n.id;
          const rank = order.indexOf(n.id);
          const value = n.value.length>8 ? n.value.slice(0,7)+'…' : n.value;
          const caption = (n.id===root ? '루트 ' : '') + '#' + n.id;
          return <g key={n.id} data-tree-id={n.id} data-tree-value={n.value} data-tree-depth={n.depth}
            data-tree-active={selected || undefined} transform={`translate(${n.x} ${n.y})`}>
            <title>{caption+' · 값 '+n.value+' · 깊이 '+n.depth}</title>
            <rect x="-31" y="-21" width="62" height="42" rx="12" fill={found===n.id?'#065f46':selected?'#fbbf24':rank>=0?'#164e63':'#1e293b'}
              stroke={changed.includes(n.id)?'#fb7185':selected?'#f59e0b':rank>=0?'#22d3ee':'#64748b'} strokeWidth="2"/>
            <text textAnchor="middle" y="-6" fill={selected && found!==n.id?'#422006':'#bae6fd'} fontSize="10">{caption}</text>
            <text textAnchor="middle" y="12" fill={selected && found!==n.id?'#0f172a':'#f8fafc'} fontWeight="bold"
              fontSize={value.length>6?10:13}>{value}</text>
            {rank>=0 && <g transform="translate(28,-18)">
              <circle r="11" fill="#67e8f9" stroke="#164e63"/>
              <text textAnchor="middle" y="3.5" fontSize="10" fontWeight="bold" fill="#083344">{rank+1}</text>
            </g>}
          </g>;
        })}
      </svg>
    </div>
  );
}

export function TraceTree({state}: {state:TreeSnapshot}) {
  const {nodes,rootLabel,root,active,alerts,notes,routes} = state;
  const current = nodes.find(n=>n.id===active);
  const selected = current ?? nodes.find(n=>n.id===root) ?? nodes[0];
  const last = routes.at(-1);
  const detached = nodes.filter(n=>n.id!==root && !nodes.some(p=>p.left===n.id || p.right===n.id));
  return <section aria-label="이진 트리 실행 기록" className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 space-y-2 text-[11px] text-[var(--text-primary)]">
    <div className="flex flex-wrap justify-between gap-2 font-semibold">
      <span>이진 트리 · {nodes.length}개 노드</span>
      {rootLabel && <span>root → {rootLabel}{['None','NULL'].includes(rootLabel)?' · 빈 트리':''}</span>}
    </div>
    {!!notes.length && <div className="border-l-2 border-sky-500 pl-2 break-all">{notes.join(' · ')}</div>}
    {routes.map((route,i)=><div key={i} data-tree-route={route.title} className="break-words">
      <strong>{route.title}</strong>　{route.values.join(' → ')}{route.result && ' · '+route.result}
    </div>)}
    {selected && <div className="font-mono break-all">
      {current?'현재 ':''}#{selected.id} · 값 {selected.value}　왼쪽 {selected.sides[0]}　오른쪽 {selected.sides[1]}
    </div>}
    {rootLabel && !!detached.length && <div>루트 밖에서 시작하는 노드　{detached.map(n=>'#'+n.id).join(', ')}</div>}
    {alerts.map((a,i)=><div key={i} className="break-all rounded bg-amber-500/15 px-2 py-1">{a}</div>)}
    <TreeDiagram nodes={nodes} root={root} active={active} order={last?.ids ?? []}
      changed={nodes.filter(n=>n.changed).map(n=>n.id)} />
    {last && <div className="text-[var(--text-secondary)]">#은 노드 번호 · 원 안은 최근 경로의 첫 방문 순서</div>}
    {!!nodes.length && <details>
      <summary className="cursor-pointer text-[var(--text-secondary)]">노드별 값과 연결 · 이름과 주소</summary>
      {nodes.map(n=><div key={n.id} className="border-t border-[var(--border-subtle)] py-1 break-all font-mono">
        #{n.id} · {n.value}　왼쪽 {n.sides[0]}　오른쪽 {n.sides[1]}
        <div className="text-[var(--text-secondary)]">{n.names.join(' / ')}　{n.address}</div>
      </div>)}
    </details>}
  </section>;
}
