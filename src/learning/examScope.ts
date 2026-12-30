/**
 * 중등임용 정보·컴퓨터와 주제의 관계.
 * 평가 요소는 평가원의 「평가 영역 및 평가 내용 요소」(2016년 수정), 기출은 아래 학년도의 1차 전공 시험지를 읽고 정했다.
 * 문제의 글과 코드는 옮기지 않고 학년도와 나온 모양만 적는다. 새 학년도를 더하면 askedTo도 바꾼다.
 */
export const askedFrom = 2018, askedTo = 2026;
export const shapeNames = { code: '빈칸에 코드 쓰기', output: '실행 결과 쓰기', value: '값 구하기', why: '까닭 쓰기' } as const;
export type Shape = keyof typeof shapeNames;
export interface Asked { year: number; what: string; shapes: Shape[] }
export interface Scope {
  /** 평가 요소. 문서에 없으면 비운다. */
  element?: string;
  asked: Asked[];
  /** 기출로 세지 않지만 알아 둘 것 */
  note?: string;
}
export type Kind = 'asked' | 'listed' | 'extra';
export const kindNames: Record<Kind, string> = { asked: '기출', listed: '범위', extra: '더 알아보기' };

const letters: Record<string, Shape> = { c: 'code', o: 'output', v: 'value', w: 'why' };
/** '2019 co 큐의 …'처럼 학년도, 나온 모양, 내용을 한 줄에 적는다. c 코드, o 실행 결과, v 값, w 까닭 */
const scope = (element: string, lines = '', note?: string): Scope => ({ ...(element ? { element } : {}), ...(note ? { note } : {}),
  asked: lines.trim().split('\n').filter(Boolean).map(line => { const [, year, shapes, what] = /^\s*(\d{4}) ([covw]+) (.+)$/.exec(line)!; return { year: Number(year), what, shapes: [...shapes].map(each => letters[each]) }; }) });

export const examScopes: Readonly<Record<string, Scope>> = {
  'ds-array': scope('배열의 연산과 응용', `
2024 c 2차원 배열에 담은 그림의 밝기 바꾸기
2026 co 두 행렬의 부울곱
2026 co 배열을 훑으며 값이 크게 바뀌는 곳 찾기`),
  'ds-string': scope('문자열과 배열, 문자열 처리', `
2018 c 문자열을 거꾸로 뒤집는 재귀 함수
2019 o 앞에서와 뒤에서 글자 찾기
2020 o 2차원 문자 배열을 포인터로 읽기
2022 ow 회문인 낱말 세기
2024 oc 글자를 바꾸어 암호로 만들고 되돌리기
2026 c 회문인지 알아보기(Python)`),
  'ds-linked-list': scope('연결 리스트의 개념과 연산', `
2020 co 마지막 노드를 찾아 그 뒤에 넣기
2022 c 정렬된 두 리스트 합치기
2025 c 노드를 만들어 잇고 처음부터 훑기`),
  'ds-doubly-linked-list': scope('연결 리스트의 개념과 연산', `
2026 co 머리 노드가 있는 원형 이중 연결 리스트에 넣기`),
  'ds-stack': scope('스택의 표현, 연산과 응용', '', '2016학년도에 연결 리스트로 만든 스택의 push가 나왔습니다. 2023학년도에는 스택으로 계산하는 명령어가 컴퓨터 구조에서 나왔습니다.'),
  'ds-queue': scope('큐의 표현과 연산', `
2019 cv 배열로 만든 큐의 삽입과 삭제`, '2018학년도와 2024학년도의 기수 정렬 문제에서 큐를 썼습니다.'),
  'ds-circular-queue': scope('스택과 큐의 응용(환형 큐)', `
2019 cv 원형 큐의 가득 참과 front, rear의 마지막 값`),
  'ds-deque': scope(''),
  'ds-hash-table': scope('해싱의 개념, 정적 해싱의 연산', `
2018 ow 선형 조사로 넣고 찾기
2026 v 선형 조사와 이차 조사의 충돌 횟수`),
  'ds-heap': scope('트리의 응용(우선순위 큐)', `
2020 co 최대 힙에 넣기
2026 co 최소 힙 다시 만들기`),
  'ds-binary-tree': scope('이진 트리의 개념, 연산과 순회', `
2020 cov 수식 트리의 후위 순회와 계산
2021 vc 허프만 트리를 전위 순회한 값`),
  'ds-bst': scope('트리의 응용(균형 이진 탐색 트리)', `
2019 v 이진 탐색 트리의 빈 노드에 들어갈 키`, '2017학년도에 AVL 트리에 넣고 균형을 맞추는 문제가 나왔습니다.'),
  'ds-graph': scope('그래프의 용어와 표현, 신장 트리', `
2022 v 프림 알고리즘으로 만든 최소 신장 트리
2023 vw 크루스칼 알고리즘과 부모 배열
2025 v 동형 그래프와 평면 그래프(이산구조)`),
  'algo-linear-search': scope('탐색 알고리즘(순차 탐색)'),
  'algo-binary-search': scope('탐색 알고리즘(이진 탐색), 분할 정복', `
2023 cv 반씩 나누어 검사하는 횟수`),
  'algo-bubble-sort': scope('정렬 알고리즘(버블)', `
2026 v 설명을 읽고 정렬의 이름 쓰기`),
  'algo-selection-sort': scope('정렬 알고리즘(선택)', `
2026 c 가장 작은 값과 바꾸는 코드`),
  'algo-insertion-sort': scope('정렬 알고리즘(삽입)', `
2023 vo 간격을 두고 삽입 정렬을 하는 셸 정렬`),
  'algo-merge-sort': scope('정렬 알고리즘(합병)', `
2022 c 정렬된 두 리스트를 합치는 부분`),
  'algo-quick-sort': scope('정렬 알고리즘(퀵)', `
2019 o 분할을 마친 배열과 돌려주는 값
2021 o 분할할 때마다 바뀌는 배열`),
  'algo-heap-sort': scope('정렬 알고리즘(힙)', `
2026 co 최소 힙으로 내림차순 정렬하기`),
  'algo-recursion': scope('재귀 알고리즘, 복잡도', `
2018 c 문자열을 거꾸로 뒤집는 재귀 함수
2019 cv 피보나치 재귀의 호출 순서와 횟수
2020 ov 거듭제곱을 구하는 두 재귀의 결과와 복잡도
2021 vw 같은 값을 다시 부르는 횟수
2024 cow 걸음 수를 세는 재귀와 오버플로
2025 co 3의 배수를 세는 재귀(Python)`),
  'algo-dfs': scope('그래프의 순회(깊이 우선)', `
2018 o 방문 순서와 목적지까지의 경로
2024 v 상태 공간을 깊이 우선으로 찾는 순서`),
  'algo-bfs': scope('그래프의 순회(너비 우선)'),
  'algo-dijkstra': scope('단일 출발점 최단 경로', '', '2021학년도와 2023학년도에 평가함수로 길을 찾는 문제가 인공지능에서 나왔습니다. 가장 작은 값을 하나씩 확정하는 흐름이 같습니다.'),
  'algo-dp': scope('동적 프로그래밍', `
2019 c 피보나치 수를 표에 채우기
2021 cwv 표에 저장해 다시 계산하지 않기
2024 cv 0/1 배낭의 표와 고른 물건
2025 cv 두 염기 서열의 유사도`),
  'algo-greedy': scope('그리디 알고리즘(최소 신장 트리, 허프만 코드)', `
2021 cv 허프만 트리 만들기
2022 v 프림 알고리즘이 간선을 고르는 순서
2023 vw 크루스칼 알고리즘에서 묶음을 확인하는 까닭`),
  'algo-backtracking': scope('되추적(그래프 채색, 여왕말, 미로 찾기)'),

  'OS-01': scope('프로세스와 스레드, 상태와 제어, 시스템 호출', `
2018 v 사용자 모드와 커널 모드의 이름
2019 v 상태 전이를 모두 거치는 프로세스
2023 v 입출력이 끝난 프로세스의 상태와 실행 순서
2026 v 고아 프로세스와 좀비 프로세스가 생기는 때`),
  'OS-02': scope('프로세스 스케줄링', `
2019 v 입출력이 있는 비선점 최단 작업 우선
2020 vw 가상 실행 시간으로 고르는 스케줄링
2022 v 디스크 입출력과 겹치는 최단 작업 우선
2023 v FCFS와 최단 작업 우선의 실행 순서
2024 v 다단계 피드백 큐
2026 v 마감이 가까운 것부터 하는 실시간 스케줄링`),
  'OS-03': scope('동기화, 교착 상태', `
2018 vw 경쟁 상황에서 나올 수 있는 가장 큰 값과 작은 값
2021 c 시스템 호출로 만드는 상호 배제
2021 v 은행원 알고리즘의 안전 순서
2022 v 세마포어로 순서를 맞춘 뒤의 값`),
  'OS-04': scope('단순 페이징, 가상 메모리의 작동 원리', `
2018 v 페이지 부재와 물리 주소
2019 v 재배치와 페이징으로 구한 물리 주소
2021 v 가상 주소와 물리 주소를 서로 바꾸기
2023 vw TLB가 있을 때의 접근 시간
2025 v 2단계 페이지 테이블의 크기와 개수`),
  'OS-05': scope('가상 메모리 관리 정책', `
2020 vw 두 프로세스가 프레임을 나누어 쓸 때의 교체
2021 v 교체한 뒤에 남은 페이지
2022 v 페이지 부재 간격에 따라 적재 집합 줄이기
2024 v 2차 기회 알고리즘`),
  'OS-06': scope('디스크 스케줄링', `
2022 v SSTF로 고른 트랙과 끝나는 시각`, '2017학년도에 머리가 움직인 길을 보고 알고리즘의 이름을 쓰는 문제가 나왔습니다.'),
  'CA-01': scope('데이터 표현, 보수를 이용한 산술 연산', `
2026 v 4비트 덧셈의 결과와 오버플로`),
  'CA-02': scope('부동 소수점 표현', `
2024 vw IEEE 754로 적고 곱하기`, '2016학년도에도 부동소수점 수에 2를 곱하는 문제가 나왔습니다.'),
  'CA-03': scope('논리 게이트, 조합회로, 순차회로', `
2018 v 플립플롭의 여기표로 카운터 설계
2019 v 플립플롭으로 만든 회로의 다음 상태
2020 v 디코더와 멀티플렉서를 이은 회로의 식
2021 vw XOR로 만든 코드 변환과 패리티 검사
2022 v 진리표에서 가장 간단한 식 만들기
2023 v 멀티플렉서로 논리함수 만들기
2024 vw 그레이 코드와 2진수 바꾸기
2025 v 우선순위 인코더의 식
2026 v 2차원 패리티와 생성 회로`),
  'CA-04': scope('명령어 형식과 사이클, 어드레싱 모드', `
2018 vw 공통 버스와 마이크로 연산
2019 v 명령어 하나를 실행한 뒤의 메모리와 PC
2021 vw 간접 주소 지정의 유효 주소
2023 cv 3-주소 명령어를 스택 명령어로 바꾸기
2025 v 마이크로명령어의 분기와 돌아올 주소
2026 v 베이스 주소 지정과 서브루틴 호출의 차례`),
  'CA-05': scope('병렬 처리와 파이프라인', `
2020 v 해저드를 찾아 무연산 넣을 자리 고르기
2024 v 명령어의 순서를 바꾸어 줄인 클록`),
  'CA-06': scope('메모리 계층, 캐시 메모리', `
2022 vw 직접 사상 캐시의 내용과 교체가 필요 없는 까닭`),
  'NW-01': scope('네트워크 모델'),
  'NW-02': scope('네트워크 계층 프로토콜, 인터네트워킹', `
2019 v NAT 라우터가 바꾼 주소
2022 v 가장 길게 맞는 줄로 고른 인터페이스
2024 v 데이터그램을 나눈 조각의 머리말
2026 v 서브넷 마스크와 잘못 정한 주소`),
  'NW-03': scope('전달 계층 프로토콜(TCP, UDP)', `
2022 vw 잃어버린 세그먼트의 확인 응답과 재전송
2023 v 연결을 맺는 세그먼트의 차례
2025 v 타임아웃과 재전송 시간
2026 v 연결과 긴급 자료에 쓰는 플래그`),
  'NW-04': scope('전달 계층 프로토콜(TCP, UDP)', `
2019 vw 수신 윈도와 보낼 수 있는 양
2021 vw 혼잡 윈도 그래프에서 구간 읽기`),
  'NW-05': scope('라우팅 기법(유니캐스트 라우팅)', `
2023 vw 라우팅 표로 찾은 길과 비용`),
  'NW-06': scope('응용 계층 프로토콜', `
2018 v 이름을 묻는 DNS 서버의 순서
2020 vw HTTP 요청의 내용과 응답 상태`),
  'DB-01': scope('관계형 모델, 키와 무결성 제약조건', `
2019 v 갱신과 삭제가 거부되는 제약 조건
2021 vw 참조하는 값을 바꾸거나 지울 때의 결과
2024 v 외래키를 바꿀 때 어기는 제약 조건`),
  'DB-02': scope('관계형 데이터 연산', `
2018 v 중간 결과를 줄인 관계 대수식
2023 v 관계 대수식의 빈칸`),
  'DB-03': scope('정규화', `
2018 v 함수 종속을 찾아 3NF와 BCNF로 나누기
2021 v 최대 정규형과 BCNF로 나눈 표의 수
2022 v 표를 보고 함수 종속과 정규형 정하기
2024 v 부분 종속을 없애고 후보키 찾기`),
  'DB-04': scope('트랜잭션의 개념, 회복 기법', `
2018 v 즉시 갱신과 지연 갱신의 로그
2020 vw 회복할 수 있는 스케줄과 다시 할 트랜잭션
2023 v 검사점 뒤의 회복과 마지막 값`),
  'DB-05': scope('트랜잭션 스케줄링, 동시성 제어', `
2019 vw 직렬 가능한 스케줄인지 판정하기
2026 vw 직렬화 그래프와 2단계 로킹의 빈칸`),
  'DB-06': scope('B+ 트리, 인덱스 파일(데이터 구조와 운영체제)'),
};

export const kindOf = ({ element, asked }: Scope): Kind => asked.length ? 'asked' : element ? 'listed' : 'extra';
export const scopeOf = (topicId: string): Scope | undefined => examScopes[topicId];
export const isAsked = (topicId: string) => !!examScopes[topicId]?.asked.length;
export const yearsOf = ({ asked }: Scope) => [...new Set(asked.map(({ year }) => year))];
export const shapesOf = ({ asked }: Scope) => (Object.keys(shapeNames) as Shape[]).filter(shape => asked.some(({ shapes }) => shapes.includes(shape)));
