import { ArrowRight } from 'lucide-react';
import { nextLesson, type NextLesson } from '../learning/next';

/** 배우는 화면의 맨 끝. 목록으로 돌아가지 않고 다음 주제로 간다. */
export function NextStep({ from, open }: { from: string; open?(next: NextLesson): void }) {
  const next = open && nextLesson(from);
  return next ? <button data-help="learn-next" type="button" onClick={() => open(next)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-[var(--learning-focus)] bg-[var(--bg-surface)] px-3 py-2 text-left hover:bg-[var(--bg-hover)]">
    <span className="min-w-0"><small className="block text-xs text-[var(--text-secondary)]">다음에 배울 것</small><b className="text-sm text-[var(--text-primary)]">{next.group && `${next.group} `}{next.no}. {next.title}</b></span><ArrowRight className="h-5 w-5 shrink-0 text-[var(--learning-focus)]" aria-hidden /></button> : null;
}
