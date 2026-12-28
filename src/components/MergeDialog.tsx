import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, GitMerge, X } from 'lucide-react';
import type { Added, Choice, Difference } from '../storage/merge/files';
import type { Merged } from '../storage/merge/plan';
import { LineDiff } from './LineDiff';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';
import './merge.css';
import { HelpButton } from './HelpButton';

type Plan = (choices?: Readonly<Record<string, Choice>>) => Merged;
interface Props {
  /** 백업에 적힌 때 */
  exportedAt?: string;
  /** 이 기기의 자료를 읽어 합친 결과를 미리 계산한다. 저장하지 않는다. */
  planMerge(): Promise<Plan>;
  onMerge(choices: Readonly<Record<string, Choice>>): void;
  /** 백업 미리보기로 돌아간다. */
  back(): void;
  close(): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const kindText = { file: '파일', project: '프로젝트', own: '내 문제', book: '교재', base: '데이터베이스' };
const when = (at: number) => new Date(at).toLocaleString('ko-KR', { ...(new Date(at).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }), month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function DifferenceRow({ item, choice, choose }: { item: Difference; choice: Choice; choose(choice: Choice): void }) {
  const [open, setOpen] = useState(false);
  const options: [Choice, string, string][] = [['mine', '이 기기 것', when(item.mineAt)], ['theirs', '백업 것', when(item.theirsAt)], ...(item.both ? [['both', '둘 다 두기', '이름에 (백업)'] as [Choice, string, string]] : [])];
  return <li className="merge-item">
    <div><b>{item.title}</b><small>{item.where ?? kindText[item.kind]}</small></div>
    <div data-guide="merge-pick" role="group" aria-label={`${item.title}에 쓸 것`} className="merge-choices">
      {options.map(([value, name, note]) => <button key={value} type="button" className={plain} aria-pressed={choice === value} onClick={() => choose(value)}><b>{name}</b><small>{note}</small></button>)}</div>
    <small>{item.why}</small>
    <details onToggle={event => setOpen(event.currentTarget.open)}><summary data-guide="merge-lines">달라진 줄 보기</summary>
      {open && <><p className="exam-note">− 이 기기에만 있는 줄 · + 백업에만 있는 줄</p><LineDiff before={item.mine} after={item.theirs} label={item.title + '에서 달라진 줄'} removed="이 기기에만 있는 줄" added="백업에만 있는 줄" /></>}</details></li>;
}

export function MergeDialog({ exportedAt, planMerge, onMerge, back, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), title = useId();
  const [plan, setPlan] = useState<Plan>(), [failure, setFailure] = useState(false), [choices, setChoices] = useState<Record<string, Choice>>({});
  useEffect(() => {
    let alive = true;
    planMerge().then(next => { if (alive) setPlan(() => next); }, () => { if (alive) setFailure(true); });
    return () => { alive = false; };
  }, [planMerge]);
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  const merged = useMemo(() => plan?.(choices), [plan, choices]);
  const choose = (key: string, choice: Choice) => setChoices(old => ({ ...old, [key]: choice }));
  const all = (choice?: Choice) => setChoices(old => Object.fromEntries([...Object.entries(old).filter(([key]) => !merged!.differences.some(item => item.key === key)), ...(choice ? merged!.differences.map(item => [item.key, choice] as const) : [])]));
  const groups = useMemo(() => { const map = new Map<string, Added[]>(); for (const item of merged?.added ?? []) map.set(item.group, [...map.get(item.group) ?? [], item]); return [...map]; }, [merged]);
  const has = (item: Added) => choices[item.key] !== 'skip', taken = merged?.added.filter(has).length ?? 0;

  return <dialog data-guide-zone="merge" ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board merge-board" onCancel={event => { event.preventDefault(); back(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); back(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2"><button type="button" className="flex items-center gap-1 px-1" onClick={back}><ArrowLeft size={17} aria-hidden />미리보기</button>
      <h2 id={title} className="flex min-w-0 flex-1 items-center gap-2 text-base font-bold"><GitMerge size={18} aria-hidden /><span className="truncate">이 기기에 합치기</span></h2>
      <HelpButton window="merge" />
      <button className="grid w-11 place-items-center" type="button" aria-label="합치기 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body">
      {failure ? <section><p role="alert">이 기기의 교재와 SQL 자료를 읽지 못해 합칠 수 없습니다. 바뀐 것은 없습니다. 앱을 다시 열고 시도하세요.</p></section>
        : !merged ? <section><p role="status">두 기기의 자료를 견주는 중…</p></section> : <>
          <section className="exam-stack"><p role="status">{merged.nothing ? '백업에 있는 것이 이 기기에 모두 있습니다. 합칠 것이 없습니다.' : !merged.differences.length && !merged.added.length ? <><b>학습 기록</b>에만 합칠 것이 있습니다. 파일은 그대로입니다.</> : <><b>서로 다른 것 {merged.differences.length}개, 새로 들어오는 것 {merged.added.length}개</b>가 있습니다.</>}</p>
            <p className="exam-note">{exportedAt && `${when(Date.parse(exportedAt))}에 만든 백업입니다. `}이 기기의 파일과 기록은 지우지 않습니다. 설정, 화면 배치, 표준 입력과 열어 둔 파일은 이 기기의 것을 그대로 씁니다.</p></section>
          {merged.differences.length > 0 && <section className="exam-stack"><h3>서로 다른 것</h3>
            <p>어느 쪽을 쓸지 고르세요. 처음에는 더 나중에 고친 쪽이 골라져 있습니다. 고르지 않은 파일의 내용은 변경 이력에 남깁니다.</p>
            {merged.differences.length > 1 && <div data-guide="merge-all" className="exam-row"><button type="button" className={plain} onClick={() => all()}>나중에 고친 쪽으로</button><button type="button" className={plain} onClick={() => all('mine')}>모두 이 기기 것</button><button type="button" className={plain} onClick={() => all('theirs')}>모두 백업 것</button></div>}
            <ul aria-label="서로 다른 것" className="exam-list">{merged.differences.map(item => <DifferenceRow key={item.key} item={item} choice={choices[item.key] ?? item.suggest} choose={choice => choose(item.key, choice)} />)}</ul></section>}
          {groups.length > 0 && <section className="exam-stack"><h3>새로 들어오는 것</h3>
            <p>백업에만 있는 것입니다. 이 기기에서 일부러 지운 것이 있으면 체크를 푸세요.</p>
            {groups.map(([group, items]) => <div data-guide="merge-new" key={group} role="group" aria-label={group + '에 들어오는 것'} className="merge-group"><b>{group}</b>
              {items.map(item => <label key={item.key} className="own-check"><input type="checkbox" checked={has(item)} onChange={event => choose(item.key, event.target.checked ? 'theirs' : 'skip')} /><span>{item.title}</span></label>)}</div>)}</section>}
          {merged.records.length > 0 && <section className="exam-stack"><h3>함께 모으는 기록</h3>
            <ul data-guide="merge-records" aria-label="함께 모으는 기록" className="merge-records">{merged.records.map(({ name, text }) => <li key={name}><b>{name}</b> · {text}</li>)}</ul>
            <p className="exam-note">같은 문제를 두 기기에서 풀었으면 횟수를 더하지 않고 큰 쪽을 씁니다. 그래서 같은 백업을 다시 합쳐도 기록이 부풀지 않습니다.</p></section>}
          {merged.notes.length > 0 && <div role="alert" className="exam-alert"><p>한도를 넘어 합치지 못하는 것이 있습니다.</p>{merged.notes.map(note => <p key={note}>{note}</p>)}</div>}
        </>}
    </div>
    <footer className="merge-foot">{merged && !merged.nothing && <p>{[merged.differences.length > 0 && `다른 것 ${merged.differences.length}개`, merged.added.length > 0 && `새것 ${merged.added.length}개 중 ${taken}개`].filter(Boolean).join(' · ').replace(/개$/, '개를') || '학습 기록을'} 합칩니다. 합치기 전 상태는 복원 전 사본으로 남깁니다.</p>}
      <div className="exam-row"><button type="button" className={plain} onClick={close}>{merged?.nothing ? '닫기' : '취소'}</button>{!merged?.nothing && <button data-guide="merge-go" type="button" className={main} disabled={!merged} onClick={() => onMerge(choices)}>합치기</button>}</div></footer>
  </dialog>;
}
