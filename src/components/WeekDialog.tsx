import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChartColumn, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { shiftDay } from '../learning/daily';
import { weightNames } from '../learning/examScope';
import type { Records, WeekLog } from '../learning/week/log';
import { firstWeek, placeOf, untouched, weekReport, weekStart, type Total, type WeekReport } from '../learning/week/report';
import { useToday } from './DailyStudy';
import { HelpButton } from './HelpButton';
import './learningDashboard.css';
import './exam.css';
import './week.css';

interface Props {
  close(): void;
  log?: WeekLog;
  records: Records;
  /** CS 이론을 숨기지 않았는가 */
  theory: boolean;
  /** 오늘의 복습에 남은 문제 */
  left: number;
  openToday(): void;
  /** 주제를 그 분야의 화면에서 연다. wrong이면 틀린 채로 남은 문제부터 보인다. */
  go(topic: string, wrong: boolean): void;
}

const names = ['월', '화', '수', '목', '금', '토', '일'];
const dayName = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`;
const rate = (right: number, tries: number) => Math.round(100 * right / tries);
const weekName = (start: string, now: string) => start === now ? '이번 주' : start === shiftDay(now, -7) ? '지난주' : `${Math.round((Date.parse(now) - Date.parse(start)) / 604800000)}주 전`;

/** 맨 위의 한두 문장. 숫자를 읽지 않아도 어땠는지 알 수 있게 한다. */
export function summaryOf({ total, groups, weak }: WeekReport, name: string): string {
  if (!total.days) return `${name}에는 공부한 기록이 없습니다.`;
  if (!total.tries) return `${name}에는 ${total.days}일 공부했습니다. 푼 문제는 없습니다.`;
  return `${name}에는 ${total.days}일 공부하고 ${total.tries}번 풀어 ${rate(total.right, total.tries)}%를 맞혔습니다. 가장 많이 푼 것은 ${groups[0].name}${weak[0] ? `, 가장 많이 틀린 것은 ${weak[0].title}` : ''}입니다.`;
}

function Metrics({ total, before, past }: { total: Total; before: Total; past: string }) {
  const rows: [string, string, string, string][] = [
    ['공부한 날', String(total.days), '일', `${before.days}일`], ['푼 횟수', String(total.tries), '번', `${before.tries}번`],
    ['맞힌 비율', total.tries ? String(rate(total.right, total.tries)) : '-', total.tries ? '%' : '', before.tries ? `${rate(before.right, before.tries)}%` : '없음'], ['새로 맞힌 문제', String(total.fresh), '개', `${before.fresh}개`],
  ];
  return <dl className="week-metrics">{rows.map(([name, value, unit, old]) => <div key={name}><dt>{name}</dt><dd><strong>{value}<small>{unit}</small></strong><span>{past} {old}</span></dd></div>)}</dl>;
}
function Days({ days, today }: { days: WeekReport['days']; today: string }) {
  const peak = Math.max(1, ...days.map(row => row.tries));
  return <ol className="week-days" aria-label="날마다 푼 횟수">{days.map(({ day, tries, right, studied }, i) => <li key={day} data-today={day === today || undefined} aria-label={`${names[i]}요일 ${dayName(day)}, ${day > today ? '아직 오지 않은 날' : tries ? `${tries}번 풀어 ${right}번 맞힘` : studied ? '문제 없이 공부함' : '기록 없음'}`}>
    <span className="week-count" aria-hidden>{tries || (studied ? '✓' : '')}</span>
    <span className="week-column" aria-hidden>{tries > 0 && <i style={{ height: `${Math.max(6, 100 * tries / peak)}%` }}>{tries > right && <u className="week-wrong" style={{ flexGrow: tries - right }} />}{right > 0 && <u className="week-right" style={{ flexGrow: right }} />}</i>}</span>
    <b aria-hidden>{names[i]}</b><small aria-hidden>{Number(day.slice(8))}</small></li>)}</ol>;
}

export function WeekDialog({ close, log, records, theory, left, openToday, go }: Props) {
  const today = useToday(), title = useId(), dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null);
  const now = weekStart(today), [picked, setPicked] = useState<string>(), start = picked && picked < now ? picked : now;
  const first = useMemo(() => firstWeek(log, records, today), [log, records, today]);
  const report = useMemo(() => weekReport(log, records, start, today, { theory }), [log, records, start, today, theory]);
  const fresh = useMemo(() => start === now ? untouched(records, report.groups.map(group => group.name), theory) : [], [records, report, theory, start === now]);
  const { total, before, until, groups, weak, others, rough } = report, name = weekName(start, now), past = until ? '지난주 이맘때' : '그 전주';
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  const move = (weeks: number) => { setPicked(shiftDay(start, weeks * 7)); if (body.current) body.current.scrollTop = 0; };
  const most = Math.max(1, ...groups.map(group => group.tries));

  return <dialog data-guide-zone="week" ref={dialog} aria-labelledby={title} className="study-board exam-board week-board" onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if ((event.metaKey || event.ctrlKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2"><ChartColumn size={19} aria-hidden /><h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">주간 학습 보고서</h2>
      <HelpButton window="week" /><button type="button" className="grid w-11 place-items-center" aria-label="주간 학습 보고서 닫기" onClick={close}><X size={19} /></button></header>
    <div data-guide="week-move" className="week-move" role="group" aria-label="볼 주"><button type="button" aria-label="이전 주" disabled={start <= first} onClick={() => move(-1)}><ChevronLeft size={20} aria-hidden /></button>
      <p aria-live="polite"><b>{name}</b><span>{dayName(start)} ~ {dayName(shiftDay(start, 6))}</span></p><button type="button" aria-label="다음 주" disabled={start >= now} onClick={() => move(1)}><ChevronRight size={20} aria-hidden /></button></div>
    <div ref={body} className="study-body scroll-pane exam-body">
      <section data-guide="week-total" className="study-totals" aria-label="한 주 요약"><p className="week-summary">{summaryOf(report, name)}</p><Metrics total={total} before={before} past={past} /></section>
      {total.days > 0 && <section data-guide="week-days" className="exam-stack"><h3>날마다 푼 횟수</h3><Days days={report.days} today={today} />
        <p className="week-key"><span><i className="week-right" />맞힘</span><span><i className="week-wrong" />틀림</span>{report.days.some(row => row.studied && !row.tries) && <span>✓ 문제 없이 공부함</span>}</p>
        {rough && <p className="exam-note">{log ? `${dayName(log.since)} 전의 날은 ` : ''}남은 기록으로 어림한 것이라 실제로 푼 것보다 적을 수 있습니다. 여러 번 푼 문제는 처음 맞힌 때와 마지막에 푼 때만 남아 있습니다.</p>}</section>}
      {groups.length > 0 && <section data-guide="week-group" className="exam-stack"><h3>과목마다</h3><ul className="week-groups">{groups.map(({ name, tries, right }) => <li key={name}><b>{name}</b><span>{tries}번 · {rate(right, tries)}%</span>
        <i aria-hidden>{right > 0 && <u className="week-right" style={{ width: `${100 * right / most}%` }} />}{tries > right && <u className="week-wrong" style={{ width: `${100 * (tries - right) / most}%` }} />}</i></li>)}</ul></section>}
      {weak.length > 0 && <section data-guide="week-weak" className="exam-stack"><h3>많이 틀린 주제</h3><ul className="exam-list">{weak.map(({ topic, title, group, tries, wrong, weight, left }) => { const shown = <span><b>{title}{weight > 0 && <em aria-label={`임용 중요도 ${weightNames[weight]}`}> {'★'.repeat(weight)}</em>}</b><small>{group} · {tries}번 가운데 {wrong}번 틀림{left ? ` · 다시 풀 문제 ${left}개` : ''}</small></span>;
        return <li key={topic}>{placeOf(topic) ? <button type="button" className="exam-line week-line" onClick={() => go(topic, left > 0)}>{shown}<ChevronRight size={16} aria-hidden /></button> : <div className="exam-line week-line">{shown}</div>}</li>; })}</ul></section>}
      {start === now && (left > 0 || fresh.length > 0) && <section data-guide="week-next" className="exam-stack"><h3>이어서 할 것</h3><ul className="exam-list">
        {left > 0 && <li><button type="button" className="exam-line week-line" onClick={openToday}><span><b>오늘의 복습 {left}문제</b><small>전에 틀린 문제를 다시 풀 때가 되었습니다.</small></span><ChevronRight size={16} aria-hidden /></button></li>}
        {fresh.map(({ topic, title, group }) => <li key={topic}><button type="button" className="exam-line week-line" onClick={() => go(topic, false)}><span><b>{title}<em aria-label="임용 중요도 높음"> ★★★</em></b><small>{group} · 기출이 많고 아직 맞힌 문제 없음</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul></section>}
      {others.length > 0 && <section data-guide="week-other" className="exam-stack"><h3>그 밖에 한 것</h3><ul className="week-others">{others.map(({ name, count }) => <li key={name}>{name} <b>{count}</b></li>)}</ul></section>}
      <p className="exam-note week-rule">한 주는 월요일에 시작합니다. 같은 문제를 다시 풀면 푼 횟수에 또 셉니다.{until ? ' 아직 끝나지 않은 주는 지난주의 같은 요일까지와 견줍니다.' : ''}</p>
    </div>
  </dialog>;
}
