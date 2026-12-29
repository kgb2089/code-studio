import { useNotebook } from './useNotebook';
import { bagChoices, bagInput } from '../learning/review';
import { useEffect, useMemo, useRef, useState } from 'react';
import { bagCode, observeBag, type Bag } from '../learning/knapsack';
import { compactCode, compactPlan, observeCompact } from '../learning/knapsackSpace';
import type { PracticeRunner } from '../learning/prediction';
import type { StudyLanguage as Language } from '../types/ide';

interface Props {
  bag: Bag;
  lang: Language;
  retryIndex?: number;
  setLang?: (lang: Language) => void;
  runPractice: PracticeRunner;
  busy: boolean;
  copy?: (code:string, lang:Language, name:string) => void;
}
type Result=NonNullable<ReturnType<typeof observeCompact>>;
const control='min-h-11 rounded-lg border border-[var(--border-strong)] px-2 font-semibold disabled:opacity-45 aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15';
const action='min-h-11 rounded-lg bg-sky-400 px-3 font-bold text-slate-950 disabled:opacity-45';
const incomplete='실행 기록이 부족하거나 두 풀이가 일치하지 않습니다. 추적 단계 수를 확인하고 다시 시도하세요.';

export function KnapsackSpaceLab({bag,lang,setLang,runPractice,busy,copy,retryIndex}:Props) {
  const recordAnswer=useNotebook();
  const {cap,items}=bag;
  const {updates,tableSize,arraySize}=useMemo(()=>compactPlan({cap,items}),[cap,items]);
  const [pos,setPos]=useState(retryIndex ?? 0);
  const [answers,setAnswers]=useState<Record<number,boolean>>({});
  const [result,setResult]=useState<Result>();
  const [show,setShow]=useState(false);
  const [stage,setStage]=useState('');
  const [error,setError]=useState('');
  const mounted=useRef(false);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;};
  },[]);
  const running=!!stage;
  const code=compactCode(bag,lang);
  const u=updates[pos];
  const {i,c,before}=u;
  const {w,v}=items[i-1];
  const viewport=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const box=viewport.current;
    const target=box?.querySelectorAll('thead th')[c+1];
    if(!box || !target) return;
    const rect=target.getBoundingClientRect();
    const bounds=box.getBoundingClientRect();
    if(rect.right>bounds.right) box.scrollLeft+=rect.right-bounds.right+2;
    if(rect.left<bounds.left+44) box.scrollLeft+=rect.left-bounds.left-44;
  },[pos,c]);
  const answer=answers[pos];
  const record=show?result?.records[pos]:undefined;
  const label=lang==='python'?'Python':'C17';
  function move(index:number) {
    setPos(index);
    setShow(false);
    setError('');
  }
  function choose(value:boolean) {
    setAnswers({...answers,[pos]:value});
    setShow(false);
  }
  function reveal(checked: Result) {
    if (answer === undefined) return;
    recordAnswer({kind:'bag', lang, input:bagInput(bag), index:pos},
      [bagChoices[Number(answer)]], [checked.records[pos].include===answer]);
    setShow(true);
  }
  async function compare() {
    if(running || busy || answer===undefined) return;
    setShow(false);
    setError('');
    setStage('2차원 표 실행 중…');
    try {
      const first=await runPractice(lang,bagCode(bag,lang));
      if(!mounted.current) return;
      if(!first || first.terminatedReason==='user') return setError('비교를 중단했습니다. 선택한 답으로 다시 시도하세요.');
      if(!first.ok) return setError('표를 실행하지 못했습니다. 엔진과 시간 제한을 확인하세요.');
      const table=observeBag(bag,lang,first);
      if(!table) return setError(incomplete);
      setStage('1차원 배열 실행 중…');
      const second=await runPractice(lang,code);
      if(!mounted.current) return;
      if(!second || second.terminatedReason==='user') return setError('비교를 중단했습니다. 선택한 답으로 다시 시도하세요.');
      if(!second.ok) return setError('배열을 실행하지 못했습니다. 엔진과 시간 제한을 확인하세요.');
      const checked=observeCompact(bag,lang,table,second);
      if(!checked) return setError(incomplete);
      setResult(checked);
      reveal(checked);
    } catch {
      if(mounted.current) setError('실행 기록을 받지 못했습니다. 엔진을 확인하고 다시 시도하세요.');
    } finally {
      if(mounted.current) setStage('');
    }
  }
  return <section aria-label="배낭 선택 예측과 공간 비교" className="space-y-3 px-3 pb-3 leading-relaxed tabular-nums">
    <div className="grid grid-cols-2 gap-2">
      <div className="rounded-lg border border-[var(--border-strong)] p-2">2차원 표
        <strong className="block text-sm">{items.length+1} × {arraySize} = {tableSize}칸</strong>
      </div>
      <div className="rounded-lg border border-teal-500/50 bg-teal-500/10 p-2">1차원 배열
        <strong className="block text-sm">{arraySize}칸 · {tableSize-arraySize}칸 절약</strong>
      </div>
    </div>
    <div>초기 행과 용량 0을 포함한 DP 저장 칸 수입니다. 최대 가치만 구할 때는 이전 행을 덮어쓸 수 있습니다.</div>
    <div className="flex flex-wrap items-center gap-2">
      {setLang && (['python','c'] as const).map(l=><button key={l} type="button" className={control}
        disabled={running} aria-pressed={lang===l} onClick={()=>setLang(l)}>{l==='python'?'Python':'C17'} 공간 비교</button>)}
    </div>
    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>예측 {pos+1} / {updates.length}</strong>
        <select aria-label="배낭 예측 문제" className={control+' max-w-full bg-[var(--bg-elevated)]'} value={pos}
          disabled={retryIndex !== undefined || running} onChange={e=>move(Number(e.target.value))}>
          {updates.map((x,j)=><option key={j} value={j}>물건 #{x.i} · 용량 {x.c}</option>)}
        </select>
      </div>
      <div className="font-bold">물건 #{i} · 무게 {w} · 가치 {v} · 담을까요?</div>
      <div>가치가 같으면 새 물건은 담지 않습니다.</div>
      <div ref={viewport} className="overflow-x-auto">
        <table className="w-full text-center border-separate border-spacing-0.5" aria-label="용량별 1차원 배열">
          <thead><tr><th scope="col" className="sticky left-0 bg-[var(--bg-surface)] whitespace-nowrap">용량</th>
            {before.map((_,k)=><th key={k} scope="col" className={'min-w-6 '+(k===c?'text-sky-500 underline':'')}>{k}</th>)}</tr></thead>
          <tbody>{[before,record?.after].map((row,r)=><tr key={r}>
            <th scope="row" className="sticky left-0 bg-[var(--bg-surface)] whitespace-nowrap">{r?'갱신 후':'갱신 전'}</th>
            {before.map((x,k)=><td key={k} className={'rounded px-1 py-1 '+(k===c?'bg-sky-500/20 font-bold':!r && k===c-w?'bg-emerald-500/20 font-bold':'bg-[var(--bg-elevated)]')}>
              {row?.[k] ?? (k===c?'?':x)}
            </td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <div>큰 용량부터 갱신합니다. {c===cap?'이번 물건의 첫 칸입니다.':`용량 ${c+1}부터 ${cap}까지는 이미 갱신했습니다.`}
        {w===0?' 무게가 0이므로 두 후보 모두 덮어쓰기 전의 같은 값을 읽습니다.':''}</div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={running} className={control+' py-2 break-words'} aria-pressed={answer===false}
          onClick={()=>choose(false)}>A · 담지 않기<span className="block font-normal">dp[{c}] = {before[c]}</span></button>
        <button type="button" disabled={running} className={control+' py-2 break-words'} aria-pressed={answer===true}
          onClick={()=>choose(true)}>B · 담기<span className="block font-normal">{c<w?`무게 ${w} > 용량 ${c}`:`dp[${c-w}] + ${v} = ${before[c-w]} + ${v}`}</span></button>
      </div>
      <button type="button" className={action+' w-full'} disabled={running || busy || answer===undefined || show}
        onClick={()=>result?reveal(result):void compare()}>{stage || (result?'예측 확인':'실행해서 비교')}</button>
      {error && <div role="alert">{error}</div>}
      {record && <div role="status" className="space-y-1 rounded-lg bg-[var(--bg-elevated)] p-2">
        <strong>{record.include===answer?'정답':'다시 생각해 보세요'} · {record.include?'B 담기':'A 담지 않기'} · dp[{c}] = {record.result}</strong>
        <div>{record.take===null?'무게가 용량을 초과해 이전 값을 유지합니다.':
          record.take===record.skip?`두 후보가 ${record.skip}로 동점이라 새 물건을 제외합니다.`:
          `담지 않으면 ${record.skip}, 담으면 ${record.take}입니다. 갱신 후의 값은 ${record.result}입니다.`}</div>
        <div>{label} 실제 실행 · {result!.records.length}칸 일치</div>
        <div>표의 최대 가치 {result!.tableValue} · 배열의 최대 가치 {result!.value}</div>
      </div>}
      {result && <div className="text-[var(--text-secondary)]">같은 입력의 두 실행 기록으로 다른 문제도 확인할 수 있습니다.</div>}
      <div className="flex justify-between gap-1">
        <button type="button" className={control} disabled={retryIndex !== undefined || running || pos===0} onClick={()=>move(pos-1)}>이전 예측</button>
        <button type="button" className={control} disabled={running || answer===undefined} onClick={()=>{
          const next={...answers}; delete next[pos]; setAnswers(next); move(pos);
        }}>다시 풀기</button>
        <button type="button" className={control} disabled={retryIndex !== undefined || running || pos===updates.length-1} onClick={()=>move(pos+1)}>다음 예측</button>
      </div>
    </div>
    <details>
      <summary className="cursor-pointer py-2 font-semibold">왜 큰 용량부터 갱신할까요?</summary>
      <p className="my-1">용량 4에 무게 2, 가치 5인 물건이 하나뿐인 예를 봅시다.</p>
      <div className="rounded-lg bg-teal-500/10 p-2"><strong>4 → 0 · 내림차순</strong><br/>용량 4일 때 dp[2]는 아직 0입니다. 0 + 5 = 5로 한 번만 담습니다.</div>
      <div className="mt-1 rounded-lg bg-amber-500/10 p-2"><strong>0 → 4 · 오름차순</strong><br/>용량 2에서 dp[2]가 5가 됩니다. 용량 4에서 이 값을 다시 읽으면 5 + 5 = 10으로 같은 물건을 두 번 담게 됩니다.</div>
    </details>
    <details>
      <summary className="cursor-pointer py-2 font-semibold">{label} 1차원 배열 코드</summary>
      <pre className="selectable-text overflow-x-auto text-[11px]">{code}</pre>
      {copy && <button type="button" className={control} onClick={()=>copy(code,lang,lang==='python'?'dp-space.py':'dp-space.c')}>1차원 예제 편집기로 복사</button>}
    </details>
  </section>;
}
