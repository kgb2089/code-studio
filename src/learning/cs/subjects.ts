import type { CsContent, CsSubject, CsTopic } from './types';

/**
 * CS 이론의 과목과 주제. 새 과목은 여기에 한 묶음을 더하고 csLoaders에 내용을 이으면 된다.
 * 화면, 기록, 복습과 백업은 이 목록을 돌므로 고치지 않아도 된다.
 */
export const csSubjects: readonly CsSubject[] = [
  { id: 'OS', title: '운영체제', summary: '여러 프로그램이 CPU, 메모리와 디스크를 나누어 쓰는 방법', topics: [
    { id: 'OS-01', title: '프로세스와 스레드', summary: '실행 중인 프로그램의 상태와 문맥 교환', count: 10 },
    { id: 'OS-02', title: 'CPU 스케줄링', summary: 'CPU를 누가 먼저 쓸지 정하는 규칙', count: 10 },
    { id: 'OS-03', title: '동기화와 교착 상태', summary: '함께 쓰는 값을 지키는 법과 서로 기다리다 멈추는 일', count: 10 },
    { id: 'OS-04', title: '페이징', summary: '메모리를 같은 크기로 나누고 주소를 바꾸는 방법', count: 10 },
    { id: 'OS-05', title: '페이지 교체', summary: '메모리가 가득 찼을 때 내보낼 페이지를 고르는 규칙', count: 10 },
    { id: 'OS-06', title: '디스크 스케줄링', summary: '디스크 머리가 덜 움직이게 요청의 차례를 정하는 규칙', count: 10 },
  ] },
  { id: 'CA', title: '컴퓨터 구조', summary: '수를 저장하고 명령어를 실행하는 기계의 안쪽', topics: [
    { id: 'CA-01', title: '진법과 보수', summary: '2진수와 16진수, 음수를 적는 2의 보수', count: 10 },
    { id: 'CA-02', title: '부동소수점', summary: '소수를 부호, 지수와 가수로 나누어 적는 방법', count: 10 },
    { id: 'CA-03', title: '논리 회로', summary: '게이트를 이어 덧셈기와 기억 장치를 만드는 방법', count: 10 },
    { id: 'CA-04', title: '명령어 실행', summary: '명령어를 가져와 해독하고 실행하는 차례', count: 10 },
    { id: 'CA-05', title: '파이프라인', summary: '명령어를 겹쳐 실행하는 방법과 멈추게 하는 것들', count: 10 },
    { id: 'CA-06', title: '캐시', summary: '느린 메모리를 빠르게 보이게 하는 작은 저장소', count: 10 },
  ] },
  { id: 'NW', title: '네트워크', summary: '멀리 있는 컴퓨터끼리 자료를 주고받는 약속', topics: [
    { id: 'NW-01', title: '계층 모델', summary: '일을 층층이 나누고 머리말을 붙여 감싸는 방법', count: 10 },
    { id: 'NW-02', title: 'IP와 서브넷', summary: '주소에서 네트워크를 가려내고 나누는 방법', count: 10 },
    { id: 'NW-03', title: 'TCP 연결', summary: '세 번 주고받아 맺고, 잃으면 다시 보내는 약속', count: 10 },
    { id: 'NW-04', title: '흐름과 혼잡 제어', summary: '받는 쪽과 길이 견딜 만큼만 보내는 방법', count: 10 },
    { id: 'NW-05', title: '라우팅', summary: '가장 짧은 길을 찾아 표를 만드는 두 가지 방법', count: 10 },
    { id: 'NW-06', title: 'DNS와 HTTP', summary: '이름을 주소로 바꾸고 웹 문서를 받는 차례', count: 10 },
  ] },
  { id: 'DB', title: '데이터베이스', summary: '자료를 표로 나누어 담고 여럿이 함께 써도 엉키지 않게 하는 방법', topics: [
    { id: 'DB-01', title: '관계와 키', summary: '줄을 하나로 가려내는 열과 지켜야 하는 규칙', count: 10 },
    { id: 'DB-02', title: '관계 대수', summary: '표를 받아 표를 내는 연산과 그 결과', count: 10 },
    { id: 'DB-03', title: '정규화', summary: '한 사실을 한 곳에만 적도록 표를 나누는 방법', count: 10 },
    { id: 'DB-04', title: '트랜잭션', summary: '나눌 수 없는 한 묶음의 일과 장애 뒤의 회복', count: 10 },
    { id: 'DB-05', title: '동시성 제어', summary: '여럿이 함께 고쳐도 하나씩 한 것과 같게 하는 방법', count: 10 },
    { id: 'DB-06', title: '인덱스', summary: '빨리 찾게 해 주는 나무 B-트리와 B+ 트리', count: 10 },
  ] },
];
export const csTopics: readonly CsTopic[] = csSubjects.flatMap(subject => subject.topics);
export const csLoaders: Record<string, () => Promise<{ default: CsContent }>> = {
  'OS-01': () => import('./os/process'),
  'OS-02': () => import('./os/cpu'),
  'OS-03': () => import('./os/sync'),
  'OS-04': () => import('./os/paging'),
  'OS-05': () => import('./os/replace'),
  'OS-06': () => import('./os/disk'),
  'CA-01': () => import('./arch/bits'),
  'CA-02': () => import('./arch/float'),
  'CA-03': () => import('./arch/logic'),
  'CA-04': () => import('./arch/cpu'),
  'CA-05': () => import('./arch/pipeline'),
  'CA-06': () => import('./arch/cache'),
  'NW-01': () => import('./net/layers'),
  'NW-02': () => import('./net/subnet'),
  'NW-03': () => import('./net/tcp'),
  'NW-04': () => import('./net/flow'),
  'NW-05': () => import('./net/routing'),
  'NW-06': () => import('./net/web'),
  'DB-01': () => import('./data/keys'),
  'DB-02': () => import('./data/algebra'),
  'DB-03': () => import('./data/normal'),
  'DB-04': () => import('./data/transaction'),
  'DB-05': () => import('./data/lock'),
  'DB-06': () => import('./data/indexing'),
};

export const subjectOf = (id: string) => csSubjects.find(subject => id.startsWith(subject.id + '-'));
/** 주제나 문제 번호에서 주제를 찾는다. */
export const csTopicOf = (id: string) => csTopics.find(topic => topic.id === id || (/-\d{4}$/.test(id) && id.startsWith(topic.id)));

const loaded = new Map<string, CsContent>();
export const loadedCs = (topicId: string) => loaded.get(topicId);
export async function loadCs(topicId: string): Promise<CsContent> {
  const old = loaded.get(topicId);
  if (old) return old;
  const { default: content } = await csLoaders[topicId]();
  loaded.set(topicId, content);
  return content;
}
