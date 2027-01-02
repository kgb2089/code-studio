/** 오른쪽 학습 화면의 세 묶음. 배우기만 주제를 보여 주고, 나머지는 여는 단추를 모아 둔다. */
export type Hub = 'learn' | 'solve' | 'record';
export const hubNames: Record<Hub, string> = { learn: '배우기', solve: '문제 풀기', record: '기록' };
/** 기능마다 자리를 하나만 둔다. 화면 설명의 id는 앞에 learn-을 붙인 것이다. */
export const hubLists = {
  solve: [['풀어 보기', [['bank', '문제은행', '주제마다 10문제를 코드로 풀기'], ['fix', '틀린 풀이 고치기', '잘못된 곳을 찾아 고치기'], ['hand', '손으로 추적하기', '실행하지 않고 값을 표에 적기']]],
    ['시험과 내 문제', [['exam', '모의시험', '시간을 재고 풀기'], ['own', '내 문제', '직접 만들거나 받은 문제 모음'], ['ask', 'AI에게 문제 받기', '새 문제를 받아 검사하고 담기']]]],
  record: [['다시 보기', [['today', '오늘의 복습', '틀렸던 문제를 며칠 뒤에 다시'], ['notes', '오답 노트', '예측 연습에서 틀린 답과 까닭']]],
    ['돌아보기', [['week', '주간 학습 보고서', '한 주에 푼 것과 많이 틀린 주제'], ['dashboard', '대시보드', '진도와 하루 목표, 최근 7일'], ['book', '내 교재', '담아 둔 코드와 결과, 필기']]]],
} as const;
/** SQL 실습은 이론 공간의 데이터베이스 곁에 있다. 이론을 숨겼을 때만 문제 풀기에 나온다. */
export const sqlRow = ['sql', 'SQL 실습', '질의를 써서 바로 실행하기'] as const;
type ListedId = typeof hubLists[keyof typeof hubLists][number][1][number][0];
export type HubId = ListedId | typeof sqlRow[0];
export const hubIds: ListedId[] = Object.values(hubLists).flatMap(groups => groups.flatMap(([, rows]) => rows.map(([id]) => id)));
export const hubOf = (id: string): Hub => (Object.keys(hubLists) as (keyof typeof hubLists)[]).find(hub => hubLists[hub].some(([, rows]) => rows.some(([row]) => row === id))) ?? 'learn';
