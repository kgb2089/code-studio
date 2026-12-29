import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { languageName } from '../engines/languages';
import type { Language } from '../types/ide';
import type { MemoryRow, MemorySnapshot } from './memorySteps';

const status = {
  live:'할당 중', freed:'해제됨', variable:'변수 주소', object:'기록됨', null:'대상 없음', unknown:'미확인',
};

function Target({row, python}: {row:MemoryRow; python:boolean}) {
  const expired = row.state === 'freed';
  const uncertain = row.state === 'unknown' || row.refs.some(r=>r.ambiguous);
  const shared = row.refs.length > 1 && !expired && !uncertain && row.state !== 'null';
  const caption = row.refs.some(r=>r.ambiguous) ? '주소 재사용' : shared ? (python ? '공유' : row.state === 'variable' ? '같은 주소' : '같은 블록') : status[row.state];
  const cells = (start:number,end?:number) => row.values.slice(start,end).map((value,i)=>
    <code key={start+i} className="max-w-full break-all rounded bg-[var(--bg-root)] px-1.5 py-1">{value}</code>);
  return <div data-memory-key={row.key} data-memory-state={row.state} data-memory-changed={row.changed || undefined}
    className={`rounded-lg border p-2 ${expired ? 'border-rose-500/60 bg-rose-500/5' :
      uncertain ? 'border-amber-500/70 bg-amber-500/5' :
      row.changed ? 'border-sky-500/70 bg-sky-500/5' : 'border-[var(--border-strong)]'}`}>
    <div className="grid grid-cols-[minmax(0,2fr)_16px_minmax(0,3fr)] items-center gap-1">
      <div className="space-y-1">
        {!row.refs.length && <span className="text-[var(--text-muted)]">{python ? '직접 연결된 이름 없음' : '표시된 포인터 없음'}</span>}
        {row.refs.slice(0,12).map((r,i)=><div key={i} className="rounded-md bg-[var(--bg-root)] px-2 py-1 break-all">
          <div className="text-[10px] text-[var(--text-secondary)]">{r.scope}</div>
          <code className="font-semibold">{r.name}{r.offset ? ' +' + r.offset + ' B' : ''}</code>
          {r.storage && <div className="text-[10px] font-mono text-[var(--text-secondary)]">&amp;{r.name} {r.storage}</div>}
          {r.ambiguous && <div>주소 재사용 · 연결 미확정</div>}
        </div>)}
        {row.refs.length > 12 && <div>외 {row.refs.length-12}개</div>}
      </div>
      {row.refs.length && !expired && !uncertain && row.state !== 'null'
        ? <ArrowRight size={15} aria-hidden="true" /> : <span aria-hidden="true" className="text-center">{row.refs.length ? '×' : ''}</span>}
      <div className="space-y-1 break-all">
        <div className="flex flex-wrap items-center gap-1">
          <strong className="text-xs">{row.title}</strong>
          <span className={`rounded px-1.5 py-0.5 text-[10px] ${expired?'bg-rose-500/20':shared?'bg-violet-500/20':'bg-[var(--bg-elevated)]'}`}>
            {caption}
          </span>
        </div>
        {row.detail && row.detail !== row.title && <div>{row.detail}</div>}
        {row.address && <code className="block text-[10px] text-[var(--text-secondary)]">
          {python ? 'ID ' + row.address.replace(/^(?:py|js)_/,'') : row.address}
        </code>}
        {expired && row.refs.length > 0 && <p className="m-0">해제된 주소와 일치 · 접근 금지</p>}
        {row.state === 'live' && row.values[0]?.startsWith('[') && <div>int 해석 · 초기화 여부 미확인</div>}
        {!!row.values.length && <div className="flex flex-wrap gap-1">{cells(0,6)}</div>}
        {row.values.length>6 && <details><summary className="cursor-pointer py-1">나머지 {row.values.length-6}개</summary>
          <div className="flex flex-wrap gap-1">{cells(6)}</div></details>}
      </div>
    </div>
  </div>;
}

export function MemoryView({language, state, previous, next, jump}: {
  language:Language; state?:MemorySnapshot; previous?:number; next?:number; jump:(index:number)=>void;
}) {
  const python = language !== 'c';
  const title = python ? `${languageName(language)} 객체와 참조` : 'C17 주소와 수명';
  return <section aria-label={title} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 space-y-2 text-[11px] text-[var(--text-primary)]">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div><strong className="text-xs">{title}</strong>
        {state && <div className="mt-0.5 text-[var(--text-secondary)]">{python ? `관찰 중인 객체 ${state.objects}개${state.beforeLine ? ` · ${state.beforeLine}행 실행 직전` : ''}` :
          `동적 할당 ${state.liveBytes} B · 해제 ${state.freed}개`}</div>}
      </div>
      <div className="flex gap-1">
        {([previous,next] as const).map((index,i)=><button type="button" key={i} disabled={index===undefined}
          aria-label={(i ? '다음' : '이전') + ' 메모리 변화'} onClick={()=>index!==undefined && jump(index)}
          className="flex min-h-9 items-center rounded-md border border-[var(--border-strong)] px-2 hover:bg-[var(--bg-hover)] disabled:opacity-40">
          {i ? <>다음 변화<ChevronRight size={13}/></> : <><ChevronLeft size={13}/>이전 변화</>}
        </button>)}
      </div>
    </header>
    {!state && <div>이 단계에는 표시할 연결이 없습니다.</div>}
    {state && <>
      {state.notes.length>0 && <div className="rounded-md bg-sky-500/10 px-2 py-1.5 break-all">
        {state.notes.slice(0,3).map((s,i)=><div key={i}>{s}</div>)}
        {state.notes.length>3 && <details><summary className="cursor-pointer py-1">변화 {state.notes.length-3}건 더 보기</summary>
          {state.notes.slice(3).map((s,i)=><div key={i}>{s}</div>)}</details>}
      </div>}
      {state.limited && <div role="status">할당 또는 동작 기록 한도에 도달해 일부 정보가 빠졌습니다.</div>}
      {!!state.rows.length && <div className="grid grid-cols-[2fr_3fr] gap-3 px-2 text-[var(--text-secondary)]">
        <span>{python ? '범위 · 이름' : '포인터 · 변수 주소'}</span>
        <span>{python ? '객체 · 기록된 내용' : '대상 · 주소'}</span>
      </div>}
      {state.rows.map(row=><Target key={row.key} row={row} python={python} />)}
      {state.omitted>0 && <div>변화가 있는 대상부터 24개 표시 · {state.omitted}개 생략</div>}
    </>}
    <p className="m-0 text-[var(--text-secondary)] leading-relaxed">{python ?
      'ID는 객체를 구별합니다. 관찰 종료는 기록에서 사라졌다는 뜻입니다. 실제 메모리 회수 시점은 알 수 없습니다.' :
      '왼쪽 &는 포인터 변수 자체의 주소입니다. 오른쪽은 기록된 주소와 대조한 결과이며 접근 가능 여부를 보장하지 않습니다.'}</p>
  </section>;
}
