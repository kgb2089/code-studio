import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Play, X } from 'lucide-react';
import { getLearningTopicById } from '../learning';
import { guideLoaders } from '../learning/guides';
import type { Check as Question, ConceptGuide as Guide } from '../learning/guides/types';
import { codeStyle, Prose } from './GrammarQuestion';

const tabs = [['easy', '쉬운 예'], ['walk', '따라가기'], ['terms', '용어'], ['compare', '비교'], ['mistakes', '실수'], ['checks', '확인']] as const;
type Tab = typeof tabs[number][0];
const button = 'rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';

/** 주제를 처음 배우는 사람을 위한 설명. 진도와 기록은 바꾸지 않는다. */
export function ConceptGuide({ topicId, show, open }: {
  topicId: string;
  /** 이 입력을 단계 그림에 넣고 그 단계로 간다. */
  show(input: string, step: number): void;
  open(topicId: string): void;
}) {
  const load = guideLoaders[topicId];
  const [guide, setGuide] = useState<Guide | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<Tab>('easy');
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!load) return;
    let current = true;
    setGuide(undefined);
    load().then(module => { if (current) setGuide(module.default); }, () => { if (current) setGuide('failed'); });
    return () => { current = false; };
  }, [load, attempt]);
  if (!load) return null;
  const at = tabs.findIndex(([id]) => id === tab), next = tabs[at + 1];
  const p = 'm-0 text-sm leading-relaxed text-[var(--text-primary)]';
  return <section aria-label="쉽게 배우기" className="grid min-w-0 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
    <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">쉽게 배우기</h3>
    {guide === 'failed' ? <div role="alert" className="space-y-2 text-xs"><p className="m-0">설명을 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p>
      <button type="button" className={button} onClick={() => setAttempt(n => n + 1)}>설명 다시 불러오기</button></div>
      : !guide ? <p role="status" className="m-0 text-xs">설명을 불러오는 중…</p> : <>
        <div role="group" aria-label="설명 고르기" className="learning-guide-tabs">
          {tabs.map(([id, name]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
            className={`rounded-lg border px-1 text-xs font-semibold ${tab === id ? 'border-transparent bg-[var(--learning-action)] text-white' : 'border-[var(--border-strong)] bg-[var(--bg-root)] text-[var(--text-primary)]'}`}>{name}</button>)}
        </div>
        <div ref={body} tabIndex={-1} className="grid min-w-0 gap-3" style={{ outline: 'none' }}>
          {tab === 'easy' && <><h4 className="m-0 text-sm font-bold">{guide.easy.title}</h4>{guide.easy.text.map(text => <p key={text} className={p}><Prose text={text} /></p>)}
            {guide.more?.map(({ title, text, table, code }) => <section key={title} className="grid min-w-0 gap-3 border-t border-[var(--border-subtle)] pt-3">
              <h4 className="m-0 text-sm font-bold">{title}</h4>
              <p className={p}><Prose text={text[0]} /></p>
              {table && <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-xs break-keep"><thead><tr>{table[0].map(name => <th key={name} scope="col" className="border-b border-[var(--border-strong)] p-1.5 font-bold">{name}</th>)}</tr></thead>
                <tbody>{table.slice(1).map(row => <tr key={row[0]}>{row.map((cell, i) => <td key={i} className={`border-b border-[var(--border-subtle)] p-1.5 align-top${i ? '' : ' whitespace-nowrap'}`}><Prose text={cell} /></td>)}</tr>)}</tbody></table></div>}
              {code && <pre className={codeStyle + ' m-0'} tabIndex={0} aria-label={title}>{code}</pre>}
              {text.slice(1).map(each => <p key={each} className={p}><Prose text={each} /></p>)}</section>)}</>}
          {tab === 'walk' && <>
            <p className={p}><Prose text={guide.walk.intro} /></p>
            <ol className="m-0 grid list-none gap-2 p-0" aria-label="따라가기">{guide.walk.rows.map(([step, what, state], i) => <li key={step} className="rounded-lg bg-[var(--bg-root)] p-2">
              <p className={p}><b>{i + 1}.</b> <Prose text={what} /></p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><code className="min-w-0 break-words font-mono text-xs font-bold text-[var(--learning-focus)]">{state}</code>
                <button type="button" className={button} aria-label={`${i + 1}번을 그림으로 보기`} onClick={() => show(guide.walk.input, step)}>그림</button></div></li>)}</ol>
            <p className={p}><Prose text={guide.walk.result} /></p>
            <button type="button" className={button + ' justify-self-start'} onClick={() => show(guide.walk.input, 0)}><Play className="mr-1 inline h-3.5 w-3.5" aria-hidden />이 예를 그림으로 처음부터 보기</button>
            <p className="m-0 text-xs text-[var(--text-secondary)]">그림을 누르면 아래 입력칸이 이 예로 바뀝니다. 직접 쓴 값은 먼저 적어 두세요. <code className="break-words">{guide.walk.input}</code></p>
          </>}
          {tab === 'terms' && <dl className="m-0 grid gap-3">{guide.terms.map(({ word, means }) => <div key={word}><dt className="text-sm font-bold">{word}</dt><dd className={p}><Prose text={means} /></dd></div>)}</dl>}
          {tab === 'compare' && guide.compare.map(({ other, topic, text }) => <div key={other} className="grid justify-items-start gap-1 border-b border-[var(--border-subtle)] pb-3 last:border-0 last:pb-0">
            <h4 className="m-0 text-sm font-bold">{other}</h4><p className={p}><Prose text={text} /></p>
            {topic && <button type="button" className={button} onClick={() => open(topic)}>{getLearningTopicById(topic)!.title} 보기<ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden /></button>}</div>)}
          {tab === 'mistakes' && <ul className="m-0 grid list-none gap-3 p-0">{guide.mistakes.map(({ wrong, why }) => <li key={wrong}><pre className={codeStyle + ' m-0 whitespace-pre-wrap break-words'}>{wrong}</pre><p className="mb-0 mt-1 text-sm leading-relaxed text-[var(--text-primary)]"><Prose text={why} /></p></li>)}</ul>}
          {tab === 'checks' && <>{guide.checks.map((check, i) => <CheckQuestion key={check.ask} number={i + 1} check={check} show={show} />)}
            <p className="m-0 text-xs text-[var(--text-secondary)]">이해했는지 스스로 확인하는 문제입니다. 기록하지 않습니다.</p></>}
        </div>
        {next && <button type="button" className={button + ' justify-self-start'} onClick={() => { setTab(next[0]); body.current?.focus({ preventScroll: true }); body.current?.parentElement?.scrollIntoView?.({ block: 'start' }); }}>이어 보기 · {next[1]}<ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden /></button>}
      </>}
  </section>;
}

function CheckQuestion({ number, check, show }: { number: number; check: Question; show(input: string, step: number): void }) {
  const [picked, setPicked] = useState<number>();
  const right = picked === check.answer;
  return <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0 pb-2">
    <legend className="mb-2 p-0 text-sm font-semibold leading-relaxed">{number}. {check.ask}</legend>
    {check.choices.map((choice, i) => <button key={choice} type="button" aria-pressed={picked === i} onClick={() => setPicked(i)}
      className={`block w-full rounded-lg border px-3 py-2 text-left text-sm ${picked !== i ? 'border-[var(--border-strong)] bg-[var(--bg-root)] hover:bg-[var(--bg-hover)]' : right ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-400 bg-rose-500/10'}`}>{choice}</button>)}
    {picked !== undefined && <div role="status" className="grid justify-items-start gap-2 text-sm">
      <strong className="flex items-center gap-1">{right ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}{right ? '맞았습니다.' : '다시 골라 보세요.'}</strong>
      {right && <><p className="m-0 leading-relaxed"><Prose text={check.why} /></p>
        {check.show && <button type="button" className={button} onClick={() => show(check.show!.input, check.show!.step)}>그림으로 확인하기</button>}</>}
    </div>}
  </fieldset>;
}
