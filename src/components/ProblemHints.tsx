import { useId } from 'react';
import { jsCautions, modelAnswer } from '../learning/modelAnswers';
import { Lightbulb } from 'lucide-react';
import type { Language } from '../types/ide';
import type { CodingProblem } from '../learning/problemBank';
import { answerLevel, explanationLevel, guideOf, trapsFor } from '../learning/problemHints';
import { languageLabel } from '../learning/problemSolve';

/** 앱을 여는 동안만 기억하는 문제별 힌트 단계. 0은 모두 닫힘, 4는 해설, 5는 예시 풀이까지 열림이다. */
export interface HintState {
  level(id: string): number;
  setLevel(id: string, level: number): void;
  /** 예시 풀이를 별도 파일로 연다. 열었으면 true다. */
  openAnswer(problem: CodingProblem, language: Language): Promise<boolean>;
}

const names = ['볼 곳', '핵심 생각', '풀이 순서'];
const action = 'min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';

interface HintsProps {
  problem: CodingProblem;
  language: Language;
  hints: HintState;
  /** 마지막 채점에서 통과하지 못한 숨겨진 테스트 번호 */
  failed?: readonly string[];
  solved?: boolean;
  /** 예시 풀이 파일을 연 뒤 문제 창을 닫을 때 쓴다. */
  onOpened?(): void;
}
/** 직접 만든 문제에는 적어 둔 힌트와 풀이만 있다. */
export const ProblemHints = (props: HintsProps) => props.problem.own ? <OwnHints {...props} /> : <GuideHints {...props} />;

function OwnHints({ problem, language, hints, onOpened }: HintsProps) {
  const heading = useId(), { hint, answers } = problem.own!, level = hints.level(problem.id), code = answers[language];
  return <section data-guide="work-hint" aria-labelledby={heading} className="problem-hints grid grid-cols-1 gap-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
    <h3 id={heading} className="m-0 flex items-center gap-1.5 text-xs font-bold"><Lightbulb size={15} aria-hidden />힌트와 풀이</h3>
    {!hint && !code && <p className="m-0 text-[var(--text-secondary)]">이 문제에는 적어 둔 힌트와 {languageLabel(language)} 풀이가 없습니다.</p>}
    {hint && level > 0 && <p className="m-0 whitespace-pre-line">{hint}</p>}
    {code && level >= answerLevel && <pre tabIndex={0} aria-label={languageLabel(language) + ' 적어 둔 풀이 코드'}
      className="selectable-text m-0 overflow-x-auto rounded-lg bg-[var(--bg-root)] p-2.5 font-mono text-xs leading-normal">{code}</pre>}
    <div className="flex flex-wrap gap-2">
      {hint && level === 0 && <button type="button" className={action} onClick={() => hints.setLevel(problem.id, 1)}>힌트 보기</button>}
      {code && level < answerLevel && <button type="button" className={action} onClick={() => hints.setLevel(problem.id, answerLevel)}>적어 둔 풀이 보기</button>}
      {code && level >= answerLevel && <button type="button" className={action} onClick={async () => { if (await hints.openAnswer(problem, language)) onOpened?.(); }}>풀이를 별도 파일로 열기</button>}
      {level > 0 && <button type="button" className={action} onClick={() => hints.setLevel(problem.id, 0)}>모두 가리기</button>}
    </div>
  </section>;
}

function GuideHints({ problem, language, hints, failed = [], solved = false, onOpened }: HintsProps) {
  const heading = useId();
  const guide = guideOf(problem);
  const level = hints.level(problem.id);
  const traps = trapsFor(problem, failed);
  const open = (next: number) => hints.setLevel(problem.id, next);
  return <section data-guide="work-hint" aria-labelledby={heading} className="problem-hints grid grid-cols-1 gap-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
    <h3 id={heading} className="m-0 flex items-center gap-1.5 text-xs font-bold">
      <Lightbulb size={15} aria-hidden />힌트 {Math.min(level, 3)}/3
    </h3>
    {level === 0 && <p className="m-0 text-[var(--text-secondary)]">먼저 스스로 풀어 보고 막혔을 때 하나씩 여세요. 해설까지 연 뒤에는 예시 풀이와 비교할 수 있습니다.</p>}
    {traps.length > 0 && <div className="space-y-1">
      <b>마지막 채점에서 놓친 조건</b>
      {traps.map(trap => <details key={trap.id} className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]">
        <summary className="min-h-11 cursor-pointer px-3 py-3 font-semibold">{trap.label}</summary>
        <p className="m-0 px-3 pb-3">{trap.tip}</p>
      </details>)}
    </div>}
    {level > 0 && <ol aria-label="열어 본 힌트" aria-live="polite" className="m-0 grid list-none grid-cols-1 gap-2.5 p-0">
      {guide.hints.slice(0, level).map((hint, i) => <li key={i}><b>힌트 {i + 1} · {names[i]}</b><br />{hint}</li>)}
    </ol>}
    {level >= explanationLevel && <div role="group" aria-label="해설" className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-strong)] pt-2.5">
      <p className="m-0"><b>풀이 방법</b><br />{guide.method}</p>
      <p className="m-0"><b>예시 1 따라가기</b><br />{guide.walk}</p>
      <p className="m-0"><b>계산량</b><br />{guide.cost}</p>
      <p className="m-0"><b>{languageLabel(language)}에서 주의할 점</b><br />{language === 'javascript' ? jsCautions(problem) : language === 'python' ? guide.python : guide.c}</p>
    </div>}
    {level >= answerLevel && <div role="group" aria-label="예시 풀이" className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-strong)] pt-2.5">
      <p className="m-0"><b>{languageLabel(language)} 예시 풀이</b><br />여러 방법 가운데 하나입니다. 내 코드와 다르더라도 모두 통과했다면 틀린 것이 아닙니다.</p>
      <pre tabIndex={0} aria-label={languageLabel(language) + ' 예시 풀이 코드'}
        className="selectable-text m-0 overflow-x-auto rounded-lg bg-[var(--bg-root)] p-2.5 font-mono text-xs leading-normal">{modelAnswer(problem, language)}</pre>
      <button type="button" className={action} onClick={async () => { if (await hints.openAnswer(problem, language)) onOpened?.(); }}>
        예시 풀이를 별도 파일로 열기
      </button>
    </div>}
    <div className="flex flex-wrap gap-2">
      {level < 3 && <button type="button" className={action} onClick={() => open(level + 1)}>힌트 {level + 1} 열기</button>}
      {level === 3 && <button type="button" className={action} onClick={() => open(explanationLevel)}>해설 열기</button>}
      {level === explanationLevel && <button type="button" className={action} onClick={() => open(answerLevel)}>예시 풀이 열기</button>}
      {level < 3 && solved && <button type="button" className={action} onClick={() => open(explanationLevel)}>해설 바로 보기</button>}
      {level > 0 && <button type="button" className={action} onClick={() => open(0)}>모두 가리기</button>}
    </div>
  </section>;
}
