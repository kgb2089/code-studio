import { languageName, languageOf, languagesWith, runnableLanguage } from '../engines/languages';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, BookOpen, ChevronRight, X } from 'lucide-react';
import type { RunSnippets } from '../learning/exam/grade';
import { languageLabel } from '../learning/problemSolve';
import { triggerDownload } from '../storage/backup';
import { changeBook, loadBooks } from '../storage/db';
import { bookFile, maxBookFile, readBookFile } from '../textbook/exchange';
import { setInk } from '../textbook/ink';
import { addBlocks, bookSize, changeBlock, cleanTitle, createBook, dropBlock, limits, moveBlock, sheetHeights, type Block, type NewBlock, type Textbook } from '../textbook/records';
import type { FileNode, Language } from '../types/ide';
import { BlockView } from './BookPage';
import { InkBoard } from './InkBoard';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import './book.css';
import { HelpButton } from './HelpButton';

/** 실행 결과나 추적 장면에서 담으려고 가져온 조각 */
export interface PendingBlocks { blocks: NewBlock[]; what: string; /** 담은 뒤 바로 필기한다. */ ink?: boolean }
interface Props {
  close(): void;
  pending?: PendingBlocks;
  /** 새 교재에 붙일 이름 */
  suggestion: string;
  /** 편집기에 열린 파일 */
  current?: FileNode;
  run: RunSnippets;
  busy: boolean;
  stop?(): void;
  openCode(name: string, language: Language, code: string): Promise<boolean>;
  showToast(message: string): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const typing = { spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off' } as const;
const kindName = { text: '글', code: '코드', scene: '실행 장면', figure: '그림', sheet: '필기장' };
const saveFailed = '저장하지 못했습니다. 저장 공간과 권한을 확인하세요.';
const withObject = (what: string) => what + ((what.charCodeAt(what.length - 1) - 0xac00) % 28 ? '을' : '를');
const day = (at: number) => new Date(at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
const summary = (book: Textbook) => (['text', 'code', 'scene', 'figure', 'sheet'] as const).map(type => [kindName[type], book.blocks.filter(block => block.type === type).length] as const).filter(([, count]) => count).map(([name, count]) => `${name} ${count}`).concat(book.blocks.some(block => block.ink) ? ['필기 있음'] : []).join(' · ') || '비어 있음';

function BlockForm({ block, change, done, run, busy, stop }: Pick<Props, 'run' | 'busy' | 'stop'> & { block: Block; change(next: NewBlock): string | undefined; done(): void }) {
  const [draft, setDraft] = useState<Block>(block), [message, setMessage] = useState(''), latest = useRef(draft), alive = useRef(true);
  const first = useRef<HTMLTextAreaElement>(null);
  latest.current = draft;
  useEffect(() => { alive.current = true; first.current?.focus({ preventScroll: true }); return () => { alive.current = false; }; }, []);
  function edit(next: Block) { latest.current = next; setDraft(next); const { id: _, ...rest } = next; setMessage(change(rest as NewBlock) ?? ''); }
  async function output() {
    if (draft.type !== 'code') return;
    const { code, input, language } = draft;
    setMessage('');
    try {
      const [result] = await run(language, [{ code, stdin: input ?? '' }]) ?? [];
      const now = latest.current;
      if (!alive.current || now.type !== 'code') return;
      if (!result) setMessage('실행하지 못했습니다. 다른 실행이 끝난 뒤 다시 누르세요.');
      else if (now.code !== code || now.input !== input || now.language !== language) setMessage('실행하는 동안 내용이 바뀌었습니다. 다시 누르세요.');
      else {
        edit({ ...now, output: result.ok ? result.stdout : [result.stdout, result.compileOutput || result.stderr].filter(Boolean).join('\n') });
        if (!result.ok) setMessage('오류로 끝났습니다. 오류 내용을 출력에 넣었습니다.');
      }
    } catch { if (alive.current) setMessage('실행하지 못했습니다. 실행 엔진을 확인한 뒤 다시 누르세요.'); }
  }
  return <div className="exam-stack book-form">
    {draft.type === 'text' && <label className="own-field"><b>글</b><small># 큰 제목, ## 작은 제목, - 목록, **굵게**, `코드`를 쓸 수 있습니다.</small>
      <textarea ref={first} rows={8} maxLength={limits.text} value={draft.text} onChange={event => edit({ ...draft, text: event.target.value })} /></label>}
    {draft.type === 'code' && <>
      <div className="own-row"><label className="own-field"><b>언어</b><select value={draft.language} onChange={event => edit({ ...draft, language: event.target.value as Language })}>{languagesWith(id => id === draft.language).map(id => <option key={id} value={id}>{languageName(id)}</option>)}</select></label>
        <label className="own-field"><b>이름</b><input type="text" maxLength={limits.title} value={draft.name} onChange={event => edit({ ...draft, name: event.target.value })} /></label></div>
      <label className="own-field"><b>코드</b><textarea ref={first} {...typing} className="own-code" rows={10} value={draft.code} onChange={event => edit({ ...draft, code: event.target.value })} /></label>
      <label className="own-field"><b>입력</b><small>실행할 때 표준 입력으로 읽을 값. 비워도 됩니다.</small><textarea {...typing} className="own-code" rows={2} value={draft.input ?? ''} onChange={event => edit({ ...draft, input: event.target.value || undefined })} /></label>
      <label className="own-field"><b>출력</b><textarea {...typing} className="own-code" rows={3} value={draft.output ?? ''} onChange={event => edit({ ...draft, output: event.target.value || undefined })} /></label>
      <div className="exam-row"><button type="button" className={plain} disabled={busy || !draft.code.trim()} onClick={() => void output()}>실행해서 출력 넣기</button>{busy && stop && <button type="button" className={plain} onClick={stop}>멈추기</button>}</div></>}
    {draft.type === 'sheet' && <div className="own-row"><label className="own-field"><b>종이</b><select value={draft.paper} onChange={event => edit({ ...draft, paper: event.target.value as typeof draft.paper })}><option value="lined">줄</option><option value="grid">모눈</option><option value="plain">빈 종이</option></select></label>
      <label className="own-field"><b>높이</b><select value={draft.height} onChange={event => edit({ ...draft, height: Number(event.target.value) })}>{sheetHeights.map((height, i) => <option key={height} value={height}>{['반의반 쪽', '반쪽', '한 쪽'][i]}</option>)}</select></label></div>}
    {!!block.ink?.length && draft.type !== 'scene' && draft.type !== 'figure' && <p className="exam-note">이 조각에는 필기가 있습니다. 줄의 수나 높이를 바꾸면 필기의 자리가 어긋날 수 있습니다.</p>}
    {(draft.type === 'scene' || draft.type === 'figure') && <><BlockView block={draft} />
      <label className="own-field"><b>설명</b><small>무엇을 보여 주는 {draft.type === 'scene' ? '장면' : '그림'}인지 적으세요.</small><textarea ref={first} rows={2} maxLength={limits.caption} value={draft.caption} onChange={event => edit({ ...draft, caption: event.target.value })} /></label></>}
    {message && <p role="alert" className="exam-alert">{message}</p>}
    <button type="button" className={main} onClick={done}>다 썼습니다</button>
  </div>;
}

export function BookDialog({ close, pending: asked, suggestion, current, run, busy, stop, openCode, showToast }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null), title = useId();
  const [books, setBooks] = useState<Textbook[]>(), [failure, setFailure] = useState(false);
  const [open, setOpen] = useState<string>(), [editing, setEditing] = useState(false), [form, setForm] = useState<string>();
  const [error, setError] = useState(''), [asking, setAsking] = useState(false), [removed, setRemoved] = useState<{ block: Block; at: number; ink?: boolean }>();
  const [taken, setTaken] = useState(false), [writeNow, setWriteNow] = useState(!!asked?.ink), [inking, setInking] = useState<{ start?: string }>();
  // 담고 나서 바로 필기하면 담을 것이 없는 화면이 된다.
  const pending = taken ? undefined : asked;
  const latest = useRef<Textbook[]>([]), waiting = useRef(new Map<string, number>()), alive = useRef(true);
  latest.current = books ?? [];
  const book = books?.find(item => item.id === open);

  useEffect(() => {
    alive.current = true;
    loadBooks().then(list => { if (alive.current) setBooks(list); }, () => { if (alive.current) setFailure(true); });
    return () => { alive.current = false; };
  }, []);
  /** 화면의 교재를 저장한다. 글을 쓰는 동안에는 잠깐 모아 쓴다. */
  const store = useCallback((id: string) => {
    window.clearTimeout(waiting.current.get(id)); waiting.current.delete(id);
    const next = latest.current.find(item => item.id === id);
    if (next) void changeBook(id, () => next).then(saved => { if (!saved && alive.current) setError(saveFailed); });
  }, []);
  useEffect(() => {
    const flush = () => { for (const id of [...waiting.current.keys()]) store(id); };
    const hidden = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', hidden);
    return () => { flush(); window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', hidden); };
  }, [store]);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; setError(''); setAsking(false); setRemoved(undefined); setForm(undefined); }, [open]);

  /** 바꾼 교재를 화면에 보이고 저장한다. 바꿀 수 없으면 까닭을 돌려준다. */
  function apply(id: string, change: (old: Textbook) => Textbook | string, slow = false): string | undefined {
    const old = latest.current.find(item => item.id === id);
    if (!old) return;
    const next = change(old);
    if (typeof next === 'string') return next;
    latest.current = latest.current.map(item => item.id === id ? next : item);
    setBooks(latest.current); setError('');
    window.clearTimeout(waiting.current.get(id));
    waiting.current.set(id, window.setTimeout(() => store(id), slow ? 700 : 0));
  }
  function update(change: (old: Textbook) => Textbook | string, slow = false) {
    const reason = apply(open!, change, slow);
    if (reason) setError(reason);
    return !reason;
  }
  const room = (size: number) => latest.current.reduce((sum, item) => sum + bookSize(item), size) <= limits.total;
  async function make(name: string, blocks: readonly NewBlock[] = [], from?: Textbook): Promise<Textbook | undefined> {
    if (latest.current.length >= limits.books) { setError(`교재는 ${limits.books}권까지 만들 수 있습니다.`); return; }
    const next = from ?? addBlocks(createBook(name), blocks);
    if (typeof next === 'string') { setError(next); return; }
    if (!room(bookSize(next))) { setError('교재에 쓰는 공간이 가득 찼습니다. 쓰지 않는 교재를 내보낸 뒤 지우세요.'); return; }
    if (!await changeBook(next.id, () => next)) { setError(saveFailed); return; }
    latest.current = [next, ...latest.current];
    if (alive.current) setBooks(latest.current);
    return next;
  }
  /** 담은 조각을 바로 필기할 수 있게 연다. */
  function write(target: Textbook, count: number) { setTaken(true); setEditing(false); setOpen(target.id); setInking({ start: target.blocks[target.blocks.length - count]?.id }); }
  async function putPending(target?: Textbook) {
    const { blocks, what } = pending!;
    if (!target) { const made = await make(suggestion, blocks); if (made) { showToast(`새 교재 '${made.title}'에 ${withObject(what)} 담았습니다.`); if (writeNow) write(made, blocks.length); else close(); } return; }
    const next = addBlocks(target, blocks);
    if (typeof next === 'string') { setError(next); return; }
    if (!room(bookSize(next) - bookSize(target))) { setError('교재에 쓰는 공간이 가득 찼습니다. 쓰지 않는 교재를 내보낸 뒤 지우세요.'); return; }
    if (!await changeBook(target.id, () => next)) { setError(saveFailed); return; }
    showToast(`'${target.title}'에 ${withObject(what)} 담았습니다.`);
    if (writeNow) { latest.current = latest.current.map(item => item.id === target.id ? next : item); setBooks(latest.current); write(next, blocks.length); } else close();
  }
  async function receive(chosen: File) {
    setError('');
    try {
      if (chosen.size > maxBookFile) throw new Error('파일이 너무 큽니다. 교재 파일이 맞는지 확인하세요.');
      const made = await make('', [], readBookFile(await chosen.text()));
      if (made) { showToast(`'${made.title}' 교재를 받았습니다.`); setEditing(false); setOpen(made.id); }
    } catch (reason) { setError(`${chosen.name} · ${reason instanceof Error ? reason.message : '파일을 읽지 못했습니다.'}`); }
  }
  async function remove(target: Textbook) {
    window.clearTimeout(waiting.current.get(target.id)); waiting.current.delete(target.id);
    if (!await changeBook(target.id, () => null)) { setError(saveFailed); return; }
    latest.current = latest.current.filter(item => item.id !== target.id);
    setBooks(latest.current); setOpen(undefined); showToast(`'${target.title}' 교재를 지웠습니다.`);
  }
  function insert(block: NewBlock, at?: number) {
    if (!update(old => addBlocks(old, [block], at))) return;
    const list = latest.current.find(item => item.id === open)!.blocks;
    setEditing(true); setForm(list[at ?? list.length - 1].id); setRemoved(undefined);
  }
  function addSheet() {
    if (!update(old => addBlocks(old, [{ type: 'sheet', paper: 'lined', height: 480 }]))) return;
    const list = latest.current.find(item => item.id === open)!.blocks;
    setForm(undefined); setInking({ start: list[list.length - 1].id });
  }
  /** 비워 둔 글은 남기지 않는다. */
  function finish(block: Block) { setForm(undefined); const now = latest.current.find(item => item.id === open)?.blocks.find(item => item.id === block.id); if (now?.type === 'text' && !now.text.trim()) update(old => dropBlock(old, block.id)); }
  const back = () => { if (inking) { setInking(undefined); return; } if (form && book) finish(book.blocks.find(block => block.id === form)!); if (book) setOpen(undefined); else close(); };
  const usable = current && runnableLanguage(current.name) ? current : undefined;
  const codeOf = (node: FileNode): NewBlock => ({ type: 'code', language: languageOf(node.name) ?? 'python', name: node.name, code: node.content });
  const heading = pending ? '교재에 담기' : inking && book ? `필기 · ${book.title}` : book ? book.title : '내 교재';

  const list = books && !pending && !book && <>
    <section className="exam-stack"><p>코드, 설명과 실행 장면을 모아 나만의 교재를 만듭니다. 실행 결과와 실행 추적 화면의 <b>교재에 담기</b>로도 넣을 수 있습니다.</p>
      <div className="exam-row"><button data-guide="book-new" type="button" className={main} onClick={async () => { const made = await make('새 교재'); if (made) { setEditing(true); setOpen(made.id); } }}>새 교재 만들기</button>
        <button data-guide="book-get" type="button" className={plain} onClick={() => file.current?.click()}>교재 파일 받기</button></div>
      <input ref={file} type="file" accept=".html,text/html" aria-label="교재 파일 고르기" hidden onChange={event => { const chosen = event.target.files?.[0]; event.target.value = ''; if (chosen) void receive(chosen); }} /></section>
    {books.length > 0 && <ul aria-label="교재 목록" className="exam-list">{books.map(item => <li key={item.id}><button data-guide="book-row" type="button" className="exam-line book-line" onClick={() => { setEditing(false); setOpen(item.id); }}>
      <span><b>{item.title}</b><small>{summary(item)} · {day(item.updatedAt)}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>}</>;

  const picker = books && pending && <><section className="exam-stack"><p>{withObject(pending.what)} 어디에 담을까요?</p>
    <label data-guide="book-write" className="own-check"><input type="checkbox" checked={writeNow} onChange={event => setWriteNow(event.target.checked)} /><span>담은 뒤 바로 필기하기<small>Apple Pencil이나 마우스로 그 위에 씁니다.</small></span></label>
    {books.map((item, i) => <button key={item.id} type="button" className={i ? plain : main} onClick={() => void putPending(item)}>{item.title}</button>)}
    <button data-guide="book-put" type="button" className={books.length ? plain : main} onClick={() => void putPending()}>새 교재 '{cleanTitle(suggestion)}'에 담기</button></section>
    <section className="bk-page book-preview">{pending.blocks.map((block, i) => <BlockView key={i} block={{ id: String(i), ...block } as Block} />)}</section></>;

  const page = book && <>
    <section className="exam-stack">
      {editing && <label data-guide="book-name" className="own-field"><b>교재 이름</b><input type="text" maxLength={limits.title} value={book.title} onChange={event => update(old => ({ ...old, title: event.target.value.slice(0, limits.title), updatedAt: Date.now() }), true)} onBlur={() => update(old => ({ ...old, title: cleanTitle(old.title) || '이름 없는 교재' }))} /></label>}
      <div className="exam-row"><button data-guide="book-edit" type="button" className={editing ? main : plain} aria-pressed={undefined} onClick={() => { if (form) finish(book.blocks.find(block => block.id === form)!); setEditing(!editing); }}>{editing ? '읽기로 돌아가기' : '고치기'}</button>
        <button data-guide="book-ink" type="button" className={plain} disabled={!book.blocks.length} onClick={() => { if (form) finish(book.blocks.find(block => block.id === form)!); setInking({}); }}>필기하기</button>
        <button data-guide="book-html" type="button" className={plain} disabled={!book.blocks.length} onClick={() => { const { name, text } = bookFile(book); triggerDownload(new Blob([text], { type: 'text/html;charset=utf-8' }), name); }}>HTML로 내보내기</button>
        <button data-guide="book-drop" type="button" className={plain} onClick={() => setAsking(true)}>교재 지우기</button></div>
      {asking && <div role="alertdialog" aria-label="교재 지우기 확인" className="exam-stack"><p>'{book.title}' 교재를 지웁니다. 되돌릴 수 없습니다. 원래 파일은 그대로입니다.</p>
        <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(false)}>그대로 두기</button><button type="button" className={main} onClick={() => void remove(book)}>지우기</button></div></div>}</section>
    {!book.blocks.length && <section><p>아직 비어 있습니다. 아래에서 글이나 코드를 넣으세요.</p></section>}
    <div className="bk-page book-body">{book.blocks.map((block, i) => <article key={block.id} aria-label={`${i + 1}번째 ${kindName[block.type]}`} className={editing ? 'book-edit' : undefined}>
      {editing && <div data-guide="book-tools" className="book-tools"><b>{kindName[block.type]}</b>
        <button type="button" className={plain} aria-label="위로 옮기기" disabled={i === 0} onClick={() => update(old => moveBlock(old, block.id, -1))}><ArrowUp size={15} aria-hidden /></button>
        <button type="button" className={plain} aria-label="아래로 옮기기" disabled={i === book.blocks.length - 1} onClick={() => update(old => moveBlock(old, block.id, 1))}><ArrowDown size={15} aria-hidden /></button>
        <button type="button" className={plain} onClick={() => insert({ type: 'text', text: '' }, i)}>앞에 글 넣기</button>
        {form !== block.id && <button type="button" className={plain} onClick={() => { if (form) finish(book.blocks.find(item => item.id === form)!); setForm(block.id); }}>고치기</button>}
        {block.ink && <button type="button" className={plain} onClick={() => { setRemoved({ block, at: i, ink: true }); update(old => setInk(old, block.id, [])); }}>필기 지우기</button>}
        <button type="button" className={plain} onClick={() => { setRemoved({ block, at: i }); setForm(old => old === block.id ? undefined : old); update(old => dropBlock(old, block.id)); }}>지우기</button></div>}
      {editing && form === block.id ? <BlockForm key={block.id} block={block} run={run} busy={busy} stop={stop} done={() => finish(block)} change={next => apply(book.id, old => changeBlock(old, block.id, next), true)} />
        : <><BlockView block={block} />{!editing && block.type === 'code' && <button data-guide="book-open" type="button" className={plain + ' book-open'} onClick={async () => { if (await openCode(block.name, block.language, block.code)) close(); }}>편집기에서 열기</button>}</>}</article>)}</div>
    {removed && <section role="status" className="exam-row book-undo"><span>{removed.ink ? '필기를 지웠습니다.' : `${kindName[removed.block.type]} 하나를 지웠습니다.`}</span><button type="button" className={plain} onClick={() => { const { block, at, ink } = removed; if (ink) update(old => setInk(old, block.id, block.ink!)); else update(old => ({ ...old, updatedAt: Date.now(), blocks: [...old.blocks.slice(0, at), block, ...old.blocks.slice(at)] })); setRemoved(undefined); }}>되돌리기</button></section>}
    {(editing || !book.blocks.length) && <section className="exam-stack"><b>끝에 넣기</b><div data-guide="book-add" className="exam-row"><button type="button" className={plain} onClick={() => insert({ type: 'text', text: '' })}>글</button>
      <button type="button" className={plain} onClick={() => insert({ type: 'code', language: 'python', name: '', code: '' })}>빈 코드</button>
      <button type="button" className={plain} onClick={addSheet}>빈 필기장</button>
      {usable && <button type="button" className={plain} onClick={() => insert(codeOf(usable))}>편집기의 {usable.name}</button>}</div>
      <p className="exam-note">실행 장면은 실행 추적 화면에서, 그림은 실행 결과에서 <b>교재에 담기</b>를 눌러 넣습니다.</p></section>}
  </>;

  return <dialog data-guide-zone="book" ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board book-board" onCancel={event => { event.preventDefault(); back(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); back(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{book && !pending ? <button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />{inking ? '읽기' : '목록'}</button> : <BookOpen size={19} aria-hidden />}
      <h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">{heading}</h2>
      <HelpButton window="book" />
      <button className="grid w-11 place-items-center" type="button" aria-label="내 교재 닫기" onClick={close}><X size={18} /></button></header>
    {inking && book && error && <p role="alert" className="exam-alert">{error}</p>}
    {inking && book ? <InkBoard key={book.id} book={book} start={inking.start} addSheet={addSheet} done={() => setInking(undefined)} change={(id, ink) => apply(book.id, old => setInk(old, id, ink), true)} /> : <div className="study-body scroll-pane exam-body" ref={body}>
      {error && <p role="alert" className="exam-alert">{error}</p>}
      {failure ? <section><p role="alert">교재를 읽지 못했습니다. 저장 상태를 확인하고 앱을 다시 여세요.</p></section> : !books ? <section><p role="status">교재를 읽는 중…</p></section> : list || picker || page}
    </div>}
  </dialog>;
}
