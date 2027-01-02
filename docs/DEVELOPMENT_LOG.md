# 개발 기록

## 2026-12-14 · 현황 조사와 인수인계

**대상** · 첨부 코드와 GitHub의 기준 커밋 `0a54caf3`. 공개 기록 6개와 검토 시점의 Pages 배포 성공을 확인했다. 배포된 앱에서 편집기, 설정과 백업·새로고침 메뉴를 확인했다.

**관찰** · 저장소 두 곳을 모두 사용할 수 없는 모의 환경에서 전체 교체 함수가 정상 종료했다. 잘못된 전체 백업 구조가 파서를 통과했다. 채점식에서 기대 출력이 빈 경우 다른 출력도 통과했다. 실제 iPad에서의 데이터 손실 여부는 확인하지 않았다.

**결정** · 한 번에 한 가지 문제를 수정한다. 먼저 기존 데이터 보존에 영향을 주는 전체 복원의 성공 판정을 다룬다. [재현 범위](developer/KNOWN_ISSUES.md)를 남겼다.

## 2026-12-14 · 2단계 문서 정리

**대상** · [README](../README.md)를 문서의 출발점으로 구성하고 사용자 안내, 개발 설계와 작업 관리 기록을 분리했다. 이전 인수인계 문서의 경로와 다음 과제를 갱신했다. 구체적인 파일별 설명과 사용자가 따라 할 수 있는 두 배 계산 예제를 추가했다.

**확인** · 준비된 의존성으로 `npm run build`와 `npm test`를 다시 실행했다. TypeScript와 Vite 빌드가 성공했고 Vitest 5개 파일의 22개 테스트가 통과했다. 번들 크기 경고와 실기기 검증 공백은 [테스트 기록](developer/TESTING.md)에 남겼다.

**문서 검증** · README에서 나머지 23개 문서로 이동할 수 있는지 확인했다. 내부 링크 173개의 대상이 ZIP에 있다. 사용 설명서의 Python과 C 예제를 추출해 로컬 Python과 Clang C17에서 입력 7과 -3에 대한 출력 14와 -6을 확인했다. 브라우저 엔진에서의 수동 실행은 별도 검증 대상이다. ZIP에서 Markdown 이외의 파일 58개가 원본과 바이트 단위로 일치했다.

**전달 범위** · Markdown 문서만 변경했다. 원격 반영이나 배포를 하지 않았고, 기존 동작을 수정하지 않았다. 다음 작업은 [S1 검증 기준](HANDOFF.md)이다.

## 2026-12-14 · 3단계 S1 · 전체 복원 결과

**기준** · 첨부한 CodeStudio-Stage2(1).zip과 사용자가 승인한 로컬 2단계 ZIP의 SHA-256이 일치했다. 기준 커밋은 2단계 문서에 기록된 `0a54caf3`이다. Mac 연결 중단 후 첨부 원본에 변경을 다시 적용하고 새 환경에서 재검증했다.

**재현** · 임시 localStorage에 용량 초과를 발생시키고 IndexedDB를 비활성화했다. 수정 전 테스트에서 두 실패를 기대했지만 undefined가 반환됐다. 화면은 저장 결과를 기다리지 않고 교체됐다.

**수정** · src/storage/db.ts에서 각 저장 결과와 트랜잭션 종료를 확인하고 부분 쓰기 시각을 관리한다. src/App.tsx에서 저장 전 화면 교체를 막고 대기 편집과 결과 안내를 처리한다. package.json과 package-lock.json에 테스트 전용 fake-indexeddb를 추가했다.

**검증** · tests/restore.test.ts와 tests/restore-ui.test.ts의 최초 14건 및 기존 22건을 합쳐 S1 시점에 `npm run build`와 `npm test` 36건이 통과했다.

## 2026-12-14 · 3단계 S2 · 백업 검증

**재현** · format이 unknown이고 projects에 빈 객체만 있는 ZIP까지 전체 백업으로 분류됐다. 불완전한 전체 백업이 단일 프로젝트로 넘어가기도 했다. 새 tests/backup.test.ts 24건 중 수정 전 20건이 실패했다.

**수정** · src/storage/backup.ts에서 ZIP의 CRC32와 JSON 필드, 고유 ID, 소속 프로젝트, 부모 폴더와 순환 여부를 검사한다. 전체 백업 식별 파일이 있으면 검증 실패 시 즉시 거부한다. 단일 프로젝트와 일반 소스 가져오기는 읽은 ZIP을 재사용한다. 기존 저장 키, 버전과 내보내기 형식은 유지했다.

**최종 확인** · 백업 24건이 통과했다. 커밋 중 중단을 거부한 트랜잭션과 잘못된 형식의 화면 차단 검사도 각각 추가했다. `npm run build` 성공, `npm test` 8개 파일 62건 통과. 기존 CodeMirror 557.85 kB 경고가 남았다. Chromium 140에서 임시 데이터로 네 저장 조합과 재시작을 확인했다. [검증 절차](developer/TESTING.md)에 환경과 한계를 기록했다.

**남은 범위** · 실기기 저장 한도, 여러 창의 동시 편집과 홈 화면 앱의 오프라인 재기동은 미검증이다. 실제 사용자 데이터, 원격 저장소, 배포 상태는 변경하지 않았다. 다음 작업은 S3다.

## 2026-12-14 · 4단계 파일 저장과 채점 신뢰성

기준은 미배포 CodeStudio-Stage3.zip이다. SHA-256은 `26c03be19fad1b1fa0df63d3bc9eefd0562d853443e3a6dd29efdd976dfdf951`이다. 별도 폴더에서 소스와 임시 데이터로 각 결함을 먼저 재현했다.

### S3 · 빠른 파일 전환

A를 두 번 수정하고 40ms 안에 B로 전환해 수정했다. 동기 사본은 A2·B1이었지만 DB에는 A0·B1이 남았다. 이름 변경과 이동이 되돌아가고 파일·폴더·프로젝트 삭제 후 이전 노드가 다시 저장되는 사례도 재현했다. src/App.tsx의 단일 대기를 파일 ID별 대기로 교체하고 src/components/EditorPane.tsx에서 외부 문서 교체를 구분했다. 수정 전 실패한 8건과 기존 복원 테스트 16건이 통과했다.

### S4 · 수동 저장과 재시도

저장 전 완료 안내와 부분 실패 누락을 확인했다. src/storage/db.ts에서 실제 트랜잭션 완료 여부를 반환하도록 바꾸고 src/App.tsx가 두 결과에 따라 안내한다. 파일 쓰기 실패 후 화면 배치 저장이 과거 DB를 최신으로 만들던 현상도 수정했다. 최종 점검에서 두 번째 파일 저장이 거부되면 첫 파일 재시도가 누락되고 중단 예외가 남는 문제를 재현해 함께 수정했다. [저장 검사](../tests/save-ui.test.ts) 15건으로 S3와 S4를 확인했다.

### J1 · 빈 정답

빈 기대값과 실제 unexpected, 공백 기대값과 실제 0이 통과했다. src/types/ide.ts에 선택 필드 skipOutputCheck와 비교 생략 결과를 추가했다. src/App.tsx와 src/components/BottomPanel.tsx에서 무출력 비교, 생략 선택, 집계와 기존 판정 초기화를 처리한다. 명시적으로 생략한 경우만 비교를 건너뛴다. 기존 케이스도 그대로 읽고 기대 출력값을 지우지 않는다. 8건이 통과했다.

### J2 · 충돌과 중단

채점 중 편집기와 전역 단축키를 누르면 실행 요청이 1회에서 3회로 늘었다. 중단 후 다음 사례도 시작됐다. src/App.tsx에 공통 작업 상태를 두고 src/components/TopBar.tsx, BottomPanel.tsx, StatusBar.tsx, TraceVisualizer.tsx에서 진행 중인 작업을 반영했다. src/engines/runtimeController.ts는 교체된 워커의 늦은 응답을 무시하고 종료 시 타이머를 정리한다. [채점 화면 검사](../tests/grading-ui.test.ts)는 J1과 J2 합계 15건, [워커 검사](../tests/runtime-control.test.ts)는 2건이 통과했다.

### 최종 확인

- `npm run build` 성공, `npm test` 11개 파일 94건 통과. Vite의 500 kB 경고 기준을 앱 502.63 kB와 CodeMirror 557.85 kB가 넘었다.
- 로컬 빌드에서 Chromium 140으로 빠른 편집과 재시작, 오프라인 수동 저장 및 실패 후 재시도, Python과 C17 실행·추적·채점, 중단과 재실행을 확인했다. 저장소 오류는 테스트용 예외로 발생시켰다. [검증 절차](developer/TESTING.md)를 참고한다.
- 앱과 DB 버전, 프로젝트 백업 형식, 의존성 및 배포 설정을 유지했다. GitHub 반영과 배포는 하지 않았다. 실제 iPad의 저장 공간 부족과 강제 종료, 여러 창 동시 편집, 홈 화면 앱의 오프라인 재기동은 미검증이다. 다음 작업은 P1이다.

## 2026-12-14 · 5단계 편집 성능과 오프라인 업데이트

기준은 CodeStudio-Stage4.zip이다. SHA-256은 `2a9d88649a6acab7d7826473fc6da2e03361919ed7bb2401082ad9e206c63723`이다. 기존 작업 공간과 분리해 임시 데이터로 검사했다.

### P1

- App.tsx, storage/db.ts에서 전체 사본과 편집 기록을 분리했다. 128개 파일 모의 입력 30회에서 직렬화량은 94,327,160자에서 4,340자로 줄었다. 저장 실패·복원·손상과 크기별 입력을 save-ui.test.ts에 추가했다.
- runtimeController.ts, 두 언어 워커, ide.ts, trace.ts, BottomPanel.tsx에서 사전 준비, 제한 시간과 컴파일·실행 표시를 구분했다. runtime-control.test.ts와 scripts/measure-engines.mjs로 검사했다. vite.config.ts에서 학습 자료와 문법 분석을 분리했다.

### P2

- scripts/copy-engines.mjs, scripts/build-offline.mjs, package.json, vite.config.ts, public/sw.js에서 파일 검증과 설치 목록을 연결했다. engineManager.ts, pwa.ts, App.tsx와 SettingsModal.tsx에서 버전 확인, 재설치 실패 시 보존과 활성화 대기를 구현했다.
- tests/offline.test.ts와 scripts/check-offline.mjs에서 잘못된 응답과 저장 실패, 기존 v1 캐시의 이전, 오프라인 재시작을 모의했다. 자동 테스트 12개 파일 116건과 빌드가 통과했다. [측정 결과](developer/TESTING.md)에 수치와 남은 검증 범위를 기록했다.
- 실제 브라우저와 iPad 검사는 보류했다. 앱·DB 버전, 백업 형식과 패키지 잠금 파일은 유지했다. 커밋, 원격 반영과 배포는 하지 않았다. 다음 작업은 D1이다.

## 2026-12-14 · 6단계 오류 이동과 기능 분리

기준 파일은 `CodeStudio-Stage5(1).zip`이다. SHA-256은 `40e3e997747d98893a1d1242a9e6faab2a5839526f4c8dbfab51646fa3805854`다. 문서의 `0a54caf3`은 이전 공개 소스의 기준이다. 이번 변경은 첨부한 미배포 코드에만 적용했다.

### 수정 전후

| 순서 | 수정 전 | 수정 후 |
|---|---|---|
| 1. D1 | B의 오류가 A에 표시되고 A 탭으로 잘못 이동했다. | src/engines/projectFiles.ts가 상대 경로에 대응하는 ID를 찾는다. src/types/ide.ts의 진단에 ID를 붙여 App.tsx와 EditorPane.tsx에서 공유한다. 30ms 대기를 없애고 문서 전환 후 해당 줄로 이동한다. |
| 2. 저장 | App.tsx가 작업 공간 읽기부터 재시도까지 관리했다. | src/storage/useWorkspace.ts가 작업 공간과 복원, useFileSaves.ts가 파일별 대기와 재시도를 맡는다. 기존 150ms, 250ms, 350ms 지연과 복원 잠금을 유지했다. |
| 3. 실행 | App.tsx 안에 워커 생성과 종료, 캐시, 중단 제어가 섞여 있었다. | src/engines/useExecution.ts에서 하나의 활성 작업과 시작 언어를 관리한다. 중단된 작업의 늦은 응답은 무시한다. |
| 4. 채점 | 실행 함수가 출력 비교와 사례 반복을 모두 담당했고 하단 패널도 따로 집계했다. | src/grading/grading.ts에서 비교·순차 실행·집계를 처리한다. useGrading.ts는 사례와 결과를 관리한다. BottomPanel.tsx도 같은 집계 함수를 사용한다. |
| 5. 회귀 검사 | 루트에만 임시 헤더를 둬서 하위 폴더의 C 실행 추적이 실패했다. | src/workers/c.worker.ts와 src/engines/cInstrumenter.ts가 진입 파일 옆에 충돌 없는 헤더를 만든다. scripts/measure-engines.mjs에 실제 워커 검사를 추가했다. |

### 확인 결과

- `npm ci --no-audit --no-fund`로 기존 의존성을 준비했다. 각 분리 후 `npm run build`와 대상 테스트를 실행했다. App.tsx는 1,556행에서 704행으로 줄었다.
- 기존 테스트 12개 파일을 변경하지 않았다. tests/diagnostic-ui.test.ts 4건, project-files.test.ts 5건, grading.test.ts 3건을 추가했다. `npm test` 15개 파일 128건 통과. `node scripts/check-offline.mjs`의 파일 27개와 실제 WASM 실행·추적 검사도 통과했다.
- Node.js 24.24.0에서 검증한 소스를 ZIP으로 만들었다. 새 폴더에서 Node.js 22.24.0으로 의존성을 설치한 뒤 빌드, 128건과 오프라인 검사를 재확인했다. 최종 문서 반영 후 검사한 소스와 ZIP의 일치 여부를 검증했다.
- 임시 저장소와 로컬 Chromium 131에서 터치 오류 이동, 두 파일 저장과 다시 열기, 두 언어의 온라인·오프라인 실행·추적·채점, 취소 후 재실행을 확인했다. [재현 방법과 한계](developer/TESTING.md)를 참고한다.
- 앱 버전, DB와 저장 키, ZIP 형식, 패키지와 배포 워크플로는 유지했다. 실제 사용자 데이터는 사용하지 않았다. GitHub 커밋·반영과 배포는 하지 않았다. 실제 iPad는 보류했다. 다음 후보는 대표 학습 예제의 일반 실행과 추적 출력을 자동 비교하는 일이다.

## 다음 기록을 작성할 때

날짜, 기준 커밋, 문제를 보여 주는 입력, 예상과 실제 동작, 변경한 파일과 이유, 실행한 명령과 결과, 남은 위험, 배포 여부를 남긴다. 자동 테스트 통과와 기기에서의 확인은 별도로 작성한다.

## 2026-12-14 · 7단계 저장 상태와 파일 복구

**기준** · 5단계 ZIP에서 개발한 6단계 전체 소스 ZIP의 SHA-256은 `515a6c7ef4a7d2df6d792e83cb407a3f90e74da7861824ef9427c1191c8036f4`다. 원본을 유지하고 별도 사본에서 설치·빌드와 기존 128건 통과를 확인했다. 이번 작업은 학습 기능 확장에 앞서 데이터 보호를 우선했다.

**수정 전후** · 자동 저장 실패가 표시되지 않았고 프로젝트 생성 중 첫 파일 쓰기가 실패하면 프로젝트만 남았다. useSaveStatus와 saveKeys로 대상별 요청을 구분하고 useWorkspace, useFileSaves, db의 결과를 연결했다. App, StatusBar, SaveIndicator와 SavePanel에서 상태 확인, 재시도와 ZIP 내보내기를 제공한다. 새 프로젝트와 파일은 함께 기록한다. 한 저장소가 실패한 뒤 다른 저장소도 실패하면 세션만으로 과거 DB를 최신으로 판단하지 않게 했다.

**복구** · recovery와 db에서 파일별 지점의 신원과 크기를 확인한다. 미리보기에서 원본과 같은 폴더에 새 파일을 연다. 기기 DB와 백업 ZIP 버전은 v1이다. [자동 보관 범위와 실패 시 절차](developer/STORAGE.md)를 기록했다.

**검사** · protection-ui 14건과 recovery 9건을 추가하고 기존 save-ui에서 화면 갱신을 기다리도록 했다. 검사 조건은 유지했다. 빌드, 전체 151건, 오프라인 27개 응답, 실제 엔진과 로컬 Chromium의 [재현 절차](developer/TESTING.md)를 확인했다. 사용자 작업 공간을 열지 않았다. 실제 iPad 검증은 보류하고 GitHub 반영과 배포는 하지 않았다.

## 2026-12-14 · 8단계 전체 백업과 복원 전 사본

**기준** · 7단계 전체 소스 ZIP의 SHA-256은 `4c92c4417273143d6357915b8ea5ee6f91036099169969d748fe1cbecfd637ff`다. 별도 폴더에서 잠금 파일대로 의존성을 설치하고 151건을 먼저 확인했다. GitHub에 반영하거나 배포하지 않았다.

**변경** · backup과 backupState에서 전체 ZIP v2, v1 호환, 설정·세션·배치를 검증한다. App, SettingsModal, RestoreDialog에서 검색, 미리보기와 확인을 지원한다. useWorkspace와 db가 확인 직전의 편집을 보관하고 성공한 뒤에 화면을 교체한다. 기기 DB 버전은 1이다. [저장 절차와 제약](developer/STORAGE.md)을 기록했다.

**검증** · backup-v2 20건, before-restore 7건, backup-ui-v2 7건을 추가했다. restore-ui의 기존 검증을 유지하고 마지막 입력이 사본에 들어가는지 추가 확인했다. 빌드와 185건 통과, 오프라인 27개 응답, 실제 v1·v2 ZIP과 터치·키보드 검사를 [검증 기록](developer/TESTING.md)에 남겼다. iPad 기기와 장시간 사용 검증은 보류한다.

## 2026-12-14 · 9단계 실행 엔진과 추적 정확성

**기준** · 첨부한 CodeStudio-Stage8(1).zip의 SHA-256은 `5014f1485df03477983261f603811725f9344980d15777d9e5178ee86fd2bcb6`이다. 별도 작업 폴더에서 의존성 설치, 빌드와 185건 통과를 먼저 확인했다. 공개 저장소에서 파일을 가져오거나 변경하지 않았다.

**출력 기준** · tests/fixtures/learning-stdout.json에 CPython과 GCC C17의 결과를 고정했다. tests/engine-accuracy.test.ts는 앱의 실제 두 워커를 호출한다. 예제 56개의 최종 출력은 수정 전부터 모두 맞았다. 추가한 경계 사례와 중간 상태 검사에서 다음 차이를 확인하고 대상 검사로 수정 결과를 확인했다.

| 순서 | 수정 전 | 수정한 파일과 결과 |
|---|---|---|
| E1 | SystemExit 처리 누락, 이전 모듈과 매개변수 재사용, 무한대 JSON 오류, 객체를 표시할 때 추가 출력 발생 | python.worker.ts와 pythonTracer.ts에서 실행 드라이버를 공유하고 가상 파일·모듈을 갱신했다. 호출별 변수 비교, JSON 표현과 출력 수집을 보완했다. |
| E2 | 첫 단계에 최종 출력이 보이고 return 문자열과 조건문이 바뀌었다. 재귀식 평가 전에 호출 스택에서 빠졌다. | cInstrumenter.ts와 c.worker.ts에서 출력 길이와 원본 줄을 기록하고 실제 함수 종료 시 복귀를 처리한다. |
| E3 | 초기화한 배열과 트리 연결, 한글과 특수 실수 값이 누락됐다. 프로그램이 읽지 않는 주소를 추적기가 읽어 실패했다. | cInstrumenter.ts에서 선언과 필드 분석, 전역 상태, 접근 범위와 JSON 기록 방식을 보완했다. |
| E4 | 추적에서 오류 위치와 실제 종료 코드가 사라지고, 잘린 출력이 정답으로 인정됐다. | 두 워커, ide.ts, trace.ts, runtimeController.ts, useExecution.ts, TraceVisualizer.tsx와 grading.ts가 진단·종료·한도 정보를 전달하고 처리한다. |

**검증** · [검증 기록](developer/TESTING.md)에 설치와 빌드, 기존 185건과 신규 97건, 별도 워커 대조, 모의 오프라인 파일 27개와 Chromium 검사를 정리했다. 기본 400단계에서 생략된 C17 4-Queens는 800단계에서 끝까지 확인했다. 앱 버전, 저장 키, DB, 백업 v1·v2 호환, 잠금 파일과 배포 설정은 유지했다. 원격 반영·배포와 실제 iPad 검증은 하지 않았다. 다음 후보는 C17 여러 줄 배열 선언이다.

## 2026-12-14 · 10단계 C17 배열의 초기값과 첫 변경

- 기준은 미배포 `CodeStudio-Stage9.zip`이다. SHA-256은 `6a4588ed12bc3c45375f614e6abb41c29d2d7c37d0cb8634bd3d5e3e3ff5fdf5`이다. 인수인계와 할 일의 첫 미완료 항목을 선택했다.
- **E5** — 여러 줄로 나눈 `int a[]`를 3, 1, 2로 초기화하고 첫 원소를 9로 바꿨다. 일반 실행과 추적 모두 `9 1 2`를 출력했으나 배열 기록이 누락됐다. [C 계측기](../src/engines/cInstrumenter.ts)에서 선언을 분석할 때만 줄을 합친 뒤 선언이 끝난 시점과 첫 대입을 따로 기록했다. 초기화 함수의 실행 횟수와 원본 줄 번호도 확인했다.
- **E6** — 기록을 복원해도 첫 배열에만 주목하던 [추적 화면](../src/components/TraceVisualizer.tsx)에서 두 번째 배열의 생성이 빠졌다. 같은 이름의 다른 배열을 교환으로 표시하는 사례도 있었다. 배열별 이전 기록을 찾아 실제로 바뀐 배열에 표시하고 문자 배열의 첫 문자열을 보이게 했다.
- [새 검사 18건](../tests/c-multiline-array.test.ts)을 추가했다. [검증 절차](developer/TESTING.md)에 수정 전 실패와 재현 방법을 기록했다. 실제 의존성 설치, 빌드, 기존 282건과 추가 18건, 모의 오프라인 응답 27개 및 Chromium 온라인·오프라인 검사를 통과했다.
- README, CHANGELOG, TODO, ROADMAP, HANDOFF, 개발 기록, 엔진·시각화·기능·알려진 문제·검증 문서와 사용 설명서·문제 해결 안내를 갱신했다.
- 앱 v1.0.0과 저장 키, 백업 v1·v2, 기존 테스트와 학습 예제를 유지했다. 사용자 작업 공간을 건드리지 않았다. GitHub 반영과 배포는 하지 않았고 실제 iPad 검증은 보류했다. 다음 후보는 고정 크기 2차원 배열의 행·열 추적이다.

## 2026-12-14 · 11단계 C17 2차원 배열 실행 추적과 시각화

**기준** · 첨부한 `CodeStudio-Stage10(1).zip`의 SHA-256은 `b422117d0926c25d7da0fc758bfde24acb88c907ab1383a9a1585e589794a56f`다. 10단계 ZIP에 잠금 파일대로 의존성을 설치하고 기존 빌드와 300건 통과를 확인했다.

**E7** · [사용 예제](user/USER_MANUAL.md)는 일반 실행과 추적 모두 `3 9`를 출력했지만 선언 직후 grid가 누락됐다. src/engines/cInstrumenter.ts와 src/types/trace.ts에서 2차원 선언을 구분하고 실제 값, 전체 행·열 수, 원소 크기와 위치를 기록한다. 초기화되지 않은 일반 지역 배열을 읽지 않는다.

**E8** · src/components/TraceVisualizer.tsx에서 배열의 생성과 변경을 핵심 단계에 포함하고 같은 좌표의 이전 값과 현재 값을 비교한다. 단일 문장으로 된 한 줄 반복문의 본문에도 기록을 추가했다. 검증 중 동명 매개변수로 전역 배열의 행 수가 0으로 바뀌어 매개변수를 행 포인터로 처리했다.

**검증** · tests/c-matrix.test.ts 20건을 추가했다. [검증 기록](developer/TESTING.md)에 320건 통과와 빌드, 모의 오프라인 응답 27개, 로컬 Chromium의 터치·키보드 검사 및 남은 제약을 기록했다. README, CHANGELOG, TODO, ROADMAP, HANDOFF, 개발 기록, 엔진·시각화·기능·알려진 문제·검증 문서, 사용 설명서와 문제 해결 안내를 갱신했다.

**전달** · 앱 v1.0.0, 저장 키, DB, 백업 v1·v2, 학습 예제, 잠금 파일과 배포 설정을 유지했다. 실제 사용자 데이터에 접근하지 않았다. GitHub 반영과 배포를 하지 않았고 실제 iPad 검증은 보류했다. 다음 후보는 한 줄 함수 본문의 2차원 선언과 변경 기록이다.

## 2026-12-14 · 12단계 C17 한 줄 함수의 2차원 지역 배열

**기준** · 첨부된 미배포 `CodeStudio-Stage11(1).zip`의 SHA-256은 `2c3b108c45e206bf738fcda4276bd382c86ba0cf649fcc26506d46d0bf385287`이다. GitHub에서 소스를 가져오지 않았다. 기존 320건을 먼저 확인했다.

**E9** · 함수 전체가 한 줄일 때 `3 9`가 출력되지만 grid의 생성과 대입 기록이 없었다. [C 계측기](../src/engines/cInstrumenter.ts)에 괄호와 문장 경계를 확인하는 처리를 추가했다. 원본 행을 유지하면서 초기화와 대입을 분리한다. [기존 화면](developer/VISUALIZATION.md)은 실행 순서로 단계를 선택할 수 있어 유지했다.

**E10** · 반복 인덱스가 가린 전역 표를 참조하던 문제와 반환문이 없는 함수에서 동명 지역 표를 전역으로 읽던 문제를 수정했다. 복합 본문을 보존할 때도 가려진 변수를 읽지 않도록 했다. 전역 표만 갱신하는 함수는 기존 종료 시점의 값을 확인했다.

**검증** · [검사 17건](../tests/c-matrix.test.ts)을 추가했다. [검증 기록](developer/TESTING.md)에 Node.js 26 실행 옵션, 337건과 빌드 통과, 모의 오프라인 응답 27개 및 jsdom 화면 이동 검사를 기록했다. 브라우저 연결 초기화 실패로 실제 브라우저의 터치와 오프라인 재시작은 미확인이다.

**전달** · README, CHANGELOG, TODO, ROADMAP, HANDOFF, 개발 기록, 엔진·시각화·기능·알려진 문제·검증 문서와 사용 설명서·문제 해결 안내를 갱신했다. 앱 v1.0.0, 저장 키, DB, 백업 v1·v2, 학습 예제, 잠금 파일과 배포 설정을 유지했다. 사용자 작업 공간에 접근하지 않았다. 실제 iPad 검증은 보류했으며 GitHub 반영과 배포는 하지 않았다. 다음 후보는 중첩 블록을 벗어난 뒤의 동명 지역 변수 표시 점검이다.

## 2026-12-14 · 13단계 C17 중첩 블록과 변수 유효 범위

**기준** · 첨부한 `CodeStudio-Stage12(1).zip`의 SHA-256은 `b2233bbf4f14ec96bd77f4bfccc44c55e5301a07f3654415dfffbb48ac3d59b6`이다. ZIP 기준으로 기존 337건을 확인하고 별도 사본에서 작업했다.

**E11** · `src/engines/cInstrumenter.ts`에서 `} else {`의 깊이 변화가 0이어서 이전 지역 변수를 계속 사용했다. 닫힌 블록을 먼저 정리하도록 바꿨다. 바깥 배열이 정수로 보이거나 추적용 컴파일만 실패하는 문제를 해결했다.

**E12·E13** · 호출마다 지역 변수의 이름과 주소로 마지막 값을 찾는다. 임시 로그에서 새 자동 선언을 구분하고 `src/types/trace.ts`의 선택 필드로 처음 기록된 단계를 전달한다. `src/components/TraceVisualizer.tsx`에서 가려졌던 배열을 다시 생성으로 표시하지 않고 바깥 원소의 이전 값과 비교한다.

**검증** · `tests/c-scope.test.ts` 22건을 추가했다. [검증 기록](developer/TESTING.md)에 수정 전 실패, 359건과 빌드 통과, 모의 오프라인 응답 27개, 로컬 서버 종료 전후의 실행 결과와 화면 이동 범위를 기록했다.

**전달** · README, CHANGELOG, TODO, ROADMAP, 인수인계와 개발 기록, 엔진·시각화·기능·알려진 문제·검증 문서, 사용 설명서와 문제 해결 안내를 갱신했다. 앱 v1.0.0, 저장 키와 DB, 백업 v1·v2, 학습 예제, 잠금 파일과 배포 설정은 유지했다. 실제 사용자 자료를 사용하지 않았다. iPad 검증은 보류했고 GitHub 반영과 배포는 하지 않았다. 다음 후보는 배열 원소를 가리키는 포인터의 주소와 화면 표시 대조다.

## 2026-12-14 · 14단계 C17 배열 원소와 포인터 연결

**기준** · 직전 전달본 `CodeStudio-Stage13.zip`의 SHA-256은 `e215816d2e4b672b4788ec2c72fed3349a4f8981c6e0c2e9e1081c024785a7aa`다. 별도 사본에서 빌드와 기존 359건을 확인했다.

**E14·E15** · `src/engines/cInstrumenter.ts`에 1차원 배열 원소 크기와 주소 계산을 추가했다. `src/components/arrayPointers.ts`와 `src/components/TraceVisualizer.tsx`에서 포인터가 현재 가리키는 배열 위치와 주소를 함께 표시한다. 포인터만 움직이는 단계가 핵심 보기에서 빠지던 문제를 고쳤다.

**E16** · 별표가 자료형에 붙은 초기화 선언과 한 줄 함수에서 표 뒤에 초기화한 단순 포인터의 누락을 보완했다. 포인터를 통해 메모리를 추가로 읽지 않는다.

**검증** · `tests/c-array-pointers.test.ts` 21건을 추가했다. [검증 기록](developer/TESTING.md)에 380건과 빌드 통과, 모의 오프라인 27개, 실제 로컬 브라우저에서 네 가지 배열 보기와 서버 종료 후 표 예제를 확인한 범위를 기록했다.

**전달** · README, CHANGELOG, TODO, ROADMAP, 인수인계와 개발 기록, 엔진·시각화·기능·알려진 문제·검증 문서, 파일 안내, 사용 설명서와 문제 해결을 갱신했다. 앱 v1.0.0, 사용자 저장 방식, 백업 v1·v2, 학습 예제, 잠금 파일과 배포 설정을 유지했다. 실제 사용자 자료는 사용하지 않았다. iPad 검증은 보류했고 GitHub 반영과 배포는 하지 않았다. 다음 후보는 Python 리스트의 참조와 재대입 표시 확인이다.

## 2026-12-14 · 15단계 Python 객체 참조와 리스트 시각화

**기준** · 첨부한 `CodeStudio-Stage14(1).zip`의 SHA-256은 `8b9b45d7516da5a5e3dfe775a903560e6fb27f6c730a8f074a110218c81bf490`이다. 별도 사본에서 빌드와 380건 통과를 확인했다. 원격 저장소의 파일을 사용하지 않았다.

**E17** · [워커](../src/workers/python.worker.ts)와 [추적 자료형](../src/types/trace.ts)에 이름별 참조 변경 정보를 추가했다. 같은 내용을 복사해도 객체 ID가 달라지면 표시한다. [단계별 표시](../src/components/pythonListSteps.ts)에서 같은 ID에 속한 이름과 번호를 묶는다.

**E18** · [리스트 비교](../src/engines/pythonLists.ts)와 [실행 추적 화면](../src/components/TraceVisualizer.tsx)에서 맨 앞과 중간의 추가·삭제를 구별한다. 중복되거나 여러 동작이 섞여 한 구간으로 설명할 수 없는 경우에는 위치를 단정하지 않는다.

**E19** · [Python 기록기](../src/engines/pythonTracer.ts)는 리스트의 길이와 앞 40개 원소를 따로 기록한다. 한 객체의 여러 이름은 같은 표로 보고, 얕은 복사로 공유한 내부 행은 같은 번호를 표시한다. 내용이 바뀐 한 단계를 한 번만 센다.

**검증** · [추가한 34건](../tests/python-list-references.test.ts)을 포함한 414건, 빌드와 모의 오프라인 파일 27개 검사가 통과했다. [검증 기록](developer/TESTING.md)에 로컬 Chromium의 보기·키보드·터치 모의 입력 및 서버 종료 후 검사 범위를 남겼다.

**전달** · README, CHANGELOG, TODO, ROADMAP, 인수인계, 개발 기록, 엔진·시각화·기능·알려진 문제·검증 문서, 파일 안내와 사용 설명서, 문제 해결 문서를 갱신했다. v1.0.0, 저장 키와 DB, 백업 v1·v2, C17 계측, 학습 예제, 잠금 파일과 배포 설정은 유지했다. 실제 사용자 자료를 쓰지 않았다. iPad 검증은 보류했으며 GitHub 반영과 배포는 하지 않았다. 다음 후보는 딕셔너리의 참조와 키 변경 확인이다.

## 2026-12-14 · 16단계 Python 딕셔너리 참조와 키 변화

**기준** · 직전 전달본 `CodeStudio-Stage15.zip`의 SHA-256은 `ecd865a054909e9e757e23a18437ce3b62e692e7d3b790d44124cd4b58ca94d4`다. 414건을 통과한 사본과 123개 파일이 같은지 확인하고 ZIP에서 새 작업 사본을 만들었다.

**E20** · [공통 참조 처리](../src/components/pythonReferences.ts)와 [값 비교](../src/engines/pythonValues.ts)를 분리했다. [워커](../src/workers/python.worker.ts)는 딕셔너리의 참조 변경과 내용 변경을 따로 표시한다. [리스트 비교](../src/engines/pythonLists.ts)와 [리스트 단계](../src/components/pythonListSteps.ts)도 같은 규칙을 사용한다.

**E21** · [기록기](../src/engines/pythonTracer.ts)와 [자료형](../src/types/trace.ts)에 앞 25개 키의 비교 ID, 표시 이름, 필드 이름과 전체 크기를 추가했다. [키별 비교](../src/components/pythonDictSteps.ts)는 보이는 구간이 달라졌을 때 새 키의 추가나 기존 키의 삭제를 단정하지 않는다.

**E22** · [실제 실행 추적](../src/components/TraceVisualizer.tsx)에 [딕셔너리 표](../src/components/DictionaryView.tsx)를 연결했다. 내부 객체의 공유와 참조 교체를 표시하고, 여러 표에서 같은 단계에 나타난 변경은 한 번만 센다.

**검증과 전달** · [신규 38건](../tests/python-dictionaries.test.ts)과 기존 414건, 빌드 및 모의 오프라인 응답 27개 검사가 통과했다. [검증 기록](developer/TESTING.md)에 브라우저와 서버 종료 뒤 검사 범위를 정리했다. README, 변경 이력, 할 일, 로드맵, 개발 기록과 인수인계, 기능·엔진·시각화·알려진 문제·검증 문서, 사용자 설명서·파일 안내·문제 해결 문서를 갱신했다.

앱 버전 v1.0.0과 저장 키, DB, 백업 v1·v2, C17 계측, 학습 예제, 잠금 파일과 배포 설정은 유지했다. 실제 사용자의 파일을 사용하지 않았다. 실제 iPad 검증은 보류했고 GitHub 반영과 배포는 하지 않았다. 다음 후보는 문자열 키를 쓰는 인접 리스트 그래프의 연결 상태 확인이다.

## 2026-12-14 · 17단계 Python·C17 그래프 실행 추적

**기준** · 14단계에서 이어 개발한 16단계 전체 소스 ZIP의 SHA-256은 `21305fce5c554f680429b6e5a14e04f179d026e3650705e63b8b900a48b8a845`이다. 이전 검사본 128개 파일과 일치했다. 직전 ZIP과 사용자 데이터는 유지했다.

**재현** · 한글 정점과 이웃의 표기가 달라 선이 사라졌다. C17은 인접 행렬이 표로만 표시됐다. 기본 DFS에서 전역 방문 배열이 모두 1일 때 복귀 중인 호출의 사본에는 0이 두 개 남았다. 다익스트라에서 선언 뒤 채우는 지역 행렬은 안전한 추적 대상에서 빠졌다.

**수정** · [공통 판정](../src/components/graphSteps.ts)과 [도식](../src/components/TraceGraph.tsx)을 [실행 추적](../src/components/TraceVisualizer.tsx)에 연결했다. [C17 계측 결과](../src/engines/cInstrumenter.ts)에서 같은 전역 배열의 최신 기록을 반영한다. [예제](../src/learning/algorithms.ts)는 C17 BFS와 다익스트라의 선언 시 초기화, Python 다익스트라의 확정 순서를 보완했다. 기존 표와 출력은 유지했다.

**검증** · [그래프 검사](../tests/graph-trace.test.ts) 32건 추가, 빌드와 전체 484건 통과. [검증 기록](developer/TESTING.md)에 모의 오프라인 응답 27개, 로컬 브라우저에서 접근 가능한 서버와 서버 종료 후의 결과를 남겼다. 사용자 설명서, 문제 해결, 파일 안내, 설계와 개발 문서, 변경 이력과 인수인계를 갱신했다.

**범위** · 인식 가능한 변수 이름과 기록 길이에 한도가 있다. 저장 형식, 백업 v1·v2, 앱 버전과 배포 설정은 그대로다. 실제 iPad 검증은 보류했다. GitHub 반영과 배포는 진행하지 않았다.

## 2026-12-15 · 18단계 Python·C17 연결 리스트

**기준** · 첨부한 `CodeStudio-Stage17(1).zip`의 SHA-256은 `483714b7eb9158ebe2aa91a5653871c9ca226ffbe0fc8230d0eb642f4eac06ef`이다. 131개 파일의 전체 소스에서 시작했고 기존 484건 통과를 재확인했다.

**원인과 수정** · Python의 직렬화 깊이 때문에 head만 남은 긴 연결이 끊겼다. [Python 기록](../src/engines/pythonTracer.ts)과 [워커](../src/workers/python.worker.ts)를 보완했다. [C17 계측기](../src/engines/cInstrumenter.ts)와 [자료형](../src/types/trace.ts)은 초기화한 지역 노드와 힙 할당을 구별한다. [경로 판정](../src/components/linkedListSteps.ts)과 [노드 카드](../src/components/TraceLinkedList.tsx)를 [실행 추적](../src/components/TraceVisualizer.tsx)에 연결했다. [예제](../src/learning/dataStructures.ts), [생성기](../src/learning/generators.ts), [학습 화면](../src/components/LearningPanel.tsx)에 앞쪽 삽입·삭제를 반영했다.

**검증과 전달** · [신규 43건](../tests/linked-list.test.ts)을 포함한 527건, 빌드와 모의 오프라인 검사, 서버 종료 전후 Chromium 동작을 [검증 문서](developer/TESTING.md)에 기록했다. 사용자 안내, 개발 문서, 변경 이력과 인수인계를 갱신했다. 기존 테스트, 잠금 파일, 앱 v1.0.0, 저장 키, DB와 백업 v1·v2, 배포 설정을 유지했다. 실제 사용자 파일은 사용하지 않았다. iPad 검증은 보류했고 GitHub 반영과 배포는 하지 않았다. 다음은 두 언어의 스택과 큐다.

## 2026-12-15 · 19단계 Python·C17 스택과 큐

**기준** · 18단계 전체 소스 ZIP의 SHA-256은 `d4f3bac3dfb851297ae25d6f7c49191428c78df42e6e38d361600d57be0d0472`이다. 원본의 527건을 통과한 뒤 기본 예제와 짧은 배열에서 누락을 재현했다.

**변경** · [Python 추적기](../src/engines/pythonTracer.ts)와 [워커](../src/workers/python.worker.ts)가 표준 deque와 길이를 기록한다. [C17 계측기](../src/engines/cInstrumenter.ts)는 호출 중 변경한 전역 인덱스를 유지한다. [사용 구간 계산](../src/components/linearSteps.ts)과 [상태 요약](../src/components/LinearSummary.tsx)을 [실행 추적](../src/components/TraceVisualizer.tsx)에 연결했다. 포인터는 실제 칸 번호로 대조하고 같은 리스트의 변화가 이중으로 표시되지 않게 했다. [학습 명령](../src/learning/generators.ts)과 [학습 화면](../src/components/LearningPanel.tsx)에 양 끝 확인과 입력 번호, 꺼낸 순서를 추가했다. [예제](../src/learning/dataStructures.ts)의 고정 출력은 유지했다.

**검증** · [신규 45건](../tests/linear-trace.test.ts)을 포함한 30개 파일 572건과 빌드, 모의 오프라인 검사 27개가 통과했다. [검증 기록](developer/TESTING.md)에 로컬 서버 종료 전후의 두 언어 예제 8개와 방향키 왕복 결과를 남겼다.

**한계와 전달** · 자동 판정은 예제의 이름과 인덱스 규칙에 의존한다. Python 앞 40개, C17 앞 32칸 밖의 원소 값은 미기록으로 다룬다. v1.0.0과 사용자 데이터 저장 방식, 백업 v1·v2를 유지했다. 실제 iPad 검증은 보류했고 GitHub 반영과 배포는 하지 않았다. 다음 작업은 20단계 트리다.

## 2026-12-15 · 20단계 Python·C17 트리

**기준** · 19단계 전체 소스 ZIP의 SHA-256은 `78866fac2c378e5bd7ecaffd4658b4543d1e6dbb61595c52389dae7905bd7bab`이다. 기존 572건을 통과한 뒤 누락된 노드와 학습 순서 오류를 4건으로 재현했다.

**변경** · [Python 추적기](../src/engines/pythonTracer.ts)와 [C17 계측기](../src/engines/cInstrumenter.ts)가 잎·자식 주소와 지역 구조체를 기록한다. [트리 판정](../src/components/treeSteps.ts)과 [공통 도식](../src/components/TreeDiagram.tsx)을 실행 추적과 학습 모드에 연결했다. [예제](../src/learning/dataStructures.ts)는 값을 읽는 시점을 명시하고 [학습 단계](../src/learning/generators.ts)는 빈 자리, 레벨 순회, 중복값과 편향 트리 탐색을 다룬다. 기존 소스 파일과 고정 출력은 자동으로 바꾸지 않는다.

**검증과 전달** · [신규 54건](../tests/tree-trace.test.ts)을 포함한 31개 파일 626건과 빌드, 모의 오프라인 응답 27개 검사가 통과했다. [검증 기록](developer/TESTING.md)에 서버 종료 전후 로컬 브라우저 점검 범위를 남겼다. 실행 화면은 최대 24개 노드와 최근 6개 경로를 표시한다. 사용자 정의 필드나 함수 이름은 인식이 제한된다. v1.0.0, 저장 형식과 백업 v1·v2를 유지했다. 실제 iPad 검증은 보류했으며 GitHub 반영과 배포를 하지 않았다. 다음은 21단계 재귀 호출이다.

## 2026-12-15 · 21단계 Python·C17 재귀 호출

**기준** · 공개 기준 커밋 `0a54caf3` 이후 변경을 담은 20단계 전체 소스 ZIP에서 시작했다. 첨부 ZIP의 SHA-256은 `7594d4afd85c0ac2fe467912a6a41c4fc0b24f70d31d05bc91f7ad803117ae08`이다. 기존 626건을 확인한 뒤 새 검사에서 6건의 실패를 재현했다.

**실행 추적** · [Python 추적기](../src/engines/pythonTracer.ts)는 호출마다 새 ID와 매개변수 이름을 기록하고 정상 반환과 예외 전파·일시 중단을 구분한다. [C17 계측기](../src/engines/cInstrumenter.ts)는 진입 인자와 반환형에 맞춘 값을 호출별로 기록한다. [프레임 형식](../src/types/trace.ts), [단계 판정](../src/components/callSteps.ts), [호출 카드](../src/components/CallStack.tsx), [실행 화면](../src/components/TraceVisualizer.tsx)을 연결해 호출별 지역 변수와 복귀 순서, 이전 단계로 이동하는 버튼을 추가했다.

**학습** · [재귀 모형](../src/learning/recursion.ts)에서 0~7의 팩토리얼과 피보나치 입력, 두 언어 예제, 단계별 계산을 관리한다. [주제](../src/learning/algorithms.ts)와 [단계 생성기](../src/learning/generators.ts), [학습 화면](../src/components/LearningPanel.tsx)을 갱신했다. 두 갈래 복사 파일명에 `-fib`를 붙여 팩토리얼과 분리했다.

**검증과 전달** · [신규 54건](../tests/recursion.test.ts)을 포함한 32개 파일 680건, 빌드와 모의 오프라인 응답 27개를 확인했다. [검증 기록](developer/TESTING.md)에 로컬 브라우저의 서버 종료 전후 점검을 남겼다. 사용자 코드의 기저 조건은 후보로 표시하고 C17에서 일부 복합 반환식과 비숫자형은 값이 생략된다. 앱 v1.0.0과 저장·백업 v1·v2를 유지했다. 실제 iPad 검증은 보류했으며 GitHub 반영·배포는 하지 않았다. 다음은 22단계 메모리 시각화다.

## 2026-12-15 · 22단계 Python·C17 메모리 시각화

**기준** · 공개 커밋 `0a54caf3` 이후 변경을 포함한 21단계 ZIP의 SHA-256은 `a077e9d442b539ed6006b71da5db4509db190b09d9c5719aa7c3353b9dd6267d`다. 144개 파일이 작업 사본과 일치했다. 신규 검사 4건으로 이름·필드·관찰 종료와 C17 재할당 번호·내부 주소의 누락을 재현했다.

**추적** · [C17 계측기](../src/engines/cInstrumenter.ts)와 [타입](../src/types/trace.ts)에 할당 번호와 실제 동작 기록을 추가했다. [단계 판정](../src/components/memorySteps.ts)과 [메모리 카드](../src/components/MemoryView.tsx)를 [실행 화면](../src/components/TraceVisualizer.tsx)에 연결했다. Python은 기존 객체 ID를 사용한다. 단순 주소 일치로 포인터의 유효성을 단정하지 않는다.

**학습** · [두 언어 예제](../src/learning/memory.ts)와 [비교 실습](../src/components/MemoryLab.tsx)을 [학습 패널](../src/components/LearningPanel.tsx)에 추가했다. [앱](../src/App.tsx)이 파일명을 전달해 기존 실습을 보호한다. [빌드 설정](../vite.config.ts)에서 메모리 기능을 별도 묶음으로 나눴다.

**검증과 전달** · [신규 54건](../tests/memory.test.ts)을 포함한 33개 파일 734건, 빌드와 모의 오프라인 응답 28개, 로컬 서버 종료 전후 두 언어 실습을 확인했다. [검증 기록](developer/TESTING.md)에 실제 실행과 모의 입력 범위를 남겼다. 앱 v1.0.0과 저장 형식, 백업 v1·v2를 유지했다. 실제 iPad 검증은 보류했으며 GitHub 반영·배포는 하지 않았다. 다음 후보는 값과 참조 대상 예측 연습이다.

## 2026-12-18 · 23단계 메모리 예측 연습

**재현과 설계** · 두 언어 모두 마지막에 12와 20을 출력한다. 출력만으로는 그 직전에 a와 b가 같은 대상을 가리켰는지 확인하기 어렵다. [예제 생성](../src/learning/memory.ts)과 [판정](../src/learning/prediction.ts)을 나눴다. 두 값이 모두 15여도 서로 다른 대상을 가리킬 수 있는 응용 예제를 추가했다.

**변경** · [App](../src/App.tsx), [학습 화면](../src/components/LearningPanel.tsx), [메모리 실습](../src/components/MemoryLab.tsx)을 [예측 화면](../src/components/PredictionLab.tsx)에 연결했다. [실행 관리](../src/engines/useExecution.ts)는 내장 파일과 빈 입력을 사용한다. 편집 중인 파일, 기존 출력과 추적, 백업 형식, 워커, 배포 설정을 유지했다.

**검증과 수정** · C17 응용에서 같은 대입문이 9행과 12행에 있었다. 12행의 대상이 잘못 표시된 문제를 수정한 뒤 [실행 검사 46건](../tests/prediction.test.ts)과 [화면 검사 14건](../tests/prediction-ui.test.ts), 전체 35개 파일 794건, 빌드, 오프라인 응답 28개를 확인했다. [검증 기록](developer/TESTING.md)에 실제 워커와 모의 기록의 범위, 서버를 종료한 뒤의 재실행 결과를 구분했다.

**전달** · 22단계 ZIP을 기준으로 완성한 미배포 전체 소스다. 실제 iPad 검증은 보류했다. [다음 후보](../TODO.md)는 재귀 호출 예측 연습이다.

## 2026-12-18 · 24단계 재귀 호출 예측 연습

**기준과 재현** · 첨부한 23단계 ZIP(153개 파일, SHA-256 `e690ff4fc0cec2e53c9771efb7791b63703a13f457b7005a31afe28f56f867f6`)에서 시작했다. 학습 모드의 재귀에서 단일 4!을 고르면 계산 과정을 볼 수 있지만 호출별로 먼저 답을 적어 비교할 수 없었다. 기대한 동작은 #2가 진입할 때 받은 3과 복귀할 때 돌려준 6을 같은 행에서 대조하는 것이다. 재귀 학습 화면에서 내장 예제만 실행하고 편집기와 저장소에는 예측을 쓰지 않는다.

**E43** · [학습 패널](../src/components/LearningPanel.tsx)의 적용된 팩토리얼 입력과 예제 언어를 [답안 화면](../src/components/RecursionPrediction.tsx)에 연결했다. [판정 함수](../src/learning/recursionPrediction.ts)는 호출 ID로 진입과 복귀를 짝짓는다. 비교 표는 진입 순으로, 계산 과정은 실제 복귀 순으로 보여준다. 0!과 1!도 각각 한 번의 호출을 확인한다.

**E44** · [기존 메모리 예측](../src/components/PredictionLab.tsx)에서 [공통 실행 처리](../src/components/usePracticeCheck.ts)를 분리했다. 실패·중단·추적 한도에 걸리면 답을 지우지 않고 다시 시도할 수 있다. 언어나 적용된 수가 달라지면 이전 결과를 새 표에 표시하지 않는다.

**검증과 전달** · [실행 검사 62건](../tests/recursion-prediction.test.ts)과 [화면 검사 19건](../tests/recursion-prediction-ui.test.ts)을 추가했다. 전체 37개 파일 875건, 빌드, 오프라인 응답 28개, 로컬 Chromium에서 서버 종료 전후 양쪽 언어의 비교를 확인했다. [검증 기록](developer/TESTING.md)에 명령과 범위를 남겼다. README, 변경 이력, 할 일, 로드맵, 인수인계와 사용자·개발 문서를 갱신했다.

앱 v1.0.0, 기존 예제와 실행 엔진, 저장 키·DB와 백업 v1·v2, 패키지 잠금 파일, 배포 설정을 유지했다. 사용자 작업 공간은 사용하지 않았다. 실제 iPad 검증은 보류했고 GitHub 반영과 배포는 진행하지 않았다. 다음 후보는 두 갈래 재귀에서 같은 인자를 받은 호출의 부모와 복귀 순서 예측이다.

## 2026-12-18 · 25단계 두 갈래 재귀 예측 연습

**기준과 재현** · 직전 24단계 ZIP의 SHA-256은 `4df1926d68ff8c1689829b3d29eb2692cb7bf8d5cc615100f0508d5c8aeabc28`이다. 작업 사본의 158개 파일과 일치했다. 재귀에서 두 갈래 · fib(4)를 선택하면 팩토리얼 예측이 닫히고 실제 부모와 복귀 순번을 비교할 수 없었다. 기대 동작은 같은 fib(2)인 #3과 #7의 부모를 각각 #2와 #1로, 전체 아홉 호출 중 복귀 순번을 3번째와 8번째로 구분하는 것이다. 학습 패널에서 내장 예제로만 비교하고 답은 저장소에 쓰지 않는다.

**E45** · [학습 화면](../src/components/LearningPanel.tsx)에서 단일·두 갈래 연습을 연결했다. [판정 함수](../src/learning/recursionPrediction.ts)는 첫 번째 가지가 복귀한 뒤 두 번째 가지로 진입할 때도 대기하는 부모 ID와 전체 복귀 순번을 추적한다. [예측 표](../src/components/RecursionPrediction.tsx)에서 같은 인자를 선택해도 전체 순번을 유지한다. [빌드 설정](../vite.config.ts)은 기존 학습 묶음에 예측 화면을 포함한다.

**E46** · [실행 검사](../tests/recursion-prediction.test.ts) 60건과 [화면 검사](../tests/recursion-prediction-ui.test.ts) 20건을 추가했다. 종료한 ID의 재사용, 부모 경로 이상, 누락·잘림, 인자별 전환과 중단 후 재시도를 확인했다. [검증 기록](developer/TESTING.md)에 전체 955건과 빌드, 모의 오프라인 검사 28개, 로컬 Chromium에서 서버 종료 전후의 범위를 정리했다.

**전달** · 사용자 안내, 설계와 검증 문서, 변경 이력과 인수인계를 갱신했다. v1.0.0과 기존 예제, 워커, 저장 키·DB와 백업 v1·v2, 패키지 잠금 파일과 배포 설정을 유지했다. 임시 자료만 사용했다. 실제 iPad 검증과 GitHub 반영·배포는 하지 않았다. 다음 후보는 기본 피보나치 재귀와 메모이제이션의 중복 계산 비교다.

## 2026-12-18 · 26단계 피보나치 중복 계산 비교

**기준과 재현** · 25단계 ZIP의 SHA-256은 `c1abb7628377e9e3ebabd4947e921ca0a3b858c38f1e1db5232ec6a300c9308a`이다. 작업 사본 158개 파일이 일치했다. 학습 모드에서 두 갈래 · fib(4)를 선택하면 두 fib(2)의 부모를 확인할 수 있지만 결과를 저장하면 호출이 얼마나 줄어드는지 대조할 수 없었다. 기대 동작은 기본 재귀와 메모이제이션의 최종값, 진입 횟수와 저장한 값의 재사용 횟수를 실제 실행에서 비교하는 것이다. 내장 예제만 사용하고 기존 파일과 저장 구조를 유지한다.

**E47** · [기존 피보나치 코드](../src/learning/recursion.ts)에서 기본 함수 정의를 분리하고 [비교 코드](../src/learning/fibComparison.ts)와 공유했다. [재귀 관찰](../src/learning/recursionPrediction.ts)의 정수 판독과 기본 호출 검증을 재사용했다. fib_memo에서는 진입과 복귀의 표, 반환 경로와 앞서 값을 저장한 호출 번호를 대조한다.

**E48** · [학습 패널](../src/components/LearningPanel.tsx)에 [비교 화면](../src/components/FibComparisonLab.tsx)을 연결했다. 이전·다음 복귀와 재사용 위치로 이동할 수 있다. [공통 실습 실행](../src/components/usePracticeCheck.ts)은 재실행 시 이전 표를 지운다. [빌드 설정](../vite.config.ts)에서 비교 화면을 기존 학습 묶음에 포함했다.

**검증과 전달** · [실행 검사 78건](../tests/fib-comparison.test.ts), [화면 검사 19건](../tests/fib-comparison-ui.test.ts)을 추가했다. [검증 기록](developer/TESTING.md)에 전체 1,052건과 빌드, 오프라인 응답 28개와 브라우저 점검을 남겼다. 사용자 안내, 설계 문서, 변경 이력과 인수인계를 갱신했다. 기존 v1.0.0, 실행 워커, 저장 구조와 백업 v1·v2, 패키지 잠금 파일과 배포 설정을 유지했다. 별도 테스트 자료만 썼고 iPad 실기기 검증, GitHub 반영과 배포는 진행하지 않았다. 다음 후보는 상향식 피보나치와 메모이제이션의 표 채우기 비교다.

## 2026-12-18 · 27단계 피보나치 표 채우기 비교

**기준과 재현** · 26단계 ZIP의 SHA-256은 `2464d3f30fbd3802b437d6fc4f2864e7bc095b4b49afb6217164abeb89723ffb`이며 작업 사본 162개 파일이 일치했다. 기존 학습 모드의 fib(4)는 메모이제이션의 저장·재사용을 보여 주지만 반복문이 표를 채우는 순서와 나란히 볼 수 없었다. 기대 동작은 두 방식의 최종값 3과 첫 저장 순서 1→0→2→3→4, 0→1→2→3→4를 실제 기록으로 비교하는 것이다. 실습은 편집 파일과 저장소를 변경하지 않는다.

**E49** · [메모이제이션 코드](../src/learning/fibComparison.ts)에서 함수 정의와 호출·배열 검증을 분리하고 [상향식 실습](../src/learning/fibTabulation.ts)에서 함께 사용했다. 두 함수를 한 프로그램에서 실행한다. 재사용을 제외한 메모 복귀와 반복문의 대입을 순서대로 모아 같은 칸의 값과 최종값을 확인한다. Python은 대입 직전, C17은 대입 직후 상태를 기록하는 차이를 반영했다.

**E50** · [학습 패널](../src/components/LearningPanel.tsx)과 [실행 화면](../src/components/FibComparisonLab.tsx)에 상향식 DP 비교를 추가했다. [표 탐색](../src/components/TabulationView.tsx)은 첫 저장 순서와 코드 행, 계산식과 칸을 함께 표시한다. fib(0)은 양쪽에 한 칸씩 저장하고 fib(1)은 재귀 쪽이 먼저 끝난다.

**검증과 전달** · [실행 78건](../tests/fib-tabulation.test.ts)과 [화면 18건](../tests/fib-tabulation-ui.test.ts)을 추가했다. 전체 1,148건, 빌드, 오프라인 응답 28개와 서버 종료 전후 브라우저 검증을 [검증 기록](developer/TESTING.md)에 남겼다. 사용자 안내, 설계 문서, 변경 이력과 인수인계를 갱신했다. 앱 v1.0.0, 워커, 저장 구조, 백업 v1·v2, 의존성과 배포 설정을 유지했다. 별도 테스트 자료만 사용했다. 실제 iPad 검증과 GitHub 반영·배포는 보류했다. 다음 후보로 직전 두 항만 유지하는 피보나치 계산과 전체 표 비교를 제안한다.

## 2026-12-18 · 28단계 피보나치 저장 공간 최적화

**기준과 재현** · 27단계 기준본의 166개 파일과 작업 사본이 일치했다. 원본 ZIP의 SHA-256은 `c0c4acf7051b8c1162d4cea1dec694ad4ab90b15a24226c1b25cb01dad5fbce5`이다. 기존 재귀 학습의 fib(4)에서 두 표의 저장 순서를 볼 수 있지만 표 없이 직전 두 항으로 계산하는 과정은 비교할 수 없었다. 기대 동작은 마지막 갱신 직후 전체 표에 5항, 두 변수에 2항이 남고 두 함수가 3을 반환하는 것이다. 내장 실습으로 한정해 편집기와 사용자 저장소를 유지한다.

**E51** · [상향식 모듈](../src/learning/fibTabulation.ts)의 예제와 기록 판정을 분리하고 [배열 판독](../src/learning/fibComparison.ts)에 크기를 전달할 수 있게 했다. [저장 공간 실습](../src/learning/fibSpace.ts)은 같은 프로그램에서 n+1칸의 표를 채운 뒤 두 변수로 계산한다. 1을 다시 대입할 때도 실제 합산과 이동, 두 번째 대입의 행과 상태를 확인한다.

**E52** · [학습 패널](../src/components/LearningPanel.tsx)에 세 번째 비교를 추가했다. [공통 실행 화면](../src/components/FibComparisonLab.tsx)에서 실습별 동작을 선택한다. [갱신 화면](../src/components/FibSpaceView.tsx)에서 두 방식의 같은 항으로 이동하며 표의 각 칸, 변수와 항 번호, 남긴 개수와 최종값을 본다. 실제 바이트 수는 측정하지 않는다.

**2026-12-19 검증과 전달** · [실행 90건](../tests/fib-space.test.ts)과 [화면 20건](../tests/fib-space-ui.test.ts)을 추가했다. 첫 전체 검사에서 기존 재귀 예측의 준비 시간이 초과됐다. 검사 병렬 수를 3개로 낮추고 준비 제한을 60초로 늘려 전체 43개 파일 1,258건이 통과했다. 빌드, 오프라인 응답 28개, 로컬 서버 종료 전후 두 언어와 27단계에서 28단계로 업데이트한 테스트 프로젝트의 전체 백업 비교를 [검증 기록](developer/TESTING.md)에 남겼다. 내보낸 시각을 제외한 백업 내용이 일치했다.

README, 변경 이력, 할 일, 로드맵, 인수인계와 사용자·개발 문서를 갱신했다. 앱 v1.0.0, 저장 키와 DB, 백업 v1·v2, 워커, 패키지와 배포 설정을 유지했다. 테스트용 데이터만 사용했다. iPad 실기기 검증, GitHub 반영과 배포는 보류했다. 다음 후보는 피보나치의 다음 갱신을 예측하는 연습이다.

## 2026-12-19 · 29단계 피보나치 다음 갱신 예측

**기준과 재현** · 28단계 전체 소스 ZIP의 170개 파일이 작업 사본과 일치했다. SHA-256은 `7596aa89569364b5244f8f29367f3ef3b0736d4fe75236bf780559f6de101ed2`다. 기존 저장 공간 실습에서는 결과를 먼저 보여 주므로 다음 갱신을 스스로 예측한 뒤 비교할 수 없었다. `fib 5`의 마지막 반복에서 prev가 2, curr가 3일 때 임시 합 5와 갱신 후 prev 3, curr 5를 실제 실행으로 확인하는 것이 목표다. 재귀 학습 화면 안에서만 답을 관리한다.

**E53** · [출제와 판정](../src/learning/fibUpdatePrediction.ts)에서는 2번 항부터 반복 직전의 두 값만 문제로 낸다. [기존 실행 검증](../src/learning/fibSpace.ts)이 전체 기록을 확인한 뒤 해당 반복의 임시 합과 갱신 후 두 값을 따로 채점한다. 초기화만 있는 입력은 문제를 만들지 않는다.

**E54** · [학습 패널](../src/components/LearningPanel.tsx)과 [비교 화면](../src/components/FibComparisonLab.tsx)에 [갱신 예측](../src/components/FibUpdateQuiz.tsx)을 연결했다. 문제별 답안, 실행 후 판정 및 해설, 이전·다음 문제와 다시 풀기를 지원한다. 실행이 중단되면 답을 유지하고 적용한 수나 언어가 바뀌면 초기화한다.

**검증과 전달** · [실행 검사](../tests/fib-space.test.ts)에 25건, [화면 검사](../tests/fib-space-ui.test.ts)에 26건을 추가했다. 전체 1,309건과 빌드, 모의 오프라인 응답 28개, 로컬 Chromium에서 두 언어의 실행과 28단계 업데이트 전후 백업 비교를 [검증 기록](developer/TESTING.md)에 남겼다. README, 변경 이력, 로드맵, 할 일, 인수인계와 사용자·개발 문서를 갱신했다. 앱 v1.0.0과 워커, 의존성, 저장 키·DB 및 백업 v1·v2를 유지했다. 테스트용 자료만 썼고 iPad 실기기 검증, GitHub 반영과 배포는 보류했다. 다음 후보는 0/1 배낭 문제 DP 시각화 심화다.

## 2026-12-19 · 30단계 0/1 배낭 문제 DP 시각화 심화

**기준과 재현** · 29단계 전체 소스 ZIP(SHA-256 `e63285f30637980e3b7e51b978737b7ef05c5f314eba4a02ebee370707bbc73b`)의 172개 파일과 작업 사본이 일치했다. 기본 표의 마지막 칸만 보면 11을 만들 때 어떤 칸을 읽었는지 알기 어려웠다. 학습 입력을 바꿔도 복사하는 예제는 기본값으로 고정돼 있었다. 기대 동작은 dp[4][7]에서 담지 않을 때의 9와 담을 때의 3 + 8을 비교하고 선택한 물건 #1과 #4를 설명하는 것이다. 내장 실습은 편집기 및 저장소와 분리한다.

**E55** · [단계 생성기](../src/learning/generators.ts)와 [학습 패널](../src/components/LearningPanel.tsx)에 [배낭 화면](../src/components/KnapsackLab.tsx)을 연결했다. 칸을 누르면 계산 시점으로 이동하고 두 후보의 참조 위치와 식, 해당 칸의 조합을 확인할 수 있다. 동점이면 새 물건을 제외한다.

**E56** · [알고리즘 목록](../src/learning/algorithms.ts)과 [입력·계산·실행 판정](../src/learning/knapsack.ts)에서 적용한 값으로 두 언어의 예제를 만든다. 값이 유지된 칸까지 모든 대입을 검증한다. 잘못된 입력은 이전 표와 예제를 유지한다.

**검증과 전달** · [계산과 실행 94건](../tests/knapsack.test.ts), [화면 16건](../tests/knapsack-ui.test.ts)을 추가했다. 전체 1,419건, 빌드, 오프라인 응답 28개와 로컬 Chromium 검사를 통과했다. 29단계에서 업데이트한 테스트 작업 공간의 백업 비교 결과를 [검증 기록](developer/TESTING.md)에 남겼다. 앱 버전과 의존성, 워커, 저장 키·DB, 백업 v1·v2를 유지했다.

**후속 계획** · [개발 로드맵](../ROADMAP.md)에 1차 잔여 7단계, 2차 25단계 제안과 장기 후보를 정리했다. README, 변경 이력, 할 일, 인수인계와 사용자·개발 문서를 갱신했다. 다음 후보는 31단계 배낭 문제 예측과 저장 공간 최적화다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 31단계 배낭 문제 선택 예측과 저장 공간 최적화

**기준과 재현** · 30단계 ZIP의 176개 파일과 작업 사본을 대조했다. SHA-256은 `b0f4b1ae4ec40ac2a40b212ecb35468905ca8ddd50e3e488abc56be88642e767`이다. 기존 배낭 표는 계산한 값을 바로 표시한다. 이번에는 선택을 먼저 예측하고 기본 입력에서 2차원 40칸과 1차원 8칸 모두 최대 가치 11을 내는지 확인한다. `cap 4 | 2:5`에서 작은 용량부터 갱신하면 같은 물건을 두 번 담아 10을 얻게 된다. 기대값은 5다. 학습 상태는 편집기 및 사용자 저장소와 분리한다.

**E57** · [학습 패널](../src/components/LearningPanel.tsx)에 [배낭 선택 예측 화면](../src/components/KnapsackSpaceLab.tsx)을 추가했다. 각 문제에서 담지 않기와 담기 중 하나를 선택한다. 갱신 전후의 배열, 판단 근거와 두 풀이의 최대 가치를 비교한다. 문제를 이동하면 입력을 유지하고 언어와 적용한 입력에 따라 화면을 초기화한다.

**E58** · [저장 공간 비교](../src/learning/knapsackSpace.ts)는 Python·C17의 1차원 예제를 생성하고 두 풀이를 물건과 용량 기준으로 대조한다. 무게 0과 동점도 검사했다. [빌드 설정](../vite.config.ts)에서 배낭 실습 두 화면을 기존 학습 모듈로 옮겨 기본 스크립트를 500 kB 아래로 유지했다.

**검증과 전달** · [실행 검사](../tests/knapsack.test.ts)에 89건, [화면 검사](../tests/knapsack-ui.test.ts)에 17건을 추가했다. 전체 1,525건과 빌드, 모의 오프라인 응답 28개, 로컬 Chromium의 두 언어 실행과 업데이트 전후 백업 비교를 [검증 기록](developer/TESTING.md)에 정리했다. 앱 버전과 의존성, 워커, 저장 키·DB, 백업 v1·v2를 유지했다. 실제 사용자 자료를 사용하지 않았다.

**후속 계획** · README, 변경 이력, 할 일, 인수인계, 사용자·개발 문서와 [개발 로드맵](../ROADMAP.md)을 갱신했다. 37단계까지 남은 6단계 중 다음 후보는 32단계 정렬 알고리즘별 연산 비교다. 실제 iPad 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 32단계 정렬 알고리즘별 연산 비교

**기준과 재현** · 31단계 ZIP의 178개 파일이 작업 사본과 일치했다. SHA-256은 `2eb88c43e35cfd6866899e4f4da743c04b8cc0c2f4605603dc0cb135442c0b36`이다. 기존 화면에서 삽입의 밀기와 병합의 쓰기를 교환과 같은 항목에 넣었고, 퀵 정렬에 `1, 2, 3`을 주면 마지막 피벗을 제자리와 교환한 두 번이 집계된다. 기대값은 비교 3회와 교환 0회다. 여섯 정렬이 같은 입력을 처리하도록 비교 화면을 추가하고 편집기 및 저장 데이터와 별개로 두 언어에서 검증한다.

**E59** · [단계 자료형](../src/types/learning.ts)과 [생성기](../src/learning/generators.ts)에서 이동과 교환을 분리하고 퀵 정렬의 제자리 교환을 제외했다. [입력 힌트](../src/learning/algorithms.ts)를 실제 범위에 맞췄다. [학습 패널](../src/components/LearningPanel.tsx)에 [여섯 정렬 비교표](../src/components/SortComparisonLab.tsx)를 연결했다. 같은 입력을 순서별로 비교하고 정렬 방법을 골라 기존 단계를 볼 수 있다.

**E60** · [두 언어의 비교 예제](../src/learning/sortCode.ts), [집계와 판정](../src/learning/sortComparison.ts)을 추가했다. [실행 관리](../src/engines/useExecution.ts)와 [앱](../src/App.tsx)에 일반 실행 실습을 연결하고 [빌드 설정](../vite.config.ts)의 학습 모듈에 포함했다. 편집기와 별도인 실습에서도 복원 잠금, 실행 중단과 동시 실행 방지를 유지한다.

**검증과 전달** · [계산·실행 78건](../tests/sort-comparison.test.ts)과 [화면 23건](../tests/sort-comparison-ui.test.ts)을 추가했다. 전체 1,626건과 빌드, 오프라인 응답 28개, 로컬 Chromium의 두 언어 실행과 31단계 업데이트 전후 백업 비교를 [검증 기록](developer/TESTING.md)에 정리했다. 앱 버전, 의존성, 워커, 저장 키·DB와 백업 v1·v2를 유지했다. 테스트 자료만 사용했다.

**후속 계획** · README, 변경 이력, 할 일, 인수인계와 사용자·개발 문서, [로드맵](../ROADMAP.md)을 갱신했다. 37단계까지 5단계가 남았다. 다음 후보는 33단계 그래프 탐색 비교다. 실제 iPad 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 33단계 그래프 탐색 비교

**기준과 재현** · 첨부한 32단계 ZIP의 183개 파일이 작업 사본과 일치했다. SHA-256은 `616581489841e9b3b59bd2456df3519a40112e98023ae8ca83859c0138aff5ae`다. 기본 그래프에서 정점 0부터 작은 이웃을 먼저 살피면 DFS는 3을 방문한 뒤 1로 돌아온다. 목표 5까지의 첫 경로에는 3이 빠져야 한다. 기대 경로는 DFS 0 → 1 → 4 → 5, BFS 0 → 2 → 5다. 두 학습 화면과 비교용 일반 실행에 같은 입력을 쓰고 편집 파일과 저장소는 건드리지 않는다.

**E61** · [공통 탐색](../src/learning/graphComparison.ts)에서 처음 발견한 부모를 기록한다. [학습 단계](../src/learning/generators.ts)와 [기본 입력](../src/learning/algorithms.ts)을 통일했다. [학습 패널](../src/components/LearningPanel.tsx)에 [비교 화면](../src/components/GraphComparisonLab.tsx)을 연결했다. 이웃 순서, 목표, 첫 차이와 경로를 표시하고 발견 단계로 이동한다. 13개 이상에서 비교 계산을 생략하는 과정에 개별 방문 순서 표시도 빠져, 두 표시 조건을 분리했다.

**E62** · [Python·C17 예제와 판정](../src/learning/graphCode.ts)을 기존 일반 실행 통로로 연결했다. [빌드 설정](../vite.config.ts)에서 기존 학습 모듈에 포함했다. 앱 버전과 의존성, 워커, 저장 키·DB와 백업 v1·v2를 유지했다.

**검증** · [계산·실행](../tests/graph-comparison.test.ts) 59건, [화면](../tests/graph-comparison-ui.test.ts) 22건, [복원 뒤 실습과 재시작](../tests/backup-ui-v2.test.ts) 2건을 추가했다. 전체 49개 파일 1,709건과 빌드, 모의 오프라인 응답 28개, 로컬 브라우저 결과를 [검증 기록](developer/TESTING.md)에 남겼다. 별도 테스트 자료만 사용했다.

**인계** · README, 변경 이력, 할 일, [인수인계](HANDOFF.md), 사용자·개발 문서와 [로드맵](../ROADMAP.md)을 갱신했다. 다음은 34단계 Python·C17 오류 해설이다. 37단계까지 1차, 38~62단계는 2차 개발로 계획했다. 실제 iPad 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 34단계 Python·C17 오류 해설

**기준과 재현** · 미배포 33단계 ZIP 188개 파일에서 시작했다. SHA-256은 `bb86b9cf3fc60632c40cc74c69d97539029e87e60e6b0624b4377bd3bfcc543c`다. Python의 `print([7][1])`은 IndexError, C17의 `int main(void){ return missing; }`은 선언하지 않은 이름에 대한 진단을 낸다. 기존 하단 패널에는 원문과 위치가 있지만 어떤 값을 먼저 확인할지 안내가 없다. 일반 실행·추적의 원문, 파일 ID, 줄·열과 편집 내용을 보존하고 해설을 펼칠 때 커서가 이동하지 않아야 한다. 채점 결과와 작업 공간 저장 형식은 유지한다.

**E63** · [해설 규칙](../src/diagnostics/explain.ts)에 Python 21개, C17 15개의 진단 패턴을 작성했다. 일치하지 않는 문구는 원문 확인 방법을 안내한다. 시간 초과, 출력 잘림, 연결 실패, 종료 코드와 WebAssembly 실행 중단도 구분한다. 원래 진단을 직접 변경하지 않는다.

**E64** · [하단 패널](../src/components/BottomPanel.tsx)과 [해설 화면](../src/components/DiagnosticGuide.tsx)에서 원문 선택과 해설 펼치기를 분리했다. [채점](../src/grading/grading.ts) 시 오류가 난 사례의 [화면용 결과](../src/types/ide.ts)에만 안내를 추가했다. [빌드 설정](../vite.config.ts)에서 해설 모듈을 분리했고 기존 오프라인 목록 생성기가 이 파일을 포함한다. 앱 버전, 의존성, 워커, 저장 키·DB, 백업 v1·v2는 유지했다.

**검증** · [해설 규칙](../tests/diagnostic-help.test.ts) 53건과 [하단 패널](../tests/diagnostic-help-ui.test.ts) 8건을 신설했다. [엔진](../tests/engine-accuracy.test.ts) 17건, [CodeMirror 이동](../tests/diagnostic-ui.test.ts)과 [채점](../tests/grading-ui.test.ts) 각 1건, [백업 복원](../tests/backup-ui-v2.test.ts) 2건을 추가했다. 전체 51개 파일 1,791건과 빌드, 모의 오프라인 응답 29개를 [검증 기록](developer/TESTING.md)에 남겼다. 실제 사용자 자료는 쓰지 않았다. 로컬 서버를 열 수 없어 브라우저 수동 조작은 확인하지 못했다.

**인계** · README, 변경 이력, 사용자 안내와 개발 문서, [인수인계](HANDOFF.md), [할 일](../TODO.md)과 [로드맵](../ROADMAP.md)을 갱신했다. 다음은 35단계 학습 화면과 사용 편의성 개선이다. 37단계에서 1차 개발을 마무리하고 38~62단계는 2차로 계획한다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 35단계 학습 화면과 사용 편의성

**기준과 재현** · 34단계 전체 ZIP 192개 파일에서 시작했다. SHA-256은 `73948ed77212abe1a7ad1d1145ed4f24e42a8e9a8b27d21bb1e78d358d175838`이다. 넓은 창에서 오른쪽 학습 패널만 240px로 줄여도 시간·공간 복잡도가 4열이고, 재생 버튼 다섯 개와 속도 선택기가 한 줄에 남는다. 학습 입력은 한글 조합 중 Enter도 처리하며 Ctrl+Enter가 편집기 실행으로 이어질 수 있다. 패널 폭에 맞는 배치, 터치 영역, 입력과 단계 조작 분리, 밝고 어두운 테마 전환 시 현재 실습 보존을 검증한다. 사용자 저장소와 실행 엔진은 변경하지 않는다.

**E65** · [상단 도구 모음](../src/components/TopBar.tsx)과 [앱 스타일](../src/index.css)에서 520px 이하의 동작 버튼을 다음 줄에 표시한다. [앱](../src/App.tsx)은 좁은 창에서 학습 모드를 열 때 사이드바를 닫는다. [패널 스타일](../src/components/learningPanel.css)에서 복잡도 표와 [피보나치 메모](../src/components/FibComparisonLab.tsx) 열 수, 입력과 재생 배치를 패널 너비에 맞췄다. 테마별 강조색과 키보드 초점 표시를 조정했다.

**E66** · [학습 패널](../src/components/LearningPanel.tsx)에 여섯 구역으로 이동하는 메뉴와 미적용 입력 안내를 추가했다. Enter로 적용하고 Esc로 취소하며 조합 중에는 기다린다. [재생 제어](../src/components/LearningPlayback.tsx)에 단계 키와 슬라이더를 연결하고 [빌드 설정](../vite.config.ts)에서 학습 모듈에 포함했다. 앱 버전, 의존성, 워커, 사용자 데이터 저장 형식과 백업 v1·v2를 유지했다.

**검증** · [학습 조작](../tests/learning-controls.test.ts) 56건과 [앱·백업](../tests/backup-ui-v2.test.ts) 9건을 추가했다. 전체 52개 파일 1,856건, 빌드, 모의 오프라인 응답 29개와 Python·C17 실행·추적을 확인했다. 별도 테스트 자료를 사용했다. 로컬 서버 포트를 열 수 없어 실제 브라우저 배치와 터치·외장 키보드는 확인하지 못했다. [검증 기록](developer/TESTING.md)에 명령과 검사 범위를 남겼다.

**인계** · README, 변경 이력, 사용자·개발 문서, [인수인계](HANDOFF.md), [할 일](../TODO.md)과 [로드맵](../ROADMAP.md)을 갱신했다. 다음은 36단계 통합 검증과 성능 최적화다. 37단계에서 1차를 마무리하고 38~62단계를 2차로 계획한다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 36단계 통합 검증과 성능 최적화

**기준과 재현** · 미배포 35단계 ZIP 195개 파일의 SHA-256은 `2eb48b5fcb35f9ad4f2cbcccd8f9b38b8e7b3537eeacd7a16490c1307760cc38`이다. 하위 폴더에 100·500·1,000·2,000개 파일을 둔다. 실행·추적·채점용 프로젝트를 준비하거나 단일 프로젝트 ZIP을 만들 때 파일별로 전체 ID 표를 다시 만든다. 작업마다 한 번만 구성해도 파일의 경로, 내용, 진단 위치가 같아야 한다. 두 언어에서 편집한 자료의 저장·실행·추적·채점과 백업 v1·v2 복원 후 결과를 대조한다. 실제 사용자 자료를 사용하지 않는다.

**E67** · [경로 계산](../src/storage/db.ts)에서 파일 ID 색인을 한 번 만드는 함수를 분리했다. [실행·추적·채점](../src/engines/projectFiles.ts)과 [단일 프로젝트 내보내기](../src/storage/backup.ts)는 각각 한 작업 안에서만 색인을 재사용한다. [측정 스크립트](../scripts/measure-project.ts)로 동일한 파일 2,000개를 두 번 예열하고 일곱 번 측정했다. 실행 준비 중앙값은 62.746ms에서 0.766ms로, 단일 ZIP 생성은 125.101ms에서 55.991ms로 줄었다. 워커 실행과 실제 디스크 저장은 측정에서 제외했다.

**E68** · [통합 테스트](../tests/workflow.test.ts)에 Python·C17과 백업 v1·v2 조합 4건을 추가했다. CodeMirror에서 하위 폴더 파일만 편집하고 저장한 뒤 실행·추적·채점했다. 백업 생성 뒤 코드와 표준 입력을 바꿔 복원 직전 사본과 재시작 후 결과를 비교했다. v1은 현재 입력, v2는 백업한 입력을 사용했다. [프로젝트 경로](../tests/project-files.test.ts) 8건과 [단일 ZIP](../tests/backup.test.ts) 2건에서 ID 조회 횟수, 폴더 순서, 동명 파일과 이전 요청의 진단 연결을 확인했다.

**검증과 인계** · 기존 1,856건과 신규 14건을 합한 53개 파일 1,870건, 빌드와 모의 오프라인 응답 29개가 통과했다. [검증 기록](developer/TESTING.md)에 재현 명령과 한계를 정리했다. 실제 엔진을 사용했고 화면과 기기 저장소, 워커 통신은 모의 환경이었다. 저장 키, 백업 형식, 워커, 패키지와 버전은 변경하지 않았다. [인수인계](HANDOFF.md), [할 일](../TODO.md), [로드맵](../ROADMAP.md)과 관련 문서를 갱신했다. 다음은 37단계 최종 안정화와 문서 정리이며 38~62단계는 2차 개발로 계획한다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-19 · 37단계 최종 안정화와 1차 개발 마무리

**기준과 재현** · 36단계 전체 소스 ZIP 197개 파일의 SHA-256은 `001314216138997a555c062f0798ec23287d07f4165c3278881edec5e4e9514b`이다. 서로 다른 최상위 폴더 아래 같은 이름의 하위 폴더 29개와 main.py를 둔다. 기존 경로 계산은 파일명을 포함해 30개 요소에서 멈춰 두 경로의 맨 앞을 잃는다. 실행 자료와 단일 ZIP에 서로 다른 두 본문이 모두 남아야 하고 진단은 각 ID로 이동해야 한다. 깊이 제한을 없애면서 자기 자신이나 하위 폴더로 이동할 때 생기는 순환, 부모가 없는 경로, 같은 경로의 덮어쓰기도 점검한다. 별도 테스트 파일로만 검사하고 사용자 저장 키와 전체 백업 형식을 유지한다.

**추가 재현** · 앱에서 최상위 폴더를 `__MACOSX`로 만든 뒤 단일 프로젝트 ZIP을 내보냈다. 다시 열 때 일반 소스 ZIP의 운영체제 부가 정보로 간주해 안쪽의 main.py가 사라졌다. 앱이 만든 백업 식별 파일을 읽은 경우 사용자가 만든 폴더를 보존하고 일반 소스 ZIP의 부가 정보는 계속 제외해야 한다.

**E69** · [프로젝트 경로](../src/storage/projectPaths.ts)에서 깊이 제한을 없애고 최상위까지 방문한 ID를 검사한다. 확인한 폴더를 한 요청 안에서 재사용한다. [기존 API](../src/storage/db.ts)를 유지하고 [탐색기](../src/components/Sidebar.tsx)와 [이동 처리](../src/storage/useWorkspace.ts)에서 잘못된 이동을 막았다. [실행 자료](../src/engines/projectFiles.ts)와 [실행 제어](../src/engines/useExecution.ts)는 경로가 겹치면 워커 실행 전에 중단한다.

**E70** · [단일 ZIP](../src/storage/backup.ts)에서 빈 폴더, 깊은 경로와 앱에서 만든 `__MACOSX` 폴더를 보존한다. [앱](../src/App.tsx)은 내보내기 실패와 다운로드 요청을 구분한다. [빌드 설정](../vite.config.ts)으로 프로젝트 코드를 분리했다. [문서 검사](../scripts/check-docs.mjs)를 추가하고 예전 배포·업데이트 안내와 인수인계를 현재 기준에 맞췄다.

**검증** · [경로와 ZIP](../tests/deep-paths.test.ts) 31건, [복원 화면](../tests/backup-ui-v2.test.ts) 8건, [이동과 저장](../tests/save-ui.test.ts) 5건, [통합 흐름](../tests/workflow.test.ts) 4건을 추가했다. 전체 54개 파일 1,918건, 빌드, 모의 오프라인 응답 30개가 통과했다. [검증 환경](developer/TESTING.md)과 [남은 제약](developer/KNOWN_ISSUES.md)을 구분했다. 개인 자료를 사용하지 않았으며 앱 버전, 엔진, 의존성, 저장 키와 백업 v1·v2를 유지했다.

**1차 개발 완료** · 1~37단계를 마무리했다. [인수인계](HANDOFF.md)와 [할 일](../TODO.md)의 다음 작업은 38단계 학습 진도와 완료 기록이다. [38~62단계](../ROADMAP.md)는 2차 개발 계획으로 남긴다. 실제 브라우저와 기기의 입력·다운로드는 확인하지 않았다. iPad 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-24 · 2차 개발 38단계 학습 진도와 완료 기록

**기준과 재현** · 첨부한 CodeStudio-Stage37(1).zip의 파일 200개에서 시작했다. SHA-256은 `6f8300b9d8ff7db3246a0ff2399a78b8d47b0f93dd8b833e76e4325e29da6e4f`이다. 재귀에 fib 4를 적용하고 C17 예제로 바꿔 몇 단계 이동한 뒤 패널을 닫거나 앱을 다시 열면 위치가 사라졌다. 학습 패널과 사이드바에서 주제별 실습 완료를 확인하고, 마지막 주제와 적용한 입력·단계·언어를 세션에서 복구해야 한다. 파일, 채점 자료와 설정을 보존하고 기존 전체 ZIP의 진도 누락과 명시적 초기화를 구분한다.

**E71** · [진도 모듈](../src/learning/progress.ts)과 [완료 버튼](../src/components/LearningProgressBar.tsx)을 추가했다. [학습 패널](../src/components/LearningPanel.tsx)과 [스타일](../src/components/learningPanel.css), [사이드바](../src/components/Sidebar.tsx)에 28개 주제의 세 실습, 완료 시각, 취소, 이어보기와 초기화를 연결했다. [빌드 설정](../vite.config.ts)에 학습 모듈을 포함했다. 예측 답과 미적용 입력은 기록하지 않는다.

**E72** · [세션](../src/types/ide.ts), [작업 공간](../src/storage/useWorkspace.ts)과 [앱](../src/App.tsx)에 진도를 연결했다. [백업 검사](../src/storage/backupState.ts), [복원 안내](../src/components/RestoreDialog.tsx)와 [설정](../src/components/SettingsModal.tsx)에 저장 범위를 반영했다. 첫 전체 검사에서 진도 없는 v2도 빈 진도를 넣어 다시 내보내는 문제가 드러났다. 기존 검사를 유지하고 누락과 명시적인 빈 기록을 구분하도록 수정했다.

**검증** · 원본 54개 파일 1,918건과 [진도 검사](../tests/learning-progress.test.ts) 58건, [앱·백업](../tests/backup-ui-v2.test.ts) 신규 16건을 합쳐 55개 파일 1,992건이 통과했다. 빌드, 모의 오프라인 응답 30개와 두 언어 실행·추적, 로컬 브라우저의 새로고침과 240px 패널을 [검증 기록](developer/TESTING.md)에 남겼다. 별도 자료로 검사했고 앱 버전, 잠금 파일, DB 버전과 기존 저장 키를 유지했다.

**인계** · [인수인계](HANDOFF.md), README, 변경 이력, 로드맵, 할 일과 관련 사용자·개발 문서를 갱신했다. 2차 개발은 38~62단계이며 다음은 39단계 개인 학습 대시보드다. iPad 실기기 검증과 GitHub 반영·배포는 계속 보류한다.

## 2026-12-24 · 2차 개발 39단계 개인 학습 대시보드

**기준과 재현** · 미배포 CodeStudio-Stage38.zip 203개 파일에서 시작했다. SHA-256은 `05009616bf1221f99f3c840f722a5fdff1b9f4131c534941deaa9e5afd7ee68b`이다. 배열 세 실습과 재귀의 단계 실습만 완료하면 각 주제의 진도는 보이지만 전체 완료 주제 1개와 남은 실습 80개를 보려면 직접 세어야 한다. 학습 패널에서 한 화면으로 모아 보고 원하는 실습으로 이동할 수 있어야 한다. 38단계 세션과 주제 목록을 읽어 계산하고 백업이나 저장 형식은 변경하지 않는다.

**E73** · [집계 함수](../src/learning/dashboard.ts)로 28개 주제의 실습 84개와 저장된 진도를 연결했다. 자료구조·알고리즘 필터, 최근 기록 3개와 완료일을 따로 계산한다. 마지막 주제 ID만 남으면 미방문 주제 순서가 달라지는 사례를 [신규 검사](../tests/learning-dashboard.test.ts)에서 발견해 수정했다.

**E74** · [대시보드](../src/components/LearningDashboard.tsx)와 [스타일](../src/components/learningDashboard.css)을 추가하고 [진도 영역](../src/components/LearningProgressBar.tsx)과 [학습 패널](../src/components/LearningPanel.tsx)에 연결했다. [빌드 설정](../vite.config.ts)에 학습 모듈을 등록했다. 주제를 바꿀 때 미적용 입력이 있으면 확인한다. 브라우저에서 확인창 초점이 사라지는 현상을 발견해 돌아가기와 이동을 요청한 버튼을 직접 참조했다. 백업 모듈, 저장 키, 실행 엔진, 의존성과 앱 버전은 유지했다.

**ZIP 재검증 중 수정** · 첫 압축본의 테스트가 모두 끝난 뒤 알림 타이머가 닫힌 화면을 갱신해 실행이 실패했다. [앱](../src/App.tsx)에서 알림을 교체하거나 앱을 닫을 때 타이머를 해제했다. 같은 ZIP 복원 오류를 두 번 낸 뒤 앱을 닫는 회귀 검사를 추가했다.

**검증** · 38단계의 1,992건을 유지하고 진도 집계 34건과 [앱·백업 화면](../tests/backup-ui-v2.test.ts) 17건을 추가했다. 최종 56개 파일 2,043건, TypeScript·Vite 빌드, 모의 오프라인 응답 31개와 Python·C17 실행·추적을 확인했다. [검증 기록](developer/TESTING.md)에 별도 자료로 검사한 복원·초기화, 로컬 브라우저의 320px 창, 검색·실습 이동과 초점 복구를 정리했다.

**인계** · README, 변경 이력, 사용자·개발 문서, [인수인계](HANDOFF.md), [할 일](../TODO.md)과 [로드맵](../ROADMAP.md)을 갱신했다. 다음은 40단계 오답 노트와 다시 풀기다. 이번 단계에서 오답을 저장하지 않았다. iPad 실기기 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-24 · 2차 개발 40단계 오답 노트와 다시 풀기

**기준과 재현** · CodeStudio-Stage39.zip 207개 파일을 기준으로 삼았다. SHA-256은 `e6828f40a0e6245b20df1d32c0f5a77efa7c4b6f07e9eecd0878af22ae2d8a0e`이다. 메모리 공유 예측에서 0과 0, 다른 대상을 고르고 비교한 뒤 화면을 닫으면 이전 답을 찾을 수 없다. 오답 노트에서 같은 언어와 문제로 돌아와 고칠 수 있어야 한다. 학습 진도와 분리해 기존 작업 공간 세션과 전체 백업 v2에 선택 항목으로 추가한다.

**E75 · 기록** — [문제 구분과 검사](../src/learning/review.ts)를 추가했다. 메모리, 팩토리얼, 피보나치 호출·갱신, 배낭 선택을 언어와 출제 조건으로 구별한다. 마지막 오답과 틀린 칸, 횟수, 오답·해결 시각을 기록한다. 최대 200문제에서 기존 자료를 보호하고 새 항목 추가를 멈춘다. [세션](../src/types/ide.ts)과 [저장 처리](../src/storage/useWorkspace.ts), [전체 백업](../src/storage/backupState.ts), [복원 안내](../src/components/RestoreDialog.tsx)와 [설정](../src/components/SettingsModal.tsx)을 갱신했다. 이전 백업에 노트가 없으면 현재 기록을 유지한다.

**E76 · 복습** — [앱](../src/App.tsx), [학습 패널](../src/components/LearningPanel.tsx)과 [진도 영역](../src/components/LearningProgressBar.tsx)에서 [오답 노트](../src/components/ReviewNotebook.tsx)를 연다. [스타일](../src/components/learningDashboard.css)과 [빌드 설정](../vite.config.ts)을 갱신했다. [기록 연결](../src/components/useNotebook.ts)과 [실행 확인](../src/components/usePracticeCheck.ts)을 통해 [메모리](../src/components/PredictionLab.tsx), [재귀](../src/components/RecursionPrediction.tsx), [갱신](../src/components/FibUpdateQuiz.tsx), [배낭](../src/components/KnapsackSpaceLab.tsx)의 기존 판정을 사용한다. 재도전은 조건을 고정하고 원래 화면의 입력과 진도를 유지한다. 해결 후 초점이 목록 탭으로 가는 문제를 재현해 해당 문제로 돌렸다.

**검증** — 기존 2,043건에 [저장과 판정](../tests/review.test.ts) 51건, [앱·백업](../tests/backup-ui-v2.test.ts) 22건, [재귀](../tests/recursion-prediction-ui.test.ts)·[갱신](../tests/fib-space-ui.test.ts)·[배낭](../tests/knapsack-ui.test.ts) 각 2건을 추가했다. 57개 파일 2,122건, 빌드와 모의 오프라인 응답 31개를 확인했다. 로컬 브라우저에서 Python 문제를 틀린 뒤 다시 맞히고 새로고침해 기록을 확인했다. [검증 기록](developer/TESTING.md)에 절차와 범위를 남겼다.

**인계** — README와 변경 이력, 사용자 및 개발 문서, [인수인계](HANDOFF.md), [할 일](../TODO.md)과 [로드맵](../ROADMAP.md)을 갱신했다. 다음은 41단계 취약 분야 분석과 복습 추천이다. 기기 검증과 GitHub 반영·배포는 보류했다.

## 2026-12-25 · 2차 개발 41단계 취약 분야 분석과 복습 추천

**기준과 재현** · 첨부한 CodeStudio-Stage40(1).zip의 211개 파일에서 시작했다. SHA-256은 `acb3e7254958f01287d33b4c541f1cc53e159cd8e0bd66f8dbfb7c75b1387f10`이다. 팩토리얼(3)에서 반환값 두 칸, 팩토리얼(4)에서 반환값 한 칸을 틀리면 40단계에서는 두 기록을 직접 펼쳐서 공통점을 찾아야 한다. 오답 노트에서 반환값을 놓친 문제가 2개라고 알려 주고 같은 조건으로 바로 풀 수 있어야 한다. 해결하면 남은 한 문제만 추천하고 반복 판단은 거둔다. 현재 노트만 읽고 학습 진도, 파일, 저장소와 백업 형식을 유지한다.

**E77 · 분석** — [추천 기준](../src/learning/reviewPlan.ts)에서 미해결 문제의 마지막 오답을 10개 개념으로 분류한다. 한 문제의 여러 칸을 중복해서 세지 않는다. 반복된 문제 수가 많은 개념을 우선하되 다른 개념도 연습할 수 있도록 서로 다른 문제를 최대 세 개 고른다. 전체 시도 수와 과거 칸별 결과가 없으므로 정답률이나 칸별 누적 횟수를 추정하지 않는다.

**E78 · 추천** — [오답 노트](../src/components/ReviewNotebook.tsx)에 [복습 추천](../src/components/ReviewPlan.tsx)을 연결하고 [스타일](../src/components/learningDashboard.css)과 [학습 묶음](../vite.config.ts)을 갱신했다. 추천 문제를 풀고 돌아오면 같은 문제에, 해결되어 빠지면 복습 추천 버튼에 초점을 둔다. 앱 버전과 잠금 파일, 실행 엔진, 세션, 저장 키와 백업 v1·v2 형식은 유지했다.

**검증** — 첨부본 2,122건에 [분석](../tests/review-plan.test.ts) 29건과 [앱·복원](../tests/backup-ui-v2.test.ts) 11건을 추가했다. 백업 화면 검사와 [통합 흐름](../tests/workflow.test.ts)에서 뒤늦게 실행되는 URL 해제 타이머를 발견해 각 검사에서 해제까지 확인했다. 앱의 백업 코드는 바꾸지 않았다. 58개 파일 2,162건, TypeScript·Vite 빌드, 모의 오프라인 응답 31개와 두 언어 실행·추적을 확인했다. [검증 기록](developer/TESTING.md)에 Chromium의 320px 창에서 두 언어의 오프라인 재도전·재시작 절차를 남겼다.

**인계** — README, 변경 이력, 사용자와 개발 문서, [인수인계](HANDOFF.md), [할 일](../TODO.md)과 [로드맵](../ROADMAP.md)을 갱신했다. 2차 개발은 38~62단계이며 다음은 42단계 학습 목표와 일별 기록이다. iPad 실기기 검증과 GitHub 반영·배포는 계속 보류했다.

## 2026-12-25 · 2차 개발 42단계 학습 목표와 일별 기록

**기준과 재현** · 미배포 CodeStudio-Stage41.zip 214개 파일에서 시작했다. SHA-256은 `970b1ee3a6fa7bf4a81e20df840ab7f67ff7fbb8f9e73cd5b67d1089fc226e25`다. 41단계에서 단계 실습을 완료하고 예측을 한 번 비교하면 진도와 오답 여부는 보이지만 하루 목표를 두 번으로 정하거나 어제 활동을 모아 볼 수 없다. 대시보드에서 목표를 정하고 기기 날짜별 활동을 확인하며 목표 변경 뒤에도 전날 결과가 유지되어야 한다. 과거 활동을 추정하지 않고 기존 세션과 전체 백업 v2에 선택 항목으로 연결한다.

**E79 · 목표와 활동** — [집계 모듈](../src/learning/daily.ts)에서 목표 변경일과 기기 날짜별 실습 완료, 예측 유형별 횟수를 관리한다. [학습 패널](../src/components/LearningPanel.tsx)에서 완료·취소를, [예측 비교](../src/components/useNotebook.ts)에서 정상 비교를 기록한다. 당일 반복 완료는 한 번, 다시 풀기는 비교할 때마다 센다. 이전 기록은 소급하지 않는다.

**E80 · 화면과 저장** — [대시보드](../src/components/LearningDashboard.tsx)에 [목표 화면](../src/components/DailyStudy.tsx)과 [스타일](../src/components/learningDashboard.css)을 추가하고 [학습 묶음](../vite.config.ts)에 포함했다. [앱](../src/App.tsx), [세션](../src/types/ide.ts)과 [작업 공간](../src/storage/useWorkspace.ts)에 연결했다. [전체 백업](../src/storage/backupState.ts), [미리보기](../src/components/RestoreDialog.tsx), [설정](../src/components/SettingsModal.tsx)에 보관 범위와 누락 시 처리 방법을 반영했다. 앱 버전, 의존성, DB 버전과 키, v1·v2 형식명은 유지했다.

**검증** — 41단계 2,162건에 [일별 집계](../tests/daily.test.ts) 53건과 [앱·백업](../tests/backup-ui-v2.test.ts) 21건을 추가했다. 59개 파일 2,236건, TypeScript·Vite 빌드와 모의 오프라인 응답 31개를 확인했다. [검증 기록](developer/TESTING.md)에 연말 자정과 복원 전 사본, 로컬 브라우저의 두 언어와 오프라인 확인 범위를 남겼다.

**인계** — README, 변경 이력, 사용자·개발 문서, [인수인계](HANDOFF.md), [할 일](../TODO.md)과 [로드맵](../ROADMAP.md)을 갱신했다. 38~62단계 중 개인 맞춤형 학습 38~42단계를 마쳤다. 다음은 43단계 난이도별 자체 문제은행이다. iPad 실기기 검증과 GitHub 반영·배포는 계속 보류했다.

## 2026-12-25 · 2차 개발 43단계 난이도별 자체 문제은행

**기준과 재현** · 미배포 CodeStudio-Stage42.zip 217개 파일에서 시작했다. SHA-256은 `4cdeb8c12bc36e9ededfb267c105fd04b5e55662cb14ecb518ae47a74a97ae41`이다. 기존 주제 안에서 연습 문제를 읽을 수 있으나 스택의 기초 문제만 찾거나 여러 난이도를 함께 살펴보려면 개별 주제를 돌아야 한다. 학습 모드에서 개념과 난이도로 자체 제작 문제를 찾고 입력·출력과 예시를 확인할 수 있어야 한다. 조회로 기존 실습, 편집기, 진도와 일별 기록, 노트와 백업 자료가 달라지지 않아야 한다.

**E81 · 문제와 검색** — [자체 문제 24개](../src/learning/problemBank.ts)를 3개 난이도와 8개 개념으로 구성했다. 문제 번호, 키워드, 관련 학습, 지문과 입출력 규칙을 검색한다. 최초 검증에서 출력 규칙에만 있는 단어가 제외된 사례를 바로잡았다. 예시 출력 48개는 [검산 코드](../tests/problem-bank.test.ts)로 대조했다.

**E82 · 학습 모드** — [진도 표시줄](../src/components/LearningProgressBar.tsx)과 [이동 메뉴](../src/components/LearningPanel.tsx)에서 [문제은행](../src/components/ProblemBank.tsx)을 연다. [목록과 상세 배치](../src/components/problemBank.css)는 좁은 창에서 한 열로 바뀐다. 검색 상태와 초점 복귀, 예시 복사와 직접 선택을 지원한다. [학습 묶음](../vite.config.ts)에 포함했다. 앱 버전과 의존성, 세션과 백업 v1·v2 형식은 유지했다.

**검증** — 42단계 대비 문제 자료와 검색 70건, [화면](../tests/backup-ui-v2.test.ts) 11건을 더했다. 60개 파일 2,317건, TypeScript·Vite 빌드, 모의 응답 31개와 두 언어 엔진 검사를 통과했다. [검증 기록](developer/TESTING.md)에 로컬 Chromium의 터치·키보드와 기존 공개 버전에서 온라인 업데이트 및 오프라인 재시작 후 데이터 대조 결과를 남겼다.

**인계와 배포** — [인수인계](HANDOFF.md), [계획](../ROADMAP.md), 사용자와 개발자 문서를 갱신했다. 다음은 44단계 Python·C17 풀이 지원이다. 43단계부터 GitHub 반영과 배포를 요청받았다. 기준 main은 `0a54caf3`이며 [기존 배포 절차](../.github/workflows/deploy.yml)를 유지한다. 배포 결과는 [Actions](https://github.com/kgb2089/code-studio/actions)에서 확인한다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 43단계 배포 완료 기록

43단계까지의 누적 변경을 GitHub main의 [f33bb12](https://github.com/kgb2089/code-studio/commit/f33bb12bc18cab72aa780eccade6cdb41a8556a5) 커밋으로 반영하고 Pages에 배포했다. 배포 완료는 사용자가 확인해 알려 준 내용이다. 44단계를 시작할 때 main을 복제해 CodeStudio-Stage43.zip의 221개 파일과 모두 같은 것을 확인했다. 앞선 단계의 기록에 있는 미배포와 배포 보류는 작성 당시의 상태다.

## 2026-12-25 · 2차 개발 44단계 Python·C17 문제 풀이

**기준과 재현** · 배포된 43단계와 같은 CodeStudio-Stage43.zip에서 시작했다. SHA-256은 `6eaab2be1b57669feecc172fa319fa9463491c839b4c3f1a355e49a09d1933ab`이다. 문제은행에서는 지문을 읽고 예시 입력을 복사할 수만 있었다. 풀려면 파일을 직접 만들고 예시를 테스트 케이스로 옮겨야 했다. 기존 연습 시작 기능을 그대로 연결하면 직접 만든 테스트 케이스와 표준 입력이 교체되고 같은 이름의 파일도 덮어쓴다.

**E83 · 풀이 시작** — [풀이 자료](../src/learning/problemSolve.ts)에 24문제의 입력 모양을 적고 두 언어의 시작 코드와 입출력 규칙을 만들었다. [문제 상세](../src/components/ProblemSolve.tsx)에서 언어를 고르면 [작업 공간](../src/storage/useWorkspace.ts)이 기존 풀이를 열거나 새 파일을 만든다. 덮어쓰기는 없다. 목록에 작성한 언어를 표시한다.

**E84 · 예시 채점** — [예시 판정](../src/grading/useSampleGrading.ts)을 내 테스트 케이스와 분리했다. [하단 화면](../src/components/SolutionSamples.tsx)에서 예시 채점, 문제 보기, 다른 언어로 이동과 표준 입력에 넣기를 제공한다. 코드를 고치면 이전 판정을 감추고, 직접 적은 표준 입력은 확인한 뒤에만 바꾼다. [실행 제어](../src/engines/useExecution.ts)는 기존 채점 작업을 함께 쓴다.

**검증** — [두 언어 검산](../tests/problem-solve.test.ts) 112건과 [화면](../tests/problem-solve-ui.test.ts) 22건을 더해 62개 파일 2,451건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)에 발견한 문제와 한계를 남겼다.

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 45단계 숨겨진 테스트 케이스다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 45단계 숨겨진 테스트 케이스

**기준과 재현** · 배포 전 CodeStudio-Stage44.zip 228개 파일에서 시작했다. SHA-256은 `ae0cdf961855661a5f6bf368ef317e01812e631ce510df6012962280aae3b8ee`이다. CS-208에 홀수 자리와 짝수 자리의 합 중 큰 값을 출력하는 틀린 풀이를 넣으면 공개 예시 두 쌍을 모두 통과했다. 예시만으로는 틀린 풀이를 구별하지 못했다.

**E85 · 자료** — [숨겨진 테스트](../src/learning/hiddenCases.ts) 127개를 24문제에 4~6개씩 두었다. 놓치기 쉬운 조건, 경계값과 가장 큰 입력을 다룬다. 기대 출력은 [두 언어 답안](../tests/fixtures/solutions.ts)과 대조하고, 입력은 지문의 제약과 비교했다. [예시만 맞춘 오답](../tests/fixtures/wrongSolutions.ts) 24개를 만들어 모두 걸러지는지 확인했다.

**E86 · 채점과 표시** — [채점 훅](../src/grading/useSampleGrading.ts)에서 예시와 숨겨진 테스트를 이어서 실행하고 [하단 화면](../src/components/SolutionSamples.tsx)에 조건별 판정을 보여 준다. 입력, 기대 출력과 실제 출력은 표시하지 않는다. [공통 채점 함수](../src/grading/grading.ts)에 중단 조건을 선택 인자로 더해 시간 초과 뒤 남은 사례를 기다리지 않는다. 내 테스트와 예시 채점의 기존 동작은 유지했다.

**검증** — [자료](../tests/hidden-cases.test.ts) 99건과 [화면](../tests/hidden-cases-ui.test.ts) 13건을 더해 64개 파일 2,563건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 46단계 단계별 힌트와 해설이다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 46단계 단계별 힌트와 해설

**기준과 재현** · 배포 전 CodeStudio-Stage45.zip 232개 파일에서 시작했다. SHA-256은 `5f2a2bd7a1b6172a55b33b1a3bba315f18fba365572fbbaa3360cfeffa4af758`이다. 숨겨진 테스트에서 틀리면 조건 이름만 나왔다. 무엇을 고칠지 떠오르지 않으면 앱 안에서 도움을 얻을 방법이 없었다.

**E87 · 자료** — [힌트 자료](../src/learning/problemHints.ts)에 24문제의 세 단계 힌트와 해설을 새로 썼다. 숨겨진 조건 127개는 비슷한 것끼리 묶어 확인할 점을 연결했다. 정답 코드는 넣지 않았다.

**E88 · 화면** — [힌트 화면](../src/components/ProblemHints.tsx)을 문제 상세와 하단 예시 영역에 두고 같은 단계를 공유한다. 틀린 조건의 도움말은 코드를 고치는 동안 유지하고 다시 채점하면 바꾼다. 모두 통과하면 해설을 바로 열 수 있다.

**검증** — [내용](../tests/problem-hints.test.ts) 74건과 [화면](../tests/problem-hints-ui.test.ts) 9건을 더해 66개 파일 2,646건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 사용을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 47단계 정답 코드와 내 코드 비교다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 47단계 정답 코드와 내 코드 비교

**기준과 재현** · 배포 전 CodeStudio-Stage46.zip 236개 파일에서 시작했다. SHA-256은 `b44dfb7b937f8bafb2528da2897bb6d0c73f35bb06113694f61e859a014c2a0f`이다. 숨겨진 테스트에서 틀리면 조건과 도움말까지는 볼 수 있지만, 내 코드가 틀리는 구체적인 입력은 직접 떠올려야 했다. 맞는 결과를 모르면 확인할 방법도 없었다.

**E89 · 예시 풀이** — [예시 풀이](../src/learning/modelAnswers.ts) 48개를 읽기 쉽게 새로 썼다. 시작 코드의 풀이 자리에 들어가므로 입력을 읽는 방법이 학습자의 코드와 같다. 해설을 연 뒤 [힌트 화면](../src/components/ProblemHints.tsx)에서 읽거나 별도 파일로 연다.

**E90 · 결과 비교** — [비교 실행](../src/grading/useAnswerCompare.ts)이 같은 입력으로 두 풀이를 실행하고 [처음 달라지는 값](../src/grading/compare.ts)을 찾는다. [입력 자료](../src/learning/problemInputs.ts)로 지문의 제약을 확인하고 작은 입력을 만든다. [화면](../src/components/AnswerCompare.tsx)에서 찾은 입력을 내 테스트 케이스에 추가할 수 있다.

**검증** — [자료와 비교](../tests/model-answers.test.ts) 141건과 [화면](../tests/answer-compare-ui.test.ts) 13건을 더해 68개 파일 2,800건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 비교를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 43~47단계 문제은행을 마쳤고 다음은 48단계 중단점이다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 48단계 중단점

**기준과 재현** · 배포 전 CodeStudio-Stage47.zip 243개 파일에서 시작했다. SHA-256은 `325c764cf4ec0a2ace16da8480a9ecb62e8a525b49fd519de7938372f5ca3e42`이다. 실행 추적은 정해진 단계까지만 기록하므로 앞에서 반복이 길면 정작 궁금한 뒤쪽 줄을 볼 수 없었다. 보고 싶은 줄이 있어도 단계를 하나씩 넘겨 찾아야 했다.

**E91 · 중단점 실행** — 두 언어의 추적기가 [지정한 줄](../src/engines/breakpoints.ts)을 지날 때만 실행 직전의 상태를 기록하고 프로그램은 끝까지 실행한다. [C17](../src/engines/cInstrumenter.ts)은 문장 앞에 기록 코드를 넣고 [Python](../src/engines/pythonTracer.ts)은 줄 이벤트를 고른다. 기록 한도에 닿으면 프로그램을 끝내고 그때까지의 상태를 돌려준다.

**E92 · 화면** — [편집기](../src/components/editorStops.ts)의 줄 번호를 누르거나 F9로 켜고 끈다. [추적 화면](../src/components/BreakpointBar.tsx)은 줄마다 멈춘 횟수, 지나지 않은 줄, 멈출 수 없는 줄과 호출 스택을 보여 준다.

**함께 고친 문제** — 44단계에서 찾은 T1, 즉 여러 줄로 나눈 C17 조건의 추적 실패를 고쳤다. C17의 깊은 재귀가 추적에서만 메모리 오류로 끝나던 문제도 고쳤다.

**검증** — [엔진](../tests/breakpoints.test.ts) 147건과 [화면](../tests/breakpoints-ui.test.ts) 14건을 더해 70개 파일 2,961건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 중단점 실행을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 49단계 변수 집중 관찰이다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 49단계 변수 집중 관찰

**기준과 재현** · 배포 전 CodeStudio-Stage48.zip 248개 파일에서 시작했다. SHA-256은 `f0e5b6e3a0fe06c429a6e94fadc7266107f2414d5e758945861add9a613168cb`이다. 값이 언제 바뀌는지 알려면 단계를 하나씩 넘기며 변수 상자를 봐야 했다. 정렬처럼 비교가 많은 코드에서는 바뀌지 않은 단계가 대부분이었다.

**E93 · 변화 찾기** — [variableWatch](../src/components/variableWatch.ts)가 추적 기록에서 고른 변수의 처음 값과 달라진 때를 찾는다. 호출과 선언을 구분하고, 리스트의 칸·딕셔너리의 키·객체의 속성 중 달라진 곳을 적는다. 바꾼 줄은 언어별 기록 시점에 맞춰 구한다.

**E94 · 관찰 화면** — [WatchPanel](../src/components/WatchPanel.tsx)에서 변수를 네 개까지 고르고, 바뀐 단계로 이동하거나 그 단계만 재생한다. 중단점 실행의 기록에도 같은 화면을 쓴다.

**검증** — [변화](../tests/variable-watch.test.ts) 121건과 [화면](../tests/variable-watch-ui.test.ts) 10건을 더해 72개 파일 3,092건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 관찰을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 워커, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 50단계 조건부 중단점이다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 50단계 조건부 중단점

**기준과 재현** · 배포 전 CodeStudio-Stage49.zip 252개 파일에서 시작했다. SHA-256은 `024c9d4715de3aed1835599f67e2af714b140f43292fcb582838ed00d4a2f877`이다. 반복문 안에 중단점을 두면 돌 때마다 멈춰 원하는 때를 찾기 어렵고, 기록 한도에 먼저 닿으면 볼 수도 없었다.

**E95 · 조건 검사** — [조건 해석](../src/engines/breakCondition.ts)이 값을 읽기만 하는 식을 받아 두 언어에서 같은 뜻으로 바꾼다. [Python](../src/engines/pythonTracer.ts)은 줄을 지날 때 계산하고 [C17](../src/engines/cInstrumenter.ts)은 컴파일해 넣는다. 틀린 조건은 그 중단점만 빼고 실행한다.

**E96 · 화면** — [중단점 목록](../src/components/BreakpointBar.tsx)에서 조건을 적고 멈춘 횟수, 지나간 횟수와 계산하지 못한 까닭을 본다. 편집기에서는 Shift+F9로 열고 조건이 줄을 따라 옮겨진다.

**함께 고친 문제** — 48단계부터 Python 함수의 첫 줄에서 멈춘 호출이 안쪽 중단점을 지나쳤다. 새 검사에서 찾아 고쳤다.

**검증** — [조건](../tests/break-conditions.test.ts) 209건과 [화면](../tests/break-conditions-ui.test.ts) 9건을 더해 74개 파일 3,310건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 조건부 실행을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 51단계 실행 기록 검색과 비교다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 51단계 실행 기록 검색과 비교

**기준과 재현** · 배포 전 CodeStudio-Stage50.zip 255개 파일에서 시작했다. SHA-256은 `5a059fa7b8e706c4f75e3236c26fb43eac16d7cf978ec246de4dd959d5e8249a`이다. 추적 기록에서 특정 조건을 만족하는 때를 찾으려면 단계를 넘기거나 중단점을 두고 다시 실행해야 했다. 떨어진 두 단계의 차이는 값을 적어 두고 눈으로 비교해야 했다.

**E97 · 기록 검색** — [조건 해석](../src/engines/breakCondition.ts)이 식의 구조를 만들고 [recordSearch](../src/components/recordSearch.ts)가 단계마다 기록된 값으로 계산한다. 기록에 없는 값은 확인하지 못한 단계로 센다.

**E98 · 두 시점 비교** — [RecordPanel](../src/components/RecordPanel.tsx)에서 기준 단계를 잡으면 지금 단계와 달라진 변수, 호출과 출력을 보여 준다. 같은 함수의 서로 다른 호출이면 따로 알린다.

**함께 고친 문제** — Python 조건부 중단점이 `a or b`의 앞쪽만으로 참인 때에도 뒤쪽 변수가 없으면 멈추지 않았다. 기록 검색과 대조하면서 찾아 고쳤다.

**검증** — [검색과 비교](../tests/record-search.test.ts) 112건과 [화면](../tests/record-search-ui.test.ts) 8건을 더해 76개 파일 3,430건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 검색을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 52단계 코드 변경 전후 실행 비교다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 52단계 코드 변경 전후 실행 비교

**기준과 재현** · 배포 전 CodeStudio-Stage51.zip 260개 파일에서 시작했다. SHA-256은 `3d418b0c66ae34b7dd63dbe47dfd76d4427e69089d54e51207c929faabe5c802`이다. 코드를 고친 뒤 무엇이 달라졌는지 보려면 출력을 적어 두고 비교하거나 이전 코드를 따로 저장해야 했다. 같은 출력이 나오면 중간 과정이 달라졌는지 알 방법도 없었다.

**E99 · 두 실행 짝짓기** — [runDiff](../src/components/runDiff.ts)가 달라진 줄을 찾고 두 기록의 단계를 이어, 처음 갈라진 줄과 달라진 변수를 구한다. 이름만 바꾼 변수, 새로 넣은 줄, 주소와 초기화하지 않은 값은 차이로 세지 않는다.

**E100 · 비교 실행과 화면** — 실행한 코드를 파일별로 기억하고, [실행 제어](../src/engines/useExecution.ts)가 두 코드를 같은 입력으로 이어서 추적한다. [VersusPanel](../src/components/VersusPanel.tsx)에서 출력과 달라진 곳을 오가며 본다.

**검증** — [비교](../tests/run-diff.test.ts) 137건과 [화면](../tests/run-diff-ui.test.ts) 8건을 더해 78개 파일 3,575건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 비교를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 48~52단계 고급 디버깅을 마쳤고 다음은 53단계 해시 테이블과 충돌 처리다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 3차 개발 계획 정리

앱 코드는 바꾸지 않고 문서만 고쳤다. 사용자가 [로드맵](../ROADMAP.md)의 3차 개발에 코드 읽기 문제, 효율 분석, 모의시험, 문제 만들기, 개인 교재, SQL 실습과 Apple Pencil 필기를 넣기로 했다. 이를 63~69단계로 적었다. JavaScript는 당장 필요하지 않아 후보로 두고 C++, 백업 합치기, 기기 간 동기화와 AI 코딩 선생님도 후보로 남겼다. 다음 작업은 그대로 53단계다.

## 2026-12-25 · 2차 개발 53단계 해시 테이블과 충돌 처리

**기준과 재현** · 배포 전 CodeStudio-Stage52.zip 265개 파일에서 시작했다. SHA-256은 `97608d4ec23863ead77da121d9e2e4c8f7f749bd90b77a9c778782efc9ee2fd1`이다. 해시 테이블 주제에는 체이닝 한 가지만 있어 충돌 처리 방법의 차이를 볼 수 없었다. 심화 주제를 이어서 넣으려면 실습마다 화면을 새로 만들어야 했다.

**E101 · 심화 실습의 틀** — [DeepLabPanel](../src/components/DeepLabPanel.tsx)과 [LabFigure](../src/components/LabFigure.tsx)가 입력, 재생, 예측, 비교와 코드 대조를 맡는다. 54~57단계에서도 함께 쓴다.

**E102 · 해시 충돌 처리** — [hash](../src/learning/labs/hash.ts)가 네 방법의 단계와 두 언어 코드를 만든다. 지운 칸의 표시와 이차 조사가 빈칸을 찾지 못하는 경우를 포함한다.

**검증** — [hash-lab](../tests/hash-lab.test.ts) 20건과 [deep-lab-ui](../tests/deep-lab-ui.test.ts) 7건을 더해 80개 파일 3,602건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 실습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 54단계 힙과 우선순위 큐다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 54단계 힙과 우선순위 큐

**기준과 재현** · 배포 전 CodeStudio-Stage53.zip 273개 파일에서 시작했다. SHA-256은 `d4d2dc12957435ac019e7766c28b83fa3c4e2ce60c8936cd1b6cec8ff46c6eee`이다. 힙 주제의 단계 보기는 최소 힙에 넣는 과정만 보여 주어 꺼내기, 최대 힙, 한꺼번에 만들기와 값이 같은 일의 순서를 비교할 수 없었다.

**E103 · 힙과 우선순위 큐** — [heap](../src/learning/labs/heap.ts)이 배열과 트리를 함께 그리고 비교와 교환을 센다. 우선순위 큐는 도착 순서를 함께 비교한다. [LabFigure](../src/components/LabFigure.tsx)는 값이 길면 트리 노드를 옆으로 늘린다.

**검증** — [heap-lab](../tests/heap-lab.test.ts) 18건을 더해 81개 파일 3,620건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 실습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 55단계 AVL 트리다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 55단계 AVL 트리

**기준과 재현** · 배포 전 CodeStudio-Stage54.zip 275개 파일에서 시작했다. SHA-256은 `2225da597b9e067bdf8a17bc1588f5131c891f03d9e50794688e110557264019`이다. 이진 탐색 트리 주제에는 한쪽으로 길어지는 문제를 고치는 과정이 없었다.

**E104 · AVL 트리** — [avl](../src/learning/labs/avl.ts)이 높이와 균형을 고치며 네 가지 회전을 단계로 나눈다. 같은 키를 일반 이진 탐색 트리에도 넣어 높이와 본 노드 수를 비교한다.

**검증** — [avl-lab](../tests/avl-lab.test.ts) 16건을 더해 82개 파일 3,636건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 실습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 56단계 최소 신장 트리와 유니온 파인드다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 56단계 최소 신장 트리와 유니온 파인드

**기준과 재현** · 배포 전 CodeStudio-Stage55.zip 277개 파일에서 시작했다. SHA-256은 `e5e20388be50fc83839cd5ab74aaa20a3af79757739af4c422ca4bba0b7c4820`이다. 그래프와 그리디 알고리즘 주제에는 정점을 모두 잇는 문제와 묶음을 관리하는 방법이 없었다.

**E105 · 최소 신장 트리와 유니온 파인드** — [mst](../src/learning/labs/mst.ts)가 크루스칼과 프림의 단계와 두 언어 코드를 만든다. 대표가 같은 간선은 순환이 생긴다고 설명하며 제외한다. 유니온 파인드는 줄일 때와 줄이지 않을 때 부모를 따라간 횟수를 센다.

**검증** — [mst-lab](../tests/mst-lab.test.ts) 13건을 더해 83개 파일 3,649건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 실습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 57단계 고급 동적 계획법과 최적화다. iPad 실기기 검증은 남아 있다.

## 2026-12-25 · 2차 개발 57단계 고급 동적 계획법과 최적화

**기준과 재현** · 배포 전 CodeStudio-Stage56.zip 279개 파일에서 시작했다. SHA-256은 `da2c867b40e91bb89a3d2b688a43be9eafa588ca6d0c8742c72c4e9ac87330e6`이다. 동적 계획법 주제는 배낭 문제와 피보나치 수의 저장 방식을 다루지만, 문제를 나누는 기준이 다른 예와 저장 공간을 줄였을 때 잃는 정보는 비교할 수 없었다.

**E106 · 행렬 곱셈 순서** — [matrix](../src/learning/labs/matrix.ts)가 구간을 나누는 모든 곳을 비교하고 표, 저장하는 재귀와 저장하지 않는 재귀의 호출 횟수를 센다.

**E107 · 최장 증가 부분 수열** — [lis](../src/learning/labs/lis.ts)가 앞의 답을 모두 보는 방법과 끝 값만 남기는 방법을 비교하고 답의 수열을 되찾는다.

**E108 · 최장 공통 부분 수열** — [lcs](../src/learning/labs/lcs.ts)가 표 전체, 두 줄과 한 줄로 저장 공간을 줄인다.

**검증** — [dp-labs](../tests/dp-labs.test.ts) 19건을 더해 84개 파일 3,668건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트와 오프라인 실습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 58단계 실행 중 대화형 입력다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 2차 개발 58단계 실행 중 대화형 입력

**기준과 재현** · 배포 전 CodeStudio-Stage57.zip 283개 파일에서 시작했다. SHA-256은 `63a55e4d13794995b0ab36aa29648757a0fdf366f3c5f55ccdaafa05b88b4424`이다. 워커에 입력 전체를 미리 넘겨 실행 중에는 답할 수 없었다. 조사하면서 화면 키보드가 올라오면 아래 패널이 사라져 표준 입력 칸도 함께 없어지는 문제를 재현했다.

**E109 · 입력 대기** — 공유 메모리, JSPI와 서비스 워커를 거치는 동기 요청을 Chromium과 WebKitGTK에서 시험했다. 두 엔진 모두 워커 안의 동기 요청을 서비스 워커가 받았고 화면 스레드의 요청은 받지 않았다. [InputChannel](../src/engines/inputChannel.ts)과 [sw.js](../public/sw.js)로 구현했다.

**E110 · 입력 화면** — [LiveInput](../src/components/LiveInput.tsx)이 출력과 입력을 이어서 보여 준다. 처음 구현은 표준 입력이 비어 있을 때만 물었는데, 처음 여는 앱에 예시 값이 있어 기능이 보이지 않았다. 적어 둔 값을 지우지 않고 고르는 버튼을 더했다. 폭 320px에서 입력칸이 오른쪽 화면에 가려져 주고받는 동안만 그 화면을 숨긴다.

**E111 · 화면 키보드** — [App](../src/App.tsx)은 키보드가 올라오면 편집기 자리를 위해 아래 패널을 없앴다. 아래 패널에 글을 쓰는 중이거나 입력을 기다리면 남겨 둔다.

**검증** — [live-input](../tests/live-input.test.ts) 28건과 [live-input-ui](../tests/live-input-ui.test.ts) 22건을 더해 86개 파일 3,718건이 통과했다. 빌드, 모의 오프라인 검사, 로컬 Chromium에서 43단계 빌드로부터의 업데이트를, WebKitGTK와 Chrome에서 입력 대기와 오프라인 실행을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개, 앱 버전, 의존성, 저장 키, DB 버전과 백업 v1·v2 형식을 유지했다. 진도, 대시보드, 오답 노트, 복습 추천과 일별 기록은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 59단계 여러 C 소스 파일 컴파일과 연결다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 44~58단계 배포와 3·4차 개발 계획

**배포** — 사용자 요청으로 44~58단계를 [55f5fc0](https://github.com/kgb2089/code-studio/commit/55f5fc0678b8ddffc254bb580dd7b5a9ce6a9ef9) 커밋으로 main에 올렸다. GitHub Actions의 build와 deploy가 모두 성공했다. 공개된 sw.js의 빌드 번호와 파일 해시가 검증한 58단계 빌드와 같았다. 공개 앱에서 Python의 실행 중 입력을 두 번 주고받아 종료 코드 0을 확인했다. 공개 주소에서 C17과 실제 iPad는 확인하지 않았다.

**계획 변경** — 사용자가 문법 학습과 주제마다 10문제를 요청했다. 문법 24개 주제와 앱의 28개 주제를 합쳐 52개 주제, 520문제로 정했다. 이미 있는 24문제를 빼고 496문제를 새로 만든다. 문제를 풀기 전에 문법과 설명을 갖추도록 59단계 이후의 [순서와 번호](../ROADMAP.md)를 다시 정했다. 여러 C 소스 파일은 C17의 파일 나누기 주제 바로 앞으로 옮겼다. 앞선 기록의 59단계 이후 번호는 바꾸지 않았다.

**확인** — 문서만 고쳤다. 앱 코드와 테스트는 배포한 커밋과 같다. 이 문서 변경은 GitHub에 올리지 않았다.

## 2026-12-26 · 3차 개발 59단계 문법 메뉴와 코드 읽기 문제

**기준** · CodeStudio-Stage58.zip 288개 파일에서 시작했다. SHA-256은 `04890b51402015a650dff4e5f41f7e5dce9013e2d8b29ab8a01bfdf22faea897`이다. 앱의 28개 주제는 문법을 안다고 보고 시작하는데 문법을 배우는 자리가 없었다.

**E112 · 기록** — 오답 노트와 일별 기록에 새 종류를 더하면 58단계 앱이 그 백업을 거부하는 것을 확인하고 [별도 기록](../src/learning/grammar/records.ts)으로 나눴다.

**E113 · 메뉴** — 학습 화면 위에 **자료구조·알고리즘 | 문법** 전환을 두고 [문법 화면](../src/components/GrammarPanel.tsx)을 만들었다. 내용은 주제를 열 때 받는다.

**E114 · 문제** — [문제 화면](../src/components/GrammarQuestion.tsx)과 [판정](../src/learning/grammar/check.ts)을 만들었다. 빈칸에 다른 방법으로 답해도 실행 결과로 인정한다.

**E115 · 첫 주제** — 두 언어의 변수와 자료형에 설명 네 부분, 자주 하는 실수 세 가지와 4문제씩을 넣었다. 모든 예제와 정답을 실제 엔진으로 실행해 맞췄다.

**로드맵** — 한 번에 이어서 진행할 수 있는 구간과 배포·iPad 확인 시점을 [표](../ROADMAP.md)로 정리했다.

**검증** — [grammar-content](../tests/grammar-content.test.ts) 8건, [grammar-records](../tests/grammar-records.test.ts) 34건, [grammar-ui](../tests/grammar-ui.test.ts) 14건을 더해 89개 파일 3,774건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 58단계로부터의 업데이트, Chrome과 WebKitGTK에서 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 60단계 Python 변수와 자료형, 입력과 출력, 연산자다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 60단계 Python 변수와 자료형, 입력과 출력, 연산자

**기준** · CodeStudio-Stage59.zip 300개 파일에서 시작했다. SHA-256은 `fc94a6425d0d3b4fb4c64de35c9868ad944125df41dd53cacc1c619d32920343`이다. 59단계에서 문제 형식을 만들고 첫 주제에 4문제만 두었다.

**E116 · 입력** — 59단계의 형식은 입력을 읽는 코드를 문제로 낼 수 없었다. 예제와 문제에 `input`을 더하고 [판정](../src/learning/grammar/check.ts)과 화면에서 함께 쓰게 했다. 입력이 있는 빈칸은 입력을 바꿔 다시 실행한다.

**E117 · 문제** — 유형이 겹치지 않게 주제마다 열 가지를 먼저 정하고 썼다. 자료형 바꾸기, 이름 옮기기, 출력 모양, 몫과 나머지, 비교와 논리의 흔한 실수를 하나씩 다룬다.

**E118 · 검사** — 다른 풀이와 흔한 오답을 표로 두고 실제 엔진으로 판정했다. `13 <= age and age <= 19`를 오답으로 잘못 적었는데 앱이 맞는 답으로 판정해 검사 표를 고쳤다.

**화면** — 긴 오류 글의 끝이 잘려 줄을 바꾸게 했다.

**검증** — [grammar-answers](../tests/grammar-answers.test.ts) 6건, [grammar-input-ui](../tests/grammar-input-ui.test.ts) 5건을 더해 91개 파일 3,791건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 58·59단계로부터의 업데이트, Chrome과 WebKitGTK에서 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 59단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 61단계 Python 조건문, 반복문, 문자열이다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 59~60단계 배포

**배포** — 사용자 요청으로 59~60단계를 [4242573](https://github.com/kgb2089/code-studio/commit/42425731a6a76d1d7fa20bb27b3be6976a4bb0f6) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage60.zip과 같다. GitHub Actions의 build와 deploy가 모두 성공했다.

**확인** — 공개 앱의 58단계 화면에서 최신 버전 새로고침을 눌러 60단계로 바꿨다. 편집하던 코드가 그대로 남았고, 문법의 입력과 출력 예제를 실행해 적힌 출력과 같은 결과를 얻었다. 실제 iPad에서는 확인하지 않았다. 이 기록은 GitHub에 올리지 않았다.

## 2026-12-26 · 3차 개발 61단계 Python 조건문, 반복문, 문자열

**기준** · CodeStudio-Stage60.zip 304개 파일에서 시작했다. SHA-256은 `d0e6616eff0d58cb4f586f683c66310c0993a8a9ef106fbc5a70252e385418eb`이다. Python 문법 12개 주제 가운데 3개만 열려 있었다.

**E119 · 조건문** — 들여쓰기, 이어진 조건의 순서, 참으로 보는 값과 한 줄로 고르기를 다룬다. 코드 작성은 등급, 윤년, 주차 요금이다.

**E120 · 반복문** — range의 끝, 모으기와 세기, while, 그만두기와 건너뛰기, 반복 안의 반복을 다룬다. 코드 작성은 구구단, 짝수 모으기, 소수다.

**E121 · 문자열** — 번호와 자르기, 바뀌지 않는 글자, 한 글자씩 살펴보기, 나누고 잇기를 다룬다. 코드 작성은 글자 세기, 숫자 더하기, 이어진 글자 줄이기다. 60단계 배포를 확인하다가 설정의 백업 안내에 문법 기록이 빠진 것을 찾아 더했다.

**검사** — 오답 표에 끝나지 않는 반복을 넣어 검사가 멈췄다. 끝나는 오답으로 바꾸고 표에 주의를 적었다.

**검증** — [grammar-python-flow](../tests/grammar-python-flow.test.ts) 3건을 더해 92개 파일 3,803건이 통과했다. 빌드와 모의 오프라인 검사를 마쳤다. 브라우저 확인은 63단계에서 함께 한다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 62단계 Python 리스트와 튜플, 딕셔너리와 집합, 함수와 변수의 범위다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 62단계 Python 리스트와 튜플, 딕셔너리와 집합, 함수와 변수의 범위

**기준** · CodeStudio-Stage61.zip 309개 파일에서 시작했다. SHA-256은 `88e911972104a0b77e572a62b16fcfa1d9dcac0ab638e7e87e43ab1dfcc6a182`이다. 61단계까지 Python 여섯 주제가 열려 있었다.

**E122 · 리스트와 튜플** — 고치기와 복사, 넣고 빼기, 정렬, 풀어 담기를 다룬다. 코드 작성은 뒤집기, 최고점과 최저점 빼기, 오른쪽으로 밀기다.

**E123 · 딕셔너리와 집합** — 키로 찾기, 기본값, 세기, 집합 견주기를 다룬다. 코드 작성은 작은 사전, 겹친 번호, 가장 많이 나온 낱말이다.

**E124 · 함수와 변수의 범위** — 돌려주기와 출력하기, 기본값, 여러 값, 지역 변수를 다룬다. 코드 작성은 차이, 최대공약수, 몇 분 뒤의 시각이다.

**검증** — [grammar-python-data](../tests/grammar-python-data.test.ts) 3건을 더해 93개 파일 3,815건이 통과했다. 빌드와 모의 오프라인 검사를 마쳤다. 브라우저 확인은 63단계에서 함께 한다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 63단계 Python 컴프리헨션, 예외 처리, 클래스다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 63단계 Python 컴프리헨션, 예외 처리, 클래스

**기준** · CodeStudio-Stage62.zip 313개 파일에서 시작했다. SHA-256은 `4d448792fa830081501c29b5fb36f8174d2e3c78265cf8d9afc99728f3ea4e3a`이다. 62단계까지 Python 아홉 주제가 열려 있었다.

**E125 · 컴프리헨션** — 담을 값과 고르는 조건의 자리, 딕셔너리와 집합, 줄과 칸을 다룬다. 코드 작성은 짝수 제곱, 줄임말, 줄과 칸 바꾸기다.

**E126 · 예외 처리** — 오류를 받는 순서, else와 finally, raise를 다룬다. 코드 작성은 두 배, 나눗셈, 비밀번호 검사다.

**E127 · 클래스** — 객체마다 따로인 값, 함께 쓰는 값, 출력 모양과 상속을 다룬다. 코드 작성은 직사각형, 용돈 통장, 등급별 요금이다.

**통합 확인** — 61~63단계의 화면을 한꺼번에 확인했다. 앱 코드를 고칠 결함은 나오지 않았다.

**검증** — [grammar-python-classes](../tests/grammar-python-classes.test.ts) 3건을 더해 94개 파일 3,827건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 60단계로부터의 업데이트, Chrome과 WebKitGTK에서 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 64단계 C17 변수와 자료형, printf와 scanf, 연산자와 형 변환이다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 61~63단계 배포

**배포** — 사용자 요청으로 61~63단계를 [d1c6305](https://github.com/kgb2089/code-studio/commit/d1c6305542c9ad26f8d630f4cbb59692442b7f62) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage63.zip과 같다. GitHub Actions의 build와 deploy가 모두 성공했다.

**확인** — 전에 쓰던 브라우저로 공개 앱을 열었다. 편집하던 코드가 그대로 남았고 Python 문법 12개 주제 120문제가 보였다. 클래스 예제를 실행해 적힌 출력과 같은 결과를 얻었다. 실제 iPad에서는 확인하지 않았다. 이 기록은 GitHub에 올리지 않았다.

## 2026-12-26 · 3차 개발 64단계 C17 변수와 자료형, printf와 scanf, 연산자와 형 변환

**기준** · CodeStudio-Stage63.zip 317개 파일에서 시작했다. SHA-256은 `6e101a591672f5afe65d07e56877b475625c0d047ff9662ea31bf12a35a03bd6`이다. C17은 변수와 자료형 4문제만 열려 있었다.

**E128 · 변수와 자료형** — 글자 번호를 설명에 더하고 자료형에 맞는 표시, 다시 만든 자리, 세 수의 평균을 다룬다. 59단계의 4문제는 번호와 내용을 그대로 두었다.

**E129 · printf와 scanf** — 표시의 순서, 자릿수, 글자 앞에 남은 줄 바꿈, 읽은 개수를 다룬다. 코드 작성은 넓이와 둘레, 학생 요약, 분수다.

**E130 · 연산자와 형 변환** — 버리는 방향, 바꾸는 때, 늘리기 전과 뒤, 비교의 결과를 다룬다. 코드 작성은 동전, 음수 홀수, 넘치지 않는 곱셈이다.

**확인** — 헷갈리기 쉬운 코드 22가지를 앱의 컴파일러로 먼저 실행해 경고, 오류와 정해지지 않은 동작을 나눈 뒤 문제를 정했다.

**검증** — [grammar-c-basics](../tests/grammar-c-basics.test.ts) 3건을 더해 95개 파일 3,836건이 통과했다. 빌드와 모의 오프라인 검사를 마쳤다. 브라우저 확인은 66단계에서 함께 한다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 65단계 C17 조건문, 반복문, 함수다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 65단계 C17 조건문, 반복문, 함수

**기준** · CodeStudio-Stage64.zip 321개 파일에서 시작했다. SHA-256은 `b2b731e2cfc27330e1b5da028e036bbe9a9cde397480f67911596bd2ea4111a6`이다. 64단계까지 C17 세 주제가 열려 있었다.

**E131 · 조건문** — 중괄호의 범위, 0과 참, switch, 한 줄로 고르기를 다룬다. 코드 작성은 가장 큰 수, 계산기, 달의 날 수다.

**E132 · 반복문** — for의 세 칸, do-while, 겹친 반복, 입력이 끝날 때까지 읽기를 다룬다. 코드 작성은 별, 가장 큰 값, 숫자 뒤집기다.

**E133 · 함수** — 돌려줄 자료형, 선언, 복사되는 값, static을 다룬다. 코드 작성은 세제곱, 자릿수, 소수의 개수다.

**검사** — 오답으로 적은 조건 연산자 하나가 실제로는 맞는 식이어서 검사 표를 고쳤다.

**검증** — [grammar-c-flow](../tests/grammar-c-flow.test.ts) 3건을 더해 96개 파일 3,848건이 통과했다. 빌드와 모의 오프라인 검사를 마쳤다. 브라우저 확인은 66단계에서 함께 한다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 66단계 C17 배열, 문자열, 포인터다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 66단계 C17 배열, 문자열, 포인터

**기준** · CodeStudio-Stage65.zip 325개 파일에서 시작했다. SHA-256은 `74ad4e9ea77e6bce9ad7570ec8f22d806d6c8c3a8fd33f7d9e994364012ed154`이다. 65단계까지 C17 여섯 주제가 열려 있었다.

**E134 · 배열** — 번호와 범위, 훑기, 함수에 넘기기, 줄과 칸을 다룬다. 코드 작성은 거꾸로 출력, 평균보다 따뜻한 날, 가장 길게 오른 날이다.

**E135 · 문자열** — 끝 글자, 읽기, 길이와 비교, 한 글자씩 바꾸기를 다룬다. 코드 작성은 길이와 마지막 글자, 대소문자 바꾸기, 글자를 미는 암호다.

**E136 · 포인터** — 주소와 값, 부른 쪽 바꾸기, 배열 위의 이동, NULL을 다룬다. 코드 작성은 제자리 두 배, 최솟값과 최댓값, 빈칸 지우기다.

**검사로 고친 것** — 숫자 세기와 길이 세기의 확인 값, 평균 문제의 입력을 바꿔 우연히 맞는 답을 막았다.

**검증** — [grammar-c-memory](../tests/grammar-c-memory.test.ts) 3건을 더해 97개 파일 3,860건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트, Chrome과 WebKitGTK에서 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 67단계 여러 C 소스 파일 컴파일과 연결이다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 67단계 여러 C 소스 파일 컴파일과 연결

**기준** · CodeStudio-Stage66.zip 329개 파일에서 시작했다. SHA-256은 `1bd198fe51f41225920fc916db90bbe76ceedeaa52872f35b3e9ac2a41a3a6c9`이다. 66단계까지는 연 .c 파일 하나만 컴파일했다. 다른 .c에 있는 함수를 부르면 링크 오류가 났다.

**E137 · 함께 컴파일** — 링커가 찾지 못한 이름을 정의한 파일을 더한다. main이 있는 파일은 더하지 않는다. main이 없는 파일을 실행하면 그 파일을 쓰는 main을 찾는다.

**E138 · 오류의 자리** — 링크 오류에는 줄이 없어 이름을 쓴 곳과 정의한 곳을 찾아 붙인다. 오류 해설 세 가지를 더했다. 헤더를 찾지 못하면 적을 경로를 알려 준다.

**E139 · 추적과 화면** — 연 파일만 기록하고 다른 파일은 실행한다. 출력 탭에 함께 컴파일한 파일과 시작한 파일을 적는다. 함께 컴파일한 파일이 입력을 읽어도 표준 입력 안내가 나온다.

**검사로 고친 것** — 위 폴더의 헤더가 읽히지 않던 문제, main이 없을 때 까닭을 알 수 없던 오류, 이미 맞게 적은 경로를 다시 안내하던 문제를 고쳤다.

**가져오기** — **파일 불러오기**에서 여러 파일을 골라도 하나만 들어오던 문제를 브라우저 확인에서 찾아 고쳤다. 입력란을 비우면 읽고 있던 목록도 비워지기 때문이었다. 전에도 있던 문제다.

**검증** — [c-linking](../tests/c-linking.test.ts) 23건, [c-linking-ui](../tests/c-linking-ui.test.ts) 4건을 더해 99개 파일 3,887건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 여러 파일의 실행과 추적을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 68단계 C17 구조체, 동적 메모리, 헤더와 파일 나누기다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 68단계 C17 구조체, 동적 메모리, 헤더와 파일 나누기

**기준** · CodeStudio-Stage67.zip 332개 파일에서 시작했다. SHA-256은 `82b5d2c8b536a0adeee1f02cf8b45fc7aaf5c232cb19a84c2836947d57994abf`이다. 66단계까지 C17 아홉 주제가 열려 있었고, 67단계에서 여러 C 파일을 함께 컴파일할 수 있게 됐다.

**E140 · 구조체** — 값 묶기, 복사, 구조체의 배열, 화살표를 다룬다. 코드 작성은 직사각형의 넓이, 일등 찾기, 점수순 정렬이다.

**E141 · 동적 메모리** — 빌리고 돌려주기, 늘리기, 함수에서 만들어 돌려주기, 이어 달기를 다룬다. 코드 작성은 크기를 읽고 빌리기, 짝수 모으기, 늘려 가며 담기다.

**E142 · 헤더와 파일 나누기** — 선언과 내용, 두 번 포함 막기, static과 extern을 다룬다. 코드 작성은 소스 하나 채우기, 헤더와 소스 함께 만들기, 스택 숨기기다.

**E143 · 여러 파일 문제** — 파일별로 나누어 보여 주고 줄 번호를 파일마다 센다. 풀이 폴더를 만들고 폴더 전체로 채점한다.

**검사로 고친 것** — 체력 회복 문제의 확인 값과 늘리기 문제의 코드를 바꿔 잘못된 답이 통과하지 않게 했다.

**검증** — [grammar-c-files](../tests/grammar-c-files.test.ts) 6건, [grammar-files-ui](../tests/grammar-files-ui.test.ts) 5건을 더해 101개 파일 3,907건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트, Chrome과 WebKitGTK에서 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 69단계 개념 설명 보강 · 자료구조 13개 주제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 69단계 개념 설명 보강 · 자료구조 13개 주제

**기준** · CodeStudio-Stage68.zip 338개 파일에서 시작했다. SHA-256은 `2975f6ce0a00b47aa6f92a4948e40416c5b22c895823a8e3607b9463b8db9f34`이다. 자료구조와 알고리즘 주제의 개념은 세 줄 요약이라 처음 배우는 사람에게 짧았다.

**E144 · 구성과 화면** — 쉬운 예, 따라가기, 용어, 비교, 실수, 확인을 한 칸씩 보여 준다. 따라가기에서 단계 그림으로, 비교에서 다른 주제로 간다.

**E145 · 설명** — 배열부터 그래프까지 13개 주제에 일상의 예와 작은 입력, 용어, 실수를 적었다. 확인 문제는 39개다.

**E146 · 검사** — 설명에 적은 상태를 단계 그림의 자료에서 만든 글과 견준다.

**검사로 고친 것** — 학습 패널의 두 구역이 같은 이름표를 써 진도 관리가 펼쳐지지 않던 것을 기존 테스트가 찾아 고쳤다.

**검증** — [concept-guides](../tests/concept-guides.test.ts) 27건, [concept-guide-ui](../tests/concept-guide-ui.test.ts) 5건을 더해 103개 파일 3,939건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 70단계 개념 설명 보강 · 알고리즘 15개 주제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 70단계 개념 설명 보강 · 알고리즘 15개 주제

**기준** · CodeStudio-Stage69.zip 357개 파일에서 시작했다. SHA-256은 `dd1ab896066d5e86d5533e206c27c05f91333b17ffce8c9f48a167b63a528316`이다. 69단계에서 자료구조 13개 주제에 쉽게 배우기를 더했다. 알고리즘 주제는 세 줄 요약만 있었다.

**E147 · 탐색과 정렬** — 선형 탐색, 이진 탐색과 여섯 정렬이다. 정렬은 네 개짜리 배열을 끝까지 따라가며 어느 칸이 정해졌는지 적었다.

**E148 · 재귀, 그래프, 설계 기법** — 재귀, DFS, BFS, 다익스트라, 동적 계획법, 그리디, 백트래킹이다. 비슷한 것끼리 언제 무엇을 고르는지 적었다.

**E149 · 횟수 검사** — 글에 적은 견준 횟수, 바꾼 횟수와 퀸을 놓은 횟수를 단계 그림에서 세어 견준다.

**검증** — [concept-guide-algorithms](../tests/concept-guide-algorithms.test.ts) 8건을 더해 104개 파일 3,977건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트, Chrome과 WebKitGTK에서 오프라인 학습을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 71단계 배열, 문자열, 연결 리스트 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 71단계 배열, 문자열, 연결 리스트 문제

**기준** · CodeStudio-Stage70.zip 373개 파일에서 시작했다. SHA-256은 `6f4b1f791d491e884c2010177eb636df190d682cf628114ba7dd09c832899dcc`이다. 자체 문제은행은 여덟 개념에 세 문제씩 24문제였다. 주제마다 10문제를 갖추는 첫 단계다.

**E150 · 형식과 화면** — 주제마다 문제를 따로 불러온다. 문제은행에 주제별 문제를 더하고 학습 화면 아래에서 바로 열게 했다.

**E151 · 문제 24개** — 배열은 옮기기, 회전, 누적 합, 차이 배열과 투 포인터, 문자열은 회문, 글자 세기, 무늬 찾기와 겹치지 않는 구간, 연결 리스트는 끼우기와 떼기, 나누기, 뒤집기와 고리 찾기를 다룬다.

**E152 · 검사** — 입력의 모양, 두 언어의 풀이, 느린 계산과 틀린 풀이를 한 번에 확인한다.

**검사로 고친 것** — 틀린 기대 출력 한 개와 틀린 풀이를 놓치던 숨겨진 테스트 세 개를 고쳤다. 아주 긴 연결 리스트에서 Python 엔진이 멈추는 것을 찾아 문제의 크기를 줄였다.

**검증** — [topic-problems](../tests/topic-problems.test.ts) 124건, [topic-problems-ui](../tests/topic-problems-ui.test.ts) 5건을 더해 106개 파일 4,106건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 72단계 이중 연결 리스트, 스택, 큐 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 72단계 이중 연결 리스트, 스택, 큐 문제

**기준** · CodeStudio-Stage71.zip 383개 파일에서 시작했다. SHA-256은 `1510189526f5d5ec8191a860efd5767dafc4c02a7d28d1a6cfd1712c7130310e`이다. 자료구조 주제를 차례로 10문제씩 채우는 두 번째 단계다.

**E153 · 이중 연결 리스트 10문제** — 양 끝에서 만나기, 앞뒤로 움직이기, 방문 기록, 원탁에서 빠지기, 옆자리 찾기, 맨 앞과 맨 뒤로 옮기기, 되돌리기, LRU와 커서 편집기를 다룬다.

**E154 · 스택 7문제** — 괄호의 깊이와 짝, 접시 쌓기, 이웃 지우기, 후위 표기식, 단조 스택으로 푸는 직사각형과 가장 작은 수를 다룬다.

**E155 · 큐 7문제** — 두 줄 합치기, 번호표, 시간 창, 급한 일 먼저, 순서를 지키는 출차, 다리 건너기와 흐르는 자료의 첫 번째 하나를 다룬다.

**검사로 고친 것** — 줄이 100,000개인 두 문제는 답이 출력 한도에서 잘려 크기를 20,000으로 줄였다. 작은 입력이 어려운 경우를 거의 만들지 않던 두 문제는 입력을 만드는 방법을 고쳤다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 124건에서 247건으로 늘어 106개 파일 4,229건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 73단계 원형 큐, 덱, 해시 테이블 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 73단계 원형 큐, 덱, 해시 테이블 문제

**기준** · CodeStudio-Stage72.zip 387개 파일에서 시작했다. SHA-256은 `b086fb573afb282e82bf9e2f43a7817921fdfc63f89ce02bbc8d9684a41ed4b7`이다. 자료구조 주제를 차례로 10문제씩 채우는 세 번째 단계다. 71~73단계 구간을 마친다.

**E156 · 원형 큐 10문제** — 칸 번호, 가득 참과 비어 있음, 덮어쓰는 기록, 최근 K개의 합, 둥근 거리, 둥근 배열의 구간 합과 다음 큰 값을 다룬다.

**E157 · 덱 10문제** — 양 끝에 넣고 꺼내기, 뒤집기를 미루기, 짧은 쪽으로 돌리기, 단조 덱으로 푸는 구간 최솟값, 가장 긴 구간과 징검다리를 다룬다.

**E158 · 해시 테이블 10문제** — 처음 겹치는 번호, 종류와 횟수, 버킷과 선형 조사, 교집합, 두 방향으로 찾기, 누적 합의 횟수, 같은 열쇠로 묶기와 종류를 제한한 구간을 다룬다.

**검사로 고친 것** — 틀린 기대 출력 한 개, 틀린 풀이를 놓치던 숨겨진 테스트 한 개와 작은 입력의 범위 한 개를 고쳤다. 71단계와 72단계의 전체 검사에서 시간 제한에 걸린 한 건은 다시 돌려 통과했고, 까닭을 검증 기록에 적었다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 247건에서 400건으로 늘어 106개 파일 4,382건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점, WebKitGTK에서 오프라인으로 문제 열기를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 74단계 힙, 이진 트리, 이진 탐색 트리 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 74단계 힙, 이진 트리, 이진 탐색 트리 문제

**기준** · CodeStudio-Stage73.zip 391개 파일에서 시작했다. SHA-256은 `b22624b7e79a3b932f862d7b79d58436782a650cc4461423202f340cb6965c0d`이다. 자료구조 주제를 차례로 10문제씩 채우는 네 번째 단계다.

**E159 · 힙 10문제** — 번호 계산, 가장 작은 것 꺼내기, 힙 조건, 올리기와 내리기, 상위 K개, 작은 것 두 개 합치기, 중앙값, 겹치는 시간과 마감을 다룬다.

**E160 · 이진 트리 10문제** — 트리의 입력과 섞인 번호를 만드는 도우미를 더했다. 잎과 높이, 세 순회, 층, 거울, 서브트리, 공통 조상, 지름, 두 순회로 되살리기와 나란히 고를 수 없는 노드를 다룬다.

**E161 · 이진 탐색 트리 10문제** — 찾는 길, 층, 양 끝, 후위 순회, 가까운 값, 구간, 두 값 사이의 길, 삭제, 균형 있게 다시 만들기와 바뀐 두 값을 다룬다.

**검사로 고친 것** — 틀린 풀이를 놓치던 숨겨진 테스트 한 개와 작은 입력 두 개를 고쳤다. 힙은 값이 고르게 섞이도록, 삭제는 두 자식을 가진 값을 자주 지우도록 했다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 400건에서 553건으로 늘어 106개 파일 4,535건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 75단계 선형 탐색, 이진 탐색, 버블 정렬 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 75단계 선형 탐색, 이진 탐색, 버블 정렬 문제

**기준** · CodeStudio-Stage74.zip 396개 파일에서 시작했다. SHA-256은 `26ab6f28341f3ac2453e6fa6350d538f7e14e75798e572fa783a686bd6d95caf`이다. 알고리즘 주제를 차례로 10문제씩 채우는 첫 단계다.

**E162 · 선형 탐색 9문제** — 알고리즘 문제의 번호를 정했다. 처음과 마지막 자리, 신기록, 맨 앞으로 옮기기, 오르막, 여러 기준, 빠진 번호, 과반수, 고인 물과 어긋난 구간을 다룬다.

**E163 · 이진 탐색 8문제** — 펼친 횟수, 들어가는 첫 자리, 제곱근, 회전한 배열, 최댓값과 최솟값의 매개 변수 탐색, 가장 넓게 띄우기와 곱셈표를 다룬다.

**E164 · 버블 정렬 10문제** — 한 바퀴, 교환 횟수, 바퀴 수, 양방향, 마지막 교환, 사람마다의 교환, 짝수 모으기, K번 교환, 정해진 순서와 바퀴 수 계산을 다룬다.

**검사로 고친 것** — 회전한 배열은 있는 번호를 자주 묻도록, 버블 정렬은 뒤쪽이 정렬된 줄이 자주 나오도록 작은 입력을 고쳤다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 553건에서 691건으로 늘어 106개 파일 4,673건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 76단계 선택 정렬, 삽입 정렬, 병합 정렬 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-26 · 3차 개발 76단계 선택 정렬, 삽입 정렬, 병합 정렬 문제

**기준** · CodeStudio-Stage75.zip 400개 파일에서 시작했다. SHA-256은 `020ea3e3be3627c52bed7a10fef0898d54bfe5ab27d178728bc01fad438c665b`이다. 알고리즘 주제를 차례로 10문제씩 채우는 두 번째 단계다. 74~76단계 구간을 마친다.

**E165 · 선택 정렬 10문제** — K자리 정하기, 바꾼 횟수, 고른 자리, 정해진 앞부분, 양 끝 고르기, 같은 값의 순서, 옮긴 거리, 가장 적은 맞바꾸기, 뒤집기와 K번 교환을 다룬다.

**E166 · 삽입 정렬 9문제** — 끼울 자리, 중간 모습, 견준 횟수, 들어온 순간의 등수, 간격을 둔 정렬, 예약 받기, 남길 카드, 순서 되살리기와 맨 앞으로만 옮기기를 다룬다.

**E167 · 병합 정렬 8문제** — 견준 횟수, 마지막 합치기 앞의 모습, 층과 횟수, 아래에서 합치기, 겹치는 번호 거르기와 어긋난 쌍을 세는 세 문제를 다룬다.

**검사로 고친 것** — 작은 입력 한 개와 해설 한 개를 고치고, 읽기 어려운 입력 설명을 다듬었다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 691건에서 829건으로 늘어 106개 파일 4,811건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점, WebKitGTK에서 채점과 오프라인으로 문제 열기를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 77단계 재귀, 퀵 정렬, 힙 정렬 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 3차 개발 77단계 재귀, 퀵 정렬, 힙 정렬 문제

**기준** · CodeStudio-Stage76.zip 404개 파일에서 시작했다. SHA-256은 `14ef5c265fbc23a64f224517da9056922bfa1fd0f8a2a4105c4350ed5834c3b3`이다. 알고리즘 주제를 차례로 10문제씩 채우는 세 번째 단계다.

**E168 · 퀵 정렬 10문제** — 세 무리, 기준의 자리, 두 가지 제자리 분할, 비교 횟수와 깊이, 퀵 선택, 세 가지 색, 무리 짓기, 가중 중앙값과 나누지 않고 세는 비교를 다룬다.

**E169 · 힙 정렬 10문제** — 마지막 부모, 내려 보내기, 뒤로 보내기, 힙 만들기, 중간 모습, 교환 횟수, 동점자의 순서, 여러 줄 합치기, 작은 합과 힙의 가짓수를 다룬다.

**E170 · 재귀 10문제** — 표 입력을 더했다. 자릿수 더하기, 자의 눈금, 정사각형 자르기, 하노이 탑, 구멍 난 무늬, 접힌 글, 더하기와 빼기, 거듭제곱의 합, 네 조각과 더미 나누기를 다룬다.

**검사로 고친 것** — 도움말 두 개와 네 문제의 예시를 고쳤다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 829건에서 982건으로 늘어 106개 파일 4,964건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 78단계 그래프, DFS, BFS 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 3차 개발 78단계 그래프, DFS, BFS 문제

**기준** · CodeStudio-Stage77.zip 409개 파일에서 시작했다. SHA-256은 `19f9b653b64fae3865a2e0ce99bc99abc428eec51dccda53e78af2e5665c91c0`이다. 알고리즘 주제를 차례로 10문제씩 채우는 네 번째 단계이며, 자료구조의 마지막 주제인 그래프를 함께 다룬다.

**E171 · 그래프 9문제** — 정점과 간선의 이름만 적으면 되는 그래프 입력을 만들었다. 차수, 이웃 목록, 방향, 셋이 아는 사이, 한붓그리기, 추천, 위상 정렬, 무리의 수와 최소 신장 트리를 다룬다.

**E172 · DFS 10문제** — 방문 순서, 무리의 수와 크기, 물감, 웅덩이, 순환, 경로, 갇힌 칸, 두 팀, 끊기면 안 되는 길과 일방통행을 다룬다.

**E173 · BFS 9문제** — 거리, 방문 순서, 상태 탐색, 격자, 여러 시작점, 체스 말, 벽 하나 뚫기, 가장 빠른 길의 수와 물통을 다룬다.

**검사로 고친 것** — 작은 그래프를 만드는 방법 두 곳과 도움말 두 개를 고쳤다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 982건에서 1125건으로 늘어 106개 파일 5,107건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 채점을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 79단계 다익스트라, 동적 계획법, 그리디, 백트래킹 문제다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 3차 개발 79단계 다익스트라, 동적 계획법, 그리디, 백트래킹 문제

**기준** · CodeStudio-Stage78.zip 413개 파일에서 시작했다. SHA-256은 `07c9051b066c79550233d5c0c15c5839b599646d9749471c5c7eec5b688b5469`이다. 자료구조와 알고리즘 문제를 채우는 마지막 단계이며 3차 개발을 마무리한다.

**E174 · 다익스트라 9문제** — 최단 시간, 정해지는 순서, 다녀오기, 길 적기, 기다리는 시간, 거쳐 가기, 여러 소방서, 가장 낮은 고개와 순간 이동권을 다룬다.

**E175 · 동적 계획법 7문제** — 빠진 디딤돌, 가장 적은 동전, 이어진 구간의 합, 배낭, 두 낱말, 회문 만들기와 더미 합치기를 다룬다.

**E176 · 그리디 10문제** — 동전, 상자, 장화, 공연, 카드, 주유소, 나룻배, 가장 적은 점프, 핀과 스티커를 다룬다.

**E177 · 백트래킹 10문제** — 당번, 줄 서기, 저울, 구멍 난 판의 퀸, 글자 조각, 순찰, 두 편, 물감, 배달과 식 만들기를 다룬다.

**3차 개발 마무리** — 52개 주제가 모두 10문제가 됐다. 문법 240문제와 자료구조·알고리즘의 새 문제 256개로 모두 496문제를 만들었다.

**검증** — [topic-problems](../tests/topic-problems.test.ts)가 1125건에서 1309건으로 늘어 106개 파일 5,291건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit의 오프라인 채점, 63단계로부터의 업데이트를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 80단계 알고리즘 효율 분석이다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 4차 개발 80단계 알고리즘 효율 분석

**기준** · CodeStudio-Stage79.zip 418개 파일에서 시작했다. SHA-256은 `60e9dbad0dc8ba0097805c155b013e5aa8c3820c267838364b175d5cd49fd597`이다. 도구와 기능을 확장하는 4차 개발의 첫 단계다.

**E178 · 횟수 자료** — 주제마다 화면용 계산과 두 언어 프로그램을 함께 만들었다. 정렬 여섯 가지, 탐색 두 가지, DFS와 BFS는 같은 입력을 써서 서로 견줄 수 있다.

**E179 · 그래프와 예측** — 크기를 하나씩 늘리는 그래프와 표를 만들고, 다른 이론대로 늘었을 때의 값을 보기로 삼아 다음 횟수를 묻는다.

**E180 · 실제 실행** — 두 언어의 출력을 대조하고 걸린 시간을 나란히 보여 준다.

**정하지 않고 남긴 것** — 자료구조 주제와 학습자가 쓴 코드의 분석은 넣지 않았다.

**검증** — [efficiency](../tests/efficiency.test.ts) 63건, [efficiency-ui](../tests/efficiency-ui.test.ts) 6건을 더해 108개 파일 5,360건이 통과했다. 빌드와 모의 오프라인 검사, Chrome에서 63단계로부터의 업데이트와 오프라인 실행을 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 81단계 모의시험 모드다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 4차 개발 81단계 모의시험 모드

**기준** · CodeStudio-Stage80.zip 430개 파일에서 시작했다. SHA-256은 `eba282e00c70e437d50b3329e4c1ba265550790263b43d65558483b18bdebbcb`이다. 4차 개발의 두 번째 단계다.

**E181 · 문제 고르기** — 난이도별 수, 범위와 언어를 정한다. 지난 시험에 나왔거나 풀이 파일이 있는 문제는 뒤로 미루고 같은 주제가 되도록 겹치지 않게 한다.

**E182 · 시간** — 끝나는 시각을 저장해 앱을 닫아도 같은 시각에 끝난다. 멈추면 남은 시간을 저장하고 문제를 가린다. 시간이 끝나면 저절로 제출한다.

**E183 · 채점과 결과** — 제출한 코드를 거두어 문제마다 저장하며 채점한다. 맞힌 문제, 통과한 테스트, 틀린 까닭과 약한 분야를 보여 준다.

**E184 · 저장과 백업** — 작업 세션에 한 항목을 더했다. 백업에는 끝난 시험만 넣고, 복원해도 치르던 시험을 끊지 않는다.

**검증** — [exam](../tests/exam.test.ts) 12건, [exam-ui](../tests/exam-ui.test.ts) 7건을 더해 110개 파일 5,379건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit의 오프라인 시험, 63단계로부터의 업데이트를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 작업 세션에 모의시험 기록 한 항목을 더했고, 이 항목이 없는 이전 백업도 그대로 읽는다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 82단계 나만의 문제 만들기다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 64~81단계 배포

**배포** — 사용자 요청으로 64~81단계를 [7084441](https://github.com/kgb2089/code-studio/commit/7084441f982748801a5a78d2bede5d5727ca1ce7) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage81.zip과 같다. GitHub Actions의 build와 deploy가 모두 성공했다.

**확인** — 공개 주소에서 새 화면이 나오는 것과 학습 모드의 **모의시험**, **효율 분석**이 열리는 것을 확인했다. 실제 iPad에서는 확인하지 않았다. 배포한 저장소의 문서에는 64~81단계가 배포 전으로 적혀 있다. 이 문서부터 바로잡았다.

## 2026-12-27 · 4차 개발 82단계 나만의 문제 만들기

**기준** · CodeStudio-Stage81.zip 440개 파일에서 시작했다. SHA-256은 `06bf682d88f553dba56bbea10fa4fa6a85205197834d6f2828abdca48b89f983`이다. 4차 개발의 세 번째 단계다.

**E185 · 만들기와 고치기** — 문제의 모든 칸을 한 화면에서 적는다. 빠졌거나 어긋난 곳은 칸 아래에 알리고 첫 번째 칸으로 옮긴다. 쓰는 동안 저절로 저장한다.

**E186 · 풀이로 확인** — 적어 둔 풀이를 모든 테스트에 돌려 기대 출력과 견주고 비운 출력을 채운다. 실행하는 동안 내용을 고치면 결과를 쓰지 않는다.

**E187 · 문제 파일** — 문제를 JSON 하나로 내보낸다. 받은 파일은 문제마다 검사하고, 고른 문제에 새 번호를 붙여 더한다.

**E188 · 채점과 백업** — 내 문제를 문제은행의 형식으로 바꾸어 기존 풀이 파일과 채점을 그대로 쓴다. 작업 세션에 한 항목을 더하고 전체 백업에 넣었다.

**검증** — [own-problems](../tests/own-problems.test.ts) 16건, [own-problems-ui](../tests/own-problems-ui.test.ts) 6건을 더해 112개 파일 5,401건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit의 오프라인 문제 만들기와 채점, 81단계로부터의 업데이트를 확인했다. 64~81단계가 배포 전으로 적혀 있던 문서를 바로잡았다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 작업 세션에 내 문제 한 항목을 더했고, 이 항목이 없는 이전 백업도 그대로 읽는다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 83단계 Python 패키지 관리다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 4차 개발 83단계 Python 패키지 관리

**기준** · CodeStudio-Stage82.zip 448개 파일에서 시작했다. SHA-256은 `1613541f93fcd9509f490954507ce4040f4ff37812fba8bfdfbb6cbcc83cfd03`이다. 4차 개발의 네 번째 단계다.

**E189 · 목록** — 엔진과 같은 버전의 공식 패키지에서 학습에 쓸 11개를 고르고 용량, 예제와 라이선스를 붙였다. 목록을 다시 만드는 명령이 모든 예제를 실행해 확인한다.

**E190 · 받기와 지우기** — 크기와 해시를 확인해 저장하고 이어서 받는다. 지울 때는 함께 쓸 수 없게 되는 패키지를 먼저 알린다.

**E191 · 실행과 추적** — import를 살펴 필요한 것만 불러온다. 배열의 값과 표의 크기를 추적에 보여 준다. 오류 해설에서 바로 받을 수 있다.

**E192 · 그림** — `plt.show()`의 그림을 결과에 보여 주고 PNG로 저장한다. 나눔고딕을 함께 받아 한글을 보인다.

**검증** — [packages](../tests/packages.test.ts) 13건, [packages-ui](../tests/packages-ui.test.ts) 4건을 더해 114개 파일 5,418건이 통과했다. 빌드와 모의 오프라인 검사, 공식 배포본의 실제 패키지로 Chrome과 WebKit의 실행, 82단계로부터의 업데이트를 확인했다. 공개 주소에서 jsDelivr로 받는 것은 배포한 뒤에 확인한다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 기존 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 받은 패키지는 새 Cache API 저장소에만 두고 작업 세션과 백업에 넣지 않는다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 84단계 프로젝트 변경 이력과 버전 비교다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 4차 개발 84단계 프로젝트 변경 이력과 버전 비교

**기준** · CodeStudio-Stage83.zip 460개 파일에서 시작했다. SHA-256은 `74a0e7a3cbf7a8de9db4a3b10d953c82c51416ae61227a630fdd538586076dea`이다. 4차 개발의 다섯 번째 단계다.

**E193 · 저절로 남기기** — 파일 목록이 바뀌면 바뀌기 전의 모습을 남긴다. 처음 편집할 때, 10분마다, 지우기와 되돌리기 직전이다.

**E194 · 보관** — 같은 내용은 한 번만 담고 기간, 개수와 용량에 따라 정리한다. 이름을 붙인 버전은 정리하지 않는다. 이름이 붙은 버전을 이름 없이 다시 남길 때 이름이 지워지던 것을 새 테스트로 찾아 고쳤다.

**E195 · 견주기** — 새 파일, 지운 파일, 고친 파일과 옮긴 파일을 구분하고 달라진 줄을 보여 준다. 이전 코드를 실행 비교에 바로 쓴다.

**E196 · 되돌리기** — 지금 모습을 먼저 남기고 파일 하나를 되돌린다. 지운 파일은 폴더까지 만들고, 버전 전체는 새 프로젝트로 연다.

**검증** — [history](../tests/history.test.ts) 12건, [history-ui](../tests/history-ui.test.ts) 5건을 더해 116개 파일 5,435건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit의 오프라인 확인, 83단계로부터의 업데이트를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 기존 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. IndexedDB의 meta에 프로젝트별 변경 이력을 더했고 백업에는 넣지 않는다. 파일별 복구 지점의 규칙은 그대로다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 85단계 개인 교재 만들기다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 82~84단계 배포

**배포** — 사용자 요청으로 82~84단계를 [175bab2](https://github.com/kgb2089/code-studio/commit/175bab2c9065440d9975c0e94f8769ad4954b358) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage84.zip과 같다. GitHub Actions의 build와 deploy가 모두 성공했다.

**확인** — 공개 앱의 패키지 관리에서 Matplotlib과 딸린 파일 14.6MB를 jsDelivr에서 받았다. 예제를 실행해 한글 제목이 있는 그림을 확인했다. 83단계에서 배포 뒤로 미룬 확인이 끝났다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-27 · 4차 개발 85단계 개인 교재 만들기

**기준** · CodeStudio-Stage84.zip 467개 파일에서 시작했다. SHA-256은 `d6f8b921234b579fc5f7b3f49c98d7360f26756b2c9f4efdc9596786494446ea`이다. 4차 개발의 여섯 번째 단계다.

**E197 · 교재** — 글, 코드, 장면과 그림의 조각을 모으고 순서를 바꾼다. 쓰는 동안 저절로 저장한다.

**E198 · 담기** — 실행한 그때의 코드와 결과, 지금 보는 추적 단계를 담는다. 실행한 뒤에 코드를 고쳐도 실행했던 코드가 담긴다.

**E199 · 내보내기** — 그림까지 든 HTML 하나로 만든다. 같은 파일을 다시 받아 고칠 수 있다.

**E200 · 저장과 백업** — 교재마다 따로 저장하고 전체 백업에 넣는다. 복원하면 바꾸기 전의 교재를 복원 전 사본에 남긴다.

**검증** — [textbook](../tests/textbook.test.ts) 12건, [textbook-ui](../tests/textbook-ui.test.ts) 5건을 더해 118개 파일 5,452건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit의 오프라인 확인, 내보낸 파일의 화면과 인쇄, 84단계로부터의 업데이트를 확인했다. 82~84단계가 배포 전으로 적혀 있던 문서를 바로잡았다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 기존 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. IndexedDB의 meta에 교재를 더했고 v2 백업에 textbooks 한 항목으로 넣는다. 이 항목이 없는 이전 백업도 그대로 읽는다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 86단계 SQL 실습이다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 4차 개발 86단계 SQL 실습

**기준** · CodeStudio-Stage85.zip 477개 파일에서 시작했다. SHA-256은 `2dcbd9dd2fd6f3d29ecaaf23d715ea913b6087e45c7c49f20db1cafc168a8b0c`이다. 4차 개발의 일곱 번째 단계다.

**E201 · 실행** — Python 엔진에 든 SQLite로 여러 문장을 실행한다. 새로 받는 파일은 없다.

**E202 · 과정 보기** — 조인의 짝, 고른 행과 묶음을 단계마다 표로 보여 준다.

**E203 · 배우기** — 10개 주제의 설명과 100문제를 더하고 두 가지 자료로 채점한다.

**E204 · 실습 자료** — 바꾼 상태를 SQL 글로 저장하고 되돌린다. SQL 파일을 받고 내보낸다.

**E205 · 백업** — 실습 자료와 문제 기록을 전체 백업에 넣고, 복원하면 바꾸기 전의 것을 사본에 남긴다.

**검증** — [sql](../tests/sql.test.ts) 15건, [sql-ui](../tests/sql-ui.test.ts) 5건을 더해 120개 파일 5,472건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit의 오프라인 확인, 85단계로부터의 업데이트를 확인했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 기존 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 작업 세션에 선택 항목 sql을, IndexedDB의 meta에 SQL 실습 자료를 더했고 v2 백업에 databases 한 항목으로 넣는다. 이 항목이 없는 이전 백업도 그대로 읽는다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 87단계 Apple Pencil 필기다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 4차 개발 87단계 Apple Pencil 필기

**기준** · CodeStudio-Stage86.zip 496개 파일에서 시작했다. SHA-256은 `2a2a0acfc3872206a85439e2632d4fa64c662ffc4f95fdd5002b749e3279307e`이다. 4차 개발의 여덟 번째 단계다.

**E206 · 필기** — 획을 좌표로 저장하고, 획마다 지우고 되돌린다.

**E207 · 펜과 손가락** — 펜은 쓰고 손가락은 화면을 넘긴다. 손가락 쓰기는 따로 켠다.

**E208 · 코드** — 편집기의 코드를 교재에 담아 바로 필기한다. 원래 파일은 바꾸지 않는다.

**E209 · 학습 화면** — 설명과 예제 코드, 28개 주제의 단계를 담아 필기한다.

**E210 · 옮기기** — 필기를 전체 백업, HTML 내보내기와 인쇄에 넣는다.

**검증** — [ink](../tests/ink.test.ts) 11건, [ink-ui](../tests/ink-ui.test.ts) 5건을 더해 122개 파일 5,488건이 통과했다. 빌드와 모의 오프라인 검사, Chrome의 펜·터치 입력, WebKit의 오프라인 확인, 내보낸 파일의 화면과 인쇄, 86단계로부터의 업데이트를 확인했다. 실제 Apple Pencil은 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 필기는 교재의 조각에 선택 항목 ink로 더했고, 이 항목이 없는 이전 교재와 백업도 그대로 읽는다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 88단계 통합 검증과 안정화다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 85~87단계 배포

**배포** — 사용자 요청으로 85~87단계를 [e1ad3d6](https://github.com/kgb2089/code-studio/commit/e1ad3d69450fc649810e51884d1e85705766e7e3) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage87.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 84단계를 쓰던 브라우저로 공개 주소를 열어 이전 파일이 남은 것을 보았다. SQL 질의의 결과와, 코드를 교재에 담아 쓴 필기가 다시 연 뒤에도 남은 것을 확인했다. 폭 600에서 필기 종이 아래에 필요 없는 가로 스크롤 막대가 보이는 결함을 찾아 88단계에서 고치기로 했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-27 · 4차 개발 88단계 통합 검증과 안정화

**기준** · CodeStudio-Stage87.zip 501개 파일에서 시작했다. SHA-256은 `3576d7576be0224292df4da964bc96ad8d77a8d85fe371f1d42826e29bc1b289`이다. 4차 개발의 마지막 단계다.

**E211 · 결함** — 줄인 종이가 원래 폭만큼 자리를 차지해 옆으로 밀렸다. 줄인 크기의 틀로 감쌌다.

**E212 · 업데이트** — 배포했던 여덟 버전에서 편집한 자료를 업데이트 앞뒤로 견주었다.

**E213 · 백업** — 이전 버전에서 내려받은 백업을 회귀 검사로 남겼다.

**E214 · 오프라인과 반복** — 모든 화면을 오프라인에서 열고, 두 언어를 150번 이어서 실행했다.

**E215 · iPad** — 실제 기기에서만 볼 수 있는 13가지를 확인표로 모았다.

**검증** — [compat](../tests/compat.test.ts) 13건, [ink-fit](../tests/ink-fit.test.ts) 5건을 더해 124개 파일 5,506건이 통과했다. 빌드와 모의 오프라인 검사, 배포했던 여덟 버전으로부터의 업데이트와 복원, 오프라인 전체 화면, 반복 실행을 확인했다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 iPad 확인 결과 반영과 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 88단계 배포

**배포** — 사용자 요청으로 88단계를 [03e58ab](https://github.com/kgb2089/code-studio/commit/03e58ab563d65e0864851f41b260eccf86c32487) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage88.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 87단계를 쓰던 브라우저로 공개 주소를 열어 이전 파일과 필기가 남은 것을 보았다. 폭 600에서 필기 종이 아래의 스크롤 막대가 사라졌다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-27 · 5차 개발 89단계 백업 합치기

**기준** · CodeStudio-Stage88.zip 510개 파일에서 시작했다. SHA-256은 `a70d39cdeb74302c48a1f31ab88126637cfed878d3ea6d4ae20a075ecf9eea30`이다. 사용자가 장기 후보에서 고른 단계다.

**E216 · 파일** — 경로로 짝을 찾고, 이름이나 자리를 옮긴 파일은 번호로 찾는다. 다르면 고르게 하고, 이름이 겹치면 번호를 붙인다. Mac에서 가져온 파일처럼 한글 자모가 풀린 이름도 같은 이름으로 본다.

**E217 · 기록** — 두 번 합쳐도 같은 결과가 나오는 규칙만 썼다.

**E218 · 내 문제와 자료** — 두 기기가 같은 번호를 다른 문제에 쓸 수 있어 새 번호를 붙이고, 풀이 파일의 이름을 함께 바꾼다.

**E219 · 화면** — 다른 것, 새로 들어오는 것과 모으는 기록을 나누어 보여 준다.

**E220 · 되돌리기** — 합치기 전의 작업을 복원 전 사본과 변경 이력에 남긴다. 사본에 빈 교재가 적히지 않던 문제를 찾아 고쳤다.

**검증** — [merge](../tests/merge.test.ts) 19건, [merge-ui](../tests/merge-ui.test.ts) 5건을 더해 126개 파일 5,530건이 통과했다. 빌드와 모의 오프라인 검사, 두 브라우저를 두 기기처럼 써서 서로 합치기, 되돌리기, WebKit 확인을 마쳤다. 실제 iPad와 Mac 사이에서는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 iPad 확인 결과 반영과 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-27 · 89단계 배포

**배포** — 사용자 요청으로 89단계를 [a80cf72](https://github.com/kgb2089/code-studio/commit/a80cf721ec0044522a01d722cb6181bf0a860aaa) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage89.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 이전 버전을 쓰던 브라우저로 공개 주소를 열어 이전 파일이 남은 것과 새 빌드로 바뀐 것을 보았다. 그 브라우저에는 백업 파일을 넣을 수 없어 공개 주소에서 직접 합쳐 보지는 않았다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-27 · 5차 개발 90단계 화면 설명 보기

**기준** · CodeStudio-Stage89.zip 518개 파일에서 시작했다. SHA-256은 `2d99166736fa655a2f2c09811b77a63bea86b4d1bb3eeb0d45e49ce4ef0ba775`이다. 사용자가 앱 안에 설명을 넣어 달라고 했고, 시안 세 가지 가운데 번호로 보기를 골랐다.

**E221 · 설명** — 단추마다 하는 일과 쓰는 때를 짧게 적었다.

**E222 · 자리** — 실제 단추를 재어 번호를 붙인다. 선이 제목이나 다른 단추를 지나가던 곳은 단추에 바로 붙이도록 고쳤다.

**E223 · 동작** — 접힌 목록과 패널을 펴고, 보이지 않는 단추는 끌어올린다. 단추 자리를 바로 눌러도 설명한다.

**E224 · 화면 크기** — 단추가 하나 늘어 폭 320에서 위쪽이 세 줄이 되던 것을 두 줄로 되돌렸다.

**검증** — [help](../tests/help.test.ts) 10건, [help-ui](../tests/help-ui.test.ts) 6건을 더해 128개 파일 5,546건이 통과했다. 빌드와 모의 오프라인 검사, 여섯 화면 크기, 89단계에서 업데이트, WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 iPad 확인 결과 반영과 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-28 · 5차 개발 91단계 창 안쪽 설명

**기준** · CodeStudio-Stage90.zip 525개 파일에서 시작했다. SHA-256은 `b5ce6eb31b0308a364cfca23dd268039b7ac63497d27dbe25527d726a5080b33`이다. 사용자가 90단계에 빠진 설명을 모두 넣은 뒤 배포할지 정하겠다고 했다.

**E225 · 설명** — 창 13개를 화면별로 살펴 하는 일과 쓰는 때를 적었다.

**E226 · 단추** — 머리말의 닫기 단추 왼쪽에 물음표를 두었다.

**E227 · 분리** — 설명을 창 밖에 그려 누른 것이 창으로 올라가지 않게 했다. Safari에서 닫은 뒤 초점이 사라지던 것을 고쳤다.

**E228 · 빠진 칸** — 결과 탭, 중단점, 심화 실습, 효율 분석과 문법 문제를 채웠다.

**E229 · 확인** — 접힌 표를 설명하던 문제를 찾아 고쳤다.

**검증** — [help-windows](../tests/help-windows.test.ts) 16건, [help-windows-ui](../tests/help-windows-ui.test.ts) 5건을 더해 130개 파일 5,567건이 통과했다. 빌드와 모의 오프라인 검사, 여섯 화면 크기, 90단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 iPad 확인 결과 반영과 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-28 · 90~91단계 배포

**배포** — 사용자 요청으로 90~91단계를 [6836b9f](https://github.com/kgb2089/code-studio/commit/6836b9f380bbbffa07511ed387f3ee5819dcf12a) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage91.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 이전 버전을 쓰던 브라우저로 공개 주소를 열어 이전 파일이 남은 것과 본 화면, SQL 실습 창의 설명을 보았다. 다른 창은 공개 주소에서 다시 열지 않았다. 실제 iPad에서는 확인하지 않았다.

**계획** — 사용자가 장기 후보에서 여섯 가지를 골라 92~99단계로 나누었다.

## 2026-12-28 · 5차 개발 92단계 오늘의 복습

**기준** · CodeStudio-Stage91.zip 530개 파일에서 시작했다. SHA-256은 `9e20730a51c1d4001f87b88b21c023f1a8de3c5a6a13cd14d5b3e2f0e2549f7f`이다. 사용자가 92~99단계의 첫 묶음을 진행하기로 했다.

**E230 · 모으기** — 문법, SQL, 오답 노트와 시험 결과에서 아직 틀린 문제를 찾는다. 여러 시험에 나온 문제는 나중 결과를 따른다.

**E231 · 규칙** — 갈래마다 쉬는 날을 정하고 하루 몫을 고정했다.

**E232 · 결과 받기** — 문법, SQL, 예측 실습, 시험과 채점이 결과를 알리게 했다.

**E233 · 창** — 원래 문제 화면을 창 안에서 쓰고, 코드는 날짜가 붙은 새 파일에 쓰게 했다. 나중에 풀기를 누르면 두 문제만 오가던 것을 고쳤다.

**E234 · 저장** — 세션에 `review`를 더했다. 처음 답하거나 하루 몫을 바꿀 때 생긴다.

**E235 · 확인** — 실제 엔진으로 채점하고 다시 여는 것까지 보았다.

**검증** — [today](../tests/today.test.ts) 19건, [today-storage](../tests/today-storage.test.ts) 5건, [today-ui](../tests/today-ui.test.ts) 6건을 더해 133개 파일 5,598건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 91단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 93단계 코드 읽기 시험이다. iPad 실기기 검증은 남아 있다.

## 2026-12-28 · 5차 개발 93단계 코드 읽기 시험

**기준** · CodeStudio-Stage92.zip 539개 파일에서 시작했다. SHA-256은 `313371910601a416c4f62c355c15e434e763138f99bfec31f71063393b491d73`이다. 사용자가 93~94단계를 묶어 진행하기로 했다.

**E236 · 기록** — 시간, 답과 결과를 세션의 `readings`에 담는다.

**E237 · 문제** — 처음 보는 문제를 먼저 쓰고 주제, 유형과 언어를 고루 섞는다. 다른 답으로 채운 빈칸만 실행한다.

**E238 · 화면** — 문법의 문제 화면을 시험지와 해설에 함께 쓴다. 답 칸의 높이로 출력의 줄 수가 드러나던 것을 고쳤다.

**E239 · 연결** — 결과를 문법 기록과 복습에 적고, 시험 문제를 다른 화면에서 가린다.

**E240 · 확인** — 두 브라우저에서 끝까지 풀었다.

**검증** — [reading](../tests/reading.test.ts) 16건, [reading-ui](../tests/reading-ui.test.ts) 7건을 더해 135개 파일 5,622건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 92단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 94단계 내 문제로 모의시험이다. iPad 실기기 검증은 남아 있다.

## 2026-12-28 · 5차 개발 94단계 내 문제로 모의시험

**기준** · CodeStudio-Stage93.zip 547개 파일에서 시작했다. SHA-256은 `85ca67fa708e4bc2fb182d1080bdcfcdaff787784c6e02f802f4aee32b752aa8`이다. 사용자가 93~94단계를 묶어 진행하기로 했다.

**E241 · 기록** — 채점할 때 내 문제의 이름, 만든 시각과 주제를 결과에 적는다.

**E242 · 고르기** — 범위에 내 문제를 더하고, 직접 고르기에서 문제은행 문제와 섞는다.

**E243 · 잠금과 지운 문제** — 시험 중에는 내 문제 창의 풀이와 고치기를 닫는다. 없어진 문제는 빈자리로 채점한다.

**E244 · 합치기** — 번호가 바뀐 문제의 시험 결과와 복습 기록이 이 기기의 다른 문제를 가리키던 것을 고쳤다.

**E245 · 확인** — 두 브라우저에서 만들기부터 채점까지 확인했다.

**검증** — [own-exam](../tests/own-exam.test.ts) 7건, [own-exam-ui](../tests/own-exam-ui.test.ts) 4건을 더해 137개 파일 5,633건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 93단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 95단계 사용법 찾아보기다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 95단계 사용법 찾아보기

**기준** · CodeStudio-Stage94.zip 549개 파일에서 시작했다. SHA-256은 `186950450741a842c3645c471c1b281a51a6fe978ce6240a69134e6c7c49bfb2`이다. 사용자가 95~96단계를 묶어 진행하기로 했다.

**E246 · 위치** — 단추마다 어디에 있고 언제 나오는지 정리했다.

**E247 · 순서** — 자주 하는 일 30가지를 두세 단계로 적었다.

**E248 · 찾기** — 조사와 묻는 말을 떼고 비슷한 말까지 견준다. 한글을 쓰는 중에 낱자가 남아도 결과가 사라지지 않는다.

**E249 · 가기** — 접힌 목록, 탭과 창을 열고 그 단추를 가리킨다.

**E250 · 확인** — 모든 결과를 눌러 도착하는 곳을 확인했다.

**검증** — [find](../tests/find.test.ts) 39건, [find-ui](../tests/find-ui.test.ts) 7건을 더해 139개 파일 5,679건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 94단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 96단계 따라 하기 안내다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 96단계 따라 하기 안내

**기준** · CodeStudio-Stage95.zip 554개 파일에서 시작했다. SHA-256은 `7f312315c7ca876ba28f5cc1200e73f7d591dec2abc12c9810e9b98d88aaf23d`이다. 사용자가 95~96단계를 묶어 진행하기로 했다.

**E251 · 순서** — 네 가지를 6~9단계로 적고, 실제 실행 결과로 넘어가게 했다.

**E252 · 연습 프로젝트** — 하던 파일, 열린 탭, 언어와 화면 배치를 기억했다가 되돌린다.

**E253 · 가리키기** — 화면을 막지 않고 테두리와 설명을 놓는다.

**E254 · 막혔을 때** — 건너뛰기, 이전, 그만하기와 코드 되돌리기를 두었다.

**E255 · 확인** — 두 브라우저에서 눌러 보고, 카드가 넷째 줄을 가리던 단계를 둘로 나누었다.

**검증** — [tour](../tests/tour.test.ts) 7건, [tour-ui](../tests/tour-ui.test.ts) 5건을 더해 141개 파일 5,691건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 95단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 97단계 JavaScript 실행이다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 97단계 JavaScript 실행

**기준** · CodeStudio-Stage96.zip 559개 파일에서 시작했다. SHA-256은 `b5179886259f72a9cea57ce94d3659a3dd5950c8b9b20aac7efb04b1c5ac3d83`이다. 사용자가 97~99단계를 묶어 진행하기로 했다.

**E256 · 언어** — 확장자와 이름을 한곳에 모으고, 두 언어만 가정한 코드를 정리했다.

**E257 · 실행기** — 출력 모양, 모듈, 타이머와 입력을 Node.js에 맞추고 실제 `node`와 견주었다.

**E258 · 차단** — 받은 코드가 앱의 저장소를 읽거나 밖으로 보내지 못하게 했다.

**E259 · 오류와 편집** — 두 브라우저의 원문을 함께 알아보는 해설 22가지, 백틱을 지키는 코드 정리와 편집기 문법을 더했다.

**E260 · 확인** — WebKit에서 오류의 줄이 나오도록 코드를 불러오는 방법을 바꾸었다.

**검증** — [js-inspect](../tests/js-inspect.test.ts) 3건, [js-runner](../tests/js-runner.test.ts) 41건, [js-app](../tests/js-app.test.ts) 15건을 더해 144개 파일 5,750건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 96단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 98단계 JavaScript 실행 추적이다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 98단계 JavaScript 실행 추적

**기준** · CodeStudio-Stage97.zip 572개 파일에서 시작했다. SHA-256은 `8c1c30f3c19495e476047ee22c5e63440b4fc9df56ef73457590723820d7ae24`이다. 사용자가 97~99단계를 묶어 진행하기로 했다.

**E261 · 끼워 넣기** — 줄 수를 바꾸지 않고 문장, 반복문의 머리와 함수의 처음과 끝에 표시를 넣는다.

**E262 · 기록** — Python 추적과 같은 모양으로 값, 호출과 예외를 남긴다.

**E263 · 중단점** — `===`, `&&`, `.length`와 `in`을 쓰는 조건을 더하고, 다른 언어의 말은 고쳐 쓰도록 알려 준다.

**E264 · 화면** — 배열과 객체의 이름, 연결 리스트, 트리, 그래프, 메모리, 관찰, 검색과 비교를 세 언어로 넓혔다.

**E265 · 확인** — 실제 라이브러리와 두 브라우저에서 확인하고, 변수 이름이 가려지던 결함과 중단점이 켜지지 않던 결함을 고쳤다.

**검증** — [js-trace](../tests/js-trace.test.ts) 48건, [js-trace-view](../tests/js-trace-view.test.ts) 10건을 더해 146개 파일 5,808건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 97단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 99단계 JavaScript로 문제 풀기다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 99단계 JavaScript로 문제 풀기

**기준** · CodeStudio-Stage98.zip 581개 파일에서 시작했다. SHA-256은 `3c8921c0c0eb8825777ba01c443f14da565a0c6819f1f838957c5847f2a64a1f`이다. 사용자가 97~99단계를 묶어 진행하기로 했다.

**E266 · 언어** — 문제, 시험, 내 문제와 복습이 세 언어를 쓰도록 넓히고 파일 이름과 기록을 읽는 규칙을 고쳤다.

**E267 · 시작 코드** — 입력 모양 하나에서 세 언어의 읽는 코드를 만든다.

**E268 · 풀이** — 280문제의 JavaScript 풀이를 쓰고 실제로 채점했다.

**E269 · 설명** — 입력과 출력 규칙, 풀이에 쓴 문법에서 고르는 주의할 점을 더했다.

**E270 · 확인** — 채점, 시험과 내 문제를 두 브라우저에서 확인했다.

**검증** — [js-problems](../tests/js-problems.test.ts) 34건, [js-problems-ui](../tests/js-problems-ui.test.ts) 3건을 더해 148개 파일 5,845건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 98단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 iPad 확인 결과 반영과 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 92~99단계 배포와 100~106단계 계획

**배포** — 사용자 요청으로 92~99단계를 [0668c75](https://github.com/kgb2089/code-studio/commit/0668c75aa6a2c2568abf04e56a87d6655a9cafe1) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage99.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 CS-101을 JavaScript로 풀어 예시와 숨겨진 테스트 7건을 채점했다. 다른 화면은 공개 주소에서 다시 열지 않았다. 실제 iPad에서는 확인하지 않았다.

**계획** — 사용자가 문제를 더 다양하게 풀 방법과 CS 이론을 물었다. 틀린 풀이 고치기, AI 문제 받기, CS 이론 네 과목과 손으로 추적하기를 100~106단계로 나누었다. 이론은 시안을 먼저 보였고, 과목은 나중에 더할 수 있게 하기로 했다.

## 2026-12-29 · 5차 개발 100단계 틀린 풀이 고치기

**기준** · CodeStudio-Stage99.zip 584개 파일에서 시작했다. SHA-256은 `618c6dbb1d7b3ebf1a5f2af00c475da4c6939cb9a84b00ac57b8c575a1503a92`이다. 사용자가 100~101단계를 묶어 진행하기로 했다.

**E271 · 자료** — 주제마다 문제 둘을 골라 예시 풀이의 한 곳을 바꾸고 까닭 셋, 힌트와 설명을 썼다.

**E272 · 실행** — 세 언어로 실행했다. 숨겨진 테스트에서 드러나지 않던 CS-304와 AL-1005는 다른 문제로 바꾸었다.

**E273 · 화면** — 목록 창과 테스트 케이스 탭의 세 단계 안내를 만들었다.

**E274 · 기록** — 세션에 `fixes`를 더하고 백업과 합치기에 넣었다. 고치는 파일의 채점이 복습과 모의시험의 작성 표시에 섞이지 않게 했다.

**E275 · 확인** — 두 브라우저에서 처음부터 끝까지 고쳤다.

**검증** — [fix-exercises](../tests/fix-exercises.test.ts) 61건, [fix-records](../tests/fix-records.test.ts) 5건, [fix-ui](../tests/fix-ui.test.ts) 4건을 더해 151개 파일 5,916건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 99단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 101단계 AI 문제 받기다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 101단계 AI 문제 받기

**기준** · CodeStudio-Stage100.zip 594개 파일에서 시작했다. SHA-256은 `15641824084ed2186a58ae61e50304ea91f5e3aef082c391bdcbb2daf81eae5b`이다. 사용자가 100~101단계를 묶어 진행하기로 했다.

**E276 · 요청문** — 고른 주제와 난이도, 언어, 겹치지 않게 할 제목과 답의 형식을 한 글로 만든다.

**E277 · 읽기** — 앞뒤의 말과 코드 블록을 건너뛰고, 줄바꿈, 둥근 따옴표와 끝의 쉼표를 고쳐 읽는다. 끊긴 답에서는 온전한 문제만 꺼낸다.

**E278 · 검사** — 두 풀이를 모든 입력으로 실행해 견주고 출력을 채운다.

**E279 · 화면** — 요청, 검사와 받기를 한 창에 담고 내 문제, 주제 설명과 이었다. 검사를 마치면 풀이가 보이지 않게 했다. 내 문제를 내보내거나 합칠 때 JavaScript 풀이가 빠지던 곳도 고쳤다.

**E280 · 확인** — 두 브라우저에서 받은 문제를 풀어 채점했다.

**검증** — [ask](../tests/ask.test.ts) 30건, [ask-ui](../tests/ask-ui.test.ts) 5건을 더해 153개 파일 5,952건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 100단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 AI의 답과 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 102단계 CS 이론 틀과 운영체제다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 102단계 CS 이론 틀과 운영체제

**기준** · CodeStudio-Stage101.zip 601개 파일에서 시작했다. SHA-256은 `175115f6e8437ff428171acc36457c0c03ccd37badbb43f227e64774552bff9e`이다. 사용자가 2묶음(102단계)을 진행하기로 했다. 먼저 보인 시안의 모양을 따랐다.

**E281 · 틀** — 과목 목록, 내용의 모양, 다섯 종류의 문제와 채점을 만들었다.

**E282 · 운영체제** — 6주제의 설명, 용어, 자주 하는 오해와 60문제를 썼다.

**E283 · 직접 해 보기** — 여섯 가지 계산과 그림을 만들고 다음 맞히기 화면에 이었다.

**E284 · 기록** — 세션에 `theory`를, 복습에 `cs` 갈래를 더하고 백업과 합치기에 넣었다.

**E285 · 숨기기** — 설정에서 끄면 단추, 이동 목록과 복습에서 빠진다. 이동 목록에 남아 있던 것을 검사에서 찾아 고쳤다.

**E286 · 확인** — 답을 따로 계산해 맞추고 두 브라우저에서 확인했다. 디스크 그림의 글자가 선에 가리고 C-SCAN의 끝이 잘리던 것을 고쳤다.

**검증** — [cs-content](../tests/cs-content.test.ts) 73건, [cs-engine](../tests/cs-engine.test.ts) 12건, [cs-ui](../tests/cs-ui.test.ts) 12건을 더해 156개 파일 6,050건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 101단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 103단계 컴퓨터 구조다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 103단계 컴퓨터 구조

**기준** · CodeStudio-Stage102.zip 628개 파일에서 시작했다. SHA-256은 `41e8fd03b18afa06ddbeffe784d3ab69680f53d34949ce8641321c6177c02ff0`이다. 사용자가 3묶음(103~105단계)을 진행하기로 했다.

**E287 · 과목** — 창에 과목 고르기를 더하고 실습을 과목마다 따로 불러오게 했다.

**E288 · 내용** — 6주제의 설명, 용어, 자주 하는 오해와 60문제를 썼다.

**E289 · 수와 회로** — 비트 누르기, 단정도 변환과 회로 네 가지를 만들었다.

**E290 · 실행** — 명령어 실행, 파이프라인과 캐시를 만들었다.

**E291 · 답 견주기** — 수는 값으로, IP 주소는 점까지, 빼기 기호는 세 가지를 같게 본다.

**E292 · 확인** — 답을 따로 계산해 맞추고 두 브라우저에서 확인했다. 캐시의 첫 예시는 세 방법의 결과가 모두 다르게 바꾸었다.

**검증** — [cs-arch](../tests/cs-arch.test.ts) 13건, [cs-subjects-ui](../tests/cs-subjects-ui.test.ts) 8건을 더해 158개 파일 6,131건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 102단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 104단계 네트워크다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 104단계 네트워크

**기준** · CodeStudio-Stage103.zip 644개 파일에서 시작했다. SHA-256은 `50c6cac3fb2d55af4deb008458f9b1df38e29158f76732b9d1bcd600bd37bd1a`이다. 사용자가 3묶음(103~105단계)을 진행하기로 했다.

**E293 · 내용** — 6주제의 설명, 용어, 자주 하는 오해와 60문제를 썼다.

**E294 · 주소** — 머리말 붙이기와 서브넷 구하기를 만들었다.

**E295 · 보내기** — TCP의 맺기, 잃음, 끊기와 혼잡 제어의 두 방식을 만들었다.

**E296 · 길 찾기** — 두 라우팅 방식과 이름 찾기부터 문서 받기까지를 만들었다.

**E297 · 공통 함수** — 고를 것을 겹치지 않게 만드는 함수를 한곳에 두었다.

**E298 · 확인** — 답을 따로 계산해 맞추고 두 브라우저에서 확인했다. TCP 그림이 iPad 가로 화면보다 커서 줄였다.

**검증** — [cs-net](../tests/cs-net.test.ts) 14건을 더해 159개 파일 6,211건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 103단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 105단계 데이터베이스다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 5차 개발 105단계 데이터베이스

**기준** · CodeStudio-Stage104.zip 658개 파일에서 시작했다. SHA-256은 `7328f864d1d7cc4b7b1f6e5f0591f7fb2e31d7fb7cd6aa333f53a80ce0b7d2ae`이다. 사용자가 3묶음(103~105단계)을 진행하기로 했다. 서술형은 먼저 보인 시안에 있던 것이다.

**E299 · 서술형** — 모범 답안과 기준으로 스스로 채점하는 문제 종류를 만들었다.

**E300 · 내용** — 6주제의 설명, 용어, 자주 하는 오해와 60문제를 썼다.

**E301 · 표** — 폐포와 키, 관계 대수의 줄 수를 만들었다.

**E302 · 정규화** — 세 가지 표에서 열을 골라 떼어 내게 했다.

**E303 · 여럿이 쓰기** — 장애 뒤의 회복, 선행 그래프와 잠금을 만들었다.

**E304 · 인덱스** — B-트리에 넣고 넘치면 나누게 했다.

**E305 · 확인** — 답을 따로 계산해 맞추고 두 브라우저에서 확인했다. 폭 320에서 과목 이름이 낱말 가운데에서 끊기던 것과 폭 390에서 REDO가 두 줄로 나뉘던 것을 고쳤다.

**검증** — [cs-data](../tests/cs-data.test.ts) 16건, [cs-essay-ui](../tests/cs-essay-ui.test.ts) 3건을 더해 161개 파일 6,296건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 104단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 106단계 손으로 추적하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-29 · 100~105단계 배포

**배포** — 사용자 요청으로 100~105단계를 [a6a37ea](https://github.com/kgb2089/code-studio/commit/a6a37eae5eb76e6699b5f572826ac415e1f1bec5) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage105.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 CS 이론의 네 과목이 열리고 전에 쓰던 파일이 그대로인 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-29 · 5차 개발 106단계 손으로 추적하기

**기준** · CodeStudio-Stage105.zip 673개 파일에서 시작했다. SHA-256은 `7dc3d1e8c572bd2991289bf70f61249416bd880dea451a74f9029cafda613b82`이다. 사용자가 106단계를 진행하기로 했다.

**E306 · 표** — 실행 기록에서 값이 바뀐 줄만 모았다. C에서 반복문의 처음 값이 빠지거나 마지막 변화가 다음 줄에 붙던 것을 바로잡았다.

**E307 · 채점** — 위에서부터 견주어 처음 틀린 줄과 칸을 알려 준다.

**E308 · 문제** — 6종류 30문제를 두 언어로 쓰고 정답 표를 실제 추적으로 만들었다.

**E309 · 화면** — 코드와 표를 나란히 두고 적고 있는 줄을 코드에서도 표시했다.

**E310 · 내 코드** — 화면을 바꾸지 않는 추적을 만들어 지금 파일로 연습하게 했다.

**E311 · 기록** — 세션에 `hands`를 더하고 하루 목표, 백업과 합치기에 넣었다. 창의 설명과 사용법 찾아보기에도 넣었다.

**E312 · 확인** — 다섯 화면 크기에서 모든 문제를 열었다. 폭 390에서 틀린 줄과 안내가 한 화면에 보이지 않던 것과, 옆으로 민 표의 첫 칸이 줄 번호에 가려지던 것을 고쳤다.

**검증** — [hand-exercises](../tests/hand-exercises.test.ts) 75건, [hand-records](../tests/hand-records.test.ts) 36건, [hand-ui](../tests/hand-ui.test.ts) 4건을 더해 164개 파일 6,412건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기, 105단계에서 업데이트와 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 임용 범위 확인과 107~113단계 계획

**자료** — 사용자가 평가원의 평가 요소 문서와 2002~2026학년도 시험지를 주었다. 평가 요소 112개를 앱과 견주고, 2018~2026학년도 시험지에서 교과내용학 144문항을 나누었다. 그 이전 시험지는 참고만 했다. 2012, 2013, 2015, 2027학년도 시험지는 없었다.

**결과** — CS 이론 네 과목(논리회로 포함)의 84개 가운데 앱에 충분한 것은 19개였다. ER 모델, 논리회로의 간소화와 순차회로, 데이터 링크가 비어 있었다. [범위표](developer/EXAM_SCOPE.md)

**계획** — 범위 밖의 내용을 숨기는 방법을 먼저 의논했으나, 빠질 것이 적어 숨기지 않고 표시하기로 했다. 107~113단계로 나누었다. 인공지능과 자료구조·알고리즘·C의 빈 곳은 후보로 두었다.

## 2026-12-30 · 5차 개발 107단계 임용 표시

**기준** · CodeStudio-Stage106.zip 685개 파일에서 시작했다. SHA-256은 `14835a8c2e9f18b2705fdc7154e69eef27115912355c992e894e15dfa3ff5344`이다. 사용자가 1묶음(107~108단계)을 진행하기로 했다.

**E313 · 자료** — 2018~2026학년도 시험지에서 주제마다 나온 학년도와 모양을 정리했다.

**E314 · 화면** — 이름 옆의 표시와 주제 맨 위의 안내를 만들었다. 기출만 보기는 두 목록에 넣었다.

**E315 · 도움말** — 화면 설명 네 개와 찾아보기 한 가지를 더했다.

**E316 · 확인** — 다섯 화면 크기에서 모든 주제를 열었다.

**검증** — [exam-scope](../tests/exam-scope.test.ts) 57건, [exam-scope-ui](../tests/exam-scope-ui.test.ts) 3건을 더해 166개 파일 6,472건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 108단계 세 과목의 서술형이다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 108단계 세 과목의 서술형

**기준** · CodeStudio-Stage107.zip 691개 파일에서 시작했다. SHA-256은 `66fde6f9a918aaebb435919f8a0d0376f73104c6524058ab149c9854457df803`이다. 1묶음의 두 번째 단계다.

**E317 · 서술형** — 18주제에 서술형을 하나씩 더했다.

**E318 · 설명** — 기출을 정리하며 찾은 빈 곳인 명령어 재배치와 TCP 플래그를 채웠다.

**E319 · 검사** — 모범 답안의 수를 계산기로 다시 구해 견주는 검사를 만들었다.

**E320 · 확인** — Chrome 다섯 크기와 WebKit에서 확인했다.

**검증** — [cs-essays](../tests/cs-essays.test.ts) 27건을 더해 167개 파일 6,517건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome, WebKit 업데이트와 오프라인 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 109단계 운영체제 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 106~108단계 배포

**배포** — 사용자 요청으로 106~108단계를 [62925a3](https://github.com/kgb2089/code-studio/commit/62925a322aa69c63edd3f805d19c8ab3cd1b3e3b) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage108.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 임용 표시, 손으로 추적하기 메뉴와 운영체제 주제의 11문제를 확인했다. 전에 쓰던 파일은 그대로였다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-30 · 5차 개발 109단계 운영체제 더하기

**기준** · CodeStudio-Stage108.zip 692개 파일에서 시작했다. SHA-256은 `17fbd79559532dbe10e61ca5cdea795865df90fb0648b0e7c1970bb5f88e4dfb`이다. 사용자가 2묶음(109단계)을 진행하기로 했다.

**E321 · 내용** — 평가 요소에서 비어 있던 운영체제의 네 묶음을 설명과 40문제로 채웠다.

**E322 · 실습** — 13가지 실습을 만들었다. 세마포어는 사용자가 실행할 쪽을 고른다.

**E323 · 임용 표시** — 넓은 주제에 모아 둔 기출을 새 주제로 옮겼다.

**E324 · 확인** — 다섯 화면 크기에서 넘치는 표를 고치고 WebKit에서 업데이트를 확인했다.

**검증** — [cs-os-more](../tests/cs-os-more.test.ts) 19건, [cs-os-more-ui](../tests/cs-os-more-ui.test.ts) 7건을 더해 169개 파일 6,587건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome, WebKit 업데이트와 오프라인 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 110단계 논리회로 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 110단계 논리회로 더하기

**기준** · CodeStudio-Stage109.zip 707개 파일에서 시작했다. SHA-256은 `79ffa6923548ea870076daeebb33d270a5fc64deb2338e98e9eb75b5091ea566`이다. 사용자가 3묶음(110~111단계)을 진행하기로 했다.

**E325 · 내용** — 평가 요소에서 비어 있던 논리회로의 세 묶음을 설명과 30문제로 채웠다.

**E326 · 실습** — 10가지 실습을 만들었다. 카르노 맵은 답이 하나인 함수만 낸다.

**E327 · 임용 표시** — 논리 회로 주제에 모아 둔 기출을 새 주제로 옮겼다.

**E328 · 확인** — 다섯 화면 크기에서 넘치는 표를 고쳤다.

**검증** — [cs-logic](../tests/cs-logic.test.ts) 15건, [cs-logic-ui](../tests/cs-logic-ui.test.ts) 6건을 더해 171개 파일 6,644건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 111단계 컴퓨터 구조 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 111단계 컴퓨터 구조 더하기

**기준** · CodeStudio-Stage110.zip 717개 파일에서 시작했다. SHA-256은 `ee2e844f19367db8ead25ab9175c183741d4b5e50ec05e7dd45043c258426371`이다. 사용자가 3묶음(110~111단계)을 진행하기로 했다.

**E329 · 내용** — 평가 요소에서 비어 있던 컴퓨터 구조의 세 묶음을 설명과 30문제로 채웠다.

**E330 · 실습** — 9가지 실습을 만들고, 시간표 그림을 운영체제 실습과 함께 쓰게 했다.

**E331 · 임용 표시** — 명령어 실행 주제에 모아 둔 기출을 새 주제로 옮겼다. 입출력 주제는 기출이 없어 범위로만 표시한다.

**E332 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [cs-machine](../tests/cs-machine.test.ts) 13건, [cs-machine-ui](../tests/cs-machine-ui.test.ts) 7건을 더해 173개 파일 6,700건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 112단계 네트워크 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 112단계 네트워크 더하기

**기준** · CodeStudio-Stage111.zip 727개 파일에서 시작했다. SHA-256은 `4a880ee20bc434358a71c0ab2d7bb9902d385978a60bf4d9205f32e3f8ed8119`이다. 사용자가 4묶음(112단계)을 진행하기로 했다.

**E333 · 내용** — 평가 요소에서 비어 있던 네트워크의 네 묶음을 설명과 40문제로 채웠다.

**E334 · 실습** — 13가지 실습을 만들었다. 긴 보기는 좁은 화면에서 한 줄에 하나씩 놓는다.

**E335 · 임용 표시** — IP와 서브넷 주제에 있던 두 기출을 옮기고, 자리가 없던 기출을 새 주제에 적었다.

**E336 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [cs-net-more](../tests/cs-net-more.test.ts) 18건, [cs-net-more-ui](../tests/cs-net-more-ui.test.ts) 9건을 더해 175개 파일 6,775건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 113단계 데이터베이스 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 113단계 데이터베이스 더하기

**기준** · CodeStudio-Stage112.zip 738개 파일에서 시작했다. SHA-256은 `db073abca82685381d666e610033356487b71584bcda98fab3f6925fde5dd4d4`이다. 사용자가 다음 묶음(113단계)을 진행하기로 했다.

**E337 · 내용** — 평가 요소에서 비어 있던 데이터베이스의 두 묶음을 설명과 20문제로 채웠다.

**E338 · 실습** — 7가지 실습을 만들고, 해 볼 것을 고르는 단추를 네트워크와 함께 쓰게 했다.

**E339 · 답 확인** — 질의와 참조 동작의 답을 앱의 SQLite로 실행해 견주었다.

**E340 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다. 107~113단계의 계획을 마쳤다.

**검증** — [cs-design](../tests/cs-design.test.ts) 10건, [cs-design-ui](../tests/cs-design-ui.test.ts) 5건을 더해 177개 파일 6,814건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 114단계 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 109~113단계 배포

**배포** — 사용자 요청으로 109~113단계를 [2951887](https://github.com/kgb2089/code-studio/commit/29518870bce4c050e344af9c65b103ded2de03d5) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage113.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 업데이트 뒤 이전 파일이 남은 것, 네 과목의 주제 목록과 ER 모델과 설계의 설명, 실습 화면을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-30 · 5차 개발 114단계 왼쪽 목록에 세 분야

**기준** · CodeStudio-Stage113.zip 745개 파일에서 시작했다. SHA-256은 `07c6c213bf1a1cacf4881ebc87ee652f919df379f2a3abcd6529196684d39a4d`이다. 왼쪽 목록에 CS 이론이 없다는 사용자의 의견에서 시작했다.

**E341 · 목록** — 왼쪽의 학습 목록에 문법과 CS 이론을 넣고 세 분야를 한 번에 찾게 했다.

**E342 · 열기** — 주제를 누르면 오른쪽 학습 화면이나 CS 이론 창에서 그 주제가 열린다. 오른쪽의 분야가 바뀌면 왼쪽도 따라간다.

**E343 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [sidebar-learning-ui](../tests/sidebar-learning-ui.test.ts) 5건을 더해 178개 파일 6,820건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 115단계 메뉴 정리다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 115단계 메뉴 정리

**기준** · CodeStudio-Stage114.zip 747개 파일에서 시작했다. SHA-256은 `fbf7ba21a17c0c0768b83e8cf9cbda8a999ea588644e05c137d4c6e1001ecf19`이다. 메뉴가 너무 많다는 사용자의 의견에 시안 세 가지를 만들었고, 사용자가 A안을 골랐다.

**E344 · 묶음** — 7가지 기능이 두 곳 넘게 있던 것을 확인하고, 기능마다 한 자리로 모았다.

**E345 · 이동** — 주제 안에서 옮겨 다니는 단추를 늘 보이게 하고 지금 보는 곳을 표시했다. 심화 실습과 효율 분석을 그림 아래로 옮겼다.

**E346 · 안내** — 화면 설명, 찾아보기의 순서와 학습 모드 둘러보기를 새 자리에 맞췄다.

**E347 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [study-hub-ui](../tests/study-hub-ui.test.ts) 18건을 더해 179개 파일 6,838건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 116단계 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 114~115단계 배포

**배포** — 사용자 요청으로 114~115단계를 [0418c57](https://github.com/kgb2089/code-studio/commit/0418c5790958f1ca09125696e3c32efeec2c7972) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage115.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 업데이트 뒤 이전 파일이 남은 것, 배우기, 문제 풀기, 기록의 세 묶음과 왼쪽 목록의 CS 이론을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-30 · 5차 개발 116단계 인공지능 탐색

**기준** · CodeStudio-Stage115.zip 751개 파일에서 시작했다. SHA-256은 `b4b81a4272b5c02c05b89233d37faf47ef701620ffa145994e637352cbd27cd1`이다. 임용에 해마다 나오는 인공지능이 앱에 없어 세 단계로 나누어 넣기로 했다.

**E348 · 설명** — 개요와 상태 공간, 기본 탐색, 휴리스틱 탐색, 게임 탐색을 기초부터 적었다.

**E349 · 문제** — 주제마다 10문제를 쓰고, 계산하는 답은 검사에서 다시 구해 맞추어 보았다.

**E350 · 실습** — 12가지를 만들었다. 화면을 보니 너비 우선의 큐가 꺼낼 차례로 놓여 답이 드러났다. 이름 차례의 열린 목록으로 바꾸었다.

**E351 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [cs-ai](../tests/cs-ai.test.ts) 13건, [cs-ai-ui](../tests/cs-ai-ui.test.ts) 5건을 더해 181개 파일 6,904건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 117단계 인공지능 논리와 추론이다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 117단계 인공지능 논리와 추론

**기준** · CodeStudio-Stage116.zip 762개 파일에서 시작했다. SHA-256은 `67c2414f67f5c9e60455fbf114eb59ebba28e17596f1ddac25845eb5e4050f51`이다. 사용자가 인공지능의 둘째 묶음을 이어서 진행해 달라고 했다.

**E352 · 설명** — 평가 요소를 다시 읽고 제약 조건 만족, 명제 논리와 규칙 추론, 술어 논리를 기초부터 적었다.

**E353 · 문제** — 30문제를 쓰고, 답은 검사에서 모든 경우를 넣어 보아 확인했다.

**E354 · 실습** — 10가지를 만들었다. 후건 긍정과 전건 부정의 오류를 논법과 섞어 묻는다.

**E355 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**바로잡음** — 116단계의 설계 기록과 임용 범위 문서에 인공지능이 평가 요소 문서에 따로 없다고 적은 것은 틀렸다. 개요, 탐색을 통한 문제해결, 논리적 에이전트, 응용 사례가 있다. 두 문서를 고쳤다.

**검증** — [cs-ai-logic](../tests/cs-ai-logic.test.ts) 12건, [cs-ai-logic-ui](../tests/cs-ai-logic-ui.test.ts) 5건을 더해 183개 파일 6,957건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 118단계 인공지능 기계학습이다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 118단계 인공지능 기계학습

**기준** · CodeStudio-Stage117.zip 771개 파일에서 시작했다. SHA-256은 `ab891c07ce6d3dfd5885e77055c7253f679f8de04b45f2f096a71467be6cf366`이다. 사용자가 118단계까지 이어서 하고 세 단계를 함께 배포해 달라고 했다.

**E356 · 설명** — 2024~2026학년도에 나온 분류와 회귀, 선형 모델, 퍼셉트론을 중심으로 기계학습을 기초부터 적었다.

**E357 · 문제** — 30문제를 쓰고 답은 검사에서 다시 구했다. C 코드가 든 문제는 컴파일해 출력도 확인했다.

**E358 · 실습** — 9가지를 만들었다. k-평균의 중심이 점의 이름을 가려, 속이 빈 마름모로 바꾸었다.

**E359 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [cs-ai-learn](../tests/cs-ai-learn.test.ts) 13건, [cs-ai-learn-ui](../tests/cs-ai-learn-ui.test.ts) 5건을 더해 185개 파일 7,011건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 학습 주제 28개와 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 119단계 다음 후보 고르기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 116~118단계 배포

**배포** — 사용자 요청으로 116~118단계를 [e4c99cd](https://github.com/kgb2089/code-studio/commit/e4c99cdf0068a2603e63f1158549deeb4caf4531) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage118.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 인공지능 10주제의 목록, 마지막 주제의 설명과 실습, 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-30 · 5차 개발 119단계 정렬 더하기

**기준** · CodeStudio-Stage118.zip 780개 파일에서 시작했다. SHA-256은 `150cd649a91e9699f8fcb38e49ac6a4a4b8b19eb603df7e70e67d4602a3c6006`이다. 사용자가 자료구조·알고리즘·C 보충을 119~122단계로 정하고 첫 단계의 진행을 요청했다.

**E360 · 설명과 그림** — 셸 정렬은 막대 그림을 그대로 쓰고, 기수 정렬은 통 그림을 새로 만들었다. 두 주제의 쉽게 배우기와 두 언어 코드를 적었다.

**E361 · 문제** — 20문제를 세 언어의 풀이와 함께 만들고, 지문을 그대로 옮긴 느린 계산과 견주었다. 처음 적은 숨겨진 답 여덟 곳이 실행 결과와 달라 손으로 다시 구해 바로잡았다. 예시만 맞는 틀린 풀이를 문제마다 하나씩 걸러 냈다.

**E362 · 연결** — 효율 분석, 임용 표시, 진도와 백업, 사용법의 주제 수를 맞추었다.

**E363 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [more-sorts](../tests/more-sorts.test.ts) 12건을 더해 186개 파일 7,175건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 120단계 그리디와 동적 계획법 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 120단계 그리디와 동적 계획법 더하기

**기준** · CodeStudio-Stage119.zip 787개 파일에서 시작했다. SHA-256은 `c5401fad7021ef98b37a1581de6acfbdbaa353a3f99f65b6c169ad98affc4534`이다. 사용자가 120단계의 진행을 요청했다. 배포는 122단계까지 마친 뒤 한꺼번에 한다.

**E364 · 설명과 그림** — 거쳐 가는 정점의 줄과 더하는 두 칸, 고친 칸을 다른 색으로 나누었다. 허프만은 합칠 때마다 나무를 횟수의 차례로 다시 놓는다.

**E365 · 문제** — 20문제를 세 언어의 풀이와 함께 만들고, 다른 방법으로 적은 느린 계산과 견주었다. 처음 적은 숨겨진 답 두 곳이 틀려 바로잡았고, 틀린 풀이를 걸러 내지 못한 두 문제는 작은 입력을 고쳤다.

**E366 · 연결** — 부분 배낭, 효율 분석, 임용 표시와 진도를 맞추었다. 부분 배낭의 값은 검사에서 다시 계산한다.

**E367 · 확인** — Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [more-designs](../tests/more-designs.test.ts) 12건을 더해 187개 파일 7,339건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 121단계 C 언어 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 121단계 C 언어 더하기

**기준** · CodeStudio-Stage120.zip 796개 파일에서 시작했다. SHA-256은 `cfd819fdea026c36a9b8e8e73d6034e1c4afa8d25d16e4e8af5ca5523b31e989`이다. 사용자가 121단계의 진행을 요청했다. 배포는 122단계까지 마친 뒤 한꺼번에 한다.

**E368 · 확인** — 텍스트와 이진 파일의 쓰기, 읽기, 이어 쓰기, 자리 옮기기와 지우기를 일반 실행과 실행 추적에서 돌려 모두 되는 것을 확인했다.

**E369 · 비트 연산자** — 2024학년도에 나온 위쪽 비트로 크기 나누기를 설명에 넣고, 마스크와 우선순위를 문제로 만들었다.

**E370 · 파일 입출력** — 평가 요소의 텍스트 파일과 이진 파일을 다룬다. 만든 파일이 실행 뒤에 사라진다는 것을 첫 설명에 적었다.

**E371 · 확인** — 다른 풀이와 흔한 오답을 실제로 실행해 가르는지 보고, Chrome과 WebKit에서 화면을 확인했다.

**검증** — [grammar-c-more](../tests/grammar-c-more.test.ts) 15건을 더해 188개 파일 7,360건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 122단계 범위 빈칸 채우기다. iPad 실기기 검증은 남아 있다.

## 2026-12-30 · 5차 개발 122단계 범위 빈칸 채우기

**기준** · CodeStudio-Stage121.zip 799개 파일에서 시작했다. SHA-256은 `507f3fd6568f578078e93b3f7fffb3ea0d63afc462ad1fef216fcca4be05c9f2`이다. 사용자가 122단계의 진행과 119~122단계의 배포를 함께 요청했다.

**E372 · 설명과 그림** — 다항식은 가용 공간에서 꺼낸 노드와 새로 만든 노드를 색으로 나누었다. 한정 분기는 만든 노드만 그리고 버린 까닭을 단계마다 적었다.

**E373 · 덧붙인 설명** — 평가 요소에 있으나 앱에 없던 추상 자료형, 동적 해싱, 알고리즘의 요건과 표현을 관련 주제에 넣었다.

**E374 · 문제** — 20문제를 세 언어의 풀이와 함께 만들고 느린 계산과 견주었다. 처음 적은 숨겨진 답 두 곳이 틀려 바로잡았다.

**E375 · 확인** — 효율 분석, 임용 표시와 진도를 맞추고 Chrome 다섯 크기와 WebKit의 업데이트, 오프라인을 확인했다.

**검증** — [last-topics](../tests/last-topics.test.ts) 14건을 더해 189개 파일 7,522건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 123단계 이어서 할 일 정하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-31 · 119~122단계 배포

**배포** — 사용자 요청으로 119~122단계를 [e128939](https://github.com/kgb2089/code-studio/commit/e128939b4fd3b0fd9946e25e6198f3c117ed1857) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage122.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 자료구조 14개, 알고리즘 20개와 C17 14개의 목록, 한정 분기의 설명과 문제 목록, 파일 입출력 예제의 실제 실행과 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-31 · 5차 개발 123단계 2027학년도 기출 반영

**기준** · CodeStudio-Stage122.zip 807개 파일에서 시작했다. SHA-256은 `e28d9496991564eb383a5410c0c5c72edfa17c03437252706d103ad7c3ddb254`이다. 사용자가 2027학년도 시험지를 받아 반영하기를 요청했다. 전에 받은 자료에는 2026학년도까지만 있어, 평가원 자료실에 공개된 문제지를 열어 읽었다.

**E376 · 나누기** — 23문항을 읽고 앱의 주제와 견주었다. 교육과정과 교수법을 묻는 문항은 지금까지처럼 다루지 않았다.

**E377 · 표시** — 17개 주제에 학년도와 나온 모양을 더하고, 과목별 표와 앱에 없는 과목의 문항 수를 고쳤다. 앱에 있으나 얕은 곳은 로드맵의 후보에 적었다.

**검증** — 기존 검사를 유지해 189개 파일 7,522건이 통과했다. 빌드와 모의 오프라인 검사, Chrome 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 124단계 다음 순서 정하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-31 · 5차 개발 124단계 2027학년도 빈칸 채우기

**기준** · CodeStudio-Stage123.zip 807개 파일에서 시작했다. SHA-256은 `36551097da9bab53c91f284658467d51ea9ec24bf433843c94a5a067fd77e702`이다. 사용자가 124단계 얕은 10곳 보강, 125~126단계 소프트웨어공학, 127단계 이산구조, 128단계 정보통신윤리의 순서로 진행하기를 승인했다.

**E378 · CS 이론** — 8주제에 예를 하나씩 끝까지 따라가는 설명을 넣고 문제 10개를 더했다. 표 채우기 8개, 계산 1개, 고르기 1개다.

**E379 · 차분 맨체스터** — 라인 코딩에 넷째 줄을 더했다. 단계가 15개로 늘어 13단계 이내라는 검사에 걸렸고, 비트를 네 개로 줄여 12단계로 맞추었다.

**E380 · 문법** — 인스턴스라는 이름과 블록 안의 변수를 설명하고 출력 맞히기를 하나씩 더했다. 출력은 실제 실행 결과와 견주었다.

**E381 · 확인** — 적은 답을 따로 만든 계산으로 다시 구해 모두 맞는 것을 확인했다.

**검증** — [exam-gaps](../tests/exam-gaps.test.ts) 10건을 더해 190개 파일 7,542건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법과 CS 이론 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 125단계 소프트웨어공학 더하기다. iPad 실기기 검증은 남아 있다.

## 2026-12-31 · 123~124단계 배포

**배포** — 사용자 요청으로 123~124단계를 [eabbd03](https://github.com/kgb2089/code-studio/commit/eabbd03aca90109026495329ffdc42737dd21032) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage124.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 파일과 입출력의 새 설명 두 가지, 문제 12개와 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-31 · 5차 개발 125단계 중요도 표시와 소프트웨어공학 1

**기준** · CodeStudio-Stage124.zip 808개 파일에서 시작했다. SHA-256은 `a158caaac6211717d7663143130ca12f540903dabadbede3fa2060a10c1d9e36`이다. 사용자가 129·130단계를 계획에 넣고 123·124단계를 배포한 뒤 125단계를 시작하기를 승인했다. 최근 기출이 더 중요한지 묻고 중요도의 표시를 요청했다.

**E382 · 중요도** — 지난 기출로 다음 해를 짚어 보고 규칙을 정했다. 목록에는 별, 주제의 맨 위에는 나온 횟수와 최근 3년의 횟수를 함께 적었다.

**E383 · 설명과 문제** — 기출에 나온 임계 경로와 테스트를 먼저 만들었다. 조건 커버리지는 시험의 약속대로 작은 조건마다 참과 거짓을 보는 것으로 설명했다.

**E384 · 직접 해 보기** — 작업 그물, 흐름 그래프, 경계값과 모듈 나무를 그리고 한 걸음씩 답하게 했다.

**E385 · 범위 다시 보기** — 공식 문서와 견주어 프로그래밍 언어론과 시스템 프로그래밍이 빠진 것을 찾아 계획에 넣었다.

**E386 · 확인** — 적은 답을 하루씩 흘려 보는 계산처럼 엔진과 다른 방법으로 다시 구해 모두 맞는 것을 확인했다.

**검증** — [cs-software](../tests/cs-software.test.ts) 10건, [cs-software-ui](../tests/cs-software-ui.test.ts) 6건, [exam-weight](../tests/exam-weight.test.ts) 5건을 더해 193개 파일 7,599건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법과 CS 이론 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 126단계 소프트웨어공학 2이다. iPad 실기기 검증은 남아 있다.

## 2026-12-31 · 5차 개발 126단계 소프트웨어공학 2

**기준** · CodeStudio-Stage125.zip 818개 파일에서 시작했다. SHA-256은 `002a3c02b2434c4737509be82c0cfb71e833ce4dc1a734de601b1ac25db22d2d`이다. 사용자가 문법의 중요도를 126단계에 함께 넣어 진행하기를 요청했다.

**E387 · 문법의 기출** — 2018~2027학년도의 코드 문항을 읽고 어느 문법이 답을 정했는지 나누었다. 문법에서도 기출만 고를 수 있게 했다.

**E388 · 설명과 문제** — 공식 범위의 개발 모형, 비용과 위험, 요구분석, 설계, 객체지향을 5주제로 썼다.

**E389 · 직접 해 보기** — 이름을 가리는 것이 중요한 주제는 상황을 읽고 고르게 하고, 셈과 그림이 있는 것은 한 걸음씩 따라가게 했다.

**E390 · 닮은 문제 바꾸기** — 시험지를 다시 읽다가 PY-1211과 C-0611의 소재가 2027학년도 문항과 비슷한 것을 찾아 다른 이야기와 코드로 바꾸었다.

**E391 · 확인** — 적은 답을 따로 만든 계산으로 다시 구하고, 바꾼 문제의 출력을 실제 엔진으로 확인했다.

**검증** — [cs-software-more](../tests/cs-software-more.test.ts) 16건, [grammar-scope-ui](../tests/grammar-scope-ui.test.ts) 2건을 더해 195개 파일 7,710건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법과 CS 이론 문제의 번호(문법 두 문제는 소재를 바꿈), 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 127단계 이산구조다. iPad 실기기 검증은 남아 있다.

## 2026-12-31 · 5차 개발 127단계 이산구조

**기준** · CodeStudio-Stage126.zip 827개 파일에서 시작했다. SHA-256은 `e71e437400e2524b06d8d27116fc5b00549c83bb855376a59a0e7336dae7ac93`이다. 사용자가 127단계 이산구조를 진행하기로 했다.

**E392 · 범위 나누기** — 공식 평가 요소의 집합과 논리, 관계와 함수, 그래프, 트리를 8주제로 나누었다.

**E393 · 설명과 문제** — 주제마다 다섯 부분의 설명과 10문제를 썼다. 다른 과목과 겹치는 것은 배우는 곳만 적었다.

**E394 · 집합과 논리의 실습** — 원 두 개의 그림, 화살표 그림, 상황 나누기와 귀납법의 걸음을 만들었다.

**E395 · 관계와 그래프의 실습** — 추이 폐쇄, 하세 도표, 짝 맞추기, 평면 그림과 채색을 한 걸음씩 따라가게 했다.

**E396 · 확인** — 적은 답을 정의대로 모두 세어 보는 계산으로 다시 구했다. 지금 찾는 정점이 칠한 정점처럼 보이던 것과 원의 테두리에 걸리던 수를 고쳤다.

**검증** — [cs-discrete](../tests/cs-discrete.test.ts) 17건, [cs-discrete-ui](../tests/cs-discrete-ui.test.ts) 14건을 더해 197개 파일 7,837건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 128단계 정보통신윤리다. iPad 실기기 검증은 남아 있다.

## 2026-12-31 · 125~127단계 배포

**배포** — 사용자 요청으로 125~127단계를 [12f255e](https://github.com/kgb2089/code-studio/commit/12f255e1430355b050f4caacf61fcec29fe2f33e) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage127.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 중요도의 별 표시, 이산구조의 동형과 평면 그래프 설명과 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2026-12-31 · 5차 개발 128단계 정보통신윤리

**기준** · CodeStudio-Stage127.zip 843개 파일에서 시작했다. SHA-256은 `0909b7c368e15ad946c242910e2d5dc0acd59032b2488834f13729d0adc63c38`이다. 사용자가 125~127단계를 배포한 뒤 128단계 정보통신윤리를 진행하기로 했다.

**E397 · 범위와 법** — 공식 평가 요소의 네 영역을 7주제로 나누고 2018~2027학년도 문항을 다시 읽었다. 2026년에 세 법이 모두 바뀐 것을 확인하고 새 조문으로 썼다.

**E398 · 설명과 문제** — 주제마다 네다섯 부분의 설명과 10문제를 썼다. 암호와 서명은 네트워크 보안, 분류의 평가는 인공지능에 있으므로 배우는 곳만 적었다.

**E399 · 상황 나누기** — 열 가지 묶음을 만들었다. 실습의 상황은 문제와 겹치지 않게 했고 검사가 확인한다.

**E400 · 따라가는 실습** — 저작물을 쓰는 판단, CCL, 동의서, 삭제 요청의 차례와 집단별 비율을 한 걸음씩 따라가게 했다.

**E401 · 확인** — 출처를 모든 경우에 밝혀야 한다고 적었던 것을 조문에 맞게 인용과 수업 목적으로 고쳤다. 사적 이용에는 그 의무가 없다.

**검증** — [cs-ethics](../tests/cs-ethics.test.ts) 18건, [cs-ethics-ui](../tests/cs-ethics-ui.test.ts) 11건을 더해 199개 파일 7,950건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 129단계 프로그래밍 언어론이다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 5차 개발 129단계 프로그래밍 언어론

**기준** · CodeStudio-Stage128.zip 854개 파일에서 시작했다. SHA-256은 `7f5609875502abbb63e2505228f7feaf0dab460bba3355bbdedec46cd1ccbc48`이다. 사용자가 130단계까지 진행하고 배포하기로 했다.

**E402 · 범위** — 공식 평가 요소의 다섯 영역을 7주제로 나누고 2003~2011학년도와 2016·2018학년도 문항을 다시 읽었다. 최근 시험에서는 참조 영역과 변수의 수명이 C와 Python 코드로 나온다.

**E403 · 설명과 문제** — 주제마다 다섯 부분의 설명과 10문제를 썼다. C와 Python 문법에 있는 내용은 왜 그런지에 무게를 두었다.

**E404 · 구문과 식** — 좌측 유도를 하면 파스 트리가 자라게 했다. 묶는 방법에 따라 값이 다른 식만 뽑는다.

**E405 · 기억 장소와 이름** — 힙의 자리, 두 영역, 두 링크와 전달 방법을 만들었다. 힙의 프로그램을 뽑을 때 더 쓸 줄이 없으면 끝없이 돌던 것을 찾아 고쳤다.

**E406 · 확인** — 자료형 표에서 변수 이름이 선언에 붙어 보이던 것과 좁은 화면에서 두 나무가 위아래로 길게 놓이던 것을 고쳤다.

**검증** — [cs-lang](../tests/cs-lang.test.ts) 17건, [cs-lang-ui](../tests/cs-lang-ui.test.ts) 13건을 더해 201개 파일 8,064건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 130단계 시스템 프로그래밍이다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 5차 개발 130단계 시스템 프로그래밍

**기준** · CodeStudio-Stage129.zip 866개 파일에서 시작했다. SHA-256은 `4793394400e9dd4fd06f3ff0d25e9ff1dabbb8dc03353560691bcd1702f855f8`이다. 사용자가 130단계까지 진행하고 배포하기로 했다.

**E407 · 범위 나누기** — 공식 평가 요소에서 이미 다른 과목에 있는 것과 모자란 것을 나누었다. 제어구조의 기계어, 스택 프레임, 어셈블과 연결, exec와 파일 입출력이 모자랐다.

**E408 · 설명과 문제** — 주제마다 다섯 부분 안팎의 설명과 10문제를 썼다.

**E409 · 작은 기계** — 어셈블리어를 읽어 실행하는 기계를 만들고 분기 따라가기와 스택 쌓기를 붙였다.

**E410 · 만들기와 부르기** — 기호표, 링커의 주소, 부모와 자식의 변수, 파일의 번호와 위치를 따라가게 했다.

**E411 · 확인** — 스택의 폭이 쌓인 양에 따라 달라지던 것과 좁은 화면에서 긴 줄이 번호 아래로 내려가던 것을 고쳤다.

**검증** — [cs-system](../tests/cs-system.test.ts) 17건, [cs-system-ui](../tests/cs-system-ui.test.ts) 11건을 더해 203개 파일 8,164건이 통과했다. 빌드와 모의 오프라인 검사, 다섯 화면 크기의 Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 131단계 후보에서 고르기다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 128~130단계 배포

**배포** — 사용자 요청으로 128~130단계를 [1273da1](https://github.com/kgb2089/code-studio/commit/1273da1f72abe272d8e18c6a824dacf19522fa3d) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage130.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 목록의 새 과목 셋, 함수 호출과 스택 프레임의 실습과 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2027-01-01 · 5차 개발 131단계 JavaScript 숨기기

**기준** · CodeStudio-Stage130.zip 878개 파일에서 시작했다. SHA-256은 `44b44210b28f1ebe91702ca8d94d580508cd0bf538d8438c70aded3c1c812557`이다. 사용자가 웹 앱에서 JavaScript를 일단 빼서 보이지 않게 해 달라고 했다.

**E412 · 나누기** — 언어를 고르는 곳과 저장된 자료를 읽는 곳을 나누었다.

**E413 · 숨기기** — 언어 단추, 풀이 언어, 시험 언어, 새 파일, 설정, 표준 입력과 사용법에서 숨겼다.

**E414 · 확인** — JavaScript를 쓰던 자료로 앱을 열어 파일과 실행이 그대로인 것을 확인했다. 어두운 화면에서 스택의 빈칸 테두리가 보이지 않던 것도 고쳤다.

**검증** — [js-hidden](../tests/js-hidden.test.ts) 6건을 더해 204개 파일 8,170건이 통과했다. 빌드와 모의 오프라인 검사, Chrome 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 132단계 후보에서 고르기다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 131단계 배포

**배포** — 사용자 요청으로 131단계를 [da529c7](https://github.com/kgb2089/code-studio/commit/da529c79e17e1bc14133b39fb1d460140489eff2) 커밋으로 main에 올렸다. 올린 파일은 검증한 CodeStudio-Stage131.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 언어 단추가 Python 3과 C17뿐이고 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2027-01-01 · 5차 개발 132단계 배우는 순서와 중요도순

**기준** · CodeStudio-Stage131.zip 880개 파일에서 시작했다. SHA-256은 `bb88fd505679e369ca8665fb34a13942ed151c1d7a19a170cc32e3ff54688d3c`이다. 사용자가 목록이 배우는 차례가 아니라고 했다. 시안을 보고 순서, 중요도순, 위쪽 언어와 이어지는 문법과 옛 기출 표시를 정했다.

**E415 · 차례** — 자료구조, 알고리즘과 CS 이론의 과목과 주제를 배우는 차례로 놓고 번호를 붙였다.

**E416 · 보는 방법** — 기출만 단추를 배울 차례와 중요도순으로 바꾸었다. CS 이론은 모든 과목을 함께 볼 수 있다.

**E417 · 언어** — 문법 목록과 예제 코드가 위쪽에서 고른 언어를 따른다.

**E418 · 옛 기출** — 2014, 2016, 2017학년도의 교과내용 48문항을 주제에 나누어 적었다. 범위로만 적혀 있던 일곱 주제가 옛 기출이 되었다. 문항의 글과 값은 옮기지 않았다.

**E419 · 빈칸** — 48문항을 앱과 견주어 빠진 다섯 가지를 찾았다. 피보나치 탐색 실습, 설명 넷과 네 문제를 더했다.

**검증** — [topic-order](../tests/topic-order.test.ts) 7건, [language-follow-ui](../tests/language-follow-ui.test.ts) 3건, [fib-search](../tests/fib-search.test.ts) 16건을 더해 207개 파일 8,200건이 통과했다. 빌드와 모의 오프라인 검사, Chrome 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 133단계 공간 나누기다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 5차 개발 133단계 공간 나누기

**기준** · CodeStudio-Stage132.zip 884개 파일에서 시작했다. SHA-256은 `50a7420f3fb8a27e8caf701d9cc178d5890372a65d5f0b87a35fc5e8070f2669`이다. 사용자가 코드를 쓰는 화면에 CS 이론이 들어와 어색하고, 파일과 프로젝트가 왜 따로인지 모르겠다고 했다. 시안을 보고 고른 대로 만들었다.

**E420 · 두 공간** — 위쪽에 코딩과 이론 단추를 두었다. 이론에서는 실행과 언어 단추를 빼고, 단축키로 보이지 않는 코드를 실행하지 않게 했다.

**E421 · 이론** — 창을 화면 전체로 바꾸고 첫 화면과 주제 목록을 붙였다. 구경만 한 주제도 앱을 켜 둔 동안은 이어서 배우기에 나온다. 첫 문제를 풀기 전에 연 주제는 기록에 남지 않아 다시 열면 첫 과목이 나오던 것도 마지막에 푼 문제로 찾게 했다.

**E422 · 폴더** — 탐색기와 프로젝트 목록을 합쳤다. 화면의 말만 바꾸고 저장 형식은 두었다. 사용법에서 프로젝트로 찾아도 폴더가 나온다.

**E423 · 다음에 배울 것** — 세 가지 배우는 화면의 끝에 놓았다. 주제가 바뀌면 처음부터 보이게 스크롤을 되돌린다.

**E424 · 보기** — 위쪽 막대의 단추를 40px로 키우고 밝은 화면에서 묻히던 하늘색 글자를 고쳤다.

**검증** — [space-ui](../tests/space-ui.test.ts) 16건을 더해 208개 파일 8,215건이 통과했다. 빌드와 모의 오프라인 검사, Chrome 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 134단계 바로 열리는 주소다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 132~133단계 배포

**배포** — 사용자 요청으로 132~133단계를 [2b6e1f1](https://github.com/kgb2089/code-studio/commit/2b6e1f113bba014b618228f668f68205e675b1da) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage133.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 코딩과 이론 단추, 과목 카드와 폴더 목록이 나오고 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

**다음** — 134단계 후보였던 바로 열리는 주소는 시안을 본 뒤 만들지 않기로 했다. 홈 화면에 둔 웹 앱끼리는 링크로 오갈 수 없고 저장 공간도 브라우저와 달라, 번호를 복사해 붙여넣는 수고가 직접 찾는 것과 비슷하다.

## 2027-01-01 · 5차 개발 134단계 새 이름과 로고

**기준** · CodeStudio-Stage133.zip 887개 파일에서 시작했다. SHA-256은 `2196aa839e10ab143f73115e465f0b52c43f4d2d7f331ee4b0eb3e1399a31c17`이다. 사용자가 이름이 이제 코드스튜디오가 아닌 편이 낫겠다고 했다. 이름과 로고의 시안을 보고 합격 실습실과 청록 로고를 골랐다.

**E425 · 이름** — 보이는 글만 바꾸고 주소와 저장 이름은 두었다. 교재와 내 문제를 받을 때의 오류 문구도 고쳤다.

**E426 · 로고** — SVG 하나에서 탭, 홈 화면과 설치용 그림을 만든다. 작은 탭 그림은 알아보기 쉽게 단순하게 그렸다.

**E427 · 안내** — 홈 화면 아이콘은 업데이트로 바뀌지 않을 수 있다. 기록을 지키며 바꾸는 차례를 적었다.

**검증** — [brand](../tests/brand.test.ts) 3건을 더해 209개 파일 8,218건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 135단계 새 화면 다듬기다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 134단계 배포

**배포** — 사용자 요청으로 134단계를 [b6f003a](https://github.com/kgb2089/code-studio/commit/b6f003a4d79f36481a9605738fb50582b1102c81) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage134.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 합격 실습실과 청록 로고가 나오고 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2027-01-01 · 5차 개발 135단계 새 화면 다듬기

**기준** · CodeStudio-Stage134.zip 889개 파일에서 시작했다. SHA-256은 `db7c62e5604961ec224b26db4b333b766374967c96edf47e82c480e90467330f`이다. 사용자가 윗부분이 흐릿하게 잘리는 곳이 여러 군데 있고, 코딩과 이론 단추가 옮겨 다녀 불편하며, 이론에도 설명이 있으면 좋겠다고 했다.

**E428 · 윗부분** — 홈 화면 앱의 흐려지는 높이를 위쪽 막대만 피하고 있었다. 값을 하나로 모아 창, 목록과 사용법이 함께 쓰게 했다.

**E429 · 단추의 자리** — 한쪽에서만 나오는 단추를 공간 단추의 뒤로 옮겼다. 휴대폰에서도 첫 줄의 왼쪽에 있다.

**E430 · 이론의 사용법** — 있던 창 설명을 위쪽 단추에서 바로 열고 위쪽 막대의 설명을 붙였다.

**검증** — [safe-top](../tests/safe-top.test.ts) 10건을 더해 210개 파일 8,230건이 통과했다. 빌드와 모의 오프라인 검사, Chrome 확인을 마쳤다. 흐려지는 높이는 계산한 값이며 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 136단계 주간 학습 보고서다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 135단계 배포

**배포** — 사용자 요청으로 135단계를 [81cba5a](https://github.com/kgb2089/code-studio/commit/81cba5a716ee7556937dbcd609c23a4ac35deeef) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage135.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 코딩과 이론 단추의 자리와 이론의 사용법을 보고 이전 파일이 남은 것을 확인했다. 실제 iPad에서는 확인하지 않았다.

## 2027-01-01 · 5차 개발 136단계 새 버전 알아서 적용

**기준** · CodeStudio-Stage135.zip 890개 파일에서 시작했다. SHA-256은 `e32c261333ceeb5cc71b7ab127b532c3bd2d3d0d8c452f7a1116e5b13c2b5383`이다. 사용자가 Safari로 연 앱이 홈 화면 앱보다 옛 버전이라며, 웹이 더 최신이어야 하지 않느냐고 물었다. 까닭을 설명하고 저절로 바뀌게 하기로 했다.

**E431 · 저절로 적용** — 새 버전을 받아 두고도 단추를 누르거나 탭을 모두 닫아야 바뀌었다. 앱을 연 직후에는 묻지 않고 바꾼다.

**E432 · 알림 줄** — 쓰는 중이면 위쪽에 한 줄만 보인다. 적용하기 전에 저장하고, 이론을 보고 있었으면 그 주제로 돌아온다.

**E433 · 지금 버전** — 설정에 단계 번호와 날짜를 보인다. 새로고침 단추를 그 옆으로 옮겼다.

**E434 · 이름** — 작업하는 동안 사용자가 이름을 TraceLab으로 바꿔 달라고 했다. 보이는 글만 바꾸고 주소와 저장 이름은 두었다.

**검증** — [app-update](../tests/app-update.test.ts) 12건을 더해 211개 파일 8,242건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit 확인을 마쳤다. 실제 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 137단계 주간 학습 보고서다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 136단계 배포

**배포** — 사용자 요청으로 136단계를 [2bc1f8f](https://github.com/kgb2089/code-studio/commit/2bc1f8f9a641b39be4ffa07121f2c7bf645d2a9d) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage136.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 TraceLab과 지금 버전 136, SQL 실습의 질의 결과를 보고 이전 파일이 남은 것을 확인했다. 사용자의 iPhone 사진에는 135단계와 옛 아이콘이 남아 있었다.

## 2027-01-01 · 5차 개발 137단계 휴대폰 화면과 아이콘

**기준** · CodeStudio-Stage136.zip 895개 파일에서 시작했다. SHA-256은 `508edfcd076a9a51577013859506e33ddf0da19ca332fb660aa2ad51d4904318`이다. 사용자가 iPhone에서 찍은 사진에 옛 이름과 옛 아이콘, 눌린 코드 칸이 보였다.

**E435 · 코드 칸** — 그림 칸과 결과 칸이 높이를 고정해 코드 칸이 남은 만큼만 받았다. 코드 칸에 가장 작은 높이를 두고 그림 칸이 줄어들게 했다.

**E436 · 아이콘** — 그림을 바꾸면서 주소를 그대로 둔 것이 까닭으로 보여 파일 이름을 모두 바꿨다.

**검증** — [phone-layout](../tests/phone-layout.test.ts) 4건을 더해 212개 파일 8,247건이 통과했다. 빌드와 모의 오프라인 검사, Chrome 확인을 마쳤다. 기기가 기억한 아이콘이 바뀌는지는 실제 기기에서만 알 수 있어 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 138단계 주간 학습 보고서다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 137단계 배포

**배포** — 사용자 요청으로 137단계를 [7e67877](https://github.com/kgb2089/code-studio/commit/7e6787788a82bd2e3db9350bbeba7258265d0e99) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage137.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 공개 주소에서 지금 버전 137을 보았다. 이때 저절로 바뀌었다고 적은 것은 확인용 브라우저의 일이라 사용자의 기기와 같다고 볼 수 없었다. 사용자의 Safari와 Chrome에는 옛 버전이 남아 있었다.

## 2027-01-01 · 5차 개발 138단계 빠른 업데이트

**기준** · CodeStudio-Stage137.zip 896개 파일에서 시작했다. SHA-256은 `4fa82d8e784719e26effd1d7bf6eca691bf2b9b53e862144866446e00c203f2f`이다. 사용자가 Safari와 Chrome에서 새 버전이 전혀 적용되지 않는다고 했다. 공개 주소의 파일은 137단계였으므로 기기가 새 버전을 받는 과정을 살폈다.

**E437 · 받기** — 파일 275개를 하나씩 받아 휴대폰에서 1분 가까이 걸릴 수 있었다. 바뀐 것만 여덟 개씩 받게 했다.

**E438 · 옛 화면** — 135단계까지는 단추를 누르거나 탭을 모두 닫아야 바뀌었다. 새 버전의 서비스 워커가 직접 다시 연다.

**E439 · 표시** — 단추를 누른 뒤의 안내가 몇 초 만에 사라졌다. 끝날 때까지 비율을 보인다.

**검증** — [service-worker](../tests/service-worker.test.ts) 7건을 더해 213개 파일 8,256건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit 확인을 마쳤다. 실제 iPhone과 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 139단계 주간 학습 보고서다. iPad 실기기 검증은 남아 있다.

## 2027-01-01 · 138단계 배포

**배포** — 사용자 요청으로 138단계를 [d1adde3](https://github.com/kgb2089/code-studio/commit/d1adde3240a66985091ac07e81d6e11b62687ad2) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage138.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 서버의 sw.js에 적힌 revision이 만든 것과 같았다. 사용자가 자기 기기에서 지금 버전 138과 홈 화면의 새 아이콘을 확인했다.

## 2027-01-02 · 5차 개발 139단계 정보교과교육론

**기준** · CodeStudio-Stage138.zip 897개 파일에서 시작했다. SHA-256은 `4ae0ef8019dcdbc97b717f8ae0fed01249ea15166f5fd7545183806ddcddab27`이다. 교과교육은 중등임용 전공에서 배점이 크지만 앱에 없는 유일한 영역이었다. 사용자가 설계표와 고시문을 주었다.

**E440 · 자료 나누기** — 2022와 2015 정보과 고시문, 2022 총론, 기출 풀이 자료에서 확인되는 것을 정리했다. 학습 이론과 교과용 도서는 연구 자료와 법령에서 찾았다.

**E441 · 내용** — 설계표의 주제와 문제 종류대로 100문제를 새로 썼다. 기출의 글과 소재는 쓰지 않았다.

**E442 · 기출 표시** — 공식 평가 요소와 설계표의 문항 목록에 맞추어 학년도와 나온 모양을 적었다. 2017학년도 전공A 2번은 교과용 도서를 묻는 문항이라 교육 환경에만 적었다.

**E443 · 화면** — 직접 해 보기가 없는 과목은 탭을 빼고 설명 뒤에 바로 문제로 간다.

**E444 · 빈칸** — 새 문제를 눈으로 확인하다가 빈칸 뒤의 글이 사라지는 것을 찾았다. 앞선 과목의 두 문제에서도 “의 FP”와 “년”이 빠져 있었다.

**검증** — [cs-education](../tests/cs-education.test.ts) 15건, [cs-education-ui](../tests/cs-education-ui.test.ts) 14건을 더해 215개 파일 8,395건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit 확인을 마쳤다. 실제 iPhone과 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 140단계 주간 학습 보고서다. iPad 실기기 검증은 남아 있다.

## 2027-01-02 · 139단계 배포

**배포** — 사용자 요청으로 139단계를 [42bcdf5](https://github.com/kgb2089/code-studio/commit/42bcdf516d6d25f669581fc4e0dd0306995cceb7) 커밋으로 main에 올렸다. 올린 파일은 CodeStudio-Stage139.zip과 같다. GitHub Actions의 배포가 성공했다.

**확인** — 서버의 sw.js에 적힌 revision이 만든 것과 같았다. 실제 기기에서 새 버전을 받는 것은 사용자가 확인한다.

## 2027-01-02 · 5차 개발 140단계 주간 학습 보고서

**기준** · CodeStudio-Stage139.zip 910개 파일에서 시작했다. SHA-256은 `2b947c2cfb027c597e01c63f43c88db2738c3ad5d48594edd56580ac69297849`이다. 기록이 대시보드, 오답 노트와 복습에 흩어져 있어 한 주에 무엇을 했고 무엇이 약한지 한눈에 볼 수 없었다.

**E445 · 날마다 적기** — 모든 문제 화면이 답을 알리는 한 곳에서 주제별 횟수를 적는다. 처음 적을 때 문법, SQL, CS 이론, 시험과 예측 실습의 기록에서 지난날을 되살린다.

**E446 · 셈** — 월요일부터 일곱 날을 모으고 지난주의 같은 요일까지와 견준다. 많이 틀린 주제는 틀린 횟수, 같으면 기출로 매긴 중요도의 차례다.

**E447 · 화면** — 한 문장의 요약, 숫자 넷, 날마다의 막대와 과목의 막대를 한 창에 모았다. 학습 모드의 기록과 이론의 첫 화면에 단추를 두었다.

**E448 · 바로 가기** — 틀린 채로 남은 문제가 있으면 문제 목록부터 연다. 이론을 보던 채로 다른 주제를 골라도 바뀌게 했다.

**E449 · 백업** — 전체 백업, 복원과 합치기에 넣었다. 한쪽에만 주간 기록이 있으면 다른 쪽의 지난날을 되살려 함께 모은다.

**검증** — [week](../tests/week.test.ts) 48건, [week-ui](../tests/week-ui.test.ts) 10건을 더해 217개 파일 8,455건이 통과했다. 빌드와 모의 오프라인 검사, Chrome과 WebKit 확인을 마쳤다. 실제 iPhone과 iPad는 확인하지 못했다. [검증 기록](developer/TESTING.md)

**인계** — 기존 학습 주제 28개의 번호, 내용과 진도, 문제은행 24문제, 이전 단계에서 만든 문법 문제의 번호와 내용, 문법 기록의 형식, 앱 버전, 의존성, 저장 키, DB 버전과 백업 형식 v1·v2를 유지했다. 오답 노트, 취약 분야와 복습 추천은 바꾸지 않았다. GitHub에 올리거나 배포하지 않았다. 다음은 141단계 정보교과교육론 보충이다. iPad 실기기 검증은 남아 있다.
