import type { CsContent, CsSubject, CsTopic } from './types';

/**
 * CS 이론의 과목과 주제. 새 과목은 여기에 한 묶음을 더하고 csLoaders에 내용을 이으면 된다.
 * 화면, 기록, 복습과 백업은 이 목록을 돌므로 고치지 않아도 된다.
 */
export const csSubjects: readonly CsSubject[] = [
  { id: 'OS', title: '운영체제', summary: '여러 프로그램이 CPU, 메모리와 디스크를 나누어 쓰는 방법', topics: [
    { id: 'OS-01', title: '프로세스와 스레드', summary: '실행 중인 프로그램의 상태와 문맥 교환', count: 11 },
    { id: 'OS-02', title: 'CPU 스케줄링', summary: 'CPU를 누가 먼저 쓸지 정하는 규칙', count: 11 },
    { id: 'OS-03', title: '동기화와 교착 상태', summary: '함께 쓰는 값을 지키는 법과 서로 기다리다 멈추는 일', count: 11 },
    { id: 'OS-04', title: '페이징', summary: '메모리를 같은 크기로 나누고 주소를 바꾸는 방법', count: 11 },
    { id: 'OS-05', title: '페이지 교체', summary: '메모리가 가득 찼을 때 내보낼 페이지를 고르는 규칙', count: 11 },
    { id: 'OS-06', title: '디스크 스케줄링', summary: '디스크 머리가 덜 움직이게 요청의 차례를 정하는 규칙', count: 11 },
    { id: 'OS-07', title: '운영체제 개요와 프로세스 제어', summary: '커널이 하는 일, 프로세스를 만들고 거두는 방법', count: 11 },
    { id: 'OS-08', title: '동기화 문제', summary: '임계 구역을 지키는 방법과 세마포어로 푸는 문제', count: 10 },
    { id: 'OS-09', title: '메모리 관리 심화', summary: '재배치와 세그먼트, 두 단계로 나눈 페이지 테이블', count: 10 },
    { id: 'OS-10', title: '파일과 입출력', summary: '블록에 파일을 담는 방법과 장치의 일을 나누는 방법', count: 12 },
  ] },
  { id: 'CA', title: '컴퓨터 구조', summary: '수를 저장하고 명령어를 실행하는 기계의 안쪽', topics: [
    { id: 'CA-01', title: '진법과 보수', summary: '2진수와 16진수, 음수를 적는 2의 보수', count: 11 },
    { id: 'CA-02', title: '부동소수점', summary: '소수를 부호, 지수와 가수로 나누어 적는 방법', count: 11 },
    { id: 'CA-03', title: '논리 회로', summary: '게이트를 이어 덧셈기와 기억 장치를 만드는 방법', count: 11 },
    { id: 'CA-04', title: '명령어 실행', summary: '명령어를 가져와 해독하고 실행하는 차례', count: 11 },
    { id: 'CA-05', title: '파이프라인', summary: '명령어를 겹쳐 실행하는 방법과 멈추게 하는 것들', count: 11 },
    { id: 'CA-06', title: '캐시', summary: '느린 메모리를 빠르게 보이게 하는 작은 저장소', count: 12 },
    { id: 'CA-07', title: '이진 코드와 패리티', summary: '숫자를 적는 여러 코드와 뒤집힌 비트를 찾는 방법', count: 10 },
    { id: 'CA-08', title: '간소화와 조합 회로', summary: '식을 가장 짧게 줄이고 필요한 회로를 만드는 방법', count: 10 },
    { id: 'CA-09', title: '순차 회로와 카운터', summary: '플립플롭으로 정해진 차례를 도는 회로 만들기', count: 10 },
    { id: 'CA-10', title: '명령어 형식과 주소 지정', summary: '명령어를 칸으로 나누고 값을 찾아가는 방법', count: 10 },
    { id: 'CA-11', title: '마이크로 연산과 제어 장치', summary: '명령어 하나를 작은 걸음으로 나누고 신호를 내는 방법', count: 10 },
    { id: 'CA-12', title: '입출력과 기억장치 연결', summary: '장치의 요청을 고르고 칩을 모아 메모리를 만드는 방법', count: 10 },
  ] },
  { id: 'NW', title: '네트워크', summary: '멀리 있는 컴퓨터끼리 자료를 주고받는 약속', topics: [
    { id: 'NW-01', title: '계층 모델', summary: '일을 층층이 나누고 머리말을 붙여 감싸는 방법', count: 11 },
    { id: 'NW-02', title: 'IP와 서브넷', summary: '주소에서 네트워크를 가려내고 나누는 방법', count: 11 },
    { id: 'NW-03', title: 'TCP 연결', summary: '세 번 주고받아 맺고, 잃으면 다시 보내는 약속', count: 11 },
    { id: 'NW-04', title: '흐름과 혼잡 제어', summary: '받는 쪽과 길이 견딜 만큼만 보내는 방법', count: 12 },
    { id: 'NW-05', title: '라우팅', summary: '가장 짧은 길을 찾아 표를 만드는 두 가지 방법', count: 11 },
    { id: 'NW-06', title: 'DNS와 HTTP', summary: '이름을 주소로 바꾸고 웹 문서를 받는 차례', count: 11 },
    { id: 'NW-07', title: '신호와 전송', summary: '자료를 신호로 바꾸어 보내고 걸리는 시간 구하기', count: 11 },
    { id: 'NW-08', title: '데이터 링크와 다중접근', summary: '오류를 찾아내고 함께 쓰는 길에서 부딪히지 않는 방법', count: 10 },
    { id: 'NW-09', title: 'IP 심화와 주소 관리', summary: '패킷을 나누고 주소를 바꾸고 빌려주는 방법', count: 10 },
    { id: 'NW-10', title: '네트워크 보안', summary: '열쇠로 감추고 서명으로 보증하는 방법', count: 10 },
  ] },
  { id: 'DB', title: '데이터베이스', summary: '자료를 표로 나누어 담고 여럿이 함께 써도 엉키지 않게 하는 방법', topics: [
    { id: 'DB-01', title: '관계와 키', summary: '줄을 하나로 가려내는 열과 지켜야 하는 규칙', count: 10 },
    { id: 'DB-02', title: '관계 대수', summary: '표를 받아 표를 내는 연산과 그 결과', count: 10 },
    { id: 'DB-03', title: '정규화', summary: '한 사실을 한 곳에만 적도록 표를 나누는 방법', count: 10 },
    { id: 'DB-04', title: '트랜잭션', summary: '나눌 수 없는 한 묶음의 일과 장애 뒤의 회복', count: 10 },
    { id: 'DB-05', title: '동시성 제어', summary: '여럿이 함께 고쳐도 하나씩 한 것과 같게 하는 방법', count: 10 },
    { id: 'DB-06', title: '인덱스', summary: '빨리 찾게 해 주는 나무 B-트리와 B+ 트리', count: 10 },
    { id: 'DB-07', title: 'ER 모델과 설계', summary: '요구 사항을 그림으로 그리고 표로 바꾸는 방법', count: 10 },
    { id: 'DB-08', title: 'SQL 언어와 뷰', summary: '질의를 실행하는 차례와 뷰, 권한을 다루는 말', count: 10 },
  ] },
  { id: 'AI', title: '인공지능', summary: '길을 찾고, 추론하고, 자료에서 배우는 프로그램', topics: [
    { id: 'AI-01', title: '인공지능 개요와 상태 공간', summary: '인공지능의 역사와 에이전트, 문제를 상태로 나누는 방법', count: 10 },
    { id: 'AI-02', title: '기본 탐색', summary: '아무 정보 없이 빠짐없이 찾는 세 가지 차례', count: 10 },
    { id: 'AI-03', title: '휴리스틱 탐색과 A*', summary: '남은 길을 어림해 덜 뒤지고 찾는 방법', count: 10 },
    { id: 'AI-04', title: '게임 탐색', summary: '상대의 수까지 내다보고 볼 필요 없는 가지를 자르는 방법', count: 10 },
    { id: 'AI-05', title: '제약 조건 만족', summary: '조건을 모두 지키도록 값을 채우고, 막히면 되돌아가는 방법', count: 10 },
    { id: 'AI-06', title: '명제 논리와 규칙 추론', summary: '참과 거짓을 따지고 규칙에서 새 사실을 끌어내는 방법', count: 11 },
    { id: 'AI-07', title: '술어 논리', summary: '모든 것과 어떤 것에 대한 문장을 식으로 쓰는 방법', count: 11 },
    { id: 'AI-08', title: '기계학습의 종류와 자료', summary: '분류와 회귀, 특성과 레이블, 과적합을 가려내는 방법', count: 10 },
    { id: 'AI-09', title: '분류와 군집, 평가', summary: '가까운 이웃과 k-평균으로 나누고 점수를 매기는 방법', count: 12 },
    { id: 'AI-10', title: '선형 모델과 퍼셉트론', summary: '가중치를 곱해 더하고, 층을 쌓아 XOR를 푸는 방법', count: 10 },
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
  'OS-07': () => import('./os/control'),
  'OS-08': () => import('./os/classic'),
  'OS-09': () => import('./os/memory'),
  'OS-10': () => import('./os/files'),
  'CA-01': () => import('./arch/bits'),
  'CA-02': () => import('./arch/float'),
  'CA-03': () => import('./arch/logic'),
  'CA-04': () => import('./arch/cpu'),
  'CA-05': () => import('./arch/pipeline'),
  'CA-06': () => import('./arch/cache'),
  'CA-07': () => import('./arch/codes'),
  'CA-08': () => import('./arch/gates'),
  'CA-09': () => import('./arch/sequence'),
  'CA-10': () => import('./arch/instruction'),
  'CA-11': () => import('./arch/control'),
  'CA-12': () => import('./arch/device'),
  'NW-01': () => import('./net/layers'),
  'NW-02': () => import('./net/subnet'),
  'NW-03': () => import('./net/tcp'),
  'NW-04': () => import('./net/flow'),
  'NW-05': () => import('./net/routing'),
  'NW-06': () => import('./net/web'),
  'NW-07': () => import('./net/signal'),
  'NW-08': () => import('./net/link'),
  'NW-09': () => import('./net/address'),
  'NW-10': () => import('./net/secure'),
  'DB-01': () => import('./data/keys'),
  'DB-02': () => import('./data/algebra'),
  'DB-03': () => import('./data/normal'),
  'DB-04': () => import('./data/transaction'),
  'DB-05': () => import('./data/lock'),
  'DB-06': () => import('./data/indexing'),
  'DB-07': () => import('./data/design'),
  'DB-08': () => import('./data/language'),
  'AI-01': () => import('./ai/agent'),
  'AI-02': () => import('./ai/blind'),
  'AI-03': () => import('./ai/informed'),
  'AI-04': () => import('./ai/game'),
  'AI-05': () => import('./ai/constraint'),
  'AI-06': () => import('./ai/logic'),
  'AI-07': () => import('./ai/predicate'),
  'AI-08': () => import('./ai/kinds'),
  'AI-09': () => import('./ai/group'),
  'AI-10': () => import('./ai/neuron'),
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
