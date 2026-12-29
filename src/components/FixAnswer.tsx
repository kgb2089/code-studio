import type { FixExercise } from '../learning/fix/exercises';
import type { Language } from '../types/ide';

/** 글마다 똑같이 들어간 앞 칸을 빼고 보여 준다. */
const flush = (text: string) => {
  const lines = text.split('\n'), depth = Math.min(...lines.slice(/^\s/.test(text) ? 0 : 1).filter(line => line.trim()).map(line => /^ */.exec(line)![0].length));
  return Number.isFinite(depth) && depth ? lines.map((line, i) => i || /^\s/.test(text) ? line.slice(depth) : line).join('\n') : text;
};

/** 고치기 전과 후, 그리고 까닭 */
export function FixAnswer({ fix, language }: { fix: FixExercise; language: Language }) {
  return <div role="group" aria-label="고친 풀이" className="fix-answer">
    <p><b>{fix.causes[0]}</b> · {fix.mistake}</p>
    <p>{fix.why}</p>
    {fix.edits[language].map(([right, wrong], i) => <div key={i} className="fix-pair">
      <div><b>틀린 코드</b>{wrong ? <pre tabIndex={0}>{flush(wrong)}</pre> : <p>있어야 할 줄이 없습니다.</p>}</div>
      <div><b>고친 코드</b><pre tabIndex={0}>{flush(right)}</pre></div>
    </div>)}
    <p>고치는 방법은 하나가 아닙니다. 모두 통과했다면 다르게 고쳐도 맞습니다.</p>
  </div>;
}
