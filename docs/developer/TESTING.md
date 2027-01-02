# 검증 절차와 기준 결과

2026-12-31 · 앱 v1.0.0 · 5차 개발 140단계 완료 · 139단계까지 배포 완료 [42bcdf5](https://github.com/kgb2089/code-studio/commit/42bcdf516d6d25f669581fc4e0dd0306995cceb7) · 140단계는 배포 전

## 재현 순서

새 작업 사본에서는 루트에서 `npm ci`로 잠금 파일의 의존성을 설치한다. 4단계와 5단계에서는 `npm ci --offline --no-audit --no-fund --ignore-scripts`로 작업 사본과 최종 ZIP의 의존성을 설치했다. 오프라인 설치는 이미 필요한 패키지가 있을 때만 가능하다. 배포 워크플로의 Node.js는 22다.

```sh
npm run build
npm test
node scripts/check-offline.mjs
npm run preview
```

build는 prebuild 엔진 복사, TypeScript 검사, Vite 번들, 오프라인 목록 생성을 포함한다. preview는 빌드 결과를 브라우저로 확인하는 별도 절차다. 6단계에서는 별도 임시 프로필로 빌드 결과도 확인했다. 개발 중 특정 파일만 검사하려면 `npm test -- tests/learning-and-utils.test.ts`처럼 지정한다.

## 자동 검증 결과

| 테스트 파일 | 통과 | 무엇을 확인했는가 |
|---|---:|---|
| [python-engine](../../tests/python-engine.test.ts) | 5 | 표준 입출력, 배열과 재귀, 예외 위치, 추적 |
| [c-engine](../../tests/c-engine.test.ts) | 6 | 컴파일과 실행, 입출력, 정렬, 포인터, 진단과 계측 |
| [learning-and-utils](../../tests/learning-and-utils.test.ts) | 7 | 주제 수, 정렬·탐색·배낭·퀸, 포맷터, JSZip 읽기와 쓰기 |
| [all-examples-sim](../../tests/all-examples-sim.test.ts) | 2 | 언어별 28개 예제와 경계 사례를 순회해 추적과 표본 렌더링 확인 |
| [restore](../../tests/restore.test.ts) | 9 | 양쪽 실패 재현, 네 조합과 모듈 재시작, 지연 쓰기, 열기·쓰기 시간 초과와 커밋·재시도 |
| [restore-ui](../../tests/restore-ui.test.ts) | 7 | 확인·취소, Escape, 대기 중 pagehide와 단축키, 결과별 화면·알림, 빈 프로젝트, 오류 시 교체 차단 |
| [backup](../../tests/backup.test.ts) | 26 | 전체·단일 ZIP 내보내기와 다시 읽기, 일반 소스 ZIP, 필수 필드, 참조, 손상된 JSON·ZIP·CRC, 경로별 본문과 색인 비용 |
| [save-ui](../../tests/save-ui.test.ts) | 29 | 입력 규모별 비용, 보조 키 복구, 빠른 파일 전환, 숨김·삭제·이동·이름 변경, 수동 저장 결과와 묶음 재시도, 잘못된 이동 거부 |
| [grading-ui](../../tests/grading-ui.test.ts) | 16 | 무출력·공백·생략·실행 오류, 중복 실행, 추적 충돌, 중단·재시작, 채점 해설 갱신 |
| [runtime-control](../../tests/runtime-control.test.ts) | 5 | 준비와 실행 제한 구분, 교체된 워커의 메시지·오류 무시, 타이머 정리 |
| [offline](../../tests/offline.test.ts) | 10 | 파일 크기·해시, 재설치 실패, 제어 워커, 저장 한도, 활성화와 시간 초과 |
| [stack-sim](../../tests/stack-sim.test.ts) | 2 | C와 Python 스택 예제의 추적 및 단계별 렌더링 |
| [diagnostic-ui](../../tests/diagnostic-ui.test.ts) | 5 | 동명 파일 이동, CodeMirror 커서와 밑줄, 모호하거나 없는 경로, 해설 펼치기 |
| [project-files](../../tests/project-files.test.ts) | 13 | 실제 Clang 진단, 루트 우선, 유일한 파일명, 경로 정리와 프로젝트 범위, Python 모듈, 요청별 경로와 ID 읽기 횟수 |
| [grading](../../tests/grading.test.ts) | 3 | 시간 초과 뒤 계속 실행, 부분 결과와 집계, 도중 취소, 비교 생략과 컴파일 오류 |
| [protection-ui](../../tests/protection-ui.test.ts) | 14 | 저장 결과 네 조합, 늦은 응답, 두 탭 재시도, 이름 변경·삭제·이동·생성·가져오기, 수동 저장과 복구 창 |
| [recovery](../../tests/recovery.test.ts) | 9 | 손상과 용량 초과, 지점 정리, 전체·부분 복원, 저장소 교차 실패 뒤 재시작 |
| [backup-v2](../../tests/backup-v2.test.ts) | 20 | 다운로드와 다시 읽기, v2 세부 검증, 작은 화면의 패널 크기 조정 |
| [before-restore](../../tests/before-restore.test.ts) | 7 | 네 저장 조합, 사본 쓰기 실패, 재복원 실패, 최신 사본 선택과 재시작 |
| [backup-ui-v2](../../tests/backup-ui-v2.test.ts) | 126 | 문제은행 검색·상세·복사·초점과 데이터 보존, 목표·일별 집계·자정·삭제·백업 호환, 추천 근거·다시 풀기·초점·해결·삭제·복원, 다운로드 URL 해제, 오답 채점·복원과 삭제·초점, 알림 타이머 해제, 대시보드 집계·이동·키보드·입력 초안과 복원, 진도 복원·취소·초기화와 실제 ZIP 왕복, 자동 재생 중 패널 닫기, 검색과 미리보기, 취소와 추가, 재시작·되돌리기, 손상, 빈 목록, v1·v2 복원 후 그래프 실습과 오류 해설, 창 너비·테마·학습 조작, 중복 경로와 폴더 이동 |
| [engine-accuracy](../../tests/engine-accuracy.test.ts) | 126 | 학습 목록 1건, 일반·추적·기대 출력 대조 56건, 상태·입력·종료·오류·한도·채점 40건, 해설 17건 |
| [c-multiline-array](../../tests/c-multiline-array.test.ts) | 18 | 여러 줄 선언의 초기값, 첫 변경, 주소·범위, 줄 번호·진단, 단계 제한, 기본 화면의 배열 구분 |
| [c-matrix](../../tests/c-matrix.test.ts) | 37 | 2차원 배열의 초기값·대입·행과 열·주소·강조, 반복문, 함수와 범위, 표시 한도, 진단과 배낭 문제, 한 줄 함수와 동명 변수, 버튼·방향키 |
| [c-scope](../../tests/c-scope.test.ts) | 22 | 중첩 블록, 분기, 재귀, 동명 변수와 포인터, 배열의 복귀 및 강조, 단계 제한 |
| [c-array-pointers](../../tests/c-array-pointers.test.ts) | 21 | 원소별 주소, 대상 이동과 간접 대입, 겹치는 이름, NULL, 한도와 자료형, 한 줄 함수, 이전 로그 |
| [python-list-references](../../tests/python-list-references.test.ts) | 34 | 리스트의 공유·복사·참조 종료, 추가·삭제와 교환, 내부 행과 표시 한도, 호출과 핵심 변화 |
| [python-dictionaries](../../tests/python-dictionaries.test.ts) | 38 | 공유·복사·재합류, 키별 변화, 내부 객체, 같은 표시의 키와 순서·한도, 호출과 그래프 |
| [graph-trace](../../tests/graph-trace.test.ts) | 32 | Python·C17 그래프, 방향과 비용, 거리와 방문 순서, 재귀 복귀, 표시 한도와 예외 |
| [linked-list](../../tests/linked-list.test.ts) | 43 | Python·C17 연결 리스트의 기록·화면, 앞쪽 삽입·삭제, 별칭, 순환과 공유, 양방향 및 학습 입력 |
| [linear-trace](../../tests/linear-trace.test.ts) | 45 | Python·C17 스택·큐·원형 큐·덱의 순서, 실제 인덱스와 포인터, 중복값과 기록 한도, 학습 입력 |
| [tree-trace](../../tests/tree-trace.test.ts) | 54 | 이진 트리·탐색 트리의 실제 연결, 순회와 탐색 경로, 학습의 빈 자리·깊이·중복과 오류 |
| [recursion](../../tests/recursion.test.ts) | 54 | 진입 인자, 호출별 변수, 기저 조건, 실제 반환 순서, 두 갈래 호출과 학습 모형, 예외·한도 |
| [memory](../../tests/memory.test.ts) | 54 | Python 객체와 이름, C17 주소와 수명, 재할당·한도, 두 언어 실습과 파일명 충돌 |
| [prediction](../../tests/prediction.test.ts) | 46 | 두 언어의 모든 예측 시점, 실행 결과, 값과 대상, 무효 기록 |
| [prediction-ui](../../tests/prediction-ui.test.ts) | 14 | 선택과 재도전, 문제 전환, 편집기 결과 보존, 중단·잠금·늦은 응답 |
| [recursion-prediction](../../tests/recursion-prediction.test.ts) | 122 | 0!~7!과 fib(0)~fib(7)의 일반·추적 실행, 부모·분기·복귀 순번, 잘림·손상 검사 |
| [recursion-prediction-ui](../../tests/recursion-prediction-ui.test.ts) | 41 | 두 재귀 유형 노트 재도전, 호출별 입력과 인자별 선택, 항목별 비교, 재시도, 언어·입력 전환과 늦은 응답 |
| [fib-comparison](../../tests/fib-comparison.test.ts) | 78 | 두 언어의 실행과 추적, 호출 횟수·재사용 출처, 표 변화, 초기화와 불완전한 기록 |
| [fib-comparison-ui](../../tests/fib-comparison-ui.test.ts) | 19 | 비교 표와 복귀별 이동, 재실행·실패, 언어·입력 전환과 예측 답 유지 |
| [fib-tabulation](../../tests/fib-tabulation.test.ts) | 78 | 메모와 상향식 DP의 실제 실행, 첫 저장 순서, 표 사본과 반환값, 불완전한 추적 |
| [fib-tabulation-ui](../../tests/fib-tabulation-ui.test.ts) | 18 | 저장 순서와 합, 탐색과 경계, 입력·언어 변경, 중단 후 재실행과 이전 예측 유지 |
| [fib-space](../../tests/fib-space.test.ts) | 115 | 두 언어의 표와 변수, 대입 순서와 합, 반환값과 손상 기록, 갱신 예측 출제와 항목별 채점 |
| [fib-space-ui](../../tests/fib-space-ui.test.ts) | 48 | 갱신 재도전, 항 번호와 유지한 개수, 갱신 예측과 해설, 이동 경계, 답안 유지, 입력 변경, 늦은 응답과 재시도 |
| [knapsack](../../tests/knapsack.test.ts) | 183 | 입력과 조합 전수 비교, 두 언어의 표와 배열, 순서 오류·잘림·후보 검증 |
| [knapsack-ui](../../tests/knapsack-ui.test.ts) | 35 | 선택 예측 노트와 해결, 칸 이동, 참조 표시, 선택 예측과 수정, 언어 전환, 예제 복사와 재시도 |
| [sort-comparison](../../tests/sort-comparison.test.ts) | 78 | 여섯 정렬의 집계와 결과, 입력 범위, 두 언어의 실제 실행과 오류 출력 |
| [sort-comparison-ui](../../tests/sort-comparison-ui.test.ts) | 23 | 같은 입력 유지, 순서와 주제 변경, 단계별 누계, 코드 복사, 중단과 재시도 |
| [graph-comparison](../../tests/graph-comparison.test.ts) | 59 | 경로와 거리, 순서와 단계, 입력 검증, Python·C17 실행과 실패 판정 |
| [graph-comparison-ui](../../tests/graph-comparison-ui.test.ts) | 22 | 이웃 순서와 목표, 단계 이동, 입력 유지, 코드 복사와 재시도 |
| [diagnostic-help](../../tests/diagnostic-help.test.ts) | 53 | 언어별 해설, 원문 보존, 우선순위, 실행 종료와 채점 구분 |
| [diagnostic-help-ui](../../tests/diagnostic-help-ui.test.ts) | 8 | 원문과 위치, 탭 이동, 메모·경고 구분, 잘못된 위치 생성 방지와 초기화 |
| [hash-lab](../../tests/hash-lab.test.ts) | 20 | 네 방법의 길과 횟수, 삭제 표시, 가득 찬 표, 임의의 할 일 300개를 집합과 대조, 예측의 답, Python·C17 출력 대조, 주제 28개 유지 |
| [deep-lab-ui](../../tests/deep-lab-ui.test.ts) | 7 | 여는 때, 단계 이동, 입력 오류, 예측, 재생, 코드 대조, 복사와 저장 형식 보존 |
| [heap-lab](../../tests/heap-lab.test.ts) | 18 | 넣기·꺼내기의 배열과 횟수, 방법마다 임의의 할 일 300개를 정렬 목록과 대조, 힙의 순서, 배열과 트리의 표시 일치, 예측의 답, Python·C17 출력 대조, 노드 겹침 |
| [avl-lab](../../tests/avl-lab.test.ts) | 16 | 네 가지 회전, 지운 뒤 두 번 이상의 회전, 지우기의 세 경우, 방법마다 임의의 할 일 500개를 집합과 대조, 높이와 균형, 예측의 답, Python·C17 출력 대조 |
| [mst-lab](../../tests/mst-lab.test.ts) | 13 | 순환 제외와 n-1개에서 멈춤, 끊어진 그래프, 임의의 그래프 200개를 모든 부분집합과 대조, 묶음 표시, 예측의 답, Python·C17 출력 대조, 그래프 그림 |
| [dp-labs](../../tests/dp-labs.test.ts) | 19 | 행렬 순서 200개를 모든 곱셈 순서와, 증가 부분 수열과 공통 부분 수열을 각각 300개씩 모든 부분 수열과 대조, 저장 칸 수, 예측의 답, Python·C17 출력 대조 |
| [live-input](../../tests/live-input.test.ts) | 28 | 두 언어의 실제 엔진으로 한 줄·여러 줄·끝까지 읽기, 입력 끝, 추적과 중단점, 통로가 끊기거나 다시 시작한 경우, 실제 sw.js의 전달과 시간 초과 |
| [live-input-ui](../../tests/live-input-ui.test.ts) | 22 | 입력 보내기, 한글 조합, 중단과 시간 초과, 적어 둔 값과의 선택, 채점 분리, 저장하지 않음, 화면 키보드, 좁은 화면, 시간 제한 |
| [grammar-content](../../tests/grammar-content.test.ts) | 80 | 준비된 모든 주제의 설명 예제, 정답, 틀린 코드와 고친 코드, 예시 풀이를 실제 두 엔진으로 실행, 번호와 형식, 빈칸의 값 바꾸기 |
| [grammar-records](../../tests/grammar-records.test.ts) | 34 | 기록과 읽기, 다음 버전의 번호 유지, 손상된 기록 거부, 백업 v1·v2, 하루 목표, 출력 비교와 빈칸 판정 |
| [grammar-ui](../../tests/grammar-ui.test.ts) | 14 | 메뉴와 언어, 설명 실행, 네 가지 문제 풀이, 정답 본 뒤 다시 풀기, 거르기와 이어서 하기, 기록 지우기, 저장과 재시작, 복원 안내 |
| [grammar-answers](../../tests/grammar-answers.test.ts) | 6 | 열 문제 주제의 형식과 난이도 구성, 겹치는 제목과 코드, 세 주제의 다른 풀이와 흔한 오답을 실제 엔진으로 판정, 입력을 바꾼 빈칸 |
| [grammar-input-ui](../../tests/grammar-input-ui.test.ts) | 5 | 입력 표시와 같은 입력으로 실행, 입력을 바꾼 빈칸 판정, 오류가 나는 문제, 설명 예제 |
| [grammar-python-flow](../../tests/grammar-python-flow.test.ts) | 3 | 조건문, 반복문, 문자열의 다른 풀이와 흔한 오답을 실제 엔진으로 판정 |
| [grammar-python-data](../../tests/grammar-python-data.test.ts) | 3 | 리스트와 튜플, 딕셔너리와 집합, 함수의 다른 풀이와 흔한 오답을 실제 엔진으로 판정 |
| [grammar-python-classes](../../tests/grammar-python-classes.test.ts) | 3 | 컴프리헨션, 예외 처리, 클래스의 다른 풀이와 흔한 오답을 실제 엔진으로 판정 |
| [grammar-c-basics](../../tests/grammar-c-basics.test.ts) | 3 | C17 변수와 자료형, 입출력, 연산자의 다른 풀이와 흔한 오답을 실제 컴파일러로 판정 |
| [grammar-c-flow](../../tests/grammar-c-flow.test.ts) | 3 | C17 조건문, 반복문, 함수의 다른 풀이와 흔한 오답을 실제 컴파일러로 판정 |
| [grammar-c-memory](../../tests/grammar-c-memory.test.ts) | 3 | C17 배열, 문자열, 포인터의 다른 풀이와 흔한 오답을 실제 컴파일러로 판정 |
| [c-linking](../../tests/c-linking.test.ts) | 23 | 함께 컴파일할 파일 고르기, 링크 오류의 자리, 헤더 경로, 여러 파일의 실행과 추적을 실제 컴파일러로 확인 |
| [c-linking-ui](../../tests/c-linking-ui.test.ts) | 4 | 함께 컴파일한 파일과 시작한 파일의 표시, 입력 안내, 여러 파일 가져오기 |
| [grammar-c-files](../../tests/grammar-c-files.test.ts) | 6 | 구조체, 동적 메모리, 헤더의 다른 풀이와 흔한 오답, 여러 파일로 된 코드 나누기 |
| [grammar-files-ui](../../tests/grammar-files-ui.test.ts) | 5 | 여러 파일 문제의 표시, 줄 이름, 풀이 폴더와 채점, 예제 복사 |
| [concept-guides](../../tests/concept-guides.test.ts) | 69 | 쉬운 설명의 빠진 내용, 따라가기와 확인 문제의 상태를 단계 그림과 비교 |
| [concept-guide-ui](../../tests/concept-guide-ui.test.ts) | 5 | 여섯 칸 이동, 그림으로 가기, 확인 문제, 주제 이동, 불러오기 실패 |
| [concept-guide-algorithms](../../tests/concept-guide-algorithms.test.ts) | 8 | 28개 주제의 설명, 글에 적은 횟수, 알고리즘의 예를 단계 그림에서 열기 |
| [topic-problems](../../tests/topic-problems.test.ts) | 1615 | 주제별 문제의 지문, 힌트, 두 언어 예시 풀이와 숨겨진 테스트, 느린 계산과의 비교 |
| [topic-problems-ui](../../tests/topic-problems-ui.test.ts) | 5 | 주제별 목록, 불러오기 실패, 풀이 파일과 채점, 다시 열기, 힌트 |
| [efficiency](../../tests/efficiency.test.ts) | 83 | 15개 주제의 횟수와 이론의 모양, 두 언어 프로그램의 출력, 앞서 만든 정렬 비교와의 일치 |
| [efficiency-ui](../../tests/efficiency-ui.test.ts) | 6 | 크기 늘리기와 예측, 세는 것과 방법 바꾸기, 다른 주제와 견주기, 실제 실행 대조와 실패 |
| [exam](../../tests/exam.test.ts) | 12 | 시간과 멈춤, 제출, 결과와 약한 분야, 문제 고르기, 실제 두 엔진의 채점, 손상된 기록과 백업·복원 |
| [exam-ui](../../tests/exam-ui.test.ts) | 7 | 시험 만들기, 시험용 파일과 닫힌 힌트, 멈춤과 다시 열기, 제출과 결과, 시간이 끝났을 때, 채점 이어 하기 |
| [own-problems](../../tests/own-problems.test.ts) | 16 | 번호와 저장 한도, 빠진 곳 찾기, 실제 두 엔진의 채점과 출력 채우기, 문제 파일의 검사, 손상된 자료와 백업·복원 |
| [own-problems-ui](../../tests/own-problems-ui.test.ts) | 6 | 문제 만들기와 채점, 고치기와 지우기, 쓰던 문제 이어 쓰기, 파일 내보내기와 받기, 편집기 코드 넣기 |
| [packages](../../tests/packages.test.ts) | 13 | Pyodide 목록과의 일치, 파일 검사와 이어 받기, 지우기, 엔진 교체, 실제 워커의 불러오기·추적·그림 |
| [packages-ui](../../tests/packages-ui.test.ts) | 4 | 받기와 예제 열기, 멈추기와 지우기, 오류에서 받는 화면 열기, 그림 보기와 저장 |
| [history](../../tests/history.test.ts) | 12 | 버전 남기기와 정리, 용량과 개수, 손상된 이력, 파일과 줄 견주기, 저장 실패, 프로젝트 삭제와 전체 복원 |
| [history-ui](../../tests/history-ui.test.ts) | 5 | 저절로 남기기, 견주기와 되돌리기, 지운 파일 다시 만들기, 이름 붙이기와 새 프로젝트로 열기, 저장하지 못할 때 |
| [textbook](../../tests/textbook.test.ts) | 12 | 조각 고치기와 한도, 손상된 교재, 글의 표시와 HTML, 내보내기와 다시 받기, 실제 두 엔진의 장면, 저장과 백업·복원 |
| [textbook-ui](../../tests/textbook-ui.test.ts) | 5 | 만들기와 출력 넣기, 순서와 되돌리기, 파일 주고받기, 결과와 그림 담기, 장면 담기와 전체 백업 |
| [sql](../../tests/sql.test.ts) | 15 | 질의 나누기, 실제 SQLite의 값과 되돌리기, 오류 설명, 과정 보기, 100문제의 모범 답과 틀린 답, 다른 자료로 확인, 저장과 백업·복원 |
| [sql-ui](../../tests/sql-ui.test.ts) | 5 | 실행과 저장, 되돌리기, 조인 따라가기, 문제 풀이와 기록, 내 데이터베이스와 SQL 파일, 전체 백업 |
| [ink](../../tests/ink.test.ts) | 11 | 획의 형식과 용량, 손상된 획, 점 줄이기와 지우개, 교재에 붙이기, 종이와 형광펜, 내보내기와 백업·복원, 28개 주제의 설명 담기 |
| [ink-ui](../../tests/ink-ui.test.ts) | 5 | 쓰기와 지우기, 되돌리기와 다시 열기, 펜과 손가락의 구분, 편집기의 코드, 학습 그림과 설명, 한도 |
| [compat](../../tests/compat.test.ts) | 13 | 배포했던 여섯 버전의 실제 백업 읽기, 저장과 다시 백업, 손대지 않은 파일 확인 |
| [ink-fit](../../tests/ink-fit.test.ts) | 5 | 화면 폭마다 필기 종이가 차지하는 자리 |
| [merge](../../tests/merge.test.ts) | 19 | 파일·프로젝트 짝짓기와 고르기, 기록과 내 문제, 두 기기를 차례로 합친 결과, 배포했던 여섯 버전의 백업끼리 합치기 |
| [merge-ui](../../tests/merge-ui.test.ts) | 5 | 다른 파일 비교와 고르기, 되돌리기, 그만두기, 저장과 읽기 실패 |
| [help](../../tests/help.test.ts) | 10 | 단추 표시와 설명의 짝, 번호와 카드의 자리, 무작위 배치 400가지 |
| [help-ui](../../tests/help-ui.test.ts) | 6 | 번호와 구역 넘기기, 접힌 구역 펴기와 되돌리기, 숨긴 단추, 직접 누르기, 앱을 바꾸지 않음 |
| [help-windows](../../tests/help-windows.test.ts) | 23 | 창마다 표시와 설명의 짝, 글의 길이, 본 화면과 섞이지 않음 |
| [help-windows-ui](../../tests/help-windows-ui.test.ts) | 5 | 창에서 열고 닫기, 화면마다 다른 설명, 창의 단추가 눌리지 않음, 되풀이되는 단추와 접힌 칸 |
| [today](../../tests/today.test.ts) | 19 | 틀린 문제 모으기, 다시 낼 날, 하루 몫, 손상된 기록과 합치기 |
| [today-storage](../../tests/today-storage.test.ts) | 5 | 저장, 백업, 이전 백업, 손상된 백업과 합치기 안내 |
| [today-ui](../../tests/today-ui.test.ts) | 6 | 네 갈래의 문제 풀기, 새 풀이 파일과 채점, 적지 않는 경우 |
| [reading](../../tests/reading.test.ts) | 16 | 시간과 답, 문제 고르기, 168문제의 정답 채점, 손상된 기록, 백업과 합치기 |
| [reading-ui](../../tests/reading-ui.test.ts) | 7 | 시험 만들기, 답 저장과 이어 하기, 결과와 해설, 시간 끝, 멈춘 채점 |
| [own-exam](../../tests/own-exam.test.ts) | 7 | 없어진 문제, 채점과 이름 기록, 약한 분야, 손상된 기록, 합치면서 바뀐 번호 |
| [own-exam-ui](../../tests/own-exam-ui.test.ts) | 4 | 문제 고르기, 섞어 내기, 시험 중 잠금, 지운 뒤의 결과 |
| [find](../../tests/find.test.ts) | 39 | 설명의 위치와 나오는 때, 할 일의 순서, 평소 말로 찾기, 조사와 낱자, 학습 주제 |
| [find-ui](../../tests/find-ui.test.ts) | 7 | 찾기 창, 본 화면과 창으로 가기, 없는 단추 안내, 초점, 저장하지 않음 |
| [tour](../../tests/tour.test.ts) | 7 | 가리키는 단추, 글의 길이, 해냈는지 판단하기 |
| [tour-ui](../../tests/tour-ui.test.ts) | 5 | 끝까지 따라 하기, 그만두기와 남기기, 다른 파일, 오류, 학습 모드 |
| [js-inspect](../../tests/js-inspect.test.ts) | 3 | 실제 Node.js의 출력 모양과 비교 |
| [js-runner](../../tests/js-runner.test.ts) | 41 | 실제 Node.js와 결과 비교, 오류 위치, 여러 파일, 입력과 한도 |
| [js-app](../../tests/js-app.test.ts) | 15 | 언어 구분, 백업과 교재, 오류 해설, 코드 정리, 차단, 워커와 화면 |
| [js-trace](../../tests/js-trace.test.ts) | 48 | 추적한 결과와 실제 Node.js 비교, 단계와 값, 중단점과 조건, 기록에서 찾기 |
| [js-trace-view](../../tests/js-trace-view.test.ts) | 10 | 그림, 변수 관찰, 전후 비교, 교재에 담기, 앱에서 중단점 쓰기 |
| [js-problems](../../tests/js-problems.test.ts) | 40 | 280문제의 시작 코드와 예시 풀이를 예시·숨겨진 테스트로 실행, 파일 이름, 시험과 내 문제의 기록 |
| [js-problems-ui](../../tests/js-problems-ui.test.ts) | 3 | 풀이 만들기와 채점, 언어 옮기기, 해설, 모의시험 |
| [fix-exercises](../../tests/fix-exercises.test.ts) | 73 | 56개를 세 언어로 실행해 예시 통과, 숨겨진 테스트 실패와 달라지는 입력, 까닭과 파일 이름 |
| [fix-records](../../tests/fix-records.test.ts) | 5 | 고른 횟수와 고친 때, 손상된 기록, 백업과 합치기 |
| [fix-ui](../../tests/fix-ui.test.ts) | 4 | 목록과 파일 만들기, 입력 찾기부터 채점까지, 되돌리기, 주제별 보기 |
| [ask](../../tests/ask.test.ts) | 30 | 요청문, 붙여넣은 글 읽기, 세 언어의 실제 실행과 비교, 받지 않는 까닭, 저장과 문제 파일 |
| [ask-ui](../../tests/ask-ui.test.ts) | 5 | 요청문 복사부터 받아서 채점까지, 답이 다른 문제, 막힌 클립보드, 자주 틀린 주제 |
| [cs-content](../../tests/cs-content.test.ts) | 1004 | 과목과 번호, 모든 과목의 문제마다 답과 힌트, 계산 문제의 검산, 숫자와 용어 읽기 |
| [cs-engine](../../tests/cs-engine.test.ts) | 12 | 여섯 가지 계산을 정해 둔 값과 새 값 200가지로 확인, 두 스레드의 모든 차례 |
| [cs-ui](../../tests/cs-ui.test.ts) | 13 | 설명부터 채점까지, 다섯 종류의 문제, 실습 여섯 가지, 숨기기, 복습, 백업과 합치기 |
| [cs-arch](../../tests/cs-arch.test.ts) | 13 | 여섯 가지 계산을 정해 둔 값과 새 값으로 확인, 60문제 가운데 계산 문제의 검산 |
| [cs-subjects-ui](../../tests/cs-subjects-ui.test.ts) | 78 | 과목 고르기, 과목마다 실습을 끝까지 하기, 새 값, 비트 만들기 |
| [cs-net](../../tests/cs-net.test.ts) | 14 | 여섯 가지 계산을 비트 계산, 플로이드-워셜과 견주어 확인, 60문제 가운데 계산 문제의 검산, 고를 것 만들기 |
| [cs-data](../../tests/cs-data.test.ts) | 16 | 여섯 가지 계산을 모든 경우와 견주어 확인, 정규화한 표를 다시 이어 원래 표와 비교, 계산 문제의 검산, 서술형의 기준과 점수 |
| [cs-essay-ui](../../tests/cs-essay-ui.test.ts) | 3 | 쓰기 전에 막기, 힌트, 스스로 채점하기, 고쳐 쓰기, 쓰던 글 남기기 |
| [hand-exercises](../../tests/hand-exercises.test.ts) | 75 | 30문제의 60개 코드를 실제로 추적해 정답 표와 대조, 두 언어의 뜻과 표의 크기 |
| [hand-records](../../tests/hand-records.test.ts) | 36 | 값이 바뀐 줄 고르기, 처음 틀린 줄과 값의 비교, 기록, 백업과 합치기 |
| [hand-ui](../../tests/hand-ui.test.ts) | 4 | 적고 채점하기, 줄 번호 스스로 적기, 답 보기, 내 코드로 연습하기 |
| [exam-scope](../../tests/exam-scope.test.ts) | 162 | 주제마다 표시가 하나씩 있는지, 학년도와 나온 모양의 형식, 기출이 없는 주제의 목록 |
| [exam-scope-ui](../../tests/exam-scope-ui.test.ts) | 3 | 목록의 표시와 기출만 보기, 주제 맨 위의 안내, CS 이론에서 돌아오기 |
| [cs-essays](../../tests/cs-essays.test.ts) | 27 | 18문제의 만점과 기준, 모범 답안의 값을 앱의 계산기로 다시 구해 견주기, 보강한 설명 |
| [cs-os-more](../../tests/cs-os-more.test.ts) | 19 | 실습 여덟 가지 계산을 새 값 150벌로 확인, 세마포어의 모든 실행 차례, 계산 문제의 검산 |
| [cs-os-more-ui](../../tests/cs-os-more-ui.test.ts) | 7 | 네 주제의 설명, 실습의 모든 방법과 문제, 좀비와 고아, 교착 상태 만들기와 되돌리기 |
| [cs-logic](../../tests/cs-logic.test.ts) | 15 | 코드 변환과 가감산기의 모든 경우, 줄인 식과 원래 함수 견주기, 여기표와 특성표, 계산 문제의 검산 |
| [cs-logic-ui](../../tests/cs-logic-ui.test.ts) | 6 | 세 주제의 실습을 새 값으로 되풀이, 카르노 맵 묶기, 뒤집힌 비트 고치기, 카운터 설계 |
| [cs-machine](../../tests/cs-machine.test.ts) | 13 | 스택 계산과 식의 값 견주기, 주소 지정, 서브루틴, 마이크로 연산의 결과, 시프트 256가지, 인터럽트의 차례, 계산 문제의 검산 |
| [cs-machine-ui](../../tests/cs-machine-ui.test.ts) | 7 | 세 주제의 실습을 새 값으로 되풀이, 스택과 레지스터의 변화, 겹친 인터럽트 |
| [cs-net-more](../../tests/cs-net-more.test.ts) | 18 | 라인 코딩, 저장 후 전달, 검사합, CRC 나눗셈 견주기, CSMA와 무선 LAN, 단편화, NAT, 레이블 표, RSA, 계산 문제의 검산 |
| [cs-net-more-ui](../../tests/cs-net-more-ui.test.ts) | 9 | 네 주제의 실습을 새 값으로 되풀이, 전압, CRC, 검사합, 조각의 머리말, 서명에 쓰는 열쇠 |
| [cs-design](../../tests/cs-design.test.ts) | 10 | 대응수, 표로 바꾼 결과의 키, 데이터 독립성, 질의와 NULL의 결과를 SQLite와 견주기, 참조 동작, 뷰, 권한 |
| [cs-design-ui](../../tests/cs-design-ui.test.ts) | 5 | 두 주제의 실습을 새 값으로 되풀이, 표로 바꾸기, 실행 차례, 권한 거두기 |
| [sidebar-learning-ui](../../tests/sidebar-learning-ui.test.ts) | 5 | 세 분야의 모든 주제, 고른 주제 알리기, 지금 주제와 맞힌 수, 함께 찾기, 오른쪽 따라가기와 숨긴 CS 이론 |
| [study-hub-ui](../../tests/study-hub-ui.test.ts) | 18 | 묶음마다 기능 한 번씩, 창 11개를 열고 닫기, 다녀와도 남는 단계와 문법, 대시보드에서 돌아오기, 주제 안의 이동 단추, 목록을 여는 단추, 남은 문제 수 |
| [cs-ai](../../tests/cs-ai.test.ts) | 13 | 네 가지 계산과 40문제의 답 다시 구하기, 알려진 상태 수와 걸음 수, 전부 뒤진 결과와 A*·알파베타 견주기, 임의 값의 조건 |
| [cs-ai-ui](../../tests/cs-ai-ui.test.ts) | 5 | 실습 12가지를 새 값으로 끝까지, 틀린 선택의 까닭, 세 방법의 방문 차례, 값 가리기와 자른 가지 표시 |
| [cs-ai-logic](../../tests/cs-ai-logic.test.ts) | 12 | 되추적과 가장 앞선 답, 영역을 줄여도 남는 답, 진리표와 논법을 모든 경우로 확인, 전향과 후향의 같은 목표, 문장과 식의 뜻, 단일화, 30문제의 답 |
| [cs-ai-logic-ui](../../tests/cs-ai-logic-ui.test.ts) | 5 | 되돌아가기와 지운 값, 가린 칸, 전제와 오류의 이름, 늘어나는 사실과 줄어드는 목표, 반례와 단일화 |
| [cs-ai-learn](../../tests/cs-ai-learn.test.ts) | 13 | 학습의 종류와 표의 레이블, 오차 곡선, 가까운 차례와 다수결, k-평균이 멈추는 조건, 혼동 행렬, 퍼셉트론 학습, 하나로는 안 되는 XOR, 30문제의 답 |
| [cs-ai-learn-ui](../../tests/cs-ai-learn-ui.test.ts) | 5 | 열의 구실, 고른 모델 표시, 이웃과 중심의 그림, 행렬과 비율, 가린 값과 바뀌는 가중치 |
| [more-sorts](../../tests/more-sorts.test.ts) | 12 | 임의의 줄 120개에서 정렬 결과, 간격마다의 순서, 비교와 이동의 수, 통에 든 차례, 입력 범위, 진도 읽기, 통 그림의 이름과 입력 오류 |
| [more-designs](../../tests/more-designs.test.ts) | 12 | 임의의 횟수 80가지에서 비트 수가 가장 적은지, 접두 코드인지, 임의의 그래프 80개에서 최단 거리와 칸 고치기, 입력 확인, 진도, 부분 배낭의 계산, 두 그림의 이름 |
| [grammar-c-more](../../tests/grammar-c-more.test.ts) | 15 | 두 주제의 다른 풀이와 흔한 오답, 설명의 코드 11개를 실행 추적한 결과, 만든 파일이 남지 않는 것, 프로젝트의 txt 파일 읽기 |
| [last-topics](../../tests/last-topics.test.ts) | 14 | 임의의 두 식 120가지에서 합과 노드 수, 임의의 배낭 150가지에서 답과 한계, 꺼내는 차례, 입력 확인, 진도, 동적 해싱의 표, 두 그림의 이름 |
| [exam-gaps](../../tests/exam-gaps.test.ts) | 10 | FAT에 블록 더하기와 위치 계산, 두 방식의 시간표, 순서 번호의 수, 차분 맨체스터, 캐시의 주소 나누기, 규칙을 쓴 차례, 정의역과 진릿값, 집단마다의 재현율 |
| [cs-software](../../tests/cs-software.test.ts) | 10 | 하루씩 흘려 본 일정과 여유, 설명의 표, 지나간 줄과 갈래, 순환 복잡도의 두 계산, 경계값, 스텁과 드라이버의 수, 30문제의 계산과 답 |
| [cs-software-ui](../../tests/cs-software-ui.test.ts) | 13 | 세 주제의 모든 방법을 끝까지, 이른 시작과 늦은 시작, 지나간 길, 가짜 모듈 |
| [exam-weight](../../tests/exam-weight.test.ts) | 5 | 중요도의 셈, 지난 기출로 짚어 본 비율, 놓는 차례, 설명과 목록의 표시 |
| [cs-software-more](../../tests/cs-software-more.test.ts) | 16 | 상황을 나누는 일곱 실습, 비용과 위험의 셈, 자료 사전, 팬인과 팬아웃, 상태 기계, 다형성, 50문제의 계산과 답 |
| [grammar-scope-ui](../../tests/grammar-scope-ui.test.ts) | 2 | 문법 26주제의 표시, Python이 나온 해로 세기, 바탕 주제, 중요도가 높은 주제 |
| [cs-discrete](../../tests/cs-discrete.test.ts) | 17 | 진리표, 모든 함수와 관계를 세어 본 답, 추이 폐쇄, 분할의 수, 하세 도표, 오일러 경로, 동형의 수, 평면 그림의 겹침, 채색수 |
| [cs-discrete-ui](../../tests/cs-discrete-ui.test.ts) | 14 | 여덟 주제의 모든 실습을 끝까지 하기, 집합, 재귀식, 행렬, 묶음, 한붓그리기, 채색의 화면 |
| [cs-ethics](../../tests/cs-ethics.test.ts) | 18 | 열 가지 상황 나누기, 저작물 이용의 까닭과 결론, CCL 여섯 가지, 동의서, 임시조치의 기간, 집단별 비율, 법의 확인 날짜 |
| [cs-ethics-ui](../../tests/cs-ethics-ui.test.ts) | 11 | 일곱 주제의 모든 실습을 끝까지 하기, 허락 따지기, CCL 읽기, 동의서 고치기, 삭제 요청과 공정성의 화면 |
| [cs-lang](../../tests/cs-lang.test.ts) | 17 | 여섯 가지 상황 나누기, 좌측 유도, 두 나무의 값, 자료형 동치, 단락 평가와 결합 방향, 힙의 상태, 참조 영역, 두 링크, 매개변수를 넘기는 네 방법 |
| [cs-lang-ui](../../tests/cs-lang-ui.test.ts) | 13 | 일곱 주제의 모든 실습을 끝까지 하기, 자라는 나무, 불리지 않은 함수, 힙의 자리, 두 영역의 출력, 정적 링크, 전달 방법의 화면 |
| [cs-system](../../tests/cs-system.test.ts) | 17 | 여섯 가지 상황 나누기, 설명의 기계어를 실행한 결과, 스택 프레임, 분기 거리, 구조체의 주소, 기호표와 링커, 부모와 자식의 변수, 파일의 번호와 위치 |
| [cs-system-ui](../../tests/cs-system-ui.test.ts) | 11 | 여섯 주제의 모든 실습을 끝까지 하기, 구조체의 주소, 분기, 스택, 기호표와 링커, 두 프로세스와 파일 위치의 화면 |
| [js-hidden](../../tests/js-hidden.test.ts) | 6 | 고르는 언어와 읽는 언어, 사용법과 첫 화면의 글, 언어 단추와 상태, 문제은행과 모의시험의 언어, 이전 .js 파일의 실행, 풀어 둔 문제의 언어 |
| [topic-order](../../tests/topic-order.test.ts) | 7 | 빠진 주제와 앞뒤 차례, 두 언어의 짝, 클록·서브넷·경로 집약의 답을 따로 만든 계산으로 확인 |
| [language-follow-ui](../../tests/language-follow-ui.test.ts) | 3 | 위쪽 언어를 따르는 문법 목록과 주제, 예제 코드, 언어만 바꾸었을 때의 기록 |
| [fib-search](../../tests/fib-search.test.ts) | 16 | 피보나치 탐색의 자리와 견준 횟수, 예측의 답, 입력 오류, 두 언어 코드의 실제 출력 |
| [space-ui](../../tests/space-ui.test.ts) | 18 | 두 공간을 오갈 때의 코드와 단축키, 이론을 숨겼을 때, 이어서 배우기와 다음 과목, 용어 찾기, 복습 알림, 폴더 펼치기와 관리, 백업 다시 읽기 |
| [brand](../../tests/brand.test.ts) | 4 | 화면과 설치 정보의 이름, 아이콘 파일과 크기, 바꾸지 않은 주소와 저장 이름 |
| [safe-top](../../tests/safe-top.test.ts) | 10 | 위쪽을 비우는 높이를 한 곳에서 정하는지, 모든 창이 그 아래에서 시작하는지, 설명 카드의 자리 |
| [app-update](../../tests/app-update.test.ts) | 14 | 저절로 바꾸는 때와 알리는 때, 횟수 제한, 실패와 다른 탭, 지금 버전과 README의 번호, 보던 이론으로 돌아오기 |
| [phone-layout](../../tests/phone-layout.test.ts) | 4 | 휴대폰 세 크기에서 코드와 결과 칸이 지키는 높이, 학습 화면과 iPad 배치는 그대로인지 |
| [service-worker](../../tests/service-worker.test.ts) | 7 | 바뀐 파일만 받기, 함께 받는 수와 비율, 끊긴 뒤 이어받기, 옛 화면 다시 열기, 새 화면과 처음 설치는 그대로인지 |
| [cs-education](../../tests/cs-education.test.ts) | 15 | 주제와 문제 종류의 수, 근거 표시, 고시문에서 따온 말, 나온 학년도, 답을 다른 방법으로 확인하기, 학생 코드의 결과, 백업 |
| [cs-education-ui](../../tests/cs-education-ui.test.ts) | 14 | 설명 뒤에 바로 문제로 가는지, 모든 문제가 열리는지, 정보통신윤리로 이어지는지, 빈칸 뒤의 글 |
| [week](../../tests/week.test.ts) | 48 | 월요일 시작, 푼 횟수 세기와 지난날 되살리기, 지난주와 견주기, 합이 맞는지, 손상된 기록, 백업과 합치기 |
| [week-ui](../../tests/week-ui.test.ts) | 10 | 보고서의 숫자와 지난주로 가기, 주제로 바로 가기, 문제를 풀면 쌓이는지, 이론 숨기기 |
| [run-diff](../../tests/run-diff.test.ts) | 149 | 예제 28개와 예시 풀이 24개에 뜻이 바뀌지 않는 수정을 해도 차이 없음, 틀린 풀이 24개를 고친 경우, 갈라진 줄과 값, 이름 변경, 주소와 초기화하지 않은 값, 한도와 오류 |
| [run-diff-ui](../../tests/run-diff-ui.test.ts) | 8 | 자동 기억과 고정, 같은 입력으로 이어서 실행, 달라진 곳 이동, 중단, 결과 비우기, 파일별 기억, 저장소 보존과 재시작 |
| [record-search](../../tests/record-search.test.ts) | 124 | 예제 28개와 예시 풀이 24개에서 조건부 중단점의 실제 결과와 기록 검색 대조, 큰 수·문자열·중첩 자료, 기록에 없는 값, 두 시점의 차이 |
| [record-search-ui](../../tests/record-search-ui.test.ts) | 8 | 줄과 조건으로 찾기, 이전·다음, 오류와 확인하지 못한 단계, 기준과 비교, 다시 추적, 저장소·백업 보존과 재시작 |
| [break-conditions](../../tests/break-conditions.test.ts) | 221 | 조건 해석과 거절, 두 언어의 같은 조건, 예제 28개와 예시 풀이 24개에서 직접 거른 결과와 대조, 계산하지 못한 조건, 한도·재귀·실행 오류 |
| [break-conditions-ui](../../tests/break-conditions-ui.test.ts) | 9 | 조건 입력과 오류, Shift+F9와 오른쪽 버튼, 줄 이동과 파일 전환, 횟수와 상태 구분, 저장소·백업 보존과 재시작 |
| [variable-watch](../../tests/variable-watch.test.ts) | 133 | 학습 예제 28개와 예시 풀이 24개의 모든 변수에서 찾은 변화와 단계별 실제 값 대조, 바꾼 줄, 호출·블록·같은 이름의 함수 구분, 칸·키·속성, 중단점 실행 |
| [variable-watch-ui](../../tests/variable-watch-ui.test.ts) | 10 | 고르기와 해제, 단계 이동, 바뀐 단계만 재생, 다시 추적과 파일 전환, 긴 목록, 저장소·백업 보존과 재시작 |
| [breakpoints](../../tests/breakpoints.test.ts) | 159 | 학습 예제 28개와 예시 풀이 24개의 모든 줄에 둔 중단점, 멈춘 상태와 호출 스택, 부르는 방법별 바깥 값, 한도·오류, 긴 반복과 깊은 재귀, 여러 줄 조건 |
| [breakpoints-ui](../../tests/breakpoints-ui.test.ts) | 14 | 켜고 끄기, 줄 이동, 파일별 기억, 멈춘 순서와 바뀐 값, 줄 상태 구분과 옮기기, 저장소·백업 보존과 재시작 |
| [model-answers](../../tests/model-answers.test.ts) | 141 | 두 언어 예시 풀이 48개의 채점과 추적, 네 답안의 작은 입력 대조, 오답 24개에서 반례 찾기, 지문 제약, 처음 달라지는 위치 |
| [answer-compare-ui](../../tests/answer-compare-ui.test.ts) | 13 | 여는 시점, 두 코드의 분리 실행, 비교·찾기·중단·오류, 테스트 추가와 중복 방지, 별도 파일, 기록 보존과 재시작 |
| [problem-hints](../../tests/problem-hints.test.ts) | 74 | 24문제의 힌트·해설 구성과 정답 코드 제외, 예시 답 대조, 숨겨진 조건 127개 연결과 입력 비공개 |
| [problem-hints-ui](../../tests/problem-hints-ui.test.ts) | 9 | 차례로 열기와 가리기, 두 화면 공유와 언어 전환, 놓친 조건, 수정·재채점, 저장과 백업 보존, 재시작 |
| [hidden-cases](../../tests/hidden-cases.test.ts) | 99 | 숨겨진 테스트 127개와 두 언어 답안 대조, 예시만 맞춘 오답 24개 구별, 지문의 제약, 번호 중복, 시간 초과 중단 |
| [hidden-cases-ui](../../tests/hidden-cases-ui.test.ts) | 13 | 채점 순서와 진행 표시, 조건 안내와 입력 비공개, 오류·시간 초과·컴파일 오류·중단, 수정 후 판정, 백업 v1·v2와 재시작 |
| [problem-solve](../../tests/problem-solve.test.ts) | 112 | 두 언어 시작 코드의 실행·추적, 검산용 답안 48개로 예시 채점, 최대 입력과 간선 0개, 규칙, 풀이 파일 찾기 |
| [problem-solve-ui](../../tests/problem-solve-ui.test.ts) | 22 | 언어 전환, 새 풀이와 이어서 풀기, 중복 생성 방지, 예시와 내 테스트 분리, 수정 후 판정 해제, 중단, 표준 입력 확인, 재시작과 백업 v1·v2 |
| [problem-bank](../../tests/problem-bank.test.ts) | 70 | 문제와 주제 연결, 검색 조건, 24문제의 예시 48개 독립 검산 |
| [daily](../../tests/daily.test.ts) | 53 | 현지 달력과 윤년·날짜 이동, 목표 이력, 실습별 취소, 다섯 예측 유형, 손상된 자료 검증 |
| [review-plan](../../tests/review-plan.test.ts) | 29 | 다섯 유형의 열 가지 개념, 여러 칸의 중복 제거, 순위와 동점, 해결·재오답·삭제, 200문제 한도 |
| [review](../../tests/review.test.ts) | 51 | 문제 조건·버전과 입력 검증, 손상과 중복, 최대 개수, 해결·재오답 처리 |
| [learning-dashboard](../../tests/learning-dashboard.test.ts) | 40 | 28개 주제별 실습 조합, 최근·완료 순서, 분야별 합계와 초기화, 목록에 없는 ID |
| [learning-progress](../../tests/learning-progress.test.ts) | 64 | 주제별 완료 시각·취소·순서, 초기화, 손상 자료와 입력 검증, 단계 범위 |
| [learning-controls](../../tests/learning-controls.test.ts) | 62 | 28개 주제, 구역과 초점 이동, 입력 취소, 한글 조합, 재생과 단축키, 터치 이벤트와 테마 전환 |
| [workflow](../../tests/workflow.test.ts) | 8 | Python·C17 각각 백업 v1·v2에서 편집·저장·실행·추적·채점과 재시작 후 결과 대조, 깊이 1·36 |
| [deep-paths](../../tests/deep-paths.test.ts) | 31 | 전체 경로, 진단 ID, 순환·누락·충돌, 단일 및 전체 ZIP, 빈 폴더, 이름 길이와 부가 정보 구별 |

총 217개 파일 8,455건이 통과했다. 139단계의 8,395건에 60건을 추가했다. 창과 단추의 목록을 적어 둔 [help-windows](../../tests/help-windows.test.ts)와 [study-hub-ui](../../tests/study-hub-ui.test.ts)에 새 창을 한 줄씩 더했다. 백업에 든 항목을 모두 적어 둔 [hidden-cases-ui](../../tests/hidden-cases-ui.test.ts)의 한 줄에 주간 기록을 더했다. 나머지 파일과 파일별 통과 수는 139단계 표와 같다. 실패하거나 건너뛴 사례는 없다.

### 140단계 · 주간 학습 보고서

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 아홉 가지 갈래의 기록을 넣고 1180, 1024, 844, 390과 320 너비로 열어 글자가 넘치거나 단추가 작아지는 곳이 없는 것을 확인했다. 밝은 화면과 사용법도 열어 보았다.
3. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 139단계 · 정보교과교육론

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 고시문에서 따온 말을 뽑아 2022 정보과, 2022 총론, 2015 정보과 고시문과 대조해 모두 같은 것을 확인했다. 해설에 적은 자리도 고시문의 자리와 견주었다.
3. Chrome에서 10주제의 설명과 100문제를 1024와 390 너비로 열어 넘치는 곳이 없는 것을 확인했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 138단계 · 빠른 업데이트

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 한 요청마다 0.12초가 걸리는 서버로 Chrome에서 쟀다. 135단계에서 137단계로 가는 데 단추를 눌러 48초, 138단계로 가는 데 누르지 않고 6.8초가 걸렸다. 137단계를 받아 둔 채 135단계를 쓰던 경우에도 저절로 바뀌었다.
3. WebKit에서 131단계와 135단계를 쓰다가 그대로 다시 열어 138단계로 저절로 바뀌고 쓰던 코드가 남은 것을 확인했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 137단계 · 휴대폰 화면과 아이콘

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome을 폭 440, 높이 560~956으로 열어 사용자의 사진과 같은 모습을 만들었다. 136단계에서는 코드 칸이 0~24px이었고 137단계에서는 134~182px이었다. 높이 956에서는 전과 같았다.
3. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 136단계 · 새 버전 알아서 적용

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 번호만 다른 세 버전을 만들어 Chrome에서 차례로 배포한 것처럼 바꾸었다. 가만히 연 앱은 3초 안에 저절로 바뀌었고, 이론을 보던 앱은 알림만 나왔다. 적용한 뒤 보던 주제와 탭으로 돌아왔고 쓰던 코드도 남았다. 두 탭을 함께 열었을 때와 서버를 끈 뒤에도 잘 열렸다.
3. WebKit에서 135단계를 쓰다가 136단계로 업데이트해 코드와 폴더, 틀린 문제가 남은 것을 확인했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 135단계 · 새 화면 다듬기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome을 홈 화면 앱처럼 열고 폭 1366, 1180, 1024, 820, 600, 390에서 창 20여 개와 왼쪽 목록, 사용법의 모든 구역을 열었다. 134단계에서는 거의 모든 창의 제목과 닫기가 위쪽 54px 안에 걸렸고, 135단계에서는 걸린 글자와 단추가 없었다. 아래로 넘친 창도 없었다.
3. 폭 1366부터 320까지 코딩과 이론을 오갈 때 공간 단추의 자리와 크기가 같았고, 위쪽 막대의 단추가 겹치거나 넘치지 않았다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 134단계 · 새 이름과 로고

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 위쪽 막대를 폭 1180부터 320까지 열어 이름과 단추가 넘치지 않았고, 로딩 화면에 새 이름과 로고가 나왔다.
3. WebKit에서 133단계를 쓰다가 134단계로 업데이트해 코드와 폴더, 틀린 문제가 남은 것을 확인했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 133단계 · 공간 나누기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 두 공간, 과목 카드, 주제의 설명과 실습과 문제, 중요도순, 찾기, 폴더 목록과 다음에 배울 것을 폭 1180, 1024, 768, 390, 320과 가로 844로, 밝은 화면과 어두운 화면에서 열어 넘치거나 잘린 것이 없었다.
3. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 132단계 · 배우는 순서와 중요도순

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 배울 차례, 중요도순, 두 언어의 문법, CS 이론의 전체와 새 설명, 피보나치 탐색을 폭 1024, 768, 390, 320과 가로 844로 열어 넘치거나 잘린 것이 없었다.
3. WebKit에서 131단계 앱을 쓰다가 업데이트해 고친 파일, 틀린 문제와 진도가 남고 새 차례가 나오는 것을 확인했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 131단계 · JavaScript 숨기기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 첫 화면, 설정, 표준 입력, 문제 풀기와 문제은행을 폭 1024와 390으로 열어 보이는 글에 JavaScript가 없는 것을 확인했다.
3. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 130단계 · 시스템 프로그래밍

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 6주제의 설명, 60문제와 직접 해 보기 열다섯 가지를 폭 1024, 768, 390, 320과 844로 열었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다.
3. WebKit에서 공개 중인 127단계 빌드에 기록을 만든 뒤 130단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고 새 주제의 실습을 끝까지 넘겼다.
4. fork, exec, wait, 파이프, 파일의 번호와 위치를 묻는 문제는 리눅스에서 C 프로그램으로 실행해 답을 견주었다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 129단계 · 프로그래밍 언어론

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 7주제의 설명, 70문제와 직접 해 보기 열여섯 가지를 폭 1024, 768, 390, 320과 844로 열었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다.
3. WebKit에서 공개 중인 127단계 빌드에 기록을 만든 뒤 129단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고 네 주제의 실습을 끝까지 넘겼다.
4. C와 Python으로 답을 구할 수 있는 문제는 gcc와 Python으로 실행해 답을 견주었다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 128단계 · 정보통신윤리

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 7주제의 설명, 70문제와 직접 해 보기 열다섯 가지를 폭 1024, 768, 390, 320과 844로 열었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다.
3. WebKit에서 공개 중인 127단계 빌드에 기록을 만든 뒤 128단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고 다섯 주제의 실습을 끝까지 넘겼다.
4. 저작권법, 개인정보 보호법, 정보통신망법의 현재 조문을 국가법령정보센터에서 읽고 앱에 적은 내용과 견주었다. 정보통신망법의 임시조치 기간은 생활법령정보에서도 확인했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 127단계 · 이산구조

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 8주제의 설명, 80문제와 직접 해 보기 열일곱 가지를 폭 1024, 768, 390, 320과 844로 열었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다.
3. WebKit에서 공개 중인 124단계 빌드에 기록을 만든 뒤 127단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고 다섯 주제의 실습을 끝까지 넘겼다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 126단계 · 소프트웨어공학 2

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 5주제의 설명, 50문제와 직접 해 보기 열한 가지, 문법의 목록과 설명에 붙은 표시를 폭 1024, 768, 390, 320과 844로 열었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다.
3. WebKit에서 공개 중인 124단계 빌드에 기록을 만든 뒤 126단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 네 주제의 실습을 끝까지 넘겼으며, C17 함수의 기출 표시를 확인했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 125단계 · 중요도 표시와 소프트웨어공학 1

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 소프트웨어공학 3주제의 설명, 30문제와 직접 해 보기 여섯 가지, 중요도가 붙은 목록을 폭 1024, 768, 390, 320과 844로 열었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다.
3. WebKit에서 공개 중인 124단계 빌드에 기록을 만든 뒤 125단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, SE-0603을 풀어 기록되었으며, 세 주제의 직접 해 보기를 끝까지 넘겼다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 124단계 · 2027학년도 빈칸 채우기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 CS 이론 8주제의 새 설명과 새 문제, 라인 코딩의 처음과 중간과 끝을 폭 1024, 768, 390, 320과 844로 열었다. 문법의 새 설명과 문제는 1024에서 읽었다. 화면이 넘치거나 단추가 밖으로 나간 곳은 없었다. 390에서 옆으로 밀어야 하던 표 두 개는 열 이름을 줄였다.
3. WebKit에서 공개 중인 122단계 빌드에 기록을 만든 뒤 124단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 새 문제 OS-1011을 풀어 맞았다고 기록되었으며, 라인 코딩을 끝까지 넘겼다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 123단계 · 2027학년도 기출 반영

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 **기출만**으로 추린 목록과 새 줄이 생긴 주제의 표시를 폭 1024, 390과 320으로 열어 넘치는 것이 없었다. 화면의 구조는 바꾸지 않아 WebKit은 다시 확인하지 않았다.
3. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 122단계 · 범위 빈칸 채우기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 두 주제의 설명, 그림, 효율, 코드와 문제, 배열과 해시 테이블과 선형 탐색의 덧붙인 설명을 폭 1024, 768, 390, 320과 844로 열었다. 항이 열 개인 식의 글이 잘려 줄임표를 붙였고, 좁은 화면에서 표의 첫 칸이 글자 사이에서 꺾여 한 줄로 고쳤다. 물건 네 개인 나무도 확인했다.
3. WebKit에서 공개 중인 118단계 빌드에 기록을 만든 뒤 122단계로 업데이트하고 서버를 껐다. 이전 파일, 진도와 CS 이론 기록이 남았고, 두 주제의 단계를 끝까지 넘기고 문제 10개씩의 목록을 열었다.
4. 첫 전체 실행에서 7,521건이 통과하고 1건이 실패했다. DS-1410의 JavaScript 풀이가 입력을 읽는 코드와 같은 변수 이름을 썼다. 이름을 바꾸고 JavaScript 풀이, 두 주제의 문제, 틀린 풀이와 시험의 검사를 다시 실행해 모두 통과했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 121단계 · C 언어 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 두 주제의 설명과 20문제를 폭 1024, 768, 390, 320과 844로 열어 넘치는 것이 없었다. 설명의 예제 11개를 **실제로 실행해 보기**로 돌려 적힌 출력과 같은 것을 확인했다.
3. WebKit에서 공개 중인 118단계 빌드에 기록을 만든 뒤 121단계로 업데이트하고 서버를 껐다. 이전 파일, 진도와 CS 이론 기록이 남았고 두 주제의 설명이 열렸다. WebKit에서는 C 엔진을 내려받지 않아 코드 실행은 확인하지 않았다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 120단계 · 그리디와 동적 계획법 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 두 주제의 설명, 그림, 효율, 코드와 문제, 그리디의 설명을 폭 1024, 768, 390, 320과 844로 열었다. 정점이 5개이고 길이 많을 때 거리의 숫자가 겹쳐, 숫자를 선보다 나중에 그리고 그래프를 세로로 늘렸다. 어두운 화면과 글자 8개인 나무도 확인했다.
3. WebKit에서 공개 중인 118단계 빌드에 기록을 만든 뒤 120단계로 업데이트하고 서버를 껐다. 이전 파일, 진도와 CS 이론 기록이 남았고, 두 주제의 단계를 끝까지 넘기고 문제 10개씩의 목록을 열었다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 119단계 · 정렬 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 두 주제의 설명, 그림, 효율, 코드와 문제를 폭 1024, 768, 390, 320과 844로 열었다. 폭 390과 320에서 통 그림의 오른쪽이 잘려 화면에 맞추어 줄어들게 고쳤고, 다시 확인해 통 열 개가 모두 보였다. 셸 정렬의 코드 위에 없는 비교 화면을 가리키는 글이 있어 지웠다.
3. WebKit에서 공개 중인 118단계 빌드에 기록을 만든 뒤 119단계로 업데이트하고 서버를 껐다. 이전 파일, 진도와 CS 이론 기록이 남았고, 두 주제의 단계를 끝까지 넘기고 문제 10개씩의 목록을 열었다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 118단계 · 인공지능 기계학습

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 주제의 직접 해 보기 9가지의 중간과 끝, 문제 화면을 폭 1024, 768, 390, 320과 844로 열었다. 폭 320에서 **과적합 찾기**의 표가 넘쳐 칸의 여백을 줄였고, 다시 확인해 넘치는 것이 없었다.
3. WebKit에서 공개 중인 115단계 빌드에 기록을 만든 뒤 118단계로 업데이트하고 서버를 껐다. 이전 파일과 CS 이론 기록이 남았고, 인공지능의 실습 31가지를 끝까지 하고 새 문제의 답을 기록했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 117단계 · 인공지능 논리와 추론

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 새 주제의 직접 해 보기 10가지의 중간과 끝, 문제 화면을 폭 1024, 768, 390, 320과 844로 열었다. 폭 320에서 **거꾸로 따지기**의 단추 글이 넘쳐 글을 줄였고, 다시 확인해 넘치는 것이 없었다.
3. WebKit에서 공개 중인 115단계 빌드에 기록을 만든 뒤 117단계로 업데이트하고 서버를 껐다. 이전 파일과 CS 이론 기록이 남았고, 인공지능의 실습 22가지를 끝까지 하고 새 문제의 답을 기록했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 116단계 · 인공지능 탐색

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 인공지능 목록, 직접 해 보기 12가지의 중간과 끝, 문제 화면을 폭 1024, 768, 390, 320과 844로 열었다. 넘치거나 44px보다 낮은 단추가 없었다.
3. WebKit에서 공개 중인 115단계 빌드에 기록을 만든 뒤 116단계로 업데이트하고 서버를 껐다. 이전 파일과 CS 이론 기록이 남았고, 실습 12가지를 끝까지 하고 새 문제의 답을 기록했다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 115단계 · 메뉴 정리

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 세 묶음, 문법의 목록과 왼쪽 목록을 폭 1024, 768, 390, 320과 844로 열었다. 넘치거나 44px보다 낮은 단추가 없었다. 본문을 끝까지 내리면 표시가 설명, 그림, 효율, 코드, 문제의 차례로 바뀌었다.
3. WebKit에서 공개 중인 113단계 빌드에 기록을 만든 뒤 115단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 문제 풀기와 기록의 창 11개를 모두 열고 닫았다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 114단계 · 왼쪽 목록에 세 분야

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 왼쪽 목록의 세 분야와 찾은 결과를 폭 1024, 768, 390, 320과 844로 열었다. 글이 잘리거나 넘치는 단추가 없었다. CS 이론의 주제를 눌러 창이 열리는 것을 확인했다.
3. WebKit에서 공개 중인 113단계 빌드에 기록을 만든 뒤 114단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 왼쪽 목록에서 문법과 CS 이론의 주제를 열었다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 113단계 · 데이터베이스 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 질의의 결과를 묻는 문제 넷과 실습의 값 12벌을 앱의 SQLite로 실행해 견주었다. 부서를 지우는 문제는 외래키를 켜고 세 가지 동작을 모두 해 보았다. 설명과 서술형은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 두 주제의 설명, 실습 7가지의 중간과 끝, 새 값과 20문제를 폭 1024, 768, 390, 320과 844로 열었다. 넘치거나 44px보다 낮은 단추가 없었다. 두 표를 나란히 놓는 방법을 고쳤으므로 109, 111, 112단계의 실습도 다시 열어 문제가 없는 것을 확인했다.
4. WebKit에서 공개 중인 108단계 빌드에 기록을 만든 뒤 113단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 새 실습 7가지를 모두 끝까지 했으며 새 문제를 채점해 기록되는 것을 확인했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 112단계 · 네트워크 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제와 표 채우기의 답은 실습에 쓰는 계산기로 다시 구해 견주었다. CRC는 따로 만든 다항식 나눗셈과 93가지를 견주고, RSA는 n보다 작은 모든 수를 잠갔다가 풀어 보았다. 설명과 서술형은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 네 주제의 설명, 실습 13가지의 중간과 끝, 새 값과 40문제를 폭 1024, 768, 390, 320과 844로 열었다. 넘치거나 44px보다 낮은 단추가 없었다. 390 폭에서 주소가 단추 안에서 끊기던 것과, 옆으로 밀어야 하던 표 문제 하나를 고쳤다.
4. WebKit에서 공개 중인 108단계 빌드에 기록을 만든 뒤 112단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 새 실습 13가지를 모두 끝까지 했으며 새 문제를 채점해 기록되는 것을 확인했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 111단계 · 컴퓨터 구조 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제와 표 채우기의 답은 실습에 쓰는 계산기로 다시 구해 견주었다. 마이크로 연산을 차례로 실행한 결과가 명령어의 뜻과 같은지, 시프트 여덟 비트의 256가지가 곱하기와 나누기에 맞는지도 확인했다. 설명과 서술형은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 세 주제의 설명, 실습 9가지의 중간과 끝, 새 값과 30문제를 폭 1024, 768, 390, 320과 844로 열었다. 넘치거나 44px보다 낮은 단추가 없었고, 390 폭에서 세 줄로 꺾이던 보기 설명 두 곳을 줄였다.
4. WebKit에서 공개 중인 108단계 빌드에 기록을 만든 뒤 111단계로 업데이트하고 서버를 껐다. 이전 파일과 기록이 남았고, 110~111단계의 실습 19가지를 모두 끝까지 했으며 새 문제를 채점해 기록되는 것을 확인했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 110단계 · 논리회로 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제와 표 채우기의 답은 실습에 쓰는 계산기로 다시 구해 견주었다. 가감산기는 4비트 두 수와 M의 512가지를 모두 돌려 V가 0일 때만 값이 바른 것을 확인했다. 설명과 서술형은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 세 주제의 설명, 실습 10가지의 중간과 끝, 새 값과 30문제를 폭 1024, 768, 390, 320과 844로 열었다. 처음에는 320 폭의 멀티플렉서 표와 그레이 코드 줄이 넘쳤고, 고친 뒤 넘치거나 44px보다 낮은 단추가 없었다. WebKit은 111단계에서 함께 확인한다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 109단계 · 운영체제 더하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제와 표 채우기의 답은 실습에 쓰는 계산기로 다시 구해 견주었다. `fork` 문제는 gcc로 컴파일해 A 두 줄, B 네 줄이 나오는 것을 확인했다. 설명과 서술형은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 네 주제의 설명, 실습 13가지의 중간과 끝, 40문제를 폭 1024, 768, 390, 320과 844로 열었다. 처음에는 320 폭의 세그먼트 표와 390 폭의 패리티 표가 넘쳤고, 고친 뒤 넘치거나 44px보다 낮은 단추가 없었다.
4. WebKit에서 배포한 108단계 앱에 자료를 복원하고 문제 하나를 틀린 뒤 이 단계로 업데이트하고 서버를 껐다. 이전 자료와 틀린 기록이 남았고, 새 실습과 채점이 오프라인에서 되었다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 108단계 · 세 과목의 서술형

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산이 있는 아홉 문제의 답은 앱의 계산기나 직접 계산으로 다시 구해 모범 답안과 견주었다. 공유 변수는 두 스레드가 섞이는 여섯 가지 차례를 모두 돌렸다. 글로 쓴 답은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 18문제를 폭 1024, 768, 390, 320과 844로 열어 쓰기, 모범 답안 보기와 채점까지 했다. 넘치거나 44px보다 낮은 단추가 없었다. 보강한 두 설명도 보았다.
4. WebKit에서 106단계 앱에 자료를 복원하고 문제 하나를 틀린 뒤 이 단계로 업데이트하고 서버를 껐다. 이전 자료와 틀린 기록이 남았고, 임용 표시와 서술형 채점이 오프라인에서 되었다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 107단계 · 임용 표시

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 시험지를 문항마다 읽고 자료를 적은 뒤, 나온 모양이 분명하지 않은 22문항은 작성 방법을 다시 읽어 확인했다. 외부 전문가의 감수는 받지 않았다.
3. Chrome에서 폭 1024, 768, 390, 320과 844로 두 목록을 열고, 28개 주제와 네 과목의 안내를 확인했다. 넘치는 화면이 없었다. 어두운 화면도 보았다. WebKit은 108단계에서 함께 확인한다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 106단계 · 손으로 추적하기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 60개 코드를 실제 엔진으로 추적해 넣어 둔 정답 표와 견주었다. 모두 같았다. 따로 gcc와 Python으로 실행한 출력도 정답 표와 같았고, C 코드는 주소·미정의 동작 검사와 경고 없이 지났다.
3. Chrome에서 폭 1024, 768, 390, 320과 844로 30문제를 두 언어로 모두 열었다. 화면이 가로로 넘치지 않고 단추 높이는 44px 이상이었다. 변수가 많은 표만 안에서 옆으로 민다. 틀린 답과 바른 답의 채점, 표준 입력이 있는 내 Python 파일과 어두운 화면도 보았다.
4. WebKit에서 105단계 빌드를 106단계로 업데이트한 뒤 서버를 끄고 HT-06을 틀렸다가 고쳐 맞혔다. 기록이 기기에 남았고 업데이트 전에 쓴 파일과 기록이 그대로였다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 105단계 · 데이터베이스

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제의 답은 문제를 쓴 뒤 따로 만든 계산으로 확인했다. 후보키는 모든 열 묶음을, 직렬 차례는 모든 차례를 해 보아 견주었고, 정규화한 표는 다시 조인하면 원래 표가 되는 것을 확인했다. 설명 글과 모범 답안은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 폭 1024, 768, 390, 320과 844로 6주제의 설명, 실습과 60문제를 모두 열었다. 화면이 가로로 넘치지 않고 단추 높이는 44px 이상이었다. 열이 많은 표만 좁은 화면에서 안에서 옆으로 민다. 어두운 화면도 보았다.
4. WebKit에서 104단계 빌드를 105단계로 업데이트한 뒤 서버를 끄고 B-트리 실습과 문제를 풀었다. 기록이 기기에 남았다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 104단계 · 네트워크

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제의 답은 문제를 쓴 뒤 따로 만든 계산으로 확인했다. 서브넷은 32비트 비트 계산과, 가장 짧은 길은 플로이드-워셜과, TCP의 확인 번호는 받은 바이트를 하나씩 센 것과 견주었다. 설명 글은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 폭 1024, 768, 390, 320과 844로 6주제의 설명, 실습과 60문제를 모두 열었다. 화면이 가로로 넘치지 않고 단추 높이는 44px 이상이었다. 폭 320에서 설명의 표 두 곳만 안에서 옆으로 민다.
4. WebKit에서 103단계 빌드를 104단계로 업데이트한 뒤 서버를 끄고 라우팅 실습과 문제를 풀었다. 기록이 기기에 남았다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 103단계 · 컴퓨터 구조

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제의 답은 문제를 쓴 뒤 따로 만든 계산으로 확인했다. 단정도 변환은 브라우저가 가진 32비트 실수와 견주고, 회로는 모든 입력의 진리표로 확인했다. 설명 글은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 폭 1024, 768, 390, 320과 844로 6주제의 설명, 실습과 60문제를 모두 열었다. 화면이 가로로 넘치지 않고 단추 높이는 44px 이상이었다. 파이프라인과 캐시의 표만 좁은 화면에서 안에서 옆으로 민다.
4. WebKit에서 102단계 빌드를 103단계로 업데이트한 뒤 서버를 끄고 과목을 바꾸어 캐시 실습과 문제를 풀었다. 기록이 기기에 남았다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 102단계 · CS 이론 틀과 운영체제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 계산 문제의 답은 문제를 쓴 뒤 따로 만든 계산으로 확인했다. 교착 상태 문제의 안전한 차례가 하나뿐인 것과, 두 스레드의 모든 차례에서 설명한 결과만 나오는 것도 확인했다. 설명 글은 외부 전문가의 감수를 받지 않았다.
3. Chrome에서 폭 1024, 768, 390, 320과 844로 6주제의 설명, 실습과 60문제를 모두 열었다. 화면이 가로로 넘치지 않고 단추 높이는 44px 이상이었다. 좁은 화면에서는 CPU와 페이지 그림만 안에서 옆으로 민다. 밝은 화면과 어두운 화면을 모두 보았다.
4. WebKit에서 101단계 빌드를 102단계로 업데이트한 뒤 서버를 끄고 설명, 실습과 문제를 열어 풀었다. 기록이 기기에 남았다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 101단계 · AI 문제 받기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. AI의 답과 같은 모양으로 직접 쓴 글을 세 언어의 실제 엔진으로 검사했다. 맞는 문제는 받고, 일부러 틀리게 한 문제는 까닭과 함께 걸러졌다. Claude나 다른 AI의 실제 대화창에서 받은 답으로는 확인하지 않았다.
3. Chrome에서 요청문 복사, 붙여넣기, 세 언어의 검사, 고쳐 달라는 글과 내 문제에 넣기를 확인했다. 폭 1024, 768, 390, 320과 844에서 넘치는 화면이 없고 단추 높이는 44px 이상이었다.
4. WebKit에서 100단계 빌드를 101단계로 업데이트한 뒤 서버를 끄고 JavaScript 문제를 검사해 받았다. 받은 문제를 풀어 숨겨진 테스트 4/4로 채점했다. 이 확인에서는 클립보드 대신 칸에 글을 넣었다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 100단계 · 틀린 풀이 고치기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 틀린 풀이 56개를 세 언어로 실행했다. 모두 예시를 통과하고 숨겨진 테스트를 하나 이상 틀렸으며, 실행 오류와 경고가 없었다. C17은 따로 gcc의 주소·미정의 동작 검사도 거쳤다. 메모리 반납은 검사하지 않았다.
3. Chrome에서 세 언어로 고치기를 시작해 숨겨진 테스트 4/5를 보고, 달라지는 입력을 찾고 까닭을 골랐다. 폭 1024, 768, 390, 320과 844에서 넘치는 화면이 없고 단추 높이는 44px 이상이었다.
4. WebKit에서 99단계 빌드를 100단계로 업데이트한 뒤 서버를 끄고 JavaScript 풀이를 고쳐 5/5로 채점했다. 기록이 목록에 나왔다. 이 확인에서는 Python 엔진을 미리 받지 않아 Python 채점은 하지 못했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 99단계 · JavaScript로 문제 풀기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 예시 풀이 280개를 예시, 숨겨진 테스트와 문제마다 만든 작은 입력 12개로 실행했다. 모두 5,367번이며, 작은 입력의 답은 Python 예시 풀이를 실제 Python으로 실행한 결과와 견주어 모두 같았다.
3. Chrome에서 문제은행 풀이 만들기, 숨겨진 테스트 채점, 힌트와 해설, 다른 입력 찾기, 모의시험, 내 문제의 빈 출력 채우기와 채점을 확인했다. 다섯 화면 크기에서 넘침이 없고 풀이 언어 단추의 높이는 44px였다.
4. WebKit에서 98단계 빌드를 99단계로 업데이트한 뒤 서버를 끄고 같은 문제를 채점했다. 맞는 풀이는 5/5, 일부러 틀린 풀이는 2/5로 나왔다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 98단계 · JavaScript 실행 추적

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 까다로운 프로그램 19개를 추적하면서 실행한 출력과 종료 코드가 Node.js 22와 같았다. 2단계만 남길 때, 1,000단계까지 남길 때와 모든 줄에서 멈출 때를 모두 견주었다.
3. 97단계의 실행 검사 41건을 추적을 켠 채로 돌려 모두 같은 결과를 얻었다. `acorn`, `decimal.js`, `json5` 전체를 추적하며 실행해도 출력이 같았다. 라이브러리 파일 1,484개에 끼워 넣은 코드가 모두 문법에 맞고 줄 수가 같았다.
4. Chrome에서 추적, 조건을 붙인 중단점, 추적 중 입력, 오류와 무한 반복 중단을 확인했다. 이때 App의 확장자 검사 때문에 중단점이 켜지지 않던 것을 찾아 고쳤다. 다섯 화면 크기에서 넘치는 곳이 없었다.
5. WebKit에서 97단계 앱을 업데이트하고 서버를 끈 뒤 5개 프로그램을 추적했다. 비공개 필드, `for await`와 깊은 재귀도 기록했고 오류의 줄과 열이 맞았다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 97단계 · JavaScript 실행

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 배열, 객체, Map, 클래스와 순환 참조를 섞은 값 20,000개의 출력을 Node.js 22와 견주어 모두 같았다. 저장한 테스트는 그 가운데 3,000개다.
3. Chrome에서 출력, 오류 위치, 대화형 입력, `prompt`, 처리하지 않은 거부, 중단, 두 파일과 코드 정리를 실제 워커로 확인했다. `fetch`, `indexedDB`, `caches`는 `undefined`였다.
4. WebKit에서 96단계 앱을 업데이트하고 서버를 끈 뒤 13개 프로그램을 실행했다. 오류 9가지가 모두 올바른 줄과 해설로 나왔다. 처음에는 `eval`로 실행해 줄이 나오지 않던 것을 이때 찾아 고쳤다. 전체 검사는 98단계 작업과 동시에 돌려 [breakpoints](../../tests/breakpoints.test.ts)의 C17 한 건이 30초 제한을 넘겼다. 이 파일만 두 번 다시 돌려 147건을 모두 통과했다.
5. 폭 1024, 768, 390, 320과 844에서 위쪽 막대의 줄 수가 96단계와 같았다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 96단계 · 따라 하기 안내

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome의 폭 1024, 768, 390, 320과 844에서 네 가지를 실제로 눌러 끝까지 했다. 설명이 누를 자리를 가리거나 화면을 벗어나지 않았다. 끝난 뒤 하던 파일로 돌아왔다.
3. 적어 둔 표준 입력이 있는 상태에서도 입력받는 연습이 값을 물었고, 적어 둔 값은 그대로였다.
4. WebKit에서 95단계 앱을 업데이트하고 Python 엔진을 받은 뒤 서버를 껐다. 이 상태에서 코드를 실행하는 단계까지 따라 하고 연습을 지웠다.
5. 94단계의 WebKit 확인은 엔진을 받지 않은 상태라 채점이 실행 오류로 끝났던 것을 이번에 알았다. 엔진을 받은 뒤 서버를 끄고 다시 해 1문제를 맞힘으로 채점하는 것을 확인했다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 95단계 · 사용법 찾아보기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome의 폭 1024에서 모든 설명을 하나씩 찾아 눌렀다. 도착한 화면에 단추가 있거나, 없으면 나오는 때가 적혀 있었다. 대시보드의 네 가지에 빠진 말을 이때 찾아 채웠다. 폭 390에서도 본 화면 전체와 주요 창을 같은 방법으로 확인했다.
3. 폭 1024, 768, 390, 320과 844에서 찾기 창이 가로로 넘치지 않았고 44px보다 작은 단추가 없었다.
4. WebKit에서 94단계 앱을 업데이트하고 서버를 끈 뒤 찾기로 설정의 글꼴 크기까지 갔다. 설명을 닫으면 초점이 그 창의 물음표로 옮겨졌다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 94단계 · 내 문제로 모의시험

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 내 문제를 골라 시험을 만들고 실제 Python 엔진으로 채점했다. 맞는 풀이는 맞힘, 틀린 풀이는 틀림으로 나왔다. 문제를 지운 뒤에도 지난 결과에 이름이 남았다.
3. 폭 1024, 768, 390, 320과 844에서 가로로 넘치는 화면이 없었다. 폭 320에서 길어진 설명이 번호를 가려 문구를 줄였다.
4. WebKit에서 93단계 앱을 업데이트하고 서버를 끈 뒤 내 문제로 시험을 만들어 채점했다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 93단계 · 코드 읽기 시험

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 전체 검사는 브라우저 검사와 동시에 돌려 [breakpoints](../../tests/breakpoints.test.ts) 한 건이 30초 제한을 넘겼다. 이 파일만 따로 두 번 돌려 147건이 모두 통과했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 두 언어를 섞은 10문제를 처음부터 끝까지 풀었다. 폭 1024, 768, 390, 320과 844에서 가로로 넘치는 화면이 없었다. 창을 닫고 앱을 다시 열어도 적은 답 아홉 개가 남아 있었다.
3. 빈칸을 다르게 채운 답은 실제 Python과 C 엔진으로 채점했다.
4. WebKit에서 92단계 앱을 업데이트하고 서버를 끈 뒤 시험을 만들어 제출하고 결과를 보았다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 92단계 · 오늘의 복습

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 실제 기록이 든 백업을 복원해 네 갈래의 문제를 폭 1024, 768, 390, 320과 844로 열었다. 가로로 넘치는 화면과 겹치는 설명 번호가 없었다.
3. 실제 Python 엔진으로 문제은행 문제와 문법의 코드 작성 문제를 새 파일에서 채점하고 복습으로 돌아왔다. 앱을 다시 열어도 오늘 몫과 결과가 같았다.
4. WebKit에서 91단계 앱을 업데이트하고 서버를 끈 뒤 문법 문제를 틀려 다음 날 몫에 들어가는 것을 보았다.
5. 며칠 뒤에 다시 나오는 것은 날짜를 넣은 자동 검사로만 확인했다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 91단계 · 창 안쪽 설명

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 폭 1366, 1024, 844, 768, 390과 320으로 창 13개의 화면을 열고 번호를 끝까지 넘겼다. 번호끼리 겹치거나 화면을 벗어난 것이 없었다. 폭 320의 필기 도구 한 곳에서만 카드가 고른 번호를 가렸다. 닫은 뒤 창이 모두 남아 있었다.
3. 표준 입력, 테스트 케이스, 오류와 디버그 탭, 학습 모드와 문법의 설명·문제 화면은 폭 1024에서 확인했다.
4. WebKit에서 90단계 앱을 업데이트하고 서버를 끈 뒤 설정, 문제은행, 모의시험, 내 문제, 교재, 대시보드와 SQL 실습의 설명을 끝까지 넘겼다.
5. 받은 패키지가 있을 때의 단추와 제출한 시험을 채점하는 화면은 브라우저에서 열어 보지 않았다. 표시와 설명의 짝만 자동 검사로 확인했다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 90단계 · 화면 설명 보기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 폭 1366, 1024, 844, 768, 390과 320으로 여섯 구역의 모든 번호를 차례로 눌렀다. 번호끼리 겹치거나 화면을 벗어난 것이 없었다. 폭 320의 한 곳에서만 카드가 고른 번호를 가렸다. 위쪽 막대는 옆으로 넘치지 않았다.
3. 학습 모드와 문법을 연 채로 폭 1024, 768과 390에서 같은 확인을 했다. 스크롤해야 보이는 연습 문제까지 저절로 끌어올려 설명했다.
4. 89단계 앱에서 업데이트한 뒤 파일과 기록이 같았다. 서버를 끄고 밝은 화면에서 열었다. 설정 단추의 자리를 눌러도 설정이 열리지 않고 설명만 나왔다. 닫은 뒤 파일과 기록이 같았다.
5. 시뮬레이션이 재생되는 동안 열어도 번호가 유지되었다.
6. WebKit에서도 업데이트하고 서버를 끈 뒤 여섯 구역을 열었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 89단계 · 백업 합치기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 배포했던 여섯 버전의 실제 백업을 서로 합친 36가지에서 양쪽 파일의 내용이 결과, 고르지 않은 목록과 합치기 전 가운데 한 곳에 모두 있었다. 한 번 더 합쳤을 때 새로 들어오는 것이 없었고, 결과를 다시 백업해 엄격한 검사로 읽을 수 있었다.
3. Chrome에서 iPad와 Mac 역할의 두 브라우저를 88단계 앱으로 따로 쓰고, 지금 빌드로 업데이트한 뒤 서버를 껐다. iPad의 백업을 Mac에 합치고 Mac의 백업을 iPad에 합치자 파일, 진도, 일별 기록, 오답, 문법, SQL, 내 문제, 시험, 교재와 SQL 자료가 같아졌다. 한 번 더 합치면 합칠 것이 없다고 나왔다.
4. 복원 전 사본으로 되돌리자 Mac의 파일, 진도, 표준 입력과 테스트 케이스가 합치기 전과 같았고, 들어왔던 교재, SQL 자료와 기록은 빠졌다.
5. WebKit에서도 88단계에서 업데이트하고 서버를 끈 뒤, 자료가 많은 백업과 최초 버전, 43단계의 백업을 차례로 합쳤다. 직접 쓴 코드가 남았다.
6. 합치기 화면을 폭 1024, 768, 390, 320에서 열었다. 옆으로 넘치지 않고 단추 높이는 44 이상이다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 88단계 · 통합 검증과 안정화

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 배포했던 여덟 빌드를 차례로 열어 백업을 가져오고 코드를 고친 뒤 지금 빌드로 업데이트했다. 프로젝트, 파일, 세션, 설정, 변경 이력, 교재와 SQL 자료를 모두 견주었고 다른 항목이 없었다.
3. 여덟 버전에서 내려받은 백업을 새 브라우저에서 복원했다. 파일 16개와 세션, 설정이 모두 같았다.
4. WebKit에서 43단계 앱에 쓴 코드가 업데이트한 뒤와 서버를 끈 뒤에도 남아 실행되었다.
5. Chrome에서 서버를 끄고 학습 주제 28개의 설명과 심화 실습, 문법 주제 24개, 문제은행, 모의시험, 내 문제, 내 교재, SQL 실습, 오답 노트, 대시보드와 변경 이력을 모두 열었다. 불러오지 못한 화면과 콘솔 오류가 없었다. 빌드의 모든 파일이 오프라인 목록에 있다.
6. 서버를 끈 채 Python 60번, C17 40번, 실행 추적을 언어마다 25번 이어서 실행했다. 화면의 메모리는 13MB에서 15MB, 전체는 485MB에서 545MB 사이였고 늘어나기만 하지 않았다. 실행 시간도 길어지지 않았다.
7. 필기 종이를 폭 1366부터 320까지 아홉 크기에서 열었다. 507 이상에서는 옆으로 밀리지 않는다. 그보다 좁으면 글씨가 작아지지 않게 옆으로 넘긴다.
8. 사용하는 패키지의 알려진 취약점은 없었다(`npm audit --omit=dev`).
9. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 87단계 · Apple Pencil 필기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 펜으로 쓰는 동안 화면이 움직이지 않고, 손가락으로 밀면 화면만 넘어가는 것을 실제 터치 입력으로 확인했다. 손가락 쓰기를 켜면 한 손가락은 쓰고 두 손가락은 넘겼다.
3. Chrome에서 28개 주제의 단계를 모두 교재에 담았다. 26개는 그림, 배낭 문제와 재귀는 글자로 담겼다. 처음에는 재귀를 담지 못해 고쳤다.
4. 한 조각에 1,500획을 넘게 썼을 때 펜을 떼고 저장할 화면을 그리는 데 7밀리초쯤 걸렸고, 긋는 동안의 시간은 획의 수와 상관없이 같았다.
5. Chrome에서 86단계 빌드로 편집한 자료와 교재가 87단계로 업데이트한 뒤에도 같았다. 서버를 끄고 코드, 그림과 설명에 필기했다.
6. 내보낸 HTML을 따로 열어 820과 390 폭의 화면과 A4 인쇄에서 필기가 같은 자리에 있는 것을 확인했다.
7. WebKit에서 학습 그림을 담아 필기하고, 서버를 끄고 다시 열어 필기가 남은 것을 확인했다.
8. 1024×768, 768×1024, 390×844와 320×640에서 읽기와 필기 화면에 가로 넘침이 없고 단추의 높이가 44픽셀 이상인 것을 확인했다.
9. 실제 iPad와 Apple Pencil로는 확인하지 못했다. 펜으로 그을 때 화면이 함께 넘어가지 않는지가 가장 중요한 확인 항목이다.
10. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 86단계 · SQL 실습

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 100문제의 모범 답이 앱과 같은 Python 워커의 SQLite에서 모두 맞고, 고칠 질의는 모두 틀리는 것을 확인했다. 보이는 결과를 그대로 적은 답은 모든 조회 문제에서 다른 자료로 가려졌다.
3. 조회 문제와 예제에서 과정 보기의 마지막 단계가 실제 결과와 행의 순서까지 같은 것을 확인했다.
4. Chrome에서 85단계 빌드로 편집한 자료가 86단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 질의, 과정 보기, 자료 바꾸기와 되돌리기, SQL 파일 내보내기와 받기, 문제 풀이를 확인했다. 표가 처음 나오기까지 0.9초, 질의 한 번에 0.1초였다.
6. WebKit에서 질의와 자료 바꾸기, 과정 보기를 하고, 서버를 끄고 다시 열어 바꾼 자료가 남은 것을 확인했다.
7. 1024×768, 768×1024, 390×844와 320×640에서 실습, 과정 보기와 문제 화면에 가로 넘침이 없고 단추의 높이가 44픽셀 이상인 것을 확인했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 85단계 · 개인 교재 만들기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 글에 태그와 `</script>`가 들어 있어도 글자로만 나오고, 내보낸 파일을 다시 받으면 같은 조각이 되는 것을 확인했다. 형식이 다르거나 잘린 파일은 까닭과 함께 거절했다.
3. Python과 C17을 실제로 추적해 리스트, 표, 딕셔너리, 재귀 호출, 연결 리스트와 트리의 장면을 담았다. 담은 장면에는 주소가 없었다.
4. 기존 복원 테스트로 복원의 순서가 그대로인 것을 확인했다. 처음 구현은 복원 중에 교재를 먼저 읽어 순서가 달라졌고, 저장 작업 안으로 옮겨 고쳤다.
5. Chrome에서 84단계 빌드로 편집한 자료가 85단계로 업데이트한 뒤에도 같았다.
6. Chrome에서 서버를 끄고 두 언어의 결과와 장면을 담아 교재를 만들었다. 내보낸 HTML을 따로 열어 화면과 A4 인쇄 모양을 확인하고 다시 받았다.
7. WebKit에서 결과와 장면을 담고 글을 쓴 뒤, 서버를 끄고 다시 열어 교재를 읽었다.
8. 1024×768, 768×1024, 390×844와 320×640에서 목록, 읽기, 고치기와 코드 쓰기 화면에 가로 넘침이 없고 단추의 높이가 44픽셀 이상인 것을 확인했다.
9. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 84단계 · 프로젝트 변경 이력과 버전 비교

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 보관 기간, 개수와 용량을 시각을 바꾸어 가며 계산으로 확인했다. 줄 견주기는 임의의 글 200쌍에서 결과를 합치면 앞뒤 글이 그대로 나오는 것을 확인했다.
3. IndexedDB에 동시에 쓴 버전이 모두 남고, 쓰기가 실패하면 앞의 이력이 남았다. 본문의 저장 시각과 파일별 복구 지점은 바뀌지 않았다.
4. Chrome에서 83단계 빌드로 편집한 자료가 84단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 편집해 버전이 저절로 남는 것을 확인했다. 달라진 줄을 보고 되돌린 뒤 앱을 다시 열어도 이력이 남았고, 버전을 새 프로젝트로 열었다.
6. WebKit에서 저절로 남기기, 직접 남기기, 견주기와 되돌리기를 하고, 서버를 끈 뒤 다시 열어 이력을 읽었다.
7. 1024×768, 768×1024, 390×844와 320×640에서 목록, 견주기, 지우기 확인과 이름 붙이기 화면에 가로 넘침이 없고 단추의 높이가 44픽셀 이상인 것을 확인했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 83단계 · Python 패키지 관리

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 목록의 버전, 해시와 딸린 파일이 설치된 Pyodide와 같은 것을 확인했다. 크기나 내용이 다른 응답은 저장하지 않았다.
3. Pyodide 314.0.8의 공식 GitHub 배포본으로 11개 예제를 모두 실행했고 적어 둔 출력과 같았다. 자동 테스트는 인터넷 없이 돌도록 시험용 휠을 만들어 쓴다.
4. Chrome에서 배포처의 응답을 공식 배포본의 같은 파일로 바꾸어 6개를 받았다. 연결을 끊고 앱을 다시 연 뒤 예제 6개를 실행했고, 배포처로 간 요청은 없었다. 한글 제목이 있는 그림이 나왔다.
5. Chrome에서 82단계 빌드로 편집한 자료가 83단계로 업데이트한 뒤에도 같았다.
6. WebKit에서 11개 예제를 모두 실행했다. 컴파일된 확장 모듈이 든 NumPy, pandas, SciPy와 scikit-learn도 동작했다.
7. 1024×768, 768×1024, 390×844와 320×640에서 패키지 화면에 가로 넘침이 없고 단추의 높이가 44픽셀 이상인 것을 확인했다.
8. 배포처에 같은 버전의 목록이 있는 것은 확인했다. 이 환경의 브라우저는 jsDelivr에 연결할 수 없어 공개 주소에서 실제로 받는 것은 배포한 뒤에 확인해야 한다.
9. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 82단계 · 나만의 문제 만들기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 번호, 저장 한도, 빠진 항목, 같은 입력의 서로 다른 출력과 쓰던 문제를 계산으로 확인했다. 잘린 파일, 백업 파일, 더 새로운 형식과 항목이 빠진 문제 파일을 까닭과 함께 거절했다.
3. Python과 C17 실제 엔진으로 내 문제를 채점하고, 비운 출력을 채우고, 틀린 출력과 오류가 난 풀이를 구분했다. 두 언어의 시작 코드는 오류 없이 실행됐다.
4. Chrome에서 배포된 81단계와 같은 빌드로 편집한 자료가 82단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 문제를 만들어 두 언어로 풀고 채점했다. 쓰다가 앱을 다시 열어 이어 썼고, 내보낸 파일을 다시 받아 이미 있는 문제와 받을 수 없는 문제가 구분되는 것을 확인했다.
6. WebKit에서 문제를 만들어 두 언어로 채점하고, 서버를 끈 뒤 풀이로 테스트를 확인했다.
7. 1024×768, 768×1024, 390×844와 320×640에서 목록, 받기, 문제, 지우기 확인과 편집 화면에 가로 넘침이 없고 단추의 높이가 44픽셀 이상인 것을 확인했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 81단계 · 모의시험 모드

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 시작, 멈춤, 이어 풀기, 제출과 시간 끝을 시각을 바꾸어 가며 계산으로 확인했다. 문제 고르기는 세 가지 길이마다 60번씩 되풀이해 난이도별 수와 겹치지 않는 주제를 확인했다.
3. Python과 C17 실제 엔진으로 맞은 풀이, 예시만 맞은 풀이, 오류가 난 풀이와 빈 답을 채점해 구분했다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 81단계로 업데이트한 뒤에도 같았고, 시험을 보기 전에는 새 기록이 생기지 않았다.
5. Chrome에서 서버를 끄고 두 언어로 세 문제 시험을 한 번씩 봤다. 두 문제는 예시 풀이를 넣고 한 문제는 비워 두어 3문제 중 2문제를 맞힌 결과가 나왔다. 멈춘 뒤 다시 열어도 남은 시간이 같았다.
6. WebKit에서 두 언어로 시험을 보고 채점했다. 서버를 끈 뒤 효율 분석의 실행과 지난 시험 목록을 열었다.
7. 1024×768, 768×1024, 390×844와 320×640에서 시험 만들기, 시험지, 결과와 위쪽 줄에 가로 넘침이 없는 것을 확인했다. 320 너비에서 위쪽 줄의 번호가 세로로 쌓여 좁은 화면에서는 번호를 시험지에만 두었다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 80단계 · 알고리즘 효율 분석

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 알고리즘 15개 주제의 Python과 C17 프로그램 30개를 앱과 같은 엔진으로 실행해 화면의 횟수와 한 줄도 다르지 않은 것을 확인했다. C17은 경고도 없었다.
3. 고른 이론이 상수, n과 n² 가운데 다른 것보다 실제 횟수에 더 가까운지 주제, 방법과 세는 것마다 계산했다.
4. 검사하면서 병합 정렬의 나누는 자리를 앞서 만든 정렬 비교와 같게 맞추고, 다익스트라의 입력을 힙이 실제로 커지는 그래프로 바꾸었다.
5. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 80단계로 업데이트한 뒤에도 같았다.
6. Chrome에서 서버를 끄고 여덟 주제의 두 언어 프로그램을 실행해 횟수가 일치했다.
7. 1024×768, 768×1024, 390×844와 320×640에서 15개 주제를 끝까지 늘려 가로 넘침이 없는 것과 밝은 화면의 색을 확인했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 79단계 · 다익스트라, 동적 계획법, 그리디, 백트래킹 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 36개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 36개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 자료구조·알고리즘 28개 주제가 모두 입문 3, 기초 4, 중급 3의 10문제인 것을 세어 확인했다.
4. 검사하면서 시간이 같은 길이 드물던 두 문제의 작은 입력을 보강하고 짧던 도움말 네 개를 고쳤다.
5. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 79단계로 업데이트한 뒤에도 같았다.
6. Chrome에서 서버를 끄고 네 주제의 문제를 하나씩 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
7. WebKit에서 AL-1001과 AL-1307을 Python으로, AL-1209와 AL-1508을 C17로 채점했다. 서버를 끈 뒤 77~79단계의 열 주제를 모두 열었다.
8. 1024×768, 768×1024, 390×844와 320×640에서 네 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
9. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 78단계 · 그래프, DFS, BFS 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 28개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 28개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 작은 그래프의 간선 수가 첫 줄과 어긋나던 두 문제를 고치고, 간선이 너무 적어 틀린 풀이를 걸러 내지 못하던 작은 입력을 보강했다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 78단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 77단계 · 재귀, 퀵 정렬, 힙 정렬 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 30개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 뜻이 같은데 표현만 짧던 도움말 두 개를 고치고, 예시가 규칙을 분명히 보이지 못하던 네 문제의 예시를 바꾸었다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 77단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 76단계 · 선택 정렬, 삽입 정렬, 병합 정렬 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 27개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 27개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 어려운 경우가 나오지 않던 작은 입력 한 개와 예시의 답이 설명에 빠진 해설 한 개를 고쳤다. 입력 설명에서 줄이라는 말이 두 뜻으로 읽히던 문제의 이름도 바꾸었다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 76단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. WebKitGTK에서 깊이가 100칸인 트리가 있는 DS-1103을 Python으로, DS-1108과 AL-0607을 C17로 채점해 통과했다. 서버를 끈 뒤 74~76단계의 아홉 주제를 모두 열었다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 75단계 · 선형 탐색, 이진 탐색, 버블 정렬 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 27개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 27개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 틀린 풀이가 드러나는 모양이 거의 나오지 않던 작은 입력 두 개를 찾아 고쳤다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 75단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 74단계 · 힙, 이진 트리, 이진 탐색 트리 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 30개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 틀린 풀이를 놓치는 숨겨진 테스트 한 개와, 어려운 모양이 거의 나오지 않던 작은 입력 두 개를 찾아 고쳤다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 74단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 73단계 · 원형 큐, 덱, 해시 테이블 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 30개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 틀린 기대 출력 한 개와 틀린 풀이를 놓치는 숨겨진 테스트 한 개, 어려운 경우가 나오지 않던 작은 입력 한 개를 찾아 고쳤다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 73단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. WebKitGTK에서 DS-0808을 Python으로, DS-0904를 C17로 채점해 통과했다. 서버를 끈 뒤 아홉 주제의 문제 목록과 한 문제씩의 지문, 힌트를 열었다.
8. 71단계와 72단계의 전체 검사는 다른 확인 작업과 동시에 돌려서 [breakpoints](../../tests/breakpoints.test.ts)의 C17 한 건이 30초 제한을 넘겼다. 두 번 모두 그 검사만 다시 돌려 통과했다. 73단계의 전체 검사는 다른 작업 없이 돌렸다.
9. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 72단계 · 이중 연결 리스트, 스택, 큐 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 24개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 24개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 출력이 512 kB를 넘는 두 문제와 잘못된 풀이가 작은 입력에서 드러나지 않던 두 문제를 찾아 고쳤다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 72단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제 네 개를 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 세 주제의 문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 71단계 · 배열, 문자열, 연결 리스트 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 24개의 Python과 C17 예시 풀이가 예시와 숨겨진 테스트를 경고 없이 통과하고 추적됐다. 작은 입력 60개에서 느린 계산과도 같았다. 예시만 맞춘 틀린 풀이 24개를 숨겨진 테스트와 작은 입력이 모두 걸러 냈다.
3. 검사하면서 틀린 기대 출력 한 개와 틀린 풀이를 놓치는 숨겨진 테스트를 찾아 고쳤다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 71단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 세 주제의 문제를 열어 풀이 파일을 만들고 Python과 C17로 채점했다. 다시 연 뒤에도 풀이 파일이 문제와 이어졌다.
6. 1024×768, 768×1024, 390×844와 320×640에서 30문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 70단계 · 개념 설명 보강 · 알고리즘 15개 주제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 알고리즘의 따라가기 82단계와 확인 문제의 그림 예가 단계 그림의 자료와 모두 같았다. 글에 적은 견준 횟수와 바꾼 횟수도 같았다.
3. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 70단계로 업데이트한 뒤에도 같았다.
4. Chrome에서 서버를 끄고 다시 열어 28개 주제의 여섯 칸을 모두 열었다. 따라가기의 마지막 그림이 입력 오류 없이 열렸다.
5. WebKitGTK 2.52.6(Linux)에서 쉽게 배우기를 열고, 서버를 끈 뒤 따라가기에서 단계 그림으로 가는 것을 확인했다.
6. 1024×768, 768×1024, 390×844와 320×640에서 28개 주제의 여섯 칸에 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 69단계 · 개념 설명 보강 · 자료구조 13개 주제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 따라가기의 64단계와 확인 문제의 그림 예가 단계 그림의 자료와 모두 같았다.
3. Chrome에서 배포된 63단계와 같은 빌드로 편집한 자료가 69단계로 업데이트한 뒤에도 같았다.
4. Chrome에서 서버를 끄고 다시 열어 13개 주제의 여섯 칸을 모두 열었다. 따라가기의 마지막 그림이 입력 오류 없이 열렸다.
5. 1024×768, 768×1024, 390×844와 320×640에서 13개 주제의 여섯 칸에 가로 넘침이 없는 것을 확인했다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 68단계 · C17 구조체, 동적 메모리, 헤더와 파일 나누기

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개와 설명 예제가 실제 C17 컴파일러와 실행 환경의 출력과 모두 같았다. 정답과 예제에서 컴파일 경고가 나지 않았다. 다른 풀이와 흔한 오답 43가지도 바라는 대로 판정했다.
3. 빈칸 문제 두 개가 잘못된 답을 통과시키는 것을 오답 검사가 찾았다. 확인하는 값과 코드를 바꿔 막았다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집하고 문법 문제를 푼 자료가 68단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 다시 열어 C17 12개 주제의 설명 예제를 모두 실행했다. 적힌 출력과 모두 같았다. 파일 나누기 문제의 폴더 만들기, 채점과 틀린 곳 찾기의 고치기 전후 실행도 확인했다.
6. WebKitGTK 2.52.6(Linux)에서 구조체 설명과 파일 나누기 예제 실행, 서버를 끈 뒤의 실행을 확인했다.
7. 768×1024, 390×844와 320×640에서 C17 12개 주제의 설명과 120문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 67단계 · 여러 C 소스 파일 컴파일과 연결

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 실제 Clang과 링커로 필요한 파일만 연결되고, 한 파일로 완성되는 프로그램은 전처럼 한 번만 컴파일되는 것을 확인했다.
3. 정의가 없는 함수, 두 번 정의한 함수, 더한 파일의 문법 오류와 경고가 해당 파일의 줄에 표시됐다.
4. 포함 경로의 `..`가 컴파일러에서 무시되는 것을 찾아 고쳤다. 같은 이름의 헤더가 두 폴더에 있어도 적은 경로의 파일을 읽는다.
5. Chrome에서 main.c, calc.h와 calc.c를 가져와 실행, 추적, calc.c에서 실행, 헤더에 정의를 적은 오류를 확인했다. 서버를 끄고 다시 열어도 함께 컴파일됐다.
6. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 66단계 · C17 배열, 문자열, 포인터

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개와 설명 예제가 실제 C17 컴파일러와 실행 환경의 출력과 모두 같았다. 정답과 예제에서 컴파일 경고가 나지 않았다. 다른 풀이와 흔한 오답 41가지도 바라는 대로 판정했다.
3. 빈칸 문제 두 개가 우연히 맞는 오답을 통과시키는 것을 오답 검사가 찾았다. 확인하는 값을 바꿔 막았다.
4. Chrome에서 배포된 63단계와 같은 빌드로 편집하고 문법 문제를 푼 자료가 66단계로 업데이트한 뒤에도 같았다.
5. Chrome에서 서버를 끄고 다시 열어 C17 아홉 주제의 설명 예제를 모두 실행했다. 적힌 출력과 모두 같았다. 틀린 곳 찾기의 고치기 전후 실행, 둥근따옴표로 적은 빈칸, 코드 채점도 확인했다.
6. WebKitGTK 2.52.6(Linux)에서 문자열 설명과 빈칸 판정, 서버를 끈 뒤의 배열과 포인터 실행을 확인했다.
7. 768×1024, 390×844와 320×640에서 C17 아홉 주제의 설명과 90문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 65단계 · C17 조건문, 반복문, 함수

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개와 설명 예제가 실제 C17 컴파일러와 실행 환경의 출력과 모두 같았다. 정답과 예제에서 컴파일 경고가 나지 않았다. 다른 풀이와 흔한 오답 41가지도 바라는 대로 판정했다.
3. 화면과 저장 방식은 64단계와 같다. 브라우저 확인은 66단계에서 세 단계를 함께 진행한다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 64단계 · C17 변수와 자료형, printf와 scanf, 연산자와 형 변환

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 26개와 설명 예제가 실제 C17 컴파일러와 실행 환경의 출력과 모두 같았다. 정답과 예제에서 컴파일 경고가 나지 않았다. 다른 풀이와 흔한 오답 39가지도 바라는 대로 판정했다.
3. `13 <= age <= 19`를 경고로 알고 만든 문제가 실제로는 컴파일 오류였다. 내용 검사가 찾아 설명과 문제를 고쳤다.
4. 화면과 저장 방식은 63단계와 같다. 브라우저 확인은 66단계에서 세 단계를 함께 진행한다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 63단계 · Python 컴프리헨션, 예외 처리, 클래스

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개와 설명 예제가 실제 Python 엔진의 출력과 모두 같았다. 다른 풀이와 흔한 오답 43가지도 바라는 대로 판정했다.
3. Chrome에서 배포된 60단계와 같은 빌드로 편집하고 문법 문제를 푼 자료가 63단계로 업데이트한 뒤에도 같았다.
4. Chrome에서 서버를 끄고 다시 열어 61~63단계의 아홉 주제를 처음 열고 설명 예제를 모두 실행했다. 적힌 출력과 모두 같았다.
5. Chrome과 WebKitGTK 2.52.6(Linux)에서 빈칸에 끝나지 않는 답을 넣어 시간 제한으로 멈추는 것과, 답을 고쳐 이어서 푸는 것을 확인했다.
6. 768×1024, 390×844와 320×640에서 아홉 주제의 설명과 90문제를 모두 열어 가로 넘침이 없는 것을 확인했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 62단계 · Python 리스트와 튜플, 딕셔너리와 집합, 함수와 변수의 범위

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개와 설명 예제가 실제 Python 엔진의 출력과 모두 같았다. 다른 풀이와 흔한 오답 39가지도 바라는 대로 판정했다.
3. 심사 점수 문제의 기대 출력 하나를 27로 잘못 적었는데 내용 검사가 찾아 20으로 고쳤다.
4. 화면과 저장 방식은 61단계와 같다. 브라우저 확인은 63단계에서 세 단계를 함께 진행한다.
5. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 61단계 · Python 조건문, 반복문, 문자열

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 30개와 설명 예제가 실제 Python 엔진의 출력과 모두 같았다. 다른 풀이와 흔한 오답 39가지도 바라는 대로 판정했다.
3. 화면과 저장 방식은 60단계와 같다. 브라우저 확인은 63단계에서 세 단계를 함께 진행한다.
4. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 60단계 · Python 변수와 자료형, 입력과 출력, 연산자

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. 새 문제 26개와 설명 예제가 실제 Python 엔진의 출력과 모두 같았다. 다른 풀이와 흔한 오답 42가지도 바라는 대로 판정했다.
3. Chrome에서 58단계와 59단계 빌드로 편집한 자료가 60단계로 업데이트한 뒤에도 각각 같았다. 59단계에서 맞힌 문법 문제가 진도에 그대로 나왔다.
4. Chrome에서 입력이 있는 설명과 네 가지 문제를 풀었다. 서버를 끄고 다시 열어 처음 여는 연산자 주제가 열리고 실행되는 것을 확인했다.
5. WebKitGTK 2.52.6(Linux)에서도 입력이 있는 문제, 서버를 끈 뒤의 새 주제와 빈칸 판정을 확인했다.
6. 1024×768, 768×1024, 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 59단계 · 문법 메뉴와 코드 읽기 문제

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 검사에서 두 언어의 실행·추적이 일치했다.
2. Chrome에서 58단계 빌드로 편집한 자료가 59단계로 업데이트한 뒤에도 같았다. 문법을 열기 전에는 세션에 새 항목이 생기지 않았다.
3. Chrome에서 설명 예제 실행, 틀린 답과 힌트, 적어 둔 것과 다른 빈칸 답, 코드 작성 채점, C17 전환을 확인했다. 서버를 끄고 다시 열어 기록이 남아 있고 열어 보지 않은 C17 주제가 열리는 것을 확인했다.
4. WebKitGTK 2.52.6(Linux)에서 설명 실행, 빈칸의 실행 판정, 서버를 끈 뒤의 기록 유지와 C17 주제 열기를 확인했다.
5. 1024×768, 768×1024, 390×844와 320×640에서 가로 넘침이 없었다.
6. C17 설명의 예제 `int whole = 3.9;`가 컴파일 경고를 내는 것을 내용 검사가 찾아 고쳤다.
7. 58단계 소스에서 문법 기록이 든 새 백업을 열었다. 파일과 다른 기록은 그대로 열리고 문법 기록만 빠졌다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 58단계 · 실행 중 대화형 입력

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 추적과 중단점 실행은 같은 값을 표준 입력에 미리 적은 실행과 단계, 변수와 출력이 같았다.
3. WebKitGTK 2.52.6(Linux)에서 배포 빌드를 열어 Python과 C17의 대기와 재개, 90초 대기, 실행 추적, 중단과 재실행을 확인했다. 서버를 끈 뒤에도 C17 입력이 이어졌다.
4. Chrome에서 기다리는 도중 서비스 워커를 강제로 종료하고 답을 보내도 이어서 실행됐다. 65초 대기, 답한 뒤의 무한 반복을 시간 제한으로 중단, 입력 끝, 서버를 끈 뒤의 실행도 확인했다.
5. 화면 키보드 검사는 57단계 코드에서 실패하고 58단계에서 통과한다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 58단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침한 뒤에도 입력을 주고받았다. 1024×420, 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 57단계 · 고급 동적 계획법과 최적화

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 행렬 곱셈 순서는 임의의 크기 200개에서 이웃한 두 행렬을 곱하는 모든 순서를 시도한 답과 같았다. 화면에 적은 묶음대로 다시 계산한 횟수도 같았다.
3. 최장 증가 부분 수열과 최장 공통 부분 수열은 임의의 입력 300개씩에서 모든 부분 수열을 확인한 길이와 같았다. 찾은 수열과 글자는 입력에 순서대로 들어 있었다.
4. 두 언어의 코드를 풀이마다 10~11개 입력으로 실행했다. 출력이 실습과 같았고 C17은 경고가 없었다.
5. 로컬 Chromium에서 여덟 풀이의 두 언어 코드가 화면의 결과와 일치했다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 57단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침한 뒤 두 언어의 실습 코드를 다시 실행했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 56단계 · 최소 신장 트리와 유니온 파인드

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 정점 7개, 간선 9개까지의 임의의 그래프 200개에서 간선의 모든 부분집합을 확인한 답과 세 방법의 가중치 합이 같았다. 원래 이어진 정점은 모두 이어졌다.
3. 단계마다 그림의 묶음이 고른 간선으로 다시 계산한 묶음과 같았다.
4. 두 언어의 코드를 방법마다 10개 입력으로 실행했다. 출력이 실습과 같았고 C17은 경고가 없었다.
5. 로컬 Chromium에서 세 방법의 두 언어 코드가 화면의 결과와 일치했다. 대표 표시가 간선과 겹치던 것을 바깥쪽으로 옮긴 뒤 두 주제에서 다시 확인했다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 56단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침한 뒤 두 언어의 실습 코드를 다시 실행했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 55단계 · AVL 트리

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 방법마다 임의의 할 일 500개에서 남은 키가 집합과 같았고 노드의 높이가 다시 계산한 값과 같았다. AVL 트리는 모든 노드의 균형이 -1~+1이고 높이가 이론의 한계를 넘지 않았다.
3. 회전 앞뒤에서 왼쪽에서 오른쪽으로 읽은 순서가 같았다.
4. 두 언어의 코드를 방법마다 11개 입력으로 실행했다. 출력이 실습과 같았고 C17은 경고가 없었다.
5. 로컬 Chromium에서 두 방법의 두 언어 코드가 화면의 결과와 일치했다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 55단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침한 뒤 두 언어의 실습 코드를 다시 실행했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 54단계 · 힙과 우선순위 큐

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 방법마다 임의의 할 일 300개에서 꺼낸 순서가 정렬한 목록과 같고 모든 부모와 자식이 힙의 순서를 지켰다.
3. 한꺼번에 만들기의 비교는 임의의 입력 200개에서 값의 수의 두 배를 넘지 않았다.
4. 두 언어의 코드를 방법마다 10개 입력으로 실행했다. 출력이 실습과 같았고 C17은 경고가 없었다.
5. 로컬 Chromium에서 네 방법의 두 언어 코드가 화면의 결과와 일치했다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 54단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침한 뒤 두 언어의 실습 코드를 다시 실행했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 53단계 · 해시 테이블과 충돌 처리

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 칸 수 3~13과 할 일 1~16개를 임의로 만든 입력 300개에서 네 방법의 찾기·지우기 결과와 남은 키가 집합과 같았다. 센 횟수도 출력한 길의 길이와 같았다.
3. 예측 문제의 답이 다음 단계에서 보는 칸과 같은지 방법마다 43개 입력으로 확인했다.
4. 두 언어의 코드를 방법마다 10개 입력으로 실행했다. 출력이 실습과 한 줄도 다르지 않았고 C17은 경고가 없었다.
5. 로컬 Chromium에서 네 방법의 두 언어 코드를 화면에서 실행해 모두 일치했다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 53단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침한 뒤 두 언어의 실습 코드를 다시 실행했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 52단계 · 코드 변경 전후 실행 비교

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 두 언어의 학습 예제 28개와 예시 풀이 24개에 주석, 빈 줄과 쓰지 않는 전역 변수를 넣어 비교했다. 출력과 중간 상태의 차이를 하나도 알리지 않았고 모든 단계가 원래 순서대로 짝지어졌다.
3. 처음에는 C17에서 19개가 다르다고 나왔다. 전역 변수가 생기면 함수의 첫 줄에 단계가 하나 더 생기기 때문이다. 이 단계를 차이로 세지 않도록 고쳤다.
4. 처음에는 malloc 직후의 쓰레기 값도 다르다고 나왔다. 두 실행 모두 값을 넣지 않은 칸은 비교하지 않게 하고, 한쪽이라도 넣은 값은 비교하는지 확인했다.
5. 문제은행의 틀린 풀이 24개를 예시 풀이로 고친 것으로 보고, 결과가 달라지는 작은 입력에서 출력과 달라진 곳을 찾았다.
6. 빌드에서 묶음 순환 경고가 나와 출력 정리 함수를 별도 파일로 옮겼다. 경고가 없어졌다.
7. 로컬 Chromium에서 버블 정렬과 C17 최댓값 찾기를 고쳐 비교했다. 390×844와 320×640에서 가로 넘침이 없었다.
8. 별도 프로필에서 43단계 빌드로 편집한 자료가 52단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침해 기억한 코드가 비어 있는지 보고 다시 비교했다.
9. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 51단계 · 실행 기록 검색과 비교

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 두 언어의 학습 예제 28개와 예시 풀이 24개에서 줄마다 다른 조건을 만들어 두 번씩 실행했다. 비교, 나눗셈, 비트 연산, 칸, 속성, 포함 여부를 섞었다. 실행하면서 검사한 결과와 기록에서 찾은 결과가 같았고, 기록에 없는 값이 있는 단계만 확인하지 못한 것으로 세었다.
3. 이 대조에서 50단계의 차이를 찾았다. `a or b`의 앞쪽이 참이어도 뒤쪽 변수가 아직 없으면 멈추지 않았다. Python의 계산 순서대로 고치고 검사를 추가했다.
4. C17에서 넘겨받은 배열을 부른 쪽의 기록으로 읽으면 옛 값이 나온다. 이런 값은 읽지 않고 확인하지 못한 단계로 세는지 확인했다.
5. 화면 검사에서 다시 추적하면 찾던 조건이 사라지는 문제를 찾아 파일별로 기억하도록 고쳤다.
6. 로컬 Chromium에서 버블 정렬과 C17 재귀 함수를 찾고 비교했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 별도 프로필에서 43단계 빌드로 편집한 자료가 51단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침해 조건이 비어 있는지 보고 다시 찾아 비교했다.
8. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 50단계 · 조건부 중단점

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 두 언어의 학습 예제 28개와 예시 풀이 24개에서 조건 없이 모두 멈춘 기록을 만들고, 직접 거른 결과와 조건부로 멈춘 결과를 대조했다. 멈춘 때의 출력과 지역 변수, 지나간 횟수가 같고 프로그램의 출력도 일반 실행과 같았다.
3. 재귀 함수의 첫 줄과 안쪽 줄에 함께 중단점을 두는 검사에서 48단계의 문제를 찾았다. Python에서 첫 줄에 멈춘 호출은 안쪽 줄을 지나쳤다. 48단계의 모든 줄 검사는 출력과 멈춘 줄의 종류만 보아 놓쳤다. 고치고 순서까지 확인하는 검사를 추가했다.
4. 이름이 틀리거나 자료형이 맞지 않는 C17 조건 세 개를 함께 두어, 나머지 중단점의 결과와 원본 컴파일 경고가 그대로인지 확인했다.
5. 로컬 Chromium에서 두 언어의 조건을 터치와 자판으로 적고 실행했다. 390×844와 320×640에서 입력칸을 연 채로 가로 넘침이 없었다. 기본 스크립트가 500 kB를 넘어 두 파일을 memory 묶음으로 옮겼다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 50단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침해 조건이 비어 있는지 보고 C17 조건부 중단점을 다시 실행했다.
7. 실제 iPad에서는 확인하지 않았다. 스마트 따옴표는 자동 검사로만 확인했다. GitHub 반영과 배포는 하지 않았다.

### 49단계 · 변수 집중 관찰

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 두 언어의 학습 예제 28개와 예시 풀이 24개를 추적했다. 찾은 변화를 차례로 따라간 값이 모든 단계의 실제 숫자·문자열과 같았다. 숫자가 바뀐 줄에는 그 변수 이름이 있었다.
3. 처음에는 연결 리스트의 같은 노드를 바뀐 것으로 표시했다. 기록이 이미 펼친 객체를 `ref(DNode)`로 줄여 적기 때문이다. 글자 대신 가리키는 대상을 비교하도록 고쳤다.
4. 처음에는 C17 선택 정렬의 min_idx가 for 줄에서 바뀐 것으로 나왔다. 단계가 없는 문장을 원본 코드에서 찾아 실제 대입한 줄을 표시하도록 고쳤다. 후보가 둘 이상이면 확인한 줄로 구분한다.
5. 로컬 Chromium에서 버블 정렬과 C17 선택 정렬을 터치로 관찰하고 바뀐 단계만 재생했다. 390×844와 320×640에서 가로 넘침이 없었다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 49단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침해 고른 변수가 비어 있는지 보고 C17 관찰을 다시 실행했다.
7. 실제 iPad에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 48단계 · 중단점

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 두 언어의 학습 예제 28개와 예시 풀이 24개에 모든 줄마다 중단점을 두고 일반 실행의 출력과 대조했다. 104건이 모두 같았다.
3. 처음 구현에서 C17의 100만 번 반복은 11.7초가 걸려 기본 제한 10초를 넘었다. 함수를 부르기 직전에만 값을 남기도록 바꿔 0.02초로 줄였다. 이때 바깥 함수의 값이 낡지 않는지 호출 방법 9가지로 확인했다. 매크로로 감싼 호출에서 값이 빠지는 문제를 찾아 고쳤다.
4. 재귀 약 1,000번의 기록이 14 MB까지 커져 호출을 41개로 제한했고 4 MB 이하가 됐다. C17의 일반 추적은 재귀 1,000번에서 메모리 오류로 끝났다. 추적용 스택을 늘려 고쳤다.
5. 화면 검사에서 탭을 바꾸면 앞 파일의 중단점이 새 파일에 생기는 문제를 찾아 고쳤다.
6. 로컬 Chromium에서 줄 번호와 왼쪽 칸을 터치해 두 언어로 실행했다. 390×844와 320×640에서 가로 넘침이 없었다.
7. 별도 프로필에서 43단계 빌드로 편집한 자료가 48단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침해 중단점이 비어 있는지 보고 C17 중단점을 다시 실행했다.
8. 실제 iPad에서는 확인하지 않았다. 줄 번호를 누르기 편한지와 긴 반복의 시간을 기기에서 확인해야 한다. GitHub 반영과 배포는 하지 않았다.

### 47단계 · 예시 풀이와 내 코드 비교

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 예시 풀이 48개가 예시와 숨겨진 테스트를 경고 없이 통과하고 첫 예시의 실행 추적도 끝까지 됐다.
3. 문제마다 작은 입력 60개를 만들어 지문의 제약을 지키는지 확인했다. Python 예시 풀이와 별도로 작성한 검산용 답안의 결과가 모두 같았다. 컴파일이 오래 걸리는 C17은 그중 6개씩 대조했다.
4. 45단계의 오답 24개에 찾기를 적용했다. 처음에는 거리가 같은 배를 다루는 CS-106만 30개 안에 찾지 못했다. 등대를 사이에 두고 마주 보는 배를 자주 만들도록 고쳐 24개 모두 찾았다.
5. 로컬 Chromium에서 CS-208의 틀린 풀이를 두 언어로 비교해 같은 반례를 찾았다. 고친 풀이는 30개에서 모두 같았다. 390×844와 320×640에서 가로 넘침이 없었다.
6. 별도 프로필에서 43단계 빌드로 편집한 자료가 47단계로 업데이트하고 테스트 케이스를 추가한 뒤에도 같았다. 추가한 사례는 기존 목록 끝에 있었다. 서버를 끄고 새로고침해 비교를 다시 실행했다.
7. 실제 iPad에서는 확인하지 않았다. C17로 찾는 데 걸리는 시간도 기기에서 재야 한다. GitHub 반영과 배포는 하지 않았다.

### 46단계 · 단계별 힌트와 해설

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 해설에서 따라간 첫 예시의 답을 문제 자료와 자동으로 대조했다. 중간 값과 계산 횟수는 손으로 다시 계산했다. 이때 CS-206에서 요청마다 두 번 찾는 이진 탐색의 비교 횟수를 한 번분으로 적은 것을 고쳤다.
3. 숨겨진 조건 127개에 도움말이 하나씩 연결되는지 자동으로 검사했다. 조건과 도움말의 뜻이 맞는지는 직접 읽어 확인했다.
4. 로컬 Chromium에서 CS-208의 틀린 풀이를 실제 워커로 채점하고 놓친 조건 두 개의 도움말, 힌트와 해설을 열었다. 맞는 풀이로 바꾸면 도움말이 사라졌다. 390×844와 320×640에서 가로 넘침이 없고 버튼 높이는 44px 이상이었다.
5. 별도 프로필에서 43단계 빌드로 편집한 자료가 46단계로 업데이트한 뒤에도 같았다. 서버를 끄고 새로고침하면 힌트는 닫힌 상태였고 채점과 해설을 다시 쓸 수 있었다.
6. 실제 iPad와 화면 읽기 프로그램에서는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 45단계 · 숨겨진 테스트 케이스

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 모의 오프라인 응답 31개와 두 언어의 실행·추적이 일치했다.
2. 기대 출력을 직접 적고 Python과 C17 답안을 실제 워커로 실행해 대조했다. 127개 모두 두 언어와 일치했다. 입력이 지문의 개수, 범위와 정렬 조건을 지키는지는 별도 함수로 확인했다.
3. 문제마다 공개 예시 두 쌍을 통과하는 틀린 풀이를 하나씩 작성했다. 24개 모두 숨겨진 테스트에서 하나 이상 실패했다.
4. 로컬 Chromium에서 CS-208을 실제 워커로 채점했다. 홀수·짝수 자리만 비교한 풀이는 3/5, 두 언어의 맞는 풀이는 5/5였다. 무한 반복은 제한 시간 해설로, 0으로 나누기는 실행 오류로 표시됐다. 390×844와 320×640에서 가로 넘침이 없었다.
5. 별도 프로필에서 43단계 빌드로 편집한 파일, 표준 입력, 실습 완료와 일별 기록, 테스트 케이스가 45단계로 업데이트하고 채점한 뒤에도 같았다. 서버를 끄고 새로고침해 두 언어를 다시 채점했다.
6. 채점 훅을 진단 묶음에 넣었을 때 빌드가 순환 참조를 알려 학습 묶음으로 옮겼다. 기본 스크립트는 497.33 kB다.
7. 실제 iPad에서는 확인하지 않았다. 큰 입력의 실행 시간도 기기에서 재야 한다. GitHub 반영과 배포는 하지 않았다.

### 44단계 · Python·C17 문제 풀이

1. Linux, Node.js 22.24.0, npm 10.9.9에서 `npm ci`, `npm run build`, `node scripts/check-offline.mjs`와 `npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000`을 실행했다. 수정 전 43단계 소스에서도 같은 명령으로 60개 파일 2,317건이 통과했다. 두 언어의 실행·추적과 모의 오프라인 응답 31개가 일치했다.
2. 처음에는 C17 시작 코드에 stdlib.h가 없어 abs를 쓴 답안이 컴파일되지 않았다. 헤더를 추가했다. 답안의 여러 줄 조건에서 추적이 실패하는 문제는 43단계 소스에서도 재현돼 [알려진 문제 T1](KNOWN_ISSUES.md)로 구분했다.
3. 첫 빌드에서 기본 스크립트가 502.60 kB로 경고 기준을 넘었다. 예시 채점 화면을 진단 묶음으로 옮겨 498.98 kB로 줄였다.
4. 로컬 Chromium의 1024×768에서 CS-203을 두 언어로 열어 실제 워커로 채점했다. 390×844와 320×640에서 문제 상세와 하단 예시 영역에 가로 넘침이 없었다.
5. 별도 프로필에서 43단계 빌드로 파일과 표준 입력을 편집하고 실습 완료를 표시했다. 같은 주소의 빌드를 44단계로 바꾸고 **설정 → 최신 버전 새로고침**을 눌렀다. 파일 본문, 표준 입력, 테스트 케이스, 진도와 일별 기록이 업데이트 전과 같았다. CS-108을 두 언어로 풀어 통과한 뒤 서버를 끄고 새로고침해 다시 채점했다.
6. 실제 iPad Safari와 홈 화면 앱, 외장 키보드와 터치는 확인하지 않았다. GitHub 반영과 배포는 하지 않았다.

### 43단계 · 문제은행과 업데이트

1. Linux, Node.js 24.24.0, npm 11.21.3에서 `npm ci --offline --no-audit --no-fund`, `npm run build`, `node scripts/check-offline.mjs`와 `NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`을 실행했다. 앱 준비 목록 20개, 모의 응답 31개, Python·C17 실행과 추적, 하위 폴더의 C17 출력이 일치했다.
2. 문제 자료와 검색 70건, 앱 화면 11건을 추가했다. ‘입문 영하’ 검색에서 출력 규칙이 검색 대상에서 빠진 것을 확인해 입력과 출력 조건을 포함했다. 24문제의 공개 예시 각 2개를 별도 계산으로 확인했다.
3. 로컬 Chromium 모의 터치와 키보드로 1024×768 및 320×680에서 검색, 상세 이동, Esc로 복귀, 오프라인 재시작을 확인했다. 목록과 상세에 가로 넘침이 없고 버튼 높이는 최소 44px였다. 클립보드 성공과 차단은 jsdom에서 검사했다.
4. 공개 기준 커밋 `0a54caf3`의 빌드와 43단계 빌드를 같은 로컬 주소의 /code-studio/에 차례로 제공했다. 첫 실험은 새 소스의 빌드 시각이 이전 소스보다 빨라 서버가 304를 반환했다. 순서를 바로잡아 다시 실행했다. 임시 main.py를 편집한 후 **설정 → 최신 버전 새로고침**을 눌렀다. 기본 스크립트가 index-CQj0hnu9.js에서 index-D7lwCOu2.js로 교체됐다. 프로젝트와 파일 11개는 저장 순서가 달라 ID별로 모든 필드를 대조했다. 설정과 기존 세션 값도 같았다. 오프라인 재시작 후 다시 대조하고 24문제를 확인했다.
5. 배포 워크플로는 Node.js 22에서 빌드한다. 이후 [f33bb12](https://github.com/kgb2089/code-studio/commit/f33bb12bc18cab72aa780eccade6cdb41a8556a5) 커밋으로 배포를 마쳤다. 실제 iPad Safari와 홈 화면 앱은 로컬 검증과 구분한다.

### 42단계 · 학습 목표와 일별 기록

Linux, Node.js 24.24.0, npm 11.21.3에서 잠금 파일을 유지했다. 임시 프로필과 별도 테스트 데이터로 다음 명령을 사용한다.

```sh
npm ci --no-audit --no-fund
npm run build
node scripts/check-offline.mjs
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000 --reporter=default --reporter=json --outputFile.json=./node_modules/.tmp/tests.json
node scripts/check-docs.mjs ./node_modules/.tmp/tests.json
```

| 대상 | 확인한 내용 |
|---|---|
| E79 | 날짜와 저장 검증 53건 추가. 윤년과 연말, 목표 변경과 해제, 중복 완료·당일 취소, 84개 실습, 다섯 예측 유형, 유효하지 않은 날짜·횟수·주제와 로컬 부분 복구를 확인했다. |
| E80 | 앱과 백업 21건 추가. 목표 저장·변경·해제·삭제, 재시작, 오류와 중단, 추천 재도전, 새 v2 왕복과 복원 전 사본, 누락·빈 기록·손상·취소·저장 실패를 확인했다. 모의 시계를 12월 31일 23시 59분 58초에서 2초 전진시킨 뒤 새 목표를 3회로 변경해도 전날의 1회 달성은 유지됐다. |
| 로컬 Chromium | 서울 시간대의 별도 프로필에서 목표 2회를 키보드로 저장했다. 버블 정렬 단계 완료와 Python 또는 C17 메모리 첫 문제 정답 비교 후 2 / 2회를 확인했다. 날짜 선택, 삭제 취소 후 초점, 오프라인 새로고침 후 달성 유지와 목표만 해제하는 동작을 확인했다. 1024×768과 320×680에서 일별 화면 안쪽 폭과 스크롤 폭은 각각 778px과 305px로 일치했고 버튼 최소 높이는 44px였다. |
| 빌드와 제약 | TypeScript·Vite 빌드와 오프라인 목록 20개, 모의 오프라인 응답 31개와 두 언어의 실행·추적을 확인했다. 브라우저 입력은 모의 터치·키보드다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다. |

### 41단계 · 취약 분야 분석과 복습 추천

41단계는 58개 파일 2,162건이 통과했다. 40단계의 2,122건을 유지하고 40건을 추가했다.

Linux, Node.js 24.24.0, npm 11.21.3에서 첨부 원본을 먼저 빌드하고 57개 파일 2,122건 통과를 확인했다. 41단계는 별도 테스트 데이터와 임시 브라우저 프로필을 사용했다.

```sh
npm ci --no-audit --no-fund
npm run build
node scripts/check-offline.mjs
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000 --reporter=default --reporter=json --outputFile.json=./node_modules/.tmp/tests.json
node scripts/check-docs.mjs ./node_modules/.tmp/tests.json
```

| 대상 | 결과와 범위 |
|---|---|
| E77 | 분석 29건 추가. 팩토리얼 두 문제의 반환값 세 칸을 두 문제로 집계했다. 호출 41개에서 여러 칸을 틀려도 한 문제로 셌다. 언어 차이, 한 문제의 여러 개념, 순위와 중복 방지, 저장 한도도 확인했다. |
| E78 | 앱·복원 11건 추가. 추천을 열어도 세션이 바뀌지 않고, 빈 답으로 같은 문제를 연다. 재오답·해결·삭제와 재시작, v1·노트 없는 v2·빈 노트와 기록이 있는 v2, 초안과 진도 보존을 확인했다. |
| 검사 중 수정 | 대상 검사 123건과 첫 전체 검사에서 각각 ZIP 다운로드용 URL 해제 타이머가 다음 테스트까지 남았다. [백업 화면](../../tests/backup-ui-v2.test.ts)과 [통합 흐름](../../tests/workflow.test.ts)에서 다운로드 시점부터 모의 시간을 적용해 5초 후 해제까지 확인했다. 앱의 백업 코드는 그대로다. 전체 검사에서는 개별 결과와 별도로 미처리 오류가 없는지와 종료 코드도 확인한다. |
| 브라우저 | Chromium 158 임시 프로필에서 Python 메모리 기본 두 문제를 각각 0·0·다른 대상과 0·0·같은 대상으로 틀렸다. 값과 대상 구별이 각각 2문제로 표시됐다. 오프라인 전환 후 4행을 12·20·다른 대상으로 맞혔다. 별도 프로필에서 C17 기본 두 문제도 같은 오답으로 시작해 오프라인에서 10행을 12·0·다른 대상으로 맞혔다. Esc로 추천 탭에 초점이 돌아왔고 오프라인 새로고침 후에도 미해결 1개, 해결 1개와 자료 부족 안내를 확인했다. 320×680에서 추천과 재도전의 안쪽 폭과 스크롤 폭은 305px, 버튼 최소 높이는 44px였다. 터치와 키보드 이벤트는 브라우저에서 모의했다. |
| 빌드 | TypeScript·Vite 빌드와 준비 목록 20개, 모의 오프라인 응답 31개, Python과 C17 실행·추적을 확인했다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다. |

### 40단계 · 오답 노트와 다시 풀기

40단계 완료 시점에는 57개 파일 2,122건이 통과했다. 39단계의 2,043건을 유지하고 79건을 추가했다.

2026-12-24에 macOS, Node.js 26.13.1과 npm 11.20.0을 사용했다. 작업 사본과 전달용 ZIP을 푼 별도 폴더에서 아래 순서로 확인한다. 캐시가 없는 경우 설치 명령을 `npm ci`로 바꾼다.

```sh
npm ci --offline --no-audit --no-fund
npm run build
node scripts/check-offline.mjs
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000 --reporter=default --reporter=json --outputFile.json=./node_modules/.tmp/tests.json
node scripts/check-docs.mjs ./node_modules/.tmp/tests.json
```

| 대상 | 결과와 범위 |
|---|---|
| E75 | 51건 추가. 언어, 응용과 입력, 선택한 호출 범위와 반복, 배낭 용량을 구별했다. 실제 문제와 답 개수, 잘못된 범위, 손상된 시각, 중복과 200문제 한도를 확인했다. |
| E76 | 앱과 백업 22건, 재귀·갱신·배낭 화면 각 2건 추가. 제출 전 답, 틀린 칸, 재채점, 실행 실패와 중단, 늦은 응답, 삭제와 취소를 확인했다. 별도 데이터로 IndexedDB와 동기 사본, 단일 ZIP, v1, 노트가 없거나 비었거나 채워진 v2와 복원 전 사본을 검사했다. |
| 초점 | 해결 상태가 바뀌면 원래 버튼이 사라져 목록 탭으로 초점이 이동했다. 문제 식별자로 새 버튼을 찾도록 수정한 뒤 앱 검사와 브라우저에서 확인했다. |
| 로컬 브라우저 | Python 공유와 재대입 기본 문제에서 0, 0, 다른 대상을 선택했다. 세 칸이 오답으로 남았다. 노트에서 12, 12, 같은 대상으로 다시 풀어 해결했다. Esc로 돌아가면 해당 버튼에 초점이 갔다. 새로고침 후 해결 1문제와 이전 오답을 확인했다. 320×680 창에서 목록·재도전·결과의 안쪽 폭과 스크롤 폭이 모두 305px이고 버튼 높이는 최소 44px였다. |
| 빌드와 오프라인 | TypeScript·Vite 빌드 성공, 오프라인 준비 목록 20개와 모의 응답 31개 확인. 전체 테스트에 실제 Python과 C17 실행·추적이 포함된다. |
| 남은 범위 | 실제 iPad의 브라우저와 홈 화면, 터치·외장 키보드, 강제 종료와 비행기 모드, 기기에서의 다운로드, GitHub 반영과 배포는 보류했다. |

### 39단계 · 개인 학습 대시보드

2026-12-24에 macOS 27.2.1, Node.js 26.13.1, npm 11.20.0에서 확인했다. 아래 설치 명령은 캐시가 없는 환경에서 `npm ci`로 바꾼다.

```sh
npm ci --offline --no-audit --no-fund
npm run build
node scripts/check-offline.mjs
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000 --reporter=default --reporter=json --outputFile.json=./node_modules/.tmp/tests.json
node scripts/check-docs.mjs ./node_modules/.tmp/tests.json
```

| 대상 | 결과와 범위 |
|---|---|
| E73 | 집계 34건 추가. 기록이 없는 주제도 남은 실습에 포함했다. 최근 기록의 시각이 같을 때만 마지막 주제를 우선한다. 마지막 ID만 남은 경우 미방문 목록 순서가 바뀌는 문제를 재현해 수정했다. |
| E74 | 기존 앱·백업 검사에 17건 추가. 검색, 완료 목록 펼침, 직접 이동, 초안과 초점, 모의 터치·키보드, DFS와 BFS의 서로 다른 입력, 초기화와 재시작을 확인했다. 진도 없는 v1·v2와 진도가 비었거나 채워진 v2로 복원 후 집계를 비교했다. |
| 빌드와 오프라인 | TypeScript·Vite 빌드 성공. 오프라인 준비 목록 20개, 모의 응답 31개가 일치했다. Python·C17 실행과 추적을 확인했다. |
| 브라우저 | 로컬 빌드에서 버블 정렬의 세 항목을 완료했다. 84개 중 3개, 진도 4%, 완료 주제 1개, 남은 실습 81개가 표시됐다. 자료구조 필터에서 배열을 검색해 예제 코드로 이동하고 최근 학습에서 버블 정렬 2단계를 복구했다. 밝은 테마와 어두운 테마, 320×680 창을 검사했다. 대시보드 안쪽 너비와 스크롤 너비가 모두 305px, 최소 버튼 높이가 44px였다. |
| 알림 회귀 | 첫 압축본에서 테스트 종료 후 타이머가 닫힌 화면에 접근한 오류가 발생했다. 같은 ZIP 복원 오류를 연달아 표시할 때 첫 타이머를 취소하고 앱을 닫을 때 남은 타이머도 취소하는지 검사했다. |
| 초점 회귀 | 확인 화면에서 초점이 문서 본문으로 빠져 Esc로 대시보드까지 닫혔다. 이동을 요청한 버튼과 돌아가기 버튼을 직접 참조했다. 설정의 최신 버전 새로고침으로 초점을 수정한 로컬 빌드를 적용하고, Esc 한 번으로 배열 이어보기로 돌아간 뒤 다시 Esc를 눌러 초안 7, 1, 2가 유지됨을 확인했다. |
| 한계 | 실제 기기의 터치·외장 키보드, 화면 확대, 기내 모드와 강제 종료, 다운로드 검증은 남아 있다. iPad 실기기 검증과 GitHub 반영·배포는 진행하지 않았다. |

### 38단계 · 진도와 완료 기록

macOS 27.2.1, Node.js 26.13.1, npm 11.20.0에서 잠금 파일로 설치했다. 원본은 54개 파일 1,918건이 통과했다. 원본과 최종 Vitest JSON의 파일 경로와 테스트 이름을 대조했다. 전체 실행에서 기존 테스트 누락과 실패, 건너뛴 사례는 없었다.

```sh
npm ci --no-audit --no-fund --prefer-offline
npm run build
node scripts/check-offline.mjs
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000 --reporter=default --reporter=json --outputFile.json=./node_modules/.tmp/tests.json
node scripts/check-docs.mjs ./node_modules/.tmp/tests.json
```

| 대상 | 확인 내용 |
|---|---|
| E71 | 28개 주제의 마지막 단계와 수동 완료를 구별했다. 재귀에 fib 4 적용, C17 선택, 오프라인 재시작, 예측 답·미적용 입력 제외, 그래프 목표와 정렬 원래 순서, 재생 정지와 패널 닫기를 검사했다. |
| E72 | 가상 IndexedDB와 별도 localStorage 사본으로 진도 유지·교체·되돌리기, 손상·취소·저장 실패와 일반 소스 ZIP 추가를 확인했다. JSZip으로 실제 ZIP을 생성하고 모의 다운로드에서 받은 바이트를 읽었다. |
| 회귀 | 첫 전체 검사에서 이전 v2에 진도 필드가 새로 생겨 깊은 경로 백업의 동등성 검사 1건이 실패했다. 필드가 없는 세션은 생략하도록 수정했다. 관련 133건과 전체 1,992건이 재검사에서 통과했다. |
| 빌드와 오프라인 | TypeScript와 Vite 빌드 성공. 오프라인 목록 19개 생성, 모의 응답 30개 일치. 실제 Pyodide와 Clang/WASM으로 실행·추적 결과를 대조했다. |
| 로컬 브라우저 | 1280px 창에서 버블 정렬의 다음 단계와 단계 실습 완료를 누른 뒤 새로고침했다. 학습 모드를 다시 열어 2/37단계와 실습 1/3을 확인했다. 패널을 240px로 좁히고 밝은 테마로 바꿨다. 진도 영역 안쪽의 표시 폭과 스크롤 폭은 모두 218px였다. 이어보기 후 단계 그림에 초점이 갔다. |
| 미확인 | 실제 터치와 외장 키보드, 기기 저장 한도와 강제 종료, 파일 앱 다운로드, iPad Safari와 홈 화면 설치·업데이트는 별도 확인이 필요하다. GitHub 반영과 배포는 보류했다. |

### 37단계 · 1차 개발 최종 검증

2026-12-19에 macOS 27.2.1, Node.js 26.13.1로 확인했다. 캐시가 없는 경우 첫 명령은 `npm ci`로 바꾼다. JSON 보고서는 재검사용 임시 파일이며 전달 소스에서 제외한다.

```sh
npm ci --offline --no-audit --no-fund --ignore-scripts
npm run build
node scripts/check-offline.mjs
./node_modules/.bin/vite-node scripts/measure-project.ts
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000 --reporter=default --reporter=json --outputFile.json=./node_modules/.tmp/tests.json
node scripts/check-docs.mjs ./node_modules/.tmp/tests.json
```

| 확인 대상 | 판정과 범위 |
|---|---|
| 경로 재현 | 36단계의 초기 경로 검사 11건 중 10건이 실패했다. 폴더 30개부터 최상위 이름이 사라져 단일 ZIP의 두 파일이 하나가 됐다. 전체 백업은 원본을 보존했지만 복원 후 실행용 경로가 잘렸다. 수정 후 11건 모두 통과했다. |
| 경로 경계 | 29·30·31·64·256개 폴더의 동명 파일, 30·64개 폴더의 C17 진단과 단일 ZIP 재가져오기, 48개 폴더의 전체 백업 v1·v2를 검사했다. 12,000개 폴더는 경로 계산만 확인했다. |
| 앱 조작 | 같은 위치에 이름이 겹치거나 이동 대상이 올바르지 않으면 실행·추적·채점·단일 ZIP 또는 잘못된 이동을 중단한다. 대기하던 편집은 정상적으로 저장한다. |
| 통합 검증 | 깊이 1·36 각각 Python·C17 × v1·v2의 4개 조합을 확인했다. CodeMirror에서 편집한 뒤 저장·실행·추적·채점하고, ZIP을 복원해 앱을 다시 마운트한 후 결과를 대조했다. |
| 빌드와 오프라인 | 기본 스크립트 489.72 kB, 프로젝트 묶음 108.68 kB. 500 kB 초과 경고 없음. 준비 목록 19개와 엔진 파일을 포함한 모의 응답 30개가 일치했다. 두 언어 실행·추적과 하위 폴더 C17 출력 일치 확인. |
| 성능 | 아래 36단계와 같은 방식으로 파일 2,000개에서 실행 준비 중앙값 0.899ms, 단일 ZIP 생성 58.186ms를 기록했다. 기기 체감 속도와는 다를 수 있다. |

[문서 검사](../../scripts/check-docs.mjs)는 인자 없이도 README의 문서 목록, 상대 링크 대상, 버전과 테스트 표를 검사한다. Vitest JSON을 주면 실행 결과의 파일별 통과 건수도 비교한다. 외부 URL의 접속 가능 여부는 검사하지 않는다.

**검증 한계** · 실제 Pyodide와 Clang/WASM을 사용했다. jsdom, fake-indexeddb, 모의 서비스 워커와 같은 프로세스 내 워커 메시지로 검사했다. 실제 기기 파일 다운로드, 시각적 배치, 별도 스레드, 장기간 저장과 업데이트는 별도 확인이 필요하다. Node.js 22 배포 환경과 실제 iPad는 실행하지 않았다. GitHub에 반영하거나 배포하지 않았다.

### 36단계 재현과 검증

macOS 27.2.1, Node.js 26.13.1에서 다음 명령으로 검사했다. 설치 캐시가 없으면 첫 줄은 `npm ci`로 바꾼다.

```sh
npm ci --offline --no-audit --no-fund --ignore-scripts
npm run build
node scripts/check-offline.mjs
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000
./node_modules/.bin/vite-node scripts/measure-project.ts
```

**통합 흐름** · [workflow](../../tests/workflow.test.ts)에서 루트와 src에 동명 파일을 두고 하위 파일만 CodeMirror로 편집한다. Ctrl+S 후 두 저장소에서 소스를 비교한다. 입력 14를 세 배로 만드는 프로그램의 일반 실행과 추적 출력 42, 추적 단계 생성, 입력 12·−3·0의 채점 결과를 확인한다. 마지막 기대값을 일부러 1로 두어 통과 2건과 실패 1건을 구별하는지 검사한다.

ZIP을 만든 뒤 소스와 표준 입력을 바꾼다. 앱의 복원 확인창을 통해 교체하고 복원 직전 사본이 편집 내용을 보존하는지 확인한다. 앱을 다시 마운트한 뒤 v1에서는 현재 입력 −7에 따라 −21, v2에서는 저장한 입력 14에 따라 42가 출력된다. 실행, 추적과 채점을 모두 다시 검사한다. v1은 기존 내보내기 함수로, v2는 설정의 전체 백업 버튼으로 만든다. 두 언어에서 각각 반복한다.

**측정** · [측정 스크립트](../../scripts/measure-project.ts)를 두 버전에서 동일하게 실행한다. 35단계에서는 스크립트만 해당 루트의 scripts에 복사한다. 하위 폴더 src에 짧은 Python 파일을 넣고 파일 수마다 각 작업을 2회 예열한 뒤 7회 측정한 중앙값이다. 각 행의 단위는 ms다.

| 파일 수 | 실행 준비 35단계 | 실행 준비 36단계 | 단일 ZIP 35단계 | 단일 ZIP 36단계 |
|---:|---:|---:|---:|---:|
| 100 | 0.331 | 0.059 | 3.470 | 3.421 |
| 500 | 4.383 | 0.190 | 18.478 | 13.805 |
| 1,000 | 15.047 | 0.384 | 44.688 | 26.855 |
| 2,000 | 62.746 | 0.766 | 125.101 | 55.991 |

실행 준비는 `buildProjectFiles`의 경로·본문·진단 색인 생성까지다. 단일 ZIP은 `exportProjectAsZip`을 호출해 메모리에 ZIP을 만들고 다운로드 요청을 모의하는 구간이다. 엔진 준비, 컴파일·코드 실행, 전체 백업과 디스크 저장 시간은 제외한다. 측정 후 프로젝트와 ZIP의 모든 소스 경로·본문 및 ZIP CRC를 대조한다. 자동 테스트는 장비마다 달라지는 시간 대신 파일 ID를 읽는 횟수에 상한을 두어 전체 순회가 파일마다 반복되는지 검사한다.

**검증 환경** · 기본 스크립트 498.14 kB, 빌드와 모의 오프라인 응답 29개, 두 언어 실행·추적과 하위 폴더 C17 출력 대조를 통과했다. 실제 CodeMirror와 Pyodide·Clang/WASM을 사용했다. jsdom, fake-indexeddb, 같은 프로세스 안에서 연결한 워커 메시지, 다운로드 가로채기로 시험했다. 실제 브라우저 렌더링, 워커 스레드 간 전송, 기기 저장 속도를 재지 않았다. 실제 사용자 자료를 쓰지 않았다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

### 35단계 재현과 검증

1. macOS 27.2.1과 Node.js 26.13.1에서 캐시를 사용해 `npm ci --offline --no-audit --no-fund --ignore-scripts`를 실행했다. `npm run build` 결과 기본 스크립트는 498.08 kB, 학습 모듈은 187.09 kB였다. 결과 CSS에서 패널 쿼리 네 개, 조작부 높이 44px 이상과 텍스트 입력 16px 규칙을 확인했다.
2. `NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`으로 전체를 검사했다. jsdom에서 240px 폭을 지정한 패널로 28개 주제의 단계 경계와 테마 전환을 확인했다. 입력·초점 이동, 조합 중 Enter와 실행 중 Esc, 터치 포인터와 재생 타이머, 예측 답과 언어 유지 등을 포함해 56건을 신설했다.
3. 앱 테스트 9건을 추가했다. 창 너비 320·390·520·768·959·960·1,024px에서 테마와 전체 화면을 바꾸고 창을 다시 조절해 초안과 단계를 비교했다. 별도 백업 v1·v2를 각각 복원해 학습 단축키가 편집기 실행이나 추적을 일으키지 않는지, 재시작 후 프로젝트·파일·설정·세션·배치와 복원 전 사본이 유지되는지 검사했다.
4. `node scripts/check-offline.mjs`로 모의 오프라인 응답 29개와 두 언어의 실행·추적, 하위 폴더 C17 결과를 대조했다. 로컬 서버의 포트 열기가 거부되어 실제 브라우저를 확인하지 못했다. jsdom은 화면 배치와 실제 터치·외장 키보드 사용감을 검증하지 않는다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

### 34단계 재현과 검증

1. macOS 27.2.1, Node.js 26.13.1에서 캐시를 사용해 `npm ci --offline --no-audit --no-fund --ignore-scripts`로 준비했다. `npm run build` 결과 기본 스크립트는 497.48 kB, 해설 모듈은 17.83 kB였다. `NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`으로 전체를 검사했다.
2. Python 9개, C17 8개 입력을 각각 실제 워커에서 일반 실행과 추적으로 대조했다. 인덱스, 문법, 표준 입력, 선언 누락, 헤더 오류, 연결 실패, 경고, 종료 코드와 트랩 등을 포함한다. 진단의 원문과 위치가 바뀌지 않았고 두 모드의 안내가 일치했다.
3. jsdom에서 해설을 열고 코드 이동과 분리되는지, 메모를 오류로 표시하지 않는지, 재채점 시 이전 설명이 사라지는지 검사했다. 동명 파일의 실제 CodeMirror 커서와 밑줄을 확인했다. 모의 IndexedDB에서 v1과 v2 테스트 ZIP을 각각 복원한 뒤 해설 열기와 재시작을 거쳐 파일·설정·세션과 복원 전 사본을 확인했다. 실제 사용자 자료는 사용하지 않았다.
4. `node scripts/check-offline.mjs`로 해설 모듈을 포함한 모의 오프라인 응답 29개와 두 언어의 실행·추적, 하위 폴더 C17 출력을 검증했다. 미리보기 서버는 로컬 포트 열기가 거부되어 실제 브라우저 조작을 확인하지 못했다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

### 33단계 재현과 검증

1. macOS 27.2.1, Node.js 26.13.1에서 `npm ci --offline --no-audit --no-fund --ignore-scripts`로 준비했다. `npm run build`에서 기본 스크립트 497.72 kB, 학습 모듈 185.25 kB로 500 kB 초과 경고가 없었다. `NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`으로 전체를 확인했다.
2. 정점 4개에서 가능한 단순 무방향 그래프 64개에 정점 보존용 자기 루프를 추가했다. 모든 시작점과 목표, 두 이웃 순서에서 경로의 연결과 중복을 확인하고 별도로 구한 최단 거리와 BFS의 간선 수를 대조했다. Python과 C17 워커로 각각 11가지 입력을 실행했다. 13개 정점에서 개별 방문 순서가 빠졌던 회귀를 수정한 뒤 다시 검사했다.
3. 로컬 미리보기에서 기본 그래프의 두 언어 결과가 일치했다. BFS 목표 5 발견 시 9/12단계, 큐 [3, 4, 5]와 경로 0 → 2 → 5를 확인했다. Enter로 **큰 번호부터**를 선택하면 두 경로가 같아졌고 C17 실행이 일치했다.
4. `node scripts/check-offline.mjs`에서 모의 오프라인 응답 28개와 Python·C17 실행·추적 및 C 하위 폴더 출력을 확인했다. 네트워크 요청이 실패하는 jsdom과 모의 IndexedDB에서 v1·v2 테스트 ZIP을 각각 복원하고 그래프 비교 후 재시작했다. 프로젝트, 파일, 설정, 세션과 복원 전 사본, 재시작 시 배치가 유지됐다. 실제 사용자 자료는 쓰지 않았다. 브라우저의 완전한 네트워크 차단 재실행과 터치 실측은 이번 단계에서 확인하지 않았다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

### 32단계 재현과 검증

1. Linux, Node.js 24.24.0에서 `npm test -- tests/sort-comparison.test.ts --hookTimeout=60000`과 `npm test -- tests/sort-comparison-ui.test.ts`를 실행했다. −1, 0, 1로 만든 길이 1~5의 모든 배열 363개를 정렬했다. 역전 수와 버블 교환 수 및 삽입 이동 수를 대조했다. 길이 1~12의 정순·역순 입력은 이론값과 대조했다. Python과 C17에서 언어별 11개 입력으로 여섯 정렬의 결과와 집계 18개를 검증했다.
2. `npm run build` 결과 기본 스크립트는 494.69 kB, 학습 모듈은 177.22 kB였다. `npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`으로 전체 검사했다. `node scripts/check-offline.mjs`에서 모의 오프라인 응답 28개, 두 언어의 실행·추적, 하위 폴더의 C17 실행과 추적 출력을 확인했다.
3. 로컬 Chromium에서 터치 에뮬레이션과 Enter·Space·Escape로 순서 전환, 비교표의 정렬 변경, 실행 중단과 재시도, 잘못된 입력 처리와 편집기 보존을 확인했다. 서버를 끄고 오프라인으로 새로고침한 뒤 테마를 바꾸고 한 원소, 음수와 중복, 역순 12개, −2,147,483,648과 2,147,483,647을 포함한 입력을 두 언어로 대조했다. 각 정렬을 눌러 마지막 단계로 이동했다.
4. 별도 프로필에서 31단계의 테스트 파일, 표준 입력과 테마를 바꿔 저장했다. 같은 로컬 주소에서 **최신 버전 새로고침**으로 갱신했다. 갱신 전후와 배낭 실습, 정렬 비교 각각의 전후에 전체 백업 v2 JSON의 내보낸 시각을 제외한 모든 값이 일치했다. 실제 iPad 검증과 GitHub 반영·배포는 보류했다.

### 31단계 재현과 검증

1. Linux, Node.js 24.24.0에서 `npm test -- tests/knapsack.test.ts --hookTimeout=60000`과 `npm test -- tests/knapsack-ui.test.ts`로 확인했다. 추가한 89건과 17건은 문제별 선택과 답 변경, 각 실행의 중단 및 재시도, 11가지 입력의 부분집합 최적값, 2차원·1차원 기록의 대조와 변형된 기록의 거부 등을 검사한다. `cap 4 | 2:5`에서 용량 순서를 뒤집으면 두 언어 모두 최대 가치가 5에서 10으로 잘못 바뀌었다. 기본 한도 400단계에서 최대 크기의 두 풀이가 각각 완료됐다.
2. TypeScript가 추론하지 못한 대입 기록의 형식을 명시했다. 빌드에서 510.32 kB 크기 경고가 나와 [번들 설정](../../vite.config.ts)에서 배낭 실습 두 화면을 기존 학습 모듈에 포함했다. `npm run build` 결과 기본 스크립트는 492.75 kB, 학습 모듈은 164.64 kB였다. `npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`으로 전체 테스트를 확인했다. `node scripts/check-offline.mjs`에서 오프라인 응답 28개와 두 언어의 실행·추적, C17 하위 폴더 확인을 마쳤다.
3. Chromium에서 터치 에뮬레이션과 Enter·Space·Escape로 기본 문제 오답 수정, 중단 후 재시도, 기존 표 이동, 적용 오류 후 이전 답 유지와 두 언어의 최대 가치 11을 확인했다. 서버 종료와 오프라인 새로고침 후 테마를 전환하고 동점(8칸, 5), 무게 0(2칸, 11), 무게 초과(3칸, 0), 최대 크기(66칸, 19)를 두 언어로 확인했다.
4. 별도 프로필에서 30단계 테스트 파일, 표준 입력과 테마를 바꾸고 같은 로컬 주소에서 **최신 버전 새로고침**으로 갱신했다. 전체 백업 v2의 JSON은 갱신 전후, 두 배낭 실습 전후 각각 내보낸 시각을 제외한 모든 항목이 일치했다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

### 30단계 재현과 검증

1. Linux와 Node.js 24.24.0에서 `npm test -- tests/knapsack.test.ts --hookTimeout=60000`과 `npm test -- tests/knapsack-ui.test.ts`를 실행했다. 각 부분 문제의 가능한 물건 조합을 열거해 최대 가치와 복원한 조합을 확인했다. 두 언어에서 무게 초과, 동점, 0, 최대 크기 등을 대조했다. 실행 중단, 잘림과 변형된 기록은 일치로 처리하지 않았다.
2. `npm run build`와 `npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`이 통과했다. `node scripts/check-offline.mjs`로 새 설치, 갱신 실패와 재시도, 모의 오프라인 응답 28개, 두 언어의 실행과 추적, C17 하위 폴더를 확인했다.
3. 로컬 Chromium에서 터치 에뮬레이션으로 기본 32칸과 최대 가치 11을 대조했다. Escape 중단 후 재시도, Enter·Space 이동, 잘못된 입력의 이전 표 보존을 확인했다. 서버를 끄고 브라우저를 오프라인으로 바꾼 뒤 새로고침했다. 테마를 바꿔 두 언어 모두 동점 8칸에서 5, 용량 0인 2칸에서 11, `cap 10 | 0:3,1:2,2:5,3:6,4:1,2:3`의 66칸에서 19를 확인했다. 마지막 예제의 추적은 Python 312단계, C17 219단계로 기본 한도 400 이내였다.
4. 별도 Chromium 프로필에서 29단계의 파일, 표준 입력과 테마를 바꿔 저장했다. 같은 로컬 주소에서 **최신 버전 새로고침**으로 30단계를 적용했다. 갱신 전후와 배낭 실습 후 전체 백업 v2의 JSON에서 내보낸 시각을 제외한 모든 값이 일치했다. 실제 사용자 자료는 사용하지 않았다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

### 29단계 재현과 검증

1. 28단계 전체 소스 ZIP의 170개 파일이 작업 사본과 일치했다. 이전 빌드에서 준비한 잠금 파일 기준 의존성을 유지했다. 대상 검사는 `npm test -- tests/fib-space.test.ts tests/fib-space-ui.test.ts --hookTimeout=60000`으로 재현할 수 있다.
2. 기존 두 검사 파일에 25건과 26건을 각각 추가했다. 실제 Pyodide와 Clang·WASI 워커에서 0~7을 실행했다. 0과 1에서는 문제가 없고, 2~7의 총 21개 반복을 언어별로 검사했다. 항 번호와 두 피연산자, 세 값과 하나씩 틀린 경우를 확인했다. 실제 추적 단계 제한과 모의 누락에서도 점수를 보류했다. jsdom에서는 모의 기록으로 문제 이동, 입력 검증, 오답과 재도전, 이전 실습 유지와 늦은 응답 등을 확인했다.
3. 임시 Chromium 138 프로필에서 1366×960으로 두 엔진을 준비했다. Python 실행을 Escape로 중단한 뒤 오답 1개로 재시도하고 다시 풀었다. 양쪽 언어의 fib(5) 네 문제를 모의 터치와 키보드로 탐색·채점했다. 서버를 끄고 오프라인으로 전환한 뒤 1024×900에서 새로고침하고 테마를 바꿨다. 두 언어에서 fib(0)과 fib(1)의 초기화 설명, fib(2)와 fib(7)의 모든 문제, 두 자리 답과 이전 문제의 답안 유지를 확인했다. 편집기 본문이 유지됐고 페이지 오류가 없었다.
4. 별도 임시 프로필의 28단계에서 편집 파일, 표준 입력과 테마를 바꾼 뒤 같은 로컬 주소에서 **최신 버전 새로고침**으로 29단계를 적용했다. 업데이트 전후, 새 실습 실행과 문제 이동 전후에 각각 전체 백업 ZIP의 JSON을 대조했다. 내보낸 시각을 제외한 모든 값이 일치했다.
5. Linux와 Node.js 24.24.0에서 `npm run build`, `npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`과 `node scripts/check-offline.mjs`가 통과했다. 가장 큰 JS 묶음은 492.56 kB, 학습 묶음은 144.30 kB다. 모의 오프라인 응답 28개(앱 17개와 엔진 11개) 및 두 워커의 실행과 추적을 검증했다. 실제 iPad 검증과 GitHub 반영·배포는 보류했다.

### 28단계 재현과 검증

1. 27단계 ZIP의 166개 파일을 작업 사본과 대조하고 `npm ci --no-audit --no-fund`로 설치했다. 원본과 변경 후의 tabulationCode를 호출해 두 언어의 입력 0~7에서 기존 표 비교 프로그램 16개가 같은 문자열인지 확인했다. 신규 검사는 `npm test -- tests/fib-space.test.ts tests/fib-space-ui.test.ts`로 실행할 수 있다.
2. Pyodide와 Clang·WASI 워커에서 두 함수의 일반 실행과 추적 출력을 확인했다. fib(0)~fib(7)의 최종값은 각각 0, 1, 1, 2, 3, 5, 8, 13이다. 400단계 안에 끝났으며 매 갱신마다 n+1칸, 두 변수의 값, 합과 코드 행을 대조했다. 실제 추적 제한을 낮춘 경우와 복제한 기록에서 대입 누락, 반복 번호와 반환 오류 등을 만든 경우에 결과를 보류했다.
3. jsdom에 모의 실행 기록을 넣어 초기화와 갱신별 항 수, 1번과 2번 항의 구분, 이동 경계, 예측 답안 보존, 언어·입력 변경, 뒤늦은 응답, 중단·실패 후 재실행을 확인했다.
4. Chromium 138의 임시 프로필에서 두 엔진을 준비했다. 1366×960에서 Python 실행을 Escape로 중단하고 다시 시도했다. Python과 C17의 fib(4)에서 모의 터치와 Enter·Space로 갱신을 탐색하고 재실행을 확인했다. 로컬 서버를 끄고 브라우저를 오프라인으로 바꾼 뒤 1024×900으로 새로고침하고 테마를 전환했다. 두 언어에서 fib(0), fib(1), fib(2), fib(7)의 모든 갱신 단계, 표의 각 값과 항 수, 마지막 합과 이동 경계를 확인했다. 편집기 본문이 유지됐고 페이지 오류가 없었다.
5. 별도 Chromium 프로필에서 27단계의 테스트 파일을 편집하고 표준 입력과 테마를 변경했다. 같은 로컬 주소의 빌드를 28단계로 바꾸고 설정에서 **최신 버전 새로고침**을 눌렀다. 새 앱 묶음이 로드됐고 전체 백업 ZIP을 풀어 비교한 결과 내보낸 시각을 제외한 JSON 전체가 일치했다. 28단계 학습 화면에서 공간 비교 실행과 이동 전후에도 같은 방법으로 일치를 확인했다. 실제 사용자 자료를 사용하지 않았다.
6. Linux와 Node.js 24.24.0에서 `npm run build`가 통과했다. 가장 큰 JS 묶음은 492.55 kB, 학습 묶음은 137.45 kB였다. `node scripts/check-offline.mjs`에서 모의 오프라인 응답 28개(앱 17개, 엔진 11개)와 두 워커의 실제 실행·추적을 확인했다.
7. 첫 전체 검사에서 병렬 워커 4개로 실행했을 때 기존 recursion-prediction의 준비 단계가 10초를 초과했다. 1,196건 통과, 62건 건너뜀으로 전체 검사가 실패했다. 기존 검사와 앱의 실행 제한을 유지하고 `npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000`으로 다시 실행해 1,258건 모두 통과했다. 실제 iPad와 GitHub 배포는 보류했다.

### 27단계 재현과 검증

1. 26단계 ZIP의 162개 파일을 작업 사본과 대조했다. 기존 잠금 파일과 설치된 의존성을 사용했다. 새 검사는 `npm test -- tests/fib-tabulation.test.ts tests/fib-tabulation-ui.test.ts`로 재현한다.
2. Pyodide와 Clang·WASI 워커에서 fib(0)~fib(7)을 일반 실행하고 추적했다. 두 함수의 출력과 반환값은 입력 순으로 0, 1, 1, 2, 3, 5, 8, 13이었다. 첫 저장마다 8칸의 내용과 대입 위치를 확인했다. 기본 400단계에서 모두 완료했다. fib(4)를 65단계에서 자르면 비교를 보류했다. 배열·반환값·반복 변수·행 번호와 호출 순서의 오류는 기록을 변형해 검사했다.
3. jsdom에서 모의 기록으로 새 화면 18건을 확인했다. fib(0)의 이동 제한, fib(1)의 한쪽 완료, fib(7)의 마지막 합, 언어 변경 후 늦은 응답, 중단·실패 뒤 낡은 표 제거와 재시도 등을 포함한다.
4. Chromium 138의 별도 프로필에서 1366×960으로 두 엔진을 준비했다. 모의 터치와 키보드로 fib(4)를 비교했다. Python 실행을 Escape로 중단한 뒤 재시도하고 표를 다시 채웠다. 로컬 서버 종료 후 1024×900에서 새로고침하고 테마를 바꿨다. 두 언어의 fib(0), fib(1), fib(7)에서 모든 저장 단계의 칸과 이전·다음 이동 경계를 확인했다. 기존 메모이제이션 비교, 피보나치와 팩토리얼 예측도 검사했다. 편집기 본문은 유지됐고 페이지 오류는 없었다. iPad 실기기 검증은 보류했다.
5. Linux와 Node.js 24.24.0에서 `npm test -- --maxWorkers=4 --minWorkers=1` 1,148건, `npm run build`, `node scripts/check-offline.mjs`가 통과했다. 가장 큰 JS 묶음은 492.55 kB, 학습 묶음은 130.05 kB였다. 모의 서비스 워커에서 새 설치·갱신 실패·재시도와 앱 17개, 엔진 11개의 오프라인 응답 일치를 확인했다.

### 26단계 재현과 검증

1. 직전 25단계 ZIP과 작업 사본의 158개 파일이 일치했다. 기존 잠금 파일과 설치된 의존성을 사용했다. 신규 두 파일은 `npm test -- tests/fib-comparison.test.ts tests/fib-comparison-ui.test.ts`로 확인할 수 있다.
2. 워커의 Pyodide와 Clang·WASI에서 fib(0)~fib(7) 일반 실행과 추적의 출력·종료 상태를 대조했다. 입력 순서대로 기본 호출은 1, 1, 3, 5, 9, 15, 25, 41회이고 메모이제이션은 1, 1, 3, 5, 7, 9, 11, 13회였다. 재사용은 0, 0, 0, 1, 2, 3, 4, 5회였다. fib(7) 추적은 Python 304단계와 C17 307단계였다. 250단계로 낮추면 비교를 보류했다. 잘못된 부모, 진입 ID 재사용, 반환 행과 표의 불일치 등은 기록을 변형해 확인했다.
3. jsdom 화면에는 모의 실행 기록을 사용했다. 처음에는 대괄호가 포함된 선택자로 메모 칸을 찾지 못해 2건이 실패했다. 고정 접두사로 칸을 찾고 인덱스와 값을 포함한 전체 이름을 비교했다. 이후 비교 화면 19건과 기존 예측 화면 53건이 통과했다.
4. 별도 Chromium 138 프로필에서 1366×960으로 두 엔진을 준비하고 fib(4)를 실행했다. 모의 터치와 Enter, Escape 중단 후 재시도, 빈 표 재실행, 처음 저장한 #3과 다시 읽은 #7을 확인했다. 로컬 서버를 종료하고 1024×900에서 새로고침한 뒤 테마를 전환했다. 두 언어로 fib(0), fib(3), fib(7)을 비교했고 기존 두 갈래와 팩토리얼 예측도 점검했다. 편집기 본문은 그대로였고 페이지 오류가 없었다. 실제 iPad는 보류했다.
5. Linux와 Node.js 24.24.0에서 `npm test -- --maxWorkers=4 --minWorkers=1` 1,052건과 `npm run build`, `node scripts/check-offline.mjs`가 통과했다. 가장 큰 JS 묶음은 492.51 kB, 학습 묶음은 123.51 kB로 500 kB 초과 경고는 없었다. 모의 서비스 워커에서 앱 17개와 엔진 11개 응답, 두 언어의 실행·추적과 C17 하위 폴더를 확인했다.

### 25단계 재현과 검증

1. 직전 ZIP의 158개 파일이 검증한 24단계 사본과 일치했다. 로컬 의존성을 그대로 사용했다. 재귀 예측 검사는 `npm test -- tests/recursion-prediction.test.ts tests/recursion-prediction-ui.test.ts`로 재현한다. 두 파일 161건 중 신규 실행 검사 60건과 화면 검사 20건을 추가했다.
2. Pyodide와 Clang·WASI의 일반 실행과 추적에서 fib(0)~fib(7)의 최종값 0, 1, 1, 2, 3, 5, 8, 13을 대조했다. 호출 수는 1, 1, 3, 5, 9, 15, 25, 41이다. 두 언어 모두 기본 한도 400단계 안에서 완료했다. 한도를 12로 낮춰 잘린 기록을 거부하는지 확인했다. 부모 누락·다른 호출자·종료된 ID 재사용·비정상 반환은 기록을 변형했다.
3. jsdom에서 모의 응답으로 전체 9개·같은 인자 2개 선택, 최초 호출의 부모 0, 잘못 쓴 순번, 입력과 언어 변경, 실패 후 재시도와 늦은 응답을 검사했다.
4. Chromium 138 임시 프로필에서 1366×960으로 빌드를 열었다. 모의 터치, Tab·Enter, Escape 중단과 재시도를 사용했다. fib(4)의 두 fib(2)에서 Python은 부모 한 칸을 틀려 3/4, C17은 4/4였고 Python 전체 호출은 18/18이었다. 서버 종료 뒤 1024×900으로 새로고침해 테마를 바꾸고 두 언어의 fib(0)과 fib(7)을 확인했다. fib(7)의 여덟 fib(2)는 16/16이었다. 두 언어의 팩토리얼 4!과 서버 종료 후 0!·7!도 재검사했다. 편집기 본문이 유지됐고 페이지 오류는 없었다.
5. Linux와 Node.js 24.24.0에서 `npm test -- --maxWorkers=4 --minWorkers=1` 955건, `npm run build`, `node scripts/check-offline.mjs` 통과. 가장 큰 JS 묶음 492.41 kB, 학습 묶음 114.36 kB, 500 kB 초과 경고 없음. 모의 오프라인 응답 28개와 양쪽 언어 실행·추적, 하위 폴더 C17을 확인했다. 실제 iPad 검증은 보류했다.

### 24단계 재현과 검증

1. Linux와 Node.js 24.24.0에서 첨부한 23단계 ZIP의 잠금 파일로 `npm ci --no-audit --no-fund`를 실행하고 기존 35개 파일 794건 통과를 확인했다.
2. 신규 검사는 `npm test -- tests/recursion-prediction.test.ts tests/recursion-prediction-ui.test.ts`로 재현할 수 있다. Python과 C17의 앱 워커에 로컬 엔진을 연결했다. 일반 실행과 추적의 출력, 호출별 인자·반환값과 줄 번호를 확인했다. 0!~7!의 최종값은 1, 1, 2, 6, 24, 120, 720, 5040이다. 실제 추적 단계를 3으로 제한하고, 별도로 기록을 변형해 잘못된 ID, 빠진 행·값, 비정상 복귀 등을 검사했다.
3. jsdom의 학습 패널에는 모의 응답을 사용했다. 4!의 8칸 중 서로 다른 호출의 인자와 반환값을 하나씩 틀리면 해당 두 칸만 다름으로 표시했다. 빈칸, 0, 잘못된 숫자, 언어와 입력 전환, 중단 후 답 유지, 늦게 도착한 응답과 기존 피보나치 학습도 확인했다.
4. 별도 Chromium 138 프로필과 로컬 빌드에서 두 엔진을 준비했다. 1366×960에서 모의 터치와 Tab으로 두 언어의 4!을 입력했다. Python은 Escape로 중단 후 #2의 반환값에 9를 적은 답으로 재시도해 실제 6과 다름을 확인했다. C17은 8칸이 일치했다. 로컬 서버를 종료하고 1024×900에서 새로고침한 다음 두 언어의 0!과 7!을 실행했다. 편집기 본문이 그대로였고 페이지 오류는 없었다. 실제 iPad는 보류했다.
5. `npm test -- --maxWorkers=3 --minWorkers=1` 875건, `npm run build`, `node scripts/check-offline.mjs`가 통과했다. 가장 큰 JS 묶음은 497.99 kB이며 500 kB 초과 경고는 없었다. 모의 서비스 워커에서 앱 17개와 엔진 11개 응답 및 양쪽 언어의 실행·추적, 하위 폴더 C17을 확인했다. 저장과 백업 검사는 임시 자료를 사용했다.

### 23단계 재현과 검증

1. 22단계 ZIP의 149개 파일과 작업 사본을 대조한 뒤 시작했다. 기본 예제의 출력만으로 알 수 없는 공유 중간값과 반환 전후의 대상을 기준으로 삼았다.
2. 실제 워커 검사 46건 중 최초 1건이 실패했다. C17 응용의 12행 문제에서 같은 대입문이 앞서 나온 9행을 골랐다. 로컬 서버를 종료한 브라우저에서도 두 값은 15로 맞았지만 같은 할당으로 잘못 표시됐다. 문제의 순서를 반영한 뒤 해당 기록의 할당 #1과 #2가 구분됐다.
3. `npm test -- tests/prediction.test.ts tests/prediction-ui.test.ts`로 새 검사를 재현할 수 있다. Pyodide와 Clang·WASI에서 일반 실행과 추적 출력을 대조했다. 기본은 `12 20`, 응용은 `15 15`, 함수 반환은 `42`다. 잘림·누락·미확정 등의 경계 사례는 기록을 변형했다. 화면 검사는 jsdom과 모의 실행 응답을 썼다.
4. Chromium 138의 별도 프로필에서 양쪽 엔진을 설치하고 1366×960에서 두 언어의 기본 문제와 함수 반환을 확인했다. 모의 터치, 방향키와 Enter, Escape 중단 후 재시도, 틀린 항목 표시와 편집기 내용 보존을 검사했다. 로컬 서버 종료 후 새로고침한 1024×900에서는 테마를 전환하고 양쪽 응용 문제를 확인했다. 실제 iPad는 보류했다.
5. Linux, Node.js 24.24.0에서 `npm test -- --maxWorkers=3 --minWorkers=1` 794건, `npm run build` 및 `node scripts/check-offline.mjs` 통과. 가장 큰 JS 묶음은 491.61 kB, 메모리 묶음은 24.70 kB였다. 오프라인 앱 17개와 엔진 11개 응답, 양쪽 언어 실행·추적과 하위 폴더 C17이 일치했다.

### 22단계 재현과 검증

1. 전달한 21단계 ZIP의 144개 파일과 작업 사본이 일치함을 확인했다. 최초 4건이 모두 실패했다. Python 사용자 객체의 이름과 필드, 마지막 참조가 사라진 뒤의 관찰 종료, C17 일반 블록의 재할당 번호와 내부 오프셋 표시가 대상이었다.
2. `npm test -- tests/memory.test.ts`로 검사할 수 있다. 두 워커에서 실제 Pyodide와 Clang·WASI를 사용했다. 일반 실행과 추적의 표준 출력, 종료 코드와 오류를 대조하고 일부 단계는 화면을 렌더링했다. 리스트·딕셔너리·사용자 객체의 공유, 복사, 내부 연결, 순환, 전역과 지역의 동명 변수, C17의 실제 포인터와 대상 주소, int 이외의 블록 및 한도를 확인했다.
3. 주소 재사용, 이전 주소로 남은 별칭, 크기 0과 재할당 실패, 이전 형식은 고정 JSONL 7건으로 검사했다. 이때 호출 이벤트 없이 시작하는 로그에서 첫 선언의 기록을 놓쳐 2건이 실패했다. 첫 단계부터 변수 이력을 보관하도록 고친 뒤 동일한 두 검사와 전체 검사를 다시 실행했다. 실제 할당기에서 특정 주소 재사용이나 메모리 부족을 강제하지 않았다.
4. Linux, Node.js 24.24.0에서 `npm test -- --maxWorkers=3 --minWorkers=1` 734건 및 `npm run build` 통과. 가장 큰 JS 묶음은 491.00 kB이며 500 kB 초과 경고가 없었다. `node scripts/check-offline.mjs`에서 앱 17개와 엔진 11개, 총 28개 응답과 두 엔진의 일반 실행·추적, 하위 폴더 C17을 확인했다.
5. Chromium 138의 별도 프로필에서 모의 터치로 두 엔진을 준비했다. 1366×960 다크 테마에서 두 언어의 공유와 재대입 실습을 실행·추적했다. 출력은 `12 20`이며 같은 이름을 다시 복사할 때 `memory-share-2.py`로 분리됐다. 서버 종료 후 새로고침한 1024×900 라이트 테마에서는 두 언어의 함수가 끝난 뒤 실습이 모두 `42`를 출력했다. 각 실습에서 이전·다음 변화, 방향키 왕복, 전체 줄 전환과 카드 배치를 확인했다. 실제 iPad, 비행기 모드 재기동은 보류했다.

### 21단계 재현과 검증

1. 첨부한 20단계 ZIP에 `npm ci --no-audit --no-fund --ignore-scripts`를 적용했다. Linux와 Node.js 24.24.0에서 기존 테스트 626건을 확인했다. 최초 재귀 검사 8건 중 6건이 실패했다. Python 진입 인자와 반환값은 일치했으나 C17은 둘 다 비어 있었다. 두 언어 모두 가장 바깥 호출의 인자와 지역 변수 카드를 확인할 수 없었다. 학습 입력 0과 fib 3은 모두 120으로 계산됐다.
2. 수정 후 `npm test -- tests/recursion.test.ts` 54건 통과. 실제 Pyodide 및 Clang·WASI 워커로 일반 실행과 추적 출력을 대조했다. fib(4)의 반환 순서는 #4 → #5 → #3 → #6 → #2 → #8 → #9 → #7 → #1이고 값은 1, 0, 1, 1, 2, 1, 0, 1, 3이다. 0·1·2·5·7 입력의 학습 모형과 두 언어 반환을 대조했다. 깊이 15, 기록 한도 4단계, Python 예외·None·yield, C17 한 줄 함수·부수 효과·형 변환도 확인했다.
3. `npm run build` 통과. 가장 큰 JS 묶음은 493.07 kB로 500 kB 초과 경고가 없었다. `npm test -- --maxWorkers=3 --minWorkers=1` 전체 680건 통과. `node scripts/check-offline.mjs`에서 오프라인 응답 27개와 두 엔진의 실행 및 추적, C17 하위 폴더 실행을 확인했다.
4. Chromium 138의 별도 테스트 프로필에서 빌드 결과를 로컬로 열고 두 엔진을 준비했다. 1366×960에서 두 언어의 fib(4)를 각각 실행하고 추적했다. 9회 반환과 최종값 3, #7 진입에서 #1의 left=2와 이전 반환 5건을 확인했다. 서버를 종료한 뒤 새로고침하고 1024×900에서 두 언어의 4!을 실행·추적했다. 4회 반환과 최종값 24를 확인했다. 네 경우 모두 잘못된 입력 거부, 모의 터치로 반환 #4와 진입 #1 이동, 방향키 왕복을 확인했다. 실제 iPad와 비행기 모드 기동은 보류했다.

### 20단계 재현과 검증

1. 19단계 전체 소스 ZIP을 별도 폴더에 풀고 잠금 파일이 같은 의존성으로 Linux와 Node.js 24.24.0에서 기존 572건이 통과함을 확인했다.
2. 수정 전 신규 4건이 실패했다. Python에서 루트만 남은 6개 노드 중 3개만 기록됐다. C17에서 지역 구조체의 오른쪽 연결이 누락됐다. 학습 입력 `1, null, 3 | inorder`가 3 → 1로 바뀌었고 오름차순 1~7 삽입 후 7을 찾지 못했다. 수정 후 네 사례가 통과했다.
3. `npm test -- tests/tree-trace.test.ts`로 다시 검사할 수 있다. 신규 54건 중 32건은 실제 두 언어의 워커와 WASM을 사용해 일반 실행·추적 결과와 기록 또는 화면을 확인했다. 22건은 학습 시뮬레이션의 단계와 잘못된 입력을 확인했다.
4. `npm run build`, `node scripts/check-offline.mjs`, `npm test`가 통과했다. 500 kB 초과 경고는 없었다. 모의 서비스 워커 응답 27개가 일치했고 두 엔진 모두 실행·추적에 성공했다.
5. 새 로컬 Chromium 프로필에서 터치 입력을 모의하고 방향키로 왕복했다. 두 언어의 이진 트리를 실행·추적하고 로컬 서버 종료 후 새로고침해 이진 탐색 트리를 실행·추적했다. 예제 4개에서 고정 출력과 마지막 화면의 노드 7개·연결 6개, 방문 순서와 탐색 경로, 상세 펼치기와 보기 전환을 확인했다. 사용자 입력으로 오른쪽 자식과 깊이 6의 마지막 노드로 그림이 이동하는 동작도 확인했다. 실제 iPad Safari와 홈 화면 앱은 보류했다.

### 19단계 재현과 검증

1. 18단계 전체 소스 ZIP을 별도 폴더에 풀고 기존 잠금 파일과 일치하는 의존성을 사용했다. Linux와 Node.js 24.24.0에서 기존 527건을 먼저 통과했다. Python 큐와 C17의 작은 큐·빈 스택, 두 언어의 원형 큐를 검사한 첫 5건은 수정 전에 실패하고 수정 후 통과했다.
2. `npm test -- tests/linear-trace.test.ts`로 확인할 수 있다. 신규 45건 중 37건은 실제 워커와 WASM의 일반 실행 및 추적 결과를 대조한다. 빈 큐의 예외와 정상 종료를 구분한다. 8건은 학습 명령과 단계별 사본을 검사한다.
3. C17에서 `int q[4] = {10,20,30}`과 `front = 0, rear = 3`으로 시작한다. `q[front++]`를 읽으면 10을 꺼내고 [1] 20과 [2] 30이 남아야 한다. Python `deque([10,20,30])`의 `popleft()` 후에는 [0] 20과 [1] 30이 남는다. 최대 길이, 자기 참조, 범위 밖 인덱스와 같은 값도 대조했다.
4. `npm run build`, `node scripts/check-offline.mjs`, `npm test`가 통과했다. 500 kB 초과 경고는 없었다. 모의 서비스 워커의 오프라인 응답 27개가 일치했고 두 엔진의 실행·추적을 확인했다.
5. 로컬 Chromium의 새 프로필 두 개에서 터치를 모의하고 키보드 방향키로 이동했다. 각각 두 엔진을 준비하고 두 언어의 큐 또는 스택 예제를 학습 모드에서 편집기로 복사했다. 서버를 끄고 새로고침한 뒤에는 원형 큐 또는 덱을 확인했다. 8개 예제에서 전체 표준 출력, 추적 중간 상태, 단계 왕복, 핵심 변화만·전체 줄 전환을 확인했다. 원형 큐는 `front = rear = 1`과 `count = 5`일 때 20, 30, 40, 50, 60 순서로 보였다. 덱은 5, 10, 20, 30 순서였다. 실제 iPad Safari와 홈 화면 앱은 보류했다.

### 18단계 재현과 검증

1. 첨부한 17단계 ZIP을 별도 폴더에 풀고 Linux, Node.js 24.24.0에서 `npm ci --no-audit --no-fund`로 설치했다. 기존 28개 파일 484건이 통과했다. 최초 신규 6건은 모두 실패했다. Python에서 head만 남은 6개 중 3개만 기록됐고, 지역 구조체와 양방향 연결, 표시 순서와 끝을 새 기준으로 확인할 수 없었다.
2. `npm test -- tests/linked-list.test.ts`로 반복 확인했다. 최종 43건 중 38건은 실제 두 언어 중 해당 워커의 일반·추적 출력과 종료 상태를 대조한다. 4건은 학습 입력, 1건은 주소를 재사용하는 합성 기록이다. 두 언어의 기본 및 이중 연결 예제, 동일한 값, 순환과 해소, 별칭 및 분리, C17 지역·힙·소수·부호 없는 값, Python의 긴 경로와 미확인 대상까지 검사했다. 변경 강조는 C17 대입 직후와 Python 다음 이벤트에서 비교한다.
3. `npm run build`와 `npm test` 527건이 통과했다. 500 kB 초과 경고는 없었다. `node scripts/check-offline.mjs`의 모의 응답 27개가 일치했고 두 엔진 모두 일반 실행과 추적에 성공했다. 기존 백업 v1·v2, 저장·복원과 고정 기대 출력 검사도 유지했다.
4. 별도 Chromium 140 환경에서 터치를 모의했다. 학습 모드에서 새 노드를 표시하고 첫 노드를 옮기는 과정을 확인했다. Python과 C17 예제를 편집기로 복사해 일반 실행과 추적을 확인했다. 끝의 빈 리스트, 10 → 20 → 30 → 40의 순서와 None·NULL, 방향키 왕복, 핵심 변화와 전체 줄 전환을 검사했다. 두 엔진을 준비한 뒤 로컬 서버를 종료하고 새로고침해서 같은 절차를 반복했다. 실제 iPad, 비행기 모드 및 기기 업데이트는 검증하지 않았다.

### 17단계 재현과 검증

Linux와 Node.js 24.24.0에서 16단계 ZIP 128개 파일을 이전 검사본과 대조했다. 별도 폴더에 풀고 잠금 파일이 같은 설치본의 의존성을 사용했다. 새 환경에서는 `npm ci`로 준비한다.

1. **수정 전** — Python 한글 정점에서 키와 이웃의 따옴표가 달랐다. C17 DFS에서 여섯 정점을 방문한 뒤 복귀 중 한 단계의 현재 호출에는 [1, 1, 0, 1, 1, 0]이 남았다. C17 다익스트라의 가중치 행렬은 추적에서 빠졌다. 처음 작성한 26건 중 22건이 새 기준을 충족하지 못했다.
2. **수정 후** — `npm test -- tests/graph-trace.test.ts` 32건 통과. 실제 두 워커에서 그래프·BFS·DFS·다익스트라 각 4개 예제의 일반 실행과 실행 추적을 고정 출력과 대조하고 선택한 단계의 화면을 렌더링했다. C17 BFS에서 큐에 대기 중인 정점, DFS 복귀 중 전역 방문 배열과 각 단계의 현재 호출, 다익스트라 거리 4 → 3을 검사했다. 두 언어의 방문 순서와 최종 거리도 대조했다.
3. **경계** — 정수와 문자열, 별칭을 통한 간선 추가, 고립 정점, 자기 루프, 역방향의 다른 비용, 0인 비용과 INF, 방문 순서가 불분명한 집합과 플래그, 12개 정점과 48개 연결 한도, 직사각형과 미초기화 지역 행렬을 확인했다.
4. **브라우저** — 로컬 Chromium의 별도 프로필에서 터치 입력을 모의하고 키보드 방향키로 부산까지의 거리 3과 2를 왕복했다. 핵심 변화와 전체 줄 전환, 간선 목록, Python DFS와 C17 BFS, 다크·라이트 화면을 확인했다. 두 엔진을 준비하고 로컬 서버를 종료한 뒤 새로고침해 두 언어의 다익스트라 일반 실행과 추적, 여섯 간선과 방문 순서를 확인했다.
5. **전체** — `npm run build`와 `npm test` 484건 통과. 500 kB 초과 경고가 없었다. `node scripts/check-offline.mjs`의 모의 응답 27개가 일치했고 두 엔진의 실행과 추적이 성공했다. 저장과 백업 v1·v2는 기존 검사를 유지했다. 사용자 작업 공간은 쓰지 않았다. 실제 iPad와 비행기 모드 검증은 보류했다.

### 16단계 재현과 검증

Linux, Node.js 24.24.0에서 직전 소스 ZIP과 기존 414건을 통과한 사본의 123개 파일이 모두 일치하는지 확인했다. ZIP을 별도 폴더에 풀고 같은 잠금 파일로 설치해 둔 의존성을 복사해 사용했다. 새 환경에서는 먼저 `npm ci`를 실행한다.

```sh
npm test -- tests/python-dictionaries.test.ts tests/python-list-references.test.ts
npm run build
npm test
node scripts/check-offline.mjs
```

1. **수정 전** — 초기 32건 중 31건은 새 기준을 충족하지 못했다. 예를 들어 숫자 1과 문자열 '1'이 포함된 다섯 항목의 기록에는 필드가 네 개만 남았다. 기존의 동명 매개변수 연속 호출 구분은 통과했다.
2. **수정 후** — 초기 32건과 리스트 34건을 함께 확인했다. 추가로 이전 참조 번호, 축약된 키 구분, OrderedDict 순서, 두 단계 모두 25개 초과, 리스트 내부 딕셔너리와 두 자료형 전환을 확인했다. 최종 신규 38건은 실제 Python 워커의 일반 실행·추적에 고정 출력, 빈 표준 오류, 종료 코드 0을 적용했다. 사례에 따라 워커 값, React 렌더링과 핵심 변화 횟수를 비교했다.
3. **브라우저** — 임시 프로필 Chromium 140, 1280×910의 로컬 빌드에서 [사용 예제](../user/USER_MANUAL.md)의 일반 실행 결과는 `{'x': 2} {'x': 2} True`였다. 터치 모의 입력과 좌우 방향키로 공유, 복사, 추가와 삭제, 재합류를 확인했다. 두 테마에서 삭제된 키와 값을 확인했다. 핵심 변화만·전체 줄을 전환한 뒤 재합류 시 표 하나와 변경 횟수 3을 확인했다.
4. **서버 종료 후** — Python 엔진을 준비한 브라우저에서 로컬 서버를 종료하고 새로고침했다. 두 번째 예제의 출력은 `False`였다. 내부 변경이 양쪽에 보이며 한 번만 집계됐다. 한쪽을 교체하자 리스트 #1 → 리스트 #2가 나타났다. 숫자 1과 문자열 '1'의 두 행 중 숫자 행만 바뀌었다. 기기 네트워크는 온라인이었다.
5. **전체** — 빌드와 452건 통과, 500 kB 초과 경고 없음. 모의 오프라인 응답 27개가 일치했고 Python·C17 실행과 추적을 확인했다. 저장과 백업 v1·v2는 기존 자동 검사를 유지했다. 실제 사용자의 작업 공간을 쓰지 않았으며 실제 iPad 검증은 보류했다.

### 15단계 재현과 검증

Linux, Node.js 24.24.0에서 첨부한 14단계 소스의 잠금 파일로 의존성을 설치했다. 기준본 빌드와 380건, 모의 오프라인 검사를 먼저 통과했다. 별도 사본에서 같은 의존성으로 작업했다.

```sh
npm ci --no-audit --no-fund
npm run build
npm test -- tests/python-list-references.test.ts
npm test
node scripts/check-offline.mjs
```

1. **수정 전** — 초기 25건 중 24건이 새로운 기준을 충족하지 못했다. 기존의 실제 원소 교환과 같은 값 대입 구분은 통과했다. 복사 후 ID는 다른데 b의 변경 표시가 없었고 앞에 9를 넣거나 뺄 때 끝값 2를 설명했다. 축약된 문자열, 같은 표의 중복 표시도 확인했다.
2. **수정 후** — 첫 수정에서 범례의 ‘교환’까지 실제 교환으로 감지한 검사를 교환 배지와 횟수로 좁혔다. 다중 변경, 같은 이름의 매개변수, 별칭 삭제, 추가와 재대입, 긴 내부 행, 참조 맞바꾸기와 핵심 보기 검사를 보강했다. 최종 34건 모두 일반 실행과 추적을 고정 기대 출력, 빈 표준 오류, 종료 코드 0과 비교했다. 워커 기록과 React 렌더링은 사례별로 검사했다.
3. **화면** — 임시 프로필의 Chromium 140, 1280×910, 터치 모의 입력으로 로컬 빌드를 열었다. 글자가 보이지 않던 검사 환경에서 시스템 글꼴을 지정한 뒤 다시 검사했다. [실습](../user/USER_MANUAL.md)의 일반 실행 결과는 `[9, 2] [9, 2] True`였다. 리스트 #1의 공유와 첫 칸 강조, #2로 분리, 두 번째 칸 변경과 재합류를 확인했다. 막대·배열·스택·큐에서 변경 칸이 한 개씩이었다. 터치와 좌우 방향키로 왕복하고 핵심 변화만·전체 줄을 전환했다.
4. **서버 종료 후** — Python 엔진을 준비한 같은 브라우저에서 로컬 서버를 종료하고 새로고침했다. 얕은 복사 예제의 일반 실행 출력은 `[[7, 2]] [[7, 2]]`였다. 추적에서는 두 표의 같은 행 번호와 두 칸의 강조, 변경 횟수 1을 확인했다. 맨 앞 9의 추가와 삭제도 추적했다. 기기 네트워크는 온라인이었다.
5. **전체** — 빌드와 414건 통과, 500 kB 초과 경고 없음. 모의 오프라인 응답 27개가 일치했고 Python과 C17의 실행·추적을 확인했다. 저장과 전체 백업 v1·v2는 기존 검사를 유지했다. 실제 사용자 데이터는 사용하지 않았으며 실제 iPad 터치와 비행기 모드 재시작은 보류했다.

### 14단계 재현과 검증

macOS arm64, Node.js 26.13.1에서 13단계 원본의 빌드와 359건 통과를 확인했다. 오프라인 설치에 필요한 패키지는 캐시에 있었다.

```sh
npm ci --offline --no-audit --no-fund --ignore-scripts
npm run build
NODE_OPTIONS=--no-experimental-webstorage npm test -- tests/c-array-pointers.test.ts
NODE_OPTIONS=--no-experimental-webstorage npm test
node scripts/check-offline.mjs
```

1. **E14·E15** — 신규 첫 16건 중 수정 전 13건이 실패했다. 1차원 원소 주소 추가 후 남은 11건은 대상 칸 표시와 핵심 단계 이동을 구현한 뒤 통과했다. 한 단계에서 포인터의 저장 주소와 대상 주소를 구별하고 앞 32칸, 16행 × 16열 제한과 실제 행 간격을 확인했다.
2. **E16** — 추가 5건 중 별표를 자료형에 붙인 선언과 한 줄 함수의 지역 표 뒤 포인터가 누락된 2건을 수정했다. 초기화하지 않은 한 줄 함수의 포인터, 호출자의 숨은 배열, 원소 크기가 없는 이전 로그도 검사했다. 신규 21건 중 이전 로그 검사 1건은 파서만 호출한다. 나머지는 앱 C 워커의 일반 실행과 추적을 고정 기대 출력, 빈 표준 오류와 종료 코드 0으로 대조한다.
3. **브라우저** — 로컬 빌드에서 [포인터 예제](../user/USER_MANUAL.md)의 일반 실행과 추적은 모두 35를 출력했다. 버튼으로 첫 칸에서 세 번째 칸으로 이동했다. 같은 실행에서 대상 주소가 8바이트 늘었다. 막대·배열·스택·큐 보기에서 대상을 확인하고 좌우 방향키로 값 변경과 NULL 단계를 왕복했다.
4. **표와 캐시** — 2행 3열 정수 표를 1부터 6까지 채운 뒤 포인터를 첫 칸에서 `grid[1][1]`로 옮겨 7을 썼다. 두 모드 모두 7을 출력했다. 16바이트 이동과 5 → 7 강조, 마름모를 확인했다. 로컬 서버를 종료한 뒤 새로고침해 일반 실행과 추적이 종료 코드 0으로 끝나고 추적 출력 7과 대상 이동이 유지되는지 확인했다. 기기 네트워크는 온라인이었다.
5. **전체** — 빌드와 380건 통과, 500 kB 초과 경고 없음. 모의 오프라인 응답 27개가 일치했고 Python·C17 실행과 추적을 확인했다. 저장과 백업 v1·v2는 기존 자동 검사로 검증했다. 실제 사용자 자료는 사용하지 않았다. 실제 터치와 iPad 비행기 모드 재실행은 미검증이다.

### 13단계 재현과 검증

macOS arm64, Node.js 26.13.1, npm 11.20.0에서 잠금 파일을 그대로 사용했다.

```sh
npm ci --offline --no-audit --no-fund --ignore-scripts
npm run build
NODE_OPTIONS=--no-experimental-webstorage npm test -- tests/c-scope.test.ts
NODE_OPTIONS=--no-experimental-webstorage npm test
node scripts/check-offline.mjs
```

1. 12단계의 빌드와 기존 337건을 확인했다. 신규 검사 첫 18건 중 수정 전 13건이 실패했다. 단순 블록의 변경 없는 복귀는 정상 동작했다.
2. **E11** — 실행되지 않는 `if` 안의 정수 선언과 바깥 표 이름을 같게 했다. 일반·추적 출력은 모두 9였지만 `} else {`로 연결한 추적에서 표가 정수로 보였다. 자료형을 뒤집거나 안쪽에만 있는 이름을 쓰면 추적용 컴파일이 실패했다. 수정 후 주석과 줄바꿈, 세 분기, 즉시 반환을 비교했다.
3. **E12·E13** — 엔진 수정 후 첫 18건 중 배열 표시 2건이 남았다. 시각화 수정으로 첫 변경과 이전 값 비교가 통과했다. 전역 표, 정적 배열, 문자 배열 및 설명서 예제를 추가해 총 22건을 확인했다. C 워커의 일반 실행과 추적 모두 기대 출력, 빈 표준 오류와 종료 코드 0을 확인했다.
4. **화면** — 로컬 미리보기에서 [두 표 예제](../user/USER_MANUAL.md)를 실행했다. 두 모드 모두 10을 출력했다. **다음 단계**로 8행의 2 → 9, 12행의 8 → 9, 14행의 9 → 10을 확인했다. 같은 실행에서 바깥 주소로 복귀했고 변경한 한 칸만 강조됐다. 이전·다음 버튼과 좌우 방향키로 왕복했다. 로컬 서버를 종료하고 새로고침한 뒤에도 예제와 캐시가 유지됐고 같은 출력과 세 변경을 재확인했다. 기기 네트워크는 온라인이었다.
5. **전체** — 빌드와 359건 통과, 500 kB 초과 경고 없음. 모의 오프라인 응답 27개가 일치했고 Python과 C17의 일반 실행과 추적을 확인했다. 백업 v1·v2는 기존 자동 검사로 검증했다. 실제 사용자 자료는 사용하지 않았다. 실제 터치, iPad Safari와 홈 화면의 비행기 모드 재시작은 미검증이다.

### 12단계 재현과 검증

macOS arm64, Node.js 26.13.1에서 잠금 파일을 유지했다. 아래는 이 환경에서 사용한 명령이다. 오프라인 설치는 패키지가 캐시에 있을 때만 가능하다.

```sh
npm ci --offline --no-audit --no-fund --ignore-scripts
npm run build
npm test -- tests/c-matrix.test.ts
NODE_OPTIONS=--no-experimental-webstorage npm test
node scripts/check-offline.mjs
```

11단계 기준본에서 기본 `npm test`는 Node.js 26의 내장 localStorage와 jsdom이 충돌해 21건이 실패했다. 내장 Web Storage를 비활성화하면 모의 브라우저의 저장소를 그대로 사용해 320건이 통과했다. 12단계 전체 검사도 같은 옵션을 사용했다. DB나 사용자 데이터에 적용하는 설정이 아니다.

1. **E9** — [사용 예제](../user/USER_MANUAL.md)의 함수 본문만 한 줄로 합쳤다. 일반 실행과 추적은 모두 `3 9`를 출력했으나 기존 3단계에 grid가 없었다. 선언과 대입만 같은 줄인 경우는 처음부터 정상이었다. 첫 추가 검사 12건은 수정 전에 실패하고 기존 20건은 통과했다.
2. **수정 후** — 여러 줄 버전과 한 줄 버전의 호출, 표 생성, 대입, 출력, 반환식 직전, 복귀를 순서대로 대조했다. 같은 2행에서 마지막 칸이 6에서 9로 바뀐다. 연속 대입과 같은 값 쓰기, 주석과 리터럴, 초기화 호출, 인덱스 증감, `__LINE__`, 재귀, 포인터와 정적 배열을 검사했다. 두 단계만 기록하도록 제한해도 전체 출력이 유지된다.
3. **E10** — 전역 표와 동명인 반복 인덱스의 컴파일 오류 및 반환문 없는 함수의 가려진 표를 재현했다. 복합 본문에서도 동명 지역 표를 전역으로 오인하지 않고 전역 표만 바꾸는 함수의 최종값은 유지한다. 이 네 사례와 화면 조작 한 건을 추가했다.
4. **화면** — 실제 C 워커의 Clang·WASI 결과를 React로 렌더링하고 jsdom에서 이전·다음 버튼과 좌우 방향키를 사용했다. 생성, 한 칸의 강조, 출력과 강조 해제를 확인했다. 로컬 미리보기 서버는 시작했지만 브라우저 연결 초기화에 실패했다. 실제 브라우저의 온라인·오프라인 화면과 터치 조작은 미검증이다. 실제 iPad 검증은 보류했다.
5. **전체** — 빌드와 337건이 통과했다. 모의 서비스 워커에서 27개 응답, Python·C17 실행 및 추적을 확인했다. 백업 v1·v2는 기존 자동 검사로 검증했으며 사용자 자료는 사용하지 않았다.

### 11단계 재현과 검증

1. Linux x64, Node.js 24.24.0, npm 11.21.3에서 첨부한 10단계 ZIP을 풀었다. `npm ci --offline --no-audit --no-fund`로 잠금 파일에 맞춰 캐시된 패키지 196개를 설치했다. npm 프록시 설정, whatwg-encoding 사용 중단 및 esbuild 설치 스크립트 안내가 있었다. 수정 전 빌드와 300건이 통과했다.
2. `npm test -- tests/c-matrix.test.ts`는 메시지 통로와 엔진 경로만 대체하고 C 워커의 Clang과 WASI를 사용한다. [사용 예제](../user/USER_MANUAL.md)의 실행과 추적 모두 종료 코드 0, 빈 표준 오류, 출력 `3 9`였지만 첫 검사에서 ‘3행 grid 누락’으로 실패했다. 수정 후 3행의 `[[1, 2, 3], [4, 5, 6]]`과 4행의 마지막 값 9를 각각 확인했다.
3. 실제 포인터 `&grid[1][2]`는 같은 실행에서 배열 시작 주소보다 20바이트 뒤였다. 포인터로 10을 더한 결과, 원소 값과 출력이 모두 16이었다. 17×19 배열은 표시 범위 밖 값까지 계산했고 두 번째 행은 19개 원소 뒤에서 시작했다.
4. 기록 수정 뒤에도 기본 보기의 생성과 변경, 한 줄 중첩 for의 단계 검사가 실패했다. 수정 후 중첩 for에서 매번 여섯 칸 전체와 한 칸의 강조 위치를 대조했다. 한 줄 while, 겹치는 이름, 복귀 뒤 두 칸 변경, 정적 초기화, 실수·문자·부호 없는 정수와 진단 위치도 확인했다. 매개변수를 전역 표로 오인하던 사례는 독립된 행 포인터와 원래 전역 값으로 검증했다. 배낭 문제는 최종 5×8 표 전체와 출력의 최대 가치 11을 확인했다.
5. `npm run build`, `npm test`, `node scripts/check-offline.mjs`가 통과했다. 500 kB 초과 번들 경고가 없었다. 모의 오프라인 응답 27개와 Python·C17 워커의 실행 및 추적을 확인했다. 백업 v1·v2는 기존 자동 검사로 확인했다. 실제 사용자 백업은 사용하지 않았다.

**화면 검증** — 로컬 빌드를 Chromium 131.0.6778.0 임시 프로필에서 열고 C 엔진을 준비했다. Ctrl + S, Ctrl + Enter, 터치와 오른쪽 방향키를 사용했다. 온라인과 네트워크를 끄고 새로고침한 뒤 모두 여섯 초기값과 변경된 한 칸, 이전 단계 복원, 출력 단계의 강조 해제를 확인했다. 오프라인에서 사용 설명서의 반복문으로 바꿔 여섯 번의 좌표와 값 변화, 최종 출력 `13 16`도 확인했다. 실제 iPad 검증은 보류했다.

**ZIP 재검증 방법** — 별도 폴더에서 Node.js 22.24.0과 위에서 설치한 의존성 사본으로 빌드, 전체 테스트와 오프라인 검사를 반복한다. 새 환경에서는 `npm ci`로 먼저 설치한다.

### 10단계 재현과 검증

1. 9단계 ZIP을 새 폴더에 풀고 Linux x64, Node.js 24.24.0에서 `npm ci --offline --no-audit --no-fund`로 캐시된 196개 패키지를 설치했다. 원본의 빌드와 기존 282건 통과를 먼저 확인했다. npm의 프록시 설정, whatwg-encoding 사용 중단과 esbuild 설치 스크립트 관련 안내가 있었다.
2. `npm test -- tests/c-multiline-array.test.ts`로 확인했다. 수정 전 첫 8건이 실패했다. 첫 사례에서 두 실행의 표준 출력은 모두 `9 1 2`였지만 선언이 끝난 5행에 배열 기록이 빠졌다. 수정 후 5행의 `[3, 1, 2]`와 6행의 `[9, 1, 2]`, 같은 배열 주소와 이전 값을 확인했다.
3. 워커의 메시지 전달과 엔진 위치를 테스트 환경에 맞추고 실제 Clang과 WASI를 사용했다. 전역·지역 변수, 반복문, 같은 줄의 첫 대입, 초기화 함수 호출 횟수, 주석·문자열·줄바꿈, 오류 위치와 단계 제한을 검사했다. 2차원 배열 사례는 뒤따르는 1차원 배열과 함수 범위만 확인한다.
4. 기본 보기의 렌더링을 따로 검사했다. 두 번째 배열의 생성 누락과 다른 주소의 배열을 교환으로 표시하는 현상을 재현했다. 문자 배열의 첫 등장도 확인했다. 수정 후 신규 18건이 통과했다.
5. `npm run build`, `npm test`, `node scripts/check-offline.mjs`가 통과했다. 500 kB 초과 번들 경고는 없었다. 모의 오프라인 응답 27개와 두 언어의 실행·추적을 확인했다. 최종 ZIP은 새 폴더에서 Node.js 22.24.0으로 같은 설치·빌드·테스트·오프라인 검사를 반복한다.

**화면 검증** — 로컬 빌드와 임시 Chromium 131 프로필에서 [사용 예제](../user/USER_MANUAL.md)를 실행했다. 온라인과 네트워크를 끈 뒤 새로고침한 상태에서 모두 `result=16`, 3행 → 6행 → 7행, 이전 단계와 오른쪽 방향키 이동을 확인했다. 터치 입력과 Ctrl + S, Ctrl + Enter를 사용했다. 별도로 C 오류 위치, Python 예외, 중단 뒤 재실행과 오프라인 채점(두 언어 각각 2/2)을 확인했다. 실제 iPad 및 사용자 데이터 복원은 진행하지 않았다.

### 9단계 재현과 검증

1. 첨부본에서 `npm ci --no-audit --no-fund`로 196개 패키지를 설치했다. Linux x64, Node.js 24.24.0, npm 11.21.3에서 변경 전 빌드와 185건이 통과했다.
2. [학습 주제](../../src/learning/index.ts)의 pythonCode와 cCode를 추출했다. 빈 표준 입력으로 격리한 CPython 3.12.16과 GCC 14.2.0의 `-std=c17 -lm`으로 각각 실행했다. [기대 출력](../../tests/fixtures/learning-stdout.json)에 언어별로 고정했다. 예를 들어 정렬 예제는 Python의 목록 기호와 C의 마지막 공백이 다르다. 전체 문자열을 비교하며 자동으로 기준을 덮어쓰지 않는다. 새 예제를 추가할 때는 별도 실행과 검산 후 주제 ID에 맞춰 두 기대값을 갱신한다.
3. `npm test -- tests/engine-accuracy.test.ts`는 메시지 통로와 로컬 패키지 위치만 대체하고 실제 워커의 핸들러, Pyodide와 YoWASP Clang·WASI를 호출한다. 56개 모두 일반·추적의 stdout이 각각 기대값과 같고 stderr가 비며 종료 코드가 0이다. 실행 112회는 56개 테스트의 내부 비교다. 수정 전에도 예제의 최종 출력은 모두 일치했다.
4. 단계 번호·활성 함수와 출력 누적을 검사한다. 기본 400단계에서 C17 4-Queens만 잘렸다. 같은 예제를 800단계로 다시 실행해 499단계에서 마지막 출력과 프레임을 확인했다. 기본 설정은 유지했다. [상태 검사](VISUALIZATION.md)는 대표 장면을 검증하며 모든 변수의 모든 값을 독립적으로 검산하지는 않는다.
5. `npm run build`, `npm test`, `node scripts/check-offline.mjs`로 빌드, 전체 282건과 오프라인 응답 27개를 확인했다. 별도 검사로 빌드된 두 워커에서도 56개를 일반·추적 실행해 대조했다. 500 kB 번들 경고는 없었다. npm의 프록시 설정, whatwg-encoding 사용 중단과 esbuild 설치 스크립트 안내가 있었다. ZIP 재검증은 별도 폴더에서 Node.js 22.24.0과 `npm ci --offline --no-audit --no-fund`를 사용한다. 캐시가 없다면 온라인에서 `npm ci`로 설치한다.

**재현 예시**

| 대상 | 입력과 관찰 기준 |
|---|---|
| Python | 같은 워커에서 lesson_value.py의 n을 1 → 2 → 3으로 바꾼 뒤 삭제하면 마지막 요청은 ModuleNotFoundError다. SystemExit(0), (7), 문자열 종료와 2행의 0 나눗셈도 확인한다. |
| C17 | 조건부 한 줄 반환, 재귀식, 원본 3행 9열의 미선언 식별자, 종료 코드 7, WASM 트랩과 이후 정상 실행을 확인한다. |
| 두 언어 | 2단계 한도 뒤에도 0·1·2가 모두 출력된다. 4바이트 제한에서 한글과 개행을 확인하고, 표준 출력만 잘린 경우와 표준 오류만 잘린 경우를 따로 채점한다. |

**화면 검증** — Chromium 131.0.6778.0의 임시 프로필에서 로컬 빌드와 터치 입력, Ctrl + S, Ctrl + Enter, Esc를 사용했다. 입력 7에서 두 언어의 일반 실행·추적과 마지막 단계의 ‘두배 14’를 확인했다. C 오류 선택 후 3행 이동, Python 예외와 부분 기록, 무한 반복 추적 중단 뒤 재실행을 점검했다. 브라우저 네트워크를 끄고 새로고침해 두 파일의 편집 유지와 실행·추적을 확인하고 7과 -3에 대한 채점이 각각 2/2임을 확인했다. 백업 v1·v2는 기존 자동 검사로 재확인했다. 9단계에서 실제 사용자의 ZIP 복원이나 iPad 검증은 진행하지 않았다.

### 8단계 재현과 검증

- 7단계 원본의 설치·빌드와 151건 통과를 확인했다. 새 백업을 내보내고 읽는 검사에서 설정과 테스트가 없던 상태를 재현했다. v2 파서와 기존 ZIP 검사 43건을 먼저 통과시킨 뒤 저장 및 화면 검사를 추가했다.
- 기존 restore-ui의 보류 중인 편집 검증에서 저장 호출의 여섯 번째 인자에 해당 내용이 있는지 추가로 확인한다. 기존 검사와 사례 수는 유지했다.
- 별도 브라우저 환경의 Chromium 131에서 실제 내려받은 v2 ZIP의 CRC와 내용을 읽었다. a/main.c와 b/main.c 중 B만 검색해 코드를 확인하고 Escape로 취소했다. 전체 복원 후 오프라인으로 새로 열고 390×800 화면에서 복원 전 사본을 선택해 되돌렸다. 재시작 후 기존 편집과 선택 파일을 확인했다. 7단계에서 실제로 내보낸 v1 ZIP도 다시 열어 복구 파일의 내용을 대조했다.
- 동명 C 파일 진단, Python과 C17 일반 실행·추적·채점, 중단과 재실행, 두 저장소 실패와 ZIP 내보내기, 파일별 복구를 확인했다. 모의 오프라인 응답 27개가 일치했다. 실제 iPad와 장시간 사용은 보류한다.
- Linux x64의 Node.js 24.24.0에서 npm ci, 빌드, 전체 테스트를 수행했다. 전체 소스 ZIP은 별도 폴더에서 Node.js 22.24.0과 캐시된 패키지로 설치한 뒤 빌드와 185건, 오프라인 검사를 다시 확인한다.

### 7단계 재현과 검증

6단계에서 설치·빌드와 128건 통과를 먼저 확인했다. 저장 경고가 없던 네 조합, 실패한 이름 변경과 삭제, 새 프로젝트의 일부만 저장되는 상황을 임시 자료로 재현했다. 이어서 삭제 후 전체 동기화에 남는 지점, DB 실패 직후 동기 사본 실패와 세션 갱신, 반대로 같은 파일의 DB 쓰기만 다시 성공하는 경우를 재현했다. 각각 수정 후 다시 검사했다. 기존 save-ui의 테스트 수와 검증 조건은 유지하고 비동기 화면 반영을 React act에서 기다리도록 했다.

- Linux x64의 Node.js 24.24.0에서 빌드와 151건을 확인했다. 소스 ZIP은 Node.js 22.24.0에서 빈 폴더에 풀어 의존성 설치와 빌드와 151건 통과를 재확인했다. 설치 명령은 `npm ci --offline --no-audit --no-fund`다. 패키지 캐시가 없으면 온라인에서 `npm ci`를 사용한다.
- `node scripts/check-offline.mjs`에서 오프라인 응답 27개와 실제 Python·C17 실행 및 추적을 검사했다.
- 별도 Chromium 131 프로필에서 main.py를 수정하고 터치로 하단 상태를 열었다. 이전 내용을 확인하고 Escape로 닫은 뒤 새로고침했다. 새 파일로 복구한 뒤 다시 열어 원본과 복구본을 비교했다.
- 오프라인으로 전환하고 두 저장소의 쓰기에 용량 예외를 발생시켰다. 경고에서 받은 ZIP에 최신 편집이 있는지 확인했다. 차단을 풀고 좁은 화면에서 다시 저장한 뒤 새로고침하고 수동 지점을 교체했다.
- 동명 파일의 실제 C 오류로 이동, Ctrl + S와 새로고침, 두 언어의 온라인·오프라인 일반 실행과 추적, 입력 7과 -3의 두 배 채점, 채점 중단 후 재실행도 다시 확인했다. 실제 iPad와 장시간 사용은 보류했다.

### 6단계 재현과 검증

Linux x64에서 npm 11.21.3을 사용했다. Node.js 24.24.0에서 첨부한 5단계 소스의 빌드와 기존 116건 통과를 먼저 확인했다. 6단계 빌드의 앱은 416.81 kB, CodeMirror는 361.34 kB이며 500 kB 경고는 없었다. npm의 프록시 환경 설정, whatwg-encoding 사용 중단, esbuild 설치 스크립트 관련 안내가 있었다. 잠금 파일은 유지했다.

**ZIP 재검증** — Node.js 22.24.0에서 새 폴더에 압축을 풀고 캐시된 패키지로 `npm ci --offline --no-audit --no-fund`를 실행했다. 빌드, 테스트 128건과 오프라인 검사가 통과했다. 두 Node.js 환경의 오프라인 준비 목록 식별자는 `cd6c3bfc442dc89aafa0678d`로 일치했다.

**D1 재현** — 임시 프로젝트에 `a/main.c`를 먼저 만들고 `b/main.c`를 추가한다. A의 3행은 `return 0;`으로 두고 B에는 아래 코드를 쓴다.

```c
// B
int main(void){
return bad;
}
```

1. B에서 일반 실행을 누른다. Clang이 `b/main.c` 3행 8열을 가리키는지 확인한다.
2. A 탭을 선택한다. A에 밑줄이 없어야 한다. **오류/경고**의 항목을 누르면 B의 3행 시작으로 이동하고 `bad` 위치부터 밑줄이 표시된다.
3. 화면 테스트에서 진단 경로를 `main.c`만 주거나 없는 폴더로 바꾼다. 루트에 해당 파일이 없고 후보가 모호하거나 경로가 틀리면 기존 파일과 커서를 유지해야 한다. 수정 전 화면 테스트 4건은 모두 실패했다.
4. `npm test -- tests/diagnostic-ui.test.ts tests/project-files.test.ts`로 9건을 재검사한다. 화면 검사는 jsdom에서 워커 응답을 모의하고 실제 CodeMirror의 문서, 선택 및 진단 수를 읽는다. 별도 검사는 실제 Clang으로 컴파일한다.

**분리 과정** — 저장·복원과 D1 화면 검사 68건, 엔진 제어와 관련 기능 57건, 채점 분리 후 저장·실행·채점 검사 51건을 각 단계에서 빌드와 함께 실행했다. 검사 묶음에는 중복이 있다. 마지막에 채점 모듈 검사 3건을 추가해 전체 128건을 다시 실행했다.

**하위 폴더 추적** — 5단계 C 워커에서 정상 컴파일되는 `b/main.c`도 추적하면 첫 줄에서 `__cs_trace.h`를 찾지 못했다. [엔진 검사](../../scripts/measure-engines.mjs)는 `a/main.c`와 `b/main.c`를 함께 두고 B가 사용자 헤더 `b/__cs_trace.h`의 상수 42를 출력하도록 한다. 일반 실행과 추적에서 모두 42가 출력되고 추적 단계가 생성됐다. [오프라인 검사](../../scripts/check-offline.mjs)에서 재구성한 워커도 같은 검사를 통과했다. 모의 캐시 응답 27개가 빌드 파일과 일치했다.

**브라우저** — 로컬 빌드를 별도 Chromium 131.0.6778.0 프로필에서 열었다. Chromium 140 환경에서 글자의 높이가 0으로 측정돼 화면 확인은 131에서 다시 수행했다.

- 터치 입력으로 A 탭을 고른 뒤 B의 오류를 선택했다. 문서 첫 줄, 선택된 파일 ID, 3행 커서와 밑줄을 확인했다.
- [두 배 계산 예제](../user/USER_MANUAL.md)를 Python과 C17로 편집했다. Ctrl + S 후 새로고침해 두 파일을 대조했다. 일반 실행과 추적에서 입력 7의 출력이 각각 14이고, 입력 7과 -3의 채점 결과가 두 언어 모두 2/2였다.
- Python 무한 반복을 채점 중 Esc로 중단하고 정상 코드를 재실행했다. 두 엔진의 준비를 확인한 뒤 브라우저 네트워크를 끄고 다시 불러와 두 언어의 일반 실행, 추적, 2건 채점을 반복했다. 각 실행 전 출력을 지우고 채점은 두 사례의 실제 PASS 표시까지 기다렸다.
- 이 검사는 실제 iPad 재시작, Safari와 홈 화면 앱 간 저장 공간 차이, 이전 배포본에서의 업데이트를 다루지 않는다. 실제 iPad 검증은 보류한다.

### 5단계 빌드 기록

당시 macOS arm64, Node.js 26.13.1, npm 11.20.0에서 116건과 빌드가 통과했다. 앱 502.63 → 412.11 kB, CodeMirror 557.85 → 361.34 kB다. 학습 자료 97.13 kB와 구문 분석 196.38 kB가 별도 번들이다. 500 kB 경고는 사라졌지만 전체 다운로드 용량 감소를 의미하지 않는다.

### 5단계 재현과 검증

빌드 후 아래 명령을 프로젝트 루트에서 실행한다.

```sh
MEASURE=1 npm test -- tests/save-ui.test.ts -t '연속 입력'
node scripts/measure-engines.mjs
node scripts/check-offline.mjs
```

**P1 입력 측정** · 4단계와 5단계에서 같은 입력을 30회 반복한 단일 측정값이다. 편집기와 사이드바를 대체한 jsdom에서 React 처리와 동기 저장을 합산했다. 입력 시간에 JSON 직렬화가 포함된다. DB는 가상 타이머를 넘겨 fake-indexeddb의 한 묶음 쓰기가 끝날 때까지 측정했다. 실제 화면 지연, 디스크 비용, 350ms 후 전체 사본을 합치는 비용은 포함하지 않았다.

| 전체 파일 수와 보조 파일 크기 | 입력 합계 전 → 후(ms) | 직렬화 전 → 후(ms) | DB 전 → 후(ms) | 직렬화 문자 수 전 → 후 |
|---|---:|---:|---:|---:|
| 2개, 0자 | 31.51 → 32.46 | 0.137 → 0.137 | 0.40 → 0.43 | 41,360 → 41,360 |
| 32개, 8,192자 | 19.32 → 17.94 | 2.186 → 0.020 | 0.16 → 0.16 | 7,814,180 → 4,340 |
| 128개, 24,576자 | 40.65 → 17.44 | 20.502 → 0.020 | 0.16 → 0.14 | 94,327,160 → 4,340 |

**P1 실행 측정** · Node.js에서 빌드한 워커의 메시지 처리 함수를 호출해 실제 WASM으로 42를 출력하고 추적 단계 존재를 확인했다. 엔진 초기화 후 두 번 실행하고 두 번 추적했다. 아래는 한 번의 측정값이며 워커 스레드 생성, 통신, 다운로드와 화면 시간은 제외했다.

| 언어 | 초기화 4단계 → 5단계(ms) | 5단계 실행 1회 / 2회(ms) | 5단계 추적 1회 / 2회(ms) |
|---|---:|---:|---:|
| Python | 710.45 → 744.43 | 7.52 / 1.94 | 8.18 / 0.64 |
| C17 | 113.31 → 116.44 | 136.06 / 30.61 | 81.64 / 49.12 |

C 일반 실행의 컴파일은 135 / 30ms, 실행은 1 / 1ms였다. 추적은 각각 74 / 47ms, 6 / 1ms였다. 전체에는 준비 외 처리도 포함된다. 사전 준비는 초기화 작업을 앞당기는 방식이다. 초기화 자체의 단축은 관측하지 못했다.

**P2 검증** · 4단계 워커에서 같은 경로에 새 쿼리를 붙여도 이전 파일이 반환되고 설치 대상에서 실행 워커가 빠지는 상황을 재현했다. 5단계는 별도 검사에서 실제 dist/sw.js를 모의 Cache API로 실행했다. 최초 설치, 일부 설치, 이전 v1 형식 캐시, 같은 길이의 변조된 두 파일, 설치 실패 후 재시도, 다른 경로 보존을 확인했다. 네트워크 요청을 거부한 새 워커에서 앱 16개와 엔진 11개를 원본과 비교하고 해당 응답으로 재구성한 두 엔진에서 실행·추적했다. 패키지 자체는 같은 버전이며 다른 엔진 릴리스로 변경한 검사는 아니다.

빌드한 화면의 CodeMirror와 설정에 표시된 두 엔진 버전은 jsdom에서 확인했다. Chrome이 시작 시 종료돼 5단계 실제 브라우저의 화면, 업데이트, 오프라인 재시작과 iPad 성능은 확인하지 못했다. 별도 측정과 오프라인 검사는 116건에 더하지 않는다.

### 4단계 재현과 검증

`npm test -- tests/save-ui.test.ts tests/grading-ui.test.ts tests/runtime-control.test.ts`로 4단계 32건과 5단계 추가 사례를 함께 확인한다. jsdom에서 저장 검사는 임시 localStorage 및 fake-indexeddb를 사용한다. 채점 화면은 제어기 응답을 모의하며 워커 검사는 이전 워커에서 늦은 이벤트를 발생시킨다.

| ID | 수정 전 재현 | 수정 후 확인 |
|---|---|---|
| S3 | 40ms 안에 A0 → A1 → A2, 탭 이동 후 B0 → B1을 입력하면 DB에는 A0과 B1이 남았다. | 타이머 만료, pagehide, 숨김 각각에서 두 사본과 재시작 결과가 A2와 B1이다. 이름 변경, 이동, 파일·폴더·프로젝트 삭제도 유지한다. |
| S4 | 저장이 끝나기 전에도 완료를 표시했다. 한 곳 성공 후 배치 저장이 재시작 결과를 되돌릴 수 있었다. | 지연 쓰기, 두 저장소의 네 조합, 손상된 묶음 재시도, 최신 알림과 재시작을 확인했다. |
| J1 | 기대 출력이 비면 unexpected도 통과했다. | 빈칸과 0은 실패한다. 공백·개행 처리, 생략 후 복구와 오류를 검증했다. |
| J2 | 채점 중 단축키가 추가 실행을 시작했다. 사용자 취소 후에도 다음 사례로 넘어갔다. | 중복 요청을 막았다. 중단과 Escape, 언어 전환 후 취소, 이전 응답 무시와 재시작을 확인했다. |

로컬 배포용 빌드를 Chromium 140 임시 프로필에서 열어 터치와 키보드로 확인했다. 두 파일을 바꿔 편집하고 pagehide 후 재시작했다. 네트워크를 끊은 상태에서 Ctrl + S를 실행하고 두 저장소 쓰기를 실패시킨 뒤 정상화해 재시도했다. Python에서는 빈 기대값 실패와 비교 생략, 무한 반복 채점 중 실행·추적 단축키 차단, 중단 후 실행과 추적을 확인했다. C17에서도 실행·추적과 두 사례 채점 결과를 확인했다. 별도 브라우저 확인은 94건에 포함하지 않는다.

### 복원 검증의 범위

`npm test -- tests/restore.test.ts tests/restore-ui.test.ts tests/backup.test.ts`로 3단계 테스트 40건만 다시 실행할 수 있다. 저장소 검사는 fake-indexeddb와 임시 사본을 쓴다. 화면 테스트는 jsdom에서 실제 ZIP 파서와 확인 창을 사용하고 편집기와 저장 결과를 모의한다.

별도 브라우저 검사에서는 dist를 로컬 HTTP 서버로 열고 Chromium 140의 임시 프로필과 터치 입력을 사용했다. 기존 main.py와 ID가 같은 파일에 고유한 내용을 넣은 전체 ZIP을 만들었다. 네 조합마다 아래 순서로 확인했다.

1. 잘못된 형식을 선택해 오류 안내와 기존 내용 유지, 확인 창 미표시를 확인한다. 이어 정상 ZIP을 선택하고 Escape로 취소한다.
2. 테스트 페이지에서 필요한 조합에만 Storage.setItem과 프로젝트 IDBObjectStore.put에 예외를 발생시킨다. localStorage 실패 두 조합은 페이지를 연 뒤 네트워크를 끊는다.
3. 정상 ZIP을 다시 선택하고 터치로 복원한다. 완료·부분 경고·실패 안내와 CodeMirror 문서 내용을 비교한다. 네트워크를 복구하고 새로고침해 예외가 없는 상태에서 내용을 다시 비교한다.

네 조합이 모두 통과했다. 첫 비교에서 Chromium의 innerText가 빈 문자열을 반환해 편집기 내부 문서의 textContent를 대조했다. 이 확인은 실제 기기의 디스크 부족이나 비행기 모드 재기동을 재현하지 않는다.

**검증 공백** · 예제의 첫·중간·마지막 표본 렌더링은 모든 단계의 의미나 실제 Safari 표시를 보장하지 않는다. 기존 GitHub Actions는 npm test를 실행하지 않는다.

## 다음 테스트와 수동 검증표

- [x] 임시 저장소 두 곳의 성공과 실패를 교차한 4가지 복원 사례. [인수인계 5장](../HANDOFF.md) 기준으로 알림과 재시작 데이터를 확인한다.
- [x] 정상 ZIP, 알 수 없는 형식, 필수 필드 누락, 중복 ID, 순환 폴더에서 복원 전후 상태를 비교한다.
- [x] 두 파일을 150ms 안에 연속 편집하고 저장 대기 중 앱을 숨긴 뒤 다시 연다.
- [x] 기댓값이 빈 경우와 비교 생략을 분리하고 채점 도중 실행 단축키와 취소를 검사한다.
- [x] D1 파일과 줄 선택, 하위 폴더의 C 실행과 추적, 온라인·오프라인 채점 결과 확인.
- [ ] 실제 iPad 검증 보류. iPad에서 홈 화면 설치, 세로·가로 전환, 한글 조합 입력, 보조 키, 파일 앱 가져오기를 확인한다.
- [ ] 두 엔진을 준비하고 비행기 모드에서 재시작 후 양쪽 모두 입력 7 → 출력 14, 추적, 중단 후 재실행을 검사한다.
- [ ] 테스트용 이전 버전에서 업데이트한 뒤 저장한 파일과 엔진 상태를 확인한다.

결과에는 기준 커밋, 기기와 OS, 실행 방식, 예상값, 실제값, 재현 횟수를 남긴다. 미실행 항목은 통과 수에 넣지 않는다.
