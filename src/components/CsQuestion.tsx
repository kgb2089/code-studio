import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { answerText, blankAt, gradeCs, answerCount, isReady, mixOrder, picked, type CsVerdict } from '../learning/cs/check';
import { formNames, type CsQuestion as Question, type Grid } from '../learning/cs/types';
import { recordAnswer, type GrammarBook } from '../learning/grammar/records';
import { Prose } from './GrammarQuestion';
import { useAnswered } from './useToday';
import './exam.css';
import './own.css';
import './sql.css';
import './cs.css';

/** 화면을 옮겨도 쓰던 답을 남긴다. 저장하지 않는다. */
export interface CsDraft { answers: string[]; verdict?: CsVerdict; shown?: boolean; missed?: number; /** 서술형: 모범 답안을 열었는지, 힌트를 보았는지 */ opened?: boolean; hinted?: boolean }
const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const typing = { spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off' } as const;

export function CsGrid({ grid, cell }: { grid: Grid; cell?(at: number): React.ReactNode }) {
  return <div className="cs-scroll"><table className="cs-grid">{grid.caption && <caption>{grid.caption}</caption>}<thead><tr>{grid.head.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
    <tbody>{grid.rows.map((row, i) => <tr key={i}>{row.map((value, j) => { const at = blankAt(value); return <td key={j}>{at === undefined || !cell ? <Prose text={value} /> : <>{value.split(/\[\[\d+\]\]/)[0]}{cell(at)}{value.split(/\[\[\d+\]\]/)[1]}</>}</td>; })}</tr>)}</tbody></table></div>;
}

/** 줄을 눌러 고르고 위아래로 옮긴다. 끌기는 화면을 넘기는 손짓과 섞이므로 쓰지 않는다. */
function Ordering({ question, order, change, locked }: { question: Extract<Question, { form: 'order' }>; order: number[]; change(next: number[]): void; locked: boolean }) {
  const move = (at: number, by: number) => { const next = [...order]; [next[at], next[at + by]] = [next[at + by], next[at]]; change(next); };
  return <ol className="cs-order" aria-label="차례">{order.map((item, i) => <li key={item}><b aria-hidden>{i + 1}</b><span>{question.items[item]}</span>
    <button type="button" className={plain} aria-label={`${question.items[item]} 위로`} disabled={locked || i === 0} onClick={() => move(i, -1)}><ArrowUp size={17} aria-hidden /></button>
    <button type="button" className={plain} aria-label={`${question.items[item]} 아래로`} disabled={locked || i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown size={17} aria-hidden /></button></li>)}</ol>;
}

const blank = (question: Question): CsDraft => ({ answers: question.form === 'order' ? [mixOrder(question.id, question.items.length).join()] : Array.from({ length: answerCount(question) }, () => '') });
export function CsQuestionView({ question, book, setBook, drafts, next }: {
  question: Question; book?: GrammarBook; setBook?(change: (old: GrammarBook | undefined) => GrammarBook | undefined): void; drafts: Map<string, CsDraft>; next?(): void;
}) {
  const [draft, setDraft] = useState<CsDraft>(() => drafts.get(question.id) ?? blank(question)), answered = useAnswered(), form = useRef<HTMLElement>(null), moved = useRef(false);
  const { answers, verdict, shown } = draft, essay = question.form === 'essay', done = shown || !!verdict?.right || essay && !!verdict, ready = isReady(question, answers), many = question.form === 'choice' && question.right.length > 1;
  const save = (value: CsDraft) => { drafts.set(question.id, value); setDraft(value); };
  const edit = (value: string, at = 0) => save({ ...draft, answers: answers.map((old, i) => i === at ? value : old), verdict: undefined });
  function submit() {
    if (done || !ready || essay && !draft.opened) return;
    const result = gradeCs(question, answers);
    // 답을 본 뒤에 맞힌 것은 세지 않는다.
    setBook?.(old => recordAnswer(old, question.id, result.right)); answered('cs:' + question.id, result.right);
    moved.current = true; save({ ...draft, verdict: result, missed: (draft.missed ?? 0) + Number(!result.right) });
  }
  // 채점한 결과가 화면 아래에 가려지지 않게 한다.
  useEffect(() => { if (moved.current) { moved.current = false; form.current?.querySelector('[role=status]')?.scrollIntoView?.({ block: 'nearest' }); } }, [verdict]);
  const enter = (event: React.KeyboardEvent) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); submit(); } };
  return <article ref={form} aria-label={question.title} className="exam-stack cs-question">
    <section data-guide="cs-ask" className="exam-stack"><p className="exam-note">{question.level} · {formNames[question.form]}{book?.answers[question.id]?.solvedAt ? ' · 맞힌 문제' : ''}</p>
      <h3>{question.title}</h3><p className="cs-text"><Prose text={question.ask} /></p>
      {question.code && <pre className="sql-code" aria-label="문제의 자료">{question.code}</pre>}{question.table && <CsGrid grid={question.table} />}</section>
    <section data-guide="cs-answer" className="exam-stack">
      {question.form === 'choice' && <div role={many ? 'group' : 'radiogroup'} aria-label={many ? '맞는 것을 모두 고르세요' : '하나를 고르세요'} className="cs-choices">{question.options.map((option, i) => {
        const mine = picked(answers[0]), on = mine.includes(i), good = done && question.right.includes(i);
        return <button key={option} type="button" role={many ? 'checkbox' : 'radio'} aria-checked={on} disabled={done} data-right={good || undefined} onClick={() => edit(many ? (on ? mine.filter(each => each !== i) : [...mine, i]).sort((a, b) => a - b).join() : String(i))}>
          <i aria-hidden>{good ? <Check size={15} /> : on ? '●' : ''}</i><span>{option}</span></button>; })}</div>}
      {(question.form === 'number' || question.form === 'word') && <label className="own-field"><b>{question.form === 'number' ? '답' : '용어'}</b><span className="cs-line"><input type="text" {...typing} inputMode={question.form === 'number' ? 'decimal' : undefined} enterKeyHint="done" value={answers[0]} disabled={done} onChange={event => edit(event.target.value)} onKeyDown={enter} />{question.form === 'number' && question.unit && <span>{question.unit}</span>}</span></label>}
      {question.form === 'order' && <Ordering question={question} order={picked(answers[0])} change={next => edit(next.join())} locked={done} />}
      {question.form === 'fill' && <CsGrid grid={question.grid} cell={at => <input type="text" {...typing} aria-label={`${at + 1}번 빈칸`} aria-invalid={verdict?.marks && !verdict.right ? !verdict.marks[at] : undefined} value={answers[at]} disabled={done} style={{ width: `${Math.max(4, answers[at].length + 2)}em` }} onChange={event => edit(event.target.value, at)} onKeyDown={enter} />} />}
      {question.form === 'essay' && <><label className="own-field"><b>내 답</b><textarea rows={6} spellCheck={false} value={answers[0]} readOnly={draft.opened} placeholder="먼저 스스로 써 보세요." onChange={event => edit(event.target.value)} /></label>
        {draft.hinted && !draft.opened && <p className="cs-text"><b>힌트</b> · <Prose text={question.hint} /></p>}
        {draft.opened && <><b>모범 답안</b><p className="cs-solution cs-model">{answerText(question)}</p><b>내 답에 들어 있는 것을 모두 고르세요</b>
          <div role="group" aria-label="채점 기준" className="cs-choices">{question.marks.map(([text, points], i) => { const mine = picked(answers[1]), on = mine.includes(i); return <button key={text} type="button" role="checkbox" aria-checked={on} disabled={done} onClick={() => edit((on ? mine.filter(each => each !== i) : [...mine, i]).sort((a, b) => a - b).join(), 1)}><i aria-hidden>{on ? '●' : ''}</i><span>{text}</span><b>{points}점</b></button>; })}</div></>}</>}
      <div className="exam-row">
        {essay && !draft.opened && <><button data-guide="cs-check" type="button" className={main} disabled={!ready} onClick={() => save({ ...draft, opened: true })}>모범 답안과 견주기</button>{!draft.hinted && <button type="button" className={plain} onClick={() => save({ ...draft, hinted: true })}>힌트</button>}</>}
        {essay && draft.opened && !done && <button type="button" className={main} onClick={submit}>채점 마치기</button>}
        {!essay && !done && <button data-guide="cs-check" type="button" className={main} disabled={!ready} onClick={submit}>확인하기</button>}
        {!essay && !done && (draft.missed ?? 0) > 0 && <button data-guide="cs-give" type="button" className={plain} onClick={() => save({ ...draft, shown: true })}>정답과 해설 보기</button>}
        {done && <button type="button" className={plain} onClick={() => { if (essay) save({ answers: [answers[0], ''] }); else { drafts.delete(question.id); setDraft(blank(question)); } }}>{essay ? '고쳐 쓰기' : '다시 풀기'}</button>}
        {done && next && <button type="button" className={main} onClick={next}>다음 문제</button>}</div>
      {verdict && !shown && <div role="status" className="sql-verdict" data-right={verdict.right}><strong>{verdict.right ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}{verdict.note}</strong>{!verdict.right && !essay && <p><b>힌트</b> · <Prose text={question.hint} /></p>}</div>}</section>
    {done && <section className="exam-stack" aria-label="해설"><h3>해설</h3>{!essay && <p className="cs-solution">{answerText(question)}</p>}<p className="cs-text"><Prose text={question.explain} /></p></section>}
  </article>;
}
