export interface DiffRow {
  kind: 'same' | 'removed' | 'added';
  /** 견주기 전과 후의 줄 번호 */
  before?: number;
  after?: number;
  text: string;
}
const lines = (text: string) => text === '' ? [] : text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
/** 이보다 많이 달라졌으면 한 줄씩 맞추지 않고 통째로 바뀐 것으로 본다. */
const maxCells = 4_000_000;

/** 달라진 줄을 원래 순서대로 늘어놓는다. 들여쓰기만 바뀐 줄도 다른 줄이다. */
export function diffLines(before: string, after: string): DiffRow[] {
  const a = lines(before), b = lines(after);
  let start = 0, end = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const rows = a.length - start - end, columns = b.length - start - end, width = columns + 1, result: DiffRow[] = [];
  const same = (i: number, j: number) => result.push({ kind: 'same', before: i + 1, after: j + 1, text: b[j] });
  const removed = (i: number) => result.push({ kind: 'removed', before: i + 1, text: a[i] }), added = (j: number) => result.push({ kind: 'added', after: j + 1, text: b[j] });
  for (let i = 0; i < start; i++) same(i, i);
  let i = 0, j = 0;
  if (rows * columns <= maxCells) {
    const best = new Uint32Array((rows + 1) * width);
    for (let x = rows - 1; x >= 0; x--) for (let y = columns - 1; y >= 0; y--)
      best[x * width + y] = a[start + x] === b[start + y] ? best[(x + 1) * width + y + 1] + 1 : Math.max(best[(x + 1) * width + y], best[x * width + y + 1]);
    while (i < rows && j < columns) {
      if (a[start + i] === b[start + j]) same(start + i++, start + j++);
      else if (best[(i + 1) * width + j] >= best[i * width + j + 1]) removed(start + i++);
      else added(start + j++);
    }
  }
  while (i < rows) removed(start + i++);
  while (j < columns) added(start + j++);
  for (let k = end; k > 0; k--) same(a.length - k, b.length - k);
  return result;
}

export interface DiffBlock {
  rows: DiffRow[];
  /** 이 묶음 앞에서 건너뛴 같은 줄의 수 */
  skipped: number;
}
/** 달라진 줄의 앞뒤 몇 줄만 남긴다. */
export function foldRows(rows: readonly DiffRow[], around = 3): { blocks: DiffBlock[]; tail: number } {
  const shown = rows.map(() => false);
  rows.forEach((row, i) => { if (row.kind !== 'same') for (let k = Math.max(0, i - around); k <= Math.min(rows.length - 1, i + around); k++) shown[k] = true; });
  const blocks: DiffBlock[] = [];
  let skipped = 0;
  rows.forEach((row, i) => {
    if (!shown[i]) { skipped++; return; }
    if (!shown[i - 1]) { blocks.push({ rows: [], skipped }); skipped = 0; }
    blocks.at(-1)!.rows.push(row);
  });
  return { blocks, tail: skipped };
}
export const countRows = (rows: readonly DiffRow[]) => ({ added: rows.filter(row => row.kind === 'added').length, removed: rows.filter(row => row.kind === 'removed').length });
