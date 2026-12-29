import { useMemo, useState } from 'react';
import type { StudyLanguage as Language } from '../types/ide';
import { compareSorts, matchesSorts, type OutputRunner } from '../learning/sortComparison';
import { sortCode } from '../learning/sortCode';

interface Props {
  values:number[];
  original:number[];
  reorder:(values:number[])=>void;
  topicId:string;
  select:(id:string)=>void;
  lang:Language;
  setLang:(lang:Language)=>void;
  busy:boolean;
  run?:OutputRunner;
  copy:(code:string,lang:Language,name:string)=>void;
}
const button='min-h-11 rounded-lg border border-[var(--border-strong)] px-2 font-semibold aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15 disabled:opacity-50';
const columns=[
  ['comparisons','비교','bg-sky-500/25'],
  ['swaps','교환','bg-amber-500/25'],
  ['moves','이동','bg-teal-500/25'],
] as const;

function SortRun({values,lang,setLang,run,copy,busy}:Pick<Props,'values'|'lang'|'setLang'|'run'|'copy'|'busy'>) {
  const [running,setRunning]=useState(false);
  const [verified,setVerified]=useState(false);
  const [error,setError]=useState('');
  const code=sortCode(values,lang);
  const label=lang==='python'?'Python':'C17';
  async function check() {
    if(!run || busy || running) return;
    setRunning(true);
    setError('');
    setVerified(false);
    try {
      const result=await run(lang,code);
      if(!result || result.terminatedReason==='user') setError('비교를 중단했습니다. 같은 배열로 다시 시도하세요.');
      else if(!result.ok) setError('실행하지 못했습니다. 엔진과 시간 제한을 확인하세요.');
      else if(!matchesSorts(values,lang,result)) setError('실행 출력이 불완전하거나 표와 다릅니다. 다시 실행해 확인하세요.');
      else setVerified(true);
    } catch {
      setError('실행 결과를 받지 못했습니다. 엔진을 확인한 뒤 다시 시도하세요.');
    } finally {
      setRunning(false);
    }
  }
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-1.5">
      {(['python','c'] as const).map(l=><button key={l} type="button" className={button}
        aria-pressed={lang===l} disabled={running} onClick={()=>setLang(l)}>{l==='python'?'Python':'C17'} 정렬</button>)}
      <button type="button" disabled={busy || running || !run} onClick={()=>void check()}
        className="flex-1 whitespace-nowrap min-h-11 rounded-lg bg-sky-400 px-2 font-bold text-slate-950 disabled:opacity-50">
        {running?'대조 중…':verified?'다시 대조':'여섯 정렬 실행'}
      </button>
    </div>
    {verified && <div role="status" className="rounded-lg bg-emerald-500/15 p-2 font-semibold">
      {label} 실행 일치 · 정렬 결과 6개와 연산 횟수 18개
    </div>}
    {error && <div role="alert">{error}</div>}
    <details>
      <summary className="cursor-pointer py-2 font-semibold">{label} 비교 코드 보기</summary>
      <pre className="selectable-text max-h-64 overflow-auto text-[11px]">{code}</pre>
      <button type="button" className={button} onClick={()=>copy(code,lang,lang==='python'?'sort-compare.py':'sort-compare.c')}>비교 코드 편집기로 복사</button>
    </details>
  </div>;
}

export function SortComparisonLab(props:Props) {
  const {values,original,reorder,topicId,select}=props;
  const rows=useMemo(()=>compareSorts(values),[values]);
  const sorted=rows[0].sorted;
  const selected=rows.find(row=>row.id===topicId)!;
  const max= Math.max(1,...rows.flatMap(row=>columns.map(([key])=>row[key])));
  const least=Math.min(...rows.map(row=>row.comparisons));
  const names=rows.filter(row=>row.comparisons===least).map(row=>row.title);
  return <section aria-label="정렬 연산 비교" className="space-y-2.5 px-3 pb-2 leading-relaxed tabular-nums">
    <div className="flex flex-wrap gap-1.5">
      {([['원래 순서',original],['오름차순',sorted],['내림차순',[...sorted].reverse()]] as const).map(([label,a])=>
        <button key={label} type="button" className={button} onClick={()=>reorder([...a])}>{label}</button>)}
    </div>
    <div className="rounded-lg bg-[var(--bg-elevated)] p-2 break-words">
      <div>공통 입력 · {values.join(', ')}</div>
      <div>정렬 결과 · {sorted.join(', ')}</div>
    </div>
    <table className="w-full table-fixed border-separate border-spacing-1 text-center" aria-label="정렬별 전체 연산 횟수">
      <thead><tr><th scope="col" className="w-[26%]">정렬</th>
        {columns.map(([key,name])=><th key={key} scope="col">{name}</th>)}</tr></thead>
      <tbody>{rows.map(row=><tr key={row.id}>
        <th scope="row"><button type="button" aria-pressed={topicId===row.id} className={button+' w-full'}
          aria-label={row.title+' 정렬 단계 보기'} onClick={()=>select(row.id)}>{row.title}</button></th>
        {columns.map(([key,,color])=><td key={key} className="relative rounded-md bg-[var(--bg-surface)]">
          <span aria-hidden="true" className={'absolute inset-y-1 left-0 rounded '+color} style={{width:(100*row[key]/max)+'%'}} />
          <span className="relative font-semibold">{row[key]}</span>
        </td>)}
      </tr>)}</tbody>
    </table>
    <div className="text-[var(--text-secondary)]">막대는 같은 눈금입니다. 정렬 이름을 누르면 아래에서 같은 입력의 단계를 볼 수 있습니다.</div>
    <div className="rounded-lg border border-[var(--border-strong)] p-2">
      <strong>최소 비교 {least}회 · {names.length===rows.length?'여섯 정렬 모두':names.join(' · ')}</strong>
      <div className="mt-1">{selected.title} 정렬 · {selected.note}</div>
    </div>
    <details>
      <summary className="cursor-pointer py-2 font-semibold">비교·교환·이동을 세는 기준</summary>
      <ul className="list-disc pl-4 space-y-1">
        <li>비교는 두 원소의 값을 견줄 때 1회입니다. 반복 조건과 인덱스 검사는 제외합니다.</li>
        <li>교환은 서로 다른 두 칸을 맞바꿀 때 1회입니다. 값이 같아도 세며 같은 칸끼리는 제외합니다.</li>
        <li>이동은 삽입 정렬에서 한 칸씩 오른쪽으로 밀 때, 병합 정렬에서 결과에 원소를 하나 놓을 때 셉니다. 키 삽입, 임시 복사와 교환은 제외합니다.</li>
      </ul>
      <div>연산마다 비용이 다릅니다. 횟수만으로 실제 실행 속도를 판단할 수 없습니다.</div>
    </details>
    <div>위 표는 학습용 계산입니다. 현재 배열로 여섯 방법을 실행해 검산할 수 있습니다.</div>
    <SortRun key={values.join(',')+props.lang} {...props} />
  </section>;
}
