import type { DiagnosticHelp, ExecutionResult } from '../types/ide';
import { explainDiagnostic, explainExecution, missingPackage } from '../diagnostics/explain';

export function DiagnosticGuide({ guide, warning = false }: {guide?: DiagnosticHelp; warning?: boolean}) {
  if (!guide) return null;
  return (
    <details key={guide.title} className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-sans leading-relaxed text-[var(--text-primary)] break-words">
      <summary className="min-h-11 cursor-pointer px-3 py-3 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
        <span className="font-semibold">{warning ? '경고 해설' : '오류 해설'} · </span>{guide.title}
      </summary>
      <div className="selectable-text px-3 pb-3">
        <div className="font-semibold mb-1">확인 순서</div>
        <ol className="list-decimal pl-5 space-y-1">
          {guide.checks.map(check => <li key={check}>{check}</li>)}
        </ol>
      </div>
    </details>
  );
}

/** 받지 않은 패키지 때문에 멈췄을 때 바로 받는 화면을 연다. */
function GetPackage({ result, open }: { result: ExecutionResult; open?(id: string): void }) {
  const found = result.language === 'python' && !result.ok ? result.diagnostics.map(d => missingPackage(d.message)).find(Boolean) : undefined;
  if (!found || !open) return null;
  return <button type="button" className="min-h-11 rounded-lg bg-sky-500 px-3 text-xs font-sans font-semibold text-slate-950 hover:bg-sky-400" onClick={() => open(found.id)}>{found.name} 패키지 받기</button>;
}

export function ExecutionGuide({result, showProblems, openPackage}: {result: ExecutionResult; showProblems: () => void; openPackage?(id: string): void}) {
  const guide = explainExecution(result);
  if (!guide) return null;
  return (
    <div className="space-y-1">
      <DiagnosticGuide guide={guide} warning={result.ok} />
      <GetPackage result={result} open={openPackage} />
      {result.diagnostics.length > 0 && (
        <button type="button" className="min-h-11 rounded-lg px-3 text-xs font-sans font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          onClick={showProblems}>오류/경고에서 위치 확인 →</button>
      )}
    </div>
  );
}

export function ProblemList({result, jump, openPackage}: {
  openPackage?(id: string): void;
  result: ExecutionResult | null;
  jump: (d: ExecutionResult['diagnostics'][number]) => void;
}) {
  const diagnostics = result?.diagnostics ?? [];
  const hasError = diagnostics.some(d => d.severity === 'error');
  const failure = result && !result.ok && !hasError ? explainExecution(result) : undefined;
  if (!diagnostics.length && !failure) return (
    <p className="text-xs text-[var(--text-muted)] p-2">감지된 컴파일 오류나 런타임 오류가 없습니다.</p>
  );
  return <>
    {failure && <div className="space-y-1 p-1">
      <DiagnosticGuide guide={failure} />
      <p className="px-2 py-1 text-xs text-[var(--text-secondary)]">이 실패의 위치 정보가 없습니다. 실행 결과에서 원문을 확인하세요.</p>
    </div>}
    {result && diagnostics.map((d, idx) => {
      const info = d.severity === 'info';
      const warning = d.severity === 'warning';
      const tone = info ? 'bg-sky-500/15' : warning ? 'bg-amber-500/15' : 'bg-rose-500/15';
      return (
        <div key={idx} className="p-1 space-y-1 border-b border-[var(--border-subtle)]">
          <button type="button" onClick={() => jump(d)}
            className="w-full min-h-11 text-left flex items-start gap-2 p-2 rounded-lg hover:bg-[var(--bg-elevated)]">
            <span className={'text-[11px] font-bold rounded px-1.5 py-0.5 shrink-0 text-[var(--text-primary)] '+tone}>
              {info ? '메모' : warning ? '경고' : '오류'}
            </span>
            <span className="min-w-0 flex-1 break-words">
              <span className="block text-xs text-[var(--text-primary)] whitespace-pre-wrap">{d.message}</span>
              <span className="block text-[11px] text-[var(--text-secondary)] font-mono mt-1">
                {d.file} : 줄 {d.line}, 열 {d.column}
              </span>
            </span>
          </button>
          <DiagnosticGuide guide={explainDiagnostic(result.language, d)} warning={warning} />
        </div>
      );
    })}
    {result && <GetPackage result={result} open={openPackage} />}
  </>;
}
