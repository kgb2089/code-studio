import { useId, useState } from 'react';
import { Wrench } from 'lucide-react';
import type { AnswerComparison } from '../grading/useAnswerCompare';
import { causeOrder, changedLines, fixOf, wrongCode } from '../learning/fix/engine';
import { isFixed, type FixMark } from '../learning/fix/records';
import type { CodingProblem } from '../learning/problemBank';
import { languageLabel } from '../learning/problemSolve';
import type { Language } from '../types/ide';
import { AnswerCompare } from './AnswerCompare';
import { FixAnswer } from './FixAnswer';
import './fix.css';

export interface FixActions {
  mark?: FixMark;
  /** 지금 파일의 코드 */
  content: string;
  onPick(right: boolean): void;
  onShown(): void;
  onReset(code: string): void;
  onList(): void;
}
const button = 'min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50';

/** 틀린 풀이를 고치는 차례. 입력을 찾고, 까닭을 고르고, 고쳐서 채점한다. */
export function FixGuide({ problem, language, passed, busy, comparison, stdin, onCompare, onSearch, onSaveCase, onUseInput, mark, content, onPick, onShown, onReset, onList }: FixActions & {
  problem: CodingProblem; language: Language;
  /** 지금 코드가 예시와 숨겨진 테스트를 모두 통과했다. */
  passed: boolean;
  busy: boolean; comparison: AnswerComparison; stdin: string;
  onCompare(input: string): void; onSearch(): void; onSaveCase(input: string, expected: string): void; onUseInput(input: string): void;
}) {
  const heading = useId(), fix = fixOf(problem.id), [hint, setHint] = useState(false), [wrong, setWrong] = useState<string[]>([]), [answer, setAnswer] = useState(false), [asking, setAsking] = useState(false);
  if (!fix) return <p className="fix-note">이 문제에는 고칠 풀이가 없습니다. 파일 이름에서 ‘_고치기’를 빼면 보통 풀이로 채점합니다.</p>;
  const start = wrongCode(problem, fix, language), changed = changedLines(start, content), fixed = passed && changed > 0, found = !!mark?.foundAt, seen = !!comparison.result?.difference || comparison.result?.kind === 'error';
  const pick = (cause: string) => { const right = cause === fix.causes[0]; if (!right && !wrong.includes(cause)) setWrong(old => [...old, cause]); onPick(right); };
  return <section aria-labelledby={heading} className="fix-guide">
    <h3 id={heading}><Wrench size={15} aria-hidden />틀린 풀이 고치기</h3>
    <p>예시는 모두 통과하지만 다른 입력에서 틀리는 풀이입니다. 처음부터 새로 쓰지 말고 틀린 곳만 찾아 고쳐 보세요.</p>
    <ol className="fix-steps">
      <li data-done={seen || found || fixed}><b>틀리는 입력 찾기</b>
        <p>{hint ? fix.look : '직접 입력을 만들어 보고, 어려우면 앱이 찾아 줄 수 있습니다. 찾은 입력으로 실행 추적을 해 보면 어디서 달라지는지 보입니다.'}</p>
        {!hint && <button type="button" className={button} onClick={() => setHint(true)}>어떤 입력을 볼지 힌트</button>}
        <AnswerCompare problem={problem} comparison={comparison} stdin={stdin} busy={busy} onCompare={onCompare} onSearch={onSearch} onSave={onSaveCase} onUseInput={onUseInput} />
      </li>
      <li data-done={found}><b>왜 틀렸는지 고르기</b>
        <div role="group" aria-label="틀린 까닭" className="fix-causes">{causeOrder(fix).map(cause => {
          const right = found && cause === fix.causes[0], no = wrong.includes(cause);
          return <button key={cause} type="button" className={button} data-verdict={right ? 'right' : no ? 'wrong' : undefined} aria-pressed={right || no} disabled={found || no} onClick={() => pick(cause)}>{cause}{right ? ' · 맞음' : no ? ' · 아님' : ''}</button>;
        })}</div>
        <p role="status">{found ? '까닭을 찾았습니다. 그 까닭이 나오는 줄을 고쳐 보세요.' : wrong.length ? '아닙니다. 틀리는 입력에서 두 결과가 어떻게 다른지 다시 보세요.' : ''}</p>
      </li>
      <li data-done={fixed}><b>고쳐서 채점하기</b>
        <p role="status">{fixed ? `모두 통과했습니다. ${changed}줄을 바꾸었습니다.` : changed ? `지금까지 ${changed}줄을 바꾸었습니다. 숨겨진 테스트까지 채점해 보세요.` : '편집기에서 고친 뒤 숨겨진 테스트까지 채점하세요.'}</p>
      </li>
    </ol>
    {fixed || answer ? <FixAnswer fix={fix} language={language} /> : null}
    <div className="fix-row">
      {!fixed && !answer && <button type="button" className={button} onClick={() => { setAnswer(true); if (!isFixed(mark)) onShown(); }}>고친 코드와 풀이 보기</button>}
      {!fixed && answer && <button type="button" className={button} onClick={() => setAnswer(false)}>풀이 가리기</button>}
      {changed > 0 && !asking && <button type="button" className={button} disabled={busy} onClick={() => setAsking(true)}>처음 코드로 되돌리기</button>}
      <button type="button" className={button} onClick={onList}>다른 틀린 풀이</button>
    </div>
    {asking && <div role="alertdialog" aria-label="되돌리기 확인" className="fix-ask"><p>고친 내용을 지우고 처음의 틀린 {languageLabel(language)} 풀이로 바꿉니다.</p>
      <div className="fix-row"><button type="button" className={button} onClick={() => setAsking(false)}>그대로 두기</button><button type="button" className={button} disabled={busy} onClick={() => { setAsking(false); setAnswer(false); onReset(start); }}>되돌리기</button></div></div>}
  </section>;
}
