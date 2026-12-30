import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

export interface Segment { name: string; base: number; limit: number }
export interface Room { table: Segment[]; asks: [segment: number, offset: number][] }
/** 변위가 한계보다 작을 때만 기준 주소에 더한다. */
export const place = ({ base, limit }: Segment, offset: number): number | undefined => offset < limit ? base + offset : undefined;
export const firstRoom: Room = { table: [{ name: '코드', base: 1500, limit: 800 }, { name: '데이터', base: 4000, limit: 300 }, { name: '스택', base: 2800, limit: 500 }], asks: [[0, 620], [1, 300], [2, 45], [1, 120]] };
export function randomRoom(random: Random): Room {
  const starts = shuffled([1000, 2500, 4000, 5500], random), table = ['코드', '데이터', '스택'].map((name, i) => ({ name, base: starts[i] + between(random, 0, 5) * 100, limit: between(random, 3, 9) * 100 }));
  const over = between(random, 0, 3); return { table, asks: Array.from({ length: 4 }, (_, i): [number, number] => { const which = i < 3 ? i : between(random, 0, 2), { limit } = table[which]; return [which, i === over ? limit + between(random, 0, 1) * 50 : between(random, 1, limit / 10 - 1) * 10]; }) };
}
export function segmentSteps({ table, asks }: Room): WalkStep[] {
  return asks.flatMap(([which, offset], i): WalkStep[] => {
    const segment = table[which], address = place(segment, offset), now = `${i + 1}번째 · (${which}, ${offset})`;
    const check: WalkStep = { now, ask: `변위 ${josa(String(offset), '은', '는')} 한계 안인가요?`, ...listed(address === undefined ? '벗어남' : '안쪽', [['안쪽', '계속한다'], ['벗어남', '막고 알린다']]),
      told: address === undefined ? `한계가 ${segment.limit}이면 0부터 ${segment.limit - 1}까지만 쓸 수 있습니다. 운영체제가 막습니다.` : `${josa(String(offset), '은', '는')} 한계 ${segment.limit}보다 작습니다.`,
      why: () => `${segment.name} 세그먼트의 한계는 ${segment.limit}입니다. 변위는 0부터 세므로 ${josa(String(segment.limit), '과', '와')} 같으면 벗어납니다.` };
    if (address === undefined) return [check];
    return [check, { now, ask: '물리 주소는?', ...numbered(address, [offset, segment.base + segment.limit, segment.base, table[(which + 1) % table.length].base + offset]), told: `기준 ${segment.base} + 변위 ${offset} = ${address}입니다.`, why: () => `${segment.name} 세그먼트가 시작하는 곳에서 ${offset}칸 뒤입니다.` }];
  });
}
