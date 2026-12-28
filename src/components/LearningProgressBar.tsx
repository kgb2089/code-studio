import { useState } from 'react';
import { Check, ChevronDown, LayoutDashboard, Library, LocateFixed, NotebookPen } from 'lucide-react';
import { activities, activityIds, type Activity, type TopicProgress } from '../learning/progress';

interface Props {
  title: string;
  item?: TopicProgress;
  index: number;
  count: number;
  hasRecords: boolean;
  longInput: boolean;
  jump(section: string): void;
  openNotes?: () => void;
  unsolved?: number;
  full?: boolean;
  openBank(): void;
  openDashboard(): void;
  toggle(id: Activity): void;
  reset(all: boolean): void;
}

export function CompletionButton({ activity, item, toggle }: Pick<Props, 'item' | 'toggle'> & { activity: Activity }) {
  const date = item?.completed[activity];
  return <button type="button" className="learning-check" aria-pressed={!!date}
    aria-label={activities[activity] + ' 완료'} onClick={() => toggle(activity)}>
    <span className="flex items-center gap-2">
      <span className="learning-tick">{date && <Check size={14} aria-hidden />}</span>
      {activities[activity]} 완료
    </span>
    {date && <time className="text-[11px]" dateTime={new Date(date).toISOString()}>
      {new Date(date).toLocaleDateString('ko-KR')}
    </time>}
  </button>;
}

export function LearningProgressBar({ title, item, index, count, hasRecords, longInput, jump, openBank, openNotes, unsolved, full, openDashboard, toggle, reset }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [confirm, setConfirm] = useState<'topic' | 'all'>();
  const done = Object.keys(item?.completed ?? {}).length;
  return <section aria-label="학습 진도" className="learning-progress rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs">
    <div className="flex flex-wrap items-center gap-1">
      <button data-help="learn-progress" type="button" aria-expanded={expanded} aria-label="학습 진도 관리"
        className="flex-1 min-w-[96px] text-left px-1 font-semibold"
        onClick={() => { setExpanded(!expanded); setConfirm(undefined); }}>
        <span className="flex items-center justify-between gap-1">
          <span aria-live="polite">{done === activityIds.length ? '주제 완료' : '실습'} {done}/{activityIds.length}</span>
          <ChevronDown size={15} aria-hidden className={expanded ? 'rotate-180' : ''} />
        </span>
        <span className="flex mt-1.5 gap-1" aria-hidden>
          {activityIds.map(id => <span key={id} className="h-1 flex-1 rounded" style={{
            background: item?.completed[id] ? 'var(--learning-focus)' : 'var(--border-strong)',
          }} />)}
        </span>
      </button>
      <button type="button" className="flex items-center justify-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2 font-semibold"
        onClick={() => jump('steps')} aria-label="이어서 학습">
        <LocateFixed size={14} aria-hidden /> {index + 1}단계 이어보기
      </button>
      <button data-help="learn-board" type="button" className="study-open" aria-haspopup="dialog" onClick={openDashboard}>
        <LayoutDashboard size={15} aria-hidden />대시보드
      </button>
      <button data-help="learn-bank" type="button" className="study-open" aria-haspopup="dialog" onClick={openBank}>
        <Library size={15} aria-hidden />문제은행
      </button>
      {openNotes && <button data-help="learn-notes" type="button" className="study-open" aria-haspopup="dialog" aria-label="오답 노트" onClick={openNotes}>
        <NotebookPen size={15} aria-hidden />오답 노트<span aria-label="복습할 문제 수">{unsolved}</span>
      </button>}
    </div>
    {full && <p role="alert">오답 노트가 가득 차 새 문제는 기록되지 않습니다. 노트에서 일부 기록을 삭제하세요.</p>}
    {longInput && <p role="status">긴 입력은 현재 화면에서만 사용합니다. 다시 열면 기본 입력의 첫 단계로 돌아갑니다.</p>}
    {expanded && <div className="border-t border-[var(--border-subtle)] mt-1 pt-2">
      <p className="font-semibold">{title} · {index + 1}/{count}단계</p>
      <p className="text-[var(--text-secondary)]">마친 실습을 직접 표시하세요. 한 번 더 누르면 취소됩니다.</p>
      {activityIds.map(id => <CompletionButton key={id} activity={id} item={item} toggle={toggle} />)}
      {confirm ? <div className="mt-2 rounded-lg bg-[var(--bg-root)] p-2">
        <p role="alert">{confirm === 'all' ? '모든 주제' : title}의 학습 위치와 완료 기록을 지울까요? 프로젝트 파일은 유지됩니다.</p>
        <div className="flex gap-2">
          <button type="button" className="flex-1 rounded-lg bg-[var(--bg-elevated)]" onClick={() => setConfirm(undefined)}>취소</button>
          <button type="button" className="flex-1 rounded-lg bg-rose-700 text-white"
            onClick={() => { reset(confirm === 'all'); setConfirm(undefined); }}>기록 지우기</button>
        </div>
      </div> : <div className="flex flex-wrap gap-x-3 text-[var(--text-secondary)]">
        <button type="button" disabled={!item} onClick={() => setConfirm('topic')}>이 주제 초기화</button>
        <button type="button" disabled={!hasRecords} onClick={() => setConfirm('all')}>전체 진도 초기화</button>
      </div>}
    </div>}
  </section>;
}
