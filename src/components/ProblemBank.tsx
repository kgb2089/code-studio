import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Copy, Library, Search, X } from 'lucide-react';
import { getLearningTopicById } from '../learning';
import { concepts, findProblems, levels, problemBank, type CodingProblem, type Concept, type Level } from '../learning/problemBank';
import { loadedTopic, loadTopic, topicPacks } from '../learning/topicProblems';
import { ProblemHints } from './ProblemHints';
import { ProblemSolve, SolvedLanguages, type ProblemSolver } from './ProblemSolve';
import './learningDashboard.css';
import './problemBank.css';
import { HelpButton } from './HelpButton';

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
  return <section data-guide="work-sample" className="bank-sample" aria-label={'입출력 예시 ' + index}>
    <div className="flex flex-wrap items-center justify-between">
      <h3>예시 {index}</h3>
      <button type="button" onClick={copy} aria-label={'예시 ' + index + ' 입력 복사'}
        className="flex items-center gap-1 px-2 font-semibold text-[var(--learning-focus)]">
        <Copy size={15} aria-hidden />입력 복사
      </button>
    </div>
    <div className="bank-grid">
      <div><b>입력{!sample.input && ' 없음'}</b><pre ref={input} tabIndex={0}>{sample.input}</pre></div>
      <div><b>출력</b><pre tabIndex={0}>{sample.output}</pre></div>
    </div>
    <p role="status">{feedback}</p>
  </section>;
}

/** 시험에서는 어떤 방법을 쓰는 문제인지 알려 주는 말을 뺀다. */
export function ProblemDetail({ problem, exam }: { problem: CodingProblem; exam?: boolean }) {
  const topic = getLearningTopicById(problem.topicId);
  return <article className="space-y-3">
    <section data-guide="work-text" className="study-totals space-y-2">
      <div>{problem.id} · {problem.level}{!exam && ' · ' + problem.concept}</div>
      <h3 className="bank-title">{problem.title}</h3>
      <div className="whitespace-pre-line leading-relaxed">{problem.statement}</div>
    </section>
    <section className="space-y-2 leading-relaxed">
      <h3>입력과 제약 조건</h3>
      <p className="whitespace-pre-line">{problem.input}</p>
      <h3>출력</h3>
      <p className="whitespace-pre-line">{problem.output}</p>
    </section>
    {problem.samples.map((sample, i) => <Sample key={i} sample={sample} index={i+1} />)}
    {!exam && topic && <section className="space-y-2">
      <h3><BookOpen size={16} aria-hidden />관련 학습 · {topic.title}</h3>
      <p>{topic.summary}</p>
      <p className="text-xs text-[var(--text-secondary)]">{problem.tags.join(' · ')}</p>
    </section>}
  </article>;
}

/** 대표 문제와 주제별 문제를 합친 목록. 쉬운 문제부터 놓는다. */
function useTopicProblems(topicId?: string) {
  const [, setArrived] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const list = topicId ? loadedTopic(topicId) : undefined;
  useEffect(() => {
    setFailed(false);
    if (!topicId || loadedTopic(topicId)) return;
    let current = true;
    loadTopic(topicId).then(() => { if (current) setArrived(n => n + 1); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [topicId, attempt]);
  const all = list && [...problemBank.filter(item => item.topicId === topicId), ...list];
  return { failed, retry: () => setAttempt(n => n + 1), list: all?.sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level)) };
}

export function ProblemBank({ close, solver, initial, initialTopic }: {
  close(): void; solver?: ProblemSolver; initial?: CodingProblem;
  /** 이 주제의 문제를 먼저 보여 준다. */
  initialTopic?: string;
}) {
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
  const [topicId, setTopicId] = useState(initialTopic ?? (initial?.pack ? initial.topicId : undefined));
  const byTopic = useTopicProblems(topicId);
  const matches = topicId ? (byTopic.list ?? []).filter(item => !level || item.level === level) : findProblems({ level, concept, query });
  const position = problem ? matches.indexOf(problem) : -1;
  const [lastTopic, setLastTopic] = useState(topicId ?? Object.keys(topicPacks)[0]);
  const chooseTopic = (id?: string) => { setTopicId(id); if (id) setLastTopic(id); };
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
  }, [level, concept, query, topicId]);

  return <dialog data-guide-zone="bank" ref={dialog} aria-labelledby={title} className="study-board problem-bank"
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
      {!problem && solver?.exam && <button data-guide="bank-exam" type="button" className="study-open" onClick={() => { close(); solver.exam!.show(); }}>모의시험</button>}
      <HelpButton window="bank" />
      <button className="grid w-11 place-items-center" type="button" aria-label="문제은행 닫기" onClick={close}><X size={18} /></button>
    </header>
    {problem && <div className="study-body scroll-pane" key={problem.id}>
      <ProblemDetail problem={problem} />
      {solver?.exam?.locked(problem.id) ? <section><p>지금 치르는 모의시험에 나온 문제입니다. 채점이 끝나면 풀이, 힌트와 해설을 쓸 수 있습니다.</p></section> : <>
      {solver && <ProblemSolve problem={problem} solver={solver} language={language} setLanguage={setLanguage} done={close} />}
      {solver && <ProblemHints problem={problem} language={language} hints={solver.hints} onOpened={close} />}</>}
      <div data-guide="work-move" className="flex justify-between gap-2 pt-3">
        <button type="button" className="px-3" disabled={position <= 0} onClick={() => setProblem(matches[position-1])}>이전 문제</button>
        <button type="button" className="study-action px-3" disabled={position >= matches.length-1}
          onClick={() => setProblem(matches[position+1])}>다음 문제</button>
      </div>
    </div>}
    <div className="study-content" hidden={!!problem}>
      <div data-guide="bank-sets" className="bank-sets" role="group" aria-label="문제 묶음">
        <button type="button" aria-pressed={!topicId} onClick={() => chooseTopic()}>대표 문제</button>
        <button type="button" aria-pressed={!!topicId} onClick={() => chooseTopic(lastTopic)}>주제별 문제</button>
        {solver?.own && <button type="button" aria-pressed={false} onClick={() => { close(); solver.own!.show(); }}>내 문제</button>}
      </div>
      <div data-guide="bank-level" className="study-filters" role="group" aria-label="문제 난이도">
        {[undefined, ...levels].map(value =>
          <button key={value ?? 'all'} type="button" aria-pressed={level === value}
            onClick={() => setLevel(value)}>{value ?? '전체'}</button>)}
      </div>
      {topicId ? <div className="bank-tools">
        <select data-guide="bank-topic" aria-label="문제 주제" className="flex-1" value={topicId} onChange={e => chooseTopic(e.target.value)}>
          {Object.keys(topicPacks).map(id => <option key={id} value={id}>{getLearningTopicById(id)!.title}</option>)}
        </select>
      </div> : <div data-guide="bank-find" className="bank-tools">
        <select aria-label="문제 개념" value={concept ?? ''} onChange={e => setConcept(e.target.value as Concept || undefined)}>
          <option value="">모든 개념</option>
          {concepts.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
        <label className="study-search"><Search size={16} aria-hidden />
          <input type="search" aria-label="문제 검색" placeholder="제목, 번호, 키워드" value={query}
            onChange={e => setQuery(e.target.value)} />
        </label>
      </div>}
      <div className="bank-count flex items-center justify-between">
        <strong role="status">{topicId ? byTopic.list?.length ?? topicPacks[topicId].count : problemBank.length}문제 중 {matches.length}개</strong>
        <button data-guide="bank-reset" type="button" className="px-2 text-[var(--learning-focus)]"
          onClick={() => { setLevel(undefined); setConcept(undefined); setQuery(''); }}>검색 조건 초기화</button>
      </div>
      <div className="study-body scroll-pane" ref={list}>
        {matches.length ? <ul aria-label="문제 목록" className="bank-grid">
          {matches.map(item => <li key={item.id}>
            <button data-guide="bank-row" className="bank-row" type="button"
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
        </ul> : topicId && !byTopic.list ? <section className="space-y-2">
          {byTopic.failed ? <><p role="alert">문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p>
            <button type="button" className="study-action px-3" onClick={byTopic.retry}>문제 다시 불러오기</button></> : <p role="status">문제를 불러오는 중…</p>}
        </section> : <section className="space-y-1">
          <h3>조건에 맞는 문제가 없습니다.</h3><p>검색어를 줄이거나 다른 개념과 난이도를 선택하세요.</p>
        </section>}
      </div>
    </div>
  </dialog>;
}
