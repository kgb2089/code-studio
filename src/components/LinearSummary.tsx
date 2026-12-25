import type { LinearChange, LinearState } from './linearSteps';

export function LinearSummary({ state, change }: {state: LinearState; change?: LinearChange}) {
  const {kind, count, front, rear, top, capacity, warning, indices} = state;
  const status = warning ? '미확정' : count === 0 ? '빈 ' + kind :
    count === capacity ? '가득 참' : '사용 중 ' + count + '개';
  const stack = kind === '스택';
  const order = stack ? '후입선출' : kind === '덱' ? '양쪽 입출력' : '선입선출';
  const next = stack ? count - 1 : 0;
  return (
    <section data-linear={kind} aria-label={kind + ' 상태'} className="space-y-1.5 px-3 py-2 text-[11px] text-[var(--text-primary)]">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <strong>{kind} · {order}</strong>
        <span className="rounded-md bg-sky-500/10 px-2 py-1 font-semibold">{status}{!warning && capacity !== undefined && ` · ${count}/${capacity}`}</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono">
        {rear === undefined && (capacity === undefined || !stack) && <span>논리 인덱스</span>}
        {top !== undefined && <span>top = {top}</span>}
        {front !== undefined && <span>{state.headTail ? 'head' : 'front'} = {front}</span>}
        {rear !== undefined && <span>{state.headTail ? 'tail' : 'rear'} = {rear}{!warning && (state.ring && count === capacity ? ' (가득 참)' :
          rear === capacity ? ' (배열 끝)' : ' (다음 삽입)')}</span>}
        {state.ring && <span>count = {count}</span>}
      </div>
      {warning ? <div>{warning}</div> : <>
        {!!count && <div className="break-all text-[var(--text-secondary)]">
          {stack ? '맨 위' : '맨 앞'} · {state.items[next]?.display ?? '미기록'}
          {!stack && '　맨 뒤 · ' + (state.items[count - 1]?.display ?? '미기록')}
        </div>}
        {rear === capacity && rear !== undefined && !state.ring &&
          <div>배열 끝 도달 · 뒤에 넣을 칸이 없습니다.</div>}
        {count > indices.length && <div>기록 한도 · 사용 중인 {count}개 중 {indices.length}개 표시</div>}
        {change?.mutation && <div className="rounded-md border-l-2 border-sky-500 bg-sky-500/10 px-2 py-1 break-all" data-linear-change={change.text}>{change.text}</div>}
      </>}
    </section>
  );
}
