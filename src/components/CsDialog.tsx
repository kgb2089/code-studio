import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Circle, CircleX, Search } from 'lucide-react';
import { csStages, csSubjects, csTopicOf, csTopics, loadCs, loadedCs, nextCs, subjectOf } from '../learning/cs/subjects';
import { askedFrom, askedTo, byWeight, sortNames, type TopicSort } from '../learning/examScope';
import { formNames, type CsContent, type CsSubject, type CsTopic } from '../learning/cs/types';
import { markRead, solvedIn, toReview, visitTopic, type GrammarBook } from '../learning/grammar/records';
import { CsGrid, CsQuestionView, type CsDraft } from './CsQuestion';
import { ScopeNote, ScopeTag } from './ExamScope';
import { Prose } from './GrammarQuestion';
import { HelpButton } from './HelpButton';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import './sql.css';
import './cs.css';

/** 직접 해 보기는 과목마다 따로 불러온다. 정보교과교육론처럼 여기에 없는 과목은 설명과 문제만 있다. */
const simOf = (load: () => Promise<{ csSims: Record<string, ComponentType> }>) => lazy(() => load().then(({ csSims }) => ({ default: ({ topicId }: { topicId: string }) => { const Found = csSims[topicId]; return Found ? <Found /> : <p>이 주제에는 직접 해 보기가 없습니다.</p>; } }),
  () => ({ default: () => <p role="alert" className="exam-alert">화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요.</p> })));
const sims: Record<string, ReturnType<typeof simOf>> = { OS: simOf(() => import('./CsSims')), CA: simOf(() => import('./CsArch')), NW: simOf(() => import('./CsNet')), DB: simOf(() => import('./CsData')), AI: simOf(() => import('./CsAi')), SE: simOf(() => import('./CsSoftware')), DM: simOf(() => import('./CsDiscrete')), IE: simOf(() => import('./CsEthics')), PL: simOf(() => import('./CsLanguage')), SP: simOf(() => import('./CsSystem')) };
type Tab = 'read' | 'try' | 'ask';
/** 주제도 과목도 없으면 첫 화면이다. */
export interface CsView { /** 카드로 고른 과목 */ subjectId?: string; /** 다시 풀 문제를 모아 보는 화면 */ again?: boolean; /** 주제를 놓는 차례 */ sort?: TopicSort; topicId?: string; questionId?: string; /** 마지막에 연 주제. 구경만 하면 저장하지 않아 따로 기억한다. */ seen?: string; tab: Tab }
/** 코딩에 다녀와도 이어지게 앱이 기억하고 저장하지 않는다. */
export interface CsMemory { view: CsView; drafts: Map<string, CsDraft> }
interface Props {
  memory: { current: CsMemory | undefined };
  book?: GrammarBook;
  setBook?(change: (old: GrammarBook | undefined) => GrammarBook | undefined): void;
  /** 주제 목록과 내용을 나란히 놓을 만큼 넓은가 */
  wide?: boolean;
  openSql?(): void;
  /** 오늘의 복습. 남은 문제가 있을 때만 알린다. */
  today?: { left: number; open(): void };
  openWeek?(): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const Mark = ({ state }: { state: 'right' | 'wrong' | 'new' }) => state === 'right' ? <CheckCircle2 size={18} className="sql-right" aria-label="맞힘" /> : state === 'wrong' ? <CircleX size={18} className="sql-wrong" aria-label="다시 풀 문제" /> : <Circle size={18} aria-label="안 풂" />;

function useContent(topicId: string | undefined) {
  const [, arrive] = useState(0), [failed, setFailed] = useState(false), [turn, setTurn] = useState(0), content = topicId ? loadedCs(topicId) : undefined;
  useEffect(() => {
    setFailed(false);
    if (!topicId || loadedCs(topicId)) return;
    let current = true;
    loadCs(topicId).then(() => { if (current) arrive(n => n + 1); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [topicId, turn]);
  return { content, failed, retry: () => setTurn(n => n + 1) };
}

function Lesson({ topic, content, read, then, start }: { topic: CsTopic; content: CsContent; read: boolean; /** 읽고 나서 할 일. 직접 해 보기가 없는 과목은 바로 문제로 간다. */ then: string; start(): void }) {
  return <><p className="cs-text">{topic.summary}</p><div data-guide="cs-scope"><ScopeNote topicId={topic.id} /></div>
    {content.parts.map((part, i) => <section key={part.title} className="exam-stack"><h3>{i + 1}. {part.title}</h3>{part.text.map(line => <p key={line} className="cs-text"><Prose text={line} /></p>)}
      {part.list && <ul className="cs-list">{part.list.map(line => <li key={line}><Prose text={line} /></li>)}</ul>}{part.code && <pre className="sql-code">{part.code}</pre>}{part.table && <CsGrid grid={part.table} />}</section>)}
    <section className="exam-stack"><h3>시험에 나오는 말</h3><dl className="cs-terms">{content.terms.map(([term, meaning]) => <div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl></section>
    <section className="exam-stack"><h3>자주 하는 오해</h3>{content.mistakes.map(({ wrong, why }) => <div key={wrong} className="cs-wrong"><p><CircleX size={16} aria-hidden /><span>{wrong}</span></p><p className="cs-text"><Prose text={why} /></p></div>)}</section>
    <button type="button" className={main} onClick={start}>{read ? then : `다 읽었습니다. ${then}`}</button></>;
}

/** 주제 목록. 앞의 번호는 어떻게 늘어놓아도 배우는 차례다. */
function Topics({ label, topics, book, open, from }: { label: string; topics: readonly CsTopic[]; book?: GrammarBook; open(id: string): void; from?: boolean }) {
  return <ul data-guide="cs-topic" data-line={from || undefined} className="exam-list cs-topics" aria-label={label}>{topics.map(item => { const subject = subjectOf(item.id)!, count = solvedIn(book, item.id); return <li key={item.id}><button type="button" className="exam-line sql-line" onClick={() => open(item.id)}><Mark state={count >= item.count ? 'right' : 'new'} />
    <span><b>{from ? '' : `${subject.topics.indexOf(item) + 1}. `}{item.title} <ScopeTag topicId={item.id} /></b><small>{from ? `${subject.title} ${subject.topics.indexOf(item) + 1}번째 · ` : ''}{item.summary}</small></span><small>{book?.read[item.id] ? '읽음 · ' : ''}{count}/{item.count}</small><ChevronRight size={16} aria-hidden /></button></li>; })}</ul>;
}

const total = (topics: readonly CsTopic[]) => topics.reduce((sum, item) => sum + item.count, 0), solved = (topics: readonly CsTopic[], book?: GrammarBook) => topics.reduce((sum, item) => sum + solvedIn(book, item.id), 0);
const placeOf = (topic: CsTopic) => { const subject = subjectOf(topic.id)!; return `${subject.title} ${subject.topics.indexOf(topic) + 1}번째`; };
/** 지난번에 보던 주제. 첫 문제를 풀기 전에 연 주제는 기록에 없으므로 마지막에 푼 문제에서 찾는다. */
const lastOf = (book?: GrammarBook) => book?.last ?? csTopicOf(Object.entries(book?.answers ?? {}).sort(([, a], [, b]) => b.at - a.at)[0]?.[0] ?? '')?.id;
/** 다 푼 주제를 건너뛰고 이어서 할 곳 */
const resumeIn = (topics: readonly CsTopic[], book?: GrammarBook) => topics.find(item => item.id === lastOf(book) && solvedIn(book, item.id) < item.count) ?? topics.find(item => solvedIn(book, item.id) < item.count) ?? topics[0];

function Score({ topics, book }: { topics: readonly CsTopic[]; book?: GrammarBook }) {
  const all = total(topics), done = solved(topics, book);
  return <div data-guide="cs-score" className="cs-score"><b>맞힌 문제 {done} / {all}</b><progress max={all} value={done} aria-label="맞힌 문제" /></div>;
}
function SortPick({ sort, pick }: { sort: TopicSort; pick(sort: TopicSort): void }) {
  return <div data-guide="cs-sort" className="study-filters cs-sort" role="group" aria-label="보는 차례">{(Object.keys(sortNames) as TopicSort[]).map(id => <button key={id} type="button" aria-pressed={sort === id} onClick={() => pick(id)}>{sortNames[id]}</button>)}</div>;
}
const SortNote = () => <p className="exam-note">별이 많은 주제, 옛 기출, 범위의 차례입니다. 별은 {askedFrom}~{askedTo}학년도 기출로 이 앱이 매긴 어림입니다.</p>;

/** 첫 화면의 과목 카드. 이름만 읽어도 고를 수 있게 하고 진도는 설명으로 붙인다. */
function Card({ subject, no, book, last, open }: { subject: CsSubject; no: number; book?: GrammarBook; /** 마지막에 연 주제 */ last?: string; open(): void }) {
  const id = useId(), all = total(subject.topics), done = solved(subject.topics, book), state = done === all ? 'done' : done || subject.topics.some(topic => book?.read[topic.id] || topic.id === last) ? 'now' : 'new';
  return <button type="button" className="cs-card" data-state={state} aria-label={subject.title} aria-describedby={id} onClick={open}>
    <span className="cs-card-top"><i aria-hidden>{no}</i><b>{subject.title}</b>{state !== 'new' && <em>{state === 'done' ? '끝냄' : '배우는 중'}</em>}</span>
    <span id={id} className="cs-card-low"><progress max={all} value={done} aria-hidden /><small>{subject.topics.length}주제 · 문제 {done}/{all}</small></span></button>;
}

/** 용어는 주제의 내용 안에 있어 처음 찾을 때 모두 불러온다. */
function useTerms(on: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!on || ready) return;
    let current = true;
    void Promise.allSettled(csTopics.map(topic => loadCs(topic.id))).then(() => { if (current) setReady(true); });
    return () => { current = false; };
  }, [on, ready]);
  return ready;
}
const mostTerms = 40;
function Found({ word, book, open }: { word: string; book?: GrammarBook; open(id: string): void }) {
  const ready = useTerms(true), has = (text: string) => text.toLowerCase().includes(word), topics = csTopics.filter(topic => has(topic.title) || has(topic.summary));
  const terms = csTopics.flatMap(topic => (loadedCs(topic.id)?.terms ?? []).filter(([term]) => has(term)).map(([term, meaning]) => ({ topic, term, meaning })));
  return <>
    <p role="status" className="exam-note">{ready || topics.length + terms.length ? `주제 ${topics.length}개, 용어 ${terms.length}개를 찾았습니다.${terms.length > mostTerms ? ` 용어는 ${mostTerms}개만 보여 줍니다.` : ''}` : '찾는 중…'}</p>
    {topics.length > 0 && <Topics label="찾은 주제" topics={topics} book={book} open={open} from />}
    {terms.length > 0 && <ul className="exam-list cs-topics" aria-label="찾은 용어">{terms.slice(0, mostTerms).map(({ topic, term, meaning }) => <li key={topic.id + term}><button type="button" className="exam-line sql-line" onClick={() => open(topic.id)}><span><b>{term}</b><small>{meaning}</small><small>{placeOf(topic)} · {topic.title}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>}</>;
}

/** 이론 공간. 창이 아니라 화면 전체를 쓰며 편집기가 없다. */
export function CsDialog({ memory, book, setBook, wide = false, openSql, today, openWeek }: Props) {
  const body = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null), first = useRef(true);
  const [view, setView] = useState<CsView>(() => (memory.current ??= { view: { tab: 'read' }, drafts: new Map() }).view), drafts = memory.current!.drafts, [query, setQuery] = useState('');
  memory.current!.view = view;
  const sort = view.sort ?? 'order', topic = csTopics.find(item => item.id === view.topicId), subject = topic ? subjectOf(topic.id)! : csSubjects.find(item => item.id === view.subjectId), Sim = topic && sims[subject!.id];
  const { content, failed, retry } = useContent(topic?.id), at = content?.questions.findIndex(item => item.id === view.questionId) ?? -1, question = content?.questions[at], word = query.trim().toLowerCase();
  const go = (next: Partial<CsView>) => setView(old => ({ ...old, ...next }));
  const open = (id: string, more: Partial<CsView> = {}) => { setBook?.(old => visitTopic(old, id)); go({ again: false, seen: id, topicId: id, questionId: undefined, tab: 'read', ...more }); };
  const home = () => go({ subjectId: undefined, again: false, topicId: undefined, questionId: undefined }), back = () => question ? go({ questionId: undefined }) : topic ? go({ topicId: undefined, questionId: undefined }) : home();
  // 넓은 화면에서는 목록이 왼쪽에 있으므로 과목을 고르면 이어서 할 주제를 바로 연다.
  const enter = (picked: CsSubject) => wide ? open(resumeIn(picked.topics, book).id, { subjectId: picked.id }) : go({ subjectId: picked.id });
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = body.current.parentElement!.scrollTop = 0;
    if (first.current) { first.current = false; return; }
    // 누른 단추가 사라지면 키보드로 이어 갈 자리를 잃는다.
    if (document.activeElement === document.body) title.current?.focus({ preventScroll: true });
  }, [view.subjectId, view.again, view.topicId, view.questionId, view.tab]);
  const state = (id: string) => book?.answers[id]?.last === 'wrong' ? 'wrong' : book?.answers[id]?.solvedAt ? 'right' : 'new';
  const review = toReview(book).filter(id => { const found = csTopicOf(id); return found && Number(id.slice(-2)) <= found.count; });
  const lined = (item: CsSubject) => sort === 'weight' ? byWeight(item.topics) : item.topics, next = topic && nextCs(topic.id), leap = next && subjectOf(next.id) !== subject;
  const sqlButton = openSql && <button data-guide="cs-sql" type="button" className="cs-extra" onClick={openSql}><b>SQL 실습</b><small>데이터베이스를 배우며 바로 써 보기</small></button>;
  // 정보윤리와 저작권은 교과교육에서 다시 만들지 않고 이미 있는 과목으로 보낸다.
  const ethics = csSubjects.find(item => item.id === 'IE')!, ethicsButton = <button data-guide="cs-ethics" type="button" className="cs-extra" onClick={() => enter(ethics)}><b>{ethics.title}</b><small>정보윤리와 저작권은 이 과목에서 배우기</small></button>;
  const beside = (item: CsSubject) => item.id === 'DB' ? sqlButton : item.id === 'ED' ? ethicsButton : undefined;
  const onward = next && <button data-guide="cs-next" type="button" className="cs-next" onClick={() => open(next.id, view.subjectId ? { subjectId: subjectOf(next.id)!.id } : {})}><span><small>{leap ? '다음 과목' : '다음에 배울 것'}</small><b>{leap ? `${subjectOf(next.id)!.title} · 1. ` : `${subject!.topics.indexOf(topic) + 2}. `}{next.title}</b></span><ArrowRight size={19} aria-hidden /></button>;

  const helper = <HelpButton window="cs" />;
  let page;
  if (topic) page = failed ? <section role="alert" className="exam-stack"><p>내용을 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p><button type="button" className={plain} onClick={retry}>다시 불러오기</button></section>
    : !content ? <p role="status">내용을 불러오는 중…</p>
    : question ? <><CsQuestionView key={question.id} question={question} book={book} setBook={setBook} drafts={drafts} next={at + 1 < content.questions.length ? () => go({ questionId: content.questions[at + 1].id }) : undefined} />{at + 1 === content.questions.length && onward}</>
    : <>
      {view.tab === 'read' && <Lesson topic={topic} content={content} read={!!book?.read[topic.id]} then={Sim ? '직접 해 보기' : '문제 풀기'} start={() => { setBook?.(old => visitTopic(markRead(old, topic.id), topic.id)); go({ tab: Sim ? 'try' : 'ask' }); }} />}
      {view.tab === 'try' && Sim && <Suspense fallback={<p role="status">화면을 불러오는 중…</p>}><Sim topicId={topic.id} /></Suspense>}
      {view.tab === 'ask' && <ul data-guide="cs-list" className="exam-list" aria-label="문제">{content.questions.map((item, i) => <li key={item.id}><button type="button" className="exam-line sql-line" onClick={() => go({ questionId: item.id })}><Mark state={state(item.id)} />
        <span><b>{i + 1}. {item.title}</b><small>{item.level} · {formNames[item.form]}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>}
      {onward}</>;
  else if (view.again) page = <div className="exam-stack">{review.length ? <p className="cs-text">마지막에 틀린 문제입니다. 맞히면 여기에서 빠집니다.</p> : <p className="cs-text">다시 풀 문제가 없습니다.</p>}
    {csSubjects.map(item => { const mine = review.filter(id => subjectOf(id) === item); return mine.length > 0 && <section key={item.id} className="exam-stack"><h3>{item.title}</h3><div className="exam-row">{mine.map(id => { const found = csTopicOf(id)!; return <button key={id} type="button" className={plain} onClick={() => open(found.id, { tab: 'ask', questionId: id })}>{found.title} {Number(id.slice(-2))}번</button>; })}</div></section>; })}</div>;
  else if (subject) page = <><p className="cs-text">{subject.summary}</p><Score topics={subject.topics} book={book} /><SortPick sort={sort} pick={sort => go({ sort })} />{sort === 'weight' && <SortNote />}<Topics label={`${subject.title} 주제`} topics={lined(subject)} book={book} open={open} />{beside(subject)}</>;
  else {
    const last = csTopics.find(item => item.id === (lastOf(book) ?? view.seen)), done = last && solvedIn(book, last.id) >= last.count, go1 = last ? done ? nextCs(last.id) ?? last : last : csTopics[0];
    page = <>
      <section data-guide="cs-resume" className="cs-resume"><div><p>{!last ? '처음부터 배우기' : done && go1 !== last ? '다음에 배울 것' : '이어서 배우기'} · {placeOf(go1)}</p><h2 ref={title} tabIndex={-1}>{go1.title}</h2></div>
        {!!today?.left && <button type="button" className="cs-today" onClick={today.open}>오늘의 복습 {today.left}문제</button>}<button type="button" aria-label={`${go1.title} 열기`} onClick={() => open(go1.id, { subjectId: wide ? subjectOf(go1.id)!.id : undefined })}>열기</button></section>
      <div className="cs-tools"><label data-guide="cs-search" className="cs-search"><Search size={17} aria-hidden /><input type="search" aria-label="주제나 용어 찾기" placeholder="주제나 용어 찾기" value={query} onChange={event => setQuery(event.target.value)} maxLength={40} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" /></label>
        <SortPick sort={sort} pick={sort => { setQuery(''); go({ sort }); }} />{helper}</div>
      {word ? <Found word={word} book={book} open={open} /> : sort === 'weight' ? <><SortNote /><Topics label="모든 과목 주제" topics={byWeight(csTopics)} book={book} open={open} from /></>
        : <div data-guide="cs-subject" className="cs-stages">{csStages.map((stage, i) => <section key={stage.title} aria-label={stage.title}><h3>{stage.title} <small>{stage.about}</small></h3>
          {stage.subjects.map(item => <Card key={item.id} subject={item} no={csSubjects.indexOf(item) + 1} book={book} last={lastOf(book) ?? view.seen} open={() => enter(item)} />)}
          {i === 1 && sqlButton}{i === 2 && review.length > 0 && <button data-guide="cs-again" type="button" className="cs-extra" onClick={() => go({ again: true })}><b>다시 풀 문제 {review.length}개</b><small>이론에서 틀렸던 문제만 모아 보기</small></button>}</section>)}</div>}
      {!word && openWeek && <button data-guide="cs-week" type="button" className="cs-extra" onClick={openWeek}><b>주간 학습 보고서</b><small>한 주에 푼 것과 많이 틀린 주제 모아 보기</small></button>}</>;
  }
  const place = topic ? topic.title : view.again ? '다시 풀 문제' : subject?.title, side = wide && topic && subject;

  return <div data-guide-zone="cs" role="region" aria-label="이론" className="study-board own-board cs-board cs-space">
    {side && <nav aria-label={`${side.title}의 주제`} className="cs-nav"><button data-guide="cs-home" type="button" className="cs-home" onClick={home}><ArrowLeft size={17} aria-hidden />모든 과목</button>
      <h3>{side.title} <small>{side.topics.length}주제</small></h3><Score topics={side.topics} book={book} /><SortPick sort={sort} pick={sort => go({ sort })} />
      <ul data-guide="cs-topic" className="scroll-pane" aria-label={`${side.title} 주제`}>{lined(side).map(item => { const count = solvedIn(book, item.id); return <li key={item.id}><button type="button" aria-current={item === topic || undefined} onClick={() => open(item.id, { subjectId: side.id })}>
        <i>{side.topics.indexOf(item) + 1}</i><span>{item.title} <ScopeTag topicId={item.id} /></span>{(count > 0 || book?.read[item.id]) && <small data-done={count >= item.count || undefined}>{count}/{item.count}</small>}</button></li>; })}{beside(side) && <li>{beside(side)}</li>}</ul></nav>}
    <div className="cs-main">
      {place && <header className="flex items-center gap-2">{(!side || question) && <button data-guide={side ? undefined : 'cs-home'} type="button" className="flex shrink-0 items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />{question ? '문제' : topic ? '목록' : '모든 과목'}</button>}
        <h2 ref={title} tabIndex={-1} className="min-w-0 flex-1 font-bold leading-tight">{place}{topic && !side && <small> {subject!.title}</small>}</h2>
        {question && <span className="shrink-0">{at + 1} / {content!.questions.length}</span>}
        {helper}</header>}
      {topic && content && !question && <div data-guide="cs-view" className="study-filters" role="group" aria-label="학습 방법">{([['read', '쉬운 설명'], ['try', '직접 해 보기'], ['ask', `문제 ${solvedIn(book, topic.id)}/${topic.count}`]] as const).filter(([tab]) => Sim || tab !== 'try').map(([tab, name]) => <button key={tab} type="button" aria-pressed={view.tab === tab} onClick={() => go({ tab })}>{name}</button>)}</div>}
      <div className="study-body scroll-pane exam-body" data-home={!place || undefined} ref={body}>{page}</div>
    </div>
  </div>;
}
