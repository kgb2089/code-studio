import { useId, useLayoutEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronRight, Clock, LayoutDashboard, ListChecks, Search, X } from 'lucide-react';
import { learningSummary, type Scope } from '../learning/dashboard';
import { activities, type Activity, type LearningProgress } from '../learning/progress';
import { DailyLink, DailyStudy, useToday, type SolvedDays } from './DailyStudy';
import type { DailyLog } from '../learning/daily';
import type { SetDailyLog } from './useNotebook';
import './learningDashboard.css';
import { HelpButton } from './HelpButton';

const scopes = { all: '전체', 'data-structure': '자료구조', algorithm: '알고리즘' } as const;
const dateFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });

interface Props {
  dailyLog?: DailyLog;
  solvedDays?: SolvedDays;
  setDailyLog?: SetDailyLog;
  progress: LearningProgress;
  currentId: string;
  draft: boolean;
  close(): void;
  go(id: string, section: Activity): void;
}

function StudyDate({ value }: { value: number }) {
  return <time dateTime={new Date(value).toISOString()}>{dateFormat.format(value)}</time>;
}

export function LearningDashboard({ solvedDays, dailyLog, setDailyLog, progress, currentId, draft, close, go }: Props) {
  const title = useId();
  const today = useToday();
  const [dailyOpen, setDailyOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const dailyButton = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!dailyOpen && dailyButton.current) {
      dailyButton.current.focus();
      dailyButton.current = null;
    }
  }, [dailyOpen]);
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  const [scope, setScope] = useState<Scope>('all');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState<{ id: string; section: Activity; title: string }>();
  const summary = learningSummary(progress, scope);
  const { done, total, topicCount, completed, remainingCount, recent, unfinished } = summary;
  const pct = Math.round(100 * done / total);
  const matching = unfinished.filter(row => row.title.toLowerCase().includes(query.trim().toLowerCase()));

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);

  useLayoutEffect(() => {
    if (pending) backButton.current?.focus();
    else if (returnTo.current) {
      returnTo.current.focus();
      returnTo.current = null;
    }
  }, [pending]);

  function visit(button: HTMLButtonElement, row: { id: string; title: string }, section: Activity) {
    if (draft && row.id !== currentId) {
      // 터치나 클릭이 브라우저의 활성 요소를 바꾸지 않아도 선택한 버튼으로 돌아간다.
      returnTo.current = button;
      setPending({ id: row.id, title: row.title, section });
    } else go(row.id, section);
  }

  function dismiss() {
    if (confirming) setConfirming(false);
    else if (dailyOpen) setDailyOpen(false);
    else if (pending) setPending(undefined);
    else close();
  }

  return <dialog data-guide-zone="dashboard" ref={dialog} aria-labelledby={title} className="study-board"
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss();
      }
      if ((event.ctrlKey || event.metaKey) && ['Enter', 's'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">
      <LayoutDashboard size={19} aria-hidden />
      <h2 id={title} className="flex-1 text-base font-bold">{dailyOpen ? '학습 목표와 일별 기록' : '개인 학습 대시보드'}</h2>
      <HelpButton window="dashboard" />
      <button type="button" aria-label="대시보드 닫기" className="grid place-items-center w-11" onClick={close}><X size={19} /></button>
    </header>

    {pending && <div role="alert" className="p-5 space-y-4">
      <p>아직 적용하지 않은 입력이 있습니다. <strong>{pending.title}</strong> 주제로 이동하면 이 입력이 사라집니다.</p>
      <div className="flex flex-wrap gap-2">
        <button ref={backButton} type="button" className="px-3" onClick={() => setPending(undefined)}>돌아가기</button>
        <button type="button" className="study-action px-3" onClick={() => go(pending.id, pending.section)}>입력 버리고 이동</button>
      </div>
    </div>}
    {dailyOpen && dailyLog && setDailyLog && <DailyStudy key={today} today={today} log={dailyLog} solved={solvedDays}
      change={setDailyLog} back={dismiss} confirming={confirming} confirm={setConfirming} />}
    <div hidden={!!pending || dailyOpen} className="study-content">
      <div data-guide="dash-scope" className="study-filters" role="group" aria-label="학습 분야">
        {(Object.keys(scopes) as Scope[]).map(key =>
          <button type="button" key={key} aria-pressed={scope === key} onClick={() => {
            setScope(key); setExpanded(false); setQuery('');
            if (body.current) body.current.scrollTop = 0;
          }}>{scopes[key]}</button>)}
      </div>
      <div ref={body} className="study-body scroll-pane">
        <section data-guide="dash-total" className="study-totals" aria-label="학습 요약" aria-live="polite">
          <div className="study-metrics">
            <div>실습 진도<strong>{pct}%</strong></div>
            <div>완료한 주제<strong>{completed.length}<small> / {topicCount}개</small></strong></div>
            <div>남은 실습<strong>{remainingCount}<small>개</small></strong></div>
          </div>
          <progress aria-label="실습 완료 수" max={total} value={done} />
          <p>전체 실습 {total}개 중 {done}개 완료</p>
        </section>
        {dailyLog && setDailyLog && <DailyLink log={dailyLog} today={today} solved={solvedDays}
          open={button => { dailyButton.current = button; setDailyOpen(true); }} />}
        <div className="study-columns">
          <section data-guide="dash-recent" aria-label="최근 학습">
            <h3><Clock size={16} aria-hidden />최근 학습</h3>
            {!recent.length && <p className="study-empty">실습을 시작하면 최근 주제 3개가 여기에 표시됩니다.</p>}
            {recent.map(row => <button key={row.id} type="button" className="study-link"
              aria-label={row.title + ' 이어보기'} onClick={event => visit(event.currentTarget, row, 'steps')}>
              <span><b>{row.title}</b><small>{row.item.language === 'c' ? 'C17' : 'Python'} · {row.item.step + 1}단계 · <StudyDate value={row.item.updatedAt} /></small></span>
              <ChevronRight size={16} aria-hidden />
            </button>)}
          </section>
          <section data-guide="dash-done" aria-label="완료한 주제">
            <h3><CheckCircle2 size={16} aria-hidden />완료한 주제</h3>
            {!completed.length && <p className="study-empty">단계 실습, 예제 코드, 연습 문제를 모두 완료하면 여기에 표시됩니다.</p>}
            {(expanded ? completed : completed.slice(0, 3)).map(row => <button key={row.id} type="button"
              className="study-link" aria-label={row.title + ' 복습하기'} onClick={event => visit(event.currentTarget, row, 'steps')}>
              <span><b>{row.title}</b><small><StudyDate value={row.completedAt!} /> 완료</small></span>
              <span className="study-revisit">복습</span>
            </button>)}
            {completed.length > 3 && <button type="button" className="w-full font-semibold" aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}>{expanded ? '목록 접기' : '완료한 주제 ' + completed.length + '개 모두 보기'}</button>}
          </section>
        </div>
        <section aria-label="남은 실습">
          <div className="study-remaining">
            <h3><ListChecks size={18} aria-hidden />남은 실습</h3>
            {!!unfinished.length && <label data-guide="dash-search" className="study-search">
              <Search size={15} aria-hidden />
              <input type="search" aria-label="남은 주제 검색" placeholder="주제 검색" value={query}
                onChange={e => setQuery(e.target.value)} />
            </label>}
          </div>
          {!unfinished.length ? <p className="study-empty">{scopes[scope]} 실습을 모두 마쳤습니다.</p>
            : !matching.length ? <p className="study-empty" role="status">일치하는 주제가 없습니다.</p>
            : matching.map(row => <div className="study-row" key={row.id}>
              <div><small>{scopes[row.category]} · {row.item ? '진행 중' : '시작 전'}</small><b>{row.title}</b></div>
              <div data-guide="dash-left" className="study-targets">{row.remaining.map(key =>
                <button type="button" key={key} aria-label={row.title + ' · ' + activities[key]}
                  onClick={event => visit(event.currentTarget, row, key)}>{activities[key]}</button>)}</div>
            </div>)}
        </section>
      </div>
    </div>
  </dialog>;
}
