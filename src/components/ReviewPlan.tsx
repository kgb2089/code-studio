import { useMemo } from 'react';
import { Lightbulb } from 'lucide-react';
import { concepts, reviewPlan } from '../learning/reviewPlan';
import { describe, type Notebook } from '../learning/review';

interface Props {
  book: Notebook;
  busy: boolean;
  retry(button: HTMLButtonElement, id: string): void;
}

export function ReviewPlan({ book, busy, retry }: Props) {
  const { open, repeated, picks } = useMemo(() => reviewPlan(book), [book]);
  if (!open) return <section className="space-y-2">
    <h3>{book.entries.length ? '모두 해결했습니다.' : '아직 오답 기록이 없습니다.'}</h3>
    <p>{book.entries.length ? '지금은 추천할 문제가 없습니다. 해결 목록에서 이전 문제를 다시 풀 수 있어요.' :
      '메모리나 재귀 등 예측 연습에서 답을 비교해 보세요. 틀린 문제가 생기면 여기에서 복습을 시작할 수 있어요.'}</p>
  </section>;

  return <>
    <section data-guide="note-weak" className="study-totals space-y-2" aria-label="취약 분야 분석">
      <h3>반복해서 놓친 개념</h3>
      {repeated.length ? <ul className="space-y-1">
        {repeated.map(([key, n]) => <li key={key} className="flex justify-between gap-2">
          <span>{concepts[key][0]}</span><strong className="shrink-0 text-teal-200">{n}문제</strong>
        </li>)}
      </ul> : <div>{open === 1 ? '미해결 문제가 하나라서 반복되는 개념을 판단하기 어려워요.' :
        '두 문제 이상에서 공통으로 놓친 개념은 아직 없어요.'}</div>}
      <p>미해결 {open}문제의 마지막 오답에서 같은 개념은 문제당 한 번만 셉니다. 전체 시도 수를 기록하지 않아 정답률은 알 수 없어요.</p>
    </section>
    <div className="space-y-1">
      <h3>먼저 풀어 볼 {picks.length}문제</h3>
      <p className="text-xs text-[var(--text-secondary)]">여러 문제에서 놓친 개념을 우선하고, 서로 다른 개념을 고르게 골라요. 동점이면 누적 오답 횟수, 최근 오답 시각 순으로 정합니다.</p>
    </div>
    {picks.map(({ id, note, focus, problems }, i) => {
      const [label, hint] = concepts[focus];
      const p = note.problem;
      const title = (p.lang === 'python' ? 'Python' : 'C17') + ' · ' + describe(p).title;
      return <section key={id} className="space-y-2" aria-label={'추천 문제 ' + (i + 1)}>
        <div className="font-semibold text-[var(--learning-focus)]">{i + 1}. {label}</div>
        <h3>{title}</h3>
        {p.kind === 'bag' && <p className="font-mono">{p.input}</p>}
        <p>{problems > 1 ? '이 문제를 포함해 ' + problems + '문제에서 이 개념을 놓쳤어요.' :
          '이 문제의 마지막 오답에서 놓친 개념이에요.'}</p>
        <div className="flex items-start gap-2 rounded-lg bg-[var(--bg-root)] p-2">
          <Lightbulb size={16} className="mt-0.5 shrink-0 text-[var(--learning-focus)]" aria-hidden />
          <span>{hint}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[var(--text-secondary)]">이 문제 누적 {note.count}회 틀림<br />
            최근 오답 {new Date(note.wrongAt).toLocaleDateString('ko-KR')}</span>
          <button data-guide="note-pick" type="button" className="study-action px-3 font-bold" data-retry={id} disabled={busy}
            aria-label={'추천 문제 풀기 ' + (i + 1) + ' · ' + title}
            onClick={e => retry(e.currentTarget, id)}>추천 문제 풀기</button>
        </div>
      </section>;
    })}
  </>;
}
