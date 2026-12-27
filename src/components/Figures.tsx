import { triggerDownload } from '../storage/backup';
import type { Figure } from '../types/ide';

function save(figure: Figure, name: string) {
  const text = atob(figure.slice(figure.indexOf(',') + 1));
  triggerDownload(new Blob([Uint8Array.from(text, letter => letter.charCodeAt(0))], { type: 'image/png' }), name);
}

/** plt.show()로 보인 그림. 결과를 지우거나 다시 실행하면 사라진다. */
export function Figures({ figures, skipped = 0 }: { figures: readonly Figure[]; skipped?: number }) {
  return <section aria-label="그림" className="grid gap-2 font-sans">
    {figures.map((figure, i) => <figure key={i} className="m-0 grid justify-items-start gap-1">
      <img src={figure} alt={`실행해서 그린 그림 ${i + 1}`} className="max-w-full rounded-md border border-[var(--border-subtle)] bg-white" />
      <button type="button" onClick={() => save(figure, `그림_${i + 1}.png`)}
        className="min-h-11 rounded-lg px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">그림 {i + 1} 저장</button>
    </figure>)}
    {skipped > 0 && <p className="m-0 text-xs text-[var(--text-secondary)]">그림이 많아 앞의 {figures.length}장만 보여 줍니다. {skipped}장은 생략했습니다.</p>}
  </section>;
}
