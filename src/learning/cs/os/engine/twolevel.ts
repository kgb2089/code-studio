import { between, shuffled, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 10진수 자리로 나눈 연습용 2단계 페이지 테이블. 천의 자리는 바깥, 백의 자리는 안쪽, 나머지 두 자리는 변위다. */
export interface Tables { /** 바깥 칸마다 안쪽 테이블. 없으면 null */ outer: ((number | null)[] | null)[]; asks: number[] }
export interface Found { outer: number; inner: number; offset: number; /** 안쪽 테이블이 없으면 undefined, 페이지가 메모리에 없으면 null */ frame: number | null | undefined; address?: number; /** 메모리를 본 횟수 */ looks: number }
export function walkTables({ outer: tables }: Pick<Tables, 'outer'>, logical: number): Found {
  const outer = Math.floor(logical / 1000), inner = Math.floor(logical / 100) % 10, offset = logical % 100, table = tables[outer] ?? undefined, frame = table ? table[inner] ?? null : undefined;
  return { outer, inner, offset, frame, ...(typeof frame === 'number' ? { address: frame * 100 + offset } : {}), looks: table ? typeof frame === 'number' ? 3 : 2 : 1 };
}
export const firstTables: Tables = { outer: [[12, 5, null, 7], null, [9, null, 20, 3], null], asks: [136, 2247, 1305, 2168] };
export function randomTables(random: Random): Tables {
  const frames = shuffled(Array.from({ length: 24 }, (_, i) => i + 2), random), full = shuffled([0, 1, 2, 3], random).slice(0, 2), outer = [0, 1, 2, 3].map(i => { if (!full.includes(i)) return null; const table: (number | null)[] = frames.splice(0, 4); table[between(random, 0, 3)] = null; return table; });
  const spots = (want: (frame: number | null) => boolean) => shuffled(full.flatMap(o => outer[o]!.flatMap((frame, i) => want(frame) ? [o * 1000 + i * 100] : [])), random), off = () => between(random, 11, 98), empty = outer.findIndex(table => !table);
  return { outer, asks: shuffled([...spots(frame => frame !== null).slice(0, 2), spots(frame => frame === null)[0], empty * 1000 + between(random, 0, 3) * 100].map(at => at + off()), random) };
}
const cell = (at: number) => `${at}번 칸`;
export function tableSteps(tables: Tables): WalkStep[] {
  return tables.asks.flatMap((logical, i): WalkStep[] => {
    const { outer, inner, offset, frame, address } = walkTables(tables, logical), now = `${i + 1}번째 · 주소 ${logical.toLocaleString('en')}`;
    const steps: WalkStep[] = [{ now, ask: '바깥 테이블에서 볼 칸은?', ...listed(cell(outer), [0, 1, 2, 3].map(cell)), told: `천의 자리가 ${outer}이므로 바깥 ${cell(outer)}입니다.`, why: () => '바깥 테이블의 칸 하나는 주소 1,000개를 맡습니다. 천의 자리를 보세요.' },
      { now, ask: '그다음에 볼 곳은?', ...listed(frame === undefined ? '볼 곳이 없다' : `안쪽 ${cell(inner)}`, [...[0, 1, 2, 3].map(at => `안쪽 ${cell(at)}`), '볼 곳이 없다']), told: frame === undefined ? '바깥 칸이 비어 있어 안쪽 테이블이 없습니다. 쓰지 않는 범위라 테이블도 만들지 않았습니다.' : `백의 자리가 ${inner}이므로 안쪽 ${cell(inner)}입니다.`, why: () => frame === undefined ? '바깥 테이블의 그 칸에 무엇이 적혀 있는지 보세요.' : '안쪽 테이블의 칸 하나는 페이지 하나, 주소 100개를 맡습니다. 백의 자리를 보세요.' }];
    if (frame === undefined) return steps;
    const miss = '페이지 부재', choice = address === undefined ? numbered(inner * 100 + offset, [outer * 100 + offset, logical]) : numbered(address, [inner * 100 + offset, frame! + offset, logical]);
    return [...steps, { now, ask: '물리 주소는?', options: [...choice.options, { label: miss }], right: address === undefined ? choice.options.length : choice.right, told: address === undefined ? '안쪽 칸에 프레임이 없습니다. 페이지 부재입니다.' : `프레임 ${frame} × 100 + 변위 ${offset} = ${address.toLocaleString('en')}입니다. 메모리를 모두 세 번 보았습니다.`, why: () => address === undefined ? '안쪽 테이블의 그 칸에 프레임 번호가 있는지 보세요.' : `안쪽 칸에 적힌 프레임은 ${frame}번이고 프레임 하나는 100칸입니다.` }];
  });
}
