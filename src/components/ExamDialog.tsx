import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Check, Timer, X } from 'lucide-react';
import { getLearningTopicById } from '../learning';
import { drawProblems, examPresets, examProblems, problemsOf, topicsIn, totalOf, type Mix, type Scope } from '../learning/exam/draw';
import { isBlank } from '../learning/exam/grade';
import { examMinutes, isPaused, isSameProblem, itemTopic, maxProblems, solved, weakTopics, type ExamItem, type ExamResult, type ExamSheet } from '../learning/exam/records';
import { levels, type CodingProblem } from '../learning/problemBank';
import { shownLanguages } from '../engines/languages';
import { languageLabel } from '../learning/problemSolve';
import { topicPacks } from '../learning/topicProblems';
import type { Language } from '../types/ide';
import { clock, TimeLeft } from './ExamBar';
import { ProblemDetail } from './ProblemBank';
import type { Exam } from './useExam';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import { ExamKinds } from './ExamKinds';
import { HelpButton } from './HelpButton';

interface Props {
  exam: Exam;
  language: Language;
  /** 전에 풀이 파일을 만든 적이 있는 문제 */
  written(id: string): boolean;
  /** 채점이 끝난 문제를 문제은행에서 연다. */
  review(problem: CodingProblem): void;
  stop?(): void;
  /** 코드 읽기 시험으로 바꾼다. */
  toReading?(): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const topicName = (id: string) => getLearningTopicById(id)?.title ?? id;
const day = (at: number) => new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
const spent = (ms: number) => { const minutes = Math.round(ms / 60000); return minutes ? `${minutes}분` : '1분 미만'; };
const troubleText = { compile: '컴파일하지 못했습니다.', runtime: '실행하다가 오류가 났습니다.', timeout: '시간 제한을 넘었습니다.', output: '출력이 다른 테스트가 있습니다.' };

/** 번호에 맞는 문제를 불러온다. */
function useProblems(ids: readonly string[], own: readonly CodingProblem[]) {
  const key = ids.join(' ');
  const [found, setFound] = useState<{ key: string; list?: CodingProblem[] }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    examProblems(ids, own).then(list => { if (current) setFound({ key, list }); }, () => { if (current) setFound({ key }); });
    return () => { current = false; };
  }, [key, attempt, own]);
  const now = found?.key === key ? found : undefined;
  return { list: now?.list, failed: !!now && !now.list, retry: () => { setFound(undefined); setAttempt(n => n + 1); } };
}
const Loading = ({ failed, retry }: { failed: boolean; retry(): void }) => failed
  ? <section className="exam-stack"><p role="alert">문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p><button type="button" className={plain} onClick={retry}>문제 다시 불러오기</button></section>
  : <section><p role="status">문제를 불러오는 중…</p></section>;

function Setup({ exam, language: first, written, showResult }: Props & { showResult(no: number): void }) {
  const results = exam.book?.results ?? [], weak = weakTopics(results).map(score => score.topicId);
  const [mix, setMix] = useState<Mix>(examPresets[1].mix), [minutes, setMinutes] = useState(examPresets[1].minutes);
  const [scope, setScope] = useState<Scope | 'own'>('all'), [picked, setPicked] = useState<string[]>([]), [mixOwn, setMixOwn] = useState(false);
  const mine = exam.own, [marked, setMarked] = useState(() => mine.slice(0, maxProblems).map(problem => problem.id)), whole = scope === 'own' && mine.length > 0, set = mine.filter(problem => marked.includes(problem.id));
  const [language, setLanguage] = useState(first);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const total = whole ? set.length : totalOf(mix), topics = scope === 'own' ? [] : topicsIn(scope, weak, picked), withOwn = scope === 'pick' && mixOwn && mine.length > 0;
  const scopes: [Scope | 'own', string][] = [['all', '전체'], ['data-structure', '자료구조'], ['algorithm', '알고리즘'], ...(weak.length ? [['weak', '약한 분야'] as [Scope, string]] : []), ['pick', '직접 고르기'], ...(mine.length ? [['own', '내 문제'] as ['own', string]] : [])];
  async function start() {
    if (busy) return;
    if (whole) { exam.start([...set].sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level)).map(problem => problem.id), minutes, language); return; }
    setBusy(true); setError('');
    try {
      const pool = [...await problemsOf(topics), ...(withOwn ? mine : [])], seen = new Set([...results.flatMap(result => result.items.map(item => item.id)), ...pool.filter(problem => written(problem.id)).map(problem => problem.id)]);
      const chosen = drawProblems(pool, mix, seen);
      if (chosen) exam.start(chosen.map(problem => problem.id), minutes, language);
      else setError('고른 범위에 문제가 모자랍니다. 주제를 늘리거나 문제 수를 줄이세요.');
    } catch { setError('문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.'); }
    setBusy(false);
  }
  return <>
    <section className="exam-stack">
      <h3>시험 만들기</h3>
      {!whole && <div data-guide="ex-length" role="group" aria-label="시험 길이" className="exam-choices">{examPresets.map(preset => <button key={preset.id} type="button" className={plain} aria-pressed={preset.minutes === minutes && levels.every(level => preset.mix[level] === mix[level])}
        onClick={() => { setMix(preset.mix); setMinutes(preset.minutes); }}><b>{preset.label}</b><small>{totalOf(preset.mix)}문제 · {preset.minutes}분</small></button>)}</div>}
      <div data-guide="ex-count" className="exam-fields">
        {!whole && levels.map(level => <div key={level} role="group" aria-label={level + ' 문제 수'} className="exam-count"><span className="bank-level" data-level={level}>{level}</span>
          <button type="button" className={plain} aria-label={level + ' 문제 줄이기'} disabled={!mix[level]} onClick={() => setMix({ ...mix, [level]: mix[level] - 1 })}>−</button><b aria-live="polite">{mix[level]}</b>
          <button type="button" className={plain} aria-label={level + ' 문제 늘리기'} disabled={total >= maxProblems} onClick={() => setMix({ ...mix, [level]: mix[level] + 1 })}>+</button></div>)}
        <label className="exam-count">시간<select aria-label="시험 시간" value={minutes} onChange={event => setMinutes(Number(event.target.value))}>{examMinutes.map(value => <option key={value} value={value}>{value}분</option>)}</select></label>
      </div>
      <h3>범위와 언어</h3>
      <div data-guide="ex-range" role="group" aria-label="시험 범위" className="exam-row">{scopes.map(([id, label]) => <button key={id} type="button" className={plain} aria-pressed={scope === id} onClick={() => setScope(id)}>{label}</button>)}</div>
      {scope === 'weak' && <p>지난 시험에서 틀린 주제에서 냅니다 · {weak.map(topicName).join(', ')}</p>}
      {scope === 'pick' && <div role="group" aria-label="시험 주제" className="exam-topics">{Object.keys(topicPacks).map(id => <label key={id}><input type="checkbox" checked={picked.includes(id)} onChange={event => setPicked(event.target.checked ? [...picked, id] : picked.filter(value => value !== id))} />{topicName(id)}</label>)}
        {mine.length > 0 && <label><input type="checkbox" checked={mixOwn} onChange={event => setMixOwn(event.target.checked)} />내 문제 {mine.length}개</label>}</div>}
      {whole && <><p>고른 문제를 모두 냅니다. 난이도와 상관없이 {maxProblems}문제까지 고를 수 있습니다.</p>
        <div data-guide="ex-own" role="group" aria-label="시험에 낼 내 문제" className="exam-topics">{mine.map(problem => <label key={problem.id}><input type="checkbox" checked={marked.includes(problem.id)} disabled={!marked.includes(problem.id) && set.length >= maxProblems} onChange={event => setMarked(event.target.checked ? [...marked, problem.id] : marked.filter(id => id !== problem.id))} />
          <span>{problem.title}<small className="exam-note">{problem.level} · 숨겨진 테스트 {problem.own!.hidden.length}개</small></span></label>)}</div></>}
      <div data-guide="ex-language" role="group" aria-label="시험 언어" className="exam-row">{shownLanguages.map(value => <button key={value} type="button" className={plain} aria-pressed={language === value} onClick={() => setLanguage(value)}>{languageLabel(value)}</button>)}</div>
      <ul data-guide="ex-rules" className="exam-rules">
        <li>실행, 실행 추적과 예시 채점은 평소처럼 쓸 수 있습니다. 힌트, 해설과 숨겨진 테스트는 제출한 뒤에 열립니다.</li>
        <li>앱을 닫아도 시간은 흐릅니다. 자리를 비울 때는 <b>멈춤</b>을 누르세요. 멈춘 횟수는 결과에 남습니다.</li>
        <li>시간이 끝나면 그때까지 쓴 코드로 채점합니다. 숨겨진 테스트까지 모두 통과해야 맞힌 문제입니다.</li>
        <li>{whole ? '쉬운 문제부터 냅니다.' : '풀어 본 적 없는 문제를 먼저 냅니다.'} 풀이는 시험용 새 파일에 씁니다.</li>
      </ul>
      {error && <p role="alert" className="exam-alert">{error}</p>}
      <button data-guide="ex-start" type="button" className={main} disabled={busy || !total || !(whole || topics.length || withOwn)} onClick={() => void start()}>{busy ? '문제를 고르는 중…' : `${total}문제 ${minutes}분 시험 시작`}</button>
    </section>
    {results.length > 0 && <section className="exam-stack"><h3>지난 시험</h3><ul data-guide="ex-past" aria-label="지난 시험" className="exam-list">{results.map(result => <li key={result.no}><button type="button" className="exam-line" onClick={() => showResult(result.no)}>
      <span>{day(result.startedAt)} · {languageLabel(result.language)}</span><b>{result.items.filter(solved).length}/{result.items.length}문제</b><small>{spent(result.usedMs)}</small></button></li>)}</ul></section>}
  </>;
}

function Confirm({ children, action, onConfirm, onCancel }: { children: ReactNode; action: string; onConfirm(): void; onCancel(): void }) {
  return <section role="alertdialog" aria-label={action + ' 확인'} className="exam-stack exam-confirm"><p>{children}</p>
    <div className="exam-row"><button type="button" className={plain} onClick={onCancel}>계속 풀기</button><button type="button" className={main} onClick={onConfirm}>{action}</button></div></section>;
}

function Paper({ exam, sheet }: Props & { sheet: ExamSheet }) {
  const { list, failed, retry } = useProblems(sheet.problems, exam.own), paused = isPaused(sheet);
  const [at, setAt] = useState(() => Math.max(0, sheet.problems.indexOf(exam.view?.problem ?? '')));
  const [asking, setAsking] = useState<'hand' | 'drop'>();
  const state = (problem: CodingProblem) => isBlank(problem, exam.fileOf(problem.id)?.content, sheet.language) ? '시작 전' : '작성함';
  const problem = list?.[at], blank = list?.filter(item => state(item) === '시작 전').length ?? 0;
  return <>
    <section className="exam-status"><span data-guide="ex-time">{paused ? '멈춤' : '남은 시간'} <TimeLeft sheet={sheet} /></span>
      <button data-guide="ex-pause" type="button" className={plain} onClick={paused ? exam.resume : exam.pause}>{paused ? '이어서 풀기' : '멈춤'}</button>
      <button data-guide="ex-hand" type="button" className={main} disabled={paused || !list} onClick={() => setAsking('hand')}>제출하고 채점</button></section>
    {asking === 'hand' && <Confirm action="제출하기" onCancel={() => setAsking(undefined)} onConfirm={() => exam.hand()}>{blank ? `아직 쓰지 않은 문제가 ${blank}개 있습니다. ` : ''}제출하면 더 고칠 수 없습니다. 지금 제출할까요?</Confirm>}
    {asking === 'drop' && <Confirm action="시험 그만두기" onCancel={() => setAsking(undefined)} onConfirm={exam.drop}>채점하지 않고 끝냅니다. 결과는 남지 않고, 쓰던 풀이 파일은 그대로 둡니다.</Confirm>}
    {paused ? <section><p>멈춘 동안에는 문제를 볼 수 없습니다. <b>이어서 풀기</b>를 누르면 시간이 다시 흐릅니다.</p></section>
      : !list || !problem ? <Loading failed={failed} retry={retry} /> : <>
        <div data-guide="ex-number" role="group" aria-label="시험 문제" className="exam-row">{list.map((item, i) => <button key={item.id} type="button" className={plain} aria-pressed={i === at} onClick={() => setAt(i)}><b>{i + 1}번</b> <small>{state(item)}</small></button>)}</div>
        {problem.gone ? <section><p>이 문제는 내 문제에서 없어졌습니다. 나머지 문제는 그대로 풀 수 있고, 이 문제는 쓰지 않은 것으로 채점합니다.</p></section> : <><button data-guide="ex-open" type="button" className={main} onClick={() => void exam.open(problem)}>{at + 1}번 {exam.fileOf(problem.id) ? '이어서 풀기' : `${languageLabel(sheet.language)}${sheet.language === 'python' ? '으로' : '로'} 풀기`}</button>
        <ProblemDetail key={problem.id} problem={problem} exam /></>}
      </>}
    <button data-guide="ex-quit" type="button" className={plain} onClick={() => setAsking('drop')}>시험 그만두기</button>
  </>;
}

function Grading({ exam, sheet, stop }: Props & { sheet: ExamSheet }) {
  return <section className="exam-stack"><h3>{sheet.handed!.timeUp ? '시간이 끝났습니다' : '제출했습니다'}</h3>
    <p role="status">{exam.grading ? `예시와 숨겨진 테스트로 채점하고 있습니다 · ${exam.grading.total}문제 가운데 ${exam.grading.done}문제 완료` : `${sheet.problems.length}문제 가운데 ${sheet.graded.length}문제를 채점했습니다.`}</p>
    <progress data-guide="ex-grade" aria-label="채점 진행" max={sheet.problems.length} value={exam.grading?.done ?? sheet.graded.length} />
    {exam.trouble && !exam.grading && <p role="alert" className="exam-alert">{exam.trouble}</p>}
    {exam.grading ? stop && <button type="button" className={plain} onClick={stop}>채점 멈추기</button> : <button type="button" className={main} onClick={() => void exam.grade()}>이어서 채점하기</button>}
  </section>;
}

function ItemRow({ item, no, problem, review }: { item: ExamItem; no: number; problem?: CodingProblem; review(problem: CodingProblem): void }) {
  const right = solved(item), topicId = itemTopic(item), open = isSameProblem(item, problem) ? problem : undefined, title = open?.title ?? item.own?.title ?? (item.id.startsWith('MY-') ? '없어진 문제' : item.id);
  return <li><div className="exam-item"><span className="exam-mark" data-right={right}>{right ? <Check size={15} aria-hidden /> : <X size={15} aria-hidden />}{right ? '맞힘' : item.empty ? '쓰지 않음' : '틀림'}</span>
    <div><b>{no}. {title}</b><small>{open ? open.level + ' · ' : ''}{item.id.startsWith('MY-') ? '내 문제 · ' : ''}{topicId ? topicName(topicId) + ' · ' : ''}테스트 {item.passed}/{item.total}</small>{item.trouble && <small>{troubleText[item.trouble]}</small>}</div>
    {open && <button data-guide="ex-review" type="button" className={plain} aria-label={`${no}번 문제와 해설 보기`} onClick={() => review(open)}>해설 보기</button>}</div></li>;
}
function Result({ exam, result, review }: Props & { result: ExamResult }) {
  const { list } = useProblems(result.items.map(item => item.id), exam.own), right = result.items.filter(solved).length, missed = result.items.filter(item => !solved(item));
  const names = [...new Set(missed.map(itemTopic).filter(id => id !== undefined))], others = missed.filter(item => !itemTopic(item)).length, scores = weakTopics(exam.book?.results ?? []);
  return <>
    <section data-guide="ex-score" className="study-totals"><div className="study-metrics"><div><strong>{right}<small>/{result.items.length}</small></strong>맞힌 문제</div>
      <div><strong>{result.items.reduce((all, item) => all + item.passed, 0)}<small>/{result.items.reduce((all, item) => all + item.total, 0)}</small></strong>통과한 테스트</div>
      <div><strong>{clock(result.usedMs)}</strong>{result.minutes}분 가운데 쓴 시간</div></div></section>
    <p className="exam-note">{day(result.startedAt)} · {languageLabel(result.language)}{result.timeUp ? ' · 시간이 끝나 제출' : ''}{result.pauses ? ` · ${result.pauses}번 멈춤` : ''}</p>
    <section className="exam-stack"><h3>문제별 결과</h3><ol className="exam-list">{result.items.map((item, i) => <ItemRow key={item.id} item={item} no={i + 1} problem={list?.[i]} review={review} />)}</ol></section>
    <section className="exam-stack"><h3>약한 분야</h3>
      <p>{names.length ? `이번 시험에서는 ${names.map(topicName).join(', ')}에서 틀렸습니다.` : !missed.length ? '이번 시험에서는 모두 맞혔습니다.' : ''}{others ? `${names.length ? ' ' : ''}주제를 정하지 않은 내 문제 ${others}개${names.length ? '도' : '를'} 틀렸습니다. 문제를 고쳐 관련 주제를 정하면 다음 시험부터 함께 셉니다.` : ''}</p>
      {scores.length > 0 && <><p>지난 시험까지 모아 보면 다음 주제가 약합니다. 같은 문제를 나중에 맞히면 목록에서 빠집니다.</p>
        <ul data-guide="ex-weak" aria-label="약한 분야" className="exam-list">{scores.slice(0, 6).map(score => <li key={score.topicId} className="exam-score"><span>{topicName(score.topicId)}</span><progress aria-hidden max={score.tried} value={score.missed} /><b>{score.tried}문제 중 {score.missed}개 틀림</b></li>)}</ul></>}
    </section>
  </>;
}

export function ExamDialog(props: Props) {
  const { exam } = props, { sheet, book } = exam;
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), title = useId();
  // 시험을 채점하고 나면 방금 끝난 결과를 이어서 보여 준다.
  const [shown, setShown] = useState<number>(), last = useRef(sheet?.no);
  if (sheet) last.current = sheet.no;
  const finished = !sheet && last.current !== undefined ? last.current : undefined;
  const result = useMemo(() => book?.results.find(item => item.no === (shown ?? finished)), [book, shown, finished]);
  const screen = sheet ? sheet.handed ? 'grading' : 'paper' : result ? 'result' : 'setup';
  const back = () => { last.current = undefined; setShown(undefined); setPlace(n => n + 1); };
  const [place, setPlace] = useState(0);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; }, [screen, shown, place]);
  return <dialog data-guide-zone="exam" ref={dialog} aria-labelledby={title} className="study-board problem-bank exam-board" onCancel={event => { event.preventDefault(); exam.close(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); exam.close(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{screen === 'result' ? <button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />시험 목록</button> : <Timer size={19} aria-hidden />}
      <h2 id={title} className="flex-1 text-base font-bold">{screen === 'result' ? '시험 결과' : '모의시험'}</h2>
      <HelpButton window="exam" />
      <button className="grid w-11 place-items-center" type="button" aria-label="모의시험 닫기" onClick={exam.close}><X size={18} /></button></header>
    {screen === 'setup' && props.toReading && <ExamKinds now="write" go={props.toReading} />}
    <div className="study-body scroll-pane exam-body" ref={body}>
      {screen === 'setup' ? <Setup {...props} showResult={setShown} /> : screen === 'result' ? <Result {...props} result={result!} />
        : screen === 'grading' ? <Grading {...props} sheet={sheet!} /> : <Paper key={sheet!.no + (exam.view?.problem ?? '')} {...props} sheet={sheet!} />}
    </div>
  </dialog>;
}
