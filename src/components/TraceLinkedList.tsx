import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { LinkedStep } from './linkedListSteps';

export function TraceLinkedList({ state }: { state: LinkedStep }) {
  if (!state.chains.length) return null;
  return (
    <section aria-label="연결 리스트" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-subtle)]">
        <strong>연결 리스트</strong>
        <span className="text-[11px] text-[var(--text-secondary)]">
          {state.empty === 'None' ? 'Python 객체 ID' : state.empty === 'null' ? 'JavaScript 객체 ID' : 'C17 주소'} · #은 노드 번호
        </span>
      </div>
      {state.chains.map(({nodes, end, primary}, index) => (
        <div key={nodes[0]?.number ?? 'empty'} data-chain={primary ? 'head' : 'other'}
          className="px-3 pt-2 last:pb-2">
          <div className="font-mono text-[11px] font-semibold break-all">
            {primary ? 'head' : state.head ? 'head 경로 밖' : '기록된 경로'}
            {nodes.length > 0 && ' → ' + nodes.map(n => n.block.valueDisplay).join(' → ')}
            {' → ' + end}
            {primary && end === state.empty && !nodes.length && ' · 빈 리스트'}
          </div>
          {nodes.length > 0 && (
            <div className="flex overflow-x-auto py-2 items-center font-mono" tabIndex={0}
              aria-label={primary ? 'head부터 next 순서' : `추가 경로 ${index + 1}`}>
              {nodes.map((node, i) => {
                const {block, names, number, changes} = node;
                const back = nodes[i + 1]?.block.prevAddress === block.address;
                const changed = changes.length > 0;
                return (
                  <div key={number} className="flex shrink-0 items-center">
                    <div data-chain-value={block.valueDisplay} data-node-number={number}
                      data-node-address={block.address} data-changed={changed || undefined}
                      className={`w-28 rounded-lg border px-2 py-1.5 break-all text-[11px] ${
                        changed ? 'border-rose-400 bg-rose-500/10' :
                        names.includes('head') ? 'border-amber-400 bg-amber-500/10' : 'border-emerald-500/60 bg-emerald-500/5'
                      }`}>
                      <div className="font-semibold">#{number} {names.join(', ')}</div>
                      <div className="text-base font-bold my-1">{block.valueDisplay}</div>
                      <div className="text-[10px] text-[var(--text-secondary)]">{block.address}</div>
                      <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">next → {node.next}</div>
                      {node.prev && <div>prev → {node.prev}</div>}
                    </div>
                    <div className="px-1 text-[var(--text-secondary)]">
                      <ArrowRight size={20} aria-label="다음 노드" />
                      {back && <ArrowLeft size={20} data-back-link="true" aria-label="이전 노드" />}
                    </div>
                  </div>
                );
              })}
              <span data-chain-end={end} className="max-w-36 shrink-0 break-all rounded-md bg-[var(--bg-root)] p-2 font-semibold">{end}</span>
            </div>
          )}
          {nodes.flatMap(node => node.changes).map(change =>
            <div className="mb-1 break-all font-mono text-[11px] font-bold" key={change}>{change}</div>
          )}
        </div>
      ))}
      {state.omitted > 0 && <p className="px-3 pb-2">표시 한도로 노드 {state.omitted}개 생략</p>}
    </section>
  );
}
