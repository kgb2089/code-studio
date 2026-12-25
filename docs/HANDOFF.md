# Code Studio 인수인계

2026-12-25 한국 시간 기준 · 소스 v1.0.0 · 2차 개발 43단계 완료 · 배포 전 검증본

> **이 ZIP이 43단계 기준본이다.** 직전 전달본 CodeStudio-Stage42.zip을 기준으로 작업했다. 공개 커밋과 차이가 있으므로 GitHub의 파일로 덮어쓰지 않는다. 실제 iPad 검증은 보류 중이다.

[전체 문서 24개](../README.md) · [공통 작업 지침](../AGENTS.md) · [Claude Code 지침](../CLAUDE.md) · [할 일](../TODO.md) · [검증 기록](developer/TESTING.md)

## 1. 새 대화에서 바로 사용할 요청문

> Code Studio 1차 개발 1~37단계와 2차 개발 38~43단계를 완료했어. CodeStudio-Stage43.zip과 GitHub main을 비교해 최신 변경을 보존하고, README.md, AGENTS.md, CLAUDE.md, docs/HANDOFF.md, docs/DEVELOPMENT_LOG.md, TODO.md, ROADMAP.md를 먼저 읽어 줘. 2차 개발은 38~62단계 계획이야. 44단계 Python·C17 풀이 지원을 진행해 줘. 편집 중인 파일과 학습 데이터, 진도, 대시보드, 오답 노트, 복습 추천, 목표와 일별 기록, 문제은행, 백업 v1·v2 호환성을 유지해 줘. 기존 60개 파일 2,317건을 유지하고 새 테스트를 추가해 전체 자동 테스트와 빌드를 검증해 줘. 개발 기록과 인수인계, 로드맵을 갱신하고 전체 소스 ZIP을 제공해 줘. 43단계의 실제 배포 이력은 Actions에서 확인하고 실기기 검증과 구분해 줘.

새 대화에는 이 문서와 최신 소스 ZIP을 함께 첨부한다. 아래 공개 저장소에는 미배포 변경이 없을 수 있다. ZIP의 경우 압축을 풀어 package.json이 있는 폴더에서 작업한다. GitHub 다운로드 ZIP에는 보통 Git 이력이 없으므로 변경 이력이 필요하면 저장소를 복제한다.

- [저장소](https://github.com/kgb2089/code-studio) · [배포 앱](https://kgb2089.github.io/code-studio/) · [배포 기록](https://github.com/kgb2089/code-studio/actions)
- [검토 기준 커밋](https://github.com/kgb2089/code-studio/commit/0a54caf37dfea48bf512e892db77c75ad2218452) · main · 0a54caf37dfea48bf512e892db77c75ad2218452
- 최초 검토 당시 첨부한 code-studio-main.zip의 커밋과 최신 배포 커밋이 일치했다. 이후 main이 바뀔 수 있다.
- 다른 개발 환경에서도 인수인계 문서와 소스로 작업을 이어갈 수 있게 한다.
- 변경 이유와 사용법은 쉬운 한국어로 설명하고 개발 기록은 Markdown으로 남긴다.

## 2. 앱을 이해하는 가장 빠른 방법

아이패드에서 Python 3와 C17을 작성하고, 실행 과정을 관찰하며 자료구조와 알고리즘을 공부하는 설치형 웹 앱(PWA)이다. React 19, TypeScript, Vite, Tailwind CSS, CodeMirror 6를 쓴다. 실행은 브라우저의 별도 작업 공간인 Web Worker에서 진행한다. 서버에 사용자 코드를 보내 실행하는 구조가 아니다. 최초 앱 로드와 실행 엔진 준비에는 인터넷이 필요하다.

예를 들어 버블 정렬을 배울 때 학습 모드에서 입력 배열을 바꾸면 주제별 시뮬레이션이 생성된다. 예제를 편집기로 복사해 비교 연산자를 바꾸고 실행 추적을 누르면 수정한 코드의 실행 기록을 볼 수 있다. 이전 단계 버튼은 기록된 상태를 다시 보여준다. 실행 중인 프로그램을 과거로 되돌리는 기능과 구분한다.

| 궁금한 내용 | 먼저 읽을 파일 | 동작과 제약 |
|---|---|---|
| 앱 시작과 화면 구성 | src/main.tsx, src/App.tsx | 프로젝트, 편집 탭, 설정, 실행 및 채점 상태를 연결한다. |
| 코드 입력과 결과 | src/components/EditorPane.tsx, TopBar.tsx, BottomPanel.tsx | 편집, 실행, 표준 입력, 출력, 오류, 테스트 케이스를 담당한다. 표준 입력은 실행 전에 준비한다. |
| 실행 제어 | src/engines/useExecution.ts, runtimeController.ts | 언어별 워커를 만들고 작업을 중단하거나 제한 시간을 처리한다. useExecution의 execute가 실행·추적·채점 중복 요청을 막는다. |
| 오류 위치 | src/engines/projectFiles.ts, src/components/EditorPane.tsx | 실행 프로젝트의 상대 경로와 파일 ID로 위치를 연결한다. |
| 채점 | src/grading/useGrading.ts, grading.ts | 입력별 실행, 중단 확인, 비교와 집계, 사례 변경 후 결과 지우기를 담당한다. |
| Python | src/workers/python.worker.ts, src/engines/pythonTracer.ts | Pyodide로 실행한다. sys.settrace로 줄과 호출, 변수 상태를 기록한다. |
| C17 | src/workers/c.worker.ts, src/engines/cInstrumenter.ts | YoWASP Clang으로 컴파일 후 WASI에서 실행한다. 추적 시 소스에 기록 코드를 넣고 로그를 읽는다. wasm32 환경의 포인터는 4바이트다. |
| 시각화 | src/components/TraceVisualizer.tsx, src/types/trace.ts | 기록을 바탕으로 변수, 배열, 호출 스택, 포인터 등을 그린다. 복잡한 매크로·함수 포인터·다차원 가변 배열 등은 추적에 한계가 있다. |
| 학습 | src/components/LearningPanel.tsx, src/learning/ | 자료구조 13개와 알고리즘 15개에 설명, 입력 변경, 애니메이션, Python·C 예제와 연습 문제가 있다. |
| 저장 | src/storage/useWorkspace.ts, useFileSaves.ts, useSaveStatus.ts, db.ts, recovery.ts | localStorage에 동기 사본을 두고 IndexedDB에도 쓴다. 시작할 때 저장 시각과 프로젝트 존재 여부로 복구 대상을 정한다. |
| 백업 | src/storage/backup.ts, backupState.ts, src/components/RestoreDialog.tsx | 단일 프로젝트 가져오기와 작업 공간 전체 교체가 다르다. 전체 ZIP의 핵심 파일은 code-studio-workspace.json이다. |
| 오프라인과 업데이트 | src/utils/pwa.ts, public/sw.js, src/engines/engineManager.ts | 앱 화면과 언어별 엔진 캐시를 분리한다. 최신 버전 새로고침은 새 워커가 있으면 활성화를 기다린 뒤 다시 연다. |

기존 설계 문서는 [시스템 설계](developer/ARCHITECTURE.md)와 [설계 결정](developer/DECISIONS.md)으로 옮겼다. README의 저장 설명은 이중 저장 구현에 맞춰 갱신했다. 여러 .c 파일의 자동 링크, 외부 Python 패키지 관리, 실행 중 대화형 입력은 향후 검토 대상이다.

## 3. 실제 개발 이력

[2026-11-25 커밋 목록](https://github.com/kgb2089/code-studio/commits/main/)의 기록을 오래된 순으로 요약했다. 최초 등록 전의 구현 순서와 의도는 이력만으로 복원할 수 없다.

| 커밋 | 기록된 변경 |
|---|---|
| 66f39ede | Code Studio 최초 등록 |
| 655ef7b9 | iPadOS 상태 표시줄 겹침 수정 |
| 97042f0f | localStorage와 IndexedDB를 함께 사용하도록 파일 저장 보완 |
| a165bdb4 | 홈 화면 앱 상단 여백과 하단 탭 간격 조정 |
| 3644a614 | 설정에 전체 ZIP 백업과 복원 추가, 파일 가져오기 개선 |
| 0a54caf3 | GitHub Pages 캐시 대응과 앱 내 최신 버전 새로고침 추가 |

확인 시점의 배포 6회는 모두 성공했다. 기존 배포 워크플로는 빌드 후 배포하며 테스트 실행 단계는 없다. 대화 중 수행한 분석과 테스트로 원격 저장소를 변경하지 않았다.

## 4. 검증 기준과 한계

43단계 검증 환경은 Linux, Node.js 24.24.0, npm 11.21.3이며 배포 환경은 Node.js 22다. 새 환경에서는 잠금 파일을 유지하고 다음 순서로 재검증한다.

```sh
npm ci
npm run build
NODE_OPTIONS=--no-experimental-webstorage npm test -- --maxWorkers=3 --minWorkers=1 --hookTimeout=60000
node scripts/check-offline.mjs
npm run preview
```

Node.js 24와 26에서는 내장 저장소와 jsdom 충돌을 피하기 위해 위 옵션을 사용했다. 빌드가 엔진 복사와 오프라인 목록 생성을 포함한다. `npm run preview`는 브라우저 확인용이다. [자동 테스트와 재현 절차](developer/TESTING.md)에서 각 단계의 기록을 확인할 수 있다.

| 구분 | 43단계 완료 시점의 근거와 남은 범위 |
|---|---|
| 자동 검증 | 60개 파일 2,317건 통과. TypeScript와 Vite 빌드, 모의 오프라인 응답 31개와 두 언어의 실행·추적 확인 |
| 사용한 환경 | Linux 개발 환경, jsdom과 모의 IndexedDB, CodeMirror와 실제 Pyodide·Clang/WASM. 워커 메시지와 다운로드를 모의함 |
| 미해결·한계 | 다중 창의 같은 파일 편집, 복잡한 C 구문 추적, 기기별 경로·저장 용량 한계. [알려진 문제](developer/KNOWN_ISSUES.md) 참고 |
| 추가 검증 | 로컬 Chromium의 1024px와 320px 창에서 문제은행 검색·전환, 업데이트 후 데이터 유지와 오프라인 새로고침 확인. 확대, 실기기 입력과 실제 ZIP 다운로드는 추가 확인 필요 |
| 보류 | iPad Safari·홈 화면 앱의 장시간 사용, 비행기 모드, 업데이트와 저장 유지 검증. GitHub 반영과 배포는 43단계부터 요청됨 |
| 다음 개발 | 44단계 Python·C17 풀이 지원. 같은 문제를 두 언어로 풀고 입출력 규칙을 확인한다. |

## 5. 3단계 완료 · S1과 S2

기존에는 두 저장이 모두 실패해도 화면을 먼저 교체하고 완료를 알렸다. 이제 [저장 모듈](../src/storage/db.ts)에서 두 기록 결과를 확인한 뒤 [화면](../src/App.tsx)을 바꾼다.

| localStorage | IndexedDB | 확인한 동작 |
|---|---|---|
| 성공 | 성공 | 완료 안내, 복원 파일로 재시작 |
| 성공 | 실패 | localStorage만 성공했다는 경고, 다음 시작 때 전체 DB 동기화 시도 |
| 실패 | 성공 | IndexedDB만 성공했다는 경고, 재시작 시 오래된 사본보다 DB 우선 |
| 실패 | 실패 | 완료 안내와 화면 교체 없음, 기존 편집 유지 및 재시도 가능 |

[ZIP 파서](../src/storage/backup.ts)는 전체 백업 형식과 참조를 확인한 뒤에만 복원 확인 창으로 넘긴다. 손상된 전체 백업의 단일 프로젝트 처리를 막았다. 정상 v1 백업과 일반 소스 ZIP은 계속 지원한다.

[저장 순서](developer/STORAGE.md)와 [검증 기록](developer/TESTING.md)을 참고한다. 지연된 쓰기, 복원 취소, 빈 프로젝트는 모의 환경에서 확인했다. 4단계에서 일반 자동 저장과 수동 저장도 검증했다.

### 4단계 완료 · S3·S4·J1·J2

- 파일마다 최신 입력을 보관하고 150ms 타이머가 처음 만료될 때 함께 쓴다. 삭제한 파일이 다시 나타나거나 변경한 이름이 되돌아가지 않아야 한다.
- Cmd/Ctrl + S는 두 저장소의 결과를 기다린다. 묶음이 실패하면 최신 편집만 다음 시도에 포함한다.
- 기대 출력을 비우면 무출력으로 채점한다. 기존 빈칸도 같다. 비교 생략을 선택한 성공 사례는 통과 수에서 뺀다.
- 활성 작업을 하나로 관리한다. 중단 시 시작 언어의 워커를 종료하고 다음 사례를 실행하지 않는다. 테스트 목록 편집은 채점이 끝난 뒤 가능하다.

### 5단계 완료 · P1·P2

- 큰 사본은 편집 내용을 즉시 기록하고 350ms 후 전체 사본에 합친다. [저장 설계](developer/STORAGE.md)를 참고한다.
- 엔진 준비와 실행 제한을 나눴다. 선택한 언어의 캐시가 준비됐으면 한 개만 미리 초기화한다. 전체 전송량이나 기기별 초기화 속도가 개선됐다고 단정하지 않는다.
- [오프라인 설계](developer/PWA.md)에 따라 이전 엔진을 검증해 옮기고 앱 필수 파일을 함께 설치한다. 실기기 검사는 보류했다.

## 6. 6~43단계 완료와 다음 후보

| 항목 | 변경 전 | 현재 확인 기준 |
|---|---|---|
| D1 | 경로 끝이 같은 첫 파일을 열고 동명 파일에도 밑줄 표시 | b/main.c 3행을 선택하면 B의 3행에만 표시한다. 이름이 모호하면 이동하지 않는다. |
| 구조 분리 | App.tsx가 저장, 실행, 채점까지 관리 | [기능별 분리](developer/ARCHITECTURE.md) 후 저장 키, 백업 v1, 작업 중단과 채점 기준을 유지한다. |
| C 추적 | 하위 폴더에서 내부 헤더를 찾지 못함 | 진입 파일과 같은 가상 폴더에서 충돌 없는 헤더를 사용한다. |
| 저장 | 자동 저장과 파일 작업에 지속적인 경고가 없음 | 실패한 대상을 추적하고 최신 상태로 다시 저장한다. 다른 파일의 성공으로 경고를 지우지 않는다. |
| 복구 | 파일별 이전 내용이 없음 | 한 지점을 미리 본 뒤 별도 파일로 복구한다. 전체 복원 시 이전 지점을 지운다. |
| 전체 백업 | 프로젝트와 파일만 복원 | v2는 설정·테스트·표준 입력·탭·화면 배치를 포함한다. v1도 읽는다. |
| 전체 교체 | 개수만 확인 | 경로와 코드를 미리 보고 직전 작업을 자동 보관한다. 설정에서 복원 전 사본을 다시 열 수 있다. |

### 9단계 · E1~E4

[실행 엔진](developer/ENGINE.md)은 추적에도 종료 코드와 진단을 보존한다. Python에서 실행마다 가상 작업 폴더와 프로젝트 모듈을 갱신한다. C17은 원본을 먼저 컴파일한 뒤 추적용으로 다시 컴파일한다. 실행은 한 번만 한다. 마지막 출력만 비교하면 재귀나 참조 오류가 드러나지 않으므로 [상태 검증 방법](developer/VISUALIZATION.md)도 참고한다.

기본 400단계에서 C17 4-Queens의 뒷부분이 생략되지만 표준 출력은 완전하다. 800단계 설정에서 499단계 전체를 확인했다.

### 10단계 · E5와 E6

여러 줄에 걸친 C17 1차원 지역 배열은 선언이 끝난 시점부터 기록한다. [사용 예제](user/USER_MANUAL.md)에서 6행의 초기값과 7행의 변경값을 비교한다. [추적 화면](developer/VISUALIZATION.md)은 두 번째 배열의 변화와 같은 이름을 가진 다른 주소의 배열을 구분한다. 1차원 숫자 배열은 앞 32개 원소까지만 확인할 수 있다.

### 11단계 · E7과 E8

[예제](user/USER_MANUAL.md)의 일반 실행과 추적은 모두 `3 9`를 출력한다. 수정 전 누락됐던 표가 3행에 나타나며 4행에 `grid[1][2] 6 → 9`가 강조된다. [계측기](developer/ENGINE.md)는 원래 크기를 유지한 채 앞 16행과 앞 16열을 읽는다. [시각화](developer/VISUALIZATION.md)는 표마다 변경된 칸을 찾는다. 초기화하지 않은 일반 지역 배열은 읽지 않는다.

### 12단계 · E9와 E10

[두 줄 예제](user/USER_MANUAL.md)에서 함수 전체가 2행에 있어도 배열의 초기값과 대입, 출력이 분리된다. [계측기](developer/ENGINE.md)는 같은 이름의 전역 표와 반복 변수, 지역 배열을 구분한다. 중첩 블록 등은 세부 추적에 한계가 있다. 기존 화면과 저장 형식은 바꾸지 않았다.

### 13단계 · E11~E13

[계측기](developer/ENGINE.md)는 같은 줄에서 이전 분기를 닫은 뒤 다음 분기의 변수를 선택한다. 블록 안에서 바깥 변수가 가려져도 같은 호출의 마지막 값과 주소를 유지한다. [두 표 예제](user/USER_MANUAL.md)에서 안쪽 표는 8 → 9, 바깥 표는 9 → 10으로 표시된다. 한 줄 함수의 복합 블록은 계속 제한된다.

### 14단계 · E14~E16

[계측기](developer/ENGINE.md)는 1차원 숫자 배열의 원소 주소를 계산한다. [주소 비교 함수](../src/components/arrayPointers.ts)는 표시 중인 원소를 같은 단계의 포인터와 연결한다. [포인터 예제](user/USER_MANUAL.md)에서 `p → a[0]`, `p → a[2]`, 값 변경, NULL을 차례로 확인한다. 주소가 일치해도 메모리 접근의 유효성은 보장하지 않는다.

### 15단계 · E17~E19

[비교 함수](../src/engines/pythonLists.ts)와 [단계별 표시](../src/components/pythonListSteps.ts)는 내장 리스트의 객체 ID와 기록된 원소를 구별한다. [실습](user/USER_MANUAL.md)에서 리스트 #1 공유, #2로 분리, b의 변경과 재합류를 따라간다. 최대 40개 원소, 깊이 제한과 중복값의 위치 미확정 처리를 유지한다.

### 16단계 · E20~E22

[공통 참조 처리](../src/components/pythonReferences.ts)는 리스트와 딕셔너리의 공유 이름을 묶는다. [키별 판정](../src/components/pythonDictSteps.ts)과 [표](../src/components/DictionaryView.tsx)에서 추가·수정·삭제와 참조 대상을 표시한다. [실습](user/USER_MANUAL.md)에서 복사 후 독립된 두 표와 내부 객체의 공유를 확인할 수 있다. 딕셔너리마다 앞 25개 키와 전체 크기를 기록한다.

### 17단계 · E23~E25

[그래프 화면](developer/VISUALIZATION.md)은 Python 인접 리스트와 C17 정사각 행렬을 읽는다. C17 DFS에서 복귀할 때 전역 방문 배열이 과거 값으로 잠시 바뀌는 문제를 수정했다. BFS와 다익스트라 [예제](../src/learning/algorithms.ts)의 초기화와 순서 기록도 보완했다. 기존 저장 파일은 바꾸지 않았다. [사용 설명서](user/USER_MANUAL.md)에 두 언어의 예제와 해석 기준이 있다.

### 18단계 · E26~E28

[노드 기록](developer/ENGINE.md)과 [연결 리스트 화면](developer/VISUALIZATION.md)은 `head` 이동과 `next` 변경을 구별한다. [예제](user/USER_MANUAL.md)에서 첫 노드가 빠져도 `old`가 가리키는 노드가 남는 이유와 C17 동적 할당 해제를 비교한다. 한 화면에 최대 24개 노드를 표시한다.

### 19단계 · E29~E31

[실제 추적](developer/VISUALIZATION.md)은 Python 리스트와 deque, C17 배열의 사용 구간을 표시한다. C17에서 top은 마지막 원소, rear는 다음 삽입 위치다. 원형 큐는 개수도 함께 기록해야 한다. [학습 예제](user/USER_MANUAL.md)에서 같은 값을 넣은 순서와 꺼낸 순서를 비교한다.

### 20단계 · E32~E34

[실행 추적](developer/VISUALIZATION.md)에서 루트·자식 연결과 실제 `visit` 호출 순서를 구분한다. [학습 예제](user/USER_MANUAL.md)는 네 가지 순회와 빈 자리, 편향된 이진 탐색 트리를 지원한다. 실행 화면은 최대 24개 노드를 표시한다.

### 21단계 · E35~E37

[호출 카드](../src/components/CallStack.tsx)는 진입 시점의 인자와 지역 변수, 최근 12개 반환을 구별한다. [재귀 실습](user/USER_MANUAL.md)에서 `fib 4`를 입력하고 #7이 시작할 때 #1에 남은 `left=2`를 확인한다. C17은 지원하는 숫자형만 반환값을 기록하며 사용자 코드에서 기저 조건 표시는 추정이다.

### 22단계 · E38~E40

[메모리 실습](user/USER_MANUAL.md)에서 공유와 재대입은 `12 20`, 함수가 끝난 뒤는 `42`를 출력한다. [실행 화면](developer/VISUALIZATION.md)의 메모리 변화 이동으로 이름과 실제 대상을 대조한다. Python 관찰 종료와 C17 해제는 의미가 다르다. 한도, 모의 로그와 실기기 검증 범위는 [검증 기록](developer/TESTING.md)에 남겼다.

### 23단계 · E41~E42

**학습 모드 → 메모리 실습 · Python과 C17 비교 → 예측 연습**에서 내장 예제를 실행한다. 응용에서는 같은 값 15라도 앞에서는 공유하고 뒤에서는 서로 다른 대상을 가리킨다. [판정 기준](developer/VISUALIZATION.md)과 [실행 잠금](developer/ENGINE.md)을 참고한다. 예측 결과를 저장하지 않으며 편집기 결과는 유지한다.

### 24단계 · E43~E44

**학습 모드 → 재귀 → 단일 · 4! → 재귀 호출 예측 연습 · 4!**에서 두 언어의 각 호출을 예측한다. #2가 받은 3과 돌려준 6을 같은 행에서 비교하고 실제 복귀 순서 #4 → #3 → #2 → #1을 확인한다. [실제 기록 판정](../src/learning/recursionPrediction.ts)에서 단일 재귀의 진입이 모두 끝나야 복귀가 시작되는 점을 활용한다. 두 갈래에는 이 조건을 그대로 적용할 수 없다.

### 25단계 · E45~E46

**학습 모드 → 재귀 → 두 갈래 · fib(4) → 재귀 호출 예측 연습 · fib(4)**에서 두 fib(2)를 비교한다. #3의 부모는 #2이고 3번째로 복귀한다. #7의 부모는 #1이고 8번째로 복귀한다. [판정 함수](../src/learning/recursionPrediction.ts)는 전체 호출을 검사하고 [화면](../src/components/RecursionPrediction.tsx)은 선택한 인자의 행만 추린다. 중간 결과를 재사용하는 함수에서는 호출 구조가 달라지므로 이 판정 함수를 그대로 쓸 수 없다.

### 26단계 · E47~E48

**학습 모드 → 재귀 → 두 갈래 · fib(4) → 메모이제이션 비교 · fib(4) → 두 방식 실행**을 누른다. [비교 화면](../src/components/FibComparisonLab.tsx)에서 호출 9회와 7회, 재사용 2회를 확인한다. [비교 프로그램과 판정](../src/learning/fibComparison.ts)은 두 함수를 한 프로그램에서 실행한다. 0과 1도 처음 계산한 뒤 저장한다. 표는 매번 비어 있는 상태에서 시작하며 호출 번호는 방식마다 새로 센다.

### 27단계 · E49~E50

**학습 모드 → 재귀 → 두 갈래 · fib(4) → 상향식 DP 비교 · fib(4) → 표 채우기 실행**을 누른다. [비교 결과](../src/components/TabulationView.tsx)는 첫 저장 순서 1→0→2→3→4와 0→1→2→3→4를 보여 준다. 두 최종값은 3이다. [상향식 실행과 판정](../src/learning/fibTabulation.ts)은 [메모이제이션 판정](../src/learning/fibComparison.ts)을 공유한다. Python은 대입 전, C17은 대입 후 상태를 기록하므로 코드 행을 연결하는 방식이 다르다. fib(1)은 재귀가 한 칸만 채워 두 번째 저장에서 완료 상태로 남는다.

### 28단계 · E51~E52

**학습 모드 → 재귀 → 두 갈래 · fib(4) → 저장 공간 최적화 · fib(4) → 공간 비교 실행**을 누른다. [갱신 화면](../src/components/FibSpaceView.tsx)에서 마지막까지 이동하면 전체 표의 5항과 두 변수에 남긴 2항을 비교할 수 있다. 최종값은 양쪽 모두 3이다. [실행과 판정](../src/learning/fibSpace.ts)은 [상향식 표](../src/learning/fibTabulation.ts)를 입력에 맞게 n+1칸으로 만들고 두 변수의 갱신을 해당 칸과 대조한다. 임시 합은 제외하고 실제 메모리 바이트 수는 측정하지 않는다. 테스트 준비 시간 초과와 재검증은 [검증 기록](developer/TESTING.md)에 남겼다.

### 29단계 · E53~E54

**학습 모드 → 재귀 → 두 갈래 · fib(4) → 다음 갱신 예측 · fib(4)**를 펼친다. [연습 화면](../src/components/FibUpdateQuiz.tsx)에서 임시 합과 다음 두 값을 적고 **실행해서 비교**를 누른다. [출제와 판정](../src/learning/fibUpdatePrediction.ts)은 28단계와 같은 프로그램을 사용한다. fib(5)의 마지막 문제에서 2와 3을 보고 total, prev, curr 순으로 5, 3, 5를 입력하면 3개가 모두 맞는다.

### 30단계 · E55~E56

**학습 모드 → 동적 계획법 → 최적 조합 보기**에서 [배낭 실습](../src/components/KnapsackLab.tsx)을 연다. 기본 표의 마지막 칸에서 A는 9, B는 3 + 8 = 11이다. #1과 #4를 담는다. **실행해서 대조**를 누르면 [계산과 실행 판정](../src/learning/knapsack.ts)이 32칸을 검사한다. 입력과 언어에 맞는 코드를 사용한다.

### 31단계 · E57~E58

**학습 모드 → 동적 계획법 → 배낭 선택 예측과 저장 공간 최적화**에서 [예측 실습](../src/components/KnapsackSpaceLab.tsx)을 연다. 기본 입력의 물건 #4와 용량 7에서 B를 선택하고 **실행해서 비교**를 누른다. [실행 판정](../src/learning/knapsackSpace.ts)은 2차원 표의 32개 대입과 역순으로 갱신하는 배열의 32개 대입을 물건과 용량별로 맞춘다. 두 풀이의 최대 가치는 11이고 저장 칸 수는 각각 40과 8이다. 다른 문제는 같은 실행 기록으로 확인한다. 조합 역추적은 30단계의 표를 사용한다.

### 32단계 · E59~E60

**학습 모드 → 버블 정렬 → 여섯 정렬 연산 비교**에서 [비교표](../src/components/SortComparisonLab.tsx)를 연다. 입력 `3, 1, 2`의 퀵 정렬은 비교 2회, 교환 2회다. **오름차순**으로 바꾸면 비교 3회, 교환 0회다. 표에서 다른 정렬을 골라도 같은 배열로 실습한다. [집계와 대조](../src/learning/sortComparison.ts)는 [Python·C17 예제](../src/learning/sortCode.ts)의 일반 실행 출력과 학습 단계를 비교한다. 개별 정렬의 원래 기본 예제는 유지했다.

### 33단계 · E61~E62

**학습 모드 → DFS 또는 BFS → DFS·BFS 그래프 탐색 비교**에서 목표 5까지의 경로를 확인한다. 기본 그래프에서 작은 이웃부터 살피면 DFS 3개, BFS 2개의 간선을 지난다. 큰 번호부터 살피면 둘 다 0 → 2 → 5를 찾는다. [비교 화면](../src/components/GraphComparisonLab.tsx)은 [공통 탐색](../src/learning/graphComparison.ts)의 상태를 사용한다. **발견 순간 보기**가 연결하는 지점은 DFS의 호출 진입과 BFS의 큐 삽입이다. [두 언어의 코드](../src/learning/graphCode.ts)는 일반 실행으로 검산한다. 정점 12개를 넘으면 기존 개별 탐색만 제공한다.

### 34단계 · E63~E64

Python에서 `print([7][1])`, C17에서 `int main(void){ return missing; }`을 실행한다. **실행 결과**와 **오류/경고**에 있는 **오류 해설**을 펼치면 두 가지 확인 사항이 나온다. 해설을 열 때는 커서가 그대로이고 진단을 누를 때만 기존 위치 이동을 요청한다. [설명 규칙](../src/diagnostics/explain.ts)은 실행 당시 언어를 사용한다. [해설 화면](../src/components/DiagnosticGuide.tsx)과 [채점](../src/grading/grading.ts)이 같은 규칙을 쓴다. 워커, 진단 파서, 파일 연결과 저장 형식은 유지했다.

### 35단계 · E65~E66

[학습 패널](../src/components/LearningPanel.tsx)의 이동 메뉴가 개념, 입력, 단계 그림, 재생 제어, 예제 코드와 연습 문제에 초점을 보낸다. [패널 스타일](../src/components/learningPanel.css)은 창 안에서 실제로 차지하는 폭을 기준으로 하고 [재생 제어](../src/components/LearningPlayback.tsx)는 버튼과 슬라이더에서만 단계 키를 처리한다. 입력 초안과 현재 단계는 패널 안에서만 유지한다. 저장 키, 백업 형식과 워커는 변경하지 않았다.

### 36단계 · E67~E68

[경로 계산](../src/storage/db.ts)의 ID 색인을 [실행 준비](../src/engines/projectFiles.ts)와 [단일 프로젝트 ZIP 생성](../src/storage/backup.ts)에서 작업당 한 번만 만든다. [측정 스크립트](../scripts/measure-project.ts)로 파일 2,000개를 검사한 중앙값은 실행 준비 62.746 → 0.766ms, 단일 ZIP 생성 125.101 → 55.991ms였다. 이 수치는 로컬 개발 환경에서 파일을 준비하는 비용이다. 당시 발견한 30개 요소 제한은 37단계에서 해소했다.

[통합 테스트](../tests/workflow.test.ts)는 하위 폴더 코드 편집과 저장부터 백업 복원, 앱 재시작 후 재채점까지 확인한다. v1은 복원하는 기기의 표준 입력과 테스트를 유지하고 v2는 백업의 값을 적용한다. [측정과 재현](developer/TESTING.md)에 조건과 한계를 기록했다.

### 37단계 · E69~E70

[경로 계산](../src/storage/projectPaths.ts)은 최상위 폴더까지 반복해서 읽고 방문한 ID로 순환을 구별한다. [단일 ZIP](../src/storage/backup.ts)은 충돌을 알리고 빈 폴더까지 보존한다. 이전 버전에서 이미 누락된 파일이 있다면 원본 또는 별도 전체 백업을 확인해야 한다. 저장 키, DB 버전과 전체 백업 형식은 그대로다.

[경로와 ZIP](../tests/deep-paths.test.ts) 31건, [복원 화면](../tests/backup-ui-v2.test.ts) 8건, [이동과 저장](../tests/save-ui.test.ts) 5건, [통합 흐름](../tests/workflow.test.ts) 4건을 추가했다. [문서 확인](../scripts/check-docs.mjs)은 문서 목록과 링크, 버전, 테스트 집계를 검사한다.

**1차 개발 완료** · 37단계에서 1차를 마쳤다. 38~62단계를 [2차 개발](../ROADMAP.md)로 구분한다.

### 38단계 · E71~E72 · 2차 개발 시작

- [진도 자료](../src/learning/progress.ts)는 기존 세션의 선택 항목인 `learningProgress`다. `topics`는 주제 ID별 기록이며 `lastTopicId`는 이어볼 주제다. `updatedAt`과 `completed`의 값은 밀리초 시각이다. 완료는 세 항목을 직접 표시한 경우다. 미방문 주제는 기록이 없을 수 있다.
- [학습 패널](../src/components/LearningPanel.tsx)의 단계 번호는 저장값에 1을 더해 표시한다. [진도 관리](../src/components/LearningProgressBar.tsx)에서 완료·취소와 초기화를 한다. 예측 답, 초안, 실행 기록은 포함하지 않는다.
- [복원 규칙](developer/STORAGE.md)에 따라 진도 항목이 없는 v1·v2는 현재 기록을 유지한다. 새 v2와 복원 전 사본에는 빈 상태도 명시한다. 구버전 앱으로 다시 저장하면 기록이 빠질 수 있다.

### 39단계 · E73~E74 · 개인 학습 대시보드

- [집계 함수](../src/learning/dashboard.ts)는 전체 주제와 실습 ID를 기준으로 분야별 합계, 최근 3개 주제, 완료 날짜순 목록과 미완료 항목을 계산한다. 화면을 열거나 검색하는 것만으로는 진도를 쓰지 않는다. 재생 중 열면 멈춘 위치가 기존 방식으로 기록된다.
- [대시보드](../src/components/LearningDashboard.tsx)는 [학습 패널](../src/components/LearningPanel.tsx)에서 연다. 검색·분야·펼침 상태는 닫으면 해제된다. 주제 이동 시 미적용 입력을 보호하고 기록된 위치를 복구한 뒤 선택한 실습에 초점을 맞춘다.
- 저장 키와 백업 형식은 38단계와 동일하다. 39단계에서는 오답을 저장하지 않았다. [검증 기록](developer/TESTING.md)에 51건의 신규 검사와 로컬 브라우저 확인 범위를 남겼다.

### 40단계 · E75~E76 · 오답 노트와 다시 풀기

- [자료와 판정](../src/learning/review.ts)에서 언어와 조건별 문제를 구분한다. [오답 노트](../src/components/ReviewNotebook.tsx)는 답을 비운 상태에서 원래 연습을 열고 이전 답과 틀린 칸을 따로 보여 준다. 정답 후에도 최근 오답과 횟수는 남는다.
- 세션의 선택 항목 `notebook`에 최대 200문제를 저장한다. 기존 백업에서 필드가 빠진 경우 현재 노트를 유지하고, 빈 노트가 명시되면 비운다. [저장 기준](developer/STORAGE.md)과 [검증 기록](developer/TESTING.md)을 참고한다.
- 오답 횟수는 문제 전체의 누적값이다. 전체 제출 수나 처음부터 맞힌 문제는 남지 않는다.

### 41단계 · E77~E78 · 취약 분야 분석과 복습 추천

- **학습 모드 → 오답 노트 → 복습 추천**에서 미해결 문제의 마지막 오답을 읽는다. [추천 기준](../src/learning/reviewPlan.ts)은 같은 개념을 한 문제에서 한 번만 센다. 두 문제 이상에서 놓친 개념과 문제 수를 표시한다. 여러 번 틀린 한 문제는 반복 개념으로 보지 않는다.
- [추천 화면](../src/components/ReviewPlan.tsx)에서 최대 세 문제의 근거와 힌트를 보여 준다. **추천 문제 풀기**는 [오답 노트](../src/components/ReviewNotebook.tsx)의 같은 조건으로 재도전한다. 해결·재오답·삭제·복원 시 현재 노트로 다시 계산한다. 새 저장 항목은 없다.
- 기존 진도와 노트만으로 과거 날짜별 활동 전체를 복원할 수 없다.

### 42단계 · E79~E80 · 학습 목표와 일별 기록

- **학습 모드 → 대시보드 → 학습 목표와 일별 기록**에서 오늘부터 적용할 목표를 정한다. [일별 화면](../src/components/DailyStudy.tsx)은 7일 막대와 날짜 선택으로 과거의 활동과 당시 목표를 보여 준다. 1~99회로 변경하거나 목표만 해제할 수 있다. 전체 삭제는 별도 확인한다.
- [집계](../src/learning/daily.ts)는 기기 날짜별로 실습 완료를 주제·항목당 한 번, 예측 비교를 유효한 제출마다 한 번 기록한다. 진도 초기화·오답 삭제와 분리했다. 재도전 횟수가 포함되므로 비교 횟수를 41단계 추천의 정답률 분모로 사용하지 않는다.
- [저장과 복원](developer/STORAGE.md)에서 세션의 선택 항목 `dailyLog`를 확인한다. 항목이 없는 v1·v2는 기존 값을 유지하고, 비어 있는 항목이 명시된 v2는 비운다. [검증 기록](developer/TESTING.md)에 자정 경계·초기화·복원 범위를 남겼다.
### 43단계 · E81~E82 · 난이도별 자체 문제은행

- [문제 자료](../src/learning/problemBank.ts)의 고정 ID 24개를 유지한다. 입문·기초·중급에서 각 8개 개념을 다룬다. 문제마다 입력 제약, 출력과 예시 두 쌍이 있다.
- **학습 모드 → 문제은행**에서 **기초 → 스택**을 선택하면 CS-203 한 건이 보인다. [화면](../src/components/ProblemBank.tsx)은 검색 조건을 유지한 채 상세에서 목록으로 돌아온다. 학습 중 열면 재생을 멈추고 미적용 입력을 유지한다. 열람 기록을 저장하지 않는다.
- [검증 기록](developer/TESTING.md)의 기존 공개 소스에서 업데이트하는 검사는 로컬 Chromium에서 실행했다. GitHub 반영은 기존 main을 확인한 후 진행한다. Pages의 실제 적용 여부는 해당 커밋의 배포 기록과 공개 앱에서 문제은행 24개를 확인한다.
- [다음 작업](../TODO.md)은 44단계 Python·C17 풀이 지원이다. 편집 중인 파일, 표준 입력과 기존 테스트 케이스를 보존한다. 숨겨진 사례는 45단계 범위다.

## 7. 기존 앱을 유지하면서 업데이트하는 법

1. 아이패드의 Code Studio 앱 설정에서 **전체 백업 (ZIP)**을 저장하고 파일이 열리는지 확인한다. 7단계까지의 v1에는 설정·입력·테스트 케이스와 배치가 없으므로 별도 기록한다. 이전 앱은 v2를 읽지 못하므로 기존 v1도 보관한다. 앱 소스 ZIP과 사용자 백업 ZIP은 서로 용도가 다르다.
2. GitHub Desktop에서 기존 저장소를 선택해 Fetch origin 후 필요하면 Pull한다. 작업 브랜치에서 변경 파일만 반영하고 삭제·이름 변경도 확인한다. .git 폴더는 유지한다.
3. 빌드와 테스트를 통과한 뒤 변경 목록을 검토한다. main에 반영하면 .github/workflows/deploy.yml이 자동 실행된다. 문서만 바꿔도 배포될 수 있다.
4. Actions에서 해당 커밋의 배포 성공을 확인한다. 아이패드를 온라인으로 연결하고 기존 앱의 **설정 → 최신 버전 새로고침**을 누른다. 앱 삭제나 사이트 데이터 삭제는 피한다.
5. 저장 파일, Python·C 실행, 추적, 오프라인 재실행을 확인한다. 문제가 있으면 배포 커밋과 증상을 기록한다. 앱 코드 되돌리기와 사용자 데이터 복구는 별개다.

## 8. 작업을 마칠 때 남길 기록

- 날짜와 기준 커밋, 해결한 문제와 재현 조건
- 변경된 파일과 변경 이유, 사용자에게 달라지는 동작
- 추가 테스트, 전체 테스트 수, 빌드 결과와 경고
- 실기기에서 확인한 범위와 남은 위험
- 커밋·배포 여부와 다음 작업 한 가지

**현재 기록** — 43단계 전체 소스 ZIP이며 앱 버전은 v1.0.0이다. [개발 기록](DEVELOPMENT_LOG.md)은 배포 전 검증 결과다. GitHub 반영과 Pages 배포는 [Actions](https://github.com/kgb2089/code-studio/actions)에서 해당 커밋을 기준으로 확인한다.
