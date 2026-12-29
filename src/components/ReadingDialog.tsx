import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Timer, X } from 'lucide-react';
import type { StudyLanguage as Language } from '../types/ide';
import type { GrammarBook } from '../learning/grammar/records';
import { languageOf, topicOf } from '../learning/grammar/topics';
import { formNames } from '../learning/grammar/types';
import { languageLabel } from '../learning/problemSolve';
import { drawQuestions, questionsOf, readingQuestions, type ReadQuestion } from '../learning/reading/draw';
import { isEmpty, paused as isPaused, readForms, readingCounts, readingMinutes, readingPresets, readingScores, readLanguages, topicsFor, weakGrammar, type ReadForm, type ReadLanguage, type ReadingResult, type ReadingSheet } from '../learning/reading/records';
import { clock, TimeLeft } from './ExamBar';
import { ExamKinds } from './ExamKinds';
import { GrammarQuestion, type Draft, type GrammarTools } from './GrammarQuestion';
import { HelpButton } from './HelpButton';
import type { Reading } from './useReading';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './reading.css';

interface Props { reading: Reading; grammar?: GrammarBook; language: Language; tools: GrammarTools; /** 코드 쓰기 시험으로 바꾼다. */ toCode?(): void }
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const day = (at: number) => new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
const topicTitle = (id: string) => { const topic = topicOf(id); return topic ? `${languageLabel(topic.language)} · ${topic.title}` : id; };
const nameOfLanguages = (ids: readonly string[]) => readLanguages(ids).sort((a, b) => b.localeCompare(a)).map(languageLabel).join('과 ');

function useQuestions(ids: readonly string[]) {
  const key = ids.join(' '), [found, setFound] = useState<{ key: string; list?: ReadQuestion[] }>(), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    readingQuestions(ids).then(list => { if (current) setFound({ key, list }); }, () => { if (current) setFound({ key }); });
    return () => { current = false; };
  }, [key, attempt]);
  const own = found?.key === key ? found : undefined;
  return { list: own?.list, failed: !!own && !own.list, retry: () => { setFound(undefined); setAttempt(n => n + 1); } };
}
const Loading = ({ failed, retry }: { failed: boolean; retry(): void }) => failed
  ? <section className="exam-stack"><p role="alert">문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.</p><button type="button" className={plain} onClick={retry}>문제 다시 불러오기</button></section>
  : <section><p role="status">문제를 불러오는 중…</p></section>;

function Setup({ reading, grammar, language: first, showResult }: Props & { showResult(no: number): void }) {
  const results = reading.book?.results ?? [];
  const [language, setLanguage] = useState<ReadLanguage>(first), [count, setCount] = useState<number>(readingPresets[1].count), [minutes, setMinutes] = useState<number>(readingPresets[1].minutes);
  const [forms, setForms] = useState<ReadForm[]>([...readForms]), [scope, setScope] = useState<'all' | 'weak' | 'pick'>('all'), [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const topics = topicsFor(language), weak = weakGrammar(results).map(score => score.id).filter(id => topics.some(topic => topic.id === id));
  const range = scope === 'weak' ? topics.filter(topic => weak.includes(topic.id)) : scope === 'pick' ? topics.filter(topic => picked.includes(topic.id)) : topics;
  useEffect(() => { if (scope === 'weak' && !weak.length) setScope('all'); }, [scope, weak.length]);
  async function start() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const pool = await questionsOf(range.map(topic => topic.id)), seen = new Set([...Object.keys(grammar?.answers ?? {}), ...results.flatMap(result => result.items.map(item => item.id))]);
      const chosen = drawQuestions(pool, count, forms, seen);
      if (chosen) reading.start(chosen.map(question => question.id), minutes);
      else setError(`고른 범위에는 ${pool.filter(question => forms.includes(question.form)).length}문제가 있습니다. 주제나 유형을 늘리거나 문제 수를 줄이세요.`);
    } catch { setError('문제를 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하세요.'); }
    setBusy(false);
  }
  return <>
    <section className="exam-stack">
      <h3>시험 만들기</h3>
      <div data-guide="rd-length" role="group" aria-label="시험 길이" className="exam-choices">{readingPresets.map(preset => <button key={preset.id} type="button" className={plain} aria-pressed={preset.count === count && preset.minutes === minutes} onClick={() => { setCount(preset.count); setMinutes(preset.minutes); }}><b>{preset.label}</b><small>{preset.count}문제 · {preset.minutes}분</small></button>)}</div>
      <div data-guide="rd-count" className="exam-fields">
        <label className="exam-count">문제 수<select aria-label="문제 수" value={count} onChange={event => setCount(Number(event.target.value))}>{readingCounts.map(value => <option key={value} value={value}>{value}문제</option>)}</select></label>
        <label className="exam-count">시간<select aria-label="시험 시간" value={minutes} onChange={event => setMinutes(Number(event.target.value))}>{readingMinutes.map(value => <option key={value} value={value}>{value}분</option>)}</select></label></div>
      <h3>언어와 유형</h3>
      <div data-guide="rd-language" role="group" aria-label="시험 언어" className="exam-row">{([['python', 'Python'], ['c', 'C17'], ['both', '두 언어 섞기']] as const).map(([id, label]) => <button key={id} type="button" className={plain} aria-pressed={language === id} onClick={() => setLanguage(id)}>{label}</button>)}</div>
      <div data-guide="rd-form" role="group" aria-label="문제 유형" className="exam-row">{readForms.map(form => <button key={form} type="button" className={plain} aria-pressed={forms.includes(form)} onClick={() => setForms(forms.includes(form) ? forms.filter(value => value !== form) : readForms.filter(value => value === form || forms.includes(value)))}>{formNames[form]}</button>)}</div>
      <h3>범위</h3>
      <div data-guide="rd-range" role="group" aria-label="시험 범위" className="exam-row">{([['all', '전체'], ...(weak.length ? [['weak', '약한 주제']] : []), ['pick', '직접 고르기']] as ['all' | 'weak' | 'pick', string][]).map(([id, label]) => <button key={id} type="button" className={plain} aria-pressed={scope === id} onClick={() => setScope(id)}>{label}</button>)}</div>
      {scope === 'weak' && <p>지난 시험에서 틀린 주제에서 냅니다 · {range.map(topic => topic.title).join(', ')}</p>}
      {scope === 'pick' && <div role="group" aria-label="시험 주제" className="exam-topics">{topics.map(topic => <label key={topic.id}><input type="checkbox" checked={picked.includes(topic.id)} onChange={event => setPicked(event.target.checked ? [...picked, topic.id] : picked.filter(id => id !== topic.id))} />{language === 'both' ? topicTitle(topic.id) : topic.title}</label>)}</div>}
      <ul data-guide="rd-rules" className="exam-rules">
        <li>실행하지 않고 눈으로 읽어 답합니다. 힌트와 해설은 제출한 뒤에 열립니다.</li>
        <li>적은 답은 바로 저장됩니다. 앱을 닫아도 시간은 흐르므로 자리를 비울 때는 <b>멈춤</b>을 누르세요.</li>
        <li>처음 보는 문제를 먼저 냅니다. 답을 적은 문제는 문법 기록과 오늘의 복습에도 남습니다.</li>
      </ul>
      {error && <p role="alert" className="exam-alert">{error}</p>}
      <button data-guide="rd-start" type="button" className={main} disabled={busy || !forms.length || !range.length} onClick={() => void start()}>{busy ? '문제를 고르는 중…' : `${count}문제 ${minutes}분 시험 시작`}</button>
    </section>
    {results.length > 0 && <section className="exam-stack"><h3>지난 시험</h3><ul data-guide="rd-past" aria-label="지난 시험" className="exam-list">{results.map(result => <li key={result.no}><button type="button" className="exam-line" onClick={() => showResult(result.no)}>
      <span>{day(result.startedAt)} · {nameOfLanguages(result.items.map(item => item.id))}</span><b>{result.items.filter(item => item.right).length}/{result.items.length}문제</b><small>{clock(result.usedMs)}</small></button></li>)}</ul></section>}
  </>;
}

function Paper({ reading, sheet, tools, scroll }: Props & { sheet: ReadingSheet; scroll(): void }) {
  const { list, failed, retry } = useQuestions(sheet.questions), paused = isPaused(sheet), [asking, setAsking] = useState<'hand' | 'drop'>();
  const [at, setAt] = useState(() => { const first = sheet.questions.findIndex(id => isEmpty(sheet.answers[id])); return first < 0 ? 0 : first; });
  const question = list?.[at], blank = sheet.questions.filter(id => isEmpty(sheet.answers[id])).length;
  const move = (next: number) => { setAt(next); scroll(); };
  return <>
    <section className="exam-status"><span data-guide="rd-time">{paused ? '멈춤' : '남은 시간'} <TimeLeft sheet={sheet} /></span>
      <button data-guide="rd-pause" type="button" className={plain} onClick={paused ? reading.resume : reading.pause}>{paused ? '이어서 풀기' : '멈춤'}</button>
      <button data-guide="rd-hand" type="button" className={main} disabled={paused || !list} onClick={() => setAsking('hand')}>제출하고 채점</button></section>
    {asking && <section role="alertdialog" aria-label={asking === 'hand' ? '제출하기 확인' : '시험 그만두기 확인'} className="exam-stack exam-confirm"><p>{asking === 'hand' ? `${blank ? `답을 적지 않은 문제가 ${blank}개 있습니다. ` : ''}제출하면 더 고칠 수 없습니다. 지금 제출할까요?` : '채점하지 않고 끝냅니다. 적은 답과 결과는 남지 않습니다.'}</p>
      <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(undefined)}>계속 풀기</button><button type="button" className={main} onClick={() => { if (asking === 'hand') reading.hand(); else reading.drop(); }}>{asking === 'hand' ? '제출하기' : '시험 그만두기'}</button></div></section>}
    {paused ? <section><p>멈춘 동안에는 문제를 볼 수 없습니다. <b>이어서 풀기</b>를 누르면 시간이 다시 흐릅니다.</p></section>
      : !list || !question ? <Loading failed={failed} retry={retry} /> : <>
        <div data-guide="rd-number" role="group" aria-label="시험 문제" className="reading-numbers">{sheet.questions.map((id, i) => { const filled = !isEmpty(sheet.answers[id]); return <button key={id} type="button" className={plain} data-filled={filled} aria-pressed={i === at} aria-label={`${i + 1}번 · ${filled ? '답함' : '안 적음'}`} onClick={() => move(i)}>{i + 1}</button>; })}</div>
        <p className="exam-note" aria-live="polite">{at + 1}번 · {topicTitle(question.id)}{blank ? ` · 안 적은 문제 ${blank}개` : ' · 모두 적었습니다'}</p>
        <div data-guide="rd-answer" className="reading-question"><GrammarQuestion key={question.id} mode="paper" question={question} draft={sheet.answers[question.id] && { answers: sheet.answers[question.id] }} setDraft={draft => reading.answer(question.id, draft?.answers ?? [])} record={() => {}} tools={tools} /></div>
        <div data-guide="rd-move" className="exam-row reading-move"><button type="button" className={plain} disabled={at === 0} onClick={() => move(at - 1)}>이전 문제</button><button type="button" className={plain} disabled={at + 1 >= list.length} onClick={() => move(at + 1)}>다음 문제</button></div>
      </>}
    <button data-guide="rd-quit" type="button" className={plain} onClick={() => setAsking('drop')}>시험 그만두기</button>
  </>;
}

function Grading({ reading, sheet, tools }: Props & { sheet: ReadingSheet }) {
  return <section className="exam-stack"><h3>{sheet.handed!.timeUp ? '시간이 끝났습니다' : '제출했습니다'}</h3>
    <p role="status">{sheet.questions.length}문제 가운데 {sheet.graded.length}문제를 채점했습니다. 적어 둔 답과 다른 빈칸은 실제로 실행해 확인합니다.</p>
    <progress data-guide="rd-grade" aria-label="채점 진행" max={sheet.questions.length} value={sheet.graded.length} />
    {reading.trouble && !reading.grading && <p role="alert" className="exam-alert">{reading.trouble}</p>}
    {reading.grading ? tools.stop && <button type="button" className={plain} onClick={tools.stop}>채점 멈추기</button> : <button type="button" className={main} onClick={() => void reading.grade()}>이어서 채점하기</button>}</section>;
}

function Result({ reading, result, tools, look, setLook }: Props & { result: ReadingResult; look?: number; setLook(at?: number): void }) {
  const ids = result.items.map(item => item.id), { list, failed, retry } = useQuestions(ids), right = result.items.filter(item => item.right).length, empty = result.items.filter(item => isEmpty(item.answers)).length;
  const forms = readForms.map(form => ({ form, items: result.items.filter(item => item.form === form) })).filter(({ items }) => items.length), all = reading.book?.results ?? [];
  const weak = weakGrammar(all).slice(0, 6), weakForms = readingScores(all, item => item.form).filter(score => score.missed);
  const inside: GrammarTools = { ...tools, copy: (...args) => { tools.copy(...args); reading.close(); } };
  if (look !== undefined) {
    const item = result.items[look], question = list?.[look];
    if (!question) return <Loading failed={failed} retry={retry} />;
    const draft: Draft = { answers: item.answers, shown: true, verdict: { right: item.right, note: item.right ? '맞았습니다.' : isEmpty(item.answers) ? '답을 적지 않았습니다.' : '틀렸습니다. 적은 답과 해설을 견주어 보세요.' } };
    return <><p className="exam-note">{look + 1}번 · {topicTitle(item.id)}</p>
      <div data-guide="rd-look" className="reading-question"><GrammarQuestion key={item.id} mode="review" question={question} draft={draft} setDraft={() => {}} record={() => {}} tools={inside} /></div>
      <div className="exam-row reading-move"><button type="button" className={plain} disabled={look === 0} onClick={() => setLook(look - 1)}>이전 문제</button><button type="button" className={plain} disabled={look + 1 >= ids.length} onClick={() => setLook(look + 1)}>다음 문제</button></div></>;
  }
  return <>
    <section data-guide="rd-score" className="study-totals"><div className="study-metrics"><div><strong>{right}<small>/{ids.length}</small></strong>맞힌 문제</div><div><strong>{empty}</strong>안 적은 문제</div><div><strong>{clock(result.usedMs)}</strong>{result.minutes}분 가운데 쓴 시간</div></div></section>
    <p className="exam-note">{day(result.startedAt)} · {nameOfLanguages(ids)}{result.timeUp ? ' · 시간이 끝나 제출' : ''}{result.pauses ? ` · ${result.pauses}번 멈춤` : ''}</p>
    <section className="exam-stack"><h3>유형별 결과</h3><ul data-guide="rd-forms" aria-label="유형별 결과" className="exam-list">{forms.map(({ form, items }) => <li key={form} className="exam-score"><span>{formNames[form]}</span><progress aria-hidden max={items.length} value={items.filter(item => item.right).length} /><b>{items.filter(item => item.right).length}/{items.length}</b></li>)}</ul></section>
    <section className="exam-stack"><h3>문제별 결과</h3><ol className="exam-list">{result.items.map((item, i) => <li key={item.id}><div className="exam-item"><span className="exam-mark" data-right={item.right}>{item.right ? <Check size={15} aria-hidden /> : <X size={15} aria-hidden />}{item.right ? '맞힘' : isEmpty(item.answers) ? '안 적음' : '틀림'}</span>
      <div><b>{i + 1}. {list?.[i].title ?? item.id}</b><small>{topicTitle(item.id)} · {formNames[item.form]}</small></div>
      <button data-guide="rd-review" type="button" className={plain} aria-label={`${i + 1}번 답과 해설 보기`} onClick={() => setLook(i)}>해설 보기</button></div></li>)}</ol></section>
    {weak.length > 0 && <section className="exam-stack"><h3>약한 주제</h3><p>지난 시험까지 모아 본 것입니다. 같은 문제를 나중에 맞히면 빠집니다.{weakForms.length ? ` 가장 많이 놓친 유형은 ${formNames[weakForms[0].id as ReadForm]}입니다.` : ''}</p>
      <ul data-guide="rd-weak" aria-label="약한 주제" className="exam-list">{weak.map(score => <li key={score.id} className="exam-score"><span>{topicTitle(score.id)}</span><progress aria-hidden max={score.tried} value={score.missed} /><b>{score.tried}문제 중 {score.missed}개 틀림</b></li>)}</ul></section>}
  </>;
}

export function ReadingDialog(props: Props) {
  const { reading, toCode } = props, { sheet, book } = reading, dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), title = useId();
  // 채점을 마치면 방금 끝난 결과를 이어서 보여 준다.
  const [shown, setShown] = useState<number>(), [look, setLook] = useState<number>(), last = useRef(sheet?.no);
  if (sheet) last.current = sheet.no;
  const no = shown ?? (sheet ? undefined : last.current), result = useMemo(() => sheet ? undefined : book?.results.find(item => item.no === no), [book, no, sheet]);
  const screen = sheet ? sheet.handed ? 'grading' : 'paper' : result ? 'result' : 'setup', top = () => { if (body.current) body.current.scrollTop = 0; };
  const [, turn] = useState(0), back = () => { if (look !== undefined) setLook(undefined); else if (screen === 'result') { last.current = undefined; setShown(undefined); turn(n => n + 1); } else reading.close(); };
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(top, [screen, no, look]);
  return <dialog data-guide-zone="reading" ref={dialog} aria-labelledby={title} className="study-board problem-bank exam-board" onCancel={event => { event.preventDefault(); back(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); back(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{screen === 'result' ? <button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />{look === undefined ? '시험 목록' : '시험 결과'}</button> : <Timer size={19} aria-hidden />}
      <h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">{look !== undefined ? '답과 해설' : screen === 'result' ? '시험 결과' : screen === 'setup' ? '모의시험' : '코드 읽기 시험'}</h2>
      <HelpButton window="reading" />
      <button className="grid w-11 place-items-center" type="button" aria-label="코드 읽기 시험 닫기" onClick={reading.close}><X size={18} /></button></header>
    {screen === 'setup' && toCode && <div data-guide="rd-kind"><ExamKinds now="read" go={toCode} /></div>}
    <div className="study-body scroll-pane exam-body" ref={body}>
      {screen === 'setup' ? <Setup {...props} showResult={setShown} /> : screen === 'result' ? <Result {...props} result={result!} look={look} setLook={setLook} />
        : screen === 'grading' ? <Grading {...props} sheet={sheet!} /> : <Paper key={sheet!.no} {...props} sheet={sheet!} scroll={top} />}
    </div>
  </dialog>;
}
