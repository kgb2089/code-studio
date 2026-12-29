import { between, type Random } from '../../random';
import { listed, type WalkStep } from '../../walk';

export type Trip = 'first' | 'again';
export interface Site { name: string; top: string; domain: string; ip: string; page: string; result: 200 | 301 | 404 | 500; changed: boolean }
export const firstSite: Site = { name: 'www.example.com', top: 'com', domain: 'example.com', ip: '10.0.5.20', page: '/index.html', result: 200, changed: false };
export function randomSite(random: Random): Site {
  const top = ['com', 'org', 'net'][between(random, 0, 2)], domain = ['example', 'school', 'library'][between(random, 0, 2)] + '.' + top;
  return { name: 'www.' + domain, top, domain, ip: `10.0.${between(random, 1, 9)}.${between(random, 10, 99)}`, page: ['/index.html', '/news.html', '/map.html'][between(random, 0, 2)], result: ([200, 200, 301, 404, 500] as const)[between(random, 0, 4)], changed: random() < 0.5 };
}
export const people = ['브라우저', '로컬 DNS', '루트 서버', '최상위 서버', '권한 있는 서버', '웹 서버'] as const;
const statuses: [string, string][] = [['200', '여기 있습니다'], ['301', '다른 주소로 옮겼습니다'], ['404', '그런 문서가 없습니다'], ['500', '서버 안에서 오류가 났습니다']];
const cause: Record<Site['result'], string> = { 200: '문서가 제자리에 있고', 301: '문서의 주소가 바뀌었고', 404: '그 문서가 없고', 500: '서버의 프로그램이 멈추었고' };
const eul = (name: string) => name + (name.endsWith('org') ? '를' : '을');
/** 두 곳 사이를 오간 한 번. at걸음을 지나면 보인다. */
export interface Talk { from: number; to: number; say: string; at: number }
export function visit(site: Site, trip: Trip): { steps: WalkStep[]; talks: Talk[]; trips: number } {
  if (trip === 'first') return { trips: 6, talks: [
    { from: 0, to: 1, say: `${site.name}의 IP 주소는?`, at: 1 }, { from: 1, to: 2, say: `${site.name}의 주소는?`, at: 2 }, { from: 2, to: 1, say: `${eul(site.top)} 맡은 서버에 물으세요`, at: 3 }, { from: 1, to: 3, say: `${site.name}의 주소는?`, at: 3 }, { from: 3, to: 1, say: `${eul(site.domain)} 맡은 서버에 물으세요`, at: 4 },
    { from: 1, to: 4, say: `${site.name}의 주소는?`, at: 4 }, { from: 4, to: 1, say: `${site.ip}입니다`, at: 5 }, { from: 1, to: 0, say: `${site.ip}입니다`, at: 5 }, { from: 0, to: 5, say: 'TCP 연결', at: 6 }, { from: 0, to: 5, say: `GET ${site.page}`, at: 7 }, { from: 5, to: 0, say: `${site.result}`, at: 8 }], steps: [
    { now: '주소를 입력했습니다', ask: `브라우저는 ${site.name}의 IP 주소를 누구에게 물을까요?`, ...listed('로컬 DNS 서버', ['로컬 DNS 서버', '루트 서버', '웹 서버']), told: '가까운 로컬 DNS 서버에 끝까지 찾아 달라고 맡깁니다. 재귀 질의입니다.', why: pick => pick === 2 ? '웹 서버의 주소를 아직 모릅니다.' : '내 컴퓨터는 가까운 서버 하나에만 묻습니다.' },
    { now: '로컬 DNS의 캐시가 비어 있습니다', ask: '로컬 DNS 서버는 누구에게 먼저 물을까요?', ...listed('루트 서버', ['루트 서버', `${eul(site.top)} 맡은 서버`, `${eul(site.domain)} 맡은 서버`]), told: '어디에 물을지 모를 때는 맨 위의 루트 서버에서 시작합니다.', why: () => '나머지 서버의 주소는 아직 모릅니다. 맨 위에서부터 안내받아야 합니다.' },
    { now: '루트 서버에 물었습니다', ask: '루트 서버는 무엇을 알려 줄까요?', ...listed(`${eul(site.top)} 맡은 서버의 주소`, [`${site.name}의 IP 주소`, `${eul(site.top)} 맡은 서버의 주소`, `${eul(site.domain)} 맡은 서버의 주소`]), told: `루트 서버는 ${site.top}처럼 맨 뒤의 이름만 맡습니다.`, why: () => '이름의 맨 뒤부터 하나씩 나누어 맡습니다.' },
    { now: `${eul(site.top)} 맡은 서버에 물었습니다`, ask: '이 서버는 무엇을 알려 줄까요?', ...listed(`${eul(site.domain)} 맡은 서버의 주소`, [`${site.name}의 IP 주소`, '루트 서버의 주소', `${eul(site.domain)} 맡은 서버의 주소`]), told: `${site.domain}의 안쪽은 그 서버가 스스로 맡습니다.`, why: () => `최상위 서버는 ${eul(site.domain)} 누가 맡는지만 압니다.` },
    { now: `${eul(site.domain)} 맡은 서버에 물었습니다`, ask: '이 서버는 무엇을 알려 줄까요?', ...listed(`${site.name}의 IP 주소`, [`${site.name}의 IP 주소`, '웹 문서', '다음에 물을 서버의 주소']), told: `${site.ip}입니다. 로컬 DNS 서버는 캐시에 두고 브라우저에 알려 줍니다.`, why: pick => pick === 1 ? 'DNS 서버는 이름과 주소만 다룹니다.' : '이 이름을 맡은 마지막 서버입니다.' },
    { now: 'IP 주소를 알았습니다', ask: '브라우저가 다음에 할 일은?', ...listed('TCP 연결 맺기', ['HTTP 요청 보내기', 'TCP 연결 맺기', '화면 그리기']), told: '세 번 주고받아 연결을 맺었습니다.', why: () => '전화가 연결되어야 부탁할 수 있습니다.' },
    { now: '연결되었습니다', ask: '문서를 가져오려면 무엇을 보낼까요?', ...listed(`GET ${site.page}`, [`GET ${site.page}`, `POST ${site.page}`, `DELETE ${site.page}`]), told: 'GET은 가져오는 요청입니다.', why: () => 'POST는 새로 보낼 때, DELETE는 지울 때 씁니다.' },
    { now: '서버가 요청을 받았습니다', ask: `${cause[site.result]} 서버가 답합니다. 상태 코드는?`, ...listed(String(site.result), statuses.map(([code]) => code)), told: `${site.result}, "${statuses.find(([code]) => code === String(site.result))![1]}"라는 뜻입니다.`, why: () => '2는 성공, 3은 다른 곳으로 안내, 4는 요청의 잘못, 5는 서버의 잘못입니다.' }] };
  const code = site.changed ? '200' : '304';
  return { trips: 2, talks: [{ from: 0, to: 5, say: 'TCP 연결', at: 1 }, { from: 0, to: 5, say: `GET ${site.page}, 어제 받은 뒤로 바뀌었나요?`, at: 2 }, { from: 5, to: 0, say: code, at: 3 }], steps: [
    { now: '잠시 뒤 다시 입력했습니다', ask: 'DNS 캐시에 주소가 남아 있습니다. 먼저 할 일은?', ...listed('웹 서버와 TCP 연결', ['루트 서버에 묻기', '로컬 DNS 서버에 묻기', '웹 서버와 TCP 연결']), told: '정해진 시간이 지나지 않았으므로 묻지 않고 바로 연결합니다.', why: () => `${site.ip}라는 답이 컴퓨터 안에 있습니다.` },
    { now: '연결되었습니다', ask: '받아 둔 문서가 있습니다. 무엇을 보낼까요?', ...listed('바뀌었으면 보내 달라는 GET', ['바뀌었으면 보내 달라는 GET', '아무것도 묻지 않고 새 파일 보내기', '문서를 지우는 DELETE']), told: '받은 때를 함께 적어 보냅니다. 조건부 요청이라고 합니다.', why: () => '바뀌지 않았다면 다시 받을 필요가 없습니다.' },
    { now: '서버가 살펴보았습니다', ask: `문서가 ${site.changed ? '그사이 바뀌었습니다' : '바뀌지 않았습니다'}. 상태 코드는?`, ...listed(code, ['200', '304', '404']), told: site.changed ? '200과 함께 새 문서를 보냅니다.' : '304만 보냅니다. 브라우저는 받아 둔 문서를 씁니다.', why: () => '304는 바뀌지 않았으니 가진 것을 쓰라는 뜻입니다.' }] };
}
