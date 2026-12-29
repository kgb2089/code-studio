import { useEffect, useState, type ReactNode } from 'react';
import { Pause, Play, Timer } from 'lucide-react';
import { isPaused, remaining, type Clocked } from '../learning/exam/records';
import type { Exam } from './useExam';
import type { Reading } from './useReading';

export const clock = (ms: number) => {
  const all = Math.ceil(ms / 1000), hour = Math.floor(all / 3600), pad = (n: number) => String(n).padStart(2, '0');
  return `${hour ? hour + ':' : ''}${pad(Math.floor(all / 60) % 60)}:${pad(all % 60)}`;
};
/** 글자만 1초마다 바꾼다. 편집기와 다른 화면은 다시 그리지 않는다. */
export function TimeLeft({ sheet }: { sheet: Clocked }) {
  const [, tick] = useState(0), running = !isPaused(sheet) && !sheet.handed;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick(n => n + 1), 500);
    return () => window.clearInterval(timer);
  }, [running]);
  const left = remaining(sheet);
  return <b role="timer" aria-label="남은 시간" className={`tabular-nums ${running && left <= 300000 ? 'text-rose-400' : ''}`}>{clock(left)}</b>;
}

const button = 'flex min-h-9 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 font-semibold hover:bg-[var(--bg-hover)]';

/** 시험을 치르는 동안 어느 화면에서나 보이는 줄 */
export function ExamBar({ exam }: { exam: Exam }) {
  const { sheet } = exam;
  if (!sheet) return null;
  const paused = isPaused(sheet);
  return <section aria-label="모의시험 진행" className="ide-chrome flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]">
    <Timer size={15} aria-hidden className="text-sky-400" />
    {sheet.handed ? <><span className="flex-1 font-semibold">{exam.grading ? `모의시험 채점 중 · ${exam.grading.done}/${exam.grading.total}` : '제출한 모의시험의 채점이 남아 있습니다.'}</span>
      <button type="button" className={button} onClick={() => exam.show()}>채점 보기</button></> : <>
      <span className="flex flex-1 items-center gap-1.5 sm:flex-none">{paused ? '멈춤' : '모의시험'} <TimeLeft sheet={sheet} /></span>
      <div role="group" aria-label="시험 문제" className="hidden flex-1 flex-wrap gap-1 sm:flex">{sheet.problems.map((id, i) => <button key={id} type="button" className={`${button} min-w-9 justify-center`} aria-label={`${i + 1}번 문제 보기`} disabled={paused} onClick={() => exam.show(id)}>{i + 1}</button>)}</div>
      <button type="button" className={button} onClick={paused ? exam.resume : exam.pause}>{paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}{paused ? '이어서 풀기' : '멈춤'}</button>
      <button type="button" className={button} onClick={() => exam.show()}>시험지</button></>}
  </section>;
}

/** 코드 읽기 시험의 창을 닫은 동안 보이는 줄 */
export function ReadingBar({ reading }: { reading: Reading }) {
  const { sheet } = reading;
  if (!sheet) return null;
  const paused = isPaused(sheet);
  return <section aria-label="코드 읽기 시험 진행" className="ide-chrome flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]">
    <Timer size={15} aria-hidden className="text-sky-400" />
    {sheet.handed ? <span className="flex-1 font-semibold">{reading.grading ? '코드 읽기 시험을 채점하고 있습니다.' : '제출한 코드 읽기 시험의 채점이 남아 있습니다.'}</span>
      : <span className="flex flex-1 items-center gap-1.5">{paused ? '멈춤' : '코드 읽기 시험'} <TimeLeft sheet={sheet} /></span>}
    {!sheet.handed && <button type="button" className={button} onClick={paused ? reading.resume : reading.pause}>{paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}{paused ? '이어서 풀기' : '멈춤'}</button>}
    <button type="button" className={button} onClick={reading.show}>{sheet.handed ? '채점 보기' : '시험지'}</button>
  </section>;
}

/** 화면을 받지 못했을 때. 시험의 시간과 코드는 이 화면과 상관없이 저장된다. */
export const ExamLoadFailed = ({ exam }: { exam: Exam }) =>
  <LoadFailed name="모의시험" close={exam.close}>모의시험 화면을 불러오지 못했습니다. 인터넷에 연결한 뒤 앱을 다시 여세요. 쓰던 풀이는 저장되어 있습니다.</LoadFailed>;
export function LoadFailed({ name, close, children }: { name: string; close(): void; children: ReactNode }) {
  return <div role="alertdialog" aria-label={name} className="fixed inset-x-4 top-1/3 z-[70] mx-auto grid max-w-sm gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel)] p-4 text-sm text-[var(--text-primary)] shadow-xl">
    <p className="m-0">{children}</p>
    <button type="button" className={`${button} min-h-11 justify-center`} onClick={close}>닫기</button></div>;
}
