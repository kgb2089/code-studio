import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowLeft, CheckCircle2, ChevronRight, Circle, CircleX, Cpu, X } from 'lucide-react';
import { csSubjects, csTopicOf, csTopics, loadCs, loadedCs, subjectOf } from '../learning/cs/subjects';
import { byWeight, isAsked } from '../learning/examScope';
import { formNames, type CsContent, type CsTopic } from '../learning/cs/types';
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

/** 직접 해 보기는 과목마다 따로 불러온다. */
const simOf = (load: () => Promise<{ csSims: Record<string, ComponentType> }>) => lazy(() => load().then(({ csSims }) => ({ default: ({ topicId }: { topicId: string }) => { const Found = csSims[topicId]; return Found ? <Found /> : <p>이 주제에는 직접 해 보기가 없습니다.</p>; } }),
  () => ({ default: () => <p role="alert" className="exam-alert">화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요.</p> })));
const sims: Record<string, ReturnType<typeof simOf>> = { OS: simOf(() => import('./CsSims')), CA: simOf(() => import('./CsArch')), NW: simOf(() => import('./CsNet')), DB: simOf(() => import('./CsData')), AI: simOf(() => import('./CsAi')), SE: simOf(() => import('./CsSoftware')), DM: simOf(() => import('./CsDiscrete')), IE: simOf(() => import('./CsEthics')), PL: simOf(() => import('./CsLanguage')), SP: simOf(() => import('./CsSystem')) };
type Tab = 'read' | 'try' | 'ask';
export interface CsView { /** 목록에서 고른 과목 */ subjectId?: string; /** 임용 기출이 있는 주제만 본다. */ askedOnly?: boolean; topicId?: string; questionId?: string; tab: Tab }
/** 닫았다가 다시 열어도 이어지게 앱이 기억하고 저장하지 않는다. */
export interface CsMemory { view: CsView; drafts: Map<string, CsDraft> }
interface Props {
  close(): void;
  memory: { current: CsMemory | undefined };
  book?: GrammarBook;
  setBook?(change: (old: GrammarBook | undefined) => GrammarBook | undefined): void;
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

function Lesson({ topic, content, read, start }: { topic: CsTopic; content: CsContent; read: boolean; start(): void }) {
  return <><p className="cs-text">{topic.summary}</p><div data-guide="cs-scope"><ScopeNote topicId={topic.id} /></div>
    {content.parts.map((part, i) => <section key={part.title} className="exam-stack"><h3>{i + 1}. {part.title}</h3>{part.text.map(line => <p key={line} className="cs-text"><Prose text={line} /></p>)}
      {part.list && <ul className="cs-list">{part.list.map(line => <li key={line}><Prose text={line} /></li>)}</ul>}{part.code && <pre className="sql-code">{part.code}</pre>}{part.table && <CsGrid grid={part.table} />}</section>)}
    <section className="exam-stack"><h3>시험에 나오는 말</h3><dl className="cs-terms">{content.terms.map(([term, meaning]) => <div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl></section>
    <section className="exam-stack"><h3>자주 하는 오해</h3>{content.mistakes.map(({ wrong, why }) => <div key={wrong} className="cs-wrong"><p><CircleX size={16} aria-hidden /><span>{wrong}</span></p><p className="cs-text"><Prose text={why} /></p></div>)}</section>
    <button type="button" className={main} onClick={start}>{read ? '직접 해 보기' : '다 읽었습니다. 직접 해 보기'}</button></>;
}

export function CsDialog({ close, memory, book, setBook }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), title = useId();
  const [view, setView] = useState<CsView>(() => (memory.current ??= { view: { tab: 'read' }, drafts: new Map() }).view), drafts = memory.current!.drafts;
  memory.current!.view = view;
  const subject = csSubjects.find(item => item.id === view.subjectId) ?? subjectOf(book?.last ?? '') ?? csSubjects[0], Sim = view.topicId ? sims[subjectOf(view.topicId)?.id ?? ''] : undefined;
  const topic = csTopics.find(item => item.id === view.topicId), { content, failed, retry } = useContent(topic?.id), at = content?.questions.findIndex(item => item.id === view.questionId) ?? -1, question = content?.questions[at];
  const go = (next: Partial<CsView>) => setView(old => ({ ...old, ...next }));
  const open = (id: string, more: Partial<CsView> = {}) => { setBook?.(old => visitTopic(old, id)); go({ subjectId: subjectOf(id)?.id, topicId: id, questionId: undefined, tab: 'read', ...more }); };
  const back = () => question ? go({ questionId: undefined }) : go({ topicId: undefined, questionId: undefined }), dismiss = () => topic ? back() : close();
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; }, [view.subjectId, view.topicId, view.questionId, view.tab]);
  const state = (id: string) => book?.answers[id]?.last === 'wrong' ? 'wrong' : book?.answers[id]?.solvedAt ? 'right' : 'new';
  const review = toReview(book).filter(id => { const found = csTopicOf(id); return found && Number(id.slice(-2)) <= found.count; });

  let page;
  if (topic && failed) page = <section role="alert" className="exam-stack"><p>내용을 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p><button type="button" className={plain} onClick={retry}>다시 불러오기</button></section>;
  else if (topic && !content) page = <p role="status">내용을 불러오는 중…</p>;
  else if (topic && content && question) page = <CsQuestionView key={question.id} question={question} book={book} setBook={setBook} drafts={drafts} next={at + 1 < content.questions.length ? () => go({ questionId: content.questions[at + 1].id }) : undefined} />;
  else if (topic && content) page = <>
    {view.tab === 'read' && <Lesson topic={topic} content={content} read={!!book?.read[topic.id]} start={() => { setBook?.(old => visitTopic(markRead(old, topic.id), topic.id)); go({ tab: 'try' }); }} />}
    {view.tab === 'try' && Sim && <Suspense fallback={<p role="status">화면을 불러오는 중…</p>}><Sim topicId={topic.id} /></Suspense>}
    {view.tab === 'ask' && <ul data-guide="cs-list" className="exam-list" aria-label="문제">{content.questions.map((item, i) => <li key={item.id}><button type="button" className="exam-line sql-line" onClick={() => go({ questionId: item.id })}><Mark state={state(item.id)} />
      <span><b>{i + 1}. {item.title}</b><small>{item.level} · {formNames[item.form]}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>}</>;
  else { const total = subject.topics.reduce((sum, item) => sum + item.count, 0), done = subject.topics.reduce((sum, item) => sum + solvedIn(book, item.id), 0); page = <>
    <section data-guide="cs-score" className="exam-stack"><p className="cs-text">쉬운 설명을 읽고, 그림을 직접 움직여 보고, 시험 문제로 확인합니다.</p><b>맞힌 문제 {done} / {total}</b><progress max={total} value={done} aria-label="맞힌 문제" /></section>
    {review.length > 0 && <section data-guide="cs-again" className="exam-stack"><h3>다시 풀 문제 {review.length}개</h3><div className="exam-row">{review.slice(0, 12).map(id => { const found = csTopicOf(id)!; return <button key={id} type="button" className={plain} onClick={() => open(found.id, { tab: 'ask', questionId: id })}>{found.title} {Number(id.slice(-2))}번</button>; })}</div></section>}
    <section className="exam-stack"><h3>{subject.title}</h3><p className="exam-note">{subject.summary}</p>
      <div className="exam-row"><button data-guide="cs-asked" type="button" className={plain} aria-pressed={!!view.askedOnly} onClick={() => go({ askedOnly: !view.askedOnly })}>임용 기출이 있는 주제만</button></div>{view.askedOnly && <p className="exam-note">중요도가 높은 주제부터 보입니다.</p>}
      <ul data-guide="cs-topic" className="exam-list cs-topics" aria-label={`${subject.title} 주제`}>{(view.askedOnly ? byWeight(subject.topics.filter(item => isAsked(item.id))) : subject.topics).map(item => { const i = subject.topics.indexOf(item), count = solvedIn(book, item.id); return <li key={item.id}><button type="button" className="exam-line sql-line" onClick={() => open(item.id)}><Mark state={count >= item.count ? 'right' : 'new'} />
        <span><b>{i + 1}. {item.title} <ScopeTag topicId={item.id} /></b><small>{item.summary}</small></span><small>{book?.read[item.id] ? '읽음 · ' : ''}{count}/{item.count}</small><ChevronRight size={16} aria-hidden /></button></li>; })}</ul></section></>; }

  return <dialog data-guide-zone="cs" ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board cs-board" onCancel={event => { event.preventDefault(); dismiss(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{topic ? <button type="button" className="flex shrink-0 items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />{question ? '문제' : '목록'}</button> : <Cpu size={19} aria-hidden />}
      <h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">{topic ? topic.title : 'CS 이론'}{topic && <small> {subjectOf(topic.id)?.title}</small>}</h2>
      {question && <span className="shrink-0">{at + 1} / {content!.questions.length}</span>}
      <HelpButton window="cs" />
      <button className="grid w-11 shrink-0 place-items-center" type="button" aria-label="CS 이론 닫기" onClick={close}><X size={18} /></button></header>
    {topic && content && !question && <div data-guide="cs-view" className="study-filters" role="group" aria-label="학습 방법">{([['read', '쉬운 설명'], ['try', '직접 해 보기'], ['ask', `문제 ${solvedIn(book, topic.id)}/${topic.count}`]] as const).map(([tab, name]) => <button key={tab} type="button" aria-pressed={view.tab === tab} onClick={() => go({ tab })}>{name}</button>)}</div>}
    {!topic && <div data-guide="cs-subject" className="study-filters" role="group" aria-label="과목">{csSubjects.map(item => <button key={item.id} type="button" aria-pressed={item.id === subject.id} onClick={() => go({ subjectId: item.id })}>{item.title}</button>)}</div>}
    <div className="study-body scroll-pane exam-body" ref={body}>{page}</div>
  </dialog>;
}
