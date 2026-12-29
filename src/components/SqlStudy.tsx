import { Fragment, useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, ChevronRight, Circle, CircleX, X } from 'lucide-react';
import { markRead, recordAnswer, solvedIn, toReview, visitTopic, type GrammarBook } from '../learning/grammar/records';
import { gradeSql, type SqlVerdict } from '../sql/check';
import type { TableInfo } from '../sql/runner';
import { sampleOf, type Sample } from '../sql/samples';
import { sqlTopicOf, sqlTopics } from '../sql/topics';
import { aroundBlanks, blanksOf, fillSql, solved, sqlForms, type SqlQuestion, type SqlTopic } from '../sql/topics/types';
import { Prose } from './GrammarQuestion';
import { useAnswered } from './useToday';
import { engineBusy, engineFailed, main, plain, SqlTable, SqlTables, SqlText, SqlTry, typing, useSql, type SqlTools } from './SqlViews';

/** 화면을 옮겨도 쓰던 답을 남긴다. 저장하지 않는다. */
export interface SqlDraft { answers: string[]; verdict?: SqlVerdict; shown?: boolean; missed?: number }
export interface StudyView { topicId?: string; questionId?: string; tab: 'lesson' | 'questions' }
interface Props {
  view: StudyView;
  go(next: Partial<StudyView>): void;
  book?: GrammarBook;
  setBook?(change: (old: GrammarBook | undefined) => GrammarBook | undefined): void;
  drafts: Map<string, SqlDraft>;
  tools: SqlTools;
  tablesOf(id: Sample['id']): TableInfo[] | undefined;
  /** 질의를 실습 화면으로 가져간다. */
  carry(db: Sample['id'], sql: string): void;
}

export function SqlQuestionView({ question, book, setBook, drafts, tools, tablesOf, carry, next }: Pick<Props, 'book' | 'setBook' | 'drafts' | 'tools' | 'tablesOf'> & Partial<Pick<Props, 'carry'>> & { question: SqlQuestion; next?: () => void }) {
  const sample = sampleOf(question.db)!, blanks = question.form === 'blank' ? blanksOf(question.sql).length : 1;
  const [draft, setDraft] = useState<SqlDraft>(() => drafts.get(question.id) ?? { answers: Array.from({ length: blanks }, () => question.form === 'fix' ? question.starter! : '') });
  const [checking, setChecking] = useState(false), [message, setMessage] = useState(''), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const { answers, verdict, shown } = draft, done = shown || !!verdict?.right;
  const save = (value: SqlDraft) => { drafts.set(question.id, value); if (alive.current) setDraft(value); };
  const edit = (value: string, at = 0) => save({ ...draft, answers: answers.map((old, i) => i === at ? value : old), verdict: undefined });
  const mine = question.form === 'blank' ? fillSql(question.sql, answers) : answers[0], ready = answers.every(answer => answer.trim());
  const trial = useSql(tools), answered = useAnswered();
  async function submit() {
    if (checking || done || !ready) return;
    setChecking(true); setMessage(''); trial.clear();
    try {
      const result = await gradeSql(tools.run, question, mine);
      if (!result) { if (alive.current && tools.busy) setMessage(engineBusy); return; }
      // 답을 본 뒤에 맞힌 것은 세지 않는다.
      setBook?.(old => recordAnswer(old, question.id, result.right));
      answered('sql:' + question.id, result.right);
      save({ ...draft, verdict: result, missed: (draft.missed ?? 0) + Number(!result.right) });
    } catch { if (alive.current) setMessage(engineFailed); } finally { if (alive.current) setChecking(false); }
  }
  const reset = () => { drafts.delete(question.id); setDraft({ answers: Array.from({ length: blanks }, () => question.form === 'fix' ? question.starter! : '') }); setMessage(''); trial.clear(); };
  const parts = question.form === 'blank' ? aroundBlanks(question.sql) : [], tables = tablesOf(question.db);
  return <article aria-label={question.title} className="exam-stack">
    <section data-guide="sql-ask" className="exam-stack"><p className="exam-note">{question.level} · {sqlForms[question.form]} · {sample.title} 자료{book?.answers[question.id]?.solvedAt ? ' · 맞힌 문제' : ''}</p>
      <h3>{question.title}</h3><p><Prose text={question.ask} /></p>
      <details className="sql-peek"><summary>{sample.title}의 표 보기</summary>{tables ? <SqlTables tables={tables} /> : <p className="exam-note">표를 읽는 중입니다. 다른 실행이 있으면 끝난 뒤에 나옵니다.</p>}</details></section>
    <section className="exam-stack">
      {question.form === 'read' && <><SqlText sql={question.sql} label="읽을 질의" />
        <label className="own-field"><b>결과</b><small>행과 열의 값을 차례대로 적으세요. 값 사이는 빈칸이나 쉼표로 나눕니다.</small><textarea {...typing} rows={2} value={answers[0]} disabled={done || checking} onChange={event => edit(event.target.value)} /></label></>}
      {question.form === 'blank' && <pre className="sql-code" aria-label="빈칸이 있는 질의">{parts.map((part, i) => <Fragment key={i}>{i > 0 && <input type="text" {...typing} aria-label={`빈칸 ${i}`} value={answers[i - 1]} disabled={done || checking} style={{ width: `${Math.max(6, answers[i - 1].length + 3)}ch` }} onChange={event => edit(event.target.value, i - 1)} />}{part}</Fragment>)}</pre>}
      {(question.form === 'fix' || question.form === 'write') && <label className="own-field"><b>{question.form === 'fix' ? '고칠 질의' : '내 질의'}</b><textarea {...typing} className="own-code" rows={6} value={answers[0]} disabled={done || checking} onChange={event => edit(event.target.value)}
        onKeyDown={event => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') { event.preventDefault(); void submit(); } }} /></label>}
      <div className="exam-row">
        {!done && <button data-guide="sql-check" type="button" className={main} disabled={!ready || checking || tools.busy} onClick={() => void submit()}>{checking ? '확인하는 중…' : '확인하기'}</button>}
        {!done && question.form !== 'read' && <button data-guide="sql-dry" type="button" className={plain} disabled={!ready || tools.busy} onClick={() => void trial.execute(sample.script, mine)}>실행해 보기</button>}
        {(checking || trial.working) && tools.stop && <button type="button" className={plain} onClick={tools.stop}>멈추기</button>}
        {!done && (draft.missed ?? 0) > 0 && <button data-guide="sql-give" type="button" className={plain} disabled={checking} onClick={() => save({ ...draft, shown: true })}>정답과 해설 보기</button>}
        {done && <button type="button" className={plain} onClick={reset}>다시 풀기</button>}
        {done && next && <button type="button" className={main} onClick={next}>다음 문제</button>}</div>
      {message && <p role="alert" className="exam-alert">{message}</p>}
      {trial.view}
      {verdict && <div role="status" className="sql-verdict" data-right={verdict.right}><strong>{verdict.right ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}{verdict.note}</strong>
        {verdict.error && <small className="sql-raw">SQLite · {verdict.error}</small>}
        {!verdict.right && !shown && <p><b>힌트</b> · <Prose text={question.hint} /></p>}
        {!verdict.right && verdict.wanted && <div className="sql-pair"><div><b>내 결과</b><SqlTable table={verdict.mine!} label="내 결과" /></div><div><b>바라는 결과</b><SqlTable table={verdict.wanted} label="바라는 결과" /></div></div>}
        {verdict.right && (verdict.mine ?? verdict.wanted) && <SqlTable table={(verdict.mine ?? verdict.wanted)!} label="결과" />}</div>}</section>
    {done && <section className="exam-stack" aria-label="해설"><h3>해설</h3>{question.form !== 'read' && <SqlText sql={solved(question)} label="예시 답" />}<p><Prose text={question.explain} /></p>
      <SqlTry setup={sample.script} sql={solved(question)} tools={tools}>{carry && <button type="button" className={plain} onClick={() => carry(question.db, solved(question))}>실습에서 열기</button>}</SqlTry></section>}
  </article>;
}

const Mark = ({ state }: { state: 'right' | 'wrong' | 'new' }) => state === 'right' ? <CheckCircle2 size={18} className="sql-right" aria-label="맞힘" /> : state === 'wrong' ? <CircleX size={18} className="sql-wrong" aria-label="다시 풀 문제" /> : <Circle size={18} aria-label="안 풂" />;
function Topic({ topic, view, go, book, setBook, tools, carry }: Props & { topic: SqlTopic }) {
  const state = (id: string) => book?.answers[id]?.last === 'wrong' ? 'wrong' : book?.answers[id]?.solvedAt ? 'right' : 'new';
  return <><div data-guide="sql-view" className="exam-row" role="group" aria-label="보기">
    <button type="button" className={plain} aria-pressed={view.tab === 'lesson'} onClick={() => go({ tab: 'lesson' })}>설명</button>
    <button type="button" className={plain} aria-pressed={view.tab === 'questions'} onClick={() => go({ tab: 'questions' })}>문제 {solvedIn(book, topic.id)}/{topic.questions.length}</button></div>
    {view.tab === 'questions' ? <ul data-guide="sql-list" className="exam-list" aria-label="문제">{topic.questions.map((item, i) => <li key={item.id}><button type="button" className="exam-line sql-line" onClick={() => go({ questionId: item.id })}><Mark state={state(item.id)} />
      <span><b>{i + 1}. {item.title}</b><small>{item.level} · {sqlForms[item.form]}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>
      : <><p>{topic.summary}</p>{topic.parts.map((part, i) => <section key={part.title} className="exam-stack"><h3>{i + 1}. {part.title}</h3>{part.text.map(line => <p key={line}><Prose text={line} /></p>)}
        {part.sql && <><SqlText sql={part.sql} label="예제" /><SqlTry setup={sampleOf(part.db!)!.script} sql={part.sql} tools={tools}><button type="button" className={plain} onClick={() => carry(part.db!, part.sql!)}>실습에서 열기</button></SqlTry></>}</section>)}
        <section className="exam-stack"><h3>자주 하는 실수</h3>{topic.mistakes.map(({ wrong, why }) => <div key={wrong} className="exam-stack"><SqlText sql={wrong} /><p><Prose text={why} /></p></div>)}</section>
        <button type="button" className={main} onClick={() => { setBook?.(old => visitTopic(markRead(old, topic.id), topic.id)); go({ tab: 'questions' }); }}>{book?.read[topic.id] ? '문제 풀기' : '다 읽었습니다. 문제 풀기'}</button></>}</>;
}

export function SqlStudy(props: Props) {
  const { view, go, book, setBook } = props, topic = sqlTopics.find(item => item.id === view.topicId), at = topic?.questions.findIndex(item => item.id === view.questionId) ?? -1;
  if (topic && at >= 0) return <SqlQuestionView key={view.questionId} {...props} question={topic.questions[at]} next={at + 1 < topic.questions.length ? () => go({ questionId: topic.questions[at + 1].id }) : undefined} />;
  if (topic) return <Topic {...props} topic={topic} />;
  const total = sqlTopics.reduce((sum, item) => sum + item.questions.length, 0), done = sqlTopics.reduce((sum, item) => sum + solvedIn(book, item.id), 0);
  const review = toReview(book).filter(id => sqlTopicOf(id)?.questions.some(item => item.id === id));
  const open = (id: string, more: Partial<StudyView> = {}) => { setBook?.(old => visitTopic(old, id)); go({ topicId: id, questionId: undefined, tab: 'lesson', ...more }); };
  return <><section data-guide="sql-score" className="exam-stack"><b>맞힌 문제 {done} / {total}</b><progress max={total} value={done} aria-label="맞힌 문제" /></section>
    {review.length > 0 && <section data-guide="sql-again" className="exam-stack"><h3>다시 풀 문제 {review.length}개</h3><div className="exam-row">{review.slice(0, 12).map(id => { const found = sqlTopicOf(id)!; return <button key={id} type="button" className={plain} onClick={() => open(found.id, { tab: 'questions', questionId: id })}>{found.questions.find(item => item.id === id)!.title}</button>; })}</div></section>}
    <ul data-guide="sql-topic" className="exam-list" aria-label="SQL 주제">{sqlTopics.map((item, i) => <li key={item.id}><button type="button" className="exam-line sql-line" onClick={() => open(item.id)}><Mark state={solvedIn(book, item.id) >= item.questions.length ? 'right' : 'new'} />
      <span><b>{i + 1}. {item.title}</b><small>{item.summary}</small></span><small>{solvedIn(book, item.id)}/{item.questions.length}</small><ChevronRight size={16} aria-hidden /></button></li>)}</ul></>;
}
