/** 문제의 코드는 두 언어로 있다. 내 코드는 JavaScript로도 연습한다. */
export const handLanguages = ['python', 'c'] as const;
export type HandLanguage = typeof handLanguages[number];

/** 손으로 추적한 문제 하나의 기록. 적은 값은 넣지 않는다. */
export interface HandMark {
  /** 다 맞힐 때까지 채점한 횟수 */
  tries: number;
  /** 맞히기 전에 한 줄의 답을 열어 보았다. */
  shown?: true;
  /** 언어마다 처음 다 맞힌 때 */
  solved: Partial<Record<HandLanguage, number>>;
  /** 줄 번호도 스스로 적어 처음 다 맞힌 때 */
  alone?: Partial<Record<HandLanguage, number>>;
}
export interface HandBook { version: 1; items: Record<string, HandMark> }
export const emptyHands: HandBook = { version: 1, items: {} };

export const isTraced = (mark: HandMark | undefined) => !!mark && Object.keys(mark.solved).length > 0;
export const isAlone = (mark: HandMark | undefined) => !!mark?.alone && Object.keys(mark.alone).length > 0;
const change = (book: HandBook = emptyHands, id: string, next: (mark: HandMark) => HandMark): HandBook => {
  const old = book.items[id] ?? { tries: 0, solved: {} }, mark = next(old);
  return mark === old ? book : { ...book, items: { ...book.items, [id]: mark } };
};
/** 채점 한 번을 적는다. 다 맞힌 뒤에 다시 푼 것은 횟수에 더하지 않는다. */
export const markTry = (book: HandBook | undefined, id: string, language: HandLanguage, right: boolean, alone: boolean, now = Date.now()) => change(book, id, mark => {
  const tries = isTraced(mark) ? mark.tries : mark.tries + 1;
  if (!right) return tries === mark.tries ? mark : { ...mark, tries };
  const first = !mark.solved[language], self = alone && !mark.alone?.[language];
  if (!first && !self) return mark;
  return { ...mark, tries, solved: first ? { ...mark.solved, [language]: now } : mark.solved, ...(self ? { alone: { ...mark.alone, [language]: now } } : {}) };
});
export const markPeek = (book: HandBook | undefined, id: string) => change(book, id, mark => mark.shown || isTraced(mark) ? mark : { ...mark, shown: true });
/** 문제마다 처음 다 맞힌 때 */
export const tracedAt = (book: HandBook | undefined): number[] => Object.values(book?.items ?? {}).flatMap(({ solved }) => { const all = Object.values(solved); return all.length ? [Math.min(...all)] : []; });

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const integer = (x: unknown, low: number, high: number): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= low && x <= high;
const dates = (x: unknown): x is Partial<Record<HandLanguage, number>> => object(x) && Object.entries(x).every(([language, at]) => (handLanguages as readonly string[]).includes(language) && integer(at, 1, 8640000000000000));
function readMark(raw: unknown): HandMark | undefined {
  if (!object(raw) || !integer(raw.tries, 0, 1_000_000) || !dates(raw.solved)) return;
  const { tries, shown, solved, alone } = raw;
  if (shown !== undefined && shown !== true || alone !== undefined && !(dates(alone) && Object.keys(alone).every(language => language in solved)) || Object.keys(solved).length > 0 && !tries) return;
  return { tries, ...(shown ? { shown: true } : {}), solved: { ...solved }, ...(alone && Object.keys(alone).length ? { alone: { ...alone } } : {}) };
}
/** 기기 사본에서는 읽을 수 있는 것을 살리고, 전체 복원에서는 손상된 자료로 바꾸기 전에 멈춘다. */
export function readHands(raw: unknown, strict = false): HandBook | undefined {
  if (raw === undefined) return;
  const invalid = () => { if (strict) throw new Error('백업의 손으로 추적하기 기록을 확인하세요.'); };
  if (!object(raw) || raw.version !== 1 || !object(raw.items)) { invalid(); return; }
  const items: HandBook['items'] = {};
  for (const [id, value] of Object.entries(raw.items)) { const mark = /^HT-\d{2}$/.test(id) ? readMark(value) : undefined; if (mark) items[id] = mark; else invalid(); }
  return { version: 1, items };
}
const earlier = (a: Partial<Record<HandLanguage, number>> = {}, b: Partial<Record<HandLanguage, number>> = {}) => Object.fromEntries(handLanguages.flatMap(language => { const all = [a[language], b[language]].filter(at => at !== undefined); return all.length ? [[language, Math.min(...all)]] : []; })) as Partial<Record<HandLanguage, number>>;
/** 두 기기의 기록을 모은다. 먼저 해낸 때를 남기고, 횟수는 큰 쪽을 쓴다. */
export function mergeHands(mine: HandBook | undefined, theirs: HandBook | undefined): HandBook | undefined {
  if (!mine || !theirs) return mine ?? theirs;
  const items = { ...mine.items };
  for (const [id, mark] of Object.entries(theirs.items)) {
    const old = items[id]; if (!old) { items[id] = mark; continue; }
    const alone = earlier(old.alone, mark.alone);
    items[id] = { tries: Math.max(old.tries, mark.tries), ...(old.shown || mark.shown ? { shown: true } : {}), solved: earlier(old.solved, mark.solved), ...(Object.keys(alone).length ? { alone } : {}) };
  }
  return { version: 1, items };
}
