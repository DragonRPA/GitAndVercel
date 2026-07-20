# RELEASE_NOTES

## [2026-07-20] - UI 리팩토링 및 3사 통합 제어 대시보드 구축

### 추가 및 변경 사항

1. **BNS Asset 테마 완벽 이식 (CSS)**
   - `BNS_Asset` 프로젝트의 정밀 비즈니스 네이비 톤 컬러 스키마와 글라스모피즘 스타일 테두리 이식.
   - 글자 크기를 사용자 지정 11pt(`font-size: 11pt`)로 설정하고, 100vh에 딱 맞는 스크롤 없는 고정형 3단 분할 그리드 구조 개발.

2. **통합 싱글페이지 레이아웃 (`Dashboard.tsx`)**
   - 탭 방식을 모두 제거하고 한 화면(Single Page)에 모든 구성 정보와 컨트롤을 배치하여 시인성 극대화.
   - **좌측 칼럼**: 로컬 Git 저장소 관리 (Pull, Commit & Push, Clone 및 실시간 상태 콘솔).
   - **중앙 칼럼**: GitHub 연동 리포지터리 목록 및 Vercel 실시간 배포 현황 및 수동 배포(Deploy Trigger) 컨트롤.
   - **우측 칼럼**: Supabase DB 핑 테스트 및 통합 유기적 연결 맵(Flow), API Credentials 마법사.

3. **Vercel API 통합 모듈 개발 (`vercelService.ts`)**
   - Vercel REST API를 호출하여 배포 프로젝트 목록 조회 및 Deployments의 실시간 상태(READY, BUILDING 등)를 조회할 수 있는 클라이언트 모듈 개발.

4. **빌드 안정성 확보**
   - `tsconfig.app.json` 설정 조정을 통해 브라우저 빌드 환경의 TypeScript 타입 에러(Inquirer 미사용 의존성 제거, styled-components DefaultTheme 정의 추가 등) 완벽히 해결 및 Production Build 성공 확인.
