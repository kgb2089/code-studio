import { PredictionLab } from './PredictionLab';
import type { PracticeRunner } from '../learning/prediction';
import { useState } from 'react';
import { memoryExamples, memoryFilename } from '../learning/memory';
import type { StudyLanguage as Language } from '../types/ide';

export function MemoryLab({names, copy, runPractice, busy}: {
  runPractice: PracticeRunner;
  busy: boolean;
  names: string[];
  copy: (code:string, lang:Language, filename:string)=>void;
}) {
  const [index, setIndex] = useState(0);
  const [lang, setLang] = useState<Language>('python');
  const [predict, setPredict] = useState(false);
  const example = memoryExamples[index];
  const style = 'min-h-10 rounded-lg border px-2.5 py-2 border-[var(--border-strong)] aria-pressed:border-sky-500 aria-pressed:bg-sky-500/15';
  return <details className="rounded-xl border border-sky-500/40 bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]">
    <summary className="cursor-pointer p-3 font-semibold">메모리 실습 · Python과 C17 비교</summary>
    <div className="space-y-2 border-t border-[var(--border-subtle)] p-3">
      <div className="flex flex-wrap gap-1.5">
        {memoryExamples.map((x,i)=><button type="button" className={style} key={x.id}
          aria-pressed={index===i} onClick={()=>setIndex(i)}>{x.title}</button>)}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(['python','c'] as const).map(l=><button type="button" className={style} key={l}
          aria-pressed={lang===l} onClick={()=>setLang(l)}>{l==='python' ? 'Python' : 'C17'} 실습</button>)}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={style} aria-pressed={!predict} onClick={()=>setPredict(false)}>코드와 해설</button>
        <button type="button" className={style} aria-pressed={predict} onClick={()=>setPredict(true)}>예측 연습</button>
      </div>
      {predict ? <PredictionLab key={example.id+lang} example={example} lang={lang} runPractice={runPractice} busy={busy} /> : <>
        <p className="m-0 leading-relaxed">{example.question}</p>
        <pre className="m-0 overflow-auto max-h-52 rounded-md bg-[var(--bg-root)] p-2 text-[11px]">{example[lang]}</pre>
        <details key={example.id+lang}><summary className="cursor-pointer py-2">결과와 이유 확인</summary>
          <p className="leading-relaxed">{example.answer}</p>
        </details>
        <button type="button" onClick={()=>copy(example[lang],lang,memoryFilename(example.id,lang,names))}
          className="rounded-md bg-sky-500 px-3 py-2 font-semibold text-slate-950">새 실습 파일로 복사</button>
        <p className="m-0 leading-relaxed text-[var(--text-secondary)]">복사 후 상단의 실행 추적을 누르세요. 메모리 보기 위로를 선택하고 다음 변화로 이동해 보세요.</p>
      </>}
    </div>
  </details>;
}
