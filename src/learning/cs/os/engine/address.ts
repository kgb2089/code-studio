import { josa } from '../../josa';
import { between, shuffled, type Random } from '../../random';
import type { WalkStep } from '../../walk';

export interface Memory { size: number; /** 페이지마다 들어 있는 프레임. 메모리에 없으면 null */ table: (number | null)[]; asks: number[] }
export interface Place { page: number; offset: number; frame: number | null; address?: number }
export function translate({ size, table }: Pick<Memory, 'size' | 'table'>, logical: number): Place {
  const page = Math.floor(logical / size), offset = logical % size, frame = table[page] ?? null;
  return { page, offset, frame, ...(frame === null ? {} : { address: frame * size + offset }) };
}
export const firstMemory: Memory = { size: 100, table: [3, 0, null, 5], asks: [142, 37, 250, 308] };
export function randomMemory(random: Random): Memory {
  const size = [100, 128, 256, 512][between(random, 0, 3)], frames = shuffled([0, 1, 2, 3, 4, 5, 6, 7], random).slice(0, 4), missing = between(random, 0, 3);
  const table = frames.map((frame, page) => page === missing ? null : frame);
  return { size, table, asks: shuffled([0, 1, 2, 3], random).map(page => page * size + between(random, 5, size - 5)) };
}
const near = (right: number, others: number[]) => { const list = [right]; for (const each of others) if (each >= 0 && !list.includes(each) && list.length < 4) list.push(each); return list.sort((a, b) => a - b); };
export function addressSteps(memory: Memory): WalkStep[] {
  const { size, table } = memory;
  return memory.asks.flatMap((logical, i): WalkStep[] => {
    const { page, offset, frame, address } = translate(memory, logical), now = `${i + 1}번째 주소 · ${logical}`, pages = table.map((_, each) => each);
    const offsets = near(offset, [logical, size - offset, offset + 1, page * size]), fault = '메모리에 없음';
    const places = address === undefined ? near(page * size + offset, [offset, logical + size, logical]) : near(address, [logical, page * size + offset, frame! * size, frame! + offset, address + size]);
    const last = [...places.map(String), fault];
    return [
      { now, ask: '몇 번 페이지인가요?', options: pages.map(each => ({ label: `${each}번`, note: `${each * size}~${(each + 1) * size - 1}` })), right: page, told: `${logical} ÷ ${size}의 몫은 ${page}입니다.`, why: () => `페이지 하나는 ${size}칸입니다. ${josa(String(logical), '을', '를')} ${josa(String(size), '으로', '로')} 나눈 몫을 구하세요.` },
      { now, ask: '페이지 안에서 몇 번째 자리인가요?', options: offsets.map(each => ({ label: String(each) })), right: offsets.indexOf(offset), told: `${logical} ÷ ${size}의 나머지는 ${offset}입니다.`, why: () => `${page}번 페이지는 ${page * size}에서 시작합니다. 거기서 얼마나 떨어져 있는지 보세요.` },
      { now, ask: '물리 주소는?', options: last.map(label => ({ label })), right: address === undefined ? last.length - 1 : last.indexOf(String(address)),
        told: address === undefined ? `${page}번 페이지는 메모리에 없습니다. 페이지 부재가 일어나 디스크에서 가져옵니다.` : `${frame}번 프레임의 시작 ${frame! * size}에 ${josa(String(offset), '을', '를')} 더해 ${address}입니다.`,
        why: () => address === undefined ? `페이지 테이블에서 ${page}번 줄을 보세요.` : `페이지 테이블에서 ${page}번의 프레임을 찾고, 프레임 번호 × ${size}에 ${josa(String(offset), '을', '를')} 더하세요.` },
    ];
  });
}
