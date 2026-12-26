import { useId, useState } from 'react';
import { GitCompareArrows } from 'lucide-react';
import { DiagnosticGuide } from './DiagnosticGuide';
import type { AnswerComparison } from '../grading/useAnswerCompare';
import type { CodingProblem } from '../learning/problemBank';
import { readInput } from '../learning/problemInputs';

const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50';
const boxed = 'selectable-text m-0 overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-root)]/70 p-2 font-mono text-xs text-[var(--text-primary)]';
/** 테스트 케이스는 작업 공간에 저장되므로 큰 입력은 넣지 않는다. */
const maxSaved = 20000;

export function AnswerCompare({ problem, comparison, stdin, busy, onCompare, onSearch, onSave, onUseInput }: {
  problem: CodingProblem;
  comparison: AnswerComparison;
  stdin: string;
  busy: boolean;
  onCompare(input: string): void;
  onSearch(): void;
  onSave(input: string, expected: string): void;
  onUseInput(input: string): void;
}) {
  const field = useId();
  const [invalid, setInvalid] = useState(false);
  const { input, setInput, progress, result, edited } = comparison;
  const change = (value: string) => { setInvalid(false); setInput(value); };
  function start() {
    const value = readInput(problem, input);
    setInvalid(value === undefined);
    if (value !== undefined) onCompare(value);
  }
  const status = progress ? progress.total === 1 ? '두 풀이를 실행하고 있습니다.' : `작은 입력 ${progress.total}개 가운데 ${progress.done}개를 비교했습니다.`
    : !result ? '' : result.kind === 'same' ? '이 입력에서는 두 결과가 같습니다.'
    : result.kind === 'none' ? `작은 입력 ${result.searched}개에서 두 결과가 같았습니다. 큰 입력에서만 틀리거나 느릴 수 있으니 숨겨진 테스트까지 채점해 보세요.`
    : result.kind === 'model-error' ? '예시 풀이를 끝까지 실행하지 못해 비교할 수 없습니다. 입력을 줄이거나 설정에서 제한 시간을 늘려 보세요.'
    : result.kind === 'error' ? '내 코드가 끝까지 실행되지 않았습니다.'
    : result.difference!.token ? `${result.difference!.line}번째 줄의 ${result.difference!.token}번째 값에서 처음 달라집니다.`
    : `${result.difference!.line}번째 줄에서 값은 같고 띄어쓰기만 다릅니다.`;
  return <section aria-label="예시 풀이와 결과 비교" className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
    <h3 className="m-0 flex items-center gap-1.5 text-xs font-bold"><GitCompareArrows size={15} aria-hidden />예시 풀이와 결과 비교</h3>
    <p className="m-0 text-[var(--text-secondary)]">같은 입력으로 내 코드와 예시 풀이를 실행해 처음 달라지는 곳을 찾습니다. 달라지는 입력을 모르면 앱이 작은 입력을 만들어 찾아 줍니다.</p>
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-1.5">
        <label htmlFor={field} className="mr-1 font-semibold">비교할 입력</label>
        {problem.samples.map((sample, i) => <button key={i} type="button" className={button} disabled={busy}
          onClick={() => change(sample.input)}>예시 {i + 1}</button>)}
        <button type="button" className={button} disabled={busy || !stdin.trim()} onClick={() => change(stdin)}>표준 입력 가져오기</button>
      </div>
      <textarea id={field} rows={3} value={input} disabled={busy} spellCheck={false} autoCapitalize="off" autoCorrect="off"
        aria-invalid={invalid} onChange={e => change(e.target.value)}
        className="selectable-text w-full resize-y rounded-md border border-[var(--border-strong)] bg-[var(--bg-root)]/70 p-2 font-mono text-xs text-[var(--text-primary)]" />
      {invalid && <p role="alert" className="m-0 font-semibold">입력의 형식이나 범위가 지문과 다릅니다. 문제의 입력과 제약 조건을 확인하세요.</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={busy} onClick={start}>결과 비교</button>
      <button type="button" className={button} disabled={busy} onClick={() => { setInvalid(false); onSearch(); }}>달라지는 입력 찾기</button>
    </div>
    <p role="status" className="m-0 font-semibold">{status}</p>
    {result && !progress && <div className="grid grid-cols-1 gap-2.5">
      {edited && <p className="m-0 text-[var(--text-secondary)]">코드를 고치기 전의 결과입니다. 같은 입력으로 다시 비교하세요.</p>}
      {result.input && <div><b>입력</b><pre className={boxed + ' max-h-40'}>{result.input.length > 2000 ? result.input.slice(0, 2000) + '…' : result.input}</pre></div>}
      {result.difference && <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div><b>내 결과</b><pre className={boxed}>{result.difference.mine}</pre></div>
        <div><b>예시 풀이</b><pre className={boxed}>{result.difference.model}</pre></div>
      </div>}
      {result.kind === 'same' && <div><b>두 풀이의 출력</b><pre className={boxed}>{result.expected.slice(0, 400) + (result.expected.length > 400 ? '…' : '')}</pre></div>}
      {(result.kind === 'error' || result.kind === 'model-error') && <>
        <DiagnosticGuide guide={result.help} />
        {result.stderr && <pre className="selectable-text m-0 whitespace-pre-wrap font-mono text-[11px] text-rose-300">{result.stderr.slice(0, 4000)}</pre>}
      </>}
      {(result.kind === 'different' || (result.kind === 'error' && result.expected)) && <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={busy || result.input.length + result.expected.length > maxSaved}
          onClick={() => onSave(result.input, result.expected)}>내 테스트 케이스에 추가</button>
        <button type="button" className={button} disabled={busy} onClick={() => onUseInput(result.input)}>이 입력으로 실행 준비</button>
      </div>}
    </div>}
  </section>;
}
