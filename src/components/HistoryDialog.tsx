import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, History as HistoryIcon, X } from 'lucide-react';
import { formatBytes } from '../engines/engineManager';
import { changeHistory, loadHistory } from '../storage/db';
import { countRows, diffLines, foldRows } from '../storage/history/lineDiff';
import { compareStates, day, limits, nameVersion, reasonText, removeVersion, sizeOf, stateOf, versionState, type FileChange, type FileState, type History, type Version } from '../storage/history/records';
import type { CaptureVersion } from '../storage/useHistory';
import type { FileNode, Project } from '../types/ide';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import './history.css';

interface Props {
  close(): void;
  project: Project;
  files: readonly FileNode[];
  /** 실행하는 동안에는 파일을 바꾸지 않는다. */
  running: boolean;
  capture: CaptureVersion;
  restoreFile(projectId: string, file: FileState): Promise<'changed' | 'created' | undefined>;
  openVersion(name: string, files: readonly FileState[]): Promise<boolean>;
  /** 이전 코드를 실행 비교의 수정 전 코드로 고정한다. */
  pin(fileId: string, code: string): void;
  /** 파일을 바꾸었거나 다른 프로젝트를 열었다. */
  changed(): void;
  showToast(message: string): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const kindText = { auto: '저절로 남김', manual: '직접 남김', delete: '파일을 지우기 전', restore: '되돌리기 전' };
const changeText = { added: '새 파일', deleted: '지운 파일', changed: '고침', moved: '이름이나 자리만 바뀜' };
const failed = '저장하지 못했습니다. 저장 공간과 권한을 확인하세요.';

function when(at: number, now = Date.now()) {
  const date = new Date(at), time = date.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / day);
  return `${days === 0 ? '오늘' : days === 1 ? '어제' : date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} ${time}`;
}
const summary = (changes: readonly FileChange[]) => !changes.length ? '바뀐 파일 없음' : `${changes[0].path}${changes.length > 1 ? ` 외 ${changes.length - 1}개` : ''}`;

function Diff({ change }: { change: FileChange }) {
  const { blocks, tail } = useMemo(() => foldRows(diffLines(change.before, change.after)), [change.before, change.after]);
  if (!blocks.length) return <p className="exam-note">{change.kind === 'moved' ? '내용은 같습니다.' : '줄 끝의 표시만 다르거나 빈 파일입니다.'}</p>;
  const skip = (count: number) => count > 0 && <p className="diff-skip">같은 줄 {count}개</p>;
  return <div className="diff" tabIndex={0} role="group" aria-label={change.path + '에서 달라진 줄'}>
    {blocks.map((block, i) => <div key={i}>{skip(block.skipped)}
      {block.rows.map(row => <div key={`${row.before}-${row.after}`} className="diff-row" data-kind={row.kind}>
        <span className="diff-no">{row.before}</span><span className="diff-no">{row.after}</span><span className="diff-sign" role={row.kind === 'same' ? undefined : 'img'} aria-label={row.kind === 'removed' ? '전에 있던 줄' : row.kind === 'added' ? '새로 생긴 줄' : undefined}>{row.kind === 'removed' ? '−' : row.kind === 'added' ? '+' : ''}</span><code>{row.text || ' '}</code></div>)}</div>)}
    {skip(tail)}</div>;
}
function ChangeTitle({ change }: { change: FileChange }) {
  const { added, removed } = useMemo(() => countRows(diffLines(change.before, change.after)), [change.before, change.after]);
  return <><b>{change.path}</b><small>{changeText[change.kind]}{change.from && ` · 전에는 ${change.from}`}{added > 0 && ` · +${added}줄`}{removed > 0 && ` · −${removed}줄`}</small></>;
}

export function HistoryDialog({ close, project, files, running, capture, restoreFile, openVersion, pin, changed, showToast }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), title = useId();
  const [history, setHistory] = useState<History | null>(), [failure, setFailure] = useState(false);
  const [open, setOpen] = useState<number>(), [other, setOther] = useState('now');
  const [note, setNote] = useState(''), [name, setName] = useState<string>();
  const [message, setMessage] = useState(''), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const load = useCallback(async () => {
    try { const next = await loadHistory(project); if (alive.current) { setHistory(next ?? null); setFailure(false); } }
    catch { if (alive.current) setFailure(true); }
  }, [project]);
  useEffect(() => { alive.current = true; void load(); return () => { alive.current = false; }; }, [load]);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; setMessage(''); setAsking(false); setName(undefined); setOther('now'); }, [open]);

  const now = useMemo(() => stateOf(project.id, files), [project.id, files]);
  const versions = history?.versions ?? [], version = versions.find(item => item.no === open);
  const rows = useMemo(() => !history ? [] : history.versions.map((item, i) => ({ version: item,
    changes: compareStates(i ? versionState(history, history.versions[i - 1]) : [], versionState(history, item)) })).reverse(), [history]);
  const sinceLast = useMemo(() => history?.versions.length ? compareStates(versionState(history, history.versions.at(-1)!), now) : undefined, [history, now]);
  const back = () => version ? setOpen(undefined) : close();

  /** 저장이 끝날 때까지 다른 단추를 막는다. */
  async function work(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await action(); } finally { if (alive.current) setBusy(false); }
  }
  const take = () => work(async () => {
    const result = await capture(project.id, 'manual', note);
    if ('reason' in result) { setMessage(result.reason === 'failed' ? failed : reasonText[result.reason]); return; }
    setNote(''); setMessage(`#${result.no} 버전을 남겼습니다.`); await load();
  });
  const rename = (item: Version, text: string) => work(async () => {
    let reason = '';
    const saved = await changeHistory(project, old => { const next = old && nameVersion(old, item.no, text); if (!next) return; if ('reason' in next) { reason = reasonText[next.reason]; return; } return next.history; });
    if (!saved || reason) { setMessage(reason || failed); return; }
    setName(undefined); await load();
  });
  const remove = (item: Version) => work(async () => {
    if (!await changeHistory(project, old => old && removeVersion(old, item.no))) { setMessage(failed); return; }
    setOpen(undefined); await load(); showToast(`#${item.no} 버전을 지웠습니다.`);
  });
  const restore = (file: FileState) => work(async () => {
    // 되돌린 것을 다시 되돌릴 수 있게 지금 모습을 먼저 남긴다.
    const kept = await capture(project.id, 'restore');
    if ('reason' in kept && kept.reason !== 'same' && kept.reason !== 'empty') { setMessage('지금 내용을 버전으로 남기지 못해 되돌리지 않았습니다. 대신 새 프로젝트로 열 수 있습니다.'); return; }
    const done = await restoreFile(project.id, file);
    if (!done) { setMessage('되돌리지 못했습니다. 같은 이름의 폴더나 파일이 자리를 차지하고 있는지 확인하세요.'); return; }
    changed(); showToast(done === 'created' ? `${file.path}을(를) 다시 만들었습니다.` : `${file.path}을(를) 되돌렸습니다. 되돌리기 전 내용도 변경 이력에 있습니다.`); close();
  });

  const detail = (item: Version) => {
    const index = versions.indexOf(item), mine = versionState(history!, item), target = other === 'now' ? undefined : versions.find(each => String(each.no) === other);
    const theirs = target ? versionState(history!, target) : now, older = !!target && target.no < item.no;
    const changes = older ? compareStates(theirs, mine) : compareStates(mine, theirs), touched = new Set(changes.map(change => change.path));
    const [before, after] = older ? [`#${target.no}`, `#${item.no}`] : [`#${item.no}`, target ? `#${target.no}` : '지금'];
    return <>
      <section className="exam-stack"><h3>#{item.no} · {when(item.at)}</h3><p>{kindText[item.kind]}{item.note && <> · <b>{item.note}</b></>} · 파일 {item.files.length}개</p>
        {name === undefined ? <div className="exam-row">
          <button type="button" className={plain} disabled={busy} onClick={() => setName(item.note ?? '')}>{item.kind === 'manual' ? '이름 고치기' : '이름 붙여 오래 두기'}</button>
          <button type="button" className={plain} disabled={busy || running} onClick={() => work(async () => { if (await openVersion(`${project.name} #${item.no}`, mine)) { changed(); showToast(`#${item.no} 버전을 새 프로젝트로 열었습니다.`); close(); } })}>새 프로젝트로 열기</button>
          <button type="button" className={plain} disabled={busy} onClick={() => setAsking(true)}>버전 지우기</button></div>
          : <div className="exam-stack"><label className="own-field"><b>버전 이름</b><input type="text" maxLength={limits.note} value={name} placeholder="숙제 내기 전" onChange={event => setName(event.target.value)} /></label>
            <div className="exam-row"><button type="button" className={plain} onClick={() => setName(undefined)}>그만두기</button><button type="button" className={main} disabled={busy} onClick={() => void rename(item, name)}>저장</button></div></div>}
        {asking && <div role="alertdialog" aria-label="버전 지우기 확인" className="exam-stack"><p>#{item.no} 버전을 지웁니다. 되돌릴 수 없습니다. 지금 파일은 그대로입니다.</p>
          <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(false)}>그대로 두기</button><button type="button" className={main} disabled={busy} onClick={() => void remove(item)}>지우기</button></div></div>}
        {message && <p role="alert" className="exam-alert">{message}</p>}</section>
      <section className="exam-stack"><label className="own-field"><b>무엇과 견줄까요?</b><select aria-label="견줄 버전" value={other} onChange={event => setOther(event.target.value)}>
        <option value="now">지금 파일</option>{index > 0 && <option value={versions[index - 1].no}>바로 앞 버전 #{versions[index - 1].no}</option>}
        {versions.filter((each, i) => each !== item && i !== index - 1).reverse().map(each => <option key={each.no} value={each.no}>#{each.no} · {when(each.at)}{each.note ? ` · ${each.note}` : ''}</option>)}</select></label>
        <p role="status">{changes.length ? `${before}에서 ${after}까지 파일 ${changes.length}개가 바뀌었습니다. − 줄은 ${before}에, + 줄은 ${after}에 있습니다.` : `${before}와(과) ${after}의 파일이 모두 같습니다.`}</p></section>
      {changes.map(change => { const file = mine.find(each => each.id === change.id || each.path === change.path || each.path === change.from);
        const live = file && files.find(each => each.id === file.id && each.type === 'file');
        return <details key={change.path + change.kind} className="history-file" open={changes.length === 1 || undefined}><summary><ChangeTitle change={change} /></summary><Diff change={change} />
          {file && <div className="exam-row">{!target && change.kind !== 'moved' && <button type="button" className={main} disabled={busy || running} onClick={() => void restore(file)}>{change.kind === 'deleted' ? '이 파일 다시 만들기' : `#${item.no}의 내용으로 되돌리기`}</button>}
            {live && /\.(py|c)$/.test(live.name) && live.content !== file.content && <button type="button" className={plain} onClick={() => { pin(live.id, file.content); showToast(`#${item.no}의 ${live.name}을(를) 수정 전 코드로 정했습니다. 실행 추적의 '수정 전후 비교'에서 실행하세요.`); }}>실행 비교의 수정 전으로 쓰기</button>}</div>}</details>; })}
      {mine.length > touched.size && changes.length > 0 && <p className="exam-note">그대로인 파일 · {mine.filter(file => !touched.has(file.path)).map(file => file.path).slice(0, 12).join(', ') || '없음'}</p>}
      {running && <p className="exam-note">실행이 끝나면 되돌릴 수 있습니다.</p>}
    </>;
  };

  return <dialog ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board history-board" onCancel={event => { event.preventDefault(); back(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); back(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2">{version ? <button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />목록</button> : <HistoryIcon size={19} aria-hidden />}
      <h2 id={title} className="min-w-0 flex-1 truncate text-base font-bold">변경 이력 · {project.name}</h2>
      <button className="grid w-11 place-items-center" type="button" aria-label="변경 이력 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body" ref={body}>
      {failure ? <section><p role="alert">변경 이력을 읽지 못했습니다. 저장 상태를 확인하고 앱을 다시 여세요.</p></section>
        : history === undefined ? <section><p role="status">변경 이력을 읽는 중…</p></section>
        : version ? detail(version) : <>
          <section className="exam-stack"><h3>지금 버전 남기기</h3>
            <p>{sinceLast ? sinceLast.length ? `마지막 버전 뒤로 바뀐 파일 · ${summary(sinceLast)}` : '마지막 버전과 같습니다.' : '편집을 시작하면 바꾸기 전의 모습을 저절로 남깁니다.'}</p>
            <label className="own-field"><b>이름</b><small>비워도 됩니다. 직접 남긴 버전은 지울 때까지 남습니다.</small><input type="text" maxLength={limits.note} value={note} placeholder="정렬까지 완성" onChange={event => setNote(event.target.value)} /></label>
            <button type="button" className={main} disabled={busy} onClick={() => void take()}>버전 남기기</button>
            {message && <p role="status">{message}</p>}</section>
          {rows.length > 0 && <ul aria-label="버전 목록" className="exam-list">{rows.map(({ version: item, changes }) => <li key={item.no}><button type="button" className="exam-line history-line" onClick={() => setOpen(item.no)}>
            <span><b>{when(item.at)}{item.note && ` · ${item.note}`}</b><small>#{item.no} · {kindText[item.kind]} · {item === versions[0] ? `파일 ${item.files.length}개` : summary(changes)}</small></span><ChevronRight size={16} aria-hidden /></button></li>)}</ul>}
          <section><p className="exam-note">저절로 남긴 버전은 하루가 지나면 날마다 마지막 하나만, {limits.days}일이 지나면 지웁니다. 이 기기에만 있고 전체 백업에는 들어가지 않습니다.{history && ` 쓰는 공간 · 약 ${formatBytes(sizeOf(history) * 2)}`}</p></section></>}
    </div>
  </dialog>;
}
