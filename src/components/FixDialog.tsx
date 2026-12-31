import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Wrench, X } from 'lucide-react';
import { getLearningTopicById } from '../learning';
import { allLanguages, languagesWith } from '../engines/languages';
import { wrongCode } from '../learning/fix/engine';
import { fixExercises, type FixExercise } from '../learning/fix/exercises';
import { isFixed, type FixBook, type FixMark } from '../learning/fix/records';
import { levels, problemBank, type CodingProblem, type Level } from '../learning/problemBank';
import { languageLabel } from '../learning/problemSolve';
import { loadedTopic, loadTopic } from '../learning/topicProblems';
import type { Language } from '../types/ide';
import { FixAnswer } from './FixAnswer';
import { HelpButton } from './HelpButton';
import { ProblemDetail } from './ProblemBank';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './fix.css';

interface Props {
  close(): void;
  /** 처음부터 열 문제나 먼저 보여 줄 주제 */
  initial?: { id?: string; topicId?: string };
  language: Language;
  book?: FixBook;
  /** 고치던 파일이 있으면 true */
  written(id: string, language: Language): boolean;
  /** 파일을 열었으면 true */
  open(problem: CodingProblem, language: Language, code: string): Promise<boolean>;
  /** 치르는 시험에 나온 문제인가 */
  locked(id: string): boolean;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const views = [['all', '전체'], ['left', '남은 것'], ['done', '고친 것']] as const;
type View = typeof views[number][0];
const state = (mark: FixMark | undefined) => isFixed(mark) ? '고침 · ' + allLanguages.filter(language => mark!.solved[language]).map(languageLabel).join(', ') : mark?.foundAt ? '까닭 찾음' : '';

const findProblem = (fix: FixExercise) => problemBank.find(item => item.id === fix.id) ?? loadedTopic(fix.topicId)?.find(item => item.id === fix.id);
/** 주제별 문제는 그 주제를 열 때 불러온다. */
function useProblem(fix: FixExercise) {
  const [, arrive] = useState(0), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0), problem = findProblem(fix);
  useEffect(() => {
    setFailed(false);
    if (findProblem(fix)) return;
    let current = true;
    loadTopic(fix.topicId).then(() => { if (current) arrive(n => n + 1); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [fix, attempt]);
  return { problem, failed, retry: () => setAttempt(n => n + 1) };
}

function Detail({ fix, language, setLanguage, mark, written, open, locked, close }: Pick<Props, 'language' | 'written' | 'open' | 'locked' | 'close'> & { fix: FixExercise; mark?: FixMark; setLanguage(language: Language): void }) {
  const { problem, failed, retry } = useProblem(fix), opening = useRef(false), [busy, setBusy] = useState(false);
  if (!problem) return failed ? <section className="exam-stack"><p role="alert">문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p><button type="button" className={plain} onClick={retry}>문제 다시 불러오기</button></section>
    : <section><p role="status">문제를 불러오는 중…</p></section>;
  if (locked(problem.id)) return <><ProblemDetail problem={problem} exam /><section><p>지금 치르는 모의시험에 나온 문제입니다. 채점이 끝나면 고칠 수 있습니다.</p></section></>;
  const code = wrongCode(problem, fix, language), going = written(fix.id, language), done = !!mark?.solved[language];
  async function start() {
    // 두 번 눌러도 같은 파일을 둘 만들지 않는다.
    if (opening.current) return;
    opening.current = true; setBusy(true);
    try { if (await open(problem!, language, code)) close(); } finally { opening.current = false; setBusy(false); }
  }
  return <>
    <ProblemDetail problem={problem} />
    <section className="exam-stack" aria-label="틀린 풀이"><h3><Wrench size={16} aria-hidden />틀린 풀이</h3>
      <div data-guide="fix-language" className="bank-languages" role="group" aria-label="고칠 언어">{languagesWith(each => written(fix.id, each) || mark?.solved[each]).map(each => <button key={each} type="button" aria-pressed={each === language} onClick={() => setLanguage(each)}>{languageLabel(each)}</button>)}</div>
      <p>예시는 모두 통과하지만 숨겨진 테스트에서 틀립니다. 어떤 입력에서 틀릴지 먼저 생각해 보세요.</p>
      <pre data-guide="fix-code" className="fix-code" tabIndex={0} aria-label={`틀린 ${languageLabel(language)} 풀이`}>{code}</pre>
      <button data-guide="fix-start" type="button" className={main + ' w-full'} disabled={busy} onClick={() => void start()}>{going ? '고치던 파일 열기' : '고치기 시작'}</button>
      <p className="exam-note">{going ? '고치던 코드를 그대로 엽니다.' : '이 코드로 새 파일을 만듭니다. 문제은행에서 푼 내 풀이는 바뀌지 않습니다.'}</p></section>
    {done && <section className="exam-stack"><h3>고친 풀이</h3><FixAnswer fix={fix} language={language} /></section>}
  </>;
}

export function FixDialog({ close, initial, language: first, book, written, open, locked }: Props) {
  const title = useId(), dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), back = useRef<HTMLButtonElement>(null), origin = useRef('');
  const [id, setId] = useState(initial?.id), [language, setLanguage] = useState(first), [view, setView] = useState<View>('all'), [level, setLevel] = useState<Level>(), [topicId, setTopicId] = useState(initial?.topicId ?? '');
  const mark = (item: FixExercise) => book?.items[item.id], fix = fixExercises.find(item => item.id === id);
  const list = fixExercises.filter(item => (!level || item.level === level) && (!topicId || item.topicId === topicId) && (view === 'all' || isFixed(mark(item)) === (view === 'done')));
  const fixed = fixExercises.filter(item => isFixed(mark(item))), quick = fixed.filter(item => mark(item)!.picks === 1).length, topics = [...new Set(fixExercises.map(item => item.topicId))];
  const kinds = [...new Set(fixed.map(item => item.mistake))].map(name => ({ name, all: fixed.filter(item => item.mistake === name), })).map(({ name, all }) => ({ name, all: all.length, missed: all.filter(item => mark(item)!.picks !== 1 || mark(item)!.shown).length })).filter(item => item.missed).sort((a, b) => b.missed / b.all - a.missed / a.all || b.missed - a.missed);
  const dismiss = () => fix ? setId(undefined) : close();
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    if (id) { origin.current = id; back.current?.focus(); } else if (origin.current) document.getElementById('fix-' + origin.current)?.focus();
  }, [id]);
  return <dialog data-guide-zone="fix" ref={dialog} aria-labelledby={title} className="study-board problem-bank" onCancel={event => { event.preventDefault(); dismiss(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{fix ? <button ref={back} type="button" className="flex items-center gap-1 px-1" onClick={dismiss}><ArrowLeft size={17} aria-hidden />목록</button> : <Wrench size={19} aria-hidden />}
      <h2 id={title} className="flex-1 text-base font-bold">틀린 풀이 고치기</h2>
      <HelpButton window="fix" />
      <button className="grid w-11 place-items-center" type="button" aria-label="틀린 풀이 고치기 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body" ref={body}>
      {fix ? <Detail key={fix.id} fix={fix} language={language} setLanguage={setLanguage} mark={mark(fix)} written={written} open={open} locked={locked} close={close} /> : <>
        <section className="exam-stack"><p>거의 맞지만 어떤 입력에서는 틀리는 풀이입니다. 틀리는 입력을 찾고, 까닭을 고르고, 그 줄을 고칩니다.</p>
          <p data-guide="fix-score"><b>{fixExercises.length}개 가운데 {fixed.length}개를 고쳤습니다.</b>{fixed.length > 0 && ` 까닭을 한 번에 찾은 것은 ${quick}개입니다.`}</p>
          {kinds.length > 0 && <p className="exam-note">자주 헷갈린 실수 · {kinds.slice(0, 3).map(item => `${item.name} ${item.missed}/${item.all}`).join(', ')}</p>}</section>
        <div data-guide="fix-view" className="study-filters" role="group" aria-label="보기">{views.map(([value, label]) => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>)}</div>
        <div data-guide="fix-find" className="exam-fields">
          <label className="exam-count">난이도<select value={level ?? ''} onChange={event => setLevel(event.target.value as Level || undefined)}><option value="">전체</option>{levels.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="exam-count">주제<select value={topicId} onChange={event => setTopicId(event.target.value)}><option value="">모든 주제</option>{topics.map(value => <option key={value} value={value}>{getLearningTopicById(value)?.title}</option>)}</select></label></div>
        {list.length ? <ul aria-label="틀린 풀이 목록" className="bank-grid">{list.map(item => <li key={item.id}><button id={'fix-' + item.id} data-guide="fix-row" type="button" className="bank-row" onClick={() => setId(item.id)}>
          <span className="flex items-center gap-2 text-xs"><span className="bank-level" data-level={item.level}>{item.level}</span>{getLearningTopicById(item.topicId)?.title}<span className="ml-auto">{item.id}</span></span>
          <strong className="flex items-center justify-between gap-2 text-sm">{item.title}<ChevronRight size={16} aria-hidden /></strong>
          {/* 고치기 전에는 실수의 종류가 답을 알려 주므로 숨긴다. */}
          {isFixed(mark(item)) && <span className="text-xs">{item.mistake}</span>}
          {(state(mark(item)) || allLanguages.some(each => written(item.id, each))) && <span className="bank-written">{state(mark(item)) || '고치는 중'}</span>}</button></li>)}</ul>
          : <section><p>{view === 'done' ? '이 조건에서 고친 풀이가 아직 없습니다.' : '조건에 맞는 풀이가 없습니다. 난이도나 주제를 바꾸어 보세요.'}</p></section>}
      </>}
    </div>
  </dialog>;
}
