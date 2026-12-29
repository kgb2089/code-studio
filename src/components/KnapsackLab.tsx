import { useEffect, useRef } from 'react';
import { bagSelection, observeBag, type BagState } from '../learning/knapsack';
import type { PracticeRunner } from '../learning/prediction';
import type { StudyLanguage as Language } from '../types/ide';
import { usePracticeCheck } from './usePracticeCheck';

interface Props {
  state: BagState;
  index: number;
  jump: (index: number) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  code: string;
  busy: boolean;
  runPractice: PracticeRunner;
}
const button='min-h-11 rounded-lg border border-[var(--border-strong)] px-2 font-semibold aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15 disabled:opacity-40';
const card='rounded-lg border p-2 break-words';
const neutral='border-[var(--border-strong)]';
const blue='border-sky-500 bg-sky-500/15';
const green='border-emerald-500 bg-emerald-500/15';

export function KnapsackLab({state,index,jump,lang,setLang,code,busy,runPractice}: Props) {
  const {dp,cap,items,decision:d}=state;
  const length=items.length*(cap+1);
  const item=d && items[d.i-1];
  const {selected,weight}=bagSelection(state);
  const {actual,running,error,heading,check}=usePracticeCheck(runPractice,busy,lang,code,
    trace=>observeBag(state,lang,trace));
  const record=actual?.records[index-1];
  const scroll=useRef<HTMLDivElement>(null);
  // 가로로 긴 표에서는 현재 칸을 따라가되 학습 패널의 세로 위치는 바꾸지 않는다.
  useEffect(()=>{
    const box=scroll.current;
    const cell=box?.querySelector('[aria-pressed="true"]');
    if(!box || !cell) return;
    const bounds=box.getBoundingClientRect();
    const target=cell.getBoundingClientRect();
    if(target.left<bounds.left+44) box.scrollLeft+=target.left-bounds.left-44;
    if(target.right>bounds.right) box.scrollLeft+=target.right-bounds.right+2;
  },[index]);

  return <section aria-label="0/1 배낭 선택 비교" className="space-y-2.5 text-xs leading-relaxed tabular-nums text-[var(--text-primary)]">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <h4 className="m-0 text-sm font-bold" ref={heading} tabIndex={-1}>0/1 배낭 · 용량 {cap}</h4>
      <button type="button" className={button} onClick={()=>jump(index===length?0:length)}>
        {index===length?'처음으로':'최적 조합 보기'}
      </button>
    </div>
    <div className="flex flex-wrap gap-1" aria-label="물건별 무게와 가치">
      {items.map(({w,v},j)=><span key={j} className={'rounded-md border px-2 py-1 '+(d?.i===j+1?'border-amber-500 font-bold':neutral)}>
        #{j+1} · 무게 {w} / 가치 {v}
      </span>)}
    </div>
    <div ref={scroll} className="overflow-x-auto">
      <table aria-label="물건 수와 용량별 최대 가치" className="w-full border-separate border-spacing-0.5 text-center">
        <thead><tr><th className="whitespace-nowrap">용량</th>
          {dp[0].map((_,c)=><th scope="col" key={c} className={d?.c===c?'underline underline-offset-2':''}>{c}</th>)}
        </tr></thead>
        <tbody>{dp.map((row,r)=><tr key={r}>
          <th scope="row" className="sticky left-0 min-w-9 bg-[var(--bg-surface)]">{r===0?'0개':'#'+r}</th>
          {row.map((value,c)=>{
            const pos=(r-1)*(cap+1)+c+1;
            const current=r>0 && pos===index;
            const a=d && r===d.i-1 && c===d.c;
            const b=d && item && r===d.i-1 && c===d.c-item.w;
            const mark=a && b?'A·B':a?'A':b?'B':'';
            const ready=r===0 || pos<=index;
            const style='flex min-h-11 min-w-9 w-full flex-col items-center justify-center rounded-md border px-1 '+
              (current?'border-amber-500 bg-amber-500/20 font-bold':a && b?'border-violet-500 bg-violet-500/15':
                a?blue:b?green:ready?neutral:'border-dashed '+neutral+' text-[var(--text-muted)]');
            const label=`dp[${r}][${c}] ${ready?value:'계산 전'}`+(mark?' · '+mark:'');
            const content=<>{mark && <strong className="text-[10px]">{mark}</strong>}{ready?value:'·'}</>;
            return <td key={c} className="p-0">{r===0
              ? <div className={style} aria-label={label}>{content}</div>
              : <button type="button" className={style} aria-label={label} aria-pressed={current}
                  onClick={()=>jump(pos)}>{content}</button>}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="text-[var(--text-secondary)]">칸을 누르면 그 값을 계산한 단계로 이동합니다. 점(·)은 계산 전입니다.</div>
    {d && item && <div aria-live="polite" className="space-y-2 break-keep">
      <div className="font-bold">물건 #{d.i} · 용량 {d.c} · dp[{d.i}][{d.c}] = {record?.result ?? dp[d.i][d.c]}</div>
      <div className="grid grid-cols-2 gap-2">
        <div className={card+' '+blue}>
          <strong>A · 담지 않기</strong>
          <div>dp[{d.i-1}][{d.c}] = {record?.skip ?? d.skip}</div>
          {d.choice!=='take' && <strong>선택{d.choice==='tie'?' · 동점':''}</strong>}
        </div>
        <div className={card+' '+(d.take===null?neutral:green)}>
          <strong>B · 담기</strong>
          {d.take===null ? <div>무게 {item.w} &gt; 용량 {d.c} · 불가</div> : <>
            <div>dp[{d.i-1}][{d.c-item.w}] + {item.v}</div>
            <div>{dp[d.i-1][d.c-item.w]} + {item.v} = {record?.take ?? d.take}</div>
            {d.choice==='take' && <strong>선택</strong>}
          </>}
        </div>
      </div>
      <div className="rounded-lg bg-[var(--bg-root)] p-2">
        <strong>{index===length?'최적 조합':'이 칸의 조합'} · {selected.map(i=>'#'+i).join(' + ') || '빈 배낭'}</strong>
        <div>총 무게 {weight} / {d.c} · 최대 가치 {dp[d.i][d.c]}</div>
      </div>
    </div>}
    {!d && <p className="m-0 break-keep">한 물건은 한 번만 담을 수 있어 두 후보 모두 바로 위 행을 읽습니다. A는 같은 용량, B는 물건 무게를 뺀 용량을 사용합니다.</p>}
    <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-strong)] pt-2.5">
      {(['python','c'] as const).map(l=><button type="button" key={l} className={button}
        aria-pressed={lang===l} onClick={()=>setLang(l)}>{l==='python'?'Python':'C17'} 배낭</button>)}
      <button type="button" disabled={running||busy}
        className="min-h-11 flex-1 whitespace-nowrap rounded-lg bg-sky-400 px-3 font-bold text-slate-950 disabled:opacity-50"
        onClick={()=>{jump(index); void check();}}>
        {running?'대조 중…':actual?'다시 대조':'실행해서 대조'}
      </button>
    </div>
    {actual && <div role="status" className="rounded-lg bg-emerald-500/15 p-2 font-semibold">
      {lang==='python'?'Python':'C17'} 실제 실행 · {actual.records.length}칸 일치 · 최대 가치 {actual.value}
      <div className="font-normal">예제 {actual.line}행에서 저장한 값과 두 후보를 확인했습니다.</div>
    </div>}
    {error && <div role="alert">{error}</div>}
    {!actual && <div className="text-[var(--text-secondary)]">학습용 표입니다. 아래 예제를 실행해 모든 칸을 대조합니다. 편집 파일과 출력은 유지됩니다.</div>}
  </section>;
}
