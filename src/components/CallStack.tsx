import type { CallSnapshot } from './callSteps';

export function CallStack({state, jump}: {state?: CallSnapshot; jump:(index:number)=>void}) {
  if (!state) return null;
  const { rows, depth, recursive, returning, returned, total } = state;
  return (
    <section aria-label="호출과 반환" className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)]">
      <header className="flex flex-wrap items-center justify-between gap-1">
        <b>{recursive ? '재귀 호출 스택' : '함수 호출 스택'}</b>
        <span className="text-[11px] text-[var(--text-secondary)]">깊이 {depth} · 반환 {total}회</span>
      </header>
      {(returning?.base || returning?.leaf) && <div className="rounded-md border-l-2 border-amber-500 bg-amber-500/10 px-2 py-1.5">
        {returning.base ? '기저 조건 충족 · ' + returning.base :
          '기저 조건 후보 · 이 호출은 같은 함수를 다시 호출하지 않고 반환했습니다.'}
      </div>}
      <div className="space-y-1">
        {rows.map((f, i) => {
          const status = i ? '대기' : f.exitKind === 'exception' ? '예외 전파' :
            f.exitKind === 'yield' ? '일시 중단' : returning ?
              '반환' + (returning.value === undefined ? ' · 값 미기록' : ' ' + returning.value)
              + (returning.parent ? ' → #' + returning.parent : '') : '실행 중';
          return <div key={f.number} data-call={f.number}
            className={`rounded-lg border px-2 py-1.5 ${i ? 'border-[var(--border-subtle)]' :
              returning ? 'border-emerald-500 bg-emerald-500/10' : 'border-sky-500 bg-sky-500/10'}`}>
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <button type="button" aria-label={`호출 #${f.number} 진입 단계로 이동`}
                className="min-h-8 max-w-full break-all text-left font-mono font-semibold underline decoration-dotted underline-offset-4"
                onClick={() => jump(f.entry)}>#{f.number} {f.signature}</button>
              <span className="break-all">{status} · {f.line}행</span>
            </div>
            {f.parameters.length > 0 && <p className="break-all">현재 인자 <code>{f.parameters.join(' · ')}</code></p>}
            {f.locals.length > 0 && <p className="break-all text-[var(--text-secondary)]">지역 변수 <code>{f.locals.join(' · ')}</code></p>}
          </div>;
        })}
        {depth > rows.length && <p>아래 {depth - rows.length}개 호출은 상세 보기에서 확인하세요.</p>}
      </div>
      {returned.length > 0 && <div className="space-y-1">
        <p className="text-[11px] text-[var(--text-secondary)]">반환 순서{total > returned.length && ' · 최근 12개'}　번호를 누르면 해당 단계로 이동합니다.</p>
        <div className="flex flex-wrap gap-1">
          {returned.map(r => <button key={r.number} type="button"
            aria-label={`반환 #${r.number} ${r.signature} 단계로 이동`}
            onClick={() => jump(r.step)}
            className="min-h-8 max-w-full break-all rounded-md border border-[var(--border-strong)] bg-[var(--bg-root)] px-2 font-mono text-[11px] hover:bg-[var(--bg-hover)]">
            #{r.number} → {r.value ?? '미기록'}
          </button>)}
        </div>
      </div>}
    </section>
  );
}
