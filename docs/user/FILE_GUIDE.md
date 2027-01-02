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
| [Sidebar](../../src/components/Sidebar.tsx) | 폴더와 파일, 학습 목록 |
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

## 두 언어의 문제 풀이

[풀이 자료](../../src/learning/problemSolve.ts)는 문제별 시작 코드와 입출력 규칙을 만들고 파일 이름에서 문제를 찾습니다. [풀이 시작](../../src/components/ProblemSolve.tsx)은 언어를 고르는 화면, [예시 채점 화면](../../src/components/SolutionSamples.tsx)은 하단에 나오는 판정입니다. [예시 판정 관리](../../src/grading/useSampleGrading.ts)는 내 테스트 케이스와 섞이지 않게 결과를 따로 둡니다. [두 언어 검산](../../tests/problem-solve.test.ts)과 [화면 검사](../../tests/problem-solve-ui.test.ts)에서 동작을 확인합니다.

## 숨겨진 테스트

[숨겨진 자료](../../src/learning/hiddenCases.ts)에 문제별 조건과 입력, 기대 출력이 있습니다. [자료 검산](../../tests/hidden-cases.test.ts)은 두 언어 답안과 지문의 제약, 예시만 맞춘 오답을 확인하고 [화면 검사](../../tests/hidden-cases-ui.test.ts)는 입력이 화면과 백업에 나오지 않는지 확인합니다.

## 힌트와 해설

[힌트 자료](../../src/learning/problemHints.ts)에 문제별 힌트와 해설, 놓친 조건의 도움말이 있습니다. [힌트 화면](../../src/components/ProblemHints.tsx)은 하나씩 여는 버튼을 담당합니다. [내용 검사](../../tests/problem-hints.test.ts)와 [화면 검사](../../tests/problem-hints-ui.test.ts)에서 빠진 조건이 없는지, 기록이 바뀌지 않는지 확인합니다.

## 예시 풀이와 비교

[예시 풀이](../../src/learning/modelAnswers.ts)에 두 언어의 코드가 있고 [입력 자료](../../src/learning/problemInputs.ts)가 비교할 입력을 확인하거나 만듭니다. [비교 실행](../../src/grading/useAnswerCompare.ts)은 두 풀이를 차례로 실행하고 [차이 찾기](../../src/grading/compare.ts)는 처음 다른 값을 고릅니다. [비교 화면](../../src/components/AnswerCompare.tsx)에서 결과를 보여 줍니다. [검산](../../tests/model-answers.test.ts)과 [화면 검사](../../tests/answer-compare-ui.test.ts)도 참고하세요.

## 중단점

[편집기 표시](../../src/components/editorStops.ts)가 줄 번호 옆의 점과 줄 이동을 맡습니다. [중단점 목록과 호출 스택](../../src/components/BreakpointBar.tsx)은 실행 결과를 보여 줍니다. [문장 구분](../../src/engines/breakpoints.ts)은 C17 코드에서 멈출 수 있는 줄을 찾습니다. [엔진 검사](../../tests/breakpoints.test.ts)와 [화면 검사](../../tests/breakpoints-ui.test.ts)도 참고하세요.

## 변수 집중 관찰

[변화 찾기](../../src/components/variableWatch.ts)가 추적 기록에서 고른 변수의 처음 값과 바뀐 때, 바꾼 줄을 구합니다. [관찰 화면](../../src/components/WatchPanel.tsx)은 변수를 고르고 목록을 보여 줍니다. [변화 검사](../../tests/variable-watch.test.ts)와 [화면 검사](../../tests/variable-watch-ui.test.ts)도 참고하세요.

## 조건부 중단점

[조건 해석](../../src/engines/breakCondition.ts)이 적은 식을 확인하고 두 언어에서 계산할 식으로 바꿉니다. 조건 입력칸은 [중단점 목록](../../src/components/BreakpointBar.tsx)에 있습니다. [조건 검사](../../tests/break-conditions.test.ts)와 [화면 검사](../../tests/break-conditions-ui.test.ts)도 참고하세요.

## 실행 기록 검색과 비교

[기록 계산](../../src/components/recordSearch.ts)이 받은 추적 기록에서 조건에 맞는 단계를 찾고 두 단계의 차이를 구합니다. [찾기 화면](../../src/components/RecordPanel.tsx)이 결과를 보여 주며, [단계 목록](../../src/components/StepRows.tsx)은 변수 집중 관찰과 함께 씁니다. [검색 검사](../../tests/record-search.test.ts)와 [화면 검사](../../tests/record-search-ui.test.ts)도 참고하세요.

## 수정 전후 비교

[전후 비교 계산](../../src/components/runDiff.ts)이 두 코드의 줄과 두 실행의 단계를 짝지어 달라진 곳을 찾습니다. [비교 화면](../../src/components/VersusPanel.tsx)이 결과를 보여 줍니다. [비교 검사](../../tests/run-diff.test.ts)와 [화면 검사](../../tests/run-diff-ui.test.ts)도 참고하세요.

## 심화 실습

[실습의 모양](../../src/learning/labs/types.ts)을 정한 파일과 [연결 목록](../../src/learning/labs/index.ts)이 있고, [해시 충돌](../../src/learning/labs/hash.ts)처럼 실습마다 파일이 하나입니다. [실습 화면](../../src/components/DeepLabPanel.tsx)과 [그림](../../src/components/LabFigure.tsx)은 함께 씁니다. [해시 검사](../../tests/hash-lab.test.ts)와 [화면 검사](../../tests/deep-lab-ui.test.ts)도 참고하세요.

**힙과 우선순위 큐**는 [heap.ts](../../src/learning/labs/heap.ts)와 [검사](../../tests/heap-lab.test.ts)에 있습니다.

**AVL 트리**는 [avl.ts](../../src/learning/labs/avl.ts)와 [검사](../../tests/avl-lab.test.ts)에 있습니다.

**최소 신장 트리와 유니온 파인드**는 [mst.ts](../../src/learning/labs/mst.ts)와 [검사](../../tests/mst-lab.test.ts)에 있습니다.

**고급 동적 계획법**은 [행렬 곱셈 순서](../../src/learning/labs/matrix.ts), [최장 증가 부분 수열](../../src/learning/labs/lis.ts), [최장 공통 부분 수열](../../src/learning/labs/lcs.ts)과 [검사](../../tests/dp-labs.test.ts)에 있습니다.

## 실행 중 입력

[워커가 기다리는 통로](../../src/engines/inputChannel.ts), 답을 전달하는 [서비스 워커](../../public/sw.js), [입력 화면](../../src/components/LiveInput.tsx)으로 나뉩니다. [엔진 검사](../../tests/live-input.test.ts)와 [화면 검사](../../tests/live-input-ui.test.ts)가 있습니다.

## 문법

[주제 목록](../../src/learning/grammar/topics.ts), 주제별 내용인 [Python 변수와 자료형](../../src/learning/grammar/python/variables.ts)과 [C17 변수와 자료형](../../src/learning/grammar/c/variables.ts), [기록](../../src/learning/grammar/records.ts), [판정](../../src/learning/grammar/check.ts)으로 나뉩니다. 화면은 [목록과 설명](../../src/components/GrammarPanel.tsx), [문제](../../src/components/GrammarQuestion.tsx)입니다.

[Python 입력과 출력](../../src/learning/grammar/python/inputOutput.ts)과 [Python 연산자](../../src/learning/grammar/python/operators.ts)의 설명과 문제가 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-answers.test.ts), [입력이 있는 문제의 화면 검사](../../tests/grammar-input-ui.test.ts)도 있습니다.

[Python 조건문](../../src/learning/grammar/python/conditions.ts), [반복문](../../src/learning/grammar/python/loops.ts), [문자열](../../src/learning/grammar/python/strings.ts)이 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-python-flow.test.ts)가 있습니다.

[Python 리스트와 튜플](../../src/learning/grammar/python/lists.ts), [딕셔너리와 집합](../../src/learning/grammar/python/dicts.ts), [함수와 변수의 범위](../../src/learning/grammar/python/functions.ts)가 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-python-data.test.ts)가 있습니다.

[Python 컴프리헨션](../../src/learning/grammar/python/comprehensions.ts), [예외 처리](../../src/learning/grammar/python/exceptions.ts), [클래스](../../src/learning/grammar/python/classes.ts)가 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-python-classes.test.ts)가 있습니다.

[C17 printf와 scanf](../../src/learning/grammar/c/inputOutput.ts), [연산자와 형 변환](../../src/learning/grammar/c/operators.ts)과 [C 코드 틀](../../src/learning/grammar/c/program.ts)이 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-c-basics.test.ts)가 있습니다.

[C17 조건문](../../src/learning/grammar/c/conditions.ts), [반복문](../../src/learning/grammar/c/loops.ts), [함수](../../src/learning/grammar/c/functions.ts)가 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-c-flow.test.ts)가 있습니다.

[C17 배열](../../src/learning/grammar/c/arrays.ts), [문자열](../../src/learning/grammar/c/strings.ts), [포인터](../../src/learning/grammar/c/pointers.ts)가 더해졌습니다. [다른 풀이와 흔한 오답 검사](../../tests/grammar-c-memory.test.ts)가 있습니다.

[cSources.ts](../../src/engines/cSources.ts)가 함께 컴파일할 C 파일을 고릅니다. 검사는 [c-linking](../../tests/c-linking.test.ts)과 [c-linking-ui](../../tests/c-linking-ui.test.ts)에 있습니다.

[구조체](../../src/learning/grammar/c/structs.ts), [동적 메모리](../../src/learning/grammar/c/memory.ts), [헤더와 파일 나누기](../../src/learning/grammar/c/headers.ts)와 여러 파일로 된 코드를 다루는 [listing.ts](../../src/learning/grammar/listing.ts)가 더해졌습니다. 검사는 [grammar-c-files](../../tests/grammar-c-files.test.ts)와 [grammar-files-ui](../../tests/grammar-files-ui.test.ts)에 있습니다.

[guides](../../src/learning/guides/index.ts)에 주제별 쉬운 설명이, [ConceptGuide.tsx](../../src/components/ConceptGuide.tsx)에 화면이 있습니다. 검사는 [concept-guides](../../tests/concept-guides.test.ts)와 [concept-guide-ui](../../tests/concept-guide-ui.test.ts)에 있습니다.

알고리즘 15개 주제의 설명은 [guides](../../src/learning/guides/index.ts)에, 횟수 검사는 [concept-guide-algorithms](../../tests/concept-guide-algorithms.test.ts)에 있습니다.

주제별 문제는 [topicProblems](../../src/learning/topicProblems/index.ts)에 주제마다 파일 하나로 있습니다. 검사는 [topic-problems](../../tests/topic-problems.test.ts)와 [topic-problems-ui](../../tests/topic-problems-ui.test.ts)에 있습니다.

[efficiency](../../src/learning/efficiency/index.ts)에 알고리즘 주제별 횟수 자료와 프로그램이, [EfficiencyLab.tsx](../../src/components/EfficiencyLab.tsx)에 화면이 있습니다. 검사는 [efficiency](../../tests/efficiency.test.ts)와 [efficiency-ui](../../tests/efficiency-ui.test.ts)에 있습니다.

[exam](../../src/learning/exam/records.ts)에 모의시험의 기록과 규칙이, [ExamDialog.tsx](../../src/components/ExamDialog.tsx)에 화면이 있습니다. 검사는 [exam](../../tests/exam.test.ts)과 [exam-ui](../../tests/exam-ui.test.ts)에 있습니다.

[own](../../src/learning/own/records.ts)에 내 문제의 기록, 파일 검사와 풀이 확인이, [OwnDialog.tsx](../../src/components/OwnDialog.tsx)와 [OwnEditor.tsx](../../src/components/OwnEditor.tsx)에 화면이 있습니다. 검사는 [own-problems](../../tests/own-problems.test.ts)와 [own-problems-ui](../../tests/own-problems-ui.test.ts)에 있습니다.

[packages](../../src/engines/packages/catalog.ts)에 패키지 목록, 받기와 불러오기가, [PackageDialog.tsx](../../src/components/PackageDialog.tsx)와 [Figures.tsx](../../src/components/Figures.tsx)에 화면이 있습니다. 목록은 [update-packages.mjs](../../scripts/update-packages.mjs)로 다시 만듭니다. 검사는 [packages](../../tests/packages.test.ts)와 [packages-ui](../../tests/packages-ui.test.ts)에 있습니다.

[history](../../src/storage/history/records.ts)에 변경 이력의 기록과 줄 견주기가, [useHistory.ts](../../src/storage/useHistory.ts)에 저절로 남기는 규칙이, [HistoryDialog.tsx](../../src/components/HistoryDialog.tsx)에 화면이 있습니다. 검사는 [history](../../tests/history.test.ts)와 [history-ui](../../tests/history-ui.test.ts)에 있습니다.

[textbook](../../src/textbook/records.ts)에 교재의 기록, 화면 조각, 장면 담기와 HTML 내보내기가, [BookDialog.tsx](../../src/components/BookDialog.tsx)와 [BookPage.tsx](../../src/components/BookPage.tsx)에 화면이 있습니다. 검사는 [textbook](../../tests/textbook.test.ts)과 [textbook-ui](../../tests/textbook-ui.test.ts)에 있습니다.

[sql](../../src/sql/runner.ts)에 실행, 과정 나누기, 채점, 실습 자료와 문제가, [SqlDialog.tsx](../../src/components/SqlDialog.tsx), [SqlStudy.tsx](../../src/components/SqlStudy.tsx)와 [SqlViews.tsx](../../src/components/SqlViews.tsx)에 화면이 있습니다. 검사는 [sql](../../tests/sql.test.ts)과 [sql-ui](../../tests/sql-ui.test.ts)에 있습니다.

[ink](../../src/textbook/ink.ts)에 필기의 형식과 지우개가, [lesson](../../src/textbook/lesson.ts)에 학습 화면을 담는 방법이, [InkBoard.tsx](../../src/components/InkBoard.tsx)에 필기 화면이 있습니다. 검사는 [ink](../../tests/ink.test.ts)와 [ink-ui](../../tests/ink-ui.test.ts)에 있습니다.

[backups](../../tests/fixtures/backups)에 배포했던 앱에서 내려받은 백업 여섯 개가 있습니다. 검사는 [compat](../../tests/compat.test.ts)과 [ink-fit](../../tests/ink-fit.test.ts)에 있습니다. 실제 기기에서 볼 항목은 [iPad 확인표](IPAD_CHECK.md)에 있습니다.

합치는 규칙은 [files](../../src/storage/merge/files.ts), [records](../../src/storage/merge/records.ts), [plan](../../src/storage/merge/plan.ts)에 있습니다. 화면은 [MergeDialog](../../src/components/MergeDialog.tsx)이고, 달라진 줄은 변경 이력과 함께 쓰는 [LineDiff](../../src/components/LineDiff.tsx)가 그립니다. 검사는 [merge](../../tests/merge.test.ts)와 [merge-ui](../../tests/merge-ui.test.ts)에 있습니다.

화면 설명의 글은 [topics](../../src/help/topics.ts)에 모여 있습니다. 번호의 자리는 [place](../../src/help/place.ts), 화면은 [HelpGuide](../../src/components/HelpGuide.tsx)가 맡습니다. 검사는 [help](../../tests/help.test.ts)와 [help-ui](../../tests/help-ui.test.ts)에 있습니다.

따로 열리는 창의 설명은 [windows](../../src/help/windows.ts)에 있습니다. 머리말의 단추는 [HelpButton](../../src/components/HelpButton.tsx), 창 위에 설명을 띄우는 일은 [WindowHelp](../../src/components/WindowHelp.tsx)가 맡습니다. 검사는 [help-windows](../../tests/help-windows.test.ts)와 [help-windows-ui](../../tests/help-windows-ui.test.ts)에 있습니다.

복습할 날의 규칙은 [today](../../src/learning/today.ts), 앱과 잇는 부분은 [useToday](../../src/components/useToday.ts), 창은 [TodayDialog](../../src/components/TodayDialog.tsx)에 있습니다. 검사는 [today](../../tests/today.test.ts), [today-storage](../../tests/today-storage.test.ts)와 [today-ui](../../tests/today-ui.test.ts)에 있습니다.

코드 읽기 시험의 규칙은 [reading](../../src/learning/reading/records.ts), 앱과 잇는 부분은 [useReading](../../src/components/useReading.ts), 창은 [ReadingDialog](../../src/components/ReadingDialog.tsx)에 있습니다. 검사는 [reading](../../tests/reading.test.ts)과 [reading-ui](../../tests/reading-ui.test.ts)에 있습니다.

내 문제를 시험에 내는 규칙은 [exam](../../src/learning/exam/records.ts) 폴더에 있습니다. 검사는 [own-exam](../../tests/own-exam.test.ts)과 [own-exam-ui](../../tests/own-exam-ui.test.ts)에 있습니다.

사용법 찾기의 내용과 규칙은 [find](../../src/help/find.ts), 창은 [HelpFinder](../../src/components/HelpFinder.tsx)에 있습니다. 검사는 [find](../../tests/find.test.ts)와 [find-ui](../../tests/find-ui.test.ts)에 있습니다.

따라 하기의 순서는 [tours](../../src/help/tours.ts), 화면은 [TourGuide](../../src/components/TourGuide.tsx)에 있습니다. 검사는 [tour](../../tests/tour.test.ts)와 [tour-ui](../../tests/tour-ui.test.ts)에 있습니다.

JavaScript 실행은 [js](../../src/engines/js/runner.ts) 폴더와 [javascript.worker](../../src/workers/javascript.worker.ts)에 있습니다. 검사는 [js-inspect](../../tests/js-inspect.test.ts), [js-runner](../../tests/js-runner.test.ts)와 [js-app](../../tests/js-app.test.ts)에 있습니다.

JavaScript 추적은 [instrument](../../src/engines/js/instrument.ts), [tracer](../../src/engines/js/tracer.ts), [values](../../src/engines/js/values.ts)와 [trace](../../src/engines/js/trace.ts)에 있습니다. 검사는 [js-trace](../../tests/js-trace.test.ts)와 [js-trace-view](../../tests/js-trace-view.test.ts)에 있습니다.

JavaScript 예시 풀이는 [modelAnswers](../../src/learning/modelAnswers.ts)와 [topicProblems](../../src/learning/topicProblems/index.ts)의 `js`에, 함께 쓰는 조각은 [jsParts](../../src/learning/jsParts.ts)에 있습니다. 검사는 [js-problems](../../tests/js-problems.test.ts)와 [js-problems-ui](../../tests/js-problems-ui.test.ts)에 있습니다.

틀린 풀이 고치기의 자료와 규칙은 [fix](../../src/learning/fix/exercises.ts), 목록은 [FixDialog](../../src/components/FixDialog.tsx), 테스트 케이스 탭의 안내는 [FixGuide](../../src/components/FixGuide.tsx)에 있습니다. 검사는 [fix-exercises](../../tests/fix-exercises.test.ts), [fix-records](../../tests/fix-records.test.ts)와 [fix-ui](../../tests/fix-ui.test.ts)에 있습니다.

AI에게 문제 받기의 요청문, 읽기와 검사는 [ask](../../src/learning/ask/request.ts) 폴더, 창은 [AskDialog](../../src/components/AskDialog.tsx)에 있습니다. 검사는 [ask](../../tests/ask.test.ts)와 [ask-ui](../../tests/ask-ui.test.ts)에 있습니다.

CS 이론의 과목 목록, 내용, 채점과 계산은 [cs](../../src/learning/cs/subjects.ts) 폴더, 창은 [CsDialog](../../src/components/CsDialog.tsx), 문제는 [CsQuestion](../../src/components/CsQuestion.tsx), 직접 해 보기는 [CsSims](../../src/components/CsSims.tsx)에 있습니다. 검사는 [cs-content](../../tests/cs-content.test.ts), [cs-engine](../../tests/cs-engine.test.ts)과 [cs-ui](../../tests/cs-ui.test.ts)에 있습니다.

컴퓨터 구조의 내용과 계산은 [arch](../../src/learning/cs/arch/bits.ts) 폴더, 직접 해 보기는 [CsArch](../../src/components/CsArch.tsx)에 있습니다. 검사는 [cs-arch](../../tests/cs-arch.test.ts)와 [cs-subjects-ui](../../tests/cs-subjects-ui.test.ts)에 있습니다.

네트워크의 내용과 계산은 [net](../../src/learning/cs/net/layers.ts) 폴더, 직접 해 보기는 [CsNet](../../src/components/CsNet.tsx)에 있습니다. 검사는 [cs-net](../../tests/cs-net.test.ts)에 있습니다.

데이터베이스의 내용과 계산은 [data](../../src/learning/cs/data/keys.ts) 폴더, 직접 해 보기는 [CsData](../../src/components/CsData.tsx), 서술형 화면은 [CsQuestion](../../src/components/CsQuestion.tsx)에 있습니다. 검사는 [cs-data](../../tests/cs-data.test.ts)와 [cs-essay-ui](../../tests/cs-essay-ui.test.ts)에 있습니다.

손으로 추적하기의 표와 채점은 [sheet](../../src/learning/hand/sheet.ts), 문제는 [exercises](../../src/learning/hand/exercises.ts), 창은 [HandDialog](../../src/components/HandDialog.tsx), 표를 적는 화면은 [HandTable](../../src/components/HandTable.tsx)에 있습니다. 검사는 [hand-exercises](../../tests/hand-exercises.test.ts), [hand-records](../../tests/hand-records.test.ts)와 [hand-ui](../../tests/hand-ui.test.ts)에 있습니다.

임용 표시의 자료는 [examScope](../../src/learning/examScope.ts), 화면은 [ExamScope](../../src/components/ExamScope.tsx)에 있습니다. 검사는 [exam-scope](../../tests/exam-scope.test.ts)와 [exam-scope-ui](../../tests/exam-scope-ui.test.ts)에 있습니다.

세 과목의 서술형은 [os](../../src/learning/cs/os), [arch](../../src/learning/cs/arch)와 [net](../../src/learning/cs/net) 폴더의 주제 파일마다 마지막에 있습니다. 검사는 [cs-essays](../../tests/cs-essays.test.ts)에 있습니다.

운영체제 새 주제의 계산은 [engine](../../src/learning/cs/os/engine) 폴더의 `family`, `feedback`, `deadline`, `semaphore`, `segments`, `twolevel`, `resident`, `storage`에 있고, 화면은 [CsOsMore](../../src/components/CsOsMore.tsx)입니다. 검사는 [cs-os-more](../../tests/cs-os-more.test.ts)와 [cs-os-more-ui](../../tests/cs-os-more-ui.test.ts)에 있습니다.

논리회로의 내용은 [arch](../../src/learning/cs/arch) 폴더의 `codes`, `gates`, `sequence`이고, 화면은 [CsLogic](../../src/components/CsLogic.tsx)입니다. 검사는 [cs-logic](../../tests/cs-logic.test.ts)과 [cs-logic-ui](../../tests/cs-logic-ui.test.ts)에 있습니다.

새 내용은 [arch](../../src/learning/cs/arch) 폴더의 `instruction`, `control`, `device`이고, 화면은 [CsMachine](../../src/components/CsMachine.tsx)과 [CsGantt](../../src/components/CsGantt.tsx)입니다. 검사는 [cs-machine](../../tests/cs-machine.test.ts)과 [cs-machine-ui](../../tests/cs-machine-ui.test.ts)에 있습니다.

새 내용은 [net](../../src/learning/cs/net) 폴더의 `signal`, `link`, `address`, `secure`이고, 화면은 [CsNetMore](../../src/components/CsNetMore.tsx)입니다. 검사는 [cs-net-more](../../tests/cs-net-more.test.ts)와 [cs-net-more-ui](../../tests/cs-net-more-ui.test.ts)에 있습니다.

새 내용은 [data](../../src/learning/cs/data) 폴더의 `design`, `language`이고, 화면은 [CsDesign](../../src/components/CsDesign.tsx)입니다. 검사는 [cs-design](../../tests/cs-design.test.ts)과 [cs-design-ui](../../tests/cs-design-ui.test.ts)에 있습니다.

왼쪽의 학습 목록은 [SidebarLearning](../../src/components/SidebarLearning.tsx)입니다. 검사는 [sidebar-learning-ui](../../tests/sidebar-learning-ui.test.ts)에 있습니다.

세 묶음의 내용은 [hub](../../src/learning/hub.ts), 화면은 [StudyHub](../../src/components/StudyHub.tsx)입니다. 검사는 [study-hub-ui](../../tests/study-hub-ui.test.ts)에 있고, 여러 검사가 함께 쓰는 도구는 [hub-tools](../../tests/hub-tools.ts)입니다.

인공지능의 설명과 문제는 [agent](../../src/learning/cs/ai/agent.ts), [blind](../../src/learning/cs/ai/blind.ts), [informed](../../src/learning/cs/ai/informed.ts), [game](../../src/learning/cs/ai/game.ts)입니다. 실습 화면은 [CsAi](../../src/components/CsAi.tsx), 검사는 [cs-ai](../../tests/cs-ai.test.ts)와 [cs-ai-ui](../../tests/cs-ai-ui.test.ts)입니다.

인공지능 논리와 추론의 설명과 문제는 [constraint](../../src/learning/cs/ai/constraint.ts), [logic](../../src/learning/cs/ai/logic.ts), [predicate](../../src/learning/cs/ai/predicate.ts)입니다. 실습 화면은 [CsAiLogic](../../src/components/CsAiLogic.tsx), 검사는 [cs-ai-logic](../../tests/cs-ai-logic.test.ts)와 [cs-ai-logic-ui](../../tests/cs-ai-logic-ui.test.ts)입니다.

기계학습의 설명과 문제는 [kinds](../../src/learning/cs/ai/kinds.ts), [group](../../src/learning/cs/ai/group.ts), [neuron](../../src/learning/cs/ai/neuron.ts)입니다. 실습 화면은 [CsAiLearn](../../src/components/CsAiLearn.tsx), 검사는 [cs-ai-learn](../../tests/cs-ai-learn.test.ts)와 [cs-ai-learn-ui](../../tests/cs-ai-learn-ui.test.ts)입니다.

셸 정렬과 기수 정렬의 설명은 [shellSort](../../src/learning/guides/shellSort.ts)와 [radixSort](../../src/learning/guides/radixSort.ts), 단계는 [moreSorts](../../src/learning/moreSorts.ts), 검사는 [more-sorts](../../tests/more-sorts.test.ts)입니다.

모든 쌍 최단 경로와 허프만 코드의 설명은 [allPairs](../../src/learning/guides/allPairs.ts)와 [huffman](../../src/learning/guides/huffman.ts), 단계는 [moreDesigns](../../src/learning/moreDesigns.ts), 그림은 [DesignFigures](../../src/components/DesignFigures.tsx), 검사는 [more-designs](../../tests/more-designs.test.ts)입니다.

비트 연산자와 파일 입출력의 설명과 문제는 [bits](../../src/learning/grammar/c/bits.ts)와 [files](../../src/learning/grammar/c/files.ts), 검사는 [grammar-c-more](../../tests/grammar-c-more.test.ts)입니다.

연결 리스트 응용과 한정 분기의 설명은 [listApplication](../../src/learning/guides/listApplication.ts)과 [branchBound](../../src/learning/guides/branchBound.ts), 단계는 [polynomial](../../src/learning/polynomial.ts)과 [branchBound](../../src/learning/branchBound.ts), 그림은 [DesignFigures](../../src/components/DesignFigures.tsx), 검사는 [last-topics](../../tests/last-topics.test.ts)입니다.

임용 표시의 자료는 [examScope](../../src/learning/examScope.ts), 과목별 표는 [임용 범위](../developer/EXAM_SCOPE.md)입니다.

2027학년도에서 드러난 빈칸의 답은 [exam-gaps](../../tests/exam-gaps.test.ts)에서 다시 계산합니다. 차분 맨체스터의 전압은 [signal](../../src/learning/cs/net/engine/signal.ts)의 `turns`에 있습니다.

중요도는 [examScope](../../src/learning/examScope.ts), 표시는 [ExamScope](../../src/components/ExamScope.tsx)입니다. 소프트웨어공학의 설명과 문제는 `src/learning/cs/se/`, 직접 해 보기는 [CsSoftware](../../src/components/CsSoftware.tsx), 검사는 [cs-software](../../tests/cs-software.test.ts)와 [exam-weight](../../tests/exam-weight.test.ts)입니다.

문법의 기출과 중요도는 [examScope](../../src/learning/examScope.ts)의 PY와 C로 시작하는 줄입니다. 소프트웨어공학의 새 실습은 [people](../../src/learning/cs/se/engine/people.ts)과 [CsSoftwareMore](../../src/components/CsSoftwareMore.tsx), 검사는 [cs-software-more](../../tests/cs-software-more.test.ts)와 [grammar-scope-ui](../../tests/grammar-scope-ui.test.ts)입니다.

이산구조의 설명과 문제는 [set](../../src/learning/cs/dm/set.ts), [proof](../../src/learning/cs/dm/proof.ts), [induct](../../src/learning/cs/dm/induct.ts), [relate](../../src/learning/cs/dm/relate.ts), [order](../../src/learning/cs/dm/order.ts), [euler](../../src/learning/cs/dm/euler.ts), [plane](../../src/learning/cs/dm/plane.ts), [tree](../../src/learning/cs/dm/tree.ts)입니다. 화면은 [CsDiscrete](../../src/components/CsDiscrete.tsx), 검사는 [cs-discrete](../../tests/cs-discrete.test.ts)와 [cs-discrete-ui](../../tests/cs-discrete-ui.test.ts)입니다.

정보통신윤리의 설명과 문제는 [society](../../src/learning/cs/ethics/society.ts), [copyright](../../src/learning/cs/ethics/copyright.ts), [license](../../src/learning/cs/ethics/license.ts), [privacy](../../src/learning/cs/ethics/privacy.ts), [malware](../../src/learning/cs/ethics/malware.ts), [cyber](../../src/learning/cs/ethics/cyber.ts), [machine](../../src/learning/cs/ethics/machine.ts)입니다. 검사는 [cs-ethics](../../tests/cs-ethics.test.ts)와 [cs-ethics-ui](../../tests/cs-ethics-ui.test.ts)입니다.

프로그래밍 언어론의 설명과 문제는 [concept](../../src/learning/cs/lang/concept.ts), [syntax](../../src/learning/cs/lang/syntax.ts), [types](../../src/learning/cs/lang/types.ts), [flow](../../src/learning/cs/lang/flow.ts), [binding](../../src/learning/cs/lang/binding.ts), [scope](../../src/learning/cs/lang/scope.ts), [call](../../src/learning/cs/lang/call.ts)입니다. 검사는 [cs-lang](../../tests/cs-lang.test.ts)과 [cs-lang-ui](../../tests/cs-lang-ui.test.ts)입니다.

시스템 프로그래밍의 설명과 문제는 [data](../../src/learning/cs/system/data.ts), [branch](../../src/learning/cs/system/branch.ts), [frame](../../src/learning/cs/system/frame.ts), [link](../../src/learning/cs/system/link.ts), [process](../../src/learning/cs/system/process.ts), [fileio](../../src/learning/cs/system/fileio.ts)입니다. 검사는 [cs-system](../../tests/cs-system.test.ts)과 [cs-system-ui](../../tests/cs-system-ui.test.ts)입니다.

JavaScript를 화면에서 숨기고 보이는 값은 [shown](../../src/engines/shown.ts)에 있습니다. 검사는 [js-hidden](../../tests/js-hidden.test.ts)입니다.

배우는 차례는 [index](../../src/learning/index.ts)와 [subjects](../../src/learning/cs/subjects.ts), 옛 기출과 중요도순은 [examScope](../../src/learning/examScope.ts), 피보나치 탐색은 [fibSearch](../../src/learning/labs/fibSearch.ts)에 있습니다. 검사는 [topic-order](../../tests/topic-order.test.ts), [language-follow-ui](../../tests/language-follow-ui.test.ts), [fib-search](../../tests/fib-search.test.ts)입니다.

공간 단추는 [TopBar](../../src/components/TopBar.tsx), 이론 화면은 [CsDialog](../../src/components/CsDialog.tsx)와 [cs.css](../../src/components/cs.css), 폴더 목록은 [Sidebar](../../src/components/Sidebar.tsx), 다음에 배울 것은 [NextStep](../../src/components/NextStep.tsx)과 [next](../../src/learning/next.ts)에 있습니다. 검사는 [space-ui](../../tests/space-ui.test.ts)입니다.

이름과 아이콘은 [앱 매니페스트](../../public/manifest.webmanifest), [index.html](../../index.html)과 [아이콘 생성기](../../scripts/generate-icons.mjs)에 있습니다. 검사는 [brand](../../tests/brand.test.ts)입니다.

위쪽을 비우는 높이는 [index.css](../../src/index.css)의 --safe-top, 공간 단추의 자리는 [TopBar](../../src/components/TopBar.tsx), 이론의 사용법은 [WindowHelp](../../src/components/WindowHelp.tsx)에 있습니다. 검사는 [safe-top](../../tests/safe-top.test.ts)과 [space-ui](../../tests/space-ui.test.ts)입니다.

새 버전을 적용하는 때는 [appUpdate](../../src/utils/appUpdate.ts), 알림 줄은 [UpdateBar](../../src/components/UpdateBar.tsx), 지금 버전의 번호는 [version](../../src/version.ts), 보던 자리는 [returnPlace](../../src/utils/returnPlace.ts)에 있습니다. 검사는 [app-update](../../tests/app-update.test.ts)입니다.

좁은 화면의 높이는 [App](../../src/App.tsx)의 editorRoom에서 정합니다. 검사는 [phone-layout](../../tests/phone-layout.test.ts)과 [brand](../../tests/brand.test.ts)입니다.

새 버전을 받는 방법은 [서비스 워커](../../public/sw.js), 바꾸는 중의 표시는 [UpdateBar](../../src/components/UpdateBar.tsx)에 있습니다. 검사는 [service-worker](../../tests/service-worker.test.ts)입니다.

과목의 내용은 [education](../../src/learning/cs/education), 나온 학년도는 [examScope](../../src/learning/examScope.ts)에 있습니다. 검사는 [cs-education](../../tests/cs-education.test.ts)과 [cs-education-ui](../../tests/cs-education-ui.test.ts)입니다.

날마다 푼 횟수와 셈은 [week](../../src/learning/week), 화면은 [WeekDialog](../../src/components/WeekDialog.tsx)와 [week.css](../../src/components/week.css)입니다. 검사는 [week](../../tests/week.test.ts)와 [week-ui](../../tests/week-ui.test.ts)입니다.
