import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, FileCode2, Play, RotateCcw, X } from 'lucide-react';
import type { ExecutionResult, FileNode, Language } from '../types/ide';
import { firstDifference } from '../grading/compare';
import { blankCount, blankRuns, fillBlanks, knownBlanks, proofRuns, sameOutput, wrongLine, writeRuns, type Snippet } from '../learning/grammar/check';
import { lineName, listLines, splitFiles } from '../learning/grammar/listing';
import { fileOf, languageOf } from '../learning/grammar/topics';
import { formNames, type Question } from '../learning/grammar/types';

export interface GrammarTools {
  busy: boolean;
  /** 차례로 실행한다. until이 참이면 남은 코드를 실행하지 않는다. 중단하면 undefined다. */
  run(language: Language, snippets: readonly Pick<Snippet, 'code' | 'stdin'>[], until?: (result: ExecutionResult, index: number) => boolean): Promise<ExecutionResult[] | undefined>;
  stop?(): void;
  copy(code: string, language: Language, filename: string): void;
  openFile(name: string, language: Language, code: string): Promise<boolean>;
  findFile(name: string): FileNode | undefined;
  /** 여러 파일로 푸는 문제의 폴더. 안의 C 파일을 글 하나로 이어 돌려준다. */
  findFolder?(name: string): string | undefined;
  /** 풀이 파일과 폴더의 이름. 없으면 문제 번호를 쓴다. */
  nameOf?(id: string): string;
}
/** 화면을 옮겨도 쓰던 답을 남긴다. 저장하지 않는다. */
export interface Draft { answers: string[]; shown?: boolean; verdict?: Verdict; missed?: number }
export interface Verdict { right: boolean; note: string; detail?: string }

const box = 'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2';
export const codeStyle = 'selectable-text overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-root)] p-2.5 font-mono text-xs leading-relaxed text-[var(--text-primary)]';
const secondary = 'min-h-11 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50';
const primary = 'min-h-11 rounded-lg bg-[var(--learning-action)] px-4 text-xs font-bold text-white disabled:opacity-50';
export const grammarButtons = { primary, secondary };

/** `코드`와 **강조**만 쓰는 짧은 글 */
export function Prose({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => part.startsWith('`')
    ? <code key={i} className="rounded bg-[var(--bg-root)] px-1 font-mono text-[0.95em]">{part.slice(1, -1)}</code>
    : part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)}</>;
}

/** 코드를 보여 준다. 여러 파일이면 파일마다 이름을 적어 나눈다. */
export function CodeView({ code, label }: { code: string; label?: string }) {
  const files = splitFiles(code);
  if (!files) return <pre className={codeStyle} tabIndex={0} aria-label={label}>{code}</pre>;
  return <div role="group" aria-label={label ?? '여러 파일로 된 코드'} className="space-y-2">{files.map(file => <div key={file.name}>
    <p className="mb-1 font-mono text-xs font-semibold text-[var(--text-secondary)]">{file.name}</p>
    <pre className={codeStyle} tabIndex={0} aria-label={file.name}>{file.code.trimEnd()}</pre></div>)}</div>;
}

const problem = (result: ExecutionResult, many = false) => result.terminatedReason === 'timeout' ? '시간 제한을 넘겼습니다.'
  : result.terminatedReason === 'compile_error' ? '컴파일 오류 · ' + place(result, many)
    : '실행 오류 · ' + (result.stderr.trim().split('\n').pop() || '종료 코드 ' + result.exitCode);

function place(result: ExecutionResult, many: boolean) {
  const found = result.diagnostics.find(d => d.severity === 'error');
  return !found ? '코드를 확인하세요.' : many ? `${found.file}의 ${found.line}번째 줄 · ${found.message}` : found.message;
}

/** 코드를 실제로 실행해 적혀 있는 출력과 견준다. */
export function Proof({ language, runs, tools }: { language: Language; runs: (Snippet & { title: string })[]; tools: GrammarTools }) {
  const [shown, setShown] = useState<{ title: string; text: string; same: boolean }[]>();
  const [failed, setFailed] = useState(false);
  async function start() {
    setFailed(false);
    try {
      const results = await tools.run(language, runs.map(({ code, stdin }) => ({ code, stdin })));
      if (!results) return;
      setShown(results.map((result, i) => ({ title: runs[i].title, text: result.ok ? result.stdout : result.stdout + problem(result, !!splitFiles(runs[i].code)),
        same: result.ok ? sameOutput(result.stdout, runs[i].output) : (result.stderr + result.compileOutput).includes(runs[i].output) })));
    } catch { setFailed(true); }
  }
  return <div className="space-y-2">
    <button data-help="grammar-run" type="button" className={secondary} disabled={tools.busy} onClick={start}><Play className="mr-1 inline h-3.5 w-3.5" aria-hidden />실제로 실행해 보기</button>
    {failed && <p role="alert" className="text-xs">실행하지 못했습니다. 설정에서 엔진 상태를 확인하세요.</p>}
    {shown?.map(({ title, text, same }) => <div key={title} role="status">
      <p className="mb-1 text-xs font-semibold">{title}{same ? '' : ' · 적힌 결과와 다릅니다'}</p><pre className={codeStyle}>{text.trimEnd() || '(출력 없음)'}</pre>
    </div>)}
  </div>;
}

/** 코드가 읽을 입력. 없으면 아무것도 그리지 않는다. */
export const InputText = ({ text }: { text?: string }) => text === undefined ? null
  : <div className="text-xs text-[var(--text-secondary)]">입력<pre className={'mt-2 ' + codeStyle}>{text.trimEnd()}</pre></div>;

function BlankCode({ code, values, change, disabled, marks }: { code: string; values: string[]; change(index: number, value: string): void; disabled: boolean; marks?: boolean[] }) {
  const parts = (text: string) => text.split(/(\[\[\d+\]\])/).map((part, i): ReactNode => {
    const n = /^\[\[(\d+)\]\]$/.exec(part);
    if (!n) return part;
    const at = Number(n[1]) - 1;
    return <input key={i} aria-label={`빈칸 ${at + 1}`} aria-invalid={marks ? !marks[at] : undefined} value={values[at] ?? ''} disabled={disabled}
      onChange={event => change(at, event.target.value)} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
      style={{ width: `${Math.max(5, (values[at] ?? '').length + 2)}ch` }}
      className={`mx-0.5 h-9 rounded border-2 bg-[var(--bg-surface)] px-1.5 text-center font-mono text-base ${marks && !marks[at] ? 'border-rose-400' : 'border-[var(--accent)]'}`} />;
  });
  const files = splitFiles(code);
  return files ? <div role="group" aria-label="빈칸이 있는 코드" className="space-y-2">{files.map(file => <div key={file.name}>
    <p className="mb-1 font-mono text-xs font-semibold text-[var(--text-secondary)]">{file.name}</p><pre className={codeStyle} aria-label={file.name}>{parts(file.code.trimEnd())}</pre></div>)}</div>
    : <pre className={codeStyle} aria-label="빈칸이 있는 코드">{parts(code)}</pre>;
}

/** mode가 paper이면 답만 받는다. review이면 답과 해설을 보여 주고 더 풀지 않는다. */
export function GrammarQuestion({ question, draft, setDraft, record, tools, mode }: {
  question: Question; draft?: Draft; setDraft(next: Draft | undefined): void; record(right: boolean): void; tools: GrammarTools; mode?: 'paper' | 'review';
}) {
  const language = languageOf(question.id);
  const base = tools.nameOf?.(question.id) ?? question.id, filename = base + fileOf(question.id).slice(question.id.length);
  const count = question.form === 'blank' ? blankCount(question.code) : 1;
  const answers = draft?.answers ?? Array<string>(count).fill('');
  const verdict = draft?.verdict, shown = !!draft?.shown, done = shown || !!verdict?.right;
  const [checking, setChecking] = useState(false);
  const [tests, setTests] = useState<{ right: boolean; note: string }[]>();
  const [missing, setMissing] = useState('');
  // 여러 파일로 푸는 문제는 문제 번호와 같은 이름의 폴더에서 푼다.
  const many = question.form === 'write' && !!splitFiles(question.starter);
  const written = question.form !== 'write' ? undefined : many ? tools.findFolder?.(base) : tools.findFile(filename)?.content;
  const place = many ? base + ' 폴더' : filename;
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const lines = useMemo(() => question.form === 'bug' ? listLines(question.code) : [], [question]);

  const edit = (next: string[]) => setDraft({ ...draft, answers: next, verdict: undefined });
  function settle(right: boolean, note: string, detail?: string) {
    // 답을 본 뒤에 맞힌 것은 세지 않는다. 다시 풀기를 눌러야 기록한다.
    record(right);
    setDraft({ ...draft, answers, verdict: { right, note, detail }, missed: (draft?.missed ?? 0) + Number(!right) });
  }
  async function runAll(snippets: Snippet[]) {
    const each: { right: boolean; note: string }[] = [];
    const results = await tools.run(language, snippets, (result, i) => {
      const right = result.ok && sameOutput(result.stdout, snippets[i].output);
      const at = right ? undefined : firstDifference(result.stdout, snippets[i].output);
      each.push({ right, note: right ? '' : !result.ok ? problem(result, !!splitFiles(snippets[i].code)) : at ? `${at.line}번째 줄 · 내 출력 ${at.mine} · 바라는 출력 ${at.model}` : '출력이 다릅니다.' });
      return result.terminatedReason === 'timeout' || result.terminatedReason === 'compile_error';
    });
    return results && alive.current ? each : undefined;
  }
  async function submit() {
    if (checking || done) return;
    if (question.form === 'output') {
      const right = sameOutput(answers[0], question.output);
      settle(right, right ? '맞았습니다.' : wrongLine(answers[0], question.output));
    } else if (question.form === 'bug') {
      const right = question.lines.includes(Number(answers[0]));
      settle(right, right ? '맞았습니다.' : `${lineName(question.code, Number(answers[0]))}은 그대로 두어도 됩니다.`);
    } else {
      if (question.form === 'blank' && knownBlanks(question, answers).every(Boolean)) { settle(true, '맞았습니다.'); return; }
      if (question.form === 'write' && written === undefined) { setMissing('먼저 풀이 파일을 열어 코드를 작성하세요.'); return; }
      setMissing('');
      setChecking(true);
      try {
        const snippets = question.form === 'blank' ? blankRuns(question, answers) : writeRuns(question, written!);
        const each = await runAll(snippets);
        if (!each) return;
        const right = each.length === snippets.length && each.every(item => item.right);
        if (question.form === 'write') setTests(each);
        const first = each.find(item => !item.right);
        settle(right, right ? question.form === 'blank' ? '맞았습니다. 적어 둔 답과 다르지만 실행해 보니 결과가 같습니다.' : `테스트 ${snippets.length}개를 모두 통과했습니다.`
          : question.form === 'blank' ? '빈칸을 채워 실행해 보니 바라는 결과가 나오지 않습니다.' : `테스트 ${snippets.length}개 중 ${each.filter(item => item.right).length}개를 통과했습니다.`, first?.note);
      } catch { if (alive.current) setMissing('실행하지 못했습니다. 설정에서 엔진 상태를 확인하세요.'); } finally { if (alive.current) setChecking(false); }
    }
  }
  const marks = question.form === 'blank' && verdict && !verdict.right && count > 1 ? knownBlanks(question, answers) : undefined;
  const ready = question.form === 'write' || (question.form === 'blank' ? answers.every(answer => answer.trim()) : !!answers[0].trim());

  return <article aria-label={question.title} className="space-y-3">
    <section data-help="grammar-ask" className={box}>
      <p className="text-xs text-[var(--text-secondary)]">{question.level} · {formNames[question.form]}</p>
      <h3 className="text-base font-bold">{question.title}</h3>
      <p className="text-sm leading-relaxed"><Prose text={question.ask} /></p>
    </section>

    {question.form === 'output' && <section className={box}>
      <CodeView code={question.code} label="읽을 코드" />
      <InputText text={question.input} />
      <label className="block text-xs font-semibold">출력될 내용을 그대로 적으세요
        <textarea rows={mode === 'paper' ? 4 : Math.max(2, question.output.split('\n').length)} value={answers[0]} disabled={done} onChange={event => edit([event.target.value])}
          autoCapitalize="off" autoCorrect="off" spellCheck={false} className="selectable-text mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-root)] p-2 font-mono text-base font-normal" /></label>
    </section>}
    {question.form === 'blank' && <section className={box}>
      <BlankCode code={question.code} values={answers} disabled={done || checking} marks={marks} change={(at, value) => edit(answers.map((old, i) => i === at ? value : old))} />
      <InputText text={question.input} />
      <p className="text-xs text-[var(--text-secondary)]">바라는 출력</p><pre className={codeStyle}>{question.output}</pre>
    </section>}
    {question.form === 'bug' && <section className={box}>
      <div role="radiogroup" aria-label="고쳐야 할 줄" className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-root)] font-mono text-xs">
        {lines.map(({ text, at, line, file }) => !line ? <p key={at} className="m-0 border-b border-[var(--border-subtle)] px-3 py-2 font-semibold text-[var(--text-secondary)]">{text}</p>
          : <button key={at} type="button" role="radio" aria-label={file && `${file} ${line} ${text}`} aria-checked={answers[0] === String(at)} disabled={done || !text.trim()} onClick={() => edit([String(at)])}
          className={`flex min-h-10 w-full items-center gap-2 border-l-4 px-2 text-left ${answers[0] === String(at) ? 'border-[var(--accent)] bg-[var(--bg-hover)]' : 'border-transparent'}`}>
          <span className="w-5 shrink-0 text-right text-[var(--text-muted)]">{line}</span><span className="whitespace-pre">{text}</span></button>)}
      </div>
      <InputText text={question.input} />
      <p className="text-xs text-[var(--text-secondary)]">지금 {'output' in question.actual ? '나오는 출력' : '나는 오류'}</p>
      <pre className={codeStyle + ('error' in question.actual ? ' whitespace-pre-wrap break-words' : '')}>{'output' in question.actual ? question.actual.output : question.actual.error}</pre>
    </section>}
    {question.form === 'write' && <section className={box}>
      <p className="text-xs font-semibold">예시</p>
      {question.tests.slice(0, 2).map(({ input, output }, i) => <div key={i} className="grid grid-cols-2 gap-2 text-xs">
        <div>입력<pre className={codeStyle}>{input.trimEnd() || '(없음)'}</pre></div><div>출력<pre className={codeStyle}>{output}</pre></div></div>)}
      <button type="button" className={secondary} disabled={tools.busy} onClick={() => void tools.openFile(filename, language, question.starter)}>
        <FileCode2 className="mr-1 inline h-3.5 w-3.5" aria-hidden />{written !== undefined ? `${place} 이어서 쓰기` : `${place} 새로 열기`}</button>
      {many && <p className="text-xs text-[var(--text-secondary)]">폴더에 {splitFiles(question.starter)!.map(file => file.name).join(', ')}가 들어 있습니다. 왼쪽 내 파일에서 다른 파일을 열 수 있습니다.</p>}
      <p className="text-xs text-[var(--text-secondary)]">편집기에서 코드를 쓴 뒤 채점하세요. 숨겨진 테스트를 더해 모두 {question.tests.length}개로 확인합니다.</p>
      {tests && <ul className="list-none space-y-1 p-0 text-xs" aria-label="테스트 결과">{tests.map((test, i) => <li key={i}>
        <b className={test.right ? 'text-emerald-500' : 'text-rose-400'}>테스트 {i + 1} {test.right ? '통과' : '실패'}</b>{i < 2 && test.note ? ' · ' + test.note : ''}</li>)}</ul>}
    </section>}

    {!mode && <div className="flex flex-wrap gap-2">
      {!done && <button data-help="grammar-check" type="button" className={primary} disabled={!ready || checking || tools.busy} onClick={() => void submit()}>{checking ? '확인하는 중…' : question.form === 'write' ? '채점하기' : '확인하기'}</button>}
      {checking && tools.stop && <button type="button" className={secondary} onClick={tools.stop}>중단</button>}
      {!done && (draft?.missed ?? 0) > 0 && <button data-help="grammar-give" type="button" className={secondary} disabled={checking} onClick={() => setDraft({ ...draft!, answers, shown: true })}>정답과 해설 보기</button>}
      {done && <button type="button" className={secondary} onClick={() => { setTests(undefined); setDraft(undefined); }}><RotateCcw className="mr-1 inline h-3.5 w-3.5" aria-hidden />다시 풀기</button>}
    </div>}
    {missing && <p role="alert" className="text-xs">{missing}</p>}
    {verdict && <div role="status" className={`rounded-xl border p-3 text-sm ${verdict.right ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-rose-400/50 bg-rose-500/10'}`}>
      <strong className="flex items-center gap-1">{verdict.right ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}{verdict.note}</strong>
      {verdict.detail && <p className="mb-0 mt-1 break-words text-xs">{verdict.detail}</p>}
      {!verdict.right && !shown && <p className="mb-0 mt-1 text-xs"><b>힌트</b> · <Prose text={question.hint} /></p>}
    </div>}

    {done && <section className={box} aria-label="해설">
      <h4 className="text-sm font-bold">해설</h4>
      {question.form === 'output' && <><p className="text-xs">정답</p><pre className={codeStyle}>{question.output}</pre></>}
      {question.form === 'blank' && <><p className="text-xs">채운 코드</p><CodeView code={fillBlanks(question.code, question.answers.map(list => list[0]))} /></>}
      {question.form === 'bug' && <><p className="text-xs">{splitFiles(question.code) ? question.lines.map(at => lineName(question.code, at)).join(' 또는 ') : question.lines.join('번째 또는 ') + '번째 줄'}을 고칩니다.</p><CodeView code={question.fixed} /></>}
      {question.form === 'write' && <><p className="text-xs">예시 풀이</p><CodeView code={question.solution} /></>}
      <p className="text-sm leading-relaxed"><Prose text={question.explain} /></p>
      {question.form !== 'write' && <Proof language={language} runs={proofRuns(question)} tools={tools} />}
      {question.form !== 'write' && <button type="button" className={secondary} disabled={tools.busy} onClick={() => tools.copy(question.form === 'blank' ? fillBlanks(question.code, question.answers.map(list => list[0])) : question.code, language, filename)}>편집기로 복사</button>}
    </section>}
  </article>;
}
