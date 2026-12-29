import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Footprints, GraduationCap, ListOrdered, MapPin, Search, X } from 'lucide-react';
import { entryOf, findHelp, firstTasks, foundKey, type Entry, type Found, type Lesson, type Task } from '../help/find';
import { tours, type Tour } from '../help/tours';
import './finder.css';

const Place = ({ entry }: { entry: Entry }) => <span className="find-place"><MapPin size={13} aria-hidden />{entry.place.join(' → ')}</span>;

/** 하고 싶은 일이나 단추의 이름으로 사용법을 찾고 그 화면을 연다. */
export function HelpFinder({ close, back, go, learn, follow, canAsk }: { close(): void; /** 번호로 보는 설명으로 돌아간다. */ back(): void; go(entry: Entry): void; learn(lesson: Lesson): void; follow(tour: Tour): void; /** 실행 중에 입력을 기다릴 수 있는 브라우저인가 */ canAsk: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(''), query = useDeferredValue(text), found = useMemo(() => findHelp(query), [query]), blank = !query.trim();
  const [open, setOpen] = useState<string>();
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    // 손가락으로 쓰는 기기에서는 화면 키보드가 목록을 가리므로 칸을 누를 때까지 기다린다.
    if (!window.matchMedia?.('(pointer: coarse)').matches) input.current?.focus();
    return () => el.close?.();
  }, []);
  useEffect(() => { setOpen(undefined); if (list.current) list.current.scrollTop = 0; }, [query]);
  const shown: Found[] = blank ? firstTasks.map(task => ({ kind: 'task', task })) : found;

  const ready = (tour: Tour) => tour.id !== 'input' || canAsk;
  const row = (each: Found) => {
    const key = foundKey(each);
    if (each.kind === 'task') return <TaskRow key={key} task={each.task} open={open === key || (!blank && open === undefined && each === found[0])} toggle={on => setOpen(on ? key : '')} go={go} />;
    if (each.kind === 'lesson') return <li key={key}><button type="button" className="find-row" onClick={() => learn(each.lesson)}><GraduationCap size={18} aria-hidden />
      <span><b>{each.lesson.title} 배우기</b><small>{each.lesson.about}</small></span><ChevronRight size={18} aria-hidden /></button></li>;
    if (each.kind === 'tour') return ready(each.tour) ? <li key={key}><button type="button" className="find-row" onClick={() => follow(each.tour)}><Footprints size={18} aria-hidden />
      <span><b>{each.tour.title}</b><small>{each.tour.about}</small></span><ChevronRight size={18} aria-hidden /></button></li> : null;
    const { entry } = each;
    return <li key={key}><button type="button" className="find-row" onClick={() => go(entry)}><MapPin size={18} aria-hidden />
      <span><b>{entry.item.name}</b><Place entry={entry} /><small>{entry.item.what}</small>{entry.need && <small className="find-need">{entry.need}</small>}</span><ChevronRight size={18} aria-hidden /></button></li>;
  };
  return <dialog ref={dialog} aria-label="사용법 찾기" className="find" onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape' && !event.nativeEvent.isComposing) { event.preventDefault(); close(); } }}>
    <header><button type="button" aria-label="번호로 보는 설명으로" onClick={back}><ArrowLeft size={20} aria-hidden /></button><h2>사용법 찾기</h2><button type="button" aria-label="사용법 찾기 닫기" onClick={close}><X size={20} aria-hidden /></button></header>
    <label className="find-box"><Search size={18} aria-hidden /><input ref={input} type="search" value={text} onChange={event => setText(event.target.value)} aria-label="하고 싶은 일" placeholder="예: 글자 크게, 파일 되살리기" maxLength={60} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" /></label>
    <div ref={list} className="find-list">
      {blank && <><h3>눌러 보며 따라 하기</h3><p>연습용 파일에서 합니다. 쓰던 파일은 바뀌지 않고, 언제든 그만둘 수 있습니다.</p><ul className="find-tours">{tours.filter(ready).map(tour => <li key={tour.id}><button type="button" onClick={() => follow(tour)}><Footprints size={18} aria-hidden /><span><strong>{tour.title}</strong><small>{tour.about}</small></span></button></li>)}</ul><h3>자주 찾는 일</h3></>}
      <p role="status" className={blank ? 'sr-only' : undefined}>{blank ? '자주 찾는 일' : found.length ? `${found.length}개를 찾았습니다.` : '찾는 말이 들어간 설명이 없습니다. ‘백업’, ‘오류’처럼 짧은 낱말로 적어 보세요.'}</p>
      <ul>{shown.map(row)}</ul>
    </div>
  </dialog>;
}

function TaskRow({ task, open, toggle, go }: { task: Task; open: boolean; toggle(open: boolean): void; go(entry: Entry): void }) {
  const entry = entryOf(task.to)!;
  return <li className="find-task" data-open={open || undefined}>
    <button type="button" className="find-row" aria-expanded={open} onClick={() => toggle(!open)}><ListOrdered size={18} aria-hidden /><span><b>{task.title}</b></span><ChevronRight size={18} aria-hidden /></button>
    {open && <div><ol>{task.steps.map(step => <li key={step}>{step}</li>)}</ol><button type="button" className="find-go" onClick={() => go(entry)}>{entry.item.name} 보여 주기</button></div>}
  </li>;
}
