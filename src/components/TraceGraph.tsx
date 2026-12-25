import type { GraphSnapshot } from './graphSteps';

interface Point { x: number; y: number }

// 원의 중심에서 정점 테두리까지 잘라내고, 양 끝의 화살촉도 같은 접선을 사용한다.
function geometry(a: Point, b: Point, bend: number, loop: number) {
  if (a === b) {
    const sign = a.y > 155 ? 1 : -1;
    const py = a.y + sign * 18;
    const top = a.y + sign * (57 + loop * 12);
    const end = {x:a.x+13,y:py};
    return {
      path: 'M ' + (a.x-13) + ' ' + py + ' C ' + (a.x-47) + ' ' + top + ' ' + (a.x+47) + ' ' + top + ' ' + end.x + ' ' + py,
      label: {x:a.x,y:py * 0.25 + top * 0.75},
      end, angle: Math.atan2(py-top, -34),
    };
  }
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const center = {x:(a.x+b.x)/2 - dy*bend/len, y:(a.y+b.y)/2 + dx*bend/len};
  const trim = (p: Point) => {
    const angle = Math.atan2(center.y-p.y,center.x-p.x);
    return { x:p.x+Math.cos(angle)*24, y:p.y+Math.sin(angle)*24 };
  };
  const start = trim(a), end = trim(b);
  return {
    path: 'M ' + start.x + ' ' + start.y + ' Q ' + center.x + ' ' + center.y + ' ' + end.x + ' ' + end.y,
    label: { x:(start.x+2*center.x+end.x)/4, y:(start.y+2*center.y+end.y)/4 },
    start, end, angle: Math.atan2(end.y-center.y,end.x-center.x),
    backAngle: Math.atan2(start.y-center.y,start.x-center.x),
  };
}

function arrow(p: Point, angle: number) {
  return <path d="M0 0 L-8 -4 L-8 4 Z" fill="currentColor"
    transform={'translate(' + p.x + ' ' + p.y + ') rotate(' + angle * 180/Math.PI + ')'} />;
}

export function TraceGraph({ graph }: {graph: GraphSnapshot}) {
  const {name, labels, current, order, visited, distances, edges} = graph;
  const pad = edges.some(e => e.from === e.to) ? 58 : 32;
  const rx = labels.length === 1 ? 0 : Math.max(112, labels.length * 14);
  const ry = labels.length === 1 ? 0 : Math.max(94, labels.length * 13);
  const width = Math.max(334, 2*(rx+pad)), height = Math.max(120,2*(ry+pad));
  const positions = new Map(labels.map((key, i) => {
    const angle = Math.PI * 2 * i / labels.length - Math.PI/2;
    return [key, {x:width/2 + rx*Math.cos(angle), y:height/2 + ry*Math.sin(angle)}];
  }));
  const paths = edges.map((edge, i) => {
    const {from,to,weight,both} = edge;
    const reverse = edges.some(other => other.from === to && other.to === from);
    const parallel = edges.slice(0,i).filter(e => e.from === from && e.to === to).length;
    const shape = geometry(positions.get(from)!,positions.get(to)!, (reverse ? 32 : 0) + parallel*36, parallel);
    const text = from + (both ? ' ↔ ' : ' → ') + to + (weight === undefined ? '' : ' · ' + weight);
    return { ...shape, edge, text, active: current === from || (both && current === to) };
  });
  const orderText = order.join(' → ');
  return (
    <section aria-label={name + ' 그래프'} className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] px-3 py-2">
        <div className="font-semibold">그래프 실시간 시각화 <span className="ml-1 font-mono text-[var(--accent)]">{name}</span></div>
        <span className="text-[var(--text-secondary)]">정점 {labels.length}개{graph.limited && ' · 일부 생략'}</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pt-2">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-2 border-amber-500" />
          {current ? '현재 ' + graph.currentName + ' = ' + current : '현재 정점 없음'}</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />방문 {visited.size}개</span>
        {distances.size > 0 && <span className="text-[var(--text-secondary)]">d = 거리</span>}
      </div>
      <div className="overflow-x-auto p-1">
        <svg width={width} height={height} className="mx-auto block" aria-label={name + '의 연결과 방문 상태'}>
          {paths.map(({path,start,end,angle,backAngle,active,edge,text},i) => (
            <g key={i} data-graph-edge={text} role="img" aria-label={text} className={active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}>
              <title>{text}</title>
              <path d={path} fill="none" stroke="currentColor" strokeWidth={active ? 2.6 : 1.6} />
              {arrow(end,angle)}
              {edge.both && start && arrow(start,backAngle!)}
            </g>
          ))}
          {paths.map(({edge,label,text},i) => edge.weight !== undefined && (
            <g key={i} transform={'translate(' + label.x + ' ' + label.y + ')'}>
              <title>{text}</title>
              <rect x={-Math.max(11,edge.weight.length*4+4)} y={-9} width={Math.max(22,edge.weight.length*8+8)}
                height={18} rx={6} fill="var(--bg-root)" stroke="var(--border-strong)" />
              <text y={4} textAnchor="middle" fill="var(--text-primary)" className="font-mono font-bold">{edge.weight}</text>
            </g>
          ))}
          {labels.map(id => {
            const p = positions.get(id)!;
            const here = current === id, seen = visited.has(id);
            const d = distances.get(id);
            const detail = [id, here && '현재 정점', seen && '방문', d !== undefined && '거리 ' + d].filter(Boolean).join(' · ');
            const letters = Array.from(id);
            const short = letters.length > 6 ? letters.slice(0,5).join('') + '…' : id;
            return (
              <g data-graph-node={id} key={id} data-visited={seen} data-current={here} data-distance={d}
                role="img" aria-label={detail} transform={'translate(' + p.x + ' ' + p.y + ')'}>
                <title>{detail}</title>
                <circle r={21} fill={seen ? '#047857' : 'var(--bg-root)'} stroke={seen ? '#10b981' : 'var(--text-secondary)'} strokeWidth={1.5}/>
                {here && <circle r={24} fill="none" stroke="#f59e0b" strokeWidth={3} />}
                <text y={d === undefined ? 4 : -2} textAnchor="middle" fill={seen ? 'white' : 'var(--text-primary)'}
                  fontSize={letters.length > 3 ? 10 : 13} fontWeight="bold"
                  textLength={letters.length > 4 ? 34 : undefined} lengthAdjust="spacingAndGlyphs">{short}</text>
                {d !== undefined && <text y={11} textAnchor="middle" fill={seen ? 'white' : 'var(--accent)'}
                  fontSize={10} textLength={d.length > 4 ? 33 : undefined} lengthAdjust="spacingAndGlyphs">d={d}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="space-y-1 border-t border-[var(--border-subtle)] bg-[var(--bg-root)]/40 px-3 py-2">
        {orderText && <div data-graph-order={orderText} className="break-words font-semibold">방문 순서　{orderText}</div>}
        <div className="text-[var(--text-secondary)]">→ 한 방향 · ↔ 같은 비용 양방향{graph.convention && ' · ' + graph.convention}</div>
        <details className="break-all">
          <summary className="cursor-pointer py-0.5 text-[var(--accent)]">간선과 가중치 ({edges.length})</summary>
          {paths.map(({text},i) => <div className="py-0.5 font-mono" key={i}>{text}</div>)}
        </details>
      </div>
    </section>
  );
}
