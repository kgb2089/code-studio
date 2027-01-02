# TraceLab 인수인계

133단계까지의 이름은 Code Studio, 134~135단계의 이름은 합격 실습실이다. 저장소 주소, 저장 형식과 ZIP 파일 이름에는 전 이름이 남아 있다.

2027-01-01 한국 시간 기준 · 소스 v1.0.0 · 5차 개발 140단계 완료 · 139단계까지 배포 완료 · 140단계는 배포 전

> **이 ZIP이 140단계 기준본이다.** 직전 전달본 CodeStudio-Stage139.zip을 기준으로 작업했다. 공개 main은 139단계 커밋 [42bcdf5](https://github.com/kgb2089/code-studio/commit/42bcdf516d6d25f669581fc4e0dd0306995cceb7)이다. 140단계 변경은 공개 저장소에 없으므로 GitHub의 파일로 덮어쓰지 않는다. 실제 iPad 검증은 보류 중이다.

[전체 문서 26개](../README.md) · [공통 작업 지침](../AGENTS.md) · [Claude Code 지침](../CLAUDE.md) · [할 일](../TODO.md) · [검증 기록](developer/TESTING.md)

## 1. 새 대화에서 바로 사용할 요청문

> TraceLab은 1차 개발 1~37단계와 2차 개발 38~58단계, 3차 개발 59~79단계, 4차 개발 80~88단계, 5차 개발 89~140단계를 완료했어. 139단계까지 커밋 42bcdf5로 GitHub 반영과 배포를 마쳤고 140단계는 배포 전이야. CodeStudio-Stage140.zip을 최신 개발본으로 사용하고 README.md, AGENTS.md, CLAUDE.md, docs/HANDOFF.md, docs/DEVELOPMENT_LOG.md, TODO.md, ROADMAP.md를 먼저 읽어 줘. 3차 개발은 79단계까지, 4차 개발은 80~88단계 계획이야. 141단계 정보교과교육론 보충 개발을 진행해 줘. 편집 중인 파일과 풀이 파일, 표준 입력과 내 테스트 케이스, 학습 데이터, 진도, 대시보드, 오답 노트, 복습 추천, 목표와 일별 기록, 문제은행 24문제와 숨겨진 테스트, 힌트와 해설, 예시 풀이 비교, 조건부 중단점, 변수 집중 관찰, 기록 찾기와 비교, 수정 전후 비교, 심화 실습, 실행 중 입력, 문법 학습 기록, 백업 v1·v2 호환성을 유지해 줘. 기존 217개 파일 8,455건을 유지하고 새 테스트를 추가해 전체 자동 테스트와 빌드를 검증해 줘. 개발 기록과 인수인계, 로드맵을 갱신하고 전체 소스 ZIP을 제공해 줘. GitHub 추가 배포는 별도로 요청할 때 진행해 줘.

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
| 채점 | src/grading/useGrading.ts, useSampleGrading.ts, grading.ts | 입력별 실행, 중단 확인, 비교와 집계, 사례 변경 후 결과 지우기를 담당한다. |
| Python | src/workers/python.worker.ts, src/engines/pythonTracer.ts | Pyodide로 실행한다. sys.settrace로 줄과 호출, 변수 상태를 기록한다. |
| C17 | src/workers/c.worker.ts, src/engines/cInstrumenter.ts | YoWASP Clang으로 컴파일 후 WASI에서 실행한다. 추적 시 소스에 기록 코드를 넣고 로그를 읽는다. wasm32 환경의 포인터는 4바이트다. |
| 시각화 | src/components/TraceVisualizer.tsx, src/types/trace.ts | 기록을 바탕으로 변수, 배열, 호출 스택, 포인터 등을 그린다. 복잡한 매크로·함수 포인터·다차원 가변 배열 등은 추적에 한계가 있다. |
| 학습 | src/components/LearningPanel.tsx, src/learning/ | 자료구조 14개와 알고리즘 20개에 설명, 입력 변경, 애니메이션, Python·C 예제와 연습 문제가 있다. |
| 저장 | src/storage/useWorkspace.ts, useFileSaves.ts, useSaveStatus.ts, db.ts, recovery.ts | localStorage에 동기 사본을 두고 IndexedDB에도 쓴다. 시작할 때 저장 시각과 프로젝트 존재 여부로 복구 대상을 정한다. |
| 백업 | src/storage/backup.ts, backupState.ts, src/components/RestoreDialog.tsx | 단일 프로젝트 가져오기와 작업 공간 전체 교체가 다르다. 전체 ZIP의 핵심 파일은 code-studio-workspace.json이다. |
| 오프라인과 업데이트 | src/utils/pwa.ts, public/sw.js, src/engines/engineManager.ts | 앱 화면과 언어별 엔진 캐시를 분리한다. 최신 버전 새로고침은 새 워커가 있으면 활성화를 기다린 뒤 다시 연다. |

기존 설계 문서는 [시스템 설계](developer/ARCHITECTURE.md)와 [설계 결정](developer/DECISIONS.md)으로 옮겼다. README의 저장 설명은 이중 저장 구현에 맞춰 갱신했다. 외부 Python 패키지 관리는 향후 검토 대상이다. 여러 .c 파일의 연결은 67단계에서 만들었다.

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

140단계 검증 환경은 Linux, Node.js 22.24.0, npm 10.9.9다. 배포 환경도 Node.js 22다. 새 환경에서는 잠금 파일을 유지하고 다음 순서로 재검증한다.

```sh
npm ci
npm run build
npm test -- --maxWorkers=2 --minWorkers=1 --hookTimeout=60000
node scripts/check-offline.mjs
npm run preview
```

Node.js 24와 26에서는 내장 저장소와 jsdom 충돌을 피하기 위해 테스트 명령 앞에 `NODE_OPTIONS=--no-experimental-webstorage`를 붙인다. 빌드가 엔진 복사와 오프라인 목록 생성을 포함한다. `npm run preview`는 브라우저 확인용이다. [자동 테스트와 재현 절차](developer/TESTING.md)에서 각 단계의 기록을 확인할 수 있다.

| 구분 | 140단계 완료 시점의 근거와 남은 범위 |
|---|---|
| 자동 검증 | 217개 파일 8,455건 통과. TypeScript와 Vite 빌드, 모의 오프라인 응답 31개와 두 언어의 실행·추적 확인 |
| 사용한 환경 | Linux 개발 환경, jsdom과 모의 IndexedDB, CodeMirror와 실제 Pyodide·Clang/WASM. 워커 메시지와 다운로드를 모의함 |
| 미해결·한계 | 다중 창의 같은 파일 편집, 복잡한 C 구문 추적, 기기별 경로·저장 용량 한계. [알려진 문제](developer/KNOWN_ISSUES.md) 참고 |
| 추가 검증 | 로컬 Chromium의 1024px, 390px, 320px 창에서 풀이 시작, 예시와 숨겨진 테스트 채점, 힌트와 해설, 예시 풀이 비교, 조건부 중단점, 변수 집중 관찰, 기록 찾기와 비교, 수정 전후 비교, 43단계 빌드에서 업데이트한 뒤 데이터 유지와 오프라인 채점 확인. 확대, 실기기 입력과 실제 ZIP 다운로드는 추가 확인 필요 |
| 보류 | iPad Safari·홈 화면 앱의 장시간 사용, 비행기 모드, 업데이트와 저장 유지 검증. 140단계 이후의 GitHub 반영과 배포는 별도 요청 시 진행 |
| 다음 개발 | 141단계 정보교과교육론 보충. 2022 개정 세 역량의 하위 요소와 공식 평가기준의 문제를 더한다. 사용자가 자료를 주어야 시작할 수 있다. 자료가 없으면 로드맵의 후보에서 고른다. |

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

## 6. 6~140단계 완료와 다음 후보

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

**1차 개발 완료** · 37단계에서 1차를 마쳤다. 38~58단계를 [2차 개발](../ROADMAP.md), 59~79단계를 3차, 80~88단계를 4차, 89단계부터를 5차 개발로 구분한다.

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
- [검증 기록](developer/TESTING.md)의 기존 공개 소스에서 업데이트하는 검사는 로컬 Chromium에서 실행했다. 이후 [f33bb12](https://github.com/kgb2089/code-studio/commit/f33bb12bc18cab72aa780eccade6cdb41a8556a5) 커밋으로 GitHub 반영과 Pages 배포를 마쳤다.
### 44단계 · E83~E84 · Python·C17 문제 풀이

- **문제은행 → 문제 → 직접 풀기**에서 언어를 고르고 **풀기**를 누른다. [풀이 자료](../src/learning/problemSolve.ts)는 문제별 입력 모양에서 두 언어의 시작 코드와 입출력 규칙을 만든다. 정답 코드는 넣지 않는다. 검산용 답안은 [테스트](../tests/fixtures/solutions.ts)에만 있다.
- 문제와 풀이의 연결은 파일 이름뿐이다. `CS-101.py`와 `CS-101_다른풀이.py`를 같은 문제의 풀이로 본다. 별도 저장 항목이 없으므로 재시작, 이전 백업과 단일 ZIP에서도 이어진다. 이름을 바꾸면 연결이 끊긴다.
- [작업 공간](../src/storage/useWorkspace.ts)의 openSolution은 같은 이름의 풀이를 모든 프로젝트에서 찾아 그대로 연다. 없을 때만 개인 프로젝트의 최상위에 만든다. 기존 saveLearningFile은 같은 이름을 덮어쓰므로 풀이에 쓰지 않는다.
- [예시 채점](../src/grading/useSampleGrading.ts)은 [기존 채점 함수](../src/grading/grading.ts)와 중단 방식을 쓴다. 판정은 화면에만 두며 testCases, 표준 입력, 진도, 목표와 오답 노트를 바꾸지 않는다.

### 45단계 · E85~E86 · 숨겨진 테스트 케이스

- [숨겨진 자료](../src/learning/hiddenCases.ts)는 문제마다 조건 이름, 입력과 기대 출력을 갖는다. 놓치기 쉬운 조건을 먼저, 가장 큰 입력을 마지막에 둔다. 큰 입력은 채점할 때만 만든다. 문제를 추가하거나 고치면 [두 언어 답안](../tests/fixtures/solutions.ts)과 [예시만 맞춘 오답](../tests/fixtures/wrongSolutions.ts)도 함께 고친다.
- [채점](../src/grading/useSampleGrading.ts)의 gradeAll은 예시와 숨겨진 테스트를 한 번에 실행한다. 숨겨진 결과에서는 실제 출력을 지우고 판정만 둔다. 같은 코드로 예시만 다시 채점하면 숨겨진 판정을 남긴다.
- [공통 채점 함수](../src/grading/grading.ts)에 선택 인자 stop을 더했다. 숨겨진 테스트까지 채점할 때만 시간 초과 뒤에 멈춘다. 예시 채점과 내 테스트 채점은 이전처럼 계속한다.
- 자료는 앱 파일 안에 있어 개발자 도구로 읽을 수 있다. 시험이 아니라 학습용이므로 암호화하지 않고 화면에 표시하지 않는 것까지만 한다.

### 46단계 · E87~E88 · 단계별 힌트와 해설

- [힌트 자료](../src/learning/problemHints.ts)는 문제마다 힌트 세 개, 풀이 방법, 첫 예시를 따라간 과정, 계산량, 언어별 주의점과 조건별 도움말(traps)을 갖는다. traps의 숫자는 [숨겨진 자료](../src/learning/hiddenCases.ts)에서 그 문제의 몇 번째 조건인지를 뜻한다. 숨겨진 조건의 순서를 바꾸거나 추가하면 함께 고친다. 번호가 빠지거나 겹치면 [검사](../tests/problem-hints.test.ts)가 실패하지만 뜻이 맞는지는 사람이 확인해야 한다.
- [힌트 화면](../src/components/ProblemHints.tsx)은 문제 상세와 하단에서 함께 쓴다. 단계는 [앱](../src/App.tsx)의 hintLevels에 문제별로 두며 앱을 다시 열면 0이다. 세션과 백업에 넣지 않는다.
- [채점 훅](../src/grading/useSampleGrading.ts)의 missed는 코드를 고친 뒤에도 남는다. 판정은 감추고 도움말만 유지한다. 다시 채점하면 바뀐다.
- 해설에 정답 코드는 없다. [검산용 답안](../tests/fixtures/solutions.ts)은 테스트에만 있으며 47단계에서 앱에 넣을 답안으로 쓰려면 읽기 쉽게 다시 써야 한다.

### 47단계 · E89~E90 · 예시 풀이와 내 코드 비교

- [예시 풀이](../src/learning/modelAnswers.ts)는 시작 코드의 풀이 자리에 들어갈 부분만 갖는다. 시작 코드를 바꾸면 변수 이름이 맞는지 [검산](../tests/model-answers.test.ts)으로 확인한다. 46단계까지의 [검산용 답안](../tests/fixtures/solutions.ts)은 독립된 대조 자료로 남긴다. 두 자료를 합치지 않는다.
- [입력 자료](../src/learning/problemInputs.ts)의 readInput은 지문의 형식과 범위를 확인하고 smallInput은 번호마다 같은 작은 입력을 만든다. 문제를 추가하면 두 함수에도 넣는다.
- [비교](../src/grading/useAnswerCompare.ts)는 내 코드, 예시 풀이 순으로 실행한다. 예시 풀이는 프로젝트의 다른 파일 없이 혼자 실행한다. 처음 달라지는 곳은 [채점과 같은 기준](../src/grading/compare.ts)으로 정한다. 답이 여러 개인 문제를 추가하면 이 방법을 그대로 쓸 수 없다.
- 힌트 단계 4에서 비교 화면이, 5에서 예시 풀이 코드가 열린다. `CS-101_예시풀이.py`도 문제에 연결된 풀이 파일이라 추적과 채점이 된다.
- 내 테스트 케이스는 **내 테스트 케이스에 추가**를 누를 때만 늘어난다. 같은 입력이 있으면 더하지 않는다.
- 문제은행 43~47단계를 마쳤다.

### 48단계 · E91~E92 · 중단점

- 프로그램을 실제로 붙잡아 두지 않는다. 끝까지 실행하면서 중단점 줄의 상태만 기록한다. [이유](developer/DECISIONS.md)를 바꾸려면 배포 서버의 헤더부터 달라져야 한다.
- [traceCode](../src/engines/runtimeController.ts)에 breakpoints를 넘기면 결과의 steps는 멈춘 때의 상태만 담고 결과에 breakpoints가 생긴다. 넘기지 않으면 43단계부터의 추적과 같다. steps가 이어진 단계라고 가정하는 코드는 breakpoints가 있는지 먼저 확인한다.
- 멈추는 뜻은 두 언어 모두 **그 줄을 실행하기 직전**이다. C17의 for·while은 본문에 들어갈 때마다, 함수의 첫 줄은 정의가 아니라 호출될 때다. [문장 구분](../src/engines/breakpoints.ts)을 고치면 [모든 줄 검사](../tests/breakpoints.test.ts) 104건으로 원래 출력이 바뀌지 않는지 확인한다.
- C17은 다른 함수를 부르기 직전에만 바깥 함수의 값을 남긴다. 매크로나 함수 포인터가 있으면 모든 줄에서 남기므로 느려진다.
- 호출은 맨 바깥과 최근 40개까지만 담고 전체 깊이는 depth에 적는다.
- 중단점은 [App](../src/App.tsx)이 파일 ID별로 기억하고 [편집기](../src/components/editorStops.ts)가 입력에 맞춰 옮긴다. 저장하지 않는다. 탭을 바꿀 때 앞 파일의 중단점이 새 파일로 옮겨지지 않도록 직접 입력하거나 켜고 끈 경우에만 알린다.

### 49단계 · E93~E94 · 변수 집중 관찰

- 워커와 기록 형식은 바꾸지 않았다. [variableWatch](../src/components/variableWatch.ts)가 이미 받은 steps에서 변화를 다시 찾는다. 기록의 changed는 쓰지 않는다. C17에서 함수를 부르는 동안 바깥 함수의 지난 변화가 계속 남아 있기 때문이다.
- 고른 변수는 `함수|이름`으로 기억한다. 전역은 함수 자리가 비어 있다. 이름이 같은 함수가 둘이면 정의 순서대로 `put#2`처럼 번호를 붙인다.
- 비교는 호출(frame.id)마다 따로 한다. C17은 주소와 firstSeenStep까지 같아야 같은 변수다. 안쪽 블록의 같은 이름이나 반복마다 새로 만든 변수를 구분한다.
- 바꾼 줄은 언어마다 구하는 방법이 다르다. Python은 바뀐 값이 보이는 단계의 바로 앞 줄, C17은 그 단계의 줄이다. C17에서 `if (a) b = 1;`의 뒷문장에는 단계가 없어 [원본 코드에서 후보](developer/ENGINE.md)를 찾는다. 확인하지 못하면 near로 표시한다. 추측한 줄을 확정한 것처럼 적지 않는다.
- 화면은 [WatchPanel](../src/components/WatchPanel.tsx), 고른 목록은 [App](../src/App.tsx)의 파일별 메모리에 있다. 저장하지 않는다.

### 50단계 · E95~E96 · 조건부 중단점

- 중단점은 줄 번호가 아니라 `{ line, condition? }`인 [BreakStop](../src/engines/breakCondition.ts)이다. 실행 요청은 breakpoints(줄 번호)와 conditions(줄별 조건 원문)로 나눠 보내므로 조건이 없으면 48단계와 같다.
- [조건 해석](../src/engines/breakCondition.ts)은 화면과 워커가 함께 쓴다. 허용한 토큰만 다시 조립하므로 사용자가 적은 글을 코드로 그대로 실행하지 않는다. 문법을 늘릴 때도 함수 호출, 대입, `__`로 시작하는 이름은 받지 않는다.
- Python은 조건에 나온 변수만 꺼내 빈 내장 이름 공간에서 계산한다. C17은 조건을 `__CS_COND_줄번호` 매크로로 만들어 컴파일한다. 이름이나 자료형이 틀려 컴파일이 실패하면 [어느 줄인지 찾아](../src/engines/breakpoints.ts) 그 조건만 빼고 다시 컴파일한다.
- C17의 횟수는 실행이 끝난 뒤 내보낸 함수로 WASM 메모리에서 읽는다. 실행 오류로 끝나도 읽을 수 있다.
- 결과의 checks에서 passed가 0이고 problem이 있으면 조건을 아예 적용하지 못한 것이다. failed는 지나는 동안 계산하지 못한 횟수다.
- 48단계의 문제를 함께 고쳤다. Python 함수의 첫 줄에서 멈추면 그 호출의 줄 추적이 꺼져 안쪽 중단점을 지나쳤다.

### 51단계 · E97~E98 · 실행 기록 검색과 비교

- [조건 해석](../src/engines/breakCondition.ts)은 이제 식의 구조(ConditionNode)를 만든다. 추적기에 보낼 코드는 toCode가, 기록에서의 계산은 [recordSearch](../src/components/recordSearch.ts)가 맡는다. 문법을 늘리면 두 곳을 함께 고친다.
- 두 계산의 결과는 같아야 한다. [검사](../tests/record-search.test.ts)는 예제마다 조건부 중단점의 실제 결과와 기록에서 찾은 결과를 대조한다.
- 기록에 없는 값은 Unknown으로 멈추고 확인하지 못한 단계로 센다. 앞부분만 기록한 리스트, 클래스 속성, C17 구조체의 일부 필드가 여기에 든다. C17에서 넘겨받은 포인터가 부른 쪽의 지역 배열을 가리키면 읽지 않는다. 부른 쪽의 기록은 함수에서 돌아올 때까지 갱신되지 않기 때문이다.
- 두 시점은 같은 호출(frame.id)끼리 비교하고, 남은 호출 중 가장 안쪽이 같은 함수면 서로 다른 호출이라고 알린 뒤 비교한다. 달라진 곳을 찾는 방법은 49단계의 watchDifference다.
- 찾은 조건은 [App](../src/App.tsx)이 파일별로 기억하고 비교 기준은 추적 결과 하나에만 묶는다. 결과가 바뀌면 기준은 비운다.

### 52단계 · E99~E100 · 코드 변경 전후 실행 비교

- 비교 실행은 trace 작업 하나에서 수정 전, 수정 후 코드를 차례로 추적한다. 표준 입력과 다른 프로젝트 파일은 지금 것을 함께 쓰고 진입 파일의 내용만 바꾼다. 화면에는 수정 후의 기록이 남는다.
- 수정 전 코드는 [App](../src/App.tsx)이 파일별로 기억한 마지막 두 번의 서로 다른 실행 코드에서 고른다. 고친 코드를 먼저 실행했어도 그 앞의 코드와 비교하기 위해서다. 고정한 코드가 있으면 그것을 쓴다. 파일 확장자가 바뀌면 따로 센다.
- [runDiff](../src/components/runDiff.ts)는 줄을 먼저 짝지은 뒤, 줄·호출 깊이·이벤트가 같은 단계를 순서대로 잇는다. 새로 넣거나 지운 줄은 실행이 갈라진 것으로 세지 않는다.
- 두 실행의 주소는 비교하지 않는다. C17에서 두 실행 모두 값을 넣지 않은 지역 변수와 malloc 칸도 뺀다. 쓰레기 값이 실행마다 다르기 때문이다.
- [검사](../tests/run-diff.test.ts)는 예제 104개에 주석, 빈 줄과 쓰지 않는 변수를 넣어도 차이를 알리지 않는지 확인한다. 짝짓는 방법을 고치면 이 검사를 먼저 본다.
- 출력 정리 기준은 [normalize](../src/grading/normalize.ts)로 떼었다. 채점 묶음을 비교 화면에서 부르면 빌드 묶음이 순환한다.
- 48~52단계 고급 디버깅을 마쳤다.

### 53단계 · E101~E102 · 해시 테이블과 충돌 처리

- 주제를 늘리지 않고 관련 주제에 심화 실습을 붙인다. 기존 검사가 주제 28개와 자료구조 13개·알고리즘 15개를 확인하고 진도와 백업도 이 목록을 쓴다. 연결은 [labs/index](../src/learning/labs/index.ts)에서 한다.
- 실습 하나는 [DeepLab](../src/learning/labs/types.ts) 객체다. parse, build, code와 compare를 채우면 [DeepLabPanel](../src/components/DeepLabPanel.tsx)이 입력, 재생, 예측과 대조를, [LabFigure](../src/components/LabFigure.tsx)가 그림을 맡는다.
- build의 output은 실제 프로그램이 출력할 줄이다. 코드를 고치면 [labRunner](../tests/fixtures/labRunner.ts)의 checkCode로 두 언어의 출력과 경고 없음을 확인한다.
- ask는 다음 단계에서 일어날 일을 묻는다. 마지막 단계에는 넣지 않는다.
- 실습은 열었을 때만 그린다. 위쪽 단계 제어와 버튼 이름이 겹치지 않도록 **실습**을 붙인다. 입력과 단계는 저장하지 않는다.

### 54단계 · E103 · 힙과 우선순위 큐

- [heap](../src/learning/labs/heap.ts)은 네 방법을 한 함수로 처리한다. 꺼내는 순서를 정하는 before만 다르다. 우선순위 큐는 도착 순서를 함께 비교한다.
- LabFigure의 트리 노드는 칸 번호를 id로 쓴다. 회전하는 트리는 값처럼 바뀌지 않는 id가 필요하다.
- 트리 노드의 너비는 가장 긴 값에 맞춘다. sub에는 노드 아래에 적을 짧은 글을 넣는다.

### 55단계 · E104 · AVL 트리

- [avl](../src/learning/labs/avl.ts)은 화면에서 부모 경로를 배열로 들고 되돌아가고, 보여 주는 코드는 재귀로 쓴다. 두 방법의 회전 순서와 본 노드 수가 같은지는 출력 대조로 확인한다.
- 균형은 왼쪽 높이 - 오른쪽 높이다. 비어 있는 쪽은 0, 노드 하나는 1이다.
- 자식이 둘인 노드를 지울 때는 오른쪽에서 가장 작은 키를 옮긴다. 왼쪽에서 가장 큰 키를 쓰면 출력이 달라진다.
- 노드 id는 만든 순서다. 키를 옮겨도 바뀌지 않는다.

### 56단계 · E105 · 최소 신장 트리와 유니온 파인드

- [mst](../src/learning/labs/mst.ts)는 그래프와 그리디 알고리즘 주제에서 함께 쓴다. allLabs는 같은 실습을 한 번만 센다.
- 가중치가 같은 간선은 적은 순서대로 본다. Python의 sorted는 순서를 지키고 C17은 삽입 정렬로 맞춘다. qsort로 바꾸면 고르는 간선이 달라질 수 있다.
- 정점 수는 적힌 가장 큰 번호 + 1이다. 적지 않은 번호는 혼자인 묶음으로 남는다.
- **크루스칼 · 줄이지 않는 묶음**은 비교를 위한 방법이다. 고르는 간선은 크루스칼과 같다.

### 57단계 · E106~E108 · 고급 동적 계획법과 최적화

- 동적 계획법 주제에는 [matrix](../src/learning/labs/matrix.ts), [lis](../src/learning/labs/lis.ts), [lcs](../src/learning/labs/lcs.ts) 순서로 붙인다. **이동 → 심화 실습**은 첫 번째를 열고 나머지는 제목을 눌러 연다.
- 저장하지 않는 재귀는 행렬 6개에서 단계가 245개다. 행렬이 하나 늘 때마다 약 3배가 되므로 입력 한도를 올리지 않는다.
- 표를 줄인 풀이는 화면에도 남아 있는 줄만 그린다. 지운 줄을 보여 주면 글자를 되찾을 수 있는 것처럼 보인다.
- 53~57단계 자료구조와 알고리즘 심화를 마쳤다. 모든 실습은 [labs](../src/learning/labs/index.ts)에 연결되어 있다.
- 58단계는 GitHub Pages의 조건부터 확인한다. 실행 중에 입력을 기다리려면 공유 메모리나 다른 방법이 필요하고, 공유 메모리는 페이지의 응답 헤더에 따라 쓸 수 없을 수 있다.

### 58단계 · E109~E111 · 실행 중 대화형 입력

- 워커는 [InputChannel](../src/engines/inputChannel.ts)의 동기 XMLHttpRequest로 멈춘다. [sw.js](../public/sw.js)가 `__cs_input/` 요청을 잡아 두고 화면이 보낸 답을 돌려준다. COOP·COEP 헤더와 SharedArrayBuffer는 쓰지 않는다.
- 동기 요청은 **워커 안에서만** 서비스 워커를 거친다. 화면 스레드에서 보내면 Chromium과 WebKit 모두 서버로 바로 가서 404가 된다.
- 서비스 워커가 없는 개발 서버(`npm run dev`)와 첫 방문에서는 묻지 않고 지금까지처럼 실행한다. 확인하려면 빌드한 앱을 연다.
- 사용자에게 물을지는 [useExecution](../src/engines/useExecution.ts)의 asks가 정한다. 채점, 예시 풀이 비교와 학습 실습에는 onInput을 넘기지 않는다.
- 답은 워커가 받았다고 알릴 때까지 1초마다 다시 보낸다. 서비스 워커가 그사이 종료되면 메모리에 맡긴 답이 사라지기 때문이다.
- C17은 물어볼 때만 fflush를 내보내도록 링크한다. musl은 입력을 읽기 전에 출력 버퍼를 비우지 않아 안내 문장이 보이지 않는다.
- 입력, 묻는 방법과 진행 중인 출력은 저장하지 않는다. 묻는 방법은 앱을 다시 열면 적어 둔 값 쓰기로 돌아간다.
- 확인은 Linux의 WebKitGTK 2.52.6과 Chrome에서 했다. 실제 iPad에서 가장 먼저 확인할 기능이다.

### 59단계 · E112~E115 · 문법 메뉴와 코드 읽기 문제

- 주제 목록은 [topics](../src/learning/grammar/topics.ts), 내용은 `python/`과 `c/` 폴더의 주제별 파일이다. 새 주제는 파일을 만들고 `grammarLoaders`에 연결한 뒤 `count`를 문제 수로 바꾼다. `count`가 0이면 **준비 중**으로 보인다.
- 번호는 `PY-0104`처럼 언어, 주제 두 자리, 문제 두 자리다. 기록이 번호로 남으므로 바꾸거나 다시 쓰지 않는다. 첫 주제의 01·04·06·08은 이미 썼으니 60단계와 64단계에서 02·03·05·07·09·10을 채운다.
- 기준은 01~03 출력 맞히기, 04~05 빈칸, 06~07 틀린 곳, 08~10 코드 작성이다. [grammar-content](../tests/grammar-content.test.ts)가 준비된 모든 주제를 자동으로 찾아 실제 엔진으로 검사하므로 테스트를 새로 쓰지 않아도 된다. 주제를 하나 열 때마다 검사가 3건 늘어난다.
- 빈칸은 `variants`에 값을 바꾼 코드를 두 개 이상 적는다. 결과만 우연히 같은 답을 걸러 낸다.
- 문법 기록을 [오답 노트](../src/learning/review.ts)나 일별 기록에 섞지 않는다. 이전 앱은 모르는 종류가 있는 백업을 통째로 거부한다.
- 코드 작성 풀이는 `PY-0108.py` 같은 파일로 열리고 채점은 그 파일의 내용을 쓴다.

### 60단계 · E116~E118 · Python 변수와 자료형, 입력과 출력, 연산자

- [입력과 출력](../src/learning/grammar/python/inputOutput.ts)과 [연산자](../src/learning/grammar/python/operators.ts)를 열었다. Python 세 주제에 30문제, C17에 4문제가 있다.
- 입력을 읽는 예제와 문제에는 `input`을 적는다. 화면에 보이고 실행할 때 그대로 들어간다. 빈칸의 `variants`에는 `from`·`to` 대신 `input`을 적어 입력만 바꿀 수도 있다.
- 주제에 문제를 더할 때는 [grammar-answers](../tests/grammar-answers.test.ts)의 표에 다른 풀이와 흔한 오답도 함께 적는다. 문제 수가 10이 되면 형식의 순서와 난이도 구성을 자동으로 검사한다.
- 앞 주제에서 배우지 않은 문법은 문제에 쓰지 않는다. 연산자까지의 문제는 조건문, 반복문과 리스트 없이 풀 수 있다.
- 난이도는 아직 사용자가 확인하지 않았다. 의견을 받으면 문제의 글과 수준만 고치고 번호는 유지한다.

### 61단계 · E119~E121 · Python 조건문, 반복문, 문자열

- [조건문](../src/learning/grammar/python/conditions.ts), [반복문](../src/learning/grammar/python/loops.ts), [문자열](../src/learning/grammar/python/strings.ts)을 열었다.
- 60단계의 난이도와 형식을 그대로 쓴다. 사용자가 60단계를 받은 뒤 바꿀 점 없이 61~63단계를 요청했다.
- 다른 풀이와 오답을 확인하는 표는 단계마다 새 파일에 적고 [answerCases](../tests/fixtures/answerCases.ts)를 함께 쓴다. 검사용 실행에는 시간 제한이 없으므로 끝나지 않는 반복을 넣지 않는다.
- 리스트는 다음 주제라서 쓰지 않았다. `split()`과 `join()`은 결과를 바로 잇는 데까지만 설명한다.

### 62단계 · E122~E124 · Python 리스트와 튜플, 딕셔너리와 집합, 함수와 변수의 범위

- [리스트와 튜플](../src/learning/grammar/python/lists.ts), [딕셔너리와 집합](../src/learning/grammar/python/dicts.ts), [함수와 변수의 범위](../src/learning/grammar/python/functions.ts)를 열었다.
- 집합을 그대로 출력하는 문제는 만들지 않았다. 순서가 정해져 있지 않아 답이 하나가 아니다. 문제에서는 `sorted()`로 순서를 정한다.
- 고칠 수 있는 줄이 여럿인 문제(기본값 리스트)는 줄을 모두 인정하고 해설에서 두 방법을 함께 설명한다.
- 함수 작성 문제는 부르고 출력하는 줄을 시작 코드에 적어 둔다. 채점은 출력으로 하므로 함수를 쓰지 않아도 맞을 수 있다.

### 63단계 · E125~E127 · Python 컴프리헨션, 예외 처리, 클래스

- [컴프리헨션](../src/learning/grammar/python/comprehensions.ts), [예외 처리](../src/learning/grammar/python/exceptions.ts), [클래스](../src/learning/grammar/python/classes.ts)를 열어 Python 문법을 마쳤다.
- 오류 글은 Python 판마다 조금씩 다르다. 0으로 나누기처럼 글이 바뀐 적이 있는 오류는 이름만 적는다. 지금 엔진은 Pyodide 314다.
- 61~63단계는 저장 형식과 화면을 바꾸지 않았다. 내용 파일, 주제 목록과 검사만 더했다.
- C17은 59단계의 [C 변수와 자료형](../src/learning/grammar/c/variables.ts)을 본으로 삼는다. 컴파일 경고가 나는 예제는 내용 검사가 거부한다.

### 64단계 · E128~E130 · C17 변수와 자료형, printf와 scanf, 연산자와 형 변환

- [printf와 scanf](../src/learning/grammar/c/inputOutput.ts)와 [연산자와 형 변환](../src/learning/grammar/c/operators.ts)을 열었다.
- C 코드는 [program](../src/learning/grammar/c/program.ts)으로 적는다. main 안의 코드만 쓰면 전체 코드가 된다. 앞에 함수가 없으면 첫 줄은 전체의 4번째 줄이므로 `lines`를 정할 때 주의한다.
- 앱의 실행 환경에서는 `long`과 포인터가 4바이트다. 크기에 따라 답이 달라지는 문제를 만들지 않고 큰 수에는 `long long`을 쓴다.
- `&`를 빠뜨린 scanf, 초기화하지 않은 값, 범위 밖 접근, int 넘침은 앱에서 그럴듯한 값이 나와도 표준에서 정해진 결과가 아니다. 문제의 출력으로 쓰지 않는다.
- `13 <= age <= 19`는 이 컴파일러에서 오류다. 다른 컴파일러에서는 경고일 수 있다.

### 65단계 · E131~E133 · C17 조건문, 반복문, 함수

- [조건문](../src/learning/grammar/c/conditions.ts), [반복문](../src/learning/grammar/c/loops.ts), [함수](../src/learning/grammar/c/functions.ts)를 열었다.
- 경고가 나는 틀린 코드(조건 안의 =, if 뒤의 세미콜론)는 틀린 곳 찾기에 쓴다. 실행 결과가 표준에서 정해져 있는 것만 골랐다.
- 같은 변수를 쓰는 겹친 반복은 안쪽과 바깥쪽 가운데 어느 줄을 고쳐도 되므로 두 줄을 모두 인정한다.
- C의 문자열은 66단계에서 배우므로 이 단계의 문제에는 `%s`와 글자 배열을 쓰지 않았다.

### 66단계 · E134~E136 · C17 배열, 문자열, 포인터

- [배열](../src/learning/grammar/c/arrays.ts), [문자열](../src/learning/grammar/c/strings.ts), [포인터](../src/learning/grammar/c/pointers.ts)를 열었다. C17의 남은 주제는 구조체, 동적 메모리, 헤더와 파일 나누기다.
- 주소 자체를 출력하는 문제는 만들지 않았다. 실행할 때마다 달라질 수 있다.
- 빈칸의 `variants`는 우연히 맞는 답을 가려낼 값으로 정한다. 숫자 세기에서 1223과 21만 넣으면 `n % 5`도 통과해 678을 더했다. 길이 세기는 홀수 길이를 넣어야 두 칸씩 건너뛰는 답을 가려낸다.
- 없는 칸이나 정하지 않은 포인터를 쓰는 오답은 결과가 정해지지 않으므로 검사 표에 넣지 않는다.
- 67단계는 문제가 아니라 기능이다. 68단계의 헤더와 파일 나누기를 실습하려면 먼저 필요하다.

### 67단계 · E137~E139 · 여러 C 소스 파일 컴파일과 연결

- [cSources.ts](../src/engines/cSources.ts)가 파일을 고르고 링크 오류의 자리를 찾는다. [c.worker.ts](../src/workers/c.worker.ts)는 먼저 연 파일만 컴파일한다. 링커가 찾지 못한 이름이 있을 때만 그 이름을 정의한 파일을 더해 다시 컴파일한다. 지금까지 되던 프로그램은 한 번만 컴파일하고 결과도 같다.
- main이 있는 다른 .c는 절대 섞지 않는다. 한 프로젝트에 풀이 파일이 여러 개 있어도 서로 영향을 주지 않는다.
- 같은 이름의 함수가 여러 파일에 있으면 이미 고른 파일과 같은 폴더의 것을 쓴다. 그래도 하나로 정할 수 없으면 고르지 않고 자리를 알려 준다.
- 추적은 연 파일만 기록한다. 다른 파일 안은 실행하지만 단계로 남지 않으며 화면에 그렇게 알려 준다.
- YoWASP의 가상 파일 시스템은 경로의 `..`를 무시한다. 위 폴더의 파일을 포함하는 줄만 컴파일 직전에 맨 위에서 시작하는 경로로 바꾸고 진단의 경로는 되돌린다. 사용자 파일은 바꾸지 않는다.

### 68단계 · E140~E143 · C17 구조체, 동적 메모리, 헤더와 파일 나누기

- [구조체](../src/learning/grammar/c/structs.ts), [동적 메모리](../src/learning/grammar/c/memory.ts), [헤더와 파일 나누기](../src/learning/grammar/c/headers.ts)를 열어 문법 24개 주제 240문제를 마쳤다.
- 여러 파일로 된 코드는 `// ── main.c ──` 줄로 파일을 나눈 글 하나로 적는다. [listing.ts](../src/learning/grammar/listing.ts)가 나누고 잇는다. 한 파일 문제의 형식, 답 확인과 기록은 그대로다. 고칠 줄의 번호는 글 전체에서 센 값이고 화면에는 파일마다 새로 센 번호를 보인다.
- 여러 파일로 푸는 문제는 맨 위에 문제 번호와 같은 폴더를 만든다. 채점할 때는 그 폴더의 .c와 .h를 모두 넘긴다. 이미 있는 폴더는 덮어쓰지 않는다.
- 돌려준 자리를 읽거나 두 번 돌려주는 코드는 결과가 정해지지 않아 문제로 내지 않고 설명과 자주 하는 실수에서 다룬다.
- 검사에 쓰는 [snippetRunner](../tests/fixtures/snippetRunner.ts)가 여러 파일을 함께 넘기도록 고쳤다. 기존 테스트 파일은 고치지 않았다.

### 69단계 · E144~E146 · 개념 설명 보강 · 자료구조 13개 주제

- 설명은 [guides](../src/learning/guides/index.ts)에 주제마다 파일 하나로 있고 주제를 열 때 불러온다. 화면은 [ConceptGuide.tsx](../src/components/ConceptGuide.tsx)다. `guideLoaders`에 없는 주제는 기존 개념만 보여 준다.
- 따라가기의 `rows`는 단계 그림의 단계 번호, 하는 일, 그때의 상태다. [stepState.ts](../tests/fixtures/stepState.ts)가 그림의 자료를 같은 형식의 글로 바꾸고, 다르면 [concept-guides](../tests/concept-guides.test.ts)가 실패한다. 단계를 만드는 [generators.ts](../src/learning/generators.ts)를 고치면 함께 확인된다.
- 확인 문제는 기록하지 않는다. 진도, 일별 기록과 오답 노트에 영향을 주지 않는다.
- 기존의 요약, 개념과 복잡도, 단계 실습, 예제 코드, 연습 문제는 그대로 두었다.

### 70단계 · E147~E149 · 개념 설명 보강 · 알고리즘 15개 주제

- [guides](../src/learning/guides/index.ts)에 알고리즘 15개 주제를 더했다. 화면과 검사는 69단계의 것을 그대로 쓴다.
- 정렬의 견준 횟수와 바꾼 횟수, 퀸을 놓은 횟수처럼 글에 적은 수는 [concept-guide-algorithms](../tests/concept-guide-algorithms.test.ts)가 단계 그림에서 세어 견준다.
- DFS와 BFS의 설명은 작은 번호부터 간다. **그림**을 누르면 큰 번호부터 보던 설정을 작은 번호부터로 되돌린다.
- 71단계부터는 문제은행에 문제를 더한다. [problemBank.ts](../src/learning/problemBank.ts), 숨겨진 테스트, 힌트, 예시 풀이의 관계를 먼저 확인한다.

### 71단계 · E150~E152 · 배열, 문자열, 연결 리스트 문제

- 주제별 문제는 [topicProblems](../src/learning/topicProblems/index.ts)에 주제마다 파일 하나로 있고 주제를 고르거나 풀이 파일을 열 때 불러온다. 번호는 `DS-0104`처럼 주제 두 자리와 문제 두 자리다. 정한 번호는 바꾸지 않는다.
- [spec.ts](../src/learning/topicProblems/spec.ts)의 `InputSpec` 하나로 입력 설명, 시작 코드, 형식 확인과 작은 입력을 만든다. 지문의 범위와 실제 검사가 어긋나지 않는다.
- 대표 문제 24개는 [problemBank.ts](../src/learning/problemBank.ts)에 그대로 있다. 주제별 문제는 `pack`에 숨겨진 테스트, 힌트와 예시 풀이를 함께 담고, 채점과 힌트는 같은 함수를 쓴다.
- 새 문제를 더하면 [topic-problems](../tests/topic-problems.test.ts)가 저절로 검사한다. [느린 계산과 틀린 풀이](../tests/fixtures/topicProblems/reference.ts)를 문제마다 하나씩 적어야 한다.
- 이 앱의 Python은 노드 객체가 수천 개 넘게 이어지면 정리하다 멈출 수 있다. 연결 리스트 문제는 1,000칸까지로 정했다.

### 72단계 · E153~E155 · 이중 연결 리스트, 스택, 큐 문제

- 이중 연결 리스트는 [doublyLinkedList.ts](../src/learning/topicProblems/doublyLinkedList.ts), 스택은 [stack.ts](../src/learning/topicProblems/stack.ts), 큐는 [queue.ts](../src/learning/topicProblems/queue.ts)에 있다. 번호는 DS-04, DS-05, DS-06으로 시작한다.
- 칸이 많은 이중 연결 리스트 문제는 노드 객체 대신 왼쪽과 오른쪽 번호를 담은 배열로 푼다. 71단계에서 정한 노드 1,000칸 제한은 그대로다.
- 출력은 언어마다 512 kB에서 잘린다. 줄이 길어지는 문제는 N을 20,000까지로 줄였다. 새 문제도 가장 큰 답이 이 크기를 넘지 않아야 한다.
- `InputSpec`의 `extra`는 이제 설명, 확인, 작은 입력 맞추기 가운데 필요한 것만 적어도 된다.

### 73단계 · E156~E158 · 원형 큐, 덱, 해시 테이블 문제

- 원형 큐는 [circularQueue.ts](../src/learning/topicProblems/circularQueue.ts), 덱은 [deque.ts](../src/learning/topicProblems/deque.ts), 해시 테이블은 [hashTable.ts](../src/learning/topicProblems/hashTable.ts)에 있다. 번호는 DS-07, DS-08, DS-09로 시작한다.
- C17에는 해시 테이블이 없으므로 번호가 작은 문제는 표시 배열로, 큰 문제는 선형 조사로 만든 표로 푼다. 표의 칸은 262,144개이고 가장 많은 자료의 두 배가 넘는다.
- 주제별 문제는 모두 78개다. 자료구조에서는 힙, 이진 트리, 이진 탐색 트리, 그래프가, 알고리즘에서는 모든 주제가 남아 있다.

### 74단계 · E159~E161 · 힙, 이진 트리, 이진 탐색 트리 문제

- 힙은 [heap.ts](../src/learning/topicProblems/heap.ts), 이진 트리는 [binaryTree.ts](../src/learning/topicProblems/binaryTree.ts), 이진 탐색 트리는 [searchTree.ts](../src/learning/topicProblems/searchTree.ts)에 있다. 번호는 DS-10, DS-11, DS-12로 시작한다.
- 트리 입력은 [treeInput.ts](../src/learning/topicProblems/treeInput.ts)에 있다. i번째 줄에 i번 노드의 두 자식을 적고, 1번이 뿌리다. 깊이는 100칸까지로 정해 두 언어에서 재귀로 풀어도 안전하다. 작은 입력은 번호를 섞어 만든다.
- 이진 탐색 트리는 값을 넣는 순서로 입력을 받는다. 한 줄로 1,000칸까지 길어질 수 있으므로 예시 풀이는 반복문과 스택을 쓴다.
- 힙 문제의 C17 예시 풀이는 같은 넣기와 꺼내기 함수를 쓴다. 자료구조에서는 그래프 9문제만 남았고 78단계에 한다.

### 75단계 · E162~E164 · 선형 탐색, 이진 탐색, 버블 정렬 문제

- 알고리즘 문제의 번호는 `AL-0101`처럼 정했다. 앞의 두 자리는 학습 화면의 알고리즘 순서다. 풀이 파일 이름과 채점 연결은 자료구조와 똑같이 움직인다.
- 선형 탐색은 [linearSearch.ts](../src/learning/topicProblems/linearSearch.ts), 이진 탐색은 [binarySearch.ts](../src/learning/topicProblems/binarySearch.ts), 버블 정렬은 [bubbleSort.ts](../src/learning/topicProblems/bubbleSort.ts)에 있다.
- 정렬 문제는 과정을 묻는다. 한 바퀴, 멈추는 때, 같은 값의 순서를 지문에 모두 정해 두어 `sorted`만으로는 풀리지 않게 했다.

### 76단계 · E165~E167 · 선택 정렬, 삽입 정렬, 병합 정렬 문제

- 선택 정렬은 [selectionSort.ts](../src/learning/topicProblems/selectionSort.ts), 삽입 정렬은 [insertionSort.ts](../src/learning/topicProblems/insertionSort.ts), 병합 정렬은 [mergeSort.ts](../src/learning/topicProblems/mergeSort.ts)에 있다. 번호는 AL-04, AL-05, AL-06으로 시작한다.
- 71~76단계에서 더한 주제별 문제는 모두 162개다. 남은 주제는 자료구조의 그래프와 알고리즘의 재귀, 퀵 정렬, 힙 정렬, DFS, BFS, 다익스트라, 동적 계획법, 그리디, 백트래킹이다.
- 작은 입력의 느린 계산에는 가능한 모든 줄을 찾아보는 방법을 쓴 문제가 있다. 입력이 커지면 아주 느려지므로 `small`의 범위를 늘릴 때 주의한다.

### 77단계 · E168~E170 · 재귀, 퀵 정렬, 힙 정렬 문제

- 퀵 정렬은 [quickSort.ts](../src/learning/topicProblems/quickSort.ts), 힙 정렬은 [heapSort.ts](../src/learning/topicProblems/heapSort.ts), 재귀는 [recursion.ts](../src/learning/topicProblems/recursion.ts)에 있다. 번호는 학습 화면의 순서대로 퀵 정렬이 AL-07, 힙 정렬이 AL-08, 재귀가 AL-09다.
- `InputSpec`의 목록에 `width`를 적으면 칸의 범위가 모두 같은 표가 된다. 열 수는 첫 줄의 값에서 읽는다. 78단계의 격자 문제도 이것을 쓴다.
- 재귀 문제는 깊이가 100번 안팎을 넘지 않는다. 퀵 정렬에서 정렬된 긴 줄을 나누는 문제는 Python 예시 풀이가 재귀 대신 목록을 쓴다.

### 78단계 · E171~E173 · 그래프, DFS, BFS 문제

- 그래프는 [graph.ts](../src/learning/topicProblems/graph.ts), DFS는 [depthFirst.ts](../src/learning/topicProblems/depthFirst.ts), BFS는 [breadthFirst.ts](../src/learning/topicProblems/breadthFirst.ts)에 있다. 번호는 DS-13, AL-10, AL-11이다.
- 그래프 입력은 [graphInput.ts](../src/learning/topicProblems/graphInput.ts)의 `graphSpec` 하나로 만든다. 정점과 간선의 이름, 방향, 가중치, 모두 이어져 있는지를 적으면 입력 설명과 형식 확인, 작은 입력이 함께 나온다. 제 자신으로 가는 간선과 겹치는 간선은 언제나 거부한다.
- 깊이 들어가는 문제는 정점이 300개를 넘지 않는다. 격자 문제는 재귀 대신 스택이나 큐를 쓴다. 이 크기는 브라우저의 두 엔진에서 채점과 추적이 모두 되는 크기다.

### 79단계 · E174~E177 · 다익스트라, 동적 계획법, 그리디, 백트래킹 문제

- 다익스트라는 [dijkstra.ts](../src/learning/topicProblems/dijkstra.ts), 동적 계획법은 [dynamic.ts](../src/learning/topicProblems/dynamic.ts), 그리디는 [greedy.ts](../src/learning/topicProblems/greedy.ts), 백트래킹은 [backtracking.ts](../src/learning/topicProblems/backtracking.ts)에 있다. 번호는 AL-12~AL-15다.
- 다익스트라 문제의 두 언어 예시 풀이는 같은 앞부분을 나눠 쓴다. 앞부분을 고치면 아홉 문제가 함께 바뀐다. `busier`는 작은 입력에 길을 더 놓아 고를 길이 여럿인 때를 늘린다.
- 3차 개발은 여기서 끝난다. 문법 24개 주제의 240문제와 자료구조·알고리즘 28개 주제의 새 문제 256개를 만들었다. 문제를 고치거나 더할 때는 주제 파일과 `tests/fixtures/topicProblems`의 느린 계산을 함께 고친다.

### 80단계 · E178~E180 · 알고리즘 효율 분석

- 횟수 자료는 [efficiency](../src/learning/efficiency/index.ts)에 있다. 주제마다 크기, 세는 것, 방법, 이론의 모양과 설명을 적고 `count`가 화면의 횟수를, `code`가 같은 횟수를 출력하는 Python과 C17 프로그램을 만든다. 셋 중 하나를 고치면 나머지도 고쳐야 하며 검사가 어긋난 줄을 알려 준다.
- 화면은 [EfficiencyLab.tsx](../src/components/EfficiencyLab.tsx)다. [EfficiencySection.tsx](../src/components/EfficiencySection.tsx)가 열었을 때만 받아 오므로 첫 화면의 묶음은 약 2 kB만 늘었다.
- 보고 있던 크기와 예측은 저장하지 않는다. 진도, 일별 기록과 백업 형식은 그대로다.

### 81단계 · E181~E184 · 모의시험 모드

- 시험의 상태는 [records.ts](../src/learning/exam/records.ts)의 순수 함수로만 바꾼다. 치르는 중인 시험은 `current`, 끝난 시험은 `results`에 있다. 제출하는 순간의 코드를 `handed.codes`에 거두고 채점은 이 코드로만 한다.
- 문제는 [draw.ts](../src/learning/exam/draw.ts)가 고르고 [grade.ts](../src/learning/exam/grade.ts)가 채점한다. 화면은 [ExamDialog.tsx](../src/components/ExamDialog.tsx), 위쪽 줄은 [ExamBar.tsx](../src/components/ExamBar.tsx), 시간과 채점의 흐름은 [useExam.ts](../src/components/useExam.ts)에 있다.
- 시험에 나온 문제는 채점이 끝날 때까지 문제은행과 채점 화면에서 힌트, 해설, 예시 풀이와 숨겨진 테스트가 닫힌다. 다른 문제에는 영향이 없다.
- 시험의 풀이는 `AL-1201_exam3.py`처럼 시험 번호가 붙은 새 파일이다. 시험이 끝난 뒤에는 보통의 풀이 파일처럼 쓸 수 있다.

### 82단계 · E185~E188 · 나만의 문제 만들기

- 내 문제는 [records.ts](../src/learning/own/records.ts)의 순수 함수로만 바꾼다. 번호는 `MY-0001`부터이고 지운 번호를 다시 쓰지 않는다. 풀이 파일이 다른 문제에 이어지지 않게 하려는 것이다.
- `toProblem`이 문제은행의 `CodingProblem`으로 바꾸므로 채점, 풀이 파일과 문제 화면은 기존 코드를 그대로 쓴다. `problem.own`이 있으면 내 문제다. 해설, 조건별 도움말과 다른 입력 찾기는 내 문제에 없다.
- 받은 파일은 [exchange.ts](../src/learning/own/exchange.ts)가 검사한다. 저장한 자료, 백업과 받은 파일이 모두 같은 `issuesOf` 규칙을 지난다. 받은 풀이를 저절로 실행하지 않는다.
- 화면은 [OwnDialog.tsx](../src/components/OwnDialog.tsx)와 [OwnEditor.tsx](../src/components/OwnEditor.tsx)다. 쓰는 중인 내용은 `draft` 하나에만 저장하므로, 다른 문제를 고치려면 먼저 저장하거나 버려야 한다.
- 모의시험은 내 문제를 고르지 않는다. 넣으려면 약한 분야의 계산과 문제를 지웠을 때의 결과 표시를 먼저 정한다.

### 83단계 · E189~E192 · Python 패키지 관리

- 패키지 목록은 [catalog.json](../src/engines/packages/catalog.json)에, 파일의 주소·크기·해시는 [files.json](../src/engines/packages/files.json)에 있다. 손으로 고치지 않는다. Pyodide를 올리면 같은 버전의 전체 배포본을 받아 `node scripts/update-packages.mjs <폴더> <글꼴>`로 다시 만든다. 이 명령은 모든 예제를 실제로 실행해 확인한다.
- 파일은 jsDelivr에서 받아 `code-studio-packages:<앱 경로>` 캐시에 둔다. 엔진 캐시와 이름이 달라 앱을 업데이트해도 지워지지 않는다. 해시가 지금 목록과 다르면 쓰지 않는다.
- [load.ts](../src/engines/packages/load.ts)가 실행할 파일에서 이어지는 import를 살펴 필요한 패키지만 `/home/pyodide/packages`에 푼다. 불러오는 시간은 실행 제한 시간에 넣지 않는다. 이름이 같은 내 모듈이 있으면 내 것이 먼저다.
- 받은 패키지의 값은 [pythonTracer.ts](../src/engines/pythonTracer.ts)의 `package_of`로 알아보고 안쪽 속성을 열지 않는다. 배열만 앞 40칸을 옮겨 담는다.
- PyPI의 다른 패키지는 받지 않는다. 엔진과 맞는지와 내용을 미리 확인할 수 없기 때문이다.

### 84단계 · E193~E196 · 프로젝트 변경 이력과 버전 비교

- 이력은 [records.ts](../src/storage/history/records.ts)의 순수 함수로만 바꾼다. 프로젝트마다 IndexedDB meta의 `history:<프로젝트 번호>` 한 항목이고, 같은 글은 `texts`에 한 번만 담는다.
- 언제 남길지는 [useHistory.ts](../src/storage/useHistory.ts)가 정한다. 파일이 바뀐 뒤에 바뀌기 바로 전의 모습을 남긴다. 실패해도 본문 저장에는 영향이 없고 사용자에게 알리지 않는다.
- `changeHistory`는 읽고 쓰기를 한 트랜잭션에서 한다. `savedAt`을 바꾸지 않으므로 최신 사본을 고르는 규칙과 섞이지 않는다.
- 되돌리기는 지금 모습을 버전으로 남긴 뒤에만 한다. 남기지 못하면 파일을 바꾸지 않는다.
- 파일별 복구 지점은 그대로다. 첫 편집 전 내용 하나를 지키는 마지막 안전장치이고 이력을 지워도 남는다.

### 85단계 · E197~E200 · 개인 교재 만들기

- 교재는 [records.ts](../src/textbook/records.ts)의 순수 함수로만 바꾼다. 교재마다 IndexedDB meta의 `book:<교재 번호>` 한 항목이다. 세션에 넣지 않으므로 코드를 입력할 때마다 함께 저장되지 않는다.
- 화면과 내보낸 파일은 [page.ts](../src/textbook/page.ts)가 만든 같은 조각을 쓴다. 글은 언제나 글로만 다루고 HTML로 해석하지 않는다. 모양은 [page.css](../src/textbook/page.css) 하나를 함께 쓴다.
- 실행 장면은 [scene.ts](../src/textbook/scene.ts)가 보이는 값만 글자로 옮긴다. 추적 기록과 주소는 담지 않는다.
- `exportAllProjectsAsZip`의 네 번째 인자가 교재를 읽는다. 읽지 못하면 교재 없이 백업하고 화면에 알린다.
- 복원할 때 바꾸는 교재는 같은 트랜잭션 안에서 복원 전 사본에 옮긴다. 화면에서 먼저 읽게 하면 복원의 순서가 달라진다.
- vitest는 CSS를 비우므로 page.css만 [vitest.config.ts](../vitest.config.ts)에서 읽게 했다.

### 86단계 · E201~E205 · SQL 실습

- SQL은 [runner.ts](../src/sql/runner.ts)의 Python 코드가 표준 라이브러리의 `sqlite3`로 실행한다. 워커를 고치지 않고 `runSnippets`에 JSON을 표준 입력으로 넣는다. 결과와 바뀐 상태를 합쳐 출력 한도 512 KB 안에 들어야 하므로 크기 상수를 함께 본다.
- 데이터베이스는 파일이 아니라 SQL 글이다. 실행할 때마다 메모리에 새로 만들고, 바뀌었을 때만 `iterdump`로 돌려받아 IndexedDB meta의 `sql:<번호>`에 저장한다.
- 과정 보기는 [query.ts](../src/sql/query.ts)가 질의를 절로 나누어 작은 질의를 만들고, 계산은 모두 SQLite가 한다. 화면에 보일 모양은 [steps.ts](../src/sql/steps.ts)가 만든다.
- 문제는 [topics](../src/sql/topics/index.ts)에 있다. 번호는 적은 차례로 붙으므로 사이에 끼우지 않고 뒤에만 더한다. 채점은 보이는 자료와 `twist`를 더한 자료로 두 번 한다. 자료를 고치면 sql 테스트의 외워 적은 답 검사를 다시 본다.
- 문제 기록은 문법 기록과 같은 모양이고 세션의 `sql`에 따로 둔다. `readGrammar`의 세 번째 인자로 번호의 앞 글자를 구분한다.
- `replaceWorkspaceInDB`의 여덟 번째, `exportAllProjectsAsZip`의 다섯 번째 인자가 실습 자료다.

### 87단계 · E206~E210 · Apple Pencil 필기

- 필기는 [ink.ts](../src/textbook/ink.ts)가 획마다 글자 하나의 줄로 적는다. 첫 두 글자가 색과 굵기, 나머지가 점의 움직임이다. 형식을 바꾸면 이전 교재를 읽지 못하므로 색과 굵기의 번호를 옮기지 않는다.
- 필기는 교재 조각의 `ink`에 있다. 조각을 옮기면 따라가고, 내용을 고쳐도 남는다.
- 종이의 폭은 680픽셀로 고정한다. 화면에서는 크기만 바꾸고 줄을 다시 나누지 않는다. [page.css](../src/textbook/page.css)의 `.bk-sheet`에서 글꼴 크기나 여백을 바꾸면 이전 필기의 자리가 모두 어긋난다.
- [InkBoard.tsx](../src/components/InkBoard.tsx)는 화면을 넘기는 일을 브라우저에 맡기고, 펜이 닿은 터치만 막는다. React의 터치 이벤트로는 막을 수 없어 요소에 직접 듣는다.
- 학습 그림은 [lesson.ts](../src/textbook/lesson.ts)가 화면의 SVG를 밝은 색의 PNG로 바꾼다. 표와 재귀처럼 SVG가 아닌 단계는 글자로 담는다. 새 그림 종류를 더하면 여기도 확인한다.

### 88단계 · E211~E215 · 통합 검증과 안정화

- [backups](../tests/fixtures/backups)에는 배포했던 앱을 실제로 열어 편집하고 내려받은 전체 백업이 있다. 고치거나 다시 만들지 않는다. 다음에 배포하면 그 버전의 백업을 하나 더 넣고 [compat](../tests/compat.test.ts)의 목록에 더한다.
- 이전 버전의 확인은 두 가지다. 같은 브라우저에서 앱만 바꾸는 업데이트와, 내려받은 백업을 새 브라우저에서 여는 복원이다. 저장 형식을 바꾸면 둘 다 다시 한다.
- 로컬 서버로 업데이트를 시험할 때는 새 빌드의 파일 시각이 옛 빌드보다 늦어야 한다. 아니면 서버가 바뀌지 않았다고 답해 업데이트되지 않는다.
- [BookPage.tsx](../src/components/BookPage.tsx)의 `.ink-fit`은 줄인 종이의 크기만큼만 자리를 차지하게 하는 틀이다. 없애면 좁은 화면에서 종이가 옆으로 밀린다.
- 실제 iPad의 결과는 [iPad 확인표](user/IPAD_CHECK.md)의 번호로 받는다.

### 89단계 · E216~E220 · 백업 합치기

- 합치는 규칙은 [merge](../src/storage/merge)의 순수 함수에 있다. [files.ts](../src/storage/merge/files.ts)는 프로젝트와 파일, [records.ts](../src/storage/merge/records.ts)는 학습 기록과 내 문제, [plan.ts](../src/storage/merge/plan.ts)는 전체를 맡는다. 화면은 [MergeDialog](../src/components/MergeDialog.tsx)다.
- 반드시 지킬 것은 두 가지다. 저절로 지우지 않는다. 같은 백업을 두 번 합쳐도 결과가 같다. 새 기록을 만들면 두 규칙에 맞게 합치는 함수를 더하고 [merge](../tests/merge.test.ts)의 실제 백업 검사를 통과시킨다.
- 고른 쪽의 고친 시각을 반대쪽보다 늦게 적는다. 그래야 합친 백업을 처음 기기에 다시 합칠 때 고른 것이 뒤집히지 않는다.
- 저장은 전체 복원과 같은 길을 쓴다. `useWorkspace`의 `replaceWith`가 복원 전 사본을 남기고 한 번에 바꾼다. 복원의 "누르면 곧바로 교체" 순서는 그대로다.
- 88단계의 백업은 87단계와 항목이 같아 [backups](../tests/fixtures/backups)에 더하지 않았다.

### 90단계 · E221~E224 · 화면 설명 보기

- 설명은 [topics.ts](../src/help/topics.ts)에, 번호와 카드의 자리는 [place.ts](../src/help/place.ts)에, 자리를 재는 일은 [measure.ts](../src/help/measure.ts)에 있다. 화면은 [HelpGuide](../src/components/HelpGuide.tsx)다.
- 단추에는 `data-help`, 구역에는 `data-help-zone`을 단다. 단추를 더하거나 없애면 표시와 설명을 함께 고친다. 한쪽만 고치면 [help](../tests/help.test.ts)가 실패한다.
- 같은 표시를 여러 단추에 달면 하나로 묶어 설명한다. 화면에서 숨긴 단추는 저절로 빠지고 번호가 다시 매겨진다.
- 여는 동안 접힌 목록과 패널을 펴고, 닫으면 처음 모습으로 돌린다. 저장하는 항목을 새로 만들지 않았다.
- 시안 B 따라 하기와 C 찾아보기는 만들지 않았다. 로드맵의 후보에 있다.

### 91단계 · E225~E229 · 창 안쪽 설명

- 창의 설명은 [windows.ts](../src/help/windows.ts)에 있다. 창에는 `data-guide-zone`, 단추에는 `data-guide`를 단다. 본 화면의 `data-help`와 이름을 나누어 90단계의 검사를 그대로 둔다.
- 창의 머리말에 [HelpButton](../src/components/HelpButton.tsx)을 넣는다. 창을 새로 만들거나 단추를 더하면 표시와 설명을 함께 고친다. 한쪽만 고치면 [help-windows](../tests/help-windows.test.ts)가 실패한다.
- 한 창의 여러 화면은 한 목록에 적고, 화면에 있는 것만 번호를 매긴다. 문제 설명과 풀이 시작은 문제은행, 모의시험과 내 문제가 같은 글을 쓴다.
- 창에서는 같은 단추가 카드마다 되풀이되므로 처음 보이는 하나만 가리킨다. 본 화면에서는 `first`를 단 항목만 그렇게 한다.
- 설명은 창 밖(body)에 그린다. 창의 단추 모양을 물려받지 않고, 누른 것과 Escape가 창으로 올라가지 않는다.

### 92단계 · E230~E235 · 오늘의 복습

- 규칙은 [today.ts](../src/learning/today.ts)에 순수 함수로 있다. 문법, SQL, 오답 노트와 시험의 기록에서 틀린 문제를 찾고, 이 기능의 기록에는 다시 낼 날만 적는다. 원래 기록의 형식은 바꾸지 않았다.
- 답한 화면은 [useToday](../src/components/useToday.ts)의 `AnsweredContext`로 결과만 알린다. 새 문제 화면을 만들면 `useAnswered()`를 한 번 부른다. 번호는 `grammar:PY-0101`, `sql:SQL-0101`, `note:…`, `bank:CS-101` 모양이다.
- 오늘 몫은 처음 답할 때 저장하고 하루 동안 바꾸지 않는다. 그 전에는 볼 때마다 다시 계산한다.
- 카드보다 나중에 틀린 기록이 있으면 그것부터 다시 센다. 그래서 이전 버전에서 쓴 기록이나 합친 기록도 따로 옮기지 않는다.
- 복습용 풀이 파일은 [todayFiles](../src/learning/todayFiles.ts)의 이름을 쓴다. 이 이름의 파일을 열면 위쪽에 돌아가는 줄이 나온다.
- 창이 하나 늘어 [help-windows](../tests/help-windows.test.ts)의 창 목록에 한 줄을 더했다. 다른 기존 테스트 파일은 수정하지 않았다.

### 93단계 · E236~E240 · 코드 읽기 시험

- 기록과 규칙은 [records](../src/learning/reading/records.ts), 문제 고르기와 채점은 [draw](../src/learning/reading/draw.ts)에 순수 함수로 있다. 세션에 `readings`를 더했고 코드 쓰기 시험의 `exams`는 그대로다.
- 문제 화면은 문법의 `GrammarQuestion`에 `mode`를 주어 쓴다. `paper`는 답만 받고 `review`는 해설을 보여 준다. 시험지에서는 출력의 줄 수를 짐작하지 못하게 답 칸의 높이를 고정한다.
- 앱과 잇는 부분은 [useReading](../src/components/useReading.ts)이다. 바로 채점할 수 있는 문제를 먼저 적고, 실행이 필요한 빈칸은 뒤에 한다. 실행하지 못하면 답을 둔 채 이어서 채점하기를 보여 준다.
- 치르는 중인 시험의 문제는 `testLocked`로 문법 화면과 오늘의 복습에서 가린다.
- 시계는 [exam/records](../src/learning/exam/records.ts)의 `remaining`과 `isPaused`를 함께 쓴다.
- 창이 하나 늘어 [help-windows](../tests/help-windows.test.ts)의 창 목록에 한 줄을 더했다. 다른 기존 테스트 파일은 수정하지 않았다.

### 94단계 · E241~E245 · 내 문제로 모의시험

- 시험 결과의 문제 기록 `ExamItem`에 `own`을 더했다. 문제의 제목, 만든 시각과 관련 주제가 들어 있다. 번호가 같아도 만든 시각이 다르면 다른 문제다. [records](../src/learning/exam/records.ts)의 `isSameProblem`이 판단한다.
- `examProblems`는 없어진 내 문제 자리에 `gone` 표시가 있는 문제를 채운다. 시험을 치르는 사이에 문제가 없어져도 남은 문제를 풀고 채점할 수 있다. `gone`인 문제의 시작 코드나 숨겨진 테스트를 읽지 않는다.
- 내 문제만 낼 때는 [ExamDialog](../src/components/ExamDialog.tsx)가 고른 문제를 바로 시험으로 만들고 `drawProblems`를 쓰지 않는다. 섞어 낼 때만 뽑는다.
- [merge/plan](../src/storage/merge/plan.ts)에서 번호가 바뀐 내 문제를 시험 결과와 오늘의 복습에도 옮겨 적는다. 92단계의 복습 기록에 빠져 있던 처리다.
- 기존 테스트 파일은 수정하지 않았다.

### 95단계 · E246~E250 · 사용법 찾아보기

- 찾을 내용은 [find](../src/help/find.ts)에 모았다. 설명 글은 90~91단계의 topics와 windows를 그대로 쓰고, 여기에는 위치(`place`), 여는 방법(`at`)과 늘 보이지 않는 단추가 나오는 때(`mainNeeds`, `windowNeeds`)만 적는다.
- 새 단추에 설명을 더할 때 그 단추가 늘 보이지 않으면 나오는 때도 적는다. 적지 않으면 화면이 넓거나 내용이 있을 때 나온다는 말이 대신 나온다.
- App의 `goToHelp`가 화면을 연다. 본 화면은 `HelpGuide`의 `start`로, 창은 `WindowLanding`으로 가리킨다. 창이 열린 뒤에 띄워야 설명이 창보다 위에 놓인다.
- 백업 미리보기와 합치기는 파일을 고르기 전에 열 수 없다. 설정의 백업 불러오기를 대신 가리킨다. 시험을 치르는 중이면 시험 화면을 연다.
- 문제은행, 대시보드와 오답 노트는 학습 패널 안에 있어 `LearningPanel`의 `enter`로 연다.

### 96단계 · E251~E255 · 따라 하기 안내

- 순서와 판단은 [tours](../src/help/tours.ts)에 순수한 값과 함수로 있다. 각 단계의 `at`은 90단계의 `data-help`이고, `done`은 단계를 시작할 때의 모습과 지금을 견준다.
- 화면은 [TourGuide](../src/components/TourGuide.tsx)가 그린다. 대화상자가 아니며 테두리는 누르는 것을 막지 않는다. 앱의 상태는 App이 `state`로 넘긴다.
- 연습 프로젝트는 `useWorkspace`의 `beginPractice`와 `endPractice`가 맡는다. 열린 탭, 최근 파일과 언어를 기억했다가 되돌린다. 자기가 만든 프로젝트만 지운다.
- 어디까지 했는지는 저장하지 않는다. 새 저장 항목이 없다.
- 단추의 자리나 이름을 바꾸면 tours의 설명도 함께 고친다. [tour](../tests/tour.test.ts)가 가리키는 단추가 있는지 검사한다.

### 97단계 · E256~E260 · JavaScript 실행

- `Language`에 `javascript`를 더했다. 설명과 문제는 `StudyLanguage`(두 언어)를 쓴다. 확장자, 이름과 파일로 언어 찾기는 [languages](../src/engines/languages.ts)만 쓴다. `python이 아니면 C`라고 가르는 코드를 새로 쓰지 않는다.
- 실행기는 [runner](../src/engines/js/runner.ts)다. 타이머, `setImmediate`, `nextTick`과 입력을 직접 차례로 돌린다. Node.js에서도 돌므로 테스트가 실제 `node`와 출력을 견준다.
- [inspect](../src/engines/js/inspect.ts)는 Node.js의 `util.inspect`를 옮긴 것이다. 고치면 `js-inspect` 테스트가 실제 결과와 3,000개를 견준다.
- 워커는 실행 한 번마다 버린다. 배포한 앱에서는 모듈이 아닌 워커이고 `importScripts`로 사용자 코드를 불러온다. WebKit이 `eval` 코드의 오류 줄을 알려 주지 않기 때문이다. [vite 설정](../vite.config.ts)이 이 워커를 함수로 감싼다.
- `react-dom/client`를 vendor 묶음으로 옮겨 앱의 첫 파일이 490 kB에서 278 kB로 줄었다.
- `acorn`과 `@codemirror/lang-javascript`를 의존성에 더했다. 앞의 것은 워커에, 뒤의 것은 JavaScript 파일을 처음 열 때만 불러온다.

### 98단계 · E261~E265 · JavaScript 실행 추적

- [instrument](../src/engines/js/instrument.ts)가 끼워 넣을 글의 자리를 정하고 [tracer](../src/engines/js/tracer.ts)가 단계를 남긴다. 끼워 넣는 이름은 모두 `__cs_`로 시작한다. 사용자의 이름과 겹치지 않게 **짧은 이름을 새로 쓰지 않는다.** 처음에 `n`을 썼다가 사용자의 `n`을 가렸다.
- 단계의 모양과 뜻은 Python과 같다. 줄을 실행하기 직전의 값이고, 파일 맨 바깥은 `<전역>`이다. 화면은 `language === 'c'`인지로만 가른다. Python인지로 가르면 JavaScript가 C17처럼 보인다.
- [values](../src/engines/js/values.ts)는 접근자와 사용자의 함수를 부르지 않는다. 값을 적는 동안에는 `busy`로 추적을 멈춘다.
- 조건은 두 곳에서 계산한다. 실행 중에는 진짜 값을, 기록을 찾을 때는 [jsRecord](../src/components/jsRecord.ts)로 적어 둔 값을 읽고, 계산은 [condition](../src/engines/js/condition.ts) 하나가 한다.
- 오류의 열은 [columnFinder](../src/engines/js/modules.ts)가 원래 코드의 자리로 되돌린다.
- 파일을 확장자로 가르는 코드가 App에 남아 있어 중단점이 켜지지 않던 것을 Chrome에서 찾았다. `runnableLanguage`만 쓴다.

### 99단계 · E266~E270 · JavaScript로 문제 풀기

- 문제, 시험, 내 문제와 복습의 언어는 `Language`(셋)다. `StudyLanguage`(둘)는 문법, 코드 읽기, 예측 실습과 알고리즘 설명에만 쓴다. 언어 목록은 [languages](../src/engines/languages.ts)의 `allLanguages`를 돈다.
- 시작 코드는 [problemSolve](../src/learning/problemSolve.ts)가 입력 모양에서 만든다. 변수 이름은 세 언어가 같다. 새 문제를 더하면 `js` 풀이도 적어야 타입 검사가 통과한다.
- 예시 풀이가 함께 쓰는 `Heap`, `Node`, `find` 등은 [jsParts](../src/learning/jsParts.ts)에 있다. 고치면 그 조각을 쓰는 풀이가 모두 바뀐다.
- 주의할 점은 풀이에 쓴 것을 보고 [modelAnswers](../src/learning/modelAnswers.ts)의 `cautions`에서 두 개까지 고른다. 문제마다 따로 적지 않았다.

### 100단계 · E271~E275 · 틀린 풀이 고치기

- 틀린 풀이는 [exercises](../src/learning/fix/exercises.ts)에 예시 풀이에서 바꿀 곳만 적는다. [engine](../src/learning/fix/engine.ts)의 `wrongCode`가 그때그때 만든다. 예시 풀이를 고치면 바꿀 곳이 정확히 한 번 나오는지 검사가 잡아낸다.
- `causes`의 맨 앞이 맞는 까닭이다. 화면의 순서는 문제 번호로 섞는다.
- 파일은 `번호_고치기.확장자`다. 문제은행의 파일 이름 규칙에 그대로 들어맞아 채점, 숨겨진 테스트와 결과 비교를 새로 만들지 않았다. `fixIdOf`로 알아보고, 이 파일의 채점은 `fixes`에만 적는다.
- 새로 더할 때는 예시를 모두 통과하고, 숨겨진 테스트에서 틀리고, 작은 입력 30개 안에서 달라져야 한다. [fix-exercises](../tests/fix-exercises.test.ts)가 세 언어로 확인한다.
- 창이 하나 늘어 [help-windows](../tests/help-windows.test.ts)의 창 목록에 한 줄을 더했다. 다른 기존 테스트 파일은 수정하지 않았다.

### 101단계 · E276~E280 · AI 문제 받기

- 요청문과 자주 틀린 주제는 [request](../src/learning/ask/request.ts), 붙여넣은 글 읽기는 [read](../src/learning/ask/read.ts), 실행 검사는 [check](../src/learning/ask/check.ts)에 있다. 화면은 [AskDialog](../src/components/AskDialog.tsx) 하나다.
- 답의 형식 이름은 `code-studio-ai-v1`이다. 사람끼리 주고받는 `code-studio-problems-v1`과 다르다. 출력은 AI가 적은 것을 쓰지 않고 실행한 결과로 채운다. 예시에 적힌 출력은 지문과 풀이가 맞는지 보는 데만 쓴다.
- AI의 Python 코드는 저절로 실행하므로 허용한 표준 모듈만 쓰는지 먼저 본다. 이 검사는 실수를 막는 것이며 완전한 격리가 아니다. JavaScript 엔진은 통신과 저장을 이미 막아 두었다.
- 받은 문제는 `OwnProblem`에 `from: "ai"`가 붙는다. 없던 선택 필드라 이전 백업과 앱에서도 읽힌다.
- 두 번째 풀이 `check`는 검사에만 쓰고 저장하지 않는다.
- 창이 하나 늘어 [help-windows](../tests/help-windows.test.ts)의 창 목록에 한 줄을 더했다. 다른 기존 테스트 파일은 수정하지 않았다.

### 102단계 · E281~E286 · CS 이론 틀과 운영체제

- 과목과 주제는 [subjects](../src/learning/cs/subjects.ts)의 `csSubjects`와 `csLoaders`에만 적는다. 화면, 기록, 복습, 백업과 합치기는 이 목록을 돈다. 과목 번호는 다른 문제의 앞 글자(CS, DS, AL, MY, PY, C, SQL)와 겹치면 안 된다.
- 내용은 주제마다 파일 하나다. 모양은 [types](../src/learning/cs/types.ts)의 `CsContent`이고 문제는 다섯 종류다. 채점은 [check](../src/learning/cs/check.ts)에 있다.
- 직접 해 보기는 [CsSims](../src/components/CsSims.tsx)의 `csSims`에 주제 번호로 잇는다. 걸음마다 물음, 고를 것과 답을 적은 `WalkStep`을 만들면 [CsWalk](../src/components/CsWalk.tsx)가 묻고 되돌린다. 없는 주제는 설명과 문제만 나온다.
- 계산은 [engine](../src/learning/cs/os/engine/schedule.ts) 폴더에 화면과 따로 있다. 계산 문제의 답은 [cs-content](../tests/cs-content.test.ts)가 이 계산으로 확인한다. 새 계산 문제를 더하면 검사도 더한다.
- 기록은 `GrammarBook`을 함께 쓰고 세션의 `theory`에 담는다. 복습의 갈래는 `cs`다. 설정의 `showTheory`가 false면 단추, 이동 목록과 복습에서 뺀다.
- 설정의 새 칸에는 사용법 번호를 붙이지 않았다. 기존 검사가 설정 창의 번호 수를 정해 두었기 때문이다.
- 창이 하나 늘어 [help-windows](../tests/help-windows.test.ts)의 창 목록에 한 줄을 더했다. 다른 기존 테스트 파일은 수정하지 않았다.

### 103단계 · E287~E292 · 컴퓨터 구조

- 과목을 더할 때는 [subjects](../src/learning/cs/subjects.ts)에 과목과 주제를 적고, [CsDialog](../src/components/CsDialog.tsx)의 `sims`에 실습 파일을 과목 번호로 잇는다. 실습 파일은 과목마다 따로 불러온다.
- 컴퓨터 구조의 내용은 [arch](../src/learning/cs/arch/bits.ts) 폴더, 계산은 그 안의 engine 폴더, 화면은 [CsArch](../src/components/CsArch.tsx)에 있다.
- 옆으로 밀리는 그림은 `cs-scroll` 안에 두고 지금 칸에 `data-now`나 `data-stage`를 붙이면 [CsWalk](../src/components/CsWalk.tsx)가 그 칸이 보이게 민다. 왼쪽 이름은 제자리에 남는다.
- [cs-subjects-ui](../tests/cs-subjects-ui.test.ts)는 운영체제가 아닌 모든 과목의 주제를 저절로 열어 본다. 과목을 더하면 건수가 늘어난다.
- [cs-content](../tests/cs-content.test.ts)의 두 줄은 과목이 하나라고 정해 두어서 과목 수에 맞게 고쳤다. 확인하는 내용은 줄이지 않았다. 다른 기존 테스트 파일은 수정하지 않았다.

### 104단계 · E293~E298 · 네트워크

- 네트워크의 내용은 [net](../src/learning/cs/net/layers.ts) 폴더, 계산은 그 안의 engine 폴더, 화면은 [CsNet](../src/components/CsNet.tsx)에 있다.
- 고를 것을 만들 때는 [walk](../src/learning/cs/walk.ts)의 `numbered`(수)와 `listed`(글)를 쓴다. 겹치는 것과 음수를 빼고 바른 것의 자리를 돌려준다.
- 라우팅의 새 값은 거리가 겹치지 않는 것만 쓴다. 겹치면 확정되는 차례와 넘길 곳의 답이 여럿이 된다.
- 기존 테스트 파일은 수정하지 않았다. [cs-content](../tests/cs-content.test.ts)와 [cs-subjects-ui](../tests/cs-subjects-ui.test.ts)는 과목 목록을 돌므로 저절로 늘었다.

### 105단계 · E299~E305 · 데이터베이스

- 서술형은 `form: "essay"`이고 모범 답안(`lines`)과 기준마다의 점수(`marks`)를 적는다. 답은 쓴 글과, 고른 기준의 번호 두 가지다. 채점은 [check](../src/learning/cs/check.ts)의 `gradeCs`가 점수를 더해 정한다.
- 서술형은 다른 과목에도 넣을 수 있다. 문제 파일에 적으면 화면과 기록이 따라온다. 검사가 만점과 기준의 수를 확인하는 것은 데이터베이스뿐이므로 [cs-data](../tests/cs-data.test.ts)의 검사도 넓힌다.
- 데이터베이스의 내용은 [data](../src/learning/cs/data/keys.ts) 폴더, 계산은 그 안의 engine 폴더, 화면은 [CsData](../src/components/CsData.tsx)에 있다.
- 정규화의 표는 [split](../src/learning/cs/data/engine/split.ts)에 정해 두었다. 새 표를 더하면 열이 정말로 정해지는지, 다시 이으면 원래 표가 되는지를 검사가 확인한다.
- [cs-content](../tests/cs-content.test.ts)의 세 줄을 고쳤다. 문제 종류의 수(5에서 6), 없는 과목의 예(DB에서 ZZ), 서술형의 바른 답을 만드는 줄이다. 확인하는 내용은 줄이지 않았다. 다른 기존 테스트 파일은 수정하지 않았다.
- SQL 실습과는 화면을 잇지 않았다. 설명에 이름만 적었다.

### 106단계 · E306~E312 · 손으로 추적하기

- 표는 [sheet](../src/learning/hand/sheet.ts)의 `sheetOf`가 실행 기록에서 만든다. 한 줄은 값이 바뀐 줄이다. Python과 JavaScript는 줄을 실행하기 전에, C는 실행한 뒤에 기록하므로 그 차이를 여기서 맞춘다.
- C에서는 `if`와 마지막 반복 검사가 기록에 없다. 어느 줄에서 바뀌었는지 하나로 정할 수 없으면 짐작하지 않고 그 앞까지만 표로 만든다.
- 문제는 [exercises](../src/learning/hand/exercises.ts)에, 정답 표는 [sheets](../src/learning/hand/sheets.ts)에 있다. 정답 표는 실제 추적으로 만든 것이므로 손으로 고치지 않는다. 코드를 바꾸면 [hand-exercises](../tests/hand-exercises.test.ts)가 다르다고 알려 주며, 이때 다시 만든다.
- 채점은 `judge`가 위에서부터 견주어 처음 틀린 줄에서 멈춘다. 답은 문구에 넣지 않는다.
- 내 코드의 추적은 [useExecution](../src/engines/useExecution.ts)의 `traceQuietly`다. 실행 결과와 시각화 화면을 바꾸지 않는다. 화면에 띄우면 답이 먼저 보인다.
- 창이 하나 늘어 [help-windows](../tests/help-windows.test.ts)의 창 목록에 한 줄을 더했다. 다른 기존 테스트 파일은 수정하지 않았다.

### 107단계 · E313~E316 · 임용 표시

- 자료는 [examScope](../src/learning/examScope.ts) 한 곳에 있다. 한 줄에 학년도, 나온 모양(c 코드, o 실행 결과, v 값, w 까닭)과 내용을 적는다. 문제의 글과 코드는 옮기지 않는다.
- 주제를 더하면 `examScopes`에도 반드시 적는다. 빠지면 [exam-scope](../tests/exam-scope.test.ts)가 알려 준다. 109~113단계에서 새 주제를 만들면 지금 `CA-03`, `OS-02`처럼 넓은 주제에 모아 둔 기출을 새 주제로 옮긴다.
- 평가 요소마다 앱에 있는지는 [EXAM_SCOPE](developer/EXAM_SCOPE.md)에 있다. 단계가 끝날 때마다 고친다.
- 새 학년도를 더하면 `askedTo`를 바꾼다. 2027학년도 시험지는 아직 받지 못했다.

### 108단계 · E317~E320 · 세 과목의 서술형

- 서술형은 세 과목 주제마다 11번째(`OS-0111` 꼴)이고 데이터베이스는 10번째다. 앞의 번호를 바꾸면 푼 기록이 다른 문제로 옮겨 가므로 뒤에만 더한다.
- 주제의 문제 수는 [subjects](../src/learning/cs/subjects.ts)의 `count`에 적는다. 109~113단계의 새 주제는 서술형을 포함해 10문제다. [cs-content](../tests/cs-content.test.ts)가 과목마다 문제 수를 확인하므로 새 주제를 더할 때 그 줄을 고친다.
- 모범 답안에 계산한 값이 있으면 [cs-essays](../tests/cs-essays.test.ts)에서 앱의 계산기로 다시 구해 견준다.
- 답이 여럿인 문제는 해설에 다른 바른 답도 적는다. 명령어 재배치(`CA-0511`)가 그렇다.

### 109단계 · E321~E324 · 운영체제 더하기

- 새 주제의 내용은 [os](../src/learning/cs/os) 폴더의 `control`, `classic`, `memory`, `files`이고 화면은 [CsOsMore](../src/components/CsOsMore.tsx)다. 한 주제에 실습이 여럿이면 `CsPick`으로 바꾼다.
- 세마포어 실습은 정해진 차례가 없어 `CsWalk`를 쓰지 않는다. 새 문제는 [semaphore](../src/learning/cs/os/engine/semaphore.ts)의 `plans`에 줄을 적으면 된다. 검사가 실행할 수 있는 모든 차례를 따라가 본다.
- 새 값을 만드는 함수는 조건에 맞을 때까지 다시 만든다. 검사가 씨앗 150개로 걸음마다 답이 하나인지 본다.
- 기출은 운영체제의 열 주제에 나누었다. 있던 24건은 자리만 옮겼고, 넣을 주제가 없던 파일 할당, 비트맵과 RAID의 3건을 새로 적었다.
- 주제를 더할 때 고친 검사는 [cs-content](../tests/cs-content.test.ts)의 문제 수, [cs-ui](../tests/cs-ui.test.ts)의 운영체제 문제 수다. 110~113단계에서도 문제 수를 고친다.

### 110단계 · E325~E328 · 논리회로 더하기

- 논리회로는 과목을 나누지 않고 컴퓨터 구조의 `CA-07`~`CA-09`에 넣었다. 화면은 [CsLogic](../src/components/CsLogic.tsx), 계산은 [engine](../src/learning/cs/arch/engine) 폴더의 `codes`, `kmap`, `select`, `sequential`이다.
- 카르노 맵의 새 값은 필수 주항만으로 다 덮이는 함수만 쓴다. 그래야 가장 간단한 식이 하나로 정해진다. 문제를 더할 때도 `simplest`로 확인한다.
- 답에 `C'`처럼 따옴표를 쓰는 빈칸은 iPad의 둥근 따옴표도 받도록 여러 꼴을 적는다.
- `CA-03`에는 디코더와 멀티플렉서의 기출 하나만 남겼다. 그 문항은 `CA-08`에도 적었다.

### 111단계 · E329~E332 · 컴퓨터 구조 더하기

- 새 세 주제는 `CA-10`~`CA-12`이다. 화면은 [CsMachine](../src/components/CsMachine.tsx), 계산은 [engine](../src/learning/cs/arch/engine) 폴더의 `instruct`, `micro`, `device`이다.
- 시간표 그림은 운영체제 실습과 함께 쓰려고 [CsGantt](../src/components/CsGantt.tsx)로 떼어 냈다. 단위가 다르면 `unit`을 준다.
- 상대 주소의 PC는 이미 다음 명령어를 가리키는 값으로 정했다. 실습, 설명과 문제가 모두 이 약속을 따르고 문제마다 그렇게 적는다.
- `CA-12`는 기출이 없어 범위로만 표시한다. 새 시험지가 오면 [examScope](../src/learning/examScope.ts)에서 가장 먼저 다시 본다.

### 112단계 · E333~E336 · 네트워크 더하기

- 새 네 주제는 `NW-07`~`NW-10`이다. 화면은 [CsNetMore](../src/components/CsNetMore.tsx), 계산은 [engine](../src/learning/cs/net/engine) 폴더의 `signal`, `link`, `address`, `secure`이다.
- 책마다 약속이 다른 것은 화면과 설명에 적어 두었다. 맨체스터는 IEEE 802.3처럼 1이면 올라가고, NRZ-I는 낮은 전압에서 시작한다.
- 주소는 문서에 쓰라고 정해 둔 범위(192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24)와 사설 주소만 쓴다. 문제를 더할 때도 이것을 지킨다.
- 해 볼 것을 고르는 단추는 `Modes`에 이름과 화면을 한 줄씩 적으면 생긴다. 보기의 글이 15자를 넘으면 좁은 화면에서 한 줄에 하나씩 놓인다.

### 113단계 · E337~E340 · 데이터베이스 더하기

- 새 두 주제는 `DB-07`, `DB-08`이다. 화면은 [CsDesign](../src/components/CsDesign.tsx), 계산은 [engine](../src/learning/cs/data/engine) 폴더의 `design`, `query`이다.
- 질의의 결과는 [cs-design](../tests/cs-design.test.ts)이 앱의 SQLite로 실행해 견준다. 결과를 묻는 문제를 더하면 같은 검사에 넣는다.
- 뷰를 고칠 수 있는지는 표 하나에서 줄과 열만 고른 것으로 좁혀 정했다. SQLite는 뷰를 아예 고치지 못하므로 실행해서 확인할 수 없다.
- 해 볼 것을 고르는 단추 `CsModes`는 네트워크와 함께 쓰려고 [CsWalk](../src/components/CsWalk.tsx)로 옮겼다. 새 주제는 이것을 쓴다.
- 107~113단계로 정한 것은 모두 끝났다. 평가 요소에서 아직 빈 곳은 [임용 범위](developer/EXAM_SCOPE.md)의 후보 칸에 있다.

### 114단계 · E341~E343 · 왼쪽 목록에 세 분야

- 왼쪽의 학습 목록은 [SidebarLearning](../src/components/SidebarLearning.tsx)으로 떼어 냈다. 목록만 바꾸고, 주제를 여는 일은 [App](../src/App.tsx)의 `openTopic`이 맡는다.
- 분야의 이름과 차례는 `fieldNames`에 있다. 오른쪽 학습 화면의 분야 단추와 글이 같아야 한다.
- CS 이론에 과목이나 주제를 더하면 왼쪽 목록에도 저절로 나온다.
- 오른쪽과 왼쪽에 같은 이름의 단추가 있다. 앱 전체를 그리는 검사에서는 `[data-help^=topic-]` 안의 단추를 빼고 찾는다.

### 115단계 · E344~E347 · 메뉴 정리

- 묶음과 그 안의 기능은 [hub](../src/learning/hub.ts)에 적는다. 화면은 [StudyHub](../src/components/StudyHub.tsx)이고, 여는 일은 [App](../src/App.tsx)의 `openFromHub`이 맡는다.
- 기능을 더하면 `hubLists`에 한 번만 적고, [화면 설명](../src/help/topics.ts)에 `learn-` 뒤에 그 이름을 붙인 항목을 더한다. 빠지면 [help](../tests/help.test.ts)가 알려 준다.
- 문제은행, 오답 노트와 대시보드는 학습 패널이 가지고 있다. 다른 묶음을 볼 때도 학습 패널을 지우지 않고 `cover`로 목록을 대신 보여 준다. 그래서 보던 단계와 적던 값이 남는다.
- 앱 전체를 그리는 검사는 [hub-tools](../tests/hub-tools.ts)의 `openFromHub`, `openField`, `openTopic`으로 화면을 연다. **학습 구역 이동** 선택 상자는 이제 없다.

### 116단계 · E348~E351 · 인공지능 탐색

- 인공지능의 내용은 [ai](../src/learning/cs/ai)에 있고 과목은 [subjects](../src/learning/cs/subjects.ts)에 등록했다. 117~118단계의 주제도 여기에 이어서 넣는다. 번호는 AI-05부터다.
- 계산은 [world](../src/learning/cs/ai/engine/world.ts), [blind](../src/learning/cs/ai/engine/blind.ts), [informed](../src/learning/cs/ai/engine/informed.ts), [game](../src/learning/cs/ai/engine/game.ts)에 나누었다. 문제의 답도 검사에서 이 계산으로 다시 구한다.
- 실습 화면은 [CsAi](../src/components/CsAi.tsx)다. 열린 목록은 이름 차례로 보인다. 꺼낼 차례로 보이면 답이 드러난다.
- 임의로 만드는 트리와 지도에는 조건이 있다. 목표가 마지막 노드인 트리와, A*와 탐욕 탐색의 길이가 같은 첫 지도는 쓰지 않는다.

### 117단계 · E352~E355 · 인공지능 논리와 추론

- 내용은 [constraint](../src/learning/cs/ai/constraint.ts), [logic](../src/learning/cs/ai/logic.ts), [predicate](../src/learning/cs/ai/predicate.ts)이고, 계산은 [csp](../src/learning/cs/ai/engine/csp.ts), [logic](../src/learning/cs/ai/engine/logic.ts), [predicate](../src/learning/cs/ai/engine/predicate.ts)다. 118단계의 번호는 AI-08부터다.
- 실습 화면은 [CsAiLogic](../src/components/CsAiLogic.tsx)에 있고 [CsAi](../src/components/CsAi.tsx)가 모아서 내보낸다. 118단계의 화면도 새 파일로 만들어 같은 방법으로 더한다.
- 규칙 추론의 사실과 규칙은 `everyBase`에 있다. 새 이야기를 더하면 모든 조건과 결론이 ‘다’로 끝나야 조사가 맞는다.
- 임의로 만드는 지도는 이름의 차례로 칠하면 1~3번 되돌아가고, 급한 곳부터 칠하면 되돌아가지 않는 것만 쓴다.

### 118단계 · E356~E359 · 인공지능 기계학습

- 내용은 [kinds](../src/learning/cs/ai/kinds.ts), [group](../src/learning/cs/ai/group.ts), [neuron](../src/learning/cs/ai/neuron.ts)이고, 계산은 [learn](../src/learning/cs/ai/engine/learn.ts), [cluster](../src/learning/cs/ai/engine/cluster.ts), [neuron](../src/learning/cs/ai/engine/neuron.ts)이다. 실습 화면은 [CsAiLearn](../src/components/CsAiLearn.tsx)이다.
- 계단 함수는 어디에서나 **0보다 크면 1, 아니면 0**으로 정했다. 2025학년도 문제의 분류기와 같다. 0일 때 1로 정한 책도 있으므로 새 문제에도 기준을 적는다.
- k-평균의 임의 값은 중심이 정수나 0.5 단위가 되고 거리가 비기지 않는 것만 쓴다. 손으로 구할 수 있어야 한다.
- 인공지능 주제는 AI-01부터 AI-10까지 모두 있다. 합성곱 신경망과 생성형 AI의 구조는 넣지 않았다.

### 119단계 · E360~E363 · 정렬 더하기

- 단계 그림의 계산은 [moreSorts](../src/learning/moreSorts.ts), 통 그림은 [LearningPanel](../src/components/LearningPanel.tsx)의 `BucketFigure`다. 그림의 종류 `buckets`를 새로 만들었다.
- 문제는 [shellSort](../src/learning/topicProblems/shellSort.ts)의 AL-1601~1610과 [radixSort](../src/learning/topicProblems/radixSort.ts)의 AL-1701~1710이다. 검사의 느린 계산은 `tests/fixtures/topicProblems/stage119.ts`에 있다.
- **여섯 정렬 연산 비교**에는 두 주제를 넣지 않았다. 고정된 출력 형식과 저장된 실행 판정을 그대로 두기 위해서다. 다른 정렬과는 효율 분석에서 견준다.
- 주제를 더하면 이 단계에서 고친 검사의 개수(주제 30, 알고리즘 17, 실습 90, 문제 300, 틀린 풀이 60)를 함께 고친다. 120단계에서도 같은 곳을 고친다.
- 평가 요소의 정렬은 버블, 선택, 삽입, 합병, 퀵, 힙, 계수, 기수다. 셸 정렬은 이름이 없지만 2023학년도에 나왔다.

### 120단계 · E364~E367 · 그리디와 동적 계획법 더하기

- 단계와 입력 확인은 [moreDesigns](../src/learning/moreDesigns.ts), 그림은 [DesignFigures](../src/components/DesignFigures.tsx)다. 그림의 종류 `forest`와 `matrix`를 새로 만들었다.
- 그림마다 받을 수 있는 입력은 `inputRules`에 모았다. 화면의 오류 문구와 진도 읽기가 함께 쓴다. 새 그림을 더할 때 여기에 한 줄만 적는다.
- 문제는 [allPairs](../src/learning/topicProblems/allPairs.ts)의 AL-1801~1810과 [huffman](../src/learning/topicProblems/huffman.ts)의 AL-1901~1910이다.
- 허프만 트리의 규칙은 **작은 둘 가운데 먼저 고른 것이 왼쪽, 값이 같으면 먼저 만든 것이 먼저**다. 2021학년도 문제의 삽입 함수는 값이 같으면 새 나무를 앞에 놓으므로 규칙이 다르다. 새 문제를 낼 때도 규칙을 적는다.
- 쉽게 배우기의 `more`는 쉬운 예의 아래에 붙는 한 가지 이야기다. 122단계의 추상 자료형, 알고리즘의 요건과 동적 해싱도 여기에 넣을 수 있다.
- 주제를 더하면 고칠 검사의 개수는 이제 주제 32, 알고리즘 19, 실습 96, 문제 320, 틀린 풀이 64다.

### 121단계 · E368~E371 · C 언어 더하기

- 내용은 [bits](../src/learning/grammar/c/bits.ts)와 [files](../src/learning/grammar/c/files.ts)이고 번호는 C-13, C-14다. 문법 주제는 [topics](../src/learning/grammar/topics.ts)의 맨 뒤에만 더한다. 번호가 순서에서 정해지므로 가운데에 끼우면 기록이 어긋난다.
- C 실행기는 실행할 때마다 메모리에 새 폴더를 만든다. `fopen`, `fseek`, `fread`가 모두 되고 실행 추적에서도 같다. 엔진은 고치지 않았다.
- 파일 입출력의 읽을 수 있는 범위는 [grammar-c-more](../tests/grammar-c-more.test.ts)가 지킨다. 프로젝트의 폴더 밖 `.txt`만 넘긴다.
- 기록 형식은 아직 없는 주제도 잃지 않으므로, 새 문법 기록이 든 백업은 이전 앱에서도 열린다.

### 122단계 · E372~E375 · 범위 빈칸 채우기

- 단계와 입력 확인은 [polynomial](../src/learning/polynomial.ts)과 [branchBound](../src/learning/branchBound.ts), 그림은 [DesignFigures](../src/components/DesignFigures.tsx)다. 그림의 종류는 `polynomial`과 `bound`다.
- 문제는 [listApplication](../src/learning/topicProblems/listApplication.ts)의 DS-1401~1410과 [branchBound](../src/learning/topicProblems/branchBound.ts)의 AL-2001~2010이다. 검사의 느린 계산은 `tests/fixtures/topicProblems/stage122.ts`에 있다.
- 한정 분기의 규칙은 **한계가 큰 것부터, 같으면 먼저 만든 것부터 꺼내고, 한계가 답보다 크지 않으면 버린다**이다. 단계 그림과 AL-2008이 같은 규칙을 쓴다. 답이 하나로 정해져야 하는 문제에는 규칙을 모두 적는다.
- 쉽게 배우기의 `more`는 이제 여러 이야기를 담는 배열이고 표와 코드를 함께 넣을 수 있다.
- 주제를 더하면 고칠 검사의 개수는 이제 주제 34, 자료구조 14, 알고리즘 20, 실습 102, 문제 340, 틀린 풀이 68이다.
- 동적 해싱은 설명과 표만 있고 직접 해 보기는 없다. 2011학년도에 나왔고 앱이 읽은 2018~2026학년도에는 없다.

### 123단계 · E376~E377 · 2027학년도 기출 반영

- 2027학년도 시험지는 평가원 자료실에서 브라우저로 열어 읽었다. 시험지 파일은 저장소와 ZIP에 없다.
- 표시는 [examScope](../src/learning/examScope.ts)의 `askedTo`와 주제마다의 줄, 과목별 표는 [임용 범위](developer/EXAM_SCOPE.md)에 있다. 문법 주제는 표시가 없으므로 C와 Python의 기출은 문서에만 적는다.
- 전공 A 2~5, 7~11번과 전공 B 2, 5~9, 11번이 앱의 자료구조·알고리즘과 CS 이론 주제에 닿는다. 전공 A 1·6번과 전공 B 1·4번은 교육과정과 교수법, 전공 A 12번은 앱에 없는 소프트웨어공학의 임계 경로다. 전공 A 5번은 교육과정과 기계학습을 함께 묻는다. 전공 B 3·10번은 Python과 C17 문법이다.

### 124단계 · E378~E381 · 2027학년도 빈칸 채우기

- CS 문제의 새 번호는 OS-0711, OS-1011·1012, CA-0612, NW-0412, NW-0711, AI-0611, AI-0711, AI-0911·0912이고 문법은 PY-1211과 C-0611이다. 번호는 바꾸지 않으므로 서술형 뒤에 붙였다. 서술형은 이제 목록의 마지막이 아닐 수 있다.
- 답은 [exam-gaps](../tests/exam-gaps.test.ts)가 따로 만든 계산으로 다시 구한다. 시간표는 1초씩 흘려 보고, 순서 번호는 옛 번호와 기다리는 번호가 겹치는지로 센다.
- 주제의 문제 수는 [subjects](../src/learning/cs/subjects.ts)의 `count`와 [grammar/topics](../src/learning/grammar/topics.ts)에 적는다. 검사에서는 [cs-content](../tests/cs-content.test.ts)의 `more`에 더한 수를 적는다.
- 라인 코딩은 비트 네 개에 세 가지 방식을 차례로 물어 12단계다. 한 과정은 13단계를 넘기지 않는다는 검사가 있어 비트를 하나 줄였다.
- 차분 맨체스터는 0이면 비트의 시작에서 바뀐다는 약속을 쓴다. 가운데에서는 늘 바뀐다.
- 시험지의 값과 글은 옮기지 않았다. 문제의 값은 모두 새로 만들었다.

### 125단계 · E382~E386 · 중요도 표시와 소프트웨어공학 1

- 중요도는 [examScope](../src/learning/examScope.ts)의 `weightAt`이 매긴다. 새 학년도를 더해 `askedTo`를 바꾸면 최근 3년도 저절로 바뀐다. [exam-weight](../tests/exam-weight.test.ts)는 지난 기출로 다음 해를 짚어 본 비율까지 확인하므로 학년도를 더하면 수를 다시 적는다.
- 짚어 본 결과는 높음 33%, 보통 20%, 낮음 20%, 나온 적 없음 16%다. 보통과 낮음은 차이가 없었다. 화면에는 어림이라고 적었다.
- 소프트웨어공학은 [se](../src/learning/cs/se) 폴더에 내용, `se/engine`에 계산, 화면은 [CsSoftware](../src/components/CsSoftware.tsx)다. 번호는 SE-02, 06, 07이다. SE-01 개요와 개발 모형, SE-03 요구분석, SE-04 설계, SE-05 객체지향 설계의 번호를 비워 두었다.
- 공식 범위에 있는 프로그래밍 언어론과 시스템 프로그래밍이 계획에서 빠져 있었다. [임용 범위](developer/EXAM_SCOPE.md)의 없는 과목 표와 로드맵 129·130단계에 적었다.
- 문법 주제에는 기출 표시와 중요도가 없다. C와 Python의 기출은 임용 범위 문서에만 있다. 더하려면 문항을 문법 주제로 나누는 일이 먼저다.
- 시험지의 값과 글은 옮기지 않았다. 문제의 값은 모두 새로 만들었다.

### 126단계 · E387~E391 · 소프트웨어공학 2

- 문법의 기출은 문항을 푸는 데 그 문법이 답을 정한 것만 적었다. 정렬이나 트리처럼 알고리즘이 답을 정한 문항은 자료구조·알고리즘 주제에만 적었다. 시험지는 2018~2026학년도 글과 평가원의 2027학년도 문제지를 다시 읽었다.
- Python 주제는 평가 요소가 없어 `element`가 비어 있다. 바탕 주제는 `base`로 적고 종류는 `base`다. 표시는 [ExamScope](../src/components/ExamScope.tsx)가 그대로 쓴다.
- PY-1211과 C-0611은 124단계에서 2027학년도 문항과 소재가 너무 비슷하게 만들어졌다. 번호와 난이도, 다루는 내용은 두고 이야기와 코드를 바꾸었다. 문제를 만들 때 시험지의 이름, 소재, 자리의 수까지 겹치지 않는지 본다.
- 소프트웨어공학의 번호는 SE-01, 02, 08, 03, 04, 05, 06, 07의 차례로 놓인다. 비용과 위험(SE-08)은 나중에 나누었다. 번호는 바꾸지 않는다.
- 상황을 나누는 실습은 [people](../src/learning/cs/se/engine/people.ts)의 `sortings`에 상황과 종류, 까닭을 적으면 된다. 화면은 [CsSoftwareMore](../src/components/CsSoftwareMore.tsx)의 `SortSim` 하나다. 방법의 목록은 모듈에서 한 번만 만들어야 창이 다시 그려져도 자리를 잃지 않는다.
- 소프트웨어공학의 새 5주제는 2018~2027학년도에 나오지 않아 범위로 적힌다. 2016학년도에 폭포수 모형의 단계가 나왔다.

### 127단계 · E392~E396 · 이산구조

- 과목 번호는 DM이다. 자료구조의 DS와 겹치지 않게 정했다. 내용은 [dm](../src/learning/cs/dm/set.ts) 폴더, 화면은 [CsDiscrete](../src/components/CsDiscrete.tsx)에 있다.
- 계산은 셋으로 나눈다. [logic](../src/learning/cs/dm/engine/logic.ts)은 집합, 함수, 증명과 재귀식, [relation](../src/learning/cs/dm/engine/relation.ts)은 관계와 순서, [graph](../src/learning/cs/dm/engine/graph.ts)는 그래프와 트리다.
- 상황을 나누는 실습은 두 과목이 함께 쓰므로 [sorting](../src/learning/cs/sorting.ts)과 [CsSort](../src/components/CsSort.tsx)로 떼어 냈다. 소프트웨어공학의 화면과 내용은 그대로다.
- 짝 맞추기의 그래프는 차수와 이웃의 차수만으로 정점이 모두 갈리는 것만 만든다. 그래서 짝이 하나로 정해진다. 조건을 풀면 답이 여럿이 된다.
- 평면 그래프는 겹치는 자리와 겹치지 않는 자리를 함께 적는다. 새로 더할 때 검사가 선의 겹침과 정점 사이의 거리를 확인한다.
- 진리표, 술어 논리, 이진 트리 순회, 최단 경로와 되추적 채색은 이미 다른 주제에 있어 되풀이하지 않고 어디에서 배우는지만 적었다.
- 2025학년도의 기출은 깃대를 잇는 이야기였다. 문제와 실습의 소재, 정점의 수와 지우는 방법이 겹치지 않게 만들었다.

### 128단계 · E397~E401 · 정보통신윤리

- 과목 번호는 IE다. 내용은 [ethics](../src/learning/cs/ethics/copyright.ts) 폴더, 계산과 상황은 [cases](../src/learning/cs/ethics/engine/cases.ts), 화면은 [CsEthics](../src/components/CsEthics.tsx)에 있다.
- 법을 적은 곳은 저작권의 다섯째 설명, 개인정보 보호의 다섯째 설명, 사이버 윤리의 넷째 설명이다. 표의 이름에 확인한 달과 시행일이 있고 검사가 그 글을 확인한다. 고칠 때는 국가법령정보센터의 현재 조문을 보고 세 곳의 날짜를 함께 바꾼다.
- 확인한 조문은 저작권법 법률 제21595호(2026-10-29 시행), 개인정보 보호법 법률 제21445호(2026-09-11 시행), 정보통신망법 법률 제21305호(2026-07-07 시행)다.
- 공식 범위에 있는 학교의 교육과정 내용은 다루지 않지만, 윤리의 뜻을 알면 답할 수 있는 문항은 기출로 적었다. 교육과정의 용어를 쓰게 했다는 것을 함께 적었다.
- 실제 사람이나 회사의 사건은 쓰지 않는다. 문제의 상황은 모두 새로 지었고 2021학년도의 온라인 수업, 2022학년도의 채용 기사와 겹치지 않는지 보았다.
- 법에 관한 문제는 답이 갈리지 않는 것만 낸다. 실제 사건의 판단은 사정에 따라 다르다는 말을 실습의 끝에 적었다.

### 129단계 · E402~E406 · 프로그래밍 언어론

- 과목 번호는 PL이다. 내용은 [lang](../src/learning/cs/lang/scope.ts) 폴더, 계산은 [trace](../src/learning/cs/lang/engine/trace.ts)와 [memory](../src/learning/cs/lang/engine/memory.ts), 화면은 [CsLanguage](../src/components/CsLanguage.tsx)에 있다.
- trace는 상황 나누기, 유도와 파스 트리, 자료형 동치, 단락 평가를, memory는 힙, 참조 영역, 링크, 매개변수 전달을 맡는다.
- 같은 기출을 두 주제에 적은 곳이 있다. 참조 영역의 2018·2025·2027학년도와 변수의 수명의 2022학년도 문항은 C 문법에도 적혀 있다. 배울 곳이 둘이라서 일부러 그렇게 했다.
- 2003~2011학년도에 나온 aⁿbⁿ 문법, 활성 레코드와 디스플레이, 값-결과 전달의 문항과 값과 이름이 겹치지 않게 했다.
- 매개변수 전달의 검사는 글을 바꿔 넣은 JavaScript를 실제로 실행해 견준다. 실습의 셈을 고치면 이 검사가 가장 먼저 알려 준다.
- 파스 트리와 링크의 그림은 표의 크기에 맞추어 스스로 자리를 잡는다. 새 문장을 더하려면 phrases에 적으면 된다. 이름은 a, b, c만 쓴다.

### 130단계 · E407~E411 · 시스템 프로그래밍

- 과목 번호는 SP다. 내용은 [system](../src/learning/cs/system/data.ts) 폴더, 화면은 [CsSystem](../src/components/CsSystem.tsx)에 있다.
- [machine](../src/learning/cs/system/engine/machine.ts)은 어셈블리어를 읽어 실행하는 작은 기계다. 설명에 적은 기계어를 검사에서 그대로 실행해 C와 답을 견준다. 설명의 코드를 고치면 검사가 알려 준다.
- [build](../src/learning/cs/system/engine/build.ts)는 상황 나누기, 구조체의 주소, 기호표와 링커를, [calls](../src/learning/cs/system/engine/calls.ts)는 부모와 자식, 파일의 번호와 위치를 맡는다.
- 명령어와 int는 4바이트, 스택은 낮은 주소 쪽으로 자란다. 인수는 오른쪽부터 넣고 부른 쪽이 치우며 결과는 R0에 둔다. 이 약속은 세 번째 주제의 첫 설명에 적었다. 바꾸면 문제의 답도 바뀐다.
- 명령어 형식과 주소 지정은 컴퓨터 구조, 프로세스의 상태와 fork의 줄 세기는 운영체제에 있어 되풀이하지 않았다.
- 2019·2026학년도의 서브루틴 문항은 컴퓨터 구조에도, 2018·2021·2026학년도의 시스템 호출 문항은 운영체제에도 적혀 있다.

### 131단계 · E412~E414 · JavaScript 숨기기

- 숨기고 보이는 값은 [shown](../src/engines/shown.ts)의 `showJavaScript` 하나다. true로 바꾸면 모두 다시 나온다. [index.html](../index.html)의 소개 글 두 곳만 손으로 고친다.
- 고르는 곳은 shownLanguages를, 저장된 자료를 읽는 곳은 allLanguages를 쓴다. 이미 적어 둔 것이 있을 때만 숨긴 언어를 보이는 곳은 languagesWith를 쓴다. 셋 다 [languages](../src/engines/languages.ts)에 있다.
- 실행기, 추적기, 예시 풀이와 검사는 지우지 않았다. JavaScript의 화면 검사는 shown을 켠 것으로 바꾸어 계속 돌린다.
- 저장된 언어가 JavaScript여도 그 파일을 열어 둔 동안에만 쓰고, 그 밖에는 Python으로 본다. 저장된 값은 바꾸지 않는다.
- 프로그래밍 언어론의 설명에는 언어의 예로 JavaScript가 나온다. 시험 범위의 내용이라 두었다.

### 132단계 · E415~E419 · 배우는 순서와 중요도순

- 배우는 차례는 자료구조와 알고리즘은 [index](../src/learning/index.ts)의 두 줄, CS 이론은 [subjects](../src/learning/cs/subjects.ts)에 놓인 순서, 문법은 번호 순서다. 번호를 바꾸지 말고 줄만 옮긴다. 앞뒤가 지켜지는지는 [topic-order](../tests/topic-order.test.ts)가 본다.
- 늘어놓는 방법은 [examScope](../src/learning/examScope.ts)의 byWeight 하나다. 별이 있는 것, 옛 기출, 범위, 바탕, 더 알아보기의 차례이고 같으면 배우는 차례를 지킨다. 저장하지 않으므로 앱을 다시 열면 배울 차례로 돌아온다.
- 옛 기출은 같은 파일의 oldAsked에 적는다. yearsOf와 weightOf는 이것을 세지 않는다. 2015학년도 시험지는 받은 자료에 없다.
- 위쪽 단추를 누를 때만 App의 chooseLanguage가 열어 둔 문법을 짝으로 바꾼다. 짝은 [문법 목록](../src/learning/grammar/topics.ts)의 partners에 있다. 파일을 열어 언어가 바뀔 때는 읽던 문법을 그대로 둔다.
- LearningPanel은 followTop이 켜진 뒤에만 위쪽 언어를 따른다. 앱을 다시 열었을 때는 주제마다 기억한 언어로 이어 간다. 언어만 바뀐 것은 학습 기록에 새로 적지 않는다.
- 133단계의 시안은 코딩과 이론을 나눈 화면, 이론의 첫 화면, 주제를 연 화면과 휴대폰의 네 장이다. 폴더 목록과 다음에 배울 것도 거기에 있다. 사용자의 다른 앱인 합격 루틴과는 합치지 않고, 주제를 바로 여는 주소를 나중에 만든다.

### 133단계 · E420~E424 · 공간 나누기

- 공간은 App의 space 하나다. 저장하지 않으며 앱은 늘 코딩으로 시작한다. 코딩 화면은 떼어 내지 않고 숨기기만 하므로 실행과 편집기의 상태가 남는다. 파일을 열거나 문제 풀이를 시작하면 코딩으로 돌아온다.
- 이론의 화면은 [CsDialog](../src/components/CsDialog.tsx)다. 이름은 그대로지만 창이 아니다. 주제가 없으면 첫 화면, subjectId만 있으면 좁은 화면의 과목 목록, topicId가 있으면 주제다. 폭 1000px부터 왼쪽에 주제 목록이 붙는다.
- 단계는 [subjects](../src/learning/cs/subjects.ts)의 csStages, 다음 주제는 nextCs다. 문법에서 자료구조, 알고리즘으로 이어지는 차례는 [next](../src/learning/next.ts)에 있다.
- 사용자에게는 폴더라고 하지만 코드, 저장 형식과 백업의 이름은 project 그대로다. 폴더를 펼치면 activeProjectId만 바뀌고 열어 둔 파일은 바뀌지 않는다. 둘이 달라도 백업은 열어 둔 파일의 폴더를 적는다.
- 설정에서 CS 이론을 숨기면 공간 단추가 없어지고 SQL 실습은 문제 풀기로 돌아온다.

### 134단계 · E425~E427 · 새 이름과 로고

- 보이는 이름만 바꿨다. 저장소 이름과 주소, 데이터베이스와 저장 키의 이름, 백업 형식, 캐시 이름, package 이름과 배포 작업의 이름은 code-studio 그대로다. 바꾸면 사용자의 자료를 읽지 못하거나 홈 화면 앱이 열리지 않는다.
- 그림은 [아이콘 생성기](../scripts/generate-icons.mjs)가 SVG 하나에서 만든다. 고친 뒤 `npm run setup:icons`를 실행한다. 위쪽 막대의 작은 로고는 [TopBar](../src/components/TopBar.tsx)에 따로 있으니 함께 고친다.
- 새 이름은 [brand](../tests/brand.test.ts)가 지킨다. 소스에 예전 이름이 보이는 글로 남으면 실패한다.
- 바로 열리는 주소는 만들지 않는다. 대신 합격 루틴의 카드에 이 앱의 어디를 볼지 한 줄을 적기로 했다. 예를 들면 실습 · 이론 → 운영체제 → 3. CPU 스케줄링이다.

### 135단계 · E428~E430 · 새 화면 다듬기

- 홈 화면 앱에서는 iPadOS가 화면의 맨 위를 흐리게 덮는다. 비울 높이는 [index.css](../src/index.css)의 --safe-top 하나로 정한다. 브라우저에서는 상태 표시줄의 높이, 홈 화면 앱에서는 54px 이상이다. 새 창을 만들면 이 값 아래에서 시작하게 하고 높이도 그만큼 줄인다.
- [safe-top](../tests/safe-top.test.ts)이 빠뜨린 창을 찾는다. env(safe-area-inset-top)을 다른 파일에서 바로 쓰면 실패한다.
- 공간 단추의 앞에는 이름과 로고만 둔다. 한쪽 공간에서만 나오는 단추를 앞에 두면 다시 움직인다.
- 이론의 사용법은 [WindowHelp](../src/components/WindowHelp.tsx)의 TheoryHelp다. 창 설명 cs와 위쪽 막대 구역을 함께 쓴다.

### 136단계 · E431~E434 · 새 버전 알아서 적용

- 이름은 보이는 글만 TraceLab으로 바꿨다. 저장소 이름과 주소, 저장 키, 백업 형식과 캐시 이름은 code-studio 그대로다. 소스에 전 이름이 남으면 [brand](../tests/brand.test.ts)가 실패한다.
- 새 버전을 바꾸는 규칙은 [appUpdate](../src/utils/appUpdate.ts) 하나에 있다. 누르거나 키를 친 적이 없으면 저절로, 있으면 알림만 보낸다. 2분 안에 두 번 저절로 바꾸면 그다음은 알림만 보낸다.
- 단계를 마칠 때마다 [version](../src/version.ts)의 stage와 date를 고친다. README의 단계와 다르면 [app-update](../tests/app-update.test.ts)가 실패한다.
- 적용하기 전에 보던 이론은 sessionStorage의 code-studio-return에 한 번만 적었다가 지운다. 평소에는 전처럼 코딩에서 시작한다.
- 서비스 워커의 캐시 방식은 바꾸지 않았다. 저장해 둔 화면을 먼저 보이는 것은 인터넷 없이 열기 위해서다.

### 137단계 · E435~E436 · 휴대폰 화면과 아이콘

- 좁은 화면에서 코드 칸이 지킬 높이는 [App](../src/App.tsx)의 editorRoom과 bottomRoom이다. 사용자가 끌어 정한 높이는 저장한 대로 두고 보이는 크기만 줄인다. 학습 화면은 크게 펼쳐 쓰는 일이 많아 줄이지 않는다.
- iOS는 아이콘을 주소로 기억한다. [아이콘 생성기](../scripts/generate-icons.mjs)로 그림을 바꿀 때는 파일 이름도 바꾸고 index.html, 매니페스트와 [brand](../tests/brand.test.ts)를 함께 고친다.

### 138단계 · E437~E439 · 빠른 업데이트

- [서비스 워커](../public/sw.js)의 fill이 이전 앱 캐시에서 SHA-256이 같은 파일을 옮기고 나머지를 여덟 개씩 받는다. 하나라도 실패하면 모두 멈춘 뒤 실패로 끝내고, 받은 것은 남겨 다음에 이어서 받는다.
- needsPush는 이전 앱 캐시의 매니페스트에 TraceLab이 없으면 135단계까지의 화면으로 본다. 이때만 기다리지 않고 켜진 뒤 열린 창을 다시 연다. **앱의 이름을 다시 바꾸면 이 기준도 함께 고친다.** [service-worker](../tests/service-worker.test.ts)가 지킨다.
- 창을 다시 여는 일은 기다리지 않는다. 기다리면 새 화면은 워커가 켜지기를, 워커는 새 화면을 기다려 멈춘다.
- 확인용 브라우저에서 공개 앱이 새 버전으로 보이는 것만으로는 사용자의 기기에서 바뀐다고 할 수 없다. 이전 버전이 저장된 브라우저에서 확인한다.

### 139단계 · E440~E444 · 정보교과교육론

- 과목의 내용은 [education](../src/learning/cs/education)에 있다. 작은따옴표 ‘ ’로 묶은 말은 고시문의 글자 그대로다. **고치면 고시문과 다시 대조하고** [ed-quotes](../tests/ed-quotes.json)의 목록도 바꾼다. [cs-education](../tests/cs-education.test.ts)이 둘이 같은지 본다.
- 고시문 파일과 기출 풀이 자료는 저장소에 넣지 않았다. 사용자가 준 자료 묶음에 있다.
- 직접 해 보기가 없는 과목은 CsDialog의 sims에 넣지 않으면 된다. 탭과 단추가 저절로 빠지고 설명 뒤에 바로 문제로 간다.
- 확인하지 못해 만들지 않은 것: 2022 개정 역량의 하위 요소 이름, 공식 평가기준의 상·중·하 문구, 2007과 2009 개정 고시문의 글. 자료가 오면 채운다.

### 140단계 · E445~E449 · 주간 학습 보고서

- 날마다 푼 횟수는 [log](../src/learning/week/log.ts), 보고서의 셈은 [report](../src/learning/week/report.ts), 화면은 [WeekDialog](../src/components/WeekDialog.tsx)에 있다.
- 모든 문제 화면은 답을 useToday의 answered로 알린다. 주간 기록도 여기서 적으므로 **새 문제 화면도 answered를 부르면 저절로 세어진다**.
- 다른 기록은 문제마다 마지막 결과만 남긴다. 그래서 지난주의 횟수를 알려면 주간 기록이 따로 있어야 한다. 처음 적는 순간 남은 기록에서 지난날을 되살려 함께 넣는다.
- since보다 앞선 날은 어림이다. 화면이 그렇다고 알린다.
- [다음 작업](../TODO.md)은 141단계 정보교과교육론 보충이다.

## 7. 기존 앱을 유지하면서 업데이트하는 법

1. 아이패드의 TraceLab 앱 설정에서 **전체 백업 (ZIP)**을 저장하고 파일이 열리는지 확인한다. 7단계까지의 v1에는 설정·입력·테스트 케이스와 배치가 없으므로 별도 기록한다. 이전 앱은 v2를 읽지 못하므로 기존 v1도 보관한다. 앱 소스 ZIP과 사용자 백업 ZIP은 서로 용도가 다르다.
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

**현재 기록** — 140단계 전체 소스 ZIP이며 앱 버전은 v1.0.0이다. 공개 앱은 139단계이며 배포 커밋은 [42bcdf5](https://github.com/kgb2089/code-studio/commit/42bcdf516d6d25f669581fc4e0dd0306995cceb7)이다. 140단계는 배포하지 않았다. 다음 작업은 141단계 정보교과교육론 보충이다.
