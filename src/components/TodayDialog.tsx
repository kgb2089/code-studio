import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, CalendarCheck, CheckCircle2, ChevronRight, Circle, X } from 'lucide-react';
import type { Language } from '../types/ide';
import { shiftDay } from '../learning/daily';
import type { GrammarBook } from '../learning/grammar/records';
import { recordAnswer } from '../learning/grammar/records';
import { grammarLoaders, languageOf, topicOf } from '../learning/grammar/topics';
import type { GrammarContent } from '../learning/grammar/types';
import { problemBank, type CodingProblem } from '../learning/problemBank';
import { languagesWith } from '../engines/languages';
import { findNamed, languageLabel, solutionName } from '../learning/problemSolve';
import { describe, problemId, type Notebook } from '../learning/review';
import type { PracticeRunner } from '../learning/prediction';
import { gaps, idOf, kindOf, kinds, sizes, upcoming, type Kind } from '../learning/today';
import { reviewName } from '../learning/todayFiles';
import { loadedTopic, loadTopic, topicOfProblem } from '../learning/topicProblems';
import type { FileNode } from '../types/ide';
import { csTopicOf, loadCs, loadedCs, subjectOf } from '../learning/cs/subjects';
import { runSql, type TableInfo } from '../sql/runner';
import { sampleOf, type Sample } from '../sql/samples';
import { sqlTopicOf } from '../sql/topics';
import { GrammarQuestion, type Draft, type GrammarTools } from './GrammarQuestion';
import { HelpButton } from './HelpButton';
import { ProblemDetail } from './ProblemBank';
import { Retry } from './ReviewNotebook';
import { CsQuestionView, type CsDraft } from './CsQuestion';
import { SqlQuestionView, type SqlDraft } from './SqlStudy';
import type { SqlTools } from './SqlViews';
import { ReviewContext, type SetDailyLog, type SetNotebook } from './useNotebook';
import type { TodayState } from './useToday';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import './sql.css';
import './today.css';

/** 코드를 쓰러 다녀와도 이어지게 앱이 기억한다. 저장하지 않는다. */
export interface TodayMemory { day: string; key?: string; grammar: Record<string, Draft | undefined>; sql: Map<string, SqlDraft>; cs: Map<string, CsDraft> }
type Change<T> = (change: (old: T | undefined) => T | undefined) => void;
interface Props {
  close(): void;
  state: TodayState;
  memory: { current: TodayMemory | undefined };
  grammar?: GrammarBook;
  setGrammar?: Change<GrammarBook>;
  sql?: GrammarBook;
  theory?: GrammarBook;
  setTheory?: Change<GrammarBook>;
  setSql?: Change<GrammarBook>;
  notebook: Notebook;
  setNotebook?: SetNotebook;
  setDailyLog?: SetDailyLog;
  own: readonly CodingProblem[];
  grammarTools: GrammarTools;
  sqlTools: SqlTools;
  runPractice: PracticeRunner;
  /** 문제은행 문제의 새 풀이 파일을 연다. */
  openProblem(problem: CodingProblem, name: string, language: Language): Promise<boolean>;
  files: readonly FileNode[];
  activeProjectId: string;
}

export const kindNames: Record<Kind, string> = { grammar: '문법', sql: 'SQL', cs: 'CS 이론', note: '예측 실습', bank: '코드 문제' };
const dayName = (day: string, today: string) => day === shiftDay(today, 1) ? '내일' : day === shiftDay(today, 2) ? '모레' : `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`;
const plain = 'exam-button', main = 'study-action px-4 font-semibold';

/** 문제를 필요할 때 불러온다. 불러오지 못하면 다시 해 볼 수 있다. */
function useLoaded<T>(key: string, ready: () => T | undefined, load: () => Promise<unknown>) {
  const [turn, setTurn] = useState(0), [failed, setFailed] = useState(false), value = ready();
  useEffect(() => {
    if (value !== undefined) return;
    let current = true; setFailed(false);
    load().then(() => { if (current) setTurn(n => n + 1); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
    // 불러온 뒤에도 없으면 다시 부르지 않는다.
  }, [key, turn === 0, failed]);
  return { value, failed, missing: !failed && turn > 0 && value === undefined, retry: () => { setTurn(0); setFailed(false); } };
}
function Waiting({ failed, missing, retry }: { failed: boolean; missing: boolean; retry(): void }) {
  if (missing) return <p role="alert" className="exam-alert">이 버전에서 열 수 없는 문제입니다. 목록에서 다른 문제를 고르세요.</p>;
  if (!failed) return <p role="status">불러오는 중…</p>;
  return <section role="alert" className="exam-stack"><p>문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하거나 앱을 새로고침하세요.</p><button type="button" className={plain} onClick={retry}>다시 시도</button></section>;
}

const contents = new Map<string, GrammarContent>();
function GrammarView({ id, draft, setDraft, record, tools }: { id: string; draft?: Draft; setDraft(next: Draft | undefined): void; record(right: boolean): void; tools: GrammarTools }) {
  const topicId = topicOf(id)!.id;
  const { value, ...state } = useLoaded(id, () => contents.get(topicId)?.questions.find(item => item.id === id), () => grammarLoaders[topicId]().then(module => contents.set(topicId, module.default)));
  return value ? <GrammarQuestion question={value} draft={draft} setDraft={setDraft} record={record} tools={tools} /> : <Waiting {...state} />;
}

function SqlView({ id, book, setBook, drafts, tools }: { id: string; book?: GrammarBook; setBook?: Change<GrammarBook>; drafts: Map<string, SqlDraft>; tools: SqlTools }) {
  const question = sqlTopicOf(id)?.questions.find(item => item.id === id), db = question?.db;
  const [tables, setTables] = useState<Partial<Record<Sample['id'], TableInfo[]>>>({}), asked = useRef('');
  const { run, busy } = tools;
  useEffect(() => {
    if (!db || tables[db] || busy || asked.current === db) return;
    asked.current = db; let current = true;
    void runSql(run, [{ setup: sampleOf(db)!.script, tables: true }]).then(reports => { if (!current) return; if (!reports) asked.current = ''; else setTables(old => ({ ...old, [db]: reports[0].tables ?? [] })); }, () => {});
    return () => { current = false; asked.current = ''; };
  }, [db, tables, run]);
  if (!question) return <Waiting failed={false} missing retry={() => {}} />;
  return <div className="own-board"><SqlQuestionView key={id} question={question} book={book} setBook={setBook} drafts={drafts} tools={tools} tablesOf={name => tables[name]} /></div>;
}

function CsView({ id, book, setBook, drafts }: { id: string; book?: GrammarBook; setBook?: Change<GrammarBook>; drafts: Map<string, CsDraft> }) {
  const topicId = csTopicOf(id)?.id ?? '', { value, ...state } = useLoaded(id, () => loadedCs(topicId)?.questions.find(item => item.id === id), () => loadCs(topicId));
  return value ? <div className="own-board"><CsQuestionView question={value} book={book} setBook={setBook} drafts={drafts} /></div> : <Waiting {...state} />;
}

const findProblem = (id: string, own: readonly CodingProblem[]) => (id.startsWith('MY-') ? own : id.startsWith('CS-') ? problemBank : loadedTopic(topicOfProblem(id)!) ?? []).find(item => item.id === id);
function BankView({ id, own, day, files, activeProjectId, openProblem, busy, done }: Pick<Props, 'own' | 'files' | 'activeProjectId' | 'openProblem'> & { id: string; day: string; busy: boolean; done: boolean }) {
  const { value: problem, ...state } = useLoaded(id, () => findProblem(id, own), () => id.startsWith('MY-') || id.startsWith('CS-') ? Promise.resolve() : loadTopic(topicOfProblem(id)!));
  if (!problem) return <Waiting {...state} />;
  return <><ProblemDetail problem={problem} exam />
    {!done && <section data-guide="today-write" className="exam-stack"><h3>새 파일에 다시 풀기</h3>
      <p>전에 쓴 풀이는 그대로 두고 빈 파일에서 시작합니다. 테스트 케이스 탭에서 숨겨진 테스트까지 채점하면 복습에 적힙니다.</p>
      <div className="exam-row">{languagesWith(language => findNamed(files, activeProjectId, solutionName(reviewName(id, day), language))).map(language => {
        const name = solutionName(reviewName(id, day), language), old = findNamed(files, activeProjectId, name);
        return <button key={language} type="button" className={main} disabled={busy} onClick={() => void openProblem(problem, name, language)}>{languageLabel(language)} {old ? '이어서 쓰기' : '새로 쓰기'}</button>;
      })}</div></section>}</>;
}

export function TodayDialog({ close, state, memory, grammar, setGrammar, sql, setSql, theory, setTheory, notebook, setNotebook, setDailyLog, own, grammarTools, sqlTools, runPractice, openProblem, files, activeProjectId }: Props) {
  const { book, items, today, answered, more, drop, resize } = state, { day, keys, done, left } = today;
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), title = useId();
  if (memory.current?.day !== day) memory.current = { day, grammar: {}, sql: new Map(), cs: new Map() };
  const mind = memory.current!, [at, setAt] = useState(mind.key), [drafts, setDrafts] = useState(mind.grammar), [asking, setAsking] = useState(false), [, arrive] = useState(0);
  const key = at && keys.includes(at) ? at : undefined, kind = key && kindOf(key), id = key && idOf(key);
  mind.key = key; mind.grammar = drafts;

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; setAsking(false); }, [key]);
  // 목록에 제목을 보여 주려고 코드 문제의 주제를 미리 부른다. 부르지 못하면 번호만 보인다.
  const topics = keys.filter(each => kindOf(each) === 'bank').map(each => topicOfProblem(idOf(each))).filter(each => each !== undefined).join();
  useEffect(() => { let current = true; for (const topic of topics ? topics.split(',') : []) if (!loadedTopic(topic)) void loadTopic(topic).then(() => { if (current) arrive(n => n + 1); }, () => {}); return () => { current = false; }; }, [topics]);

  const step = (stop: boolean) => { if (stop) { sqlTools.stop?.(); } };
  const go = (next?: string) => { step(!!key && key !== next); setAt(next); };
  const back = () => key ? go() : close();
  const wanted = (each: string) => {
    const kind = kindOf(each), id = idOf(each);
    switch (kind) {
      case 'grammar': return { title: topicOf(id)?.title ?? id, place: `${languageLabel(languageOf(id))} 문법 · ${id}` };
      case 'sql': return { title: sqlTopicOf(id)?.questions.find(item => item.id === id)?.title ?? id, place: `SQL · ${id}` };
      case 'cs': return { title: csTopicOf(id)?.title ?? id, place: `${subjectOf(id)?.title ?? 'CS 이론'} · ${id}` };
      case 'note': { const entry = notebook.entries.find(item => problemId(item.problem) === id); return { title: entry ? describe(entry.problem).title : '예측 실습', place: `예측 실습 · ${entry ? languageLabel(entry.problem.lang) : ''}` }; }
      case 'bank': return { title: findProblem(id, own)?.title ?? id, place: `코드 문제 · ${id}` };
    }
  };
  const cardOf = (each: string) => items.find(item => item.key === each);
  /** 다음에 언제 나오는지 */
  const later = (each: string) => { const card = book?.cards[each]; return !card ? '' : card.due ? `${dayName(card.due, day)}${card.due > shiftDay(day, 2) ? '에' : ''} 다시 나옵니다.` : '이제 다 외웠습니다. 다시 틀리기 전에는 나오지 않습니다.'; };
  const right = (each: string) => (book?.cards[each]?.step ?? 0) > 0;
  // 미룬 문제로 바로 돌아오지 않게 뒤의 문제부터 고르고, 끝이면 앞으로 돌아간다.
  const after = key ? keys.indexOf(key) + 1 : 0, next = [...keys.slice(after), ...keys.slice(0, after)].find(each => each !== key && left.includes(each)), finished = !!key && done.includes(key), coming = useMemo(() => upcoming(items, day), [items, day]);
  const tools = useMemo<GrammarTools>(() => ({ ...grammarTools, nameOf: each => reviewName(each, day),
    openFile: async (...args) => { const opened = await grammarTools.openFile(...args); if (opened) close(); return opened; }, copy: (...args) => { grammarTools.copy(...args); close(); } }), [grammarTools, day, close]);

  let page: ReactNode = null;
  if (key && kind && id) page = <>
    <div data-guide="today-ask" className="exam-stack today-ask">
      {kind === 'grammar' && <GrammarView key={key} id={id} draft={drafts[id]} setDraft={draft => setDrafts(old => ({ ...old, [id]: draft }))} tools={tools}
        record={ok => { setGrammar?.(old => recordAnswer(old, id, ok)); answered(key, ok); }} />}
      {kind === 'sql' && <SqlView key={key} id={id} book={sql} setBook={setSql} drafts={mind.sql} tools={sqlTools} />}
      {kind === 'cs' && <CsView key={key} id={id} book={theory} setBook={setTheory} drafts={mind.cs} />}
      {kind === 'note' && <Retry key={key} problem={notebook.entries.find(item => problemId(item.problem) === id)!.problem} runPractice={runPractice} busy={sqlTools.busy} />}
      {kind === 'bank' && <BankView key={key} {...{ id, own, day, files, activeProjectId, openProblem }} busy={sqlTools.busy} done={finished} />}
    </div>
    {finished ? <section data-guide="today-next" role="status" className="exam-stack today-after" data-right={right(key)}><b>{right(key) ? '맞혔습니다.' : '오늘은 틀린 문제로 적었습니다.'} {later(key)}</b>
      <button type="button" className={main} onClick={() => go(next)}>{next ? `다음 문제 · ${left.length}개 남음` : '오늘 몫 보기'}</button></section>
      : <div className="exam-row">{next && <button type="button" className={plain} onClick={() => go(next)}>나중에 풀기</button>}
        <button data-guide="today-drop" type="button" className={plain} onClick={() => setAsking(true)}>그만 묻기</button></div>}
    {asking && !finished && <section role="alertdialog" aria-label="그만 묻기" className="exam-stack exam-confirm"><p>이 문제를 복습에서 뺄까요? 원래 기록은 그대로 있고, 다른 화면에서 다시 틀리면 또 나옵니다.</p>
      <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(false)}>취소</button><button type="button" className={main} onClick={() => { drop(key); setAt(next); }}>복습에서 빼기</button></div></section>}
  </>;
  else page = <>
    {keys.length > 0 && <section data-guide="today-count" className="study-totals" aria-label="오늘 몫"><h3>{left.length ? `오늘 ${keys.length}문제 가운데 ${done.length}문제를 풀었습니다.` : `오늘 몫 ${keys.length}문제를 모두 풀었습니다.`}</h3><progress max={keys.length} value={done.length} aria-label="오늘 푼 문제" />
      {left.length > 0 && <button data-guide="today-start" type="button" className="today-start" onClick={() => go(left[0])}>{done.length ? '이어서 풀기' : '복습 시작'}</button>}</section>}
    {!keys.length && <section className="exam-stack"><h3>오늘 복습할 문제가 없습니다.</h3><p>{items.length ? '쉬는 날을 두고 다시 나옵니다. 아래에서 날짜를 볼 수 있습니다.' : '문법, SQL, CS 이론, 예측 실습이나 코드 문제에서 틀리면 다음 날부터 여기에 모입니다.'}</p></section>}
    {!left.length && today.more > 0 && <section data-guide="today-more" className="exam-stack"><p>때가 된 문제가 {today.more}개 더 있습니다. 내일 풀어도 됩니다.</p><button type="button" className={plain} onClick={more}>더 풀기</button></section>}
    {keys.length > 0 && <ul data-guide="today-list" className="exam-list" aria-label="오늘 복습할 문제">{keys.map(each => { const { title, place } = wanted(each), item = cardOf(each), over = done.includes(each); return <li key={each}>
      <button type="button" className="exam-line today-line" onClick={() => go(each)}>{over ? <CheckCircle2 size={18} className={right(each) ? 'today-right' : 'today-wrong'} aria-label={right(each) ? '맞힘' : '틀림'} /> : <Circle size={18} aria-label="아직" />}
        <span><b>{title}</b><small>{place}{over ? ` · ${later(each)}` : item ? ` · ${item.wrong}번 틀림${item.step ? ` · 이어서 ${item.step}번 맞힘` : ''}` : ''}</small></span><ChevronRight size={16} aria-hidden /></button></li>; })}</ul>}
    <section data-guide="today-size" className="exam-stack"><h3>하루에 풀 문제</h3><div className="exam-row" role="group" aria-label="하루에 풀 문제">{sizes.map(size => <button key={size} type="button" className={plain} aria-pressed={(book?.size ?? 5) === size} onClick={() => resize(size)}>{size}문제</button>)}</div>
      {done.length > 0 && keys.length !== (book?.size ?? 5) && <p className="exam-note">오늘은 이미 시작했으므로 내일부터 바뀝니다.</p>}</section>
    {coming.length > 0 && <section data-guide="today-later" className="exam-stack"><h3>앞으로 나올 문제</h3><ul className="today-days">{coming.slice(0, 7).map(({ day: each, count }) => <li key={each}><b>{dayName(each, day)}</b><span>{count}문제</span></li>)}</ul></section>}
    <details data-guide="today-rule" className="today-rule"><summary>언제 다시 나오나요?</summary><ul className="exam-rules">
      <li>틀리면 {gaps.grammar[0]}일 뒤에 나옵니다. 맞히면 {gaps.grammar[1]}일, 다시 맞히면 {gaps.grammar[2]}일을 쉬고, 이어서 {gaps.grammar.length}번 맞히면 끝납니다.</li>
      <li>코드 문제는 오래 걸리므로 {gaps.bank[0]}일 뒤에 나오고, 맞히면 {gaps.bank[1]}일을 쉽니다. 하루에 하나만 넣습니다.</li>
      <li>밀린 문제가 많아도 하루 몫만 냅니다. {kinds.length}가지를 섞고, 외우는 중인 것과 자주 틀린 것을 먼저 고릅니다.</li>
      <li>쉬는 날에 다른 화면에서 맞힌 것은 세지 않습니다. 다른 화면에서 틀리면 처음부터 다시 셉니다.</li></ul></details>
  </>;

  return <dialog data-guide-zone="today" ref={dialog} aria-labelledby={title} className="study-board problem-bank exam-board today-board" onCancel={event => { event.preventDefault(); back(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); back(); }
      if ((event.metaKey || event.ctrlKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{key ? <button type="button" className="flex items-center gap-1 px-1" onClick={() => go()}><ArrowLeft size={17} aria-hidden />목록</button> : <CalendarCheck size={19} aria-hidden />}
      <h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">{key ? wanted(key).title : '오늘의 복습'}</h2>
      {key && <span aria-live="polite" className="shrink-0">{keys.indexOf(key) + 1} / {keys.length}</span>}
      {key && sqlTools.stop && kind === 'note' && <button type="button" className="px-2 font-bold" onClick={sqlTools.stop}>실행 중단</button>}
      <HelpButton window="today" />
      <button type="button" className="grid w-11 place-items-center" aria-label="오늘의 복습 닫기" onClick={() => { step(!!key); close(); }}><X size={19} /></button></header>
    <div ref={body} className="study-body scroll-pane exam-body"><ReviewContext.Provider value={{ setNotebook, setDailyLog }}>{page}</ReviewContext.Provider></div>
  </dialog>;
}
