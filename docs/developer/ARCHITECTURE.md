# 시스템 설계와 변경 경계

[진입점](../../src/main.tsx)은 서비스 워커를 등록하고 ErrorBoundary 안에 React 앱을 마운트한다. [App.tsx](../../src/App.tsx)가 파일, 편집 탭, 프로젝트, 설정, 실행 결과와 화면 배치를 연결한다. 정적 배포만으로 동작하도록 설계했으며 실행 서버나 로그인 백엔드는 없다.

```mermaid
flowchart TD
  A["App.tsx"] --> B["편집기와 패널"]
  A --> C["useWorkspace"]
  A --> D["useExecution"]
  A --> E["학습 주제와 단계 생성"]
  C --> Q["useFileSaves"]
  Q --> F["기기 저장소"]
  C --> F
  D --> R["RuntimeController"]
  R --> G["Python 또는 C 워커"]
  D --> J["useGrading · gradeCases"]
  J --> B
  G --> H["실행 결과와 추적 단계"]
  H --> B
  E --> B
```

## 상태의 소유권

| 상태 | 기준과 수명 | 변경할 때 확인할 점 |
|---|---|---|
| 프로젝트와 파일 | useWorkspace의 projects, files와 기기 내 사본 | 파일 ID와 소속, 폴더 관계, 오래된 비동기 쓰기 |
| 작업 세션 | 선택 파일, 열린 탭, 최근 파일, 언어, 입력과 테스트 | 전체 복원 시 이전 프로젝트 참조가 남는지 |
| 실행 작업 | useExecution의 단일 활성 작업과 언어별 Worker | 요청 ID, 타임아웃 해제, 중단 후 도착한 응답 |
| 실제 추적 | TraceResult와 선택 단계 | 코드 수정으로 무효화되는 기록, 줄 강조 대상 |
| 학습 시뮬레이션 | 선택 주제, 입력과 AlgoStep 목록 | 입력 변경 후 인덱스와 재생 상태 |
| 오프라인 자산 | Cache API, 빌드 때 생성한 엔진 매니페스트 | 빌드 목록의 SHA-256과 서비스 워커의 언어별 캐시 이름 일치 |

## 동작을 따라가기

1. 앱은 시작 시 동기 사본으로 초기 화면을 만들고 저장소 읽기 결과로 상태를 확정한다. 초기화가 끝나기 전에 기본 예제가 사용자의 데이터를 덮어쓰지 않도록 `hydrated` 조건을 살펴본다.
2. `handleChangeContent`는 파일 내용을 바꾸고 기존 추적을 무효화한다. 작업 공간이 크면 편집 중 현재 파일의 내용을 별도 키로 기록한다. IndexedDB 지연 저장은 별개다. [저장 경로](STORAGE.md)를 함께 본다.
3. 실행·추적·채점은 공통 함수 `execute`를 통과한다. 활성 작업 객체로 중복 요청과 취소 후 응답을 차단한다. 채점은 같은 코드와 가상 파일에 사례별 입력을 바꿔 순차 실행한다. [실행 제어](ENGINE.md)를 참조한다.
4. 일반 결과는 하단 패널로, 실제 기록은 [시각화](VISUALIZATION.md)로 보낸다. 학습 주제 시뮬레이션은 워커를 거치지 않고도 생성된다.

## 6단계에서 나눈 책임

| 위치 | 맡는 일 | 경계 |
|---|---|---|
| [useWorkspace](../../src/storage/useWorkspace.ts) | 초기 읽기, 파일과 세션, 설정과 배치, 수동 저장, 가져오기·복원 | 전체 교체는 App의 사용자 확인을 기다리며 저장 결과를 받은 뒤 편집기를 교체한다. |
| [useFileSaves](../../src/storage/useFileSaves.ts) | 파일 ID별 타이머, 묶음 쓰기와 재시도 | 복원 중에는 타이머를 멈추고 성공하면 비운다. |
| [useExecution](../../src/engines/useExecution.ts) | 워커 수명, 엔진 준비·캐시, 시작·중단과 결과 | 작업 하나에만 실행 권한이 있다. [projectFiles](../../src/engines/projectFiles.ts)가 실행 시점의 경로를 보존한다. |
| [useGrading](../../src/grading/useGrading.ts) · [grading](../../src/grading/grading.ts) | 사례 편집, 순차 실행, 판정과 집계 | 사례는 세션에 저장하고 결과는 화면에서만 보관한다. 실행 함수와 취소 여부를 전달받는다. |
| [App](../../src/App.tsx) | 화면 배치, 단축키, 다이얼로그, 기능 간 연결 | 코드 편집 시 추적 무효화, 복원 성공 시 실행·채점 결과 지우기 등 화면의 후속 동작을 조정한다. |

다시 구조를 바꿀 때는 [저장·복원·실행 회귀 검사](TESTING.md)를 먼저 실행한다. 특히 입력 중 세션과 화면 배치 객체를 매번 새로 만들면 대규모 사본의 편집 기록 최적화가 적용되지 않는다.

새 학습 주제의 추가 절차는 [시각화 문서](VISUALIZATION.md), 엔진 선택 근거와 제약은 [설계 결정](DECISIONS.md), 전체 소스 링크는 [파일 안내](../user/FILE_GUIDE.md)에 정리했다.

## 7단계 저장 경로

- [useWorkspace](../../src/storage/useWorkspace.ts)는 동기 사본과 파일 작업을 연결하고 [useFileSaves](../../src/storage/useFileSaves.ts)는 파일별 150ms 대기를 관리한다. [useSaveStatus](../../src/storage/useSaveStatus.ts)는 요청별 결과를 받아 표시할 상태를 만든다.
- [작업 키](../../src/storage/saveKeys.ts)는 상태 추적과 DB의 실패 대상 확인에 함께 사용한다. [db](../../src/storage/db.ts)는 트랜잭션과 사본 시각을 담당한다.
- [저장 표시와 경고](../../src/components/SaveIndicator.tsx)에서 [복구 창](../../src/components/SavePanel.tsx)을 연다. 새 파일을 열면 이전 추적과 실행 결과를 정리한다. 실행 중에는 파일 복구를 제한한다. [저장 설계](STORAGE.md)에 재시도와 삭제 범위를 기록했다.

## 8단계 백업과 복원 경로

[backup](../../src/storage/backup.ts)은 전체 작업을 직렬화하고 ZIP을 읽는다. [backupState](../../src/storage/backupState.ts)는 v2 설정·세션·배치 확인과 내보내기 전 파일 참조 정리를 담당한다. [useWorkspace](../../src/storage/useWorkspace.ts)의 prepareImport는 파일이나 저장된 사본을 읽고 확인 후 실행할 함수를 반환한다.

[App](../../src/App.tsx)이 [RestoreDialog](../../src/components/RestoreDialog.tsx)를 열고 실행 중인지 다시 확인한다. 화면의 검색 조건을 넘기지 않고 원래 자료를 복원한다. [db](../../src/storage/db.ts)가 반환한 두 저장 결과에 따라 화면을 바꾼다. [저장 설계](STORAGE.md)에서 예비 키와 실패 시 동작을 확인한다.

## 17단계 실행 기록과 그래프

두 언어의 실행 결과를 [공통 판정 모듈](../../src/components/graphSteps.ts)에서 정점, 연결, 방문 기록과 거리로 변환한다. 이전 단계와의 비교 정보는 한 추적에만 유효하다. [화면](../../src/components/TraceGraph.tsx)은 전달받은 단계에서 좌표와 화살표를 계산한다. 학습 애니메이션의 생성기, 프로젝트와 백업 형식은 독립적이다.

## 18단계 연결 리스트

[추적 자료형](../../src/types/trace.ts)은 힙의 연결 종류와 할당 번호, C17 변수의 초기화된 구조체 필드를 구별한다. [단계 판정](../../src/components/linkedListSteps.ts)은 실행별 번호와 경로를 계산하고 [화면](../../src/components/TraceLinkedList.tsx)은 선택한 단계만 표시한다. 별도 [학습 생성기](../../src/learning/generators.ts)의 숫자 입력은 실제 객체나 주소를 만들지 않는다.

## 19단계 스택과 큐

[linearSteps](../../src/components/linearSteps.ts)는 각 실행 단계에서 보이는 배열과 인덱스로 사용 중인 원소와 원래 칸 번호를 계산한다. 원본 기록을 그대로 두고 화면용 사본을 만든다. [TraceVisualizer](../../src/components/TraceVisualizer.tsx)는 이 순서에 맞춰 배열·막대·스택·큐 보기와 포인터 대상을 연결한다. [LinearSummary](../../src/components/LinearSummary.tsx)는 개수와 양 끝, 변화 문구를 표시한다. 실행 기록 전체를 시간순으로 한 번 비교해 두므로 뒤로 이동해도 같은 단계의 설명은 유지된다.

학습의 [단계 생성기](../../src/learning/generators.ts)는 사용자가 입력한 명령마다 별도의 배열 사본을 저장한다. [학습 화면](../../src/components/LearningPanel.tsx)에서 이 자료를 읽는다. 저장소와 백업 형식은 바뀌지 않았다.

## 20단계 이진 트리의 기록과 배치

[treeSteps](../../src/components/treeSteps.ts)는 실행 기록을 시간순으로 읽어 주소와 할당·선언 정보를 노드 번호에 연결한다. [TraceVisualizer](../../src/components/TraceVisualizer.tsx)는 단계별 루트, 노드, 변경 문구, 순회와 탐색 경로를 보관하고 해당 단계의 화면을 다시 그린다. [연결 리스트 판정](../../src/components/linkedListSteps.ts)은 지역 노드 중 연결 리스트 필드가 있는 것만 다룬다.

[TreeDiagram](../../src/components/TreeDiagram.tsx)은 번호·값·왼쪽·오른쪽을 받아 공통 배치를 만든다. 실행 추적은 주소에서 얻은 연결을 사용한다. [학습 화면](../../src/components/LearningPanel.tsx)은 [생성기](../../src/learning/generators.ts)가 만든 배열의 위치로 연결을 정한다. 입력과 실행 기록은 서로 영향을 주지 않는다.

## 21단계 재귀 호출

두 워커의 [프레임](../../src/types/trace.ts)에 진입 시점의 인자 이름과 함수 정의 줄을 추가했다. [호출 판정](../../src/components/callSteps.ts)은 이 기록을 순서대로 읽는다. [학습 모형](../../src/learning/recursion.ts)의 예제와 실행 추적이 서로 같은 결과를 내는지 별도 테스트에서 비교한다. 추적 데이터는 앱의 저장소, 설정, 백업 ZIP에 추가하지 않는다.

## 22단계 메모리와 실습

[계측](../../src/engines/cInstrumenter.ts) → [실행 전용 기록](../../src/types/trace.ts) → [관계 판정](../../src/components/memorySteps.ts) → [메모리 카드](../../src/components/MemoryView.tsx) 순으로 연결한다. Python은 기존 드라이버의 객체 ID와 필드 기록을 재사용한다. [실습](../../src/components/MemoryLab.tsx)은 28개 기존 주제와 별도로 두 언어의 코드를 제공한다. 파일 이름이 충돌하면 빈 번호를 선택하고 기존 학습 파일 저장 경로를 사용한다. 백업·설정에는 추적 상태를 쓰지 않는다.

## 23단계 예측 연습

[App](../../src/App.tsx)에서 학습 패널과 메모리 실습으로 실행 함수를 전달한다. [예측 화면](../../src/components/PredictionLab.tsx)은 문제별 선택과 비교 결과를 관리한다. [실행 관리](../../src/engines/useExecution.ts)는 일반 실행과 잠금 및 중단 처리를 공유한다. [비교 함수](../../src/learning/prediction.ts)는 제출 시점의 문제와 그 실행의 기록만 읽는다. 언어·예제 변경 시 화면을 새로 만들고 이전 응답을 새 화면에 사용하지 않는다.

## 24단계 재귀 호출 예측

[학습 패널](../../src/components/LearningPanel.tsx)의 적용된 입력과 예제 언어가 [답안 화면](../../src/components/RecursionPrediction.tsx)의 기준이다. 같은 패널의 예제 코드를 실행한다. 입력 수와 언어를 React 키로 사용해 이전 요청의 결과가 새 표에 들어가지 않게 한다. 25단계부터 피보나치로 전환하면 별도 답안 표를 연다.

[공통 실행 처리](../../src/components/usePracticeCheck.ts)는 메모리와 재귀 연습의 중단·오류·재시도를 관리한다. 두 화면은 각각 관찰 함수를 전달한다. [재귀 판정](../../src/learning/recursionPrediction.ts)은 실제 추적을 호출별 숫자와 줄 번호로 정리한다. 실행 기록은 화면에만 남기고 40단계부터 틀린 답을 노트에 전달한다.

## 25단계 두 갈래 재귀 예측

[학습 패널](../../src/components/LearningPanel.tsx)에서 재귀 종류·언어·입력을 구분한다. [예측 화면](../../src/components/RecursionPrediction.tsx)의 CallQuiz가 두 종류의 숫자 입력과 재시도를 공유한다. FibPrediction은 인자로 문제를 묶고 선택이 바뀌면 표를 다시 만든다. [판정 함수](../../src/learning/recursionPrediction.ts)는 전체 실행을 검증한 뒤 복귀 순으로 돌려준다. 비교 표는 호출 번호로 실제 값을 찾아 진입 순으로 배치한다.

[빌드 설정](../../vite.config.ts)에서 재귀 예측 화면을 기존 learning 묶음에 넣었다. 오프라인 설치 목록 생성 방식과 워커 코드는 유지했다.

## 26단계 메모이제이션 비교

[학습 패널](../../src/components/LearningPanel.tsx)은 피보나치 입력일 때 [비교 화면](../../src/components/FibComparisonLab.tsx)을 예측 연습 아래에 표시한다. 두 화면은 적용된 수와 예제 언어를 공유한다. 결과와 표의 현재 위치는 비교 화면에서만 관리하며 수나 언어를 바꾸면 초기화한다.

[코드 생성과 판정](../../src/learning/fibComparison.ts)은 [기본 함수](../../src/learning/recursion.ts)를 공유하고 한 프로그램으로 두 방식을 실행한다. [기본 재귀 관찰](../../src/learning/recursionPrediction.ts)은 그대로 사용한다. 메모이제이션의 반환 기록은 별도로 검사하고 최대 13개 복귀의 표를 보관한다. [공통 실행 처리](../../src/components/usePracticeCheck.ts)에서 새 실행을 시작할 때 지난 표를 지운다. [빌드 설정](../../vite.config.ts)은 기존 learning 묶음에 화면을 포함한다.

## 27단계 상향식 DP 비교

[학습 패널](../../src/components/LearningPanel.tsx)이 피보나치 입력에 [비교 화면](../../src/components/FibComparisonLab.tsx)을 두 개 배치한다. 두 실습은 적용된 입력과 언어, 공통 실행 제어를 공유한다. 결과와 이동 위치는 실습마다 따로 관리한다. 입력이나 언어가 달라지면 이전 실행 화면을 해제한다.

[메모이제이션 모듈](../../src/learning/fibComparison.ts)의 함수 정의와 호출 검증, 8칸 배열 판독을 두 실습에서 사용한다. [상향식 모듈](../../src/learning/fibTabulation.ts)은 검증된 메모 복귀에서 재사용을 제외하고 반복문의 저장을 수집한다. [비교 결과](../../src/components/TabulationView.tsx)는 각 방식에서 최대 8개의 표를 받아 표시한다. 파일과 데이터베이스에 기록하지 않는다.

## 28단계 피보나치 저장 공간 최적화

[학습 패널](../../src/components/LearningPanel.tsx)은 피보나치에서 세 가지 비교를 제공한다. [공통 화면](../../src/components/FibComparisonLab.tsx)은 각 실습의 제목, 코드 생성과 기록 판정 함수를 한곳에서 선택한다. 실행은 기존 runPractice와 usePracticeCheck를 거친다. 결과는 해당 언어와 입력에 한정하고 [갱신 화면](../../src/components/FibSpaceView.tsx)의 이동 위치도 따로 관리한다.

[상향식 모듈](../../src/learning/fibTabulation.ts)의 표 생성과 관찰을 분리했다. [배열 판독](../../src/learning/fibComparison.ts)의 기본 크기는 기존 8칸이다. [저장 공간 실습](../../src/learning/fibSpace.ts)에서만 n+1칸을 지정한다. 두 함수의 검증이 모두 끝나야 결과를 넘긴다. 작업 공간, 백업, 워커 및 오프라인 설치 구조를 변경하지 않았다.

## 29단계 다음 갱신 예측

[학습 패널](../../src/components/LearningPanel.tsx)과 [비교 화면](../../src/components/FibComparisonLab.tsx)이 predict 모드에서 [예측 화면](../../src/components/FibUpdateQuiz.tsx)을 연다. [출제와 채점](../../src/learning/fibUpdatePrediction.ts)은 출제용 현재 값과 워커에서 읽은 실제 값을 분리한다. 28단계의 fibSpaceCode와 observeFibSpace를 재사용한다. 실행은 기존 usePracticeCheck 및 runPractice를 거친다.

문제별 답은 현재 입력·언어에 속하는 React 상태다. 문제 이동 시 채점 결과를 지우고 답만 유지한다. 언어와 적용한 수가 바뀌면 화면을 새로 만들어 이전 응답이 새 문제에 표시되지 않도록 한다. 미제출 답은 저장하지 않는다. 40단계에서 비교를 마친 오답을 노트에 연결했다.

## 30단계 배낭 실습

[알고리즘 목록](../../src/learning/algorithms.ts)과 [단계 생성기](../../src/learning/generators.ts)가 [배낭 계산 모듈](../../src/learning/knapsack.ts)을 공유한다. [학습 패널](../../src/components/LearningPanel.tsx)은 입력을 검증하고 적용한 값으로 예제를 생성한다. [배낭 화면](../../src/components/KnapsackLab.tsx)은 기존 단계 이동과 usePracticeCheck를 사용한다. 실행과 화면 상태는 저장소와 분리한다.

## 31단계 배낭 공간 비교

[학습 패널](../../src/components/LearningPanel.tsx)은 기존 배낭 표 앞에 [예측 화면](../../src/components/KnapsackSpaceLab.tsx)을 열고 입력·언어별로 분리한다. 실행은 runPractice를 차례로 두 번 사용한다. 입력 전환으로 이전 화면이 사라지면 두 번째 실행을 시작하지 않으며 늦은 결과를 반영하지 않는다. [학습 모듈](../../src/learning/knapsackSpace.ts)은 표의 결과와 1차원 대입 기록을 짝지어 반환한다. 응답을 확인한 뒤 같은 화면의 다른 문제는 그 기록으로 판정한다.

## 32단계 정렬 비교

[학습 패널](../../src/components/LearningPanel.tsx)이 적용한 배열과 순서 전환 전의 배열을 관리한다. 비교표를 통한 정렬 이동에만 배열을 유지한다. [비교표](../../src/components/SortComparisonLab.tsx)는 [집계 모듈](../../src/learning/sortComparison.ts)을 통해 여섯 주제의 마지막 단계를 읽는다. 실제 실행 판정은 배열과 언어가 바뀌면 초기화한다. [앱](../../src/App.tsx)에서 전달한 runPracticeOutput은 [실행 관리](../../src/engines/useExecution.ts)의 기존 실습과 잠금 및 중단 처리를 공유한다. [빌드 설정](../../vite.config.ts)에서 새 화면을 학습 모듈에 묶는다.

## 33단계 그래프 비교

[학습 패널](../../src/components/LearningPanel.tsx)은 [탐색 함수](../../src/learning/graphComparison.ts)의 단계와 경로를 [비교 화면](../../src/components/GraphComparisonLab.tsx)에 전달한다. DFS·BFS 전환 시 입력과 목표를 유지하고 다른 주제로 넘어가면 선택을 초기화한다. 정점 13개부터는 선택한 알고리즘만 계산한다. [코드 생성과 판정](../../src/learning/graphCode.ts)은 기존 runPracticeOutput을 사용한다. 저장 모듈과 워커의 메시지 형식은 유지한다.

## 34단계 진단 안내

[해설 규칙](../../src/diagnostics/explain.ts)은 Diagnostic과 ExecutionResult를 읽어 제목과 확인 순서 두 항목을 만든다. [하단 패널](../../src/components/BottomPanel.tsx)은 [해설 화면](../../src/components/DiagnosticGuide.tsx)을 통해 원문 선택과 펼치기를 구분한다. [채점](../../src/grading/grading.ts)은 오류인 경우에만 화면용 TestCaseRunResult에 해설을 붙인다. 저장하는 TestCase와 백업 자료형에는 추가하지 않는다.

## 35단계 학습 패널

[App](../../src/App.tsx)이 패널 열기와 전체 화면을 관리한다. 960px 미만에서 상단 학습 모드 버튼을 누르면 사이드바를 닫는다. [학습 패널](../../src/components/LearningPanel.tsx)이 입력 초안, 적용값, 단계, 타이머와 이동 대상을 관리한다. [재생 제어](../../src/components/LearningPlayback.tsx)는 현재 위치·속도와 콜백을 받아 표시한다. [빌드 설정](../../vite.config.ts)에서 재생 제어를 기존 학습 묶음에 포함한다. 저장소와 백업 직렬화는 바뀌지 않는다.

## 36단계 상대 경로 계산

[createPathResolver](../../src/storage/db.ts)는 받은 목록에서 ID로 파일과 폴더를 찾는 함수를 만든다. [실행 자료](../../src/engines/projectFiles.ts)와 [단일 ZIP](../../src/storage/backup.ts)에서 각각 한 번씩 구성한다. 단건 호출용 getRelativePath도 유지했다. 프로젝트별 파일 선택과 진단 경로 해석, 저장과 복원 트랜잭션은 그대로다.

## 37단계 경로 계산과 검증

[projectPaths](../../src/storage/projectPaths.ts)가 이름 확인, 폴더 이동 대상, ID별 경로 해석을 맡는다. db.ts는 이전 경로 API를 다시 내보낸다. [탐색기](../../src/components/Sidebar.tsx)와 [작업 공간](../../src/storage/useWorkspace.ts)은 각각 선택지 구성과 실제 이동 시 대상을 확인한다. [빌드 설정](../../vite.config.ts)에서 경로·ZIP·실행 파일 준비 코드를 project 묶음으로 분리했다.

## 38단계 진도와 화면 상태

[작업 공간](../../src/storage/useWorkspace.ts)이 로드와 복원 시 선택 주제와 세션 진도를 함께 설정한다. [앱](../../src/App.tsx)은 같은 자료를 학습 패널과 사이드바에 전달한다. 복원 뒤에는 패널을 다시 만들고 이전 패널에서 늦게 보낸 위치를 작업 공간 세대 번호로 걸러낸다.

[학습 패널](../../src/components/LearningPanel.tsx)은 적용한 입력으로 단계를 다시 생성한다. 주제를 전환하는 동안 이전 입력이 새 주제로 저장되지 않게 구분한다. 정렬 비교표에서 이동하거나 DFS와 BFS를 오갈 때는 비교 중인 입력을 우선한다. 자동 재생 중에는 10단계마다 기록하며 정지, 주제 전환, 패널 닫기와 화면 숨김 시 대기 위치를 전달한다. [진도 관리](../../src/components/LearningProgressBar.tsx)는 실습별 완료와 취소, 초기화 확인을 맡는다.

## 39단계 개인 학습 대시보드

[진도 집계](../../src/learning/dashboard.ts)는 주제 목록과 세션 진도에서 분야별 목록을 만든다. [대시보드](../../src/components/LearningDashboard.tsx)는 열린 동안에만 분야·검색·펼침·입력 확인 상태를 관리한다. [학습 패널](../../src/components/LearningPanel.tsx)이 목적지의 주제와 실습 ID를 받아 입력·언어·단계를 먼저 복구하고 해당 구역에 초점을 보낸다. DFS·BFS 비교표로 이동할 때는 기존처럼 같은 그래프를 공유하고 대시보드로 이동할 때는 대상 주제의 기록을 쓴다. [빌드 설정](../../vite.config.ts)은 대시보드를 학습 모듈에 묶는다.

## 40단계 오답 기록과 다시 풀기

[학습 패널](../../src/components/LearningPanel.tsx)이 [기록 함수](../../src/components/useNotebook.ts)를 예측 연습과 [오답 노트](../../src/components/ReviewNotebook.tsx)에 공유한다. 메모리·재귀·갱신은 [실행 확인](../../src/components/usePracticeCheck.ts)에서 유효한 결과를 받았을 때만 기록한다. 배낭은 두 실행이 일치한 첫 비교와 같은 실행 결과를 재사용한 예측 확인에서 처리한다. 닫힌 연습이나 복원 전 세션의 뒤늦은 응답은 반영하지 않는다.

[집계와 검증](../../src/learning/review.ts)은 문제 조건에서 식별자와 표시 이름을 만든다. 노트에서는 같은 컴포넌트를 별도로 열고 해당 문제로 범위를 고정한다. 학습 패널의 적용 입력과 초안, 학습 진도를 바꾸지 않는다. 다시 맞힌 경우 목록으로 돌아가면 해결한 문제에 초점이 간다.

## 41단계 오답 분석

[노트](../../src/components/ReviewNotebook.tsx)의 세 번째 보기에서 [추천 화면](../../src/components/ReviewPlan.tsx)을 연다. [집계 함수](../../src/learning/reviewPlan.ts)는 검증된 Notebook을 받아 반복 개념과 문제 ID별 추천을 반환한다. 선택한 ID를 기존 재도전 화면으로 전달하고 목록으로 돌아오면 같은 문제의 버튼에 초점을 둔다. 추천에서 빠졌으면 복습 추천 버튼으로 돌아온다. 두 모듈은 학습 묶음에 포함한다.

## 42단계 날짜별 기록

[학습 패널](../../src/components/LearningPanel.tsx)의 완료 버튼과 [예측 결과 전달](../../src/components/useNotebook.ts)이 기존 진도·노트 처리와 함께 [날짜별 집계](../../src/learning/daily.ts)를 갱신한다. 기록 시각은 사용자 동작 또는 비교 결과 확정 시 한 번만 읽는다. [작업 공간](../../src/storage/useWorkspace.ts)은 복원 잠금과 세션 세대를 확인해 늦은 결과를 차단한다.

[대시보드](../../src/components/LearningDashboard.tsx)는 진도 요약의 검색과 필터를 유지하면서 [목표 화면](../../src/components/DailyStudy.tsx)을 연다. 다음 현지 자정과 창 초점·문서 표시 변경 때 날짜를 다시 확인한다. 보기 전환은 활동으로 저장하지 않는다.

## 43단계 · 문제은행

[문제 자료와 검색](../../src/learning/problemBank.ts)은 고정 ID와 학습 주제 ID를 구분한다. 검색은 NFKC 정규화 후 대소문자와 하이픈 차이를 허용하고 검색어별로 일치한 필드가 있는지 검사한다. [문제은행](../../src/components/ProblemBank.tsx)은 새로 열 때 조건을 초기화하며 상세를 열 때 목록을 숨겨 초점과 위치를 보존한다. 학습 묶음에 포함되며 데이터베이스와 백업 코드를 호출하지 않는다.

## 44단계 · 풀이와 예시 채점

[풀이 자료](../../src/learning/problemSolve.ts)는 문제 ID별 입력 모양만 갖고 두 언어의 코드와 규칙을 계산한다. [앱](../../src/App.tsx)은 언어, 찾기, 열기를 묶은 solver를 [문제은행](../../src/components/ProblemBank.tsx)에 전달한다. 학습 패널과 하단 **문제 보기**가 같은 대화상자를 쓴다. 문제 보기가 열린 동안에는 실행 단축키를 막는다.

[useSampleGrading](../../src/grading/useSampleGrading.ts)은 활성 파일의 이름에서 문제를 찾고 채점한 파일 ID, 이름, 본문을 판정과 함께 둔다. 하나라도 다르면 판정을 보여 주지 않는다. [실행 제어](../../src/engines/useExecution.ts)의 gradeWith는 채점 함수만 바꿔 기존 tests 작업으로 실행하므로 중복 실행 차단, 중단과 시간 제한이 같다. [하단 패널](../../src/components/BottomPanel.tsx)은 solution이 있을 때만 예시 영역을 그린다.

## 45단계 · 숨겨진 테스트

[hiddenTests](../../src/learning/hiddenCases.ts)는 번호와 조건 이름을 바로 돌려주고 make를 호출할 때 입력과 기대 출력을 만든다. 화면을 그릴 때는 10만 개짜리 입력을 만들지 않는다. [useSampleGrading](../../src/grading/useSampleGrading.ts)은 예시와 숨겨진 사례를 같은 판정 목록에 두고 번호로 구분한다. 진행 개수는 실행 중에만 있다. [예시 화면](../../src/components/SolutionSamples.tsx)과 채점 훅은 학습 묶음에 포함한다. 진단 묶음에 넣으면 학습 묶음과 서로 참조한다.

## 46단계 · 힌트

[guideOf](../../src/learning/problemHints.ts)는 문제 ID로 자료를 찾고 trapsFor는 실패한 사례 번호를 조건 이름과 도움말로 바꾼다. [ProblemHints](../../src/components/ProblemHints.tsx)는 단계 숫자 하나로 표시 범위를 정한다. 0은 닫힘, 1~3은 연 힌트 수, 4는 해설이다. [앱](../../src/App.tsx)이 문제별 단계를 갖고 문제은행의 solver와 하단 화면에 같은 HintState를 전달한다. 자료와 화면은 학습 묶음에 포함한다.

## 47단계 · 비교 실행

[Grade](../../src/grading/grading.ts)의 실행 함수는 두 번째 인자로 코드를 받을 수 있다. 넘기면 [실행 제어](../../src/engines/useExecution.ts)가 같은 파일 이름으로 그 코드 하나만 실행한다. 비교도 tests 작업이므로 중복 실행 차단, 중단과 시간 제한을 함께 쓴다. [useAnswerCompare](../../src/grading/useAnswerCompare.ts)는 입력칸, 마지막 결과와 찾기의 다음 시작 번호를 갖는다. openSolution은 문제 ID 대신 파일 이름을 받아 내 풀이와 예시 풀이에 함께 쓴다. 하단 패널을 학습 묶음으로 옮겨 기본 스크립트를 줄였다.

## 48단계 · 중단점

[App](../../src/App.tsx)이 파일 ID별 줄 번호를 메모리에 두고 [편집기](../../src/components/EditorPane.tsx)와 [추적 화면](../../src/components/TraceVisualizer.tsx)에 함께 넘긴다. [editorStops](../../src/components/editorStops.ts)는 줄이 시작하는 위치를 기억해 입력에 맞춰 옮기고, 직접 입력하거나 켜고 끈 경우에만 App에 알린다. [실행 제어](../../src/engines/useExecution.ts)의 handleBreakRun은 trace 작업이므로 중복 실행 차단, 중단과 시간 제한을 그대로 쓴다. 전체 복원 뒤에는 중단점을 비운다.

## 49단계 · 변수 집중 관찰

[TraceVisualizer](../../src/components/TraceVisualizer.tsx)가 결과마다 createWatchIndex로 변수 목록과 호출 순서를 만들고, 고른 변수가 바뀌면 watchChanges로 변화를 찾는다. 바뀐 단계만 재생할 때는 visibleSteps를 변화가 있는 단계로 바꾸므로 재생, 슬라이더와 키보드 이동을 따로 만들지 않았다. 고른 목록은 [App](../../src/App.tsx)이 파일 ID별로 기억하고 전체 복원 뒤에 비운다. 두 파일은 memory 묶음에 넣었다.

## 50단계 · 조건부 중단점

[breakCondition](../../src/engines/breakCondition.ts)은 화면에서 바로 오류를 알리고 워커에서 식을 만드는 데 함께 쓴다. App은 파일별로 BreakStop 목록을 갖고, [편집기](../../src/components/editorStops.ts)는 조건을 줄 위치와 함께 옮긴다. 편집기에서 조건을 열면 App이 오른쪽 화면을 추적으로 바꾸고 [BreakpointBar](../../src/components/BreakpointBar.tsx)에 줄을 알린다. 입력칸을 연 뒤에는 알림을 비워 화면을 다시 만들어도 열리지 않게 한다. 두 파일은 memory 묶음에 넣어 기본 스크립트를 500 kB 아래로 유지했다.

## 51단계 · 실행 기록 검색과 비교

[recordSearch](../../src/components/recordSearch.ts)는 화면과 분리된 계산만 한다. searchRecord는 단계마다 보이는 변수로 식을 계산하고 compareMoments는 두 단계를 받아 차이를 돌려준다. [RecordPanel](../../src/components/RecordPanel.tsx)은 찾은 줄과 조건을 App의 파일별 메모리에서 받는다. 추적하는 동안 화면이 새로 만들어져도 조건이 남아야 하기 때문이다. 비교 기준은 TraceVisualizer가 추적 결과와 함께 기억해 다른 결과에 쓰이지 않게 한다. 새 파일은 memory 묶음에 넣었다.

## 52단계 · 수정 전후 비교

[실행 제어](../../src/engines/useExecution.ts)의 execute는 시작한 파일을 onExecute로 알리고, handleVersusRun이면 trace 작업 안에서 수정 전 코드를 먼저 추적한다. 중복 실행 차단, 중단과 시간 제한은 일반 추적과 같다. 두 결과와 코드는 VersusRun으로 묶고 추적 결과가 바뀌거나 비워지면 쓰지 않는다. [runDiff](../../src/components/runDiff.ts)는 계산만 한다. [VersusPanel](../../src/components/VersusPanel.tsx)은 추적 결과가 없을 때와 비교 결과를 볼 때는 화면 위에, 그 밖에는 다른 도구 아래에 둔다. 출력 비교는 47단계의 firstDifference를 그대로 쓴다.

## 53단계 · 심화 실습의 틀

[DeepLab](../../src/learning/labs/types.ts)은 화면과 분리된 자료다. build는 단계마다 글과 LabView를 만들고, LabView에는 배열, 길이가 다른 목록, 트리, 그래프, 표와 요약 값 중 필요한 것만 담는다. [DeepLabPanel](../../src/components/DeepLabPanel.tsx)은 실습의 내용을 모른 채 재생, 예측, 비교와 대조를 처리한다. 실행은 정렬 비교와 같은 runPracticeOutput을 써서 추적 단계를 만들지 않는다. learning 묶음에 넣었다.

## 54단계 · 힙 실습

[heap](../../src/learning/labs/heap.ts)은 배열 하나에서 트리 노드와 배열 칸을 함께 만든다. 두 그림의 표시가 어긋날 수 없다. 심화 실습의 트리는 중위 순서로 가로 위치를 정하고 가장 긴 값에 노드의 너비를 맞춘다.

## 55단계 · AVL 실습

[avl](../../src/learning/labs/avl.ts)은 한 함수로 AVL 트리와 일반 트리를 만든다. 되돌아가며 균형을 맞추는 부분만 다르다. 키 대신 만든 순서를 노드 id로 써서 키를 옮기는 지우기도 그림에서 구분한다.

## 56단계 · 최소 신장 트리 실습

[mst](../../src/learning/labs/mst.ts)는 그림의 묶음을 부모 배열에서 바로 계산한다. 실습 하나를 두 주제에 연결하며 화면과 자료는 하나다. 심화 실습의 그래프는 정점을 원 위에 놓고 대표를 원의 바깥쪽에 적는다.

## 57단계 · 동적 계획법 실습

[matrix](../../src/learning/labs/matrix.ts)는 구간의 값을 얻는 방법만 바꿔 표와 두 재귀를 함께 처리한다. [lcs](../../src/learning/labs/lcs.ts)는 계산은 한 번 하고 풀이마다 남아 있는 줄만 그림에 넣는다. [lis](../../src/learning/labs/lis.ts)의 끝 값은 숫자가 아니라 번호로 저장해 답의 수열을 되찾는다. learning 묶음은 458 kB이며 기본 스크립트는 491 kB로 유지했다.

## 58단계 · 실행 중 입력

실행 워커 → 서비스 워커 → 화면의 세 곳이 한 입력을 주고받는다. 워커는 출력과 키를 화면에 알리고 `__cs_input/키`에 동기 요청을 보내 멈춘다. 화면은 답을 서비스 워커에 보내고, 서비스 워커가 잡아 둔 요청에 답한다. 워커는 받았다고 알리고 이어서 실행한다. 서비스 워커는 요청 하나를 20초까지만 잡고 204로 끊으며 워커가 같은 키로 다시 묻는다.

[RuntimeController](../../src/engines/runtimeController.ts)는 기다리는 동안 시간 제한 타이머를 멈추고 답을 받은 뒤 새로 시작한다. 화면 상태 live는 저장하지 않으며 실행이 끝나면 실행 결과로 바뀐다.

## 59단계 · 문법

[topics](../../src/learning/grammar/topics.ts)는 제목과 문제 수만 갖고 내용은 `grammarLoaders`의 동적 import로 주제를 열 때 받는다. 파일은 앱 설치 목록에 있어 오프라인에서도 열린다. [check](../../src/learning/grammar/check.ts)는 화면과 무관한 판정 함수이고, 실행은 [useExecution](../../src/engines/useExecution.ts)의 `runSnippets`가 맡는다. `runSnippets`는 편집기의 코드, 표준 입력과 실행 결과를 건드리지 않고 다른 실행 중에는 시작하지 않는다.

문제은행, 주제 설명과 작은 패널을 problems, topics, panels 묶음으로 나눴다. 기본 묶음은 431 kB, 문법 화면이 든 learning 묶음은 274 kB다.

## 여러 C 소스의 연결

[c.worker.ts](../../src/workers/c.worker.ts)는 연 파일을 컴파일하고, 링커가 찾지 못한 이름을 [cSources.ts](../../src/engines/cSources.ts)에 넘긴다. 정의를 찾으면 그 파일을 더해 다시 컴파일하고 새로 빠진 이름이 없을 때까지 되풀이한다. 정의와 쓰임은 주석, 문자열과 전처리 줄을 지운 코드에서 찾는다. 결과의 `linked`와 `startedIn`은 화면에 보여 줄 때만 쓰고 저장하지 않는다.

## 여러 파일로 된 문법 문제

문제의 코드는 여전히 글 하나다. 첫 줄이 `// ── 이름 ──`이면 [listing.ts](../../src/learning/grammar/listing.ts)가 파일로 나눈다. 빈칸, 고칠 줄, 값 바꾸기와 채점은 한 파일일 때와 같은 함수를 쓴다. 실행할 때만 [useExecution.ts](../../src/engines/useExecution.ts)가 파일 묶음으로 바꿔 넘기고, 67단계의 연결 기능이 필요한 .c를 함께 컴파일한다. 풀이 폴더는 [useWorkspace.ts](../../src/storage/useWorkspace.ts)의 `openFolder`가 보통 폴더와 파일로 만든다. 저장 형식은 바뀌지 않는다.

## 쉽게 배우기

설명은 주제마다 따로 불러와 첫 화면의 크기에 거의 영향을 주지 않는다. 따라가기의 단계와 상태는 [generators.ts](../../src/learning/generators.ts)의 결과를 가리킨다. 그림 버튼은 학습 패널의 입력 적용과 같은 길로 입력을 넣고 단계만 옮긴다.

## 주제별 문제

문제가 늘어도 첫 화면이 커지지 않도록 주제마다 따로 불러온다. 번호의 앞부분으로 주제를 찾으므로 풀이 파일을 열면 필요한 주제만 불러와 채점과 연결한다. [spec.ts](../../src/learning/topicProblems/spec.ts)는 입력의 모양을 한 번 적으면 지문, 두 언어의 읽는 코드, 검사와 작은 입력을 만든다.

## 80단계 · 효율 분석의 틀

[Efficiency](../../src/learning/efficiency/types.ts)는 크기, 세는 것, 방법과 이론의 모양을 담은 자료다. `count`는 화면에 쓸 횟수를 바로 계산하고, `program`은 주제마다 다른 본문에 크기를 바꾸며 되풀이하는 부분을 붙여 두 언어의 프로그램을 만든다. 섞인 입력은 세 언어에서 같은 수를 만드는 작은 난수로 섞어 횟수가 하나도 어긋나지 않는다.

[analysis](../../src/learning/efficiency/analysis.ts)는 늘어난 배수, 예측의 보기, 눈금과 조사를 만든다. 화면과 자료는 열었을 때 한 묶음으로 받는다.

## 81단계 · 모의시험의 흐름

[records](../../src/learning/exam/records.ts)의 함수가 시험을 시작, 멈춤, 이어 풀기, 제출, 문제별 채점의 순서로 바꾼다. 끝나는 시각을 저장하므로 화면의 시계는 지금 시각과의 차이만 계산한다. 앱을 다시 열면 [useExam](../../src/components/useExam.ts)이 끝난 시각이 지났는지 먼저 확인한다.

채점은 문법 문제와 같은 실행 통로를 써서 편집기의 입력과 결과를 건드리지 않는다. 문제 하나를 채점할 때마다 저장하므로 중간에 닫아도 남은 문제부터 이어진다. 시간 초과나 컴파일 오류가 나면 그 문제의 남은 테스트는 실행하지 않는다.

## 82단계 · 내 문제의 흐름

[records](../../src/learning/own/records.ts)가 내 문제를 문제은행의 형식으로 바꾼다. 풀이 파일의 이름에서 문제를 찾는 함수와 채점 화면은 준비된 문제 다음에 내 문제를 찾는다. 그래서 채점, 풀이 파일과 문제 화면에 별도의 길을 만들지 않았다.

[check](../../src/learning/own/check.ts)는 문법 문제와 같은 실행 통로로 풀이를 돌려 편집기의 입력과 결과를 건드리지 않는다. 화면을 여는 동안에만 내 문제 화면의 묶음을 따로 받는다.

## 83단계 · 패키지를 받아 불러오는 흐름

[store](../../src/engines/packages/store.ts)가 배포처에서 파일을 받아 해시를 확인하고 Cache API에 넣는다. 서비스 워커는 이 과정에 끼어들지 않는다. 실행 워커는 같은 캐시를 직접 읽으므로 오프라인에서도 요청을 보내지 않는다.

[load](../../src/engines/packages/load.ts)는 실행 전에 코드의 import를 살핀다. 받을 수 있는 패키지의 이름이 코드에 없으면 아무 일도 하지 않으므로 기존 실행은 그대로다. 필요한 휠을 `/home/pyodide/packages`에 풀고, import한 모듈을 미리 불러온 뒤에 실행 준비가 끝났다고 알린다. 실행 제한 시간은 그때부터 잰다.

그림은 Matplotlib의 화면 백엔드를 앱의 것으로 바꾸어 모은다. 실행이 끝나면 PNG로 결과에 붙이고, 앞 실행에서 바꾼 표시 설정과 닫지 않은 그림을 정리한다.

## 84단계 · 변경 이력의 흐름

[useHistory](../../src/storage/useHistory.ts)가 파일 목록이 바뀔 때마다 앞의 목록과 참조를 견준다. 바뀐 프로젝트가 있고 마지막으로 남긴 지 10분이 지났으면 바뀌기 전의 목록으로 버전을 만든다. 입력하는 동안 화면이 늦어지지 않게 1.5초 뒤에 저장한다. 전체 복원처럼 작업 공간을 통째로 바꾸면 편집으로 세지 않는다.

[records](../../src/storage/history/records.ts)는 버전을 더하고 오래된 것을 정리한다. 폴더 구조는 경로로 적으므로 파일의 번호가 바뀌어도 견줄 수 있다. 같은 파일은 번호로 먼저 찾고 없으면 경로로 찾는다. [lineDiff](../../src/storage/history/lineDiff.ts)는 앞뒤의 같은 줄을 떼고 남은 부분에서 가장 긴 공통 줄을 찾는다. 남은 부분이 너무 크면 통째로 바뀐 것으로 보여 준다.

## 85단계 · 교재의 흐름

교재는 조각의 목록이다. [page](../../src/textbook/page.ts)가 조각을 태그와 글로 된 작은 나무로 바꾸고, 화면에서는 React 요소로, 내보낼 때는 HTML 글자로 옮긴다. 두 곳이 같은 나무를 쓰므로 보이는 모양이 같고, 사용자가 쓴 글은 어느 쪽에서도 태그가 되지 않는다.

[scene](../../src/textbook/scene.ts)은 추적 화면이 이미 계산한 트리와 연결 리스트를 받아 쓴다. 나머지 변수는 앞 단계와 견주어 바뀐 칸을 표시한다. 이 묶음은 담기 단추를 누를 때 받는다.

[exchange](../../src/textbook/exchange.ts)는 HTML 안에 교재의 자료를 JSON으로 함께 넣는다. 받을 때는 그 JSON만 읽어 백업과 같은 검사를 하고, HTML은 해석하지 않는다. 내보낸 파일에는 실행되는 프로그램이 없고, 바깥 주소를 부르지 못하게 하는 정책을 넣었다.

## 86단계 · SQL 실습의 흐름

[runner](../../src/sql/runner.ts)는 일감의 목록을 JSON으로 만들어 짧은 Python 프로그램의 표준 입력에 넣는다. 프로그램은 일감마다 메모리에 데이터베이스를 새로 만들어 문장을 실행하고, 표와 오류와 바뀐 상태를 JSON 한 줄로 출력한다. 기존 연습용 실행 경로를 그대로 쓰므로 중단, 시간 제한과 동시 실행 방지도 같다.

[query](../../src/sql/query.ts)는 질의를 낱말로 나누어 괄호 밖의 절을 찾고, 앞에서부터 한 절씩 더한 질의를 만든다. 조건을 보는 단계는 조건을 열로 덧붙여 참, 거짓, NULL을 얻는다. 규칙을 따로 흉내 내지 않으므로 마지막 단계는 실제 결과와 같다. [steps](../../src/sql/steps.ts)는 이은 행의 앞뒤를 두 표와 견주어 짝을 찾는다. 행이 잘렸거나 짝을 찾을 수 없으면 이은 결과만 보여 준다.

[check](../../src/sql/check.ts)는 답과 모범 답을 두 가지 자료에서 실행해 견준다. 자료를 바꾸는 문제는 실행한 뒤의 확인 문장으로 견주고, 막아야 할 문장은 오류의 종류가 같은지 본다.

## 87단계 · 필기의 흐름

필기한 조각은 [page](../../src/textbook/page.ts)가 폭 680픽셀의 종이에 놓고, 그 위에 SVG 경로로 획을 그린다. 화면에서는 [BookPage](../../src/components/BookPage.tsx)가 종이를 통째로 줄이거나 늘린다. 내보낸 HTML도 같은 조각을 쓰므로 프로그램 없이 필기가 보이고 인쇄된다.

[InkBoard](../../src/components/InkBoard.tsx)는 포인터가 닿은 곳을 종이의 좌표로 바꾼다. 긋는 동안에는 경로 하나만 직접 고치고, 떼면 점을 줄여 조각에 더한다. 그래서 획이 많아도 긋는 동안의 속도는 같다.

펜은 터치 이벤트도 함께 보낸다. 펜이 보낸 터치만 막으면 손가락의 화면 넘기기는 브라우저가 그대로 처리한다. Safari는 터치의 종류로, 다른 브라우저는 먼저 온 포인터 이벤트로 펜을 알아본다.

## 89단계 백업 합치기의 구조

`mergeWorkspace(이 기기, 백업, 고른 것)`은 저장하지 않고 합친 결과와 차이의 목록을 돌려주는 순수 함수다. 화면은 고를 때마다 이 함수를 다시 불러 한도를 넘는 것까지 미리 보여 준다. 합치기를 누르면 지금 작업을 다시 읽어 같은 함수로 계산하므로, 화면을 열어 둔 사이의 변경도 들어간다.

저장은 복원과 함께 쓰는 `replaceWith`가 맡는다. 합치는 코드는 필요할 때만 불러온다.

## 90단계 화면 설명의 구조

설명은 실제 화면 위에 투명한 대화상자를 덮어 보여 준다. 표시를 단 단추의 자리를 재고, 스크롤로 가려진 부분을 뺀 뒤 순수 함수로 번호와 카드의 자리를 정한다. 패널이 펴지거나 재생이 이어지면 자리가 바뀌므로 열려 있는 동안 다시 잰다. 달라지지 않으면 다시 그리지 않는다.

번호는 구역 밖에 두고 선으로 잇는다. 밖에 자리가 없거나, 선이 길거나, 다른 단추를 지나가면 단추에 바로 붙인다. 카드는 설명하는 단추, 번호와 구역을 차례로 피한다.

## 91단계 창 안쪽 설명의 구조

본 화면과 창은 같은 화면(HelpGuide)과 자리 계산을 쓴다. 창은 구역이 하나뿐인 목록을 넘긴다. 설명 글과 화면은 단추를 처음 누를 때 받는다. 서비스 워커가 미리 저장하므로 인터넷이 없어도 열린다.

접어 둔 details의 안쪽은 브라우저에 따라 자리가 있는 것처럼 보이므로 checkVisibility로 한 번 더 거른다. 이 기능이 없는 브라우저에서는 자리만 보고 판단한다.

## 92단계 오늘의 복습의 구조

틀린 사실은 저마다의 기록에 이미 있으므로 베끼지 않는다. 볼 때마다 네 기록에서 아직 틀린 문제를 찾고, 카드에 적힌 다시 낼 날과 합쳐 목록을 만든다. 문법 기록을 지우거나 오답 노트에서 빼면 카드가 남아 있어도 나오지 않는다.

문제를 푸는 화면은 원래 것을 그대로 쓴다. 문법의 풀이 파일 이름만 `nameOf`로 바꾸어 준다. 창과 문제 내용은 열 때 불러온다.

## 93단계 코드 읽기 시험의 구조

코드 쓰기 시험은 풀이가 파일에 있고, 코드 읽기 시험은 답이 기록 안에 있다. 그래서 기록을 나누고 시계와 문제 화면만 함께 쓴다. 답은 글자를 칠 때마다 세션에 담기므로 앱이 꺼져도 남는다.

끝난 시험의 결과에는 답도 담는다. 한 답은 2,000자, 한 시험은 30문제까지다.

## 94단계 내 문제와 시험의 연결

시험은 문제 번호만 기억하고 내용은 볼 때마다 찾는다. 문제은행은 바뀌지 않지만 내 문제는 지우거나 고칠 수 있다. 그래서 채점할 때 이름, 만든 시각과 주제를 결과에 옮겨 적는다. 치르는 동안에는 고치기와 지우기를 닫아 시험 문제가 바뀌지 않게 한다. 백업 복원으로 문제가 없어질 수는 있어 이때는 빈자리로 채점한다.

## 95단계 찾기의 방법

색인이나 사전을 받지 않고 300개 남짓한 짧은 글을 그때마다 훑는다. 조사와 어미는 끝에서 떼고, 세 글자가 넘으면 앞부분만으로도 견준다. 비슷한 말은 묶음으로 적어 둔다. 이름이 맞으면 높은 점수를, 본문이나 비슷한 말이 맞으면 낮은 점수를 준다.

찾기 창은 누를 때 받는 별도 파일이라 앱의 첫 파일에는 화면을 여는 코드만 들어간다.

## 96단계 따라 하기의 구조

화면을 덮는 층은 누르는 것을 그대로 통과시키고 설명 카드만 눌린다. 가리킬 자리는 사용법과 같은 방법으로 0.25초마다 다시 잰다. 해냈는지는 단추를 눌렀는지가 아니라 앱의 상태로 판단한다. 단축키로 실행해도 넘어간다. 앱이 상태를 갖지 않는 그림 넘기기만 누른 횟수를 센다.

## 97단계 JavaScript 실행기

[분석](../../src/engines/js/modules.ts) → [실행](../../src/engines/js/runner.ts) → [출력 모양](../../src/engines/js/inspect.ts)의 순서다. `acorn`으로 먼저 읽어 문법 오류의 줄과 열을 두 브라우저에서 똑같이 알려 준다. `import`와 `export`는 줄 수를 바꾸지 않고 함수 호출로 바꾼다.

사용자 코드가 돌기 전에 [sandbox](../../src/engines/js/sandbox.ts)가 워커의 전역에서 통신과 저장 기능을 지운다. 허락한 이름만 남기므로 브라우저에 새 기능이 생겨도 저절로 막힌다. 앱이 쓰는 `postMessage`와 입력 통로는 지우기 전에 잡아 둔다.

## 98단계 JavaScript 추적기

브라우저의 JavaScript에는 `sys.settrace` 같은 기능이 없어 코드를 고쳐서 추적한다. `acorn`의 구문 트리에서 자리를 정하고, 줄 수를 바꾸지 않고 글자만 끼워 넣는다. 그래서 줄 번호를 되돌리는 표가 없다.

문장 앞에는 `__cs_l(호출, 번호, 읽는 함수)`가 들어간다. 읽는 함수는 그 자리에서 보이는 변수를 하나씩 돌려준다. 아직 선언하지 않은 변수를 읽으면 오류가 나므로 그 변수만 건너뛴다. 함수의 본문은 `try`로 감싸 반환, 예외와 중단을 놓치지 않는다. 반복문의 머리에는 다음 값으로 넘어가기 직전에 한 번 더 지나게 한다.

열려 있는 호출은 따로 쌓는다. `await`와 `yield`에서 내리고 돌아올 때 다시 올린다. 기다리는 차례가 늘면 출력 순서가 바뀌므로 `Promise`를 더 만들지 않는다.

## 99단계 세 언어의 문제

문제 자료에는 입력 모양 하나와 언어마다 풀이가 있다. 시작 코드와 읽기 규칙은 입력 모양에서 만들고, 예시 풀이는 그 자리에 풀이를 끼워 넣어 완성한다. JavaScript를 더하면서 저장하는 모양은 바꾸지 않았다. 시험의 `language`와 내 문제의 `answers`에 `javascript`가 올 수 있게 되었다.

## 100단계 틀린 풀이의 구조

틀린 코드를 파일로 두지 않고 예시 풀이와 바꿀 곳을 합쳐 만든다. 예시 풀이와 틀린 풀이가 따로 달라질 일이 없고, 고친 뒤에 바뀐 곳을 그대로 견줄 수 있다. 채점, 숨겨진 테스트, 결과 비교와 실행 추적은 문제은행의 것을 쓴다.

## 101단계 AI 문제의 흐름

앱은 요청문을 만들고 답을 검사할 뿐 AI 서비스와 연결하지 않는다. 답은 믿지 않는 입력으로 다룬다. 글에서 짝이 맞는 괄호를 찾아 문제를 꺼내고, 모양을 확인하고, 실행한 결과로 출력을 채운 뒤 내 문제의 저장 규칙을 다시 거친다. 받은 뒤의 풀이, 채점, 복습, 시험과 백업은 82단계의 내 문제와 같다.

## 102단계 CS 이론의 구조

과목 목록은 처음부터 있고 내용은 주제를 열 때 불러온다. 직접 해 보기의 화면도 처음 누를 때 불러온다. 배포할 때는 모두 오프라인 목록에 들어가므로 한 번 설치하면 인터넷 없이 열린다.

내용, 계산과 화면을 나누었다. 계산은 순수 함수라 화면 없이 검사하고, 문제의 답을 확인할 때도 쓴다. 다음 과목은 내용 파일, 계산과 그림만 더하면 된다.

## 103단계 과목이 여럿인 CS 이론

창은 고른 과목 하나를 기억하고 목록과 점수를 그 과목으로 낸다. 실습 화면은 과목마다 파일 하나로 나누어, 연 과목의 것만 불러온다. 설명과 문제는 주제마다 나뉘어 있던 그대로다.

## 104단계 네트워크의 계산

여섯 가지 계산은 순수 함수다. TCP의 장면은 오간 줄의 목록 하나로 그림과 물음을 함께 만들고, 라우팅은 다익스트라 하나로 두 방식의 물음을 만든다. 실제 네트워크에 접속하지 않는다.

## 105단계 서술형과 데이터베이스의 계산

서술형도 다른 문제와 같은 기록을 쓴다. 답을 글과 기준의 번호로 나누어, 채점은 번호만 보고 한다. 그래서 저장 형식과 복습은 바뀌지 않는다.

여섯 가지 계산은 순수 함수이고 데이터베이스 엔진을 쓰지 않는다. 정규화만 걸음마다 여러 열을 고르므로 공통 화면 대신 따로 만든 화면을 쓴다.

## 106단계 손으로 추적하기의 표

실행 추적을 새로 만들지 않고 있는 기록에서 값이 바뀐 줄만 고른다. 언어마다 기록하는 때가 달라도 표의 뜻은 같다. 30문제 가운데 2문제에서만 두 언어의 줄 수가 하나 다르다.

문제의 정답 표를 미리 만들어 넣은 까닭은 엔진 없이도 채점하기 위해서다. 검사에서 60개 코드를 실제로 추적해 넣어 둔 표와 견준다. 화면은 `HandTable` 하나를 문제와 내 코드가 함께 쓴다.

## 107단계 임용 표시의 자료

주제의 내용 파일과 나누어 번호로 잇는다. 과목의 내용을 불러오지 않고도 목록에 표시할 수 있고, 새 학년도의 기출은 이 파일만 고치면 된다.

## 108단계 세 과목의 서술형

화면과 채점은 105단계에서 만든 것을 그대로 쓴다. 문제 파일과 문제 수만 바뀌었다.

## 109단계 운영체제 새 주제의 계산

실습마다 계산을 화면과 나누어 `engine`에 두었다. 걸음은 105단계까지와 같은 `WalkStep`으로 만든다. 세마포어만 사용자가 고른 차례대로 상태를 옮긴다. 새 화면은 운영체제 묶음에 들어가 CS 이론을 열어야 불러온다.

## 110단계 논리회로의 계산

카르노 맵은 네 변수의 모든 묶음을 만들어 더 키울 수 없는 것을 고르고, 어떤 1을 혼자 덮는 것부터 묻는다. 카운터의 식은 상관없는 칸을 빼고 맞는 식 가운데 가장 짧은 것을 고른다.

## 111단계 컴퓨터 구조의 계산

레지스터 전송은 마이크로 연산의 이름 여섯 개로 명령어의 차례를 만들고, 한 연산이 끝난 뒤의 레지스터와 메모리를 걸음마다 적어 둔다. 화면은 그 가운데 하나를 그릴 뿐이다. 겹친 인터럽트는 1ms마다 남은 요청 가운데 가장 급한 것을 고르고 같은 것끼리 이어 붙인다.

## 112단계 네트워크의 계산

CSMA는 단말의 자리와 시각만으로 신호가 닿았는지 정한다. 새 값은 한 단말이 물러나고 다른 단말이 부딪히는 경우만 뽑는다. 레이블 표는 두 길 가운데 하나를 고르고, 가지 않은 길의 줄도 함께 넣어 표를 읽어야 풀리게 했다.

## 113단계 데이터베이스의 계산

ER 모델은 개체 셋, 1:N과 N:M 관계 하나씩, 약한 개체 하나로 짜임이 같고 이름과 다중값 속성만 다르다. `convert`가 표를 만들고 화면과 걸음이 그 결과를 함께 읽는다. 권한은 준 차례가 아니라 주인에게서 이어지는 길이 있는지로 남은 것을 정한다.

## 115단계 학습 화면의 묶음

묶음은 App의 `hub` 상태이고 저장하지 않는다. `배우기`가 아니면 학습 패널에 목록을 `cover`로 넘긴다. 패널은 머리줄과 본문을 숨기고 목록을 보이며 재생을 멈춘다. 문법을 보던 중이면 문법 패널 대신 학습 패널을 그리지만 `rightPanelMode`는 그대로 두어, 돌아오면 문법이 나온다. 대시보드에서 실습을 고르면 `uncover`로 배우기로 돌아간다.

## 116단계 인공지능의 계산

탐색마다 방문 차례를 만드는 함수가 하나씩 있고, 실습의 걸음과 문제의 검사가 함께 쓴다. `guided`는 f를 정하는 방법만 바꿔 A*, 탐욕 최선 우선과 균일 비용을 처리한다. `alphaBeta`는 본 단말과 자른 곳을 차례로 남겨 실습의 물음이 된다. 내용과 화면은 CS 이론을 열 때 받는 별도 묶음이다.

## 117단계 논리와 추론의 계산

식은 작은 나무로 적고 `truth`가 값을, `show`가 글을 만든다. 진리표, 항진식 판정과 검사가 같은 식을 쓴다. 규칙 추론은 `forward`와 `dig`가 같은 규칙을 앞과 뒤에서 훑는다. 되추적은 고를 때마다 한 줄씩 남기고, 그 줄이 실습의 물음 하나가 된다.

## 118단계 기계학습의 계산

`kMeans`는 묶을 때마다 중심과 묶음을 남기고, 실습은 바뀐 점과 옮긴 중심만 묻는다. `train`은 퍼셉트론 학습을 한 자료씩 남기고 네 입력을 잇따라 맞히면 멈춘다. `flow`는 숨은 퍼셉트론 둘과 출력 하나를 차례로 구한다. 화면의 그림은 좌표를 바로 계산해 SVG로 그린다.

## 119단계 통 그림

기수 정렬의 단계는 `values`, `buckets`, `place`, `active`를 담는다. `place`는 지금 보는 자리(1, 10, 100)이고 `active`는 방금 넣은 통이다. `BucketFigure`는 폭 304의 SVG를 화면에 맞추어 줄이므로 폭 320에서도 통 열 개가 모두 보인다. 화면을 읽는 기기를 위해 줄과 통의 내용을 이름으로 적는다.

## 120단계 나무와 거리표 그림

허프만의 단계는 `trees`, `active`, `codes`를 담는다. 잎은 왼쪽부터 고르게 놓고 안쪽 노드는 두 자식의 가운데에 둔다. 모든 쌍 최단 경로의 단계는 `dist`, `via`, `cell`, `changed`를 담는다. 길의 거리는 선을 모두 그린 뒤에 적어 다른 선에 가리지 않는다. 두 그림 모두 폭 304의 SVG이고, 화면을 읽는 기기를 위해 내용을 이름으로 적는다.

효율 분석의 다익스트라 코드에서 길의 값과 힙을 `pyRoads`, `cRoads`로 꺼내 모든 쌍 최단 경로와 함께 쓴다. 출력은 전과 같다.
