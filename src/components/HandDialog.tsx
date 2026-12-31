import { showJavaScript } from '../engines/shown';
import { useId, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { ArrowLeft, ChevronRight, PencilLine, X } from 'lucide-react';
import { handExercises, handKinds, handLanguages, type HandExercise, type HandLanguage } from '../learning/hand/exercises';
import { handSheet } from '../learning/hand/answers';
import { isAlone, isTraced, markPeek, markTry, type HandBook, type HandMark } from '../learning/hand/records';
import { sheetOf, type Sheet } from '../learning/hand/sheet';
import { levels, type Level } from '../learning/problemBank';
import { languageLabel } from '../learning/problemSolve';
import type { Language } from '../types/ide';
import type { TraceResult } from '../types/trace';
import { HandTable, type HandDraft } from './HandTable';
import { HelpButton } from './HelpButton';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './hand.css';

export interface OwnSheet { name: string; language: Language; code: string; stdin: string; sheet: Sheet; notes: string[] }
/** 창을 닫았다 열어도 앱을 여는 동안은 쓰던 표를 남긴다. */
export interface HandMemory { id?: string; own?: OwnSheet; alone: boolean; language: HandLanguage; drafts: Map<string, HandDraft> }
interface Props {
  close(): void;
  memory: MutableRefObject<HandMemory | undefined>;
  language: Language;
  book?: HandBook;
  setBook?(change: (old: HandBook | undefined) => HandBook | undefined): void;
  /** 지금 열린 파일. 실행할 수 없는 파일이면 없다. */
  current?: { name: string; language: Language; code: string; stdin: string };
  /** 오른쪽 화면을 바꾸지 않고 지금 파일을 추적한다. 멈추면 undefined다. */
  trace(): Promise<TraceResult | undefined>;
  busy: boolean; stop?(): void;
  /** 문제의 코드를 새 파일로 연다. */
  openCode(name: string, language: Language, code: string): Promise<boolean>;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const views = [['all', '전체'], ['left', '남은 것'], ['done', '마친 것']] as const;
type View = typeof views[number][0];
const state = (mark: HandMark | undefined) => isTraced(mark) ? '맞힘 · ' + handLanguages.filter(each => mark!.solved[each]).map(languageLabel).join(', ') + (isAlone(mark) ? ' · 줄 번호까지' : '') : mark?.tries ? '푸는 중' : '';

/** 추적 결과로 표를 만들 수 없으면 까닭을 돌려준다. */
function build(result: TraceResult, file: NonNullable<Props['current']>): OwnSheet | string {
  if ((result.linked?.length ?? 0) > 1) return '여러 파일로 된 코드는 표로 만들 수 없습니다. 한 파일에 모아 주세요.';
  const { sheet, notes } = sheetOf(result, file.code);
  if (sheet.rows.length) return { ...file, sheet, notes };
  return result.ok ? '값이 바뀌는 변수나 출력이 없어 적을 것이 없습니다.' : '코드에 오류가 있어 표를 만들지 못했습니다. 먼저 실행해서 오류를 고쳐 주세요. 값을 입력받는 코드라면 표준 입력 탭에 값을 적어 두세요.';
}
const Mode = ({ alone, set }: { alone: boolean; set(alone: boolean): void }) => <div data-guide="hand-mode" className="exam-row" role="group" aria-label="적는 방법">{([[false, '값만 적기'], [true, '줄 번호도 적기']] as const).map(([value, label]) => <button key={label} type="button" className={plain} aria-pressed={alone === value} onClick={() => set(value)}>{label}</button>)}</div>;
const how = (alone: boolean) => <p>{alone ? '값이 바뀌는 줄을 차례로 찾아 줄 번호와 새 값을 적으세요.' : '왼쪽 번호의 줄을 실행하면 바뀌는 값만 적으세요.'} 바뀌지 않는 칸은 비웁니다. 값이 그대로인 줄은 표에 없습니다.</p>;

export function HandDialog({ close, memory, language, book, setBook, current, trace, busy, stop, openCode }: Props) {
  const title = useId(), dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), back = useRef<HTMLButtonElement>(null), origin = useRef(''), alive = useRef(true), making = useRef(false);
  memory.current ??= { alone: false, language: language === 'c' ? 'c' : 'python', drafts: new Map() };
  const [, redraw] = useState(0), keep = memory.current, change = (next: Partial<HandMemory>) => { Object.assign(keep, next); redraw(n => n + 1); };
  const [view, setView] = useState<View>('all'), [level, setLevel] = useState<Level>(), [kind, setKind] = useState(''), [note, setNote] = useState(''), [opening, setOpening] = useState(false);
  const item = handExercises.find(each => each.id === keep.id), { own, alone } = keep, open = !!item || !!own, mark = (each: HandExercise) => book?.items[each.id];
  const done = handExercises.filter(each => isTraced(mark(each))), self = done.filter(each => isAlone(mark(each))).length, list = handExercises.filter(each => (!level || each.level === level) && (!kind || each.kind === kind) && (view === 'all' || isTraced(mark(each)) === (view === 'done')));
  const dismiss = () => open ? change({ id: undefined, own: undefined }) : close(), next = item && handExercises[handExercises.indexOf(item) + 1];
  const draftOf = (key: string) => ({ draft: keep.drafts.get(key), setDraft: (draft: HandDraft) => { keep.drafts.set(key, draft); redraw(n => n + 1); } });
  useLayoutEffect(() => { const el = dialog.current!; alive.current = true; if (el.showModal) el.showModal(); else el.open = true; return () => { alive.current = false; el.close?.(); }; }, []);
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    if (open) { origin.current = item ? 'hand-' + item.id : 'hand-own'; back.current?.focus({ preventScroll: true }); } else if (origin.current) document.getElementById(origin.current)?.focus();
  }, [keep.id, own]);
  async function make() {
    if (!current || making.current) return;
    making.current = true; setNote('');
    try {
      const result = await trace(); if (!alive.current || !result) return;
      const made = build(result, current);
      if (typeof made === 'string') setNote(made); else { keep.drafts.delete('own:false'); keep.drafts.delete('own:true'); change({ own: made, id: undefined }); }
    } catch { if (alive.current) setNote('추적을 시작하지 못했습니다. 설정에서 실행 엔진이 준비되었는지 확인하세요.'); } finally { making.current = false; }
  }
  async function toEditor() { if (!item || opening) return; setOpening(true); try { if (await openCode(item.id, keep.language, item.code[keep.language])) close(); } finally { if (alive.current) setOpening(false); } }
  return <dialog data-guide-zone="hand" ref={dialog} aria-labelledby={title} className="study-board problem-bank hand-board" onCancel={event => { event.preventDefault(); dismiss(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{open ? <button ref={back} type="button" className="flex items-center gap-1 px-1" onClick={dismiss}><ArrowLeft size={17} aria-hidden />목록</button> : <PencilLine size={19} aria-hidden />}
      <h2 id={title} className="flex-1 text-base font-bold">손으로 추적하기</h2><HelpButton window="hand" />
      <button className="grid w-11 place-items-center" type="button" aria-label="손으로 추적하기 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body" ref={body}>
      {item ? <section key={item.id} className="exam-stack"><p className="exam-note">{item.id} · {item.level} · {item.kind}</p><h3>{item.title}</h3>{how(alone)}
        <div className="exam-row"><div data-guide="hand-language" className="exam-row" role="group" aria-label="추적할 언어">{handLanguages.map(each => <button key={each} type="button" className={plain} aria-pressed={each === keep.language} onClick={() => change({ language: each })}>{languageLabel(each)}</button>)}</div><Mode alone={alone} set={value => change({ alone: value })} /></div>
        <HandTable key={`${item.id}:${keep.language}:${alone}`} code={item.code[keep.language]} language={keep.language} sheet={handSheet(item.id, keep.language)} alone={alone} {...draftOf(`${item.id}:${keep.language}:${alone}`)} hint={item.hint} explain={item.explain}
          graded={right => setBook?.(old => markTry(old, item.id, keep.language, right, alone))} peeked={() => setBook?.(old => markPeek(old, item.id))} />
        <div className="exam-row"><button type="button" className={plain} disabled={opening} onClick={() => void toEditor()}>편집기에서 열기</button>{next && <button type="button" className={plain} onClick={() => change({ id: next.id })}>다음 문제</button>}</div></section>
      : own ? <section className="exam-stack"><p className="exam-note">내 코드 · {languageLabel(own.language)}</p><h3>{own.name}</h3>{how(alone)}{own.stdin.trim() && <p className="exam-note">표준 입력: <code>{own.stdin.trim().replace(/\s+/g, ' ').slice(0, 120)}</code></p>}{own.notes.map(text => <p key={text} className="exam-note">{text}</p>)}
        <Mode alone={alone} set={value => change({ alone: value })} />
        <HandTable key={`own:${alone}`} code={own.code} language={own.language} sheet={own.sheet} alone={alone} {...draftOf(`own:${alone}`)} /></section>
      : <><section className="exam-stack"><p>코드를 실행하지 않고, 변수의 값이 바뀔 때마다 표에 적습니다. 채점하면 처음 틀린 줄을 알려 줍니다.</p>
          <p data-guide="hand-score"><b>{handExercises.length}개 가운데 {done.length}개를 맞혔습니다.</b>{self > 0 && ` 줄 번호까지 스스로 적은 것은 ${self}개입니다.`}</p></section>
        <section data-guide="hand-own" className="exam-stack"><h3>내 코드로 연습하기</h3>
          <p>{current ? <>지금 열린 <b>{current.name}</b> 파일을 한 번 실행해 표를 만듭니다. 답은 채점할 때까지 보이지 않습니다.</> : (showJavaScript ? 'Python, C17이나 JavaScript' : 'Python이나 C17') + ' 파일을 열면 그 코드로도 연습할 수 있습니다.'}</p>
          {current && <div className="exam-row"><button id="hand-own" type="button" className={main} disabled={busy} onClick={() => void make()}>{busy ? '실행하는 중…' : '내 코드로 표 만들기'}</button>{busy && stop && <button type="button" className={plain} onClick={stop}>중단</button>}</div>}
          {note && <p role="alert" className="hand-verdict" data-right={false}>{note}</p>}</section>
        <div data-guide="hand-view" className="study-filters" role="group" aria-label="보기">{views.map(([value, label]) => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>)}</div>
        <div data-guide="hand-find" className="exam-fields"><label className="exam-count">난이도<select value={level ?? ''} onChange={event => setLevel(event.target.value as Level || undefined)}><option value="">전체</option>{levels.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="exam-count">종류<select value={kind} onChange={event => setKind(event.target.value)}><option value="">모든 종류</option>{handKinds.map(value => <option key={value} value={value}>{value}</option>)}</select></label></div>
        {list.length ? <ul aria-label="추적 문제 목록" className="bank-grid">{list.map(each => <li key={each.id}><button id={'hand-' + each.id} data-guide="hand-row" type="button" className="bank-row" onClick={() => change({ id: each.id, own: undefined })}>
          <span className="flex items-center gap-2 text-xs"><span className="bank-level" data-level={each.level}>{each.level}</span>{each.kind}<span className="ml-auto">{each.id}</span></span>
          <strong className="flex items-center justify-between gap-2 text-sm">{each.title}<ChevronRight size={16} aria-hidden /></strong>{state(mark(each)) && <span className="bank-written">{state(mark(each))}</span>}</button></li>)}</ul>
          : <section><p>{view === 'done' ? '이 조건에서 맞힌 문제가 아직 없습니다.' : '조건에 맞는 문제가 없습니다. 난이도나 종류를 바꾸어 보세요.'}</p></section>}</>}
    </div>
  </dialog>;
}
