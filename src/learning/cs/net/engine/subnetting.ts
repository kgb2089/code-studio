import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

export interface Host { head: string; last: number; prefix: number; other: number }
export const toNumber = (address: string) => address.split('.').reduce((sum, part) => sum * 256 + Number(part), 0);
export const toAddress = (value: number) => [24, 16, 8, 0].map(shift => Math.floor(value / 2 ** shift) % 256).join('.');
/** 네트워크 주소, 브로드캐스트 주소, 마스크와 줄 수 있는 주소의 수 */
export function subnet(address: string, prefix: number) {
  const size = 2 ** (32 - prefix), start = Math.floor(toNumber(address) / size) * size;
  return { size, network: toAddress(start), broadcast: toAddress(start + size - 1), mask: toAddress(2 ** 32 - size), hosts: size - 2 };
}
export const sameNet = (a: string, b: string, prefix: number) => subnet(a, prefix).network === subnet(b, prefix).network;
export const firstHost: Host = { head: '192.168.10', last: 77, prefix: 26, other: 130 };
export function randomHost(random: Random): Host {
  const prefix = between(random, 25, 29), size = 2 ** (32 - prefix), block = between(random, 0, 256 / size - 1), last = block * size + between(random, 1, size - 2), near = random() < 0.5;
  let other = near ? block * size + between(random, 1, size - 2) : (last + size + between(random, 0, 3)) % 256;
  if (other === last) other = last + (last < (block + 1) * size - 2 ? 1 : -1);
  return { head: `192.168.${between(random, 0, 40)}`, last, prefix, other };
}
const tail = (address: string) => Number(address.split('.')[3]);
export function subnetSteps({ head, last, prefix, other }: Host): WalkStep[] {
  const { size, network, broadcast, mask, hosts } = subnet(`${head}.${last}`, prefix), bits = 32 - prefix, start = tail(network), end = tail(broadcast), same = sameNet(`${head}.${last}`, `${head}.${other}`, prefix), now = `${head}.${last}/${prefix}`;
  return [
    { now, ask: '호스트 부분은 몇 비트일까요?', ...numbered(bits, [bits + 1, bits - 1, bits + 2], '비트'), told: `32 − ${prefix} = ${bits}비트입니다.`, why: () => `IPv4 주소는 32비트이고 앞의 ${prefix}비트가 네트워크입니다.` },
    { now, ask: '한 덩어리의 크기는?', ...numbered(size, [size / 2, size * 2, bits * 2]), told: `2의 ${bits}제곱이므로 ${size}입니다. 0부터 ${size}마다 새 네트워크가 시작합니다.`, why: () => `${bits}비트로 나타낼 수 있는 가짓수입니다.` },
    { now, ask: '서브넷 마스크의 마지막 수는?', ...numbered(tail(mask), [size, 255 - size, 128 + size]), told: `256 − ${size} = ${tail(mask)}이므로 마스크는 ${mask}입니다.`, why: () => '256에서 덩어리의 크기를 빼세요.' },
    { now, ask: '네트워크 주소의 마지막 수는?', ...numbered(start, [start + size, Math.max(0, start - size), last, last - 1]), told: `${last}가 든 덩어리는 ${start}에서 시작합니다. 네트워크 주소는 ${network}입니다.`, why: () => `${size}의 배수 가운데 ${last}보다 크지 않은 가장 큰 수입니다.` },
    { now, ask: '브로드캐스트 주소의 마지막 수는?', ...numbered(end, [end + 1, end - 1, 255, start + 1].filter(value => value < 256)), told: `다음 덩어리의 바로 앞이므로 ${broadcast}입니다.`, why: () => `${start}에 ${size}를 더하면 다음 덩어리입니다. 그 바로 앞이 이 덩어리의 끝입니다.` },
    { now, ask: '컴퓨터에 줄 수 있는 주소는 몇 개일까요?', ...numbered(hosts, [size, size - 1, size + 2], '개'), told: `네트워크 주소와 브로드캐스트 주소를 빼면 ${hosts}개입니다.`, why: () => '덩어리의 맨 앞과 맨 뒤는 컴퓨터에 주지 않습니다.' },
    { now, ask: `${head}.${other}와 같은 네트워크일까요?`, ...listed(same ? '같은 네트워크' : '다른 네트워크', [['같은 네트워크', '바로 보냄'], ['다른 네트워크', '라우터로 보냄']]), told: `${other}는 ${start} ~ ${end}에 ${same ? '듭니다' : '들지 않습니다'}.`, why: () => `${start} ~ ${end}에 드는지 보세요.` },
  ];
}
