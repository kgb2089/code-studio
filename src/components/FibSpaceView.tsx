import { useState } from 'react';
import type { FibSpace } from '../learning/fibSpace';

const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-2 font-semibold disabled:opacity-40';
const card = 'space-y-2 rounded-lg bg-[var(--bg-root)] p-2.5';
const muted = 'text-[var(--text-secondary)]';

export function FibSpaceView({data}: {data: FibSpace}) {
  const [index, setIndex] = useState(0);
  const { writes, pairs, result, tableResult } = data;
  const { slots, line, argument: i } = writes[index];
  const { prev, curr, sum, line: pairLine } = pairs[index];
  const last = pairs.at(-1)!;
  const retained = last.curr === undefined ? 1 : 2;
  const count = slots.filter(v => v >= 0).length;
  return <div className="space-y-2.5 break-keep leading-relaxed tabular-nums">
    <div role="status" className="rounded-lg bg-emerald-500/10 p-2.5">
      <strong>최종값 · 전체 표 {tableResult} / 직전 두 항 {result}</strong>
      <div>마지막에 남긴 항 · 전체 표 {writes.length}개 / 직전 두 항 {retained}개</div>
    </div>
    <div className="flex items-center justify-between gap-1">
      <button type="button" disabled={index===0} className={button} onClick={() => setIndex(index-1)}>이전 갱신</button>
      <strong>갱신 {index+1} / {writes.length}</strong>
      <button type="button" disabled={index===writes.length-1} className={button} onClick={() => setIndex(index+1)}>다음 갱신</button>
    </div>
    <div aria-live="polite" className="space-y-2">
      <div className="text-center font-semibold">fib({i}) · {sum
        ? <>{sum.left} + {sum.right} = {sum.total}</>
        : <>초깃값 {writes[index].result}</>}</div>
      <section aria-label="전체 표 갱신" className={card}>
        <div className="flex flex-wrap justify-between gap-1">
          <strong>전체 표 · {count}개 유지</strong><span className={muted}>{line}행 대입</span>
        </div>
        <div className="flex gap-0.5 text-center">
          {slots.map((value,k) => <div key={k} role="group" aria-label={`dp[${k}] ${value < 0 ? '빈 칸' : value}`}
            className={'flex-1 rounded border py-1 ' + (k===i ? 'border-sky-500 bg-sky-500/20 font-bold' : 'border-[var(--border-strong)]')}>
            <div className={'text-[10px] '+muted}>[{k}]</div>
            <div>{value < 0 ? '·' : value}</div>
          </div>)}
        </div>
        <div>{sum ? `dp[${i-2}] + dp[${i-1}] → dp[${i}]` : `dp[${i}]에 ${slots[i]} 저장`}</div>
      </section>
      <section aria-label="직전 두 항 갱신" className={card}>
        <div className="flex flex-wrap justify-between gap-1">
          <strong>직전 두 항 · {curr === undefined ? 1 : 2}개 유지</strong>
          <span className={muted}>{sum ? sum.line+'~' : ''}{pairLine}행 대입</span>
        </div>
        {sum && <div>total = {sum.left} + {sum.right} = {sum.total}<br/>
          prev ← curr ({sum.right}) · curr ← total ({sum.total})</div>}
        <div className="flex gap-1 text-center">
          <div className="flex-1 rounded border border-[var(--border-strong)] py-1">
            <div className={muted}>prev</div><strong>fib({Math.max(0,i-1)}) = {prev}</strong>
          </div>
          <div className="flex-1 rounded border border-emerald-500 bg-emerald-500/10 py-1">
            <div className={muted}>curr</div><strong>{curr === undefined ? '아직 없음' : `fib(${i}) = ${curr}`}</strong>
          </div>
        </div>
        <div>{sum ? `fib(${i-2})은 이제 쓰지 않습니다. 전체 표에는 남아 있습니다.`
          : i === 1 ? '0과 1을 준비했습니다.' : '첫 항 0을 prev에 저장합니다.'}</div>
      </section>
    </div>
    <p className={'m-0 '+muted}>
      갱신 후 남긴 항을 셉니다. 빈 칸(·)과 임시 합 total은 제외합니다.
      전체 표는 n+1개, 두 변수는 최대 2개의 항을 유지합니다. 실제 메모리 크기는 측정하지 않습니다.
    </p>
  </div>;
}
