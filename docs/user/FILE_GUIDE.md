# 파일별 역할 찾기

저장소 최상단에서 시작합니다. 아래 표의 이름을 누르면 해당 파일을 볼 수 있습니다. 코드를 처음 읽을 때는 [App.tsx](../../src/App.tsx)에서 눈에 보이는 버튼의 처리 함수부터 따라가세요.

## 앱이 열릴 때

| 파일 | 역할 |
|---|---|
| [index.html](../../index.html) | 첫 로딩 화면과 iPad용 메타데이터, 앱을 붙일 자리 |
| [main.tsx](../../src/main.tsx) | 서비스 워커 등록, React 시작, 렌더링 오류 화면 |
| [App.tsx](../../src/App.tsx) | 프로젝트 선택, 편집, 저장, 실행, 복원, 단축키를 연결 |
| [index.css](../../src/index.css) | 색상, 여백, 화면 크기와 터치 입력에 관련된 공통 스타일 |

## 화면에서 찾기

| 화면과 소스 | 맡은 일 |
|---|---|
| [TopBar](../../src/components/TopBar.tsx) · [StatusBar](../../src/components/StatusBar.tsx) | 언어와 실행 명령, 현재 상태 표시 |
| [Sidebar](../../src/components/Sidebar.tsx) | 파일 트리와 프로젝트, 학습 목록 |
| [EditorPane](../../src/components/EditorPane.tsx) · [AccessoryBar](../../src/components/AccessoryBar.tsx) | CodeMirror 편집기와 터치 보조 키 |
| [DiagnosticGuide](../../src/components/DiagnosticGuide.tsx) · [explain](../../src/diagnostics/explain.ts) | 오류·경고의 한국어 안내, 진단 원문과 별도로 확인 순서 표시 |
| [BottomPanel](../../src/components/BottomPanel.tsx) | 표준 입력, 출력, 테스트 사례, 오류와 디버그 정보 |
| [LearningDashboard](../../src/components/LearningDashboard.tsx) · [화면 스타일](../../src/components/learningDashboard.css) · [dashboard](../../src/learning/dashboard.ts) | 최근 학습·완료 주제와 남은 실습 집계, 검색과 이동 |
| [LearningProgressBar](../../src/components/LearningProgressBar.tsx) · [progress](../../src/learning/progress.ts) | 주제별 완료 날짜와 취소, 이어보기·초기화, 저장된 진도 검사 |
| [LearningPanel](../../src/components/LearningPanel.tsx) | 학습 예제와 연습 문제, 주제별 애니메이션 |
| [pythonValues](../../src/engines/pythonValues.ts) · [pythonReferences](../../src/components/pythonReferences.ts) | 리스트·딕셔너리의 기록값 비교, 공유 이름과 실행별 참조 번호 |
| [memorySteps](../../src/components/memorySteps.ts) · [MemoryView](../../src/components/MemoryView.tsx) | 이름과 대상 묶기, 할당과 해제, 메모리 변화 이동 |
| [MemoryLab](../../src/components/MemoryLab.tsx) · [memory](../../src/learning/memory.ts) | 두 언어 비교 실습, 코드와 결과 설명, 빈 파일명 선택 |
| [RecursionPrediction](../../src/components/RecursionPrediction.tsx) · [recursionPrediction](../../src/learning/recursionPrediction.ts) | 팩토리얼의 인자·반환값과 피보나치의 부모·복귀 순번 예측, 실제 호출 ID 대조 |
| [GraphComparisonLab](../../src/components/GraphComparisonLab.tsx) · [graphComparison](../../src/learning/graphComparison.ts) · [graphCode](../../src/learning/graphCode.ts) | DFS·BFS 공통 입력, 단계와 경로 복원, Python·C17 검산 |
| [SortComparisonLab](../../src/components/SortComparisonLab.tsx) · [sortComparison](../../src/learning/sortComparison.ts) · [sortCode](../../src/learning/sortCode.ts) | 여섯 정렬의 연산 비교표, 입력 처리, 두 언어의 코드 생성과 출력 대조 |
| [KnapsackSpaceLab](../../src/components/KnapsackSpaceLab.tsx) · [knapsackSpace](../../src/learning/knapsackSpace.ts) | 배낭 선택 예측, 저장 칸 비교, 내림차순 배열과 2차원 실행 기록 대조 |
| [KnapsackLab](../../src/components/KnapsackLab.tsx) · [knapsack](../../src/learning/knapsack.ts) | 배낭 표와 후보 비교, 조합 복원, 입력별 코드 생성과 실제 실행 대조 |
| [FibUpdateQuiz](../../src/components/FibUpdateQuiz.tsx) · [fibUpdatePrediction](../../src/learning/fibUpdatePrediction.ts) | 반복별 갱신 예측, 세 값 채점과 대입 순서 해설 |
| [FibSpaceView](../../src/components/FibSpaceView.tsx) · [fibSpace](../../src/learning/fibSpace.ts) | 피보나치 전체 표와 직전 두 항의 갱신, 유지한 항의 수와 최종값 비교 |
| [TabulationView](../../src/components/TabulationView.tsx) · [fibTabulation](../../src/learning/fibTabulation.ts) | 상향식 반복문과 메모이제이션의 첫 저장 순서, 표별 계산과 반환값 비교 |
| [FibComparisonLab](../../src/components/FibComparisonLab.tsx) · [fibComparison](../../src/learning/fibComparison.ts) | 두 방식의 호출 수 비교, 복귀별 메모 표와 재사용 출처 확인 |
| [usePracticeCheck](../../src/components/usePracticeCheck.ts) | 메모리·재귀 예측과 두 피보나치 비교 실습의 실행 요청과 중단, 오류, 재시도 처리 |
| [PredictionLab](../../src/components/PredictionLab.tsx) · [prediction](../../src/learning/prediction.ts) | 예측 선택과 결과표, 실행 행 찾기, 값과 참조 대상 대조 |
| [callSteps](../../src/components/callSteps.ts) · [CallStack](../../src/components/CallStack.tsx) | 호출 번호, 진입 인자, 현재 지역 변수와 반환 단계 이동 |
| [recursion](../../src/learning/recursion.ts) | 팩토리얼과 피보나치 입력 검증, 예제 생성 및 학습 모형 |
| [treeSteps](../../src/components/treeSteps.ts) · [TreeDiagram](../../src/components/TreeDiagram.tsx) | 루트와 자식 주소, 값 방문 순서와 탐색 경로를 계산하고 두 화면에서 같은 방식으로 트리 배치 |
| [linearSteps](../../src/components/linearSteps.ts) · [LinearSummary](../../src/components/LinearSummary.tsx) | 스택·큐·덱의 사용 순서, 실제 배열 인덱스, 맨 앞·뒤와 변화 설명 |
| [linkedListSteps](../../src/components/linkedListSteps.ts) · [TraceLinkedList](../../src/components/TraceLinkedList.tsx) | 두 언어의 노드 번호, head와 next·prev, 순환과 분리 판정 및 화면 |
| [graphSteps](../../src/components/graphSteps.ts) · [TraceGraph](../../src/components/TraceGraph.tsx) | Python과 C17의 그래프 연결, 방문 순서와 거리 판정 및 도식 표시 |
| [pythonDictSteps](../../src/components/pythonDictSteps.ts) · [DictionaryView](../../src/components/DictionaryView.tsx) | 딕셔너리의 키별 차이, 삭제 직전 값과 내부 참조 표시 |
| [pythonLists](../../src/engines/pythonLists.ts) · [pythonListSteps](../../src/components/pythonListSteps.ts) | Python 리스트의 원소 추가·삭제, 변경 칸과 공유 행 판정 |
| [arrayPointers](../../src/components/arrayPointers.ts) | 같은 단계의 C17 포인터 주소와 화면에 보이는 배열 원소를 대조 |
| [TraceVisualizer](../../src/components/TraceVisualizer.tsx) | 실제 실행 기록을 단계별로 표시 |
| [복원 미리보기](../../src/components/RestoreDialog.tsx) · [백업 상태 검사](../../src/storage/backupState.ts) | 프로젝트와 파일 찾기, 코드 미리보기, 설정과 세션 검증, 화면 크기 조정 |
| [DialogModal](../../src/components/DialogModal.tsx) · [SettingsModal](../../src/components/SettingsModal.tsx) | 이름 입력과 확인 대화상자, 실행 설정과 백업 |
| [InstallBanner](../../src/components/InstallBanner.tsx) | 홈 화면 추가 안내 |

## 화면 뒤에서 일어나는 일

| 파일 | 읽을 때 주목할 부분 |
|---|---|
| [저장 표시](../../src/components/SaveIndicator.tsx) · [복구 창](../../src/components/SavePanel.tsx) | 경고, 재시도와 사본 미리보기 |
| [저장 상태](../../src/storage/useSaveStatus.ts) · [작업 키](../../src/storage/saveKeys.ts) · [복구 규칙](../../src/storage/recovery.ts) | 파일별 요청과 저장 시각, 복구 지점 검증과 새 이름 |
| [useWorkspace](../../src/storage/useWorkspace.ts) · [useFileSaves](../../src/storage/useFileSaves.ts) | 작업 공간을 열고 저장·복원하는 과정과 파일별 대기 편집 처리 |
| [useExecution](../../src/engines/useExecution.ts) · [projectFiles](../../src/engines/projectFiles.ts) | 실행·추적·채점의 시작과 중단, 오류 경로를 실행 당시 파일에 연결하는 규칙 |
| [useGrading](../../src/grading/useGrading.ts) · [grading](../../src/grading/grading.ts) | 테스트 목록과 결과 관리, 순서대로 실행하고 정답을 판정하는 규칙 |
| [runtimeController](../../src/engines/runtimeController.ts) · [engineManager](../../src/engines/engineManager.ts) | 실행 요청을 관리하는 코드와 설치 파일을 관리하는 코드의 차이 |
| [python.worker](../../src/workers/python.worker.ts) · [c.worker](../../src/workers/c.worker.ts) | 프로그램을 실행하는 언어별 경로 |
| [pythonTracer](../../src/engines/pythonTracer.ts) · [cInstrumenter](../../src/engines/cInstrumenter.ts) | 변수와 함수 상태를 기록하는 두 방식 |
| [diagnostics](../../src/engines/diagnostics.ts) · [formatter](../../src/utils/formatter.ts) | 오류의 파일과 줄 번호를 찾는 기능, 코드 정리 |
| [dataStructures](../../src/learning/dataStructures.ts) · [algorithms](../../src/learning/algorithms.ts) | 설명과 예제 코드, 연습 문제 |
| [학습 목록](../../src/learning/index.ts) · [generators](../../src/learning/generators.ts) | 주제를 모으고 입력에 맞는 단계를 생성 |
| [defaults](../../src/storage/defaults.ts) · [db](../../src/storage/db.ts) · [backup](../../src/storage/backup.ts) | 첫 실행 예제, 기기 내 저장, ZIP 내보내기와 불러오기 |
| [ide](../../src/types/ide.ts) · [trace](../../src/types/trace.ts) · [learning](../../src/types/learning.ts) | 프로젝트, 실행 기록, 학습 단계의 데이터 모양을 정의 |
| [pwa](../../src/utils/pwa.ts) · [sw.js](../../public/sw.js) | 앱 표시 환경과 업데이트, 오프라인 요청 처리 |

## 설치와 배포에 쓰는 파일

[package.json](../../package.json)은 명령과 의존성 목록, [package-lock.json](../../package-lock.json)은 설치할 정확한 버전 기록입니다. [Vite 설정](../../vite.config.ts)은 배포용 파일 생성, [Vitest 설정](../../vitest.config.ts)은 [테스트](../developer/TESTING.md) 실행을 담당합니다. 세 tsconfig 파일은 TypeScript 검사 범위를 정합니다.

[앱 매니페스트](../../public/manifest.webmanifest)는 설치 이름과 아이콘을 지정합니다. [아이콘 생성기](../../scripts/generate-icons.mjs)는 public/icons를 만들고, [엔진 복사 스크립트](../../scripts/copy-engines.mjs)는 실행 파일과 엔진 목록을 만듭니다. [GitHub Actions](../../.github/workflows/deploy.yml)가 현재 배포 경로입니다. [Netlify 설정](../../netlify.toml)도 있지만 현재 앱의 주소는 GitHub Pages입니다.

**찾기 예시** · 복원 버튼의 글자는 SettingsModal, ZIP 읽기는 backup.ts, 사용자 확인은 App.tsx, 복원 결과별 안내는 useWorkspace.ts, 저장 성공 여부는 db.ts를 봅니다.

[오프라인 목록 생성](../../scripts/build-offline.mjs)은 빌드 산출물의 해시와 엔진 정보를 서비스 워커에 넣습니다. [오프라인 검사](../../scripts/check-offline.mjs)는 임시 캐시 응답을 검증하고, [엔진 측정](../../scripts/measure-engines.mjs)은 실제 실행과 추적 시간을 기록합니다.

## 학습 화면 조작을 바꾸려면

- [학습 패널](../../src/components/LearningPanel.tsx)에서 구역 이동과 입력 적용, [재생 제어](../../src/components/LearningPlayback.tsx)에서 단계 버튼과 키보드 조작을 처리합니다.
- [학습 화면 스타일](../../src/components/learningPanel.css)은 패널 폭과 테마에 맞춰 배치를 조정합니다. [조작 테스트](../../tests/learning-controls.test.ts)에서 28개 주제의 동작을 확인할 수 있습니다.

## 실행 준비와 백업을 검사하려면

[통합 테스트](../../tests/workflow.test.ts)는 편집기에서 입력한 코드가 저장과 복원을 거친 뒤 같은 방식으로 실행되는지 검사합니다. [측정 스크립트](../../scripts/measure-project.ts)는 임시 파일을 만들어 실행 준비와 단일 프로젝트 ZIP 생성에 걸리는 시간을 잽니다. [실행 방법](../developer/TESTING.md)

## 1차 완료본에서 경로와 문서를 확인하려면

[프로젝트 경로](../../src/storage/projectPaths.ts)는 파일의 부모 폴더를 따라가 전체 경로를 구하고 잘못된 이동을 제한합니다. [경로 테스트](../../tests/deep-paths.test.ts)는 깊은 두 폴더의 동명 파일을 구별합니다. [문서 확인](../../scripts/check-docs.mjs)은 안내에 포함된 상대 링크와 테스트 목록을 대조합니다.

## 오답 노트를 살펴보려면

[문제 구분과 검증](../../src/learning/review.ts)에서 저장 범위와 같은 문제의 기준을 확인할 수 있습니다. [기록 전달](../../src/components/useNotebook.ts)은 채점한 답을 세션에 연결하고 [오답 노트 화면](../../src/components/ReviewNotebook.tsx)은 원래 예측 연습을 다시 엽니다. [저장과 복원](../developer/STORAGE.md)에 이전 백업 처리 방법을 정리했습니다.

[추천 기준](../../src/learning/reviewPlan.ts)은 같은 개념을 놓친 문제가 몇 개인지 셉니다. [추천 화면](../../src/components/ReviewPlan.tsx)에서 이유와 힌트를 보여 주고 기존 오답 노트의 다시 풀기로 연결합니다.

## 학습 목표와 일별 기록

[날짜와 집계](../../src/learning/daily.ts)는 하루에 무엇을 세는지 정하고 [일별 화면](../../src/components/DailyStudy.tsx)은 오늘의 목표와 7일 막대, 날짜별 활동을 보여 줍니다. [저장과 복원](../developer/STORAGE.md)에서 이전 ZIP을 읽는 방법도 확인할 수 있습니다.

## 난이도별 문제은행

[문제 자료](../../src/learning/problemBank.ts)에 자체 문제와 검색 조건이 있습니다. [목록과 상세](../../src/components/ProblemBank.tsx)는 예시 입력 복사와 관련 학습을, [스타일](../../src/components/problemBank.css)은 화면 너비에 따른 배치를 담당합니다. [예시 검산](../../tests/problem-bank.test.ts)에서 문항별 예상 출력을 확인합니다.
