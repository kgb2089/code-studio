# Claude Code에서 이어서 작업하기

이 저장소의 공통 기준은 [AGENTS.md](AGENTS.md)다. 먼저 해당 파일과 [현재 인수인계](docs/HANDOFF.md)를 읽는다. 도구가 링크를 자동으로 읽지 않는 환경이라면 파일을 직접 연다.

## 필요한 맥락을 고르는 법

- 저장 오류를 조사하면 [저장과 복원](docs/developer/STORAGE.md)에서 읽기 우선순위를 확인하고 `src/App.tsx`의 handleImportProjectZip, `src/storage/useWorkspace.ts`의 prepareImport, `src/storage/useFileSaves.ts`의 대기열, `src/storage/db.ts`의 replaceWorkspaceInDB, `src/storage/backup.ts`의 importBackupZip을 함께 본다.
- 실행이나 채점은 [엔진](docs/developer/ENGINE.md)을 읽고 버튼과 단축키가 `src/engines/useExecution.ts`의 execute로 들어오는지 확인한다. 판정과 순차 실행은 `src/grading/grading.ts`, 오류 위치는 `src/engines/projectFiles.ts`를 살펴본다.
- 학습 콘텐츠는 [시각화](docs/developer/VISUALIZATION.md)와 두 언어의 예제 테스트를 확인한다. 실제 실행 기록과 주제별 시뮬레이션의 문제를 따로 재현한다.

## 채팅을 다시 시작할 때

[할 일](TODO.md)의 상태와 최신 [개발 기록](docs/DEVELOPMENT_LOG.md)을 대조한다. 이미 해결된 작업이면 같은 수정을 반복하지 않는다. 새로운 지시가 없다면 사용자가 요청한 한 항목에 집중한다. 대규모 구조 분리와 데이터 형식 변경을 오류 수정에 섞지 않는다.

작업을 마치면 다른 대화에서도 재현할 수 있도록 사용한 명령, 관찰한 결과, 미검증 항목과 다음 작업 하나를 남긴다. 현재 시점에는 배포 성공 기록과 실기기 검증 범위가 다르다. 확인 절차는 [TESTING.md](docs/developer/TESTING.md)를 따른다.
