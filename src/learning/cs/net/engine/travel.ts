import { between, type Random } from '../../random';
import { listed, numbered, type WalkStep } from '../../walk';

/** 내 컴퓨터에서 라우터 하나를 지나 서버까지 가는 패킷 */
export interface Trip { app: string; carry: 'TCP' | 'UDP'; port: number; me: string; near: string; far: string; server: string; ttl: number }
const apps = [['웹 문서 요청', 'TCP', 80], ['이름 묻기(DNS)', 'UDP', 53], ['메일 보내기(SMTP)', 'TCP', 25]] as const;
export const firstTrip: Trip = { app: '웹 문서 요청', carry: 'TCP', port: 80, me: '192.168.0.10', near: '192.168.0.1', far: '10.0.5.1', server: '10.0.5.20', ttl: 64 };
export function randomTrip(random: Random): Trip {
  const [app, carry, port] = apps[between(random, 0, 2)], a = between(random, 0, 9), b = between(random, 1, 9);
  return { app, carry, port, me: `192.168.${a}.${between(random, 10, 99)}`, near: `192.168.${a}.1`, far: `10.0.${b}.1`, server: `10.0.${b}.${between(random, 10, 99)}`, ttl: [64, 128][between(random, 0, 1)] };
}
export const macs = { me: 'AA', near: 'R1', far: 'R2', server: 'BB' } as const;
/** 걸음마다 패킷이 어디에 있고 어떤 머리말이 붙었는지 */
export interface Packet { place: 0 | 1 | 2; carry: boolean; ip: boolean; link?: readonly [from: string, to: string]; ttl: number }
export function packetAt(trip: Trip, at: number): Packet {
  const ttl = at > 5 ? trip.ttl - 1 : trip.ttl;
  return { place: at < 4 ? 0 : at < 7 ? 1 : 2, carry: at > 0, ip: at > 2, ttl, ...(at === 4 ? { link: [macs.me, macs.near] as const } : at === 7 ? { link: [macs.far, macs.server] as const } : {}) };
}
export function tripSteps(trip: Trip): WalkStep[] {
  const places: [string, string][] = [[trip.near, '라우터'], [trip.server, '서버'], [trip.me, '내 컴퓨터']], links: [string, string][] = [[macs.near, '라우터의 내 쪽'], [macs.far, '라우터의 서버 쪽'], [macs.server, '서버']];
  return [
    { now: '내 컴퓨터 · 전송 계층', ask: `${trip.app}에는 어떤 머리말을 붙일까요?`, ...listed(trip.carry, [['TCP', '잃으면 다시 보냄'], ['UDP', '한 번 보내고 끝']]), told: `${trip.carry} 머리말을 붙여 세그먼트로 만들었습니다.`, why: () => trip.carry === 'UDP' ? '짧은 물음 하나와 대답 하나로 끝나는 일입니다.' : '한 바이트도 잃으면 안 되는 일입니다.' },
    { now: '내 컴퓨터 · 전송 계층', ask: '도착지 포트 번호는?', ...numbered(trip.port, [25, 53, 80]), told: `${trip.port}번을 적었습니다. 서버에서 어느 프로그램에 줄지 가립니다.`, why: () => '웹은 80번, DNS는 53번, SMTP는 25번입니다.' },
    { now: '내 컴퓨터 · 네트워크 계층', ask: '도착지 IP 주소는?', ...listed(trip.server, places), told: 'IP 머리말을 붙여 패킷이 되었습니다. 이 주소는 끝까지 바뀌지 않습니다.', why: () => 'IP 주소는 마지막에 받을 컴퓨터를 가리킵니다.' },
    { now: '내 컴퓨터 · 데이터 링크 계층', ask: '도착지 MAC 주소는?', ...listed(macs.near, links), told: `서버가 다른 네트워크에 있으므로 먼저 라우터(${macs.near})로 보냅니다.`, why: pick => pick === 2 ? 'MAC 주소는 바로 옆 장비를 가리킵니다. 서버는 바로 옆에 있지 않습니다.' : '라우터에는 통신 카드가 둘 있습니다. 내 쪽에 있는 것을 고르세요.' },
    { now: '라우터 · 받은 뒤', ask: '길을 정하려면 무엇까지 떼어야 할까요?', ...listed('이더넷 머리말', ['이더넷 머리말', '이더넷과 IP 머리말', `이더넷, IP와 ${trip.carry} 머리말`]), told: '이더넷 머리말만 떼고 IP 주소를 읽었습니다.', why: () => '라우터는 3계층까지만 봅니다. IP 머리말은 읽기만 하고 그대로 둡니다.' },
    { now: '라우터 · 네트워크 계층', ask: `TTL ${trip.ttl}은 얼마가 될까요?`, ...numbered(trip.ttl - 1, [trip.ttl, trip.ttl + 1, 0]), told: `라우터를 하나 지나 ${trip.ttl - 1}이 되었습니다. 0이 되면 버립니다.`, why: () => '지날 수 있는 라우터의 수입니다. 하나를 지났습니다.' },
    { now: '라우터 · 데이터 링크 계층', ask: '새로 적을 도착지 MAC 주소는?', ...listed(macs.server, links), told: `이제 서버가 바로 옆에 있으므로 서버(${macs.server})로 보냅니다.`, why: () => '라우터에서 다음에 갈 곳을 보세요. 이제 서버와 같은 네트워크에 있습니다.' },
    { now: '서버 · 전송 계층', ask: '무엇을 보고 프로그램에 넘겨줄까요?', ...listed('포트 번호', ['MAC 주소', 'IP 주소', '포트 번호']), told: `${trip.port}번을 기다리던 프로그램에 자료를 넘겼습니다.`, why: () => 'MAC과 IP 주소는 이 컴퓨터까지 오는 데 썼습니다.' },
  ];
}
