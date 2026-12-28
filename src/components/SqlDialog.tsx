import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Database, X } from 'lucide-react';
import type { GrammarBook } from '../learning/grammar/records';
import { triggerDownload } from '../storage/backup';
import { changeBase, loadBases } from '../storage/db';
import { allBases, baseSize, createBase, isPlain, isSample, keepQuery, sampleBase, setupOf, startOf } from '../sql/bases';
import { explainSql } from '../sql/errors';
import { cleanName, sqlLimits, type SqlBase } from '../sql/records';
import { runSql, type RunSql, type TableInfo } from '../sql/runner';
import { sampleOf, samples, type Sample } from '../sql/samples';
import { sqlTopicOf } from '../sql/topics';
import { SqlStudy, type SqlDraft, type StudyView } from './SqlStudy';
import { engineBusy, engineFailed, main, plain, SqlTables, typing, useSql } from './SqlViews';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import './sql.css';
import { HelpButton } from './HelpButton';

/** 닫았다가 다시 열어도 이어지게 앱이 기억하고 저장하지 않는다. */
export interface SqlMemory { tab: 'work' | 'study'; base: string; view: StudyView; drafts: Map<string, SqlDraft> }
export const newSqlMemory = (): SqlMemory => ({ tab: 'work', base: samples[0].id, view: { tab: 'lesson' }, drafts: new Map() });
interface Props {
  close(): void;
  memory: { current: SqlMemory | undefined };
  run: RunSql;
  busy: boolean;
  stop?(): void;
  book?: GrammarBook;
  setBook?(change: (old: GrammarBook | undefined) => GrammarBook | undefined): void;
  showToast(message: string): void;
}
const saveFailed = '저장하지 못했습니다. 저장 공간과 권한을 확인하세요.';
const words = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'JOIN', 'LEFT JOIN', 'ON', 'AND', 'COUNT(*)', '*', '=', "''"];

export function SqlDialog({ close, memory, run, busy, stop, book, setBook, showToast }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), area = useRef<HTMLTextAreaElement>(null), file = useRef<HTMLInputElement>(null), title = useId();
  const [tab, setTab] = useState(() => (memory.current ??= newSqlMemory()).tab), [chosen, setChosen] = useState(memory.current!.base), [view, setView] = useState(memory.current!.view);
  const [stored, setStored] = useState<SqlBase[]>(), [failure, setFailure] = useState(false), [error, setError] = useState('');
  const [tables, setTables] = useState<Record<string, TableInfo[]>>({}), [asking, setAsking] = useState<'reset' | 'remove' | 'rename'>(), [name, setName] = useState('');
  // 방금 바꾸기 전의 상태. 화면을 닫으면 잊는다.
  const [undo, setUndo] = useState<Record<string, (string | undefined)[]>>({});
  const [retry, setRetry] = useState(0);
  const latest = useRef<SqlBase[]>([]), waiting = useRef(new Map<string, number>()), alive = useRef(true), loading = useRef('');
  const tools = { run, busy, stop }, { execute, trace, clear, working, view: shown } = useSql(tools);
  latest.current = stored ?? [];
  const bases = allBases(stored ?? []), base = bases.find(item => item.id === chosen) ?? bases[0];
  memory.current = { ...memory.current!, tab, base: base.id, view };

  useEffect(() => {
    alive.current = true;
    loadBases().then(list => { if (alive.current) setStored(list); }, () => { if (alive.current) { setStored([]); setFailure(true); } });
    return () => { alive.current = false; };
  }, []);
  const store = useCallback((id: string) => {
    window.clearTimeout(waiting.current.get(id)); waiting.current.delete(id);
    const next = latest.current.find(item => item.id === id);
    void changeBase(id, () => next && !isPlain(next) ? next : null).then(saved => { if (!saved && alive.current) setError(saveFailed); });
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
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; }, [tab, view.topicId, view.questionId, view.tab]);
  useEffect(() => { clear(); setError(''); setAsking(undefined); }, [base.id, tab, clear]);

  const put = (next: SqlBase, slow = false) => {
    const others = latest.current.filter(item => item.id !== next.id);
    if (others.reduce((sum, item) => sum + baseSize(item), baseSize(next)) > sqlLimits.total) { setError('SQL 실습에 쓰는 공간이 가득 찼습니다. 쓰지 않는 데이터베이스를 내보낸 뒤 지우세요.'); return false; }
    latest.current = [...others, next];
    setStored(latest.current);
    window.clearTimeout(waiting.current.get(next.id));
    waiting.current.set(next.id, window.setTimeout(() => store(next.id), slow ? 700 : 0));
    return true;
  };
  const find = (id: string) => allBases(latest.current).find(item => item.id === id);
  // 보고 있는 데이터베이스의 표를 읽는다. 실행 중이면 끝난 뒤에 읽는다.
  const question = tab === 'study' ? sqlTopicOf(view.questionId ?? '')?.questions.find(item => item.id === view.questionId) : undefined;
  const wanted = tab === 'work' ? base.id : question ? 'sample:' + question.db : '';
  const setup = !wanted ? '' : wanted.startsWith('sample:') ? sampleOf(wanted.slice(7))!.script : setupOf(base);
  useEffect(() => {
    if (!stored || !wanted || tables[wanted] || busy || loading.current === wanted) return;
    loading.current = wanted;
    void runSql(run, [{ setup, tables: true }]).then(reports => {
      loading.current = '';
      if (!alive.current || !reports) return;
      const [report] = reports;
      if (report.error) setError(explainSql(report.error.text));
      setTables(old => old[wanted] ? old : { ...old, [wanted]: report.tables ?? [] });
    }, () => { if (alive.current) setError(engineFailed); });
  }, [stored, wanted, tables, busy, run, setup, retry]);

  async function start() {
    const { id } = base, before = base.now, sql = base.draft;
    setError('');
    const report = await execute(setupOf(base), sql, { dump: true, tables: true });
    const now = find(id);
    if (!report || report.error || !now || !alive.current) return;
    if (report.dump !== undefined && !put({ ...now, now: report.dump, updatedAt: Date.now() })) return;
    if (report.dump !== undefined) setUndo(old => ({ ...old, [id]: [...(old[id] ?? []).slice(-9), before] }));
    if (report.tables) setTables(old => ({ ...old, [id]: report.tables! }));
  }
  /** 자료를 정한 상태로 돌린다. */
  const turn = (now: string | undefined) => { const { now: _, ...rest } = base; if (!put({ ...rest, ...(now === undefined ? {} : { now }), updatedAt: Date.now() })) return false; setTables(old => { const { [base.id]: gone, ...others } = old; return others; }); clear(); return true; };
  function insert(text: string) {
    // 단추를 누르면 칸에서 벗어나지만 커서가 있던 자리는 남아 있다. 한 번도 누르지 않았으면 끝에 넣는다.
    const el = area.current, placed = !!el && (document.activeElement === el || el.selectionStart > 0);
    const at = placed ? el.selectionStart : base.draft.length, end = placed ? el.selectionEnd : at;
    const before = base.draft.slice(0, at), gap = before && !/[\s(.]$/.test(before) && !/^[,;)]/.test(text) ? ' ' : '', next = before + gap + text + base.draft.slice(end);
    if (next.length > sqlLimits.draft) return;
    put({ ...base, draft: next }, true);
    const cursor = at + gap.length + text.length - (text === "''" ? 1 : 0);
    requestAnimationFrame(() => { if (area.current) { area.current.focus({ preventScroll: true }); area.current.setSelectionRange(cursor, cursor); } });
  }
  function add(next: SqlBase) {
    if (latest.current.filter(item => !isSample(item.id)).length >= sqlLimits.bases) { setError(`데이터베이스는 ${sqlLimits.bases}개까지 만들 수 있습니다.`); return; }
    if (put(next)) setChosen(next.id);
  }
  async function receive(picked: File) {
    setError('');
    try {
      if (picked.size > sqlLimits.script) { setError('파일이 너무 큽니다. 300 KB보다 작은 SQL 파일을 고르세요.'); return; }
      const text = (await picked.text()).replace(/^\ufeff/, ''), reports = await runSql(run, [{ setup: '', sql: text, dump: true }]);
      if (!alive.current) return;
      if (!reports) { setError(engineBusy); return; }
      const [report] = reports;
      if (report.error) { setError(`${picked.name} · ${report.error.at ? report.error.at + '번째 문장 · ' : ''}${explainSql(report.error.text)}`); return; }
      if (!report.dump) { setError(`${picked.name} · 표를 만드는 문장이 없습니다. CREATE TABLE이 든 SQL 파일을 고르세요.`); return; }
      add(createBase(picked.name.replace(/\.sql$/i, ''), report.dump));
    } catch { if (alive.current) setError(engineFailed); }
  }
  function carry(db: Sample['id'], sql: string) {
    const old = find(db)!, first = sampleBase(db).draft, kept = old.draft.trim() && old.draft !== first && old.draft !== sql ? keepQuery(old, old.draft) : old;
    if (!put({ ...(typeof kept === 'string' ? old : kept), draft: sql })) return;
    setChosen(db); setTab('work');
    if (kept !== old && typeof kept !== 'string') showToast('쓰던 질의는 보관한 질의에 넣었습니다.');
  }
  const back = () => { if (tab === 'study' && view.questionId) setView({ ...view, questionId: undefined }); else if (tab === 'study' && view.topicId) setView({ tab: 'lesson' }); else close(); };
  const inside = tab === 'study' && !!view.topicId, changed = base.now !== undefined, own = !isSample(base.id), steps = undo[base.id] ?? [];

  const work = stored && <>
    <section className="exam-stack">
      <div className="sql-choose"><label data-guide="sql-base" className="own-field"><b>데이터베이스</b><select value={base.id} disabled={working} onChange={event => setChosen(event.target.value)}>
        {bases.map(item => <option key={item.id} value={item.id}>{item.title}{isSample(item.id) ? ` · ${sampleOf(item.id)!.about}` : ''}</option>)}</select></label></div>
      {tables[base.id] ? <SqlTables key={base.id} tables={tables[base.id]} insert={insert} /> : <div className="exam-row"><p role="status" className="exam-note">표를 읽는 중입니다. 처음에는 Python 엔진을 준비하느라 몇 초 걸립니다.</p>{!busy && <button type="button" className={plain} onClick={() => { loading.current = ''; setRetry(retry + 1); }}>다시 읽기</button>}</div>}
      {(changed || steps.length > 0) && <div data-guide="sql-turn" className="exam-row"><span className="sql-changed">{changed ? '처음 상태에서 바뀌었습니다.' : '처음 상태입니다.'}</span>
        {steps.length > 0 && <button type="button" className={plain} disabled={working} onClick={() => { const last = steps[steps.length - 1]; if (turn(last)) setUndo(old => ({ ...old, [base.id]: steps.slice(0, -1) })); }}>방금 바꾼 것 되돌리기</button>}
        {changed && <button type="button" className={plain} disabled={working} onClick={() => setAsking('reset')}>처음 상태로</button>}</div>}
      {asking === 'reset' && <div role="alertdialog" aria-label="처음 상태로 확인" className="exam-stack"><p>'{base.title}'의 자료를 처음 상태로 돌립니다. 보관한 질의는 그대로입니다.</p>
        <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(undefined)}>그대로 두기</button><button type="button" className={main} onClick={() => { const before = base.now; if (turn(undefined)) { setUndo(old => ({ ...old, [base.id]: [...steps.slice(-9), before] })); setAsking(undefined); } }}>처음 상태로 돌리기</button></div></div>}
    </section>
    <section className="exam-stack">
      <label data-guide="sql-text" className="own-field"><b>질의</b><textarea ref={area} {...typing} className="own-code sql-input" rows={6} maxLength={sqlLimits.draft} value={base.draft} onChange={event => put({ ...base, draft: event.target.value }, true)}
        onKeyDown={event => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !busy && base.draft.trim()) { event.preventDefault(); void start(); } }} /></label>
      <div data-guide="sql-words" className="sql-words" role="group" aria-label="낱말 넣기">{words.map(word => <button key={word} type="button" className={plain} onClick={() => insert(word)}>{word}</button>)}</div>
      <div className="exam-row"><button data-guide="sql-run" type="button" className={main} disabled={busy || !base.draft.trim()} onClick={() => void start()}>실행</button>
        <button data-guide="sql-trace" type="button" className={plain} disabled={busy || !base.draft.trim()} onClick={() => void trace(setupOf(base), base.draft)}>과정 보기</button>
        <button data-guide="sql-keep" type="button" className={plain} disabled={!base.draft.trim()} onClick={() => { const next = keepQuery(base, base.draft); if (typeof next === 'string') setError(next); else if (put(next)) showToast('질의를 보관했습니다.'); }}>질의 보관</button>
        {working && stop && <button type="button" className={plain} onClick={stop}>멈추기</button>}</div>
      {working && <p role="status">실행하는 중…</p>}{shown}</section>
    {base.saved.length > 0 && <section className="exam-stack"><h3>보관한 질의 {base.saved.length}개</h3><ul data-guide="sql-kept" className="exam-list" aria-label="보관한 질의">{base.saved.map(item => <li key={item.id} className="sql-kept">
      <button type="button" className="exam-line" onClick={() => { put({ ...base, draft: item.sql }); clear(); area.current?.focus(); }}><span>{item.name}</span></button>
      <button type="button" className={plain} aria-label={`${item.name} 지우기`} onClick={() => put({ ...base, saved: base.saved.filter(other => other.id !== item.id) })}><X size={15} aria-hidden /></button></li>)}</ul></section>}
    <section className="exam-stack"><h3>내 데이터베이스</h3><p className="exam-note">빈 데이터베이스에 표를 직접 만들거나, SQL 파일을 받아 시작합니다.</p>
      <div data-guide="sql-own" className="exam-row"><button type="button" className={plain} onClick={() => add({ ...createBase('새 데이터베이스', ''), draft: 'CREATE TABLE friends (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL\n);' })}>새로 만들기</button>
        <button type="button" className={plain} disabled={busy} onClick={() => file.current?.click()}>SQL 파일 받기</button>
        <button type="button" className={plain} onClick={() => triggerDownload(new Blob([`-- ${base.title}\n${setupOf(base)}\n`], { type: 'application/sql;charset=utf-8' }), `${base.title.replace(/[^\w가-힣-]+/g, '_') || 'database'}.sql`)}>SQL로 내보내기</button>
        {own && <><button type="button" className={plain} onClick={() => { setName(base.title); setAsking('rename'); }}>이름 바꾸기</button><button type="button" className={plain} onClick={() => setAsking('remove')}>지우기</button></>}</div>
      <input ref={file} type="file" accept=".sql,.txt,application/sql,text/plain" aria-label="SQL 파일 고르기" hidden onChange={event => { const picked = event.target.files?.[0]; event.target.value = ''; if (picked) void receive(picked); }} />
      {asking === 'rename' && <div className="exam-stack"><label className="own-field"><b>이름</b><input type="text" maxLength={sqlLimits.title} value={name} onChange={event => setName(event.target.value)} /></label>
        <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(undefined)}>취소</button><button type="button" className={main} disabled={!cleanName(name)} onClick={() => { if (put({ ...base, title: cleanName(name), updatedAt: Date.now() })) setAsking(undefined); }}>바꾸기</button></div></div>}
      {asking === 'remove' && <div role="alertdialog" aria-label="데이터베이스 지우기 확인" className="exam-stack"><p>'{base.title}'의 표와 보관한 질의를 지웁니다. 되돌릴 수 없습니다.</p>
        <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(undefined)}>그대로 두기</button><button type="button" className={main} onClick={async () => {
          const { id } = base; window.clearTimeout(waiting.current.get(id)); waiting.current.delete(id);
          if (!await changeBase(id, () => null)) { setError(saveFailed); return; }
          latest.current = latest.current.filter(item => item.id !== id); setStored(latest.current); setChosen(samples[0].id);
        }}>지우기</button></div></div>}</section></>;

  return <dialog data-guide-zone="sql" ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board exam-board sql-board" onCancel={event => { event.preventDefault(); back(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); back(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{inside ? <button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />{view.questionId ? '문제' : '주제'}</button> : <Database size={19} aria-hidden />}
      <h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">{inside ? sqlTopicOf(view.topicId!)?.title : 'SQL 실습'}</h2>
      <HelpButton window="sql" />
      <button className="grid w-11 place-items-center" type="button" aria-label="SQL 실습 닫기" onClick={close}><X size={18} /></button></header>
    <div data-guide="sql-tabs" className="study-filters" role="group" aria-label="SQL 화면"><button type="button" aria-pressed={tab === 'work'} onClick={() => setTab('work')}>직접 해 보기</button><button type="button" aria-pressed={tab === 'study'} onClick={() => setTab('study')}>배우고 풀기</button></div>
    <div className="study-body scroll-pane exam-body" ref={body}>
      {failure && <p role="alert" className="exam-alert">저장한 자료를 읽지 못했습니다. 지금 바꾸는 내용은 저장되지 않을 수 있습니다.</p>}
      {error && <p role="alert" className="exam-alert">{error}</p>}
      {tab === 'study' ? <SqlStudy view={view} go={next => setView(old => ({ ...old, ...next }))} book={book} setBook={setBook} drafts={memory.current!.drafts} tools={tools} tablesOf={id => tables['sample:' + id]} carry={carry} />
        : work || <section><p role="status">자료를 읽는 중…</p></section>}
    </div>
  </dialog>;
}
