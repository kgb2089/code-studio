import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { ALL_LEARNING_TOPICS } from '../learning';
import type { RunSnippets } from '../learning/exam/grade';
import { tryAnswer, type Checked } from '../learning/own/check';
import { issuesOf, limits, testName, type OwnFields, type OwnIssue } from '../learning/own/records';
import { levels } from '../learning/problemBank';
import { allLanguages, languagesWith, runnableLanguage } from '../engines/languages';
import { languageLabel } from '../learning/problemSolve';
import type { FileNode, Language } from '../types/ide';

const plain = 'exam-button', main = 'study-action px-4 font-semibold';
const checkKey = (fields: OwnFields, lang: Language) => JSON.stringify([lang, fields.answers[lang], fields.samples, fields.hidden]);
const stateText = { pass: '통과', different: '출력이 다름', filled: '출력을 채움', error: '실행 오류' };

function Field({ name, note, issue, children }: { name: string; note?: string; issue?: string; children: ReactNode }) {
  return <label className="own-field"><b>{name}</b>{note && <small>{note}</small>}{children}{issue && <span className="own-issue">{issue}</span>}</label>;
}
const code = { spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off' } as const;

export function OwnEditor({ id, initial, resumed, keep, save, discard, run, busy, stop, current }: {
  id?: string;
  initial: OwnFields;
  /** 전에 쓰다 만 내용을 이어서 연 것이다. */
  resumed: boolean;
  /** 쓰는 동안 앱이 닫혀도 남도록 적어 둔다. */
  keep(fields: OwnFields): void;
  /** 저장하지 못했으면 까닭을 돌려준다. */
  save(fields: OwnFields): string | undefined;
  discard(): void;
  run: RunSnippets;
  busy: boolean;
  stop?(): void;
  /** 편집기에 열린 파일 */
  current?: FileNode;
}) {
  const [fields, setFields] = useState(initial);
  const [tried, setTried] = useState(false), [error, setError] = useState('');
  const [lang, setLang] = useState<Language>(() => allLanguages.find(each => initial.answers[each]) ?? 'python');
  const [result, setResult] = useState<{ key: string; checked: Checked[]; stderr: string }>();
  const [asking, setAsking] = useState(false), [message, setMessage] = useState('');
  const form = useRef<HTMLDivElement>(null), latest = useRef(fields), kept = useRef(initial), alive = useRef(true), saveDraft = useRef(keep);
  latest.current = fields; saveDraft.current = keep;
  const changed = resumed || JSON.stringify(fields) !== JSON.stringify(initial);

  useEffect(() => {
    if (fields === kept.current) return;
    const timer = window.setTimeout(() => { kept.current = fields; saveDraft.current(fields); }, 600);
    return () => window.clearTimeout(timer);
  }, [fields]);
  // 저장하거나 버리지 않고 창을 닫으면 마지막 글자까지 남긴다.
  const done = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; if (!done.current && latest.current !== kept.current) saveDraft.current(latest.current); }; }, []);

  const issues: OwnIssue[] = tried ? issuesOf(fields) : [];
  const issueAt = (at: string) => issues.find(issue => issue.at === at)?.message;
  const set = (change: Partial<OwnFields>) => { setFields(old => ({ ...old, ...change })); setError(''); };
  const tests = [...fields.samples.map(test => ({ ...test, label: '' })), ...fields.hidden], count = fields.samples.length;
  const setTest = (i: number, change: { input?: string; output?: string; label?: string }) => i < count
    ? set({ samples: fields.samples.map((test, j) => i === j ? { ...test, ...change } : test) })
    : set({ hidden: fields.hidden.map((test, j) => i - count === j ? { ...test, ...change } : test) });
  const removeTest = (i: number) => i < count ? set({ samples: fields.samples.filter((_, j) => j !== i) }) : set({ hidden: fields.hidden.filter((_, j) => j !== i - count) });
  const shown = result?.key === checkKey(fields, lang) ? result : undefined, answer = fields.answers[lang] ?? '';
  const fits = current && runnableLanguage(current.name) === lang ? current : undefined;

  function submit() {
    setTried(true);
    const [first] = issuesOf(fields);
    if (first) {
      setError('빠졌거나 고칠 곳이 있습니다. 표시한 칸을 확인하세요.');
      const target = form.current?.querySelector<HTMLElement>(`[data-at="${first.at}"]`);
      target?.scrollIntoView?.({ block: 'center' });
      (target?.matches('input, textarea') ? target : target?.querySelector<HTMLElement>('textarea, input'))?.focus({ preventScroll: true });
      return;
    }
    const reason = save(fields);
    if (reason) setError(reason); else done.current = true;
  }
  async function check(fill: boolean) {
    setMessage(''); setResult(undefined);
    const start = checkKey(fields, lang), used = lang;
    try {
      const found = await tryAnswer(fields, used, run, fill);
      if (!alive.current) return;
      if (!found) { setMessage('실행하지 못했습니다. 다른 실행이 끝난 뒤 다시 누르세요.'); return; }
      // 실행하는 동안 고쳤으면 앞의 내용으로 덮어쓰지 않는다.
      if (checkKey(latest.current, used) !== start) { setMessage('실행하는 동안 내용이 바뀌었습니다. 다시 누르세요.'); return; }
      if (fill) set({ samples: found.fields.samples, hidden: found.fields.hidden });
      setResult({ key: checkKey(found.fields, used), checked: found.checked, stderr: found.stderr });
    } catch { if (alive.current) setMessage('실행하지 못했습니다. 실행 엔진을 확인한 뒤 다시 누르세요.'); }
  }
  const testBox = (i: number) => {
    const name = testName(i, count), test = tests[i];
    return <div key={i} role="group" aria-label={name} data-at={`test-${i}`} className="own-test">
      <div className="own-head"><b>{name}</b>{(i >= count || count > 1) && <button type="button" className={plain} aria-label={name + ' 빼기'} onClick={() => removeTest(i)}><Trash2 size={15} aria-hidden /></button>}</div>
      {i >= count && <Field name="어떤 경우인지" note="채점한 뒤에 보입니다. 비워도 됩니다."><input type="text" value={test.label} placeholder="값이 하나인 경우" onChange={event => setTest(i, { label: event.target.value })} /></Field>}
      <div className="bank-grid">
        <Field name="입력"><textarea {...code} rows={3} value={test.input} onChange={event => setTest(i, { input: event.target.value })} /></Field>
        <Field name="기대 출력"><textarea {...code} rows={3} value={test.output} onChange={event => setTest(i, { output: event.target.value })} /></Field>
      </div>
      {issueAt(`test-${i}`) && <p className="own-issue">{issueAt(`test-${i}`)}</p>}
    </div>;
  };

  return <div ref={form} className="exam-body">
    {resumed && <p role="status" className="own-note">저장하지 않은 내용을 이어서 열었습니다.</p>}
    <section data-guide="own-basic" className="exam-stack"><h3>문제</h3>
      <Field name="제목" issue={issueAt('title')}><input type="text" data-at="title" value={fields.title} onChange={event => set({ title: event.target.value })} /></Field>
      <div className="own-row"><Field name="난이도"><select value={fields.level} onChange={event => set({ level: event.target.value as OwnFields['level'] })}>{levels.map(level => <option key={level}>{level}</option>)}</select></Field>
        <Field name="관련 주제"><select value={fields.topicId ?? ''} onChange={event => set({ topicId: event.target.value || undefined })}><option value="">고르지 않음</option>{ALL_LEARNING_TOPICS.map(topic => <option key={topic.id} value={topic.id}>{topic.title}</option>)}</select></Field></div>
      <Field name="지문" note="무엇이 주어지고 무엇을 구하는지 적습니다." issue={issueAt('statement')}><textarea data-at="statement" rows={5} value={fields.statement} onChange={event => set({ statement: event.target.value })} /></Field>
      <Field name="입력 설명" note="줄마다 무엇이 오는지와 값의 범위. 비워도 됩니다." issue={issueAt('input')}><textarea data-at="input" rows={3} value={fields.input} placeholder="첫 줄에 N, 다음 줄에 정수 N개가 주어집니다. 1 ≤ N ≤ 1,000" onChange={event => set({ input: event.target.value })} /></Field>
      <Field name="출력 설명" note="비워도 됩니다." issue={issueAt('output')}><textarea data-at="output" rows={2} value={fields.output} onChange={event => set({ output: event.target.value })} /></Field>
    </section>
    <section data-guide="own-sample" className="exam-stack" data-at="samples"><h3>예시</h3><p>지문과 함께 보이는 입력과 출력입니다.</p>
      {fields.samples.map((_, i) => testBox(i))}
      {count < limits.samples && <button type="button" className={plain} onClick={() => set({ samples: [...fields.samples, { input: '', output: '' }] })}>예시 더하기</button>}
      {issueAt('samples') && <p className="own-issue">{issueAt('samples')}</p>}</section>
    <section data-guide="own-hidden" className="exam-stack" data-at="hidden"><h3>숨겨진 테스트</h3><p>풀 때는 입력과 출력이 보이지 않습니다. 가장 작은 값, 같은 값, 가장 큰 값처럼 놓치기 쉬운 경우를 넣으세요.</p>
      {fields.hidden.map((_, i) => testBox(count + i))}
      {fields.hidden.length < limits.hidden && <button type="button" className={plain} onClick={() => set({ hidden: [...fields.hidden, { label: '', input: '', output: '' }] })}>숨겨진 테스트 더하기</button>}
      {issueAt('hidden') && <p className="own-issue">{issueAt('hidden')}</p>}</section>
    <section className="exam-stack"><h3>힌트와 풀이</h3><p>둘 다 비워도 됩니다. 풀이를 적으면 테스트의 기대 출력이 맞는지 바로 확인할 수 있습니다.</p>
      <Field name="힌트" issue={issueAt('hint')}><textarea data-at="hint" rows={2} value={fields.hint} onChange={event => set({ hint: event.target.value })} /></Field>
      <div data-guide="own-answer" role="group" aria-label="풀이 언어" className="exam-row">{languagesWith(value => initial.answers[value] || fields.answers[value]).map(value => <button key={value} type="button" className={plain} aria-pressed={lang === value} onClick={() => { setLang(value); setMessage(''); }}>{languageLabel(value)}{fields.answers[value]?.trim() ? ' · 적음' : ''}</button>)}
        {fits && <button type="button" className={plain} onClick={() => set({ answers: { ...fields.answers, [lang]: fits.content } })}>편집기의 {fits.name} 넣기</button>}</div>
      <Field name={languageLabel(lang) + ' 풀이'} issue={issueAt(`answer-${lang}`)}><textarea {...code} data-at={`answer-${lang}`} className="own-code" rows={7} value={answer} onChange={event => set({ answers: { ...fields.answers, [lang]: event.target.value } })} /></Field>
      <div className="exam-row">
        <button data-guide="own-check" type="button" className={plain} disabled={busy || !answer.trim()} onClick={() => void check(false)}>풀이로 테스트 확인</button>
        <button data-guide="own-fill" type="button" className={plain} disabled={busy || !answer.trim() || tests.every(test => test.output.trim())} onClick={() => void check(true)}>빈 출력 채우기</button>
        {busy && stop && <button type="button" className={plain} onClick={stop}>멈추기</button>}</div>
      {busy && <p role="status">실행하는 중…</p>}
      {message && <p role="alert" className="exam-alert">{message}</p>}
      {shown && <div role="status" className="exam-stack"><b>{shown.checked.every(item => item.state === 'pass' || item.state === 'filled') && shown.checked.length === tests.length ? `테스트 ${tests.length}개가 풀이와 맞습니다.` : '풀이와 맞지 않는 테스트가 있습니다.'}</b>
        <ul className="exam-list">{shown.checked.map(item => <li key={item.name}><b>{item.name}</b> · {item.message ?? stateText[item.state]}{item.state === 'different' && <pre className="own-output">{item.actual || '(출력 없음)'}</pre>}</li>)}</ul>
        {shown.stderr && <pre className="own-output">{shown.stderr.slice(0, 2000)}</pre>}</div>}
    </section>
    {error && <p role="alert" className="exam-alert">{error}</p>}
    {asking ? <section role="alertdialog" aria-label="쓰던 내용 버리기 확인" className="exam-stack exam-confirm"><p>{id ? '고친 내용을 버리고 저장된 문제로 돌아갑니다.' : '쓰던 문제를 버립니다.'} 되돌릴 수 없습니다.</p>
      <div className="exam-row"><button type="button" className={plain} onClick={() => setAsking(false)}>계속 쓰기</button><button type="button" className={main} onClick={() => { done.current = true; discard(); }}>버리기</button></div></section>
      : <div className="exam-row"><button type="button" className={plain} onClick={() => { if (changed) setAsking(true); else { done.current = true; discard(); } }}>그만두기</button>
        <button data-guide="own-save" type="button" className={main + ' flex-1'} onClick={submit}>{id ? '고친 내용 저장' : '문제 저장'}</button></div>}
  </div>;
}
