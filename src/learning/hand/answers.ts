import type { HandLanguage } from './exercises';
import { printed, returned, type Sheet } from './sheet';
import { sheets } from './sheets';

const special: Record<string, string> = { '돌려준 값': returned, 출력: printed };
/** 첫 줄은 칸의 이름, 다음 줄부터 줄 번호와 바뀐 값이다. */
export function readSheet(text: string): Sheet {
  const [head, ...rows] = text.trim().split('\n').map(line => line.split('|')), columns = head.map(label => ({ key: special[label] ?? label, label }));
  return { columns, rows: rows.map(([line, ...cells]) => ({ line: Number(line), cells: Object.fromEntries(cells.flatMap((cell, i) => cell ? [[columns[i].key, cell]] : [])) })) };
}
export const writeSheet = ({ columns, rows }: Sheet) => [columns.map(({ label }) => label).join('|'), ...rows.map(({ line, cells }) => [line, ...columns.map(({ key }) => cells[key] ?? '')].join('|'))].join('\n');
export const handSheet = (id: string, language: HandLanguage): Sheet => readSheet(sheets[id][language]);
