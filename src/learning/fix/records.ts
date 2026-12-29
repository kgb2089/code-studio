import { allLanguages, extensionOf } from '../../engines/languages';
import type { Language } from '../../types/ide';

/** 틀린 풀이 하나의 기록. 코드는 파일에 있으므로 넣지 않는다. */
export interface FixMark {
  /** 까닭을 찾을 때까지 고른 횟수 */
  picks: number;
  /** 까닭을 찾은 때 */
  foundAt?: number;
  /** 언어마다 처음 고친 때 */
  solved: Partial<Record<Language, number>>;
  /** 고치기 전에 고친 코드를 보았다. */
  shown?: true;
}
export interface FixBook { version: 1; items: Record<string, FixMark> }
export const emptyFixes: FixBook = { version: 1, items: {} };

const pattern = /^(CS-\d{3}|(?:DS|AL)-\d{4})_고치기(?:_.*)?\.(py|c|js)$/;
export const fixFileName = (id: string, language: Language) => `${id}_고치기${extensionOf(language)}`;
/** 고치는 중인 파일이면 문제 번호. 이름 뒤에 _다른방법처럼 덧붙여도 된다. */
export const fixIdOf = (name: string): string | undefined => pattern.exec(name.normalize('NFC'))?.[1];

const change = (book: FixBook = emptyFixes, id: string, next: (mark: FixMark) => FixMark): FixBook => {
  const old = book.items[id] ?? { picks: 0, solved: {} }, mark = next(old);
  return mark === old ? book : { ...book, items: { ...book.items, [id]: mark } };
};
export const isFixed = (mark: FixMark | undefined) => !!mark && Object.keys(mark.solved).length > 0;
/** 찾은 뒤에 다시 고른 것은 세지 않는다. */
export const pickCause = (book: FixBook | undefined, id: string, right: boolean, now = Date.now()) => change(book, id, mark => mark.foundAt ? mark : { ...mark, picks: mark.picks + 1, ...(right ? { foundAt: now } : {}) });
export const markFixed = (book: FixBook | undefined, id: string, language: Language, now = Date.now()) => change(book, id, mark => mark.solved[language] ? mark : { ...mark, solved: { ...mark.solved, [language]: now } });
export const markShown = (book: FixBook | undefined, id: string) => change(book, id, mark => mark.shown || isFixed(mark) ? mark : { ...mark, shown: true });

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const integer = (x: unknown, low: number, high: number): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
const time = (x: unknown): x is number => integer(x, 1, 8640000000000000);
function readMark(raw: unknown): FixMark | undefined {
  if (!object(raw) || !integer(raw.picks, 0, 1_000_000) || !object(raw.solved)) return;
  const { picks, foundAt, solved, shown } = raw, dates = Object.entries(solved);
  if ((foundAt !== undefined && (!time(foundAt) || !picks)) || (shown !== undefined && shown !== true)) return;
  if (!dates.every(([language, at]) => (allLanguages as readonly string[]).includes(language) && time(at))) return;
  return { picks, ...(foundAt === undefined ? {} : { foundAt: foundAt as number }), solved: Object.fromEntries(dates) as FixMark['solved'], ...(shown ? { shown: true } : {}) };
}
/** 기기 사본에서는 읽을 수 있는 것을 살리고, 전체 복원에서는 손상된 자료로 바꾸기 전에 멈춘다. */
export function readFixes(raw: unknown, strict = false): FixBook | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 틀린 풀이 고치기 기록을 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !object(raw.items)) { invalid(); return; }
  const items: FixBook['items'] = {};
  for (const [id, value] of Object.entries(raw.items)) {
    const mark = /^(CS-\d{3}|(?:DS|AL)-\d{4})$/.test(id) ? readMark(value) : undefined;
    if (mark) items[id] = mark; else invalid();
  }
  return { version: 1, items };
}
const first = (a: number | undefined, b: number | undefined) => a && b ? Math.min(a, b) : a ?? b;
/** 두 기기의 기록을 모은다. 먼저 해낸 때를 남기고, 횟수는 더하지 않고 큰 쪽을 쓴다. */
export function mergeFixes(mine: FixBook | undefined, theirs: FixBook | undefined): FixBook | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const items = { ...mine.items };
  for (const [id, mark] of Object.entries(theirs.items)) {
    const old = items[id];
    if (!old) { items[id] = mark; continue; }
    const foundAt = first(old.foundAt, mark.foundAt), solved = { ...old.solved };
    for (const language of allLanguages) { const at = first(old.solved[language], mark.solved[language]); if (at) solved[language] = at; }
    items[id] = { picks: Math.max(old.picks, mark.picks), ...(foundAt ? { foundAt } : {}), solved, ...(old.shown || mark.shown ? { shown: true } : {}) };
  }
  return { version: 1, items };
}
