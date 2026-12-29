import type { OwnProblem } from './own/records';
import type { ProblemPack } from './topicProblems/spec';
import type { PracticeProblem } from '../types/learning';
import { getLearningTopicById } from './index';

export const levels = ['입문', '기초', '중급'] as const satisfies readonly PracticeProblem['difficulty'][];
export const concepts = ['배열', '문자열', '스택', '큐', '정렬', '탐색', '그래프', '동적 계획법'] as const;
export type Concept = typeof concepts[number];
export type Level = typeof levels[number];
export interface CodingProblem {
  id: string;
  title: string;
  level: Level;
  /** 대표 문제는 concepts의 하나, 주제별 문제는 주제의 이름 */
  concept: string;
  topicId: string;
  tags: string[];
  statement: string;
  input: string;
  output: string;
  samples: { input: string; output: string }[];
  /** 주제별 문제는 시작 코드, 숨겨진 테스트, 힌트와 예시 풀이를 함께 담아 한꺼번에 불러온다. */
  pack?: ProblemPack;
  /** 사용자가 만든 문제. 숨겨진 테스트, 힌트와 풀이를 여기서 읽는다. */
  own?: OwnProblem;
  /** 시험을 치르는 사이에 없어진 내 문제 */
  gone?: true;
}

// 번호는 목록 위치와 무관하게 유지한다. 예시의 줄바꿈은 표준 입력에 그대로 쓴다.
const samples = (a: string, b: string, c: string, d: string) =>
  [{input:a, output:b}, {input:c, output:d}];
const graphInput = '첫 줄에 정점 수 N과 간선 수 M, 다음 M줄에 양 끝점 u v가 주어집니다. 정점은 1부터 N까지이며 중복 간선과 자기 루프가 없는 무방향 그래프입니다. 1 ≤ N ≤ 100, 0 ≤ M ≤ N(N−1)/2.';
const readings = '첫 줄에 N, 다음 줄에 정수 N개가 공백으로 구분되어 주어집니다. 1 ≤ N ≤ 1,000, 각 값은 −10,000 이상 10,000 이하입니다.';

export const problemBank: CodingProblem[] = [
  {
    id:'CS-101', title:'옥상 정원의 첫 서리', level:'입문', concept:'배열', topicId:'ds-array', tags:['순회','인덱스'],
    statement:'정원사가 매일 새벽 기온을 기록했습니다. 첫날을 1일로 세어 처음으로 기온이 0도 미만이 된 날을 찾으세요.',
    input:readings, output:'해당 날짜를 정수로 출력하세요. 영하인 날이 없으면 0을 출력하세요.',
    samples:samples('6\n4 0 2 -1 -3 1','4','3\n0 1 0','0'),
  },
  {
    id:'CS-102', title:'전광판의 불빛 전환', level:'입문', concept:'문자열', topicId:'ds-string', tags:['문자 비교','인접'],
    statement:'전광판의 불빛을 왼쪽부터 읽습니다. 바로 앞 칸과 색이 달라지는 지점은 몇 곳인가요? 첫 칸은 세지 않습니다.',
    input:'R, G, B로만 이루어진 길이 1~1,000의 문자열 한 줄입니다.', output:'색이 달라지는 지점의 수를 출력하세요.',
    samples:samples('RRGGBBR','3','B','0'),
  },
  {
    id:'CS-103', title:'엽서 더미 뒤집어 읽기', level:'입문', concept:'스택', topicId:'ds-stack', tags:['후입선출','LIFO'],
    statement:'빈 탁자에 번호가 적힌 엽서를 주어진 순서대로 한 장씩 쌓습니다. 위에서 한 장씩 모두 꺼낼 때 보이는 번호를 구하세요.',
    input:readings, output:'꺼낸 순서로 번호를 공백 하나씩 띄워 한 줄에 출력하세요.',
    samples:samples('4\n5 1 9 1','1 9 1 5','1\n7','7'),
  },
  {
    id:'CS-104', title:'첫 배가 떠난 뒤', level:'입문', concept:'큐', topicId:'ds-queue', tags:['선입선출','FIFO'],
    statement:'부두에 한 줄로 선 승객 중 앞에서부터 K명까지 첫 배를 탑니다. 배가 떠난 뒤 줄 맨 앞에 남은 승객의 번호를 찾으세요.',
    input:'첫 줄에 승객 수 N과 정원 K, 다음 줄에 앞에서부터 승객 번호 N개가 주어집니다. 1 ≤ N, K ≤ 1,000, 번호는 1~10,000입니다.',
    output:'맨 앞 승객의 번호를 출력하세요. 줄이 비면 0을 출력하세요.',
    samples:samples('5 2\n12 7 31 4 8','31','2 3\n9 8','0'),
  },
  {
    id:'CS-105', title:'빛의 세기 중앙값', level:'입문', concept:'정렬', topicId:'algo-insertion-sort', tags:['오름차순','중앙값'],
    statement:'홀수 번 측정한 센서 값을 오름차순으로 늘어놓았을 때 한가운데 오는 값을 구하세요. 같은 값도 각각 포함합니다.',
    input:readings+' N은 홀수입니다.', output:'가운데 값 하나를 출력하세요.',
    samples:samples('5\n9 2 8 2 4','4','3\n-1 5 -1','-1'),
  },
  {
    id:'CS-106', title:'등대와 가장 가까운 배', level:'입문', concept:'탐색', topicId:'algo-linear-search', tags:['거리','절댓값'],
    statement:'일직선 항로의 좌표 X에 등대가 있습니다. 등대와 거리가 가장 짧은 배의 좌표를 찾으세요. 거리가 같다면 더 작은 좌표를 고릅니다.',
    input:'첫 줄에 배의 수 N과 X, 다음 줄에 배의 좌표 N개가 주어집니다. 1 ≤ N ≤ 1,000, 모든 좌표는 −10,000~10,000의 정수입니다.',
    output:'선택한 배의 좌표를 출력하세요.',
    samples:samples('4 10\n14 8 20 12','8','3 -2\n-10 -2 0','-2'),
  },
  {
    id:'CS-107', title:'홀로 남은 연구소', level:'입문', concept:'그래프', topicId:'ds-graph', tags:['차수','무방향'],
    statement:'연구소를 정점, 연구소 사이의 직통선을 간선으로 나타냈습니다. 직통선이 하나도 연결되지 않은 연구소를 세세요.',
    input:graphInput, output:'연결된 간선이 없는 정점 수를 출력하세요.',
    samples:samples('5 2\n1 2\n2 5','2','1 0','1'),
  },
  {
    id:'CS-108', title:'두 온실의 새싹', level:'입문', concept:'동적 계획법', topicId:'algo-dp', tags:['점화식','DP'],
    statement:'첫날 A개, 둘째 날 B개의 새싹이 났습니다. 셋째 날부터는 직전 두 날에 새로 난 개수를 더한 만큼 새싹이 납니다. N일째에 새로 난 개수를 구하세요.',
    input:'한 줄에 정수 A B N이 주어집니다. 0 ≤ A, B ≤ 10, 1 ≤ N ≤ 35.', output:'N일째에 새로 난 개수를 출력하세요.',
    samples:samples('2 3 5','13','7 0 1','7'),
  },
  {
    id:'CS-201', title:'가장 밝은 관측 구간', level:'기초', concept:'배열', topicId:'ds-array', tags:['구간 합','슬라이딩 윈도우'],
    statement:'매분 하늘의 밝기를 기록했습니다. 연속한 K분의 합이 가장 큰 구간을 찾아 시작 시각과 합을 구하세요. 동점이면 가장 이른 구간을 선택합니다.',
    input:'첫 줄에 N K, 다음 줄에 정수 N개가 주어집니다. 1 ≤ K ≤ N ≤ 10,000, 각 값은 −1,000~1,000입니다.',
    output:'1부터 세는 시작 위치와 구간 합을 공백으로 구분해 출력하세요.',
    samples:samples('6 3\n1 5 2 4 5 1','2 11','4 2\n-5 -2 -1 -9','2 -3'),
  },
  {
    id:'CS-202', title:'탐사선의 짧은 전문', level:'기초', concept:'문자열', topicId:'ds-string', tags:['압축','연속 구간'],
    statement:'같은 문자가 연달아 나타나는 구간을 문자 하나와 반복 횟수로 바꿉니다. 한 번만 나온 문자도 횟수 1을 붙이세요.',
    input:'영어 대문자만 있는 길이 1~1,000의 문자열 한 줄입니다.', output:'압축 결과를 사이에 공백 없이 한 줄로 출력하세요.',
    samples:samples('AAABCCAA','A3B1C2A2','ZZZZZZZZZZ','Z10'),
  },
  {
    id:'CS-203', title:'인쇄소의 취소 도장', level:'기초', concept:'스택', topicId:'ds-stack', tags:['되돌리기','pop'],
    statement:'양수는 새 주문의 금액이고 0은 아직 취소하지 않은 가장 최근 주문 한 건을 취소합니다. 취소할 주문이 없다면 0을 무시하세요.',
    input:'첫 줄에 기록 수 N, 다음 줄에 시간순 기록 N개가 주어집니다. 1 ≤ N ≤ 10,000, 각 기록은 0~10,000의 정수입니다.',
    output:'남은 주문 건수와 총금액을 공백으로 구분해 출력하세요.',
    samples:samples('7\n0 8 3 0 4 0 5','2 13','4\n2 0 0 0','0 0'),
  },
  {
    id:'CS-204', title:'망원경 교대 관측', level:'기초', concept:'큐', topicId:'ds-queue', tags:['순환','라운드 로빈'],
    statement:'1번부터 N번까지 순서대로 줄을 섭니다. 맨 앞 사람은 1분 관측한 뒤 필요한 시간이 남으면 맨 뒤로 이동하고, 끝났으면 퇴장합니다.',
    input:'첫 줄에 N, 다음 줄에 각 사람이 필요한 관측 시간 N개가 주어집니다. 1 ≤ N ≤ 100, 시간은 1~100의 정수입니다.',
    output:'퇴장하는 순서대로 사람 번호를 공백으로 구분해 출력하세요.',
    samples:samples('4\n2 1 3 1','2 4 1 3','3\n2 2 2','1 2 3'),
  },
  {
    id:'CS-205', title:'별 사진 전시 순서', level:'기초', concept:'정렬', topicId:'algo-merge-sort', tags:['다중 기준','동점'],
    statement:'별 사진을 점수가 높은 순으로 전시합니다. 같은 점수의 사진은 촬영 시각이 빠른 것부터, 시각까지 같으면 접수 번호가 작은 것부터 놓습니다.',
    input:'첫 줄에 N, 다음 N줄에 점수와 촬영 시각이 정수로 주어집니다. 접수 번호는 입력 순서로 1부터 시작합니다. 1 ≤ N ≤ 1,000, 점수와 시각은 0~10,000입니다.',
    output:'전시 순서에 맞춰 접수 번호를 공백으로 구분해 출력하세요.',
    samples:samples('4\n7 2\n8 5\n8 1\n8 1','3 4 2 1','2\n0 0\n0 0','1 2'),
  },
  {
    id:'CS-206', title:'두 시각 사이의 신호', level:'기초', concept:'탐색', topicId:'algo-binary-search', tags:['이진 탐색','경계','구간'],
    statement:'오름차순으로 기록한 신호 시각이 있습니다. 각 요청마다 L 이상 R 이하인 신호의 개수를 구하세요. 같은 시각의 신호도 모두 셉니다.',
    input:'첫 줄에 N Q, 다음 줄에 정렬된 시각 N개, 이어서 Q줄에 L R이 주어집니다. 1 ≤ N, Q ≤ 10,000, 시각은 0~1,000,000의 정수이고 L ≤ R입니다.',
    output:'요청 순서대로 한 줄에 한 개씩 출력하세요.',
    samples:samples('5 3\n1 3 3 6 9\n3 6\n0 0\n3 3','3\n0\n2','1 1\n5\n0 10','1'),
  },
  {
    id:'CS-207', title:'두 번 안에 닿는 소식', level:'기초', concept:'그래프', topicId:'algo-bfs', tags:['BFS','너비 우선 탐색','최단 거리'],
    statement:'1번 기지에서 출발한 소식은 직통선 하나를 지날 때마다 한 번 전달됩니다. 한 번 또는 두 번의 전달로 소식을 받을 수 있는 다른 기지는 모두 몇 곳인가요?',
    input:graphInput, output:'1번을 제외하고 조건을 만족하는 서로 다른 기지 수를 출력하세요.',
    samples:samples('6 5\n1 2\n1 3\n2 4\n3 4\n4 5','3','3 1\n2 3','0'),
  },
  {
    id:'CS-208', title:'온실의 조명 간격', level:'기초', concept:'동적 계획법', topicId:'algo-dp', tags:['DP','최댓값','인접'],
    statement:'일렬의 조명은 이웃한 두 개를 동시에 켤 수 없습니다. 각 조명의 밝기가 주어질 때 켠 조명의 밝기 합을 최대화하세요.',
    input:'첫 줄에 N, 다음 줄에 밝기 N개가 주어집니다. 1 ≤ N ≤ 10,000, 밝기는 0~10,000의 정수입니다.',
    output:'가능한 최대 밝기 합을 출력하세요.',
    samples:samples('5\n4 7 2 9 6','16','1\n0','0'),
  },
  {
    id:'CS-301', title:'창고의 균형 구간', level:'중급', concept:'배열', topicId:'ds-array', tags:['누적 합','구간','균형'],
    statement:'입고는 1, 출고는 −1로 기록했습니다. 입고 횟수와 출고 횟수가 같은 연속 구간 중 가장 긴 구간의 길이를 구하세요.',
    input:'첫 줄에 기록 수 N, 다음 줄에 1 또는 −1인 정수 N개가 주어집니다. 1 ≤ N ≤ 100,000.',
    output:'가장 긴 구간의 길이를 출력하세요. 해당 구간이 없으면 0을 출력하세요.',
    samples:samples('7\n1 1 -1 1 -1 -1 -1','6','3\n1 1 1','0'),
  },
  {
    id:'CS-302', title:'회전 간판의 원본', level:'중급', concept:'문자열', topicId:'ds-string', tags:['주기','접두사','반복'],
    statement:'짧은 문구 하나를 빈틈없이 한 번 이상 반복해 간판을 만들었습니다. 가능한 가장 짧은 원본 문구와 반복 횟수를 구하세요. 마지막 반복도 완전해야 합니다.',
    input:'영어 소문자만 있는 길이 1~10,000의 문자열 한 줄입니다.',
    output:'원본 문구와 반복 횟수를 공백으로 구분해 출력하세요.',
    samples:samples('orbitorbitorbit','orbit 3','abababa','abababa 1'),
  },
  {
    id:'CS-303', title:'더 높은 파도가 오기까지', level:'중급', concept:'스택', topicId:'ds-stack', tags:['단조 스택','다음 큰 값'],
    statement:'매시간 파도의 높이를 잽니다. 각 시각마다 그때보다 엄격히 높은 파도가 처음 관측될 때까지 몇 시간을 기다려야 하는지 구하세요. 같은 높이는 제외합니다.',
    input:'첫 줄에 N, 다음 줄에 시간순 높이 N개가 주어집니다. 1 ≤ N ≤ 100,000, 높이는 0~1,000,000의 정수입니다.',
    output:'기다린 시간을 순서대로 공백으로 구분해 출력하세요. 이후에 더 높은 파도가 없으면 해당 위치에 0을 씁니다.',
    samples:samples('6\n3 3 2 5 1 4','3 2 1 0 1 0','4\n7 6 6 1','0 0 0 0'),
  },
  {
    id:'CS-304', title:'도서관 반납함의 용량', level:'중급', concept:'큐', topicId:'ds-queue', tags:['대기열','시뮬레이션','FIFO'],
    statement:'반납함에는 처리 중인 책까지 K권만 둘 수 있습니다. 한 번에 한 권씩 도착 순으로 쉬지 않고 처리합니다. 도착 시각까지 처리가 끝난 책은 먼저 빼고, 자리가 없으면 새 책을 거절합니다. 같은 시각에는 입력 순서대로 받습니다.',
    input:'첫 줄에 N K, 다음 N줄에 도착 시각과 처리 시간이 주어집니다. 1 ≤ K ≤ N ≤ 10,000, 도착 시각은 0~1,000,000의 정수로 감소하지 않고 처리 시간은 1~1,000의 정수입니다.',
    output:'거절한 책 수와 마지막으로 처리를 마친 시각을 공백으로 구분해 출력하세요.',
    samples:samples('5 2\n0 3\n1 2\n2 1\n3 2\n8 4','1 12','3 1\n0 2\n0 1\n2 3','1 5'),
  },
  {
    id:'CS-305', title:'야간 관측소의 가동 시간', level:'중급', concept:'정렬', topicId:'algo-merge-sort', tags:['구간 병합','중복'],
    statement:'여러 팀이 같은 관측소를 사용합니다. 각 사용 구간은 시작 시각을 포함하고 종료 시각을 제외합니다. 한 팀 이상이 사용한 전체 시간을 구하세요. 겹치는 시간은 한 번만 셉니다.',
    input:'첫 줄에 N, 다음 N줄에 정수 시작 시각 S와 종료 시각 E가 주어집니다. 1 ≤ N ≤ 10,000, 0 ≤ S < E ≤ 1,000,000.',
    output:'전체 사용 시간을 정수 하나로 출력하세요.',
    samples:samples('4\n5 8\n1 4\n3 6\n10 12','9','3\n2 8\n2 4\n8 9','7'),
  },
  {
    id:'CS-306', title:'지질 표본 운송함', level:'중급', concept:'탐색', topicId:'algo-binary-search', tags:['이진 탐색','매개 변수 탐색','최솟값'],
    statement:'표본을 입력 순서대로 모두 포장합니다. 한 상자에는 연속한 표본만 넣고 표본을 쪼갤 수 없습니다. 최대 K개의 상자로 나누려면 모든 상자에 공통으로 필요한 최소 허용 무게가 얼마인가요?',
    input:'첫 줄에 N K, 다음 줄에 표본 무게 N개가 주어집니다. 1 ≤ K ≤ N ≤ 10,000, 무게는 1~1,000의 정수입니다.',
    output:'가능한 최소 허용 무게를 출력하세요.',
    samples:samples('5 2\n3 1 4 1 5','8','4 4\n7 1 9 3','9'),
  },
  {
    id:'CS-307', title:'경보가 늦게 도착하는 곳', level:'중급', concept:'그래프', topicId:'algo-dijkstra', tags:['다익스트라','최단 거리','가중치'],
    statement:'1번 중계소가 시각 0에 경보를 보냅니다. 각 중계소는 처음 받은 즉시 연결된 모든 단방향 회선으로 경보를 보냅니다. 모든 중계소가 경보를 받는 최초 시각을 구하세요.',
    input:'첫 줄에 중계소 수 N과 회선 수 M, 다음 M줄에 출발점 u, 도착점 v, 소요 시간 w가 주어집니다. 중계소 번호는 1~N, 1 ≤ N ≤ 100, 0 ≤ M ≤ 1,000, 1 ≤ w ≤ 1,000인 정수입니다. 같은 두 지점 사이에 여러 회선이 있을 수 있습니다.',
    output:'모두 받는 시각을 출력하세요. 받지 못하는 곳이 있으면 −1을 출력하세요.',
    samples:samples('4 5\n1 2 8\n1 3 2\n3 2 1\n2 4 3\n1 4 9','6','3 2\n1 2 3\n3 1 1','-1'),
  },
  {
    id:'CS-308', title:'수중 탐사로의 표본', level:'중급', concept:'동적 계획법', topicId:'algo-dp', tags:['DP','격자','경로'],
    statement:'왼쪽 위 칸에서 시작해 오른쪽이나 아래로 한 칸씩 이동하여 오른쪽 아래 칸까지 갑니다. −1인 칸은 통과할 수 없습니다. 출발과 도착을 포함해 방문한 칸에서 모을 수 있는 표본 수의 최댓값을 구하세요.',
    input:'첫 줄에 행 수 R과 열 수 C, 다음 R줄에 각 행의 정수 C개가 주어집니다. 1 ≤ R, C ≤ 100, 각 값은 −1 또는 0~1,000입니다. 출발과 도착은 막혀 있지 않습니다.',
    output:'최대 표본 수를 출력하세요. 길이 없으면 −1을 출력하세요.',
    samples:samples('3 3\n2 3 1\n1 -1 5\n4 2 3','14','2 2\n0 -1\n-1 4','-1'),
  },
];

export type BankFilter = { level?: Level; concept?: Concept; query?: string };
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');

export function findProblems({ level, concept, query = '' }: BankFilter = {}) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  return problemBank.filter(item => {
    if ((level && item.level !== level) || (concept && item.concept !== concept)) return false;
    const topic = getLearningTopicById(item.topicId);
    const fields = [item.id, item.title, item.concept, item.level, ...item.tags, item.statement, item.input, item.output,
      topic?.title ?? '', topic?.englishTitle ?? ''].map(normalize);
    return terms.every(term => fields.some(field => field.includes(term)));
  });
}
