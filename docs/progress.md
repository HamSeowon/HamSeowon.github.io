# 진행 기록

## Phase 0. 준비 — 완료 (2026-12-27)

**한 일**
- `redesign` 브랜치에서 작업 (main은 건드리지 않음)
- 새로 만든 파일: `css/tokens.css`, `css/scenes.css` (둘 다 빈 파일, 아직 연결 안 함), `js/data/`
- 4.1 수정 5가지
  1. 이름: 히어로 `SELENE` / `HAM` 두 줄, 로고 `Selene Ham` (사례 페이지 로고도 통일), 저작권 표기는 `Seowon Ham` 유지
  2. 학위: `Data Science Major` + `Minor in Applied Financial Modelling`, 소개 문단의 `Modeling`을 `Modelling`으로 수정
  3. 지원 시기: `Open to Internships` / `Available May 2027`
- 이름 아래 한 줄(히어로 문구 = Phase 1 태그라인): `DATA SCIENCE + APPLIED FINANCIAL MODELLING STUDENT` (사용자 확정, 2026-12-28)
  4. Formspree ID: `xqpbnzww`
  5. 링크: 푸터(index, 사례 페이지)와 연락처의 LinkedIn·GitHub·이메일을 실제 주소로 교체
- `portfolio.html`을 `index.html#portfolio`로 넘어가는 리다이렉트로 변경
- 리다이렉트 후 프로젝트가 사라지지 않도록, 기존 프로젝트 카드를 `index.html`의 임시 `#portfolio` 섹션으로 옮김 (Phase 5에서 카세트 캐러셀로 교체)
- 점검 중 발견해서 고침: 사례 페이지가 폰(390px)에서 가로로 넘침(523px) → `.split-grid > * { min-width: 0 }` 추가

**점검 (9.3.1)**: 스크린샷은 `docs/checks/phase-0/`에 있음
- index, portfolio 리다이렉트: 3개 크기 모두 콘솔 에러 0개, 가로 스크롤 없음
- 사례 페이지: 가로 스크롤 없음. 콘솔 에러 1개는 Tableau Public 401 (`shared/DWXPD5Q77`). 배포 중인 main 사이트에서도 같은 에러가 나서 이번 변경과는 무관함. 사용자가 Tableau Public에서 대시보드 공개 설정을 확인해야 함

## 남은 작업
- [ ] Tableau 대시보드 401 문제 확인 (사용자: Tableau Public 공유 설정)
- [ ] 9.3 도구 중 Emil Kowalski, Impeccable, Taste 스킬은 아직 설치 안 됨 (Playwright는 Python 버전으로 대신 사용)
- [ ] Phase 1 ~ 8
