# GitHub에서 수정본 관리하기

[저장소](https://github.com/kgb2089/code-studio)는 공개 소스와 변경 이력이 있는 곳입니다. [앱 주소](https://kgb2089.github.io/code-studio/)는 빌드한 결과를 사용자가 여는 곳입니다. 기존 저장소를 계속 사용하면 됩니다.

**108단계까지 [62925a3](https://github.com/kgb2089/code-studio/commit/62925a322aa69c63edd3f805d19c8ab3cd1b3e3b) 커밋으로 배포했습니다.** 다음 배포 대상은 109~113단계를 담은 CodeStudio-Stage113.zip입니다. 배포하려면 GitHub에 쓰기 권한이 있는 연결이 필요합니다. 이미 반영된 경우 같은 변경을 다시 올리지 마세요.

## 처음 한 번

GitHub Desktop에 저장소 쓰기 권한이 있는 계정으로 로그인합니다. **File → Clone Repository**에서 `kgb2089/code-studio`를 선택하거나 URL 탭에 `https://github.com/kgb2089/code-studio.git`을 입력합니다. 작업 폴더를 정하고 Clone을 누릅니다. 이미 복제한 폴더가 있다면 그 폴더를 엽니다.

## 수정본 ZIP을 반영하는 순서

1. 기존 변경이 있는지 확인하고 따로 보관합니다. main에서 Fetch origin 후 필요하면 Pull합니다. **Current Branch → New Branch**로 `fix/backup-restore` 같은 작업 브랜치를 만듭니다.
2. ZIP은 별도 폴더에 풉니다. README가 있는 위치를 찾습니다. 현재 저장소가 기준 커밋 `f33bb12` 이후 변경됐다면 변경된 소스와 문서의 차이를 먼저 비교합니다.
3. 최신 ZIP의 전체 문서와 64단계부터의 변경을 함께 검토합니다. 3~63단계는 main에 반영되어 있습니다. [개발 기록](../DEVELOPMENT_LOG.md)에 나온 소스, 테스트, scripts, public/sw.js, vite.config.ts, package.json 및 package-lock.json도 반영합니다. 기존 `docs/ARCHITECTURE.md` 내용은 `docs/developer/ARCHITECTURE.md`와 `DECISIONS.md`로 옮겼으므로 확인 후 이전 경로의 파일을 제거합니다. 기존 `.git`을 유지하고 ZIP 자체나 바깥 폴더를 저장소에 넣지 않습니다.
4. Changes에서 의도한 변경만 보이는지 확인합니다. 연습 코드, 개인 파일, 백업 ZIP, 토큰을 공개 저장소에 올리지 마세요. 미리보기에서 README 링크를 몇 개 열어 봅니다.
5. `npm ci`, `npm run build`, `npm test`, `node scripts/check-offline.mjs`, `node scripts/check-docs.mjs`를 실행하고 결과를 검토한 뒤 작업 브랜치에 Commit합니다. 로컬 기록만 남은 상태입니다. Publish branch 또는 Push origin으로 원격에 올립니다.
6. GitHub에서 Pull Request를 열고 변경 목록을 검토합니다. 배포할 준비가 됐을 때 main에 병합합니다. **main의 모든 push는 문서 변경만 있어도 자동 배포를 시작합니다.**

## 배포 확인과 되돌리기

[Actions](https://github.com/kgb2089/code-studio/actions)에서 해당 커밋의 **Deploy Code Studio to GitHub Pages**를 확인합니다. build와 deploy가 모두 성공해야 합니다. 실패하면 빨간 단계의 첫 오류부터 확인합니다. 설치 실패는 잠금 파일, 빌드 실패는 타입 오류와 엔진 복사, 배포 실패는 Pages 설정과 권한을 살펴봅니다.

잘못 병합했다면 해당 변경을 되돌리는 새 커밋을 검토해 적용하고 배포 결과를 확인합니다. 앱 소스 이력으로 기기에 저장된 학습 파일을 복구할 수는 없습니다.

[아이패드 업데이트](UPDATE_GUIDE.md) · [개발 환경과 테스트](../developer/TESTING.md)
