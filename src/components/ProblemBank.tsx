import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Copy, Library, Search, X } from 'lucide-react';
import { getLearningTopicById } from '../learning';
import { concepts, findProblems, levels, problemBank, type CodingProblem, type Concept, type Level } from '../learning/problemBank';
import { ProblemHints } from './ProblemHints';
import { ProblemSolve, SolvedLanguages, type ProblemSolver } from './ProblemSolve';
import './learningDashboard.css';
import './problemBank.css';

function Sample({ sample, index }: { sample: CodingProblem['samples'][number]; index: number }) {
  const [feedback, setFeedback] = useState('');
  const input = useRef<HTMLPreElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(sample.input);
      setFeedback('예시 입력을 복사했습니다.');
    } catch {
      if (!input.current) return;
      const range = document.createRange();
      range.selectNodeContents(input.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      setFeedback('자동 복사를 사용할 수 없습니다. 입력 내용을 직접 복사하세요.');
    }
  }
  return <section className="bank-sample" aria-label={'입출력 예시 ' + index}>
    <div className="flex flex-wrap items-center justify-between">
      <h3>예시 {index}</h3>
      <button type="button" onClick={copy} aria-label={'예시 ' + index + ' 입력 복사'}
        className="flex items-center gap-1 px-2 font-semibold text-[var(--learning-focus)]">
        <Copy size={15} aria-hidden />입력 복사
      </button>
    </div>
    <div className="bank-grid">
      <div><b>입력</b><pre ref={input} tabIndex={0}>{sample.input}</pre></div>
      <div><b>출력</b><pre tabIndex={0}>{sample.output}</pre></div>
    </div>
    <p role="status">{feedback}</p>
  </section>;
}

function ProblemDetail({ problem }: { problem: CodingProblem }) {
  const topic = getLearningTopicById(problem.topicId)!;
  return <article className="space-y-3">
    <section className="study-totals space-y-2">
      <div>{problem.id} · {problem.level} · {problem.concept}</div>
      <h3 className="bank-title">{problem.title}</h3>
      <div className="leading-relaxed">{problem.statement}</div>
    </section>
    <section className="space-y-2 leading-relaxed">
      <h3>입력과 제약 조건</h3>
      <p>{problem.input}</p>
      <h3>출력</h3>
      <p>{problem.output}</p>
    </section>
    {problem.samples.map((sample, i) => <Sample key={i} sample={sample} index={i+1} />)}
    <section className="space-y-2">
      <h3><BookOpen size={16} aria-hidden />관련 학습 · {topic.title}</h3>
      <p>{topic.summary}</p>
      <p className="text-xs text-[var(--text-secondary)]">{problem.tags.join(' · ')}</p>
    </section>
  </article>;
}

export function ProblemBank({ close, solver, initial }: { close(): void; solver?: ProblemSolver; initial?: CodingProblem }) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const origin = useRef<HTMLButtonElement | null>(null);
  const [level, setLevel] = useState<Level>();
  const [concept, setConcept] = useState<Concept>();
  const [query, setQuery] = useState('');
  const [problem, setProblem] = useState(initial);
  const [language, setLanguage] = useState(solver?.language ?? 'python');
  const matches = findProblems({ level, concept, query });
  const position = problem ? matches.indexOf(problem) : -1;
  const dismiss = () => problem ? setProblem(undefined) : close();

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => {
    if (problem) {
      if (dialog.current) dialog.current.scrollTop = 0;
      back.current?.focus();
    } else if (origin.current) {
      origin.current.focus();
      origin.current = null;
    }
  }, [problem]);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [level, concept, query]);

  return <dialog ref={dialog} aria-labelledby={title} className="study-board problem-bank"
    onCancel={e => { e.preventDefault(); dismiss(); }}
    onKeyDown={e => {
      e.stopPropagation();
      if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); dismiss(); }
      if ((e.ctrlKey || e.metaKey) && ['s','Enter'].includes(e.key)) e.preventDefault();
    }}>
    <header className="flex items-center gap-2">
      {problem ? <button type="button" className="flex items-center gap-1 px-1" ref={back} onClick={dismiss}>
        <ArrowLeft size={17} aria-hidden />목록</button> : <Library size={19} aria-hidden />}
      <h2 id={title} className="flex-1 text-base font-bold">문제은행</h2>
      {problem && <span aria-live="polite">{position+1} / {matches.length}</span>}
      <button className="grid w-11 place-items-center" type="button" aria-label="문제은행 닫기" onClick={close}><X size={18} /></button>
    </header>
    {problem && <div className="study-body scroll-pane" key={problem.id}>
      <ProblemDetail problem={problem} />
      {solver && <ProblemSolve problem={problem} solver={solver} language={language} setLanguage={setLanguage} done={close} />}
      {solver && <ProblemHints problem={problem} language={language} hints={solver.hints} onOpened={close} />}
      <div className="flex justify-between gap-2 pt-3">
        <button type="button" className="px-3" disabled={position <= 0} onClick={() => setProblem(matches[position-1])}>이전 문제</button>
        <button type="button" className="study-action px-3" disabled={position >= matches.length-1}
          onClick={() => setProblem(matches[position+1])}>다음 문제</button>
      </div>
    </div>}
    <div className="study-content" hidden={!!problem}>
      <div className="study-filters" role="group" aria-label="문제 난이도">
        {[undefined, ...levels].map(value =>
          <button key={value ?? 'all'} type="button" aria-pressed={level === value}
            onClick={() => setLevel(value)}>{value ?? '전체'}</button>)}
      </div>
      <div className="bank-tools">
        <select aria-label="문제 개념" value={concept ?? ''} onChange={e => setConcept(e.target.value as Concept || undefined)}>
          <option value="">모든 개념</option>
          {concepts.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
        <label className="study-search"><Search size={16} aria-hidden />
          <input type="search" aria-label="문제 검색" placeholder="제목, 번호, 키워드" value={query}
            onChange={e => setQuery(e.target.value)} />
        </label>
      </div>
      <div className="bank-count flex items-center justify-between">
        <strong role="status">{problemBank.length}문제 중 {matches.length}개</strong>
        <button type="button" className="px-2 text-[var(--learning-focus)]"
          onClick={() => { setLevel(undefined); setConcept(undefined); setQuery(''); }}>검색 조건 초기화</button>
      </div>
      <div className="study-body scroll-pane" ref={list}>
        {matches.length ? <ul aria-label="문제 목록" className="bank-grid">
          {matches.map(item => <li key={item.id}>
            <button className="bank-row" type="button"
              onClick={e => { origin.current = e.currentTarget; setProblem(item); }}>
              <span className="flex items-center gap-2 text-xs">
                <span className="bank-level" data-level={item.level}>{item.level}</span>
                {item.concept}<span className="ml-auto">{item.id}</span>
              </span>
              <strong className="flex items-center justify-between gap-2 text-sm">{item.title}<ChevronRight size={16} aria-hidden /></strong>
              <span className="text-xs">{item.tags.join(' · ')}</span>
              <SolvedLanguages id={item.id} solver={solver} />
            </button>
          </li>)}
        </ul> : <section className="space-y-1">
          <h3>조건에 맞는 문제가 없습니다.</h3><p>검색어를 줄이거나 다른 개념과 난이도를 선택하세요.</p>
        </section>}
      </div>
    </div>
  </dialog>;
}
