import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronRight, Circle, CircleX, Maximize2, Minimize2, SpellCheck } from 'lucide-react';
import type { StudyLanguage as Language } from '../types/ide';
import { grammarLoaders, grammarTopics, topicOf } from '../learning/grammar/topics';
import { emptyGrammar, markRead, recordAnswer, solvedIn, toReview, visitTopic, type GrammarBook } from '../learning/grammar/records';
import { formNames, type GrammarContent, type GrammarTopic } from '../learning/grammar/types';
import type { NextLesson } from '../learning/next';
import { NextStep } from './NextStep';
import { ScopeNote, ScopeTag } from './ExamScope';
import { codeStyle, CodeView, GrammarQuestion, grammarButtons, InputText, Proof, Prose, type Draft, type GrammarTools } from './GrammarQuestion';
import { useAnswered } from './useToday';

/** 보고 있던 자리. 다른 화면에 다녀와도 이어지게 앱이 기억하고 저장하지 않는다. */
export interface GrammarView { topicId?: string; questionId?: string; tab: 'lesson' | 'questions'; only: 'all' | 'left' | 'wrong' }
export const firstGrammarView: GrammarView = { tab: 'lesson', only: 'all' };

interface Props {
  view: GrammarView;
  setView(change: (old: GrammarView) => GrammarView): void;
  drafts: Record<string, Draft>;
  setDraft(id: string, draft: Draft | undefined): void;
  editorLanguage: Language;
  book?: GrammarBook;
  setBook?(change: (old: GrammarBook | undefined) => GrammarBook | undefined): void;
  tools: GrammarTools;
  /** 치르는 중인 시험에 나온 문제 */
  locked?(id: string): boolean;
  isFullscreen: boolean;
  onToggleFullscreen(): void;
  openNext?(next: NextLesson): void;
}

const { primary, secondary } = grammarButtons;
const card = 'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3';
const chip = (on: boolean) => `min-h-11 flex-1 rounded-lg border px-2 text-xs font-semibold ${on ? 'border-transparent bg-[var(--learning-action)] text-white' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`;

export function GrammarPanel({ view, setView, drafts, setDraft, editorLanguage, book, setBook, tools, locked, isFullscreen, onToggleFullscreen, openNext }: Props) {
  // 목록은 위쪽에서 고른 언어를 따른다.
  const language = editorLanguage;
  const topic = grammarTopics.find(item => item.id === view.topicId);
  const [loaded, setLoaded] = useState<{ id: string; content?: GrammarContent }>();
  const [attempt, setAttempt] = useState(0);
  const [erasing, setErasing] = useState(false);
  const answered = useAnswered();
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const content = loaded?.id === topic?.id ? loaded?.content : undefined;

  useEffect(() => {
    if (!topic) return;
    let current = true;
    const load = grammarLoaders[topic.id];
    if (loaded?.id !== topic.id || !loaded.content) void load().then(module => { if (current) setLoaded({ id: topic.id, content: module.default }); },
      () => { if (current) setLoaded({ id: topic.id }); });
    return () => { current = false; };
  }, [topic?.id, attempt]);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [view.topicId, view.questionId, view.tab]);

  const go = (next: Partial<GrammarView>) => setView(old => ({ ...old, ...next }));
  function openTopic(id: string, next: Partial<GrammarView> = {}) {
    setBook?.(old => visitTopic(old, id));
    go({ topicId: id, questionId: undefined, tab: 'lesson', only: 'all', ...next });
  }
  const topics = grammarTopics.filter(item => item.language === language);
  const total = topics.reduce((sum, item) => sum + item.count, 0);
  const solved = topics.reduce((sum, item) => sum + solvedIn(book, item.id), 0);
  const prefix = language === 'python' ? 'PY-' : 'C-';
  const review = toReview(book, prefix).filter(id => (topicOf(id)?.count ?? 0) > 0);
  const last = book?.last?.startsWith(prefix) ? topicOf(book.last) : undefined;

  const matches = (content?.questions ?? []).filter(({ id }) => view.only === 'all' || (view.only === 'left' ? !book?.answers[id]?.solvedAt : book?.answers[id]?.last === 'wrong'));
  const at = content?.questions.findIndex(item => item.id === view.questionId) ?? -1;
  const question = at >= 0 ? content!.questions[at] : undefined;
  const state = (id: string) => book?.answers[id]?.last === 'wrong' ? '다시 풀 문제' : book?.answers[id]?.solvedAt ? '맞힘' : '안 풂';

  return <div className="learning-panel flex h-full min-h-0 min-w-0 flex-col bg-[var(--bg-panel)] text-[var(--text-primary)]"
    onKeyDown={event => {
      // 답을 적는 동안 편집기 실행 단축키로 전파하지 않는다.
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) event.stopPropagation();
      else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.preventDefault();
    }}>
    <div className="learning-header ide-chrome flex shrink-0 items-center gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-root)] p-1">
      {topic ? <button type="button" className="flex min-h-11 items-center gap-1 px-2 text-xs font-semibold"
        onClick={() => question ? go({ questionId: undefined }) : go({ topicId: undefined })}><ArrowLeft className="h-4 w-4" aria-hidden />{question ? '문제 목록' : '주제 목록'}</button>
        : <SpellCheck className="mx-2 h-4 w-4 text-[var(--learning-focus)]" aria-hidden />}
      <h2 ref={heading} tabIndex={-1} style={{ outline: "none" }} className="min-w-0 flex-1 truncate text-sm font-bold outline-none">{topic ? `${topic.language === 'c' ? 'C17' : 'Python'} · ${topic.title}` : language === 'c' ? 'C17 문법' : 'Python 문법'}</h2>
      {question && <span className="text-xs">{at + 1} / {content!.questions.length}</span>}
      <button type="button" aria-label={isFullscreen ? '전체 화면 종료' : '문법 패널 전체 화면'} onClick={onToggleFullscreen} className="grid h-11 w-11 place-items-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]">
        {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}</button>
    </div>

    <div ref={body} className="learning-body scroll-pane min-h-0 min-w-0 flex-1 space-y-3">
      {!topic && <>
        <section data-help="grammar-progress" className={card + ' space-y-2'} aria-label="문법 진도">
          <p className="text-sm font-bold">맞힌 문제 {solved} / {total}</p>
          <p className="text-xs text-[var(--text-secondary)]">위쪽에서 {language === 'c' ? 'Python 3을 누르면 Python' : 'C17을 누르면 C17'} 문법이 나옵니다.</p>
          <progress className="block h-2 w-full accent-[var(--learning-focus)]" max={Math.max(1, total)} value={solved} aria-label="맞힌 문제" />
          {last && last.count > 0 && <button type="button" className={secondary + ' w-full'} onClick={() => openTopic(last.id, { tab: 'questions', only: solvedIn(book, last.id) < last.count ? 'left' : 'all' })}>이어서 하기 · {last.title}</button>}
        </section>
        {review.length > 0 && <section className={card} aria-label="다시 풀 문제">
          <h3 className="mb-2 text-sm font-bold">다시 풀 문제 {review.length}개</h3>
          <div className="flex flex-wrap gap-1.5">{review.slice(0, 12).map(id => <button key={id} type="button" className={secondary} onClick={() => openTopic(id.slice(0, prefix.length + 2), { tab: 'questions', only: 'wrong', questionId: id })}>{topicOf(id)!.title} · {id}</button>)}</div>
        </section>}
        <ul data-help="grammar-list" className="list-none space-y-1.5 p-0" aria-label="문법 주제">
          {topics.map((item, i) => <li key={item.id}><TopicRow topic={item} number={i + 1} solved={solvedIn(book, item.id)} read={!!book?.read[item.id]} open={() => openTopic(item.id)} /></li>)}
        </ul>
        {book && setBook && (erasing ? <section role="alert" className={card + ' space-y-2'}>
          <p className="text-sm">두 언어의 문법 기록을 모두 지울까요? 코드 파일과 다른 학습 기록은 그대로입니다.</p>
          <div className="flex gap-2"><button type="button" className={secondary + ' flex-1'} onClick={() => setErasing(false)}>취소</button>
            <button type="button" className="min-h-11 flex-1 rounded-lg bg-rose-700 text-xs font-bold text-white" onClick={() => { setBook(() => emptyGrammar); setErasing(false); }}>기록 지우기</button></div>
        </section> : (Object.keys(book.answers).length > 0 || Object.keys(book.read).length > 0) && <button type="button" className="min-h-11 px-2 text-xs text-[var(--text-secondary)]" onClick={() => setErasing(true)}>문법 기록 지우기</button>)}
      </>}

      {topic && !content && (loaded?.id === topic.id ? <section role="alert" className={card + ' space-y-2 text-sm'}>
        <p className="m-0">내용을 불러오지 못했습니다. 인터넷에 연결한 뒤 다시 시도하거나 앱을 새로고침하세요.</p>
        <button type="button" className={secondary} onClick={() => { setLoaded(undefined); setAttempt(n => n + 1); }}>다시 시도</button></section>
        : <p role="status" className="p-3 text-sm">불러오는 중…</p>)}

      {topic && content && !question && <>
        <div data-help="grammar-view" role="group" aria-label="보기" className="flex gap-1.5">
          <button type="button" aria-pressed={view.tab === 'lesson'} className={chip(view.tab === 'lesson')} onClick={() => go({ tab: 'lesson' })}>설명</button>
          <button type="button" aria-pressed={view.tab === 'questions'} className={chip(view.tab === 'questions')} onClick={() => go({ tab: 'questions' })}>문제 {solvedIn(book, topic.id)}/{content.questions.length}</button>
        </div>
        {view.tab === 'lesson' ? <>
          <p className="text-sm text-[var(--text-secondary)]">{topic.summary}</p>
          <ScopeNote topicId={topic.id} />
          {content.parts.map((part, i) => <section key={part.title} className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">{i + 1}. {part.title}</h3>
            {part.text.map(line => <p key={line} className="text-sm leading-relaxed"><Prose text={line} /></p>)}
            {part.code && <CodeView code={part.code} />}
            <InputText text={part.input} />
            {part.output !== undefined && <><p className="text-xs text-[var(--text-secondary)]">출력</p><pre className={codeStyle}>{part.output}</pre></>}
            {part.code && <div className="flex flex-wrap items-start gap-2">
              <Proof language={topic.language} runs={[{ title: '실행한 결과', code: part.code, stdin: part.input ?? '', output: part.output ?? '' }]} tools={tools} />
              <button data-help="grammar-copy" type="button" className={secondary} disabled={tools.busy} onClick={() => tools.copy(part.code!, topic.language, `${topic.id}-예제${i + 1}${topic.language === 'python' ? '.py' : '.c'}`)}>편집기로 복사</button></div>}
          </section>)}
          <section className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">자주 하는 실수</h3>
            <ul className="list-none space-y-2 p-0">{content.mistakes.map(({ wrong, why }) => <li key={wrong} className="text-sm"><pre className={codeStyle}>{wrong}</pre><p className="mb-0 mt-1 leading-relaxed">{why}</p></li>)}</ul>
          </section>
          <button type="button" className={primary + ' w-full'} onClick={() => { setBook?.(old => visitTopic(markRead(old, topic.id), topic.id)); go({ tab: 'questions', only: 'all' }); }}>{book?.read[topic.id] ? '문제 풀기' : '다 읽었어요 · 문제 풀기'}</button>
        </> : <>
          <div data-help="grammar-pick" role="group" aria-label="문제 고르기" className="flex gap-1.5">
            {([['all', '전체'], ['left', '안 푼 문제'], ['wrong', '다시 풀 문제']] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={view.only === id} className={chip(view.only === id)} onClick={() => go({ only: id })}>{name}</button>)}
          </div>
          {matches.length ? <ul data-help="grammar-row" className="list-none space-y-1.5 p-0" aria-label="문제">
            {matches.map(item => <li key={item.id}><button type="button" onClick={() => go({ questionId: item.id })} className={card + ' flex w-full items-center gap-2 text-left hover:bg-[var(--bg-hover)]'}>
              <StateIcon state={state(item.id)} />
              <span className="min-w-0 flex-1"><b className="block text-sm">{content.questions.indexOf(item) + 1}. {item.title}</b><small className="text-[var(--text-secondary)]">{item.level} · {formNames[item.form]} · {state(item.id)}</small></span>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden /></button></li>)}
          </ul> : <p role="status" className={card + ' text-sm'}>{view.only === 'left' ? '이 주제의 문제를 모두 맞혔습니다.' : '다시 풀 문제가 없습니다.'}</p>}
        </>}
        <NextStep from={topic.id} open={openNext} />
      </>}

      {topic && content && question && <>
        {locked?.(question.id) ? <section className={card}><p className="text-sm">지금 치르는 코드 읽기 시험에 나온 문제입니다. 채점이 끝나면 풀이와 해설을 볼 수 있습니다.</p></section>
          : <GrammarQuestion key={question.id} question={question} draft={drafts[question.id]} setDraft={draft => setDraft(question.id, draft)} tools={tools}
          record={right => { setBook?.(old => visitTopic(recordAnswer(old, question.id, right), topic.id)); answered('grammar:' + question.id, right); }} />}
        <div data-help="grammar-move" className="flex justify-between gap-2">
          <button type="button" className={secondary} disabled={at === 0} onClick={() => go({ questionId: content.questions[at - 1].id })}>이전 문제</button>
          <button type="button" className={secondary} disabled={at === content.questions.length - 1} onClick={() => go({ questionId: content.questions[at + 1].id })}>다음 문제</button>
        </div>
        {at === content.questions.length - 1 && <NextStep from={topic.id} open={openNext} />}
      </>}
    </div>
  </div>;
}

function StateIcon({ state }: { state: string }) {
  return state === '맞힘' ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" aria-hidden /> : state === '다시 풀 문제' ? <CircleX className="h-5 w-5 shrink-0 text-rose-400" aria-hidden />
    : <Circle className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden />;
}
function TopicRow({ topic, number, solved, read, open }: { topic: GrammarTopic; number: number; solved: number; read: boolean; open(): void }) {
  const ready = topic.count > 0;
  return <button type="button" disabled={!ready} onClick={open} className={card + ' flex w-full items-center gap-2 text-left enabled:hover:bg-[var(--bg-hover)] disabled:opacity-60'}>
    <span className="w-6 shrink-0 text-center text-sm font-bold text-[var(--learning-focus)]">{number}</span>
    <span className="min-w-0 flex-1"><b className="block text-sm">{topic.title} <ScopeTag topicId={topic.id} /></b><small className="text-[var(--text-secondary)]">{topic.summary}</small></span>
    <span className="shrink-0 text-right text-xs">{ready ? <>{solved}/{topic.count}{solved === topic.count ? ' 완료' : ''}{read && <small className="block text-[var(--text-secondary)]">설명 읽음</small>}</> : '준비 중'}</span>
  </button>;
}
