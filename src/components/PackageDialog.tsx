import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Package, X } from 'lucide-react';
import { formatBytes, requestPersistentStorage } from '../engines/engineManager';
import { packages, partsOf, sizeOf, packageFiles, type PackageInfo } from '../engines/packages/catalog';
import { dependents, hasPackage, installPackage, readShelf, removeAllPackages, removePackage, type PackageShelf } from '../engines/packages/store';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './packages.css';
import { HelpButton } from './HelpButton';

interface Props {
  close(): void;
  /** 처음에 보여 줄 패키지 */
  initial?: string;
  /** 지운 패키지가 실행 중인 엔진에 남지 않게 다시 시작한다. */
  resetPython(): void;
  openSample(name: string, code: string): Promise<boolean>;
  showToast(message: string): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const base = () => new URL('./', window.location.href).href;
const nameOf = (id: string) => packages.find(item => item.id === id)?.name ?? id;

export function PackageDialog({ close, initial, resetPython, openSample, showToast }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), title = useId();
  const [shelf, setShelf] = useState<PackageShelf>();
  const [job, setJob] = useState<{ id: string; done: number; total: number }>();
  const [error, setError] = useState<{ id?: string; text: string }>();
  const [asking, setAsking] = useState<string>();
  const stop = useRef<AbortController>(undefined), alive = useRef(true);
  const refresh = useCallback(async () => {
    try { const next = await readShelf(base()); if (alive.current) setShelf(next); }
    catch { if (alive.current) setError({ text: '받은 패키지를 확인하지 못했습니다. 앱을 다시 열어 보세요.' }); }
  }, []);
  useEffect(() => { alive.current = true; void refresh(); return () => { alive.current = false; stop.current?.abort(); }; }, [refresh]);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    if (initial) el.querySelector(`[data-package="${initial}"]`)?.scrollIntoView?.({ block: 'center' });
    return () => el.close?.();
  }, [initial]);

  async function install({ id, name }: PackageInfo) {
    if (stop.current) return;
    const control = stop.current = new AbortController();
    setError(undefined); setAsking(undefined); setJob({ id, done: 0, total: 1 });
    try {
      await requestPersistentStorage();
      await installPackage(base(), id, (done, total) => { if (alive.current) setJob({ id, done, total }); }, control.signal);
      showToast(`${name} 패키지를 받았습니다. 이제 오프라인에서도 쓸 수 있습니다.`);
    } catch (reason) {
      if (!control.signal.aborted && alive.current) setError({ id, text: reason instanceof Error ? reason.message : '받지 못했습니다. 다시 시도하세요.' });
    } finally {
      stop.current = undefined;
      if (alive.current) { setJob(undefined); await refresh(); }
    }
  }
  async function remove(id: string) {
    setAsking(undefined); setError(undefined);
    try {
      if (id === 'all') await removeAllPackages(base()); else await removePackage(base(), id);
      resetPython();
      showToast(id === 'all' ? '받은 패키지를 모두 지웠습니다.' : `${nameOf(id)} 패키지를 지웠습니다.`);
    } catch { setError({ text: '지우지 못했습니다. 앱을 다시 연 뒤 시도하세요.' }); }
    await refresh();
  }

  const row = (item: PackageInfo) => {
    const parts = partsOf(item.id), ready = !!shelf && hasPackage(shelf, item.id), missing = parts.filter(part => !shelf?.files.has(part)), left = sizeOf(missing);
    const others = shelf ? dependents(shelf, item.id) : [], running = job?.id === item.id;
    const extra = parts.filter(part => part !== item.id);
    return <section data-guide="pack-card" key={item.id} aria-label={item.name} data-package={item.id} data-chosen={item.id === initial || undefined} className="exam-stack package-card">
      <div className="package-head"><h3>{item.name}</h3><span className="package-state" data-ready={ready}>{!shelf ? '확인 중' : ready ? '받음' : formatBytes(left)}</span></div>
      <p>{item.about}</p>
      {running && <div className="exam-stack"><progress max={job.total || 1} value={job.done} aria-label={item.name + ' 받는 중'} />
        <div className="exam-row package-line"><span role="status">{formatBytes(job.done)} / {formatBytes(job.total)}</span><button type="button" className={plain} onClick={() => stop.current?.abort()}>멈추기</button></div></div>}
      {error?.id === item.id && <p role="alert" className="exam-alert">{error.text}</p>}
      {asking === item.id ? <div role="alertdialog" aria-label={item.name + ' 지우기 확인'} className="exam-stack"><p>{others.length ? `이 패키지를 쓰는 ${others.map(other => other.name).join(', ')}도 함께 지웁니다. ` : ''}코드는 그대로 있습니다. 다시 쓰려면 인터넷에 연결해 받아야 합니다.</p>
        <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(undefined)}>그대로 두기</button><button type="button" className={main} onClick={() => void remove(item.id)}>지우기</button></div></div>
        : !running && shelf && <div className="exam-row">
          {!ready && <button data-guide="pack-get" type="button" className={main} disabled={!!job} onClick={() => void install(item)}>{missing.length < parts.length ? '이어서 받기' : '받기'} · {formatBytes(left)}</button>}
          {ready && <button data-guide="pack-sample" type="button" className={main} onClick={async () => { if (await openSample(item.id.replaceAll('-', '_') + '_예제.py', item.sample)) close(); }}>예제 파일 열기</button>}
          {ready && <button data-guide="pack-drop" type="button" className={plain} disabled={!!job} onClick={() => setAsking(item.id)}>지우기</button>}</div>}
      <details><summary data-guide="pack-more">예제와 자세한 정보</summary>
        <pre tabIndex={0} aria-label={item.name + ' 예제 코드'}>{item.sample}</pre>
        {item.output && <pre aria-label={item.name + ' 예제의 출력'}>{item.output}</pre>}
        <p>파일 · {packageFiles[item.id].file.split('/').pop()}</p>
        {extra.length > 0 && <p>함께 받는 파일 · {extra.join(', ')}</p>}
        <p>라이선스 · {item.license}</p></details>
    </section>;
  };

  return <dialog data-guide-zone="package" ref={dialog} aria-labelledby={title} className="study-board problem-bank exam-board package-board" onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2"><Package size={19} aria-hidden /><h2 id={title} className="flex-1 text-base font-bold">Python 패키지</h2>
      <HelpButton window="package" />
      <button className="grid w-11 place-items-center" type="button" aria-label="Python 패키지 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body">
      <section className="exam-stack"><p>받은 패키지는 이 기기에 저장되어 오프라인에서도 쓸 수 있습니다. 코드에 import를 적으면 실행할 때 저절로 불러옵니다.</p>
        {job && <p>이 화면을 닫으면 받기를 멈춥니다. 다 받은 파일은 남아 다음에 이어서 받습니다.</p>}
        {shelf && shelf.oldFiles > 0 && <p className="exam-alert">앱을 업데이트하면서 Python 엔진이 바뀌어 전에 받은 파일 {shelf.oldFiles}개를 쓸 수 없습니다. 필요한 패키지를 다시 받으세요.</p>}
        {error && !error.id && <p role="alert" className="exam-alert">{error.text}</p>}</section>
      {packages.map(row)}
      {shelf && shelf.bytes > 0 && <section className="exam-stack"><p>이 기기에서 쓰는 공간 · <b>{formatBytes(shelf.bytes)}</b></p>
        {asking === 'all' ? <div role="alertdialog" aria-label="모두 지우기 확인" className="exam-row"><button type="button" className={plain} onClick={() => setAsking(undefined)}>그대로 두기</button><button type="button" className={main} onClick={() => void remove('all')}>모두 지우기</button></div>
          : <div className="exam-row"><button data-guide="pack-all" type="button" className={plain} disabled={!!job} onClick={() => setAsking('all')}>받은 패키지 모두 지우기</button></div>}</section>}
    </div>
  </dialog>;
}
