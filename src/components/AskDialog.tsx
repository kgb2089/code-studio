import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ClipboardCopy, MessageSquarePlus, X } from 'lucide-react';
import { shownLanguages } from '../engines/languages';
import { ALL_LEARNING_TOPICS, getLearningTopicById } from '../learning';
import { checkAsked, languageFrom, repairText, type Asked } from '../learning/ask/check';
import { readAnswer } from '../learning/ask/read';
import { askCounts, mixTopics, noteLimit, requestText, weakTopicIds } from '../learning/ask/request';
import type { RunSnippets } from '../learning/exam/grade';
import type { ExamBook } from '../learning/exam/records';
import { addOwn, type OwnBook } from '../learning/own/records';
import { levels, problemBank, type Level } from '../learning/problemBank';
import { languageLabel } from '../learning/problemSolve';
import type { TodayBook } from '../learning/today';
import { loadedTopic, loadTopic, topicPacks } from '../learning/topicProblems';
import type { Language } from '../types/ide';
import { HelpButton } from './HelpButton';
import './learningDashboard.css';
import './problemBank.css';
import './exam.css';
import './own.css';

interface Props {
  close(): void;
  /** 먼저 고를 주제 */
  topicId?: string;
  language: Language;
  /** 틀린 채로 남은 주제를 찾을 기록 */
  exams?: ExamBook; review?: TodayBook;
  book: OwnBook | undefined;
  setBook(change: (old: OwnBook | undefined) => OwnBook | undefined): void;
  run: RunSnippets;
  busy: boolean;
  stop?(): void;
  /** 받은 문제가 하나면 그 문제를, 여럿이면 목록을 연다. */
  done(id?: string): void;
  showToast(message: string): void;
}
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const titles = (ids: readonly string[]) => ids.map(id => getLearningTopicById(id)?.title).join(', ');

/** 겹치지 않게 알려 줄 문제의 제목. 주제가 여럿이면 글이 길어지므로 내 문제만 알려 준다. */
function useKnown(topicIds: readonly string[], book: OwnBook | undefined): string[] {
  const [, arrive] = useState(0), topicId = topicIds.length === 1 ? topicIds[0] : undefined;
  useEffect(() => {
    if (!topicId || !topicPacks[topicId] || loadedTopic(topicId)) return;
    let current = true;
    // 불러오지 못하면 제목 없이 요청한다.
    loadTopic(topicId).then(() => { if (current) arrive(n => n + 1); }, () => {});
    return () => { current = false; };
  }, [topicId]);
  const own = (book?.problems ?? []).filter(problem => !topicId || problem.topicId === topicId).slice(-20).map(problem => problem.title);
  return topicId ? [...problemBank.filter(problem => problem.topicId === topicId), ...loadedTopic(topicId) ?? []].map(problem => problem.title).concat(own) : own;
}

function Result({ item, chosen, choose }: { item: Asked; chosen: boolean; choose(on: boolean): void }) {
  const { fields, clue } = item;
  return <li><label className="own-check"><input type="checkbox" disabled={!fields} checked={chosen} onChange={event => choose(event.target.checked)} />
    <span><b>{item.title}</b><small>{fields ? `${fields.level}${fields.topicId ? ' · ' + getLearningTopicById(fields.topicId)?.title : ''} · 두 풀이의 답이 테스트 ${fields.samples.length + fields.hidden.length}개에서 모두 같음${item.same ? ` · 이미 있음 (${item.same})` : ''}` : `받을 수 없습니다 · ${item.reason}`}</small></span></label>
    {clue && <details className="ask-clue"><summary>어떻게 달랐는지 보기</summary>
      {([['입력', clue.input], ['예시에 적힌 답', clue.stated], [clue.stated ? '실행한 결과' : '첫 번째 풀이의 답', clue.first], ['두 번째 풀이의 답', clue.second], ['오류', clue.error]] as const).map(([name, value]) => value ? <div key={name}><b>{name}</b><pre className="own-output">{value}</pre></div> : null)}</details>}</li>;
}

export function AskDialog({ close, topicId, language: first, exams, review, book, setBook, run, busy, stop, done, showToast }: Props) {
  const title = useId(), dialog = useRef<HTMLDialogElement>(null), alive = useRef(true);
  const [often] = useState(() => weakTopicIds(exams, review, book?.problems));
  const [topic, setTopic] = useState(topicId ?? (often.length ? 'weak' : 'mix')), [level, setLevel] = useState<Level>('기초'), [count, setCount] = useState<number>(2), [language, setLanguage] = useState(first), [note, setNote] = useState('');
  const [copied, setCopied] = useState(''), [repaired, setRepaired] = useState(''), [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState(''), [error, setError] = useState(''), [progress, setProgress] = useState<{ at: number; all: number }>();
  const [found, setFound] = useState<{ list: Asked[]; language: Language; cut: boolean; stopped: boolean }>(), [chosen, setChosen] = useState<boolean[]>([]);
  // 섞은 주제는 문제 수를 바꿀 때만 다시 고른다.
  const mixed = useMemo(() => mixTopics(count), [count]);
  const topicIds = topic === 'mix' ? mixed : topic === 'weak' ? often.slice(0, Math.min(3, count)) : [topic];
  const text = requestText({ topicIds, level, count, language, note }, useKnown(topicIds, book));
  const picked = found?.list.filter((item, i) => item.fields && chosen[i]) ?? [], failed = found?.list.filter(item => !item.fields) ?? [], working = !!progress;

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.showModal) el.showModal(); else el.open = true;
    return () => el.close?.();
  }, []);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // 요청이 바뀌면 앞에서 복사한 글이 아니다.
  useEffect(() => { setCopied(''); }, [text]);

  async function copyRequest() {
    try { await navigator.clipboard.writeText(text); setCopied('복사했습니다. AI의 대화창에 붙여넣고, 답이 나오면 복사해 돌아오세요.'); }
    catch { setOpen(true); setCopied('복사하지 못했습니다. 아래 글을 길게 눌러 직접 복사하세요.'); }
  }
  async function copyRepair(value: string) {
    try { await navigator.clipboard.writeText(value); setRepaired('고쳐 달라는 글을 복사했습니다. 같은 대화에 붙여넣고, 새 답은 다른 답 넣기로 검사하세요.'); }
    catch { setRepaired('복사하지 못했습니다. 브라우저의 클립보드 권한을 확인하세요.'); }
  }
  async function paste() {
    setError('');
    try { const value = await navigator.clipboard.readText(); if (value.trim()) setAnswer(value); else setError('복사해 둔 글이 없습니다.'); }
    catch { setError('붙여넣기를 허용하지 않았습니다. 칸을 길게 눌러 직접 붙여넣으세요.'); }
  }
  async function check() {
    setError(''); setFound(undefined); setRepaired('');
    let read;
    try { read = readAnswer(answer); } catch (reason) { setError((reason as Error).message); return; }
    const used = languageFrom(read.language, language), list: Asked[] = [];
    let stopped = false;
    try {
      for (const [i, problem] of read.problems.entries()) {
        setProgress({ at: i + 1, all: read.problems.length });
        const result = await checkAsked(problem, used, topicIds, level, book?.problems ?? [], run);
        if (!alive.current) return;
        if (!result) { stopped = true; break; }
        list.push(result);
      }
      if (stopped && !list.length) setError('검사를 마치지 못했습니다. 다른 실행이 끝난 뒤 다시 누르세요.');
      else { setFound({ list, language: used, cut: read.cut, stopped }); setChosen(list.map(item => !!item.fields && !item.same)); }
    } catch { if (alive.current) setError(`${languageLabel(used)} 풀이를 실행하지 못했습니다. 실행 엔진을 확인한 뒤 다시 누르세요.`); }
    finally { if (alive.current) setProgress(undefined); }
  }
  function take() {
    const next = addOwn(book, picked.map(item => item.fields!));
    if (next.reason) { setError(next.reason); return; }
    setBook(() => next.book); showToast(`${next.ids.length}문제를 내 문제에 넣었습니다.`); done(next.ids.length === 1 ? next.ids[0] : undefined);
  }
  return <dialog data-guide-zone="ask" ref={dialog} aria-labelledby={title} className="study-board problem-bank own-board ask-board" onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if ((event.ctrlKey || event.metaKey) && ['s', 'Enter'].includes(event.key)) event.preventDefault();
    }}>
    <header className="flex items-center gap-2"><MessageSquarePlus size={19} aria-hidden />
      <h2 id={title} className="flex-1 text-base font-bold">AI에게 문제 받기</h2>
      <HelpButton window="ask" />
      <button className="grid w-11 place-items-center" type="button" aria-label="AI에게 문제 받기 닫기" onClick={close}><X size={18} /></button></header>
    <div className="study-body scroll-pane exam-body">
      <section className="exam-stack"><h3>1. 요청문 복사하기</h3>
        <p>앱이 만든 글을 Claude 같은 AI의 대화창에 붙여넣으면 새 문제를 만들어 줍니다. 앱이 직접 보내는 것은 없습니다. 내 코드와 기록도 넣지 않습니다.</p>
        <div data-guide="ask-topic" className="own-row ask-row">
          <label className="own-field"><b>주제</b><select value={topic} onChange={event => setTopic(event.target.value)}>
            {often.length > 0 && <option value="weak">자주 틀린 주제</option>}<option value="mix">여러 주제 섞기</option>
            {ALL_LEARNING_TOPICS.map(each => <option key={each.id} value={each.id}>{each.title}</option>)}</select></label>
          <label className="own-field"><b>난이도</b><select value={level} onChange={event => setLevel(event.target.value as Level)}>{levels.map(each => <option key={each}>{each}</option>)}</select></label>
          <label className="own-field"><b>문제 수</b><select value={count} onChange={event => setCount(Number(event.target.value))}>{askCounts.map(each => <option key={each} value={each}>{each}문제</option>)}</select></label></div>
        {(topic === 'weak' || topic === 'mix') && <p>이번 주제 · <b>{titles(topicIds)}</b></p>}
        <div data-guide="ask-language" className="bank-languages" role="group" aria-label="풀이 언어">{shownLanguages.map(each => <button key={each} type="button" aria-pressed={each === language} onClick={() => setLanguage(each)}>{languageLabel(each)}</button>)}</div>
        <p className="exam-note">앱에서 검사할 풀이의 언어입니다. 받은 문제는 어느 언어로나 풀 수 있습니다.</p>
        <label data-guide="ask-note" className="own-field"><b>더 바라는 것</b><small>비워도 됩니다.</small><input type="text" maxLength={noteLimit} value={note} placeholder="축구 이야기로, 두 배열을 함께 쓰는 문제로" onChange={event => setNote(event.target.value)} /></label>
        <div className="exam-row"><button data-guide="ask-copy" type="button" className={main} onClick={() => void copyRequest()}><ClipboardCopy size={16} aria-hidden />요청문 복사</button>
          <button type="button" className={plain} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '요청문 접기' : '요청문 보기'}</button></div>
        {copied && <p role="status" className="own-note">{copied}</p>}
        {open && <textarea readOnly aria-label="요청문" rows={10} value={text} onFocus={event => event.target.select()} />}</section>
      <section className="exam-stack"><h3>2. AI의 답 검사하기</h3>
        <p>AI의 답을 처음부터 끝까지 붙여넣으세요. 서로 다른 방법으로 짠 풀이 두 개를 실행해 답이 모두 같은 문제만 받습니다.</p>
        {/* 답에는 풀이가 들어 있으므로 검사를 마치면 가린다. */}
        {found ? <div className="exam-row"><button type="button" className={plain} onClick={() => { setAnswer(''); setFound(undefined); setError(''); }}>다른 답 넣기</button></div> : <>
          <label data-guide="ask-answer" className="own-field"><b>AI의 답</b><textarea rows={5} spellCheck={false} autoCapitalize="off" autoCorrect="off" value={answer} disabled={working} onChange={event => { setAnswer(event.target.value); setError(''); }} /></label>
          <div className="exam-row"><button type="button" className={plain} disabled={working} onClick={() => void paste()}>붙여넣기</button>
            <button data-guide="ask-check" type="button" className={main} disabled={busy || working || !answer.trim()} onClick={() => void check()}>문제 검사하기</button>
            {working && stop && <button type="button" className={plain} onClick={stop}>멈추기</button>}</div></>}
        {progress && <p role="status">{progress.all}문제 가운데 {progress.at}번째 문제의 두 풀이를 실행하는 중…</p>}
        {error && <p role="alert" className="exam-alert">{error}</p>}</section>
      {found && <section className="exam-stack"><h3>3. 받을 문제 고르기</h3>
        <p role="status">{found.list.length}문제 가운데 {found.list.length - failed.length}문제를 받을 수 있습니다.{found.cut && ' 답이 중간에서 끊겨 뒤의 문제는 빠졌습니다.'}{found.stopped && ' 멈추어서 나머지는 검사하지 않았습니다.'}</p>
        <ul data-guide="ask-pick" aria-label="검사한 문제" className="exam-list">{found.list.map((item, i) => <Result key={i} item={item} chosen={!!chosen[i]} choose={on => setChosen(old => old.map((value, j) => i === j ? on : value))} />)}</ul>
        <p className="exam-note">두 풀이가 지문을 똑같이 잘못 읽었다면 걸러지지 않습니다. 풀다가 이상하면 내 문제에서 고치거나 지우세요.</p>
        <div className="exam-row">{failed.length > 0 && <button data-guide="ask-repair" type="button" className={plain} onClick={() => void copyRepair(repairText(failed, found.language))}>고쳐 달라는 글 복사</button>}
          <button data-guide="ask-take" type="button" className={main} disabled={!picked.length} onClick={take}>{picked.length}문제 받기</button></div>
        {repaired && <p role="status" className="own-note">{repaired}</p>}</section>}
    </div>
  </dialog>;
}
