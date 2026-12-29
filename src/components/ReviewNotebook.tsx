import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, NotebookPen, X } from 'lucide-react';
import { describe, emptyNotebook, maxNotes, problemId, type Mistake, type Notebook, type Problem } from '../learning/review';
import type { PracticeRunner } from '../learning/prediction';
import { memoryExamples } from '../learning/memory';
import { recursionCode } from '../learning/recursion';
import { parseBag } from '../learning/knapsack';
import { PredictionLab } from './PredictionLab';
import { RecursionPrediction } from './RecursionPrediction';
import { FibUpdateQuiz } from './FibUpdateQuiz';
import { KnapsackSpaceLab } from './KnapsackSpaceLab';
import type { SetNotebook } from './useNotebook';
import { ReviewPlan } from './ReviewPlan';
import './learningDashboard.css';
import { HelpButton } from './HelpButton';

interface Props {
  book: Notebook;
  change: SetNotebook;
  runPractice: PracticeRunner;
  busy: boolean;
  stopPractice?: () => void;
  close(): void;
}

export function Retry({ problem: p, runPractice, busy }: Pick<Props, 'runPractice' | 'busy'> & { problem: Problem }) {
  const common = { lang: p.lang, runPractice, busy };
  switch (p.kind) {
    case 'memory':
      return <PredictionLab {...common} example={memoryExamples.find(e => e.id === p.example)!} retry={p} />;
    case 'fib':
    case 'factorial':
      return <RecursionPrediction {...common} n={p.n} fib={p.kind === 'fib'}
        retryTarget={p.kind === 'fib' ? p.target : undefined}
        code={recursionCode((p.kind === 'fib' ? 'fib ' : '') + p.n, p.lang)} />;
    case 'update':
      return <FibUpdateQuiz {...common} n={p.n} retryIndex={p.index} />;
    case 'bag':
      return <KnapsackSpaceLab {...common} bag={parseBag(p.input)!} retryIndex={p.index} />;
  }
}

function Previous({ note }: { note: Mistake }) {
  const { labels } = describe(note.problem);
  return <details data-guide="note-old" className="rounded-xl bg-[var(--bg-root)] px-3">
    <summary className="cursor-pointer py-3 font-semibold">이전 답 보기 · 틀린 칸 {note.missed.filter(Boolean).length}개</summary>
    <dl className="pb-2">
      {labels.map((label,i) => <div key={label} className="flex flex-wrap justify-between gap-1 border-t border-[var(--border-subtle)] py-1.5">
        <dt>{label}</dt><dd className="font-semibold">{note.answers[i]} {note.missed[i] && <span className="ml-1 rounded bg-amber-500/20 px-1.5">오답</span>}</dd>
      </div>)}
    </dl>
  </details>;
}

function Info({ note }: { note: Mistake }) {
  const p = note.problem;
  return <>
    <h3>{p.lang === 'python' ? 'Python' : 'C17'} · {describe(p).title}</h3>
    {p.kind === 'bag' && <p className="font-mono">{p.input}</p>}
    <p className="text-xs text-[var(--text-secondary)]">
      {note.count}회 틀림 · 최근 오답 {new Date(note.wrongAt).toLocaleDateString('ko-KR')}
      {note.solvedAt && <strong className="text-[var(--learning-focus)]"> · 해결 {new Date(note.solvedAt).toLocaleDateString('ko-KR')}</strong>}
    </p>
  </>;
}

export function ReviewNotebook({ book, change, close, busy, runPractice, stopPractice }: Props) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const origin = useRef<HTMLButtonElement | null>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<'open' | 'solved' | 'plan'>('open');
  const solved = view === 'solved';
  const [retry, setRetry] = useState<string>();
  const [remove, setRemove] = useState<string>();
  const [message, setMessage] = useState('');
  const active = book.entries.find(e => problemId(e.problem) === retry);
  const deleting = book.entries.find(e => problemId(e.problem) === remove);
  const open = book.entries.filter(e => !e.solvedAt).length;
  const visible = book.entries.filter(e => !!e.solvedAt === solved);

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => {
    if (remove) cancel.current?.focus();
    else if (retry) back.current?.focus();
    else if (origin.current) {
      // 해결 상태가 바뀌면 이전 목록의 버튼이 사라지므로 새 목록에서 같은 문제를 찾는다.
      const id = origin.current.dataset.retry;
      const moved = id && body.current
        ? Array.from(body.current.querySelectorAll<HTMLButtonElement>('button[data-retry]')).find(b => b.dataset.retry === id)
        : undefined;
      (origin.current.isConnected ? origin.current : moved ?? tab.current)?.focus();
      origin.current = null;
    }
  }, [retry, remove]);

  function startRetry(button: HTMLButtonElement, id: string) {
    origin.current = button;
    setRetry(id);
    setMessage('');
  }

  function dismiss() {
    if (remove) setRemove(undefined);
    else if (retry) {
      stopPractice?.();
      if (active && view !== 'plan') setView(active.solvedAt ? 'solved' : 'open');
      setRetry(undefined);
    } else close();
  }
  function erase() {
    if (!remove || busy) return;
    change(old => remove === 'all' ? emptyNotebook :
      { ...old, entries: old.entries.filter(e => problemId(e.problem) !== remove) });
    setMessage(remove === 'all' ? '오답 노트를 비웠습니다.' : '선택한 기록을 지웠습니다.');
    setRemove(undefined);
  }

  return <dialog data-guide-zone="notes" className="study-board review-book" aria-labelledby={title} ref={dialog}
    onCancel={e => { e.preventDefault(); dismiss(); }}
    onKeyDown={e => {
      e.stopPropagation();
      if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); dismiss(); }
      if ((e.metaKey || e.ctrlKey) && ['s','Enter'].includes(e.key)) e.preventDefault();
    }}>
    <header className="flex items-center gap-2">
      {active ? <button type="button" ref={back} className="flex items-center gap-1 px-2" onClick={dismiss}>
        <ArrowLeft size={17} />목록</button> : <NotebookPen size={19} aria-hidden />}
      <h2 id={title} className="flex-1 text-base font-bold">{active ? '다시 풀기' : '오답 노트'}</h2>
      {active && stopPractice && <button className="px-2 font-bold" onClick={stopPractice}>실행 중단</button>}
      <HelpButton window="notes" />
      <button type="button" className="grid w-11 place-items-center" aria-label="오답 노트 닫기"
        onClick={() => { if (active) stopPractice?.(); close(); }}><X size={19} /></button>
    </header>
    {remove && <div className="study-body space-y-3">
      <p role="alert">{deleting ? describe(deleting.problem).title + ' 기록을 지울까요?' :
        '해결한 문제를 포함해 오답 노트 ' + book.entries.length + '개를 모두 지울까요?'}</p>
      <p>학습 진도, 파일, 기존 백업과 복원 전 사본은 그대로 남습니다.</p>
      <div className="flex gap-2">
        <button ref={cancel} type="button" className="flex-1 bg-[var(--bg-surface)]" onClick={dismiss}>취소</button>
        <button type="button" className="flex-1 bg-rose-700 text-white" disabled={busy} onClick={erase}>삭제 확인</button>
      </div>
    </div>}
    {active && <div className="study-body scroll-pane space-y-3">
      <div aria-live="polite" className="space-y-1 rounded-xl bg-sky-500/10 p-3"><Info note={active} /></div>
      <Previous note={active} />
      <div data-guide="note-again"><Retry problem={active.problem} runPractice={runPractice} busy={busy} /></div>
    </div>}
    <div hidden={!!remove || !!active} className="study-content">
      <div data-guide="note-tabs" role="group" aria-label="오답 노트 보기" className="study-filters">
        {(['open', 'solved', 'plan'] as const).map(value => <button type="button" key={value}
          ref={value === view ? tab : undefined} aria-pressed={value === view}
          onClick={() => { setView(value); setMessage(''); if (body.current) body.current.scrollTop = 0; }}>
          {value === 'plan' ? '복습 추천' : value === 'solved' ? '해결 ' + (book.entries.length-open) : '복습할 문제 ' + open}
        </button>)}
      </div>
      <div ref={body} className="study-body scroll-pane space-y-3">
        {book.entries.length >= maxNotes && <p role="alert">{maxNotes}문제가 찼습니다. 새 문제를 기록하려면 일부 기록을 삭제하세요.</p>}
        {message && <p role="status">{message}</p>}
        {view === 'plan' ? <ReviewPlan book={book} busy={busy} retry={startRetry} /> : <>
          <p className="text-[var(--text-secondary)]">같은 문제는 마지막 오답과 횟수를 남깁니다. 다시 맞히면 해결로 이동합니다.</p>
          {!visible.length && <section className="space-y-2 py-6">
            <h3>{solved ? '아직 해결한 문제가 없습니다.' : '복습할 문제가 없습니다.'}</h3>
            <p>{solved ? '틀린 문제를 다시 맞히면 여기에 보입니다.' :
              '메모리, 재귀 호출, 피보나치 갱신, 배낭 선택을 예측하고 실행해서 비교해 보세요. 틀린 문제만 기록됩니다.'}</p>
          </section>}
          {visible.map(note => {
            const id = problemId(note.problem);
            return <section className="space-y-2" key={id}>
              <Info note={note} />
              <Previous note={note} />
              <div className="flex justify-between gap-2">
                <button data-guide="note-drop" type="button" className="px-3 text-[var(--text-secondary)]" disabled={busy}
                  onClick={e => { origin.current = e.currentTarget; setRemove(id); }}>기록 삭제</button>
                <button data-guide="note-retry" type="button" data-retry={id} className="study-action px-5 font-bold" disabled={busy}
                  onClick={e => startRetry(e.currentTarget, id)}>다시 풀기</button>
              </div>
            </section>;
          })}
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[var(--text-secondary)]">
            <span>전체 백업에 포함 · {book.entries.length} / {maxNotes}문제</span>
            {!!book.entries.length && <button data-guide="note-clear" type="button" className="px-2" disabled={busy}
              onClick={e => { origin.current = e.currentTarget; setRemove('all'); }}>노트 전체 삭제</button>}
          </div>
        </>}
      </div>
    </div>
  </dialog>;
}
