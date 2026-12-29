import type { Language } from '../../types/ide';
import type { CodingProblem, Level } from '../problemBank';
import type { Row } from '../hiddenCases';
import type { ProblemGuide } from '../problemHints';
import type { AnswerPart } from '../modelAnswers';
import type { Shape } from '../problemSolve';

/** 수이거나, 첫 줄에 있는 다른 값의 이름 */
type Bound = number | string;
type Range = readonly [low: number, high: number];

interface Value {
  what: string;
  low: number;
  high: Bound;
  /** 작은 입력을 만들 때의 범위 */
  small?: Range;
}
export interface Head extends Value { name: string; low: number }
export interface List {
  name: string;
  /** 개수를 담은 첫 줄의 이름 */
  count: string;
  what: string;
  low?: number;
  high?: Bound;
  small?: Range;
  /** 줄마다 여러 값이 있을 때 열마다 적는다. */
  cols?: readonly Value[];
  /** 표일 때 열 수를 담은 첫 줄의 이름. 모든 칸의 범위가 같다. */
  width?: string;
  order?: '작은 순서' | '서로 다름';
}
/** 입력의 모양 하나로 입력 설명, 시작 코드, 형식 확인과 작은 입력을 모두 만든다. */
export interface InputSpec {
  texts?: readonly { name: string; what: string; max: number; chars: string; pool: string; /** 쓰는 글자의 이름 */ of: string }[];
  head?: readonly Head[];
  lists?: readonly List[];
  /** 범위 말고도 지켜야 하는 약속. 입력 설명에 적고, check로 확인하고, fix로 작은 입력을 맞춘다. */
  extra?: { note?: string; check?(values: Values): boolean; fix?(values: Values, random: Random): void };
}
export interface Values { texts: string[]; head: Record<string, number>; lists: Record<string, number[][]> }
export interface Random { int(low: number, high: number): number; chance(p: number): boolean; size: number }

const shown = (value: Bound) => typeof value === 'string' ? value.toUpperCase() : value.toLocaleString('en-US').replace('-', '−');
const josa = (word: string, [closed, open]: readonly [string, string]) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const ends = code >= 0 && code < 11172 ? code % 28 > 0 : /[136780LMNR]$/i.test(word);
  return word + (ends ? closed : open);
};
const maxOf = (spec: InputSpec, name: string): number => {
  const high = spec.head!.find(item => item.name === name)!.high;
  return typeof high === 'number' ? high : maxOf(spec, high);
};

export function inputText(spec: InputSpec): string {
  const lines: string[] = [], rules: string[] = [], orders: string[] = [];
  const words = (spec.texts ?? []).map(({ what, max, of }) => ` ${josa(what, ['은', '는'])} 길이가 1~${shown(max)}이고 ${of}로만 이루어집니다.`);
  for (const text of spec.texts ?? []) lines.push(text.what);
  if (spec.head?.length) lines.push(spec.head.map(item => item.what + ' ' + item.name.toUpperCase()).join(', '));
  for (const { name, low, high } of spec.head ?? []) rules.push(`${shown(low)} ≤ ${name.toUpperCase()} ≤ ${shown(high)}`);
  for (const { what, count, cols, width, low, high, order } of spec.lists ?? []) {
    lines.push(width ? `줄마다 ${what} ${width.toUpperCase()}개` : cols ? `줄마다 ${cols.map(col => col.what).join(', ')}` : `${what} ${count.toUpperCase()}개`);
    for (const item of cols ?? [{ what, low, high }]) rules.push(`${josa(item.what, ['은', '는'])} ${shown(item.low!)}~${shown(item.high!)}의 정수`);
    if (order) orders.push(` ${josa(what, ['은', '는'])} ${order === '작은 순서' ? '작은 것부터 주어집니다.' : '모두 다릅니다.'}`);
  }
  const place = (i: number) => {
    const at = i - (spec.texts?.length ?? 0) - (spec.head?.length ? 1 : 0), list = at < 0 ? undefined : spec.lists![at];
    return list?.cols || list?.width ? `다음 ${list.count.toUpperCase()}` : i ? '다음 줄에 ' : '첫 줄에 ';
  };
  const said = lines.map((line, i) => place(i) + (/^다음 \w+$/.test(place(i)) ? line.replace('줄마다', '줄에') : line)).join(', ');
  return `${josa(said, ['이', '가'])} 주어집니다.${words.join('')}${rules.length ? ` ${rules.join(', ')}입니다.` : ''}${orders.join('')}${spec.extra?.note ? ' ' + spec.extra.note : ''}`;
}

export const shapeOf = (spec: InputSpec, output: Shape['output']): Shape => ({
  head: (spec.head ?? []).map(item => item.name), output,
  ...(spec.texts ? { texts: spec.texts.map(({ name, max }) => ({ name, max })) } : {}),
  parts: (spec.lists ?? []).map(({ name, count, cols, width }) => ({ name, count, max: maxOf(spec, count), ...(width ? { cols: width, maxCols: maxOf(spec, width) } : {}),
    ...(cols ? { cols: cols.length, label: cols.map(col => col.what).join(', ') } : {}) })),
});

/** 형식이 어긋나면 undefined다. */
export function parseInput(spec: InputSpec, input: string): Values | undefined {
  const rows = input.split('\n'), values: Values = { texts: [], head: {}, lists: {} };
  const numbers = (count: number) => {
    const row = rows.shift()?.split(' ') ?? [];
    return row.length === count && row.every(token => /^-?\d+$/.test(token)) ? row.map(Number) : undefined;
  };
  const bound = (high: Bound) => typeof high === 'number' ? high : values.head[high];
  const within = (value: number, { low, high }: { low?: number; high?: Bound }) => value >= low! && value <= bound(high!);
  for (const { chars, max } of spec.texts ?? []) {
    const row = rows.shift() ?? '';
    if (row.length > max || !new RegExp(`^[${chars}]+$`).test(row)) return;
    values.texts.push(row);
  }
  if (spec.head?.length) {
    const row = numbers(spec.head.length);
    if (!row) return;
    spec.head.forEach((item, i) => { values.head[item.name] = row[i]; });
    if (!spec.head.every((item, i) => within(row[i], item))) return;
  }
  for (const list of spec.lists ?? []) {
    const count = values.head[list.count], found: number[][] = [];
    if (list.cols || list.width) for (let i = 0; i < count; i++) {
      const row = numbers(list.cols?.length ?? values.head[list.width!]);
      if (!row || !row.every((value, j) => within(value, list.cols?.[j] ?? list))) return;
      found.push(row);
    } else {
      const row = numbers(count);
      if (!row || !row.every(value => within(value, list))) return;
      if (list.order === '작은 순서' && row.some((value, i) => i > 0 && row[i - 1] > value)) return;
      if (list.order === '서로 다름' && new Set(row).size !== row.length) return;
      found.push(row);
    }
    values.lists[list.name] = found;
  }
  return !rows.length && (spec.extra?.check?.(values) ?? true) ? values : undefined;
}
export const joinInput = (spec: InputSpec, { texts, head, lists }: Values) => [
  ...texts, ...(spec.head?.length ? [spec.head.map(item => head[item.name]).join(' ')] : []),
  ...(spec.lists ?? []).flatMap(list => lists[list.name].map(row => row.join(' ')))].join('\n');

export function randomInput(spec: InputSpec, random: Random): string {
  const { int, size } = random, values: Values = { texts: [], head: {}, lists: {} };
  for (const { pool } of spec.texts ?? []) values.texts.push(Array.from({ length: int(1, size) }, () => pool[int(0, pool.length - 1)]).join(''));
  const counts = new Set((spec.lists ?? []).flatMap(list => [list.count, list.width]));
  for (const { name, low, high, small } of spec.head ?? []) {
    const top = typeof high === 'number' ? high : values.head[high];
    values.head[name] = small ? int(Math.max(low, small[0]), Math.min(top, small[1])) : int(low, Math.min(top, Math.max(low, counts.has(name) || typeof high === 'string' ? size : low + size)));
  }
  for (const { name, count, cols, width, low, high, small, order } of spec.lists ?? []) {
    const n = values.head[count];
    const pick = (item: { low?: number; high?: Bound; small?: Range }) => {
      const top = typeof item.high === 'number' ? item.high : values.head[item.high!];
      return item.small ? int(Math.max(item.low!, item.small[0]), Math.min(top, item.small[1])) : int(item.low!, Math.min(top, item.low! + 9));
    };
    if (width) { values.lists[name] = Array.from({ length: n }, () => Array.from({ length: values.head[width] }, () => pick({ low, high, small }))); continue; }
    if (cols) { values.lists[name] = Array.from({ length: n }, () => cols.map(pick)); continue; }
    const row: number[] = [];
    while (row.length < n) { const value = pick({ low, high, small }); if (order !== '서로 다름' || !row.includes(value)) row.push(value); }
    values.lists[name] = [order === '작은 순서' ? row.sort((a, b) => a - b) : row];
  }
  spec.extra?.fix?.(values, random);
  return joinInput(spec, values);
}

export interface ProblemPack {
  spec: InputSpec;
  shape: Shape;
  hidden: readonly Row[];
  guide: ProblemGuide;
  answers: Record<Language, AnswerPart>;
}
export interface Draft extends Pick<CodingProblem, 'title' | 'tags' | 'statement' | 'output'> {
  id: string;
  level: Level;
  spec: InputSpec;
  /** 답의 모양 · 값 하나, 한 줄, 여러 줄 */
  shape: Shape['output'];
  samples: readonly (readonly [input: string, output: string])[];
  hidden: readonly Row[];
  guide: ProblemGuide;
  python: string | AnswerPart;
  c: string | AnswerPart;
  js: string | AnswerPart;
}
const part = (value: string | AnswerPart) => typeof value === 'string' ? { body: value } : value;

export const topicSet = (topicId: string, concept: string, drafts: readonly Draft[]): CodingProblem[] =>
  drafts.map(({ id, title, level, tags, statement, output, samples, spec, shape, hidden, guide, python, c, js }) => ({
    id, title, level, concept, topicId, tags, statement, input: inputText(spec), output,
    samples: samples.map(([input, answer]) => ({ input, output: answer })),
    pack: { spec, shape: shapeOf(spec, shape), hidden, guide, answers: { python: part(python), c: part(c), javascript: part(js) } },
  }));

/** 큰 숨겨진 입력을 만들 때 쓴다. */
export const repeat = (n: number, value: (i: number) => string | number, gap = ' ') => Array.from({ length: n }, (_, i) => value(i)).join(gap);
/** 두 언어의 코드에 역슬래시를 그대로 적는다. */
export const raw = String.raw;
