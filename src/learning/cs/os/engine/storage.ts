import { between, shuffled, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

/** 파일 할당 표(FAT). 칸마다 다음 블록의 번호, 끝이면 -1, 비었으면 null */
export interface Chain { fat: (number | null)[]; files: { name: string; start: number }[] }
export function follow(fat: Chain['fat'], start: number): number[] { const path = [start]; for (let next = fat[start]; next !== null && next !== undefined && next >= 0; next = fat[next]) path.push(next); return path; }
const chain = (paths: readonly number[][]): Chain => { const fat: (number | null)[] = Array(12).fill(null); for (const path of paths) path.forEach((block, i) => { fat[block] = path[i + 1] ?? -1; }); return { fat, files: paths.map((path, i) => ({ name: '가나'[i], start: path[0] })) }; };
export const firstChain = chain([[4, 9, 2, 7], [10, 3, 5]]);
export function randomChain(random: Random): Chain { const blocks = shuffled(Array.from({ length: 12 }, (_, i) => i), random), first = between(random, 3, 4); return chain([blocks.slice(0, first), blocks.slice(first, first + 3)]); }
export function chainSteps({ fat, files }: Chain): WalkStep[] {
  return files.flatMap(({ name, start }) => follow(fat, start).map((block, i, path): WalkStep => {
    const next = path[i + 1], label = (at: number) => `${at}번 블록`, end = '파일의 끝', near = [start, ...fat.flatMap((value, at) => value !== null && at !== block ? [at] : [])].filter(at => at !== next).slice(0, 3), all = [...new Set([...(next === undefined ? [] : [next]), ...near])].sort((a, b) => a - b);
    return { now: `파일 ${name} · ${i + 1}번째 블록`, ask: `${label(block)} 다음에 읽을 곳은?`, ...listed(next === undefined ? end : label(next), [...all.map(label), end]), told: next === undefined ? `표의 ${block}번 칸이 끝입니다. 파일 ${name}의 블록은 ${path.join(' → ')}입니다.` : `표의 ${block}번 칸에 ${next}번이 적혀 있습니다.`, why: () => `표에서 ${block}번 칸에 적힌 것을 보세요.` };
  }));
}

/** 비트맵으로 이어진 빈 블록을 찾는다. 1은 쓰는 블록이다. */
export type Wish = { do: 'save'; name: string; size: number } | { do: 'erase'; from: number; size: number };
export interface Bitmap { bits: number[]; wishes: Wish[] }
/** 앞에서부터 보아 처음으로 넉넉한 자리. 없으면 -1 */
export const firstFit = (bits: readonly number[], size: number) => bits.findIndex((_, at) => at + size <= bits.length && bits.slice(at, at + size).every(bit => !bit));
export function carry(bits: readonly number[], wish: Wish): number[] { const at = wish.do === 'erase' ? wish.from : firstFit(bits, wish.size), value = wish.do === 'erase' ? 0 : 1; return at < 0 ? [...bits] : bits.map((bit, i) => i >= at && i < at + wish.size ? value : bit); }
export const bitmaps = ({ bits, wishes }: Bitmap) => wishes.reduce<number[][]>((all, wish) => [...all, carry(all.at(-1)!, wish)], [bits]);
export const firstBitmap: Bitmap = { bits: [1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1], wishes: [{ do: 'save', name: '가', size: 3 }, { do: 'save', name: '나', size: 2 }, { do: 'save', name: '다', size: 3 }, { do: 'erase', from: 9, size: 2 }, { do: 'save', name: '다', size: 3 }] };
/** 빈 블록의 수는 넉넉한데 이어진 자리가 없는 때가 한 번은 나온다. */
export function randomBitmap(random: Random): Bitmap {
  for (;;) {
    const bits = Array.from({ length: 16 }, () => Number(random() < 0.45)), size = between(random, 3, 4), from = between(random, 2, 12), wishes: Wish[] = [{ do: 'save', name: '가', size: between(random, 2, 3) }, { do: 'save', name: '나', size: 2 }, { do: 'save', name: '다', size }, { do: 'erase', from, size: 2 }, { do: 'save', name: '다', size }], all = bitmaps({ bits, wishes });
    if (firstFit(all[0], (wishes[0] as { size: number }).size) >= 0 && firstFit(all[1], 2) >= 0 && firstFit(all[2], size) < 0 && all[2].filter(bit => !bit).length >= size && all[3].slice(from, from + 2).every(Boolean) && firstFit(all[4], size) >= 0) return { bits, wishes };
  }
}
export function bitmapSteps(map: Bitmap): WalkStep[] {
  const all = bitmaps(map), none = '들어갈 곳이 없다';
  return map.wishes.flatMap((wish, i): WalkStep[] => {
    if (wish.do === 'erase') return [];
    const bits = all[i], at = firstFit(bits, wish.size), free = bits.flatMap((bit, k) => !bit && (k === 0 || bits[k - 1]) ? [k] : []), others = free.filter(k => k !== at).slice(0, 3), before = map.wishes[i - 1], label = (k: number) => `${k}번부터`, count = bits.filter(bit => !bit).length;
    return [{ now: `${before?.do === 'erase' ? `${before.from}번부터 ${before.size}블록을 지운 뒤 · ` : ''}파일 ${wish.name} ${wish.size}블록`, ask: '이어진 자리에 넣는다면 어디부터일까요?', ...listed(at < 0 ? none : label(at), [...[...others, ...(at < 0 ? [] : [at])].sort((a, b) => a - b).map(label), none]),
      told: at < 0 ? `빈 블록은 ${count}개지만 ${wish.size}개가 이어진 곳이 없습니다. 외부 단편화입니다.` : `${at}번부터 0이 ${wish.size}개 이어집니다. 그 자리를 1로 바꿉니다.`,
      why: () => at < 0 ? `0이 ${wish.size}개 이어지는 곳이 있는지 처음부터 끝까지 보세요.` : `앞에서부터 보아 0이 처음으로 ${wish.size}개 이어지는 곳을 찾으세요.` }];
  });
}

/** 디스크 네 개로 만든 RAID 5. 줄마다 패리티를 두는 디스크가 다르다. */
export interface Raid { /** 줄마다 디스크 네 개의 4비트 값 */ rows: number[][]; dead: number }
export const parityAt = (row: number) => 3 - row % 4;
export const restore = (row: readonly number[], dead: number) => row.reduce((sum, value, i) => i === dead ? sum : sum ^ value, 0);
const stripe = (data: readonly number[], row: number) => { const list = [...data]; list.splice(parityAt(row), 0, data[0] ^ data[1] ^ data[2]); return list; };
export const firstRaid: Raid = { rows: [[10, 6, 13], [3, 9, 5], [12, 7, 1]].map(stripe), dead: 2 };
export const randomRaid = (random: Random): Raid => ({ rows: [0, 1, 2].map(row => stripe([0, 1, 2].map(() => between(random, 1, 14)), row)), dead: between(random, 0, 3) });
export const fourBits = (value: number) => value.toString(2).padStart(4, '0');
export function raidSteps({ rows, dead }: Raid): WalkStep[] {
  return rows.map((row, i) => {
    const right = restore(row, dead), rest = row.filter((_, at) => at !== dead), wrong = [right ^ 1, right ^ 8, right ^ 6, rest[0] | rest[1] | rest[2], right ^ 15].filter(value => value !== right), values = [...new Set([right, ...wrong])].slice(0, 4).sort((a, b) => a - b), part = parityAt(i) === dead ? '패리티' : '자료';
    return { now: `${i + 1}번째 줄 · ${part} 블록이 사라짐`, ask: '사라진 블록의 값은?', ...listed(fourBits(right), values.map(fourBits)), told: `${rest.map(fourBits).join(' ⊕ ')} = ${fourBits(right)}입니다.${part === '패리티' ? ' 패리티도 같은 방법으로 다시 만듭니다.' : ''}`, why: () => '자리마다 세로로 보세요. 남은 세 값에서 1의 수가 홀수면 1, 짝수면 0입니다.' };
  });
}
