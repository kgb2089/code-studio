import { useRef, useState } from 'react';
import { Code2 } from 'lucide-react';
import { allLanguages, languageInfo, languagesWith } from '../engines/languages';
import type { FileNode, Language } from '../types/ide';
import type { CodingProblem } from '../learning/problemBank';
import type { HintState } from './ProblemHints';
import { hiddenTests } from '../learning/hiddenCases';
import { ioRules, languageLabel, solutionName, starterCode } from '../learning/problemSolve';

export interface ProblemSolver {
  /** 편집기에서 쓰던 언어를 처음 선택값으로 쓴다. */
  language: Language;
  find(id: string, language: Language): FileNode | undefined;
  /** 풀이 파일을 열었으면 true. 열지 못한 이유는 앱의 알림으로 안내한다. */
  open(problem: CodingProblem, language: Language): Promise<boolean>;
  hints: HintState;
  exam?: { show(): void; locked(id: string): boolean };
  /** 직접 만든 문제의 목록을 연다. */
  own?: { show(): void };
  /** 틀린 풀이 고치기를 연다. 주제를 주면 그 주제만 보여 준다. */
  fix?: { show(topicId?: string): void };
  /** 손으로 추적하기를 연다. */
  hand?: { show(): void };
  /** CS 이론. 설정에서 숨기면 없다. */
  cs?: { show(): void };
  /** AI에게 문제 받기를 연다. 주제를 주면 그 주제를 골라 둔다. */
  ask?: { show(topicId?: string): void };
  /** 내 교재를 연다. */
  book?: { show(): void; /** 조각을 교재에 담고 바로 필기한다. */ write?(blocks: import('../textbook/records').NewBlock[], what: string): void };
  /** 오늘의 복습을 연다. */
  today?: { show(): void };
  /** SQL 실습을 연다. */
  sql?: { show(): void };
}

export function SolvedLanguages({ id, solver }: { id: string; solver?: ProblemSolver }) {
  const written = allLanguages.filter(lang => solver?.find(id, lang));
  if (!written.length) return null;
  return <span className="bank-written">풀이 파일 · {written.map(languageLabel).join(', ')}</span>;
}

export function ProblemSolve({ problem, solver, language, setLanguage, done }: {
  problem: CodingProblem;
  solver: ProblemSolver;
  language: Language;
  setLanguage(language: Language): void;
  done(): void;
}) {
  const opening = useRef(false);
  const [busy, setBusy] = useState(false);
  const existing = solver.find(problem.id, language);
  const rules = ioRules(problem, language);
  const label = languageLabel(language);

  async function start() {
    // 렌더링 전에 두 번 눌러도 같은 풀이 파일을 둘 만들지 않는다.
    if (opening.current) return;
    opening.current = true;
    setBusy(true);
    try {
      if (await solver.open(problem, language)) done();
    } finally {
      opening.current = false;
      setBusy(false);
    }
  }

  return <section className="bank-solve" aria-label="풀이 시작">
    <h3><Code2 size={16} aria-hidden />직접 풀기</h3>
    <div data-guide="work-language" className="bank-languages" role="group" aria-label="풀이 언어">
      {languagesWith(lang => solver.find(problem.id, lang)).map(lang => <button key={lang} type="button" aria-pressed={lang === language}
        onClick={() => setLanguage(lang)}>{languageLabel(lang)}</button>)}
    </div>
    <div data-guide="work-rules" className="bank-rules">
      <div><b>{label} 입력 규칙</b><ul>{rules.input.map(rule => <li key={rule}>{rule}</li>)}</ul></div>
      <div><b>{label} 출력 규칙</b><ul>{rules.output.map(rule => <li key={rule}>{rule}</li>)}</ul></div>
    </div>
    <details>
      <summary>시작 코드 보기</summary>
      <pre tabIndex={0} aria-label={label + ' 시작 코드'}>{starterCode(problem, language)}</pre>
    </details>
    <p>{existing ? '작성하던 풀이 파일을 그대로 엽니다. 코드는 바뀌지 않습니다.'
      : `${problem.own ? '풀이 자리만 있는' : '입력을 읽는 코드가 담긴'} ${solutionName(problem.id, language)} 파일을 새로 만듭니다.`}
      {' '}표준 입력과 내 테스트 케이스는 그대로 둡니다.</p>
    <p>예시 {problem.samples.length}개{hiddenTests(problem).length > 0 && `와 숨겨진 테스트 ${hiddenTests(problem).length}개`}로 채점할 수 있습니다.</p>
    <button data-guide="work-start" type="button" className="study-action w-full px-3 font-semibold" disabled={busy} onClick={start}>
      {existing ? `${label} 풀이 이어서 하기` : `${languageInfo[language].by} 풀기`}
    </button>
  </section>;
}
