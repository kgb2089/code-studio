import { useMemo } from 'react';
import { diffLines, foldRows } from '../storage/history/lineDiff';
import './history.css';

/** 두 글에서 달라진 줄. 같은 줄은 접는다. */
export function LineDiff({ before, after, label, same = '줄 끝의 표시만 다르거나 빈 파일입니다.', removed = '전에 있던 줄', added = '새로 생긴 줄' }: {
  before: string; after: string; label: string; same?: string; removed?: string; added?: string;
}) {
  const { blocks, tail } = useMemo(() => foldRows(diffLines(before, after)), [before, after]);
  if (!blocks.length) return <p className="exam-note">{same}</p>;
  const skip = (count: number) => count > 0 && <p className="diff-skip">같은 줄 {count}개</p>;
  return <div className="diff" tabIndex={0} role="group" aria-label={label}>
    {blocks.map((block, i) => <div key={i}>{skip(block.skipped)}
      {block.rows.map(row => <div key={`${row.before}-${row.after}`} className="diff-row" data-kind={row.kind}>
        <span className="diff-no">{row.before}</span><span className="diff-no">{row.after}</span><span className="diff-sign" role={row.kind === 'same' ? undefined : 'img'} aria-label={row.kind === 'removed' ? removed : row.kind === 'added' ? added : undefined}>{row.kind === 'removed' ? '−' : row.kind === 'added' ? '+' : ''}</span><code>{row.text || ' '}</code></div>)}</div>)}
    {skip(tail)}</div>;
}
