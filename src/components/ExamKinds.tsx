import './exam.css';

/** 코드를 쓰는 시험과 읽는 시험을 오간다. */
export const ExamKinds = ({ now, go }: { now: 'write' | 'read'; go(): void }) => <div role="group" aria-label="시험 종류" className="study-filters exam-kinds">
  {([['write', '코드 쓰기'], ['read', '코드 읽기']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={now === id} onClick={() => { if (now !== id) go(); }}>{label}</button>)}</div>;
