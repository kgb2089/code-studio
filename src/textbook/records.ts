import type { Language } from '../types/ide';
import { readInk, type Stroke } from './ink';

/** 장면에 담는 값. 화면에 보이는 글자만 남기고 추적 기록은 담지 않는다. */
export type SceneItem =
  | { kind: 'value'; name: string; text: string; changed?: boolean }
  /** 마지막에 보이지 않는 칸이 more개 더 있다. marks는 앞 단계에서 바뀐 칸이다. */
  | { kind: 'cells'; name: string; items: string[]; marks: number[]; more: number }
  | { kind: 'grid'; name: string; rows: string[][]; marks: [number, number][]; more: boolean }
  | { kind: 'pairs'; name: string; rows: [string, string][]; marks: number[]; more: number }
  | { kind: 'chain'; name: string; items: string[]; marks: number[]; end: string }
  | { kind: 'tree'; name: string; root?: number; nodes: { id: number; text: string; left?: number; right?: number; mark?: boolean }[] };
export interface Scene {
  language: Language;
  file: string;
  /** 1부터 센 단계와 전체 단계 */
  step: number;
  total: number;
  line: number;
  text: string;
  /** 실행한 줄의 앞뒤 코드 */
  from: number;
  code: string[];
  /** 열려 있는 함수. 맨 바깥이 앞이다. */
  calls: string[];
  items: SceneItem[];
  output?: string;
}
export type Paper = 'lined' | 'grid' | 'plain';
/** ink는 조각 위에 쓴 필기다. 조각의 내용을 고쳐도 그대로 남는다. */
export type Block = { id: string; ink?: Stroke[] } & (
  | { type: 'text'; text: string }
  | { type: 'code'; language: Language; name: string; code: string; input?: string; output?: string }
  | { type: 'scene'; scene: Scene; caption: string }
  | { type: 'figure'; image: string; caption: string }
  /** 필기할 빈 종이 */
  | { type: 'sheet'; paper: Paper; height: number });
export type NewBlock = Block extends infer B ? B extends Block ? Omit<B, 'id' | 'ink'> : never : never;
export interface Textbook {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  blocks: Block[];
}
export const sheetHeights = [240, 480, 960] as const;
export const limits = { books: 50, blocks: 200, title: 80, text: 20_000, code: 100_000, output: 20_000, caption: 300, scene: 40_000, figure: 1_500_000, book: 6_000_000, total: 20_000_000 };

export const bookKey = (id: string) => 'book:' + id;
export const cleanTitle = (title: string) => title.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limits.title);
const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const bookSize = (book: Textbook) => JSON.stringify(book).length;
export const createBook = (title: string, now = Date.now()): Textbook => ({ id: `${now.toString(36)}-${newId()}`, title: cleanTitle(title) || '이름 없는 교재', createdAt: now, updatedAt: now, blocks: [] });

const cut = (text: string, limit: number) => text.length > limit ? text.slice(0, limit - 20) + '\n… (뒷부분 생략)' : text;
/** 담기 전에 길이를 맞춘다. 코드와 그림은 자르면 쓸 수 없으므로 까닭을 돌려준다. */
export function fitBlock(block: NewBlock): NewBlock | string {
  if (block.type === 'text') return { type: 'text', text: cut(block.text, limits.text) };
  if (block.type === 'code') {
    if (block.code.length > limits.code) return '코드가 너무 깁니다. 필요한 부분만 담으세요.';
    const { input, output } = block;
    return { type: 'code', language: block.language, name: cleanTitle(block.name), code: block.code, ...(input ? { input: cut(input, limits.output) } : {}), ...(output !== undefined ? { output: cut(output, limits.output) } : {}) };
  }
  if (block.type === 'sheet') return { type: 'sheet', paper: block.paper, height: block.height };
  const caption = block.caption.slice(0, limits.caption);
  if (block.type === 'figure') return block.image.length > limits.figure ? '그림이 너무 큽니다. 크기를 줄여 다시 그리세요.' : { type: 'figure', image: block.image, caption };
  return JSON.stringify(block.scene).length > limits.scene ? '이 장면은 값이 너무 많아 담을 수 없습니다.' : { type: 'scene', scene: block.scene, caption };
}
/** at의 앞에 넣는다. at이 없으면 맨 뒤에 넣는다. */
export function addBlocks(book: Textbook, blocks: readonly NewBlock[], at = book.blocks.length, now = Date.now()): Textbook | string {
  const fitted: Block[] = [];
  for (const block of blocks) {
    const next = fitBlock(block);
    if (typeof next === 'string') return next;
    fitted.push({ id: newId(), ...next } as Block);
  }
  if (book.blocks.length + fitted.length > limits.blocks) return `한 교재에는 ${limits.blocks}개까지 담을 수 있습니다. 새 교재를 만드세요.`;
  const next = { ...book, updatedAt: now, blocks: [...book.blocks.slice(0, at), ...fitted, ...book.blocks.slice(at)] };
  return bookSize(next) > limits.book ? '이 교재가 너무 커졌습니다. 새 교재를 만드세요.' : next;
}
export function changeBlock(book: Textbook, id: string, change: NewBlock, now = Date.now()): Textbook | string {
  const next = fitBlock(change);
  if (typeof next === 'string') return next;
  return { ...book, updatedAt: now, blocks: book.blocks.map(block => block.id === id ? { id, ...next, ...(block.ink ? { ink: block.ink } : {}) } as Block : block) };
}
export function moveBlock(book: Textbook, id: string, by: -1 | 1, now = Date.now()): Textbook {
  const from = book.blocks.findIndex(block => block.id === id), to = from + by;
  if (from < 0 || to < 0 || to >= book.blocks.length) return book;
  const blocks = [...book.blocks];
  [blocks[from], blocks[to]] = [blocks[to], blocks[from]];
  return { ...book, updatedAt: now, blocks };
}
export const dropBlock = (book: Textbook, id: string, now = Date.now()): Textbook => ({ ...book, updatedAt: now, blocks: book.blocks.filter(block => block.id !== id) });

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, limit: number): value is string => typeof value === 'string' && value.length <= limit;
const count = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= max;
const list = <T,>(value: unknown, check: (item: unknown) => item is T, max: number): value is T[] => Array.isArray(value) && value.length <= max && value.every(check);
const word = (value: unknown): value is string => text(value, 2000), index = (value: unknown): value is number => count(value, 10_000);
const isLanguage = (value: unknown): value is Language => value === 'python' || value === 'c';

function readItem(raw: unknown): SceneItem | undefined {
  if (!isRaw(raw) || !word(raw.name)) return;
  const { kind, name, marks, more } = raw;
  if (kind === 'value') return word(raw.text) ? { kind, name, text: raw.text, ...(raw.changed === true ? { changed: true } : {}) } : undefined;
  if (kind === 'cells') return list(raw.items, word, 100) && list(marks, index, 100) && count(more) ? { kind, name, items: raw.items, marks, more } : undefined;
  if (kind === 'chain') return list(raw.items, word, 100) && list(marks, index, 100) && word(raw.end) ? { kind, name, items: raw.items, marks, end: raw.end } : undefined;
  const pair = (value: unknown): value is [string, string] => Array.isArray(value) && value.length === 2 && value.every(word);
  if (kind === 'pairs') return list(raw.rows, pair, 100) && list(marks, index, 100) && count(more) ? { kind, name, rows: raw.rows, marks, more } : undefined;
  const row = (value: unknown): value is string[] => list(value, word, 40), spot = (value: unknown): value is [number, number] => Array.isArray(value) && value.length === 2 && value.every(index);
  if (kind === 'grid') return list(raw.rows, row, 40) && list(marks, spot, 1600) && typeof more === 'boolean' ? { kind, name, rows: raw.rows, marks, more } : undefined;
  const node = (value: unknown): value is { id: number; text: string; left?: number; right?: number; mark?: boolean } => isRaw(value) && index(value.id) && word(value.text)
    && (value.left === undefined || index(value.left)) && (value.right === undefined || index(value.right)) && (value.mark === undefined || typeof value.mark === 'boolean');
  if (kind === 'tree' && list(raw.nodes, node, 100) && (raw.root === undefined || index(raw.root)) && new Set(raw.nodes.map(item => item.id)).size === raw.nodes.length)
    return { kind, name, ...(raw.root === undefined ? {} : { root: raw.root }), nodes: raw.nodes.map(({ id, text, left, right, mark }) => ({ id, text, ...(left === undefined ? {} : { left }), ...(right === undefined ? {} : { right }), ...(mark ? { mark } : {}) })) };
}
function readScene(raw: unknown): Scene | undefined {
  if (!isRaw(raw) || JSON.stringify(raw).length > limits.scene || !isLanguage(raw.language) || !word(raw.file) || !count(raw.step) || !count(raw.total) || !count(raw.line) || !word(raw.text) || !count(raw.from)
    || !list(raw.code, (value): value is string => text(value, 5000), 40) || !list(raw.calls, word, 20) || !Array.isArray(raw.items) || (raw.output !== undefined && !text(raw.output, 5000))) return;
  const items = raw.items.map(readItem);
  if (items.length > 100 || items.some(item => !item)) return;
  const { language, file, step, total, line, from, code, calls, output } = raw as unknown as Scene;
  return { language, file, step, total, line, text: raw.text, from, code, calls, items: items as SceneItem[], ...(output === undefined ? {} : { output }) };
}
export const isImage = (value: unknown): value is string => text(value, limits.figure) && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(value);
/** 조각을 읽는다. strict이면 읽을 수 없는 획이 있을 때도 버린다. */
export function readBlock(raw: unknown, strict = false): Block | undefined {
  const block = readContent(raw), old = isRaw(raw) ? raw.ink : undefined;
  if (!block || old === undefined) return block;
  const ink = readInk(old);
  if (strict && (!ink || ink.length !== (old as unknown[]).length)) return;
  return ink?.length ? { ...block, ink } : block;
}
function readContent(raw: unknown): Block | undefined {
  if (!isRaw(raw) || !text(raw.id, 40) || !raw.id) return;
  const { id } = raw;
  if (raw.type === 'text') return text(raw.text, limits.text) ? { id, type: 'text', text: raw.text } : undefined;
  if (raw.type === 'code') return isLanguage(raw.language) && text(raw.name, limits.title) && text(raw.code, limits.code) && (raw.input === undefined || text(raw.input, limits.output)) && (raw.output === undefined || text(raw.output, limits.output))
    ? { id, type: 'code', language: raw.language, name: raw.name, code: raw.code, ...(raw.input === undefined ? {} : { input: raw.input as string }), ...(raw.output === undefined ? {} : { output: raw.output as string }) } : undefined;
  if (raw.type === 'sheet') return (raw.paper === 'lined' || raw.paper === 'grid' || raw.paper === 'plain') && sheetHeights.some(height => height === raw.height) ? { id, type: 'sheet', paper: raw.paper, height: raw.height as number } : undefined;
  if (!text(raw.caption, limits.caption)) return;
  if (raw.type === 'figure') return isImage(raw.image) ? { id, type: 'figure', image: raw.image, caption: raw.caption } : undefined;
  const scene = raw.type === 'scene' ? readScene(raw.scene) : undefined;
  return scene && { id, type: 'scene', scene, caption: raw.caption };
}
/** 저장소나 파일에서 읽은 교재. strict이면 손상된 곳이 하나라도 있을 때 버리고, 아니면 읽을 수 있는 조각만 살린다. */
export function readBook(raw: unknown, strict = false): Textbook | undefined {
  if (!isRaw(raw) || !text(raw.id, 60) || !/^[\w-]+$/.test(raw.id) || typeof raw.title !== 'string' || !count(raw.createdAt) || !count(raw.updatedAt) || !Array.isArray(raw.blocks)) return;
  const title = cleanTitle(raw.title), seen = new Set<string>();
  const blocks = raw.blocks.map(item => readBlock(item, strict)).filter((block): block is Block => !!block && !seen.has(block.id) && !!seen.add(block.id));
  if (!title || (strict && (title !== raw.title || blocks.length !== raw.blocks.length || blocks.length > limits.blocks))) return;
  return { id: raw.id, title, createdAt: raw.createdAt, updatedAt: raw.updatedAt, blocks: blocks.slice(0, limits.blocks) };
}
/** 백업의 교재. 하나라도 틀리면 복원을 멈춘다. */
export function readBooks(raw: unknown): Textbook[] {
  const books = Array.isArray(raw) ? raw.map(item => readBook(item, true)) : [undefined];
  if (books.some(book => !book) || new Set(books.map(book => book!.id)).size !== books.length) throw new Error('백업의 교재를 확인하세요.');
  return books as Textbook[];
}
