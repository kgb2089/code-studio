import { useState } from 'react';
import type { Tabulation, TableWrite } from '../learning/fibTabulation';

function Snapshot({ rows, index, memo }: { rows: TableWrite[]; index: number; memo: boolean }) {
  const complete = index >= rows.length;
  const current = rows[Math.min(index, rows.length - 1)];
  const {argument: i, result, slots, line} = current;
  const name = memo ? '메모이제이션' : '상향식';
  const active = memo ? 'bg-sky-500/20 border-sky-500' : 'bg-emerald-500/20 border-emerald-500';
  return <section aria-label={name + ' 저장 기록'} className="space-y-2 rounded-lg bg-[var(--bg-root)] p-2.5">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <strong>{name}</strong>
      <span className="text-[var(--text-secondary)]">
        {complete ? '저장 완료' : memo ? line + '행 반환' : line + '행 대입'}
      </span>
    </div>
    <div className="flex flex-wrap items-center gap-1" aria-label={name + ' 저장 순서'}>
      <span className="mr-1">칸 순서</span>
      {rows.map((row,j) => <span key={row.argument}>
        {j > 0 && <span className="mr-1 text-[var(--text-secondary)]">→</span>}
        <span className={index === j ? 'font-bold underline underline-offset-2' : ''}>{row.argument}</span>
      </span>)}
    </div>
    <div className="grid grid-cols-8 gap-0.5 text-center tabular-nums">
      {slots.map((value,k) => <div key={k} role="group"
        aria-label={k+'번 칸 '+(value < 0 ? '비어 있음' : value)}
        className={'rounded border py-1 ' + (!complete && k===i ? active + ' font-bold' : 'border-[var(--border-strong)]')}>
        <div className="text-[10px] text-[var(--text-secondary)]">[{k}]</div>
        <div className="mt-1">{value < 0 ? '·' : value}</div>
      </div>)}
    </div>
    <div className="break-keep leading-relaxed">
      {complete ? '더 저장할 칸이 없어 마지막 표를 유지합니다.' :
        <><strong>{i}번 칸</strong> · {i < 2 ? '초깃값 ' + result :
          <>{i-1}번과 {i-2}번 칸을 더해 {slots[i-1]} + {slots[i-2]} = {result}</>}</>}
    </div>
  </section>;
}

export function TabulationView({data}: {data: Tabulation}) {
  const [index,setIndex] = useState(0);
  const {memo, writes, memoResult, result} = data;
  const count = Math.max(memo.length,writes.length);
  const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-2 font-semibold disabled:opacity-40';
  return <div className="space-y-2.5">
    <div role="status" className="space-y-1.5">
      <div className="rounded-lg bg-sky-500/10 p-2.5 font-bold">
        최종값 · 메모이제이션 {memoResult} / 상향식 {result}
      </div>
      <p className="m-0 break-keep leading-relaxed">{count === 1
        ? '두 방식 모두 0번 칸만 채웁니다.'
        : count === 2
          ? '재귀는 1을 바로 반환해 1번 칸만 채웁니다. 반복문은 0번과 1번 칸을 차례로 채웁니다.'
          : '재귀는 fib(1)에 먼저 도달해 1번 칸부터 채웁니다. 반복문은 0번 칸부터 시작합니다.'}
      </p>
    </div>
    <div className="flex items-center justify-between gap-1">
      <button type="button" disabled={index===0} className={button} onClick={() => setIndex(index-1)}>이전 저장</button>
      <strong>저장 {index+1} / {count}</strong>
      <button type="button" disabled={index===count-1} className={button} onClick={() => setIndex(index+1)}>다음 저장</button>
    </div>
    <div aria-live="polite" className="space-y-2">
      <Snapshot rows={memo} index={index} memo />
      <Snapshot rows={writes} index={index} memo={false} />
    </div>
    <p className="m-0 break-keep leading-relaxed text-[var(--text-secondary)]">
      같은 순번의 첫 저장을 비교합니다. 저장값을 다시 읽는 단계는 건너뜁니다. 점(·)은 빈 칸입니다.
    </p>
  </div>;
}
