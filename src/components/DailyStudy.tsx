import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronRight, Target } from 'lucide-react';
import { changeGoal, completionLabel, daySummary, emptyDaily, localDay, maxGoal, predictionNames,
  shiftDay, validDay, type DailyLog } from '../learning/daily';
import type { SetDailyLog } from './useNotebook';

export function useToday() {
  const [today, setToday] = useState(() => localDay());
  useEffect(() => {
    let timer: number;
    function refresh() {
      const now = new Date();
      setToday(localDay(now));
      const next = new Date(now);
      next.setHours(24, 0, 0, 0);
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, next.getTime() - now.getTime());
    }
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}

function status(row: ReturnType<typeof daySummary>) {
  if (!row.goal) return row.total + '회 · 목표 없음';
  return row.total + ' / ' + row.goal + '회' + (row.reached ? ' · 목표 달성' : '');
}

export type SolvedDays = Record<string, number>;
const noDays: SolvedDays = {};

export function DailyLink({ log, today, solved = noDays, open }: { log: DailyLog; today: string; solved?: SolvedDays; open(button: HTMLButtonElement): void }) {
  return <button data-guide="dash-daily" className="study-link daily-link" type="button" aria-label="학습 목표와 일별 기록"
    onClick={e => open(e.currentTarget)}>
    <Target size={18} aria-hidden />
    <span className="flex-1"><b>학습 목표와 일별 기록</b><small>오늘 {status(daySummary(log, today, solved[today]))} · 전체 분야</small></span>
    <ChevronRight size={17} aria-hidden />
  </button>;
}

interface Props {
  log: DailyLog;
  /** 날짜별로 처음 맞힌 문법 문제 수 */
  solved?: SolvedDays;
  change: SetDailyLog;
  today: string;
  back(): void;
  confirming: boolean;
  confirm(value: boolean): void;
}

export function DailyStudy({ log, solved = noDays, change, today, back, confirming, confirm }: Props) {
  const [input, setInput] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [message, setMessage] = useState('');
  const backButton = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);
  const erase = useRef<HTMLButtonElement>(null);
  const current = daySummary(log, today, solved[today]);
  const value = input ?? (current.goal ? String(current.goal) : '');
  const valid = /^[1-9]\d?$/.test(value) && Number(value) <= maxGoal;
  const day = selected ?? today;
  const detail = daySummary(log, day, solved[day]);
  const record = log.days[day];
  const week = Array.from({length:7}, (_,i) => shiftDay(today, i-6)).map(date => daySummary(log, date, solved[date]));
  const peak = Math.max(1, ...week.map(row => row.total));
  const canClear = Object.keys(log.days).length > 0 || Object.keys(log.goals).length > 0;

  useLayoutEffect(() => { backButton.current?.focus(); }, []);
  useLayoutEffect(() => {
    if (confirming) cancel.current?.focus();
    else if (wasConfirming.current) (erase.current ?? backButton.current)?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  function save(goal: number) {
    const date = localDay();
    change(old => changeGoal(old, date, goal));
    setInput(undefined);
    setMessage(goal ? '오늘부터 하루 ' + goal + '회가 목표입니다.' : '오늘부터 목표를 해제했습니다.');
  }
  function choose(date: string) {
    if (validDay(date) && date <= today) setSelected(date === today ? undefined : date);
  }

  return <div className="study-body daily-study scroll-pane space-y-3">
    {confirming && <section role="alert" className="space-y-3">
      <h3>학습 목표와 모든 날짜의 기록을 지울까요?</h3>
      <p>진도와 오답 노트는 유지됩니다. 이전 백업과 복원 전 사본에는 기록이 남을 수 있습니다.</p>
      <div className="flex gap-2">
        <button type="button" ref={cancel} className="flex-1" onClick={() => confirm(false)}>취소</button>
        <button type="button" className="flex-1 bg-rose-700 text-white" onClick={() => {
          change(emptyDaily);
          setSelected(undefined);
          setInput(undefined);
          setMessage('목표와 일별 기록을 지웠습니다.');
          confirm(false);
        }}>삭제 확인</button>
      </div>
    </section>}
    <div hidden={confirming} className="space-y-3">
      <button type="button" className="flex items-center gap-1 font-semibold" ref={backButton} onClick={back}>
        <ArrowLeft size={16} aria-hidden />진도 요약으로</button>
      <section data-guide="day-today" className="study-totals space-y-2" aria-label="오늘의 학습">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <strong className="flex items-center gap-1"><Target size={16} aria-hidden />오늘의 학습</strong>
          <time dateTime={today}>{today}</time>
        </div>
        <div className="text-xl font-bold" aria-live="polite">{status(current)}</div>
        {current.goal > 0 && <progress max={current.goal} value={Math.min(current.total,current.goal)} aria-label="오늘 목표 진행률" />}
        <p>실습 완료 {current.completed}개 · 예측 비교 {current.predictions}회{current.grammar > 0 && ` · 문법 문제 ${current.grammar}개`}</p>
      </section>
      <section className="space-y-2">
        <h3>하루 목표</h3>
        <form data-guide="day-goal" className="flex flex-wrap items-center gap-2" onSubmit={e => { e.preventDefault(); if (valid) save(Number(value)); }}>
          <label className="flex items-center gap-1"><input aria-label="하루 목표 횟수" type="text" inputMode="numeric"
            placeholder="1~99" className="w-20" value={value} aria-invalid={input !== undefined && !valid}
            onChange={e => { setInput(e.target.value); setMessage(''); }} />회</label>
          <button className="study-action px-3 font-semibold" disabled={!valid || Number(value) === current.goal}>목표 저장</button>
          {current.goal > 0 && <button type="button" className="px-2" onClick={() => save(0)}>목표 해제</button>}
        </form>
        {input !== undefined && !valid && <p role="alert">1부터 {maxGoal}까지 정수로 입력하세요.</p>}
        {message && <p role="status" className="font-semibold text-[var(--learning-focus)]">{message}</p>}
        <p>오늘부터 매일 적용됩니다. 전체 분야에서 실습 완료 한 개와 예측 비교 한 번을 각각 1회로 셉니다. 문법 문제는 처음 맞힌 날 1회로 셉니다.</p>
      </section>
      <section aria-label="최근 7일" className="space-y-2">
        <h3><CalendarDays size={16} aria-hidden />최근 7일</h3>
        <div data-guide="day-week" className="daily-week">
          {week.map(row => <button key={row.day} type="button" aria-pressed={day === row.day}
            aria-label={row.day + ' · ' + status(row)} onClick={() => choose(row.day)}>
            <b>{row.total}</b>
            <span className="daily-bar" aria-hidden><span style={{height: row.total ? Math.max(5, row.total / peak * 100) + '%' : 0}} /></span>
            <span>{row.day === today ? '오늘' : Number(row.day.slice(-2)) + '일'}</span>
            <span className="h-4">{row.reached ? '✓' : ''}</span>
          </button>)}
        </div>
        <p className="text-xs text-[var(--text-secondary)]">막대는 활동 횟수, ✓는 그날의 목표 달성을 뜻합니다.</p>
      </section>
      <section className="space-y-2" aria-label="날짜별 활동">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h3>날짜별 활동</h3>
          <div data-guide="day-date" className="flex flex-wrap items-center gap-1">
            <input type="date" value={day} max={today} aria-label="기록 날짜" onChange={e => choose(e.target.value)} />
            <button type="button" className="px-2" onClick={() => choose(today)}>오늘</button>
          </div>
        </div>
        <p className="font-semibold" aria-live="polite">{day} · {status(detail)}</p>
        {detail.grammar > 0 && <p>처음 맞힌 문법 문제 {detail.grammar}개</p>}
        {!record ? !detail.grammar && <p>이 날짜에 저장된 활동이 없습니다.</p> : <>
          <p>실습 완료 {detail.completed}개 · 예측 비교 {detail.predictions}회</p>
          <ul>{record.completed.map(key => <li key={key}>{completionLabel(key)}</li>)}
            {Object.entries(record.predictions).map(([key,n]) =>
              <li key={key}>{predictionNames[key as keyof typeof predictionNames]} 예측 비교 · {n}회</li>)}
          </ul>
        </>}
      </section>
      <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
        기기 날짜 기준입니다. 같은 실습은 하루 한 번만 세며 당일 완료 취소는 차감합니다.
        정답과 오답, 다시 풀기를 포함해 비교를 마칠 때마다 기록합니다. 이전 버전의 활동은 소급하지 않습니다.
      </div>
      {canClear && <button data-guide="day-clear" type="button" ref={erase} className="px-2" onClick={() => confirm(true)}>목표와 일별 기록 삭제</button>}
    </div>
  </div>;
}
