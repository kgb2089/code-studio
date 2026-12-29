import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, PencilLine, X } from 'lucide-react';
import { getLearningTopicById } from '../learning';
import type { RunSnippets } from '../learning/exam/grade';
import { maxFileSize, problemFile, readProblemFile, type Received } from '../learning/own/exchange';
import { addOwn, blankFields, fieldsOf, keepDraft, removeOwn, saveOwn, type OwnBook, type OwnFields, type OwnProblem } from '../learning/own/records';
import type { CodingProblem } from '../learning/problemBank';
import { triggerDownload } from '../storage/backup';
import type { FileNode, Language } from '../types/ide';
import { OwnEditor } from './OwnEditor';
import { ProblemDetail } from './ProblemBank';
import { ProblemHints } from './ProblemHints';
import { ProblemSolve, SolvedLanguages, type ProblemSolver } from './ProblemSolve';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import { HelpButton } from './HelpButton';

interface Props {
  close(): void;
  /** 처음부터 보여 줄 문제 */
  initial?: string;
  book: OwnBook | undefined;
  setBook(change: (old: OwnBook | undefined) => OwnBook | undefined): void;
  problems: readonly CodingProblem[];
  solver: ProblemSolver;
  run: RunSnippets;
  busy: boolean;
  stop?(): void;
  /** AI에게 문제 받기 창을 연다. */
  ask(): void;
  current?: FileNode;
  showToast(message: string): void;
}
type Screen = { at: 'list' } | { at: 'problem'; id: string } | { at: 'edit'; id?: string; fields: OwnFields; resumed: boolean } | { at: 'receive'; name: string; list: Received[] };
const plain = 'exam-button', main = 'study-action px-4 font-semibold';

function Send({ problems, label }: { problems: readonly OwnProblem[]; label: string }) {
  const [withAnswers, setWithAnswers] = useState(false), written = problems.some(problem => Object.values(problem.answers).some(Boolean));
  return <div className="exam-stack">
    {written && <label className="own-check"><input type="checkbox" checked={withAnswers} onChange={event => setWithAnswers(event.target.checked)} />적어 둔 풀이도 넣기</label>}
    <button data-guide="own-send" type="button" className={plain} onClick={() => { const { name, text } = problemFile(problems, withAnswers); triggerDownload(new Blob([text], { type: 'application/json;charset=utf-8' }), name); }}>{label}</button>
  </div>;
}

function List({ book, problems, solver, ask, open, start, drop, receive }: Pick<Props, 'book' | 'problems' | 'solver' | 'ask'> & { open(id: string): void; start(resume: boolean): void; drop(): void; receive(name: string, list: Received[]): void }) {
  const input = useRef<HTMLInputElement>(null), [error, setError] = useState(''), [asking, setAsking] = useState(false);
  const own = book?.problems ?? [], draft = book?.draft;
  async function read(file: File) {
    setError('');
    try {
      if (file.size > maxFileSize) throw new Error('파일이 너무 큽니다. 문제 파일이 맞는지 확인하세요.');
      receive(file.name, readProblemFile(await file.text(), own));
    } catch (reason) { setError(`${file.name} · ${reason instanceof Error ? reason.message : '파일을 읽지 못했습니다.'}`); }
  }
  return <>
    {draft && <section className="exam-stack exam-confirm"><p>저장하지 않은 문제가 있습니다 · <b>{draft.fields.title.trim() || '제목 없음'}</b></p>
      {asking ? <div role="alertdialog" aria-label="쓰던 문제 버리기 확인" className="exam-row"><p>버리면 되돌릴 수 없습니다.</p><button type="button" className={plain} onClick={() => setAsking(false)}>그대로 두기</button><button type="button" className={main} onClick={() => { setAsking(false); drop(); }}>버리기</button></div>
        : <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(true)}>버리기</button><button type="button" className={main + ' flex-1'} onClick={() => start(true)}>이어서 쓰기</button></div>}</section>}
    <section className="exam-stack"><div className="exam-row">
      {!draft && <button data-guide="own-new" type="button" className={main} onClick={() => start(false)}>새 문제 만들기</button>}
      <button data-guide="own-get" type="button" className={plain} onClick={() => input.current?.click()}>파일에서 받기</button>
      <button type="button" className={plain} onClick={ask}>AI에게 문제 받기</button></div>
      <input ref={input} type="file" accept=".json,application/json" aria-label="문제 파일 고르기" hidden onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void read(file); }} />
      {error && <p role="alert" className="exam-alert">{error}</p>}
      {!own.length && <p>직접 만든 문제도 예시와 숨겨진 테스트로 채점할 수 있습니다. 파일로 내보내 친구와 주고받을 수도 있습니다.</p>}</section>
    {own.length > 0 && <>
      <ul aria-label="내 문제 목록" className="bank-grid">{problems.map(problem => <li key={problem.id}><button data-guide="own-row" type="button" className="bank-row" onClick={() => open(problem.id)}>
        <span className="flex items-center gap-2 text-xs"><span className="bank-level" data-level={problem.level}>{problem.level}</span>{getLearningTopicById(problem.topicId)?.title}<span className="ml-auto">{problem.id}</span></span>
        <strong className="flex items-center justify-between gap-2 text-sm">{problem.title}<ChevronRight size={16} aria-hidden /></strong>
        <span className="text-xs">예시 {problem.samples.length}개 · 숨겨진 테스트 {problem.own!.hidden.length}개{problem.own!.from === 'ai' && ' · AI가 만듦'}</span><SolvedLanguages id={problem.id} solver={solver} /></button></li>)}</ul>
      {own.length > 1 && <section><Send problems={own} label={`${own.length}문제 모두 내보내기`} /></section>}</>}
  </>;
}

function Detail({ problem, solver, close, edit, waiting, remove }: { problem: CodingProblem; solver: ProblemSolver; close(): void; edit(): void;
  /** 저장하지 않은 다른 문제의 제목. 하나만 기억하므로 먼저 끝내야 한다. */
  waiting?: string; remove(): void }) {
  const [language, setLanguage] = useState<Language>(solver.language), [asking, setAsking] = useState(false);
  if (solver.exam?.locked(problem.id)) return <><ProblemDetail problem={problem} exam /><section><p>지금 치르는 모의시험에 나온 문제입니다. 채점이 끝나면 풀이, 힌트와 고치기를 쓸 수 있습니다.</p></section></>;
  return <>
    <ProblemDetail problem={problem} />
    {problem.own!.from === 'ai' && <section><p>AI가 만든 문제입니다. 두 풀이의 답이 같은 것만 받았지만 지문과 어긋날 수 있습니다. 맞게 푼 것 같은데 틀리면 테스트를 확인하고 고치세요.</p></section>}
    <ProblemSolve problem={problem} solver={solver} language={language} setLanguage={setLanguage} done={close} />
    <ProblemHints problem={problem} language={language} hints={solver.hints} onOpened={close} />
    <section className="exam-stack"><h3>문제 관리</h3>
      <div data-guide="own-manage" className="exam-row"><button type="button" className={plain} disabled={waiting !== undefined} onClick={edit}>고치기</button><button type="button" className={plain} onClick={() => setAsking(true)}>지우기</button></div>
      {waiting !== undefined && <p>저장하지 않은 문제 (<b>{waiting || '제목 없음'}</b>)가 있습니다. 목록에서 먼저 저장하거나 버리면 고칠 수 있습니다.</p>}
      <Send problems={[problem.own!]} label="파일로 내보내기" /></section>
    {asking && <section role="alertdialog" aria-label="문제 지우기 확인" className="exam-stack exam-confirm"><p>{problem.id} 문제와 테스트를 지웁니다. 되돌릴 수 없습니다. 풀이 파일은 그대로 두지만 더는 이 문제로 채점할 수 없습니다.</p>
      <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(false)}>그대로 두기</button><button type="button" className={main} onClick={remove}>문제 지우기</button></div></section>}
  </>;
}

function Receive({ name, list, add, back }: { name: string; list: Received[]; add(fields: OwnFields[]): string | undefined; back(): void }) {
  // 이미 있는 문제는 처음에 고르지 않는다.
  const [chosen, setChosen] = useState(() => list.map(item => !!item.fields && !item.same)), [error, setError] = useState('');
  const picked = list.filter((item, i) => item.fields && chosen[i]);
  return <><section className="exam-stack"><h3>{name}</h3><p>받을 문제를 고르세요. 새 번호를 붙여 내 문제에 더합니다. 있던 문제는 바뀌지 않습니다.</p>
    <ul data-guide="own-pick" aria-label="받은 문제" className="exam-list">{list.map((item, i) => <li key={i}><label className="own-check"><input type="checkbox" disabled={!item.fields} checked={chosen[i]} onChange={event => setChosen(old => old.map((value, j) => i === j ? event.target.checked : value))} />
      <span><b>{item.title}</b><small>{item.reason ? `받을 수 없습니다 · ${item.reason}` : `${item.fields!.level} · 예시 ${item.fields!.samples.length}개 · 숨겨진 테스트 ${item.fields!.hidden.length}개${Object.values(item.fields!.answers).some(Boolean) ? ' · 풀이 있음' : ''}${item.same ? ` · 이미 있음 (${item.same})` : ''}`}</small></span></label></li>)}</ul>
    {error && <p role="alert" className="exam-alert">{error}</p>}
    <div className="exam-row"><button type="button" className={plain} onClick={back}>받지 않기</button><button data-guide="own-take" type="button" className={main} disabled={!picked.length} onClick={() => setError(add(picked.map(item => item.fields!)) ?? '')}>{picked.length}문제 받기</button></div>
  </section></>;
}

export function OwnDialog(props: Props) {
  const { close, book, setBook, problems, solver, showToast } = props;
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), title = useId();
  const [screen, setScreen] = useState<Screen>(() => props.initial ? { at: 'problem', id: props.initial } : { at: 'list' });
  const problem = screen.at === 'problem' ? problems.find(item => item.id === screen.id) : undefined;
  const at = screen.at === 'problem' && !problem ? 'list' : screen.at;
  const list = () => setScreen({ at: 'list' }), back = () => screen.at === 'edit' && screen.id ? setScreen({ at: 'problem', id: screen.id }) : list();
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; }, [screen]);
  const dismiss = () => at === 'list' ? close() : back();
  const edit = (id: string | undefined, fields: OwnFields, resumed = false) => setScreen({ at: 'edit', id, fields, resumed });
  const heading = { list: '내 문제', problem: '내 문제', edit: screen.at === 'edit' && screen.id ? '문제 고치기' : '새 문제', receive: '문제 받기' }[at];

  return <dialog data-guide-zone="own" ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board" onCancel={event => { event.preventDefault(); dismiss(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{at === 'list' ? <PencilLine size={19} aria-hidden /> : <button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />{at === 'edit' && screen.at === 'edit' && screen.id ? '문제' : '목록'}</button>}
      <h2 id={title} className="flex-1 text-base font-bold">{heading}</h2>
      <HelpButton window="own" />
      <button className="grid w-11 place-items-center" type="button" aria-label="내 문제 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body" ref={body}>
      {screen.at === 'edit' ? <OwnEditor key={(screen.id ?? '') + screen.resumed} {...props} id={screen.id} initial={screen.fields} resumed={screen.resumed}
        keep={fields => setBook(old => keepDraft(old, { ...(screen.id ? { id: screen.id } : {}), fields }))}
        discard={() => { setBook(old => old?.draft ? keepDraft(old) : old); back(); }}
        save={fields => { const next = saveOwn(book, screen.id, fields); if (next.reason) return next.reason; setBook(() => next.book); showToast(`${next.ids[0]} 문제를 저장했습니다.`); setScreen({ at: 'problem', id: next.ids[0] }); }} />
        : screen.at === 'receive' ? <Receive name={screen.name} list={screen.list} back={list}
          add={fields => { const next = addOwn(book, fields); if (next.reason) return next.reason; setBook(() => next.book); showToast(`${next.ids.length}문제를 받았습니다.`); list(); }} />
        : problem ? <Detail key={problem.id} problem={problem} solver={solver} close={close} waiting={book?.draft && book.draft.id !== problem.id ? book.draft.fields.title.trim() : undefined} edit={() => { const draft = book?.draft; if (draft?.id === problem.id) edit(problem.id, draft.fields, true); else edit(problem.id, fieldsOf(problem.own!)); }}
          remove={() => { setBook(old => removeOwn(old, problem.id)); showToast(`${problem.id} 문제를 지웠습니다.`); list(); }} />
        : <List book={book} problems={problems} solver={solver} ask={props.ask} open={id => setScreen({ at: 'problem', id })}
          drop={() => setBook(old => keepDraft(old))} start={resume => { const draft = book?.draft; if (resume && draft) edit(draft.id, draft.fields, true); else edit(undefined, blankFields()); }} receive={(name, items) => setScreen({ at: 'receive', name, list: items })} />}
    </div>
  </dialog>;
}
